// Props: any model from the prop library (GET /api/props: the studio's prop packs read in place, plus our own in
// assets/props, marked `ours`), standing in a set or held by a character. Episode file:
//   "props": { "phone": { "id": "<library id>", "h": 0.3, "set": "street", "at": [x,y,z] | "<mark>", "r": [0,0,0],
//                         "hold": "hero", "hand": "right" | "left" | "head" | "rightFoot" | "leftFoot", "offset": [x,y,z], "visible": true } }
//   keys:    { "at": <time>, "prop": "phone", "hold": "mia" | null, "hand": "left", "place": <position>, "visible": false }
// A held prop rides the hand (elbow bend included); `offset` and `r` are then relative to the hand. A library entry with
// a `grip` ({ at: the point of the model that sits in the hand, r }) is held by it unless the episode gives offset or r.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Track } from './kit/pose.js';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';

const loader = new GLTFLoader(), JOINT = { right: 'rightHand', left: 'leftHand', head: 'head', rightFoot: 'rightFoot', leftFoot: 'leftFoot' };   // feet: the rig already had the anchors (ep5 slippers)
let library;
export const propLibrary = async () => library ??= Object.fromEntries((await (await fetch('/api/props')).json()).map(p => [p.id, p]));

// Moving props (added for episodes/lullaby): besides jumping (`place`), a prop can glide, turn, spin, change size and ride
// another prop. Episode entry:  "ry": 0, "scale": 1, "spin": 0.5 (turns per second), "spinAxis": "y" | "x" | "z", "pivot": [x,y,z],
//   "on": "<other prop>" (then "offset": [x,y,z] is its place on that prop, in the parent's own metres; it turns and scales with it)
// keys: { "prop", "to": <position>, "dur": 2, "linear": true }  { "ry": 3.14, "dur": 0.6 }  { "spin": -1 }  { "scale": 0.05, "dur": 3 }
// Engine additions (2026-12-11, all opt-in; an episode that uses none of them draws as before):
//   camera     a shot may follow a prop: "on": "<prop>" (aims at "aim" metres up it, default 3/4 of its height; yaw is relative
//              to its keyed facing, not its spin)
//   joints     "rot": [x,y,z] is keyed like ry: { "prop", "rot": [-1.4,0,0], "dur": 0.3 }. With "pivot" at the shoulder and
//              "on": "<body prop>" that is an arm; a forearm is another prop "on" the arm.
//   sway       "sway": { "angle": 0.15, "period": 2.4, "axis": "z" } swings it about its pivot for ever (a hung marionette:
//              pivot at its top). Keyed too: { "prop", "sway": { "angle": 1.2, "period": 0.25 } } (flail), { "sway": null }
//   steady     a held prop with "steady": true keeps its place on the body when the left arm moves (the rig sizes anchors from the rest pose)
//   blocks     no model needed: { "shape": "box", "size": [w,h,d], "color": "#eee" }  (optional "glow": "#hex", "glowAmount": 1 for self-light)
//   parts      something already in a set or in another prop, by its node name: { "part": "door", "set": "factory",
//              "hinge": "left" | "right" | "top" | "bottom" | "front" | "back" | "center" }  (or "of": "<prop>"). Keys: rot, sway, visible.
//   crowds     cheap copies of cast members: { "crowd": ["liam","noah"], "count": 40, "area": [6,4], "set", "at", "ry",
//              "bob": 0.05, "tint": true, "seed": 1 }. Keys as for a prop (place, to, visible, scale). Their faces copy the source's.
//   seat       where a rider sits (actor key "ride") when the key gives no offset: "seat": [x,y,z]; default: on its back
//   joint      (2026-12-13, ep6) with "on": "<prop>", ride a named node inside that prop (a joint of a rigged model) instead of its
//              root: "offset" and "r" are then in that node's own frame (model units; the size stays in metres). Riders are
//              updated again after the parts have posed the rig (index.js), so they follow every turn of the joint.
//   gash       (2026-12-13, ep6) a glowing crack stroke, no model needed: { "shape": "gash", "size": [length, width], "taper": [a, b] }:
//              a flat dark band (1.2 x width across) with a thin glowing line in it, six-sided and tapered from a x width at its -x end to b x
//              width at its +x end, lying along x, its centre width/2 above the origin (like a box's base). "color", "glow",
//              "glowAmount" for the core; "rim" for the groove colour. Used with joint for the Guardian's scars.
//   tint       (2026-12-14, ep7) "tint": { "color": "#7fd0ff", "amount": 2.5 } on a prop or part: every material under it recoloured (amount > 1 glows)
//   clip       (2026-12-14, ep7) play the model's own glTF animation, looped on the film clock: "clip": "<name>" (or true: the first one)
//   mats       (2026-12-13, ep6) a model's materials by name, keyed like visible: "mats": { "Eyes": { "glow": "#ff4906", "amount": 3, "color": "#201d1a" } }
//              (glow = emissive colour, amount = its strength); { "prop", "mats": { "Eyes": null } } puts the model's own back
//   cut        (2026-12-14, ep6) a set part split at a height: { "part": "<node>", "cut": 5.8 } makes the part a copy of that node above
//              y = 5.8 (world metres; its own clipped materials) and clips the original below it, so a roof can come off while the walls
//              stay. The copy's cut follows it as it moves. Needs renderer clipping (index.js turns it on when an episode cuts).
//   shift      (2026-12-14, ep6) a part can also move: { "prop", "shift": [dx,dy,dz], "dur": 0.6 } (metres from where it stands)
//   wisp       (2026-12-16, ep9, opt-in) a soft glowing ball of light, no model needed: { "shape": "wisp", "size": 0.3, "color": "#ff5a3c",
//              "light": 0.4 } (light: a small point light of that power, optional). Additive sprites, no hard edge; move it with place/to.
//   frost      (2026-12-17, ep9, opt-in) Codex's frosted window pane: { "shape": "frost", "size": [2.4, 1.67], "texture" }, centred on `at`.
const ALL = new Map(), AXES ={ x: new T.Vector3(1, 0, 0), y: new T.Vector3(0, 1, 0), z: new T.Vector3(0, 0, 1) }, line = u => Math.min(1, Math.max(0, u));
// tint (2026-12-14, ep7, opt-in): "tint": { "color": "#7fd0ff", "amount": 2.5 } recolours every material under a prop or a part
// (copies, so nothing shared changes); amount above 1 makes unlit or glowing surfaces brighter than white, so the bloom picks them up
function applyTint(holder, node, t) {
  const sig = JSON.stringify(t ?? null); if (sig === (holder.tintSig ?? 'null')) return; holder.tintSig = sig;
  node.traverse(m => { if (!m.isMesh) return; m.userData.untinted ??= m.material;
    if (!t) { m.material = m.userData.untinted; return; }
    const c = new T.Color(t.color ?? '#ffffff').multiplyScalar(t.amount ?? 1);
    m.material = [].concat(m.userData.untinted).map(x => { const y = x.clone(); y.color?.copy(c); if (y.emissive) { y.emissive.copy(c); y.emissiveIntensity = 1; } y.toneMapped = false; return y; });
    if (!Array.isArray(m.userData.untinted)) m.material = m.material[0]; });
}
export class Prop {
  constructor(name, node, grip) { this.name = name; this.node = node; this.grip = grip; this.inner = node.children[0]; ALL.set(name, this); this.isProp = true; this.h = 1; this.size = [0, 0, 0];
    this.root = { rotation: { y: 0 }, getWorldPosition: v => v.copy(node.position) }; this.phase = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) * 0.7; }
  // what the camera asks of a subject (as Actor)
  headPos(out) { return out.copy(this.node.position).setY(this.node.position.y + (this.def.aim ?? this.h * 0.75) * this.node.scale.x); }
  height() { return 5.22; }
  seat() { return this.def.seat ?? this.libSeat ?? [0, this.size[1] * 0.6, -Math.min(this.size[0], this.size[2]) * 0.35 - 0.1]; }
  dispose() { this.node.removeFromParent(); ALL.delete(this.name); }
  swayQ(t) { const w = this.T.sway.at(t); return w && w.angle ? new T.Quaternion().setFromAxisAngle(AXES[w.axis] || AXES.z, w.angle * Math.sin(t / (w.period || 2.4) * Math.PI * 2 + (w.phase ?? this.phase))) : null; }
  // def: the episode entry with `at` already in world coordinates
  reset(def) {
    this.def = def; this.spins = [{ t: 0, rate: def.spin ?? 0 }]; this.jointNode = null; if (this.inner) applyTint(this, this.inner, def.tint);
    this.home ??= this.inner.position.clone(); this.inner.position.copy(this.home); if (def.pivot) this.inner.position.sub(new T.Vector3(...def.pivot));   // pivot: the model's point (metres from its bottom centre, at loaded size) that sits on the prop's origin
    this.T = { pos: new Track(def.at ?? [0, 0, 0]), hold: new Track(def.hold ? { who: def.hold, hand: def.hand ?? 'right' } : null, true), vis: new Track(def.visible ?? true, true),
      ry: new Track(def.ry ?? 0), scale: new Track(def.scale ?? 1), rot: new Track(def.rot ?? [0, 0, 0]), sway: new Track(def.sway ?? null, true),
      mats: Object.fromEntries(Object.entries(def.mats ?? {}).map(([n, v]) => [n, new Track(v, true)])) };
    this.matSig = {};
  }
  key(t, k) {
    if (k.place) { this.T.pos.add(t, k.place, 1e-4); if (k.hold === undefined) this.T.hold.add(t, null); }
    if (k.to) this.T.pos.add(k.place ? t + 2e-4 : t, k.to, k.dur ?? 1, k.linear ? line : undefined);   // place + to in one key: jump there, then glide on
    if (k.ry !== undefined) this.T.ry.add(t, k.ry, k.dur ?? 0.4);
    if (k.rot !== undefined) this.T.rot.add(t, k.rot, k.dur ?? 0.4);
    if (k.sway !== undefined) this.T.sway.add(t, k.sway);
    if (k.scale !== undefined) this.T.scale.add(t, k.scale, k.dur ?? 0.5);
    if (k.spin !== undefined) { this.spins.push({ t, rate: k.spin }); this.spins.sort((a, b) => a.t - b.t); }
    if (k.hold !== undefined) this.T.hold.add(t, k.hold ? { who: k.hold, hand: k.hand ?? 'right', start:t, pickup:k.pickup } : null);
    if (k.visible !== undefined) this.T.vis.add(t, k.visible);
    if (k.clipRate !== undefined) (this.T.clipRate ??= new Track(1, true)).add(t, k.clipRate);   // clipRate (ep9-recut hook B, opt-in): the model's own animation runs this many times faster from here
    if (k.mats) for (const [n, v] of Object.entries(k.mats)) (this.T.mats[n] ??= new Track(null, true)).add(t, v);
  }
  applyMats(t) {   // only when a material's keyed value changes; the model's own values are kept on first touch
    for (const [n, tr] of Object.entries(this.T.mats || {})) { const v = tr.at(t), sig = JSON.stringify(v); if (this.matSig[n] === sig) continue; this.matSig[n] = sig;
      this.node.traverse(o => { const m = o.isMesh && o.material; if (!m || m.name !== n) return;
        const b = m.userData.own ??= { color: m.color.getHex(), glow: m.emissive.getHex(), amount: m.emissiveIntensity };
        m.color.set(v?.color ?? b.color); m.emissive.set(v?.glow ?? b.glow); m.emissiveIntensity = v ? v.amount ?? (v.glow !== undefined ? 1 : b.amount) : b.amount; }); }
  }
  turns(t) { let a = 0; this.spins.forEach((s, i) => { const end = Math.min(t, this.spins[i + 1]?.t ?? t); if (end > s.t) a += (end - s.t) * s.rate; }); return a; }
  update(t, actors) {
    const n = this.node, d = this.def, hold = this.T.hold.at(t), g = hold && !d.r && !d.offset && this.grip, r = g ? g.r : d.r || [0, 0, 0], o = g ? g.offset : d.offset || [0, 0, 0];
    n.visible = this.T.vis.at(t); n.scale.setScalar(this.T.scale.at(t));
    if (d.clip && this.clips) { if (!this.mixer) { this.mixer = new T.AnimationMixer(this.inner); this.mixer.clipAction(this.clips.find(c => c.name === d.clip) ?? this.clips[0]).play(); } this.mixer.setTime(Math.max(0, t) * (this.T.clipRate?.at(t) ?? 1)); }   // clip (ep7): loop the model's own animation
    const anchor = hold && actors[hold.who]?.rig.anchor(JOINT[hold.hand] || 'rightHand', !!d.steady), parent = !hold && d.on && ALL.get(d.on);
    if (anchor) { anchor.decompose(n.position, n.quaternion, new T.Vector3()); n.position.add(new T.Vector3(...o).applyQuaternion(n.quaternion)); n.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(...r))); }
    else {
      const rot = this.T.rot.at(t), ry = this.T.ry.at(t); n.rotation.set(r[0] + rot[0], r[1] + ry + rot[1], r[2] + rot[2]); this.root.rotation.y = r[1] + ry + (parent && parent !== this ? parent.root.rotation.y : 0);
      if (parent && parent !== this && d.joint) {   // riding a joint: its world place and turn, then the offset and r in its frame
        const j = this.jointNode ??= parent.node.getObjectByName(d.joint); if (!j) throw new Error(`prop "${this.name}": no "${d.joint}" in prop "${d.on}"`);
        parent.node.updateMatrixWorld(true); n.position.copy(j.localToWorld(new T.Vector3(...o)));
        n.quaternion.copy(j.getWorldQuaternion(new T.Quaternion())).multiply(new T.Quaternion().setFromEuler(new T.Euler(r[0] + rot[0], r[1] + ry + rot[1], r[2] + rot[2]))); n.visible &&= parent.node.visible; }
      else if (parent && parent !== this) { parent.update(t, actors); this.root.rotation.y = r[1] + ry + parent.root.rotation.y; const p = parent.node; n.position.set(...o).multiplyScalar(p.scale.x).applyQuaternion(p.quaternion).add(p.position); n.quaternion.premultiply(p.quaternion); n.scale.multiplyScalar(p.scale.x); n.visible &&= p.visible; }
      else n.position.fromArray(this.T.pos.at(t));
    }
    // Optional pickup duration blends the free prop into the live hand, including on seek.
    if (anchor && hold.pickup > 0 && t < hold.start + hold.pickup) {
      const u = T.MathUtils.smoothstep(t, hold.start, hold.start + hold.pickup);
      n.position.lerp(new T.Vector3(...this.T.pos.at(t)), 1-u);
      const rot = this.T.rot.at(t);
      n.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(
        r[0]+rot[0], r[1]+this.T.ry.at(t)+rot[1], r[2]+rot[2])), 1-u);
    }
    const sw = this.swayQ(t); if (sw) n.quaternion.multiply(sw);
    const turns = this.turns(t); if (turns || d.spin !== undefined) n.quaternion.multiply(new T.Quaternion().setFromAxisAngle(AXES[d.spinAxis] || AXES.y, turns * Math.PI * 2));
    this.applyMats(t);
  }
}

