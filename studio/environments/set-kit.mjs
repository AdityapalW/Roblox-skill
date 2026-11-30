// Small shared kit for Claude's story sets (bedroom, river-bridge, …): blocky geometry helpers, named materials,
// optional ChatGPT art slots, merged-by-material export to a self-contained glTF, and the Studio project/manifest.
// Sizes are metres for a 2 m R6 (Studio's default model import height). Models face +Z, floor at y = 0.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {readFile, writeFile, mkdir, access} from 'node:fs/promises';
import {createHash} from 'node:crypto';

class Reader {readAsDataURL(blob) {blob.arrayBuffer().then(b => {this.result = `data:${blob.type || 'application/octet-stream'};base64,${Buffer.from(b).toString('base64')}`; this.onloadend?.();});}}
globalThis.FileReader = Reader;

export {T};
export const rng = seed => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

/** Named materials (one per role). Options: rough, metal, glow (emissive colour), glowAmount, opacity, side. */
export function materials() {
  const cache = new Map();
  return (name, color, o = {}) => {
    if (!cache.has(name)) cache.set(name, new T.MeshStandardMaterial({name, color, roughness: o.rough ?? .85, metalness: o.metal ?? 0,
      emissive: o.glow ?? '#000000', emissiveIntensity: o.glow ? (o.glowAmount ?? 1) : 0, transparent: o.opacity !== undefined, opacity: o.opacity ?? 1,
      side: o.side ?? T.FrontSide, depthWrite: o.opacity === undefined || o.opacity > .6}));
    return cache.get(name);
  };
}
export function group(name, parent, p = [0, 0, 0], ry = 0) {const g = new T.Group(); g.name = name; g.position.set(...p); g.rotation.y = ry; parent?.add(g); return g;}
export function mesh(g, geo, m, p = [0, 0, 0], r = [0, 0, 0]) {const o = new T.Mesh(geo, m); o.position.set(...p); o.rotation.set(...r); g.add(o); return o;}
/** Box by size and centre. */
export const box = (g, w, h, d, x, y, z, m, r = [0, 0, 0]) => mesh(g, new T.BoxGeometry(w, h, d), m, [x, y, z], r);
/** Box sitting on y0 (bottom face at y0). */
export const block = (g, w, h, d, x, y0, z, m, r = [0, 0, 0]) => box(g, w, h, d, x, y0 + h / 2, z, m, r);
/** Soft-edged box (Roblox "smooth plastic" look) for furniture and cushions. */
export const soft = (g, w, h, d, x, y, z, m, radius = .06, r = [0, 0, 0]) => mesh(g, new RoundedBoxGeometry(w, h, d, 2, Math.min(radius, w / 2, h / 2, d / 2)), m, [x, y, z], r);
export const cyl = (g, rt, rb, h, x, y, z, m, n = 20, r = [0, 0, 0]) => mesh(g, new T.CylinderGeometry(rt, rb, h, n), m, [x, y, z], r);
export const plane = (g, w, h, x, y, z, m, r = [0, 0, 0]) => mesh(g, new T.PlaneGeometry(w, h), m, [x, y, z], r);

/** Wall along x (plane z=c) or z (plane x=c) from a to b, height y0..y1, with [from,to,bottom,top] openings. */
export function wall(g, along, c, a, b, y0, y1, thick, m, holes = []) {
  const cuts = [...new Set([Math.min(a, b), Math.max(a, b), ...holes.flatMap(h => [h[0], h[1]])])].sort((p, q) => p - q);
  const piece = (s, e, lo, hi) => {
    if (hi - lo < .001 || e - s < .001) return;
    const mid = (s + e) / 2, len = e - s, y = (lo + hi) / 2;
    if (along === 'x') box(g, len, hi - lo, thick, mid, y, c, m); else box(g, thick, hi - lo, len, c, y, mid, m);
  };
  for (let i = 0; i < cuts.length - 1; i++) {
    const s = cuts[i], e = cuts[i + 1], hole = holes.find(h => s >= h[0] - 1e-6 && e <= h[1] + 1e-6);
    if (!hole) piece(s, e, y0, y1); else {piece(s, e, y0, Math.max(y0, hole[2])); piece(s, e, Math.min(y1, hole[3]), y1);}
  }
}

/** Merge each named child group's meshes by material, so the export has few draw calls. Groups named in `keep` stay
 *  as their own nodes (things an episode moves or hides). */
export function bake(root, keep = []) {
  const pass = node => {
    for (const child of [...node.children]) {
      if (child.isGroup && keep.includes(child.name)) {pass(child); continue;}
      if (!child.isGroup || child.children.some(c => c.isGroup && keep.includes(c.name))) {if (child.isGroup) pass(child); continue;}
      child.updateMatrixWorld(true);
      const inv = child.matrixWorld.clone().invert(), byMat = new Map();
      child.traverse(o => {
        if (!o.isMesh) return;
        const geo = o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld));
        for (const key of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(key)) geo.deleteAttribute(key);
        if (!geo.attributes.uv) geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
        const g = geo.index ? geo.toNonIndexed() : geo;
        (byMat.get(o.material) ?? byMat.set(o.material, []).get(o.material)).push(g);
      });
      child.clear();
      for (const [m, geos] of byMat) {const merged = new T.Mesh(mergeGeometries(geos), m); merged.name = `${child.name}:${m.name}`; child.add(merged);}
    }
  };
  pass(root);
}

