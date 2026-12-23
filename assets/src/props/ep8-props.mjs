// First-draft props for episodes/ep8 "Table for Two" (lightweight; the owner improves them later under the same ids).
//   node assets/src/props/ep8-props.mjs
// Small things are oversized so they read in a 9:16 frame. No artwork: the sign's letters and the sketchbook drawing are built from thin boxes.
// Layers that sit on another face rise 2 mm or more, so no two faces share a plane (no flicker).
import { T, mat, group, block, box, cyl, mesh, writeProp } from '../../../tools/asset-kit.mjs';
const PI = Math.PI, H = PI / 2, tags = (...t) => ['ep8', ...t];
const RED = '#c8282e', WOOD = '#a77a4c', WOOD_D = '#7d5632', CREAM = '#f1e3c4';

// ── red umbrella, closed: hook handle at the top, tip at the bottom. Carried at the side by the hook.
{ const g = group('umbrella-red-closed'), red = mat('ep8-umb-red', RED), dark = mat('ep8-umb-dark', '#2a1d16'), steel = mat('ep8-umb-steel', '#9aa0a6', { metal: 0.6, rough: 0.4 });
  cyl(g, 0.012, 0.012, 0.08, 0, 0.04, 0, steel, 8);                       // tip
  cyl(g, 0.07, 0.025, 0.62, 0, 0.39, 0, red, 10);                          // furled canopy
  box(g, 0.02, 0.08, 0.15, 0, 0.5, 0.0, red, [0, 0, 0.0]);                 // the strap, wrapped
  cyl(g, 0.015, 0.015, 0.16, 0, 0.78, 0, steel, 8);                        // shaft above the canopy
  cyl(g, 0.026, 0.026, 0.12, 0, 0.91, 0, dark, 10);                        // grip
  mesh(g, new T.TorusGeometry(0.06, 0.022, 8, 16, PI), dark, [0.06, 0.97, 0], [0, 0, 0]);   // the hook, opening to +x
  await writeProp({ id: 'umbrella-red-closed', label: 'Red umbrella, closed, hooked handle', tags: tags('umbrella', 'red umbrella', 'closed', 'held'),
    notes: '1.05 m tall, hook at the top. Carried at the side by the hook (grip). Lying down: place with r [0, 0, PI/2]. Draft.', grip: { at: [0, 0.93, 0], r: [0, 0, 0] }, root: g }); }

// ── red umbrella, open: pole base at y 0, canopy 1.9 m across at 2.1 to 2.5 m. Stands through the cart counter's hole (counter top 1.0 m).
{ const g = group('umbrella-red-open'), red = mat('ep8-umb-red', RED), white = mat('ep8-umb-white', '#f4efe6'), wood = mat('ep8-umb-pole', '#d9cbb2');
  cyl(g, 0.03, 0.03, 2.45, 0, 1.225, 0, wood, 10);
  const can = mesh(g, new T.ConeGeometry(0.95, 0.42, 16, 1, true), red, [0, 2.31, 0]); can.material.side = T.DoubleSide;
  mesh(g, new T.CylinderGeometry(0.965, 0.975, 0.07, 16, 1, true), white, [0, 2.1, 0]).material.side = T.DoubleSide;   // thin white band round the rim (an open band, so the red shows from below)
  cyl(g, 0.05, 0.05, 0.1, 0, 2.56, 0, white, 10);                         // finial
  await writeProp({ id: 'umbrella-red-open', label: 'Big red umbrella, open, on a tall pole (cart umbrella)', tags: tags('umbrella', 'red umbrella', 'open', 'parasol', 'shade'),
    notes: 'Pole base at y 0, 2.6 m tall, canopy 1.95 m across. Stand it through the noodle cart hole: put its base on the cart\'s floor (cart at y, umbrella at the same x, z). Draft.', root: g }); }

