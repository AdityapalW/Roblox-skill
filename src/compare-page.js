// Look comparison: the same frame of the same episode under two looks, side by side. One engine draws both: the left
// look, a copy of the picture, then the right look. Nothing is saved; episodes are never changed.
//   /compare.html?a=classic&b=plus&frame=all          every test frame
//   /compare.html?a=classic&b=rim&frame=day-face      one test frame
//   /compare.html?ep=props-test&t=2.2&b=plus          any time of any episode
//   &res=1080 draws at 1080x1920 (for timing). a / b: a name from engine/looks.js, or JSON of a look ({"fx":{...}}).
// For checks: window.READY turns true when every picture is drawn; window.RESULT holds the numbers; window.bench() times both.
import { createEngine } from '../engine/index.js';
import { LOOKS } from '../engine/looks.js';

// The fixed test frames. `night` and `interior` put a lighting preset over the episode's own for both sides
// (the test episodes have no night scene, and the comparison must not edit them).
const NIGHT = { forceLighting: 'Blue Night', forceGrade: 'Night Glow' };
export const FRAMES = [
  { id: 'day-wide', label: 'Day exterior, wide', ep: 'look-test', t: 0.6 },
  { id: 'day-medium', label: 'Day exterior, medium', ep: 'look-test', t: 2.6 },
  { id: 'day-face', label: 'Day close-up on a face', ep: 'look-test', t: 4.6 },
  { id: 'day-props', label: 'Day, props and a graphic', ep: 'props-test', t: 3.6 },
  { id: 'interior-wide', label: 'Interior, wide', ep: 'two-sets-test', t: 3.0, right: { forceLighting: 'Interior Day' } },
  { id: 'interior-close', label: 'Interior, medium close', ep: 'two-sets-test', t: 4.8, right: { forceLighting: 'Interior Day' } },
  { id: 'interior-warm', label: 'Interior, lamp-lit (right side only)', ep: 'two-sets-test', t: 4.8, right: { forceLighting: 'Interior Warm' } },
  { id: 'night-wide', label: 'Night exterior, wide', ep: 'look-test', t: 0.6, both: NIGHT },
  { id: 'night-face', label: 'Night close-up on a face', ep: 'look-test', t: 4.6, both: NIGHT },
  { id: 'horror-face', label: 'Horror close-up', ep: 'look-test', t: 4.6, both: { forceLighting: 'Blue Night Storm Horror', forceGrade: 'Night Glow' } },
];
// Medians of the owner's reference frames by kind (156 labelled shot mid-frames, measured the same way as below).
const REFS = { day: { luma: 45.7, black: 5.3, white: 79.9, sat90: 0.75, warm75: 19.1 }, interior: { luma: 32.5, black: 0.1, white: 78.4, sat90: 1.0, warm75: 37.6 }, night: { luma: 24.1, black: 0, white: 75.9, sat90: 0.94, warm75: 6.8 } };
const kind = f => f.id.startsWith('day') ? 'day' : f.id.startsWith('interior') ? 'interior' : 'night';

const $ = id => document.getElementById(id), q = new URLSearchParams(location.search), el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const RES = +q.get('res') || 540, engine = await createEngine(RES, RES * 16 / 9);
const parse = v => { if (!v) return {}; if (v.trim().startsWith('{')) return JSON.parse(v); if (!LOOKS[v]) throw new Error(`no look "${v}" (have: ${Object.keys(LOOKS).join(', ')})`); return v === 'classic' ? {} : { style: v }; };
for (const id of ['a', 'b']) { $(id).append(...Object.keys(LOOKS).map(k => el('option', { value: k, textContent: k }))); const v = q.get(id) || (id === 'a' ? 'classic' : 'plus'); if (!LOOKS[v]) $(id).append(el('option', { value: v, textContent: 'custom' })); $(id).value = v; }
$('frame').append(el('option', { value: 'all', textContent: 'all test frames' }), ...FRAMES.map(f => el('option', { value: f.id, textContent: f.label })));
$('frame').value = q.get('frame') || 'all'; $('w').value = q.get('w') || '270';
$('refs').innerHTML = 'Reference medians (the owner’s 25 videos): ' + Object.entries(REFS).map(([k, r]) => `<b>${k}</b> brightness ${r.luma}, black ${r.black}, white ${r.white}, colour ${r.sat90}, warmth ${r.warm75}`).join(' · ');

// picture numbers, measured like the reference analysis: brightness = mean luma (0-100), black / white = 2nd / 98th
// percentile, colour = 90th percentile of saturation, warmth = 75th percentile of Lab b*
const lin = c => (c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4, fl = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
function stats(canvas) {
  const small = Object.assign(document.createElement('canvas'), { width: 54, height: 96 }), g = small.getContext('2d'); g.drawImage(canvas, 0, 0, 54, 96);
  const d = g.getImageData(0, 0, 54, 96).data, Y = [], S = [], B = [];
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], gg = d[i + 1], b = d[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), R = lin(r), G = lin(gg), Bl = lin(b);
    Y.push((0.299 * r + 0.587 * gg + 0.114 * b) / 255 * 100); S.push(mx ? (mx - mn) / mx : 0);
    B.push(200 * (fl(0.2126 * R + 0.7152 * G + 0.0722 * Bl) - fl((0.0193 * R + 0.1192 * G + 0.9505 * Bl) / 1.089)));
  }
  for (const a of [Y, S, B]) a.sort((x, y) => x - y); const n = Y.length, p = (a, k) => a[Math.min(n - 1, Math.floor(k * n))];
  return { luma: +(Y.reduce((x, y) => x + y) / n).toFixed(1), black: +p(Y, 0.02).toFixed(1), white: +p(Y, 0.98).toFixed(1), sat90: +p(S, 0.9).toFixed(2), warm75: +p(B, 0.75).toFixed(1) };
}
function hash(canvas) { const d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data; let h = 2166136261; for (let i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); }

