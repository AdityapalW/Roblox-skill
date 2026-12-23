// Home interiors for the sleep film (and any later film set at home): a room set builder with two
// presets (bedroom-set, living-room-set) plus furniture and practical-light props. Original designs,
// drawn and modelled in code; everything seeded (no Math.random), so a frame depends only on t.
//
// Conventions: metres, +Y up, the camera side is +Z (a room's back wall is toward -Z), each prop's
// origin is the floor point under its centre unless noted.
//
// Props (prop shapes, registered in props.js):
//   bed           double bed, headboard toward -Z; open = duvet folded back 0 (to the chest) .. 1 (off)
//   nightstand    bedside cabinet, top at 0.58 m
//   alarm-clock   digital clock, face +Z; open = time in hours after midnight; clip 'ring' shakes + flashes, 'off' blanks it
//   couch         three-seat sofa, back toward -Z, seat top 0.46 m
//   lamp          table / floor lamp with a real point light; open = brightness 0..1
//   room-light    a bare light (point or spot) for practical motivation; open = brightness 0..1
//   window-view   the view through a window (emissive card); clip 'night' | 'dusk' | 'day'
//   sticky-note   paper note with handwritten text, face +Z
//   book          hardback; open = 0 closed .. 1 lying open
import * as THREE from 'three';
import { box, rbox, cyl, sphere, mesh, std, canvasTexture } from '../kit.js';
import { rng } from '../../core/math.js';

const owned = (m) => { m.userData.instanceOwned = true; return m; };
const texMat = (tex, fallback, extra = {}) => (tex ? owned(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, ...extra })) : std(fallback));
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

