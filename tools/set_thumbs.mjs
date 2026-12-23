// One thumbnail per set for the set review page (set-review.html): each set is opened alone in the set page
// (sets.html?set=<dir>, its first saved camera, its default light) in headless Chrome and the picture is saved as
// public/set-thumbs/<dir>.jpg. Needs the dev server (npm run dev, port 5230). Checks the chip before each set and holds
// at 80 °C or above (--max-temp 90 raises that for one run, only when the owner says so). Run outside the sandbox (Chrome and macmon need it).
//   node tools/set_thumbs.mjs [dir ...] [--missing] [--out <folder>] [--port 5230] [--max-temp 80]
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(opt('out', path.join(ROOT, 'public/set-thumbs'))), PORT = opt('port', '5230'), BASE = `http://localhost:${PORT}`;
const MAX = +opt('max-temp', 80), only = args.filter((a, i) => !a.startsWith('--') && !['--out', '--port', '--max-temp'].includes(args[i - 1]));
const { chromium } = await import(path.join(os.homedir(), 'Documents/Higgsfield/roblox-shorts/node_modules/playwright-core/index.mjs'));
const temp = () => { try { const j = JSON.parse(execFileSync('macmon', ['pipe', '-s', '1', '-i', '500'], { encoding: 'utf8' }).trim().split('\n').pop()); return Math.max(j.temp.cpu_temp_avg, j.temp.gpu_temp_avg); } catch { return null; } };
const cool = async () => { for (;;) { const t = temp(); if (t === null) { console.log('heat: cannot read the chip temperature, stopping'); process.exit(1); } if (t < MAX) return t; console.log(`heat: ${t.toFixed(0)} °C, holding until under ${MAX}`); await new Promise(r => setTimeout(r, 120000)); } };

fs.mkdirSync(OUT, { recursive: true });
const all = await (await fetch(`${BASE}/api/sets`)).json();
let todo = only.length ? all.filter(s => only.includes(s.dir)) : all;
if (args.includes('--missing')) todo = todo.filter(s => !fs.existsSync(path.join(OUT, s.dir + '.jpg')));
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--force-color-profile=srgb'] });
const failed = [];
for (const [n, s] of todo.entries()) {
  const t = await cool(), page = await browser.newPage({ viewport: { width: 760, height: 1000 }, deviceScaleFactor: 1 });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  try {
    await page.goto(`${BASE}/sets.html?set=${s.dir}`);
    await page.waitForFunction(() => { const m = document.getElementById('msg'); return /cameras/.test(document.getElementById('sub').textContent) || m.className === 'bad'; }, null, { timeout: 240000 });
    const bad = await page.evaluate(() => document.getElementById('msg').className === 'bad' ? document.getElementById('msg').textContent : '');
    if (bad) throw new Error(bad);
    await page.waitForTimeout(2500);   // late textures
    await page.locator('#view canvas').screenshot({ path: path.join(OUT, s.dir + '.jpg'), type: 'jpeg', quality: 72 });
    console.log(`${n + 1}/${todo.length} ${s.dir} (${t.toFixed(0)} °C)`);
  } catch (e) { failed.push(s.dir); console.log(`${n + 1}/${todo.length} ${s.dir} FAILED: ${String(e.message || e).split('\n')[0]}${errors.length ? ' · ' + errors[0] : ''}`); }
  await page.close();
}
await browser.close();
console.log(`done: ${todo.length - failed.length} pictures in ${OUT}${failed.length ? `, failed: ${failed.join(' ')}` : ''}`);
