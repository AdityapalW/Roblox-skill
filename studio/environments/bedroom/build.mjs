// Bedroom: a kid's bedroom at night with a big moon window, built for the One Call episode but generic.
// Layers so one room serves a whole life: the shell + furniture are the set; "Kid decor" and "Old decor" are props an
// episode shows or hides (both start in the project, Old decor hidden), and the door is its own prop (it swings).
// Run from studio/: node environments/bedroom/build.mjs → public/environments/bedroom/
import {T, materials, group, box, block, soft, cyl, plane, wall, bake, writeSet, rng} from '../set-kit.mjs';

const mat = materials(), rnd = rng(1709);
const M = {
  wall: mat('wall', '#d79a7c'), trim: mat('trim', '#f1ebe1'), ceiling: mat('ceiling', '#f4efe8', {rough: .95}),
  floorA: mat('floorA', '#9a6a43', {rough: .6}), floorB: mat('floorB', '#8d603c', {rough: .6}), floorC: mat('floorC', '#a6754c', {rough: .6}),
  wood: mat('wood', '#b98656', {rough: .55}), woodDark: mat('woodDark', '#6e4a30', {rough: .55}), white: mat('white', '#f3f1ec'),
  sheet: mat('sheet', '#eef0f4'), blanket: mat('blanket', '#e2b23c'), blanketTrim: mat('blanketTrim', '#c48f22'), pillow: mat('pillow', '#ffffff'),
  rug: mat('rug', '#4f78b8', {rough: 1}), rugEdge: mat('rugEdge', '#f1ebe1', {rough: 1}), metal: mat('metal', '#c9ccd3', {rough: .3, metal: .7}),
  lampShade: mat('lampShade', '#ffe2a8', {glow: '#ffcf86', glowAmount: .9}), ceilingLamp: mat('ceilingLamp', '#fff6e6', {glow: '#fff1d6', glowAmount: .6}),
  glass: mat('glass', '#9fb7d8', {rough: .05, opacity: .15}), sky: mat('sky', '#0d1630', {glow: '#0b1530', glowAmount: 1, rough: 1}),
  moon: mat('moon', '#fff8e0', {glow: '#fff4d2', glowAmount: 1.6}), moonHalo: mat('moonHalo', '#bcd0ff', {glow: '#9fb8ff', glowAmount: .7, opacity: .25}),
  star: mat('star', '#ffffff', {glow: '#ffffff', glowAmount: 1.2}), roof: mat('roof', '#1a2238', {rough: 1}), tree: mat('tree', '#0f1d1c', {rough: 1}),
  curtain: mat('curtain', '#3a5aa0', {rough: 1}), red: mat('red', '#d2463b'), green: mat('green', '#4f9d5a'), yellow: mat('yellow', '#f0c43c'), blue: mat('blue', '#3f7fd0'),
  book1: mat('book1', '#c0473c'), book2: mat('book2', '#3f6fb0'), book3: mat('book3', '#e0b545'), book4: mat('book4', '#4f8f5a'),
  poster1: mat('art:kid-poster-1', '#2d3f7a'), poster2: mat('art:kid-poster-2', '#d7823c'), frame: mat('frame', '#2b2f3a'),
  armchair: mat('armchair', '#6b4b5e'), armchairDark: mat('armchairDark', '#56394a'), oldRug: mat('oldRug', '#6d4b3f', {rough: 1}),
  photo: mat('photo', '#b9b2a4'), plant: mat('plant', '#3f6b3f'), pot: mat('pot', '#a65e3e'), cane: mat('cane', '#4a3324'),
  invisible: new T.MeshBasicMaterial({name: 'invisible', transparent: true, opacity: 0, depthWrite: false}),
};

