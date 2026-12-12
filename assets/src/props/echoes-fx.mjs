// Echoes: the wind trap ("shimmer") and the fence sign. Standalone so they rebuild without the heavy props.
//   node assets/src/props/echoes-fx.mjs
import { T, mat, group, block, box, plane, mesh, writeProp } from '../../../tools/asset-kit.mjs';
let seed = 23; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);
const upright = m => { const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); return m; };

// ── shimmer: a mini tornado of wrong air, 3.2 m tall. A barely-there funnel that leans as it climbs, wind ribbons
//    winding up it, a dust skirt and a few leaves caught in it. Spin about y (about one turn a second reads as wind). ──
{ const g = group('shimmer'), H = 3.2;
  const air = mat('shimmer-air', '#e6eef0', { opacity: 0.03, glow: '#dfeaf0', glowAmount: 0.08, side: T.DoubleSide });
  const wind = mat('shimmer-ring', '#f2f6f7', { opacity: 0.13, glow: '#e8f1f5', glowAmount: 0.18, side: T.DoubleSide });
  const dust = mat('shimmer-dust', '#b9ad94', { opacity: 0.09, side: T.DoubleSide });
  const rad = u => 0.14 + 0.82 * Math.pow(u, 1.5);                                    // narrow foot, wide mouth
  const lean = u => [Math.sin(u * 5.2) * 0.2 * u, Math.cos(u * 3.9) * 0.16 * u];       // the funnel snakes as it climbs
  const N = 8; for (let i = 0; i < N; i++) { const u0 = i / N, u1 = (i + 1) / N, um = (u0 + u1) / 2, [lx, lz] = lean(um);
    mesh(g, new T.CylinderGeometry(rad(u1), rad(u0), H / N, 14, 1, true), air, [lx, um * H, lz]); }
  // wind ribbons: thin strips that wind up the funnel, each a little wider than the air so they catch the light
  const ribbon = (a0, turns, u0, u1, w, k, m) => { const S = 64, pos = [], idx = [];
    for (let i = 0; i <= S; i++) { const t = i / S, u = u0 + (u1 - u0) * t, a = a0 + turns * Math.PI * 2 * t, r = rad(u) * k, [lx, lz] = lean(u), ww = w * Math.sin(Math.PI * t);
      pos.push(lx + Math.cos(a) * r, u * H - ww / 2, lz + Math.sin(a) * r, lx + Math.cos(a) * r, u * H + ww / 2, lz + Math.sin(a) * r);
      if (i < S) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); geo.setIndex(idx); geo.computeVertexNormals(); mesh(g, geo, m); };
  for (let i = 0; i < 5; i++) ribbon(i * 1.26, 1.6, 0.02 + i * 0.03, 0.72 + i * 0.07, 0.11, 1.03, wind);
  for (let i = 0; i < 3; i++) ribbon(i * 2.09 + 0.6, 0.8, 0.45 + i * 0.05, 1, 0.07, 1.12, wind);
  for (let i = 0; i < 3; i++) ribbon(i * 2.1, 1.1, 0, 0.16, 0.2, 2.6 - i * 0.5, dust);                       // dust skirt at the foot
  mesh(g, new T.RingGeometry(0.1, 0.95, 20), dust, [0, 0.03, 0], [-Math.PI / 2, 0, 0]);
  const bits = [mat('shimmer-leaf', '#6f7a3c', { side: T.DoubleSide }), mat('shimmer-leaf-dry', '#8c6a3a', { side: T.DoubleSide })];
  for (let i = 0; i < 16; i++) { const u = rr(0.08, 0.95), a = rr(0, 6.28), r = rad(u) * rr(0.9, 1.25), [lx, lz] = lean(u);
    mesh(g, new T.PlaneGeometry(0.09, 0.05), bits[i % 2], [lx + Math.cos(a) * r, u * H, lz + Math.sin(a) * r], [rr(0, 3), rr(0, 3), rr(0, 3)]); }
  await writeProp({ id: 'shimmer', label: 'Wind trap: a faint mini tornado', tags: ['echoes', 'effect', 'trap', 'shimmer', 'air', 'wind', 'tornado', 'anomaly'], notes: '1.9 m across at the top, 3.2 m tall, mostly see-through. Spin about y, about 1 turn a second.', root: g }); }

