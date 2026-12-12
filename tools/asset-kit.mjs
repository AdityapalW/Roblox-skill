// Kit for building our own blocky props and small sets in code, headless (node, no browser), into assets/.
// A source file under assets/src/ builds a three.js group and ends with writeProp(...) or writeSet(...):
//   node assets/src/props/<id>.mjs      node assets/src/sets/<dir>.mjs
// Rules: metres, a character is 2 m tall, +Y up, the front of a thing faces +Z, its base sits on y = 0 centred on x/z.
// Plain MeshStandardMaterial colours only (no textures: node has no canvas). 2D artwork comes from the owner as a PNG:
// a material named `art:<name>` gets assets/art/<name>.png as its texture when that file exists (flat colour until then).
// Everything is merged to one mesh per material, so an asset is a few draw calls. Parts cannot move separately.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { OURS, ourProps, props as allProps, sets as allSets } from './library.mjs';

globalThis.FileReader = class { readAsDataURL(blob) { blob.arrayBuffer().then(b => { this.result = `data:${blob.type || 'application/octet-stream'};base64,${Buffer.from(b).toString('base64')}`; this.onloadend?.(); }); } };

export { T };
// named materials, one per role: mat('wood', '#8a5a2b', { rough, metal, glow, glowAmount, opacity, side })
const cache = new Map();
export const mat = (name, color, o = {}) => cache.get(name) ?? cache.set(name, new T.MeshStandardMaterial({ name, color, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0,
  emissive: o.glow ?? '#000000', emissiveIntensity: o.glow ? (o.glowAmount ?? 1) : 0, transparent: o.opacity !== undefined, opacity: o.opacity ?? 1, side: o.side ?? T.FrontSide })).get(name);
export function group(name, parent, p = [0, 0, 0], r = [0, 0, 0]) { const g = new T.Group(); g.name = name; g.position.set(...p); g.rotation.set(...r); parent?.add(g); return g; }
export function mesh(g, geo, m, p = [0, 0, 0], r = [0, 0, 0]) { const o = new T.Mesh(geo, m); o.position.set(...p); o.rotation.set(...r); g.add(o); return o; }
export const box = (g, w, h, d, x, y, z, m, r) => mesh(g, new T.BoxGeometry(w, h, d), m, [x, y, z], r);            // by centre
export const block = (g, w, h, d, x, y0, z, m, r) => box(g, w, h, d, x, y0 + h / 2, z, m, r);                       // bottom face at y0
export const soft = (g, w, h, d, x, y, z, m, radius = 0.04, r) => mesh(g, new RoundedBoxGeometry(w, h, d, 2, Math.min(radius, w / 2, h / 2, d / 2)), m, [x, y, z], r);
export const cyl = (g, rt, rb, h, x, y, z, m, n = 16, r) => mesh(g, new T.CylinderGeometry(rt, rb, h, n), m, [x, y, z], r);   // axis along Y
export const plane = (g, w, h, x, y, z, m, r) => mesh(g, new T.PlaneGeometry(w, h), m, [x, y, z], r);              // faces +Z

const r3 = v => v.toArray().map(n => +n.toFixed(4));
function bake(root) {   // one mesh per material, in root space
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), by = new Map();
  root.traverse(o => {
    if (!o.isMesh) return;
    let g = o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (g.index) g = g.toNonIndexed();
    (by.get(o.material) ?? by.set(o.material, []).get(o.material)).push(g);
  });
  const out = new T.Group(); out.name = root.name; let triangles = 0;
  for (const [m, geos] of by) { const merged = new T.Mesh(mergeGeometries(geos), m); merged.name = m.name; triangles += merged.geometry.attributes.position.count / 3; out.add(merged); }
  return { out, triangles, bounds: new T.Box3().setFromObject(out) };
}
// a self-contained .glb (the studio stage refuses external files and compression)
async function glb(root) {
  const gltf = await new GLTFExporter().parseAsync(root, { binary: false, onlyVisible: true });
  for (const m of gltf.materials ?? []) {
    const art = /^art:(.+)$/.exec(m.name ?? ''), file = art && join(OURS, 'art', art[1] + '.png'); if (!art || !existsSync(file)) continue;
    gltf.images ??= []; gltf.textures ??= []; gltf.samplers ??= [{ magFilter: 9729, minFilter: 9987 }];
    gltf.images.push({ uri: 'data:image/png;base64,' + readFileSync(file).toString('base64') }); gltf.textures.push({ source: gltf.images.length - 1, sampler: 0 });
    m.pbrMetallicRoughness = { ...m.pbrMetallicRoughness, baseColorFactor: [1, 1, 1, 1], baseColorTexture: { index: gltf.textures.length - 1 } };
    console.log(`  art: ${art[1]}.png embedded`);
  }
  const bin = Buffer.from(gltf.buffers[0].uri.split(',')[1], 'base64'); delete gltf.buffers[0].uri;
  let json = Buffer.from(JSON.stringify(gltf)); json = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 0x20)]);
  const body = Buffer.concat([bin, Buffer.alloc((4 - bin.length % 4) % 4)]), head = Buffer.alloc(12), jh = Buffer.alloc(8), bh = Buffer.alloc(8);
  head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + json.length + body.length, 8);
  jh.writeUInt32LE(json.length, 0); jh.writeUInt32LE(0x4e4f534a, 4); bh.writeUInt32LE(body.length, 0); bh.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([head, jh, json, bh, body]);
}
const checkId = (id, taken, what) => { if (!/^[a-z0-9-]{1,60}$/.test(id)) throw new Error(`${what} id "${id}": a-z, 0-9 and - only`); if (taken.some(x => !x.ours && (x.id ?? x.dir) === id)) throw new Error(`${what} "${id}" already exists in the studio library: reuse it or pick another id`); };

