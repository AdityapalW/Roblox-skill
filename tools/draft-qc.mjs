// Check a draft episode and make its contact sheets, through the shared queue. Never makes a video.
//   node tools/draft-qc.mjs <episode id>                      errors, shot check, clipping, covered faces, flicker, jumps; review/sheet-N.jpg (two stills a shot)
//   node tools/draft-qc.mjs <episode id> --at 1.2,3.4,5       only stills at those times, larger: review/at.jpg   (--land: 16:9)
//   node tools/draft-qc.mjs <episode id> --js file.js         run file.js as an async function body with (E = engine, T = three) and print what it returns
//   node tools/draft-qc.mjs <episode id> --split               the same full check in pages side by side (through the shared queue): use this one, it is several times faster
//   node tools/draft-qc.mjs <episode id> --only flicker,jumps  only these parts: shots bodies faces heads laura flicker path jumps sheets
// Outside the Bash sandbox, with the dev server on 5230.
import fs from 'node:fs'; import path from 'node:path'; import { withPage, ROOT } from './draft-page.mjs';
const a = process.argv.slice(2), opt = k => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : undefined; }, id = a[0], land = a.includes('--land');
if (!id || id.startsWith('--')) { console.error('usage: node tools/draft-qc.mjs <episode id> [--at t,t] [--land] [--js file.js]'); process.exit(2); }
const only = opt('only')?.split(','), on = k => !only || only.includes(k);
if (a.includes('--split')) {   // every part is its own process and its own page, so nothing is shared between them; printed in the usual order
  const { spawn } = await import('node:child_process'), groups = ['shots,faces,flicker', 'bodies 0/4', 'bodies 1/4', 'bodies 2/4', 'bodies 3/4', 'heads,laura,path,jumps,sheets'], t0 = Date.now();   // bodies is nine tenths of the work: its scenes are dealt out
  const res = await Promise.all(groups.map(g => new Promise(done => { const c = spawn(process.execPath, [process.argv[1], id, '--only', g.split(' ')[0], ...(g.includes('/') ? ['--part', g.split(' ')[1]] : [])], { stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; c.stdout.on('data', d => out += d); c.stderr.on('data', d => out += d); c.on('close', code => done({ g, out, code, s: (Date.now() - t0) / 1000 })); })));
  const B = res.filter(r => r.g.startsWith('bodies') && !r.code), rows = B.flatMap(r => r.out.split('\n').filter(l => /^  shot /.test(l))), at = l => +l.match(/@([\d.]+)s/)[1];
  for (const [i, r] of res.entries()) { if (B.includes(r)) continue; console.log(i && !r.code ? r.out.split('\n').slice(1).join('\n') : r.out); }
  console.log(`\nbodies inside things: ${rows.length || 'none'}${B.length < 4 ? '  (INCOMPLETE: a part failed, see above)' : ''}`); for (const l of rows.sort((x, y) => at(x) - at(y))) console.log(l);
  console.log(res.map(r => `${r.g} ${r.s.toFixed(0)} s${r.code ? ' FAILED' : ''}`).join(' · ')); process.exit(res.some(r => r.code) ? 1 : 0);
}
const dir = path.join(ROOT, 'episodes', id), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), size = land ? { width: 960, height: 540 } : { width: 540, height: 960 };
const code = await withPage(`/render.html?ep=${id}&w=${size.width}&h=${size.height}`, async (p, errors) => {
  await p.waitForFunction(() => window.READY === true || window.ERROR, null, { timeout: 240000 });
  const err = await p.evaluate(() => window.ERROR); if (err) { console.log('DOES NOT LOAD\n' + err.slice(0, 1200)); return 1; }
  if (opt('js')) { const r = await p.evaluate(async src => { const T = await import('/node_modules/three/build/three.module.js'); window.E = window.engine; window.T = T; return await (new (Object.getPrototypeOf(async () => {}).constructor)('E', 'T', src))(window.engine, T); }, fs.readFileSync(opt('js'), 'utf8')); console.log(typeof r === 'string' ? r : JSON.stringify(r, null, 1)); if (errors.length) console.log('page errors', errors.slice(0, 8)); return 0; }
  fs.mkdirSync(path.join(dir, 'review'), { recursive: true });
  const sheet = async (list, cols, w, out) => { const url = await p.evaluate(async ({ list, cols, w }) => { const E = window.engine, h = Math.round(w * E.canvas.height / E.canvas.width), c = Object.assign(document.createElement('canvas'), { width: cols * (w + 6), height: Math.ceil(list.length / cols) * (h + 30) }), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000'; g.font = '600 17px sans-serif';
      for (const [i, [t, label]] of list.entries()) { E.render(t); E.render(t); const x = i % cols * (w + 6), y = Math.floor(i / cols) * (h + 30); g.fillText(label, x + 4, y + 20); g.drawImage(E.canvas, x, y + 26, w, h); await new Promise(r => setTimeout(r)); } return c.toDataURL('image/jpeg', 0.86); }, { list, cols, w });
    fs.writeFileSync(path.join(dir, 'review', out), Buffer.from(url.split(',')[1], 'base64')); console.log(`wrote episodes/${id}/review/${out}`); };
  if (opt('at')) { await sheet(opt('at').split(',').map(t => [+t, (+t).toFixed(2) + ' s']), land ? 2 : 4, land ? 760 : 400, 'at.jpg'); if (errors.length) console.log('page errors', errors.slice(0, 8)); return 0; }
  const info = await p.evaluate(() => { const E = window.engine; return { duration: E.duration, shots: E.shots.map(s => [s.t0, s.t1 ?? E.duration]) }; });
  console.log(`${id}: ${info.duration.toFixed(1)} s, ${info.shots.length} shots, page errors: ${errors.length ? errors.slice(0, 8).join(' | ') : 'none'}`);
  const say = (name, list) => { console.log(`\n${name}: ${list.length || 'none'}`); for (const l of list.slice(0, 40)) console.log('  ' + l); if (list.length > 40) console.log(`  … ${list.length - 40} more`); };
  const run = (name, f, arg) => p.evaluate(f, arg).then(l => say(name, l), e => say(name + ' FAILED TO RUN', [e.message.slice(0, 300)]));
  await p.evaluate(read('episodes/ep5/qc-clip.js').replace('nonCast.push(o);', 'if ((o.geometry.index ?? o.geometry.attributes.position).count > 120000) return; nonCast.push(o);')); await p.evaluate(read('episodes/ep7/qc-face.js').replace('frac 0.25 out.push(', 'frac 0.25\n out.push('));   // a comment in that file swallowed the line, so its ray was never aimed
  // long camera moves are audited in slices of about 1.5 s, or the audits would look at two moments of a ten second shot
  await p.evaluate(() => { const E = window.engine; window._shots = E.shots; window.slice = () => { E.shots = window._shots.flatMap(s => { const end = s.t1 ?? E.duration, n = s.path ? Math.max(1, Math.round((end - s.t0) / 1.5)) : 1; return Array.from({ length: n }, (_, i) => ({ ...s, t0: s.t0 + (end - s.t0) * i / n, t1: s.t0 + (end - s.t0) * (i + 1) / n, cut: i ? undefined : s.cut })); }); }; window.whole = () => { E.shots = window._shots; }; });
  const lines = r => Array.isArray(r) ? r.map(x => typeof x === 'string' ? x : JSON.stringify(x)) : String(r ?? '').split('\n').filter(Boolean);
  await p.evaluate(() => window.slice());
  if (on('shots')) await run('shot check', () => window.engine.check().map(o => `${o.t.toFixed(2)} s ${o.level}: ${o.text}`));
  for (const [name, fn] of [['bodies inside things', 'clip'], ['covered or tight faces', 'faces']]) { if (!on(fn === 'clip' ? 'bodies' : 'faces')) continue; const part = fn === 'clip' && opt('part')?.split('/').map(Number); if (part) await p.evaluate(([k, n]) => { window.E_all = window.engine.shots; window.engine.shots = window.E_all.filter((_, i) => i % n === k); }, part); const r = await p.evaluate(f => window[f](), fn).then(lines, e => ['FAILED TO RUN ' + e.message.slice(0, 200)]); if (part) { if (r.some(l => l.startsWith('FAILED'))) { console.log(r.join('\n')); return 1; } for (const l of r) console.log('  ' + l); await p.evaluate(() => { window.engine.shots = window.E_all; }); } else say(name, r); }
  for (const [name, f] of [['heads near an edge, under the caption, turned away or too close', 'tools/draft-heads.js'], ['Laura inside things, and covered faces', 'tools/draft-laura.js']]) {
    if (!on(f.includes('laura') ? 'laura' : 'heads')) continue;
    if (f.includes('laura') && !(await p.evaluate(() => !!window.engine.actors.laura))) continue;
    await run(name, async src => { const T = await import('/node_modules/three/build/three.module.js'); const r = await (new (Object.getPrototypeOf(async () => {}).constructor)('E', 'T', src))(window.engine, T); return String(r).split('\n').filter(l => l && !/^(all heads fine|Laura is inside nothing)/.test(l)); }, read(f)); }
  // pixels that flip between two instants 0.6 ms apart: two surfaces in one plane
  if (on('flicker')) await run('flicker (pixels of 230400)', async () => { const E = window.engine, c = Object.assign(document.createElement('canvas'), { width: 360, height: 640 }), g = c.getContext('2d', { willReadFrequently: true }), out = [], grab = t => { E.render(t); g.drawImage(E.canvas, 0, 0, 360, 640); return g.getImageData(0, 0, 360, 640).data; };
    const fx = t => E.shots.some(s => (s.cut === 'tear' || s.cut === 'glitch') && t > s.t0 - 0.3 && t < s.t0 + 0.5);
    for (const s of E.shots) for (const u of [0.35, 0.8]) { const t = s.t0 + ((s.t1 ?? E.duration) - s.t0) * u; if (fx(t)) continue; const A = grab(t), B = grab(t + 0.0006); let n = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 70) n++; if (n > 40) out.push(`shot ${s.index + 1} at ${t.toFixed(2)}: ${n}`); await new Promise(r => setTimeout(r)); } return out; });
  await p.evaluate(() => window.whole());
  if (on('path')) await run('camera path (through things, too near a person, too fast)', async () => { window.E = window.engine; window.T = await import('/node_modules/three/build/three.module.js'); const q = await import('/episodes/ep13/qc-tools.js'); const all = [...q.pathAudit(0.1), ...q.turnAudit(0.05, 200)].map(x => typeof x === 'string' ? x : JSON.stringify(x)), wall = all.filter(l => l.startsWith('inside')).map(l => l.slice(7)); return [...all.filter(l => !l.startsWith('inside')), ...(wall.length ? [`less than 0.35 m from a surface at ${wall.length} samples, ${wall[0]} to ${wall.at(-1)} s: fine when the still is clear`] : [])]; });
  // heads and hands that jump inside a shot; camera that turns too fast
  if (on('jumps')) await run('jumps inside a shot', async () => { const T = await import('/node_modules/three/build/three.module.js'), E = window.engine, cam = E.stage.film, out = [], P = m => new T.Vector3().setFromMatrixPosition(m), hit = new Set();
    for (const s of E.shots) { let prev, q0; for (let t = s.t0 + 0.004; t < (s.t1 ?? E.duration) - 0.004; t += 1 / 60) { E.pose(t); E.stage.scene.updateMatrixWorld(true); const cur = {}; for (const [n, a] of Object.entries(E.actors)) for (const k of ['head', 'leftHand', 'rightHand']) { const m = a.rig.anchor(k, true); if (m) cur[n + ' ' + k] = P(m); }
        const q = cam.getWorldQuaternion(new T.Quaternion()); if (q0) { const d = q.angleTo(q0) * 57.3 * 60; if (d > 200 && !hit.has(s.index + 'cam')) { hit.add(s.index + 'cam'); out.push(`shot ${s.index + 1} at ${t.toFixed(2)}: the camera turns ${d.toFixed(0)} deg/s`); } } q0 = q;
        if (prev) for (const k in cur) if (prev[k] && cur[k].y > -5 && prev[k].y > -5) { const d = cur[k].distanceTo(prev[k]); if (d > 0.24 && !hit.has(s.index + k)) { hit.add(s.index + k); out.push(`shot ${s.index + 1} at ${t.toFixed(2)}: ${k} moves ${(d * 100).toFixed(0)} cm in one frame`); } } prev = cur; } await new Promise(r => setTimeout(r)); } return out; });
  if (!on('sheets')) return 0;
  const list = info.shots.flatMap(([x, y], i) => (y - x > 2.4 ? Array.from({ length: Math.round((y - x) / 1.1) }, (_, j, n = Math.round((y - x) / 1.1)) => (j + 0.35) / n) : [0.12, 0.7]).map(u => { const t = x + Math.max(u * (y - x), u < 0.5 ? Math.min(0.3, (y - x) * 0.4) : 0); return [t, `#${i + 1}  ${t.toFixed(2)} s`]; }));
  for (let i = 0; i < list.length; i += 16) await sheet(list.slice(i, i + 16), 8, 230, `sheet-${i / 16 + 1}.jpg`);
  return 0;
}, size);
process.exit(code);