// ── sign-quiet: the fence's warning board, rusted and overgrown. Face art: assets/art/sign-quiet.png (assets/src/art/echoes_signs.py). ──
{ const g = group('sign-quiet'), post = mat('quiet-post', '#6a4a36', { rough: 0.9, metal: 0.2 }), back = mat('quiet-back', '#5e3520', { rough: 0.95 });
  const leaf = [mat('quiet-ivy', '#3f6a2c', { side: T.DoubleSide }), mat('quiet-ivy-dark', '#2f5226', { side: T.DoubleSide }), mat('quiet-ivy-dry', '#7b7a3a', { side: T.DoubleSide })], stem = mat('quiet-stem', '#3a3322');
  block(g, 0.1, 1.5, 0.1, 0, 0, 0, post); block(g, 0.5, 0.06, 0.5, 0, 0, 0, post);
  const board = new T.Group(); board.rotation.z = -0.07; g.add(board);                                   // hangs a little crooked
  box(board, 1.36, 1.04, 0.06, 0, 2.0, 0.06, back); upright(plane(board, 1.28, 0.96, 0, 2.0, 0.095, mat('art:sign-quiet', '#d9b93a', { rough: 0.9 })));
  const ivy = (x, y, z, n, dx, dy) => { for (let i = 0; i < n; i++) { x += dx + rr(-0.05, 0.05); y += dy + rr(-0.03, 0.03);
    box(g, 0.025, 0.16, 0.025, x, y, z, stem, [0, 0, Math.atan2(-dx, dy || 0.01)]);
    for (let k = 0; k < 3; k++) mesh(g, new T.CircleGeometry(rr(0.05, 0.085), 5), leaf[(i + k) % 3], [x + rr(-0.09, 0.09), y + rr(-0.07, 0.07), z + rr(0.01, 0.05)], [rr(-0.5, 0.5), rr(-0.6, 0.6), rr(0, 6)]); } };
  ivy(0.03, 0.05, 0.07, 12, 0, 0.12);                                                                     // up the post
  ivy(0.62, 1.7, 0.13, 6, 0.01, 0.13); ivy(0.6, 2.5, 0.13, 5, -0.11, 0.02); ivy(-0.66, 1.55, 0.13, 4, 0, 0.12);   // up the right side and over the top corner
  await writeProp({ id: 'sign-quiet', label: 'Fence warning sign, rusted and overgrown: THE QUIET, KEEP OUT', tags: ['echoes', 'sign', 'fence', 'warning', 'rust', 'overgrown'], notes: 'Front faces +Z. 2.6 m tall. Rusted face art, ivy up the post and over one corner.', root: g }); }

// ───────── the night the star fell: lightning, the falling star, the blast (owner's references, 2026-12-11) ─────────
const seg = (g, a, b, r0, r1, m, n = 5) => { const d = new T.Vector3(...b).sub(new T.Vector3(...a)), c = new T.Vector3(...a).addScaledVector(d, 0.5);
  const o = mesh(g, new T.CylinderGeometry(r1, r0, d.length(), n), m, [c.x, c.y, c.z]); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return o; };

// ── storm-bolt (the studio library already has a flat lightning-bolt): one forked strike, 46 m tall, standing on its strike point. Show it for a tenth of a second with a flash cue. ──
{ const g = group('storm-bolt'), core = mat('bolt-core', '#ffffff', { glow: '#f1ecff', glowAmount: 7 }), halo = mat('bolt-halo', '#b9a6ff', { glow: '#a48cff', glowAmount: 3, opacity: 0.35 });
  const fork = (p, dir, len, r, depth) => { const steps = Math.max(3, Math.round(len / 3.2)); let a = p;
    for (let i = 0; i < steps; i++) { const b = [a[0] + dir[0] * len / steps + rr(-1.5, 1.5) * (0.4 + r * 4), a[1] + dir[1] * len / steps, a[2] + dir[2] * len / steps + rr(-1.1, 1.1) * (0.4 + r * 4)];
      seg(g, a, b, r, r * 0.9, core); seg(g, a, b, r * 3.2, r * 2.9, halo, 6);
      if (depth < 2 && rnd() < 0.42) { const s = rnd() < 0.5 ? -1 : 1; fork(b, [s * rr(0.35, 0.9), -rr(0.45, 0.8), rr(-0.4, 0.4)], len * rr(0.25, 0.45), r * 0.5, depth + 1); }
      a = b; } return a; };
  const foot = fork([rr(-5, 5), 46, 0], [0, -1, 0], 46, 0.13, 0);
  for (const o of g.children) o.position.x -= foot[0], o.position.z -= foot[2];                              // the strike point is the origin
  await writeProp({ id: 'storm-bolt', label: 'Lightning strike, forked, 46 m', tags: ['echoes', 'effect', 'storm', 'lightning', 'bolt', 'thunder'], notes: 'Stands on its strike point. Glows. Show for about 0.1 s together with a lights flash cue.', root: g }); }

