// Beach environment: a Southern California beach (looks drawn from Santa Monica, Venice, Laguna and Huntington beaches,
// all generic): wide pale sand, a timber pier, pastel lifeguard towers, palm-lined promenade, sandstone headland
// with ice plant, a boulder jetty, volleyball, fire rings, umbrellas. Fresh procedural geometry; no downloaded assets.
// Sizes are in metres for a 2 m R6. +z is out to sea, sea level is y = 0.
import * as T from 'three';
import {FontLoader} from 'three/addons/loaders/FontLoader.js';
import {TextGeometry} from 'three/addons/geometries/TextGeometry.js';
import {readFile} from 'node:fs/promises';
import {createKit, terrain, bake, writeStudio, ensureTextures, noise, rng, smooth, clamp} from '../outdoor-kit.mjs';
import {specs} from './textures.mjs';

const texDir = new URL('./materials/', import.meta.url);
await ensureTextures(texDir, specs);
const rnd = rng(20261127);
const kit = createKit('Beach', specs, {
  '#2b3a44': {rough: .15, metal: .6}, '#c9ced3': {rough: .35, metal: .8}, '#ffe6a8': {glow: '#ffe2a0', glowIntensity: 1.2},
  '#d63b2e': {rough: .45}, '#1f2a33': {rough: .1, metal: .3}, '#cfc9bb|concrete': {double: true},
});
const {scene, group, mesh, box, cyl, ball, beam, rock} = kit;
const font = new FontLoader().parse(JSON.parse(await readFile(new URL('../../node_modules/three/examples/fonts/droid/droid_sans_bold.typeface.json', import.meta.url), 'utf8')));
function text(g, str, size, x, y, z, key, ry = 0, depth = .06) {
  const geo = new TextGeometry(str, {font, size, depth, curveSegments: 3}); geo.computeBoundingBox();
  geo.translate(-(geo.boundingBox.max.x + geo.boundingBox.min.x) / 2, 0, 0);
  return mesh(g, geo, key, [x, y, z], [0, ry, 0]);
}

// ---------- Landform ----------
const WALL_Z = -38, TERRACE = 4.5;
const shoreZ = x => 10 + 5 * Math.sin(x / 27 + .6) + 2.5 * Math.sin(x / 11);
const cliffEdge = z => -60 + 7 * (noise(z / 14 + 40, 3, {seed: 5, oct: 3}) - .5) * 2 + Math.max(0, z - 25) * .35;
function sandH(x, z) {
  const d = shoreZ(x) - z;
  let h = d >= 0 ? 2.1 * (1 - Math.exp(-d / 15)) : d * .07 - Math.max(0, -d - 35) * .025;
  h += .22 * Math.exp(-(((d - 8) / 3.5) ** 2));                                   // berm at the high-tide line
  h += smooth(22, 40, d) * (noise(x / 9, z / 9, {seed: 2, oct: 4}) - .4) * 1.8;       // low dunes under the sea wall
  h += (noise(x / 3, z / 3, {seed: 3, oct: 3}) - .5) * .12 * smooth(-2, 6, d);
  return h;
}
function height(x, z) {
  let h = sandH(x, z);
  if (z < WALL_Z) h = TERRACE + (noise(x / 20, z / 20, {seed: 4, oct: 3}) - .5) * .4 + smooth(-95, -140, z) * (14 + noise(x / 30, z / 30, {seed: 6}) * 22);
  // Sandstone headland at the west end, running out to sea and breaking up into reef rock.
  const e = cliffEdge(z), c = smooth(e, e - 5, x) * (1 - smooth(32, 52, z));
  const top = 15 + noise(x / 12, z / 12, {seed: 7, oct: 4}) * 8 + smooth(-40, -90, x) * 6;
  h = Math.max(h, top * c + (c > 0 ? (noise(x / 2.5, z / 2.5, {seed: 8, oct: 3}) - .5) * 1.4 * c : 0));
  return h;
}
const land = group('Sand and headland');
terrain(kit, land, {x0: -128, x1: 128, z0: -150, z1: 62, step: 1.6, height,
  color: (x, y, z, slope) => {
    const d = shoreZ(x) - z, n = noise(x / 6, z / 6, {seed: 11, oct: 3});
    if (slope > .42 && y > 1.5) return [.96 + n * .06, .9 + n * .06, .84];                    // sandstone (texture has the colour)
    if (z < WALL_Z - 1 && y > 3.5 && x > cliffEdge(z) + 4) {
      const hill = smooth(-95, -125, z);                                                          // lawn, then golden California hills
      return [.5 + hill * .32 + n * .08, .66 + hill * .04 + n * .06, .36 - hill * .06];
    }
    if (y > 6) return [1, 1, 1];                                                                  // ice plant on the headland top
    const wet = smooth(5, 1, d), dune = smooth(18, 34, d);
    // Warm Californian quartz sand, darker and browner where wet.
    return [.86 - wet * .3 + n * .05 - dune * .02, .75 - wet * .28 + n * .05 - dune * .03, .56 - wet * .2 + n * .03 - dune * .04];
  },
  surface: (x, y, z, slope) => {
    const d = shoreZ(x) - z;
    if (y < -1.4) return null;                                                                   // hidden under the sea
    if (slope > .42 && y > 1.5) return 'sandstone';
    if (z < WALL_Z - 1 && y > 3.5 && x > cliffEdge(z) + 4) return 'lawn';
    if (y > 6) return 'iceplant';
    return d < 4.5 ? 'wetsand' : 'sand';
  }});

// Ocean: one flat surface tinted by depth (turquoise shallows to deep Pacific blue), with a gentle offshore swell.
const sea = group('Ocean');
terrain(kit, sea, {x0: -260, x1: 260, z0: -40, z1: 250, step: 5,
  height: (x, z) => {const d = shoreZ(x) - z; return .02 + (d < -8 ? Math.sin(z / 9 + x / 40) * .12 * smooth(-8, -30, d) : 0);},
  color: (x, y, z) => {
    const depth = -height(x, z), t = clamp(depth / 7), far = smooth(60, 220, z);
    const shallow = [.55, .86, .82], mid = [.2, .62, .72], deep = [.05, .25, .42];
    const c = t < .3 ? shallow.map((v, i) => v + (mid[i] - v) * t / .3) : mid.map((v, i) => v + (deep[i] - v) * (t - .3) / .7);
    return c.map(v => v * (1 - far * .18));
  },
  surface: (x, y, z) => height(x, z) > .45 && height(x + 5, z) > .45 && height(x, z - 5) > .45 ? null : 'water'});