/** ChatGPT art slots: a material named `art:<file>` gets studio/public/art/<file>.png as its texture if the file exists. */
async function embedArt(gltf) {
  const artDir = new URL('../public/art/', import.meta.url);
  for (const [i, m] of (gltf.materials ?? []).entries()) {
    const match = /^art:(.+)$/.exec(m.name ?? ''); if (!match) continue;
    const file = new URL(match[1] + '.png', artDir);
    try {await access(file);} catch {continue;}
    const data = `data:image/png;base64,${(await readFile(file)).toString('base64')}`;
    gltf.images ??= []; gltf.textures ??= []; gltf.samplers ??= [{magFilter: 9729, minFilter: 9987}];
    gltf.images.push({uri: data}); gltf.textures.push({source: gltf.images.length - 1, sampler: 0});
    m.pbrMetallicRoughness = {...m.pbrMetallicRoughness, baseColorFactor: [1, 1, 1, 1], baseColorTexture: {index: gltf.textures.length - 1}};
    console.log(`  art slot ${match[1]}.png embedded into material ${i}`);
  }
}
export async function exportGltf(root, finishGltf) {
  const gltf = await new GLTFExporter().parseAsync(root, {binary: false, onlyVisible: true});
  await embedArt(gltf);
  await finishGltf?.(gltf);
  return JSON.stringify(gltf);
}
export const dataUri = json => `data:model/gltf+json;base64,${Buffer.from(json).toString('base64')}`;
export const sha = text => createHash('sha256').update(text).digest('hex');
export {writeFile, mkdir, readFile};

/** Writes <Name>.gltf, one .gltf per prop, <Name>.blockfilm (set + props + lights + cameras + one shot per camera) and
 *  manifest.json into public/environments/<dir>/. Props: [{name,file,node,p,ry}]; lights: [name,p,color,power];
 *  cameras: [name,p,target,focal]; spots: {name:[x,y,z]}. */
export async function writeSet({dir, Name, id, scene, props = [], lights = [], cameras, spots = {}, lighting, notes = '', extra = {}, finishGltf}) {
  const out = new URL(`../public/environments/${dir}/`, import.meta.url); await mkdir(out, {recursive: true});
  const bounds = new T.Box3().setFromObject(scene), size = bounds.getSize(new T.Vector3()), center = bounds.getCenter(new T.Vector3());
  const json = await exportGltf(scene, finishGltf); await writeFile(new URL(`${Name}.gltf`, out), json);
  const propFiles = [];
  for (const prop of props) {
    const b = new T.Box3().setFromObject(prop.node), c = b.getCenter(new T.Vector3());
    // Each prop is exported around its own origin; the project places it at its authored spot.
    const holder = new T.Group(); holder.add(prop.node); prop.node.position.sub(new T.Vector3(c.x, b.min.y, c.z));
    const propJson = await exportGltf(holder, finishGltf); await writeFile(new URL(prop.file, out), propJson);
    propFiles.push({...prop, json: propJson, at: [c.x, b.min.y, c.z], height: b.max.y - b.min.y});
  }
  const r = v => v.map(n => +n.toFixed(4));
  const project = {version: 1, id: `${id}-v1`, name: Name.replace(/([a-z])([A-Z])/g, '$1 $2'), duration: cameras.length * 4,
    entities: [
      {id: `${id}-set`, name: `${Name} shell`, kind: 'model', asset: `${id}-model`, p: r([center.x, bounds.min.y, center.z]), r: [0, 0, 0], s: [1, 1, 1], modelHeight: +size.y.toFixed(4)},
      ...propFiles.map((p, i) => ({id: `${id}-prop-${i}`, name: p.name, kind: 'model', asset: `${id}-prop-${i}`, p: r(p.at), r: [0, p.ry ?? 0, 0], s: [1, 1, 1], modelHeight: +p.height.toFixed(4), ...(p.hidden ? {hidden: true} : {})})),
      ...lights.map(([name, p, color, power], i) => ({id: `${id}-light-${i}`, name, kind: 'light', asset: 'Point Light', p: r(p), r: [0, 0, 0], s: [1, 1, 1], color, power})),
      ...cameras.map(([name, p, target, focal], i) => ({id: `${id}-camera-${i}`, name: `${Name} ${name}`, kind: 'camera', asset: 'Film Camera', p: r(p), r: [0, 0, 0], s: [1, 1, 1], target: r(target), focal, movement: 'Static'})),
    ],
    keys: [], clips: cameras.map(([name], i) => ({id: `${id}-shot-${i}`, track: 'shot', name: `${Name} ${name}`, start: i * 4, end: (i + 1) * 4, entity: `${id}-camera-${i}`})),
    assets: {[`${id}-model`]: {name: Name, type: 'model', data: dataUri(json)}, ...Object.fromEntries(propFiles.map((p, i) => [`${id}-prop-${i}`, {name: p.name, type: 'model', data: dataUri(p.json)}]))},
    lighting, grade: 'Story', ratio: '9:16', quality: 'Balanced', guides: false, safe: false, safeMargin: 10};
  await writeFile(new URL(`${Name}.blockfilm`, out), JSON.stringify(project));
  const manifest = {name: project.name, cast: false, characterHeight: 2, lighting, notes,
    bounds: {min: r(bounds.min.toArray()), max: r(bounds.max.toArray())}, cameras: cameras.map(([n, p, t, f]) => [n, r(p), r(t), f]), spots,
    props: propFiles.map(p => ({name: p.name, file: p.file, at: r(p.at), rotationY: p.ry ?? 0, hidden: !!p.hidden, notes: p.notes ?? ''})), lights: lights.length,
    sha256: sha(json), bytes: json.length, ...extra};
  await writeFile(new URL('manifest.json', out), JSON.stringify(manifest, null, 2) + '\n');
  console.log(`Built ${Name}: ${(json.length / 1e6).toFixed(2)} MB glTF, ${propFiles.length} props, ${lights.length} lights, ${cameras.length} cameras.`);
  return {project, manifest};
}
