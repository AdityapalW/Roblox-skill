// Import the Lush Studio sets into our set library (assets/sets/lush-*).
//   node tools/import_lush_sets.mjs [--only <lush id>] [--probe] [--src <dir>] [--out <dir>]
// Lush builds its sets in code with canvas-painted textures, so each set is built in headless Chrome (no dev server
// needed: requests are answered from disk), its own lamps are removed (our lighting presets light it), instanced
// meshes stay instanced (EXT_mesh_gpu_instancing: flattening the school's trees made 1.2M triangles), it is scaled to our 2 m cast, a ground slab goes under it, and the result is written as
// one self-contained GLB plus set.json. The builder sources are copies of Lush Studio's (see the src folder's README).
// --probe prints a top-down map of each set at 1 m height (# solid, T tall top, o low top, . floor) instead of writing.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const SRC = path.resolve(arg('--src', path.join(ROOT, 'assets/src/sets/lush'))), OUT = path.resolve(arg('--out', path.join(ROOT, 'assets/sets')));
const THREE_DIR = path.join(ROOT, 'node_modules/three'), PROBE = process.argv.includes('--probe'), ONLY = arg('--only');
const { chromium } = await import(path.join(os.homedir(), 'Documents/Higgsfield/roblox-shorts/node_modules/playwright-core/index.mjs'));

// Lush doors are 2.1 m for its ~1.8 m cast; ours are 2.4 m for a 2 m cast.
const SCALE = 1.1;
// Marks and cameras are in Lush's metres (before SCALE): cameras are the named views of Lush's own films
// (src/films/<film>.js: [name, position, target, vertical fov]); marks stand on open floor found with --probe and are
// dropped onto the floor below them at export.
const V = (name, p, target, fov) => [name, p, target, fov];
export const SETS = {
  'living-room-scene': {
    dir: 'lush-living-room', name: 'Lush · Living Room + Kitchen', lighting: 'Daylight',
    tags: ['lush', 'home', 'living room', 'kitchen', 'interior', 'sofa', 'tv', 'front door', 'porch'],
    notes: 'Imported from Lush Studio (living-room-scene, day, TV off). Sectional sofa on the back wall (-Z), TV wall at the front, open kitchen and dining table through the opening on the left (-X), front door and porch on the right (+X). The front of the room (+Z) is open, so cameras can stand outside it. Lush lamps removed: light it with a preset.',
    marks: { room: [1.36, 0, 0], sofa_front: [0.45, 0, -0.8], door_inside: [2.2, 0, 2.55], porch: [3.9, 0, 2.55], kitchen: [-4.1, 0, 2.8] },
    views: [V('Window and sectional', [1.31, 1.53, 3.56], [-0.40, 1.09, -0.85], 47), V('Sectional from the window side', [-2.32, 1.40, 2.37], [0.27, 1.19, -1.37], 46),
      V('TV wall from the sectional', [-1.51, 1.45, -1.91], [0.12, 1.09, 3.52], 37), V('Front door from the room', [-0.5, 1.5, 0.7], [2.9, 1.1, 2.45], 42),
      V('Into the room from the porch', [4.95, 1.55, 2.7], [0.4, 1.0, 1.7], 40), V('Through to the kitchen', [1.7, 1.55, 3.0], [-5.8, 1.0, 1.5], 46),
      V('Kitchen run and dining table', [-3.4, 1.6, 3.3], [-7.0, 1.0, 1.3], 46), V('From the sink to the living room', [-6.4, 1.55, 0.55], [1.0, 1.0, 1.6], 48)],
  },
  'classroom-scene': {
    dir: 'lush-classroom', name: 'Lush · Classroom', lighting: 'Daylight',
    tags: ['lush', 'school', 'classroom', 'desks', 'lockers', 'interior'],
    notes: 'Imported from Lush Studio (classroom-scene, day). Closed room about 8.1 x 8.9 m, ceiling 3.4 m: 4 x 4 desks facing the chalkboard (-Z), windows down one side, lockers at the back (+Z), teacher desk front right. Lush lights removed: light it with a preset.',
    marks: { front: [-0.45, 0, -2.35], aisle: [0.1, 0, 0.7], back: [1.35, 0, 3.25] },
    views: [V('Windows and chalkboard', [2.84, 1.64, 3.46], [-0.87, 1.38, -2.20], 50), V('Lockers and rear desks', [-0.71, 1.12, 1.28], [-2.12, 1.04, 3.42], 52),
      V('Sunlit desks from the window aisle', [-2.91, 1.35, 2.55], [0.13, 1.02, -1.8], 44)],
  },
  'school-exterior': {
    dir: 'lush-school-exterior', name: 'Lush · School Exterior', lighting: 'Blue Sky Day',
    tags: ['lush', 'school', 'exterior', 'brick', 'entrance', 'forecourt', 'lawn', 'trees', 'path'],
    notes: 'Imported from Lush Studio (school-exterior, "MERIDIAN HALL"). Brick school front with an entrance canopy and steps, a paved forecourt, lawns, trees and a campus path running out to +Z.',
    marks: { forecourt: [2.4, 0, 15.5], entrance: [3.45, 0, 4.5], path: [5, 0, 41.5] },
    views: [V('School and forecourt', [-8.7, 1.68, 17.4], [-1.65, 4.73, 0.57], 38), V('Front entrance and steps', [10.8, 1.64, 12.4], [3.45, 2.74, 0.65], 40),
      V('Campus path toward the school', [5.2, 1.6, 44], [3.2, 3.2, 4], 40), V('From the forecourt out along the path', [2.4, 1.65, 15.5], [4.2, 1.3, 52], 40)],
  },
};

