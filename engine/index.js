import {greywater} from '../episodes/ep9-greywater/trail.js';
import {forestExchange} from '../episodes/ep9-forest-duel/motion.js';
import {exchange} from '../episodes/ep9-duel/motion.js';
import {createCinema} from './cinematic/index.js';
import { overhead } from '../episodes/ep9-recut/pass.js';
// The engine: plays one episode file. Everything else (stage page, library pages, headless render, stills) talks only to this.
//   const engine = await createEngine(W, H);  await engine.load('/episodes/<id>/episode.json');
//   engine.render(t)   draws time t (seconds) into engine.canvas, deterministically
//   engine.update(episode)   re-stage after an edit (fast unless sets, cast or look changed)
//   engine.duration, engine.words, engine.shots, engine.keys, engine.actors, engine.sets, engine.episode
// World (sets, cast GLBs, lighting, grade): engine/studio (snapshot of the studio engine). Camera, movement, faces,
// captions: engine/kit + engine/actor.js.
//
// Episode rules the engine applies:
//   times      seconds, or a phrase from the script (the cut lands on its first word)
//   sets       "sets": { key: { dir, light } }  (or "set": { dir } for one). Sets sit 600 m apart; every position in the
//              file is local to a set, and the engine adds the offset.
//   positions  [x, y, z] in metres, or the name of a mark in that set (GET /api/sets/<dir>)
//   shots      { at, set, on | at-point, dist, yaw, pitch, move, ... }  or  { at, set, camera: "<saved set camera>" }
//   keys       { at, who, pose, face, to (walk there), place (appear there), ry, set }  set defaults to the shot's set
//   sound      see engine/audio.js (music bed + sound effects)
//   props      see engine/props.js        graphics   [{ at, until, type, over, text, ... }]  (the kit's rule UI, below)
//   shots      may add  cut: 'flash' | 'black' | 'dip' | 'glitch' | 'land' | 'tear'  (the last two bend the picture: engine/cutfx.js)
//   look       captions: a kit caption preset (default classic)
//   shots      on: may be a prop (engine/props.js). exposure: 1.3 (multiplier)   tone: 'flashback' | 'dream' | 'cold' | 'dread' | { grade values }
//   lights     [{ at, type: 'flash' | 'flicker' | 'exposure' | 'lamps', ... }]  light cues (see update())    look.fx.fill: 1  night fill light
//   cast       a role may add "silhouette": "#000000": drawn unlit in that one colour (2026-12-14, ep7; opt-in)
//   cast       a role may add "glb": "/episodes/<id>/cast/<name>.glb": that model in place of the library character's own
//              (2026-12-15, ep8, opt-in). "id" must still name a library character the episode uses for no other role.
//   shots      (2026-12-16, ep9, opt-in) "focus": [[u, metres], ...] + "focusDur": a focus pull on a locked frame (needs look.fx.dof)
//   cast       (2026-12-16, ep9, opt-in) "gait": "codex" walks with Codex's approved knight gait; "cloth": true moves the knight's cape and plume
//   cast       (2026-12-16, ep9, opt-in) "knight": "battered" | "thawing" | "clean": Codex's knight leader and its condition over
//              look-ep7-commander (episodes/ep9/knight/, ×1.08). "ghost": 0.4: drawn see-through at that opacity, ice-blue (a fixed look).
//   weather    "weather": { preset: 'blizzard' | 'snow' | 'rain', wind, gust, haze, clear, glow, smoke, keys }; shot "weather": false |
//              { intensity, haze, gust, wind }. Snow layers, gusts, haze and wind-torn smoke (2026-12-16, ep9, opt-in): engine/weather.js
//   images     (2026-12-17, opt-in) "images": [{ at, dur | until, file: "/episodes/<id>/media/<file>" }]: a still image laid
//              full-frame over the picture from at for dur seconds (default 3), cover-cropped to 9:16 or 16:9. It sits on its own
//              timeline row like sounds; the shots underneath carry on. Captions and graphics draw over it.
import { makeAtmosphere } from './atmosphere.js';
import { makeWeather, planWeather } from './weather.js';
import * as T from 'three';
import { Stage } from './studio/stage';
import { placeCamera, setFrame, makeW, fakeWords, pauseMarks, captionAt, drawCaption, MOVES } from './kit/cam.js';
import { Track } from './kit/pose.js';
import { Actor, loadFaces } from './actor.js';
import { check } from './check.js';
import { loadProp, makePart, makeCrowd } from './props.js';
import { palettes } from './studio/look';
import { createOverlay, uiApi } from './kit/overlay.js';
import { STUD } from './actor.js';
import { SFX, MUSIC } from './audio.js';
import { lookFx, builderLook, contactShadows, bakedLight } from './looks.js';
import { wearHair } from './hair.js';
import { castLook } from './wardrobe-catalog.js';
import { makePictureFx, landing } from './cutfx.js';
import { applyCastOutfit, keepOriginalHead } from './cast-outfit.js';

const FOREST_PLATE = '/episodes/ep9-recut/forest';
const FOREST_FRAMES = 252;
const FOREST_FPS = 12;

async function loadForestPlate() {
  const frames = new Array(FOREST_FRAMES);
  let next = 0;
  await Promise.all(Array.from({ length: 12 }, async () => {
    while (next < frames.length) {
      const index = next++;
      const image = new Image();
      image.src = `${FOREST_PLATE}/${index}.jpg`;
      try { await image.decode(); } catch {
        throw new Error(`Could not load opening plate frame ${index}`);
      }
      frames[index] = image;
    }
  }));
  return frames;
}

const SPACING = 600, FILL = 2.4;   // fill 1 lifts a face in a Blue Night interior from about 20 to about 55 of 255
// shot tones: a per-shot change to the Reference grade ("tone": "flashback", or an object of grade values)