// ── falling-star: a white-hot point with a soft halo and a long thin trail, cold like the night it falls through.
//    The head is at the origin and the trail runs up +Y (70 m): tilt it with `rot` so the trail points back along the
//    way it came, and move it with a linear `to`. All glow is layered see-through shells, no hard shapes. ──
{ const g = group('falling-star'), L = 70, D = T.DoubleSide;
  const core = mat('star-core', '#ffffff', { glow: '#f2f7ff', glowAmount: 12 });
  const shell = (name, col, op, amt) => mat(name, col, { glow: col, glowAmount: amt, opacity: op, side: D });
  const h1 = shell('star-halo-1', '#e4efff', 0.4, 5), h2 = shell('star-halo-2', '#b9d4ff', 0.16, 3), h3 = shell('star-halo-3', '#8fb4ff', 0.06, 2);
  const t1 = shell('star-trail-1', '#f4f8ff', 0.85, 7), t2 = shell('star-trail-2', '#c4dbff', 0.26, 3.5), t3 = shell('star-trail-3', '#86a9f2', 0.08, 2), warm = shell('star-trail-warm', '#ffd9a6', 0.22, 3);
  const spark = mat('star-spark', '#fff1d6', { glow: '#ffe0b0', glowAmount: 8 });
  mesh(g, new T.IcosahedronGeometry(0.5, 2), core, [0, 3, 0]);
  for (const [r, m] of [[1.0, h1], [1.9, h2], [3, h3]]) mesh(g, new T.SphereGeometry(r, 16, 10), m, [0, 3, 0]);
  for (const [r, len, m] of [[0.32, L, t1], [0.85, L * 0.8, t2], [1.9, L * 0.55, t3], [0.7, 14, warm]]) mesh(g, new T.CylinderGeometry(0.01, r, len, 12, 1, true), m, [0, 3 + len / 2, 0]);
  for (let i = 0; i < 26; i++) { const u = Math.pow(rnd(), 1.4), a = rr(0, 6.28), r = rr(0.2, 1.1) * (1 - u * 0.6);
    mesh(g, new T.BoxGeometry(1, 1, 1), spark, [Math.cos(a) * r, 3.5 + u * 30, Math.sin(a) * r], [rr(0, 3), rr(0, 3), 0]).scale.set(0.035, rr(0.15, 0.6), 0.035); }   // sparks stretched along the trail
  await writeProp({ id: 'falling-star', label: 'Falling star: white-hot point with a long thin trail', tags: ['echoes', 'effect', 'meteor', 'star', 'comet', 'night'], notes: 'Head at the base, trail up +Y, 73 m. Tilt with rot so the trail runs behind; move with a linear `to`. Cold white, see-through.', root: g }); }

