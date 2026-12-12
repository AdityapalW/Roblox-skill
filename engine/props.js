// Props: any model from the prop library (GET /api/props: the studio's prop packs read in place, plus our own in
// assets/props, marked `ours`), standing in a set or held by a character. Episode file:
//   "props": { "phone": { "id": "<library id>", "h": 0.3, "set": "street", "at": [x,y,z] | "<mark>", "r": [0,0,0],
//                         "hold": "hero", "hand": "right" | "left" | "head", "offset": [x,y,z], "visible": true } }
//   keys:    { "at": <time>, "prop": "phone", "hold": "mia" | null, "hand": "left", "place": <position>, "visible": false }
// A held prop rides the hand (elbow bend included); `offset` and `r` are then relative to the hand. A library entry with
// a `grip` ({ at: the point of the model that sits in the hand, r }) is held by it unless the episode gives offset or r.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Track } from './kit/pose.js';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';

const loader = new GLTFLoader(), JOINT = { right: 'rightHand', left: 'leftHand', head: 'head' };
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
//   blocks     no model needed: { "shape": "box", "size": [w,h,d], "color": "#eee" }
//   parts      something already in a set or in another prop, by its node name: { "part": "door", "set": "factory",
//              "hinge": "left" | "right" | "top" | "bottom" | "front" | "back" | "center" }  (or "of": "<prop>"). Keys: rot, sway, visible.
//   crowds     cheap copies of cast members: { "crowd": ["liam","noah"], "count": 40, "area": [6,4], "set", "at", "ry",
//              "bob": 0.05, "tint": true, "seed": 1 }. Keys as for a prop (place, to, visible, scale). Their faces copy the source's.
//   seat       where a rider sits (actor key "ride") when the key gives no offset: "seat": [x,y,z]; default: on its back
const ALL = new Map(), AXES = { x: new T.Vector3(1, 0, 0), y: new T.Vector3(0, 1, 0), z: new T.Vector3(0, 0, 1) }, line = u => Math.min(1, Math.max(0, u));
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
    this.def = def; this.spins = [{ t: 0, rate: def.spin ?? 0 }];
    this.home ??= this.inner.position.clone(); this.inner.position.copy(this.home); if (def.pivot) this.inner.position.sub(new T.Vector3(...def.pivot));   // pivot: the model's point (metres from its bottom centre, at loaded size) that sits on the prop's origin
    this.T = { pos: new Track(def.at ?? [0, 0, 0]), hold: new Track(def.hold ? { who: def.hold, hand: def.hand ?? 'right' } : null, true), vis: new Track(def.visible ?? true, true),
      ry: new Track(def.ry ?? 0), scale: new Track(def.scale ?? 1), rot: new Track(def.rot ?? [0, 0, 0]), sway: new Track(def.sway ?? null, true) };
  }
  key(t, k) {
    if (k.place) { this.T.pos.add(t, k.place, 1e-4); if (k.hold === undefined) this.T.hold.add(t, null); }
    if (k.to) this.T.pos.add(k.place ? t + 2e-4 : t, k.to, k.dur ?? 1, k.linear ? line : undefined);   // place + to in one key: jump there, then glide on
    if (k.ry !== undefined) this.T.ry.add(t, k.ry, k.dur ?? 0.4);
    if (k.rot !== undefined) this.T.rot.add(t, k.rot, k.dur ?? 0.4);
    if (k.sway !== undefined) this.T.sway.add(t, k.sway);
    if (k.scale !== undefined) this.T.scale.add(t, k.scale, k.dur ?? 0.5);
    if (k.spin !== undefined) { this.spins.push({ t, rate: k.spin }); this.spins.sort((a, b) => a.t - b.t); }
    if (k.hold !== undefined) this.T.hold.add(t, k.hold ? { who: k.hold, hand: k.hand ?? 'right' } : null);
    if (k.visible !== undefined) this.T.vis.add(t, k.visible);
  }
  turns(t) { let a = 0; this.spins.forEach((s, i) => { const end = Math.min(t, this.spins[i + 1]?.t ?? t); if (end > s.t) a += (end - s.t) * s.rate; }); return a; }
  update(t, actors) {
    const n = this.node, d = this.def, hold = this.T.hold.at(t), g = hold && !d.r && !d.offset && this.grip, r = g ? g.r : d.r || [0, 0, 0], o = g ? g.offset : d.offset || [0, 0, 0];
    n.visible = this.T.vis.at(t); n.scale.setScalar(this.T.scale.at(t));
    const anchor = hold && actors[hold.who]?.rig.anchor(JOINT[hold.hand] || 'rightHand'), parent = !hold && d.on && ALL.get(d.on);
    if (anchor) { anchor.decompose(n.position, n.quaternion, new T.Vector3()); n.position.add(new T.Vector3(...o).applyQuaternion(n.quaternion)); n.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(...r))); }
    else {
      const rot = this.T.rot.at(t), ry = this.T.ry.at(t); n.rotation.set(r[0] + rot[0], r[1] + ry + rot[1], r[2] + rot[2]); this.root.rotation.y = r[1] + ry + (parent && parent !== this ? parent.root.rotation.y : 0);
      if (parent && parent !== this) { parent.update(t, actors); this.root.rotation.y = r[1] + ry + parent.root.rotation.y; const p = parent.node; n.position.set(...o).multiplyScalar(p.scale.x).applyQuaternion(p.quaternion).add(p.position); n.quaternion.premultiply(p.quaternion); n.scale.multiplyScalar(p.scale.x); n.visible &&= p.visible; }
      else n.position.fromArray(this.T.pos.at(t));
    }
    const sw = this.swayQ(t); if (sw) n.quaternion.multiply(sw);
    const turns = this.turns(t); if (turns || d.spin !== undefined) n.quaternion.multiply(new T.Quaternion().setFromAxisAngle(AXES[d.spinAxis] || AXES.y, turns * Math.PI * 2));
  }
}

