// First-draft props for episodes/ep3 (lightweight; the owner improves them later under the same ids).
//   node assets/src/props/ep3-props.mjs        art: ~/Documents/Higgsfield/roblox-shorts/kit/py assets/src/art/ep3_cards.py
// Small things are oversized on purpose so they read in a 9:16 frame (a card is 0.5 m tall).
import { T, mat, group, block, box, soft, cyl, plane, mesh, writeProp } from '../../../tools/asset-kit.mjs';
const upright = m => { const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); return m; };
const PI = Math.PI, tags = (...t) => ['ep3', ...t];
const cream = mat('ep3-card-cream', '#f6efdc'), edge = mat('ep3-card-edge', '#d9cfb4');

// ── cards: stand upright, face +Z, 0.38 x 0.5 m. One per state; swap with `visible` keys. ──
const CW = 0.38, CH = 0.5;
async function card(id, label, art, notes = '') { const g = group(id); block(g, CW, CH, 0.02, 0, 0, 0, cream);
  if (art) upright(plane(g, CW - 0.01, CH - 0.01, 0, CH / 2, 0.0115, mat('art:' + art, '#f6efdc')));
  else { box(g, 0.012, CH - 0.04, 0.004, CW / 2 - 0.02, CH / 2, 0.011, edge); box(g, 0.05, 0.05, 0.004, 0, CH / 2, 0.011, mat('ep3-card-seal', '#e8dcb8')); }
  await writeProp({ id, label, tags: tags('card', 'get well', 'paper'), notes: 'Upright, front faces +Z, 0.38 x 0.5 m (oversized). ' + notes + ' Draft.', grip: { at: [0, 0.08, 0], r: [0, 0, 0] }, root: g }); }
await card('card-folded', 'Get well card, folded shut (blank outside)', null, 'Lay it flat with rot [-1.57, 0, 0].');
await card('card-front', 'Get well card, front: teddy bear with a bandage', 'card-front');
await card('card-inside', 'Get well card, inside: "For Nana" and a pen signature', 'card-inside');
await card('card-crayon', 'Get well card, inside: "For Nana" signed in crayon', 'card-crayon');
await card('card-stamped', 'Get well card with a red name stamp across it', 'card-stamped');
await card('slip-front', 'Delivery slip, front, unsigned', 'slip-front');
await card('slip-signed', 'Delivery slip, front, signed', 'slip-signed');
await card('slip-back', 'Delivery slip, back: the same teddy and "For Nana"', 'slip-back');

// ── piles of folded cards, lying flat ──
async function pile(id, label, n, spread, notes) { const g = group(id); let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5);
  for (let i = 0; i < n; i++) box(g, CW, 0.022, CH, r() * spread, 0.011 + i * 0.0225, r() * spread, i % 3 ? cream : edge, [0, r() * 0.7, 0]);
  await writeProp({ id, label, tags: tags('card', 'pile', 'stack', 'paper'), notes: notes + ' Draft.', root: g }); }
await pile('card-pile-small', 'Three folded cards in a loose pile', 3, 0.05, 'Lies flat on a table.');
await pile('card-pile', 'Pile of twelve folded cards', 12, 0.08, 'Lies flat on a table.');
{ const g = group('card-drawer-fill'); let s = 9; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5);
  for (let i = 0; i < 46; i++) box(g, 0.02, 0.3, 0.34, -0.5 + i * 0.022, 0.15 + r() * 0.03, r() * 0.04, i % 4 ? cream : edge, [0, 0, r() * 0.25]);
  await writeProp({ id: 'card-drawer-fill', label: 'A drawer-full of cards standing on edge (a 1 m row)', tags: tags('card', 'drawer', 'row'), notes: '1.0 m long on x, 0.34 deep, 0.33 high. Sits in an open drawer or on a desk top. Draft.', root: g }); }

// ── name-stamp: wooden handle, block and red rubber. 0.34 m. Held by the knob. ──
{ const g = group('name-stamp'), wood = mat('ep3-stamp-wood', '#8a5a34'), dark = mat('ep3-stamp-dark', '#5c3a20'), red = mat('ep3-stamp-rubber', '#c22a22');
  block(g, 0.3, 0.03, 0.14, 0, 0, 0, red); block(g, 0.32, 0.09, 0.16, 0, 0.03, 0, dark); cyl(g, 0.035, 0.05, 0.14, 0, 0.19, 0, wood, 12); mesh(g, new T.SphereGeometry(0.065, 12, 8), wood, [0, 0.285, 0]);
  await writeProp({ id: 'name-stamp', label: 'Rubber name stamp with a wooden knob', tags: tags('stamp', 'rubber', 'desk'), notes: '0.34 m tall (oversized), rubber face down. Draft.', grip: { at: [0, 0.28, 0], r: [0, 0, 0] }, root: g }); }

