// Shared kit for the Beach and Mountain sets: procedural photo-style textures (baked once to JPEG/PNG with ffmpeg),
// heightfield terrain with blended vertex colours, world-projected UVs, per-material merging and Studio export.
// Sizes are in metres for a 2 m R6 (Studio's default model import height).
import * as T from 'three';
import {mergeGeometries, mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {readFile, writeFile, mkdir, access} from 'node:fs/promises';
import {deflateSync} from 'node:zlib';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {writeFileSync, unlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

class Reader {readAsDataURL(blob) {blob.arrayBuffer().then(b => {this.result = `data:${blob.type || 'application/octet-stream'};base64,${Buffer.from(b).toString('base64')}`; this.onloadend?.();});}}
globalThis.FileReader = Reader;

// ---------- Noise ----------
export const rng = seed => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
export const hash = (a, b, c = 0) => {
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1440662683) | 0;
  h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296;
};
const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (a, b, v) => {const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t);};
const wrap = (i, p) => ((i % p) + p) % p;
function vnoise(x, y, p, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const h = (i, j) => hash(wrap(i, p), wrap(j, p), s);
  return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
}
// Tileable fractal noise on the unit square (u,v in 0..1), 0..1 out.
export function fbm(u, v, {period = 4, oct = 5, seed = 1, gain = .5} = {}) {
  let a = 1, f = 1, sum = 0, norm = 0;
  for (let i = 0; i < oct; i++) {sum += a * vnoise(u * period * f, v * period * f, period * f, seed + i * 17); norm += a; a *= gain; f *= 2;}
  return sum / norm;
}
// Non-tiling world noise for terrain (x,z in metres / scale).
export function noise(x, z, {oct = 5, seed = 1, gain = .5} = {}) {
  let a = 1, f = 1, sum = 0, norm = 0;
  for (let i = 0; i < oct; i++) {sum += a * vnoise(x * f, z * f, 1 << 24, seed + i * 31); norm += a; a *= gain; f *= 2.03;}
  return sum / norm;
}
// Tileable cellular noise: [nearest distance, second distance, cell id], distances in cell units.
export function worley(u, v, cells, seed = 1) {
  const x = u * cells, y = v * cells, xi = Math.floor(x), yi = Math.floor(y);
  let d1 = 9, d2 = 9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = wrap(xi + i, cells), cy = wrap(yi + j, cells);
    const px = xi + i + hash(cx, cy, seed), py = yi + j + hash(cx, cy, seed + 7);
    const d = Math.hypot(px - x, py - y);
    if (d < d1) {d2 = d1; d1 = d; id = hash(cx, cy, seed + 13);} else if (d < d2) d2 = d;
  }
  return [d1, d2, id];
}

// ---------- Images ----------
export function png(width, height, pixel, alpha = false) {
  const ch = alpha ? 4 : 3, raw = Buffer.alloc((width * ch + 1) * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const value = pixel(x, y), k = y * (width * ch + 1) + 1 + x * ch;
    for (let c = 0; c < ch; c++) raw[k + c] = clamp(Math.round(value[c] ?? 255), 0, 255);
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]); let crc = 0xffffffff;
    for (const byte of body) {crc ^= byte; for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);}
    const len = Buffer.alloc(4), tail = Buffer.alloc(4); len.writeUInt32BE(data.length); tail.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
    return Buffer.concat([len, body, tail]);
  };
  const header = Buffer.alloc(13); header.writeUInt32BE(width, 0); header.writeUInt32BE(height, 4); header[8] = 8; header[9] = alpha ? 6 : 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(raw, {level: 9})), chunk('IEND', Buffer.alloc(0))]);
}
// PNG goes through a temp file (not a stdin pipe, which stalled now and then) and ffmpeg runs with -nostdin.
const toJpeg = (pngBuffer, file, q = 3) => {
  const tmp = join(tmpdir(), `outdoor-kit-${process.pid}-${Date.now()}.png`);
  writeFileSync(tmp, pngBuffer);
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = spawnSync('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', '-i', tmp, '-pix_fmt', 'yuvj444p', '-q:v', String(q), file], {timeout: 30000});
    if (r.status === 0) {unlinkSync(tmp); return;}
    if (attempt === 2) throw new Error(`ffmpeg failed for ${file}: ${r.stderr} ${r.signal ?? ''}`);
  }
};
const exists = file => access(file).then(() => true, () => false);

