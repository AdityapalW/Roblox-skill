// First-draft props for episodes/echoes (lightweight, plain boxes; the owner improves them later under the same ids).
//   node assets/src/props/echoes-props.mjs
import { T, mat, group, block, box, soft, cyl, plane, mesh, writeProp } from '../../../tools/asset-kit.mjs';
import './echo-figure.mjs';
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);
const upright = m => { const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); return m; };

// The hut and animated door also have a focused standalone export.
await import('./echoes-hut.mjs');

// The tin cans are built in echoes-fx.mjs.
// The wind trap (shimmer) and the fence sign have a focused standalone export.
await import('./echoes-fx.mjs');

// ── rusty-wheel: a 13 m Ferris wheel without its stand (the stand is in the dead-town set). Faces +Z; spin about z. ──
{ const g = group('rusty-wheel'), rust = mat('wheel-rust', '#8a4a2a'), dark = mat('wheel-rust-dark', '#5e3520'), R = 6.5, N = 12;
  const cols = ['#a8593a', '#7c8a5a', '#9a8a4a', '#6f6a7a'].map((c, i) => mat('wheel-cab-' + i, c));
  for (const zz of [-0.5, 0.5]) for (let i = 0; i < N * 2; i++) { const a = i / (N * 2) * Math.PI * 2; box(g, 2 * R * Math.sin(Math.PI / (N * 2)) + 0.05, 0.16, 0.16, Math.cos(a) * R, R + Math.sin(a) * R, zz, rust, [0, 0, a + Math.PI / 2]); }
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    for (const zz of [-0.5, 0.5]) box(g, R, 0.1, 0.1, c * R / 2, R + s * R / 2, zz, dark, [0, 0, a]);
    box(g, 0.12, 0.12, 1.1, c * R, R + s * R, 0, dark); box(g, 1.1, 0.9, 0.9, c * R, R + s * R - 0.65, 0, cols[i % 4]); box(g, 1.2, 0.08, 1.0, c * R, R + s * R - 0.15, 0, dark); }
  cyl(g, 0.45, 0.45, 1.3, 0, R, 0, dark, 12, [Math.PI / 2, 0, 0]);
  await writeProp({ id: 'rusty-wheel', label: 'Rusty Ferris wheel (wheel only, turns about its centre)', tags: ['echoes', 'ferris', 'wheel', 'fairground', 'rust', 'abandoned'], notes: 'Faces +Z. 13 m across; centre is 6.5 m up: give it pivot [0, 6.5, 0] and spinAxis z. Cabins are fixed to the rim (they do not hang). Draft.', root: g }); }

// ── gear-ring: what the guides left: packs, boots and lanterns in a ring of radius 16.5 (on the crater rim of dead-town). ──
{ const g = group('gear-ring'), packs = ['#3b5a8a', '#8a3b3b', '#5a6b3b', '#6b5a3b', '#444a55', '#a0783a'].map((c, i) => mat('ring-pack-' + i, c)), strap = mat('ring-strap', '#2c2c30'), boot = mat('ring-boot', '#3a2c22'), sole = mat('ring-sole', '#1d1a18'), tin = mat('ring-lantern', '#5f6468', { metal: 0.4, rough: 0.5 }), glass = mat('ring-glass', '#cfd6c8', { opacity: 0.6 });
  const N = 54;
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2 + rr(-0.03, 0.03), r = 16.5 + rr(-0.8, 0.8), it = group('item', g, [Math.sin(a) * r, 0, Math.cos(a) * r], [0, a + Math.PI + rr(-0.6, 0.6), 0]), k = i % 3; it.scale.setScalar(1.7);   // oversized so the ring reads from the rim
    if (k === 0) { soft(it, 0.5, 0.62, 0.32, 0, 0.31, 0, packs[i % 6], 0.08); soft(it, 0.36, 0.26, 0.1, 0, 0.22, 0.2, packs[(i + 2) % 6], 0.04); for (const s of [-1, 1]) box(it, 0.07, 0.5, 0.04, s * 0.15, 0.34, -0.17, strap); if (i % 2) it.rotation.x = -1.2, it.position.y = 0.16; }
    else if (k === 1) for (const s of [-1, 1]) { const b = group('boot', it, [s * 0.16, 0, 0], [0, s * 0.2, i % 4 === 1 && s > 0 ? 1.45 : 0]); block(b, 0.16, 0.34, 0.18, 0, 0.05, -0.06, boot); block(b, 0.16, 0.14, 0.36, 0, 0.05, 0.03, boot); block(b, 0.18, 0.05, 0.38, 0, 0, 0.03, sole); }
    else { block(it, 0.2, 0.04, 0.2, 0, 0, 0, tin); block(it, 0.16, 0.24, 0.16, 0, 0.04, 0, glass); block(it, 0.2, 0.05, 0.2, 0, 0.28, 0, tin); box(it, 0.18, 0.02, 0.02, 0, 0.42, 0, tin); for (const s of [-1, 1]) box(it, 0.02, 0.12, 0.02, s * 0.09, 0.37, 0, tin); } }
  await writeProp({ id: 'gear-ring', label: 'Ring of left-behind gear: 18 packs, 18 pairs of boots, 18 lanterns', tags: ['echoes', 'backpack', 'boots', 'lantern', 'gear', 'ring'], notes: 'Radius about 16.5 m, centred on its own origin: place it at the dead-town crater centre (0, 0, -75). Draft.', root: g }); }

// ── pack-red-cans: dad's backpack, open, full of red cans. 0.75 m. ──
{ const g = group('pack-red-cans'), canvas = mat('dadpack-canvas', '#6b5a3b'), flap = mat('dadpack-flap', '#57492f'), strap = mat('dadpack-strap', '#2c2c30'), red = mat('dadpack-can', '#c8302a', { metal: 0.4, rough: 0.5 }), rim = mat('dadpack-rim', '#8d9296', { metal: 0.6, rough: 0.4 });
  soft(g, 0.62, 0.6, 0.4, 0, 0.3, 0, canvas, 0.08); soft(g, 0.44, 0.26, 0.12, 0, 0.2, 0.24, flap, 0.04); box(g, 0.62, 0.05, 0.4, 0, 0.66, -0.26, flap, [-1.0, 0, 0]);
  for (const s of [-1, 1]) box(g, 0.08, 0.5, 0.04, s * 0.18, 0.32, -0.21, strap);
  for (const [x, z, t] of [[-0.17, 0.05, 0.15], [0.02, -0.04, -0.1], [0.19, 0.06, 0.2], [-0.06, 0.1, -0.25]]) { cyl(g, 0.085, 0.085, 0.22, x, 0.67, z, red, 12, [t, 0, t * 0.6]); cyl(g, 0.088, 0.088, 0.02, x, 0.775, z + t * 0.1, rim, 12, [t, 0, t * 0.6]); }
  await writeProp({ id: 'pack-red-cans', label: "Dad's backpack, open, full of red cans", tags: ['echoes', 'backpack', 'pack', 'cans', 'red'], notes: 'Front faces +Z. Draft.', root: g }); }

