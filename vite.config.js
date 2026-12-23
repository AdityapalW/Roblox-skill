// Look test only: both existing engines are imported in place (nothing is copied), so each keeps its own three.js.
import { defineConfig } from 'vite';
import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import * as library from './tools/library.mjs';

const STUDIO = join(homedir(), 'Documents/Youtube-Roblox-Skill/studio');
const KIT_ROOT = join(homedir(), 'Documents/Higgsfield/roblox-shorts');
const TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.blockfilm': 'application/json', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' };

// Asset URLs the engines ask for by absolute path: studio's public/ first, then the kit's /assets and /kit folders.
const libraries = {
  name: 'libraries',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const path = normalize(decodeURIComponent((req.url || '').split('?')[0]));
      if (path.includes('..') || path.startsWith('/@') || path.startsWith('/src/') || path.startsWith('/node_modules/')) return next();
      const roots = []; if (/^\/(cast|props|environments|textures|fonts|art|episodes)\//.test(path)) roots.push(join(STUDIO, 'public'));
      if (/^\/assets\/(props|sets|art)\//.test(path)) roots.push('.');   // our own library (assets/): read fresh, never cached
      if (/^\/(assets|kit|Verison 2)\//.test(path)) roots.push(KIT_ROOT);   // look test only
      for (const root of roots) {
        const file = join(root, path);
        if (existsSync(file) && statSync(file).isFile() && TYPES[extname(file).toLowerCase()]) {
          res.setHeader('Content-Type', TYPES[extname(file).toLowerCase()]); res.setHeader('Content-Length', statSync(file).size); if (root === '.') res.setHeader('Cache-Control', 'no-store');
          return createReadStream(file).pipe(res);
        }
      }
      next();
    });
  },
};

