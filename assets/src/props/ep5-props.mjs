// First-draft props for episodes/ep5 (lightweight; the owner improves them later under the same ids).
//   node assets/src/props/ep5-props.mjs
// Everything small is oversized so it reads in a 9:16 frame. No artwork: the photo faces are stacked flat boxes.
import { T, mat, group, block, box, cyl, mesh, writeProp } from '../../../tools/asset-kit.mjs';
const PI = Math.PI, tags = (...t) => ['ep5', ...t];

// one school photo lying flat: white border, blue backdrop, a blocky kid (shirt, head, hair). Layers rise 2 mm each, so no two faces share a plane.
const KIDS = [['#f2c79a', '#2a1c14', '#d8443c'], ['#c98f62', '#111111', '#3f8f4f'], ['#f5d3b0', '#d9a441', '#7a4fc0'], ['#8d5a3a', '#1a1210', '#e39a2d'], ['#f0c8a0', '#a8431f', '#2f6fd0']];
function photo(g, k, x = 0, y = 0, z = 0, ry = 0) { const p = group('photo' + k, g, [x, y, z], [0, ry, 0]), [skin, hair, shirt] = KIDS[k % KIDS.length], L = (w, d, cx, cz, i, m) => block(p, w, 0.002, d, cx, 0.008 + i * 0.002, cz, m);
  block(p, 0.3, 0.008, 0.38, 0, 0, 0, mat('ep5-photo-paper', '#f6f3ea'));
  L(0.26, 0.3, 0, -0.025, 0, mat('ep5-photo-sky', '#6fb2e8'));
  L(0.2, 0.09, 0, 0.08, 1, mat('ep5-shirt-' + shirt, shirt)); L(0.13, 0.12, 0, -0.02, 2, mat('ep5-skin-' + skin, skin));
  L(0.15, 0.05, 0, -0.085, 3, mat('ep5-hair-' + hair, hair)); for (const sx of [-1, 1]) L(0.02, 0.02, sx * 0.03, -0.03, 3, mat('ep5-eye', '#141414'));
  L(0.05, 0.012, 0, 0.012, 3, mat('ep5-eye', '#141414')); return p; }
for (let k = 0; k < 2; k++) { const id = k ? 'school-photo-b' : 'school-photo', g = group(id); photo(g, k ? 2 : 0);
  await writeProp({ id, label: 'School photo lying flat (oversized), ' + (k ? 'blond kid, purple shirt' : 'dark-haired kid, red shirt'), tags: tags('photo', 'school photo', 'picture', 'card'), notes: '0.3 x 0.38 m, lies flat, picture faces up, head toward -Z. Slide it across a table with a place/to key. Draft.', root: g }); }
{ const g = group('school-photo-fan'); for (let i = 0; i < 5; i++) photo(g, i, (i - 2) * 0.17, i * 0.011, Math.abs(i - 2) * 0.03, (2 - i) * 0.22);
  await writeProp({ id: 'school-photo-fan', label: 'Five school photos fanned out on a table like a hand of cards', tags: tags('photo', 'school photo', 'cards', 'fan'), notes: 'About 0.95 m wide, lies flat. Draft.', root: g }); }

// card table: green felt top at 0.86 m, 1.1 x 0.8 m
{ const g = group('card-table'), wood = mat('ep5-table-wood', '#7a5230'), felt = mat('ep5-felt', '#2f7d4f');
  block(g, 1.1, 0.05, 0.8, 0, 0.8, 0, wood); block(g, 1.0, 0.012, 0.7, 0, 0.85, 0, felt);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) block(g, 0.06, 0.8, 0.06, sx * 0.48, 0, sz * 0.33, wood);
  await writeProp({ id: 'card-table', label: 'Small card table with a green felt top', tags: tags('table', 'card table', 'felt', 'games'), notes: '1.1 x 0.8 m, top at 0.862 m. Draft.', root: g }); }

