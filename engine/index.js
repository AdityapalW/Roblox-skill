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
import { makeAtmosphere } from './atmosphere.js';
import * as T from 'three';
import { Stage } from './studio/stage';
import { ratioNumber } from './studio/project';
import { placeCamera, makeW, fakeWords, captionAt, drawCaption, MOVES } from './kit/cam.js';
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

const SPACING = 600, FILL = 2.4;   // fill 1 lifts a face in a Blue Night interior from about 20 to about 55 of 255
// shot tones: a per-shot change to the Reference grade ("tone": "flashback", or an object of grade values)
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
  if (sh.cut === 'flash' && age < 0.16) { g.fillStyle = `rgba(255,255,255,${1 - age / 0.16})`; g.fillRect(0, 0, VW, VH); }
  else if (sh.cut === 'black') { const hold = sh.blackFor ?? 0.4, a = age < hold ? 1 : Math.max(0, 1 - (age - hold) / 0.15); if (a > 0) { g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(0, 0, VW, VH); } }
  else if (sh.cut === 'dip' && age < 0.35) { g.fillStyle = `rgba(0,0,0,${1 - age / 0.35})`; g.fillRect(0, 0, VW, VH); }
  else if (sh.cut === 'glitch' && age < 0.22) { for (let i = 0; i < 9; i++) { const y = ((i * 197 + Math.floor(t * 60) * 53) % VH), h = VH * 0.015 * (1 + (i % 3)); g.fillStyle = ['rgba(255,0,80,0.35)', 'rgba(0,255,220,0.35)', 'rgba(255,255,255,0.25)'][i % 3]; g.fillRect((i % 2 ? 1 : -1) * VW * 0.03, y, VW, h); } }
  if (sh._whip > 0.05) { const k = sh._whip; g.save(); g.globalAlpha = 0.35 * k; g.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) { const y = (i * 0.0385 + (t * 3.1 % 0.04)) * VH; g.fillRect(0, y, VW, VH * 0.004 * (1 + (i % 4))); } g.restore(); }
}
// a saved set camera (position + target) in the kit's shot terms
export { MOVES };
export const cameraShot = (p, target) => { const d = [p[0] - target[0], p[1] - target[1], p[2] - target[2]], dist = Math.hypot(...d); return { point: target, dist, yaw: Math.atan2(d[0], d[2]), pitch: Math.asin(d[1] / dist) }; };

