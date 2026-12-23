// Graveyard dressing for episodes/ep4 (owner 2026-12-12: "improve the graveyard like this" + two reference photos, "add a lot of fog").
//   art first: ~/Documents/Higgsfield/roblox-shorts/kit/py assets/src/art/ep4_graveyard.py
//   node assets/src/props/ep4-graveyard.mjs
import { T, mat, group, block, box, cyl, plane, mesh, writeProp } from '../../../tools/asset-kit.mjs';
const PI = Math.PI, tags = (...t) => ['ep4', 'graveyard', ...t];
const upright = m => { const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); return m; };
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const LEAF = ['#c44934', '#a9312b', '#dcad47', '#c89035', '#a76b2b', '#822224', '#7a5a2e'];

async function leafScatter(seed) { const g = group('leaf-scatter'), r = rnd(seed), ms = LEAF.map((c, i) => mat('grave-leaf-' + i, c));
  // each leaf: a diamond blade plus a smaller crossed lobe, curled a little, so it reads as a leaf, not a tile, in a close-up
  for (let i = 0; i < 130; i++) { const a = r() * PI * 2, d = Math.sqrt(r()), x = Math.cos(a) * d * 0.8, z = Math.sin(a) * d * 0.5, y = 0.008 + r() * 0.02, s = 0.8 + r() * 0.5, m = ms[i % ms.length];
    const lf = group('leaf', g, [x, y, z], [(r() - 0.5) * 0.9, r() * PI * 2, (r() - 0.5) * 0.9]);
    box(lf, 0.06 * s, 0.004, 0.06 * s, 0, 0, 0, m, [0, PI / 4, 0]); box(lf, 0.04 * s, 0.004, 0.04 * s, 0.03 * s, 0.003, 0, m, [0.25, PI / 4, 0]); box(lf, 0.004, 0.005, 0.07 * s, -0.01, 0.002, 0, mat('grave-leaf-vein', '#5a3a1e')); }
  await writeProp({ id: 'leaf-scatter', label: 'Loose fallen leaves, a flat spread', tags: tags('leaves', 'leaf', 'autumn', 'ground'), notes: 'About 1.6 × 1.0 m, 3 cm high. Lay at the foot of a stone or along a path.', root: g });
}

// ivy on a stone face: stems climbing up the +Z face of a slab, leaves lying on it. Origin at the foot of the face.
async function ivy(seed) { const g = group('ivy-climb'), r = rnd(seed), stem = mat('grave-ivy-stem', '#3b2f22'), ls = ['#2f5a32', '#3f6e3a', '#284a2c', '#4d7a3e', '#5f8c47'].map((c, i) => mat('grave-ivy-' + i, c));
  const leaf = (x, y, z, s, rz) => { const m = ls[Math.floor(r() * ls.length)]; box(g, 0.1 * s, 0.1 * s, 0.008, x, y, z, m, [(r() - 0.5) * 0.6, (r() - 0.5) * 0.5, PI / 4 + rz]); box(g, 0.065 * s, 0.065 * s, 0.008, x, y + 0.045 * s, z + 0.012, m, [(r() - 0.5) * 0.4, 0, PI / 4 + rz]); };   // leaves flat to the stone: ivy hugs it
  for (let k = 0; k < 7; k++) { let x = -0.3 + k * 0.1 + (r() - 0.5) * 0.06; const top = 0.4 + r() * 0.48;
    for (let y = 0; y < top; y += 0.05) { x += (r() - 0.5) * 0.04; box(g, 0.02, 0.058, 0.014, x, y + 0.025, 0.009, stem, [0, 0, (r() - 0.5) * 0.5]);
      leaf(x + (r() - 0.5) * 0.1, y + 0.03, 0.018 + r() * 0.02, 0.8 + r() * 0.6, r() * 0.6); if (r() < 0.3) leaf(x + (r() - 0.5) * 0.14, y + 0.01, 0.02 + r() * 0.02, 0.7 + r() * 0.5, r()); } }
  for (let i = 0; i < 22; i++) leaf((r() - 0.5) * 0.7, 0.07, 0.05 + r() * 0.12, 0.9 + r() * 0.4, r());   // a little spill at the foot
  // the engine recentres every prop on its bounding box: two 1 mm anchors (hidden inside the stone, behind the face) put the box's centre
  // on the face line (x 0, z 0), so the stems land on the stone face where the stage puts the prop, not 9 cm off it
  { const b = new T.Box3().setFromObject(g), st = mat('grave-ivy-stem', '#3b2f22'); box(g, 0.001, 0.001, 0.001, -(b.max.x + b.min.x) / 2 * 2 - b.min.x < b.max.x ? -b.max.x : -b.min.x, Math.max(0.001, b.min.y + 0.001), -b.max.z, st); }
  await writeProp({ id: 'ivy-climb', label: 'Ivy climbing a headstone face', tags: tags('ivy', 'plant', 'vine', 'headstone'), notes: 'About 0.7 wide, up to 0.9 m tall; leaves on the +Z side. Stand it against a stone face, turned to face out of it. Scale to the stone.', root: g });
}