const PAGE = `<!doctype html><meta charset="utf-8"><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/":"/three/"}}</script>
<script type="module">
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { livingRoom } from '/src/scene/assets/living-room.js';
import { SCHOOL_SETS } from '/src/scene/assets/school.js';
import { schoolExterior } from '/src/scene/assets/school-exterior.js';
const BUILD = { 'living-room-scene': livingRoom, 'classroom-scene': SCHOOL_SETS['classroom-scene'], 'school-exterior': schoolExterior };
const shown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
const mats = o => [o.material].flat().filter(Boolean);
async function build(id, scale) {
  const { root } = BUILD[id]({});
  for (let t = 0; t < 50; t++) {   // wait for loaded image textures (the living room's painting)
    let waiting = 0; root.traverse(o => mats(o).forEach(m => Object.values(m).forEach(v => { if (v?.isTexture && !v.image) waiting++; })));
    if (!waiting) break; await new Promise(r => setTimeout(r, 100));
  }
  const lights = [], inst = []; root.traverse(o => { if (o.isLight) lights.push(o); else if (o.isInstancedMesh) inst.push(o); });
  for (const l of lights) { l.parent.remove(l); if (l.target?.parent) l.target.parent.remove(l.target); }
  const top = new THREE.Group(); top.name = id; top.add(root); root.scale.setScalar(scale); top.updateMatrixWorld(true);
  const room = new THREE.Box3(); top.traverse(o => { if (o.isMesh && shown(o)) room.expandByObject(o); });
  return { top, room, lights: lights.length, instanced: inst.length };
}
window.exportSet = async (id, scale, marks) => {
  const { top, room, lights, instanced } = await build(id, scale), list = [];
  top.traverse(o => { if (o.isMesh && shown(o)) list.push(o); });
  const ray = new THREE.Raycaster(), floor = {};
  for (const [k, p] of Object.entries(marks)) {   // drop each mark onto the first surface below 2.2 m (DoubleSide test)
    const [x, , z] = p.map(v => v * scale), sides = list.flatMap(mats).map(m => [m, m.side]); sides.forEach(([m]) => m.side = THREE.DoubleSide);
    ray.set(new THREE.Vector3(x, 2.2, z), new THREE.Vector3(0, -1, 0)); const hit = ray.intersectObjects(list, false)[0]; sides.forEach(([m, s]) => m.side = s);
    floor[k] = [x, hit ? hit.point.y : 0, z];
  }
  const size = room.getSize(new THREE.Vector3()), span = Math.max(80, 3 * Math.max(size.x, size.z));
  const ground = new THREE.Mesh(new THREE.BoxGeometry(span, 0.2, span), new THREE.MeshStandardMaterial({ color: '#6b6f66', roughness: 0.95, name: 'ground' }));
  ground.name = 'ground'; ground.position.set((room.min.x + room.max.x) / 2, -0.11, (room.min.z + room.max.z) / 2); top.add(ground); top.updateMatrixWorld(true);
  let triangles = 0, meshes = 0; const tex = new Set();
  top.traverse(o => { if (!o.isMesh || !shown(o)) return; meshes++; triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); mats(o).forEach(m => Object.values(m).forEach(v => v?.isTexture && tex.add(v))); });
  const buf = await new GLTFExporter().parseAsync(top, { binary: true, onlyVisible: true, maxTextureSize: 2048 });
  const bytes = new Uint8Array(buf); let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const all = new THREE.Box3().setFromObject(top);
  return { marks: floor, b64: btoa(bin), bounds: { min: all.min.toArray(), max: all.max.toArray() }, room: { min: room.min.toArray(), max: room.max.toArray() }, triangles: Math.round(triangles), meshes, textures: tex.size, lights, instanced };
};
window.probeSet = async (id, scale, step = 0.5, h = 1.0) => {   // top-down map: parity of hits above h = inside a solid
  const { top, room } = await build(id, scale), list = [];
  top.traverse(o => { if (o.isMesh && shown(o)) { list.push(o); mats(o).forEach(m => { m.userData.side = m.side; m.side = THREE.DoubleSide; }); } });
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), rows = [];
  for (let z = room.min.z; z <= room.max.z; z += step) {
    let row = '';
    for (let x = room.min.x; x <= room.max.x; x += step) {
      ray.set(new THREE.Vector3(x, room.max.y + 1, z), down); const hits = ray.intersectObjects(list, false).map(i => i.point.y);
      const above = hits.filter(y => y > h).length, below = hits.filter(y => y <= h && y < 2.2);
      row += above % 2 ? '#' : !hits.length ? ' ' : (Math.max(...hits.filter(y => y < 2.2), -9) > 0.8 ? 'T' : Math.max(...hits.filter(y => y < 2.2), -9) > 0.15 ? 'o' : '.');
    }
    rows.push(z.toFixed(1).padStart(6) + ' ' + row);
  }
  return { room: { min: room.min.toArray().map(v => +v.toFixed(2)), max: room.max.toArray().map(v => +v.toFixed(2)) }, step, map: rows.join('\\n') };
};
window.ready = true;
</script>`;

