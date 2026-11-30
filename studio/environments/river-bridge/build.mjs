// River bridge: a two-lane road bridge over a deep river, with grassy banks, a riverbed for underwater shots and a
// guardrail section that can be swapped for a broken one (a vehicle went through). Built for the One Call rescue
// beats but generic: any "over the river" scene. Pair it with the 'Roblox Storm' lighting and the editor's rain.
// Run from studio/: node environments/river-bridge/build.mjs → public/environments/river-bridge/
import {T, materials, group, box, block, soft, cyl, plane, bake, writeSet, rng} from '../set-kit.mjs';

const mat = materials(), rnd = rng(9031);
const M = {
  water: mat('water', '#4f7a86', {rough: .08, metal: .2, opacity: .72, side: T.DoubleSide}), waterDeep: mat('waterDeep', '#24434d', {rough: .9}),
  bed: mat('riverbed', '#6c6450', {rough: 1}), bedDark: mat('riverbedDark', '#4f4a3c', {rough: 1}), rock: mat('rock', '#6f7378', {rough: .95}), rockDark: mat('rockDark', '#55595f', {rough: .95}),
  weed: mat('weed', '#355c3a', {rough: 1}), grass: mat('grass', '#4d7a3c', {rough: 1}), grassDark: mat('grassDark', '#3f6a33', {rough: 1}), mud: mat('mud', '#6a5a42', {rough: 1}),
  concrete: mat('concrete', '#a7a59f', {rough: .9}), concreteDark: mat('concreteDark', '#85837e', {rough: .9}), asphalt: mat('asphalt', '#3a3b3e', {rough: .8}),
  line: mat('lineYellow', '#e4c03c', {rough: .6}), lineWhite: mat('lineWhite', '#e8e8e2', {rough: .6}), rail: mat('rail', '#c7ccd2', {rough: .35, metal: .7}),
  railDark: mat('railDark', '#7d848c', {rough: .4, metal: .6}), lampPost: mat('lampPost', '#3c4047', {rough: .5, metal: .5}), lamp: mat('lamp', '#fff1cf', {glow: '#ffe6b0', glowAmount: .8}),
  bark: mat('bark', '#5b4330'), leaf: mat('leaf', '#3d6a35'), leaf2: mat('leaf2', '#4c7a3e'), reed: mat('reed', '#7c8a4a', {rough: 1}), sign: mat('sign', '#2f6f3f'), signText: mat('signText', '#f2f2ea'),
};

// Layout: river along z, banks at |x| = 18 (water) rising gently (~25°) to a plateau y = 6 at |x| ≥ 36. Bridge along x at z = 0,
// deck top y = 6, 12 m wide: 2 lanes (z −4…4) and sidewalks (z ±4…±6) with metal railings at z = ±5.9.
const RIVER = 18, PLATEAU = 36, TOP = 6, DECK_Z = 6, DEPTH = -6, LEN = 130;
const scene = new T.Group(); scene.name = 'RiverBridge';

// ---- River: water surface, riverbed, rocks and weeds ----
const river = group('River', scene);
plane(river, RIVER * 2 + 2, LEN * 2, 0, 0, 0, M.water, [-Math.PI / 2, 0, 0]);
block(river, RIVER * 2, .4, LEN * 2, 0, DEPTH - .4, 0, M.bed);
for (let i = 0; i < 90; i++) {
  const x = (rnd() * 2 - 1) * (RIVER - 2), z = (rnd() * 2 - 1) * 70, s = .4 + rnd() * 1.4;
  soft(river, s * 1.3, s * .7, s, x, DEPTH + s * .3, z, rnd() < .5 ? M.rock : M.rockDark, s * .3, [0, rnd() * 3, 0]);
}
for (let i = 0; i < 140; i++) {
  const x = (rnd() * 2 - 1) * (RIVER - 1), z = (rnd() * 2 - 1) * 70, h = .8 + rnd() * 2.2;
  box(river, .08, h, .25, x, DEPTH + h / 2, z, M.weed, [rnd() * .3, rnd() * 3, rnd() * .3]);
}
for (let i = 0; i < 30; i++) block(river, 3 + rnd() * 5, .25, 2 + rnd() * 4, (rnd() * 2 - 1) * 15, DEPTH, (rnd() * 2 - 1) * 70, M.bedDark);