// Distant island on the horizon (forced perspective inside Studio's 240 m view).
{const isle = group('Island', sea); for (let i = 0; i < 9; i++) ball(isle, 18 + rnd() * 14, -120 + i * 22 + rnd() * 8, -12, 215 + rnd() * 10, '#7d8a86', 2, [1.4, .45 + rnd() * .3, .8]);}

// Swash foam along the waterline and a breaking wave line offshore.
function ribbon(g, d0, d1, lift, key, x0 = -52, x1 = 128, step = 1) {
  const pos = [], uv = [], idx = [];
  for (let x = x0, i = 0; x <= x1; x += step, i++) {
    for (const [k, d] of [[0, d0], [1, d1]]) {const z = shoreZ(x) - d; pos.push(x, Math.max(sandH(x, z), 0) + lift + (k ? 0 : .02), z); uv.push(x / 7, k);}
    if (i) idx.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i, 2 * i + 1, 2 * i - 1);
  }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  return mesh(g, geo, key);
}
const surf = group('Surf');
ribbon(surf, -2.2, 1.8, .03, 'foam');
ribbon(surf, -1.0, 3.2, .015, 'foam', -52, 128, 1.3);
// A broken line of white water where the swell breaks offshore.
ribbon(surf, -16.3, -14.4, .08, 'foam', -50, 128, 1.5);

// ---------- Vegetation ----------
const vegetation = group('Palms and plants');
function frond(g, base, yaw, pitch, length, width, key = 'frond') {
  const pos = [], uv = [], idx = [], N = 10, dir = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), side = new T.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  for (let i = 0; i <= N; i++) {
    const t = i / N, s = t * length, droop = s * Math.sin(pitch) - s * s * .11;
    const c = new T.Vector3(...base).addScaledVector(dir, s * Math.cos(pitch)).setY(base[1] + droop), w = width * (1 - t * .55), fold = w * .28;
    for (const [k, o] of [[0, -1], [.5, 0], [1, 1]]) {const p = c.clone().addScaledVector(side, o * w / 2); p.y += o ? fold : 0; pos.push(p.x, p.y, p.z); uv.push(k, t);}
    if (i) for (let k = 0; k < 2; k++) {const a = (i - 1) * 3 + k, b = i * 3 + k; idx.push(a, b, a + 1, a + 1, b, b + 1);}
  }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  mesh(g, geo, key);
}
function trunk(g, x, y0, z, h, r0, r1, lean, leanYaw) {
  // Curved trunk from short ring-textured pieces; returns the crown position.
  const n = Math.ceil(h / 1.1); let prev = [x, y0 - .3, z], top;
  for (let i = 1; i <= n; i++) {
    const t = i / n, off = lean * t * t;
    top = [x + Math.sin(leanYaw) * off, y0 + h * t, z + Math.cos(leanYaw) * off];
    beam(g, prev, top, r0 + (r1 - r0) * t, '#ffffff|palmbark', 10, r0 + (r1 - r0) * (t - 1 / n)); prev = top;
  }
  return top;
}
// Canary Island date palm: thick trunk, round head of long arching fronds.
function datePalm(g, x, z, s = 1) {
  const y = height(x, z), top = trunk(g, x, y, z, 6.5 * s, .52 * s, .42 * s, .4, rnd() * 6.28);
  ball(g, .75 * s, top[0], top[1] - .1, top[2], '#7a6648|palmbark', 1, [1, .8, 1]);
  for (let i = 0; i < 34; i++) {const a = i * 2.39996 + rnd() * .3, tier = i % 3; frond(g, [top[0], top[1] + .1, top[2]], a, .9 - tier * .45 + rnd() * .2, (4.2 + rnd()) * s, 1.5 * s);}
}
// Mexican fan palm: very tall slender trunk, dead-leaf skirt, small head of fan leaves (the Los Angeles skyline palm).
function fanPalm(g, x, z, s = 1) {
  const y = height(x, z), h = (15 + rnd() * 6) * s, top = trunk(g, x, y, z, h, .34, .22, 1.2 + rnd(), rnd() * 6.28);
  cyl(g, .55, .3, 2.4, top[0], top[1] - 1.5, top[2], '#9b7b55|palmbark', 10);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996, up = (i % 3) * .35 - .1, len = 1.8;
    const end = [top[0] + Math.sin(a) * len * Math.cos(up), top[1] + Math.sin(up) * len + .2, top[2] + Math.cos(a) * len * Math.cos(up)];
    beam(g, [top[0], top[1], top[2]], end, .035, '#6f7a3e', 4);
    const leaf = mesh(g, new T.PlaneGeometry(3.1, 3.1), 'fanleaf', end);
    leaf.rotation.set(-Math.PI / 2 + .9 - up, a, 0, 'YXZ'); leaf.translateY(1.4);
  }
}
// Dune grass: crossed alpha cards.
function grass(g, x, z, s = 1) {
  const y = height(x, z);
  for (let i = 0; i < 3; i++) {const card = mesh(g, new T.PlaneGeometry(1.1 * s, .8 * s), 'dunegrass', [x, y + .38 * s, z], [0, i * 1.05 + rnd(), 0]); card.position.y -= .02;}
}

