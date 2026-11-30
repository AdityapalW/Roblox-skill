// Mountain environment: a Canadian Rockies hike (looks drawn from Moraine Lake / Lake Louise / Lake Agnes country,
// all generic). A turquoise glacial lake in a ring of limestone peaks, lakeside dock and jump cliff, switchback trail through spruce,
// a log tea house on an alpine meadow with a tarn and golden larches, a waterfall gorge with a suspension bridge,
// a scree climb past cairns to a snowy summit with a viewing deck. Fresh procedural geometry; no downloaded assets.
// Sizes are in metres for a 2 m R6. Lake surface is y = 0; +z points down-valley (south).
import * as T from 'three';
import {FontLoader} from 'three/addons/loaders/FontLoader.js';
import {TextGeometry} from 'three/addons/geometries/TextGeometry.js';
import {readFile} from 'node:fs/promises';
import {createKit, terrain, bake, writeStudio, ensureTextures, noise, rng, smooth, clamp} from '../outdoor-kit.mjs';
import {specs} from './textures.mjs';

const texDir = new URL('./materials/', import.meta.url);
await ensureTextures(texDir, specs);
const rnd = rng(19850604);
const kit = createKit('Mountain', specs, {'#c8332b': {double: true, rough: .45}, '#e07b2a': {double: true, rough: .45}, '#9fd0d8|water': {double: true}, '#1f2a33': {rough: .1, metal: .3}, '#c9ced3': {rough: .35, metal: .8}, '#2a2a2a': {rough: .5, metal: .4}});
const {scene, group, mesh, box, cyl, ball, beam, rock} = kit;
const font = new FontLoader().parse(JSON.parse(await readFile(new URL('../../node_modules/three/examples/fonts/droid/droid_sans_bold.typeface.json', import.meta.url), 'utf8')));
function text(g, str, size, x, y, z, key, ry = 0, depth = .04) {
  const geo = new TextGeometry(str, {font, size, depth, curveSegments: 3}); geo.computeBoundingBox();
  geo.translate(-(geo.boundingBox.max.x + geo.boundingBox.min.x) / 2, 0, 0);
  return mesh(g, geo, key, [x, y, z], [0, ry, 0]);
}
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- Landform ----------
const LAKE = {x: -30, z: 44, rx: 31, rz: 24};
const TARN = {x: 50, z: -62, rx: 10, rz: 7, y: 28.6};
const gorgeX = z => 58 + 4 * Math.sin(z / 15);
const FALL_Z = -47, FALL_TOP = 27.6, FALL_FOOT = 13;
const lakeE = (x, z) => Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
const tarnE = (x, z) => Math.hypot((x - TARN.x) / TARN.rx, (z - TARN.z) / TARN.rz);
const peakD = (x, z) => Math.hypot(x - 5, z + 15);
const gorgeMask = (x, z) => smooth(7, 2.5, Math.abs(x - gorgeX(z))) * smooth(-68, -58, z) * smooth(32, 18, z);
const gorgeFloor = z => z < FALL_Z ? FALL_TOP - .8 : 1 + (FALL_FOOT - 1) * smooth(26, FALL_Z, z);
function base(x, z) {
  let h = 2.6 + 22.4 * smooth(26, -28, z) + 5 * smooth(-34, -62, z);
  h += 20 * Math.exp(-(((x - 15) / 42) ** 2 + ((z + 100) / 28) ** 2)) + 13 * smooth(-66, -108, z) * Math.exp(-(((x - 15) / 90) ** 2));
  h += Math.min(26, Math.max(0, Math.abs(x - 5) - 72) * .45);
  h += (noise(x / 26, z / 26, {seed: 1}) - .5) * 7 * (1 - smooth(-30, -60, z) * smooth(-75, -62, z) * .7) + (noise(x / 8, z / 8, {seed: 2, oct: 4}) - .5) * 1.6;
  // Ring of jagged peaks: ridged noise, sharpened (the Valley of Ten Peaks look).
  const d = peakD(x, z), ridge = 1 - Math.abs(noise(x / 38, z / 38, {seed: 3, oct: 6}) * 2 - 1);
  h += smooth(98, 128, d) * 10 * noise(x / 18, z / 18, {seed: 5});                       // forested talus apron
  const gully = 1 - Math.abs(noise(x / 13, z / 13, {seed: 6, oct: 4}) * 2 - 1);
  h += smooth(122, 180, d) * (26 + ridge ** 2.2 * 84 + gully * 16 + (noise(x / 11, z / 11, {seed: 4}) - .5) * 14);
  // Craggy buttresses and ledges on the faces.
  h += smooth(118, 150, d) * ((1 - Math.abs(noise(x / 5.5, z / 5.5, {seed: 7, oct: 3}) * 2 - 1)) * 6 + Math.round(noise(x / 9, z / 9, {seed: 8}) * 6) * .8);
  // Glacial lake basin.
  const e = lakeE(x, z);
  if (e < 1.25) h = lerp(-.4 - 3.6 * (1 - Math.min(e, 1) ** 2), h, smooth(.86, 1.22, e));
  const te = tarnE(x, z);
  if (te < 1.4) h = lerp(TARN.y - .3 - 1.5 * (1 - Math.min(te, 1) ** 2), h, smooth(.9, 1.4, te));
  // Gorge with the waterfall step.
  const g = gorgeMask(x, z); if (g > 0) h = lerp(h, Math.min(h, gorgeFloor(z) + (1 - g) * 3), g);
  return h;
}
// Trails: the switchbacks from the lake to the meadow, the bridge spur and the summit climb.
const TRAILS = [
  [[-2, 27], [18, 21], [-2, 12], [24, 4], [2, -6], [26, -14], [6, -22], [22, -31], [12, -40], [30, -44], [49, -38]],
  [[12, -40], [-6, -40]],
  [[12, -40], [-4, -52], [20, -62], [0, -72], [22, -80], [6, -88], [16, -96]],
  [[66, -38], [67.5, -41]],
].map(line => line.map(([x, z]) => [x, z, base(x, z)]));
// Smooth the trail profile so it never steps.
for (const line of TRAILS) for (let pass = 0; pass < 2; pass++) for (let i = 1; i < line.length - 1; i++) line[i][2] = (line[i - 1][2] + line[i][2] * 2 + line[i + 1][2]) / 4;
function nearestTrail(x, z) {
  let best = {d: 1e9, y: 0};
  for (const line of TRAILS) for (let i = 1; i < line.length; i++) {
    const [ax, az, ay] = line[i - 1], [bx, bz, by] = line[i], dx = bx - ax, dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
    if (d < best.d) best = {d, y: lerp(ay, by, t)};
  }
  return best;
}
const PADS = [[-6, -44, 10], [16, -96, 6], [67.5, -38, 3.5], [-24, -36, 7], [-6, 27, 6], [49, -38, 3.5], [67, -42.5, 3.5]].map(([x, z, r]) => [x, z, r, base(x, z)]);
PADS[5][3] = PADS[2][3] = PADS[6][3] = Math.max(PADS[5][3], PADS[2][3]);   // both bridge ends and the falls deck level
function height(x, z) {
  let h = base(x, z);
  const t = nearestTrail(x, z); h = lerp(h, t.y, smooth(3.6, 1.7, t.d));
  for (const [px, pz, r, y] of PADS) h = lerp(h, y, smooth(r + 3, r, Math.hypot(x - px, z - pz)));
  return h;
}
const snowLine = (x, z) => 86 + (noise(x / 30, z / 30, {seed: 9}) - .5) * 26;
const slopeAt = (x, z) => {const dx = height(x + .8, z) - height(x - .8, z), dz = height(x, z + .8) - height(x, z - .8); return 1 - 1 / Math.hypot(dx / 1.6, dz / 1.6, 1);};
function baseColor(x, y, z, slope) {
  const n = noise(x / 7, z / 7, {seed: 21, oct: 3});
  if (slope > .55 || y > 44 || peakD(x, z) > 125) {
    // Rockies banding: alternating pale and buff limestone layers with darker shale.
    const band = Math.sin(y / 5.5 + noise(x / 40, z / 40, {seed: 23}) * 4), shale = smooth(.75, .95, band), buff = smooth(-.4, -.8, band);
    return [.88 + n * .08 - shale * .22 - buff * .04, .88 + n * .07 - shale * .22 - buff * .1, .86 + n * .06 - shale * .2 - buff * .2];
  }
  if (nearestTrail(x, z).d < 1.8) return [1, .96, .9];
  if (y > 22 && slope < .42) return [.6 + n * .12, .7 + n * .08, .46];
  return [.92 + n * .1, .9 + n * .08, .86];
}
// Snow blends in through vertex colour (no hard triangle edges): thicker on gentle ledges, absent on steep faces.
const snowAmount = (x, y, z, slope) => Math.max(smooth(snowLine(x, z) - 10, snowLine(x, z) + 6, y) * (1 - smooth(.55, .85, slope)),
  y > 40 && slope < .35 ? smooth(.6, .72, noise(x / 9, z / 9, {seed: 22})) : 0);