// ── star-blast: where it lands, at night. A white dome of light in soft layers, a needle of light above it, a thin
//    shock ring racing out along the ground, dark dust rolling outward, two faint halo rings up the column, thrown
//    sparks. Cold white and blue with a little amber at the heart. 70 m tall. Key `scale` up in under a second. ──
{ const g = group('star-blast'), Hh = 70, D = T.DoubleSide;
  const shell = (name, col, op, amt, side = D) => mat(name, col, { glow: col, glowAmount: amt, opacity: op, side });
  const white = mat('blast-core', '#ffffff', { glow: '#f4f8ff', glowAmount: 12 });
  const d1 = shell('blast-dome-1', '#fdfdff', 0.85, 8), d2 = shell('blast-dome-2', '#dbe9ff', 0.36, 4.5), d3 = shell('blast-dome-3', '#a9c8ff', 0.15, 3), d4 = shell('blast-dome-4', '#7ea4f0', 0.06, 2);
  const heart = shell('blast-heart', '#fff0dc', 0.22, 4), b2 = shell('blast-beam-2', '#d5e5ff', 0.26, 4), b3 = shell('blast-beam-3', '#8fb0f5', 0.08, 2.5);
  const ring = shell('blast-shock', '#eef5ff', 0.5, 6), ring2 = shell('blast-shock-wide', '#a9c6ff', 0.1, 2.5), halo = shell('blast-halo', '#cfe0ff', 0.2, 3.5);
  const dust = mat('blast-dust', '#39445a', { opacity: 0.5 }), dustLit = mat('blast-dust-lit', '#8f8fa3', { glow: '#ffcf9a', glowAmount: 0.6, opacity: 0.42 });
  const spark = mat('blast-spark', '#f4f8ff', { glow: '#dce9ff', glowAmount: 7 });
  const dome = new T.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  for (const [r, m] of [[3.2, d1], [6, d2], [10, d3], [15.5, d4]]) { const o = mesh(g, dome, m); o.scale.set(r, r * 0.8, r); }
  mesh(g, dome, heart).scale.set(4.6, 3, 4.6);
  mesh(g, new T.CylinderGeometry(0.03, 0.3, Hh, 10, 1, true), d1, [0, Hh / 2, 0]);                             // a soft needle, fading to nothing at the top
  for (const [r, m, k] of [[1.3, b2, 0.85], [3.2, b3, 0.6]]) mesh(g, new T.CylinderGeometry(r * 0.25, r, Hh * k, 14, 1, true), m, [0, Hh * k / 2, 0]);
  mesh(g, new T.RingGeometry(12, 27, 64), ring2, [0, 0.45, 0], [-Math.PI / 2, 0, 0]);                              // a soft wash along the ground, no hard ring
  mesh(g, new T.CylinderGeometry(22, 22, 1.1, 64, 1, true), ring2, [0, 0.9, 0]);                                   // the ring has a little height in the fog
  const puff = new T.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 64; i++) { const a = rr(0, 6.283), R = rr(7, 19), s = rr(1.2, 3.4) * (1.15 - R / 26);
    const o = mesh(g, puff, R < 10.5 ? dustLit : dust, [Math.cos(a) * R, rr(0.6, 1.2) * s, Math.sin(a) * R], [rr(0, 3), rr(0, 3), 0]); o.scale.set(s * rr(1, 1.5), s * rr(0.5, 0.8), s * rr(1, 1.5)); }
  for (let i = 0; i < 30; i++) { const a = rr(0, 6.283), l = rr(6, 22), tilt = rr(0.15, 1.1), r0 = rr(2, 5);
    seg(g, [Math.cos(a) * r0 * Math.sin(tilt), r0 * Math.cos(tilt), Math.sin(a) * r0 * Math.sin(tilt)], [Math.cos(a) * l * Math.sin(tilt), l * Math.cos(tilt), Math.sin(a) * l * Math.sin(tilt)], 0.07, 0.008, spark, 4); }
  await writeProp({ id: 'star-blast', label: 'Star impact at night: dome of light, shock ring, dust', tags: ['echoes', 'effect', 'explosion', 'blast', 'impact', 'shockwave', 'night'], notes: '70 m tall, 52 m across. Cold white and blue, layered see-through glow. Key scale up over 0.5 to 0.9 s with a flash cue and an impact camera move.', root: g }); }

// ── grass-tuft: a clump of long grass that can thrash (give it a fast `sway`). Stand a few round a wind trap. ──
{ const g = group('grass-tuft'), greens = ['#4f6a2c', '#63803a', '#3f5626', '#7a8a45'].map((c, i) => mat('tuft-' + i, c, { side: T.DoubleSide }));
  for (let i = 0; i < 22; i++) { const a = rr(0, 6.283), r = rr(0, 0.22), h = rr(0.28, 0.62), w = rr(0.02, 0.04), lean = rr(0.05, 0.3), x = Math.cos(a) * r, z = Math.sin(a) * r, dx = Math.cos(a) * lean, dz = Math.sin(a) * lean, px = -Math.sin(a) * w, pz = Math.cos(a) * w;
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute([x - px, 0, z - pz, x + px, 0, z + pz, x + dx, h, z + dz], 3)); geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2)); geo.computeVertexNormals(); mesh(g, geo, greens[i % 4]); }
  await writeProp({ id: 'grass-tuft', label: 'Tuft of long grass', tags: ['echoes', 'grass', 'tuft', 'plant', 'wind'], notes: '0.6 m tall, 0.5 m across. Give it sway { angle: 0.3, period: 0.2 } near wind.', root: g }); }

