// Small modelling kit shared by the procedural assets: shared materials, primitives,
// profile extrusion, canvas textures. Materials are cached and shared between instances.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const matCache = new Map();
export function mat(key, make) {
  if (!matCache.has(key)) matCache.set(key, make());
  return matCache.get(key);
}
export const std = (color, rough = 0.6, metal = 0, extra = {}) =>
  mat(`std:${color}:${rough}:${metal}:${JSON.stringify(extra)}`, () => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }));
export const paint = (color) =>
  mat(`paint:${color}`, () => new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, metalness: 0.05, clearcoat: 0.7, clearcoatRoughness: 0.18 }));
export const chrome = () => mat('chrome', () => new THREE.MeshStandardMaterial({ color: 0xe8ecf0, roughness: 0.16, metalness: 1.0 }));
export const rubber = () => mat('rubber', () => new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.92 }));
export const darkTrim = () => mat('darkTrim', () => new THREE.MeshStandardMaterial({ color: 0x24262b, roughness: 0.7 }));
export const glass = (tint = 0xbfd8e6, opacity = 0.16) =>
  mat(`glass:${tint}:${opacity}`, () => {
    const m = new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.04, metalness: 0.0, transparent: true, opacity, envMapIntensity: 0.9, depthWrite: false, side: THREE.DoubleSide, specularIntensity: 1 });
    m.userData.isGlass = true;
    return m;
  });
export function lampMat(key, color, emissive) {
  // per-instance (not cached) so each vehicle's brake lights switch independently
  return new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: 0, roughness: 0.25, name: key });
}

export function mesh(geo, material, pos, rot, opts = {}) {
  const m = new THREE.Mesh(geo, material);
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  m.castShadow = opts.cast ?? true;
  m.receiveShadow = opts.receive ?? true;
  if (opts.name) m.name = opts.name;
  return m;
}
export const box = (w, h, d, material, pos, rot, opts) => mesh(new THREE.BoxGeometry(w, h, d), material, pos, rot, opts);
export const rbox = (w, h, d, r, material, pos, rot, opts) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2) - 1e-4), material, pos, rot, opts);
export const cyl = (rt, rb, h, material, pos, rot, seg = 24, opts) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material, pos, rot, opts);
export const sphere = (r, material, pos, seg = 24, opts) => mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg >> 1)), material, pos, null, opts);

// Bar between two points (cylinder aligned to segment)
export function bar(a, b, r, material, seg = 8) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const len = A.distanceTo(B);
  const m = mesh(new THREE.CylinderGeometry(r, r, len, seg), material);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return m;
}

// Extrude a side profile drawn in (z, y) along X with the given width, centred on x = cx.
export function profileExtrude(points, width, material, cx = 0, bevel = 0.03, opts = {}) {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
  if (opts.holes) for (const h of opts.holes) shape.holes.push(new THREE.Path(h.map(([z, y]) => new THREE.Vector2(z, y))));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: width - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 18 });
  geo.rotateY(-Math.PI / 2);
  geo.translate(cx + (width - 2 * bevel) / 2, 0, 0);
  geo.computeVertexNormals();
  return mesh(geo, material, null, null, opts);
}

// Canvas texture helper. In Node (tests) returns null.
export function canvasTexture(w, h, draw, opts = {}) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = opts.color === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (opts.repeat) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(...opts.repeat); }
  return tex;
}

export function tireGeometry(radius, width) {
  // rounded tyre cross-section revolved around the axle (X axis)
  const pts = [];
  const r0 = radius * 0.6, hw = width / 2, c = hw * 0.45;
  pts.push(new THREE.Vector2(r0, -hw * 0.92));
  pts.push(new THREE.Vector2(radius - c, -hw));
  for (let i = 1; i <= 6; i++) {
    const a = Math.PI + (i / 6) * (Math.PI / 2); // corner arc
    pts.push(new THREE.Vector2(radius - c - Math.cos(a) * c * 0 + (Math.sin(a - Math.PI) * c), -hw + c - Math.cos(a - Math.PI) * c));
  }
  pts.push(new THREE.Vector2(radius, hw - c));
  for (let i = 1; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    pts.push(new THREE.Vector2(radius - c + Math.cos(a) * c, hw - c + Math.sin(a) * c));
  }
  pts.push(new THREE.Vector2(r0, hw * 0.92));
  const g = new THREE.LatheGeometry(pts, 40);
  g.rotateZ(Math.PI / 2);
  return g;
}