// ---------- Promenade, sea wall and park ----------
const prom = group('Promenade');
box(prom, 170, TERRACE + 1.5, 1.2, 25, TERRACE / 2 - .7, WALL_Z, '#d9d3c6|concrete');
box(prom, 170, .35, 7, 25, TERRACE + .02, WALL_Z - 4, '#e0dbd0|concrete');
box(prom, 170, .25, .5, 25, TERRACE + .2, WALL_Z - 7.6, '#c9c3b6|concrete');
for (let x = -58; x <= 110; x += 2.4) beam(prom, [x, TERRACE, WALL_Z - .3], [x, TERRACE + 1.1, WALL_Z - .3], .04, '#3e5866', 6);
for (const y of [1.1, .6]) beam(prom, [-58, TERRACE + y, WALL_Z - .3], [110, TERRACE + y, WALL_Z - .3], .045, '#3e5866', 6);
// Stairs from the promenade down to the sand.
for (const sx of [-14, 68]) {
  const st = group('Beach stairs', prom);
  for (let i = 0; i < 16; i++) {
    const z = WALL_Z + .6 + i * .45, top = TERRACE - i * .3, ground = height(sx, z);
    if (top < ground - .1) break;
    box(st, 3.2, top - ground + .4, .45, sx, (top + ground - .4) / 2, z, '#ddd6c8|concrete');
  }
  for (const s of [-1, 1]) beam(st, [sx + s * 1.7, TERRACE + 1, WALL_Z], [sx + s * 1.7, height(sx, WALL_Z + 6) + 1, WALL_Z + 6.5], .04, '#3e5866');
}
// Palm row along the promenade, alternating tall fan palms and date palms.
for (let x = -52, i = 0; x <= 108; x += 11, i++) {
  if (Math.abs(x - 34) < 6) continue;
  box(prom, 1.6, .3, 1.6, x, TERRACE + .17, WALL_Z - 8.8, '#cfc8ba|concrete');
  (i % 2 ? datePalm : fanPalm)(vegetation, x, WALL_Z - 8.8, i % 2 ? .95 : 1);
}
// Park furniture: benches facing the sea, picnic tables, lamps.
function bench(g, x, y, z, ry = 0) {
  const b = group('Bench', g); b.position.set(x, y, z); b.rotation.y = ry;
  for (let i = 0; i < 3; i++) box(b, 1.9, .06, .13, 0, .5, -.18 + i * .17, '#a57b52|planks');
  for (let i = 0; i < 2; i++) box(b, 1.9, .12, .05, 0, .75 + i * .17, -.3, '#a57b52|planks');
  for (const s of [-.8, .8]) {box(b, .07, .5, .55, s, .25, -.05, '#2f3a3f'); box(b, .06, .6, .06, s, .75, -.32, '#2f3a3f');}
}
for (let x = -45; x <= 105; x += 16) if (Math.abs(x - 34) > 8) bench(prom, x + 5, TERRACE + .2, WALL_Z - 2.4, Math.PI);
function lampPost(g, x, y, z, h = 4.4) {
  cyl(g, .12, .18, .5, x, y + .25, z, '#2f3a3f'); cyl(g, .06, .08, h, x, y + h / 2, z, '#2f3a3f');
  ball(g, .28, x, y + h + .2, z, '#ffe6a8', 2); cyl(g, .2, .12, .14, x, y + h - .02, z, '#2f3a3f');
}
for (let x = -50; x <= 108; x += 22) lampPost(prom, x, TERRACE + .2, WALL_Z - 7.6);
function picnic(g, x, y, z, ry = 0) {
  const p = group('Picnic table', g); p.position.set(x, y, z); p.rotation.y = ry;
  box(p, 2, .07, .8, 0, .76, 0, '#9a7450|planks');
  for (const s of [-1, 1]) {box(p, 2, .06, .28, 0, .45, s * .62, '#9a7450|planks'); for (const e of [-.8, .8]) beam(p, [e, 0, s * .7], [e, .74, s * .05], .045, '#9a7450|planks', 4);}
}
for (const [x, z] of [[-40, -54], [-30, -57], [-6, -55], [4, -58], [82, -55], [94, -57]]) picnic(prom, x, height(x, z), z, rnd() * .6);
// Restroom and showers block.
{
  const r = group('Restrooms', prom), x = -24, z = -55, y = height(x, z);
  box(r, 9, 3.2, 5, x, y + 1.6, z, '#e8ddcb|concrete'); box(r, 9.8, .3, 5.8, x, y + 3.35, z, '#5f7d8a');
  for (const dx of [-2.8, 2.8]) {box(r, 1.6, 2.6, .08, x + dx, y + 1.3, z + 2.52, '#3f7fa6'); }
  text(r, 'RESTROOMS', .34, x, y + 2.45, z + 2.52, '#3c4a52');
  for (const dx of [-5.5, 5.5]) {cyl(r, .05, .05, 2.4, x + dx, y + 1.2, z + 3, '#c9ced3'); box(r, .3, .05, .3, x + dx, y + 2.4, z + 2.85, '#c9ced3'); box(r, 1.6, .06, 1.6, x + dx, y + .03, z + 3, '#cfc8ba|concrete');}
}
// Car park with painted bays and the coast road behind.
{
  const lot = group('Car park', prom);
  box(lot, 64, .12, 22, 44, TERRACE + .02, -71, 'asphalt');
  for (let i = 0; i <= 20; i++) {for (const z of [-64, -78]) box(lot, .12, .02, 5, 14 + i * 3, TERRACE + .09, z, '#f2f0e8');}
  box(lot, 200, .1, 9, 10, TERRACE + .01, -88, 'asphalt');
  for (let x = -88; x <= 108; x += 6) box(lot, 3, .02, .15, x, TERRACE + .07, -88, '#f0d36a');
  for (let x = -80; x <= 100; x += 30) lampPost(lot, x, TERRACE, -83, 7);
  // Parked cars in some bays (simple rounded-box bodies, glass, wheels).
  const car = (x, z, ry, paint) => {
    const c = group('Parked car', lot); c.position.set(x, TERRACE + .08, z); c.rotation.y = ry;
    const body = new T.CapsuleGeometry(.62, 3.1, 4, 10); body.rotateZ(Math.PI / 2); body.scale(1, .78, 1.32);
    mesh(c, body, `${paint}`, [0, .72, 0]).name = 'body';
    const cab = new T.CapsuleGeometry(.5, 1.3, 4, 10); cab.rotateZ(Math.PI / 2); cab.scale(1, .9, 1.45);
    mesh(c, cab, '#1f2a33', [-.15, 1.25, 0]);
    for (const wx of [-1.25, 1.25]) for (const wz of [-.78, .78]) cyl(c, .36, .36, .26, wx, .36, wz, '#222222', 14, [Math.PI / 2, 0, 0]);
    for (const wz of [-.55, .55]) box(c, .06, .14, .26, 2.32, .78, wz, '#fff4d0');
  };
  [[15.5, -64, '#d63b2e'], [24.5, -64, '#f4f1ea'], [30.5, -64, '#2f6f8f'], [42.5, -64, '#c9ced3'], [57.5, -64, '#3a9a6a'], [21.5, -78, '#f2c94c'], [33.5, -78, '#2b3a44'], [48.5, -78, '#f4f1ea'], [60.5, -78, '#9fd4e6']]
    .forEach(([x, z, c]) => car(x, z, z < -70 ? -Math.PI / 2 : Math.PI / 2, c));
}

