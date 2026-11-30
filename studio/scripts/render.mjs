// Drives render.html in headless Chrome. The studio dev server must be running on 127.0.0.1:5210.
//   node scripts/render.mjs <project-url> <out> [--stills 1,2,3] [--res 1080|720] [--start s --end s]
import { chromium } from 'playwright-core';
const [project, out, ...rest] = process.argv.slice(2);
const opt = k => { const i = rest.indexOf('--' + k); return i >= 0 ? rest[i + 1] : undefined; };
const q = new URLSearchParams({ project, out, res: opt('res') || '1080' });
for (const k of ['stills', 'start', 'end']) if (opt(k)) q.set(k, opt(k));
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', e => console.error('page error:', e.message));
page.on('console', m => { if (m.type() === 'error') console.error('console:', m.text()); });
await page.goto('http://127.0.0.1:5210/render.html?' + q);
let last = '';
for (;;) {
  const s = await page.evaluate(() => window.__status || '');
  if (s !== last) { if (!s.startsWith('Rendering') || /\/\d+$/.test(s) && Number(s.split(' ').at(-1).split('/')[0]) % 300 < 4) console.log(s); last = s; }
  if (s === 'done' || s.startsWith('error')) { if (s.startsWith('error')) process.exitCode = 1; break; }
  await new Promise(r => setTimeout(r, 1000));
}
await browser.close();