// Room: x −3.6…3.6, z −3.2 (window wall) … 3.2 (front), height 3.6. Door in the right wall (x = 3.6) at z 0.6…2.4.
const W = 3.6, D = 3.2, H = 3.6, WIN = {x0: -.6, x1: 1.8, y0: 1.0, y1: 3.0}, DOOR = {z0: .6, z1: 2.4, h: 2.8};
const scene = new T.Group(); scene.name = 'Bedroom';

// ---- Shell: floor, walls, ceiling, window and the night outside ----
const shell = group('Shell', scene);
for (let i = 0, x = -W; x < W - 1e-6; i++, x += .45) block(shell, .44, .04, 2 * D, x + .225, -.04, 0, [M.floorA, M.floorB, M.floorC][i % 3]);
wall(shell, 'x', -D - .1, -W - .2, W + .2, 0, H, .2, M.wall, [[WIN.x0, WIN.x1, WIN.y0, WIN.y1]]);
wall(shell, 'z', -W - .1, -D, D, 0, H, .2, M.wall);
wall(shell, 'z', W + .1, -D, D, 0, H, .2, M.wall, [[DOOR.z0, DOOR.z1, 0, DOOR.h]]);
wall(shell, 'x', D + .1, -W - .2, W + .2, 0, H, .2, M.wall); // front wall: reverse shots see a room, not sky
block(shell, 2 * W + .4, .2, 2 * D + .2, 0, H, 0, M.ceiling);
// Skirting and crown trim.
for (const [w, d, x, z] of [[2 * W, .04, 0, -D + .02], [2 * W, .04, 0, D - .02], [.04, 2 * D, -W + .02, 0], [.04, DOOR.z0 + D, W - .02, (DOOR.z0 - D) / 2], [.04, D - DOOR.z1, W - .02, (D + DOOR.z1) / 2]]) {
  block(shell, w, .14, d, x, 0, z, M.trim); block(shell, w, .08, d, x, H - .08, z, M.trim);
}
// Window: frame, cross bars, sill, glass and curtains.
const wx = (WIN.x0 + WIN.x1) / 2, ww = WIN.x1 - WIN.x0, wh = WIN.y1 - WIN.y0, wy = (WIN.y0 + WIN.y1) / 2;
for (const [w, h, x, y] of [[ww + .2, .12, wx, WIN.y1 + .02], [ww + .2, .12, wx, WIN.y0 - .02], [.12, wh, WIN.x0 - .04, wy], [.12, wh, WIN.x1 + .04, wy], [.07, wh, wx, wy], [ww, .07, wx, wy]])
  box(shell, w, h, .16, x, y, -D, M.white);
box(shell, ww + .5, .08, .4, wx, WIN.y0 - .1, -D + .12, M.white);
plane(shell, ww, wh, wx, wy, -D - .05, M.glass);
box(shell, ww + 1.0, .06, .06, wx, WIN.y1 + .3, -D + .25, M.metal);
for (const s of [-1, 1]) for (let f = 0; f < 4; f++) soft(shell, .16, wh + .55, .14, wx + s * (ww / 2 + .14 + f * .12), wy - .1, -D + .25 + (f % 2) * .05, M.curtain, .06);
// Outside: rooftops and trees in silhouette, a deep night sky, stars and a big moon (the room's key light).
const night = group('Night outside', shell);
plane(night, 16, 9, wx, 2.2, -9, M.sky);
for (let i = 0; i < 70; i++) {const s = .03 + rnd() * .05; box(night, s, s, .01, wx - 7 + rnd() * 14, 1.6 + rnd() * 5, -8.9, M.star);}
// Moon framed in the upper-left pane as seen from the room (sky plane is far, so it sits high and left).
cyl(night, 1.1, 1.1, .05, wx - 2.1, 4.3, -8.8, M.moon, 48, [Math.PI / 2, 0, 0]);
cyl(night, 1.7, 1.7, .02, wx - 2.1, 4.3, -8.85, M.moonHalo, 48, [Math.PI / 2, 0, 0]);
for (const [x, w, h] of [[-3.5, 3, 1.6], [-.4, 2.6, 2.1], [2.6, 3.4, 1.3], [5.4, 2.4, 1.9]]) {
  block(night, w, h, .5, wx + x, -1, -8, M.roof);
  box(night, w * .78, .9, .5, wx + x, h - .45 + .35, -8, M.roof, [0, 0, Math.PI / 4 * 0]);
}
for (const x of [-5.2, 1.3, 4.1]) {cyl(night, .08, .1, 1.2, wx + x, -.6, -7.6, M.tree, 8); soft(night, 1.5, 1.2, 1.2, wx + x, .4, -7.6, M.tree, .5);}
// Ceiling lamp.
cyl(shell, .45, .45, .1, 0, H - .06, 0, M.ceilingLamp, 28);