// ---------- Pier ----------
const PIER_X = 34, DECK = 5.2, PIER_END = 100;
const pier = group('Pier');
{
  box(pier, 8, .3, PIER_END - WALL_Z + 2, PIER_X, DECK, (PIER_END + WALL_Z) / 2 + 1, '#d8cbb6|planks');
  box(pier, 20, .3, 20, PIER_X, DECK, PIER_END + 8, '#d8cbb6|planks');
  for (const s of [-1, 1]) box(pier, .3, .5, PIER_END - WALL_Z, PIER_X + s * 3.8, DECK - .35, (PIER_END + WALL_Z) / 2, '#6e5a44|planks');
  // Timber bents every 6 m: four piles with cross bracing, driven into the sand or seabed.
  for (let z = WALL_Z + 3; z <= PIER_END + 16; z += 6) {
    const xs = z > PIER_END ? [-9, -4.5, 0, 4.5, 9] : [-3.6, -1.2, 1.2, 3.6];
    for (const dx of xs) {const g0 = Math.min(height(PIER_X + dx, z), 0) - 1.5; cyl(pier, .24, .26, DECK - g0, PIER_X + dx, (DECK + g0) / 2, z, '#5e4b3a|planks', 10);}
    const g = Math.max(height(PIER_X, z), -1);
    box(pier, (z > PIER_END ? 18 : 7.6), .28, .3, PIER_X, DECK - .4, z, '#5e4b3a|planks');
    if (DECK - g > 2.5) for (const s of [-1, 1]) beam(pier, [PIER_X - 3.6 * s, DECK - .5, z], [PIER_X + 3.6 * s, Math.max(g + .6, DECK - 3.4), z], .09, '#5e4b3a|planks', 5);
  }
  // Railings, lamps, benches, life rings.
  const rail = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 2);
    for (let i = 0; i <= n; i++) {const t = i / n; box(pier, .14, 1.1, .14, x0 + (x1 - x0) * t, DECK + .7, z0 + (z1 - z0) * t, '#efe9de|boards');}
    for (const y of [1.2, .75]) beam(pier, [x0, DECK + y, z0], [x1, DECK + y, z1], .06, '#efe9de|boards', 4);
  };
  for (const s of [-1, 1]) rail(PIER_X + s * 3.85, WALL_Z, PIER_X + s * 3.85, PIER_END - 2);
  for (const s of [-1, 1]) {rail(PIER_X + s * 9.85, PIER_END - 2, PIER_X + s * 9.85, PIER_END + 18); rail(PIER_X + s * 3.85, PIER_END - 2, PIER_X + s * 9.85, PIER_END - 2);}
  rail(PIER_X - 9.85, PIER_END + 18, PIER_X + 9.85, PIER_END + 18);
  for (let z = WALL_Z + 8, i = 0; z < PIER_END; z += 12, i++) {
    for (const s of [-1, 1]) {
      const x = PIER_X + s * 3.5; cyl(pier, .07, .09, 4.2, x, DECK + 2.25, z, '#2f3a3f');
      for (const dz of [-.45, .45]) {ball(pier, .2, x, DECK + 4.1, z + dz, '#ffe6a8', 2); beam(pier, [x, DECK + 4.3, z], [x, DECK + 4.1, z + dz], .03, '#2f3a3f', 4);}
      if (i % 2) bench(pier, PIER_X + s * 2.6, DECK + .15, z + 6, s * Math.PI / 2);
    }
    if (i % 3 === 1) {const ring = mesh(pier, new T.TorusGeometry(.32, .08, 8, 18), '#e8572f', [PIER_X + 3.75, DECK + 1.4, z + 3], [0, Math.PI / 2, 0]); void ring;}
  }
  // Entrance arch.
  for (const s of [-1, 1]) box(pier, .5, 6.2, .5, PIER_X + s * 4.4, TERRACE + 3.1, WALL_Z - 2, '#efe9de|boards');
  box(pier, 9.4, 1.3, .4, PIER_X, TERRACE + 6.4, WALL_Z - 2, '#2f6f8f|boards');
  text(pier, 'SUNSET PIER', .7, PIER_X, TERRACE + 6.1, WALL_Z - 1.78, '#ffe6a8');
  // Pier-end café and bait shop.
  const shop = group('Pier cafe', pier), sz = PIER_END + 11;
  box(shop, 11, 4, 7, PIER_X, DECK + 2.15, sz, '#9fd0d6|boards');
  box(shop, 12.4, .3, 8.4, PIER_X, DECK + 4.3, sz, '#efe9de|boards');
  {const roof = new T.ConeGeometry(7.6, 2.2, 4, 1); roof.rotateY(Math.PI / 4); roof.scale(1.05, 1, .72); mesh(shop, roof, '#c25b3c', [PIER_X, DECK + 5.5, sz]);}
  for (const dx of [-3.6, -1.2, 3.6]) box(shop, 1.6, 1.4, .1, PIER_X + dx, DECK + 2.6, sz - 3.52, '#1f2a33');
  box(shop, 1.8, 2.8, .1, PIER_X + 1.3, DECK + 1.55, sz - 3.52, '#2f6f8f|boards');
  text(shop, 'PIER CAFE  BAIT & TACKLE', .36, PIER_X, DECK + 3.55, sz - 3.53, '#2f3a3f', Math.PI);
  for (let i = 0; i < 7; i++) {const c = i % 2 ? '#f2efe6' : '#2f8fb0'; box(shop, 11 / 7, .06, 1.6, PIER_X - 5.5 + (i + .5) * 11 / 7, DECK + 3.2, sz - 4.3, `${c}|canvas`, [-.35, 0, 0]);}
  // Fishing rod holders and a coin telescope at the end.
  for (let x = -8; x <= 8; x += 4) beam(pier, [PIER_X + x, DECK + 1.2, PIER_END + 17.8], [PIER_X + x, DECK + 3.4, PIER_END + 19.4], .015, '#2b2b2b', 4);
  {const tx = PIER_X - 6, tz = PIER_END + 16; cyl(pier, .08, .12, 1.2, tx, DECK + .75, tz, '#3a6f4f'); cyl(pier, .14, .14, .7, tx, DECK + 1.5, tz + .1, '#3a6f4f', 10, [Math.PI / 2 - .2, 0, 0]);}
}

