// Production render entry point: lock + temperature gate + render.mjs + ffprobe verification.
//   node scripts/render-safe.mjs <project-url> <out.mp4> [--stills a,b] [--res 1080|720] [--start s --end s] [--stall s] [--hot]
// Exit: 0 ok | 1 render or verification failed | 4 another render holds the lock.
// Env: RENDER_LOCK (lock path, default /tmp/roblox-render.lock), RENDER_MJS (render script override, for tests).
import { spawn, spawnSync } from 'node:child_process';
import { openSync, writeSync, closeSync, readFileSync, unlinkSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, basename } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const studio = join(here, '..');
const LOCK = process.env.RENDER_LOCK || '/tmp/roblox-render.lock';
const RENDER = process.env.RENDER_MJS || join(here, 'render.mjs');

const args = process.argv.slice(2).filter(a => a !== '--hot');
const hot = process.argv.includes('--hot');
const [project, outArg, ...rest] = args;
if (!project || !outArg) { console.error('usage: render-safe.mjs <project-url> <out.mp4> [render.mjs flags] [--hot]'); process.exit(1); }
const opt = k => { const i = rest.indexOf('--' + k); return i >= 0 ? rest[i + 1] : undefined; };
// The dev server writes into studio/renders/<file>, so only the file name counts.
const out = basename(outArg);

// --- 1. lock ---
const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
function acquireLock() {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const fd = openSync(LOCK, 'wx');
      writeSync(fd, JSON.stringify({ pid: process.pid, out, started: new Date().toISOString() }));
      closeSync(fd);
      return;
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      let info = {};
      try { info = JSON.parse(readFileSync(LOCK, 'utf8')); } catch {}
      // A lock we can't read a pid from was written by another tool (other agents use free text): never treat it as stale.
      if (!info.pid) {
        let what = '(directory lock, mkdir style)';
        try { what = readFileSync(LOCK, 'utf8').slice(0, 200).trim(); } catch {}   // Codex tools lock with mkdir
        console.error(`render lock ${LOCK} is held by another tool: ${what}. Wait, or remove it if you are sure nothing is rendering.`);
        process.exit(4);
      }
      if (alive(info.pid)) {
        console.error(`render lock held by pid ${info.pid} (out ${info.out}, since ${info.started}). Wait for it to finish.`);
        process.exit(4);
      }
      console.error(`removing stale lock (pid ${info.pid ?? 'unknown'} is not running)`);
      try { unlinkSync(LOCK); } catch {}
    }
  }
  console.error('could not acquire render lock'); process.exit(4);
}
function releaseLock() {
  try { if (JSON.parse(readFileSync(LOCK, 'utf8')).pid === process.pid) unlinkSync(LOCK); } catch {}
}
acquireLock();
process.on('exit', releaseLock);
let child;
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { child?.kill(sig); process.exit(1); });
const die = msg => { console.error('render-safe: ' + msg); process.exit(1); };

// --- 2. temperature gate ---
if (!hot) {
  const r = spawnSync('python3', [join(here, 'chiptemp.py'), '--max', '80', '--wait'], { stdio: 'inherit' });
  if (r.status === 3) {
    console.error('\n!!! WARNING: chip temperature could NOT be read. The 80 C heat check was SKIPPED. Continuing anyway. !!!\n');
  } else if (r.status !== 0) die(`temperature gate failed (exit ${r.status ?? r.signal})`);
}

// --- 3. render ---
const t0 = Date.now();
child = spawn('node', [RENDER, project, out, ...rest], { stdio: 'inherit', cwd: studio });
const code = await new Promise(res => child.on('exit', (c, s) => res(c ?? (s ? 1 : 0))));
if (code !== 0) die(`render.mjs exited with ${code}`);
const wall = (Date.now() - t0) / 1000;

// --- 4. verify ---
const renders = join(studio, 'renders');
const stills = opt('stills');
if (stills) {
  const missing = stills.split(',').map(t => join(renders, `${out}-${Number(t).toFixed(2)}.jpg`)).filter(f => !existsSync(f));
  if (missing.length) die(`missing stills:\n  ${missing.join('\n  ')}`);
  console.log(`ok: ${stills.split(',').length} stills in ${wall.toFixed(0)} s`);
  process.exit(0);
}
const file = join(renders, out);
if (!existsSync(file)) die(`output not found: ${file}`);
const p = spawnSync('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', file], { encoding: 'utf8' });
if (p.status !== 0) die('ffprobe failed: ' + p.stderr);
const info = JSON.parse(p.stdout);
const v = info.streams.find(s => s.codec_type === 'video'), a = info.streams.find(s => s.codec_type === 'audio');
const problems = [];
if (v?.codec_name !== 'h264') problems.push(`video codec ${v?.codec_name ?? 'missing'} (want h264)`);
if (a?.codec_name !== 'aac') problems.push(`audio codec ${a?.codec_name ?? 'missing'} (want aac)`);
const res = Number(opt('res') || 1080), long = Math.round(res * 16 / 9);
const want = v && v.width > v.height ? { w: long, h: res } : { w: res, h: long };   // 16:9 projects render landscape
if (v && (v.width !== want.w || v.height !== want.h)) problems.push(`size ${v.width}x${v.height} (want ${want.w}x${want.h})`);
const dur = Number(info.format.duration);
if (opt('start') !== undefined && opt('end') !== undefined) {
  const exp = Number(opt('end')) - Number(opt('start'));
  if (Math.abs(dur - exp) > 0.1) problems.push(`duration ${dur.toFixed(2)} s (want ${exp.toFixed(2)} +/- 0.1)`);
}
const mb = statSync(file).size / 1e6;
console.log(`${problems.length ? 'FAIL' : 'ok'}: ${out} ${mb.toFixed(1)} MB, ${dur.toFixed(2)} s, wall ${wall.toFixed(0)} s, ${(dur / wall).toFixed(2)}x realtime`);
if (problems.length) die(problems.join('; '));