// ---- Furniture (shared by both decor layers) ----
const furniture = group('Furniture', scene);
// Bed against the left wall, head at the window wall. Mattress top y = 0.62.
block(furniture, 1.7, .32, 2.55, -2.75, .08, -1.85, M.wood);
for (const [x, z] of [[-3.5, -3.05], [-2.0, -3.05], [-3.5, -.65], [-2.0, -.65]]) block(furniture, .12, .1, .12, x, 0, z, M.woodDark);
block(furniture, 1.8, 1.3, .14, -2.75, 0, -3.15, M.wood); soft(furniture, 1.8, .14, .2, -2.75, 1.33, -3.15, M.woodDark, .05);
block(furniture, 1.8, .55, .12, -2.75, 0, -.56, M.wood);
soft(furniture, 1.6, .22, 2.45, -2.75, .51, -1.85, M.sheet, .08);
soft(furniture, 1.66, .12, 1.65, -2.75, .66, -1.35, M.blanket, .05); soft(furniture, 1.68, .13, .14, -2.75, .66, -2.12, M.blanketTrim, .05);
soft(furniture, 1.0, .2, .5, -2.75, .72, -2.75, M.pillow, .09);
// Nightstand (top at y 0.66) with a lamp at its back-left corner.
block(furniture, .7, .62, .55, -1.5, 0, -2.85, M.wood); block(furniture, .6, .04, .45, -1.5, .62, -2.85, M.woodDark);
box(furniture, .5, .02, .02, -1.5, .4, -2.57, M.metal);
cyl(furniture, .07, .09, .06, -1.7, .69, -2.98, M.metal, 12); cyl(furniture, .02, .02, .3, -1.7, .87, -2.98, M.metal, 8);
cyl(furniture, .12, .2, .24, -1.7, 1.1, -2.98, M.lampShade, 18);
// Desk and chair by the right wall; bookshelf in the window-wall right corner.
block(furniture, 1.0, .08, 2.0, 3.0, .92, -1.2, M.wood);
for (const [x, z] of [[2.6, -2.1], [3.4, -2.1], [2.6, -.3], [3.4, -.3]]) block(furniture, .08, .92, .08, x, 0, z, M.woodDark);
block(furniture, .9, .5, .5, 3.0, .42, -.6, M.wood);
soft(furniture, .7, .1, .7, 2.1, .62, -1.2, M.blue, .04); soft(furniture, .1, .8, .7, 1.75, 1.0, -1.2, M.blue, .04);
for (const [x, z] of [[1.8, -1.5], [2.4, -1.5], [1.8, -.9], [2.4, -.9]]) block(furniture, .06, .58, .06, x, 0, z, M.metal);
block(furniture, 1.3, 2.6, .45, 2.8, 0, -2.93, M.woodDark);
for (const y of [.1, .75, 1.4, 2.05]) block(furniture, 1.2, .05, .4, 2.8, y, -2.9, M.wood);
for (const y of [.15, .8, 1.45]) for (let i = 0, x = 2.3; x < 3.3; i++) {
  const w = .07 + rnd() * .05, h = .35 + rnd() * .18; block(furniture, w, h, .3, x + w / 2, y, -2.9, [M.book1, M.book2, M.book3, M.book4][i % 4]); x += w + .015;
}
// Rug in the middle of the room.
block(furniture, 3.0, .015, 2.1, .2, 0, .3, M.rugEdge); block(furniture, 2.8, .02, 1.9, .2, 0, .3, M.rug);

