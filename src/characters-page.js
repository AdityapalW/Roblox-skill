// Character library: pick a cast member, try outfits, faces and poses, fit the face to the head, save a preset
// (characters/<name>.json) that any episode can use with  "cast": { "hero": { "character": "<name>", "at": [...] } }.
import * as T from 'three';
import { createEngine } from '../engine/index.js';
import { FACE_NAMES } from '../engine/actor.js';
import { castWardrobe } from '../engine/wardrobe-catalog.js';

const $ = id => document.getElementById(id), msg = (s, bad) => { $('msg').textContent = s; $('msg').className = bad ? 'bad' : ''; };
const POSES = ['idle', 'talk', 'wave', 'point', 'cheer', 'armsUp', 'shrug', 'think', 'facepalm', 'hold', 'sad', 'scared', 'hug', 'reach', 'bow'];
const state = { id: 'liam', outfit: '', face: { scale: 1, y: 0 }, look: 'smile', pose: 'idle', elbow: 0, walk: false, close: false, turn: 0.3 };
const engine = await createEngine(540, 960); $('view').append(engine.canvas);
let actor, loading = false, ground;

const buttons = (box, names, key, apply) => names.forEach(n => { const b = document.createElement('button'); b.textContent = n; b.dataset.v = n; b.onclick = () => { state[key] = n; apply(); mark(); }; $(box).append(b); });
const mark = () => {
  for (const [box, v] of [['faces', state.look], ['poses', state.pose], ['cast', state.id]]) for (const b of $(box).children) b.classList.toggle('on', b.dataset.v === v);
  $('full').classList.toggle('on', !state.close); $('close').classList.toggle('on', state.close); $('walk').classList.toggle('on', state.walk);
  $('outfit').value = state.outfit; $('fitScale').value = state.face.scale; $('fitY').value = state.face.y; $('turn').value = state.turn; $('elbow').value = state.elbow;
  $('sub').textContent = `${state.id}${state.outfit ? ' · ' + state.outfit : ''} · face size ${(+state.face.scale).toFixed(2)}, shift ${(+state.face.y).toFixed(2)}`;
};
const look = () => { if (!actor) return; actor.set({ pose: state.pose, elbow: +state.elbow, face: state.look, walk: state.walk }); actor.setFit(state.face); };
const view = () => { const s = engine.shots[0]; if (!s) return; Object.assign(s, state.close ? { dist: 1.7, off: [0, 0, 0] } : { dist: 6.2, off: [0, -0.72, 0] }, { yaw: +state.turn }); };