// Texture specs: {size, meters, color(u,v,h) -> [r,g,b(,a)], height?(u,v) -> 0..1, bump?, alpha?, w?, h?}.
// Files are generated only when missing, so a photo dropped in with the same name (e.g. a CC0 scan) replaces it.
const photoDir = new URL('./itlay/materials/', import.meta.url);
export async function ensureTextures(dir, specs) {
  await mkdir(dir, {recursive: true});
  for (const [name, spec] of Object.entries(specs)) {
    if (spec.photo) {
      // CC0 Poly Haven scans already in the project, copied under this set's own names.
      for (const [from, to] of [['Diffuse', ''], ['nor_gl', '-nor']]) {
        const target = new URL(`${name}${to}.jpg`, dir);
        if (!(await exists(target))) await writeFile(target, await readFile(new URL(`${spec.photo}-${from}.jpg`, photoDir)));
      }
      continue;
    }
    if (typeof spec.color !== 'function') continue;
    const w = spec.w ?? spec.size, h = spec.h ?? spec.size;
    const colorFile = new URL(`${name}.${spec.alpha ? 'png' : 'jpg'}`, dir), normalFile = new URL(`${name}-nor.jpg`, dir);
    const needColor = !(await exists(colorFile)), needNormal = spec.height && !(await exists(normalFile));
    if (!needColor && !needNormal) continue;
    const t0 = Date.now();
    let heights;
    if (spec.height) {heights = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) heights[y * w + x] = spec.height(x / w, y / h);}
    const H = (x, y) => heights[wrap(y, h) * w + wrap(x, w)];
    if (needColor) {
      const image = png(w, h, (x, y) => spec.color(x / w, y / h, heights ? H(x, y) : 0), spec.alpha);
      if (spec.alpha) await writeFile(colorFile, image); else toJpeg(image, colorFile.pathname, spec.quality ?? 3);
    }
    if (needNormal) {
      const strength = (spec.bump ?? 4) * w / 512;
      toJpeg(png(w, h, (x, y) => {
        const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
        const len = Math.hypot(dx, dy, 1);
        // OpenGL convention (+Y up in tangent space; image rows grow downward).
        return [(-dx / len * .5 + .5) * 255, (dy / len * .5 + .5) * 255, (1 / len * .5 + .5) * 255];
      }), normalFile.pathname, 2);
    }
    console.log(`  texture ${name} ${w}x${h} in ${Date.now() - t0} ms`);
  }
}

// ---------- Scene kit ----------
// Material keys: '#rrggbb' plain colour; 'surface' textured; '#rrggbb|surface' textured and tinted;
// a trailing '@t' marks terrain (vertex coloured, kept apart for merging).
export function createKit(name, specs, matOptions = {}) {
  const scene = new T.Scene(); scene.name = name;
  const mats = new Map();
  function mat(key) {
    if (mats.has(key)) return mats.get(key);
    const [base] = key.split('@'), [hex, surface] = base.startsWith('#') ? base.split('|') : ['#ffffff', base];
    const spec = specs[surface] ?? {}, o = {...spec.mat, ...matOptions[key], ...matOptions[base]};
    const m = new T.MeshStandardMaterial({name: key, color: hex, roughness: o.rough ?? .9, metalness: o.metal ?? 0,
      emissive: o.glow ?? '#000000', emissiveIntensity: o.glow ? (o.glowIntensity ?? 1) : 0,
      side: spec.double || o.double ? T.DoubleSide : T.FrontSide, vertexColors: key.endsWith('@t'),
      transparent: o.opacity !== undefined, opacity: o.opacity ?? 1});
    mats.set(key, m); return m;
  }
  function group(gname, parent = scene) {const g = new T.Group(); g.name = gname; parent.add(g); return g;}
  function mesh(g, geo, key, p = [0, 0, 0], r = [0, 0, 0], s) {
    const m = new T.Mesh(geo, mat(key)); m.position.set(...p); m.rotation.set(...r);
    if (s !== undefined) Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s);
    g.add(m); return m;
  }
  const box = (g, w, h, d, x, y, z, key, r) => mesh(g, new T.BoxGeometry(w, h, d), key, [x, y, z], r);
  const cyl = (g, rt, rb, h, x, y, z, key, n = 12, r) => mesh(g, new T.CylinderGeometry(rt, rb, h, n), key, [x, y, z], r);
  const ball = (g, rad, x, y, z, key, detail = 1, s) => mesh(g, new T.IcosahedronGeometry(rad, detail), key, [x, y, z], undefined, s);
  // A bar between two points (posts, rails, ropes, branches).
  function beam(g, a, b, rad, key, n = 6, rb = rad) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), len = A.distanceTo(B);
    const m = mesh(g, new T.CylinderGeometry(rad, rb, len, n), key);
    m.position.copy(A).add(B).multiplyScalar(.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    return m;
  }
  // Lumpy boulder: displaced icosphere, flattened a little.
  function rock(g, rad, x, y, z, key, rnd, squash = .7, detail = 2) {
    const geo = new T.IcosahedronGeometry(rad, detail), p = geo.attributes.position, seed = Math.floor(rnd() * 1e6);
    const v = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const n = v.clone().normalize();
      const k = 1 + (noise(n.x * 1.6 + 9, n.z * 1.6 + n.y * 2.3, {seed, oct: 4}) - .5) * .75 + (hash(i, seed) - .5) * .04;
      v.copy(n).multiplyScalar(rad * k); v.y *= squash; p.setXYZ(i, v.x, v.y, v.z);
    }
    geo.deleteAttribute('normal'); geo.deleteAttribute('uv');
    const merged = mergeVerticesKeep(geo); merged.computeVertexNormals();
    return mesh(g, merged, key, [x, y, z], [0, rnd() * 6.28, 0]);
  }
  return {scene, mat, group, mesh, box, cyl, ball, beam, rock, specs};
}
function mergeVerticesKeep(geo) {
  // Weld the icosphere's duplicated vertices so displacement stays watertight.
  const p = geo.attributes.position, map = new Map(), pos = [], idx = [];
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
    if (!map.has(key)) {map.set(key, pos.length / 3); pos.push(p.getX(i), p.getY(i), p.getZ(i));}
    idx.push(map.get(key));
  }
  const out = new T.BufferGeometry(); out.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); out.setIndex(idx); return out;
}