function groundColor(x, y, z, slope) {
  const c = baseColor(x, y, z, slope), sn = snowAmount(x, y, z, slope);
  return c.map((v, i) => v + ([1.05, 1.07, 1.12][i] - v) * sn);
}
const nearPad = (x, z) => PADS.some(([px, pz, r]) => Math.hypot(x - px, z - pz) < r * .7);
function groundSurface(x, y, z, slope) {
  if (y < -1.2) return null;
  if (snowAmount(x, y, z, slope) > .7) return 'snow';
  if (slope > .62) return 'limestone';
  if (peakD(x, z) > 125 || y > 44) return slope > .38 ? 'limestone' : 'scree';
  if (nearestTrail(x, z).d < 1.8 || nearPad(x, z)) return 'trail';
  if (lakeE(x, z) < 1.12 || tarnE(x, z) < 1.25 || gorgeMask(x, z) > .3) return 'scree';
  if (y > 22 && slope < .42) return 'meadow';
  if (y > 34) return 'scree';
  return 'forestfloor';
}
const NEAR = {x0: -95, x1: 105, z0: -125, z1: 80};
const land = group('Valley and slopes');
terrain(kit, land, {...NEAR, step: 1.25, height, color: groundColor, surface: groundSurface});
const inside = (x, z, m) => x > NEAR.x0 + m && x < NEAR.x1 - m && z > NEAR.z0 + m && z < NEAR.z1 - m;
const peaks = group('Peaks');
terrain(kit, peaks, {x0: -235, x1: 245, z0: -240, z1: 215, step: 3.75,
  height: (x, z) => base(x, z) - (inside(x, z, -6) ? .6 : 0), color: groundColor,
  surface: (x, y, z, slope) => inside(x, z, 5) ? null : groundSurface(x, y, z, slope)});

// ---------- Water ----------
const water = group('Lake and falls');
terrain(kit, water, {x0: LAKE.x - LAKE.rx * 1.2, x1: LAKE.x + LAKE.rx * 1.2, z0: LAKE.z - LAKE.rz * 1.2, z1: LAKE.z + LAKE.rz * 1.2, step: 2,
  height: () => 0, color: (x, y, z) => {const depth = clamp(-base(x, z) / 3.6); return [.36 - depth * .2, .78 - depth * .18, .78 - depth * .06];},
  surface: (x, y, z) => lakeE(x, z) > 1.2 || Math.min(base(x, z), base(x + 2, z), base(x, z + 2), base(x - 2, z), base(x, z - 2)) > .05 ? null : 'water'});
terrain(kit, water, {x0: TARN.x - 14, x1: TARN.x + 14, z0: TARN.z - 10, z1: TARN.z + 10, step: 1.5,
  height: () => TARN.y, color: (x, y, z) => {const depth = clamp((TARN.y - base(x, z)) / 1.8); return [.3 - depth * .12, .62 - depth * .1, .7];},
  surface: (x, y, z) => tarnE(x, z) > 1.3 ? null : 'water'});