const body = req => new Promise((ok, bad) => { const parts = []; req.on('data', c => parts.push(c)); req.on('end', () => ok(Buffer.concat(parts).toString())); req.on('error', bad); });
// POST /world (sets + cast + look) → that world as a studio project, cached by content. Nobody edits the cache.
// GET /api/episodes → ids. POST /api/episodes/<id> → writes episodes/<id>/episode.json (the editor's save).
// GET|POST /api/episodes/<id>/music → list / upload the episode's music files (episodes/<id>/music/).
// GET|POST /api/episodes/<id>/media → list / upload the episode's images (episodes/<id>/media/), for image plate shots.
// GET /api/characters → every saved preset. POST /api/characters/<name> → writes characters/<name>.json.
const api = {
  name: 'library-api',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      const path = (req.url || '').split('?')[0], json = v => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(v)); };
      try {
        if (req.method === 'POST' && path === '/world') {
          const text = await body(req), spec = JSON.parse(text);
          // Include local sets and placed rooms in the cache key so changes to their metadata are picked up.
          const mine = Object.values(spec.sets || (spec.set ? {main:spec.set} : {}))
            .flatMap(s => s.dir ? [library.ourSet(s.dir), ...library.placedSets(s.dir)].filter(Boolean) : []);
          const dir = join('.cache/adhoc', createHash('sha1').update(text + JSON.stringify(mine)).digest('hex').slice(0, 16)), out = join(dir, '.cache/world.blockfilm');
          if (!existsSync(out)) { mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, 'episode.json'), text); execFileSync('python3', ['tools/build_world.py', dir], { stdio: 'pipe' }); }
          res.setHeader('Content-Type', 'application/json'); return createReadStream(out).pipe(res);
        }
        if (req.method === 'GET' && path === '/api/characters')
          return json(existsSync('characters') ? readdirSync('characters').filter(f => f.endsWith('.json')).sort().map(f => JSON.parse(readFileSync(join('characters', f), 'utf8'))) : []);
        if (req.method === 'GET' && path === '/api/episodes') return json(readdirSync('episodes').filter(d => existsSync(join('episodes', d, 'episode.json'))).sort());
        const epi = /^\/api\/episodes\/([a-z0-9-]{1,60})$/.exec(path);
        // music for an episode (2026-12-14, ep7): GET → the uploaded files' urls; POST ?name=<file> with the file's bytes → episodes/<id>/music/<file>
        // images for an episode (2026-12-17): the same for jpg / png / webp → episodes/<id>/media/<file> (image plate shots)
        const med = /^\/api\/episodes\/([a-z0-9-]{1,60})\/media$/.exec(path), IMAGE = /\.(jpe?g|png|webp)$/i;
        if (med && req.method === 'GET') { const d = join('episodes', med[1], 'media'); return json(existsSync(d) ? readdirSync(d).filter(f => IMAGE.test(f)).sort().map(f => `/episodes/${med[1]}/media/${f}`) : []); }
        if (med && req.method === 'POST') {
          const name = (new URLSearchParams((req.url || '').split('?')[1] || '').get('name') || 'image.jpg').replace(/[^\w.-]+/g, '_').slice(-80);
          if (!IMAGE.test(name)) { res.statusCode = 400; return res.end('image files only: jpg, png, webp'); }
          const chunks = []; for await (const c of req) chunks.push(c);
          const d = join('episodes', med[1], 'media'); mkdirSync(d, { recursive: true }); writeFileSync(join(d, name), Buffer.concat(chunks));
          return json({ url: `/episodes/${med[1]}/media/${name}` });
        }
        const mus = /^\/api\/episodes\/([a-z0-9-]{1,60})\/music$/.exec(path), AUDIO = /\.(mp3|wav|m4a|ogg|aac|flac)$/i;
        if (mus && req.method === 'GET') { const d = join('episodes', mus[1], 'music'); return json(existsSync(d) ? readdirSync(d).filter(f => AUDIO.test(f)).sort().map(f => `/episodes/${mus[1]}/music/${f}`) : []); }
        if (mus && req.method === 'POST') {
          const name = (new URLSearchParams((req.url || '').split('?')[1] || '').get('name') || 'music.mp3').replace(/[^\w.-]+/g, '_').slice(-80);
          if (!AUDIO.test(name)) { res.statusCode = 400; return res.end('audio files only: mp3, wav, m4a, ogg, aac, flac'); }
          const chunks = []; for await (const c of req) chunks.push(c);
          const d = join('episodes', mus[1], 'music'); mkdirSync(d, { recursive: true }); writeFileSync(join(d, name), Buffer.concat(chunks));
          return json({ url: `/episodes/${mus[1]}/music/${name}` });
        }
        if (req.method === 'POST' && epi) { const text = await body(req); JSON.parse(text); mkdirSync(join('episodes', epi[1]), { recursive: true }); writeFileSync(join('episodes', epi[1], 'episode.json'), text.endsWith('\n') ? text : text + '\n'); return json({ saved: epi[1] }); }
        // set review page (set-review.html): GET → { retired: [dir] }; POST { retired } → assets/sets/retired.json. Nothing is deleted.
        if (path === '/api/retired-sets') {
          const file = join(library.OURS, 'sets', 'retired.json');
          if (req.method === 'POST') { const retired = [...new Set(JSON.parse(await body(req)).retired || [])].filter(d => /^[a-z0-9-]{1,60}$/.test(d)).sort(); writeFileSync(file, JSON.stringify({ retired, updated: new Date().toISOString() }, null, 1) + '\n'); return json({ retired }); }
          return json(existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { retired: [] });
        }
        // both libraries, ours (assets/) marked `ours: true`: see tools/library.mjs
        if (req.method === 'GET' && path === '/api/props') return json(library.props());   // { id, pack, label, url, height, tags, notes, grip?, ours? }
        if (req.method === 'GET' && path === '/api/sets') return json(library.sets());     // { dir, name, ours? }
        const set = /^\/api\/sets\/([a-z0-9-]{1,60})$/.exec(path);
        if (set) {
          const own = join('sets', set[1] + '.json');
          if (req.method === 'POST') {   // { name, p, note } → sets/<dir>.json (our marks; the studio's stay read-only)
            const m = JSON.parse(await body(req)); if (!/^[a-z0-9_-]{1,40}$/.test(m.name)) throw new Error('mark names: a-z, 0-9, _ and -');
            const mine = existsSync(own) ? JSON.parse(readFileSync(own, 'utf8')) : {}; mine[m.name] = { p: m.p.map(n => +n.toFixed(3)), ...(m.note ? { note: m.note } : {}) };
            mkdirSync('sets', { recursive: true }); writeFileSync(own, JSON.stringify(mine, null, 2) + '\n'); return json({ saved: m.name });
          }
          const info = library.setInfo(set[1]); if (!info) { res.statusCode = 404; return res.end('no set ' + set[1]); }
          return json(info);   // { dir, name, lighting, cameras, marks, ours? }
        }
        const m = /^\/api\/characters\/([a-z0-9-]{1,40})$/.exec(path);
        if (req.method === 'POST' && m) { const preset = JSON.parse(await body(req)); mkdirSync('characters', { recursive: true }); writeFileSync(join('characters', m[1] + '.json'), JSON.stringify({ ...preset, name: m[1] }, null, 2) + '\n'); return json({ saved: m[1] }); }
      } catch (e) { res.statusCode = 500; return res.end(String(e.stderr || e)); }
      next();
    });
  },
};

export default defineConfig({
  plugins: [api, libraries],
  resolve: { alias: { '@studio-three': join(STUDIO, 'node_modules/three/build/three.module.js'), '@studio': join(STUDIO, 'src'), '@studio-jsm': join(STUDIO, 'node_modules/three/examples/jsm'), '@kit': join(KIT_ROOT, 'kit') } },
  optimizeDeps: { noDiscovery: true, include: [] },   // two three.js versions: never pre-bundle
  server: { host: '127.0.0.1', port: 5230, strictPort: true, fs: { allow: ['.', STUDIO, KIT_ROOT, join(homedir(), 'lemo-opuscar')] } },
});
