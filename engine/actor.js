import { leadFabric } from './lead-fabric.js';
import { lauraFace } from './laura-face.js';
import { portraitFace } from './portrait-faces.js';
import { reactions, paintReaction } from './reactions.js';
// A cast member on stage: a studio GLB character (engine/studio/rig.ts) moved the kit's way: timeline keys, pose
// channels, walk cycle, breathing, painted faces with blink and talk, and the kit's shoulder point.
// The update is a port of Avatar.update (roblox-shorts kit/20_r6.js). It reads Rig's bones, face and body directly.
import * as T from 'three';
import { Track, POSES as KIT_POSES, ease } from './kit/pose.js';
import { addElbows, bendElbow, addKnees, bendKnee } from './elbow.js';

export const STUD = 2 / 5.22;   // kit studs → metres (a 5.22-stud avatar is a 2 m cast member)
const SPLIT = 0.58;             // painted faces: eyes above this line, mouth below
const NO_BLINK = new Set(['happy', 'pain', 'sneeze', 'cry', 'grin']);
export const FACE_NAMES = ['smile', 'talk', 'grin', 'happy', 'o', 'shock', 'sad', 'worried', 'angry', 'yell', 'pain', 'sneeze', 'smug', 'determined', 'cry', 'neutral', 'asleep', 'greedy', 'hungry', 'sick'];
// Elbow channels rEl / lEl (radians, 0 = straight). Owner's rule: arms stay straight unless an episode asks for a bend,
// so every kit pose is unchanged and the bent versions below are separate, opt-in pose names.
// The cast's arms are short for their shoulder width (shoulder to elbow ≈ 0.32 m, shoulder 0.58 m out from the head's
// centre), so thinkBent / facepalmBent cross the arm over with a moderate bend; tuned on Liam, Jessica, Maya and Bruno.
const BENT = {
  talkBent: { ...KIT_POSES.talk, rEl: 0.7, lEl: 0.3 }, waveBent: { ...KIT_POSES.wave, rEl: 0.35 },
  thinkBent: { ...KIT_POSES.think, rAf: 1.7, rAo: -0.9, rEl: 0.8 }, facepalmBent: { ...KIT_POSES.facepalm, rAf: 1.65, rAo: -0.75, rEl: 1.0 },
  holdBent: { ...KIT_POSES.hold, rAf: 0.5, lAf: 0.5, rEl: 1.05, lEl: 1.05 },
};
export const POSES = { ...KIT_POSES, ...BENT };
export const POSE_NAMES = Object.keys(POSES);

const art = {}, cache = new Map();
const image = url => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('missing ' + url)); i.src = url; });
export const loadFaces = () => Promise.all([...FACE_NAMES, 'blink_closed'].map(async n => { art[n] ??= await image(`/faces/classic/${n}.png`); }));
function faceTexture(name, blink, blush) {
  const k = name + (blush ? '_pink' : '') + (blink ? '_b' : '');
  if (!cache.has(k)) {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), cut = 512 * SPLIT;
    if (reactions.includes(name)) paintReaction(g,name);
    else g.drawImage(art[name], 0, 0, 512, 512);
    if (blink) { g.clearRect(0, 0, 512, cut); g.drawImage(art.blink_closed, 0, 0, 512, cut, 0, 0, 512, cut); }
    if (blush) {
      for (const x of [139, 373]) {
        g.save();
        g.translate(x, 306);
        g.scale(1, 0.55);
        const pink = g.createRadialGradient(0, 0, 14, 0, 0, 86);
        pink.addColorStop(0, 'rgba(255,64,92,0.68)');
        pink.addColorStop(1, 'rgba(255,64,92,0)');
        g.fillStyle = pink;
        g.fillRect(-86, -86, 172, 172);
        g.restore();
      }
    }
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; cache.set(k, tex);
  }
  return cache.get(k);
}

