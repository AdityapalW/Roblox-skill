// Set dressing for episodes/ep4 (owner 2026-12-12: "grass, flowers, bushes, post box, posters…"). Blocky, low-poly, reusable.
//   node assets/src/props/ep4-dressing.mjs     art first: ~/Documents/Higgsfield/roblox-shorts/kit/py assets/src/art/ep4_dressing.py
import { T, mat, group, block, box, cyl, plane, mesh, writeProp } from '../../../tools/asset-kit.mjs';
const PI = Math.PI, tags = (...t) => ['ep4', 'dressing', ...t];
const upright = m => { const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); return m; };
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const stem = mat('dress-stem', '#4f7a34'), leaf = mat('dress-leaf', '#5f8f3c'), soil = mat('dress-soil', '#4a3626');
const wood = mat('dress-wood', '#8a5a3a'), woodDark = mat('dress-wood-dark', '#5e3d27'), iron = mat('dress-iron', '#2f3a33', { metal: 0.3, rough: 0.6 });
const PETAL = { red: ['#d8342c', '#f2c84b'], yellow: ['#f2c23a', '#b8562a'], purple: ['#8a5cc4', '#f6e7a2'], white: ['#f4f1ea', '#f2c84b'], pink: ['#f29cc0', '#f6e7a2'] };

// one flower: stem + five round petals around a centre, facing up a little
function flower(g, x, z, h, colour, r) { const [pc, cc] = PETAL[colour];
  cyl(g, 0.008, 0.01, h, x, h / 2, z, stem, 5);
  const f = group('flower', g, [x, h, z], [-0.5 + r() * 0.3, r() * PI, 0]), pm = mat('dress-petal-' + colour, pc);
  for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; mesh(f, new T.SphereGeometry(0.026, 6, 4), pm, [Math.cos(a) * 0.03, 0, Math.sin(a) * 0.03]).scale.set(1, 0.45, 1); }
  mesh(f, new T.SphereGeometry(0.02, 6, 4), mat('dress-centre-' + colour, cc), [0, 0.008, 0]).scale.set(1, 0.6, 1);
}
function blade(g, x, z, h, r) { box(g, 0.035, h, 0.008, x, h / 2, z, leaf, [(r() - 0.5) * 0.6, r() * PI, (r() - 0.5) * 0.6]); }

async function clump(colour, seed) { const g = group('flower-clump-' + colour), r = rnd(seed);
  for (let i = 0; i < 14; i++) { const a = r() * PI * 2, d = r() * 0.15; blade(g, Math.cos(a) * d, Math.sin(a) * d, 0.12 + r() * 0.12, r); }
  for (let i = 0; i < 7; i++) { const a = r() * PI * 2, d = 0.03 + r() * 0.12; flower(g, Math.cos(a) * d, Math.sin(a) * d, 0.2 + r() * 0.14, colour, r); }
  await writeProp({ id: 'flower-clump-' + colour, label: `Clump of ${colour} flowers`, tags: tags('flower', 'flowers', 'garden', 'plant', colour), notes: 'About 0.35 m wide, 0.36 m tall. Seven flowers on leaves; scatter in twos and threes, vary ry.', root: g });
}

async function bush(id, label, colours, seed) { const g = group(id), r = rnd(seed), ms = colours.map((c, i) => mat(id + '-' + i, c));
  const lumps = [[0, 0.42, 0, 0.42], [0.32, 0.32, 0.1, 0.3], [-0.3, 0.33, -0.08, 0.31], [0.08, 0.34, 0.3, 0.3], [-0.06, 0.34, -0.32, 0.29], [0.14, 0.62, -0.06, 0.26], [-0.18, 0.58, 0.14, 0.24]];
  lumps.forEach(([x, y, z, s], i) => mesh(g, new T.IcosahedronGeometry(s, 1), ms[i % ms.length], [x, y, z], [r(), r(), r()]));
  await writeProp({ id, label, tags: tags('bush', 'shrub', 'hedge', 'garden', 'plant'), notes: 'About 1.1 m wide, 0.88 m tall, low-poly lumps. Line a yard edge or a wall.', root: g });
}

async function postBox() { const g = group('post-box-red'), red = mat('dress-post-red', '#c8302a', { rough: 0.5 }), black = mat('dress-post-black', '#1d1e22');
  block(g, 0.5, 0.08, 0.5, 0, 0, 0, black); cyl(g, 0.21, 0.21, 1.05, 0, 0.08 + 0.525, 0, red, 20);
  cyl(g, 0.235, 0.235, 0.06, 0, 1.16, 0, red, 20); mesh(g, new T.SphereGeometry(0.22, 20, 8, 0, PI * 2, 0, PI / 2), red, [0, 1.19, 0]);
  box(g, 0.24, 0.035, 0.06, 0, 0.98, 0.205, black);                                              // letter slot
  box(g, 0.16, 0.11, 0.02, 0, 0.78, 0.21, mat('dress-post-plate', '#f4f1ea'));                     // blank collection-times plate
  box(g, 0.2, 0.2, 0.02, 0, 0.45, 0.205, mat('dress-post-door', '#a9261f'));                       // door panel
  await writeProp({ id: 'post-box-red', label: 'Red pillar post box (no logo)', tags: tags('post box', 'mailbox', 'letters', 'street'), notes: '0.5 m base, 1.41 m tall. Slot and blank plate face +Z.', root: g });
}