// ── tin cans: round and crushed flat, plain and red. Bigger than life (0.26 m) so they read in a 9:16 frame.
//    No two faces share a plane (the first build flickered where rim and body caps met). ──
for (const [id, label, col, flat] of [['tin-can', 'Tin can', '#b9bec2', 0], ['tin-can-red', 'Tin can, painted red', '#c8302a', 0], ['tin-can-flat', 'Tin can crushed flat', '#b9bec2', 1], ['tin-can-flat-red', 'Tin can crushed flat, painted red', '#c8302a', 1]]) {
  const g = group(id), body = mat('can-' + id, col, { metal: 0.5, rough: 0.45 }), rim = mat('can-rim-' + id, '#8d9296', { metal: 0.6, rough: 0.4 });
  const tube = (r, h, y, m, n = 16) => mesh(g, new T.CylinderGeometry(r, r, h, n), m, [0, y, 0]);
  if (flat) { tube(0.17, 0.035, 0.0175, body); mesh(g, new T.CylinderGeometry(0.12, 0.12, 0.016, 14), rim, [0.02, 0.036, 0.01]); mesh(g, new T.BoxGeometry(0.3, 0.014, 0.02), rim, [0, 0.041, 0], [0, 0.6, 0]); }
  else { tube(0.1, 0.25, 0.13, body); for (const y of [0.013, 0.247]) tube(0.106, 0.026, y, rim); for (const y of [0.09, 0.17]) mesh(g, new T.CylinderGeometry(0.103, 0.103, 0.012, 16, 1, true), rim, [0, y, 0]); }
  await writeProp({ id, label, tags: ['echoes', 'can', 'tin', 'trap finder'], notes: flat ? 'Lies flat, 0.34 m across.' : 'Upright, 0.26 m. Held at the bottom.', ...(flat ? {} : { grip: { at: [0, 0.1, 0], r: [0, 0, 0] } }), root: g }); }

// ── mud-patch: a wet, churned patch of mud lying over a road, 3.4 m across. ──
{ const g = group('mud-patch'), mud = mat('mud', '#3a2c20', { rough: 0.35, metal: 0.05 }), wet = mat('mud-wet', '#2a211a', { rough: 0.12, metal: 0.1 }), clod = mat('mud-clod', '#4a3a2a', { rough: 0.9 });
  const blob = (r, y, m, k) => { const sh = new T.Shape(); for (let i = 0; i <= 28; i++) { const a = i / 28 * 6.283, q = r * (1 + 0.22 * Math.sin(a * 3 + k) + 0.12 * Math.sin(a * 7 + k * 2)); i ? sh.lineTo(Math.cos(a) * q, Math.sin(a) * q) : sh.moveTo(Math.cos(a) * q, Math.sin(a) * q); }
    mesh(g, new T.ShapeGeometry(sh), m, [0, y, 0], [-Math.PI / 2, 0, 0]); };
  blob(1.5, 0.012, mud, 0.4); blob(0.8, 0.02, wet, 2.1); 
  for (let i = 0; i < 4; i++) { const o = mesh(g, new T.CircleGeometry(rr(0.18, 0.4), 12), wet, [rr(-0.9, 0.9), 0.024, rr(-0.9, 0.9)], [-Math.PI / 2, 0, 0]); o.scale.x = rr(1, 1.8); }
  for (let i = 0; i < 26; i++) { const a = rr(0, 6.283), r = rr(0.3, 1.55); const o = mesh(g, new T.IcosahedronGeometry(1, 0), clod, [Math.cos(a) * r, 0.02, Math.sin(a) * r], [rr(0, 3), rr(0, 3), 0]); o.scale.set(rr(0.05, 0.14), rr(0.02, 0.05), rr(0.05, 0.14)); }
  await writeProp({ id: 'mud-patch', label: 'Patch of wet mud on a road', tags: ['echoes', 'mud', 'ground', 'puddle'], notes: '3.4 m across, 5 cm high. Lay it on the road.', root: g }); }