// ── noodle cart: a wooden counter on two wheels, round hole in the middle of the top (for the umbrella pole), small stove on the left.
// Counter 1.8 x 0.95 m, top at 1.0 m. Front (customer side, stools) faces +Z. States: bare (raw wood, rusty stove), half (front half painted), done (painted).
function cart(id, state) {
  const g = group(id), done = state === 'done', half = state === 'half';
  const body = mat(`ep8-cart-body-${state}`, done ? CREAM : WOOD), raw = mat('ep8-cart-raw', WOOD), trim = mat(`ep8-cart-trim-${state}`, done ? RED : WOOD_D),
    wheel = mat(`ep8-cart-wheel-${state}`, done ? RED : '#6a4a2c'), rust = mat(done ? 'ep8-stove' : 'ep8-stove-rust', done ? '#3b3f44' : '#7a4a2a', { metal: 0.3, rough: 0.8 }),
    hub = mat('ep8-hub', '#4a4f55', { metal: 0.5, rough: 0.5 }), paint = mat('ep8-cart-body-done', CREAM), red = mat('ep8-cart-trim-done', RED);
  block(g, 1.7, 0.72, 0.85, 0, 0.22, 0, body);                            // body box, floor at 0.22
  if (half) { block(g, 0.85, 0.722, 0.004, -0.425, 0.22, 0.427, paint); block(g, 0.85, 0.06, 0.004, -0.425, 0.86, 0.431, red); }   // left half of the front painted
  // the counter top with a round hole at (0, 1.0, 0): four slabs round a 0.16 m square, a ring to round it off
  const top = done ? mat('ep8-cart-top-done', '#c08a4e') : raw, y0 = 0.94, t = 0.06;
  block(g, 1.8, t, 0.395, 0, y0, -0.2775, top); block(g, 1.8, t, 0.395, 0, y0, 0.2775, top);
  block(g, 0.82, t, 0.16, -0.49, y0, 0, top); block(g, 0.82, t, 0.16, 0.49, y0, 0, top);
  mesh(g, new T.RingGeometry(0.05, 0.08, 16), mat('ep8-hole-rim', '#3a2a1c'), [0, y0 + t + 0.002, 0], [-H, 0, 0]);
  block(g, 1.74, 0.05, 0.04, 0, 0.86, 0.445, trim);                       // trim strip along the front
  // wheels on the short sides
  for (const s of [-1, 1]) { cyl(g, 0.34, 0.34, 0.07, s * 0.9, 0.34, 0.05, wheel, 18, [0, 0, H]); cyl(g, 0.08, 0.08, 0.1, s * 0.9, 0.34, 0.05, hub, 10, [0, 0, H]);
    for (let k = 0; k < 4; k++) box(g, 0.02, 0.6, 0.03, s * 0.94, 0.34, 0.05, wheel, [k * PI / 4, 0, 0]); }
  // push handles out the back
  for (const s of [-1, 1]) box(g, 0.05, 0.05, 0.6, s * 0.6, 0.86, -0.72, trim);
  box(g, 1.25, 0.05, 0.05, 0, 0.86, -1.0, trim);
  // the stove: a small box with a burner ring, left side of the counter
  block(g, 0.42, 0.18, 0.32, -0.6, 1.0, -0.12, rust); cyl(g, 0.1, 0.1, 0.02, -0.6, 1.19, -0.12, hub, 14);
  // a post at the back for the sign
  block(g, 0.05, 1.0, 0.05, 0.75, 1.0, -0.4, trim);
  return g;
}
for (const [id, state, label] of [['noodle-cart-bare', 'bare', 'Noodle cart, unfinished: bare wood, rusty stove'], ['noodle-cart-half', 'half', 'Noodle cart, half painted'], ['noodle-cart', 'done', 'Noodle cart, finished: cream and red, red wheels']])
  await writeProp({ id, label, tags: tags('cart', 'noodle cart', 'food cart', 'stall', state),
    notes: 'Counter 1.8 x 0.95 m, top at 1.0 m, customer side +Z; push handles out the back make the model 1.5 m deep. After the engine recentres it, the round hole for umbrella-red-open is 0.275 m in front of the placed point (rotate that with ry) and the cart floor is at y + 0.22. Stove on the left (-X), sign post 0.75 m right and 0.125 m behind the placed point. Same footprint in all three states. Draft.', root: cart(id, state) });