// a library model scaled to height h (metres), standing on its own base, inside a group we can move
// a set's or a prop's own node, turned about a hinge (doors, lids, an arm that is a separate node of the model)
export class Part {
  constructor(name, node, hinge, d = {}) {
    if (d.cut !== undefined) node = this.cutTop(node, d.cut);
    this.name = name; this.node = node; this.isProp = true; this.root = { rotation: { y: 0 }, getWorldPosition: v => this.headPos(v) }; this.phase = name.length * 1.3;
    const box = new T.Box3().setFromObject(node); if (this.cutBase) box.min.y = Math.max(box.min.y, -this.cutBase.constant);
    const c = box.getCenter(new T.Vector3()), at = c.clone();
    const side = { left: ['x', box.min.x], right: ['x', box.max.x], bottom: ['y', box.min.y], top: ['y', box.max.y], back: ['z', box.min.z], front: ['z', box.max.z] }[hinge];
    if (side) at[side[0]] = side[1]; else if (Array.isArray(hinge)) at.add(new T.Vector3(...hinge)); else if (hinge !== 'center') node.getWorldPosition(at);
    const g = this.pivot = new T.Group(); g.name = 'part:' + name; node.parent.add(g); g.position.copy(node.parent.worldToLocal(at)); g.updateMatrixWorld(true); g.attach(node);
    this.rest = g.position.clone(); this.restInv = g.matrixWorld.clone().invert();
  }
  cutTop(node, y) {   // the original keeps what is below y; a copy (returned) keeps what is above
    const clip = (m, plane) => { const mats = [].concat(m.material).map(x => { const c = x.clone(); c.clippingPlanes = [plane]; return c; }); m.material = Array.isArray(m.material) ? mats : mats[0]; };
    this.below = new T.Plane(new T.Vector3(0, -1, 0), y); this.cutBase = new T.Plane(new T.Vector3(0, 1, 0), -y); this.above = this.cutBase.clone();
    this.saved = []; node.traverse(m => { if (m.isMesh) { this.saved.push([m, m.material]); clip(m, this.below); } });
    const top = node.clone(true); top.name = node.name + ' (top)'; top.traverse(m => { if (m.isMesh) clip(m, this.above); }); node.parent.add(top);
    this.cutFrom = node; return top;
  }
  reset(def) { this.def = def; this.T = { rot: new Track(def.rot ?? [0, 0, 0]), sway: new Track(def.sway ?? null, true), vis: new Track(def.visible ?? true, true), ry: new Track(0), shift: new Track(def.shift ?? [0, 0, 0]) }; applyTint(this, this.node, def.tint); }
  key(t, k) { if (k.rot !== undefined) this.T.rot.add(t, k.rot, k.dur ?? 0.6); if (k.shift !== undefined) this.T.shift.add(t, k.shift, k.dur ?? 0.6); if (k.sway !== undefined) this.T.sway.add(t, k.sway); if (k.visible !== undefined) this.T.vis.add(t, k.visible); }
  update(t) { const g = this.pivot; g.rotation.set(...this.T.rot.at(t)); const sw = Prop.prototype.swayQ.call(this, t); if (sw) g.quaternion.multiply(sw); g.visible = this.T.vis.at(t);
    g.position.copy(this.rest).add(new T.Vector3(...this.T.shift.at(t)));
    if (this.cutBase) { g.updateMatrixWorld(true); this.above.copy(this.cutBase).applyMatrix4(new T.Matrix4().multiplyMatrices(g.matrixWorld, this.restInv)); } }
  headPos(out) { return new T.Box3().setFromObject(this.node).getCenter(out); }
  height() { return 5.22; }
  seat() { return [0, 0, 0]; }
  alive(scene) { for (let n = this.pivot; n; n = n.parent) if (n === scene) return true; return false; }
  dispose() { const g = this.pivot; if (g.parent) { g.rotation.set(0, 0, 0); g.position.copy(this.rest); g.visible = true; g.updateMatrixWorld(true); g.parent.attach(this.node); g.removeFromParent(); }
    if (this.cutFrom) { this.node.removeFromParent(); for (const [m, mat] of this.saved) m.material = mat; } }
}
export function makePart(name, d, scene, props) {
  const owner = d.of ? props[d.of]?.node : scene; if (!owner) throw new Error(`prop "${name}": no prop "${d.of}" to take a part of`);
  const found = []; owner.traverse(o => { if (o.name === d.part) found.push(o); });
  if (!found.length) throw new Error(`prop "${name}": nothing named "${d.part}" in ${d.of ? 'prop "' + d.of + '"' : 'the sets'}`);
  const v = new T.Vector3(), near = o => Math.abs(o.getWorldPosition(v).x - (d.setX ?? 0));   // sets sit 600 m apart: take the one in this set
  return new Part(name, found.sort((a, b) => near(a) - near(b))[0], d.hinge, d);
}