// ── pen and crayon: 0.3 m, held upright in the fist ──
{ const g = group('pen-blue'), blue = mat('ep3-pen', '#2b4fa8'), tip = mat('ep3-pen-tip', '#d8d8dc', { metal: 0.6, rough: 0.4 });
  cyl(g, 0.022, 0.022, 0.24, 0, 0.17, 0, blue, 10); cyl(g, 0.022, 0.004, 0.05, 0, 0.025, 0, tip, 10); cyl(g, 0.024, 0.024, 0.03, 0, 0.3, 0, mat('ep3-pen-cap', '#1d1a18'), 10);
  await writeProp({ id: 'pen-blue', label: 'Blue pen (oversized, tip down)', tags: tags('pen', 'write', 'sign'), notes: '0.32 m, tip at the bottom. Draft.', grip: { at: [0, 0.2, 0], r: [0, 0, 0] }, root: g }); }
{ const g = group('crayon-red'), red = mat('ep3-crayon', '#d8392f'), wrap = mat('ep3-crayon-wrap', '#f2d9a0');
  cyl(g, 0.035, 0.035, 0.2, 0, 0.16, 0, red, 10); cyl(g, 0.037, 0.037, 0.11, 0, 0.16, 0, wrap, 10); cyl(g, 0.035, 0.008, 0.06, 0, 0.03, 0, red, 10);
  await writeProp({ id: 'crayon-red', label: 'Red crayon (oversized, tip down)', tags: tags('crayon', 'draw', 'child'), notes: '0.26 m. Draft.', grip: { at: [0, 0.16, 0], r: [0, 0, 0] }, root: g }); }

// ── nana-armchair: worn dusty-rose wing chair with a doily. Seat top at 0.55 m. Faces +Z. ──
{ const g = group('nana-armchair'), rose = mat('ep3-chair-rose', '#b8848a'), deep = mat('ep3-chair-deep', '#96666e'), wood = mat('ep3-chair-wood', '#4a3020'), lace = mat('ep3-chair-lace', '#f1ead8');
  soft(g, 1.0, 0.3, 0.9, 0, 0.4, 0, rose, 0.08); soft(g, 0.8, 0.14, 0.7, 0, 0.5, 0.05, deep, 0.06);
  soft(g, 1.0, 1.05, 0.22, 0, 1.0, -0.38, rose, 0.1); for (const s of [-1, 1]) { soft(g, 0.2, 0.5, 0.86, s * 0.5, 0.72, 0, rose, 0.09); soft(g, 0.16, 0.5, 0.3, s * 0.48, 1.25, -0.2, rose, 0.07); for (const z of [-0.36, 0.36]) block(g, 0.08, 0.25, 0.08, s * 0.42, 0, z, wood); }
  box(g, 0.5, 0.02, 0.26, 0, 1.535, -0.38, lace); box(g, 0.5, 0.2, 0.02, 0, 1.43, -0.265, lace);
  for (let i = 0; i < 9; i++) mesh(g, new T.SphereGeometry(0.035, 6, 4), deep, [-0.36 + (i % 3) * 0.36, 0.75 + ((i / 3) | 0) * 0.32, -0.265]);
  await writeProp({ id: 'nana-armchair', label: "Nana's armchair: worn dusty-rose wing chair with a lace doily", tags: tags('armchair', 'chair', 'seat', 'old', 'living room'), notes: 'Faces +Z. 1.2 m wide, 1.55 m tall, seat top at 0.57 m, 0.05 m forward of centre. Draft.', root: g }); }

// ── oven-mitt: covers the hand block. ──
{ const g = group('oven-mitt'), red = mat('ep3-mitt', '#c8452f'), cuff = mat('ep3-mitt-cuff', '#f1ead8'), dot = mat('ep3-mitt-dot', '#f1ead8');
  soft(g, 0.36, 0.42, 0.34, 0, 0.21, 0, red, 0.12); soft(g, 0.14, 0.2, 0.16, 0.2, 0.22, 0, red, 0.06); soft(g, 0.38, 0.12, 0.36, 0, 0.46, 0, cuff, 0.04);
  for (const [x, y] of [[-0.08, 0.14], [0.07, 0.25], [-0.05, 0.32]]) mesh(g, new T.SphereGeometry(0.03, 6, 4), dot, [x, y, 0.17]);
  await writeProp({ id: 'oven-mitt', label: 'Oven mitt, red with white dots (worn over the hand)', tags: tags('oven', 'mitt', 'glove', 'kitchen'), notes: '0.52 m (oversized), cuff at the top, thumb on +X. Draft.', grip: { at: [0, 0.4, 0], r: [0, 0, 0] }, root: g }); }

