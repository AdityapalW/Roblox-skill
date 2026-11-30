// Oceanfront penthouse and private dock. Metres, with the waterline at y = 0.
import {T, materials, group, box, block, cyl, mesh, bake, rng, writeSet} from '../set-kit.mjs';
import {ConvexGeometry} from 'three/addons/geometries/ConvexGeometry.js';

const mat = materials(), random = rng(12);
const stone = mat('Warm limestone', '#e7dfcc');
const fascia = mat('Balcony slab edge', '#a6b3b6');
const frame = mat('Charcoal window frame', '#283c47');
const glazing = mat('Blue window panels', '#4c7288', {rough: .22});
const glass = mat('Balcony glass', '#a7dbe3', {opacity: .20, side: T.DoubleSide});
const paving = mat('Promenade concrete', '#b4b9b3');
const deck = mat('Dock timber', '#906f52');
const seams = mat('Tile joints', '#c4bbac');
const leaf = mat('Agave leaves', '#3a735b');
const soil = mat('Planter soil', '#5c5040');
const water = mat('Ocean water', '#247f9d', {rough: .53, glow: '#237d99', glowAmount: .28});
const hullPaint = mat('Fleet ivory', '#f2ead9');
const navy = mat('Fleet navy', '#25445d');
const cabinGlass = mat('Fleet teal windows', '#538691', {rough: .37});
const teak = mat('Fleet warm teak', '#bd976e');
const mooring = mat('Mooring rope', '#dbc6a8');
const ripples = [
  mat('Soft sea streaks', '#52a3b4', {opacity: .46, glow: '#3f96a9', glowAmount: .32}),
  mat('Dark sea streaks', '#226d8c', {opacity: .37}),
];

const root = group('Waterfront balcony');
const tower = group('Oceanfront apartment tower', root);
const sea = group('Ocean and water reflections', root);
const marina = group('Private marina', root);

box(sea, 580, .12, 380, 0, -.06, -178, water);
for (let i = 0; i < 230; i++) {
  const x = (random() - .5) * 138, z = -5 - random() * 130;
  box(sea, .6 + random() * 4, .007, .04 + random() * .18, x, .009, z, ripples[i % 2], [0, random() * .22, 0]);
}
block(tower, 56, .64, 22, 0, 0, 5, paving);
block(tower, 12.8, 23.9, 9, 0, .64, 5.95, stone);
for (const floor of [2.2, 5.33, 8.46, 11.59, 14.72, 17.85, 21]) {
  for (const x of [-4.65, -1.55, 1.55, 4.65]) {
    box(tower, 2.8, 2.44, .12, x, floor + 1.22, 1.40, frame);
    for (const dx of [-.66, .66]) box(tower, 1.27, 2.25, .15, x + dx, floor + 1.24, 1.33, glazing);
  }
  if (floor < 21) {
    box(tower, 11.2, .27, 2.1, 0, floor - .135, .37, fascia);
    box(tower, 10.8, .88, .07, 0, floor + .48, -.66, glass);
    box(tower, 10.95, .055, .09, 0, floor + .93, -.66, frame);
  }
}
box(tower, 12.45, .36, 6.74, 0, 20.82, -1.91, stone);
box(tower, 12.52, .12, 6.78, 0, 20.58, -1.91, fascia);
for (let x = -5.6; x <= 5.6; x += .8) box(tower, .018, .004, 6.58, x, 21.002, -1.91, seams);
for (let z = -4.8; z <= 1; z += .8) box(tower, 12.26, .004, .018, 0, 21.002, z, seams);

const railing = group('Penthouse glass balustrade', root);
for (const x of [-6.14, -3.07, 0, 3.07, 6.14]) box(railing, .055, 1.04, .065, x, 21.52, -5.23, frame);
for (const x of [-4.605, -1.535, 1.535, 4.605]) {
  box(railing, 3.012, .85, .045, x, 21.49, -5.23, glass);
  box(railing, 3.08, .055, .08, x, 22.04, -5.23, frame);
}
for (const x of [-6.14, 6.14]) {
  box(railing, .045, .85, 6.46, x, 21.49, -1.94, glass);
  box(railing, .08, .055, 6.54, x, 22.04, -1.94, frame);
  for (const z of [-2, 1.33]) box(railing, .065, 1.04, .055, x, 21.52, z, frame);
}
for (const [x, z] of [[-4.6, -3.3], [4.9, -.55]]) {
  cyl(tower, .46, .32, .57, x, 21.285, z, frame, 12);
  cyl(tower, .42, .42, .025, x, 21.56, z, soil, 12);
  for (let i = 0; i < 7; i++) {
    const angle = i * Math.PI * 2 / 7;
    mesh(tower, new T.ConeGeometry(.17, .93, 3), leaf,
      [x + Math.cos(angle) * .24, 21.86, z + Math.sin(angle) * .24], [Math.sin(angle) * .72, 0, -Math.cos(angle) * .72]);
  }
}