export async function createEngine(W = 540, H = 960) {
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), ctx = canvas.getContext('2d');
  const capG = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d');
  const mount = document.createElement('div'); mount.style.cssText = 'position:absolute;left:-9999px;width:270px;height:480px'; document.body.append(mount);
  const renderer = Stage.exportRenderer(); renderer.setSize(W, H, false);
  await Promise.all([loadFaces(), document.fonts.load('700 60px Poppins')]);
  let stage, camera, atmosphere, actors = {}, props = {}, worldSpec = '', blobs, worldGrade, lookOver = {};
  // the look in force: the episode's, with anything setLook() put on top. Options (style, fx) apply without a rebuild.
  const applyLook = () => { engine.look = { ...(engine.episode?.look || {}), ...lookOver }; engine.fx = lookFx(engine.look); if (stage) { stage.setFx?.(engine.fx); stage.quality(engine.look.quality || stage.project.quality, false); } };
  const OV = createOverlay(), ui = uiApi(OV), _hp = new T.Vector3(), pictureFx = makePictureFx(W, H);
  // where a graphic sits: `above` kit studs over the top of an actor's head, in picture pixels (null when behind the camera)
  const projectHead = (actor, t, above) => { actor.headPos(_hp); _hp.y += 0.34 + above * STUD * 0.35; _hp.project(camera); return _hp.z > 1 || _hp.z < -1 ? null : { x: (_hp.x + 1) / 2 * W, y: (1 - _hp.y) / 2 * H }; };
  const setInfo = {};   // set library info by dir (marks, cameras); engine.forgetSet(dir) after saving a new mark
  const engine = {
    canvas, duration: 0, words: [], shots: [], keys: [], graphics: [], sounds: [], actors: {}, props: {}, sets: {}, cast: {}, episode: null, get stage() { return stage; },
    forgetSet(dir) { delete setInfo[dir]; },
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
      const draft = fakeWords((ep.script || '').replace(/\[[^\]]*\]/g, ' '), ep.timing?.wpm ?? 200);
      const words = ep.timing?.mode === 'voice' ? await (await fetch(ep.timing.words, { cache: 'no-store' })).json() : draft, W_ = makeW(words);
      if (words.length !== draft.length) throw new Error(`timing: the voice has ${words.length} words, the script ${draft.length}`);
      const time = (at, what) => { if (typeof at === 'number') return at; try { return W_(at); } catch (e) { throw new Error(`${what}: ${e.message}`); } };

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
      const graphics = (ep.graphics || []).map((g, i) => {
        const what = `graphic ${i + 1}`, t0 = time(g.at, what), t1 = g.until === undefined ? undefined : time(g.until, what);
        if (!GRAPHICS[g.type]) throw new Error(`${what}: unknown type "${g.type}" (have: ${Object.keys(GRAPHICS).join(', ')})`);
        if (GRAPHICS[g.type] !== 'timed' && !cast[g.over]) throw new Error(`${what}: "over" must be a cast member (have: ${Object.keys(cast).join(', ')})`);
        return { ...g, t0, t1, index: i };
      });
      const sounds = (ep.sounds || []).map((s, i) => { if (!SFX.includes(s.sfx)) throw new Error(`sound ${i + 1}: unknown effect "${s.sfx}" (have: ${SFX.join(', ')})`); return { ...s, t: time(s.at, `sound ${i + 1}`), index: i }; }).sort((a, b) => a.t - b.t);
      if (ep.sound?.music && !MUSIC.includes(ep.sound.music)) throw new Error(`sound: unknown music "${ep.sound.music}" (have: ${MUSIC.join(', ')})`);
      const starts = Object.fromEntries(Object.entries(cast).map(([role, c]) => [role, pos(c.at ?? [0, 0, 0], setOf(c.set, `cast "${role}"`), `cast "${role}"`)]));

      // the world: only rebuilt when something in it changed
      const spec = { id: 'world', look: builderLook(ep.look), sets: Object.fromEntries(Object.entries(sets).map(([k, s]) => [k, { dir: s.dir ?? null, hide: s.hide || [] }])),
        cast: Object.fromEntries(Object.entries(cast).map(([role, c]) => [role, { id: c.id, ...(c.outfit ? { outfit: c.outfit } : {}), ...(c.h ? { h: c.h } : {}) }])) };
      const stagedSpec = JSON.stringify([spec, Object.values(cast).map(c => castLook(c.outfit) ? c.hair || '' : null)]);
      if (stagedSpec !== worldSpec) {
        const baseSpec = { ...spec, cast: Object.fromEntries(Object.entries(spec.cast).map(([role, c]) => {
          const { outfit, ...base } = c;
          return [role, castLook(outfit) ? base : c];
        })) };
        const world = await fetch('/world', { method: 'POST', body: JSON.stringify(baseSpec) }); if (!world.ok) throw new Error('world build failed: ' + await world.text());
        const project = await world.json();
        project.clips = project.clips.filter(c => c.track !== 'lighting');   // lighting follows our shots (render), not the world's stub shots
        if (stage) stage.dispose();   // one WebGL context per stage: free the old one
        mount.replaceChildren(); stage = new Stage(mount, project); await stage.ready(); stage.quality(project.quality, false);
        stage.evaluate(0, false); atmosphere = makeAtmosphere(stage.scene,stage.scene.fog,stage.sky); camera = stage.getCamera(0, ratioNumber(project.ratio));   // the stage's own film camera: draw() only runs the grade passes for it
        actors = {};
        const actorEntities = project.entities.filter(e => e.kind === 'actor');
        for (const [index, [role, c]] of Object.entries(cast).entries()) {
          const e = actorEntities[index];
          if (!e || e.asset !== 'cast-' + c.id) throw new Error(`cast "${role}": no character "${c.id}"`);
          const part = stage.parts.get(e.id), outfit = castLook(c.outfit);
          if (outfit) applyCastOutfit(part, outfit, e.modelHeight ?? 2, c.hair);
          actors[role] = new Actor(role, part, starts[role], c.ry ?? 0, c.face);
          if (outfit) keepOriginalHead(part);
        }
        worldSpec = stagedSpec; props = {}; blobs = contactShadows(stage.scene); worldGrade = project.grade;   // a new scene: props are added again below
      }
      for (const [role, a] of Object.entries(actors)) await wearHair(a, cast[role].hair, cast[role].hairColor);   // library hair in place of the GLB's own (engine/hair.js)
      // props: load what is new, drop what is gone
      for (const [name, d] of Object.entries(propDefs)) { if (d.part || d.crowd) continue; const sig = d.shape ? JSON.stringify([d.shape, d.size, d.color]) : `${d.id}|${d.h ?? ''}`; if (props[name]?.sig !== sig) { props[name]?.dispose(); props[name] = await loadProp(name, d.id, d.h, d); props[name].sig = sig; stage.scene.add(props[name].node); } props[name].reset(d); }
      // parts of a set or of a prop, and crowds: made after the props and cast they are taken from
      for (const [name, d] of Object.entries(propDefs)) { if (!d.part && !d.crowd) continue; const sig = JSON.stringify(d.part ? ['part', d.part, d.of, d.setX, d.hinge] : ['crowd', d.crowd, d.count, d.area, d.seed, d.tint]);
        if (props[name]?.sig !== sig || (d.part && !props[name].alive(stage.scene))) { props[name]?.dispose(); props[name] = d.part ? makePart(name, d, stage.scene, props) : makeCrowd(name, d, actors); props[name].sig = sig; if (d.crowd) stage.scene.add(props[name].node); }
        props[name].reset(d); }
      for (const name of Object.keys(props)) if (!propDefs[name]) { props[name].dispose(); delete props[name]; }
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
      Object.assign(engine, { duration, words, shots, keys, graphics, sounds, actors, props, sets, cast, episode: ep }); applyLook();
      await bakedLight(stage, engine.fx.bake || 0, stage.lighting ?? stage.project.lighting, engine.fx.tone === 'agx');   // the first picture waits for a set's baked light
    },
    shotAt(t) { let sh = engine.shots[0]; for (const s of engine.shots) if (s.t0 <= t) sh = s; return sh; },
    // everything in place for time t, without drawing: lighting, world, cast, camera. Returns where the camera looks.
    pose(t) {
      t = Math.max(0, Math.min(engine.duration, t));
      const sh = engine.shotAt(t);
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
      stage.scene.updateMatrixWorld(true); for (const p of Object.values(props)) p.update(t, actors);
      // riders: a character keyed with `ride` sits on a prop and turns with it (episodes/lullaby: Liam on Lullaby's back)
      for (const a of Object.values(actors)) { const r = a.T.ride?.at(t), p = r && props[r.on]; if (p) { a.root.position.set(...(r.offset ?? p.seat())).multiplyScalar(p.node.scale.x).applyQuaternion(p.node.quaternion).add(p.node.position); a.root.rotation.y = new T.Euler().setFromQuaternion(p.node.quaternion, 'YXZ').y + r.ry; a.root.updateMatrixWorld(true); for (const q of Object.values(props)) if (q.T.hold?.at(t)?.who === a.name) q.update(t, actors); } }   // what a rider holds moves with them
      const placed = placeCamera(camera, sh, t);
      const fog = sh.set.dir === 'dead-town' ? engine.look.forceFog ?? sh.fog ?? sh.set.fog : 'off';
      atmosphere(fog,camera,sh.set.x,palettes[stage.project.lighting]);
      // what the look options aim at: the subject's head, or the point the shot looks at
      const focus = (stage.fxShot ??= { focus: new T.Vector3(), dist: 0 }).focus; if (sh.on?.headPos) sh.on.headPos(focus); else focus.copy(placed.target);
      stage.fxShot.dist = (sh.dist ?? 12) * Math.tan(T.MathUtils.degToRad(sh.fov ?? 40) / 2) / Math.tan(T.MathUtils.degToRad(20));   // the shot's own distance (not the move's), as if on the kit's 40° lens
      const fill = engine.fx.fill || 0, L = stage.fillLight; L.visible = fill > 0;
      if (fill > 0) { const d = Math.max(1.5, camera.position.distanceTo(focus)); L.position.copy(camera.position).add(new T.Vector3(0.6, 0.9, 2 * d).applyQuaternion(camera.quaternion)); L.intensity = fill * FILL * 9 * d * d; }   // three subject-distances back, so what stands nearer the camera is not burnt out
      blobs.update(Object.values(actors), engine.fx.contact || 0);
      bakedLight(stage, engine.fx.bake || 0, stage.lighting ?? stage.project.lighting, engine.fx.tone === 'agx');
      return placed;
    },
    // how bright the 3D picture is at t (0..255, before captions): { frame, subject } — subject is the patch around the followed head
    luma(t) {
      engine.pose(t); stage.draw(renderer, camera);
      const g = (engine._lg ??= Object.assign(document.createElement('canvas'), { width: 54, height: 96 }).getContext('2d', { willReadFrequently: true })); g.drawImage(renderer.domElement, 0, 0, 54, 96);
      const d = g.getImageData(0, 0, 54, 96).data, sh = engine.shotAt(t), mean = (x0, y0, x1, y1) => { let s = 0, n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * 54 + x) * 4; s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; n++; } return n ? s / n : 0; };
      let subject = null; if (sh.on?.headPos) { const h = sh.on.headPos(_hp).project(camera); if (h.z < 1 && Math.abs(h.x) < 1 && Math.abs(h.y) < 1) { const x = (h.x + 1) * 27, y = (1 - h.y) * 48; subject = mean(Math.max(0, x - 5 | 0), Math.max(0, y - 5 | 0), Math.min(54, x + 5 | 0), Math.min(96, y + 6 | 0)); } }
      return { frame: mean(0, 0, 54, 96), subject };
    },
    // shot problems a still review would catch (engine/check.js)
    check() { return check({ engine, stage, camera, actors, pose: engine.pose }); },
    render(t) {
      engine.pose(t);
      stage.draw(renderer, camera);
      ctx.drawImage(renderer.domElement, 0, 0, W, H);
      // a landing carries the rule graphics in with the picture (they sit on heads); captions never move
      const sh = engine.shotAt(t), land = landing(sh, t); if (land) OV.draw(ctx, W, H, t, projectHead);
      pictureFx(ctx, engine.shots, t);
      // 2D layer: caption, rule graphics, cut effects (order as in the kit's runtime)
      const graphics = g => { if (!land) OV.draw(g, W, H, t, projectHead); }, classic = !engine.look.captions || engine.look.captions === 'classic';
      if (classic) { drawCaption(capG, W, H, captionAt(engine.words, t)); graphics(capG); cutFx(capG, sh, t, W, H); }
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