// the character alone in an empty world: one endless shot on them
async function load() {
  if (loading) return; loading = true; msg('loading…');
  try {
    await engine.load({ id: 'character', script: '', duration: 3600, look: { lighting: 'Blue Sky Day', grade: 'Reference', quality: 'Balanced' }, set: { dir: null },
      cast: { c: { id: state.id, ...(state.outfit ? { outfit: state.outfit } : {}), ...(state.hair ? { hair: state.hair, hairColor: state.hairColor } : {}), at: [0, 0, 0], face: state.face } },
      shots: [{ at: 0, on: 'c', dist: 6.2, pitch: 0.06, move: 'push', K: 0, frame: 'center' }] });
    actor = engine.actors.c;
    ground = new T.Mesh(new T.CircleGeometry(30, 48), new T.MeshStandardMaterial({ color: 0x8f9aa3, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; engine.stage.scene.add(ground);
    look(); view(); msg('');
  } catch (e) { msg(String(e.message || e), true); }
  loading = false; mark();
}

const cast = Object.keys(await (await fetch('/cast/manifest.json')).json());
const wardrobe = await (await fetch('/cast/wardrobe.json')).json();
buttons('cast', cast, 'id', () => { state.outfit = ''; state.hair = ''; state.hairColor = ''; state.face = { scale: 1, y: 0 }; $('name').value = state.id; load(); });
buttons('faces', FACE_NAMES, 'look', look);
buttons('poses', POSES, 'pose', look);
const outfitPicker = $('outfit');
outfitPicker.replaceChildren(new Option('Their own clothes', ''));
const outfitGroups = new Map();
for (const option of [...castWardrobe, ...wardrobe]) {
  const category = option.category || 'Studio wardrobe';
  if (!outfitGroups.has(category)) {
    const group = document.createElement('optgroup');
    group.label = category;
    outfitGroups.set(category, group);
    outfitPicker.append(group);
  }
  outfitGroups.get(category).append(new Option(option.label, option.id));
}
$('outfit').onchange = e => { state.outfit = e.target.value; load(); };
$('fitScale').oninput = e => { state.face.scale = +e.target.value; look(); mark(); };
$('fitY').oninput = e => { state.face.y = +e.target.value; look(); mark(); };
$('turn').oninput = e => { state.turn = +e.target.value; view(); };
$('elbow').oninput = e => { state.elbow = +e.target.value; look(); };
$('full').onclick = () => { state.close = false; view(); mark(); };
$('close').onclick = () => { state.close = true; view(); mark(); };
$('walk').onclick = () => { state.walk = !state.walk; look(); mark(); };

async function presets() {
  const list = await (await fetch('/api/characters')).json(); $('presets').replaceChildren();
  if (!list.length) $('presets').textContent = 'none yet';
  for (const p of list) { const b = document.createElement('button'); b.textContent = p.name; b.onclick = () => { Object.assign(state, { id: p.id, outfit: p.outfit || '', hair: p.hair || '', hairColor: p.hairColor || '', face: { scale: 1, y: 0, ...p.face } }); $('name').value = p.name; load(); }; $('presets').append(b); }
}
$('save').onclick = async () => {
  const name = $('name').value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); if (!name) return msg('give the preset a name', true);
  const r = await fetch('/api/characters/' + name, { method: 'POST', body: JSON.stringify({ id: state.id, ...(state.outfit ? { outfit: state.outfit } : {}), ...(state.hair ? { hair: state.hair, hairColor: state.hairColor } : {}), face: state.face }) });
  msg(r.ok ? `saved characters/${name}.json` : await r.text(), !r.ok); presets();
};

const start = performance.now();
const frame = () => { if (actor && !loading && !window.charPage.paused) engine.render((performance.now() - start) / 1000); requestAnimationFrame(frame); };
// for checks: show a given cast member / look and report when it is on screen
window.charPage = { engine, actor: () => actor, paused: false };
// for checks: a still per look, laid out in a grid over the page (playback paused). sheet([{ id, pose, elbow, turn, label }], cols)
window.charPage.sheet = async (looks, cols = 4) => {
  window.charPage.paused = true; const w = 270, h = 480, c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = w * cols; c.height = h * Math.ceil(looks.length / cols); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.font = 'bold 18px system-ui';
  for (const [i, l] of looks.entries()) {
    const { label, ...s } = l; await window.showCharacter(s); engine.render(1.0);
    const x = (i % cols) * w, y = Math.floor(i / cols) * h; g.drawImage(engine.canvas, x, y, w, h);
    g.fillStyle = '#ff0'; g.fillText(label ?? `${state.id} ${state.pose} el ${state.elbow}`, x + 8, y + 24);
  }
  document.getElementById('sheet')?.remove(); const img = new Image(); img.id = 'sheet'; img.src = c.toDataURL();
  img.style.cssText = 'position:fixed;inset:0;margin:auto;max-width:100vw;max-height:100vh;z-index:9;background:#000'; document.body.append(img);
  return [c.width, c.height];
};
window.showCharacter = async s => { Object.assign(state, s); if (s.id !== undefined || s.outfit !== undefined || s.hair !== undefined) await load(); else { look(); view(); mark(); } engine.render(1.0); return state; };
$('name').value = state.id; await presets(); await load(); frame(); window.READY = true;