// Beach bike path across the sand (a Santa Monica / Venice fixture): concrete, dashed yellow centre line.
{
  const g = group('Bike path', prom), pts = [];
  for (let x = -14; x <= 126; x += 1) {const z = x < -9 ? -31 + smooth(-14, -9, x) * 12 : -19 + Math.sin(x / 19) * 1.6 * smooth(-9, 6, x); pts.push([x, z]);}
  const pos = [], idx = [], line = [];
  pts.forEach(([x, z], i) => {
    const [nx, nz] = pts[Math.min(i + 1, pts.length - 1)], [px, pz] = pts[Math.max(i - 1, 0)], dx = nx - px, dz = nz - pz, l = Math.hypot(dx, dz);
    for (const s of [-2, 2]) {const qx = x - dz / l * s, qz = z + dx / l * s; pos.push(qx, height(qx, qz) + .07, qz);}
    if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
    if (i % 2 === 0 && i < pts.length - 1) line.push([x, z, nx, nz]);
  });
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  mesh(g, geo, '#d6d0c4|concrete');
  for (const [ax, az, bx, bz] of line) {const m = box(g, Math.hypot(bx - ax, bz - az) * .55, .02, .12, (ax + bx) / 2, Math.max(height(ax, az), height(bx, bz)) + .09, (az + bz) / 2, '#e8c44a'); m.rotation.y = -Math.atan2(bz - az, bx - ax);}
}

// ---------- Lifeguard towers (pastel timber huts on stilts, ramp to the sand) ----------
const towers = group('Lifeguard towers');
function tower(x, z, paint, number, ry = 0) {
  const g = group(`Lifeguard tower ${number}`, towers), y = height(x, z); g.position.set(x, y, z); g.rotation.y = ry;
  for (const sx of [-1.6, 1.6]) for (const sz of [-1.6, 1.6]) box(g, .28, 2.7, .28, sx, 1.2, sz, '#f4f1ea|boards');
  for (const s of [-1, 1]) {beam(g, [-1.6, .3, s * 1.6], [1.6, 2.2, s * 1.6], .06, '#f4f1ea|boards', 4); beam(g, [s * 1.6, .3, -1.6], [s * 1.6, 2.2, 1.6], .06, '#f4f1ea|boards', 4);}
  box(g, 4.6, .22, 5.6, 0, 2.6, .7, '#d8cbb6|planks');
  for (const sx of [-2.1, 2.1]) box(g, .2, 2.6, .2, sx, 1.3, 3.3, '#f4f1ea|boards');
  box(g, 3.2, 2.5, 2.8, 0, 3.95, -.1, `${paint}|boards`);
  box(g, 2.9, 1.0, .06, 0, 4.25, 1.31, '#1f2a33'); for (const s of [-1, 1]) box(g, .06, 1.0, 2.1, s * 1.61, 4.25, 0, '#1f2a33');
  box(g, 3.5, .14, .14, 0, 3.7, 1.33, '#f4f1ea|boards');
  box(g, 3.9, .16, 3.6, 0, 5.35, 0, '#f4f1ea|boards', [-.12, 0, 0]);
  // Deck railing on three sides and the ramp at the back.
  for (const [ax, az, bx, bz] of [[-2.25, 3.45, 2.25, 3.45], [-2.25, -2.0, -2.25, 3.45], [2.25, -2.0, 2.25, 3.45]]) {
    for (const t of [0, .5, 1]) box(g, .1, 1, .1, ax + (bx - ax) * t, 3.2, az + (bz - az) * t, '#f4f1ea|boards');
    for (const yy of [3.65, 3.2]) beam(g, [ax, yy, az], [bx, yy, bz], .045, '#f4f1ea|boards', 4);
  }
  const rampLen = 6.6, ang = Math.atan2(2.6, rampLen - .6);
  box(g, 2.0, .14, rampLen, 1.2, 1.3, -2.1 - rampLen / 2 + .4, '#d8cbb6|planks', [-ang, 0, 0]);
  for (const s of [.18, 2.22]) beam(g, [s, 3.6, -2.2], [s, 1.0, -2.2 - rampLen + .7], .04, '#f4f1ea|boards', 4);
  box(g, 1.6, 2.3, .06, .7, 3.85, -1.53, '#f4f1ea|boards');
  text(g, String(number), .9, 0, 2.8, 1.36, '#2f3a3f', 0, .04);
  // Rescue can, flag and a speaker horn.
  mesh(g, new T.CapsuleGeometry(.14, .5, 4, 10), '#d63b2e', [-1.9, 3.1, 3.55], [0, 0, Math.PI / 2]);
  cyl(g, .03, .03, 3.4, 1.4, 6.6, -1, '#c9ced3', 6);
  box(g, 1.1, .7, .02, 1.95, 7.85, -1, '#d63b2e'); box(g, 1.1, .23, .022, 1.95, 7.85, -1, '#f2c94c');
  cyl(g, .12, .05, .3, -1.3, 5.25, 1.2, '#c9ced3', 8, [Math.PI / 2, 0, 0]);
  return g;
}
tower(-24, -6, '#9fd4e6', 12, .15); tower(14, -4, '#f2b5c4', 13, 0); tower(66, -8, '#f6dd8a', 14, -.1); tower(100, -5, '#b8e0b0', 15, -.2);