// ---- Kid decor (prop, shown by default) ----
const kid = group('Kid decor');
for (const [x, m] of [[-3.0, M.poster1], [-1.6, M.poster2]]) {box(kid, .05, 1.08, .82, 0, 0, 0, M.frame).position.set(-W + .03, 2.3, x + 1.2); plane(kid, .76, 1.0, -W + .06, 2.3, x + 1.2, m, [0, Math.PI / 2, 0]);}
// Toy chest at the foot of the bed, a block tower, a ball, a beanbag and a rocket on the shelf.
block(kid, 1.2, .55, .6, -2.75, 0, .05, M.red); block(kid, 1.24, .1, .64, -2.75, .55, .05, M.yellow);
[[M.red, 0], [M.blue, .22], [M.yellow, .44], [M.green, .66]].forEach(([m, y], i) => block(kid, .22, .22, .22, -.6 + (i % 2) * .03, y, 1.9, m));
mesh_sphere(kid, .17, .9, .17, 2.3, M.red);
soft(kid, .9, .45, .9, 1.4, .22, 2.3, M.green, .3);
cyl(kid, .06, .08, .5, 2.6, 2.35, -2.9, M.white, 12); mesh_cone(kid, .07, .14, 2.6, 2.67, -2.9, M.red);

// ---- Old decor (prop, hidden by default): the same room seventy years on ----
const old = group('Old decor');
block(old, 2.6, .02, 1.8, .4, .005, .5, M.oldRug);
// Armchair in the front-right area, angled toward the window.
const chair = group('armchair', old, [1.6, 0, 1.4], -2.5);
soft(chair, 1.2, .45, 1.1, 0, .35, 0, M.armchair, .1); soft(chair, 1.2, 1.0, .25, 0, .95, -.45, M.armchair, .1);
for (const s of [-1, 1]) soft(chair, .22, .7, 1.1, s * .6, .55, 0, M.armchairDark, .08);
for (const [x, z] of [[-.5, -.45], [.5, -.45], [-.5, .45], [.5, .45]]) block(chair, .1, .14, .1, x, 0, z, M.woodDark);
// Side table with room for a candle (spot "candleTable"), framed photos on the left wall, a cane and a plant.
block(old, .55, .7, .55, .55, 0, 2.3, M.woodDark);
for (const [z, y] of [[-2.2, 2.4], [-1.4, 2.6], [-.7, 2.3]]) {box(old, .05, .5, .4, -W + .03, y, z, M.frame); plane(old, .34, .44, -W + .06, y, z, M.photo, [0, Math.PI / 2, 0]);}
cyl(old, .03, .03, 1.1, 2.35, .55, .75, M.cane, 8, [0, 0, .25]);
cyl(old, .18, .14, .35, 3.2, .17, 2.9, M.pot, 14); soft(old, .5, .6, .5, 3.2, .62, 2.9, M.plant, .2);

function mesh_sphere(g, r, x, y, z, m) {const o = new T.Mesh(new T.SphereGeometry(r, 18, 12), m); o.position.set(x, y, z); g.add(o); return o;}
function mesh_cone(g, r, h, x, y, z, m) {const o = new T.Mesh(new T.ConeGeometry(r, h, 12), m); o.position.set(x, y, z); g.add(o); return o;}