// garden hose: a coil on the grass, and a nozzle for the hand (tip up in the file; the grip turns it to point down the arm)
{ const g = group('hose-coil'), green = mat('ep5-hose', '#2f9a4a'), brass = mat('ep5-brass', '#c79a3c', { metal: 0.5, rough: 0.45 });
  for (let i = 0; i < 4; i++) mesh(g, new T.TorusGeometry(0.34 - (i % 2) * 0.05, 0.035, 6, 20), green, [(i % 2) * 0.03, 0.035 + i * 0.062, 0], [PI / 2, 0, i * 0.5]);
  cyl(g, 0.035, 0.035, 0.5, 0.42, 0.036, 0.2, green, 8, [PI / 2, 0, 0.5]); cyl(g, 0.03, 0.05, 0.16, 0.56, 0.05, 0.42, brass, 8, [PI / 2, 0, 0.5]);
  await writeProp({ id: 'hose-coil', label: 'Green garden hose, coiled on the ground', tags: tags('hose', 'garden', 'water', 'coil'), notes: '0.8 m across, 0.28 m tall. Draft.', root: g }); }
{ const g = group('hose-nozzle'), green = mat('ep5-hose', '#2f9a4a'), brass = mat('ep5-brass', '#c79a3c', { metal: 0.5, rough: 0.45 });
  cyl(g, 0.045, 0.045, 0.3, 0, 0.15, 0, green, 8); cyl(g, 0.06, 0.06, 0.08, 0, 0.34, 0, brass, 10); cyl(g, 0.035, 0.07, 0.2, 0, 0.48, 0, brass, 10);
  await writeProp({ id: 'hose-nozzle', label: 'Garden hose nozzle with a short length of hose (oversized, for the hand)', tags: tags('hose', 'nozzle', 'water', 'held'), notes: '0.58 m long, tip at the top in the file. Grip points the tip away from the shoulder, so use it with a straight raised arm (point pose). Draft.', grip: { at: [0, 0.1, 0], r: [PI, 0, 0] }, root: g }); }

// bus ticket (oversized): hangs from the hand, face to +Z
{ const g = group('bus-ticket'), paper = mat('ep5-ticket', '#ffd84a', { glow: '#ffd84a', glowAmount: 0.45 }), ink = mat('ep5-ticket-ink', '#1f2a44'), red = mat('ep5-ticket-red', '#d8443c');
  box(g, 0.2, 0.4, 0.012, 0, 0.2, 0, paper);
  for (const s of [-1, 1]) { box(g, 0.2, 0.05, 0.004, 0, 0.36, s * 0.0085, ink); box(g, 0.13, 0.07, 0.004, 0, 0.23, s * 0.0085, ink); box(g, 0.04, 0.035, 0.004, -0.04, 0.19, s * 0.0095, red); box(g, 0.04, 0.035, 0.004, 0.04, 0.19, s * 0.0095, red);
    for (let i = 0; i < 3; i++) box(g, 0.14 - i * 0.03, 0.014, 0.004, 0, 0.12 - i * 0.035, s * 0.0085, ink); }
  await writeProp({ id: 'bus-ticket', label: 'Yellow bus ticket (oversized)', tags: tags('ticket', 'bus', 'paper', 'held'), notes: '0.2 x 0.4 m, both faces printed (a small bus shape, no text). Held by its top edge. Draft.', grip: { at: [0, 0.38, 0], r: [0, 0, 0] }, root: g }); }

// bus stop sign: a pole with a round blue plate (a bus shape, no text)
{ const g = group('bus-stop-sign'), pole = mat('ep5-pole', '#8b9096', { metal: 0.5, rough: 0.5 }), blue = mat('ep5-stop-blue', '#2a63c8'), white = mat('ep5-stop-white', '#f4f4f0'), dark = mat('ep5-stop-dark', '#1f2a44');
  cyl(g, 0.045, 0.045, 2.5, 0, 1.25, 0, pole, 8); cyl(g, 0.16, 0.2, 0.06, 0, 0.03, 0, pole, 10);
  cyl(g, 0.38, 0.38, 0.04, 0, 2.6, 0, blue, 20, [PI / 2, 0, 0]);
  for (const s of [-1, 1]) { box(g, 0.44, 0.24, 0.006, 0, 2.63, s * 0.024, white); box(g, 0.36, 0.08, 0.006, 0, 2.67, s * 0.028, dark); for (const sx of [-1, 1]) cyl(g, 0.045, 0.045, 0.008, sx * 0.13, 2.5, s * 0.026, dark, 10, [PI / 2, 0, 0]); }
  await writeProp({ id: 'bus-stop-sign', label: 'Bus stop sign: a pole with a round blue plate showing a bus', tags: tags('bus stop', 'sign', 'street', 'pole'), notes: '3 m tall, plate faces +Z and -Z. Draft.', root: g }); }