// ── cane-wood and crutch ──
{ const g = group('cane-wood'), wood = mat('ep3-cane', '#6b4526'), tip = mat('ep3-cane-tip', '#1d1a18');
  cyl(g, 0.045, 0.045, 1.0, 0, 0.52, 0, wood, 8); cyl(g, 0.055, 0.055, 0.05, 0, 0.025, 0, tip, 8); soft(g, 0.1, 0.1, 0.3, 0, 1.03, 0.1, wood, 0.04);
  await writeProp({ id: 'cane-wood', label: 'Wooden walking cane', tags: tags('cane', 'walking stick', 'old'), notes: '1.06 m, handle points +Z. Draft.', grip: { at: [0, 1.0, 0.04], r: [0, 0, 0] }, root: g }); }
{ const g = group('crutch'), al = mat('ep3-crutch', '#b9bec4', { metal: 0.5, rough: 0.45 }), pad = mat('ep3-crutch-pad', '#3a3a40');
  for (const s of [-1, 1]) box(g, 0.03, 0.9, 0.03, s * 0.07, 0.85, 0, al, [0, 0, s * 0.045]); cyl(g, 0.022, 0.022, 0.42, 0, 0.21, 0, al, 8); cyl(g, 0.03, 0.03, 0.04, 0, 0.02, 0, pad, 8);
  soft(g, 0.26, 0.07, 0.08, 0, 1.32, 0, pad, 0.03); box(g, 0.2, 0.04, 0.04, 0, 0.9, 0, pad);
  await writeProp({ id: 'crutch', label: 'Aluminium crutch', tags: tags('crutch', 'injury', 'leg'), notes: '1.36 m. Draft.', grip: { at: [0, 0.9, 0], r: [0, 0, 0] }, root: g }); }
{ const g = group('leg-cast'), white = mat('ep3-cast', '#f3f0e8'), toe = mat('ep3-cast-toe', '#d9d4c6');
  soft(g, 0.56, 0.9, 0.56, 0, 0.5, 0, white, 0.1); soft(g, 0.56, 0.2, 0.74, 0, 0.1, 0.1, white, 0.08); box(g, 0.4, 0.06, 0.1, 0, 0.13, 0.46, toe);
  await writeProp({ id: 'leg-cast', label: 'White plaster leg cast (a boot that hides the lower leg)', tags: tags('cast', 'plaster', 'injury', 'leg'), notes: '0.95 m tall, 0.56 wide: stand it over a character\'s lower leg. Draft.', root: g }); }

// ── fireworks-box, test-paper-zero, suitcase-small ──
{ const g = group('fireworks-box'), boxm = mat('ep3-fw-box', '#2c2c5a'), star = mat('ep3-fw-star', '#f2c230');
  block(g, 0.6, 0.3, 0.4, 0, 0, 0, boxm); for (const [x, c, hgt] of [[-0.2, '#d8392f', 0.5], [-0.07, '#2f9a58', 0.62], [0.07, '#e0762a', 0.55], [0.2, '#3a7bd8', 0.48]]) { cyl(g, 0.045, 0.045, hgt, x, 0.2 + hgt / 2, 0, mat('ep3-fw-' + c, c), 8); cyl(g, 0.004, 0.06, 0.12, x, 0.26 + hgt, 0, star, 8); }
  for (const x of [-0.18, 0, 0.18]) box(g, 0.08, 0.08, 0.01, x, 0.15, 0.205, star, [0, 0, PI / 4]);
  await writeProp({ id: 'fireworks-box', label: 'Box of firework rockets', tags: tags('fireworks', 'rocket', 'shop'), notes: '0.6 m wide, rockets to 0.95 m. Front faces +Z. Draft.', root: g }); }
{ const g = group('test-paper-zero'); box(g, 0.42, 0.012, 0.56, 0, 0.006, 0, mat('ep3-paper', '#ffffff')); upright(plane(g, 0.41, 0.55, 0, 0.0125, 0, mat('art:test-paper-zero', '#ffffff'), [-PI / 2, 0, 0]));
  await writeProp({ id: 'test-paper-zero', label: 'Test paper with a red zero (lying flat)', tags: tags('test', 'paper', 'zero', 'school'), notes: '0.42 x 0.56 m (oversized), lies flat, top of the page toward -Z. Draft.', root: g }); }
{ const g = group('suitcase-small'), br = mat('ep3-case', '#8a5a34'), trim = mat('ep3-case-trim', '#5c3a20'), brass = mat('ep3-case-brass', '#c9a040', { metal: 0.6, rough: 0.4 });
  soft(g, 0.6, 0.42, 0.2, 0, 0.21, 0, br, 0.04); for (const x of [-0.2, 0.2]) box(g, 0.05, 0.43, 0.21, x, 0.21, 0, trim); soft(g, 0.2, 0.06, 0.04, 0, 0.46, 0, trim, 0.02); for (const x of [-0.12, 0.12]) box(g, 0.05, 0.04, 0.02, x, 0.36, 0.105, brass);
  await writeProp({ id: 'suitcase-small', label: 'Small brown suitcase', tags: tags('suitcase', 'luggage', 'travel'), notes: '0.6 x 0.49 x 0.2 m. Draft.', grip: { at: [0, 0.47, 0], r: [0, 0, 0] }, root: g }); }

