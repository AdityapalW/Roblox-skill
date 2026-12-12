// Set library: pick a set (only that one is loaded), look through its saved cameras, stand a figure on its marks,
// click the picture to find a position, and save new marks to sets/<dir>.json for episodes to use by name.
import { createEngine, cameraShot } from '../engine/index.js';
import { DENSE_FOREST } from '../engine/atmosphere.js';

const LIGHTS = ['Blue Sky Day', 'Daylight', 'Clear Day', 'Sunset', 'Riverside Sunset', 'Autumn Sunrise', 'Winter Overcast', 'Overcast Rain', 'Night', 'Blue Night', 'Blue Night Storm', 'Blue Night Storm Horror', 'Moonlit Memory', 'Hospital Dim', 'City Neon'];
const $ = id => document.getElementById(id), msg = (s, bad) => { $('msg').textContent = s; $('msg').className = bad ? 'bad' : ''; };
const state = { dir: new URLSearchParams(location.search).get('set') || 'suburban', light: null, turn: 0.3, dist: 7, pitch: 0.12, at: [0, 0, 0], camera: null };
const engine = await createEngine(540, 960); $('view').append(engine.canvas);
let figure, set, loading = false;
const r3 = p => p.map(n => +n.toFixed(2));

const orbit = () => { state.camera = null; Object.assign(engine.shots[0], { on: figure, at: undefined, off: [0, -0.6, 0], dist: +state.dist, yaw: +state.turn, pitch: +state.pitch, worldYaw: true, frame: 'center' }); mark(); };
const through = name => { state.camera = name; const c = set.cameras[name], s = cameraShot(c.p, c.target); Object.assign(engine.shots[0], { on: undefined, at: [s.point[0] + set.x, s.point[1], s.point[2]], off: undefined, dist: s.dist, yaw: s.yaw, pitch: s.pitch, frame: null }); mark(); };
const stand = p => { state.at = p; figure.set({ at: [p[0] + set.x, p[1], p[2]] }); $('where').textContent = `figure at [${r3(p).join(', ')}]`; };
const mark = () => {
  for (const b of $('sets').children) b.classList.toggle('on', b.dataset.v === state.dir);
  for (const b of $('cameras').children) b.classList.toggle('on', b.dataset.v === state.camera);
  $('sub').textContent = set ? `${set.name} · ${Object.keys(set.cameras).length} cameras · ${Object.keys(set.marks).length} marks` : '';
};
const list = (box, names, click, title = () => '') => { $(box).replaceChildren(); if (!names.length) $(box).textContent = 'none'; for (const n of names) { const b = document.createElement('button'); b.textContent = n; b.dataset.v = n; b.title = title(n); b.onclick = () => click(n); $(box).append(b); } };

async function load() {
  if (loading) return; loading = true; msg('loading the set…');
  try {
    const info = await (await fetch('/api/sets/' + state.dir)).json();
    const lighting = state.light ?? (info.ours ? info.lighting : null) ?? 'Blue Sky Day';
    $('light').value = lighting;
    const deadTown = state.dir === 'dead-town';
    $('fogControl').hidden = !deadTown;
    $('fog').value = deadTown ? (state.fog ?? DENSE_FOREST) : 'off';
    const props = deadTown ? {
      hut: { id:'hut', set:'s', at:'hut' },
      door: { id:'hut-door', set:'s', at:[-.9,-2.38,-73.2], pivot:[-.55,0,0], offset:[.55,0,0], rot:[0,0,0] },
    } : undefined;
    await engine.load({ id: 'set', script: '', duration: 3600, look: { lighting, grade: 'Reference', quality: 'Balanced' }, sets: { s: { dir: state.dir, fog:$('fog').value } }, props,
      cast: { figure: { id: 'liam', at: [0, 0, 0] } }, shots: [{ at: 0, set: 's', on: 'figure', dist: 7, move: 'push', K: 0 }] });
    set = { ...engine.sets.s, name: info.name }; figure = engine.actors.figure;
    list('cameras', Object.keys(set.cameras), through);
    list('marks', Object.keys(set.marks), n => { stand(set.marks[n].p); orbit(); }, n => `${set.marks[n].note || ''} [${r3(set.marks[n].p).join(', ')}] · ${set.marks[n].from}`);
    const firstMark = Object.values(set.marks).find(mark => mark.from !== 'addition'), firstCam = Object.keys(set.cameras)[0];
    stand(firstMark ? firstMark.p : firstCam ? [set.cameras[firstCam].target[0], 0, set.cameras[firstCam].target[2]] : [0, 0, 0]);
    if (firstCam) through(firstCam); else orbit();
    msg('');
  } catch (e) { msg(String(e.message || e), true); }
  loading = false; mark();
}

const sets = await (await fetch('/api/sets')).json();
list('sets', sets.map(s => s.dir), dir => { state.dir = dir; load(); }, dir => sets.find(s => s.dir === dir).name);
for (const b of $('sets').children) { const s = sets.find(s => s.dir === b.dataset.v); b.textContent = s.name + (s.ours ? ' · ours' : ''); }   // ours: built here, in assets/sets
$('light').innerHTML = LIGHTS.map(l => `<option>${l}</option>`).join('');
$('light').onchange = e => { state.light = e.target.value; engine.look.lighting = state.light; };
$('fog').onchange = e => { state.fog = e.target.value; engine.look.forceFog = state.fog; };
for (const k of ['turn', 'dist', 'pitch']) $(k).oninput = e => { state[k] = +e.target.value; orbit(); };
engine.canvas.onclick = e => {
  const r = engine.canvas.getBoundingClientRect(), hit = engine.pick((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  if (!hit) return msg('nothing there (sky)', true);
  stand([hit[0] - set.x, hit[1], hit[2]]); msg('');
};
$('save').onclick = async () => {
  const name = $('name').value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); if (!name) return msg('give the mark a name', true);
  const r = await fetch('/api/sets/' + state.dir, { method: 'POST', body: JSON.stringify({ name, p: state.at }) });
  msg(r.ok ? `saved mark "${name}" in sets/${state.dir}.json` : await r.text(), !r.ok);
  if (r.ok) { engine.forgetSet(state.dir); set.marks[name] = { p: state.at, from: 'ours' }; list('marks', Object.keys(set.marks), n => { stand(set.marks[n].p); orbit(); }); mark(); }
};

const start = performance.now();
const frame = () => { if (figure && !loading) engine.render((performance.now() - start) / 1000); requestAnimationFrame(frame); };
// for checks
window.showSet = async (dir, camera) => { if (dir !== state.dir || !set) { state.dir = dir; await load(); } if (camera) through(camera); engine.render(1); return { cameras: Object.keys(set.cameras), marks: Object.keys(set.marks), msg: $('msg').textContent }; };
await load(); frame(); window.READY = true;