// Crowd: copies of cast members standing in a patch, each a little different in size, tint and timing
const rnd = seed => () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; };
export class Crowd extends Prop {
  update(t, actors) { super.update(t, actors); const bob = this.def.bob ?? 0; for (const m of this.members) m.node.position.y = bob ? Math.abs(Math.sin(t * m.rate + m.phase)) * bob : 0; }
}
export function makeCrowd(name, d, actors) {
  const group = new T.Group(), r = rnd(d.seed ?? 7), [w, dep] = d.area ?? [5, 3], count = d.count ?? 12, cols = Math.max(1, Math.round(Math.sqrt(count * w / dep))), rows = Math.ceil(count / cols), members = [];
  group.name = 'crowd:' + name;
  for (const role of d.crowd) if (!actors[role]) throw new Error(`crowd "${name}": no cast member "${role}"`);
  const neutral = {}; for (const role of d.crowd) { const a = actors[role], T0 = a.T; a.T = { pos: new Track([0, 0, 0]), ry: new Track(0), pose: new Track({}), face: new Track('smile', true), walk: [] }; a.update(0); a.root.updateMatrixWorld(true); neutral[role] = T0; }
  for (let i = 0; i < count; i++) {
    const a = actors[d.crowd[i % d.crowd.length]], c = cloneRig(a.root), s = 0.88 + r() * 0.2;
    c.position.set(((i % cols) + 0.5 + (r() - 0.5) * 0.6) / cols * w - w / 2, 0, (Math.floor(i / cols) + 0.5 + (r() - 0.5) * 0.6) / rows * dep - dep / 2);
    c.rotation.set(0, (r() - 0.5) * 0.5, 0); c.scale.multiplyScalar(s); c.visible = true;
    if (d.tint !== false) { const tint = new T.Color().setHSL(r(), 0.35, 0.78), face = a.rig.face?.mesh.material; c.traverse(o => { if (o.isMesh && o.material !== face && o.material.color) { o.material = o.material.clone(); o.material.color.multiply(tint); } }); }
    group.add(c); members.push({ node: c, rate: 5 + r() * 3, phase: r() * 6.28 });
  }
  for (const role of d.crowd) actors[role].T = neutral[role];
  const crowd = new Crowd(name, group); crowd.members = members; crowd.h = 2; crowd.size = [w, 2, dep]; return crowd;
}