// ---------- Beach life ----------
const life = group('Beach life');
const stripes = [['#d63b2e', '#f4f1ea'], ['#2f8fb0', '#f4f1ea'], ['#f2c94c', '#2f8fb0'], ['#3a9a6a', '#f4f1ea'], ['#e8572f', '#f2c94c'], ['#7a5cc4', '#f4f1ea']];
function umbrella(x, z, pair, tilt) {
  const y = height(x, z), g = group('Umbrella', life); g.position.set(x, y, z); g.rotation.set(tilt, rnd() * 6, 0);
  // Sized so a 2 m character stands under it: 2.6 m to the rim, 3.4 m across.
  cyl(g, .03, .03, 3.1, 0, 1.4, 0, '#efe9de');
  for (let i = 0; i < 8; i++) mesh(g, new T.ConeGeometry(1.7, .55, 2, 1, true, i * Math.PI / 4, Math.PI / 4), `${pair[i % 2]}|canvas`, [0, 2.9, 0]);
  ball(g, .06, 0, 3.2, 0, '#efe9de');
}
function towel(x, z, a, b) {
  const y = height(x, z) + .015, g = group('Towel', life); g.position.set(x, y, z); g.rotation.y = rnd() * 3;
  for (let i = 0; i < 5; i++) box(g, .9, .02, .36, 0, 0, -.72 + i * .36, `${i % 2 ? a : b}|canvas`);
}
function chair(x, z, color) {
  const y = height(x, z), g = group('Beach chair', life); g.position.set(x, y, z); g.rotation.y = Math.PI + (rnd() - .5) * .8; g.scale.set(1.9, 1.3, 1.3);
  for (const s of [-.28, .28]) {beam(g, [s, .02, .3], [s, .3, -.1], .02, '#c9ced3', 4); beam(g, [s, .3, -.1], [s, .85, -.42], .02, '#c9ced3', 4); beam(g, [s, .02, -.35], [s, .3, -.1], .02, '#c9ced3', 4);}
  box(g, .55, .02, .5, 0, .3, .05, `${color}|canvas`, [.12, 0, 0]); box(g, .55, .6, .02, 0, .58, -.27, `${color}|canvas`, [-.5, 0, 0]);
}
function cooler(x, z, color) {const y = height(x, z); box(life, .6, .4, .38, x, y + .2, z, color, [0, rnd() * 3, 0]); box(life, .62, .07, .4, x, y + .43, z, '#f4f1ea', [0, 0, 0]);}
for (let i = 0; i < 16; i++) {
  const x = -8 + i * 4.6 + (rnd() - .5) * 2.5; if (Math.abs(x - PIER_X) < 6 || Math.abs(x - 14) < 3.5 || Math.abs(x - 52) < 3.2) continue;
  const z = -10 + rnd() * 9, pair = stripes[i % stripes.length];
  umbrella(x, z, pair, (rnd() - .5) * .25); towel(x + .9, z + .8, pair[0], '#f4f1ea');
  if (i % 2) chair(x - .9, z + .5, pair[0]); if (i % 3 === 0) cooler(x + .3, z - 1, ['#2f8fb0', '#d63b2e', '#3a9a6a'][i % 3]);
  if (i % 4 === 1) towel(x - 1.4, z + 1.3, '#f2c94c', '#2f8fb0');
}
// Surfboards stuck in the sand by tower 13, and a rack by tower 12.
const boardColors = ['#f4f1ea', '#f2c94c', '#9fd4e6', '#e8572f', '#3a9a6a', '#f2b5c4'];
function surfboard(x, y, z, rx, ry, color, len = 2.2) {const b = ball(life, 1, x, y, z, color, 2, [.28, .04, len / 2]); b.rotation.set(rx, ry, 0); return b;}
for (let i = 0; i < 4; i++) {const x = 17.5 + i * .7, z = -1.5; surfboard(x, height(x, z) + 1, z, Math.PI / 2 - .12, .1 * i, boardColors[i]);}
{
  const x = -19, z = -10, y = height(x, z);
  for (const s of [-1.4, 1.4]) box(life, .12, 1.7, .12, x + s, y + .85, z, '#d8cbb6|planks');
  for (const yy of [.6, 1.2]) box(life, 3, .1, .5, x, y + yy, z, '#d8cbb6|planks');
  for (let i = 0; i < 5; i++) surfboard(x - 1.1 + i * .55, y + 1.5, z + .2, 0, 0, boardColors[(i + 2) % 6], 2.1).rotation.set(Math.PI / 2 - .25, 0, Math.PI / 2, 'XZY');
}
// Sandcastle near the waterline.
{
  const x = 6, z = 7, y = height(x, z), g = group('Sandcastle', life);
  box(g, 1.6, .35, 1.6, x, y + .15, z, '#c9ab7c|sand');
  for (const [dx, dz] of [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]]) {cyl(g, .22, .26, .6, x + dx, y + .3, z + dz, '#c9ab7c|sand', 10); mesh(g, new T.ConeGeometry(.24, .3, 10), '#c9ab7c|sand', [x + dx, y + .75, z + dz]);}
  cyl(g, .32, .38, .8, x, y + .7, z, '#c9ab7c|sand', 12); beam(g, [x, y + 1.1, z], [x, y + 1.6, z], .01, '#4a3a2a', 3); box(g, .22, .14, .01, x + .11, y + 1.52, z, '#d63b2e');
  const pail = cyl(g, .16, .12, .26, x + 1.5, y + .13, z + .3, '#f2c94c', 12); void pail; box(g, .06, .02, .4, x + 1.3, y + .02, z - .4, '#2f8fb0', [0, .6, 0]);
}
// Volleyball courts with nets and boundary ropes.
for (const cx of [-42, -30]) {
  const z = -22, y = height(cx, z), g = group('Volleyball court', life);
  for (const s of [-1, 1]) {cyl(g, .06, .06, 2.9, cx + s * 4.9, y + 1.25, z, '#c9ced3', 8);}
  const net = mesh(g, new T.PlaneGeometry(9.6, 1), 'net', [cx, y + 2.0, z]); void net;
  box(g, 9.6, .06, .02, cx, y + 2.48, z, '#f4f1ea');
  for (const [ax, az, bx, bz] of [[-4.5, -8, 4.5, -8], [-4.5, 8, 4.5, 8], [-4.5, -8, -4.5, 8], [4.5, -8, 4.5, 8]]) beam(g, [cx + ax, height(cx + ax, z + az) + .03, z + az], [cx + bx, height(cx + bx, z + bz) + .03, z + bz], .025, '#2f8fb0', 4);
  ball(g, .11, cx + 2, height(cx + 2, z + 3) + .11, z + 3, '#f2c94c', 2);
}
// Concrete fire rings with charred logs (a Southern California beach fixture).
for (const [i, [x, z]] of [[74, -14], [81, -12], [88, -14.5], [110, -13], [117, -15]].entries()) {
  const y = height(x, z), g = group('Fire ring', life);
  mesh(g, new T.CylinderGeometry(.85, .9, .7, 20, 1, true), '#cfc9bb|concrete', [x, y + .3, z]);
  mesh(g, new T.TorusGeometry(.87, .05, 6, 24), '#bdb6a8|concrete', [x, y + .65, z], [Math.PI / 2, 0, 0]);
  cyl(g, .82, .82, .3, x, y + .2, z, '#2b2622', 16);
  for (let k = 0; k < 4; k++) {const a = k * 1.4 + i; beam(g, [x + Math.cos(a) * .5, y + .42, z + Math.sin(a) * .5], [x - Math.cos(a) * .35, y + .6, z - Math.sin(a) * .35], .07, '#3a2c22|palmbark', 6);}
}
// Snack shack on the sand under the sea wall.
{
  const g = group('Snack shack', life), x = -2, z = -31, y = height(x, z);
  box(g, 8, .3, 5.5, x, y + .05, z, '#d8cbb6|planks');
  box(g, 7, 3.2, 4.2, x, y + 1.8, z - .4, '#f6dd8a|boards');
  box(g, 5.6, 1.3, .1, x, y + 2.2, z + 1.72, '#1f2a33');
  box(g, 6.4, .12, .9, x, y + 1.35, z + 2.1, '#d8cbb6|planks');
  for (let i = 0; i < 10; i++) box(g, .76, .07, 2.2, x - 3.42 + (i + .5) * .76 * .9, y + 3.4, z + 2.3, `${i % 2 ? '#f4f1ea' : '#d63b2e'}|canvas`, [-.32, 0, 0]);
  box(g, 7.6, .3, 5, x, y + 3.55, z - .4, '#efe9de|boards');
  box(g, 5.2, .9, .12, x, y + 4.25, z + 1.78, '#2f6f8f|boards');
  text(g, 'SNACKS & SHAVE ICE', .38, x, y + 4.05, z + 1.85, '#f4f1ea');
  // Menu boards: placeholders for ChatGPT-drawn menus (docs/scenery-beach.md).
  for (const dx of [-2.4, 2.4]) box(g, 1.4, .9, .06, x + dx, y + 2.85, z + 1.76, '#2c3338');
  for (let i = 0; i < 3; i++) {const px = x - 4 + i * 4, pz = z + 6; picnic(g, px, height(px, pz), pz, .1 * i); umbrella(px, pz, stripes[(i + 3) % 6], 0);}
  for (const dx of [-3, 3]) {cyl(g, .3, .3, .9, x + dx + 1, height(x + dx + 1, z + 3) + .45, z + 3, '#2f6f8f', 12);}
}
// Driftwood, kelp, shells and gull footprints of life on the wet sand.
for (let i = 0; i < 26; i++) {
  const x = -50 + rnd() * 170, d = 2 + rnd() * 4, z = shoreZ(x) - d, y = height(x, z);
  if (Math.abs(x - PIER_X) < 6) continue;
  if (i % 3 === 0) beam(life, [x, y + .08, z], [x + 1.2 + rnd() * 1.5, y + .1, z + (rnd() - .5) * 1.2], .08 + rnd() * .06, '#b8a68e|palmbark', 6);
  else for (let k = 0; k < 5; k++) ball(life, .12 + rnd() * .14, x + (rnd() - .5) * 1.2, y + .02, z + (rnd() - .5) * .6, '#3e4a26', 1, [1.6, .18, .7]);
}
for (let i = 0; i < 60; i++) {const x = -50 + rnd() * 170, z = shoreZ(x) - 1 - rnd() * 8; ball(life, .04 + rnd() * .03, x, height(x, z) + .01, z, ['#f4efe4', '#e8c8b4', '#d9cbb8'][i % 3], 0, [1, .4, 1.2]);}
// Swim buoys, a sailboat at anchor and kayaks.
for (let i = 0; i < 9; i++) {const x = -10 + i * 6, z = shoreZ(x) + 32; ball(life, .3, x, .15, z, i % 2 ? '#f2c94c' : '#e8572f', 2); beam(life, [x, .05, z], [x + 6, .05, shoreZ(x + 6) + 32], .015, '#f4f1ea', 3);}
{
  const g = group('Sailboat', life), x = -36, z = 92;
  const hull = new T.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); hull.scale(1.5, 1.1, 5); mesh(g, hull, '#f4f1ea', [x, .5, z]);
  box(g, 2.6, .12, 7, x, .5, z, '#d8cbb6|planks'); cyl(g, .07, .09, 11, x, 6, z + .6, '#c9ced3', 8);
  const sail = new T.BufferGeometry(); sail.setAttribute('position', new T.Float32BufferAttribute([0, 1, .6, 0, 11, .6, 0, 1, -3.6, 0, 1, .6, 0, 9.5, 2.8, 0, 11, .6].map((v, i) => v + [x, 0, z][i % 3]), 3)); sail.computeVertexNormals(); mesh(g, sail, '#f4f1ea|canvas');
}
for (const [x, c] of [[45, '#e8572f'], [47, '#f2c94c'], [-6, '#2f8fb0']]) {const z = shoreZ(x) - 3.5, k = ball(life, 1, x, height(x, z) + .2, z, c, 2, [.35, .18, 1.7]); k.rotation.y = .3;}