// ---- Banks: slopes from the water to the plateau, mud edge, reeds, rocks, trees ----
const banks = group('Banks', scene);
for (const s of [-1, 1]) {
  const run = PLATEAU - RIVER + 4, rise = TOP - DEPTH, angle = Math.atan2(rise, run), len = Math.hypot(run, rise);
  // Underwater + above-water slope as one tilted slab from the riverbed edge up to the plateau.
  box(banks, len, 1.2, LEN * 2, s * (RIVER - 4 + run / 2), (DEPTH + TOP) / 2 - .55, 0, M.grass, [0, 0, s * angle]);
  block(banks, 200, 1, LEN * 2, s * (PLATEAU + 100), TOP - 1, 0, M.grassDark);
  // A flat muddy shelf at the waterline (somewhere to drag people out onto), then the mud band.
  if (s < 0) block(banks, 5, .5, 26, -(RIVER + 1.5), -.25, 12, M.mud);
  // Mud band at the waterline.
  box(banks, 3.2, .3, LEN * 2, s * (RIVER + .9), .2, 0, M.mud, [0, 0, s * angle]);
  for (let i = 0; i < 160; i++) {
    const z = (rnd() * 2 - 1) * 90, x = s * (RIVER + .5 + rnd() * 3), h = .6 + rnd() * 1.1, y = (Math.abs(x) - RIVER + 4) * Math.tan(angle) + DEPTH;
    if (Math.abs(z) < 8) continue;
    box(banks, .06, h, .06, x, Math.max(y, -.1) + h / 2, z, M.reed, [rnd() * .3, 0, rnd() * .3]);
  }
  for (let i = 0; i < 26; i++) {
    const z = (rnd() * 2 - 1) * 110; if (Math.abs(z) < 14) continue;
    const x = s * (PLATEAU + 4 + rnd() * 40), h = 4 + rnd() * 4;
    cyl(banks, .25, .35, h, x, TOP + h / 2, z, M.bark, 8);
    soft(banks, 4 + rnd() * 2, 3.5 + rnd() * 2, 4 + rnd() * 2, x, TOP + h + 1.2, z, rnd() < .5 ? M.leaf : M.leaf2, 1.4);
  }
}

// ---- Road: on the plateau both sides, then over the bridge ----
const road = group('Road', scene);
for (const s of [-1, 1]) {
  block(road, 120, .06, 8, s * (PLATEAU + 60 - 4), TOP, 0, M.asphalt);
  for (const z of [-5, 5]) block(road, 120, .16, 2, s * (PLATEAU + 60 - 4), TOP, z, M.concrete);
}

// ---- Bridge: deck, lanes, barriers, sidewalks, railings, piers, abutments, lamps ----
const bridge = group('Bridge', scene);
const span = (PLATEAU + 1) * 2;
block(bridge, span, 1.1, DECK_Z * 2 + .4, 0, TOP - 1.1, 0, M.concrete);
block(bridge, span, .06, 8, 0, TOP, 0, M.asphalt);
for (let x = -span / 2 + 1; x < span / 2 - 1; x += 4) block(bridge, 2, .01, .16, x + 1, TOP + .06, 0, M.line);
for (const z of [-3.9, 3.9]) block(bridge, span, .01, .14, 0, TOP + .06, z, M.lineWhite);
for (const s of [-1, 1]) {
  block(bridge, span, .2, 2, 0, TOP, s * 5, M.concreteDark);               // sidewalk
  block(bridge, span, .8, .3, 0, TOP, s * 4.1, M.concrete);                // lane barrier (Jersey style)
}
// Railings: posts + 3 rails along each outer edge. The downstream (+z) span between x = RAIL_GAP is a separate prop.
const RAIL_GAP = [3, 11];
const railing = (g, x0, x1, z) => {
  for (let x = x0; x <= x1 + 1e-6; x += 2) block(g, .12, 1.2, .12, x, TOP + .2, z, M.railDark);
  for (const y of [.55, .95, 1.35]) box(g, x1 - x0, .07, .07, (x0 + x1) / 2, TOP + y, z, M.rail);
};
railing(bridge, -span / 2 + .5, span / 2 - .5, -5.9);
railing(bridge, -span / 2 + .5, RAIL_GAP[0], 5.9);
railing(bridge, RAIL_GAP[1], span / 2 - .5, 5.9);
for (const x of [-21, -9, 9, 21]) {
  block(bridge, 3, TOP - 1.1 - DEPTH, 9, x, DEPTH, 0, M.concreteDark);
  block(bridge, 3.6, .5, 9.6, x, TOP - 1.6, 0, M.concrete);
}
for (const s of [-1, 1]) block(bridge, 4, TOP + 2, DECK_Z * 2 + 1, s * (PLATEAU - 1), -2, 0, M.concrete);
for (const x of [-30, -15, 0, 15, 30]) for (const s of [-1, 1]) {
  cyl(bridge, .1, .12, 5, x, TOP + 2.5 + .2, s * 5.6, M.lampPost, 10);
  box(bridge, .9, .12, .12, x, TOP + 5.1, s * 5.2, M.lampPost);
  soft(bridge, .55, .25, .4, x, TOP + 5, s * 4.75, M.lamp, .1);
}
// Name sign at the west end.
block(bridge, .12, 2.4, .12, -PLATEAU - 2, TOP, 6.6, M.lampPost); box(bridge, 2.8, .9, .08, -PLATEAU - 2, TOP + 2.6, 6.6, M.sign);
box(bridge, 2.4, .12, .09, -PLATEAU - 2, TOP + 2.75, 6.62, M.signText); box(bridge, 1.8, .1, .09, -PLATEAU - 2, TOP + 2.45, 6.62, M.signText);