async function roses(seed) { const g = group('grave-flowers-white'), r = rnd(seed), vase = mat('grave-vase', '#55625a', { rough: 0.6 }), stem = mat('grave-rose-stem', '#4a6a3a'),
    petal = mat('grave-rose', '#f1eee4'), inner = mat('grave-rose-in', '#ddd8c6'), fern = mat('grave-fern', '#5f8a4a'), blade = mat('grave-blade', '#6f9b55');
  cyl(g, 0.075, 0.065, 0.2, 0, 0.1, 0, vase, 14); cyl(g, 0.082, 0.082, 0.02, 0, 0.2, 0, vase, 14);
  for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2 + r(), d = 0.03 + r() * 0.07, h = 0.32 + r() * 0.16, x = Math.cos(a) * d, z = Math.sin(a) * d, lean = d * 2.2;
    const s = group('rose', g, [0, 0.18, 0], [Math.sin(a) * lean, 0, -Math.cos(a) * lean]); cyl(s, 0.006, 0.007, h, x, h / 2, z, stem, 5);
    const head = group('head', s, [x, h, z], [r() * 0.6 - 0.3, r() * PI, 0]);
    for (let p = 0; p < 5; p++) { const pa = p / 5 * PI * 2; mesh(head, new T.SphereGeometry(0.028, 7, 5), petal, [Math.cos(pa) * 0.022, 0, Math.sin(pa) * 0.022]).scale.set(1, 0.8, 1); }
    mesh(head, new T.SphereGeometry(0.024, 7, 5), inner, [0, 0.016, 0]); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + 0.3, f = group('fern', g, [0, 0.2, 0], [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9]);
    box(f, 0.008, 0.26, 0.008, 0, 0.13, 0, fern); for (let k = 1; k < 7; k++) for (const sd of [-1, 1]) box(f, 0.05 * (1 - k / 8), 0.012, 0.004, sd * 0.025 * (1 - k / 8), k * 0.036, 0, fern, [0, 0, sd * 0.4]); }
  for (let i = 0; i < 5; i++) box(g, 0.012, 0.34, 0.004, (r() - 0.5) * 0.08, 0.34, (r() - 0.5) * 0.08, blade, [(r() - 0.5) * 0.5, r() * PI, (r() - 0.5) * 0.5]);
  await writeProp({ id: 'grave-flowers-white', label: 'White roses in a grave vase, with fern', tags: tags('flowers', 'roses', 'vase', 'grave', 'white'), notes: 'Vase 0.16 m across, about 0.6 m to the top rose. Sets at the foot of a headstone.', root: g });
}

async function weathering(id, w, h, label) { const g = group(id);
  upright(plane(g, w, h, 0, h / 2, 0, mat('art:' + id, '#ffffff', { opacity: 0.999 })));
  await writeProp({ id, label, tags: tags('decal', 'headstone', 'lichen', 'weathering'), notes: `${w} × ${h} m see-through decal facing +Z: lichen, rain streaks, worn carved lines (no names). Lay 1 cm in front of a stone face; scale to the stone.`, root: g });
}

async function cypress(seed) { const g = group('cypress-tree'), r = rnd(seed), ms = ['#1f3324', '#263d2a', '#2c4630', '#1a2c20'].map((c, i) => mat('grave-cypress-' + i, c));
  cyl(g, 0.11, 0.14, 0.7, 0, 0.35, 0, mat('grave-cypress-bark', '#4a3a2c'), 8);
  for (let i = 0; i < 12; i++) { const u = i / 11, y = 0.6 + u * 6.2, rad = 0.78 * (1 - u * 0.78) * (0.9 + r() * 0.2);
    mesh(g, new T.IcosahedronGeometry(rad, 1), ms[i % ms.length], [(r() - 0.5) * 0.12, y, (r() - 0.5) * 0.12], [r(), r(), r()]).scale.set(1, 1.6, 1); }
  await writeProp({ id: 'cypress-tree', label: 'Tall dark cypress tree', tags: tags('tree', 'cypress', 'conifer', 'dark'), notes: 'About 7.3 m tall, 1.6 m wide. Stand in a row behind a graveyard.', root: g });
}

