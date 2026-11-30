import { defineConfig, type Plugin } from 'vite';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, writeFileSync, writeSync } from 'node:fs';
import { join } from 'node:path';

// Dev-only bridge for timeline "Notes for Claude": the studio POSTs its notes here and they are written to
// productions/<id>/edit-notes.json (or edit-notes/<id>.json for projects without a production folder), where an
// agent can read them. GET returns the file so the studio can show the agent's replies. Nothing else is writable.
function editNotes(): Plugin {
  const root = process.cwd();
  const file = (id: string) => existsSync(join(root, 'productions', id)) ? join('productions', id, 'edit-notes.json') : join('edit-notes', `${id}.json`);
  return {
    name: 'blockfilm-edit-notes',
    configureServer(server) {
      server.middlewares.use('/__edit-notes', (req, res) => {
        const send = (code: number, body: unknown) => { res.statusCode = code; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(body)); };
        if (req.method === 'GET') {
          const id = new URL(req.url || '', 'http://x').searchParams.get('id') || '';
          if (!/^[a-z0-9_-]{1,80}$/i.test(id)) return send(400, { error: 'bad id' });
          const path = join(root, file(id));
          return existsSync(path) ? send(200, JSON.parse(readFileSync(path, 'utf8'))) : send(404, { error: 'none' });
        }
        if (req.method !== 'POST') return send(405, { error: 'method' });
        let raw = '';
        req.on('data', chunk => { raw += chunk; if (raw.length > 1_000_000) req.destroy(); });
        req.on('end', () => {
          try {
            const body = JSON.parse(raw);
            if (!/^[a-z0-9_-]{1,80}$/i.test(body?.projectId) || !Array.isArray(body.notes) || body.notes.length > 500) return send(400, { error: 'bad notes' });
            const rel = file(body.projectId), path = join(root, rel);
            mkdirSync(join(path, '..'), { recursive: true });
            // Keep replies/done flags an agent has written since the studio last loaded them.
            const previous = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : { notes: [] };
            const old = new Map((previous.notes || []).map((n: { id: string }) => [n.id, n]));
            for (const n of body.notes) { const o = old.get(n.id) as { reply?: string; done?: boolean } | undefined; if (o?.reply && !n.reply) n.reply = o.reply; if (o?.done && !n.done && o.reply && !n.reply) n.done = true; }
            const doc = { about: 'Timeline notes from BlockFilm Studio. Each note marks a moment (time/frame) and describes an edit to make. Agents: action open notes, then set "reply" (what you changed) and "done": true.', ...body };
            writeFileSync(path, JSON.stringify(doc, null, 2) + '\n');
            send(200, { path: rel, count: body.notes.length });
          } catch { send(400, { error: 'invalid json' }); }
        });
      });
    },
  };
}

// Dev-only sink for the headless renderer (render.html): writes bytes at an offset into renders/<file>.
function renderOut(): Plugin {
  return {
    name: 'render-out',
    configureServer(server) {
      server.middlewares.use('/__render-out', (req, res) => {
        const url = new URL(req.url || '', 'http://x');
        const file = url.searchParams.get('file') || '', position = Number(url.searchParams.get('position') || 0);
        if (req.method !== 'POST' || !/^[a-z0-9_.-]{1,120}$/i.test(file) || !Number.isSafeInteger(position)) { res.statusCode = 400; res.end(); return; }
        const parts: Buffer[] = [];
        req.on('data', c => parts.push(c));
        req.on('end', () => {
          const dir = join(process.cwd(), 'renders'); mkdirSync(dir, { recursive: true });
          const path = join(dir, file);
          const fd = openSync(path, existsSync(path) && position > 0 ? 'r+' : 'w');
          writeSync(fd, Buffer.concat(parts), 0, undefined, position); closeSync(fd);
          res.end('ok');
        });
      });
    },
  };
}

export default defineConfig({ plugins: [editNotes(), renderOut()], build: { target: 'esnext', rollupOptions: { input: { main: 'index.html', render: 'render.html' } } }, server: { host: '127.0.0.1', port: 5210, strictPort: true } });