let seed = 1;
export class Actor {
  constructor(name, part, at, ry = 0, fit) {
    this.name = name; this.root = part.node; this.rig = part.rig; this.seed = seed++;
    this.animateLaura = lauraFace(this.root);
    if (this.rig.face?.mesh.userData.animePortrait) this.fabric = leadFabric(this.root);
    const fm = this.rig.face?.mesh; if (fm) { this.faceBase = { scale: fm.scale.clone(), y: fm.position.y, side: this.rig.face.square.parameters.height * fm.scale.y }; this.setFit(fit); }
    this.T = { pos: new Track(at), ry: new Track(ry), pose: new Track({}), face: new Track('smile', true), walk: [] };
    // which arm / leg bone sits on the character's right (−x when facing +z), by rest position
    const x = j => this.root.worldToLocal(this.rig.bones.get(j).bone.getWorldPosition(new T.Vector3())).x;
    this.arms = x('rightArm') < x('leftArm') ? ['rightArm', 'leftArm'] : ['leftArm', 'rightArm'];
    this.legs = x('rightLeg') < x('leftLeg') ? ['rightLeg', 'leftLeg'] : ['leftLeg', 'rightLeg'];
    // Shoulders: the GLB arm bones pivot on the torso's top corner (1 stud out, at the very top). The kit's arm pivots on
    // the arm's own centre line, 0.28 stud below the top (x ±1.5, y 1.72), so each arm rotates about that point instead.
    const stud = Math.abs(x(this.arms[1]) - x(this.arms[0])) / 2, rootScale = this.root.getWorldScale(new T.Vector3()).x;
    this.shoulder = {};
    this.arms.forEach((j, i) => { const b = this.rig.bones.get(j).bone;
      this.shoulder[j] = { rest: b.position.clone(), d: new T.Vector3((i ? 1 : -1) * 0.5 * stud, -0.28 * stud, 0), k: rootScale / b.parent.getWorldScale(new T.Vector3()).x }; });
    // elbows (engine/elbow.js); held props follow the forearm: the rig's hand anchor gets the bend added
    this.elbows = addElbows(this.rig.model, this.rig); this.bend = {};   // in the rig's own character space (x<0 tips a limb forward)
    const anchor = this.rig.anchor.bind(this.rig), hand = { rightHand: 'rightArm', leftHand: 'leftArm' };
    this.rig.anchor = (j, steady) => { const m = anchor(j, steady), e = this.elbows[hand[j]]; if (!m || !e) return m;
      const p = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3(); m.decompose(p, q, s);
      e.bone.updateWorldMatrix(true, false); const local = e.hand ??= e.bone.worldToLocal(p.clone());   // first call is at rest
      q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -(this.bend[hand[j]] || 0)));
      return m.compose(e.bone.localToWorld(local.clone()), q, s); };
    this.rig.anchor('rightHand'); this.rig.anchor('leftHand');
  }
  // face fit, per character: { scale: 1 = as exported, y: shift up (+) / down (−) in face heights }
  setFit(fit = {}) { const b = this.faceBase; if (!b) return; const m = this.rig.face.mesh;
    this.fit = m.userData.animePortrait ? { portrait: 'maya', speech: [], whiteLashes: m.userData.whiteLashes, ...fit } : fit;
    m.scale.copy(b.scale).multiplyScalar(fit.scale ?? 1); m.position.y = b.y + (fit.y ?? 0) * b.side; }
  // hold one look with no timeline (character library): set({ pose, face, ry, walk })
  set(s) {
    if (s.pose !== undefined || s.elbow !== undefined) { this.pose = s.pose ?? this.pose; this.elbow = s.elbow ?? this.elbow ?? 0;   // elbow: extra bend, both arms
      const p = POSES[this.pose] || {}; this.T.pose = new Track({ ...p, rEl: (p.rEl || 0) + this.elbow, lEl: (p.lEl || 0) + this.elbow }); }
    if (s.face !== undefined) this.T.face = new Track(s.face, true);
    if (s.ry !== undefined) this.T.ry = new Track(s.ry);
    if (s.walk !== undefined) this.walkInPlace = s.walk;
    if (s.at !== undefined) this.T.pos = new Track(s.at);
  }
  // key(t, { pose, face, to: [x,y,z] metres (walks there), ry, dur, blend })
  key(t, k) {
    // Independent material tracks for named meshes, including reversible hair changes.
    for (const [name, color] of Object.entries(k.meshTint ?? {})) {
      this.tints ??= new Map();
      if (!this.tints.has(name)) {
        const mesh = this.rig.model.getObjectByName(name);
        if (!mesh?.material?.color) throw Error(this.name + ': missing tint mesh ' + name);
        mesh.material = mesh.material.clone();
        this.tints.set(name, { color: mesh.material.color, original: mesh.material.color.toArray() });
      }
      this.T.tints ??= new Map();
      if (!this.T.tints.has(name)) this.T.tints.set(name, new Track(this.tints.get(name).original));
      this.T.tints.get(name).add(t, new T.Color(color).toArray(), k.tintDur ?? .2);
    }
    // pose: a name from the table, or raw channels { rAf, lAf, hX, rx, ... } (optionally { base: 'fwd', hX: 0.5 })
    if (k.pose !== undefined) { const raw = typeof k.pose === 'object' && k.pose, name = raw ? raw.base : k.pose;
      if (name !== undefined && !POSES[name]) throw new Error(`${this.name}: unknown pose "${name}" (have: ${POSE_NAMES.join(', ')})`);
      const p = { ...(POSES[name] || {}), ...(raw || {}) }; delete p.base; this.T.pose.add(t, p, k.blend ?? 0.25); }
    if (k.scale !== undefined) (this.T.scale ??= new Track(1)).add(t, k.scale, k.dur ?? 0.5);
    // ride: 'propName' puts the character on a prop (offset in the prop's own metres, rideRy relative to it) until ride: null; engine/index.js moves them with it
    if (k.ride !== undefined) (this.T.ride ??= new Track(null, true)).add(t, k.ride ? { on: k.ride, offset: k.offset, ry: k.rideRy || 0, hang: !!k.hang } : null);   // hang (ep6): held from above, the offset stays in world axes and the facing (rideRy) is absolute   // 1 = normal size (a shrunk or growing character)
    if (k.blush !== undefined) (this.T.blush ??= new Track(false, true)).add(t, k.blush);
    if (k.flush !== undefined) (this.T.flush ??= new Track(0)).add(t, k.flush, k.flushDur ?? 1.5);   // ep14 (opt-in): face flush 0..1, eased over flushDur seconds (portrait faces)
    if (k.face !== undefined) { if (!FACE_NAMES.includes(k.face) && !reactions.includes(k.face)) throw new Error(`${this.name}: unknown face "${k.face}" (have: ${FACE_NAMES.join(', ')})`); this.T.face.add(t, k.face); }
    if (k.place) { this.T.pos.add(t, k.place, 1e-4); (this.T.placed ??= []).push(t); }   // appear there at once (a cut to another set); ends any walk still running
    if (k.to) {
      const from = k.place || this.T.pos.at(t), d = Math.hypot(k.to[0] - from[0], k.to[2] - from[2]), dur = k.dur ?? Math.min(3, Math.max(0.35, d / (6 * STUD)));
      this.T.pos.add(k.place ? t + 2e-4 : t, k.to, dur);   // place + to in one key: appear there, then walk on
      if (d > 0.08) this.T.walk.push({ t0: t, t1: t + dur, stride: 2.4 * STUD, dist: d });
      if (k.ry === undefined && d > 0.15) this.T.ry.add(t, Math.atan2(k.to[0] - from[0], k.to[2] - from[2]), 0.22);
    }
    if (k.ry !== undefined) this.T.ry.add(t, k.ry, k.place ? 1e-4 : 0.3);   // placed somewhere new: already facing that way (no turn for a following camera to swing with)
    return this;
  }
  bone(joint, x, y, z) {
    const b = this.rig.bones.get(joint); if (!b) return;
    const q = new T.Quaternion().setFromEuler(new T.Euler(x, y, z)), inv = b.frame.clone().invert();
    b.bone.quaternion.copy(inv).multiply(q).multiply(b.frame).multiply(b.rest);
    const sh = this.shoulder[joint];
    if (sh) b.bone.position.copy(sh.d).sub(sh.d.clone().applyQuaternion(q)).applyQuaternion(inv).multiplyScalar(sh.k).add(sh.rest);
  }
  // Call in rest pose before playback or let the first keyed bend initialize it.
  enableKnees() {
    if (this.knees) return;
    const joints = ['torso',...this.legs];
    const saved = joints.map(j => this.rig.bones.get(j).bone.quaternion.clone());
    joints.forEach(j => this.bone(j,0,0,0));
    this.knees = addKnees(this.rig.model, this.rig);
    joints.forEach((j,i) => this.rig.bones.get(j).bone.quaternion.copy(saved[i]));
  }
  kneeTo(joint, a) { this.enableKnees(); bendKnee(this.knees[joint], a); }
  elbowTo(joint, a) { this.bend[joint] = Math.min(2.6, Math.max(0, a)); bendElbow(this.elbows[joint], a); }
  update(t) {
    this.tints?.forEach(({ color, original }, name) => color.fromArray(this.T.tints?.get(name)?.at(t) ?? original));
    const P = this.T.pose.at(t), v = k => P[k] || 0, p = this.T.pos.at(t);
    let amp = 0, phase = 0, walked = 0;
    // each person walks out of step with the others (owner 2026-12-12: "random like real life"): their own starting foot,
    // a stride 7% longer or shorter, and a stride that scales with their size (a small child takes more steps)
    const r = (this.seed * 0.6180339) % 1, gait = (this.T.scale?.at(t) ?? 1) * (0.93 + r * 0.14), phase0 = r * Math.PI * 2;
    // a walk ends when the character is placed somewhere else (owner 2026-12-12: kids kept walking on the spot after a cut to the shop)
    for (const w of this.T.walk) if (t >= w.t0 && t <= w.t1 && !this.T.placed?.some(pt => pt > w.t0 + 1e-3 && pt <= t)) { const u = (t - w.t0) / (w.t1 - w.t0); amp = Math.min(1, Math.sin(Math.PI * u) * 3); phase = phase0 + ease(u) * w.dist / (w.stride * gait) * Math.PI * 2; walked = ease(u) * w.dist; }
    if (this.walkInPlace) { amp = 1; phase = phase0 + t * 7 / gait; }
    // walk (measured on the references, reference-catalog/cast-and-movement.md): legs ±35°, arms swing ±37° held ~12° out, torso 7° forward,
    // shoulders twist ±13° against the hips, a ~4° side roll, bob ~4% of height, head kept level. W fades with the walk (0 when standing).
    const W = amp * (1 - Math.min(1, P.sit || 0)), sp = Math.sin(phase);
    let sw = sp * 0.62 * amp; const breathe = Math.sin(t * 2.1 + this.seed) * 0.025;
    // gait "codex" (2026-12-16, ep9, opt-in: cast "gait"): Codex's approved knight walk (dragon/base/winter.js): a 0.49 m step per 0.64 s
    // (phase from distance walked, so feet keep pace), legs ±0.31 rad, arms 0.68 of that against them, no torso lean or twist, a 0.047 m
    // side sway, a 0.024 m bob at twice the step, 0.05 rad of yaw wobble and a small head nod. gaitPhase drives the cape and plume cloth.
    const cx = this.gait === 'codex', pc = Math.PI * walked / 0.49, stride = Math.cos(pc) * 0.31 * amp; this.gaitPhase = pc; this.walkAmp = amp;
    if (cx) sw = stride;
    this.root.position.set(p[0], p[1] + (cx ? -0.024 * Math.cos(2 * pc) * amp : Math.abs(sp) * 0.2 * amp * STUD), p[2]);
    this.root.rotation.set(0, this.T.ry.at(t) + (cx ? 0.05 * Math.sin(pc) * amp : 0), 0);
    if (cx) this.root.translateX(0.047 * Math.sin(pc) * amp);
    // whole-body channels as in the kit: rx tips the body about the feet (+ forward), rz rolls it, sit lowers it; climb / flail are cycles
    const cl = v('climb'), fl = v('flail'), cyc = Math.sin(t * 9), as = (cx ? 0.68 * stride : sp * 0.65 * amp) * (1 - v('stiff'));   // arms ±37° (references 35 to 40)   // stiff: 1 = arms do not swing with the walk (sleepwalker)
    this.base ??= this.root.scale.clone(); this.root.scale.copy(this.base).multiplyScalar(this.T.scale?.at(t) ?? 1);
    this.rig.body.position.set(0, (v('lift') - v('sit') * 0.95) * STUD, 0); this.rig.body.rotation.set(v('rx'), 0, v('rz') + (cx ? 0 : sp * 0.07 * W));
    if (this.knees || v('rKnee') || v('lKnee')) {
      this.kneeTo(this.legs[0],v('rKnee')); this.kneeTo(this.legs[1],v('lKnee'));
    }
    this.bone(this.legs[0], -(v('rLf') + sw + cl * 0.6 * cyc + fl * 0.5 * Math.sin(t * 13)), 0, -v('legSpread'));
    this.bone(this.legs[1], -(v('lLf') - sw - cl * 0.6 * cyc - fl * 0.5 * Math.sin(t * 13)), 0, v('legSpread'));
    this.bone('torso', v('lean') + breathe * 0.4 + (cx ? 0 : 0.12 * W), v('tw') - (cx ? 0 : sp * 0.22 * W), 0);
    this.bone(this.arms[0], -(v('rAf') - as + cl * (2.6 + 0.4 * cyc) + fl * 0.8 * Math.sin(t * 15)), 0, -(v('rAo') + 0.2 * W + fl * (1.8 + 0.6 * Math.sin(t * 11))) - 0.04 - breathe);
    this.bone(this.arms[1], -(v('lAf') + as + cl * (2.6 - 0.4 * cyc) + fl * 0.8 * Math.sin(t * 15 + 1)), 0, (v('lAo') + 0.2 * W + fl * (1.8 + 0.6 * Math.sin(t * 12))) + 0.04 + breathe);
    this.elbowTo(this.arms[0], v('rEl'));
    this.elbowTo(this.arms[1], v('lEl'));
    this.bone('head', v('hX') + (cx ? (0.06 + 0.035 * Math.sin(pc)) * W : -0.12 * W), v('hY') + (cx ? 0 : sp * 0.22 * W), v('hZ'));
    let f = this.T.face.at(t);
    if ((!this.fit?.portrait || (this.rig.face?.mesh.userData.animePortrait && !this.fit.speech?.length)) && f === 'talk') f = Math.floor(t * 8 + this.seed * 0.37) % 3 === 2 ? 'smile' : 'talk';
    const period = 2.6 + (this.seed * 0.71) % 1.6, blink = (t + this.seed * 0.53) % period < 0.11 && !NO_BLINK.has(f) && !reactions.includes(f);
    this.animateLaura?.(f, blink);
    this.fabric?.(t, pc, amp, v('tw'));
    const face = this.rig.face;
    if (face?.mesh.userData.animePortrait) {
      const mood = ({ shock:'gasp', sad:'worried', cry:'worried', angry:'panic', yell:'panic', grin:'beaming', pain:'bracing', smug:'tease' })[f] || f;
      const fit = f === 'talk' && !this.fit.speech?.length ? { ...this.fit, speech:[[t-.3,t+.7]] } : this.fit;
      face.mesh.geometry = face.square;
      face.mesh.material.map = portraitFace(fit, mood, t, this.T.blush?.at(t), blink || f === 'asleep', this.T.flush?.at(t));
      return;
    }
    if (face) { face.mesh.geometry = face.square; face.mesh.material.map = this.fit?.portrait
      ? portraitFace(this.fit, f, t, this.T.blush?.at(t), blink, this.T.flush?.at(t))
      : faceTexture(f, blink, this.T.blush?.at(t)); face.mesh.material.transparent = true; face.mesh.material.needsUpdate = true; }
  }
  // what the camera code (engine/kit/cam.js) asks of a subject
  headPos(out) { const m = this.rig.anchor('head'); return m ? out.setFromMatrixPosition(m) : (this.root.getWorldPosition(out), out.y += 1.72, out); }
  height() { return 5.22; }
}