let treadTex = null;
export function treadMaterial() {
  return mat('tread', () => {
    treadTex = canvasTexture(256, 64, (g, w, h) => {
      g.fillStyle = '#1b1c1f'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#2a2b2f';
      for (let i = 0; i < 32; i++) { g.fillRect(i * 8, 0, 4, h * 0.42); g.fillRect(i * 8 + 4, h * 0.58, 4, h * 0.42); }
      g.fillStyle = '#121315'; g.fillRect(0, h * 0.46, w, h * 0.08);
    }, { repeat: [4, 1] });
    return new THREE.MeshStandardMaterial({ color: 0xffffff, map: treadTex, roughness: 0.9 });
  });
}

// Wheel: tyre + recessed rim + hub + lugs. Axle along X. `outward` = +1/-1 (which side faces out).
export function wheel(radius, width, rimColor = 0xdfe3e8, outward = 1, opts = {}) {
  const g = new THREE.Group();
  g.add(mesh(tireGeometry(radius, width), treadMaterial()));
  const rimMat = opts.rimMat || std(rimColor, 0.25, 0.85);
  const rimR = radius * 0.6;
  const rim = cyl(rimR, rimR, width * 0.86, rimMat, [0, 0, 0], [0, 0, Math.PI / 2], 28);
  g.add(rim);
  // recessed face: darker dish set inward from the tyre wall
  const dish = cyl(rimR * 0.92, rimR * 0.92, 0.02, std(0x3a3d42, 0.5, 0.6), [outward * width * 0.32, 0, 0], [0, 0, Math.PI / 2], 28);
  g.add(dish);
  const hub = cyl(rimR * 0.36, rimR * 0.42, 0.06, rimMat, [outward * width * 0.36, 0, 0], [0, 0, Math.PI / 2], 20);
  g.add(hub);
  const nLug = opts.lugs ?? 8;
  for (let i = 0; i < nLug; i++) {
    const a = (i / nLug) * Math.PI * 2;
    g.add(cyl(0.018, 0.018, 0.05, chrome(), [outward * width * 0.4, Math.cos(a) * rimR * 0.27, Math.sin(a) * rimR * 0.27], [0, 0, Math.PI / 2], 6));
  }
  if (opts.spokes) {
    for (let i = 0; i < opts.spokes; i++) {
      const a = (i / opts.spokes) * Math.PI * 2;
      const sp = box(0.03, rimR * 0.62, rimR * 0.16, rimMat, [outward * width * 0.33, Math.cos(a) * rimR * 0.5, Math.sin(a) * rimR * 0.5], [a, 0, 0]);
      g.add(sp);
    }
  }
  return g;
}

export function disposeObject(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    // shared (cached) materials are kept; per-instance materials are tagged and disposed
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) if (m.userData?.instanceOwned) { m.map?.dispose?.(); m.dispose(); }
  });
}

// ---- licensed PBR textures shipped in assets/external/polyhaven/textures (CC0) ----
// Builders are synchronous, so loads are registered here and world.sync() awaits them before the first frame.
export const PENDING_LOADS = new Set();
const PBR_CACHE = new Map();
// pbr('old_planks_02', { repeat: [2, 1], color: '#c8a070', rough: 1 }) → a MeshStandardMaterial with colour, GL normal
// and roughness maps; repeat in texture tiles. Cached per (id, repeat, colour, opts).
export function pbr(id, { repeat = [1, 1], color = '#ffffff', metal = 0, normalScale = 1, rotation = 0, envMapIntensity = 1 } = {}) {
  const key = JSON.stringify([id, repeat, color, metal, normalScale, rotation, envMapIntensity]);
  if (PBR_CACHE.has(key)) return PBR_CACHE.get(key);
  const m = new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: 1, envMapIntensity });
  if (typeof document !== 'undefined') {
    const base = `/assets/external/polyhaven/textures/${id}/${id}`;
    const load = (suffix, colorSpace) => {
      const p = new THREE.TextureLoader().loadAsync(`${base}_${suffix}_1k.jpg`).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.rotation = rotation; t.colorSpace = colorSpace; t.anisotropy = 8; t.userData.mimeType = 'image/jpeg'; t.needsUpdate = true; return t; });
      PENDING_LOADS.add(p); p.finally(() => PENDING_LOADS.delete(p));
      return p;
    };
    load('diff', THREE.SRGBColorSpace).then((t) => { m.map = t; m.needsUpdate = true; });
    load('nor_gl', THREE.NoColorSpace).then((t) => { m.normalMap = t; m.normalScale.set(normalScale, normalScale); m.needsUpdate = true; });
    load('rough', THREE.NoColorSpace).then((t) => { m.roughnessMap = t; m.needsUpdate = true; });
  }
  PBR_CACHE.set(key, m);
  return m;
}