// ── stool for the cart, seat top 0.55 m
{ const g = group('cart-stool'), wood = mat('ep8-stool', '#b88a58'), dark = mat('ep8-stool-leg', WOOD_D);
  cyl(g, 0.2, 0.2, 0.05, 0, 0.525, 0, wood, 16); for (const a of [0, 1, 2, 3]) box(g, 0.04, 0.5, 0.04, 0.13 * Math.cos(a * H + 0.78), 0.25, 0.13 * Math.sin(a * H + 0.78), dark);
  block(g, 0.3, 0.03, 0.03, 0, 0.18, 0, dark);
  await writeProp({ id: 'cart-stool', label: 'Round wooden stool', tags: tags('stool', 'seat', 'cart'), notes: 'Seat top 0.55 m, 0.4 m across. Sit at y = 0.39 (seat - 0.16). Draft.', root: g }); }

// ── the cart sign: a board reading "LUNA & DAD'S" in red block letters (5 x 7 cells), hung from a bar
const FONT = { L: ['10000','10000','10000','10000','10000','10000','11111'], U: ['10001','10001','10001','10001','10001','10001','01110'],
  N: ['10001','11001','10101','10011','10001','10001','10001'], A: ['01110','10001','10001','11111','10001','10001','10001'],
  D: ['11110','10001','10001','10001','10001','10001','11110'], S: ['01111','10000','10000','01110','00001','00001','11110'],
  '&': ['01100','10010','10100','01000','10101','10010','01101'], "'": ['1','1','1','0','0','0','0'], ' ': ['00','00','00','00','00','00','00'] };
{ const g = group('cart-sign'), wood = mat('ep8-sign-wood', WOOD_D), face = mat('ep8-sign-face', '#efe2c2'), ink = mat('ep8-sign-ink', '#b3202a');
  block(g, 0.04, 0.04, 0.04, 0, 0.52, 0, wood); box(g, 0.9, 0.04, 0.04, 0, 0.5, 0, wood);
  box(g, 0.86, 0.34, 0.04, 0, 0.26, 0, wood); box(g, 0.8, 0.28, 0.004, 0, 0.26, 0.022, face);
  const text = "LUNA & DAD'S", cols = [...text].reduce((n, c) => n + FONT[c][0].length + 1, -1), cell = Math.min(0.74 / cols, 0.2 / 7);
  let x0 = -cols * cell / 2;
  for (const c of text) { const rows = FONT[c]; rows.forEach((r, j) => [...r].forEach((b, i) => { if (b === '1') box(g, cell * 0.92, cell * 0.92, 0.006, x0 + (i + 0.5) * cell, 0.26 + (3 - j) * cell, 0.027, ink); })); x0 += (rows[0].length + 1) * cell; }
  await writeProp({ id: 'cart-sign', label: 'Hanging board sign reading "LUNA & DAD\'S"', tags: tags('sign', 'board', 'cart sign'),
    notes: '0.9 x 0.56 m, face to +Z, red block letters on cream. Hang it from the cart post. Draft.', root: g }); }

// ── noodle bowl: red-rimmed white bowl of noodles with chopsticks, 0.3 m across (oversized)
function bowl(g, x = 0, z = 0) { const b = group('bowl', g, [x, 0, z]), white = mat('ep8-bowl', '#f4f1ea'), red = mat('ep8-bowl-red', RED), broth = mat('ep8-broth', '#d9a24e'), noodle = mat('ep8-noodle', '#f3dd9a'), green = mat('ep8-scallion', '#5aa548'), stick = mat('ep8-chopstick', '#3a2618');
  cyl(b, 0.15, 0.08, 0.12, 0, 0.06, 0, white, 18); cyl(b, 0.152, 0.152, 0.02, 0, 0.115, 0, red, 18);
  cyl(b, 0.135, 0.135, 0.01, 0, 0.11, 0, broth, 18);
  for (let i = 0; i < 6; i++) mesh(b, new T.TorusGeometry(0.03 + (i % 3) * 0.025, 0.008, 5, 14), noodle, [0.01 * i - 0.03, 0.118, 0.012 * (i % 2)], [-H, 0, i]);
  for (let i = 0; i < 4; i++) box(b, 0.02, 0.006, 0.02, -0.05 + i * 0.03, 0.124, -0.05, green);
  for (const s of [-1, 1]) box(b, 0.012, 0.012, 0.34, s * 0.02 + 0.06, 0.15, 0.02, stick, [0.12, 0.3, 0]);
  return b; }
{ const g = group('noodle-bowl'); bowl(g);
  await writeProp({ id: 'noodle-bowl', label: 'Bowl of noodles with chopsticks (oversized)', tags: tags('bowl', 'noodles', 'ramen', 'food'), notes: '0.3 m across, 0.13 m tall. Put on a counter top. Draft.', root: g }); }