let loaded = '';
const load = async ep => { if (ep !== loaded) { await engine.load(`/episodes/${ep}/episode.json`); loaded = ep; } };
const lookOf = (side, f) => ({ ...parse($(side).value), ...(f.both || {}), ...(side === 'b' ? f.right || {} : {}) });
const say = (name, look) => [name, look.forceLighting, look.forceGrade].filter(Boolean).join(' · ');

async function compare() {
  window.READY = false; window.RESULT = []; $('rows').replaceChildren(); document.documentElement.style.setProperty('--w', $('w').value + 'px');
  const custom = q.get('ep') && $('frame').value === (q.get('frame') || 'all') && q.get('t') !== null ? [{ id: 'custom', label: `${q.get('ep')} at ${q.get('t')} s`, ep: q.get('ep'), t: +q.get('t') }] : null;
  const frames = custom || FRAMES.filter(f => $('frame').value === 'all' || f.id === $('frame').value);
  for (const f of frames) {
    $('status').textContent = `drawing ${f.label}…`; await load(f.ep);
    const row = el('div', { className: 'pair', id: f.id }, el('h3', { innerHTML: `${f.label} <span>${f.ep} at ${f.t} s</span>` })), two = el('div', { className: 'two' }); row.append(two); $('rows').append(row);
    const out = { frame: f.id };
    for (const side of ['a', 'b']) {
      const look = lookOf(side, f); engine.setLook(look); engine.render(f.t);
      const c = Object.assign(document.createElement('canvas'), { width: engine.canvas.width, height: engine.canvas.height }); c.getContext('2d').drawImage(engine.canvas, 0, 0);
      const s = stats(c), r = REFS[kind(f)]; out[side] = { look: say($(side).value, look), ...s, hash: hash(c) };
      two.append(el('figure', {}, c, el('figcaption', { innerHTML: `<b>${side === 'a' ? 'Left' : 'Right'}: ${say($(side).value, look)}</b><br>brightness ${s.luma} · black ${s.black} · white ${s.white}<br>colour ${s.sat90} · warmth ${s.warm75} <span title="reference median for ${kind(f)} frames">(ref ${r.luma} / ${r.black} / ${r.white} / ${r.sat90} / ${r.warm75})</span>` })));
    }
    window.RESULT.push(out); await new Promise(r => setTimeout(r));
  }
  engine.setLook(); $('status').textContent = `${frames.length} frame${frames.length > 1 ? 's' : ''} drawn`; window.READY = true;
}
// milliseconds per frame for one look: `n` frames of the loaded episode, time stepping so shadows redraw every frame,
// each frame read back so the GPU has really finished. The first frames after a look change compile shaders and are dropped.
async function time(look, n = 90) {
  engine.setLook(look); const d = engine.duration, g = engine.canvas.getContext('2d'), ms = [];
  for (let i = -12; i < n; i++) { const t0 = performance.now(); engine.render(((i + 12) / (n + 12)) * d * 0.98); g.getImageData(0, 0, 1, 1); if (i >= 0) ms.push(performance.now() - t0); if (i % 15 === 0) await new Promise(r => setTimeout(r)); }
  ms.sort((a, b) => a - b); engine.setLook(); return { median: +ms[n >> 1].toFixed(1), p90: +ms[Math.floor(n * 0.9)].toFixed(1) };
}
window.bench = async (ep = 'look-test', looks = { a: lookOf('a', {}), b: lookOf('b', {}) }, n = 90) => {
  window.READY = false; await load(ep); const out = { ep, res: `${engine.canvas.width}x${engine.canvas.height}`, hidden: document.hidden };
  for (const [k, look] of Object.entries(looks)) { $('status').textContent = `timing ${k}…`; out[k] = await time(look, n); }
  $('status').textContent = `${ep} at ${out.res}: ` + Object.keys(looks).map(k => `${k} ${out[k].median} ms/frame (slowest tenth ${out[k].p90})`).join(' · ') + (out.hidden ? ' · page hidden: numbers unreliable' : '');
  window.READY = true; return out;
};
Object.assign(window, { engine, compare, FRAMES, LOOKS });
$('go').onclick = compare; $('bench').onclick = () => window.bench(); for (const id of ['a', 'b', 'frame', 'w']) $(id).onchange = compare;
try { await compare(); } catch (e) { $('status').textContent = String(e.message || e); window.ERROR = String(e.stack || e); throw e; }