const blockProp = (name, d) => { const [w, h, dp] = d.size ?? [0.3, 1, 0.3], group = new T.Group(), m = new T.Mesh(new T.BoxGeometry(w, h, dp), new T.MeshStandardMaterial({ color: d.color ?? '#e8e4da', roughness: 0.8, ...(d.glow ? { emissive: d.glow, emissiveIntensity: d.glowAmount ?? 1 } : {}) }));   // glow: optional self-light (ep5)
  group.name = 'prop:' + name; m.position.y = h / 2; m.castShadow = m.receiveShadow = true; group.add(m); const p = new Prop(name, group); p.h = h; p.size = [w, h, dp]; return p; };

const gashProp = (name, d) => { const [len, w] = d.size ?? [0.3, 0.06], [a, b] = d.taper ?? [1, 1], group = new T.Group(); group.name = 'prop:' + name;
  const bar = (r, mat, z, flat) => { const g = new T.CylinderGeometry(r * a, r * b, len, 6, 1); g.rotateZ(Math.PI / 2); const m = new T.Mesh(g, mat); m.position.set(0, w / 2, z); m.scale.z = flat; m.castShadow = false; m.receiveShadow = true; return m; };
  // a flat dark band (1.2 x width across) with a thin glowing line in it: reads as a crack on the stone, not a tube on it (ep6 still review)
  group.add(bar(w * 0.6, new T.MeshStandardMaterial({ color: d.rim ?? '#171819', roughness: 0.95 }), -w * 0.05, 0.3), bar(w * 0.2, new T.MeshStandardMaterial({ color: d.color ?? '#ff6a10', roughness: 0.6, emissive: d.glow ?? '#ff4a08', emissiveIntensity: d.glowAmount ?? 2.2 }), w * 0.02, 0.7));
  const p = new Prop(name, group); p.h = w; p.size = [len, w, w]; return p; };