// Heightfield terrain. height(x,z) in metres; color(x,y,z,slope) -> '#hex' or [r,g,b] sRGB 0..1;
// surface(x,y,z,slope) -> texture key for that triangle. One mesh per surface, all vertex coloured.
export function terrain(kit, g, {x0, x1, z0, z1, step, height, color, surface}) {
  const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step);
  const pos = [], col = [], c = new T.Color();
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {const x = x0 + i * step, z = z0 + j * step; pos.push(x, height(x, z), z);}
  const idx = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1, e = d + 1;
    if ((i + j) % 2) idx.push(a, d, b, b, d, e); else idx.push(a, d, e, a, e, b);
  }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const n = geo.attributes.normal;
  for (let v = 0; v < n.count; v++) {
    const value = color(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2], 1 - n.getY(v));
    if (typeof value === 'string') c.set(value); else c.setRGB(...value, T.SRGBColorSpace);
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  const flat = geo.toNonIndexed(), P = flat.attributes.position, N = flat.attributes.normal, C = flat.attributes.color, buckets = new Map();
  for (let t = 0; t < P.count; t += 3) {
    const cx = (P.getX(t) + P.getX(t + 1) + P.getX(t + 2)) / 3, cy = (P.getY(t) + P.getY(t + 1) + P.getY(t + 2)) / 3, cz = (P.getZ(t) + P.getZ(t + 1) + P.getZ(t + 2)) / 3;
    const ny = (N.getY(t) + N.getY(t + 1) + N.getY(t + 2)) / 3, key = surface(cx, cy, cz, 1 - ny);
    if (!key) continue;
    const list = buckets.get(key) ?? buckets.set(key, []).get(key);
    for (let k = t; k < t + 3; k++) list.push(k);
  }
  for (const [key, verts] of buckets) {
    const out = new T.BufferGeometry();
    for (const [attr, src, size] of [['position', P, 3], ['normal', N, 3], ['color', C, 3]]) {
      const arr = new Float32Array(verts.length * size); verts.forEach((v, i) => {for (let s = 0; s < size; s++) arr[i * size + s] = src.array[v * size + s];});
      out.setAttribute(attr, new T.BufferAttribute(arr, size));
    }
    out.setAttribute('uv', new T.BufferAttribute(new Float32Array(verts.length * 2), 2));
    kit.mesh(g, out, `${key}@t`);
  }
  return {height};
}