// Stream down the gorge floor and the outflow from the tarn to the lip of the fall.
function strip(g, pts, width, key, lift = .12, uvScale = 1) {
  const pos = [], uv = [], idx = [];
  pts.forEach(([x, y, z], i) => {
    const [nx, , nz] = pts[Math.min(i + 1, pts.length - 1)], [px, , pz] = pts[Math.max(i - 1, 0)], dx = nx - px, dz = nz - pz, l = Math.hypot(dx, dz) || 1;
    for (const s of [-1, 1]) {pos.push(x - dz / l * width / 2 * s, y + lift, z + dx / l * width / 2 * s); uv.push(s < 0 ? 0 : 1, i * uvScale);}
    if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1);
  });
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  return mesh(g, geo, key);
}
{
  const stream = []; for (let z = FALL_Z + .6; z <= 30; z += 1.2) stream.push([gorgeX(z), Math.max(height(gorgeX(z), z), 0), z]);
  strip(water, stream, 3.2, '#5fa8b4|water', .18);
  strip(water, stream.filter((_, i) => i % 1 === 0), 2.2, 'cascade', .26, .25);
  const outflow = []; for (let t = 0; t <= 1; t += .05) {const x = lerp(TARN.x + TARN.rx * .9, gorgeX(FALL_Z - 1), t), z = lerp(TARN.z + 2, FALL_Z - 1, t); outflow.push([x, Math.max(height(x, z), TARN.y - 1.2), z]);}
  strip(water, outflow, 2.4, '#6db3bd|water', .15); strip(water, outflow, 1.6, 'cascade', .2, .3);
  // The falls: two curtains of white water and a plunge pool with spray.
  const gx = gorgeX(FALL_Z);
  for (const [w, off] of [[4.2, 0], [2.8, .35]]) {
    const pos = [], uv = [], idx = [], rows = 12;
    for (let r = 0; r <= rows; r++) {
      const t = r / rows, y = lerp(FALL_TOP, FALL_FOOT, t), z = FALL_Z + .4 + Math.sin(t * Math.PI * .5) * 1.6 + off;
      for (const s of [-1, 1]) {pos.push(gx + s * w / 2 * (1 + t * .25), y, z); uv.push(s < 0 ? 0 : 1, t * 3);}
      if (r) idx.push(2 * r - 2, 2 * r - 1, 2 * r, 2 * r, 2 * r - 1, 2 * r + 1);
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    mesh(water, geo, 'cascade');
    mesh(water, geo.clone(), '#9fd0d8|water').position.z -= .15;
  }
  cyl(water, 3.6, 3.6, .1, gx, FALL_FOOT + .05, FALL_Z + 3, '#8cc4cc|water', 20);
  for (let i = 0; i < 10; i++) ball(water, .5 + rnd() * .7, gx + (rnd() - .5) * 4, FALL_FOOT + .3 + rnd() * .5, FALL_Z + 2 + rnd() * 2, '#eef6f8', 1, [1, .5, 1]);
}

// Studio cameras (defined here so trees and boulders keep out of their way).
const H = (x, z) => height(x, z);
const cameras = [
  ['Lake and peaks', [-2, H(-2, 30) + 1.7, 30], [-40, 14, 56], 22],
  ['Lakeside dock', [-21, H(-21, 19) + 1.7, 19], [-14, .5, 28], 24],
  ['Trailhead', [-2, H(-2, 32) + 1.7, 32], [-6, H(-6, 25) + 1.8, 25], 26],
  ['Forest switchback', [16, H(16, 18) + 1.7, 18], [0, H(0, 10) + 1.8, 9], 26],
  ['Falls bridge', [45, PADS[5][3] + 1.6, -34], [60, PADS[2][3] + .5, -40], 24],
  ['On the bridge', [52, PADS[2][3] + 1.7, -38.2], [66, PADS[2][3] + 1.7, -38], 26],
  ['Waterfall', [gorgeX(-30), H(gorgeX(-30), -30) + 2, -30], [gorgeX(FALL_Z), 21, FALL_Z], 26],
  ['Viewpoint', [64.5, PADS[6][3] + 2.9, -43.6], [gorgeX(FALL_Z), 18, FALL_Z - .5], 24],
  ['Tea house', [-2, H(-2, -30) + 1.7, -30], [-6, H(-6, -46) + 3, -46], 24],
  ['Meadow larches', [8, H(8, -50) + 1.6, -50], [40, 30, -70], 24],
  ['Tarn', [35, H(35, -49) + 1.7, -49], [55, 29.5, -66], 24],
  ['Campsite', [-18, H(-18, -30) + 1.7, -30], [-25, H(-25, -36) + 1, -37], 24],
  ['Scree climb', [-1, H(-1, -71) + 1.7, -71], [16, H(16, -96) + 4, -96], 24],
  ['Summit', [12.5, H(12.5, -94) + 1.7, -94], [19.5, H(19.5, -98.5) + 1.6, -98.5], 24],
  ['Summit view', [15, H(15, -93) + 2.4, -93], [-20, 34, 20], 22],
  ['Establishing aerial', [80, 75, 70], [0, 15, -25], 22],
];

// A broad shelf projects over the eastern shore, with a walk-up from inland.
const cliff = group('Lake jump cliff');
const cliffSlices = [
  [33, [[-2,-1.5],[-4,2],[-3,4.1],[1,4.2],[8,2.1],[13,1.3]]],
  [36, [[-6,-2],[-7.7,1.8],[-7.6,5.6],[-1.5,5.6],[6,3.4],[14,1.1]]],
  [41, [[-6.2,-2],[-8.1,1.7],[-8,5.6],[-1.5,5.6],[6,3.4],[14,1.1]]],
  [45, [[-3,-1.5],[-5,1.4],[-5.1,4.2],[1.5,4.3],[7,2.4],[13,1.3]]],
  [48, [[0,-1],[0,1],[1,2.2],[3,2.6],[8,1.8],[12,1.1]]],
];
const cliffPositions = [];
const cliffUVs = [];
const cliffTriangles = [];
for (const [z, profile] of cliffSlices) {
  for (const [x,y] of profile) {
    cliffPositions.push(x,y,z);
    cliffUVs.push((x+y)/3,z/3);
  }
}
const profileSize = cliffSlices[0][1].length;
for (let row=1; row<cliffSlices.length; row++) {
  for (let col=1; col<profileSize; col++) {
    const a=(row-1)*profileSize+col-1, b=a+1, c=a+profileSize, d=c+1;
    cliffTriangles.push(a,c,b,b,c,d);
  }
}
const cliffGeometry = new T.BufferGeometry();
cliffGeometry.setAttribute('position',new T.Float32BufferAttribute(cliffPositions,3));
cliffGeometry.setAttribute('uv',new T.Float32BufferAttribute(cliffUVs,2));
cliffGeometry.setIndex(cliffTriangles);
cliffGeometry.computeVertexNormals();
mesh(cliff,cliffGeometry,'#d2d0c8|limestone');

// Close the exposed ends with tapered limestone cross-sections.
for (const [z, profile] of [cliffSlices[0],cliffSlices.at(-1)]) {
  const outline=new T.Shape();
  const front = z===cliffSlices[0][0];
  const localX = x => front ? -x : x;
  profile.forEach(([x,y],i)=>i===0?outline.moveTo(localX(x),y):outline.lineTo(localX(x),y));
  outline.lineTo(localX(profile.at(-1)[0]),-2);
  outline.lineTo(localX(profile[0][0]),-2);
  outline.closePath();
  const end=new T.ShapeGeometry(outline);
  const facing=front ? Math.PI : 0;
  mesh(cliff,end,'#c8c5bc|limestone',[0,0,z],[0,facing,0]);
}

// ---------- Trees ----------
const forest = group('Forest');
function conifer(g, x, z, s, kind = 'spruce') {
  const y = height(x, z), hgt = (kind === 'larch' ? 9 : 12) * s;
  cyl(g, .05 * s, .24 * s, hgt * .95, x, y + hgt * .45, z, '#ffffff|bark', 7);
  mesh(g, new T.ConeGeometry((kind === 'larch' ? 1.1 : 1.5) * s, hgt * .82, 8), kind === 'larch' ? '#ffffff|larchmass' : '#ffffff|needles', [x, y + 1 + hgt * .41, z], [0, rnd() * 6, 0]);
  const tiers = Math.round(9 + s * 3);
  for (let t = 0; t < tiers; t++) {
    const f = t / tiers, ty = y + 1.1 * s + f * hgt * .9, r = (kind === 'larch' ? 2.4 : 2.1) * s * (1 - f) ** .9 + .35 * s;
    const cards = kind === 'larch' ? 5 : 7;
    for (let c = 0; c < cards; c++) {
      const a = c / cards * 6.283 + t * 1.3 + rnd() * .5, card = new T.PlaneGeometry(r, r * .85);
      card.translate(r / 2, 0, 0); card.rotateX(-Math.PI / 2 + (rnd() - .5) * .9); card.rotateZ(-(.25 + rnd() * .3 + f * .2)); card.rotateY(a);
      mesh(g, card, kind, [x, ty, z]);
    }
  }
  if (kind === 'spruce') for (const [k, c] of [[0, .9]]) mesh(g, new T.ConeGeometry(.35 * s, 1.6 * s, 6), '#ffffff|needles', [x, y + hgt * 1.02 + k, z]).scale.setScalar(c);
}
const clear = (x, z) => cameras.every(([, [cx, , cz]]) => Math.hypot(x - cx, z - cz) > 6) && nearestTrail(x, z).d > 3.4 && lakeE(x, z) > 1.1 && tarnE(x, z) > 1.5 && gorgeMask(x, z) < .05 && PADS.every(([px, pz, r]) => Math.hypot(x - px, z - pz) > r + 2.5);
let spruces = 0, larches = 0;
for (let i = 0; i < 2600 && spruces < 230; i++) {
  const x = NEAR.x0 + 4 + rnd() * (NEAR.x1 - NEAR.x0 - 8), z = NEAR.z0 + 4 + rnd() * (NEAR.z1 - NEAR.z0 - 8), y = height(x, z);
  if (y < 1.2 || y > 27 || slopeAt(x, z) > .55 || !clear(x, z) || peakD(x, z) > 100) continue;
  if (y > 23 && rnd() > .25) continue;
  conifer(forest, x, z, .75 + rnd() * .55); spruces++;
}
for (let i = 0; i < 1500 && larches < 34; i++) {
  const x = -40 + rnd() * 110, z = -80 + rnd() * 50, y = height(x, z);
  if (y < 24 || y > 40 || slopeAt(x, z) > .45 || !clear(x, z)) continue;
  conifer(forest, x, z, .6 + rnd() * .45, 'larch'); larches++;
}
// Cheap distant forest on the lower peak slopes: plain cones.
for (let i = 0; i < 4000; i++) {
  const x = -220 + rnd() * 450, z = -225 + rnd() * 420, d = peakD(x, z);
  if (inside(x, z, 4) || d < 96 || d > 150) continue;
  const y = base(x, z); if (y < 1 || y > 52 || lakeE(x, z) < 1.2 || Math.hypot(base(x + 2, z) - base(x - 2, z), base(x, z + 2) - base(x, z - 2)) > 3.2) continue;
  const s = 1 + rnd() * .8; mesh(forest, new T.ConeGeometry(1.5 * s, 9 * s, 6), '#a3bca8|needles', [x, y + 4.2 * s, z]);
}
// Alpine grass and flower tufts on the meadow and along the trail edges.
for (let i = 0, n = 0; i < 5000 && n < 420; i++) {
  const x = -45 + rnd() * 120, z = -90 + rnd() * 70, y = height(x, z);
  if (y < 22 || y > 38 || slopeAt(x, z) > .4 || nearestTrail(x, z).d < 1.9 || tarnE(x, z) < 1.1) continue;
  for (let k = 0; k < 2; k++) mesh(forest, new T.PlaneGeometry(.9, .55), 'tuft', [x, y + .25, z], [0, k * 1.57 + rnd(), 0]);
  n++;
}

// ---------- Rocks ----------
const rocks = group('Boulders and cairns');
for (let i = 0, n = 0; i < 2000 && n < 90; i++) {
  const x = NEAR.x0 + rnd() * (NEAR.x1 - NEAR.x0), z = NEAR.z0 + rnd() * (NEAR.z1 - NEAR.z0), y = height(x, z);
  if (y < -.5 || nearestTrail(x, z).d < 2.6 || lakeE(x, z) < .95 || !PADS.every(([px, pz, r]) => Math.hypot(x - px, z - pz) > r + 1)) continue;
  if (slopeAt(x, z) > .45 || !cameras.every(([, [cx, , cz]]) => Math.hypot(x - cx, z - cz) > 5)) continue;
  const big = y > 30 || rnd() > .7; rock(rocks, (big ? 1 : .4) + rnd() * (big ? 2 : .8), x, y - .2, z, y > 30 ? '#e6e5e0|limestone' : '#d2d0c8|limestone', rnd, .7); n++;
}
// Lakeshore cobbles.
for (let i = 0; i < 50; i++) {const a = rnd() * 6.283, e = 1.0 + rnd() * .08, x = LAKE.x + Math.cos(a) * LAKE.rx * e, z = LAKE.z + Math.sin(a) * LAKE.rz * e; if (nearestTrail(x, z).d < 3) continue; rock(rocks, .3 + rnd() * .6, x, Math.max(height(x, z), -.2) - .05, z, '#bdb8ac|boulder', rnd, .55, 1);}
// Trail cairns up the scree and a big summit cairn.
function cairn(x, z, s = 1) {const y = height(x, z); let yy = y; for (let k = 0; k < 6; k++) {const r = (.5 - k * .06) * s; rock(rocks, r, x + (rnd() - .5) * .1, yy + r * .45, z, '#cfcdc6|boulder', rnd, .45, 1); yy += r * .8;}}
for (const line of [TRAILS[2]]) for (let i = 2; i < line.length; i++) {const [x, z] = line[i]; cairn(x + 2.6, z + .5, .9);}
{
  const [x, z] = [19.5, -98.5], y = height(x, z);
  for (let k = 0; k < 9; k++) {const r = 1.3 - k * .12; for (let j = 0; j < 5; j++) {const a = j * 1.26 + k; rock(rocks, r * .55, x + Math.cos(a) * r * .6, y + .3 + k * .42, z + Math.sin(a) * r * .6, '#d6d4cd|boulder', rnd, .55, 1);}}
}

// ---------- Built things ----------
const built = group('Trail structures');
const wood = '#b48a5e|planks', grey = '#8f8577|planks', dark = '#2a2a2a';
function signpost(x, z, arms, ry = 0) {
  const y = height(x, z), g = group('Trail sign', built); g.position.set(x, y, z); g.rotation.y = ry;
  box(g, .16, 2.4, .16, 0, 1.2, 0, grey);
  arms.forEach(([label, dir], i) => {
    const arm = group('Arm', g); arm.position.set(0, 2.05 - i * .36, 0); arm.rotation.y = dir;
    box(arm, 1.5, .28, .05, .8, 0, .1, '#6b4a2e|planks');
    const tip = new T.Shape(); tip.moveTo(0, -.14); tip.lineTo(.22, 0); tip.lineTo(0, .14); tip.closePath();
    mesh(arm, new T.ExtrudeGeometry(tip, {depth: .05, bevelEnabled: false}), '#6b4a2e|planks', [1.55, 0, .075]);
    text(arm, label, .12, .78, -.06, .13, '#f2e6c8', 0, .01);
  });
}
// Trailhead: map kiosk, sign, bear-proof bin, red viewing chairs and a canoe dock.
{
  const [x, z] = [-6, 27], y = height(x, z), g = group('Trailhead', built);
  for (const s of [-1, 1]) box(g, .25, 2.8, .25, x + s * 1.4, y + 1.4, z - 2, wood);
  mesh(g, new T.ConeGeometry(2.3, 1.1, 4, 1), '#4a6b4a', [x, y + 3.2, z - 2], [0, Math.PI / 4, 0]).scale.set(1, 1, .55);
  box(g, 2.5, 1.5, .1, x, y + 1.9, z - 2, '#efe6cf');           // trail map panel: placeholder for a ChatGPT-drawn map (docs/scenery-mountain.md)
  box(g, 2.7, .12, .2, x, y + 2.72, z - 2, wood);
  text(g, 'LAKESHORE TRAILHEAD', .16, x, y + 2.42, z - 1.93, '#4a3a2a', 0, .01);
  box(g, 1.1, 1.2, .8, x + 4, y + .6, z - 1.5, '#4e6b52'); box(g, 1.14, .1, .84, x + 4, y + 1.22, z - 1.5, '#3e5642');
  for (const dx of [-1.2, 1.2]) {
    const c = group('Red chair', g); c.position.set(x - 6 + dx * 1.4, height(x - 6 + dx * 1.4, z + 2), z + 2); c.rotation.y = Math.PI * .82; c.scale.setScalar(1.55);
    for (let i = 0; i < 4; i++) box(c, .12, .9, .05, -.25 + i * .17, .75, -.3, '#c8332b', [-.35, 0, 0]);
    box(c, .7, .05, .55, 0, .38, 0, '#c8332b', [.12, 0, 0]); for (const s of [-.38, .38]) {box(c, .07, .55, .6, s, .27, 0, '#c8332b'); box(c, .12, .04, .65, s, .58, 0, '#c8332b');}
  }
}
signpost(16, 22.5, [['TEA HOUSE 2.1 km', -.3], ['SUMMIT 3.4 km', .4], ['LAKESHORE', Math.PI]], 0);
signpost(14, -37.5, [['TEA HOUSE', Math.PI], ['SUMMIT', -2.2], ['FALLS BRIDGE', .2]], 0);
signpost(13, -93, [['SUMMIT 2748 m', 1.2], ['TEA HOUSE', 2.6]], 0);
// Lakeside dock and two upturned canoes stored ashore.
{
  const g = group('Lakeside dock', built), sx = -10, sz = 21, ang = Math.atan2(LAKE.x - sx, LAKE.z - sz);
  const dock = group('Dock', g); dock.position.set(sx, 0, sz); dock.rotation.y = ang;
  box(dock, 2.6, .18, 14, 0, .45, 7, wood); box(dock, 7, .18, 2.6, 0, .45, 14.5, wood);
  for (let k = 0; k <= 14; k += 2.3) for (const s of [-1.2, 1.2]) cyl(dock, .12, .12, 3, s, -.9, k, grey, 8);
  for (const s of [-3.3, 3.3]) cyl(dock, .12, .12, 3, s, -.9, 14.5, grey, 8);
  for (const [cx, cz] of [[-3.2, -3.4], [-5, -2.6]]) {
    const wx = sx + cx * Math.cos(ang) + cz * Math.sin(ang);
    const wz = sz - cx * Math.sin(ang) + cz * Math.cos(ang);
    const y = height(wx, wz) + .36;
    const hull = new T.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    hull.scale(.8, .42, 3.4);
    mesh(dock, hull, '#c8332b', [cx, y, cz], [0, .1, 0]);
    box(dock, 1.5, .04, .1, cx, y - .02, cz, '#d8c6a0', [0, .1, 0]);
  }
  for (let i = 0; i < 4; i++) beam(dock, [2.8, .55, 14 + i * .2], [2.4, 2.1, 13.9 + i * .2], .025, '#e8d6a8', 4);
}
// Log jam at the lake outlet.
for (let i = 0; i < 16; i++) {const x = LAKE.x - 10 + rnd() * 20, z = LAKE.z + LAKE.rz - 1 + rnd() * 3, a = rnd() * 3, l = 5 + rnd() * 5; beam(built, [x - Math.cos(a) * l / 2, .15 + i * .06, z - Math.sin(a) * l / 2], [x + Math.cos(a) * l / 2, .2 + i * .06, z + Math.sin(a) * l / 2], .22 + rnd() * .1, '#a8a092|planks', 7);}
// Fallen logs and stumps in the forest.
for (let i = 0, n = 0; i < 400 && n < 22; i++) {
  const x = -60 + rnd() * 140, z = -25 + rnd() * 50, y = height(x, z);
  if (y < 2 || y > 24 || !clear(x, z)) continue;
  const a = rnd() * 3, l = 4 + rnd() * 5; beam(built, [x, y + .25, z], [x + Math.cos(a) * l, height(x + Math.cos(a) * l, z + Math.sin(a) * l) + .25, z + Math.sin(a) * l], .25, '#7a6a58|planks', 7);
  cyl(built, .3, .36, .5, x - 1, height(x - 1, z - 1) + .2, z - 1, '#8a7860|planks', 8); n++;
}
// Timber waterbars and log edging on the steep switchbacks.
for (const line of [TRAILS[0], TRAILS[2]]) for (let i = 1; i < line.length; i++) {
  const [ax, az, ay] = line[i - 1], [bx, bz, by] = line[i], len = Math.hypot(bx - ax, bz - az), grade = Math.abs(by - ay) / len;
  if (grade < .12) continue;
  for (let s = 3; s < len - 2; s += 3.5) {const t = s / len, x = lerp(ax, bx, t), z = lerp(az, bz, t), y = height(x, z), dx = (bx - ax) / len, dz = (bz - az) / len; beam(built, [x - dz * 1.5, y + .06, z + dx * 1.5], [x + dz * 1.5, y + .06, z - dx * 1.5], .1, '#7a6a58|planks', 6);}
}
// Suspension bridge across the gorge below the falls.
{
  const g = group('Suspension bridge', built), z = -38, xa = 51, xb = 64.5, yd = PADS[2][3] + .1, span = xb - xa;
  for (const x of [xa, xb]) {
    for (const s of [-1.5, 1.5]) box(g, .3, 3.6, .3, x, yd + 1.7, z + s, wood);
    box(g, .3, .3, 3.3, x, yd + 3.45, z, wood);
    for (const s of [-1.5, 1.5]) beam(g, [x, yd + 3.4, z + s], [x + (x === xa ? -3.2 : 3.2), height(x + (x === xa ? -3.2 : 3.2), z + s) + .2, z + s], .03, dark, 4);
    for (const s of [-1.5, 1.5]) box(g, .9, .6, .9, x + (x === xa ? -3.3 : 3.3), height(x + (x === xa ? -3.3 : 3.3), z + s) + .1, z + s, '#bab4a8|masonry');
  }
  const sag = t => Math.sin(t * Math.PI), N = 18;
  for (const s of [-1.3, 1.3]) {
    for (let i = 0; i < N; i++) {
      const t0 = i / N, t1 = (i + 1) / N;
      beam(g, [xa + span * t0, yd + 3.4 - sag(t0) * 2.3, z + s * 1.15], [xa + span * t1, yd + 3.4 - sag(t1) * 2.3, z + s * 1.15], .035, dark, 4);
      beam(g, [xa + span * t0, yd + 1.05 - sag(t0) * .55, z + s], [xa + span * t1, yd + 1.05 - sag(t1) * .55, z + s], .025, dark, 4);
      beam(g, [xa + span * t0, yd + .55 - sag(t0) * .55, z + s], [xa + span * t1, yd + .55 - sag(t1) * .55, z + s], .02, dark, 4);
    }
    for (let i = 1; i < N; i++) {const t = i / N; beam(g, [xa + span * t, yd + 3.4 - sag(t) * 2.3, z + s * 1.15], [xa + span * t, yd - sag(t) * .55, z + s], .012, dark, 3);}
  }
  for (let i = 0; i <= 42; i++) {const t = i / 42; box(g, .26, .06, 2.7, xa + span * t, yd - sag(t) * .55, z, i % 7 === 3 ? '#9c7a54|planks' : wood);}
  for (const s of [-.9, .9]) for (let i = 0; i < N; i++) {const t0 = i / N, t1 = (i + 1) / N; beam(g, [xa + span * t0, yd - .06 - sag(t0) * .55, z + s], [xa + span * t1, yd - .06 - sag(t1) * .55, z + s], .07, dark, 4);}
}
// Viewing deck beyond the bridge, over the valley.
function deck(gname, x, z, ry, w = 6, d = 4) {
  const y = height(x, z), g = group(gname, built); g.position.set(x, y, z); g.rotation.y = ry;
  box(g, w, .2, d, 0, .5, d / 2 - .5, wood);
  for (const sx of [-w / 2 + .15, w / 2 - .15]) for (const sz of [-.4, d - .65]) box(g, .2, 2.4, .2, sx, -.5, sz, wood);
  for (const [ax, az, bx, bz] of [[-w / 2 + .1, d - .6, w / 2 - .1, d - .6], [-w / 2 + .1, 0, -w / 2 + .1, d - .6], [w / 2 - .1, 0, w / 2 - .1, d - .6]]) {
    const n = Math.round(Math.hypot(bx - ax, bz - az) / 1.2);
    for (let i = 0; i <= n; i++) box(g, .12, 1.1, .12, lerp(ax, bx, i / n), 1.1, lerp(az, bz, i / n), wood);
    beam(g, [ax, 1.65, az], [bx, 1.65, bz], .06, wood, 5); for (const yy of [1.25, .9]) beam(g, [ax, yy, az], [bx, yy, bz], .02, '#c9ced3', 4);
  }
  // Coin binoculars on a post.
  const bx = w / 2 - .9;
  cyl(g, .07, .1, 1.3, bx, 1.15, d - 1.2, '#3f6b55', 8); box(g, .34, .2, .4, bx, 1.9, d - 1.2, '#3f6b55');
  for (const s of [-.09, .09]) cyl(g, .06, .07, .25, bx + s, 1.95, d - .95, '#3f6b55', 8, [Math.PI / 2, 0, 0]);
  return g;
}
deck('Falls viewpoint', 66.4, -42.6, Math.atan2(gorgeX(FALL_Z) - 66.4, FALL_Z + 42.6));
deck('Summit deck', 14.5, -94.2, Math.PI * .95, 5.5, 3.6);
// Summit marker post and survey disc.
{const [x, z] = [17, -97], y = height(x, z); box(built, .2, 1.6, .2, x, y + .8, z, wood); box(built, .9, .55, .06, x, y + 1.45, z + .13, '#6b4a2e|planks'); text(built, 'SUMMIT', .12, x, y + 1.5, z + .17, '#f2e6c8', 0, .01); text(built, '2748 m', .12, x, y + 1.3, z + .17, '#f2e6c8', 0, .01); cyl(built, .18, .18, .04, x - 1.4, y + .03, z + .6, '#b8925a', 14);}
// Alpine tea house: log walls on a fieldstone base, green standing-seam roof, porch facing the lake.
{
  const g = group('Tea house', built), [x, z] = [-6, -46], y = height(x, z), W = 10, D = 7.5;
  box(g, W + .6, 1.2, D + .6, x, y + .3, z, '#c4beb2|masonry');
  for (let i = 0; i < 12; i++) {
    const yy = y + 1.1 + i * .34 + (i % 2) * .17;
    for (const s of [-1, 1]) {cyl(g, .19, .19, W + .9, x, yy, z + s * D / 2, '#c89a64|planks', 8, [0, 0, Math.PI / 2]); cyl(g, .19, .19, D + .9, x + s * W / 2, yy + .17, z, '#c89a64|planks', 8, [Math.PI / 2, 0, 0]);}
  }
  const top = y + 1.1 + 12 * .34;
  // Gable end faces the lake (+z), the way alpine huts present their front.
  for (const s of [-1, 1]) {const tri = new T.Shape(); tri.moveTo(-W / 2 - .2, 0); tri.lineTo(W / 2 + .2, 0); tri.lineTo(0, 4.2); tri.closePath(); mesh(g, new T.ShapeGeometry(tri), '#c89a64|planks', [x, top, z + s * (D / 2 + .05)], [0, s > 0 ? 0 : Math.PI, 0]);}
  const ang = Math.atan2(4.2, W / 2 + .2), slope = Math.hypot(W / 2 + 1, 4.4);
  for (const s of [-1, 1]) box(g, slope, .16, D + 1.8, x + s * (W / 4 + .25), top + 2.1, z, '#6f9270|roofmetal', [0, 0, -s * ang]);
  box(g, .3, .3, D + 1.9, x, top + 4.25, z, '#56725a|roofmetal');
  box(g, 1.1, 6.5, 1.1, x + W / 2 - 2.2, top + 1.9, z - 1.2, '#b8b2a6|masonry');
  box(g, 1.1, 5.5, 1.1, x + W / 2 - 1.4, top + 1.4, z - 1.2, '#b8b2a6|masonry');
  // Windows, door, porch with railing, steps, sign.
  for (const dx of [-3.2, 3.2]) {box(g, 1.6, 1.3, .12, x + dx, y + 2.9, z + D / 2 + .15, '#1f2a33'); for (const w of [[1.8, .12, 0, .7], [1.8, .12, 0, -.7], [.12, 1.4, .85, 0], [.12, 1.4, -.85, 0], [.08, 1.3, 0, 0]]) box(g, w[0], w[1], .08, x + dx + w[2], y + 2.9 + w[3], z + D / 2 + .22, '#efe9de');}
  box(g, 1.8, 2.8, .12, x, y + 2.45, z + D / 2 + .15, '#7a3b2a|planks');
  box(g, W + 1, .2, 3.4, x, y + .95, z + D / 2 + 1.9, wood);
  for (let i = 0; i <= 8; i++) box(g, .12, 1, .12, x - W / 2 - .3 + i * (W + .6) / 8, y + 1.55, z + D / 2 + 3.5, wood);
  beam(g, [x - W / 2 - .3, y + 2.05, z + D / 2 + 3.5], [x + W / 2 + .3, y + 2.05, z + D / 2 + 3.5], .06, wood, 5);
  for (let i = 0; i < 3; i++) box(g, 2, .18, .4, x, y + .85 - i * .3, z + D / 2 + 3.8 + i * .4, wood);
  for (const dx of [-W / 2, W / 2]) box(g, .22, 2.6, .22, x + dx, y + 2.2, z + D / 2 + 3.4, wood);
  box(g, W + 1.4, .16, 3.8, x, y + 3.62, z + D / 2 + 1.9, '#6f9270|roofmetal', [-.18, 0, 0]);
  box(g, W + 1.3, .06, 3.7, x, y + 3.49, z + D / 2 + 1.9, '#c89a64|planks', [-.18, 0, 0]);
  box(g, 4.2, .6, .1, x, y + 4.05, z + D / 2 + .2, '#6b4a2e|planks'); text(g, 'ALPINE TEA HOUSE', .26, x, y + 3.92, z + D / 2 + .26, '#f2e6c8', 0, .02);
  // Picnic tables on the meadow and the outhouse.
  for (const [dx, dz] of [[-8, 7], [7, 7], [0, 11]]) {
    const px = x + dx, pz = z + dz, py = height(px, pz), p = group('Picnic table', g); p.position.set(px, py, pz); p.rotation.y = rnd() * .5;
    box(p, 2, .07, .8, 0, .76, 0, wood); for (const s of [-1, 1]) {box(p, 2, .06, .28, 0, .45, s * .62, wood); for (const e of [-.8, .8]) beam(p, [e, 0, s * .7], [e, .74, s * .05], .045, wood, 4);}
  }
  const ox = x - 9, oz = z - 6, oy = height(ox, oz);
  box(g, 2.1, 2.9, 2.1, ox, oy + 1.45, oz, '#c89a64|planks'); box(g, 2.6, .12, 2.6, ox, oy + 3, oz, '#5b7d5b|roofmetal', [0, 0, .15]); box(g, 1.7, 2.5, .06, ox, oy + 1.3, oz + 1.06, '#7a3b2a|planks');
}
// Backcountry campsite at the meadow edge: dome tent, A-frame tent, fire ring, log benches, bear locker.
{
  const g = group('Campsite', built), [x, z] = [-24, -36], y = height(x, z);
  const dome = new T.SphereGeometry(1.25, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale(1.9, 1.45, 1.6); mesh(g, dome, '#e07b2a|canvas', [x - 3.5, y, z - 2.6]);
  box(g, 1.3, 1.4, .05, x - 3.5, y + .7, z - .62, '#7a3d16');
  for (const s of [-1, 1]) box(g, 2.9, .05, 3.6, x + 3.8 + s * 1.0, y + 1.18, z - 2.8, '#3f7a5a|canvas', [0, 0, s * .95]);
  for (const zz of [-4.6, -1.0]) beam(g, [x + 3.8, y, zz + z], [x + 3.8, y + 2.35, zz + z], .03, '#c9ced3', 4);
  for (let k = 0; k < 9; k++) {const a = k / 9 * 6.283; rock(g, .22, x + Math.cos(a) * .8, y + .05, z + 2 + Math.sin(a) * .8, '#9a958a|boulder', rnd, .6, 1);}
  cyl(g, .6, .6, .04, x, y + .02, z + 2, '#2a2420', 14);
  for (let k = 0; k < 3; k++) {const a = k * 2.1; beam(g, [x + Math.cos(a) * .5, y + .1, z + 2 + Math.sin(a) * .5], [x - Math.cos(a) * .2, y + .35, z + 2 - Math.sin(a) * .2], .06, '#5a4636|planks', 5);}
  for (const [dx, dz, a] of [[-2.4, 2, Math.PI / 2], [2.4, 2.4, Math.PI / 2], [0, 4.6, 0]]) {const l = 2.4, c = Math.cos(a), s = Math.sin(a); beam(g, [x + dx - s * l / 2, y + .25, z + dz - c * l / 2], [x + dx + s * l / 2, y + .25, z + dz + c * l / 2], .22, '#8a7860|planks', 8);}
  box(g, 1.2, 1, .8, x + 5.5, y + .5, z + 3, '#6f7a74', [0, .4, 0]);
  const pack = (px, pz, c) => {box(g, .4, .62, .26, px, y + .31, pz, c); box(g, .36, .18, .2, px, y + .7, pz, c); box(g, .3, .25, .08, px, y + .3, pz + .16, '#2a2a2a');};
  pack(x - 1, z + .4, '#2f5d8a'); pack(x + 1.1, z + .2, '#c8332b');
}

// Boardwalk over the wet meadow to the tarn, with a bench facing the water.
{
  const g = group('Tarn boardwalk', built), [ax, az] = [31, -45.5], [bx, bz] = [41.5, -56.5], len = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bx - ax, bz - az);
  for (let s = 0; s < len; s += .3) {
    const x = lerp(ax, bx, s / len), z = lerp(az, bz, s / len), y = Math.max(height(x, z), height(ax, az) - .2) + .35;
    const p = box(g, 2.3, .07, .26, x, y, z, '#a88a64|planks'); p.rotation.y = ang;
    if (Math.round(s / .3) % 8 === 0) for (const side of [-1, 1]) cyl(g, .07, .07, 1, x + Math.cos(ang) * side * 1.05, y - .5, z - Math.sin(ang) * side * 1.05, '#7a6a58|planks', 6);
  }
  const ex = bx + Math.sin(ang) * .8, ez = bz + Math.cos(ang) * .8, ey = height(bx, bz) + .35, b = group('Bench', g);
  b.position.set(ex, ey, ez); b.rotation.y = ang + Math.PI;
  for (let i = 0; i < 3; i++) box(b, 1.8, .06, .13, 0, .48, -.15 + i * .15, '#a88a64|planks');
  for (let i = 0; i < 2; i++) box(b, 1.8, .12, .05, 0, .72 + i * .16, -.28, '#a88a64|planks');
  for (const x of [-.75, .75]) {box(b, .1, .48, .5, x, .24, 0, '#7a6a58|planks'); box(b, .08, .55, .08, x, .7, -.3, '#7a6a58|planks');}
}

cameras.push(['Lake jump cliff', [-18, 6.8, 51], [-5, 2.7, 39], 29]);
bake(kit);

const landing = new T.Raycaster(new T.Vector3(-12, 10, 39), new T.Vector3(0, -1, 0));
const landingSurface = landing.intersectObject(scene, true)[0];
if (!landingSurface || !/water/.test(landingSurface.object.material.name)) {
  throw new Error('The lake jump must lead into open water.');
}

// ---------- Studio project ----------
const spots = {
  trailhead: [-6, 29], jumpLedge: [-6.3, 39], dockEnd: [-18.5, 30.8, 3], switchback: [16, 21], bridgeWest: [49, -38], bridgeMiddle: [57.7, -38], viewpoint: [67.8, -41.6],
  teaHousePorch: [-6, -40.4, height(-6, -46) + 3], meadow: [10, -52], tarnBoardwalk: [36, -51, 32], campsite: [-21.5, -33.2], scree: [8, -76], summit: [16, -96],
};
await writeStudio({kit, texDir, outDir: new URL('../../public/environments/mountain/', import.meta.url), id: 'mountain-environment-v1', name: 'Mountain',
  lighting: 'Mountain Day', cameras, spots, source: 'Generic Canadian Rockies hike (Moraine Lake / Lake Louise / Lake Agnes looks); no reference video',
  notes: `Built for a 2 m R6. Lake surface y=0; trees: ${spruces} spruce, ${larches} larch. Bridge deck between bridgeWest and the viewpoint; spot y values are ground heights.`});