// steam over a bowl: three soft see-through wisps (no hard edges)
{ const g = group('noodle-steam'), s = mat('ep8-steam', '#ffffff', { opacity: 0.28 });
  for (let i = 0; i < 3; i++) { const w = mesh(g, new T.CylinderGeometry(0.02, 0.045, 0.42, 8, 1, true), s, [(i - 1) * 0.06, 0.21 + i * 0.03, (i % 2) * 0.03], [0, 0, (i - 1) * 0.25]); w.material.side = T.DoubleSide; w.material.depthWrite = false; }
  await writeProp({ id: 'noodle-steam', label: 'Steam rising from a bowl (see-through wisps)', tags: tags('steam', 'hot', 'food'), notes: '0.5 m tall. Put on top of noodle-bowl (y + 0.12). Draft.', root: g }); }

// ── bamboo steamer of dumplings, lid off, one dumpling split open (oversized)
{ const g = group('dumpling-steamer'), bam = mat('ep8-bamboo', '#d8b878'), band = mat('ep8-bamboo-band', '#a8854a'), dough = mat('ep8-dumpling', '#f6efe0'), fill = mat('ep8-dumpling-fill', '#c86b4a');
  cyl(g, 0.22, 0.22, 0.11, 0, 0.055, 0, bam, 20); cyl(g, 0.222, 0.222, 0.03, 0, 0.1, 0, band, 20);
  const P = [[0, 0], [0.1, 0.06], [-0.1, 0.06], [0.08, -0.09], [-0.08, -0.09], [0, 0.13]];
  P.forEach(([x, z], i) => { const d = mesh(g, new T.SphereGeometry(0.05, 10, 8, 0, PI * 2, 0, PI / 2), dough, [x, 0.112, z]); d.scale.set(1, 1.1, 1);
    if (i === 0) { d.scale.set(1.05, 0.7, 1); block(g, 0.03, 0.012, 0.05, 0, 0.13, 0, fill); } });
  await writeProp({ id: 'dumpling-steamer', label: 'Bamboo steamer of dumplings, one split open', tags: tags('dumplings', 'steamer', 'food', 'bamboo'), notes: '0.44 m across. The split one is in the middle. Draft.', root: g }); }

// ── paintbrush (oversized): bristles at the bottom, held by the handle top
{ const g = group('paintbrush'), wood = mat('ep8-brush-wood', '#c9743a'), ferrule = mat('ep8-brush-metal', '#b9bcc0', { metal: 0.6, rough: 0.4 }), bristle = mat('ep8-brush-red', RED);
  block(g, 0.07, 0.09, 0.025, 0, 0, 0, bristle); block(g, 0.075, 0.05, 0.03, 0, 0.09, 0, ferrule); cyl(g, 0.016, 0.02, 0.24, 0, 0.26, 0, wood, 8);
  await writeProp({ id: 'paintbrush', label: 'Paintbrush with red paint (oversized)', tags: tags('paintbrush', 'brush', 'paint', 'held'), notes: '0.38 m long, red-tipped bristles down. Held by the handle. Draft.', grip: { at: [0, 0.3, 0], r: [0, 0, 0] }, root: g }); }