// World-projected UVs chosen per triangle from its face normal, so slopes and box sides keep real-world texel size.
function projectUV(geo, meters) {
  const P = geo.attributes.position, uv = geo.attributes.uv, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for (let t = 0; t < P.count; t += 3) {
    a.fromBufferAttribute(P, t); b.fromBufferAttribute(P, t + 1); c.fromBufferAttribute(P, t + 2);
    const n = b.clone().sub(a).cross(c.clone().sub(a)), ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    for (let k = 0; k < 3; k++) {
      const x = P.getX(t + k), y = P.getY(t + k), z = P.getZ(t + k);
      const [u, v] = ay >= Math.max(ax, az) ? [x, -z] : ax > az ? [-z * Math.sign(n.x || 1), y] : [x * Math.sign(n.z || 1), y];
      uv.setXY(t + k, u / meters, v / meters);
    }
  }
}

// Bake world transforms and merge per material inside each top-level group.
export function bake(kit) {
  const {scene, specs} = kit; scene.updateMatrixWorld(true);
  for (const location of [...scene.children]) {
    const buckets = new Map();
    location.traverse(o => {
      if (!o.isMesh) return;
      let geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
      geo = geo.index ? geo.toNonIndexed() : geo;
      const terrainKey = o.material.name.endsWith('@t');
      for (const attr of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', ...(terrainKey ? ['color'] : [])].includes(attr)) geo.deleteAttribute(attr);
      if (!geo.attributes.uv) geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
      const surface = o.material.name.split('@')[0].split('|').at(-1), spec = specs[surface];
      if (spec && !spec.ownUV) projectUV(geo, spec.meters);
      (buckets.get(o.material) ?? buckets.set(o.material, []).get(o.material)).push(geo);
    });
    location.clear(); location.position.set(0, 0, 0); location.rotation.set(0, 0, 0); location.scale.set(1, 1, 1);
    for (const [material, geos] of buckets) {
      const merged = mergeVertices(mergeGeometries(geos, false), 1e-4); merged.computeBoundingSphere();
      const m = new T.Mesh(merged, material); m.name = `${location.name} ${material.name}`; location.add(m);
    }
  }
  scene.updateMatrixWorld(true);
}

// Export a self-contained glTF with the texture files embedded; returns {json, bytesBySurface}.
export async function exportGltf(kit, texDir) {
  const gltf = await new GLTFExporter().parseAsync(kit.scene, {binary: false, onlyVisible: true});
  gltf.images ??= []; gltf.textures ??= []; gltf.samplers ??= [];
  const sampler = gltf.samplers.push({magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497}) - 1;
  const cache = new Map(), bytes = {};
  async function texture(file, surface) {
    if (cache.has(file)) return cache.get(file);
    const data = await readFile(new URL(file, texDir));
    bytes[surface] = (bytes[surface] ?? 0) + data.length;
    const mime = file.endsWith('.png') ? 'image/png' : 'image/jpeg';
    const source = gltf.images.push({uri: `data:${mime};base64,${data.toString('base64')}`}) - 1;
    const index = gltf.textures.push({sampler, source}) - 1; cache.set(file, index); return index;
  }
  for (const material of gltf.materials ?? []) {
    const surface = material.name.split('@')[0].split('|').at(-1), spec = kit.specs[surface];
    if (!spec) continue;
    const pbr = material.pbrMetallicRoughness;
    if (spec.color) pbr.baseColorTexture = {index: await texture(`${surface}.${spec.alpha ? 'png' : 'jpg'}`, surface)};
    if (spec.height) material.normalTexture = {index: await texture(`${surface}-nor.jpg`, surface), scale: spec.normalScale ?? 1};
    if (spec.alpha) {material.alphaMode = 'MASK'; material.alphaCutoff = .5;}
    if (spec.double) material.doubleSided = true;
  }
  return {json: JSON.stringify(gltf), bytes};
}

// Ground height under (x,z) from the baked set, for placing characters.
export function groundAt(scene, x, z, top = 200) {
  const ray = new T.Raycaster(new T.Vector3(x, top, z), new T.Vector3(0, -1, 0));
  const hit = ray.intersectObject(scene, true)[0];
  return hit ? +hit.point.y.toFixed(3) : 0;
}
// Can a 2 m R6 (1.57 m wide) stand here? Not on water, 2.1 m clear overhead, 0.8 m clear sideways at hip and chest height.
export function spotCheck(scene, x, z, top = 200) {
  const ray = new T.Raycaster(new T.Vector3(x, top, z), new T.Vector3(0, -1, 0)), hit = ray.intersectObject(scene, true)[0];
  if (!hit) return 'no ground';
  if (/water/.test(hit.object.material.name)) return 'water';
  const y = hit.point.y, up = new T.Raycaster(new T.Vector3(x, y + .05, z), new T.Vector3(0, 1, 0), 0, 2.1).intersectObject(scene, true)[0];
  if (up) return `overhead ${up.object.name} at ${(up.distance).toFixed(2)} m`;
  for (const h of [.6, 1.3]) for (let a = 0; a < 8; a++) {
    const d = new T.Vector3(Math.cos(a * Math.PI / 4), 0, Math.sin(a * Math.PI / 4));
    const side = new T.Raycaster(new T.Vector3(x, y + h, z), d, 0, .8).intersectObject(scene, true)[0];
    if (side) return `blocked by ${side.object.name} ${(side.distance).toFixed(2)} m away`;
  }
  return 'ok';
}

// Write <Name>.gltf, <Name>.blockfilm and manifest.json for Studio.
export async function writeStudio({kit, texDir, outDir, id, name, lighting, cameras, spots, lights = [], source, notes}) {
  const {scene} = kit;
  const bounds = new T.Box3().setFromObject(scene), size = bounds.getSize(new T.Vector3()), center = bounds.getCenter(new T.Vector3());
  const {json, bytes} = await exportGltf(kit, texDir);
  await mkdir(outDir, {recursive: true});
  await writeFile(new URL(`${name}.gltf`, outDir), json);
  const r = v => v.map(n => +n.toFixed(3));
  // Studio caps modelHeight at 25 m, so import at 24 and scale back to true size (same as Itlay).
  const s = +(size.y / 24).toFixed(6);
  const project = {version: 1, id, name, duration: cameras.length * 5,
    entities: [
      {id: `${id}-set`, name: `${name} environment`, kind: 'model', asset: `${id}-model`, p: r(center.toArray()).map((v, i) => i === 1 ? +bounds.min.y.toFixed(3) : v), r: [0, 0, 0], s: [s, s, s], modelHeight: 24},
      ...lights.map(([lname, p, color, power], i) => ({id: `${id}-light-${i}`, name: lname, kind: 'light', asset: 'Point Light', p: r(p), r: [0, 0, 0], s: [1, 1, 1], color, power})),
      ...cameras.map(([cname, p, target, focal = 30], i) => ({id: `${id}-camera-${i}`, name: `${name} ${cname}`, kind: 'camera', asset: 'Film Camera', p: r(p), r: [0, 0, 0], s: [1, 1, 1], target: r(target), focal, movement: 'Static'})),
    ],
    keys: [], clips: cameras.map(([cname], i) => ({id: `${id}-shot-${i}`, track: 'shot', name: `${name} ${cname}`, start: i * 5, end: (i + 1) * 5, entity: `${id}-camera-${i}`})),
    assets: {[`${id}-model`]: {name, type: 'model', data: `data:model/gltf+json;base64,${Buffer.from(json).toString('base64')}`}},
    lighting, grade: 'Film', ratio: '9:16', quality: 'Balanced', guides: false, safe: false, safeMargin: 10};
  await writeFile(new URL(`${name}.blockfilm`, outDir), JSON.stringify(project));
  const manifest = {name, source, approximate: true, cast: false, characterHeight: 2, lighting,
    bounds: {min: r(bounds.min.toArray()), max: r(bounds.max.toArray())},
    groups: scene.children.map(g => g.name), cameras: cameras.map(([n, p, t]) => [n, r(p), r(t)]),
    // A spot is [x, z] or [x, z, rayTop] (rayTop starts the ground ray below a roof, e.g. on a tower deck).
    spots: Object.fromEntries(Object.entries(spots).map(([k, [x, z, top]]) => [k, [x, groundAt(scene, x, z, top), +z.toFixed(3)]])),
    spotChecks: Object.fromEntries(Object.entries(spots).map(([k, [x, z, top]]) => [k, spotCheck(scene, x, z, top)])),
    textureBytes: bytes, notes, sha256: createHash('sha256').update(json).digest('hex')};
  await writeFile(new URL('manifest.json', outDir), JSON.stringify(manifest, null, 2));
  let tris = 0; scene.traverse(o => {if (o.isMesh) tris += o.geometry.attributes.position.count / 3;});
  console.log(`Built ${name}: ${scene.children.reduce((n, g) => n + g.children.length, 0)} merged meshes, ${Math.round(tris / 1000)}k triangles, ${(json.length / 1e6).toFixed(2)} MB glTF, size ${r(size.toArray()).join(' x ')} m`);
  console.log('  texture KB:', Object.fromEntries(Object.entries(bytes).map(([k, v]) => [k, Math.round(v / 1024)])));
  return {json, manifest, project};
}
