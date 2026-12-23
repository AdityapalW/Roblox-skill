// Render an episode to MP4, frame by frame (deterministic), with the sound mixed in. ONLY when the owner says "render".
//   node tools/render.mjs <episode id> [--width 1080] [--ratio 9:16|16:9] [--speed 1.1] [--from s] [--to s] [--fps 60] [--workers 2]
// --ratio 16:9 renders the landscape film: a wide picture, no captions and the cinematic look (skill/notes/landscape.md).
// Landscape files are named _16x9, so they never overwrite the portrait master.
// Needs the dev server (npm run dev, port 5230) and runs outside the Bash sandbox (headless Chrome + localhost).
// It refuses to start at or above 80 °C (macmon) and checks again between segments. Output: episodes/<id>/out/<id>_<w>[_range]_x<speed>.mp4
// --speed 1.1 plays the whole film 1.1x faster: frame f shows time f / fps * speed and the mix is sped up without a pitch change.
// Sound: voice (episode sound.voice) at 0 dB, beds at their own dB (a legacy `sound.music` bed sits `sound.under` + 4
// under the voice), effects at db - 4; then the whole bus is lifted to LUFS below and true-peak limited.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawn, spawnSync, execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = await import(path.join(os.homedir(), 'Documents/Higgsfield/roblox-shorts/node_modules/playwright-core/index.mjs'));
// a flag's value is never the episode id ('--ratio 16:9')
const args = process.argv.slice(2), id = args.find((a, i) => !a.startsWith('--') && isNaN(+a) && !args[i - 1]?.startsWith('--')), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? +args[i + 1] : d; };
if (!id) { console.error('usage: node tools/render.mjs <episode id> [--width 1080] [--ratio 16:9] [--speed 1.1] [--from s] [--to s]'); process.exit(2); }
const arg = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; }, RATIO = arg('ratio', '9:16');
if (RATIO !== '9:16' && RATIO !== '16:9') { console.error(`--ratio must be 9:16 or 16:9 (got ${RATIO})`); process.exit(2); }
const LAND = RATIO === '16:9';
const W = opt('width', LAND ? 1920 : 1080), H = Math.round(W * (LAND ? 9 / 16 : 16 / 9) / 2) * 2, FPS = opt('fps', 60), SPEED = opt('speed', 1), WK = opt('workers', 2), PORT = opt('port', 5230);
const temp = () => { try { const j = JSON.parse(execFileSync('macmon', ['pipe', '-s', '1', '-i', '500'], { encoding: 'utf8' }).trim().split('\n').pop()); return Math.max(j.temp.cpu_temp_avg, j.temp.gpu_temp_avg); } catch { return null; } };
const cool = async (when) => { for (;;) { const t = temp(); if (t === null) { console.log(`heat: cannot read the chip temperature (${when})`); return; } if (t < 80) { console.log(`heat: ${t.toFixed(0)} °C (${when})`); return; } console.log(`heat: ${t.toFixed(0)} °C, holding until it is under 80 (${when})`); await new Promise(r => setTimeout(r, 120000)); } };
await cool('before the render');
const ARGS = ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--font-render-hinting=none', '--force-color-profile=srgb'];
const open = async () => { const browser = await chromium.launch({ args: ARGS }), page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('pageerror', e => { console.error('[page error]', e.message); process.exit(1); });
  await page.goto(`http://localhost:${PORT}/render.html?ep=${id}&w=${W}&h=${H}`); await page.waitForFunction(() => window.READY === true || window.ERROR, null, { timeout: 300000 });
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
if (SOUND.voice) add(pub(SOUND.voice), [], 'aresample=48000,volume=0dB' + (SOUND.voiceAt > 0 ? `,adelay=${Math.round(SOUND.voiceAt * 1000)}:all=1` : ''));   // voiceAt: as engine/audio.js
const beds = (SOUND.beds ?? (SOUND.bed ? [SOUND.bed] : [])).filter(b => b?.file).map(b => ({ at: 0, offset: 0, db: -18, fadeIn: 0, fadeOut: 0, loop: true, ...b, end: b.end ?? DUR }));   // audio clips (2026-12-14, ep7): as engine/audio.js plays them
const music = SOUND.beds || SOUND.bed ? null : SOUND.music === undefined ? 'background_loop' : SOUND.music;
for (const bed of beds) { const f = bed.file.startsWith('/') ? path.join(ROOT, bed.file) : path.join(ROOT, 'public/audio/music', bed.file + '.mp3'), len = Math.max(0.05, bed.end - bed.at);
  add(f, [], `aresample=48000,atrim=start=${bed.offset},asetpts=PTS-STARTPTS${bed.loop ? ',aloop=loop=-1:size=2147483647' : ''},atrim=0:${len.toFixed(3)},volume=${bed.db}dB`
    + (bed.fadeIn > 0 ? `,afade=t=in:st=0:d=${bed.fadeIn}` : '') + (bed.fadeOut > 0 ? `,afade=t=out:st=${Math.max(0, len - bed.fadeOut).toFixed(3)}:d=${bed.fadeOut}` : '') + `,adelay=${Math.round(bed.at * 1000)}:all=1`); }
if (music) add(path.join(ROOT, 'public/audio/music', music + '.mp3'), ['-stream_loop', '-1'], `aresample=48000,volume=${-(SOUND.under ?? 12) - (SOUND.voice ? 4 : 0)}dB,atrim=0:${DUR.toFixed(2)}`);
for (const s of SOUNDS) add(path.join(ROOT, 'public/audio/sfx', s.sfx + '.wav'), [], `aresample=48000,volume=${s.db - 4}dB,adelay=${Math.round(s.t * 1000)}:all=1`);
const tempo = SPEED === 1 ? '' : `,atempo=${SPEED}`, range = T0 > 0 || T1 < DUR ? `_${T0}-${T1}` : '';
const LUFS = -16;   // integrated-loudness target. Judgement, not a standard: YouTube turns loud content down toward -14 and does not lift quiet content, and TikTok and Instagram publish no figure. At this crest factor -14 costs real limiting.
const mix = `${mixIn.join('')}amix=inputs=${mixIn.length}:normalize=0:duration=longest`;
// Loudness: one gain on the whole bus, so every stem keeps the balance the owner approved, and every episode lands on the
// same target whatever its voice take measured (takes vary about 3 LU). Measured on the full mix, before the range trim,
// so a preview range and the final film get the same gain. The limiter is oversampled and level=0 on purpose: alimiter's
// auto level is ON by default and rescales by 1/limit, so `limit` alone is a 0 dBFS ceiling plus hidden gain.
fs.writeFileSync(path.join(seg, 'measure.txt'), [...filters, `${mix},ebur128=framelog=verbose[m]`].join(';\n'));
const ebu = spawnSync('ffmpeg', ['-v', 'info', '-i', path.join(seg, 'video.mp4'), ...inputs, '-/filter_complex', path.join(seg, 'measure.txt'), '-map', '[m]', '-f', 'null', '-'], { encoding: 'utf8' });
const heard = ebu.status === 0 ? +((String(ebu.stderr).match(/I:\s+(-?\d+\.\d+)\s+LUFS/g) ?? []).at(-1)?.match(/-?\d+\.\d+/)?.[0] ?? NaN) : NaN;   // a crashed probe that had already logged would read as a plausible wrong number
const GAIN = Number.isFinite(heard) ? Math.min(10, Math.max(-6, LUFS - heard + 0.5)) : 0;   // +0.5: the limiter eats about that much. Clamped, so a mix past the cap lands short of the target.
console.log(Number.isFinite(heard) ? `mix: ${heard.toFixed(1)} LUFS, ${GAIN >= 0 ? '+' : ''}${GAIN.toFixed(1)} dB aiming at ${LUFS}` : 'mix: could not measure the loudness, leaving the gain at 0 dB');
filters.push(`${mix},atrim=${T0}:${T1},asetpts=PTS-STARTPTS${tempo},volume=${GAIN.toFixed(2)}dB,aresample=192000,alimiter=limit=0.841:level=0,aresample=48000[out]`);
const out = path.join(outDir, `${id}_${W}${LAND ? '_16x9' : ''}${range}${SPEED === 1 ? '' : '_x' + SPEED}.mp4`);
fs.writeFileSync(path.join(seg, 'filter.txt'), filters.join(';\n'));
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(seg, 'video.mp4'), ...inputs, '-/filter_complex', path.join(seg, 'filter.txt'), '-map', '0:v', '-map', '[out]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', out]);
fs.rmSync(seg, { recursive: true, force: true });
console.log(`done: ${out} · ${W}×${H} · ${FPS} fps · ${((T1 - T0) / SPEED).toFixed(1)} s · rendered in ${((Date.now() - tStart) / 1000).toFixed(0)} s`);
process.exit(0);