// Camera path (2026-12-18, Ep12-HG, opt-in; the owner's "ZeroForge camera" skill: move, don't cut). A shot with
// "path": [{ at, pos: [x,y,z], look: [x,y,z], fov, roll?, shake?, stop? }, ...] glides through every key: a monotone cubic per
// channel (no overshoot; no stop between keys unless a key says stop), held before the first key and after the last.
// roll in degrees; shake (metres) adds a pure-in-t tremor round the key's position. Times in film seconds, places in set metres.
function monoCubic(xs, ys, stops, t) {
  const n = xs.length; if (n === 1 || t <= xs[0]) return ys[0]; if (t >= xs[n - 1]) return ys[n - 1];
  let i = 0; while (t > xs[i + 1]) i++;
  const h = j => xs[j + 1] - xs[j], d = j => (ys[j + 1] - ys[j]) / h(j);
  const m = j => { if (stops[j]) return 0; if (j === 0) return d(0); if (j === n - 1) return d(n - 2); const a = d(j - 1), b = d(j);
    return a * b <= 0 ? 0 : 3 * (h(j - 1) + h(j)) / ((2 * h(j) + h(j - 1)) / a + (h(j) + 2 * h(j - 1)) / b); };
  const H = h(i), s = (t - xs[i]) / H, s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * ys[i] + (s3 - 2 * s2 + s) * H * m(i) + (-2 * s3 + 3 * s2) * ys[i + 1] + (s3 - s2) * H * m(i + 1);
}
function camPath(camera, sh, t, placed) {
  const k = sh.path, xs = k.map(q => q.at), stops = k.map(q => !!q.stop), x = sh.set?.x ?? 0;
  const ch = f => monoCubic(xs, k.map(f), stops, t);
  // shakes (opt-in): [{ at, amp, decay }] impacts that hit the camera and die away (a landing, a blast)
  const hits = (sh.shakes ?? []).reduce((v, q) => v + (t >= q.at ? q.amp * Math.exp(-(t - q.at) / (q.decay ?? 0.35)) : 0), 0);
  const sk = ch(q => q.shake ?? 0) + hits, jig = i => sk * (Math.sin(t * (31 + i * 7)) * 0.6 + Math.sin(t * (53 + i * 11) + i) * 0.4);
  camera.position.set(ch(q => q.pos[0]) + x + jig(0), ch(q => q.pos[1]) + jig(1), ch(q => q.pos[2]) + jig(2));
  const look = new T.Vector3(ch(q => q.look[0]) + x, ch(q => q.look[1]), ch(q => q.look[2]));
  camera.up.set(0, 1, 0); camera.lookAt(look);
  const roll = ch(q => q.roll ?? 0); if (roll) camera.rotateZ(roll * Math.PI / 180);
  camera.fov = ch(q => q.fov ?? 46); camera.clearViewOffset?.(); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  if (placed?.target?.copy) placed.target.copy(look);
}

export const TONES = {
  flashback: { saturation: 0.45, vibrance: 0, warm: 0.09, black: 0.06, white: 0.9, bloom: 0.25 },
  dream: { saturation: 1.25, white: 0.93, warm: 0.03, bloom: 0.35 },
  cold: { saturation: 0.8, warm: -0.06 },
  dread: { saturation: 0.7, contrast: 1.12, warm: -0.03 },
};
// rule graphics (engine/kit/overlay.js) by how they are timed: over a character until `until` (held), over a character for
// `dur` seconds (pop), over a character from `at` to `until` (over), or on the whole frame from `at` to `until` (timed)
export const GRAPHICS = { number: 'held', pill: 'pop', bubble: 'pop', textfx: 'pop', mascot: 'over', banner: 'timed', title: 'timed', card: 'timed', clock: 'timed', page: 'timed', note: 'timed', photo: 'timed', peephole: 'timed' };
// every cut effect a shot may name. The first four are drawn on the 2D layer, from the kit's runtime ('black' holds for blackFor s; whip
// moves add streaks); 'land' and 'tear' bend the picture itself (engine/cutfx.js)
export const CUTS = ['flash', 'black', 'dip', 'glitch', 'land', 'tear'];
function cutFx(g, sh, t, VW, VH) {
  const age = t - sh.t0;
  if (sh.cut === 'flash' && age < (sh.flashFor ?? 0.16)) { const fd = sh.flashFor ?? 0.16; g.fillStyle = `rgba(255,255,255,${sh.flashFor ? Math.min(1, 1.6 * (1 - age / fd)) : 1 - age / fd})`; g.fillRect(0, 0, VW, VH); }   // flashFor (2026-12-19, ep12-hg, opt-in): a longer, blinding white-out
  else if (sh.cut === 'black') { const hold = sh.blackFor ?? 0.4, a = age < hold ? 1 : Math.max(0, 1 - (age - hold) / 0.15); if (a > 0) { g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(0, 0, VW, VH); } }
  else if (sh.cut === 'dip' && age < 0.35) { g.fillStyle = `rgba(0,0,0,${1 - age / 0.35})`; g.fillRect(0, 0, VW, VH); }
  else if (sh.cut === 'glitch' && age < 0.22) { for (let i = 0; i < 9; i++) { const y = ((i * 197 + Math.floor(t * 60) * 53) % VH), h = VH * 0.015 * (1 + (i % 3)); g.fillStyle = ['rgba(255,0,80,0.35)', 'rgba(0,255,220,0.35)', 'rgba(255,255,255,0.25)'][i % 3]; g.fillRect((i % 2 ? 1 : -1) * VW * 0.03, y, VW, h); } }
  if (sh._whip > 0.05) { const k = sh._whip; g.save(); g.globalAlpha = 0.35 * k; g.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) { const y = (i * 0.0385 + (t * 3.1 % 0.04)) * VH; g.fillRect(0, y, VW, VH * 0.004 * (1 + (i % 4))); } g.restore(); }
}
// a saved set camera (position + target) in the kit's shot terms
export { MOVES };
export const cameraShot = (p, target) => { const d = [p[0] - target[0], p[1] - target[1], p[2] - target[2]], dist = Math.hypot(...d); return { point: target, dist, yaw: Math.atan2(d[0], d[2]), pitch: Math.asin(d[1] / dist) }; };