// A prop → assets/props/<id>.glb + its entry in assets/props/manifest.json.
//   grip (held props): { at: [x,y,z], r: [rx,ry,rz] }  `at` is the point of the model (its own metres, origin at the
//   bottom centre) that sits in the hand; `r` turns the prop in the hand's frame. Hand frame with the arm hanging:
//   +Y up the arm, +Z the way the character faces; it swings with the arm. See skill/notes/assets.md.
export async function writeProp({ id, label, tags = [], notes = '', grip, root }) {
  checkId(id, allProps(), 'prop');
  const { out, triangles, bounds } = bake(root), size = bounds.getSize(new T.Vector3()), c = bounds.getCenter(new T.Vector3());
  if (Math.abs(bounds.min.y) > 0.005 || Math.abs(c.x) > 0.02 * Math.max(size.x, 0.1) + 0.005 || Math.abs(c.z) > 0.02 * Math.max(size.z, 0.1) + 0.005) console.warn(`  note: "${id}" is not based at the origin (min y ${bounds.min.y.toFixed(3)}, centre ${c.x.toFixed(3)}, ${c.z.toFixed(3)}); the engine recentres it, so grip.at counts from the bottom centre`);
  const file = `${id}.glb`, data = await glb(out); mkdirSync(join(OURS, 'props'), { recursive: true }); writeFileSync(join(OURS, 'props', file), data);
  const entry = { id, label, file, height: +size.y.toFixed(4), size: r3(size), tags, notes, ...(grip ? { grip } : {}), triangles, bytes: data.length };
  const list = ourProps().filter(p => p.id !== id); list.push(entry); list.sort((a, b) => a.id.localeCompare(b.id));
  writeFileSync(join(OURS, 'props/manifest.json'), JSON.stringify(list, null, 1) + '\n');
  console.log(`prop ${id}: ${r3(size).join(' × ')} m, ${triangles} triangles, ${(data.length / 1024).toFixed(1)} KB`);
  return entry;
}
// A set → assets/sets/<dir>/<dir>.glb + set.json (what /api/sets/<dir> and tools/build_world.py read).
//   Build it around the origin with the floor's top at y = 0 and include the ground: an empty world has none.
//   marks: { name: { p: [x,y,z], note } }   cameras: { name: { p, target, focal } }   both local to the set
export async function writeSet({ dir, name, tags = [], notes = '', lighting = 'Blue Sky Day', marks = {}, cameras = {}, root }) {
  checkId(dir, allSets(), 'set');
  const { out, triangles, bounds } = bake(root), file = `${dir}.glb`, data = await glb(out), folder = join(OURS, 'sets', dir);
  mkdirSync(folder, { recursive: true }); writeFileSync(join(folder, file), data);
  const set = { dir, name, tags, notes, lighting, models: [{ file, bounds: { min: r3(bounds.min), max: r3(bounds.max) } }], marks, cameras, triangles, bytes: data.length };
  writeFileSync(join(folder, 'set.json'), JSON.stringify(set, null, 1) + '\n');
  console.log(`set ${dir}: ${r3(bounds.getSize(new T.Vector3())).join(' × ')} m, ${triangles} triangles, ${(data.length / 1024).toFixed(1)} KB, ${Object.keys(marks).length} marks, ${Object.keys(cameras).length} cameras`);
  return set;
}