const planks = (base, line, repeat, seed = 3) => canvasTexture(512, 512, (g, w, h) => {
  const r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.07})`; g.fillRect(0, i * 64, w, 64);
    g.fillStyle = line; g.fillRect(0, i * 64, w, 2);
    g.fillRect(r() * w, i * 64, 2, 64);
    for (let k = 0; k < 5; k++) { g.strokeStyle = 'rgba(70,40,15,0.10)'; g.beginPath(); g.moveTo(0, i * 64 + 10 + r() * 44); g.bezierCurveTo(w * 0.3, i * 64 + r() * 60, w * 0.6, i * 64 + r() * 60, w, i * 64 + 10 + r() * 44); g.stroke(); }
  }
}, { repeat });

// ---------- window views (shared by the room sets and the window-view prop) ----------
export function drawWindowView(g, w, h, mode = 'night', seed = 12) {
  const r = rng(seed);
  const sky = { night: ['#060a1f', '#1b2350'], dusk: ['#3d3a7a', '#f39a73'], day: ['#7fb2e8', '#dcecf7'] }[mode] || ['#060a1f', '#1b2350'];
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, sky[0]); gr.addColorStop(0.75, sky[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (mode === 'night') {
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; const s = 1 + r() * 2.2; g.fillRect(r() * w, r() * h * 0.6, s, s); }
    // crescent moon high in the pane
    g.fillStyle = '#fff3cf'; g.shadowColor = '#fff3cf'; g.shadowBlur = 40; g.beginPath(); g.arc(w * 0.7, h * 0.22, w * 0.09, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0;
    g.fillStyle = sky[0]; g.beginPath(); g.arc(w * 0.7 + w * 0.045, h * 0.22 - w * 0.03, w * 0.085, 0, Math.PI * 2); g.fill();
  } else if (mode === 'day') {
    for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(255,255,255,0.85)'; const x = r() * w, y = h * (0.1 + r() * 0.3); for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + k * 22, y + (k % 2) * 6, 20 + r() * 10, 0, 7); g.fill(); } }
  }
  // skyline: windows lit at night, flat by day
  for (let i = 0; i < 12; i++) {
    const bw = 40 + r() * 70, bh = 90 + r() * 200, x = i * (w / 11) - 30;
    g.fillStyle = mode === 'night' ? ['#0e1330', '#141a3c', '#101632'][i % 3] : mode === 'dusk' ? ['#4b3f6e', '#5a4a78'][i % 2] : ['#b8c4cf', '#a9b6c2', '#c7cfd6'][i % 3];
    g.fillRect(x, h - bh, bw, bh);
    for (let y = h - bh + 12; y < h - 10; y += 22) for (let xx = x + 6; xx < x + bw - 10; xx += 16) {
      const lit = r();
      if (mode === 'night') { if (lit > 0.82) { g.fillStyle = lit > 0.95 ? '#ffd98a' : '#e9b866'; g.fillRect(xx, y, 8, 11); } }
      else if (mode === 'dusk') { if (lit > 0.6) { g.fillStyle = '#ffcf8a'; g.fillRect(xx, y, 8, 11); } }
      else { g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(xx, y, 8, 11); }
    }
  }
}
const VIEW_TEX = new Map();
function viewTexture(mode, seed) {
  const k = `${mode}:${seed}`;
  if (!VIEW_TEX.has(k)) VIEW_TEX.set(k, canvasTexture(512, 640, (g, w, h) => drawWindowView(g, w, h, mode, seed)));
  return VIEW_TEX.get(k);
}
const viewMaterial = (mode, seed, glow) => {
  const tex = viewTexture(mode, seed);
  return owned(new THREE.MeshBasicMaterial({ map: tex, color: tex ? new THREE.Color(glow, glow, glow) : '#1b2350' }));
};

// ---------- room sets ----------
// params: width, depth, height, wall, floor, trim, window: { x, w, y0, y1 } on the back wall,
// view 'night' | 'dusk' | 'day' | 'none' (none: leave the pane for a window-view prop),
// ceiling (default true), sideWalls 'left' | 'both' | 'none', art (framed picture colour) and decor.
function room(params = {}) {
  const P = { width: 5.2, depth: 4.6, height: 2.7, wall: '#55688f', floor: '#b98a5e', trim: '#efe7da', window: { x: 1.45, w: 1.2, y0: 0.95, y1: 2.15 }, view: 'night', ceiling: true, sideWalls: 'both', art: '#f2b56b', rug: '#3c4a7a', plant: true, seed: 5, ...params };
  const root = new THREE.Group(); root.name = 'room set';
  const W = P.width, D = P.depth, H = P.height, z0 = -D / 2;
  const wall = std(P.wall, 0.92), trim = std(P.trim, 0.55);
  root.add(mesh(new THREE.PlaneGeometry(W, D), texMat(planks(P.floor, 'rgba(60,35,15,0.55)', [2.5, 2.5], P.seed), P.floor, { roughness: 0.55 }), [0, 0, 0], [-Math.PI / 2, 0, 0], { cast: false }));
  // back wall around the window opening
  const { x: wx, w: ww, y0, y1 } = P.window;
  const T = 0.12;
  root.add(box(wx - ww / 2 + W / 2, H, T, wall, [(-W / 2 + wx - ww / 2) / 2, H / 2, z0]));
  root.add(box(W / 2 - (wx + ww / 2), H, T, wall, [(wx + ww / 2 + W / 2) / 2, H / 2, z0]));
  root.add(box(ww, y0, T, wall, [wx, y0 / 2, z0]), box(ww, H - y1, T, wall, [wx, (y1 + H) / 2, z0]));
  // window frame, mullions, sill
  const fr = std(P.trim, 0.45);
  root.add(box(ww + 0.1, 0.07, 0.16, fr, [wx, y0, z0 + 0.02]), box(ww + 0.1, 0.07, 0.16, fr, [wx, y1, z0 + 0.02]));
  root.add(box(0.07, y1 - y0, 0.16, fr, [wx - ww / 2, (y0 + y1) / 2, z0 + 0.02]), box(0.07, y1 - y0, 0.16, fr, [wx + ww / 2, (y0 + y1) / 2, z0 + 0.02]));
  root.add(box(0.04, y1 - y0, 0.08, fr, [wx, (y0 + y1) / 2, z0]), box(ww, 0.04, 0.08, fr, [wx, (y0 + y1) / 2, z0]));
  root.add(box(ww + 0.3, 0.05, 0.24, fr, [wx, y0 - 0.03, z0 + 0.1]));
  if (P.view !== 'none') root.add(mesh(new THREE.PlaneGeometry(ww, y1 - y0), viewMaterial(P.view, 12, P.view === 'day' ? 1 : 0.9), [wx, (y0 + y1) / 2, z0 - 0.08], null, { cast: false, receive: false }));
  // curtains (soft folds) either side of the window, rod above
  const cur = std(P.curtain || '#c9b48f', 0.95);
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    for (let i = 0; i < 4; i++) g.add(cyl(0.05, 0.06, H - 0.35, cur, [s * (ww / 2 + 0.08 + i * 0.075), (H - 0.35) / 2 + 0.05, z0 + 0.14 + (i % 2) * 0.02], null, 10));
    root.add(g);
  }
  root.add(cyl(0.015, 0.015, ww + 0.9, std('#4a3a2a', 0.4, 0.5), [wx, H - 0.25, z0 + 0.16], [0, 0, Math.PI / 2], 8));
  // skirting along the back wall
  root.add(box(W, 0.1, 0.03, trim, [0, 0.05, z0 + 0.075], null, { cast: false }));
  // side walls
  if (P.sideWalls !== 'none') {
    for (const s of P.sideWalls === 'both' ? [-1, 1] : [-1]) {
      root.add(box(T, H, D, wall, [s * W / 2, H / 2, 0]));
      root.add(box(0.03, 0.1, D, trim, [s * (W / 2 - 0.075), 0.05, 0], null, { cast: false }));
    }
  }
  if (P.ceiling) root.add(box(W + 0.2, 0.08, D + 0.1, std('#e9e3d8', 0.95), [0, H + 0.04, 0]));
  // framed art on the back wall (abstract shapes)
  if (P.art) {
    const art = canvasTexture(384, 288, (g, w, h) => {
      const r = rng(P.seed + 9);
      g.fillStyle = '#f4efe6'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 5; i++) { g.fillStyle = [P.art, '#e0735a', '#4f7dc9', '#2f3f63', '#f6d58b'][i]; g.beginPath(); g.arc(60 + r() * (w - 120), 50 + r() * (h - 100), 30 + r() * 60, 0, 7); g.fill(); }
    });
    const ax = P.artX ?? -0.9;
    root.add(box(0.94, 0.72, 0.04, std('#2b2420', 0.5), [ax, 1.75, z0 + 0.08]));
    root.add(mesh(new THREE.PlaneGeometry(0.84, 0.62), texMat(art, P.art, { roughness: 0.7 }), [ax, 1.75, z0 + 0.105], null, { cast: false }));
  }
  // rug
  if (P.rug) {
    const rug = canvasTexture(512, 384, (g, w, h) => { g.fillStyle = P.rug; g.fillRect(0, 0, w, h); g.strokeStyle = '#e9d9b8'; g.lineWidth = 12; g.strokeRect(22, 22, w - 44, h - 44); g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 6; g.strokeRect(46, 46, w - 92, h - 92); });
    root.add(mesh(new THREE.PlaneGeometry(P.rugSize?.[0] ?? 2.6, P.rugSize?.[1] ?? 1.9), texMat(rug, P.rug, { roughness: 1 }), [P.rugAt?.[0] ?? 0.2, 0.006, P.rugAt?.[1] ?? 0.4], [-Math.PI / 2, 0, 0], { cast: false }));
  }
  // potted plant in a back corner
  if (P.plant) {
    const px = P.plantX ?? -(W / 2 - 0.45), pz = z0 + 0.45;
    root.add(cyl(0.2, 0.15, 0.36, std('#d9d2c5', 0.6), [px, 0.18, pz], null, 18));
    const leaf = std('#3f7f4a', 0.8), leaf2 = std('#4f9658', 0.8), r = rng(P.seed + 2);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, rr = 0.08 + r() * 0.12; const l = sphere(0.16 + r() * 0.08, i % 2 ? leaf : leaf2, [px + Math.cos(a) * rr, 0.55 + r() * 0.45, pz + Math.sin(a) * rr], 10); l.scale.set(0.7, 1.3, 0.7); root.add(l); }
  }
  // a coffee table (living room)
  if (P.table) {
    const [tx, tz] = P.table, wood = std('#7a5235', 0.5);
    root.add(rbox(1.1, 0.06, 0.6, 0.02, wood, [tx, 0.42, tz]));
    for (const sx of [-0.48, 0.48]) for (const sz of [-0.24, 0.24]) root.add(cyl(0.025, 0.02, 0.4, std('#3a2a1e', 0.5), [tx + sx, 0.2, tz + sz], null, 8));
    root.add(cyl(0.05, 0.045, 0.1, std('#f2efe8', 0.4), [tx + 0.3, 0.5, tz], null, 14));
  }
  return { root };
}
export const HOME_SETS = {
  'bedroom-set': (p = {}) => room({ ...p }),
  'living-room-set': (p = {}) => room({ wall: '#e3c29b', floor: '#a7774f', window: { x: -1.3, w: 1.4, y0: 0.9, y1: 2.2 }, view: 'day', art: '#4f7dc9', artX: 1.2, rug: '#a6463b', rugAt: [0.3, 0.5], plantX: 2.1, table: [0.3, 0.75], curtain: '#7f9c8a', ...p }),
};

// ---------- bed ----------
// params: width (1.5), length (2.05), frame, sheet, duvet, pillow colours. Origin: floor centre of the
// bed; headboard toward -Z. Marks (local): mattress top y 0.56, pillow centre [0, 0.66, -0.78].
// open: duvet fold 0 = pulled up to the chest of someone lying with the head on the pillow, 1 = thrown back.
function bed(params = {}) {
  const W = params.width ?? 1.5, L = params.length ?? 2.05;
  const root = new THREE.Group(); root.name = 'bed';
  const frame = std(params.frame || '#6b4a33', 0.55), sheet = std(params.sheet || '#eef0f4', 0.9);
  root.add(rbox(W + 0.1, 0.24, L + 0.06, 0.03, frame, [0, 0.2, 0]));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) root.add(box(0.07, 0.1, 0.07, frame, [sx * (W / 2), 0.05, sz * (L / 2 - 0.02)]));
  // headboard: upholstered panel on a wood frame
  root.add(rbox(W + 0.16, 1.05, 0.09, 0.04, frame, [0, 0.62, -L / 2 - 0.02]));
  root.add(rbox(W - 0.06, 0.62, 0.06, 0.05, std(params.headboard || '#9aa7c4', 0.95), [0, 0.78, -L / 2 + 0.04]));
  root.add(rbox(W, 0.24, L, 0.07, sheet, [0, 0.44, 0])); // mattress top 0.56
  // pillows
  const pil = std(params.pillow || '#f7f7fa', 0.95);
  for (const sx of W > 1.2 ? [-0.36, 0.36] : [0]) { const p = rbox(0.62, 0.13, 0.38, 0.06, pil, [sx, 0.62, -L / 2 + 0.27]); p.rotation.x = -0.12; root.add(p); }
  // duvet: a soft slab whose head edge folds back toward the foot as open rises
  const duvetMat = std(params.duvet || '#5d78c2', 0.95);
  const duvet = new THREE.Group();
  // loft: duvet thickness (0.3; ~0.46 covers someone lying under it)
  const LOFT = params.loft ?? 0.3, Y0 = 0.56 + LOFT / 2 - 0.05;
  // cover: gap between the headboard end and the duvet's head edge (0.55; 0.42 tucks a sleeper in to the neck)
  const DL = L - (params.cover ?? 0.55), slab = rbox(W + 0.12, LOFT, 1, 0.13, duvetMat, [0, 0, -0.5]);
  const lip = rbox(W + 0.08, 0.12, 0.22, 0.05, std(params.duvetLip || '#eef0f4', 0.9), [0, LOFT / 2 - 0.03, -0.02]);
  duvet.add(slab, lip);
  duvet.position.set(0, Y0, L / 2 + 0.03);
  root.add(duvet);
  // stitched quilting lines on the duvet top
  return {
    root,
    setOpen: (o) => {
      const k = smooth(o);
      const len = DL * (1 - 0.72 * k);
      slab.scale.z = len; slab.position.z = -len / 2;
      lip.position.z = -len + 0.06;
      duvet.position.y = Y0 + 0.06 * k;
    },
  };
}

function nightstand(params = {}) {
  const root = new THREE.Group(); root.name = 'nightstand';
  const wood = std(params.wood || '#7a5235', 0.5);
  root.add(rbox(0.5, 0.52, 0.42, 0.02, wood, [0, 0.31, 0]));
  root.add(box(0.52, 0.04, 0.44, std(params.top || '#5c3c27', 0.45), [0, 0.58, 0]));
  root.add(box(0.44, 0.18, 0.01, std('#8b6142', 0.5), [0, 0.42, 0.212]));
  root.add(cyl(0.012, 0.012, 0.03, std('#d9b46a', 0.3, 0.7), [0, 0.42, 0.225], [Math.PI / 2, 0, 0], 10));
  for (const sx of [-0.21, 0.21]) for (const sz of [-0.17, 0.17]) root.add(box(0.04, 0.06, 0.04, wood, [sx, 0.03, sz]));
  return { root };
}

// ---------- alarm clock ----------
// open = time in hours after midnight (2.5 = 2:30 AM); clip 'ring' shakes it and flashes the digits.
// params: body colour, digits colour, light (0 = none; > 0 adds a small coloured glow light in front).
function alarmClock(params = {}) {
  const root = new THREE.Group(); root.name = 'alarm clock';
  const body = new THREE.Group(); root.add(body);
  const digits = params.digits || '#ff5a3c';
  body.add(rbox(0.2, 0.11, 0.08, 0.03, std(params.body || '#2c2f3a', 0.4, 0.2), [0, 0.055, 0]));
  body.add(box(0.16, 0.07, 0.004, std('#07080b', 0.2), [0, 0.06, 0.04]));
  for (const s of [-1, 1]) body.add(cyl(0.012, 0.012, 0.012, std('#cfd3da', 0.3, 0.8), [s * 0.06, 0.116, 0], null, 10));
  const cw = 384, ch = 160;
  let g = null, tex = null;
  if (typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = cw; c.height = ch; g = c.getContext('2d'); tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; }
  const faceMat = owned(new THREE.MeshBasicMaterial({ map: tex, color: 0xffffff, toneMapped: false }));
  const face = mesh(new THREE.PlaneGeometry(0.152, 0.0634), faceMat, [0, 0.06, 0.0425], null, { cast: false, receive: false });
  face.userData.noShadow = true;
  body.add(face);
  let light = null;
  if (params.light) { light = new THREE.PointLight(digits, params.light, 1.2, 2); light.position.set(0, 0.06, 0.12); root.add(light); }
  let last = '';
  return {
    root,
    setState: (s, t) => {
      const ring = s.clip === 'ring', dark = s.clip === 'off';
      body.rotation.z = ring ? 0.06 * Math.sin(t * 70) : 0;
      body.position.y = ring ? 0.004 * Math.abs(Math.sin(t * 35)) : 0;
      const on = !dark && (!ring || (t * 4) % 1 < 0.6);
      if (light) light.intensity = (params.light || 0) * (on ? 1 : 0.15);
      if (!g) return;
      const hrs = (((s.open ?? params.time ?? 2) % 24) + 24) % 24;
      const H = Math.floor(hrs + 1e-6), M = Math.min(59, Math.floor((hrs - H) * 60 + 1e-6));
      const sig = `${H}:${M}:${on}`;
      if (sig === last) return; last = sig;
      g.fillStyle = '#07080b'; g.fillRect(0, 0, cw, ch);
      const txt = `${H % 12 || 12}:${String(M).padStart(2, '0')}`;
      g.font = 'bold 118px "Courier New", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(255,90,60,0.08)'; g.fillText('88:88', cw / 2 - 18, ch / 2 + 6);
      if (on) { g.shadowColor = digits; g.shadowBlur = 22; g.fillStyle = digits; g.fillText(txt, cw / 2 - 18, ch / 2 + 6); g.shadowBlur = 0; }
      g.font = 'bold 30px Arial'; g.fillStyle = on ? digits : 'rgba(255,90,60,0.2)'; g.fillText(H < 12 ? 'AM' : 'PM', cw - 40, 40);
      g.fillText('⏰', cw - 40, ch - 40);
      tex.needsUpdate = true;
    },
  };
}

// ---------- couch ----------
// params: colour, width (2.1). Origin: floor centre; back toward -Z; seat top 0.46 m. Marks (local):
// seat hips at x = -0.62 / 0 / 0.62, [x, 0.5, 0.02]; arm rest tops at x = ±(width/2 - 0.1), y 0.66.
function couch(params = {}) {
  const W = params.width ?? 2.1;
  const root = new THREE.Group(); root.name = 'couch';
  const fab = std(params.color || '#4f7c74', 0.95), dark = std(params.base || '#2f2620', 0.6);
  root.add(rbox(W, 0.22, 0.86, 0.05, fab, [0, 0.2, 0]));
  root.add(rbox(W, 0.62, 0.22, 0.09, fab, [0, 0.58, -0.34]));
  for (const s of [-1, 1]) root.add(rbox(0.2, 0.5, 0.9, 0.08, fab, [s * (W / 2 - 0.1), 0.36, 0.01]));
  const cush = std(params.cushion || params.color || '#5b8b82', 0.95), n = 3, cw = (W - 0.42) / n;
  for (let i = 0; i < n; i++) root.add(rbox(cw - 0.02, 0.14, 0.66, 0.06, cush, [-W / 2 + 0.21 + cw * (i + 0.5), 0.38, 0.06]));
  for (let i = 0; i < n; i++) { const b = rbox(cw - 0.04, 0.4, 0.14, 0.06, cush, [-W / 2 + 0.21 + cw * (i + 0.5), 0.66, -0.2]); b.rotation.x = -0.12; root.add(b); }
  const pil = rbox(0.36, 0.34, 0.12, 0.06, std(params.pillow || '#f2c46b', 0.95), [W / 2 - 0.36, 0.6, -0.12]); pil.rotation.set(-0.25, -0.3, 0.12); root.add(pil);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) root.add(cyl(0.025, 0.02, 0.09, dark, [sx * (W / 2 - 0.08), 0.045, sz * 0.36], null, 8));
  return { root };
}

// ---------- lamps and lights ----------
// lamp: params.kind 'table' (0.5 m) | 'floor' (1.6 m), shade colour, color (light), power (W-ish), distance.
// open = brightness 0..1 (unkeyed = off).
function lamp(params = {}) {
  const floor = params.kind === 'floor';
  const root = new THREE.Group(); root.name = `${floor ? 'floor' : 'table'} lamp`;
  const metal = std(params.metal || '#c9a56b', 0.35, 0.7);
  const hgt = floor ? 1.5 : 0.36, sr = floor ? 0.22 : 0.14, sh = floor ? 0.3 : 0.18;
  root.add(cyl(floor ? 0.16 : 0.08, floor ? 0.17 : 0.09, 0.03, metal, [0, 0.015, 0], null, 20));
  if (floor) root.add(cyl(0.014, 0.014, hgt, metal, [0, hgt / 2, 0], null, 8));
  else { const b = sphere(0.075, std(params.base || '#e6dccb', 0.4), [0, 0.11, 0], 20); b.scale.y = 1.2; root.add(b, cyl(0.01, 0.01, 0.16, metal, [0, 0.26, 0], null, 8)); }
  const shadeMat = owned(new THREE.MeshStandardMaterial({ color: params.shade || '#f3e3c3', roughness: 0.9, side: THREE.DoubleSide, emissive: new THREE.Color(params.color || '#ffcf8f'), emissiveIntensity: 0 }));
  const shade = mesh(new THREE.CylinderGeometry(sr * 0.7, sr, sh, 28, 1, true), shadeMat, [0, hgt + sh * 0.35, 0], null, { cast: false });
  shade.userData.noShadow = true;
  const bulbMat = owned(new THREE.MeshBasicMaterial({ color: new THREE.Color(params.color || '#ffcf8f'), toneMapped: false }));
  const bulb = sphere(0.035, bulbMat, [0, hgt + 0.06, 0], 12, { cast: false }); bulb.userData.noShadow = true;
  const light = new THREE.PointLight(params.color || '#ffcf8f', 0, params.distance ?? (floor ? 6 : 4), 1.6);
  light.position.set(0, hgt + 0.08, 0);
  root.add(shade, bulb, light);
  const base = new THREE.Color(params.color || '#ffcf8f');
  return {
    root,
    setOpen: (o) => {
      const k = clamp01(o);
      light.intensity = (params.power ?? (floor ? 6 : 3)) * k;
      shadeMat.emissiveIntensity = 0.9 * k;
      bulbMat.color.copy(base).multiplyScalar(0.15 + 2.2 * k);
    },
  };
}
// room-light: params.type 'point' | 'spot', color, power, distance, decay, angle (deg), penumbra,
// aim (local target offset for spots, default straight down), shadow (spot only). open = brightness.
function roomLight(params = {}) {
  const root = new THREE.Group(); root.name = 'room light';
  const spot = params.type === 'spot';
  const light = spot ? new THREE.SpotLight(params.color || '#9fb4ff', 0, params.distance ?? 8, (params.angle ?? 35) * Math.PI / 180, params.penumbra ?? 0.6, params.decay ?? 1.4)
    : new THREE.PointLight(params.color || '#9fb4ff', 0, params.distance ?? 6, params.decay ?? 1.6);
  if (spot) { light.target.position.set(...(params.aim || [0, -1, 0])); root.add(light.target); if (params.shadow) { light.castShadow = true; light.shadow.mapSize.set(1024, 1024); light.shadow.bias = -0.0005; } }
  root.add(light);
  return { root, setOpen: (o) => { light.intensity = (params.power ?? 4) * Math.max(0, o); } };
}

// window-view: an emissive card of the view outside; clip 'night' | 'dusk' | 'day'. params: width, height, glow.
function windowView(params = {}) {
  const root = new THREE.Group(); root.name = 'window view';
  const mats = {};
  const get = (m) => (mats[m] ||= viewMaterial(m, params.seed ?? 12, params.glow ?? (m === 'day' ? 1 : 0.9)));
  const card = mesh(new THREE.PlaneGeometry(params.width ?? 1.2, params.height ?? 1.2), get(params.view || 'night'), null, null, { cast: false, receive: false });
  card.userData.noShadow = true;
  root.add(card);
  return { root, setState: (s) => { const m = get(s.clip || params.view || 'night'); if (card.material !== m) card.material = m; } };
}

// sticky-note: params.text (use \n for lines), color, ink, size (0.12), seed (tilt / curl variation)
function stickyNote(params = {}) {
  const root = new THREE.Group(); root.name = 'sticky note';
  const S = params.size ?? 0.12, r = rng(params.seed ?? 1);
  const tex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = params.color || '#ffe66b'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(0, 0, w, 34);
    g.fillStyle = params.ink || '#2a2a5a'; g.font = `bold ${params.fontSize ?? 54}px "Comic Sans MS", "Marker Felt", "Segoe Print", cursive`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const lines = String(params.text ?? 'FORGET IT').split('\n');
    lines.forEach((ln, i) => g.fillText(ln, w / 2, h / 2 + 10 + (i - (lines.length - 1) / 2) * 62));
  });
  const geo = new THREE.PlaneGeometry(S, S, 1, 8);
  const pos = geo.attributes.position;
  const curl = 0.08 + r() * 0.08;
  for (let i = 0; i < pos.count; i++) { const v = (S / 2 - pos.getY(i)) / S; pos.setZ(i, curl * S * v * v); }
  geo.computeVertexNormals();
  // glow > 0 makes the paper self-lit (readable on a dark wall)
  const m = mesh(geo, texMat(tex, params.color || '#ffe66b', { roughness: 0.9, side: THREE.DoubleSide, ...(params.glow ? { emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: params.glow } : {}) }), [0, 0, 0.002], [0, 0, (r() - 0.5) * 0.16], { cast: false });
  root.add(m);
  return { root };
}

// book: params.cover, pages; open 0 closed .. 1 open flat (covers hinge about the spine along Y)
function book(params = {}) {
  const root = new THREE.Group(); root.name = 'book';
  const Wd = 0.15, Hd = 0.22, Th = 0.03;
  const cover = std(params.cover || '#b5473a', 0.6), pages = std(params.pages || '#f3ecda', 0.9);
  const left = new THREE.Group(), right = new THREE.Group();
  left.add(box(Wd, Hd, 0.004, cover, [-Wd / 2, 0, -0.002]), box(Wd - 0.008, Hd - 0.01, Th / 2, pages, [-Wd / 2, 0, Th / 4]));
  right.add(box(Wd, Hd, 0.004, cover, [Wd / 2, 0, -0.002]), box(Wd - 0.008, Hd - 0.01, Th / 2, pages, [Wd / 2, 0, Th / 4]));
  root.add(left, right, box(0.012, Hd, Th, cover, [0, 0, 0]));
  return { root, setOpen: (o) => { const a = (1 - smooth(o)) * Math.PI / 2 * 0.98; left.rotation.y = a; right.rotation.y = -a; } };
}

export const HOME_PROPS = {
  bed, nightstand, 'alarm-clock': alarmClock, couch, lamp, 'room-light': roomLight, 'window-view': windowView, 'sticky-note': stickyNote, book,
};
