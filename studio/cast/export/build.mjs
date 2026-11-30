// Exports the approved cast previews as rigged GLBs for Studio, plus the shared face-expression atlas.
// Run from studio/: node cast/export/build.mjs   → public/cast/<id>.glb, public/cast/faces.png, public/cast/manifest.json
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const castDir = resolve(here, '..');
const out = resolve(castDir, '../public/cast');
await mkdir(out, { recursive: true });

// Single-character previews: cut before the preview views and hand the root group to the exporter.
const singles = { liam: ['pip', 'pip'], jessica: ['jessica', 'jessica'], rex: ['rex', 'rex'], dot: ['dot', 'dot'] };
// Lineup characters to export (by roster name, lowercase).
const lineupPick = { npcs: ['noah', 'mateo', 'kai', 'owen', 'maya', 'avery', 'brock'], jobs: ['priya', 'gus', 'theo', 'lina', 'helena'] };

const assetPlugin = {
  name: 'assets',
  setup(b) {
    b.onResolve({ filter: /\.(glb|html|jpg|png)\?(url|raw)$/ }, a => ({ path: resolve(a.resolveDir, a.path.replace(/\?(url|raw)$/, '')) }));
    b.onLoad({ filter: /lineup\.ts$/ }, async a => ({
      contents: (await readFile(a.path, 'utf8')).replace('scene.add(actor);', 'scene.add(actor);(globalThis as any).__roots.push(actor);'),
      loader: 'ts',
    }));
  },
};
async function bundle(contents, resolveDir) {
  const r = await build({ stdin: { contents, resolveDir, loader: 'ts' }, bundle: true, format: 'esm', write: false,
    loader: { '.glb': 'dataurl', '.jpg': 'dataurl', '.png': 'dataurl', '.html': 'text' }, plugins: [assetPlugin] });
  return r.outputFiles[0].text;
}

const jobs = [];
for (const [id, [folder, root]] of Object.entries(singles)) {
  let code = await readFile(resolve(castDir, folder, 'preview.ts'), 'utf8');
  code = code.slice(0, code.indexOf('const views:')) + `\n(globalThis as any).__roots.push(${root});\n`;
  jobs.push({ ids: [id], code: await bundle(code, resolve(castDir, folder)) });
}
for (const [folder, names] of Object.entries(lineupPick)) {
  jobs.push({ ids: names, filter: names, code: await bundle(`import './preview.ts';`, resolve(castDir, folder)) });
}