function pier(name, x, z, width, length, rotation = 0) {
  const dock = group(name, marina, [x, 0, z], rotation);
  box(dock, width, .26, length, 0, .48, 0, deck);
  for (const dx of [-width / 2 + .2, width / 2 - .2]) {
    box(dock, .10, .06, length, dx, .62, 0, stone);
    for (let dz = -length / 2 + .4; dz < length / 2; dz += 3.8) {
      cyl(dock, .12, .12, 1.19, dx, .35, dz, frame, 8);
      cyl(dock, .15, .15, .07, dx, .98, dz, stone, 8);
    }
  }
}
pier('Access pier', -18.7, -15.3, 2.4, 19);
pier('Shared marina dock', -1.40, -24.55, 2.2, 36.9, Math.PI / 2);
for (const x of [-16.45, -5.40, 5.30, 15.65]) {
  pier('Berth finger', x, -30.1, .95, 9.1);
}

// One clean, tapered outline for each deck. Boat bows are at +Z.
const hullOutline = [[.68, -.50], [1, -.37], [1, .14], [.79, .32], [.42, .44], [.045, .50]];
const deckOutline = [[.82, -.50], [1, -.34], [1, .22], [.58, .50]];

function vesselLayer(boat, outline, width, length, centerZ, bottom, top, lowWidth, highWidth, material) {
  const points = [];
  for (const [y, scale] of [[bottom, lowWidth], [top, highWidth]]) {
    for (const [halfWidth, z] of outline) {
      for (const side of [-1, 1]) {
        points.push(new T.Vector3(side * halfWidth * width * scale / 2, y, centerZ + z * length));
      }
    }
  }
  return mesh(boat, new ConvexGeometry(points), material);
}

function mooredVessel(name, x, width, length, height) {
  const boat = group(name, root, [x, 0, -27.2 - length / 2]);
  vesselLayer(boat, hullOutline, width, length, 0, -.42, .22, .65, .89, navy);
  vesselLayer(boat, hullOutline, width, length, 0, .22, height, .89, 1, hullPaint);
  vesselLayer(boat, hullOutline, width * .96, length * .955, 0, height, height + .09, 1, 1, teak);
  for (const side of [-1, 1]) {
    const cleat = new T.Vector3(x + side * 1.2, .64, -25.27);
    const bow = new T.Vector3(x + side * .38, height + .10, -28);
    const midpoint = cleat.clone().lerp(bow, .5);
    cyl(marina, .045, .045, cleat.distanceTo(bow), ...midpoint.toArray(), mooring, 6)
      .quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), bow.sub(cleat).normalize());
  }
  return boat;
}

function cabin(boat, width, length, z, floor, height) {
  vesselLayer(boat, deckOutline, width, length, z, floor, floor + .29, 1, 1, hullPaint);
  vesselLayer(boat, deckOutline, width, length, z, floor + .29, floor + height - .13, 1, .92, cabinGlass);
  vesselLayer(boat, deckOutline, width * 1.05, length * 1.025, z, floor + height - .13, floor + height, 1, .94, hullPaint);
}

const liner = mooredVessel('Ivory cruise ship', -11.0, 8.5, 36, 2.85);
cabin(liner, 7.3, 26.5, -1.0, 2.94, 1.26);
cabin(liner, 6.8, 24.1, -1.3, 4.20, 1.28);
cabin(liner, 5.9, 20, -1.7, 5.48, 1.30);
cabin(liner, 4.8, 8.4, 5.6, 6.78, 1.26);
box(liner, 2.45, 1.85, 2.63, 0, 7.66, -6, navy, [-.16, 0, 0]);
box(liner, 2.49, .24, 2.68, 0, 8.46, -6.12, hullPaint, [-.16, 0, 0]);
box(liner, 3.0, .12, 4.1, 0, 2.95, 11.0, cabinGlass);

const yacht = mooredVessel('Stepped motor yacht', -.2, 6.6, 28, 1.73);
cabin(yacht, 5.45, 15.5, -1.35, 1.82, 1.63);
cabin(yacht, 4.35, 10.4, -.06, 3.45, 1.59);
cabin(yacht, 2.85, 5.4, -.55, 5.04, 1.08);
box(yacht, 2.9, .12, 3.5, 0, 1.84, -10.7, cabinGlass);
box(yacht, 1.8, .24, 1.1, 0, 6.24, -1.4, navy);

const cruiser = mooredVessel('Low-profile cruiser', 10.65, 7.15, 31, 1.62);
cabin(cruiser, 5.98, 19.4, -.2, 1.71, 1.53);
cabin(cruiser, 4.68, 11.1, 1.5, 3.24, 1.40);
vesselLayer(cruiser, deckOutline, 4.95, 11.3, 1.45, 4.64, 4.99, 1, .74, navy);
box(cruiser, 3.55, .38, 1.5, 0, 1.90, -10.5, hullPaint);

const rex = [1.22, 21, -4.1];
const cameras = [
  ['Balcony reveal', [1.30, 25.7, -2.65], [.85, 17.7, -11.5], 14.2],
  ['Phone call', [3.36, 22.85, -4.80], [1.22, 22.56, -4.1], 28],
  ['Oceanfront tower', [29, 24, -37], [0, 13, -5], 20],
];
bake(root);
await writeSet({
  dir: 'waterfront-balcony', Name: 'WaterfrontBalcony', id: 'waterfront-balcony',
  scene: root, cameras, lighting: 'Clear Day',
  spots: {rex, balconyFloor: [0, 21, -4.1]},
  notes: 'Penthouse with a 21 m oceanfront balcony and three stylized boats in adjacent berths.',
});