// Gulls perched on the pier rail and standing on the wet sand.
function gull(x, y, z, ry) {
  const g = group('Gull', life); g.position.set(x, y, z); g.rotation.y = ry;
  ball(g, .12, 0, .16, 0, '#f4f4f0', 1, [1, .85, 1.7]); ball(g, .07, 0, .27, .17, '#f4f4f0', 1);
  box(g, .02, .02, .07, 0, .26, .26, '#e8b33a');
  for (const s of [-1, 1]) box(g, .05, .03, .26, s * .1, .2, -.04, '#8f969c', [0, 0, s * .2]);
  box(g, .1, .02, .1, 0, .16, -.24, '#2b2b2b'); for (const s of [-.04, .04]) beam(g, [s, 0, 0], [s, .08, 0], .008, '#e8b33a', 3);
}
for (let i = 0; i < 7; i++) gull(PIER_X + (i % 2 ? 3.85 : -3.85), DECK + 1.26, 4 + i * 11.5 + rnd() * 3, rnd() * 6);
for (let i = 0; i < 6; i++) {const x = 50 + rnd() * 30, z = shoreZ(x) - 1 - rnd() * 4; gull(x, height(x, z), z, rnd() * 6);}
// Blue beach-access mat from the bike path down toward the water (wheelchair and stroller access).
for (let z = -17, x = 52; z < shoreZ(52) - 6; z += .5) box(life, 1.8, .03, .52, x, height(x, z) + .03, z, '#3d6f9e');

