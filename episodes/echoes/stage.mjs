// STALE since draft 2 (2026-12-11): episode.json is the source of truth now (wheel removed, shots moved round the set, new exposures).
// Do not re-run this without porting those changes; it would overwrite them.
// Staging for episodes/echoes: writes episode.json from script.txt. Re-runnable: edit here, run, reload the editor.
//   node episodes/echoes/stage.mjs            (add --keep-shots to keep the shots already in episode.json, e.g. after the Reference style pass)
// Set: dead-town (assets/src/sets/dead-town.mjs). Path runs down -Z: fence z 40, street z 34…0, forest z -6…-56, crater centre (0,-75).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const dir = fileURLToPath(new URL('.', import.meta.url)), PI = Math.PI;
const script = readFileSync(dir + 'script.txt', 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#')).join(' ');
const OFF = [40, -30, 40], DAY = 'Blue Sky Day', DUSK = 'Forest Sunset', NIGHT = 'Blue Night', DAWN = 'Autumn Sunrise';
const keys = [], shots = [], sounds = [], graphics = [], lights = [];
const K = (at, who, o) => keys.push({ at, who, ...o }), P = (at, prop, o) => keys.push({ at, prop, ...o });
// a shot from a camera position to a target; o: move, K, fov, light, tone, exposure, roll, cut
const cam = (at, p, t, o = {}) => { const d = [p[0] - t[0], p[1] - t[1], p[2] - t[2]], dist = Math.hypot(...d);
  shots.push({ at, set: 'town', point: t, dist: +dist.toFixed(2), yaw: +Math.atan2(d[0], d[2]).toFixed(3), pitch: +Math.asin(d[1] / dist).toFixed(3), move: 'push', K: 1, fov: 50, ...(o.light === NIGHT ? { exposure: 1.7 } : {}), ...o }); };
const on = (at, who, dist, yaw, o = {}) => shots.push({ at, set: 'town', on: who, dist, yaw, off: [0, -0.4, 0], move: 'push', K: 1, fov: 46, ...(o.light === NIGHT ? { exposure: 1.7 } : {}), ...o });
// an Echo (3.3 m, head at 3.0): whole figure from d metres at angle a round it, or its head
const EP = { echoA: [-4.6, -30, 0.3], echoB: [4.4, -35, -0.3], echoC: [-3.6, -42, 0.2], echoT: [0, 12, 0] };
const echo = (at, e, d, a, o = {}) => { const [x, z, ry] = EP[e]; cam(at, [x + Math.sin(ry + a) * d, 1.2, z + Math.cos(ry + a) * d], [x, 1.9, z], { move: 'creep', fov: 50, ...o }); };
const echoHead = (at, e, d, a, o = {}) => { const [x, z, ry] = EP[e]; cam(at, [x + Math.sin(ry + a) * d, 2.5, z + Math.cos(ry + a) * d], [x, 2.85, z], { move: 'creep', fov: 40, ...o }); };
const sfx = (at, name, db = -8) => sounds.push({ at, sfx: name, db });
const slopeY = z => { const r = Math.abs(z + 75); return r >= 15 ? 0 : r <= 8 ? -2.5 : -2.5 * (15 - r) / 7; };
const DOOR = [-0.35, -2.38, -73.2], INDOOR = [-0.35, -2.38, -73.45];

const cast = {
  guide: { id: 'kai', hair: 'hair-shag-swept', outfit: 'winter-owen', set: 'town', at: [0, 0, 37.5], ry: PI },
  mom: { id: 'maya', set: 'town', at: OFF },
  dad: { id: 'gus', hair: 'hair-white-short-spiky-fringe', outfit: 'winter-kai', set: 'town', at: OFF },
  boy: { id: 'noah', outfit: 'pyjamas-striped-green-men', scale: 0.68, set: 'town', at: OFF },
  walker: { id: 'brock', set: 'town', at: OFF },
};
const props = {
  hut: { id: 'hut', set: 'town', at: [0, -2.5, -75] },
  door: { id: 'hut-door', set: 'town', at: [-0.9, -2.38, -73.2], pivot: [-0.55, 0, 0], offset: [0.55, 0, 0], rot: [0, 1.7, 0] },
  wheel: { id: 'rusty-wheel', set: 'town', at: [10, 0, 0.9] },
  sign: { id: 'sign-quiet', set: 'town', at: [3, 0, 40.6] },
  ring: { id: 'gear-ring', set: 'town', at: [0, 0, -75], visible: false },
  pack: { id: 'pack-red-cans', set: 'town', at: [1.25, -2.5, -72.3], ry: 0.5, visible: false },
  // echoes: three in the forest, one in the street, one far in the night forest
  echoA: { id: 'echo-figure', set: 'town', at: [-4.6, 0, -30], ry: 0.3, sway: { angle: 0.03, period: 3.1, axis: 'z' } },
  echoB: { id: 'echo-figure', set: 'town', at: [4.4, 0, -35], ry: -0.3, sway: { angle: 0.03, period: 2.7, axis: 'z' } },
  echoC: { id: 'echo-figure', set: 'town', at: [-3.6, 0, -42], ry: 0.2, sway: { angle: 0.03, period: 3.4, axis: 'z' } },
  echoT: { id: 'echo-figure', set: 'town', at: [0, 0, 12], sway: { angle: 0.05, period: 2.2, axis: 'z' }, visible: false },
  shimA: { id: 'shimmer', set: 'town', at: [1.2, 0, 24], spin: 0.2 },
  shimB: { id: 'shimmer', set: 'town', at: [0, 0, 15], spin: 0.25, visible: false },
  shimF: { id: 'shimmer', set: 'town', at: [-3.9, 0, -38.4], spin: 0.2 },
  flat1: { id: 'tin-can-flat', set: 'town', at: [0.4, 0.04, 25.1] }, flat2: { id: 'tin-can-flat', set: 'town', at: [2.3, 0.04, 24.6], ry: 1 }, flat3: { id: 'tin-can-flat', set: 'town', at: [1.5, 0.04, 22.7], ry: 2 },
  bag: { id: 'backpack-red', h: 0.9, set: 'town', at: [-1.5, 0, 3] },
  can: { id: 'tin-can', h: 0.36, hold: 'guide', hand: 'right' },
  canFlat: { id: 'tin-can-flat', h: 0.07, set: 'town', at: OFF, visible: false },
  can2: { id: 'tin-can', h: 0.36, set: 'town', at: OFF, visible: false },
  can2Flat: { id: 'tin-can-flat', h: 0.07, set: 'town', at: OFF, visible: false },
  dadCan: { id: 'tin-can-red', h: 0.36, hold: 'dad', hand: 'right' },
  redFlat: { id: 'tin-can-flat-red', h: 0.07, set: 'town', at: [0.8, 0.04, -15], ry: 0.6 },
  notes: { id: 'music-notes', h: 0.55, hold: 'dad', hand: 'head', offset: [0.45, 0.55, 0.1], visible: false },
  notes2: { id: 'music-notes', h: 0.55, hold: 'guide', hand: 'head', offset: [0.45, 0.55, 0.1], visible: false },
};

// ───────── 1 Rule ─────────
cam(0, [0, 2.6, -57], [0, -1.2, -74], { move: 'push', K: 1.4, fov: 46, light: DAY });
cam('grants one wish', [1.2, -1.0, -65], [0.2, -0.9, -73.2], { move: 'creep', light: DAY });
cam('it stands where', [0, 20, -52], [0, -2, -75], { move: 'craneUp', K: 2, fov: 50, light: DAY });
cam('and nobody reaches', [0.3, 1.5, -18], [-1.5, 2.2, -32], { move: 'creep', fov: 44, light: DAY });
echo('without passing the', 'echoA', 8, 0.25, { light: DAY });
graphics.push({ at: 'passing the echoes', until: 'guiding people past', type: 'title', text: 'THE ECHOES' });
sfx('without passing the', 'boom', -12);
K('guiding people past', 'guide', { place: [0, 0, 38.5], to: [0, 0, 33.5], dur: 2.6, ry: PI, pose: 'idle', face: 'determined' });
on('guiding people past', 'guide', 4.6, 0.2, { move: 'pull', light: DAY });
// ───────── 2 How it works ─────────
cam('the night the star', [0, 1.8, 35], [0, 14, 0], { move: 'craneUp', K: 2, light: NIGHT, fov: 46 });
lights.push({ at: 'star fell the town', type: 'flash', dur: 0.2 }); sfx('star fell the town', 'boom', -10);
cam('the town next door', [0, 2.4, 35.5], [0, 5, 14], { move: 'push', K: 1.5, fov: 46, light: DAY });
K('the town next door', 'guide', { place: OFF });
cam('soldiers fenced it', [2.6, 1.7, 48.5], [0.8, 1.5, 40], { move: 'slideL', K: 2, fov: 44, light: DAY });
cam('named it the quiet', [3.4, 1.8, 45.4], [3, 1.9, 40.6], { move: 'push', K: 0.8, fov: 40, light: DAY }); sfx('named it the quiet', 'thud');
cam('now trees grow', [-1.5, 1.2, 27], [5, 8, 17], { move: 'rise', K: 2, fov: 46, light: DAY });
cam('and a rusty ferris', [-2.5, 1.5, 15], [10, 7.4, 0.9], { move: 'push', K: 1.2, fov: 60, light: DAY }); sfx('and a rusty ferris', 'scrape', -12);
cam('with nobody on it', [1.5, 2, 13], [10, 9, 0.9], { move: 'orbitL', K: 2, fov: 54, light: DAY });
// ───────── 3 What kills you ─────────
cam('some air shimmers', [-1.8, 1.5, 28.8], [1.2, 1.3, 24], { move: 'slideR', K: 2, fov: 44, light: DAY }); sfx('some air shimmers', 'whoosh', -12);
cam('folds anything flat', [1.3, 0.45, 26.2], [1.3, 0.05, 24.2], { move: 'push', K: 0.8, light: DAY }); sfx('folds anything flat', 'clink');
cam('some ground pulls', [-1.2, 1.3, 9], [-3.6, 0.9, 3], { move: 'push', K: 1, fov: 46, roll: 0.12, light: DAY });
P('pulls you sideways', 'bag', { to: [-6.75, 0.75, 3], dur: 0.55, linear: true }); P('pulls you sideways', 'bag', { rot: [0, 0, 1.57], dur: 0.5 }); sfx('pulls you sideways', 'whoosh'); sfx('not down', 'thud');
cam('pulls you sideways', [-1.2, 1.3, 9], [-4.4, 0.9, 3], { move: 'shake', K: 2, fov: 46, roll: 0.3, light: DAY });
cam('worst are the echoes', [0.2, 1.5, -17], [0, 2.2, -36], { move: 'creep', fov: 46, light: DAY }); sfx('worst are the echoes', 'boom', -12);
echo('tall thin shapes', 'echoA', 7, -0.3, { move: 'rise', K: 1.5, light: DAY });
echo('waiting among the', 'echoB', 9, 0.3, { move: 'slideL', K: 2, light: DAY });
echoHead('they talk in', 'echoA', 6, 0.15, { light: DAY, tone: 'cold' });
// a stranger answers and follows one into a shimmer
K('answer once and', 'walker', { place: [-1.2, 0, -33], to: [-3.4, 0, -37.3], dur: 3, ry: PI + 0.45, pose: { base: 'fwd', hX: 0.4, stiff: 1 }, face: 'neutral' });
cam('answer once and', [1.2, 1.7, -29.5], [-3, 1.5, -38.5], { move: 'push', K: 1, fov: 46, light: DAY });
K('into a trap', 'walker', { scale: 0.04, dur: 0.18 }); sfx('into a trap', 'clink', -4); sfx('into a trap', 'thud');
cam('into a trap', [-1.4, 1.2, -34.6], [-3.7, 1.0, -38.2], { move: 'snap', K: 2, light: DAY });
// ───────── 4 Guides and dad ─────────
K('we toss tin cans', 'walker', { place: OFF, scale: 1 });
K('we toss tin cans', 'guide', { place: [-0.4, 0, 30], ry: PI, pose: 'hold', face: 'determined' });
cam('we toss tin cans', [0.7, 2.5, 35], [0.4, 1.3, 26.5], { move: 'push', K: 0.8, light: DAY });
on('because a can finds', 'guide', 3.6, 0.5, { off: [0, -0.3, 0], move: 'push', K: 0.6, light: DAY });
P('trap before feet', 'can', { hold: null, place: [-0.1, 1.5, 29.4], to: [1.1, 1.5, 24.5], dur: 0.45, linear: true }); K('trap before feet', 'guide', { pose: 'point' }); sfx('trap before feet', 'whoosh');
cam('trap before feet', [0.7, 2.5, 35], [0.5, 1.3, 26], { move: 'push', K: 1.2, light: DAY });
P('my dad was a legend', 'can', { visible: false });
// dad, five years back (flashback tone)
K('my dad was a legend', 'guide', { place: OFF });
K('my dad was a legend', 'dad', { place: [0, 0, 37], ry: PI, pose: 'hold', face: 'smug' });
cam('my dad was a legend', [1.2, 1.5, 32.4], [0, 1.25, 37], { move: 'push', K: 0.8, light: DAY, tone: 'flashback' });
cam('he painted his cans', [-1.3, 1.3, 34.2], [-0.25, 1.15, 37], { move: 'push', K: 0.5, fov: 40, light: DAY, tone: 'flashback' });
K('and whistled three', 'dad', { place: [0, 0, 38.6], ry: 0, pose: 'idle', face: 'o' }); P('and whistled three', 'notes', { visible: true });
cam('and whistled three', [1.4, 1.6, 34.4], [0.1, 1.6, 38.6], { move: 'slideL', K: 1.5, fov: 44, light: DAY, tone: 'flashback' });
sfx('and whistled three', 'tink'); sfx('three notes at', 'tink2'); sfx('at the fence', 'tink');
P('then one day he', 'notes', { visible: false });
K('then one day he', 'dad', { place: [0, 0, 36], to: [0, 0, 24], dur: 5, ry: PI, pose: 'idle', face: 'determined' });
cam('then one day he', [1.2, 1.9, 39.2], [0, 1.3, 30], { move: 'push', K: 0.5, light: DUSK, tone: 'flashback' });
K('and never came back', 'dad', { place: OFF });
cam('and never came back', [1.2, 1.9, 39.2], [0, 1.3, 30], { move: 'pull', K: 1.5, light: DUSK, tone: 'flashback' });
K('i tell clients', 'guide', { place: [0, 0, 43], ry: 0, pose: 'talk', face: 'talk' }); P('i tell clients', 'can', { visible: true, hold: 'guide', hand: 'right' });
cam('i tell clients', [1.4, 1.6, 47.6], [0, 1.4, 43], { move: 'slideR', K: 1.5, light: DAY });
K('i am hunting for him', 'guide', { place: [0, 0, 41.2], ry: PI, pose: 'idle', face: 'sad' });
cam('i am hunting for him', [-2, 1.7, 45], [0, 1.5, 41.2], { move: 'creep', fov: 46, light: DAY });
// ───────── 5 The client ─────────
K('last spring a woman', 'mom', { place: [1.3, 0, 42.4], ry: 0, pose: 'idle', face: 'worried' });
K('last spring a woman', 'guide', { place: [-0.4, 0, 48], to: [-0.4, 0, 44.6], dur: 2.4, ry: PI, pose: 'idle', face: 'neutral' });
cam('last spring a woman', [7.6, 1.7, 44.2], [0.4, 1.2, 43.6], { move: 'push', K: 0.8, fov: 56, light: DUSK });
on('her little boy was', 'mom', 3.8, 0.25, { move: 'push', K: 0.7, light: DUSK, exposure: 1.4 }); K('her little boy was', 'mom', { pose: 'talk', face: 'sad' });
K('she would pay', 'mom', { pose: 'reach', face: 'worried' }); K('she would pay', 'guide', { face: 'worried' });
cam('she would pay', [6.6, 1.6, 42.8], [0.4, 1.2, 43.5], { move: 'slideL', K: 1.5, fov: 56, light: DUSK });
// ───────── 6 Journey (night) ─────────
K('we crawled under', 'guide', { place: [0, 0, 41.4], to: [0, 0, 38.4], dur: 3, ry: PI, pose: 'crawl', face: 'determined' });
K('we crawled under', 'mom', { place: [0.2, 0, 43.4], to: [0.2, 0, 40.6], dur: 3.2, ry: PI, pose: 'crawl', face: 'worried' });
cam('we crawled under', [4.4, 0.9, 44], [0.1, 0.4, 40.8], { move: 'slideL', K: 1.5, fov: 58, light: NIGHT });
K('into the dead town', 'guide', { place: [-0.5, 0, 36], to: [-0.5, 0, 31.5], dur: 3.2, ry: PI, pose: 'sneak', face: 'determined' });
K('into the dead town', 'mom', { place: [0.8, 0, 37.4], to: [0.8, 0, 33], dur: 3.2, ry: PI, pose: 'sneak', face: 'worried' });
cam('into the dead town', [0.2, 1.5, 25.5], [0.15, 1.2, 33.5], { move: 'pull', K: 1.2, fov: 56, light: NIGHT });
K('i tossed a can', 'guide', { place: [-0.4, 0, 30], ry: PI, pose: 'point', face: 'determined' }); K('i tossed a can', 'mom', { place: [0.9, 0, 31.2], ry: PI, pose: 'idle', face: 'worried' });
P('i tossed a can', 'can', { visible: true, hold: null, place: [-0.1, 1.5, 29.4], to: [1.15, 1.5, 24.6], dur: 0.5, linear: true }); sfx('i tossed a can', 'whoosh');
cam('i tossed a can', [0.4, 2.6, 36], [0.4, 1.3, 26.5], { move: 'push', K: 0.8, fov: 54, light: NIGHT });
P('it hit a shimmer', 'can', { visible: false }); P('it hit a shimmer', 'canFlat', { visible: true, place: [1.15, 1.5, 24.6], to: [0.9, 0.04, 26.1], dur: 0.4 }); sfx('it hit a shimmer', 'clink', -4);
cam('it hit a shimmer', [0.4, 2.6, 36], [0.8, 1.2, 25.5], { move: 'snap', K: 1.5, fov: 40, light: NIGHT });
cam('and folded into', [1.8, 0.6, 28.2], [0.9, 0.08, 26.1], { move: 'push', K: 0.7, fov: 40, light: NIGHT }); sfx('and folded into', 'ding', -12);
K('by the ferris wheel', 'guide', { place: [0.8, 0, 8.5], to: [0.6, 0, 5], dur: 2.4, ry: PI, pose: 'sneak', face: 'determined' });
K('by the ferris wheel', 'mom', { place: [-0.8, 0, 9.5], to: [-1.4, 0, 4], dur: 2.6, ry: PI, pose: 'sneak', face: 'worried' });
P('by the ferris wheel', 'bag', { visible: false });
cam('by the ferris wheel', [-4.4, 1.2, 14], [2.5, 4.2, 3], { move: 'push', K: 0.6, fov: 60, light: NIGHT });
cam('she put a foot', [1.2, 1.7, -3], [-2.6, 1.0, 3.8], { move: 'push', K: 0.6, fov: 58, light: NIGHT });
K('and the ground dragged', 'mom', { to: [-4.6, 0.45, 3], dur: 0.7, pose: { base: 'flail', rz: 1.2 }, face: 'shock' }); sfx('and the ground dragged', 'whoosh', -5);
K('and the ground dragged', 'guide', { face: 'shock', pose: 'reach', ry: PI * 1.5 });
cam('and the ground dragged', [1.2, 1.7, -3], [-5, 0.9, 3.1], { move: 'shake', K: 2, fov: 58, roll: 0.2, light: NIGHT });
K('i caught her sleeve', 'guide', { to: [-3.2, 0, 3.4], dur: 0.35, ry: PI * 1.5, pose: 'pull', face: 'determined' }); sfx('i caught her sleeve', 'thud');
cam('i caught her sleeve', [-4.2, 1.5, 9], [-5.4, 1.0, 3.1], { move: 'push', K: 0.6, fov: 50, roll: 0.15, light: NIGHT });
// ───────── 7 The Echo ─────────
K('then the crickets', 'guide', { place: [-0.5, 0, 21], ry: PI, pose: 'stop', face: 'worried' }); K('then the crickets', 'mom', { place: [0.9, 0, 21.8], ry: PI, pose: 'idle', face: 'worried' });
P('then the crickets', 'can2', { visible: true, hold: 'guide', hand: 'right' });
cam('then the crickets', [0.3, 1.5, 15.6], [0.2, 1.3, 21.4], { move: 'creep', fov: 50, light: NIGHT }); sfx('then the crickets', 'lampoff');
P('between two apartment', 'echoT', { visible: true });
cam('between two apartment', [0.4, 2.6, 27.5], [0.1, 1.8, 14], { move: 'push', K: 0.8, fov: 50, light: NIGHT }); sfx('between two apartment', 'boom', -8);
echo('its sheet waving', 'echoT', 8, 0.15, { light: NIGHT });
echoHead('it spoke in a', 'echoT', 6, -0.1, { light: NIGHT, tone: 'cold' }); sfx('it spoke in a', 'heartbeat', -10);
on('mom it said', 'mom', 3.6, -0.2, { move: 'snap', K: 1.5, light: NIGHT, exposure: 2.6 }); K('mom it said', 'mom', { face: 'shock' });
graphics.push({ at: 'mom it said', until: 'she walked straight', type: 'title', text: '“Mom?”' });
P('she walked straight', 'shimB', { visible: true }); K('she walked straight', 'mom', { to: [0.2, 0, 16.9], dur: 3.4, ry: PI, pose: { base: 'reach', stiff: 1 }, face: 'cry' }); K('she walked straight', 'guide', { face: 'shock', pose: 'reach' });
cam('she walked straight', [0.6, 2.7, 28], [0.2, 1.5, 15.5], { move: 'push', K: 0.6, fov: 50, light: NIGHT });
cam('into shimmering air', [-4.6, 1.5, 21.5], [0.1, 1.3, 16.6], { move: 'slideL', K: 1.2, fov: 56, light: NIGHT });
P('my can flew past', 'can2', { hold: null, place: [-0.3, 1.5, 20.6], to: [0.25, 1.6, 15.5], dur: 0.4, linear: true }); K('my can flew past', 'guide', { pose: 'point', face: 'yell' }); sfx('my can flew past', 'whoosh');
cam('my can flew past', [0.6, 2.7, 28], [0.2, 1.5, 15.5], { move: 'push', K: 1.5, fov: 50, light: NIGHT });
P('and folded flat', 'can2', { visible: false }); P('and folded flat', 'can2Flat', { visible: true, place: [0.25, 1.6, 15.6], to: [0.25, 0.04, 15.9], dur: 0.35 }); sfx('and folded flat', 'clink', -4);
cam('and folded flat', [-3.4, 1.2, 19.8], [0.2, 0.8, 16.3], { move: 'snap', K: 1.5, fov: 50, light: NIGHT });
K('i shoved her down', 'guide', { place: [-0.3, 0, 19], to: [0.1, 0, 17.6], dur: 0.4, ry: PI, pose: 'push', face: 'yell' });
K('her down in the mud', 'mom', { place: [0.3, 0, 17.6], ry: PI * 0.5, pose: 'faceplant', face: 'cry' }); K('her down in the mud', 'guide', { place: [0.2, 0, 18.3], ry: PI, pose: 'crouch', face: 'determined' }); sfx('her down in the mud', 'thud', -4);
cam('i shoved her down', [-5, 1.4, 19.4], [0.2, 0.7, 17.8], { move: 'shake', K: 1.5, fov: 54, light: NIGHT });
cam('and held on', [-4, 1.3, 20.4], [0.2, 0.6, 17.9], { move: 'push', K: 0.5, fov: 52, light: NIGHT });
P('until the voice quit', 'echoT', { visible: false });
cam('until the voice quit', [-3.8, 1.4, 21], [0, 1.4, 13.5], { move: 'pull', K: 1, fov: 56, light: NIGHT });
// ───────── 8 The clue ─────────
K('deeper in a flat', 'mom', { place: [-1.2, 0, -8], to: [-1.4, 0, -11.6], dur: 3, ry: PI, pose: 'idle', face: 'sad' });
K('deeper in a flat', 'guide', { place: [0.3, 0, -10], to: [0.4, 0, -13.6], dur: 2.4, ry: PI, pose: 'idle', face: 'neutral' });
cam('deeper in a flat', [1.9, 0.6, -18.4], [0.5, 0.7, -14.2], { move: 'push', K: 0.5, fov: 56, light: DAY });
K('lay in the moss', 'guide', { pose: 'crouch', face: 'shock' });
cam('lay in the moss', [1.5, 0.55, -16.2], [0.8, 0.06, -15], { move: 'push', K: 0.8, light: DAY }); sfx('lay in the moss', 'ding', -10);
K('that night someone', 'guide', { place: [0.3, 0, -23.6], ry: PI * 0.9, pose: 'sit', face: 'worried' }); K('that night someone', 'mom', { place: [-1.5, 0, -23.2], ry: PI * 0.5, pose: 'faint', face: 'asleep' });
cam('that night someone', [3.2, 1.4, -18.2], [-0.6, 0.6, -23.4], { move: 'push', K: 0.5, fov: 58, light: NIGHT });
K('whistled three notes far', 'guide', { pose: 'listen', face: 'shock' }); sfx('whistled three notes far', 'tink', -12); sfx('three notes far inside', 'tink2', -12); sfx('far inside the quiet', 'tink', -12);
cam('far inside the quiet', [0, 1.6, -27], [-1, 2.4, -44], { move: 'creep', fov: 44, light: NIGHT, exposure: 2.2 });
echo('an echo maybe', 'echoC', 9, 0.1, { light: NIGHT, tone: 'cold' });
on('or my dad', 'guide', 3.4, 0.2, { off: [0, -0.2, 0], move: 'push', K: 0.5, light: NIGHT }); K('or my dad', 'guide', { face: 'determined' });
K('at sunrise i sprinted', 'guide', { place: [0, 0, -30], to: [0, 0, -52], dur: 3.2, ry: PI, pose: 'jog', face: 'determined' });
K('at sunrise i sprinted', 'mom', { place: [0.6, 0, -26], to: [0.6, 0, -46], dur: 3.6, ry: PI, pose: 'jog', face: 'worried' });
cam('at sunrise i sprinted', [0.4, 1.3, -55.5], [0.2, 1.3, -45], { move: 'pull', K: 0.6, fov: 54, light: DAWN });
// ───────── 9 The hut ─────────
K('the trees opened', 'guide', { place: [0, 0, -57], to: [0, 0, -59.3], dur: 1.2, ry: PI, pose: 'idle', face: 'o' }); K('the trees opened', 'mom', { place: OFF });
cam('the trees opened', [1.2, 3.6, -50.5], [0, -1.2, -72], { move: 'craneUp', K: 1.5, fov: 54, light: DAWN });
cam('at the bottom sat', [1.6, -0.6, -63], [0.2, -0.9, -73.2], { move: 'push', K: 1, light: DAWN });
cam('a lamp burning', [2.2, -1.0, -68.6], [1.3, -0.9, -73.2], { move: 'creep', fov: 40, light: DAWN });
K('and in the doorway', 'dad', { place: INDOOR, ry: 0, pose: 'idle', face: 'smile' }); P('and in the doorway', 'dadCan', { visible: false });
cam('and in the doorway', [-0.1, -0.9, -68], [-0.35, -1.0, -73.3], { move: 'push', K: 1, fov: 40, light: DAWN }); sfx('and in the doorway', 'boom', -10);
on('thinner greyer', 'dad', 3.4, 0.1, { off: [0, -0.2, 0], move: 'creep', light: DAWN });
K('he waved me in', 'dad', { pose: 'wave', face: 'happy' });
cam('he waved me in', [0.3, -1.0, -69.4], [-0.35, -1.1, -73.3], { move: 'push', K: 0.5, fov: 40, light: DAWN });
K('i ran', 'guide', { to: [0, slopeY(-62.2), -62.2], dur: 0.9, ry: PI, pose: 'jog', face: 'happy' });
cam('i ran', [-1.2, -1.0, -68], [0.2, 0.4, -60.8], { move: 'push', K: 0.5, fov: 52, light: DAWN });
K('the woman grabbed', 'mom', { place: [0.5, 0, -59.6], to: [0.75, slopeY(-61.4), -61.4], dur: 0.4, ry: PI, pose: 'pull', face: 'shock' }); K('the woman grabbed', 'guide', { pose: 'flail', face: 'shock' }); sfx('the woman grabbed', 'thud');
cam('the woman grabbed', [-1.8, -0.5, -67], [0.4, 0.6, -61.7], { move: 'snap', K: 1, fov: 50, light: DAWN });
K('she stared at', 'guide', { pose: 'idle', face: 'worried', ry: PI * 0.75 }); K('she stared at', 'mom', { pose: 'reach', face: 'shock' });
on('she stared at', 'mom', 3.6, 0.3, { off: [0, -0.2, 0], move: 'push', K: 0.5, light: DAWN });
// what she sees: her boy in the same doorway
K('my boy she said', 'dad', { place: OFF }); K('my boy she said', 'boy', { place: INDOOR, ry: 0, pose: 'wave', face: 'happy' });
cam('my boy she said', [-0.1, -1.2, -68.6], [-0.35, -1.4, -73.3], { move: 'push', K: 0.8, fov: 40, light: DAWN, tone: 'dream' });
on('he is right there', 'mom', 3.4, -0.2, { off: [0, -0.2, 0], move: 'creep', light: DAWN }); K('he is right there', 'mom', { pose: 'point', face: 'cry' });
// ───────── 10 The turn ─────────
P('then i remembered', 'echoT', { visible: true }); P('then i remembered', 'shimB', { visible: false }); K('then i remembered', 'boy', { place: OFF }); K('then i remembered', 'dad', { place: INDOOR, ry: 0, pose: 'wave', face: 'happy' });
on('then i remembered', 'guide', 3.4, -0.25, { off: [0, -0.2, 0], move: 'push', K: 0.6, light: DAWN }); K('then i remembered', 'guide', { face: 'worried', pose: 'think' });
echo('the echo in town', 'echoT', 8, 0.15, { move: 'push', K: 0.6, light: NIGHT, tone: 'flashback' });
echoHead('it spoke with her', 'echoT', 6, -0.1, { light: NIGHT, tone: 'flashback' });
echo('and echoes only borrow', 'echoA', 8, 0.2, { move: 'slideR', K: 1.5, light: DAY, tone: 'cold' });
on('voices of people', 'guide', 3.2, 0.15, { off: [0, -0.15, 0], move: 'creep', light: DAWN }); K('voices of people', 'guide', { face: 'shock', pose: 'idle' });
P('her boy was not', 'echoT', { visible: false });
on('her boy was not', 'mom', 3.4, 0.2, { off: [0, -0.2, 0], move: 'push', K: 0.5, light: DAWN, exposure: 1.5 }); K('her boy was not', 'mom', { pose: 'idle', face: 'cry' });
K('he was gone', 'dad', { place: OFF }); K('he was gone', 'boy', { place: INDOOR, ry: 0, pose: 'idle', face: 'smile' });
cam('he was gone', [-0.1, -1.2, -68.6], [-0.35, -1.4, -73.3], { move: 'pull', K: 1, fov: 40, light: DAWN, tone: 'dream' });
K('she had come to', 'boy', { place: OFF }); K('she had come to', 'dad', { place: INDOOR, ry: 0, pose: 'wave', face: 'happy' });
cam('she had come to', [-2.6, 0.2, -66.5], [0.5, 0.4, -61.6], { move: 'push', K: 0.6, fov: 54, light: DAWN });
cam('one doorway and', [-0.1, -1.0, -68.4], [-0.35, -1.2, -73.3], { move: 'push', K: 0.4, fov: 40, light: DAWN });
K('each of us saw', 'dad', { place: OFF }); K('each of us saw', 'boy', { place: INDOOR, ry: 0, pose: 'wave', face: 'happy' });
cam('each of us saw', [-0.1, -1.0, -68.2], [-0.35, -1.2, -73.3], { move: 'push', K: 0.4, fov: 40, light: DAWN, cut: 'flash' });
K('somebody else', 'boy', { place: OFF }); K('somebody else', 'dad', { place: INDOOR, ry: 0, pose: 'wave', face: 'happy' });
cam('somebody else', [-0.1, -1.0, -68], [-0.35, -1.2, -73.3], { move: 'push', K: 0.4, fov: 40, light: DAWN, cut: 'flash' });
cam('the hut was never', [3.2, -1.9, -67.6], [0, -0.6, -74.5], { move: 'creep', fov: 48, light: DAWN, tone: 'dread' }); sfx('the hut was never', 'boom', -8);
K('it was the biggest', 'dad', { place: OFF });
cam('it was the biggest', [-0.25, -1.0, -68.2], [-0.35, -1.1, -73.6], { move: 'creep', fov: 40, light: DAWN, tone: 'dread' }); sfx('it was the biggest', 'heartbeat', -8);
// ───────── 11 She goes in ─────────
K('she let go of me', 'mom', { pose: 'idle', face: 'happy', to: [0.5, slopeY(-63), -63], dur: 1.4, ry: PI }); K('she let go of me', 'guide', { pose: 'idle', face: 'worried', ry: PI });
cam('she let go of me', [-2.2, -0.6, -67.4], [0.4, 0.4, -62], { move: 'push', K: 0.5, fov: 52, light: DAWN });
K('she walked down', 'mom', { to: [-0.35, -2.5, -71.6], dur: 2.2, ry: PI, pose: 'idle', face: 'happy' });
cam('she walked down', [-3.4, -1.2, -66.4], [-0.2, -1.6, -70.4], { move: 'push', K: 0.5, fov: 56, light: DAWN });
K('knelt at the door', 'mom', { place: [-0.35, -2.5, -72.4], ry: PI * 0.8, pose: { base: 'crouch', rAf: 1.2, lAf: 1.2, rEl: 1.1, lEl: 1.1, rAo: -0.3, lAo: -0.3 }, face: 'cry' });
cam('knelt at the door', [3.6, -1.5, -69.4], [-0.3, -1.7, -72.7], { move: 'push', K: 0.5, light: DAWN });
cam('round nothing', [2.2, -1.3, -69.6], [-0.35, -1.45, -72.8], { move: 'creep', fov: 46, light: DAWN });
K('then she went inside', 'mom', { to: [-0.35, -2.38, -74.2], dur: 1.6, ry: PI, pose: 'idle', face: 'happy' });
cam('then she went inside', [0.6, -1.0, -68.8], [-0.35, -1.2, -73.3], { move: 'push', K: 0.5, fov: 40, light: DAWN });
K('and the door shut', 'mom', { place: OFF }); P('and the door shut', 'door', { rot: [0, 0, 0], dur: 0.25 }); sfx('and the door shut', 'thud', -3);
cam('and the door shut', [0.6, -1.0, -68.8], [-0.35, -1.2, -73.3], { move: 'impact', K: 1.5, fov: 34, light: DAWN });
// ───────── 12 Ending ─────────
P('around the crater', 'ring', { visible: true }); P('around the crater', 'pack', { visible: true });
K('around the crater', 'guide', { place: [0, 0, -59.6], ry: PI * 0.6, pose: 'idle', face: 'shock' });
on('around the crater', 'guide', 3.8, 0.3, { off: [0, -0.2, 0], move: 'orbitR', K: 2, light: DAY });
cam('lay backpacks boots', [2.8, 0.8, -60.4], [6.5, 0.35, -59.8], { move: 'slideR', K: 1.5, fov: 50, light: DAY });
cam('one for every guide', [0, 15, -53], [0, -1, -75], { move: 'craneUp', K: 2, fov: 58, light: DAY });
K('by the door sat', 'guide', { place: [0.5, slopeY(-66), -66], to: [1.5, -2.5, -70.6], dur: 2.2, ry: PI, pose: 'idle', face: 'worried' });
cam('by the door sat', [3.2, -1.6, -69.6], [1.25, -2.1, -72.3], { move: 'push', K: 0.6, fov: 44, light: DAY });
cam('full of red cans', [2.3, -1.6, -70.5], [1.25, -2.05, -72.3], { move: 'creep', fov: 40, light: DAY });
P('the door creaked', 'door', { rot: [0, 1.7, 0], dur: 1.3 }); sfx('the door creaked', 'scrape', -4); sfx('the door creaked', 'squeak', -8);
K('the door creaked', 'dad', { place: INDOOR, ry: 0, pose: 'wave', face: 'happy' });
cam('the door creaked', [-0.2, -1.0, -68.4], [-0.4, -1.2, -73.2], { move: 'creep', fov: 40, light: DAY });
cam('my dad was there', [0.3, -0.7, -66.6], [-0.1, -1.3, -73], { move: 'push', K: 0.5, fov: 44, light: DAY });
on('still waving', 'dad', 3.4, 0.15, { off: [0, -0.2, 0], move: 'creep', light: DAY });
K('i whistled two notes', 'guide', { face: 'o', ry: PI }); P('i whistled two notes', 'notes2', { visible: true }); sfx('i whistled two notes', 'tink'); sfx('two notes and', 'tink2');
on('i whistled two notes', 'guide', 3.4, 0.25, { off: [0, -0.15, 0], move: 'push', K: 0.4, light: DAY });
P('and waited for his', 'notes2', { visible: false }); K('and waited for his', 'guide', { face: 'worried' });
cam('and waited for his', [0.3, -0.7, -66.6], [-0.1, -1.3, -73], { move: 'creep', fov: 44, light: DAY });
on('silence', 'dad', 3, 0, { off: [0, -0.15, 0], move: 'creep', light: DAY, tone: 'dread' }); sfx('silence', 'lampoff', -6);
K('so i set one red', 'guide', { place: [1.9, -2.5, -71], ry: PI * 1.1, pose: 'crouch', face: 'sad' }); P('so i set one red', 'redFlat', { place: [1.95, -2.46, -72.2] }); sfx('one red can beside', 'clink', -8);
cam('so i set one red', [4.6, -1.5, -68.8], [1.6, -1.9, -71.8], { move: 'push', K: 0.5, light: DAY });
K('and walked home', 'guide', { place: [0.6, -2.5, -69], to: [0.3, 0, -59.5], dur: 5, ry: 0, pose: 'idle', face: 'sad' });
cam('and walked home', [3.4, -1.8, -73], [0.6, -1.0, -65], { move: 'pull', K: 1, fov: 56, light: DAY });

let ep = { id: 'echoes', title: 'Echoes (draft)', script, timing: { mode: 'draft', wpm: 165 },
  look: { lighting: DAY, grade: 'Reference', quality: 'Balanced', style: 'plus', fx: { fill: 1 } },
  sets: { town: { dir: 'dead-town', light: DAY } }, cast, props, keys, lights, graphics, shots, sounds };
const out = dir + 'episode.json';
if (process.argv.includes('--keep-shots') && existsSync(out)) ep.shots = JSON.parse(readFileSync(out, 'utf8')).shots;
const line = v => JSON.stringify(v), list = (k, a) => `"${k}": [\n${a.map(x => '  ' + line(x)).join(',\n')}\n ]`, map = (k, o) => `"${k}": {\n${Object.entries(o).map(([n, v]) => `  ${line(n)}: ${line(v)}`).join(',\n')}\n }`;
writeFileSync(out, `{\n "id": ${line(ep.id)}, "title": ${line(ep.title)},\n "script": ${line(ep.script)},\n "timing": ${line(ep.timing)},\n "look": ${line(ep.look)},\n "sets": ${line(ep.sets)},\n ${map('cast', ep.cast)},\n ${map('props', ep.props)},\n ${list('keys', ep.keys)},\n ${list('lights', ep.lights)},\n ${list('graphics', ep.graphics)},\n ${list('shots', ep.shots)},\n ${list('sounds', ep.sounds)}\n}\n`);
console.log(`echoes: ${ep.shots.length} shots, ${keys.length} keys, ${sounds.length} sounds`);
