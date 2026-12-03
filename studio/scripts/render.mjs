// Drives render.html in headless Chrome. The studio dev server must be running on 127.0.0.1:5210.
//   node scripts/render.mjs <project-url> <out> [--stills 1,2,3] [--res 1080|720] [--start s --end s] [--stall 120]
// Exits 1 on render error, page crash/close, or no status change for --stall seconds.
import { chromium } from 'playwright-core';
const [project, out, ...rest] = process.argv.slice(2);
const opt = k => { const i = rest.indexOf('--' + k); return i >= 0 ? rest[i + 1] : undefined; };
const STUDIO = 'http://127.0.0.1:5210';
const stallMs = Number(opt('stall') || 120) * 1000;
const fail = msg => { console.error('render failed: ' + msg); process.exit(1); };
// Fail fast with a hint if the dev server is down.
await fetch(STUDIO + '/render.html', { signal: AbortSignal.timeout(5000) }).catch(() => fail(`dev server not reachable at ${STUDIO}. Start it: cd studio && npm run dev`));
const q = new URLSearchParams({ project, out, res: opt('res') || '1080' });
if (rest.includes('--syncprobe')) q.set('syncprobe', '1');
for (const k of ['stills', 'start', 'end']) if (opt(k)) q.set(k, opt(k));
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('crash', () => fail('page crashed'));
let finished = false;
page.on('close', () => finished || fail('page closed unexpectedly'));
page.on('pageerror', e => console.error('page error:', e.message));
page.on('console', m => { if (m.type() === 'error') console.error('console:', m.text()); });
await page.goto('http://127.0.0.1:5210/render.html?' + q);
// Progress line every ~5%: "Rendering frames n/total".
function progress(s) {
  const m = /^Rendering frames (\d+)\/(\d+)/.exec(s);
  if (!m) return;
  const n = Number(m[1]), total = Number(m[2]), pct = n / total * 100;
  if (pct < nextPct) return;
  nextPct = Math.floor(pct / 5) * 5 + 5;
  const el = (Date.now() - t0) / 1000, fps = n / el;
  console.log(`progress ${pct.toFixed(0)}% ${n}/${total} frames, ${fps.toFixed(1)} fps, elapsed ${el.toFixed(0)} s, ETA ${((total - n) / fps).toFixed(0)} s`);
}
let last = '', lastChange = Date.now(), nextPct = 5;
const t0 = Date.now();
for (;;) {
  const s = await page.evaluate(() => window.__status || '');
  if (s !== last) { lastChange = Date.now(); progress(s); if (!s.startsWith('Rendering') || /\/\d+$/.test(s) && Number(s.split(' ').at(-1).split('/')[0]) % 300 < 4) console.log(s); last = s; }
  if (s === 'done' || s.startsWith('error')) { if (s.startsWith('error')) process.exitCode = 1; break; }
  if (Date.now() - lastChange > stallMs) fail(`stalled: status "${last}" unchanged for ${stallMs / 1000} s`);
  await new Promise(r => setTimeout(r, 1000));
}
// Timing summary written by src/export.ts (movie renders only).
const perf = await page.evaluate(() => window.__perf).catch(() => null);
if (perf?.frames) {
  const ms = k => (perf[k] / perf.frames).toFixed(2);
  console.log(`gpu: ${perf.gpu}`);
  if (perf.heapStart) console.log(`js heap: ${(perf.heapStart / 1e6).toFixed(0)} MB at first frame, ${(perf.heapEnd / 1e6).toFixed(0)} MB at last`);
  console.log(`frames ${perf.frames} in ${(perf.wall / 1000).toFixed(1)} s = ${(perf.frames / perf.wall * 1000).toFixed(1)} fps | ms/frame evaluate ${ms('evaluate')} draw ${ms('draw')} copy+caption ${ms('copy')} encode ${ms('encode')} audio ${ms('audio')}`);
}
finished = true;
await browser.close();
