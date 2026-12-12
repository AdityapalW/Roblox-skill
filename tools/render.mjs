// Render an episode to MP4, frame by frame (deterministic), with the sound mixed in. ONLY when the owner says "render".
//   node tools/render.mjs <episode id> [--width 1080] [--speed 1.1] [--from s] [--to s] [--fps 60] [--workers 2]
// Needs the dev server (npm run dev, port 5230) and runs outside the Bash sandbox (headless Chrome + localhost).
// It refuses to start at or above 80 °C (macmon) and checks again between segments. Output: episodes/<id>/out/<id>_<w>[_range]_x<speed>.mp4
// --speed 1.1 plays the whole film 1.1x faster: frame f shows time f / fps * speed and the mix is sped up without a pitch change.
// Sound: voice (episode sound.voice) at 0 dB, music bed looped `sound.under` (12) dB under it, effects at their own dB.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawn, execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = await import(path.join(os.homedir(), 'Documents/Higgsfield/roblox-shorts/node_modules/playwright-core/index.mjs'));
const args = process.argv.slice(2), id = args.find(a => !a.startsWith('--') && isNaN(+a)), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? +args[i + 1] : d; };
if (!id) { console.error('usage: node tools/render.mjs <episode id> [--width 1080] [--speed 1.1] [--from s] [--to s]'); process.exit(2); }
const W = opt('width', 1080), H = Math.round(W * 16 / 9 / 2) * 2, FPS = opt('fps', 60), SPEED = opt('speed', 1), WK = opt('workers', 2), PORT = opt('port', 5230);
const temp = () => { try { const j = JSON.parse(execFileSync('macmon', ['pipe', '-s', '1', '-i', '500'], { encoding: 'utf8' }).trim().split('\n').pop()); return Math.max(j.temp.cpu_temp_avg, j.temp.gpu_temp_avg); } catch { return null; } };
const cool = async (when) => { for (;;) { const t = temp(); if (t === null) { console.log(`heat: cannot read the chip temperature (${when})`); return; } if (t < 80) { console.log(`heat: ${t.toFixed(0)} °C (${when})`); return; } console.log(`heat: ${t.toFixed(0)} °C, holding until it is under 80 (${when})`); await new Promise(r => setTimeout(r, 120000)); } };
await cool('before the render');
const ARGS = ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--font-render-hinting=none', '--force-color-profile=srgb'];
const open = async () => { const browser = await chromium.launch({ args: ARGS }), page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('pageerror', e => { console.error('[page error]', e.message); process.exit(1); });
  await page.goto(`http://localhost:${PORT}/render.html?ep=${id}&w=${W}`); await page.waitForFunction(() => window.READY === true || window.ERROR, null, { timeout: 300000 });
  const err = await page.evaluate(() => window.ERROR); if (err) { console.error(err); process.exit(1); } return { browser, page }; };
const probe = await open(), { DUR, SOUNDS, SOUND } = await probe.page.evaluate(() => ({ DUR: window.DUR, SOUNDS: window.SOUNDS, SOUND: window.SOUND }));
const T0 = opt('from', 0), T1 = Math.min(DUR, opt('to', DUR)), TOTAL = Math.round((T1 - T0) / SPEED * FPS), outDir = path.join(ROOT, 'episodes', id, 'out'); fs.mkdirSync(outDir, { recursive: true });
const seg = fs.mkdtempSync(path.join(outDir, '.segs-')), per = Math.ceil(TOTAL / WK), tStart = Date.now(); let done = 0;
console.log(`${id}: ${T0.toFixed(1)}–${T1.toFixed(1)} s at ${SPEED}x → ${TOTAL} frames · ${W}×${H} · ${FPS} fps · ${WK} workers`);
await Promise.all([...Array(WK)].map(async (_, w) => {
  const a = w * per, b = Math.min(TOTAL, a + per); if (a >= b) return;
  const { browser, page } = w === 0 ? probe : await open();
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', `seg_${w}.mp4`], { cwd: seg, stdio: ['pipe', 'inherit', 'inherit'] });
  const closed = new Promise(r => ff.on('close', r));
  for (let f = a; f < b; f++) {
    await page.evaluate(t => window.render(t), T0 + f / FPS * SPEED);
    const buf = await page.screenshot({ type: 'jpeg', quality: 94 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (++done % 600 === 0) { console.log(`frame ${done}/${TOTAL}  ${((Date.now() - tStart) / 1000).toFixed(0)} s`); if (w === 0) await cool('during the render'); }
  }
  ff.stdin.end(); const code = await closed; await browser.close(); if (code !== 0) { console.error(`ffmpeg failed in worker ${w}`); process.exit(1); }
}));
fs.writeFileSync(path.join(seg, 'list.txt'), [...Array(WK)].map((_, w) => w * per < TOTAL ? `file 'seg_${w}.mp4'` : '').filter(Boolean).join('\n'));
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', 'list.txt', '-c', 'copy', 'video.mp4'], { cwd: seg });
// the mix: voice, looped music bed under it, effects at their times; then the speed change and the range
const pub = p => path.join(ROOT, p.startsWith('/episodes/') ? '.' : 'public', p), inputs = [], filters = [], mixIn = [];
const add = (file, pre, chain) => { inputs.push(...pre, '-i', file); const n = inputs.filter(x => x === '-i').length; /* input 0 is the picture */ filters.push(`[${n}:a]${chain}[a${n}]`); mixIn.push(`[a${n}]`); };
if (SOUND.voice) add(pub(SOUND.voice), [], 'aresample=48000,volume=0dB');
const music = SOUND.music === undefined ? 'background_loop' : SOUND.music;
if (music) add(path.join(ROOT, 'public/audio/music', music + '.mp3'), ['-stream_loop', '-1'], `aresample=48000,volume=${-(SOUND.under ?? 12) - (SOUND.voice ? 4 : 0)}dB,atrim=0:${DUR.toFixed(2)}`);
for (const s of SOUNDS) add(path.join(ROOT, 'public/audio/sfx', s.sfx + '.wav'), [], `aresample=48000,volume=${s.db - 4}dB,adelay=${Math.round(s.t * 1000)}:all=1`);
const tempo = SPEED === 1 ? '' : `,atempo=${SPEED}`, range = T0 > 0 || T1 < DUR ? `_${T0}-${T1}` : '';
filters.push(`${mixIn.join('')}amix=inputs=${mixIn.length}:normalize=0:duration=longest,atrim=${T0}:${T1},asetpts=PTS-STARTPTS${tempo},alimiter=limit=0.95[out]`);
const out = path.join(outDir, `${id}_${W}${range}${SPEED === 1 ? '' : '_x' + SPEED}.mp4`);
fs.writeFileSync(path.join(seg, 'filter.txt'), filters.join(';\n'));
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(seg, 'video.mp4'), ...inputs, '-/filter_complex', path.join(seg, 'filter.txt'), '-map', '0:v', '-map', '[out]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', out]);
fs.rmSync(seg, { recursive: true, force: true });
console.log(`done: ${out} · ${W}×${H} · ${FPS} fps · ${((T1 - T0) / SPEED).toFixed(1)} s · rendered in ${((Date.now() - tStart) / 1000).toFixed(0)} s`);
process.exit(0);