const exporter = await bundle(`
import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { whiteMasks } from './expression/white-masks.mjs';
(globalThis as any).__export = async (filter?: string[]) => {
  const roots: T.Object3D[] = (globalThis as any).__roots;
  const result: Record<string, string> = {};
  for (const root of roots) {
    const id = root.name.toLowerCase() === 'pip' ? 'liam' : root.name.toLowerCase();
    if (filter && !filter.includes(id)) continue;
    root.position.set(0, 0, 0); root.updateMatrixWorld(true);
    // Mark the face decal: the transparent picture plane on the front of the head.
    let face: any, best = 0;
    root.traverse(o => {
      const m = (o as any).material; if (!(o as any).isMesh || !m?.isMeshBasicMaterial || !m.map) return;
      const p = o.position, g = o.geometry as T.PlaneGeometry;
      if (g.type !== 'PlaneGeometry' || p.z < .38 || p.z > .45) return;
      const area = g.parameters.width * g.parameters.height;
      let up = o.parent; let onHead = false;
      while (up) { if (/head|face/i.test(up.name)) onHead = true; up = up.parent; }
      if (onHead && area > best) { best = area; face = o; }
    });
    if (!face) throw new Error('No face decal on ' + id);
    face.name = 'face';
    const glb = await new GLTFExporter().parseAsync(root, { binary: true, onlyVisible: false }) as ArrayBuffer;
    let s = ''; const bytes = new Uint8Array(glb);
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    result[id] = btoa(s);
  }
  return result;
};
// Expression atlas: 25 faces, 5×5 cells of 240 px, cropped from the shared reference sheet. Ink becomes dark lines;
// enclosed eye whites and teeth stay white (same white-fill rules as cast/expression/build.mjs).
(globalThis as any).__faces = async (src: string) => {
  const img = new Image(); img.src = src; await img.decode();
  const c = document.createElement('canvas'); c.width = c.height = 1200;
  const atlas = c.getContext('2d')!;
  const cell = document.createElement('canvas'); cell.width = cell.height = 240;
  const ctx = cell.getContext('2d', { willReadFrequently: true })!;
  const handPainted: Record<number, string[]> = {
    0: ['M198 244Q211 213 231 219Q250 221 255 244Q260 266 231 267Q205 268 198 244Z', 'M279 241Q284 214 305 213Q326 212 336 237Q347 266 310 264Q282 264 279 253Z'],
    1: ['M426 279Q457 294 538 274Q531 293 496 300Q454 304 434 289Z'],
    3: ['M848 240Q850 222 872 218Q892 214 905 233L910 242Q881 251 853 251Q847 251 848 240Z', 'M924 232Q940 211 959 216Q975 219 986 240Q957 245 928 240Z'],
    5: ['M200 459Q199 435 227 433Q251 434 267 469Q241 475 214 474Q198 474 200 459Z', 'M287 466Q298 433 319 430Q340 426 348 453Q356 478 333 477Z'],
  };
  const size = 240;
  for (let n = 0; n < 25; n++) {
    const x = [270, 483, 698, 920, 1142][n % 5], y = [258, 472, 678, 885, 1090][Math.floor(n / 5)];
    ctx.clearRect(0, 0, size, size); ctx.save(); ctx.beginPath(); ctx.arc(120, 120, n >= 5 ? 106 : 113, 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(img, x - 86, y - 86, 172, 172, 0, 0, size, size); ctx.restore();
    const px = ctx.getImageData(0, 0, size, size), d = px.data;
    const visited = new Uint8Array(size * size), keepWhite = new Uint8Array(size * size);
    const isPaper = (p: number) => !d[p * 4 + 3] || Math.min(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]) > 150;
    for (let start = 0; start < visited.length; start++) {
      if (visited[start] || !isPaper(start)) continue;
      const queue = [start]; visited[start] = 1;
      let left = size, right = 0, top = size, bottom = 0, outside = false;
      for (let k = 0; k < queue.length; k++) {
        const p = queue[k], qx = p % size, qy = Math.floor(p / size);
        left = Math.min(left, qx); right = Math.max(right, qx); top = Math.min(top, qy); bottom = Math.max(bottom, qy);
        outside ||= !d[p * 4 + 3];
        for (const q of [qx > 0 ? p - 1 : -1, qx < size - 1 ? p + 1 : -1, qy > 0 ? p - size : -1, qy < size - 1 ? p + size : -1]) {
          if (q < 0 || visited[q] || !isPaper(q)) continue; visited[q] = 1; queue.push(q);
        }
      }
      const width = right - left + 1, height = bottom - top + 1;
      const eye = top >= 48 && bottom <= 154 && width >= 17 && width <= 105 && height >= 7;
      const teeth = top >= 140 && bottom <= 211 && width >= 9 && height >= 4 && width >= height * 1.35 && height <= 27;
      if (!outside && ((eye && !(whiteMasks as any)[n + 1]) || teeth)) for (const p of queue) keepWhite[p] = 1;
    }
    for (let p = 0; p < visited.length; p++) {
      const i = p * 4, ink = 1 - Math.min(d[i], d[i + 1], d[i + 2]) / 255;
      if (keepWhite[p]) d.fill(255, i, i + 4);
      else { d[i + 3] *= ink; d.fill(22, i, i + 3); }
    }
    ctx.putImageData(px, 0, 0);
    const masks = (whiteMasks as any)[n + 1] ?? handPainted[n];
    if (masks) {
      ctx.save(); ctx.globalCompositeOperation = 'destination-over'; ctx.fillStyle = '#fff';
      ctx.scale(size / 172, size / 172); ctx.translate(86 - x, 86 - y);
      for (const shape of masks) ctx.fill(new Path2D(shape), 'evenodd');
      ctx.restore();
    }
    atlas.drawImage(cell, (n % 5) * 240, Math.floor(n / 5) * 240);
  }
  return c.toDataURL('image/png');
};
`, castDir);

const browser = await chromium.launch({ executablePath: process.env.CAST_CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal'] });
const manifest = {};
try {
  for (const job of jobs) {
    const page = await browser.newPage();
    page.on('pageerror', e => console.error('page error:', e.message));
    await page.setContent(`<!doctype html><body><div id="roster"></div><script type="module">globalThis.__roots=[];</script></body>`);
    await page.addScriptTag({ type: 'module', content: exporter });
    await page.addScriptTag({ type: 'module', content: job.code });
    await page.waitForFunction(n => globalThis.__roots?.length >= n, job.ids.length, { timeout: 60000 });
    const files = await page.evaluate(f => globalThis.__export(f), job.filter);
    for (const id of job.ids) {
      if (!files[id]) throw new Error('Missing export for ' + id);
      const buf = Buffer.from(files[id], 'base64');
      await writeFile(resolve(out, id + '.glb'), buf);
      manifest[id] = { file: id + '.glb', bytes: buf.length };
      console.log('exported', id, buf.length);
    }
    await page.close();
  }
  const gallery = await readFile(resolve(castDir, 'expression/index.html'), 'utf8');
  const page = await browser.newPage();
  await page.setContent('<!doctype html><body></body>');
  await page.addScriptTag({ type: 'module', content: exporter });
  await page.waitForFunction(() => globalThis.__faces);
  const png = await page.evaluate(src => globalThis.__faces(src), gallery.match(/data:image\/png;base64,[^"]+/)[0]);
  await writeFile(resolve(out, 'faces.png'), Buffer.from(png.split(',')[1], 'base64'));
  await writeFile(resolve(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log('faces atlas written');
} finally { await browser.close(); }