// ---------- Headland, jetty and dunes ----------
const coast = group('Rocks and dunes');
// Boulder jetty running out from the headland foot; reef rocks around the point.
for (let i = 0; i < 46; i++) {const t = i / 45, z = 2 + t * 46, x = -52 + (rnd() - .5) * 4 + t * 3; rock(coast, 1 + rnd() * 1.5, x, Math.max(height(x, z), -1.2) + .3, z, '#ffffff|granite', rnd, .65);}
for (let i = 0; i < 40; i++) {const z = -20 + rnd() * 70, x = cliffEdge(z) + 3 + rnd() * 8; rock(coast, .5 + rnd() * 1.8, x, height(x, z) - .1, z, '#f2e4d0|sandstone', rnd, .6);}
for (let i = 0; i < 26; i++) {const z = 40 + rnd() * 40, x = -110 + rnd() * 70; rock(coast, 1.2 + rnd() * 2.5, x, -.4, z, '#e8e6e2|granite', rnd, .5);}
// Timber steps down the bluff face from the headland trail.
{
  const g = group('Bluff stairs', coast);
  for (let i = 0; i < 30; i++) {
    const z = -24 + i * .9, x = cliffEdge(z) + 2.2 - i * .02, y = height(x - 1.6, z) + .2;
    box(g, 2.2, .14, .9, x, Math.max(y, height(x, z) + .1), z, '#a57b52|planks');
  }
}
// Dune grass in the soft sand under the sea wall and rope fencing.
for (let i = 0; i < 260; i++) {
  const x = -54 + rnd() * 160, z = WALL_Z + 1.5 + rnd() * 10;
  if (Math.abs(x - PIER_X) < 5 || Math.abs(x - (-2)) < 6 || Math.abs(x + 14) < 2.5 || Math.abs(x - 68) < 2.5) continue;
  grass(vegetation, x, z, .7 + rnd() * .7);
}
for (let x = -50; x < 106; x += 3) {if (Math.abs(x - PIER_X) < 6 || Math.abs(x + 2) < 6 || Math.abs(x + 14) < 3 || Math.abs(x - 68) < 3) continue; const z = WALL_Z + 10.5, y = height(x, z); cyl(coast, .06, .07, 1.1, x, y + .45, z, '#a08a6e|planks', 6); beam(coast, [x, y + .8, z], [x + 3, height(x + 3, z) + .8, z], .018, '#d8c9a8', 3);}
// Palms on the headland top and the park.
for (const [x, z] of [[-70, -18], [-76, -6], [-66, 6], [-82, -30], [6, -62], [-14, -64], [96, -64]]) (x < -60 ? datePalm : fanPalm)(vegetation, x, z, .9 + rnd() * .2);
for (let i = 0; i < 40; i++) {const z = -30 + rnd() * 50, x = cliffEdge(z) - 4 - rnd() * 30; grass(vegetation, x, z, .9);}
// Bus-stop style trash cans along the sand.
for (let x = -40; x <= 100; x += 20) {const z = WALL_Z + 12.5, y = height(x, z); cyl(life, .32, .3, .95, x, y + .47, z, '#2f6f8f', 14); cyl(life, .34, .34, .06, x, y + .97, z, '#e9e3d6', 14);}

bake(kit);

// ---------- Studio project ----------
const H = (x, z) => height(x, z);
const cameras = [
  ['Beach wide', [-6, 3.2, 10], [40, 2.2, -12], 24],
  ['Lifeguard tower', [20, 1.6, 6], [14, 4.4, -4], 28],
  ['Tower deck', [14.6, H(14, -4) + 4.3, -2.4], [-20, 2, 12], 24],
  ['Pier from the sand', [22, 1.7, 2], [36, 5.5, 60], 26],
  ['On the pier', [PIER_X - 1.5, DECK + 1.7, 0], [PIER_X + 1, DECK + 1.6, 90], 30],
  ['Pier cafe', [PIER_X + 6, DECK + 1.8, PIER_END - 6], [PIER_X, DECK + 2.2, PIER_END + 9], 26],
  ['Waterline', [-14, .9, shoreZ(-14) - 1], [22, .5, shoreZ(22) - 2], 30],
  ['Palm promenade', [-30, TERRACE + 1.8, WALL_Z - 3], [40, TERRACE + 5, WALL_Z - 6], 26],
  ['Headland', [-22, 2.2, 10], [-66, 10, 0], 24],
  ['Jetty', [-44, 2.2, 12], [-50, 1, 42], 26],
  ['Volleyball', [-31, 1.9, -5], [-37, 1.4, -22], 24],
  ['Snack shack', [3, 2.6, -18], [-2, 3, -31], 26],
  ['Fire rings', [77, 2.5, -5], [87, .6, -14], 24],
  ['Establishing aerial', [70, 48, 70], [0, 0, -10], 22],
];
const spots = {
  towerDeck12: [-24 + Math.sin(.15) * 2.4, -6 + Math.cos(.15) * 2.4, height(-24, -6) + 4], towerDeck13: [14, -4 + 2.4, height(14, -4) + 4], sandFront: [10, 0], waterline: [0, shoreZ(0) - 1.5], pierDeck: [PIER_X, 40],
  pierEnd: [PIER_X + 7, PIER_END + 15, DECK + 2], promenade: [0, WALL_Z - 4], snackCounter: [-2, -26.6], volleyball: [-30, -18], fireRing: [85, -12.5],
  jettyTip: [-49, 40], headlandTop: [-72, -10], carPark: [40, -71],
};
await writeStudio({kit, texDir, outDir: new URL('../../public/environments/beach/', import.meta.url), id: 'beach-environment-v1', name: 'Beach',
  lighting: 'Clear Day', cameras, spots, source: 'Generic Southern California beach (Santa Monica / Venice / Laguna / Huntington looks); no reference video',
  notes: 'Built for a 2 m R6. Sea level y=0; promenade terrace y=4.5; pier deck y=5.2. Spot y values are ground heights.',
  lights: [['Pier lamp glow', [PIER_X, DECK + 4, 30], '#ffd9a0', 30], ['Cafe interior', [PIER_X, DECK + 2.5, PIER_END + 11], '#ffe0b0', 25]]});
