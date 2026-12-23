// First-draft props for episodes/ep4 (lightweight; the owner improves them later under the same ids).
//   node assets/src/props/ep4-props.mjs        art: ~/Documents/Higgsfield/roblox-shorts/kit/py assets/src/art/ep4_lantern.py
// The lantern is oversized (0.62 m) so it reads in a 9:16 frame and in a hand. Glow is nested see-through shells in warm gold.
import { T, mat, group, block, box, soft, cyl, plane, mesh, writeProp } from '../../../tools/asset-kit.mjs';
const upright = m => { const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); return m; };
const PI = Math.PI, tags = (...t) => ['ep4', ...t];
const brass = mat('ep4-brass', '#b8893a', { metal: 0.55, rough: 0.45 }), brassDark = mat('ep4-brass-dark', '#7d5a22', { metal: 0.5, rough: 0.55 });
const wax = mat('ep4-wax', '#f1e6c8'), wick = mat('ep4-wick', '#1a1613');

// state: 'lit' | 'low' | 'dark'. Base 0.3 square, body to 0.44, roof to 0.54, ring handle to 0.62. Grip is the ring.
async function lantern(id, label, state, notes) { const g = group(id), lit = state !== 'dark', ch = state === 'low' ? 0.045 : state === 'dark' ? 0.12 : 0.2;
  const glass = lit ? mat('ep4-glass-lit', '#ffd27a', { opacity: 0.3, glow: '#ffa832', glowAmount: 1.3, side: T.DoubleSide }) : mat('ep4-glass-dark', '#9aa3a8', { opacity: 0.22, side: T.DoubleSide });
  block(g, 0.3, 0.045, 0.3, 0, 0, 0, brass); block(g, 0.24, 0.02, 0.24, 0, 0.045, 0, brassDark);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) block(g, 0.026, 0.36, 0.026, sx * 0.125, 0.065, sz * 0.125, brass);
  for (const [x, z, r] of [[0, 0.124, 0], [0, -0.124, 0], [0.124, 0, PI / 2], [-0.124, 0, PI / 2]]) box(g, 0.224, 0.34, 0.006, x, 0.245, z, glass, [0, r, 0]);
  block(g, 0.3, 0.03, 0.3, 0, 0.425, 0, brass); mesh(g, new T.ConeGeometry(0.2, 0.1, 4), brassDark, [0, 0.505, 0], [0, PI / 4, 0]);
  mesh(g, new T.TorusGeometry(0.05, 0.012, 6, 14), brass, [0, 0.585, 0]);
  cyl(g, 0.045, 0.05, ch, 0, 0.065 + ch / 2, 0, wax, 10); cyl(g, 0.006, 0.006, 0.03, 0, 0.08 + ch, 0, wick, 5);
  if (lit) { const fy = 0.125 + ch;
    mesh(g, new T.ConeGeometry(0.03, 0.09, 8), mat('ep4-flame', '#fff1c2', { glow: '#ffd070', glowAmount: 2.2 }), [0, fy, 0]);
    mesh(g, new T.SphereGeometry(0.035, 10, 8), mat('ep4-flame-core', '#ffffff', { glow: '#ffe9b0', glowAmount: 3 }), [0, fy - 0.03, 0]);
    for (const [r, o, i] of [[0.11, 0.3, 'a'], [0.2, 0.16, 'b'], [0.36, 0.08, 'c']]) mesh(g, new T.SphereGeometry(Math.min(r, Math.max(fy - 0.02, 0.3) - 0.025), 14, 10), mat('ep4-halo-' + i + state, '#ffcf70', { opacity: o, glow: '#ffa63a', glowAmount: 1.5, side: T.FrontSide }), [0, Math.max(fy - 0.02, 0.3), 0]); }
  await writeProp({ id, label, tags: tags('lantern', 'lamp', 'candle', 'brass', 'grave', ...(lit ? ['glow', 'light'] : ['dark'])), notes: `0.3 m square, 0.62 m tall (oversized), ring handle on top. ${notes} Draft.`, grip: { at: [0, 0.6, 0], r: [0, 0, 0] }, root: g }); }
await lantern('lantern-lit', 'Brass grave lantern, lit (warm glow)', 'lit', 'Glow shells reach 0.36 m from the flame; the model lights nothing itself.');
await lantern('lantern-low', 'Brass grave lantern, lit, one inch of candle left', 'low', 'Same as lantern-lit with a stub of candle.');
await lantern('lantern-dark', 'Brass grave lantern, dark (burnt wick)', 'dark', 'No glow. Stands on a headstone or the ground.');