async function poster(name, label) { const g = group(name);
  block(g, 0.62, 0.87, 0.012, 0, 0, 0, mat('dress-poster-back', '#e8e2d0'));
  upright(plane(g, 0.6, 0.85, 0, 0.435, 0.0095, mat('art:' + name, '#f4efe2')));   // 3.5 mm proud of the board: at 0.5 mm it flickered from the street
  await writeProp({ id: name, label, tags: tags('poster', 'sign', 'shop', 'window', 'wall'), notes: '0.62 × 0.87 m, 1 cm thick; the picture faces +Z. Stand it at the glass or flat on a wall.', root: g });
}

async function leafPile(seed) { const g = group('leaf-pile'), r = rnd(seed), cs = ['#c44934', '#a9312b', '#dcad47', '#c89035', '#a76b2b', '#822224'].map((c, i) => mat('dress-leafpile-' + i, c));
  mesh(g, new T.SphereGeometry(0.42, 12, 6, 0, PI * 2, 0, PI / 2), cs[4], [0, 0, 0]).scale.set(1, 0.45, 0.85);
  for (let i = 0; i < 46; i++) { const a = r() * PI * 2, d = Math.sqrt(r()) * 0.55, y = Math.max(0.01, (1 - d / 0.55) * 0.2 + r() * 0.03);
    box(g, 0.09, 0.008, 0.06, Math.cos(a) * d, y, Math.sin(a) * d * 0.85, cs[i % cs.length], [(r() - 0.5) * 0.8, r() * PI, (r() - 0.5) * 0.8]); }
  await writeProp({ id: 'leaf-pile', label: 'Pile of autumn leaves', tags: tags('leaves', 'leaf', 'autumn', 'fall', 'garden'), notes: 'About 1.1 m wide, 0.23 m tall, with loose leaves round the edge.', root: g });
}

async function planter(seed) { const g = group('planter-flowers'), r = rnd(seed);
  block(g, 0.9, 0.3, 0.32, 0, 0, 0, wood); for (const y of [0.1, 0.2]) box(g, 0.905, 0.012, 0.325, 0, y, 0, woodDark);
  block(g, 0.84, 0.02, 0.26, 0, 0.27, 0, soil);
  const cols = ['red', 'yellow', 'purple', 'white', 'pink'];
  for (let i = 0; i < 10; i++) { const x = -0.36 + i * 0.08 + (r() - 0.5) * 0.03, z = (r() - 0.5) * 0.14; blade(g, x, z, 0.12, r);
    const f = group('pf', g, [0, 0.29, 0]); flower(f, x, z, 0.12 + r() * 0.1, cols[i % cols.length], r); }
  await writeProp({ id: 'planter-flowers', label: 'Wooden planter box of mixed flowers', tags: tags('planter', 'flowers', 'garden', 'shop', 'porch'), notes: '0.9 × 0.32 m, about 0.55 m tall to the flowers. Long side faces ±Z.', root: g });
}

async function aFrame() { const g = group('sign-open-aframe'), ang = 0.24, L = 0.95;
  for (const s of [1, -1]) { const b = group('board', g, [0, 0, 0], [s * -ang, s === 1 ? 0 : PI, 0]);
    block(b, 0.56, L, 0.03, 0, 0, 0.0, wood); upright(plane(b, 0.48, 0.6, 0, L * 0.55, 0.0155, mat('art:shop-sign-open', '#1f2a24'))); }
  for (const s of [1, -1]) box(g, 0.012, 0.3, 0.012, s * 0.25, 0.32, 0, iron, [PI / 2, 0, 0]);   // the stays
  g.children.forEach(c => { if (c.name === 'board') c.position.z = (c.rotation.y ? -1 : 1) * Math.sin(ang) * L * 0.5; });
  await writeProp({ id: 'sign-open-aframe', label: 'Sidewalk A-frame chalkboard: OPEN, hot cocoa', tags: tags('sign', 'open', 'shop', 'sidewalk', 'chalkboard'), notes: 'Two leaning boards, 0.56 m wide, 0.92 m tall; the same board front and back.', root: g });
}

async function bench() { const g = group('park-bench'), slat = mat('dress-bench-slat', '#a06a3c');
  for (const x of [-0.65, 0.65]) { block(g, 0.06, 0.42, 0.06, x, 0, 0.18, iron); block(g, 0.06, 0.85, 0.06, x, 0, -0.2, iron); box(g, 0.06, 0.05, 0.48, x, 0.42, 0, iron); }
  for (const z of [0.17, 0.05, -0.07]) box(g, 1.6, 0.04, 0.1, 0, 0.46, z, slat);
  for (const y of [0.6, 0.74]) box(g, 1.6, 0.1, 0.035, 0, y, -0.2, slat, [-0.12, 0, 0]);
  await writeProp({ id: 'park-bench', label: 'Park bench, wood slats on dark iron legs', tags: tags('bench', 'seat', 'park', 'playground'), notes: '1.6 m long, seat top 0.48 m, back to 0.8 m; sits facing +Z.', root: g });
}

for (const [c, s] of [['red', 11], ['yellow', 23], ['purple', 37], ['pink', 41]]) await clump(c, s);
await bush('bush-round', 'Round green bush', ['#3f6e34', '#4f7f3a', '#35602e'], 5);
await bush('bush-autumn', 'Round bush in autumn orange', ['#c8752f', '#a94f26', '#d9973a'], 9);
await postBox();
await poster('shop-poster-sale', 'Shop poster: BIG SALE 50% OFF'); await poster('shop-poster-icecream', 'Shop poster: ice cream cone');
await poster('shop-poster-milk', 'Shop poster: fresh milk 2 for 1'); await poster('shop-poster-lostcat', 'Lost cat poster (Biscuit)');
await leafPile(3); await planter(17); await aFrame(); await bench();