// ── sketchbook: closed, and open on a drawing of the cart with two stools and a big red umbrella (drawn in thin layers, no artwork)
{ const g = group('sketchbook-closed'), cover = mat('ep8-book-cover', '#3d5a7a'), page = mat('ep8-book-page', '#f4efe2');
  block(g, 0.5, 0.05, 0.36, 0, 0, 0, page); block(g, 0.52, 0.012, 0.38, 0, 0.05, 0, cover); block(g, 0.52, 0.012, 0.38, 0, -0.012 + 0.012, 0, cover);
  await writeProp({ id: 'sketchbook-closed', label: 'Old sketchbook, closed, blue cover', tags: tags('sketchbook', 'book', 'notebook'), notes: '0.52 x 0.38 m, lies flat. Draft.', root: g }); }
{ const g = group('sketchbook-open'), cover = mat('ep8-book-cover', '#3d5a7a'), page = mat('ep8-book-page', '#f4efe2'), ink = mat('ep8-pencil', '#4a4a52'), red = mat('ep8-sketch-red', RED);
  block(g, 1.04, 0.012, 0.38, 0, 0, 0, cover); block(g, 0.5, 0.02, 0.35, -0.26, 0.012, 0, page); block(g, 0.5, 0.02, 0.35, 0.26, 0.012, 0, page);
  // right page drawing, seen from above with the top of the page at -Z: umbrella over a cart, two stools in front
  const L = (w, d, x, z, m) => block(g, w, 0.002, d, 0.26 + x, 0.034, z, m);
  L(0.3, 0.012, 0, 0.0, ink); L(0.3, 0.012, 0, 0.09, ink); L(0.012, 0.09, -0.144, 0.045, ink); L(0.012, 0.09, 0.144, 0.045, ink);    // cart box
  L(0.012, 0.16, 0, -0.07, ink);                                                                                                       // pole
  L(0.34, 0.05, 0, -0.14, red); L(0.26, 0.03, 0, -0.18, red); L(0.12, 0.02, 0, -0.205, red);                                          // umbrella canopy
  for (const s of [-1, 1]) { L(0.06, 0.012, s * 0.09, 0.12, ink); L(0.012, 0.03, s * 0.09, 0.14, ink); }                               // stools
  for (const s of [-1, 1]) L(0.05, 0.05, s * 0.17, 0.1, ink);                                                                          // wheels
  for (let i = 0; i < 4; i++) block(g, 0.32 - (i % 2) * 0.1, 0.002, 0.01, -0.26, 0.034, -0.1 + i * 0.06, ink);                          // notes on the left page
  await writeProp({ id: 'sketchbook-open', label: 'Sketchbook open on a drawing: the cart, two stools and a big red umbrella', tags: tags('sketchbook', 'drawing', 'book', 'open'),
    notes: '1.04 x 0.38 m open, lies flat; the drawing is on the right (+X) page with the umbrella toward -Z. Put on the cart counter. Draft.', root: g }); }

// ── order slips: one slip (held), and a stack. Lined paper with a few pencil "handwriting" strokes on the back.
function slip(g, x = 0, y = 0, z = 0, ry = 0) { const s = group('slip', g, [x, y, z], [0, ry, 0]), paper = mat('ep8-slip', '#fbf6e6'), line = mat('ep8-slip-line', '#9ab6d8'), pen = mat('ep8-slip-pen', '#2b2f44');
  block(s, 0.18, 0.004, 0.26, 0, 0, 0, paper);
  for (let i = 0; i < 5; i++) { block(s, 0.15, 0.001, 0.003, 0, 0.004, -0.09 + i * 0.045, line); block(s, 0.07 + ((i * 37) % 5) * 0.015, 0.001, 0.012, -0.03, 0.005, -0.1 + i * 0.045, pen); }
  return s; }
{ const g = group('order-slip'); const s = slip(g); s.rotation.x = -H; s.position.y = 0.13;
  await writeProp({ id: 'order-slip', label: 'One order slip with handwriting (oversized), standing up', tags: tags('slip', 'order slip', 'note', 'paper', 'held'),
    notes: '0.18 x 0.26 m, written side faces +Z. Held by its top edge (grip). Draft.', grip: { at: [0, 0.25, 0], r: [0, 0, 0] }, root: g }); }
{ const g = group('order-slips'); for (let i = 0; i < 9; i++) slip(g, (i % 3 - 1) * 0.006, i * 0.006, (i % 2) * 0.008, (i - 4) * 0.06);
  await writeProp({ id: 'order-slips', label: 'Stack of order slips, written on (oversized)', tags: tags('slips', 'order slips', 'stack', 'notes'), notes: '0.2 x 0.27 m, 0.06 m tall, lies flat. Draft.', root: g }); }