export async function createEngine(W = 540, H = 960) {
  // Landscape (16:9) films, 2026-12-17: the owner's rules for a wide picture are no captions and the cinematic look.
  // The mode is the shape of the picture, so every page and the renderer get it by asking for a wide canvas.
  const LAND = W > H; setFrame(W, H);
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), ctx = canvas.getContext('2d');
  const capG = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d');
  const mount = document.createElement('div'); mount.style.cssText = 'position:absolute;left:-9999px;width:270px;height:480px'; document.body.append(mount);
  const renderer = Stage.exportRenderer(); renderer.setSize(W, H, false);
  await Promise.all([loadFaces(), document.fonts.load('700 60px Poppins')]);
  let storm, cinema, stage, camera, atmosphere, weather, actors = {}, props = {}, worldSpec = '', blobs, worldGrade, lookOver = {};
  let undoOverhead, forestFrames;
  const images = new Map();   // "images" files by url, loaded once
  // cover-crop: a still of any shape fills the picture (middle band / middle column) instead of being stretched
  const cover = (g, img, width, height) => { const want = width / height, cw = Math.min(img.width, img.height * want), ch = Math.min(img.height, img.width / want); g.drawImage(img, (img.width - cw) / 2, (img.height - ch) / 2, cw, ch, 0, 0, width, height); };
  const resetOverhead = () => {
    undoOverhead?.();
    undoOverhead = undefined;
  };
  function drawSource(g, sh, t, width, height) {
    if (sh.blank) {
      g.fillStyle = '#000';
      g.fillRect(0, 0, width, height);
      return;
    }
    if (sh.walk) return engine.walk.draw(renderer, g, width, height);
    if (sh.plate) {
      const time = Math.max(0, t - sh.t0 + (sh.plate.offset ?? 0));
      return cover(g, forestFrames[Math.min(FOREST_FRAMES - 1, Math.floor(time * FOREST_FPS))], width, height);
    }
    stage.draw(renderer, camera);
    g.drawImage(renderer.domElement, 0, 0, width, height);
  }

  // the look in force: the episode's, with anything setLook() put on top. Options (style, fx) apply without a rebuild.
  const applyLook = () => { engine.look = { ...(engine.episode?.look || {}), ...(LAND ? { style: 'landscape' } : {}), ...lookOver }; engine.fx = lookFx(engine.look); if (stage) { stage.setFx?.(engine.fx); stage.quality(engine.look.quality || stage.project.quality, false); } };
  const OV = createOverlay(), ui = uiApi(OV), _hp = new T.Vector3(), pictureFx = makePictureFx(W, H);
  // where a graphic sits: `above` kit studs over the top of an actor's head, in picture pixels (null when behind the camera)
  const projectHead = (actor, t, above) => { actor.headPos(_hp); _hp.y += 0.34 + above * STUD * 0.35; _hp.project(camera); return _hp.z > 1 || _hp.z < -1 ? null : { x: (_hp.x + 1) / 2 * W, y: (1 - _hp.y) / 2 * H }; };
  const setInfo = {};   // set library info by dir (marks, cameras); engine.forgetSet(dir) after saving a new mark
  const engine = {
    canvas, landscape: LAND, captions: !LAND, duration: 0, words: [], shots: [], keys: [], graphics: [], sounds: [], actors: {}, props: {}, sets: {}, cast: {}, images: [], episode: null, get stage() { return stage; },
    forgetSet(dir) { delete setInfo[dir]; },
    forgetImage(url) { images.delete(url); },   // after an image file is replaced on disk under the same name
    // try a look on the loaded episode without touching its file: { lighting, grade, style, fx, quality }, plus
    // forceLighting / forceGrade to beat a set's or shot's own (the comparison page uses those). setLook() clears it.
    setLook(look = {}) { lookOver = look; applyLook(); },
    // load(url | episode object): play that episode. update(episode): re-stage after an edit; the world (sets, cast
    // GLBs) is rebuilt only when the sets, cast or look changed. If the episode has a mistake (unknown phrase, mark,
    // pose…) update throws and the previous staging stays on screen.
    async load(src) { const ep = typeof src === 'string' ? await (await fetch(src, { cache: 'no-store' })).json() : src; await engine.update(ep); engine.render(0); },
    async update(ep) {
      // a cast entry may name a saved preset (characters/<name>.json); its own fields win. The episode itself is not changed.
      const cast = {};
      for (const [role, c] of Object.entries(ep.cast)) cast[role] = c.character ? { ...await (await fetch(`/characters/${c.character}.json`, { cache: 'no-store' })).json(), ...c } : c;
      // timing: silent draft = word times at a fixed rate; the final voice will replace `words` and everything reflows
      // timing.mode 'voice': word times from the final take (tools/voice.py → episodes/<id>/voice/words.json), same words as the draft clock
      const draft = fakeWords(pauseMarks(ep.script || '').replace(/\[[^\]]*\]/g, ' '), ep.timing?.wpm ?? 200);
      const words = ep.timing?.mode === 'voice' ? await (await fetch(ep.timing.words, { cache: 'no-store' })).json() : draft, W_ = makeW(words);
      if (words.length !== draft.length) throw new Error(`timing: the voice has ${words.length} words, the script ${draft.length}`);
      const time = (at, what) => { if (typeof at === 'number') return at; const off = /^(.*\S)\s*([+-]\d*\.?\d+)$/.exec(at); try { return off ? W_(off[1]) + Number(off[2]) : W_(at); } catch (e) { throw new Error(`${what}: ${e.message}`); } };   // 'phrase+0.12': that many seconds after the phrase starts (ep6: a hammer's recoil)

      // sets: library info (marks, saved cameras) and where each one sits in the world
      const sets = {};
      for (const [i, [key, s]] of Object.entries(ep.sets || { main: ep.set }).entries()) {
        const info = s.dir ? (setInfo[s.dir] ??= await (await fetch('/api/sets/' + s.dir)).json()) : { marks: {}, cameras: {} };
        sets[key] = { ...s, key, x: SPACING * i, marks: info.marks, cameras: info.cameras };
      }
      const first = Object.keys(sets)[0];
      const setOf = (key, what) => sets[key ?? first] ?? (() => { throw new Error(`${what}: no set "${key}" (have: ${Object.keys(sets).join(', ')})`); })();
      const pos = (v, set, what) => {   // set-local [x,y,z] or mark name → world
        if (typeof v === 'string') { const m = set.marks[v]; if (!m) throw new Error(`${what}: no mark "${v}" in ${set.dir} (have: ${Object.keys(set.marks).join(', ') || 'none'})`); v = m.p; }
        return [v[0] + set.x, v[1], v[2]];
      };

      const duration = ep.duration ?? (words.length ? words.at(-1).e + 0.5 : 5);
      const shots = ep.shots.map((s, i) => {
        const what = `shot ${i + 1}`, set = setOf(s.set, what), sh = { ...s, set, index: i, subject: s.on ?? s.camera ?? 'view', offAbs: true, t0: time(s.at, what) };
        delete sh.at;
        if (s.on && !cast[s.on] && !ep.props?.[s.on]) throw new Error(`${what}: no cast member or prop "${s.on}" (have: ${[...Object.keys(cast), ...Object.keys(ep.props || {})].join(', ')})`);
        if (s.tone && typeof s.tone === 'string' && !TONES[s.tone]) throw new Error(`${what}: unknown tone "${s.tone}" (have: ${Object.keys(TONES).join(', ')})`);
        if (s.move && !MOVES.includes(s.move)) throw new Error(`${what}: unknown move "${s.move}"`);
        if (s.cut && !CUTS.includes(s.cut)) throw new Error(`${what}: unknown cut "${s.cut}" (have: ${CUTS.join(', ')})`);
        if (s.camera) { const c = set.cameras[s.camera]; if (!c) throw new Error(`${what}: no camera "${s.camera}" in ${set.dir} (have: ${Object.keys(set.cameras).join(', ') || 'none'})`); Object.assign(sh, cameraShot(c.p, c.target), { camera: undefined }); }
        if (sh.point) { sh.at = pos(sh.point, set, what); sh.on = undefined; }
        return sh;
      }).sort((a, b) => a.t0 - b.t0);
      if (!shots.length) throw new Error('the episode has no shots');
      shots[0].t0 = 0; shots.forEach((s, i) => { s.t1 = shots[i + 1]?.t0 ?? duration; });
      const shotAt = t => { let sh = shots[0]; for (const s of shots) if (s.t0 <= t) sh = s; return sh; };
      const keys = (ep.keys || []).map((k, i) => {
        const what = `key ${i + 1}`, t = time(k.at, what), set = k.set ? setOf(k.set, what) : shotAt(t + 1e-3).set;
        if (k.prop) { if (k.hold && !cast[k.hold]) throw new Error(`${what}: no cast member "${k.hold}"`); }
        else if (!cast[k.who]) throw new Error(`${what}: no cast member "${k.who}" (have: ${Object.keys(cast).join(', ')})`);
        return { ...k, t, index: i, to: k.to && pos(k.to, set, what), place: k.place && pos(k.place, set, what) };
      }).sort((a, b) => a.t - b.t);
      // props and graphics are checked here too, so a mistake is reported before anything on screen changes
      const propDefs = Object.fromEntries(Object.entries(ep.props || {}).map(([name, p]) => { const what = `prop "${name}"`; if (p.hold && !cast[p.hold]) throw new Error(`${what}: no cast member "${p.hold}"`); return [name, { ...p, at: pos(p.at ?? [0, 0, 0], setOf(p.set, what), what), setX: setOf(p.set, what).x }]; }));
      // light cues: { at, type: 'flash' (dur, light) | 'flicker' (until | dur, rate, low) | 'exposure' (to, dur) | 'lamps' (to, dur) }
      const cues = { flash: [], flicker: [], exposure: new Track(1), lamps: new Track(1), any: !!ep.lights?.length, lampsUsed: false };
      (ep.lights || []).forEach((c, i) => { const what = `light cue ${i + 1}`, t = time(c.at, what);
        if (c.type === 'flash') { if (c.light && !palettes[c.light]) throw new Error(`${what}: unknown lighting "${c.light}"`); cues.flash.push({ t0: t, t1: t + (c.dur ?? 0.12), light: c.light ?? 'Lightning Flash' }); }
        else if (c.type === 'flicker') cues.flicker.push({ t0: t, t1: c.until !== undefined ? time(c.until, what) : t + (c.dur ?? 1), rate: c.rate ?? 14, low: c.low ?? 0.3 });
        else if (c.type === 'exposure') cues.exposure.add(t, c.to ?? 1, c.dur ?? 0.5);
        else if (c.type === 'lamps') { cues.lamps.add(t, c.to ?? 0, c.dur ?? 0.3); cues.lampsUsed = true; }
        else throw new Error(`${what}: unknown type "${c.type}" (have: flash, flicker, exposure, lamps)`); });
      cues.lampsUsed ||= cues.flicker.length > 0;
      if ((cues.any || ep.shots.some(s => s.exposure || s.tone)) && (ep.look?.grade ?? 'Reference') !== 'Reference') throw new Error('light cues, shot exposure and shot tone need look.grade "Reference"');
      for (const k of keys) if (k.prop && !propDefs[k.prop]) throw new Error(`key ${k.index + 1}: no prop "${k.prop}" (have: ${Object.keys(propDefs).join(', ') || 'none'})`);
      const stills = (ep.images || []).map((m, i) => {
        const what = `image ${i + 1}`; if (typeof m.file !== 'string') throw new Error(`${what}: needs "file"`);
        const t0 = time(m.at, what), t1 = m.until !== undefined ? time(m.until, what) : t0 + (m.dur ?? 3);
        return { ...m, t0, t1, index: i };
      });
      const graphics = (ep.graphics || []).map((g, i) => {
        const what = `graphic ${i + 1}`, t0 = time(g.at, what), t1 = g.until === undefined ? undefined : time(g.until, what);
        if (!GRAPHICS[g.type]) throw new Error(`${what}: unknown type "${g.type}" (have: ${Object.keys(GRAPHICS).join(', ')})`);
        if (GRAPHICS[g.type] !== 'timed' && !cast[g.over]) throw new Error(`${what}: "over" must be a cast member (have: ${Object.keys(cast).join(', ')})`);
        return { ...g, t0, t1, index: i };
      });
      const sounds = (ep.sounds || []).map((s, i) => { if (!SFX.includes(s.sfx)) throw new Error(`sound ${i + 1}: unknown effect "${s.sfx}" (have: ${SFX.join(', ')})`); return { ...s, t: time(s.at, `sound ${i + 1}`), index: i }; }).sort((a, b) => a.t - b.t);
      if (ep.sound?.music && !MUSIC.includes(ep.sound.music)) throw new Error(`sound: unknown music "${ep.sound.music}" (have: ${MUSIC.join(', ')})`);
      const weatherPlan = planWeather(ep, time, sets, shots, duration, first);   // weather (ep9, opt-in): checked here, before the world changes
      const starts = Object.fromEntries(Object.entries(cast).map(([role, c]) => [role, pos(c.at ?? [0, 0, 0], setOf(c.set, `cast "${role}"`), `cast "${role}"`)]));

      if (shots.some(sh => sh.walk) && !engine.walk) {
        const {createWalk} = await import('../episodes/ep9-recut/walk/walk.js');
        engine.walk = await createWalk(W,H);
      }
      if (shots.some(sh => sh.plate && !sh.blank)) forestFrames ??= await loadForestPlate();
      for (const m of stills) if (!images.has(m.file)) {   // "images" (2026-12-17, opt-in)
        const image = new Image(); image.src = m.file;
        try { await image.decode(); } catch { throw new Error(`image ${m.index + 1}: could not load "${m.file}"`); }
        images.set(m.file, image);
      }
      resetOverhead();
      // the world: only rebuilt when something in it changed
      const spec = { id: 'world', look: builderLook(ep.look), sets: Object.fromEntries(Object.entries(sets).map(([k, s]) => [k, { dir: s.dir ?? null, hide: s.hide || [] }])),
        cast: Object.fromEntries(Object.entries(cast).map(([role, c]) => [role, { id: c.id, ...(c.outfit ? { outfit: c.outfit } : {}), ...(c.h ? { h: c.h } : {}) }])) };
      const electricEdit = ep.id === 'ep12-hg-edit';
      const powerEdit = ep.id === 'ep11-edit';
      const southWoods = (powerEdit || ep.id === 'ep11') && sets.town?.dir === 'fantasy-town';
      const stagedSpec = JSON.stringify([spec, southWoods, electricEdit, powerEdit, (ep.id === "ep12" || ep.id === "ep12-hg") && !!ep.fight && ep.id, !!ep.stormRevision, Object.values(cast).map(c => castLook(c.outfit) ? (c.outfitColors ? [c.hair || '', c.outfitColors] : c.hair || '') : null), Object.values(cast).map(c => c.silhouette || ''), Object.values(cast).map(c => c.glb || ''), Object.values(cast).map(c => [c.knight || '', c.ghost || 0, c.gait || '', !!c.cloth])]);   // silhouette, knight, ghost: rebuild to undo
      if (stagedSpec !== worldSpec) {
        const baseSpec = { ...spec, cast: Object.fromEntries(Object.entries(spec.cast).map(([role, c]) => {
          const { outfit, ...base } = c;
          return [role, castLook(outfit) ? base : c];
        })) };
        const world = await fetch('/world', { method: 'POST', body: JSON.stringify(baseSpec) }); if (!world.ok) throw new Error('world build failed: ' + await world.text());
        const project = await world.json();
        for (const c of Object.values(cast)) if (c.glb && project.assets['cast-' + c.id]) project.assets['cast-' + c.id] = { ...project.assets['cast-' + c.id], data: c.glb };   // cast "glb" (ep8, opt-in)
        project.clips = project.clips.filter(c => c.track !== 'lighting');   // lighting follows our shots (render), not the world's stub shots
        cinema?.dispose(); weather?.dispose(); if (stage) stage.dispose();   // one WebGL context per stage: free the old one
        mount.replaceChildren(); stage = new Stage(mount, project); await stage.ready(); stage.quality(project.quality, false);
        cinema = createCinema(stage); stage.evaluate(0, false);
        if (southWoods) {
          const { installWoods } = await import('../sets/fountain-road/woods.js');
          installWoods(stage.scene);
        }
        atmosphere = makeAtmosphere(stage.scene,stage.scene.fog,stage.sky); weather = makeWeather(stage.scene); camera = stage.getCamera(0, W / H);   // the stage's own film camera: draw() only runs the grade passes for it
        actors = {};
        const actorEntities = project.entities.filter(e => e.kind === 'actor');
        for (const [index, [role, c]] of Object.entries(cast).entries()) {
          const e = actorEntities[index];
          if (!e || e.asset !== 'cast-' + c.id) throw new Error(`cast "${role}": no character "${c.id}"`);
          const part = stage.parts.get(e.id), look = castLook(c.outfit), outfit = look && (c.outfitColors ? { ...look, ...c.outfitColors } : look);   // outfitColors: { top, pants, shoe } over the look's own
          if (outfit) applyCastOutfit(part, outfit, e.modelHeight ?? 2, c.hair);
          if (c.knight) { const [{ leader }, { condition }] = await Promise.all([import('../episodes/ep9/knight/knight-leader.js'), import('../episodes/ep9/knight/condition.js')]);   // ep9 knight (opt-in)
            leader(part.node); condition(part.node, c.knight); part.node.scale.multiplyScalar(1.08);
            if (c.cloth) { const { knightCloth } = await import('../episodes/ep9/knight/cloth.js'); part.cloth = knightCloth(part.node); } }   /* ep9: Codex's cape + plume cloth (opt-in) */
          actors[role] = new Actor(role, part, starts[role], c.ry ?? 0, c.face); if (c.gait) actors[role].gait = c.gait; if (part.cloth) actors[role].cloth = part.cloth;   /* ep9: gait "codex", cloth (opt-in) */
          if (outfit) keepOriginalHead(part);
        }
        storm = electricEdit ? (await import('../episodes/ep12-hg-edit/perform.js')).direct(stage) : ep.id === 'ep12-hg' && ep.fight ? (await import('../episodes/ep12-hg/fight.js')).direct(stage) : ep.id === 'ep12' && ep.fight ? (await import('../episodes/ep12/fight.js')).direct(stage)
          : powerEdit ? (await import('../episodes/ep11-edit/perform.js')).direct(stage,actors)
          : southWoods && ep.stormRevision ? (await import('../episodes/ep11/storm/direct.js')).direct(stage,actors) : null;
        worldSpec = stagedSpec; props = {}; blobs = contactShadows(stage.scene); worldGrade = project.grade;   // a new scene: props are added again below
      }
      for (const [role, a] of Object.entries(actors)) await wearHair(a, cast[role].hair, cast[role].hairColor, cast[role].hairScale ?? 1);   // library hair in place of the GLB's own (engine/hair.js)
      // silhouette (2026-12-14, ep7, opt-in): a cast entry with "silhouette": "#000000" is drawn unlit in that one colour (body,
      // clothes, hair, face), so no light shows on it. The face keeps its own material (the face code sets its map + transparency).
      for (const [role, a] of Object.entries(actors)) { const col = cast[role].silhouette; if (!col) continue;
        const body = new T.MeshBasicMaterial({ color: col }); a.root.traverse(o => { if (!o.isMesh) return; o.material = o.name === 'face' ? new T.MeshBasicMaterial({ color: col, transparent: true }) : body; o.castShadow = false; }); }
      // ghost (2026-12-16, ep9, opt-in): "ghost": 0.4 draws the role see-through, ice-blue (copies of its materials, made once)
      for (const [role, a] of Object.entries(actors)) { const g = cast[role].ghost; if (!g) continue;
        a.root.traverse(o => { if (!o.isMesh || o.userData.ghost) return; o.userData.ghost = true; o.castShadow = false;
          const see = [].concat(o.material).map(m => { const c = m.clone(); c.transparent = true; c.opacity = g; c.depthWrite = true; /* depth kept: inner armour layers stay hidden */ if (c.emissive) { c.emissive.set('#8fd0ff'); c.emissiveIntensity = 0.4; } return c; });
          o.material = Array.isArray(o.material) ? see : see[0]; }); }
      // props: load what is new, drop what is gone
      for (const [name, d] of Object.entries(propDefs)) { if (d.part || d.crowd) continue; const sig = d.shape ? JSON.stringify([d.shape, d.size, d.color]) : `${d.id}|${d.h ?? ''}`; if (props[name]?.sig !== sig) { props[name]?.dispose(); props[name] = await loadProp(name, d.id, d.h, d); props[name].sig = sig; stage.scene.add(props[name].node); } props[name].reset(d); }
      // parts of a set or of a prop, and crowds: made after the props and cast they are taken from
      for (const [name, d] of Object.entries(propDefs)) { if (!d.part && !d.crowd) continue; const sig = JSON.stringify(d.part ? ['part', d.part, d.of, d.setX, d.hinge, d.cut] : ['crowd', d.crowd, d.count, d.area, d.seed, d.tint]);
        if (props[name]?.sig !== sig || (d.part && !props[name].alive(stage.scene))) { props[name]?.dispose(); props[name] = d.part ? makePart(name, d, stage.scene, props) : makeCrowd(name, d, actors); props[name].sig = sig; if (d.crowd) stage.scene.add(props[name].node); }
        props[name].reset(d); }
      for (const name of Object.keys(props)) if (!propDefs[name]) { props[name].dispose(); delete props[name]; }
      { const clip = Object.values(propDefs).some(d => d.cut !== undefined); stage.renderer.localClippingEnabled = clip; renderer.localClippingEnabled = clip; }   // a cut part (props.js, ep6) needs clipping; off otherwise
      // staging: fresh timelines for every actor, then the keys. On a bad key the old timelines come back.
      const old = Object.fromEntries(Object.entries(actors).map(([role, a]) => [role, a.T]));
      try {
        for (const [role, a] of Object.entries(actors)) { a.T = { pos: new Track(starts[role]), ry: new Track(cast[role].ry ?? 0), pose: new Track({}), face: new Track('smile', true), walk: [] }; a.setFit(cast[role].face); }
        for (const k of keys) try { (k.prop ? props[k.prop] : actors[k.who]).key(k.t, k); } catch (e) { throw new Error(`key ${k.index + 1}: ${e.message}`); }
      } catch (e) { for (const [role, a] of Object.entries(actors)) a.T = old[role]; throw e; }
      for (const sh of shots) if (typeof sh.on === 'string') sh.on = actors[sh.on] ?? props[sh.on];
      // the fill light: a soft lamp by the camera that keeps the subject readable at night (look.fx.fill, 0 = off)
      if (!stage.fillLight) { stage.fillLight = new T.PointLight('#c9d6ff', 0, 0, 2); stage.fillLight.visible = false; stage.scene.add(stage.fillLight); }
      engine.cues = cues;
      engine.defaultWeather = weatherPlan;
      engine.activeWeather = weatherPlan;
      for (const set of Object.values(sets)) {
        if (!set.localWeather) continue;
        const { start, duration, weather: config } = set.localWeather;
        const localShots = shots.filter(s => s.set === set).map(s => ({...s, t0: s.t0 - start}));
        set.weatherPlan = planWeather({weather: config}, time, sets, localShots, duration, set.key);
      }
      weather.prepare(weatherPlan);   // weather (ep9, opt-in): nothing when the episode has none
      // on-screen graphics (the kit's rule UI) and caption preset
      OV.items.length = 0; OV.setStyle(ep.look?.captions || 'classic'); if (ep.look?.captionColors) OV.setColors(ep.look.captionColors);
      for (const g of graphics) {
        const kind = GRAPHICS[g.type], a = actors[g.over], end = g.t1 ?? g.t0 + (g.dur ?? 1.5), o = { ...g, t1: g.t1, dur: g.t1 !== undefined ? g.t1 - g.t0 : g.dur };
        if (kind === 'held') ui[g.type](a, g.t0, g.text, o);                       // number: stays until `until` (or the end)
        else if (kind === 'pop') ui[g.type](a, g.t0, g.text, o);                   // pill, bubble, textfx: `dur` seconds
        else if (kind === 'over') ui[g.type](a, g.t0, end, g.kind ?? 'sun', o);    // mascot
        else if (g.type === 'page' || g.type === 'note') ui[g.type](g.t0, end, g.lines || [g.text], { ...o, at: g.lineTimes?.map((x, i) => time(x, `graphic ${g.index + 1} line ${i + 1}`)) });
        else if (g.type === 'photo' || g.type === 'peephole') ui[g.type](g.t0, end, o);
        else ui[g.type](g.t0, end, g.text, o);                                      // banner, title, card, clock
      }
      Object.assign(engine, { duration, words, shots, keys, graphics, sounds, images: stills, actors, props, sets, cast, episode: ep }); applyLook();
      // env (2026-12-21, one-hundred, opt-in): "env": "/episodes/<id>/env.js", an episode's own environment module: default export (engine, stage) => { stage, pose(t, shot, camera), dispose() }
      if (engine.env) { engine.env.dispose(); engine.env = null; } if (ep.env) engine.env = (await import(/* @vite-ignore */ ep.env)).default(engine, stage);
      await bakedLight(stage, engine.fx.bake || 0, stage.lighting ?? stage.project.lighting, engine.fx.tone === 'agx');   // the first picture waits for a set's baked light
    },
    // the episode's wind at t in m/s ({ x, z, speed, gust }), zero without weather: what props and cloth should follow
    wind(t) { return weather ? weather.wind(t) : { x: 0, z: 0, speed: 0, gust: 0 }; },
    shotAt(t) { let sh = engine.shots[0]; for (const s of engine.shots) if (s.t0 <= t) sh = s; return sh; },
    // everything in place for time t, without drawing: lighting, world, cast, camera. Returns where the camera looks.
    pose(t) {
      t = Math.max(0, Math.min(engine.duration, t));
      const sh = engine.shotAt(t);
      resetOverhead();
      storm?.reset();
      cinema.reset();
      if (sh.walk) return engine.walk.pose(sh,t);
      if (sh.blank || sh.plate) return { target: camera.position.clone() };
      stage.project.lighting = engine.look.forceLighting ?? sh.light ?? sh.set.light ?? engine.look.lighting ?? 'Blue Sky Day';
      stage.project.grade = engine.look.forceGrade ?? sh.grade ?? sh.set.grade ?? lookOver.grade ?? worldGrade;   // a set or shot may carry its own grade (night scenes in a day episode)
      const C = engine.cues, flash = C.flash.find(f => t >= f.t0 && t < f.t1); if (flash) stage.project.lighting = flash.light;
      stage.evaluate(t, false);
      // exposure and tone for this frame: the episode's grade changes × the shot's × the cues'. Untouched when none is used.
      const flick = C.flicker.find(f => t >= f.t0 && t < f.t1), n = flick && Math.floor(t * flick.rate), dip = flick && (Math.sin(n * 12.9898) * 43758.5453 % 1 + 1) % 1 < 0.45 ? flick.low : 1;
      const mul = (sh.exposure ?? 1) * C.exposure.at(t) * dip, tone = typeof sh.tone === 'string' ? TONES[sh.tone] : sh.tone;
      if (mul !== 1 || tone) { const g = { ...engine.fx.grade, ...tone }; g.exposure = (engine.fx.grade?.exposure ?? 1) * (tone?.exposure ?? 1) * mul; stage.fx = { ...engine.fx, grade: g }; } else if (stage.fx !== engine.fx) stage.fx = engine.fx;
      if (C.lampsUsed) { const base = engine.fx.practicals ? palettes[stage.project.lighting].practical : 1, k = base * C.lamps.at(t) * dip; for (const part of stage.parts.values()) for (const lamp of part.node.children) if (lamp.isPointLight && lamp.userData.power !== undefined) { lamp.intensity = lamp.userData.power * k; lamp.visible = k > 0; } }
      for (const a of Object.values(actors)) a.update(t);
      const following = cinema.walk(sh, t, actors);
      for (const a of Object.values(actors)) if (a !== following) a.cloth?.(a.walkAmp > 0 ? t : 0, a.gaitPhase || 0);   /* ep9 cloth: cape and plume move with the walk (and its gusts); settled when he stands or sits */
      stage.scene.updateMatrixWorld(true); for (const p of Object.values(props)) p.update(t, actors);
      for (const p of Object.values(props)) if (p.def?.joint) p.update(t, actors);   // props riding a joint (ep6): again, now that the parts have posed the rig
      // riders: a character keyed with `ride` sits on a prop and turns with it (episodes/lullaby: Liam on Lullaby's back)
      for (const a of Object.values(actors)) { const r = a.T.ride?.at(t), p = r && props[r.on]; if (p) { const w = p.def?.part ? (p.node.updateWorldMatrix(true, false), { pos: p.node.getWorldPosition(new T.Vector3()), q: p.node.getWorldQuaternion(new T.Quaternion()), s: p.node.getWorldScale(new T.Vector3()).x }) : { pos: p.node.position, q: p.node.quaternion, s: p.node.scale.x };   // a part of a prop (a giant's hand) sits deep in its model: use where it is in the world (ep6)
        a.root.position.set(...(r.offset ?? p.seat())).multiplyScalar(w.s); if (!r.hang) a.root.position.applyQuaternion(w.q); a.root.position.add(w.pos); a.root.rotation.y = r.hang ? r.ry : new T.Euler().setFromQuaternion(w.q, 'YXZ').y + r.ry; a.root.updateMatrixWorld(true); for (const q of Object.values(props)) if (q.T.hold?.at(t)?.who === a.name) q.update(t, actors); } }   // what a rider holds moves with them   // hang: a person held from above dangles straight down, not swung round with the hand
      storm?.pose(engine,t,sh);
      const placed = cinema.camera(camera, sh) ?? placeCamera(camera, sh, t);
      if (sh.path?.length && !engine.cameraOverride) camPath(camera, sh, t, placed);   // path (2026-12-18, ep12-hg, opt-in): keyed continuous camera
      if (!engine.cameraOverride && !engine.episode.shots[sh.index].edited) storm?.camera(camera,placed);
      if (engine.cameraOverride) { const o = engine.cameraOverride; camera.position.fromArray(o.pos); camera.quaternion.fromArray(o.quat); camera.clearViewOffset(); if (o.fov) camera.fov = o.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); }   // the editor's camera tool (2026-12-14, ep7): a live pose while dragging
      const fog = sh.set.dir === 'dead-town' ? engine.look.forceFog ?? sh.fog ?? sh.set.fog : typeof sh.fog === 'object' ? sh.fog : 'off';   // other sets: only a shot's own { density, mix } fog
      const plan = sh.set.weatherPlan ?? engine.defaultWeather;
      if (engine.activeWeather !== plan) {
        weather.prepare(plan);
        engine.activeWeather = plan;
      }
      const weatherTime = t - (sh.set.localWeather?.start ?? 0);
      const haze = fog === 'off' && weather.haze(sh, weatherTime, palettes[stage.project.lighting]);   // weather haze (ep9) only where no other fog is set
      atmosphere(haze || fog,camera,sh.set.x,palettes[stage.project.lighting]);
      weather.apply(sh, weatherTime, palettes[stage.project.lighting], stage.scene.fog);
      // what the look options aim at: the subject's head, or the point the shot looks at
      const focus = (stage.fxShot ??= { focus: new T.Vector3(), dist: 0 }).focus; if (sh.on?.headPos) sh.on.headPos(focus); else focus.copy(placed.target);
      stage.fxShot.dist = (sh.dist ?? 12) * Math.tan(T.MathUtils.degToRad(sh.fov ?? 40) / 2) / Math.tan(T.MathUtils.degToRad(20));   // the shot's own distance (not the move's), as if on the kit's 40° lens
      // focus pull (2026-12-16, ep9, opt-in): shot "focus": [[u, metres], ...] with u = (t - shot start) / "focusDur" (default 4 s);
      // eased between keys in inverse distance (Codex's lens.js), on the view ray; depth of field forced on for the shot (needs look.fx.dof)
      if (sh.focus?.length) { const u = T.MathUtils.clamp((t - sh.t0) / (sh.focusDur ?? 4), 0, 1), k = sh.focus; let i = 0; while (i < k.length - 2 && u >= k[i + 1][0]) i++;
        const [ua, ma] = k[i], [ub, mb] = k[Math.min(i + 1, k.length - 1)], e = ub > ua ? T.MathUtils.smoothstep(u, ua, ub) : 1, m = 1 / T.MathUtils.lerp(1 / ma, 1 / mb, e);
        focus.copy(camera.position).addScaledVector(camera.getWorldDirection(new T.Vector3()), m); stage.fxShot.dist = 1.75;
        if (sh.lens) stage.fx = { ...stage.fx, dof: (engine.fx.dof || 1) * sh.lens }; }   /* lens (2026-12-17, ep9, opt-in): blur strength for a pull; 2.4 matches Codex's lens.js cap (2.9% of the frame against our 1.2%) */
      const fill = engine.fx.fill || 0, L = stage.fillLight; L.visible = fill > 0;
      if (fill > 0) { const d = Math.max(1.5, camera.position.distanceTo(focus)); L.position.copy(camera.position).add(new T.Vector3(0.6, 0.9, 2 * d).applyQuaternion(camera.quaternion)); L.intensity = fill * FILL * 9 * d * d; }   // three subject-distances back, so what stands nearer the camera is not burnt out
      blobs.update(Object.values(actors), engine.fx.contact || 0);
      bakedLight(stage, engine.fx.bake || 0, stage.lighting ?? stage.project.lighting, engine.fx.tone === 'agx');
      cinema.setup(sh, t, props, actors);
      if (sh.cinematic?.greywater) undoOverhead = greywater(stage.scene, props, actors, t - (sh.cinematic.greywaterStart ?? 0), sh.set.x);
      if (sh.cinematic?.forestDuel) { const own = sh.cinematic.ownCamera && [camera.position.clone(), camera.quaternion.clone(), camera.fov];   // ownCamera (ep9-recut hook B, opt-in): the duel plays, the shot keeps its own camera
        undoOverhead = forestExchange(stage.scene, camera, t, props, actors, sh.set.x, sh.cinematic.duelStart);
        if (own) { camera.position.copy(own[0]); camera.quaternion.copy(own[1]); camera.fov = own[2]; camera.updateProjectionMatrix(); }
        const oc = sh.cinematic.ownCamera;   // a path: { from, to, look, lookTo?, fov, fovTo? } in set metres, eased over the whole shot
        if (oc?.from && !engine.cameraOverride) { /* the editor's camera tool view wins while you frame */ const u = T.MathUtils.smootherstep(t, sh.t0, sh.t1 ?? sh.t0 + 5), x = sh.set.x ?? 0, at = (a, b) => new T.Vector3(...a).lerp(new T.Vector3(...(b ?? a)), u).add(new T.Vector3(x, 0, 0));
          camera.position.copy(at(oc.from, oc.to)); camera.lookAt(at(oc.look, oc.lookTo)); camera.fov = T.MathUtils.lerp(oc.fov ?? camera.fov, oc.fovTo ?? oc.fov ?? camera.fov, u); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); } }
      if (sh.cinematic?.duel) undoOverhead = exchange(stage.scene, camera, t, props, actors, sh.set.x);
      if (sh.overhead || sh.cinematic?.overhead) {
        undoOverhead = overhead(stage.scene, camera, t - sh.t0, props, sh.set.x);
        camera.updateMatrixWorld(true);
      }
      engine.env?.pose(t, sh, camera);
      return placed;
    },
    // how bright the 3D picture is at t (0..255, before captions): { frame, subject } — subject is the patch around the followed head
    luma(t) {
      engine.pose(t);
      const sh = engine.shotAt(t);
      const g = (engine._lg ??= Object.assign(document.createElement('canvas'), { width: 54, height: 96 }).getContext('2d', { willReadFrequently: true }));
      drawSource(g, sh, t, 54, 96);
      const d = g.getImageData(0, 0, 54, 96).data, mean = (x0, y0, x1, y1) => { let s = 0, n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * 54 + x) * 4; s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; n++; } return n ? s / n : 0; };
      let subject = null; if (!sh.blank && !sh.plate && sh.on?.headPos) { const h = sh.on.headPos(_hp).project(camera); if (h.z < 1 && Math.abs(h.x) < 1 && Math.abs(h.y) < 1) { const x = (h.x + 1) * 27, y = (1 - h.y) * 48; subject = mean(Math.max(0, x - 5 | 0), Math.max(0, y - 5 | 0), Math.min(54, x + 5 | 0), Math.min(96, y + 6 | 0)); } }
      return { frame: mean(0, 0, 54, 96), subject };
    },
    // the editor's camera tool (2026-12-14, ep7): draw the posed world from any camera (no grade passes); returns the renderer's canvas
    drawFrom(cam) { renderer.setRenderTarget(null); stage.draw(renderer, cam); return renderer.domElement; },
    // shot problems a still review would catch (engine/check.js)
    check() { return check({ engine, stage, camera, actors, pose: engine.pose }); },
    render(t) {
      engine.pose(t);
      const sh = engine.shotAt(t);
      drawSource(ctx, sh, t, W, H);
      if (sh.dissolve && t < sh.t0 + sh.dissolve) {
        const previous = engine.shotAt(sh.t0 - .001);
        if (previous.walk) {
          engine.walk.pose(previous, sh.t0);
          ctx.save();
          ctx.globalAlpha = 1 - T.MathUtils.smoothstep(t, sh.t0, sh.t0 + sh.dissolve);
          engine.walk.draw(renderer, ctx, W, H);
          ctx.restore();
        }
      }
      for (const m of engine.images) if (t >= m.t0 && t < m.t1) cover(ctx, images.get(m.file), W, H);   // "images": over the picture, under the 2D layer
      if (sh.blank) return;
      storm?.ink(ctx,W,H,camera,t);
      // a landing carries the rule graphics in with the picture (they sit on heads); captions never move
      const land = landing(sh, t); if (land) OV.draw(ctx, W, H, t, projectHead);
      pictureFx(ctx, engine.shots, t);
      // 2D layer: caption, rule graphics, cut effects (order as in the kit's runtime)
      const graphics = g => { if (!land) OV.draw(g, W, H, t, projectHead); }, classic = !engine.look.captions || engine.look.captions === 'classic';
      if (LAND) { capG.clearRect(0, 0, W, H); graphics(capG); cutFx(capG, sh, t, W, H); }   // landscape: no captions
      else if (classic) { drawCaption(capG, W, H, captionAt(engine.words, t)); graphics(capG); cutFx(capG, sh, t, W, H); }
      else { capG.clearRect(0, 0, W, H); cutFx(capG, sh, t, W, H); graphics(capG); OV.drawCaption(capG, W, H, OV.caption(engine.words, t)); }
      ctx.drawImage(capG.canvas, 0, 0);
    },
    // world point under a spot of the picture (nx, ny in 0..1 from the top left), ignoring the cast; null for sky
    pick(nx, ny) {
      const ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2(nx * 2 - 1, 1 - ny * 2), camera);
      const cast = Object.values(actors).map(a => a.root), mine = o => { for (let n = o; n; n = n.parent) if (cast.includes(n)) return true; return false; };
      const hit = ray.intersectObjects(stage.scene.children, true).find(h => h.object.isMesh && h.object.visible && !mine(h.object) && h.distance < 400 && h.object !== stage.sky);
      return hit ? hit.point.toArray() : null;
    },
  };
  return engine;
}
