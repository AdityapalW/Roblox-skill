// One queue for headless pages when many chats work at once: as many browsers as the chip's temperature allows, and none starts at 80 C or above.
// Used by tools/draft-qc.mjs, tools/draft-props.mjs and tools/draft-env.mjs. Outside the Bash sandbox (Chrome, macmon, localhost:5230).
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOST = 5, DIR = path.join(ROOT, '.cache/draft-slots'), sleep = ms => new Promise(r => setTimeout(r, ms)), slotFile = i => path.join(DIR, 'slot-' + i);
const pagesAt = t => t === null ? 3 : t < 68 ? 5 : t < 74 ? 4 : t < 80 ? 3 : 0;   // coordinator, 2026-12-22
const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
// a lock is a file holding its owner's process id; one left by a dead process is taken over
function take(file) { try { fs.writeFileSync(file, String(process.pid), { flag: 'wx' }); return true; } catch { let pid; try { pid = +fs.readFileSync(file, 'utf8'); } catch { return false; } if (pid && !alive(pid)) { try { fs.unlinkSync(file); } catch {} } return false; } }
export async function lock(name, fn) { fs.mkdirSync(DIR, { recursive: true }); const f = path.join(DIR, name); while (!take(f)) await sleep(200); try { return await fn(); } finally { fs.rmSync(f, { force: true }); } }
export const temp = () => { try { const j = JSON.parse(execFileSync('macmon', ['pipe', '-s', '1', '-i', '500'], { encoding: 'utf8' }).trim().split('\n').pop()); return Math.max(j.temp.cpu_temp_avg, j.temp.gpu_temp_avg); } catch { return null; } };
// one reading serves every waiting chat for five seconds
function chip() { const f = path.join(DIR, 'chip.json'); try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); if (Date.now() - j.at < 5000) return j.t; } catch {} const t = temp(); try { fs.writeFileSync(f + process.pid, JSON.stringify({ t, at: Date.now() })); fs.renameSync(f + process.pid, f); } catch {} return t; }
// Chats that want the machine to themselves for a moment (a frame rate means nothing while other pages draw) leave a file solo-<pid>. While one is there no new
// page starts. Such a chat keeps its own slot but draws nothing, so others that also wait count it as quiet: two of them can never wait for each other.
const wanting = () => fs.readdirSync(DIR).filter(f => /^solo-\d+$/.test(f)).map(f => +f.slice(5)).filter(pid => alive(pid) || fs.rmSync(path.join(DIR, 'solo-' + pid), { force: true }));
const drawing = () => Array.from({ length: MOST }, (_, i) => { try { return +fs.readFileSync(slotFile(i), 'utf8') || -1; } catch { return 0; } }).filter(pid => pid && pid !== process.pid && (pid < 0 || alive(pid)) && !wanting().includes(pid));
async function cool() { for (let t, n = 0; (t = chip()) !== null && t >= 80; n++) { if (n % 4 === 0) console.log(`chip at ${t.toFixed(0)} C, waiting for under 80`); await sleep(15000); } }
async function solo(work) {   // the third thing withPage hands to fn: await solo(() => measure). Load and warm up the page before calling it; keep the work short.
  const flag = path.join(DIR, 'solo-' + process.pid); fs.writeFileSync(flag, '');
  try { return await lock('gate', async () => { for (let n = 0, busy; (busy = drawing().length); n++) { if (n % 30 === 0) console.log(`waiting for ${busy} other page(s) to finish before measuring`); await sleep(1000); } await cool(); return await work(); }); } finally { fs.rmSync(flag, { force: true }); }
}
export async function withPage(url, fn, { width = 540, height = 960 } = {}) {
  fs.mkdirSync(DIR, { recursive: true }); let slot, said = 0;
  while (!slot) {
    const t = chip(), n = wanting().length ? 0 : pagesAt(t);
    for (let i = 0; i < n && !slot; i++) if (take(slotFile(i))) slot = slotFile(i);
    if (slot && wanting().length) { fs.rmSync(slot, { force: true }); slot = null; }   // someone asked for the machine in the same instant
    if (!slot) { if (said++ % 40 === 0) console.log(t >= 80 ? `chip at ${t.toFixed(0)} C, waiting for under 80` : 'waiting for a free page slot'); await sleep(2000 + Math.random() * 1000); }
  }
  let browser; const free = () => { if (slot) fs.rmSync(slot, { force: true }); slot = null; }; process.on('exit', () => { free(); fs.rmSync(path.join(DIR, 'solo-' + process.pid), { force: true }); }); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
  try {
    const { chromium } = await import(path.join(os.homedir(), 'Documents/Higgsfield/roblox-shorts/node_modules/playwright-core/index.mjs'));
    browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--font-render-hinting=none', '--force-color-profile=srgb'] });
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 }), errors = [];
    page.on('pageerror', e => errors.push('PAGE ' + e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text().slice(0, 300))); page.on('response', r => r.status() >= 400 && errors.push(r.status() + ' ' + r.url()));
    await page.routeWebSocket(/(localhost|127\.0\.0\.1):5230/, () => {});   // no live reload: another chat saving a module must not restart this page
    await page.goto('http://localhost:5230' + url); return await fn(page, errors, solo);
  } finally { await browser?.close(); free(); }
}
