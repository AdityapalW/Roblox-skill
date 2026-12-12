// Staging for episodes/ep3: writes episode.json from script.txt and scenes.md's plan. Re-runnable: edit here, run, reload the editor.
//   node episodes/ep3/stage.mjs        (add --keep-shots to keep the shots already in episode.json, e.g. after the Reference style pass)
// Sets (positions are local to each set):
//   street = suburban-autumn. Street runs along z. East sidewalk x 7.3 (y 0.1). Porch planks x 14, z 40 to 42 (y 0.52).
//            Corner market: counter top y 1.24 at x 21.9, z -91.5 to -88.5; customer floor z -93.5 to -91.5 (y 0.1).
//   dining = home-dining. Table top y 1.16, x -2.75 to 2.5, z 0 to 2. Walls x +-5.9, back z -4.9. Open toward +z (camera side).
//   class  = classroom. Teacher desk top 1.19 at (-0.7, -4). Student marks desk_r*c*.
// A character with ry 0 faces +z.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const dir = fileURLToPath(new URL('.', import.meta.url)), PI = Math.PI, H = PI / 2;
const script = readFileSync(dir + 'script.txt', 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#')).join(' ');
const keys = [], shots = [], sounds = [], graphics = [];
const K = (at, who, set, o) => keys.push({ at, who, set, ...o }), P = (at, prop, o) => keys.push({ at, prop, ...o });
const cam = (set, at, p, t, o = {}) => { const d = [p[0] - t[0], p[1] - t[1], p[2] - t[2]], dist = Math.hypot(...d);
  shots.push({ at, set, point: t, dist: +dist.toFixed(2), yaw: +Math.atan2(d[0], d[2]).toFixed(3), pitch: +Math.asin(d[1] / dist).toFixed(3), move: 'push', K: 1, fov: 46, ...o }); };
const on = (set, at, who, dist, yaw, o = {}) => shots.push({ at, set, on: who, dist, yaw, off: dist < 3.3 ? [0, -0.15, 0] : [0, -0.4, 0], move: 'push', K: 1, fov: 46, ...o });
const sfx = (at, name, db = -8) => sounds.push({ at, sfx: name, db });
const num = (at, until, text, over = 'nana') => graphics.push({ at, until, type: 'number', over, text, color: 'gold' });
const pill = (at, over, text, dur = 1.6) => graphics.push({ at, type: 'pill', over, text, dur });
const OFF = [0, -30, 0], SW = 7.3, PORCH = 0.52, TT = 1.18, FLAT = [-H, 0, 0];   // sidewalk x, porch floor, table top, a card lying flat
const BEHIND = -0.55;                               // z of someone standing behind the table, facing the camera
const CHAIR = [3.8, 0, -2.0], CHAIR_RY = -1.0, SEAT = [3.78, 0.22, -1.98];
const DESK = [-4.3, 0, -2.4];

const cast = {
  me: { id: 'liam', hair: 'hair-blond-short-spiky', outfit: 'look-preppy', scale: 0.85, set: 'street', at: OFF },
  nana: { id: 'priya', outfit: 'look-senior', set: 'street', at: OFF },
  theo: { id: 'noah', outfit: 'look-streetwear', scale: 0.7, set: 'street', at: OFF },
  teacher: { id: 'maya', set: 'class', at: OFF },   // avery reads as a man in a still
  kid: { id: 'brock', scale: 0.85, set: 'street', at: [SW, 0.1, 26], ry: -H },
  courier: { id: 'ellis', set: 'street', at: [SW, 0.1, 24.6], ry: -H },     // also the passer-by in beat 1 (own clothes there)
};
const props = {
  // beat 1 and 2: the street
  kidCard: { id: 'card-front', hold: 'kid', hand: 'right' },
  kidPen: { id: 'pen-blue', hold: 'kid', hand: 'left', visible: false },
  ache: { id: 'ache-glow', h: 0.7, set: 'street', at: [6.8, 0.95, 24.6] },
  dog: { id: 'golden-dog-guardian', h: 0.9, set: 'street', at: OFF, ry: -H },
  fireworks: { id: 'fireworks-box', set: 'street', at: [22.6, 1.24, -90.4], ry: PI },
  shopCards: { id: 'card-pile', h: 0.45, set: 'street', at: [21.3, 1.24, -90.9] },
  shopCard: { id: 'card-folded', set: 'street', at: [21.9, 1.26, -91.1], rot: FLAT, visible: false },
  crutch: { id: 'crutch', hold: 'teacher', hand: 'right' },
  legCast: { id: 'leg-cast', set: 'street', at: [SW, 0.1, 31.22], ry: -H },
  testZero: { id: 'test-paper-zero', set: 'class', at: [-0.7, 1.2, -4.0], visible: false },
  glasses: { id: 'glasses-black-round', h: 0.2, hold: 'me', hand: 'head', offset: [0, 0.02, 0.3] },
  cane: { id: 'cane-wood', hold: 'nana', hand: 'right', visible: false },
  taxi: { id: 'taxi-yellow', set: 'street', at: OFF, ry: PI },
  suitcase: { id: 'suitcase-small', set: 'street', at: OFF, ry: H },
  parcel: { id: 'present-gold-wide', h: 0.45, hold: 'courier', hand: 'left', visible: false },
  slip: { id: 'slip-front', hold: 'courier', hand: 'right', visible: false },
  slipBack: { id: 'slip-back', set: 'street', at: [13.2, 0.95, 40.95], ry: -H, visible: false },
  mittR: { id: 'oven-mitt', hold: 'me', hand: 'right', visible: false },
  mittL: { id: 'oven-mitt', hold: 'me', hand: 'left', visible: false },
  // the dining room
  desk: { id: 'wooden-desk', set: 'dining', at: DESK },
  chair: { id: 'nana-armchair', set: 'dining', at: CHAIR, ry: CHAIR_RY },
  stamp: { id: 'name-stamp', set: 'dining', at: [-4.5, 0.82, -2.2] },
  deskPen: { id: 'pen-blue', set: 'dining', at: [-3.95, 0.86, -2.15], rot: [0, 0, H] },
  pen: { id: 'pen-blue', hold: 'me', hand: 'right', visible: false },
  folded: { id: 'card-folded', set: 'dining', at: [0, TT, 0.6], rot: FLAT, visible: false },
  front: { id: 'card-front', set: 'dining', at: [0, 1.17, 0.9], visible: false },
  inside: { id: 'card-inside', set: 'dining', at: [0, 1.17, 0.9], visible: false },
  stamped: { id: 'card-stamped', set: 'dining', at: [0, TT, 0.6], rot: FLAT, visible: false },
  pileA: { id: 'card-pile-small', set: 'dining', at: [-1.8, TT - 0.01, 0.7], visible: false },
  pileB: { id: 'card-pile', set: 'dining', at: [1.9, TT - 0.01, 0.8], visible: false },
  pileC: { id: 'card-pile', set: 'dining', at: [-2.3, TT - 0.01, 1.4], ry: 0.6, visible: false },
  drawerRow: { id: 'card-drawer-fill', set: 'dining', at: [-4.3, 0.8, -2.45], visible: false },
  crayonCard: { id: 'card-crayon', set: 'dining', at: [-3.75, 0.8, -1.95], ry: 0.5, visible: false },
  heldCard: { id: 'card-folded', hold: 'me', hand: 'right', visible: false },
  nanaStamp: { id: 'name-stamp', hold: 'nana', hand: 'right', visible: false },
  crayon: { id: 'crayon-red', hold: 'theo', hand: 'right', visible: false },
};
const show = (at, ...p) => p.forEach(x => P(at, x, { visible: true })), hide = (at, ...p) => p.forEach(x => P(at, x, { visible: false }));
const away = (at, set, ...who) => who.forEach(w => K(at, w, set, { place: OFF }));

// ───────── 1 Rule: one signing, both sides of it, on the sidewalk ─────────
K(0, 'kid', 'street', { pose: 'hold', face: 'worried' }); K(0, 'courier', 'street', { pose: 'sad', face: 'pain' });
cam('street', 0, [3.4, 1.4, 26.7], [SW, 1.25, 26.0], { fov: 30, K: 1.4 });
cam('street', 'sign one and', [1.2, 1.5, 25.3], [SW, 1.15, 25.3], { fov: 56, move: 'creep', cut: 'flash' });
show('sign one and', 'kidPen'); sfx('sign one and', 'penscratch', -6);
P('and they do', 'ache', { to: [6.8, 0.9, 26], dur: 0.8 }); K('and they do', 'courier', 'street', { pose: 'cheer', face: 'happy' }); sfx('and they do', 'pop');
on('street', 'whatever they had', 'kid', 3.9, 0.25, { move: 'snap' }); K('whatever they had', 'kid', 'street', { pose: 'scared', face: 'pain' }); sfx('whatever they had', 'thud');
P('whatever they had', 'ache', { scale: 1.5, dur: 0.25 }); P('yours to keep', 'ache', { scale: 1, dur: 0.4 });
// ───────── 2 How it works ─────────
shots.push({ at: 'shops hide the', set: 'street', camera: 'Suburban Corner market counter', move: 'slideR', K: 1.5 });
away('shops hide the', 'street', 'kid', 'courier'); hide('shops hide the', 'ache', 'kidCard', 'kidPen');
K('my teacher signed', 'teacher', 'street', { place: [SW, 0.1, 31], ry: -H, pose: 'idle', face: 'sad' });   // on the sidewalk: the classroom is too full of desks for a full-length shot
cam('street', 'my teacher signed', [2.4, 1.2, 31.1], [SW, 1.0, 31.1], { fov: 46 }); sfx('my teacher signed', 'squeak', -12);
pill('wore his broken', 'teacher', '6 WEEKS');
away('a boy in my', 'street', 'teacher'); P('a boy in my', 'legCast', { place: OFF }); K('a boy in my', 'kid', 'street', { place: [SW, 0.1, 26], ry: -H, pose: 'hold', face: 'happy' }); show('a boy in my', 'kidCard'); P('a boy in my', 'dog', { place: [SW, 0.1, 24.5] });
cam('street', 'a boy in my', [1.4, 1.3, 25.3], [SW, 0.95, 25.3], { fov: 54 });
K('he limps now', 'kid', 'street', { to: [SW, 0.1, 28.6], dur: 3.2, pose: { base: 'sneak', stiff: 1 }, face: 'pain' }); hide('he limps now', 'kidCard');
on('street', 'he limps now', 'kid', 6, 0.9);
cam('street', 'the dog looks', [4.4, 0.8, 24.2], [SW, 0.5, 24.5], { fov: 36 }); sfx('the dog looks', 'pop');
P('the dog looks', 'dog', { scale: 1.18, dur: 0.15 }); P('looks great', 'dog', { scale: 1, dur: 0.2 });
// ───────── 3 Nana and me ─────────
away('i lived with', 'street', 'kid'); P('i lived with', 'dog', { place: OFF });
K('i lived with', 'me', 'street', { place: [14, PORCH, 40.4], ry: -H, pose: 'idle', face: 'smile' }); K('i lived with', 'nana', 'street', { place: [14, PORCH, 41.5], ry: -H, pose: 'idle', face: 'smile' });
cam('street', 'i lived with', [8.4, 1.6, 40.95], [14, 1.4, 40.95], { fov: 54 });
K('nana was 104', 'nana', 'street', { place: [1.5, 0.03, 37], to: [1.5, 0.03, 22], dur: 6, pose: 'idle', face: 'grin' }); num('nana was 104', 'i was twelve', '104');
on('street', 'nana was 104', 'nana', 6.5, 0.6, { fov: 50, K: 1.5, exposure: 1.6 });
K('i was twelve', 'me', 'street', { place: [1.5, 0.03, 40], to: [1.5, 0.03, 36.5], dur: 5, pose: { base: 'lookDown', stiff: 1, lean: 0.2 }, face: 'pain' });
on('street', 'i was twelve', 'me', 4.4, 0.6); sfx('a bad hip', 'jointclick', -4);
K('nana said i', 'nana', 'street', { place: [1.5, 0.03, 30], ry: 0, pose: 'point', face: 'smug' }); on('street', 'nana said i', 'nana', 3.4, 0.25, { move: 'snap' });
// ───────── 4 Sundays: the stamp, then the cards ─────────
away('nana never signed', 'street', 'me');
K('nana never signed', 'nana', 'dining', { place: [-3.1, 0, -1.7], ry: 0.2, pose: 'stop', face: 'neutral' });
cam('dining', 'nana never signed', [-2.3, 1.7, 2.4], [-3.5, 1.15, -1.9], { fov: 46 });
P('she owned a', 'stamp', { place: [-4.5, 1.5, -2.2] }); K('she owned a', 'nana', 'dining', { place: [-5.3, 0, -1.9], ry: 0.7, pose: 'idle', face: 'smug' }); P('rubber stamp', 'stamp', { to: [-4.5, 0.82, -2.2], dur: 0.14, linear: true }); sfx('rubber stamp', 'stamp', -3);
cam('dining', 'she owned a', [-2.7, 1.8, 0.7], [-4.3, 0.95, -2.2], { fov: 46, move: 'creep' });
cam('dining', 'rubber stamp', [-3.0, 1.7, 0.2], [-4.4, 0.9, -2.2], { fov: 40, move: 'impact' });
K('but every sunday', 'nana', 'dining', { place: [-0.55, 0, BEHIND], ry: 0, pose: 'idle', face: 'smile' }); K('but every sunday', 'me', 'dining', { place: [0.55, 0, BEHIND], ry: 0, pose: 'idle', face: 'smile' });
show('but every sunday', 'pileA', 'folded', 'pen');
shots.push({ at: 'but every sunday', set: 'dining', camera: 'Front of birthday table', move: 'push', K: 1.5 });
K('she folded each', 'nana', 'dining', { pose: 'reach', face: 'smile' }); K('and i signed', 'me', 'dining', { pose: 'hold', face: 'neutral' }); sfx('and i signed', 'penscratch', -6);
cam('dining', 'she folded each', [0, 2.2, 3.0], [0, 1.4, 0.3], { fov: 50, move: 'creep' });
show('her friends had', 'pileB'); show('a lot of', 'pileC'); sfx('her friends had', 'plop'); sfx('a lot of', 'plop'); sfx('of birthdays', 'plop');
cam('dining', 'her friends had', [0, 3.5, 3.7], [0, 1.2, 0.5], { fov: 52, move: 'craneUp', K: 1.5 });
// ───────── 5 The drawer ─────────
away('one sunday the', 'dining', 'nana'); K('one sunday the', 'me', 'dining', { place: [0, 0, BEHIND], ry: 0, pose: 'reach', face: 'o' }); hide('one sunday the', 'pen');
cam('dining', 'one sunday the', [0.9, 1.9, 2.9], [0, 1.35, 0.2], { fov: 40, move: 'creep' }); sfx('so i peeled', 'paperpeel', -5);
K('it was not', 'me', 'dining', { pose: 'idle', face: 'shock' }); on('dining', 'it was not', 'me', 2.6, 0.1, { move: 'snap' });
hide('on the front', 'folded'); show('on the front', 'front'); cam('dining', 'on the front', [0, 1.6, 3.2], [0, 1.5, 0.9], { fov: 38 }); sfx('on the front', 'heartbeat', -10);
hide('inside two words', 'front'); show('inside two words', 'inside'); cam('dining', 'inside two words', [0, 1.6, 3.0], [0, 1.5, 0.9], { fov: 36, move: 'creep' });
hide('for nana', 'inside'); K('for nana', 'nana', 'dining', { place: [3.0, 0, -2.4], ry: -0.5, pose: 'idle', face: 'smile' }); K('for nana', 'me', 'dining', { face: 'worried' });
cam('dining', 'for nana', [-2.6, 1.6, 2.2], [1.6, 1.3, -1.6], { fov: 52, move: 'dollyZoom' }); num('for nana', 'her desk drawer', '104'); sfx('for nana', 'boom', -12);
away('her desk drawer', 'dining', 'nana'); K('her desk drawer', 'me', 'dining', { place: [-5.3, 0, -2.0], ry: 1.2, pose: 'lookDown', face: 'shock' });
show('her desk drawer', 'drawerRow'); cam('dining', 'her desk drawer', [-2.0, 2.8, 0.9], [-4.2, 0.95, -2.3], { fov: 44, move: 'craneDown' }); pill('held 611 more', 'me', '611'); sfx('her desk drawer', 'scrape');
show('the oldest were', 'crayonCard'); cam('dining', 'the oldest were', [-2.5, 1.5, 0.3], [-3.8, 1.05, -1.95], { fov: 40, move: 'creep' });
// ───────── 6 I stop ─────────
hide('so i quit', 'crayonCard', 'drawerRow', 'pileA', 'pileB', 'pileC');
K('so i quit', 'me', 'dining', { place: [0, 0, BEHIND], ry: 0, pose: 'stop', face: 'determined' }); P('so i quit', 'deskPen', { place: [0.6, TT + 0.02, 0.8] }); sfx('so i quit', 'clink');
on('dining', 'so i quit', 'me', 3.6, 0.15);
K('cards homework even', 'me', 'class', { place: 'desk_r1c2', ry: 3.17, pose: 'sit', face: 'determined' });
cam('class', 'cards homework even', [-0.9, 1.75, -4.4], [-1.54, 1.3, -1.3], { fov: 40 });
K('my teacher gave', 'teacher', 'class', { place: [-0.2, 0, -1.6], ry: 3.3, pose: 'facepalm', face: 'sad' }); hide('my teacher gave', 'crutch');
show('my teacher gave', 'testZero'); cam('class', 'my teacher gave', [-0.7, 2.7, -3.3], [-0.7, 1.2, -4.0], { fov: 30, move: 'push' }); sfx('my teacher gave', 'plop');
cam('class', 'eleven zeros', [-0.87, 1.7, -4.5], [-0.87, 1.3, -1.45], { fov: 66 }); pill('eleven zeros', 'me', '×11');
away('then a delivery', 'class', 'me', 'teacher');
K('then a delivery', 'me', 'street', { place: [14, PORCH, 40.2], ry: 0, pose: 'idle', face: 'neutral' }); K('then a delivery', 'courier', 'street', { place: [14, PORCH, 41.7], ry: PI, pose: 'hold', face: 'smile' });
show('then a delivery', 'parcel', 'slip'); cam('street', 'then a delivery', [8.2, 1.6, 40.95], [14, 1.4, 40.95], { fov: 62 }); sfx('then a delivery', 'knock');
K('my name was', 'me', 'street', { pose: 'reach' }); show('my name was', 'pen'); sfx('my name was', 'penscratch', -6);
cam('street', 'my name was', [8.8, 1.5, 40.95], [14, 1.35, 40.95], { fov: 56, move: 'creep' });
hide('before i saw', 'slip', 'pen'); show('before i saw', 'slipBack'); K('before i saw', 'me', 'street', { pose: 'idle', face: 'shock' });
cam('street', 'before i saw', [10.7, 1.3, 40.95], [13.2, 1.2, 40.95], { fov: 26, move: 'snap' }); sfx('before i saw', 'boom', -14);
hide('my left knee', 'slipBack', 'parcel'); away('my left knee', 'street', 'courier');
K('my left knee', 'me', 'street', { place: [SW, 0.1, 39.5], ry: -H, pose: { base: 'crouch', sit: 0.8, lean: 0.6 }, face: 'pain' });
P('my left knee', 'ache', { place: [6.9, 1.6, 39.5], to: [6.9, 0.1, 39.3], dur: 0.45 }); show('my left knee', 'ache'); P('went that night', 'ache', { scale: 1.5, dur: 0.2 }); P('after that i', 'ache', { visible: false, scale: 1 });
cam('street', 'my left knee', [3.0, 1.0, 39.5], [SW, 0.85, 39.5], { fov: 40, move: 'impact', cut: 'flash' }); sfx('my left knee', 'jointclick', -3); sfx('went that night', 'thud');
K('after that i', 'me', 'street', { pose: 'hold', face: 'determined' }); show('after that i', 'mittR', 'mittL'); on('street', 'after that i', 'me', 4.2, 0.3); sfx('to answer the', 'knock');
// ───────── 7 Nana gets old ─────────
hide('without her sunday', 'mittR', 'mittL'); away('without her sunday', 'street', 'me');
K('without her sunday', 'nana', 'street', { place: [1.5, 0.03, 37], to: [1.5, 0.03, 34], dur: 7, pose: { base: 'idle', lean: 0.38, stiff: 1, hX: 0.25 }, face: 'worried' }); show('without her sunday', 'cane');
on('street', 'without her sunday', 'nana', 6.5, 0.6, { fov: 50, K: 1.5, exposure: 2.1 }); num('without her sunday', 'three miles became', '104');
K('three miles became', 'nana', 'street', { place: [14, PORCH, 40.95], ry: -H, pose: 'sad', face: 'worried' }); cam('street', 'three miles became', [9.2, 1.5, 40.95], [14, 1.3, 40.95], { fov: 40 });
K('the porch became', 'nana', 'dining', { place: SEAT, ry: CHAIR_RY, pose: 'sit', face: 'worried' }); hide('the porch became', 'cane');
cam('dining', 'the porch became', [1.3, 1.6, 0.9], [3.8, 1.15, -2.0], { fov: 44, move: 'creep' }); sfx('the porch became', 'squeak', -12);
K('all 104 years', 'nana', 'dining', { pose: { base: 'sit', hX: 0.5 }, face: 'sad' }); cam('dining', 'all 104 years', [1.9, 1.5, -0.5], [3.8, 1.4, -2.0], { fov: 40, move: 'handheld' });
num('all 104 years', 'that gave me', '104'); sfx('all 104 years', 'heartbeat', -10);
// ───────── 8 My plan ─────────
K('that gave me', 'me', 'dining', { place: [1.0, 0, 1.2], ry: 2.1, pose: { hY: 0.3, hX: -0.15 }, face: 'o' }); cam('dining', 'that gave me', [3.3, 1.5, -0.7], [1.0, 1.3, 1.2], { fov: 44 });
on('dining', 'the rule works', 'me', 3.0, 0.2, { move: 'creep' }); K('the rule works', 'me', 'dining', { face: 'determined' });
K('spending all my', 'me', 'street', { place: [21.9, 0.1, -91.9], ry: PI, pose: 'hold', face: 'determined' }); show('spending all my', 'heldCard'); P('spending all my', 'shopCards', { place: OFF }); P('spending all my', 'fireworks', { place: OFF });
shots.push({ at: 'spending all my', set: 'street', camera: 'Suburban Corner market counter', move: 'push', K: 1.5 }); sfx('spending all my', 'clink');
K('and addressed it', 'me', 'dining', { place: [0, 0, BEHIND], ry: 0, pose: 'hold', face: 'smug' }); hide('and addressed it', 'heldCard'); show('and addressed it', 'folded', 'pen'); P('and addressed it', 'deskPen', { place: OFF });
cam('dining', 'and addressed it', [0.9, 1.9, 2.9], [0, 1.35, 0.2], { fov: 40, move: 'creep' }); sfx('and addressed it', 'penscratch', -6);
cam('dining', 'i folded it', [0, 2.5, 2.4], [0, 1.3, 0.4], { fov: 46, move: 'creep' }); hide('i folded it', 'pen'); P('i folded it', 'deskPen', { place: [0.45, TT + 0.02, 0.75] });
hide('school trip i', 'folded'); show('school trip i', 'heldCard');
K('school trip i', 'me', 'dining', { place: [2.15, 0, -1.75], ry: H + 0.15, pose: 'point', face: 'smile' });
cam('dining', 'school trip i', [2.95, 1.6, 3.6], [2.95, 1.25, -1.85], { fov: 58 });
K('nana smiled and', 'nana', 'dining', { pose: 'sit', face: 'smug' }); cam('dining', 'nana smiled and', [3.0, 1.5, 0.2], [3.8, 1.4, -2.0], { fov: 40, move: 'creep' }); sfx('opened her drawer', 'scrape');
hide('thunk', 'heldCard'); show('thunk', 'folded'); P('opened her drawer', 'stamp', { place: [0, 2.2, 0.6] }); P('thunk', 'stamp', { to: [0, TT + 0.02, 0.6], dur: 0.3, linear: true });
cam('dining', 'thunk', [0, 2.7, 1.9], [0, TT, 0.6], { fov: 34, move: 'impact', cut: 'flash' }); sfx('thunk', 'stamp', -1); sfx('thunk', 'boom', -12);
P('the stamp', 'stamp', { place: OFF }); hide('the stamp', 'folded'); show('the stamp', 'stamped'); cam('dining', 'the stamp', [0, 2.5, 1.5], [0, TT, 0.6], { fov: 28, move: 'creep' });
show('it has to', 'nanaStamp'); K('it has to', 'nana', 'dining', { pose: { base: 'sit', rAf: 1.4 }, face: 'smug' }); cam('dining', 'it has to', [3.0, 1.0, 0.1], [3.8, 1.45, -2.0], { fov: 46, move: 'creep' });
K('why else would', 'me', 'dining', { pose: 'sad', face: 'shock' }); on('dining', 'why else would', 'me', 3.0, -0.9, { move: 'pull' });
// ───────── 9 I think I win ─────────
hide('still she was', 'nanaStamp', 'stamped'); K('still she was', 'nana', 'dining', { pose: { base: 'sit', hX: 0.5 }, face: 'sad' }); K('still she was', 'me', 'dining', { place: [1.6, 0, BEHIND], ry: 0.9, pose: 'idle', face: 'neutral' });
cam('dining', 'still she was', [-1.6, 2.2, 3.7], [2.6, 1.0, -1.6], { fov: 52, move: 'creep' }); num('still she was', 'two more sundays', '104');
K('two more sundays', 'me', 'dining', { place: [0, 0, BEHIND], ry: 0, pose: 'lookDown', face: 'neutral' }); shots.push({ at: 'two more sundays', set: 'dining', camera: 'Front of birthday table', move: 'push', K: 1.5 });
K('my hip stopped', 'me', 'street', { place: [SW, 0.1, 31], to: [SW, 0.1, 26.5], dur: 2.4, pose: 'idle', face: 'happy' }); hide('my hip stopped', 'glasses');
on('street', 'my hip stopped', 'me', 5.5, -0.8); sfx('my hip stopped', 'pop');
K('i thought it', 'me', 'street', { pose: 'lookUp', face: 'happy' }); on('street', 'i thought it', 'me', 2.6, 0.2, { move: 'rise' });
// ───────── 10 Theo ─────────
away('on monday a', 'street', 'me'); P('on monday a', 'taxi', { place: [4.2, 0.02, 37.0] }); P('on monday a', 'suitcase', { place: [7.9, 0.1, 39.4] });
K('on monday a', 'theo', 'street', { place: [7.2, 0.1, 38.7], ry: H, pose: 'idle', face: 'smile' });
cam('street', 'on monday a', [12.2, 1.3, 41.0], [6.6, 0.8, 38.3], { fov: 58 }); sfx('on monday a', 'cardoor', -4);
P('this is theo', 'taxi', { place: OFF }); P('this is theo', 'suitcase', { place: OFF }); K('this is theo', 'nana', 'dining', { pose: 'sit', face: 'smile' }); K('this is theo', 'theo', 'dining', { place: [2.3, 0, -1.4], ry: 0.2, pose: 'idle', face: 'happy' });
cam('dining', 'this is theo', [3.4, 1.45, 2.5], [3.1, 0.85, -1.8], { fov: 54 });
show('he is six', 'crayon'); on('dining', 'he is six', 'theo', 2.5, 0.15, { off: [0, -0.3, 0] });
K('theo waved at', 'theo', 'dining', { pose: 'wave', face: 'happy' }); cam('dining', 'theo waved at', [3.3, 1.2, 1.7], [2.3, 1.0, -1.4], { fov: 44 });
K('with a crayon', 'me', 'dining', { place: [0, 0, BEHIND], ry: 0.5, pose: 'idle', face: 'worried' }); on('dining', 'with a crayon', 'me', 2.6, -0.3, { move: 'creep' }); sfx('with a crayon', 'heartbeat', -10);
K('that sunday she', 'nana', 'dining', { place: [1.2, 0, BEHIND], ry: 0, pose: 'reach', face: 'smile' }); K('that sunday she', 'theo', 'dining', { place: [3.25, 0, 0.7], ry: -H + 0.3, pose: 'idle', face: 'happy' });
P('that sunday she', 'folded', { place: [2.1, TT, 0.6], visible: true }); cam('dining', 'that sunday she', [2.0, 2.3, 3.1], [1.7, 1.25, 0.2], { fov: 52, move: 'creep' });
K('theo reached for', 'theo', 'dining', { pose: 'reach' }); cam('dining', 'theo reached for', [1.6, 1.9, 3.4], [2.9, 1.15, 0.65], { fov: 40, move: 'creep' }); sfx('theo reached for', 'heartbeat', -8);
// ───────── 11 Ending ─────────
K('i took the', 'me', 'dining', { place: [2.0, 0, BEHIND], ry: 0, pose: 'hold', face: 'sad' }); K('i took the', 'theo', 'dining', { pose: 'idle', face: 'o' }); show('i took the', 'pen'); on('dining', 'i took the', 'me', 2.8, 0.1, { move: 'snap' }); sfx('i took the', 'penscratch', -5);
K('nana is 109', 'nana', 'street', { place: [1.5, 0.03, 37], to: [1.5, 0.03, 22], dur: 6, pose: 'idle', face: 'grin' }); num('nana is 109', 'i sign every', '109');
on('street', 'nana is 109', 'nana', 6.5, 0.6, { fov: 50, K: 1.5, tone: 'cold', exposure: 1.6 });
K('i sign every', 'me', 'dining', { place: [0.9, 0, BEHIND], ry: 0, pose: { base: 'hold', lean: 0.28, hX: 0.3 }, face: 'sad' }); K('i sign every', 'theo', 'dining', { place: [3.0, 0, 0.9], ry: -H + 0.3, pose: 'idle', face: 'happy' });
P('i sign every', 'folded', { place: [0.9, TT, 0.6] }); show('i sign every', 'glasses'); show('i sign every', 'pileC', 'pileA'); P('i sign every', 'pileB', { place: [-0.6, TT - 0.01, 0.8], visible: true });
cam('dining', 'i sign every', [1.95, 1.9, 4.8], [1.95, 1.3, 0.0], { fov: 60, move: 'pull', K: 1.5, tone: 'cold' }); sfx('i sign every', 'penscratch', -6);

const file = dir + 'episode.json', keep = process.argv.includes('--keep-shots') && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).shots : null;
const ep = { id: 'ep3', title: 'ep3 (provisional): get well cards', script, timing: { mode: 'draft', wpm: 165 },
  look: { lighting: 'Blue Sky Day', grade: 'Reference', quality: 'Balanced' },
  sound: { music: 'background_loop', under: 12 },
  sets: { street: { dir: 'suburban-autumn', light: 'Blue Sky Day' }, dining: { dir: 'home-dining', light: 'Sunset' }, class: { dir: 'classroom', light: 'Daylight' } },
  cast, props, keys, graphics, sounds, shots: keep ?? shots };
writeFileSync(file, JSON.stringify(ep, null, 1));
console.log(`ep3: ${shots.length} shots, ${keys.length} keys, ${Object.keys(props).length} props, ${graphics.length} graphics, ${sounds.length} sounds${keep ? ' (kept the shots already in episode.json)' : ''}`);