// a library model scaled to height h (metres), standing on its own base, inside a group we can move
// a set's or a prop's own node, turned about a hinge (doors, lids, an arm that is a separate node of the model)
export class Part {
  constructor(name, node, hinge) {
    this.name = name; this.node = node; this.isProp = true; this.root = { rotation: { y: 0 }, getWorldPosition: v => this.headPos(v) }; this.phase = name.length * 1.3;
    const box = new T.Box3().setFromObject(node), c = box.getCenter(new T.Vector3()), at = c.clone();
    const side = { left: ['x', box.min.x], right: ['x', box.max.x], bottom: ['y', box.min.y], top: ['y', box.max.y], back: ['z', box.min.z], front: ['z', box.max.z] }[hinge];
    if (side) at[side[0]] = side[1]; else if (Array.isArray(hinge)) at.add(new T.Vector3(...hinge)); else if (hinge !== 'center') node.getWorldPosition(at);
    const g = this.pivot = new T.Group(); g.name = 'part:' + name; node.parent.add(g); g.position.copy(node.parent.worldToLocal(at)); g.updateMatrixWorld(true); g.attach(node);
  }
  reset(def) { this.def = def; this.T = { rot: new Track(def.rot ?? [0, 0, 0]), sway: new Track(def.sway ?? null, true), vis: new Track(def.visible ?? true, true), ry: new Track(0) }; }
  key(t, k) { if (k.rot !== undefined) this.T.rot.add(t, k.rot, k.dur ?? 0.6); if (k.sway !== undefined) this.T.sway.add(t, k.sway); if (k.visible !== undefined) this.T.vis.add(t, k.visible); }
  update(t) { const g = this.pivot; g.rotation.set(...this.T.rot.at(t)); const sw = Prop.prototype.swayQ.call(this, t); if (sw) g.quaternion.multiply(sw); g.visible = this.T.vis.at(t); }
  headPos(out) { return new T.Box3().setFromObject(this.node).getCenter(out); }
  height() { return 5.22; }
  seat() { return [0, 0, 0]; }
  alive(scene) { for (let n = this.pivot; n; n = n.parent) if (n === scene) return true; return false; }
  dispose() { const g = this.pivot; if (g.parent) { g.rotation.set(0, 0, 0); g.visible = true; g.updateMatrixWorld(true); g.parent.attach(this.node); g.removeFromParent(); } }
}
export function makePart(name, d, scene, props) {
  const owner = d.of ? props[d.of]?.node : scene; if (!owner) throw new Error(`prop "${name}": no prop "${d.of}" to take a part of`);
  const found = []; owner.traverse(o => { if (o.name === d.part) found.push(o); });
  if (!found.length) throw new Error(`prop "${name}": nothing named "${d.part}" in ${d.of ? 'prop "' + d.of + '"' : 'the sets'}`);
  const v = new T.Vector3(), near = o => Math.abs(o.getWorldPosition(v).x - (d.setX ?? 0));   // sets sit 600 m apart: take the one in this set
  return new Part(name, found.sort((a, b) => near(a) - near(b))[0], d.hinge);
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

const blockProp = (name, d) => { const [w, h, dp] = d.size ?? [0.3, 1, 0.3], group = new T.Group(), m = new T.Mesh(new T.BoxGeometry(w, h, dp), new T.MeshStandardMaterial({ color: d.color ?? '#e8e4da', roughness: 0.8 }));
  group.name = 'prop:' + name; m.position.y = h / 2; m.castShadow = m.receiveShadow = true; group.add(m); const p = new Prop(name, group); p.h = h; p.size = [w, h, dp]; return p; };

export async function loadProp(name, id, h, def) {
  if (def?.shape === 'box') return blockProp(name, def);
  const lib = await propLibrary(), entry = lib[id]; if (!entry) throw new Error(`prop "${name}": no "${id}" in the prop library`);
  const gltf = await loader.loadAsync(entry.url), model = gltf.scene, box = new T.Box3().setFromObject(model), size = box.getSize(new T.Vector3());
  const s = (h ?? entry.height ?? size.y) / (size.y || 1), group = new T.Group(); group.name = 'prop:' + name;
  model.scale.multiplyScalar(s); model.position.set(-(box.min.x + size.x / 2) * s, -box.min.y * s, -(box.min.z + size.z / 2) * s);
  model.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  // grip.at is in the model's own metres from its bottom centre: turn it into the hand offset that puts that point in the hand
  const g = entry.grip, gr = g && (g.r || [0, 0, 0]), grip = g && { r: gr, offset: new T.Vector3(...(g.at || [0, 0, 0])).multiplyScalar(-s).applyEuler(new T.Euler(...gr)).toArray() };
  group.add(model); const prop = new Prop(name, group, grip); prop.h = size.y * s; prop.size = [size.x * s, size.y * s, size.z * s]; if (entry.seat) prop.libSeat = entry.seat; return prop;
}