// wisp (ep9): a halo texture drawn once, three soft sprites and an optional light
let halo;
const haloTexture = () => halo ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,0.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })();
const wispProp = (name, d) => { const group = new T.Group(), s = d.size ?? 0.3, col = new T.Color(d.color ?? '#ffffff'); group.name = 'prop:' + name;
  for (const [k, o] of [[1, 0.55], [0.45, 0.9], [0.18, 1]]) { const m = new T.Sprite(new T.SpriteMaterial({ map: haloTexture(), color: col, transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
    m.scale.setScalar(s * k); m.position.y = s / 2; m.raycast = () => {}; group.add(m); }   // light, not a solid: the shot checker sees through it
  if (d.light) { const l = new T.PointLight(col, d.light, s * 8); l.position.y = s / 2; group.add(l); }
  const p = new Prop(name, group); p.h = s; p.size = [s, s, s]; return p; };

// frost (ep9, 2026-12-17): Codex's frosted pane from service.js, verbatim shader: a frost texture, clear in the middle, so a lens
// can pull focus through stationary glass. Hide the set's own opaque Frost block (Rime) when using it.
const frostProp = async (name, d) => { const group = new T.Group(); group.name = 'prop:' + name;
  const ice = await new T.TextureLoader().loadAsync(d.texture ?? '/assets/props/ep9-frost.png'); ice.colorSpace = T.SRGBColorSpace;
  const [w, h] = d.size ?? [2.4, 1.67], pane = new T.Mesh(new T.PlaneGeometry(w, h), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ice: { value: ice } },
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;uniform sampler2D ice;
 void main(){
 vec3 c=texture2D(ice,vec2(v.y,v.x)).rgb;
 float d=length((v-.5)*vec2(1.,.86))+.15*(.55-c.g)+.014*sin(v.x*92.)*cos(v.y*53.);
 float alpha=.015+.94*smoothstep(.37,.59,d);
 gl_FragColor=vec4(c*vec3(.38,.53,.68),alpha*.98);
 #include <colorspace_fragment>
 }` }));
  pane.raycast = () => {}; group.add(pane);
  const p = new Prop(name, group); p.h = h; p.size = [w, h, 0.01]; return p; };

export async function loadProp(name, id, h, def) {
  if (def?.shape === 'box') return blockProp(name, def);
  if (def?.shape === 'frost') return frostProp(name, def);
  if (def?.shape === 'gash') return gashProp(name, def);
  if (def?.shape === 'wisp') return wispProp(name, def);
  const lib = await propLibrary(), entry = lib[id]; if (!entry) throw new Error(`prop "${name}": no "${id}" in the prop library`);
  const gltf = await loader.loadAsync(entry.url), model = gltf.scene, box = new T.Box3().setFromObject(model), size = box.getSize(new T.Vector3());
  const s = (h ?? entry.height ?? size.y) / (size.y || 1), group = new T.Group(); group.name = 'prop:' + name;
  model.scale.multiplyScalar(s); model.position.set(-(box.min.x + size.x / 2) * s, -box.min.y * s, -(box.min.z + size.z / 2) * s);
  model.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  // grip.at is in the model's own metres from its bottom centre: turn it into the hand offset that puts that point in the hand
  const g = entry.grip, gr = g && (g.r || [0, 0, 0]), grip = g && { r: gr, offset: new T.Vector3(...(g.at || [0, 0, 0])).multiplyScalar(-s).applyEuler(new T.Euler(...gr)).toArray() };
  group.add(model); const prop = new Prop(name, group, grip); if (gltf.animations?.length) prop.clips = gltf.animations; prop.h = size.y * s; prop.size = [size.x * s, size.y * s, size.z * s]; if (entry.seat) prop.libSeat = entry.seat; return prop;
}
