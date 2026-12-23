import * as THREE from 'three';
import { bar, box, canvasTexture, cyl, mesh, rbox, sphere } from '../kit.js';
import { rng } from '../../core/math.js';

// Kitchen and dining area of the living-room-scene, through the wide opening in the living room's left wall.
// Room: x −7.2..−3, z 0..3.67 (front wall one-sided, like the living room's). Kitchen run on the far wall (x −7.2):
// fridge, range with hood, sink under a window; oak dining table with four chairs under a pendant near the opening.
// Shares the living room's floor, plaster, trim and window view so both rooms read as one home.
export function addKitchen(add, { matte, woodMap, floorColors, plaster, trim, dark, view, time }) {
  const dusk = time === 'dusk', night = time === 'night';
  const X0 = -7.2, X1 = -3, Z0 = 0, Z1 = 3.67, H = 3.3;
  const inX = X0 + 0.065; // far wall inner face
  const shell = (w, h, d, m, xyz) => add(box(w, h, d, m, xyz, null, { cast: false }));

  // floor (same planks as the living room) and ceiling
  add(box(X1 - X0, 0.14, Z1 - Z0 + 0.2, matte('#59422e'), [(X0 + X1) / 2, -0.085, (Z0 + Z1) / 2]));
  const random = rng(77);
  for (let row = 0; row < 19; row++) {
    const seam = X0 + (row % 4) * 0.48 + 0.6;
    for (let x = X0; x < X1 - 0.001;) {
      const end = x < seam ? seam : Math.min(x + 2.15, X1);
      add(box(end - x - 0.002, 0.02, 0.198, floorColors[Math.floor(random() * 8)], [(x + end) / 2, -0.01, Z0 + 0.1 + row * 0.2]));
      x = end;
    }
  }
  shell(X1 - X0, 0.1, Z1 - Z0 + 0.2, matte('#c8b8a4'), [(X0 + X1) / 2, 3.32, (Z0 + Z1) / 2]);

  // walls: side wall at z 0, far wall at x −7.2 with a window over the sink, one-sided front wall at z 3.67
  shell(X1 - X0, H, 0.13, plaster, [(X0 + X1) / 2, H / 2, Z0]);
  const winZ0 = 2.4, winZ1 = 3.3, winY0 = 1.1, winY1 = 2.2;
  shell(0.13, H, winZ0 - Z0, plaster, [X0, H / 2, (Z0 + winZ0) / 2]);
  shell(0.13, H, 3.8 - winZ1, plaster, [X0, H / 2, (winZ1 + 3.8) / 2]);
  shell(0.13, winY0, winZ1 - winZ0, plaster, [X0, winY0 / 2, (winZ0 + winZ1) / 2]);
  shell(0.13, H - winY1, winZ1 - winZ0, plaster, [X0, (H + winY1) / 2, (winZ0 + winZ1) / 2]);
  const front = add(mesh(new THREE.PlaneGeometry(X1 - X0, H), plaster, [(X0 + X1) / 2, H / 2, Z1], [0, Math.PI, 0], { cast: false }));
  front.receiveShadow = true;
  for (const [y, h, depth] of [[0.065, 0.13, 0.05], [3.16, 0.045, 0.055], [3.21, 0.06, 0.09], [3.265, 0.05, 0.13]]) {
    shell(X1 - X0, h, depth, trim, [(X0 + X1) / 2, y, Z0 + 0.065 + depth / 2]);
    if (y > 1) shell(X1 - X0, h, depth, trim, [(X0 + X1) / 2, y, Z1 - depth / 2]);
    if (y > 1) shell(depth, h, Z1 - Z0, trim, [inX + depth / 2, y, (Z0 + Z1) / 2]);
  }
  shell(X1 - X0 - 0.1, 0.13, 0.05, trim, [(X0 + X1) / 2 + 0.05, 0.065, Z1 - 0.025]);

  // window over the sink: same view as the living room window, trim and sill
  add(mesh(new THREE.PlaneGeometry(winZ1 - winZ0 + 0.1, winY1 - winY0 + 0.1), new THREE.MeshBasicMaterial({ map: view, color: view ? '#ffffff' : '#fff6d3' }),
    [X0 - 0.07, (winY0 + winY1) / 2, (winZ0 + winZ1) / 2], [0, Math.PI / 2, 0], { cast: false }));
  for (const z of [winZ0, (winZ0 + winZ1) / 2, winZ1]) shell(0.15, winY1 - winY0, 0.045, trim, [X0 + 0.02, (winY0 + winY1) / 2, z]);
  for (const y of [winY0, winY1]) shell(0.12, 0.045, winZ1 - winZ0, trim, [X0 + 0.02, y, (winZ0 + winZ1) / 2]);

  // materials
  const cabinet = matte('#6f7d6a', { roughness: 0.55 }); // muted sage painted shaker
  const cabinetEdge = matte('#5f6b5b', { roughness: 0.55 });
  const quartz = matte('#e7e1d6', { roughness: 0.32 });
  const brass = matte('#b8955a', { metalness: 0.8, roughness: 0.35 });
  const steel = matte('#b9bcbd', { metalness: 0.35, roughness: 0.3 }); // no env map: keep metals part-diffuse
  const blackGlass = matte('#141516', { roughness: 0.18 });
  const oak = matte('#ffffff', { map: woodMap, bumpMap: woodMap, bumpScale: 0.006 });
  const tiles = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#cfc8bb'; ctx.fillRect(0, 0, w, h);
    const r = rng(5);
    for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < w; x += 64) {
      ctx.fillStyle = `hsl(40, 18%, ${86 + r() * 6}%)`; ctx.fillRect(x + 2, y + 2, 60, 28);
    }
  }, { repeat: [6, 3] });
  const tile = matte(tiles ? '#ffffff' : '#ece6da', { map: tiles, roughness: 0.4 });

  // shaker base cabinet run along the far wall from z0 to z1 (doors face +X)
  const counterTop = 0.92, depth = 0.62, front_ = inX + depth;
  function baseRun(z0, z1, { doors = true } = {}) {
    const w = z1 - z0, zc = (z0 + z1) / 2;
    add(box(depth - 0.05, 0.1, w, matte('#2f2a25'), [inX + (depth - 0.05) / 2 - 0.02, 0.05, zc]));
    add(box(depth - 0.03, 0.78, w, cabinet, [inX + (depth - 0.03) / 2, 0.49, zc]));
    if (doors) {
      const n = Math.max(1, Math.round(w / 0.5));
      for (let i = 0; i < n; i++) {
        const dz = z0 + (i + 0.5) * w / n;
        add(box(0.02, 0.56, w / n - 0.04, cabinetEdge, [front_ - 0.02, 0.4, dz]));
        add(box(0.015, 0.48, w / n - 0.14, cabinet, [front_ - 0.006, 0.4, dz]));
        add(box(0.02, 0.15, w / n - 0.04, cabinetEdge, [front_ - 0.02, 0.79, dz]));
        add(bar([front_ + 0.015, 0.79, dz - 0.07], [front_ + 0.015, 0.79, dz + 0.07], 0.007, brass, 6));
        add(bar([front_ + 0.015, 0.6, dz + (i % 2 ? -1 : 1) * (w / n / 2 - 0.07)], [front_ + 0.015, 0.45, dz + (i % 2 ? -1 : 1) * (w / n / 2 - 0.07)], 0.007, brass, 6));
      }
    }
    add(box(depth + 0.03, 0.035, w, quartz, [inX + (depth + 0.03) / 2, counterTop - 0.0175, zc]));
  }

  // fridge in the corner by the side wall
  add(rbox(0.72, 1.86, 0.76, 0.02, steel, [inX + 0.37, 0.93, Z0 + 0.065 + 0.4]));
  add(box(0.005, 0.01, 0.74, matte('#2b2b2b'), [inX + 0.735, 1.22, Z0 + 0.465]));
  for (const [y0, y1] of [[0.35, 1.1], [1.3, 1.75]]) add(bar([inX + 0.77, y0, Z0 + 0.8], [inX + 0.77, y1, Z0 + 0.8], 0.012, steel, 8));
  add(box(depth, 0.5, 0.78, cabinet, [inX + depth / 2, 2.14, Z0 + 0.465])); // over-fridge cabinet
  baseRun(0.88, 1.02, { doors: false });
  // range: oven front, black glass top, four burners, knobs; hood and chimney above
  const rz = 1.4, rw = 0.76;
  add(box(depth - 0.02, 0.88, rw, steel, [inX + (depth - 0.02) / 2, 0.44, rz]));
  add(box(0.02, 0.46, rw - 0.1, blackGlass, [front_ - 0.01, 0.42, rz]));
  add(bar([front_ + 0.02, 0.71, rz - 0.3], [front_ + 0.02, 0.71, rz + 0.3], 0.01, steel, 8));
  add(box(depth - 0.02, 0.02, rw, blackGlass, [inX + (depth - 0.02) / 2, 0.895, rz]));
  for (const [dx, dz] of [[0.16, -0.18], [0.16, 0.18], [0.42, -0.18], [0.42, 0.18]]) add(cyl(0.08, 0.08, 0.004, matte('#2a2a2a'), [inX + dx, 0.907, rz + dz], null, 24));
  for (const dz of [-0.27, -0.09, 0.09, 0.27]) add(cyl(0.02, 0.02, 0.025, matte('#d0d0cc'), [front_ + 0.005, 0.82, rz + dz], [0, 0, Math.PI / 2], 12));
  add(box(0.5, 0.12, 0.8, steel, [inX + 0.25, 1.68, rz]));
  add(box(0.3, 1.5, 0.34, steel, [inX + 0.15, 2.5, rz]));
  baseRun(1.78, Z1 - 0.06);
  // backsplash and upper cabinets between the hood and the window
  for (const [z0, z1, top] of [[0.88, winZ0, counterTop + 0.62], [winZ0, winZ1, winY0 - 0.03], [winZ1, Z1 - 0.06, counterTop + 0.62]]) {
    add(box(0.012, top - counterTop, z1 - z0, tile, [inX + 0.006, (counterTop + top) / 2, (z0 + z1) / 2]));
  }
  add(box(0.34, 0.72, 0.56, cabinet, [inX + 0.17, 2.0, 2.08]));
  add(box(0.02, 0.62, 0.48, cabinetEdge, [inX + 0.345, 2.0, 2.08]));
  add(bar([inX + 0.36, 1.72, 1.88], [inX + 0.36, 1.84, 1.88], 0.007, brass, 6));
  // under-cabinet light strip
  const strip = matte('#fff1d8', { emissive: '#ffe2b4', emissiveIntensity: 1.2 });
  add(box(0.03, 0.01, 0.5, strip, [inX + 0.25, 1.635, 2.08]));
  // open oak shelf right of the window with jars
  add(box(0.24, 0.03, 0.3, oak, [inX + 0.12, 1.75, 3.48]));
  for (const [dz, h, c] of [[-0.08, 0.16, '#d9cfbe'], [0.06, 0.12, '#8a6a4a']]) add(cyl(0.045, 0.045, h, matte(c), [inX + 0.12, 1.765 + h / 2, 3.48 + dz], null, 20));
  // sink: undermount basin cut into the top (dark inset), faucet, dish rack
  const sz = (winZ0 + winZ1) / 2;
  add(box(0.42, 0.005, 0.6, matte('#3c3f41', { roughness: 0.3 }), [inX + 0.34, counterTop + 0.001, sz]));
  add(box(0.4, 0.004, 0.58, matte('#9da2a4', { roughness: 0.25 }), [inX + 0.34, counterTop + 0.002, sz]));
  add(cyl(0.018, 0.022, 0.3, brass, [inX + 0.08, counterTop + 0.15, sz], null, 12));
  add(bar([inX + 0.08, counterTop + 0.3, sz], [inX + 0.26, counterTop + 0.3, sz], 0.014, brass, 10));
  add(bar([inX + 0.26, counterTop + 0.3, sz], [inX + 0.27, counterTop + 0.24, sz], 0.014, brass, 10));
  add(cyl(0.012, 0.012, 0.05, brass, [inX + 0.08, counterTop + 0.04, sz + 0.12], null, 10));
  const rack = matte('#d8d8d2', { roughness: 0.5 });
  const rz0 = sz - 0.7;
  add(box(0.3, 0.015, 0.38, rack, [inX + 0.3, counterTop + 0.01, rz0]));
  for (let i = 0; i < 7; i++) add(box(0.25, 0.09, 0.006, rack, [inX + 0.3, counterTop + 0.06, rz0 - 0.16 + i * 0.053]));
  for (let i = 0; i < 3; i++) add(cyl(0.11, 0.11, 0.012, matte('#f1ede4'), [inX + 0.3, counterTop + 0.12, rz0 - 0.1 + i * 0.07], [Math.PI / 2, 0, 0], 28));
  // counter dressing: cutting board, utensil crock, kettle on the range
  add(rbox(0.3, 0.02, 0.42, 0.01, oak, [inX + 0.32, counterTop + 0.01, 3.4], [0, 0.12, 0]));
  add(cyl(0.06, 0.055, 0.15, matte('#e6ded0'), [inX + 0.14, counterTop + 0.075, 1.92], null, 20));
  for (const [dx, dz] of [[0, 0], [0.02, 0.025], [-0.02, 0.02]]) add(bar([inX + 0.14 + dx, counterTop + 0.1, 1.92 + dz], [inX + 0.14 + dx * 2, counterTop + 0.3, 1.92 + dz * 2], 0.008, oak, 6));
  add(mesh(new THREE.LatheGeometry([[0, 0], [0.09, 0], [0.1, 0.06], [0.085, 0.15], [0.04, 0.18], [0, 0.18]].map(([x, y]) => new THREE.Vector2(x, y)), 28), matte('#2f3a36', { roughness: 0.4 }), [inX + 0.42, 0.905, rz + 0.18]));

  // dining: oak table along Z near the opening, four chairs, a pendant over it, a print on the side wall
  const tx = -4.75, tz = 1.85, tw = 0.92, tl = 1.6, th = 0.76;
  add(rbox(tw, 0.04, tl, 0.01, oak, [tx, th - 0.02, tz]));
  add(box(tw - 0.12, 0.08, tl - 0.14, oak, [tx, th - 0.08, tz]));
  for (const sx of [-1, 1]) for (const sz2 of [-1, 1]) add(box(0.06, th - 0.04, 0.06, oak, [tx + sx * (tw / 2 - 0.08), (th - 0.04) / 2, tz + sz2 * (tl / 2 - 0.1)]));
  add(box(0.36, 0.006, tl - 0.2, matte('#d9cdb6'), [tx, th + 0.003, tz])); // linen runner
  const chairWood = matte('#5a3f2c', { map: woodMap });
  for (const side of [-1, 1]) for (const dz of [-0.4, 0.4]) {
    const cx = tx + side * 0.68, cz = tz + dz;
    add(rbox(0.44, 0.04, 0.44, 0.01, chairWood, [cx, 0.46, cz]));
    for (const lx of [-0.18, 0.18]) for (const lz of [-0.18, 0.18]) add(box(0.035, 0.44, 0.035, chairWood, [cx + lx, 0.22, cz + lz]));
    const bx = cx + side * 0.2;
    for (const lz of [-0.18, 0.18]) add(box(0.035, 0.48, 0.035, chairWood, [bx, 0.7, cz + lz]));
    add(rbox(0.03, 0.1, 0.4, 0.008, chairWood, [bx, 0.9, cz]));
    add(rbox(0.03, 0.06, 0.4, 0.008, chairWood, [bx, 0.72, cz]));
  }
  add(bar([tx, 3.27, tz], [tx, 2.2, tz], 0.006, dark, 6));
  const pendantShade = matte('#2f3330', { roughness: 0.45, side: THREE.DoubleSide });
  add(mesh(new THREE.CylinderGeometry(0.07, 0.25, 0.2, 40, 1, true), pendantShade, [tx, 2.12, tz], null, { cast: false }));
  const pendantBulb = add(sphere(0.04, new THREE.MeshBasicMaterial({ color: '#fff4d1' }), [tx, 2.05, tz]));
  // print and a wall clock on the side wall
  add(rbox(0.62, 0.82, 0.03, 0.006, dark, [tx, 1.65, Z0 + 0.08]));
  const printTex = canvasTexture(128, 170, (ctx, w, h) => {
    ctx.fillStyle = '#efe6d6'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c98f5a'; ctx.beginPath(); ctx.arc(w * 0.5, h * 0.42, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6f7d6a'; ctx.fillRect(w * 0.18, h * 0.62, w * 0.64, 10);
  });
  add(mesh(new THREE.PlaneGeometry(0.54, 0.74), matte(printTex ? '#ffffff' : '#e8dccb', { map: printTex }), [tx, 1.65, Z0 + 0.097]));
  add(cyl(0.16, 0.16, 0.03, matte('#f3efe6'), [-6.2, 2.35, Z0 + 0.08], [Math.PI / 2, 0, 0], 32));
  add(cyl(0.165, 0.165, 0.025, dark, [-6.2, 2.35, Z0 + 0.075], [Math.PI / 2, 0, 0], 32));
  add(box(0.008, 0.1, 0.004, dark, [-6.2, 2.38, Z0 + 0.1]));
  add(box(0.07, 0.008, 0.004, dark, [-6.17, 2.35, Z0 + 0.1]));
  // a runner rug along the kitchen run
  add(rbox(0.75, 0.012, 2.1, 0.01, matte('#7c5a43', { roughness: 0.95 }), [front_ + 0.55, 0.008, 2.4]));

  // light: pendant over the table, under-cabinet strip, window light by time of day
  const pendant = add(new THREE.PointLight('#ffd2a0', 9, 5.5, 1.7));
  pendant.position.set(tx, 1.98, tz);
  pendant.castShadow = true; pendant.shadow.mapSize.set(512, 512); pendant.shadow.bias = -0.002;
  const counter = add(new THREE.PointLight('#ffe2b8', 2.2, 1.8, 2));
  counter.position.set(inX + 0.3, 1.55, 2.1);
  if (!night) {
    const sun = add(new THREE.SpotLight(dusk ? '#ffa266' : '#fff1d9', dusk ? 45 : 90, 9, 0.7, 0.8));
    sun.position.set(X0 - 1.2, 2.5, (winZ0 + winZ1) / 2);
    sun.target.position.set(-4.4, 0.4, 2.2); add(sun.target);
  }
  return {
    applyLights(mode) {
      const on = mode !== 'off';
      pendant.intensity = on ? 9 : 0;
      counter.intensity = on ? 2.2 : 0;
      strip.emissiveIntensity = on ? 1.2 : 0;
      pendantBulb.material.color.set(on ? '#fff4d1' : '#4a443c');
    },
  };
}