// ---- Door (prop): hinge at the front edge; an invisible twin centres the bounds on the hinge so Rotation Y swings it. ----
const door = group('Door');
const dw = DOOR.z1 - DOOR.z0;
block(door, .08, DOOR.h - .02, dw - .04, W + .02, 0, DOOR.z0 + dw / 2, M.white);
for (const [zc, y] of [[DOOR.z0 + dw / 2, .55], [DOOR.z0 + dw / 2, 1.75]]) box(door, .1, .9, dw - .4, W + .02, y + .3, zc, M.trim);
mesh_sphere(door, .06, W - .06, 1.3, DOOR.z0 + .25, M.metal);
block(door, .08, DOOR.h - .02, dw - .04, W + .02, 0, DOOR.z1 + dw / 2, M.invisible);
// Door frame stays in the shell.
for (const z of [DOOR.z0 - .05, DOOR.z1 + .05]) block(shell, .26, DOOR.h, .1, W + .1, 0, z, M.trim);
block(shell, .26, .1, dw + .2, W + .1, DOOR.h, (DOOR.z0 + DOOR.z1) / 2, M.trim);

// Merge by material: the set's groups, and each prop as a whole.
const bakeProp = node => {const w = new T.Group(); w.add(node); bake(w); w.remove(node);};
bake(scene); [kid, old, door].forEach(bakeProp);

const doorPivot = [W + .02, 0, DOOR.z1];
await writeSet({
  dir: 'bedroom', Name: 'Bedroom', id: 'bedroom', scene, lighting: 'Night',
  props: [
    {name: 'Kid decor (posters, toys)', file: 'KidDecor.gltf', node: kid, notes: 'Hide for the old-age version.'},
    {name: 'Old decor (armchair, photos)', file: 'OldDecor.gltf', node: old, hidden: true, notes: 'Show for the old-age version (hide Kid decor).'},
    {name: 'Door (rotate Y to open)', file: 'Door.gltf', node: door, notes: `Hinge at ${doorPivot}. Rotation Y −90° opens it into the room.`},
  ],
  lights: [
    ['Moonlight (key, through window)', [wx - .4, 2.6, -4.2], '#a9c1ff', 70],
    ['Bedside lamp (practical)', [-1.7, 1.25, -2.7], '#ffc27a', 9],
    ['Ceiling fill (hide for drama)', [0, 3.2, .5], '#ffe7c8', 8],
  ],
  cameras: [
    ['Wide from the door', [2.7, 2.5, 2.7], [-1.7, .9, -2.0], 18],
    ['Bed close', [-1.15, 1.5, -.4], [-2.8, .95, -2.5], 26],
    ['Nightstand insert', [-.95, 1.2, -1.95], [-1.42, .7, -2.82], 30],
    ['Window and moon', [.4, 1.5, 1.6], [wx, 2.1, -3.2], 22],
    ['Crowd round the bed', [-.3, 2.1, -2.6], [-2.4, 1.0, .4], 18],
    ['Armchair (old)', [-.1, 1.55, -1.4], [1.6, 1.05, 1.3], 24],
    ['Top-down bed', [-2.2, 3.4, -1.4], [-2.75, .6, -1.9], 18],
    ['Doorway in', [3.2, 1.7, 2.9], [-.5, 1.2, -1.5], 20],
  ],
  spots: {
    bedSit: [-2.0, .62, -1.6], bedLie: [-2.75, .62, -2.1], nightstandTop: [-1.4, .66, -2.82], deskTop: [3.0, 1.0, -1.2], deskChair: [2.1, 0, -1.2],
    windowStand: [wx, 0, -2.4], doorway: [3.0, 0, 1.5], familyStand: [-.6, 0, -.6], roomCentre: [.2, 0, .3],
    armchairSeat: [1.6, .55, 1.4], candleTable: [.55, .7, 2.3], newspaperWall: [-W + .05, 2.1, 1.0], buntingWall: [wx, 3.25, -D + .05],
  },
  notes: 'Kid bedroom at night: warm terracotta walls (the lead\'s blue hoodie pops), moon window key light, warm bedside practical. Old decor + Kid decor are swappable layers. Framed newspaper / bunting / clock / phone are library props placed at the spots.',
  extra: {window: WIN, door: {...DOOR, hinge: doorPivot}},
});