// ── ring box: closed and open (oversized, red velvet, a gold ring with a white stone)
function ringBox(open) { const g = group(open ? 'ring-box-open' : 'ring-box'), vel = mat('ep8-ringbox', '#8e1f2c'), inner = mat('ep8-ringbox-in', '#f2e7e9'), gold = mat('ep8-gold', '#d9b24a', { metal: 0.7, rough: 0.3 }), gem = mat('ep8-gem', '#ffffff', { glow: '#dff3ff', glowAmount: 0.6 });
  block(g, 0.14, 0.07, 0.12, 0, 0, 0, vel);
  if (open) { block(g, 0.12, 0.004, 0.1, 0, 0.07, 0, inner); box(g, 0.14, 0.12, 0.05, 0, 0.12, -0.075, vel, [-0.25, 0, 0]);
    mesh(g, new T.TorusGeometry(0.03, 0.008, 8, 18), gold, [0, 0.1, 0.0]); mesh(g, new T.OctahedronGeometry(0.014), gem, [0, 0.14, 0]); }
  else block(g, 0.142, 0.05, 0.122, 0, 0.07, 0, vel);
  return g; }
await writeProp({ id: 'ring-box', label: 'Ring box, closed, red velvet (oversized)', tags: tags('ring', 'ring box', 'proposal'), notes: '0.14 m. Held in the palm (grip at its bottom). Draft.', grip: { at: [0, 0.06, 0], r: [0, 0, 0] }, root: ringBox(false) });
await writeProp({ id: 'ring-box-open', label: 'Ring box, open, gold ring with a white stone (oversized)', tags: tags('ring', 'ring box', 'proposal', 'open'), notes: 'Lid open to -Z; the ring faces +Z. Draft.', grip: { at: [0, 0.06, 0], r: [0, 0, 0] }, root: ringBox(true) });

// ── a bunch of pulled noodles hanging from the hand (oversized)
{ const g = group('noodle-pull'), noodle = mat('ep8-noodle', '#f3dd9a');
  for (let i = 0; i < 7; i++) cyl(g, 0.009, 0.009, 0.6, (i - 3) * 0.018, 0.3, (i % 2) * 0.015, noodle, 5, [0, 0, (i - 3) * 0.03]);
  await writeProp({ id: 'noodle-pull', label: 'A bunch of long pulled noodles hanging from the hand', tags: tags('noodles', 'pull', 'dough', 'held'), notes: '0.6 m long, held at the top. Draft.', grip: { at: [0, 0.6, 0], r: [0, 0, 0] }, root: g }); }

// ── alley dressing: a wooden crate, and a lit lantern for the cart at night
{ const g = group('crate'), wood = mat('ep8-crate', '#9b7448'), dark = mat('ep8-crate-dark', '#6b4c2c');
  block(g, 0.6, 0.5, 0.5, 0, 0, 0, wood); for (const s of [-1, 1]) block(g, 0.62, 0.06, 0.04, 0, 0.1 + (s + 1) * 0.15, 0.252, dark);
  await writeProp({ id: 'crate', label: 'Wooden crate', tags: tags('crate', 'box', 'alley', 'storage'), notes: '0.6 x 0.5 x 0.5 m. Stack them. Draft.', root: g }); }
{ const g = group('paper-lantern'), glow = mat('ep8-lantern', '#ffb35c', { glow: '#ff9a3c', glowAmount: 1.2 }), cap = mat('ep8-lantern-cap', '#2a1d16');
  mesh(g, new T.SphereGeometry(0.16, 12, 10), glow, [0, 0.2, 0]).scale.set(1, 1.2, 1); cyl(g, 0.07, 0.07, 0.04, 0, 0.4, 0, cap, 10); cyl(g, 0.07, 0.07, 0.04, 0, 0.02, 0, cap, 10);
  await writeProp({ id: 'paper-lantern', label: 'Glowing red-orange paper lantern', tags: tags('lantern', 'light', 'glow', 'night'), notes: '0.42 m tall, self-lit. Hang from the cart sign post at night. Draft.', root: g }); }