// the underside of the lantern, as an insert: an upright brass plate 0.5 m, facing +Z, with four feet. One per name.
async function base(id, label, art) { const g = group(id); block(g, 0.5, 0.5, 0.05, 0, 0, 0, brassDark); upright(plane(g, 0.46, 0.46, 0, 0.25, 0.0262, mat('art:' + art, '#b8893a')));
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) mesh(g, new T.SphereGeometry(0.03, 8, 6), brass, [sx * 0.2, 0.25 + sy * 0.2, 0.04]);
  await writeProp({ id, label, tags: tags('lantern', 'name', 'brass', 'insert'), notes: 'Upright plate 0.5 x 0.5 m, front faces +Z: shoot it close as the lantern turned over. Draft.', grip: { at: [0, 0.25, 0], r: [0, 0, 0] }, root: g }); }
await base('lantern-base-ada', 'Underside of a lantern: the name ADA scratched in brass', 'lantern-base-ada');
await base('lantern-base-cal', 'Underside of a lantern: the name CAL scratched in brass', 'lantern-base-cal');
await base('lantern-base-liam', 'Underside of a lantern: the name LIAM scratched in brass', 'lantern-base-liam');

// smoke-curl: what is left when a flame dies. Dark, soft, see-through; scale it up and hide it with keys. 0.7 m.
{ const g = group('smoke-curl'); for (let i = 0; i < 9; i++) { const u = i / 8; mesh(g, new T.SphereGeometry(0.035 + u * 0.075, 10, 8), mat('ep4-smoke-' + (i % 3), ['#3a3a40', '#4a4a52', '#2c2c32'][i % 3], { opacity: 0.34 - u * 0.24 }), [Math.sin(u * 5) * 0.07 * (0.4 + u), 0.04 + u * 0.56, Math.cos(u * 4) * 0.04 * u]); }
  await writeProp({ id: 'smoke-curl', label: 'A thin curl of dark smoke from a snuffed candle', tags: tags('smoke', 'effect', 'flame', 'out'), notes: '0.7 m tall, see-through, dark. Place it over the wick for under a second. Draft.', root: g }); }

// toast-plate and sour-worms-bag (both oversized)
{ const g = group('toast-plate'), plateM = mat('ep4-plate', '#f4f1ea'), crust = mat('ep4-crust', '#a8672a'), crumb = mat('ep4-crumb', '#e9c27a');
  cyl(g, 0.21, 0.15, 0.03, 0, 0.015, 0, plateM, 18); for (const [x, r] of [[-0.05, 0.25], [0.06, -0.3]]) { box(g, 0.18, 0.03, 0.18, x, 0.047 + (x > 0 ? 0.031 : 0), 0, crust, [0, r, 0]); box(g, 0.15, 0.004, 0.15, x, 0.064 + (x > 0 ? 0.031 : 0), 0, crumb, [0, r, 0]); }
  await writeProp({ id: 'toast-plate', label: 'Plate with two slices of toast', tags: tags('toast', 'plate', 'breakfast', 'food'), notes: '0.42 m across (oversized). Draft.', grip: { at: [0.16, 0.01, 0], r: [0, 0, 0] }, root: g }); }
{ const g = group('sour-worms-bag'), bag = mat('ep4-bag', '#3fd04a'), band = mat('ep4-bag-band', '#ff4fa3'), top = mat('ep4-bag-top', '#f6f24a');
  soft(g, 0.3, 0.36, 0.1, 0, 0.18, 0, bag, 0.04); box(g, 0.3, 0.05, 0.02, 0, 0.385, 0, top); box(g, 0.302, 0.09, 0.102, 0, 0.2, 0, band);
  for (const [x, y, c] of [[-0.08, 0.1, '#ff8a1f'], [0.04, 0.08, '#35c8ff'], [0.09, 0.3, '#ff4fa3'], [-0.06, 0.31, '#f6f24a']]) mesh(g, new T.TorusGeometry(0.03, 0.011, 5, 10, 4.4), mat('ep4-worm-' + c, c), [x, y, 0.056]);
  await writeProp({ id: 'sour-worms-bag', label: 'Bag of sour worms, neon green', tags: tags('candy', 'sweets', 'sour worms', 'bag', 'shop'), notes: '0.3 x 0.41 m (oversized), front faces +Z. Draft.', grip: { at: [0, 0.36, 0], r: [0, 0, 0] }, root: g }); }
