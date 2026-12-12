// Look test C (mix): the studio's GLB characters, street, lighting and grade, driven by the kit's camera (placeCamera),
// pose channels + walk cycle (ported from Avatar.update, kit/20_r6.js) and painted faces. Throwaway glue: both engines are
// still imported in place; private studio fields (rig.bones, rig.face, rig.body) are read on purpose.
import * as T from '@studio-three';
import { Stage } from '@studio/stage';
import { ratioNumber } from '@studio/project';
import { Track, POSES, ease } from '@kit/20_r6.js';
import { placeCamera, makeW, captionAt, drawCaption } from '@kit/40_cam.js';

const S = 2 / 5.22;   // kit studs → studio metres (a 5.22-stud avatar is a 2 m cast member)
const FACES = '/Verison 2/Assets_V2/faces/classic/', SPLIT = 0.58;
const NO_BLINK = new Set(['happy', 'pain', 'sneeze', 'cry', 'grin', 'blush', 'tearful']);

const image = url => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('missing ' + url)); i.src = encodeURI(url); });
const NAMES = ['smile', 'talk', 'grin', 'happy', 'o', 'shock', 'sad', 'worried', 'angry', 'yell', 'pain', 'sneeze', 'smug', 'determined', 'cry', 'blink_closed'];
const art = {}, faceCache = new Map();
const loadFaces = () => Promise.all(NAMES.map(async n => { art[n] = await image(`${FACES}${n}.png`); }));
function faceTexture(name, blink) {
  const k = name + (blink ? '_b' : '');
  if (!faceCache.has(k)) {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), img = art[name] || art.smile, cut = 512 * SPLIT;
    g.drawImage(img, 0, 0, 512, 512);
    if (blink) { g.clearRect(0, 0, 512, cut); g.drawImage(art.blink_closed, 0, 0, 512, cut, 0, 0, 512, cut); }   // eyes above SPLIT, mouth below
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; faceCache.set(k, tex);
  }
  return faceCache.get(k);
}

let seed = 1;
class MixActor {
  constructor(part, at, ry = 0) {
    this.part = part; this.root = part.node; this.rig = part.rig; this.seed = seed++;
    this.T = { pos: new Track(at), ry: new Track(ry), pose: new Track({}), face: new Track('smile', true), walk: [] };
    // which arm / leg bone sits on the character's right (−x when facing +z), by rest position
    const x = j => this.root.worldToLocal(this.rig.bones.get(j).bone.getWorldPosition(new T.Vector3())).x;
    this.arms = x('rightArm') < x('leftArm') ? ['rightArm', 'leftArm'] : ['leftArm', 'rightArm'];
    this.legs = x('rightLeg') < x('leftLeg') ? ['rightLeg', 'leftLeg'] : ['leftLeg', 'rightLeg'];
    // B's shoulders: the GLB arm bones pivot on the torso's top corner (1 stud out, at the very top). The kit's arm pivots
    // at the arm's own centre line, 0.28 stud below the top (kit/20_r6.js: x ±1.5, y 1.72). Shift the pivot by that offset.
    const stud = Math.abs(x(this.arms[1]) - x(this.arms[0])) / 2, rootScale = this.root.getWorldScale(new T.Vector3()).x;
    this.shoulder = {};
    this.arms.forEach((j, i) => { const b = this.rig.bones.get(j).bone;
      this.shoulder[j] = { rest: b.position.clone(), d: new T.Vector3((i ? 1 : -1) * 0.5 * stud, -0.28 * stud, 0), k: rootScale / b.parent.getWorldScale(new T.Vector3()).x }; });
  }
  // same keys as the kit: key(t, { pose, face, at:[x,y,z] (metres), ry, dur })
  key(t, k) {
    if (k.pose !== undefined) this.T.pose.add(t, { ...POSES[k.pose] }, k.blend ?? 0.25);
    if (k.face !== undefined) this.T.face.add(t, k.face);
    if (k.at) {
      const from = this.T.pos.at(t), d = Math.hypot(k.at[0] - from[0], k.at[2] - from[2]), dur = k.dur ?? Math.min(3, Math.max(0.35, d / (6 * S)));
      this.T.pos.add(t, k.at, dur);
      if (d > 0.08) this.T.walk.push({ t0: t, t1: t + dur, stride: 2.4 * S, dist: d });
      if (k.ry === undefined && d > 0.15) this.T.ry.add(t, Math.atan2(k.at[0] - from[0], k.at[2] - from[2]), 0.22);
    }
    if (k.ry !== undefined) this.T.ry.add(t, k.ry, 0.3);
    return this;
  }
  bone(joint, x, y, z) {
    const b = this.rig.bones.get(joint); if (!b) return;
    const q = new T.Quaternion().setFromEuler(new T.Euler(x, y, z)), inv = b.frame.clone().invert();
    b.bone.quaternion.copy(inv).multiply(q).multiply(b.frame).multiply(b.rest);
    const sh = this.shoulder[joint];   // rotate about the kit's shoulder point instead of the bone's own origin
    if (sh) b.bone.position.copy(sh.d).sub(sh.d.clone().applyQuaternion(q)).applyQuaternion(inv).multiplyScalar(sh.k).add(sh.rest);
  }
  update(t) {
    const P = this.T.pose.at(t), v = k => P[k] || 0, p = this.T.pos.at(t);
    let amp = 0, phase = 0;
    for (const w of this.T.walk) if (t >= w.t0 && t <= w.t1) { const u = (t - w.t0) / (w.t1 - w.t0); amp = Math.min(1, Math.sin(Math.PI * u) * 3); phase = ease(u) * w.dist / w.stride * Math.PI * 2; }
    const sw = Math.sin(phase) * 0.75 * amp, breathe = Math.sin(t * 2.1 + this.seed) * 0.025;
    this.root.position.set(p[0], p[1] + Math.abs(Math.sin(phase)) * 0.12 * amp * S, p[2]);
    this.root.rotation.set(0, this.T.ry.at(t), 0);
    this.rig.body.position.set(0, v('lift') * S, 0); this.rig.body.rotation.x = 0;
    this.bone(this.legs[0], -(v('rLf') + sw), 0, 0);
    this.bone(this.legs[1], -(v('lLf') - sw), 0, 0);
    this.bone('torso', v('lean') + breathe * 0.4, v('tw'), 0);
    this.bone(this.arms[0], -(v('rAf') - sw * 0.8), 0, -v('rAo') - 0.04 - breathe);
    this.bone(this.arms[1], -(v('lAf') + sw * 0.8), 0, v('lAo') + 0.04 + breathe);
    this.bone('head', v('hX'), v('hY'), 0);
    // face: talk flaps the mouth, everyone blinks
    let f = this.T.face.at(t);
    if (f === 'talk') f = Math.floor(t * 8 + this.seed * 0.37) % 3 === 2 ? 'smile' : 'talk';
    const period = 2.6 + (this.seed * 0.71) % 1.6, blink = (t + this.seed * 0.53) % period < 0.11 && !NO_BLINK.has(f);
    const face = this.rig.face;
    if (face) { face.mesh.geometry = face.square; face.mesh.material.map = faceTexture(f, blink); face.mesh.material.transparent = true; face.mesh.material.needsUpdate = true; }
  }
  headPos(out) { const m = this.rig.anchor('head'); return m ? out.setFromMatrixPosition(m) : (this.root.getWorldPosition(out), out.y += 1.72, out); }
  height() { return 5.22; }
}