// ---- Railing props: intact (shown) and broken (hidden): swap them when the vehicle goes through ----
const intact = group('Railing intact'); railing(intact, RAIL_GAP[0] + 2, RAIL_GAP[1] - 2, 5.9);
for (const y of [.55, .95, 1.35]) box(intact, 2, .07, .07, RAIL_GAP[0] + 1, TOP + y, 5.9, M.rail), box(intact, 2, .07, .07, RAIL_GAP[1] - 1, TOP + y, 5.9, M.rail);
const broken = group('Railing broken');
for (const [x, ry, rz] of [[RAIL_GAP[0] + .8, .5, -.4], [RAIL_GAP[1] - .9, -.6, .5]]) {
  block(broken, .12, 1.1, .12, x, TOP + .2, 5.9, M.railDark, [rz, 0, 0]);
  for (const y of [.55, .95, 1.35]) box(broken, 1.6, .07, .07, x + (x < 7 ? .6 : -.6), TOP + y, 6.3 + y * .4, M.rail, [0, ry, rz * .5]);
}
for (let i = 0; i < 8; i++) soft(broken, .4 + rnd() * .5, .2, .3 + rnd() * .3, RAIL_GAP[0] + 1 + rnd() * 6, TOP + .1, 4.6 + rnd(), M.concreteDark, .06, [0, rnd() * 3, 0]);
// Skid marks across the lane into the gap.
for (const dz of [-.8, .8]) box(broken, 9, .012, .35, 4 + dz * .3, TOP + .07, 1.5 + dz, M.asphalt.clone ? mat('skid', '#1f2022', {rough: 1}) : M.asphalt, [0, -.45, 0]);

const bakeProp = node => {const w = new T.Group(); w.add(node); bake(w); w.remove(node);};
bake(scene); [intact, broken].forEach(bakeProp);

await writeSet({
  dir: 'river-bridge', Name: 'RiverBridge', id: 'river-bridge', scene, lighting: 'Roblox Storm',
  props: [
    {name: 'Railing section (intact)', file: 'RailingIntact.gltf', node: intact, notes: 'Hide when the vehicle goes through.'},
    {name: 'Railing section (broken)', file: 'RailingBroken.gltf', node: broken, hidden: true, notes: 'Show after the vehicle goes through (skid marks + bent rails).'},
  ],
  lights: [['Bridge lamp glow', [0, TOP + 4.6, 4.7], '#ffe2b0', 24]],
  cameras: [
    ['Establishing downstream', [0, 4, 62], [0, 5, 0], 22],
    ['On the sidewalk', [-22, TOP + 1.6, 5], [0, TOP + 1.2, 5], 24],
    ['Over the rail, down', [9, TOP + 3, 6.3], [7, 0, 14], 20],
    ['Break point from the water', [12, 1.0, 24], [7, TOP - .5, 5.9], 20],
    ['Underwater toward the sunk spot', [2, -3.2, 24], [7, -4.4, 13], 22],
    ['Top-down on the water', [7, 16, 13.2], [7, 0, 13], 24],
    ['Rescue bank', [-12, 1.8, 16], [-19.5, .6, 10], 24],
    ['Bridge from below (crowd at the rail)', [5, .8, 16], [3, TOP + 1.3, 5.6], 22],
  ],
  spots: {
    deckLane: [0, TOP, 2], sidewalkNorth: [-10, TOP + .2, 5], sidewalkSouth: [-10, TOP + .2, -5], railGap: [7, TOP + .2, 5.9],
    busSink: [7, DEPTH, 13], waterSurfaceAtSink: [7, 0, 13], rescueBank: [-19.5, .25, 10], crowdAtRail: [2, TOP + .2, 5.2],
    phoneToss: [-6, TOP + .2, 5.5], westEnd: [-PLATEAU - 4, TOP, 3], eastEnd: [PLATEAU + 4, TOP, 3],
  },
  notes: 'Water surface y = 0 (double-sided, see-through), riverbed y = −6, deck top y = 6. Swap the railing props for the crash. Underwater shots: put the camera below y = 0 and use the editor\'s underwater look.',
  extra: {water: {surface: 0, bed: DEPTH, halfWidth: RIVER}, deckTop: TOP, railGap: RAIL_GAP},
});
