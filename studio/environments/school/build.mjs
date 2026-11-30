// School environment (user reference: https://www.youtube.com/shorts/hIdqR8glJJ8).
// Fresh procedural geometry: a night hallway of blue lockers, a classroom, a security room and a brick exterior.
// Sizes are written for a 2 m character (the studio's model import height). Change CH and the whole set rescales.
import * as T from 'three';
import {mergeGeometries, mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {FontLoader} from 'three/addons/loaders/FontLoader.js';
import {TextGeometry} from 'three/addons/geometries/TextGeometry.js';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {addFacilities} from './facilities.mjs';
import {textures, projectUV, embedTextures} from './textures.mjs';

const CH = Number(process.env.SCHOOL_CH ?? 2), k = CH / 2;
const SIGN = 'MAPLE GROVE SCHOOL';
class Reader {readAsDataURL(blob) {blob.arrayBuffer().then(b => {this.result = `data:${blob.type || 'application/octet-stream'};base64,${Buffer.from(b).toString('base64')}`; this.onloadend?.();});}}
globalThis.FileReader = Reader;
let seed = 4127; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

// Materials are named by role; textures.mjs looks them up by name.
const mats = new Map();
function mat(name, color, o = {}) {
  if (!mats.has(name)) mats.set(name, new T.MeshStandardMaterial({name, color, roughness: o.rough ?? .85, metalness: o.metal ?? 0,
    emissive: o.glow ?? '#000000', emissiveIntensity: o.glow ? 1 : 0, transparent: o.opacity !== undefined, opacity: o.opacity ?? 1}));
  return mats.get(name);
}
const M = {
  checker: mat('checker', '#ffffff', {rough: .46}), ceiling: mat('ceiling', '#ffffff', {rough: .92}),
  wall: mat('wall', '#c8c4dc'), dado: mat('dado', '#2c8a9a', {rough: .6}),
  locker: mat('locker', '#3f86cf', {rough: .42, metal: .35}), lockerRed: mat('lockerRed', '#c33a33', {rough: .42, metal: .35}),
  lockerIn: mat('lockerIn', '#22407e', {rough: .6, metal: .2}), slot: mat('slot', '#121a2c', {rough: .7}),
  chrome: mat('chrome', '#c9ced8', {rough: .3, metal: .8}), alu: mat('alu', '#a3acbb', {rough: .35, metal: .7}),
  panel: mat('panel', '#ffffff', {glow: '#eef3ff', rough: .5}), exit: mat('exit', '#2ecf63', {glow: '#2ecf63'}),
  glass: mat('glass', '#b8d4f2', {rough: .05, opacity: .2}), nightGlass: mat('nightGlass', '#203253', {rough: .12, metal: .3}),
  brick: mat('brick', '#ffffff', {rough: .9}), trim: mat('trim', '#ece8df'), roof: mat('roof', '#5f5d5c'),
  wood: mat('wood', '#ffffff', {rough: .55}), desk: mat('desk', '#c08f57', {rough: .6}), steel: mat('steel', '#5a6170', {rough: .5, metal: .5}),
  board: mat('board', '#2c5a45', {rough: .8}), vinyl: mat('vinyl', '#717785', {rough: .5}), black: mat('black', '#1d2027', {rough: .5}),
  screen: mat('screen', '#2b4a78', {glow: '#3c6aa8', rough: .2}), red: mat('red', '#cf342b', {rough: .4, metal: .3}),
  concrete: mat('concrete', '#a6a299', {rough: .95}), grass: mat('grass', '#3b6a37', {rough: 1}), mat: mat('doormat', '#2b2e35', {rough: 1}),
  bark: mat('bark', '#6a4a31'), leaf: mat('leaf', '#3f6e36'), leaf2: mat('leaf2', '#4f7f40'), lamp: mat('lamp', '#ffd99a', {glow: '#ffcf86'}),
  signText: mat('signText', '#1f2e50', {rough: .5}), white: mat('white', '#f4f4f2'), invisible: new T.MeshBasicMaterial({name: 'invisible', transparent: true, opacity: 0}),
};

function group(name, parent) {const g = new T.Group(); g.name = name; parent.add(g); return g;}
function mesh(g, geo, m, p = [0, 0, 0], r = [0, 0, 0]) {const o = new T.Mesh(geo, m); o.position.set(...p); o.rotation.set(...r); g.add(o); return o;}
const box = (g, w, h, d, x, y, z, m, ry = 0) => mesh(g, new T.BoxGeometry(w, h, d), m, [x, y, z], [0, ry, 0]);
const cyl = (g, r, h, x, y, z, m, n = 16, rot = [0, 0, 0]) => mesh(g, new T.CylinderGeometry(r, r, h, n), m, [x, y, z], rot);

// A wall running along x (in the plane z=c) or along z (plane x=c), from a to b and y0 to y1, with [from,to,bottom,top] openings.
function wall(g, along, c, a, b, y0, y1, thick, m, holes = []) {
  const cuts = [...new Set([Math.min(a, b), Math.max(a, b), ...holes.flatMap(h => [h[0], h[1]])])].sort((p, q) => p - q);
  const piece = (s, e, lo, hi) => {
    if (hi - lo < .001) return;
    const mid = (s + e) / 2, len = e - s, y = (lo + hi) / 2;
    if (along === 'x') box(g, len, hi - lo, thick, mid, y, c, m); else box(g, thick, hi - lo, len, c, y, mid, m);
  };
  for (let i = 0; i < cuts.length - 1; i++) {
    const s = cuts[i], e = cuts[i + 1], hole = holes.find(h => s >= h[0] - 1e-6 && e <= h[1] + 1e-6);
    if (!hole) piece(s, e, y0, y1); else {piece(s, e, y0, Math.max(y0, hole[2])); piece(s, e, Math.min(y1, hole[3]), y1);}
  }
}

// A window facing local +z: four frame bars, a cross mullion, glass and a sill. ry turns it onto other façades.
function windowUnit(g, x, y0, z, ry, glass, w = 2.4, h = 2.2) {
  const u = group('Window', g); u.position.set(x, y0, z); u.rotation.y = ry;
  for (const side of [-1, 1]) box(u, .14, h, .14, side * (w / 2 - .07), h / 2, 0, M.trim);
  for (const yy of [.07, h - .07]) box(u, w, .14, .14, 0, yy, 0, M.trim);
  box(u, .07, h - .2, .08, 0, h / 2, .02, M.trim); box(u, w - .2, .07, .08, 0, h * .55, .02, M.trim);
  box(u, w - .2, h - .2, .03, 0, h / 2, -.02, glass);
  box(u, w + .2, .1, .3, 0, -.03, .1, M.trim);
}

const scene = new T.Scene(); scene.name = 'School';
const hall = group('Hallway', scene), entrance = group('Front entrance', scene), classroom = group('Classroom', scene);
const security = group('Security room', scene), exterior = group('Exterior', scene), grounds = group('Grounds', scene);

// ---- Hallway: 7.2 m wall to wall (5.6 m between locker fronts), 40 m long, 4.2 m ceiling.
const W = 3.6, L = 40, H = 4.2, LD = .8, LW = 1.7, LH = 2.4;
const lobbyOpening = [-5.8, -.55, 0, 3.45];
const wingOpening = [-36.7, -32.3, 0, 3.45];
const classDoor = [-16.1, -13.9], securityDoor = [-25.1, -22.9];
box(hall, 2 * W, .1, L, 0, -.05, -L / 2, M.checker);
box(hall, 2 * W, .1, L, 0, H + .05, -L / 2, M.ceiling);
wall(hall, 'z', -W - .1, 0, -L, 0, H, .2, M.wall, [[...classDoor, 0, 3], lobbyOpening, wingOpening]);
wall(hall, 'z', W + .1, 0, -L, 0, H, .2, M.wall, [[...securityDoor, 0, 3], lobbyOpening]);
for (const side of [-1, 1]) {
  const door = side < 0 ? classDoor : securityDoor;
  wall(hall, 'z', side * (W - .015), 0, -L, 0, 1.1, .03, M.dado, [[...door, 0, 3], lobbyOpening, ...(side < 0 ? [wingOpening] : [])]);
  wall(hall, 'z', side * (W - .015), 0, -L, 2.42, 2.66, .03, M.dado, [[...door, 0, 3], lobbyOpening, ...(side < 0 ? [wingOpening] : [])]);
  for (const z of door) box(hall, .3, 3.1, .14, side * W, 1.55, z, M.trim);
  box(hall, .3, .14, door[1] - door[0] + .14, side * W, 3.05, (door[0] + door[1]) / 2, M.trim);
}
wall(hall, 'x', -.35, -W, W, 0, H, .1, M.wall, [[-2.8, 2.8, 0, 3.2]]);
wall(hall, 'x', -L + .05, -W, W, 0, H, .1, M.wall, [[-2, 2, 0, 3.25]]);

// Lockers: blue, a few red, each one character wide and 1.2x character height so a kid fits inside.
const lockers = [];
function locker(side, zc, m, hollow = false) {
  const front = side * (W - LD), xc = side * (W - LD / 2), out = -side;
  if (hollow) {
    box(hall, .04, LH, LW, side * (W - .02), LH / 2, zc, M.lockerIn);
    for (const s of [-1, 1]) box(hall, LD, LH, .04, xc, LH / 2, zc + s * (LW / 2 - .02), m);
    for (const y of [.02, LH - .02]) box(hall, LD, .04, LW, xc, y, zc, m);
    box(hall, LD - .06, .03, LW - .08, xc, 2.18, zc, M.lockerIn);
    box(hall, .05, .05, .2, side * (W - .1), 1.95, zc, M.chrome);
  } else {
    // Each bay is three real-width doors (0.57 m) with their own vents, handle and number plate;
    // only the hero locker stays one wide door so a character fits inside.
    box(hall, LD, LH, LW - .04, xc, LH / 2, zc, m);
    for (let k = -1; k <= 1; k++) {
      const dz = zc + k * LW / 3, n = 100 + lockers.length * 3 + k + 1;
      for (let i = 0; i < 3; i++) box(hall, .012, .022, LW / 3 * .55, front + out * .035, LH - .3 - i * .09, dz, M.slot);
      for (let i = 0; i < 3; i++) box(hall, .012, .022, LW / 3 * .55, front + out * .035, .35 + i * .09, dz, M.slot);
      box(hall, .03, .16, .045, front + out * .025, 1.22, dz + side * (LW / 6 - .1), M.chrome);
      box(hall, .016, .05, .11, front + out * .033, LH - .12, dz, M.chrome);
      if (k < 1) box(hall, .014, LH - .1, .016, front + out * .02, LH / 2, dz + LW / 6, M.slot);
      if ((n * 7) % 11 === 0) box(hall, .05, .09, .07, front + out * .05, 1.05, dz + side * (LW / 6 - .1), M.steel);
    }
  }
  box(hall, .012, LH, .023, front + out * .005, LH / 2, zc + LW / 2, M.slot);
  if (!hollow) for (let k = -1; k <= 1; k++) box(hall, .028, LH - .14, LW / 3 - .06, front + out * .014, LH / 2, zc + k * LW / 3, m);
  box(hall, LD + .02, .06, LW, xc, LH + .03, zc, M.slot);
  lockers.push({side, z: zc, hollow});
}
const runs = {
  [-1]: [[-6, classDoor[1] - .1], [classDoor[0] - .1, -32.2], [-36.8, -39]],
  [1]: [[-6, securityDoor[1] - .1], [securityDoor[0] - .1, -39]],
};
const hero = {side: 1, z: -6 - LW * 1.5};
for (const side of [-1, 1]) for (const [start, end] of runs[side]) {
  for (let i = 0; i < Math.floor((start - end) / LW); i++) {
    const z = start - LW * (i + .5);
    const isHero = side === hero.side && Math.abs(z - hero.z) < .01, red = rnd() < .06;
    locker(side, z, red && !isHero ? M.lockerRed : M.locker, isHero);
  }
}

// Ceiling light panels, CCTV domes, alarm bell, exit sign, bin and extinguisher.
for (let z = -3.5; z > -L + 2; z -= 4) {box(hall, 1.42, .03, 1.42, 0, H - .015, z, M.alu); box(hall, 1.3, .03, 1.3, 0, H - .04, z, M.panel);}
for (const [x, z] of [[W - .5, -6], [-(W - .5), -21], [W - .5, -33]]) {
  cyl(hall, .2, .04, x, H - .02, z, M.white);
  mesh(hall, new T.SphereGeometry(.16, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.black, [x, H - .04, z], [Math.PI, 0, 0]);
}
cyl(hall, .22, .1, W - .06, 3.25, -18, M.red, 20, [0, 0, Math.PI / 2]);
mesh(hall, new T.SphereGeometry(.09, 10, 6), M.chrome, [W - .14, 3.25, -18]);
box(hall, .9, .3, .12, 0, 3.62, -.46, M.exit);
cyl(hall, .3, .8, -2.35, .4, -17, M.steel, 14);
cyl(hall, .12, .55, W - .14, 1.05, -1.8, M.red, 12);
box(hall, .1, .05, .25, W - .05, 1.38, -1.8, M.black);

// ---- Front entrance: glass side lights, transom and frames. The two door leaves are separate props.
for (const x of [-2.8, -1.6, 1.6, 2.8]) box(entrance, .12, 3.2, .3, x, 1.6, -.15, M.alu);
box(entrance, 5.72, .12, .3, 0, 2.84, -.15, M.alu); box(entrance, 5.72, .12, .3, 0, 3.16, -.15, M.alu);
for (const x of [-2.2, 2.2]) box(entrance, 1.08, 2.78, .03, x, 1.42, -.15, M.glass);
box(entrance, 5.36, .2, .03, 0, 3, -.15, M.glass);
box(entrance, 3.4, .02, 1.8, 0, .01, -1.4, M.mat);
// The former rear exit is now an open portal into the addition.
for (const x of [-2, 2]) box(hall, .13, 3.25, .26, x, 1.625, -L + .1, M.alu);
box(hall, 4.15, .14, .26, 0, 3.25, -L + .1, M.alu);

// ---- Classroom (west): wood floor, chalkboard, clock, twelve desks sized for blocky kids, windows to the night.
const CX = -8.8, CZ = -14.6, classHoles = [[-13.7, -11.3, 1.2, 3.4], [-18.7, -16.3, 1.2, 3.4]];
box(classroom, 12.4, .1, 16.8, CX - 1.1, -.05, CZ, M.wood); box(classroom, 12.4, .1, 16.8, CX - 1.1, H + .05, CZ, M.ceiling);
wall(classroom, 'x', -6.1, -16.2, -W - .2, 0, H, .2, M.wall); wall(classroom, 'x', -23.1, -16.2, -W - .2, 0, H, .2, M.wall);
wall(classroom, 'z', -15.85, -6.2, -23, 0, H, .1, M.wall, classHoles);
for (const [a, b] of classHoles) windowUnit(classroom, -16.06, 1.2, (a + b) / 2, -Math.PI / 2, M.glass, 2.4, 2.2);
box(classroom, 6.4, 2, .08, CX, 2.25, -22.96, M.desk); box(classroom, 6.1, 1.75, .05, CX, 2.25, -22.91, M.board);
box(classroom, 6.1, .06, .18, CX, 1.33, -22.86, M.desk);
for (let i = 0; i < 5; i++) box(classroom, .5 + rnd() * .9, .03, .01, CX - 2.2 + i * 1.1, 2.5 + rnd() * .6, -22.88, M.white);
cyl(classroom, .32, .06, CX, 3.7, -22.95, M.white, 24, [Math.PI / 2, 0, 0]);
box(classroom, .03, .22, .02, CX, 3.78, -22.91, M.black); box(classroom, .16, .03, .02, CX + .07, 3.7, -22.91, M.black);
function desk(g, x, z) {
  box(g, 1.5, .06, .9, x, 1.25, z, M.desk);
  for (const dx of [-.68, .68]) for (const dz of [-.38, .38]) box(g, .06, 1.22, .06, x + dx, .61, z + dz, M.steel);
  box(g, 1.0, .06, .9, x, .8, z + 1.05, M.desk);
  for (const dx of [-.44, .44]) for (const dz of [.65, 1.45]) box(g, .05, .78, .05, x + dx, .39, z + dz, M.steel);
  box(g, 1.0, .7, .06, x, 1.3, z + 1.5, M.desk);
}
// Columns leave 1.6–2 m aisles, so a 2 m R6 can walk in from the door and between the rows.
for (const x of [-13.5, -10, -6.5]) for (const z of [-19, -16.2, -13.4, -10.6]) desk(classroom, x, z);
// Student things on the desks and chairs: notebooks, pencils, a few backpacks (seeded, so every build matches).
for (const x of [-13.5, -10, -6.5]) for (const z of [-19, -16.2, -13.4, -10.6]) {
  if (rnd() < .7) box(classroom, .42, .03, .3, x + (rnd() - .5) * .6, 1.295, z + (rnd() - .5) * .3, [M.red, M.vinyl, M.dado, M.white][Math.floor(rnd() * 4)], rnd() - .5);
  if (rnd() < .5) box(classroom, .16, .012, .012, x + (rnd() - .5) * .8, 1.29, z + .2, M.lamp, rnd() * 3);
  if (rnd() < .35) {const c = [M.red, M.locker, M.board, M.vinyl][Math.floor(rnd() * 4)]; box(classroom, .42, .5, .22, x, 1.08, z + 1.62, c); box(classroom, .34, .22, .08, x, .98, z + 1.76, c);}
}
box(classroom, 2.4, .08, 1.1, -12, 1.3, -21.7, M.desk); box(classroom, 2.3, 1.24, .06, -12, .64, -21.2, M.desk);
// Classroom door, swung open flat against the inside wall so it keeps the east aisle clear.
box(classroom, .06, 2.95, 2.1, -W - .23, 1.5, classDoor[1] + 1.05, M.desk, 0);
box(classroom, .07, .8, .5, -W - .23, 2.1, classDoor[1] + .7, M.glass);

// ---- Security room (east): monitor desk that shows the hallway cameras.
const SX = 6.8, SZ = -24;
box(security, 6.4, .1, 8, SX, -.05, SZ, M.vinyl); box(security, 6.4, .1, 8, SX, H + .05, SZ, M.ceiling);
wall(security, 'x', -19.9, W + .2, 10.2, 0, H, .2, M.wall); wall(security, 'x', -28.1, W + .2, 10.2, 0, H, .2, M.wall);
wall(security, 'z', 10.1, -20, -28, 0, H, .2, M.wall);
box(security, 1.2, .07, 4, 9.3, 1.22, SZ, M.steel);
for (const z of [SZ - 1.95, SZ + 1.95]) box(security, 1.1, 1.2, .06, 9.3, .6, z, M.steel);
for (const z of [SZ - 1.35, SZ, SZ + 1.35]) {
  box(security, .1, .9, 1.25, 9.6, 1.9, z, M.black); box(security, .02, .78, 1.12, 9.54, 1.9, z, M.screen);
  box(security, .25, .3, .1, 9.65, 1.38, z, M.black);
}
box(security, .35, .03, .9, 9.0, 1.27, SZ, M.black);
box(security, .9, .06, .9, 8.1, .8, SZ, M.black); box(security, .06, .8, .9, 7.65, 1.25, SZ, M.black); cyl(security, .05, .76, 8.1, .38, SZ, M.steel, 8);
box(security, 3, .05, .5, SX, 2.2, -27.7, M.steel);
for (let i = 0; i < 9; i++) box(security, .12, .45, .35, SX - 1.3 + i * .3, 2.45, -27.7, [M.red, M.signText, M.desk][i % 3]);
box(security, 1.8, 2.8, .06, W + .25 + .9, 1.45, -22.98, M.desk);

// ---- Exterior: two-storey brick block with white trim, entrance canopy and sign.
const BX = 14, BH = 8.4, BZ = -L;
wall(exterior, 'x', -.15, -BX, BX, 0, BH, .3, M.brick, [[-2.8, 2.8, 0, 3.2]]);
wall(exterior, 'x', BZ - .15, -BX, BX, 0, BH, .3, M.brick, [[-2,2,0,3.25]]);
wall(exterior, 'z', -BX - .15, .0, BZ - .3, 0, BH, .3, M.brick, [[-23.2,-6.0,0,H+.13]]);
wall(exterior, 'z', -16.25, -23.2,-6.0,0,H+.25,.30,M.brick,classHoles);
for(const z of [-23.2,-6.0]) box(exterior,2.3,H+.25,.29,-15.1,(H+.25)/2,z,M.brick);
box(exterior,2.55,.21,17.55,-15.1,H+.25,-14.6,M.roof);
wall(exterior, 'z', BX + .15, .0, BZ - .3, 0, BH, .3, M.brick);
box(exterior, 2 * BX + .6, .3, -BZ + .6, 0, BH + .15, BZ / 2 - .15, M.roof);
for (const [w, d, x, z] of [[2 * BX + .8, .4, 0, .1], [2 * BX + .8, .4, 0, BZ - .4], [.4, -BZ + .8, -BX - .2, BZ / 2 - .15], [.4, -BZ + .8, BX + .2, BZ / 2 - .15]]) {
  box(exterior, w, .4, d, x, BH + .4, z, M.trim);
  box(exterior, w, .22, d, x, 4.4, z, M.trim);
}
for (const x of [-11.5, -7.5, 7.5, 11.5]) windowUnit(exterior, x, 1.2, .08, 0, M.nightGlass);
for (const x of [-11.5, -7.5, -3, 3, 7.5, 11.5]) windowUnit(exterior, x, 5.2, .08, 0, M.nightGlass);
for (const z of [-5, -25, -32]) windowUnit(exterior, -BX - .38, 1.2, z, -Math.PI / 2, M.nightGlass);
for (const z of [-5, -12.5, -17.5, -25, -32]) windowUnit(exterior, -BX - .38, 5.2, z, -Math.PI / 2, M.nightGlass);
for (const z of [-5, -12, -19, -26, -33]) for (const y of [1.2, 5.2]) windowUnit(exterior, BX + .38, y, z, Math.PI / 2, M.nightGlass);
box(exterior, 7.2, .3, 3.6, 0, 3.75, 1.8, M.trim); box(exterior, 7.4, .7, .14, 0, 3.75, 3.62, M.trim);
for (const x of [-3.3, 3.3]) cyl(exterior, .14, 3.6, x, 1.8, 3.3, M.trim, 14);
const font = new FontLoader().parse(JSON.parse(await readFile(new URL('../../node_modules/three/examples/fonts/droid/droid_sans_bold.typeface.json', import.meta.url), 'utf8')));
const text = new TextGeometry(SIGN, {font, size: .34, depth: .04, curveSegments: 3}); text.computeBoundingBox();
mesh(exterior, text, M.signText, [-(text.boundingBox.max.x + text.boundingBox.min.x) / 2, 3.58, 3.69]);

// Public areas fit inside the existing exterior shell.
const lobby = group('Entrance lobby', scene);
const wing = group('West corridor and stairs', scene);
const cork = mat('cork', '#967555');
const paper = ['#ebdfb5', '#98b8cc', '#c47d73', '#c8c9aa'].map((color, i) => mat('notice-' + i, color));
function label(g, value, x, y, z, rotation = 0, size = .16, material = M.signText) {
  const geometry = new TextGeometry(value, {font, size, depth: .003, curveSegments: 2});
  geometry.center();
  mesh(g, geometry, material, [x, y, z], [0, rotation, 0]);
}
for (const side of [-1, 1]) {
  const x = side * 8.8;
  box(lobby, 10.4, .1, 5.85, x, -.05, -2.93, M.checker);
  box(lobby, 10.4, .1, 5.85, x, H + .05, -2.93, M.ceiling);
  box(lobby, 10.4, H, .2, x, H / 2, -5.95, M.wall);
  box(lobby, 10.4, .16, .08, x, .08, -5.81, M.steel);
  box(lobby, 1.65, .05, .75, x, H - .025, -2.8, M.panel);
}
box(lobby, 4.4, 1.16, 1.1, 9, .58, -4.65, M.wood);
box(lobby, 4.55, .09, 1.24, 9, 1.19, -4.65, M.steel);
box(lobby, .65, .41, .07, 8.1, 1.57, -4.84, M.black);
box(lobby, .07, .18, .07, 8.1, 1.33, -4.84, M.steel);
box(lobby, .32, .025, .28, 8.1, 1.25, -4.84, M.black);
for(const x of [7.1,8.35,9.6,10.85]) {
  box(lobby,1.17,1.1,.28,x,1.86,-5.59,M.wood);
  box(lobby,.21,.043,.06,x,1.49,-5.423,M.steel);
}
label(lobby,'VISITORS',9,.81,-4.079,0,.21,M.signText);

label(lobby, 'MAIN OFFICE', 9, 2.9, -5.82, 0, .27);
box(lobby, 3.8, .52, .65, -9, .26, -4.95, M.wood);
box(lobby, 4.4, 1.2, .08, -9, 2.35, -5.8, cork);
label(lobby, 'MAPLE GROVE', -9, 3.24, -5.81, 0, .24);
for (let i = 0; i < 8; i++) {
  box(lobby, .37, .48 + (i % 3) * .12, .018, -10.75 + i * .5, 2.33, -5.75, paper[i % 4], (i % 3 - 1) * .035);
}
for (const [side, z, name] of [[-1, -15, '101   CLASSROOM'], [1, -24, 'SECURITY'], [-1, -34.5, 'WEST WING']]) {
  const angle = -side * Math.PI / 2;
  box(hall, .07, .31, 2.25, side * 3.53, 3.48, z, M.signText);
  label(hall, name, side * 3.48, 3.48, z, angle, .14, M.white);
}
for (const side of [-1, 1]) for (const [start, end] of runs[side]) {
  box(hall, .055, .12, start - end, side * 3.55, .06, (start + end) / 2, M.steel);
}
for (const [side, z] of [[-1, -10.8], [1, -17.7], [1, -30.2]]) {
  box(hall, .075, .62, 1.85, side * 3.54, 3.03, z, cork);
  for (let i = 0; i < 4; i++) box(hall, .016, .37 + (i % 2) * .08, .34, side * 3.49, 3.03, z + (i - 1.5) * .4, paper[i]);
}

box(wing, 10.4, .1, 4.4, -8.8, -.05, -34.5, M.checker);
box(wing, 10.4, H, .2, -8.8, H / 2, -36.8, M.wall);
wall(wing, 'x', -32.2, -14, -3.6, 0, H, .2, M.wall, [[-13.6, -9.4, 0, 3.5]]);
box(wing, 6, .1, 4.4, -6.6, H + .05, -34.5, M.ceiling);
box(wing, 4.2, .1, 5.8, -11.5, -.05, -29.4, M.vinyl);
wall(wing, 'z', -9.25, -32.2, -23.95, 0, 7.9, .16, M.wall);
box(wing, 4.2, 7.9, .18, -11.5, 3.95, -23.9, M.wall);
box(wing, .12, 7.9, 12.8, -13.83, 3.95, -30.4, M.brick);
box(wing, 1.75, 2.8, .09, -11.5, 5.8, -24.04, M.desk);
box(wing, 1.96, .12, .15, -11.5, 7.26, -24.05, M.steel);
for (const x of [-12.44, -10.56]) box(wing, .12, 2.9, .15, x, 5.85, -24.05, M.steel);
box(wing, .29, .055, .055, -10.87, 5.45, -24.11, M.chrome);
label(wing, 'LEVEL 2', -11.5, 7.53, -24.01, Math.PI, .18);

const stepCount = 22;
for (let i = 0; i < stepCount; i++) {
  const top = (i + 1) * .2;
  const z = -32 + i * .3;
  box(wing, 4.1, top, .3, -11.5, top / 2, z, M.concrete);
  box(wing, 4.12, .035, .052, -11.5, top + .014, z - .13, M.steel);
}
box(wing, 4.1, .2, 1.5, -11.5, 4.3, -24.8, M.vinyl);
for (const x of [-13.36, -9.64]) {
  for (let i = 0; i < stepCount; i += 3) cyl(wing, .024, .94, x, .67 + i * .2, -32 + i * .3, M.steel, 8);
  mesh(wing, new T.BoxGeometry(.065, .065, 7.7), M.chrome, [x, 3.2, -28.85], [-Math.atan2(4.2, 6.3), 0, 0]);
}
box(wing, 1.4, .045, .75, -7.4, H - .024, -34.5, M.panel);
label(wing, 'UPSTAIRS', -11.5, 3.86, -32.31, Math.PI, .22);

// ---- Grounds: forecourt, path, lawn, trees, a lamp, a flagpole and a bench (seen through the front glass).
box(grounds, 240, .1, 280, 0, -.08, -45, M.grass);
box(grounds, 32, .1, 12, 0, -.045, 6, M.concrete); box(grounds, 4.5, .1, 30, 0, -.046, 27, M.concrete);
box(grounds, 7.4, .06, 3.6, 0, .03, 1.8, M.trim);
function tree(x, z, s) {
  cyl(grounds, .18 * s, 3 * s, x, 1.5 * s, z, M.bark, 8);
  for (let i = 0; i < 5; i++) mesh(grounds, new T.IcosahedronGeometry((.9 + rnd() * .5) * s, 1), i % 2 ? M.leaf : M.leaf2, [x + (rnd() - .5) * 1.6 * s, (3.3 + rnd() * 1.2) * s, z + (rnd() - .5) * 1.6 * s]);
}
for (const [x, z, s] of [[-9, 8, 1], [9.5, 9, 1.1], [-15, 15, 1.2], [16, 14, 1], [-19, -10, 1.3], [19, -24, 1.2], [-20, -30, 1.1]]) tree(x, z, s);
cyl(grounds, .08, 4.4, 5.5, 2.2, 8, M.black, 10); box(grounds, .45, .5, .45, 5.5, 4.55, 8, M.lamp); box(grounds, .55, .08, .55, 5.5, 4.84, 8, M.black);
cyl(grounds, .06, 9, -6, 4.5, 7, M.chrome, 10); box(grounds, 1.5, .9, .04, -5.2, 8.4, 7, M.signText);
box(grounds, 2, .08, .6, 8, .6, 4.5, M.desk); box(grounds, 2, .5, .06, 8, .95, 4.78, M.desk);
for (const x of [7.2, 8.8]) box(grounds, .08, .6, .6, x, .3, 4.5, M.black);
// Forecourt dressing so exterior frames aren't empty concrete: hedges along the facade, curbs, path lamps, bike rack, bins, bollards.
for (const s of [-1, 1]) {
  box(grounds, 9, .9, 1.1, s * 9.2, .45, .9, M.leaf); box(grounds, 9.2, .18, 1.3, s * 9.2, .05, .9, M.concrete);
  for (let i = 0; i < 6; i++) mesh(grounds, new T.IcosahedronGeometry(.55 + rnd() * .2, 1), i % 2 ? M.leaf : M.leaf2, [s * (5.4 + i * 1.5), .95, .9 + (rnd() - .5) * .3]);
  box(grounds, .25, .16, 30, s * 2.37, .03, 27, M.concrete);
  for (const z of [16, 28, 40]) {cyl(grounds, .07, 3.6, s * 3.2, 1.8, z, M.black, 8); box(grounds, .5, .14, .3, s * 3.2 - s * .2, 3.6, z, M.black); box(grounds, .44, .05, .26, s * 3.2 - s * .2, 3.52, z, M.lamp);}
}
for (let i = 0; i < 6; i++) {const x = -11 + i * .8; cyl(grounds, .03, .6, x, .3, 5.2, M.chrome, 6, [0, 0, 0]); box(grounds, .04, .04, .7, x, .62, 5.2, M.chrome);}
box(grounds, 5, .04, .04, -9, .25, 5.2, M.chrome);
for (const x of [-3.6, 3.6]) {cyl(grounds, .28, .9, x, .45, 4.2, M.steel, 12); cyl(grounds, .3, .06, x, .93, 4.2, M.black, 12);}
for (const x of [-2.2, -1.1, 0, 1.1, 2.2]) cyl(grounds, .1, .8, x, .4, 9.5, M.trim, 10);

// Classroom storage, books, student work and teacher materials.
const shelves = mat('classroom-shelving', '#716358');
for (const x of [-11.4,-8.8,-6.2]) {
  box(classroom, 2.15, 1.42, .06, x, .71, -6.36, shelves);
  for(const dx of [-1.05,1.05]) box(classroom,.09,1.42,.65,x+dx,.71,-6.65,shelves);
  for (const y of [.07,.48,.93,1.42]) box(classroom, 2.2,.065,.7,x,y,-6.65,M.wood);
}
box(classroom, 2.8,.85,.05,-8.75,2.65,-6.22,cork);
for(let i=0;i<5;i++) box(classroom,.36,.53,.025,-9.73+i*.48,2.62,-6.26,paper[i%4]);
label(classroom,'ROOM 101',-8.8,3.42,-6.23,Math.PI,.19);
// Hall of fame and presentation finishes drawn from school commons references.
for (const [side,z] of [[-1,-18.4],[1,-19.5],[1,-33.4]]) {
  const x=side*3.48, rotation=-side*Math.PI/2;
  box(hall,.10,.7,2.15,x,3.07,z,M.wood);
  label(hall,'MAPLE GROVE',x-side*.062,3.17,z,rotation,.135);
  label(hall,'STUDENT SHOWCASE',x-side*.062,2.96,z,rotation,.091);
}
for(const [x,title] of [[-12,'READ'],[-6,'CREATE']]) {
  box(classroom,1.65,.53,.072,x,3.7,-22.96,M.signText);
  label(classroom,title,x,3.7,-22.912,0,.15,M.white);
}
for(const z of [-10.4,-14.5,-19]) box(classroom,1.8,.075,.63,CX,H-.04,z,M.panel);
for(const [z,title] of [[-26.6,'CAM 01'],[-24,'CAM 02'],[-21.4,'CAM 03']]) {
  box(security,.055,.4,.92,9.77,2.65,z,M.steel);
  label(security,title,9.729,2.65,z,-Math.PI/2,.14,M.white);
}
for(const z of [-27.13,-26.1]) {
  box(security,.63,1.35,.91,9.54,.68,z,M.steel);
  for(const y of [.38,.6,.82,1.04]) {
    box(security,.035,.17,.76,9.209,y,z,M.black);
    box(security,.018,.026,.044,9.186,y,z-.24,M.exit);
  }
}
for(const x of [6.2,11.7]) {
  box(lobby,.65,1.95,.13,x,2.16,-5.8,M.signText);
  label(lobby,'MG',x,2.43,-5.718,0,.22,M.white);
}
for(const z of [-35.9,-34.8,-33.7]) {
  box(wing,.045,.78,.66,-13.735,1.72,z,M.wood);
  box(wing,.045,.61,.49,-13.697,1.72,z,paper[1]);
}
for(const z of [-35.4,-34.4,-33.4])
  box(wing,.066,.22,.83,-13.74,.48,z,M.steel);
label(wing,'MAIN FLOOR',-8.1,2.66,-36.675,0,.18,M.signText);
for(const [z,text] of [[-6.35,'MAIN HALL'],[-30.7,'REAR WING']]) {
  box(hall,1.86,.31,.1,0,3.68,z,M.signText);
  label(hall,text,0,3.68,z+.062,0,.145,M.white);
}
const facilities = addFacilities({scene,M,mat,group,mesh,box,wall,cyl,label});

// ---- Separate props. Each spans x 0..w from its hinge; an invisible speck at x=-w centres the bounds on the hinge,
// because the studio centres imported models on their bounds. Rotating the entity's Y then swings it like a door.
function doorProp(name, w, h, build) {
  const g = new T.Group(); g.name = name; build(g, w, h);
  box(g, .01, .01, .14, -w + .005, .005, 0, M.invisible);
  return g;
}
const props = [
  {file: 'HeroLockerDoor.gltf', name: 'Hero locker door', hinge: [W - LD - .03, .02, hero.z - LW / 2 + .02], ry: -Math.PI / 2, open: 'Rotate Y from -90° toward -180° to swing it into the hallway.',
    node: doorProp('Hero locker door', LW - .04, LH - .04, (g, w, h) => {
      box(g, w, h, .05, w / 2, h / 2, 0, M.lockerRed);
      for (let i = 0; i < 3; i++) box(g, w * .55, .05, .02, w / 2, h - .3 - i * .11, .03, M.slot);
      box(g, .06, .24, .04, w - .2, 1.2, .045, M.chrome); box(g, .06, .24, .04, w - .2, 1.2, -.045, M.chrome); box(g, .16, .07, .02, w / 2, h - .08, .03, M.chrome);
    })},
  ...[['Front door left', -1.6, 0], ['Front door right', 1.6, Math.PI]].map(([name, x, ry]) => ({file: `${name.replace(/(^| )(\w)/g, (_, __, c) => c.toUpperCase())}.gltf`, name, hinge: [x, 0, -.15], ry,
    open: `Rotate Y by ±90° from ${Math.round(ry * 180 / Math.PI)}° to open it.`,
    node: doorProp(name, 1.6, 2.8, (g, w, h) => {
      for (const xx of [.05, w - .05]) box(g, .1, h, .07, xx, h / 2, 0, M.alu);
      box(g, w, .2, .07, w / 2, .1, 0, M.alu); box(g, w, .1, .07, w / 2, h - .05, 0, M.alu);
      box(g, w - .2, h - .3, .025, w / 2, h / 2 + .05, 0, M.glass);
      for (const s of [-1, 1]) box(g, w - .4, .06, .06, w / 2, 1.1, s * .07, M.chrome);
    })})),
];

// Bake transforms, project texture UVs, scale to CH, and merge per material inside each named location.
function bake(root) {
  root.updateMatrixWorld(true);
  for (const location of root.isScene ? [...root.children] : [root]) {
    const buckets = new Map();
    location.traverse(o => {
      if (!o.isMesh) return;
      let geo = o.geometry.clone().applyMatrix4(root.isScene ? o.matrixWorld : location.matrixWorld.clone().invert().multiply(o.matrixWorld));
      geo = geo.index ? geo.toNonIndexed() : geo;
      if (textures[o.material.name]) projectUV(geo, o.material.name);
      geo.scale(k, k, k);
      (buckets.get(o.material) ?? buckets.set(o.material, []).get(o.material)).push(geo);
    });
    location.clear(); location.position.set(0, 0, 0); location.rotation.set(0, 0, 0);
    for (const [material, geos] of buckets) {
      const merged = mergeVertices(mergeGeometries(geos, false)); merged.computeBoundingSphere();
      const m = new T.Mesh(merged, material); m.name = `${location.name} ${material.name}`; location.add(m);
    }
  }
}
async function exportGltf(root) {
  const gltf = await new GLTFExporter().parseAsync(root, {binary: false, onlyVisible: true});
  embedTextures(gltf);
  return JSON.stringify(gltf);
}
const dataUri = json => `data:model/gltf+json;base64,${Buffer.from(json).toString('base64')}`;

bake(scene);
const bounds = new T.Box3().setFromObject(scene), size = bounds.getSize(new T.Vector3()), center = bounds.getCenter(new T.Vector3());
const out = new URL('../../public/environments/school/', import.meta.url); await mkdir(out, {recursive: true});
const json = await exportGltf(scene); await writeFile(new URL('School.gltf', out), json);
const propFiles = [];
for (const prop of props) {
  bake(prop.node);
  const propJson = await exportGltf(prop.node); await writeFile(new URL(prop.file, out), propJson);
  const b = new T.Box3().setFromObject(prop.node);
  propFiles.push({...prop, json: propJson, height: b.max.y - b.min.y});
}

const kv = v => v.map(n => +(n * k).toFixed(4));
const cameras = [
  ['Hallway', [0, 1.4, -3.2], [0, 1.7, -30], 24], ['Front doors', [.6, 1.5, -19], [0, 1.6, 0], 28],
  ['Hero locker', [-1.9, 1.5, -5.6], [3.0, 1.3, -8.55], 26], ['Classroom', [-4.8, 2.26, -8.4], [-10.4, 1.5, -20.3], 20],
  ['Security room', [5, 1.9, -21.2], [9.3, 1.6, -25], 26], ['Exterior', [2, 2.55, 26], [-.8, 3.2, 0], 24],
  ['Entrance lobby', [4.5, 1.65, -1], [9.1, 1.55, -4.7], 22],
  ['West wing', [-1.7, 1.65, -35.9], [-10, 1.6, -33.7], 22],
  ['Stairwell', [-11.55, 1.75, -36.3], [-11.55, 3.3, -27.1], 22],
];
cameras.push(...facilities.cameras,
  ['Stair ascent', [-12.83,1.58,-32.65], [-11.53,2.58,-29.88], 14],
  ['Theater dialogue', [14.6,2.4,-61.9], [14.6,1.85,-68.0], 19],
  ['Connector walk', [0,1.67,-72.2], [0,1.2,-78.0], 22],
  ['Parking crossing', [1.65,1.68,-101.1], [0,1.21,-95.5], 22],
  ['Locker action', [.40,1.66,-4.32], [1.55,1.17,-8.66], 15],
);
const lights = [
  ...facilities.lights,
  ['Classroom rear light', [CX,3.5,-9.4], '#f1eaff', 42],
  ['Classroom front light', [CX,3.5,-20], '#f1eaff', 46],
  ['Lobby east', [8, 3.5, -3], '#f8e5bf', 48], ['Lobby west', [-8, 3.5, -3], '#e1e6ff', 42],
  ['West corridor', [-7.4, 3.5, -34.5], '#e1e6ff', 42], ['Stairwell light', [-11.6, 6.6, -28], '#f8e5bf', 85],
  ...[-4, -11, -18, -25, -32, -38].map((z, i) => [`Hallway light ${i + 1}`, [0, 3, z], '#d2cbff', 38]),
  ['Classroom light', [CX, 3, CZ], '#ebe6ff', 45], ['Security room light', [SX, 3, SZ], '#b8c0ff', 14],
  ['Theater aisle dialogue fill', [12.05,2.75,-67.25], '#ffdec4', 46],
  ['Monitor glow', [8.9, 1.9, SZ], '#7ea6ff', 8], ['Forecourt lamp', [5.5, 4.3, 8], '#ffcf86', 60],
];
const project = {version: 1, id: 'school-environment-v1', name: 'School', duration: cameras.length * 5,
  entities: [
    {id: 'school-set', name: 'School environment', kind: 'model', asset: 'school-model', p: [center.x, bounds.min.y, center.z], r: [0, 0, 0], s: [1, 1, 1], modelHeight: +size.y.toFixed(4)},
    ...propFiles.map((p, i) => ({id: `school-prop-${i}`, name: p.name, kind: 'model', asset: `school-prop-${i}`, p: kv(p.hinge), r: [0, p.ry, 0], s: [1, 1, 1], modelHeight: +p.height.toFixed(4)})),
    ...lights.map(([name, p, color, power], i) => ({id: `school-light-${i}`, name, kind: 'light', asset: 'Point Light', p: kv(p), r: [0, 0, 0], s: [1, 1, 1], color, power})),
    ...cameras.map(([name, p, target, focal], i) => ({id: `school-camera-${i}`, name: `School ${name}`, kind: 'camera', asset: 'Film Camera', p: kv(p), r: [0, 0, 0], s: [1, 1, 1], target: kv(target), focal, movement: 'Static'})),
  ],
  keys: [], clips: cameras.map(([name], i) => ({id: `school-shot-${i}`, track: 'shot', name: `School ${name}`, start: i * 5, end: (i + 1) * 5, entity: `school-camera-${i}`})),
  assets: {'school-model': {name: 'School', type: 'model', data: dataUri(json)}, ...Object.fromEntries(propFiles.map((p, i) => [`school-prop-${i}`, {name: p.name, type: 'model', data: dataUri(p.json)}]))},
  lighting: 'Night', grade: 'Film', ratio: '9:16', quality: 'Balanced', guides: false, safe: false, safeMargin: 10};
await writeFile(new URL('School.blockfilm', out), JSON.stringify(project));
await writeFile(new URL('manifest.json', out), JSON.stringify({
  name: 'School', source: 'https://www.youtube.com/shorts/hIdqR8glJJ8', approximate: true, cast: false, characterHeight: CH, sign: SIGN,
  bounds: {min: bounds.min.toArray(), max: bounds.max.toArray()}, cameras: cameras.map(([n, p, t]) => [n, kv(p), kv(t)]),
  props: propFiles.map(p => ({name: p.name, file: p.file, hinge: kv(p.hinge), rotationY: p.ry, open: p.open})),
  heroLocker: {side: 'east', z: hero.z * k, innerWidth: +((LW - .08) * k).toFixed(3), innerDepth: +((LD - .04) * k).toFixed(3), innerHeight: +((2.18 - .04) * k).toFixed(3)},
  lockerCount: lockers.length, lights: lights.length,
  sha256: createHash('sha256').update(json).digest('hex'),
}, null, 2));
console.log(`Built School: ${scene.children.reduce((n, g) => n + g.children.length, 0)} merged meshes, ${lockers.length} lockers, ${(json.length / 1e6).toFixed(2)} MB glTF, ${propFiles.length} props.`);