export async function createMix(mount, W, H) {
  const project = await (await fetch('/look-test/mix.blockfilm')).json();
  const words = await (await fetch('/look-test/voice/words.json')).json(), at = makeW(words);
  const stage = new Stage(mount, project); await Promise.all([stage.ready(), loadFaces()]);
  const renderer = Stage.exportRenderer(); renderer.setSize(W, H, false); stage.quality(project.quality, false);
  stage.evaluate(0, false);
  const camera = stage.getCamera(0, ratioNumber(project.ratio)).clone();
  const part = id => { const e = project.entities.find(e => e.kind === 'actor' && e.asset === 'cast-' + id); if (!e) throw new Error('no actor ' + id); return stage.parts.get(e.id); };

  // the same beats as kit_shots.js, in metres
  const t = { me: at("then there's me"), wave: at('i wave at'), mia: at('mia says'), today: at('today') };
  const hero = new MixActor(part('liam'), [-0.8, 0.02, 7.2]), mia = new MixActor(part('jessica'), [0.9, 0.02, 10]);
  hero.key(0, { face: 'happy' }).key(0.1, { at: [-0.8, 0.02, 10] });
  hero.key(t.me, { pose: 'wave', face: 'grin' }).key(t.mia, { pose: 'idle', face: 'happy' }).key(t.today, { face: 'shock' });
  mia.key(t.me, { ry: -0.9, face: 'worried' }).key(t.mia, { ry: 0, face: 'worried' }).key(t.today, { pose: 'wave', face: 'happy' });
  const shots = [
    { t0: 0,       on: hero, off: [0.85, -0.85, 0], dist: 30 * S, yaw: 0.25, pitch: 0.08, move: 'push' },
    { t0: t.me,    on: hero, off: [0, -0.6, 0], dist: 15 * S, yaw: -0.2, pitch: 0.04, move: 'push' },
    { t0: t.wave,  on: hero, dist: 7 * S, yaw: 0.15, move: 'push' },
    { t0: t.mia,   on: mia, dist: 3.9 * S, yaw: -0.15, move: 'push' },
    { t0: t.today, on: mia, off: [-0.85, -0.6, 0], dist: 22 * S, yaw: 0.2, pitch: 0.04, move: 'push', frame: 'center' },
  ];
  shots.forEach((s, i) => { s.offAbs = true; s.t1 = shots[i + 1]?.t0 ?? project.duration; });

  const capG = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d');
  return {
    project, stage, renderer, hero, mia,
    caption(g, time) { drawCaption(capG, W, H, captionAt(words, time)); g.drawImage(capG.canvas, 0, 0); },   // B's one-word caption (it clears its own layer)
    draw(time) {
      stage.evaluate(time, false);
      hero.update(time); mia.update(time);
      let sh = shots[0]; for (const s of shots) if (s.t0 <= time) sh = s;
      placeCamera(camera, sh, time);
      stage.draw(renderer, camera);
    },
  };
}