const TYPES = { '.js': 'text/javascript', '.png': 'image/png', '.html': 'text/html', '.json': 'application/json' };
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage();
page.on('pageerror', e => console.error('page:', e.message)); page.on('console', m => m.type() === 'error' && console.error('console:', m.text()));
await page.route('http://lush.local/**', route => {
  const p = decodeURIComponent(new URL(route.request().url()).pathname);
  if (p === '/export.html') return route.fulfill({ body: PAGE, contentType: 'text/html' });
  const file = p.startsWith('/three/') ? path.join(THREE_DIR, p.slice(7)) : p.startsWith('/src/') ? path.join(SRC, p) : path.join(SRC, 'public', p);
  if (!fs.existsSync(file)) return route.fulfill({ status: 404, body: 'missing ' + p });
  route.fulfill({ body: fs.readFileSync(file), contentType: TYPES[path.extname(file)] || 'application/octet-stream' });
});
await page.goto('http://lush.local/export.html'); await page.waitForFunction(() => window.ready, null, { timeout: 30000 });
const r3 = a => a.map(v => +v.toFixed(3));
for (const [id, s] of Object.entries(SETS)) {
  if (ONLY && ONLY !== id && ONLY !== s.dir) continue;
  if (PROBE) { const p = await page.evaluate(([i, k]) => window.probeSet(i, k), [id, SCALE]); console.log(`\n== ${s.dir}  room ${JSON.stringify(p.room)}  step ${p.step} m (rows = z, columns = x from min)\n${p.map}`); continue; }
  const marksIn = Object.fromEntries(Object.entries(s.marks).map(([k, p]) => [k, p])), r = await page.evaluate(([i, k, m]) => window.exportSet(i, k, m), [id, SCALE, marksIn]);
  const marks = Object.fromEntries(Object.entries(r.marks).map(([k, p]) => [k, { p: r3(p) }]));
  const cameras = Object.fromEntries(s.views.map(([n, p, t, fov]) => [n, { p: r3(p.map(v => v * SCALE)), target: r3(t.map(v => v * SCALE)), focal: Math.round(12 / Math.tan(fov * Math.PI / 360)) }]));
  const folder = path.join(OUT, s.dir), file = `${s.dir}.glb`, data = Buffer.from(r.b64, 'base64');
  fs.mkdirSync(folder, { recursive: true }); fs.writeFileSync(path.join(folder, file), data);
  const set = { dir: s.dir, name: s.name, tags: s.tags, notes: s.notes, lighting: s.lighting, source: { project: 'Lush Studio', id, scale: SCALE },
    models: [{ file, bounds: { min: r3(r.bounds.min), max: r3(r.bounds.max) } }], marks, cameras, triangles: r.triangles, bytes: data.length };
  fs.writeFileSync(path.join(folder, 'set.json'), JSON.stringify(set, null, 1) + '\n');
  console.log(`${s.dir}: marks ${Object.entries(marks).map(([k, v]) => k + ' y ' + v.p[1]).join(', ')}\n  room ${r3(r.room.min)} .. ${r3(r.room.max)}, ${r.triangles} triangles, ${r.meshes} meshes, ${r.textures} textures, ${(data.length / 1048576).toFixed(1)} MB (removed ${r.lights} lights, kept ${r.instanced} instanced meshes as GPU instances)`);
}
await browser.close();