async function obelisk() { const g = group('grave-obelisk'), st = mat('grave-obelisk-stone', '#8d8a80', { rough: 0.95 }), dk = mat('grave-obelisk-dark', '#6f6c64', { rough: 0.95 });
  block(g, 1.0, 0.3, 1.0, 0, 0, 0, dk); block(g, 0.8, 0.28, 0.8, 0, 0.3, 0, st); block(g, 0.62, 0.7, 0.62, 0, 0.58, 0, st);
  block(g, 0.7, 0.06, 0.7, 0, 1.28, 0, dk);
  cyl(g, 0.22, 0.3, 2.0, 0, 1.34 + 1.0, 0, st, 4, [0, PI / 4, 0]); mesh(g, new T.ConeGeometry(0.22, 0.32, 4), dk, [0, 3.34 + 0.16, 0], [0, PI / 4, 0]);
  await writeProp({ id: 'grave-obelisk', label: 'Weathered stone obelisk monument', tags: tags('obelisk', 'monument', 'grave', 'stone'), notes: '1 m plinth, about 3.5 m tall.', root: g });
}

async function mistBank() { const g = group('mist-bank'), m = mat('art:mist-soft', '#ffffff', { opacity: 0.999, side: T.DoubleSide, glow: '#9fb3c8', glowAmount: 0.5 });   // bright enough to read as mist at night
  for (const [ry, dx, dz] of [[0, 0, 0], [PI / 3, 0.4, -0.2], [-PI / 3, -0.3, 0.3], [PI / 2, 0, 0]]) upright(plane(g, 5, 1.3, dx, 0.65, dz, m, [0, ry, 0]));
  await writeProp({ id: 'mist-bank', label: 'Low ground mist (soft see-through sheets)', tags: tags('mist', 'fog', 'haze', 'night'), notes: 'Four crossed 5 × 1.3 m soft sheets, thickest at the ground. Scatter several between stones; pair with shot fog.', root: g });
}

await leafScatter(7); await ivy(13); await roses(21);
await weathering('stone-weathering', 0.8, 0.55, 'Headstone weathering decal (wide)'); await weathering('stone-weathering-tall', 0.64, 0.72, 'Headstone weathering decal (tall)');
await cypress(4); await obelisk(); await mistBank();

// a dense patch of long grass, one blade = one thin triangle (cheap): the carpet the reference photos have between the stones
async function grassPatch(id, seed, n, R, hMax) { const g = group(id), r = rnd(seed), cols = ['#55763a', '#64853f', '#739447', '#87994c', '#a5a35a', '#4b6a34'];
  const bins = cols.map(() => []);
  for (let i = 0; i < n; i++) { const a = r() * PI * 2, d = R * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d * 0.85, edge = 1 - d / R;
    const h = (0.12 + r() * (hMax - 0.12)) * (0.45 + 0.55 * edge), w = 0.018 + r() * 0.02, ra = r() * PI, lx = (r() - 0.5) * h * 0.7, lz = (r() - 0.5) * h * 0.7;
    const cx = Math.cos(ra) * w / 2, cz = Math.sin(ra) * w / 2; bins[Math.floor(r() * cols.length)].push(x - cx, 0, z - cz, x + cx, 0, z + cz, x + lx, h, z + lz); }
  bins.forEach((v, i) => { if (!v.length) return; const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(v, 3)); geo.computeVertexNormals();
    mesh(g, geo, mat(id + '-' + i, cols[i], { side: T.DoubleSide })); });
  await writeProp({ id, label: 'Patch of long uncut grass', tags: tags('grass', 'long grass', 'meadow', 'overgrown'), notes: `${(R * 2).toFixed(1)} m across, blades up to ${hMax} m, taller in the middle. Scatter many, overlapping, vary ry and scale.`, root: g });
}
await grassPatch('grass-patch', 31, 900, 0.85, 0.55); await grassPatch('grass-patch-low', 37, 700, 0.9, 0.32);