// ── taxi-yellow: parked, one rigid piece. Nose faces +Z. 4.2 m long. ──
{ const g = group('taxi-yellow'), y = mat('ep3-taxi', '#f2c230'), blk = mat('ep3-taxi-black', '#1d1a18'), glass = mat('ep3-taxi-glass', '#27323c', { rough: 0.3 }), lamp = mat('ep3-taxi-lamp', '#fff3c8', { glow: 0.6 }), red = mat('ep3-taxi-tail', '#b02a22'), hub = mat('ep3-taxi-hub', '#9aa0a6', { metal: 0.5, rough: 0.5 });
  soft(g, 1.8, 0.62, 4.2, 0, 0.66, 0, y, 0.12); soft(g, 1.6, 0.6, 2.1, 0, 1.2, -0.15, y, 0.14); soft(g, 1.62, 0.42, 1.7, 0, 1.2, -0.15, glass, 0.08); box(g, 1.3, 0.4, 2.12, 0, 1.2, -0.15, glass);
  box(g, 1.82, 0.14, 0.9, 0, 0.72, 0, blk); for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) box(g, 0.01, 0.07, 0.07, sx * 0.915, 0.72 + (i % 2 ? 0.035 : -0.035), -0.4 + i * 0.15, y);
  soft(g, 0.5, 0.2, 0.24, 0, 1.6, -0.15, lamp, 0.05); for (const sx of [-1, 1]) { box(g, 0.3, 0.14, 0.04, sx * 0.6, 0.72, 2.1, lamp); box(g, 0.3, 0.12, 0.04, sx * 0.6, 0.72, -2.1, red);
    for (const z of [-1.3, 1.3]) { cyl(g, 0.36, 0.36, 0.26, sx * 0.86, 0.36, z, blk, 14, [0, 0, PI / 2]); cyl(g, 0.18, 0.18, 0.28, sx * 0.86, 0.36, z, hub, 10, [0, 0, PI / 2]); } }
  box(g, 1.84, 0.12, 0.1, 0, 0.42, 2.08, blk); box(g, 1.84, 0.12, 0.1, 0, 0.42, -2.08, blk);
  await writeProp({ id: 'taxi-yellow', label: 'Yellow taxi, parked (rigid)', tags: tags('taxi', 'car', 'cab', 'vehicle', 'street'), notes: 'Nose faces +Z. 4.2 m long, 1.8 wide, 1.7 tall. Wheels do not turn. Draft.', root: g }); }

// ── ache-glow: what moves from one person to another. Nested see-through shells, dull amber. Pulse it with scale keys. ──
{ const g = group('ache-glow');
  for (const [r, c, o, gl] of [[0.2, '#e08a2a', 0.34, 0.9], [0.13, '#f0a040', 0.6, 1.3], [0.07, '#ffe2b0', 0.95, 2]]) mesh(g, new T.SphereGeometry(r, 14, 10), mat('ep3-ache-' + r, c, { opacity: o, glow: gl }), [0, 0.2, 0]);
  for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; box(g, 0.012, 0.012, 0.16, Math.sin(a) * 0.22, 0.2 + Math.cos(a * 2) * 0.05, Math.cos(a) * 0.22, mat('ep3-ache-spark', '#ffd9a0', { opacity: 0.6, glow: 1 }), [a, a, 0]); }
  await writeProp({ id: 'ache-glow', label: 'Ache glow: a dull amber knot of light (the hurt that moves)', tags: tags('glow', 'effect', 'ache', 'pain'), notes: '0.4 m ball, centre 0.2 m up. See-through shells; pulse with scale keys, glide between people with `to`. Draft.', root: g }); }
console.log('ep3 props done');
