// School props and the classroom set (stomach film; reusable for any school / study scene).
// Original designs, drawn and modelled in code; seeded (no Math.random).
//
// Conventions: metres, +Y up. The classroom's board wall is toward -Z and the students face it
// (yaw 180); the camera can sit by the board looking back at their faces (+Z), or behind them.
//
//   classroom-set  four walls, chalkboard, teacher's desk, wall clock, windows (day view) on the -X
//                  wall, door + posters on the +Z wall, ceiling lights, rows × cols desks with chairs,
//                  and simple seated "extra" students at the seats listed in `figures`. params:
//                  rows (3), cols (4), pitch [x, z] (1.25, 1.35), width (7.4), depth (8.2), height (3.0),
//                  wall, floor, board (chalk text, '\n' = new line), clock (hours on the wall clock),
//                  figures (seat indices for extras), shirts (colours), lights (fill lights, true),
//                  seed. Seat i = row * cols + col, row 0 nearest the board; see seatMarks().
//   lunchbox       lunch box with sandwich, apple and carrot sticks; open = lid 0 shut .. 1 open;
//                  clip 'empty' = nothing inside but crumbs
//   sandwich       bread triangles with lettuce and cheese, centred, lying flat; open = bitten 0..1
//                  (lunchbox params.sandwich: false leaves it out, so a hand can pick this one up)
//   soda-can       fizzy-drink can (generic label); open = ring-pull 0 shut .. 1 open
//   mute-button    big mute button on a plate (face +Z). open = press depth 0..1; clip 'empty' =
//                  no button fitted: a bare socket, loose wires and a NOT INSTALLED tag.
import * as THREE from 'three';
import { box, rbox, cyl, sphere, bar, mesh, std, canvasTexture } from '../kit.js';
import { rng } from '../../core/math.js';
import { classroomDressing, classroomFinishes, classroomCurtain } from './classroom-scene.js';
import { drawWindowView } from './home.js';

const owned = (m) => { m.userData.instanceOwned = true; return m; };
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const texMat = (tex, fallback, extra = {}) => (tex ? owned(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, ...extra })) : std(fallback));

export const CLASSROOM_DEFAULTS = { rows: 3, cols: 4, pitch: [1.25, 1.35], width: 7.4, depth: 8.2, height: 3.0, front: -1.1 };
const DESK_TOP = 0.74, CHAIR_SEAT = 0.45;
// desk centre and the seated student's root (ground point under the hips; yaw 180 = facing the board)
export function seatMarks(params = {}) {
  const P = { ...CLASSROOM_DEFAULTS, ...params };
  const out = [];
  for (let r = 0; r < P.rows; r++) for (let c = 0; c < P.cols; c++) {
    const x = (c - (P.cols - 1) / 2) * P.pitch[0], z = P.front + r * P.pitch[1];
    out.push({ index: r * P.cols + c, row: r, col: c, desk: [x, DESK_TOP, z], chair: [x, CHAIR_SEAT, z + 0.44], root: [x, -0.05, z + 0.4], yaw: 180 });
  }
  return out;
}

function desk(wood, metal, tray = metal) {
  const g = new THREE.Group();
  g.add(rbox(0.66, 0.035, 0.48, 0.012, wood, [0, DESK_TOP - 0.018, 0]));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(cyl(0.014, 0.014, DESK_TOP - 0.035, metal, [sx * 0.29, (DESK_TOP - 0.035) / 2, sz * 0.19], null, 8));
  g.add(box(0.6, 0.012, 0.36, tray, [0, DESK_TOP - 0.16, -0.02])); // book shelf
  g.add(box(0.6, 0.1, 0.012, tray, [0, DESK_TOP - 0.11, -0.2]));
  return g;
}
function chair(seat, metal, rounded = false) {
  const g = new THREE.Group();
  g.add(rbox(0.4, 0.03, 0.38, 0.01, seat, [0, CHAIR_SEAT - 0.015, 0]));
  const back = rbox(0.4, 0.26, rounded ? 0.15 : 0.025, rounded ? 0.066 : 0.01, seat, [0, CHAIR_SEAT + 0.3, 0.19], [-0.08, 0, 0]);
  if (rounded) back.scale.z = 0.21;
  g.add(back);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) g.add(cyl(0.011, 0.011, CHAIR_SEAT - 0.03, metal, [sx * 0.17, (CHAIR_SEAT - 0.03) / 2, sz * 0.16], null, 6));
    g.add(bar([sx * 0.17, CHAIR_SEAT, 0.17], [sx * 0.17, CHAIR_SEAT + 0.42, 0.2], 0.011, metal, 6));
  }
  return g;
}
// a simple seated student (no rig): bean torso, big round head, hair, arms on the desk, ink rim
function extraStudent(shirt, skin, hair, seed) {
  const g = new THREE.Group();
  const r = rng(seed);
  const ink = owned(new THREE.MeshBasicMaterial({ color: 0x1b1820, side: THREE.BackSide }));
  const withInk = (m, k = 1.05) => { const o = new THREE.Mesh(m.geometry, ink); o.scale.setScalar(k); o.castShadow = false; m.add(o); return m; };
  const torso = withInk(sphere(0.2, std(shirt, 0.8), [0, 0.86, 0.02], 18)); torso.scale.set(0.95, 1.35, 0.72); g.add(torso);
  const hips = sphere(0.17, std('#3b4466', 0.8), [0, 0.56, 0.0], 14); hips.scale.set(1, 0.6, 1.2); g.add(hips);
  const head = withInk(sphere(0.21, std(skin, 0.7), [0, 1.3, -0.03], 22), 1.04); g.add(head);
  const hairM = std(hair, 0.85);
  const cap = mesh(new THREE.SphereGeometry(0.222, 20, 10, 0, Math.PI * 2, 0, Math.PI * (0.5 + r() * 0.12)), hairM, [0, 1.31, -0.01], [-0.25 - r() * 0.2, 0, 0]); g.add(cap);
  if (r() > 0.5) g.add(sphere(0.08, hairM, [0, 1.33, 0.2], 12)); // bun at the back
  // eyes looking down at the desk
  for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.03, 10, 8), std('#1b1820', 0.4), [s * 0.075, 1.27, -0.215], null, { cast: false }));
  // arms forward onto the desk
  const arm = std(shirt, 0.8), hand = std(skin, 0.7);
  for (const s of [-1, 1]) {
    g.add(bar([s * 0.17, 0.98, 0.0], [s * 0.2, 0.8, -0.2], 0.035, arm, 8));
    g.add(bar([s * 0.2, 0.8, -0.2], [s * 0.1, 0.79, -0.42], 0.03, arm, 8));
    g.add(sphere(0.04, hand, [s * 0.08, 0.79, -0.45], 10));
  }
  // legs bent at the chair
  const leg = std('#3b4466', 0.8);
  for (const s of [-1, 1]) { g.add(bar([s * 0.08, 0.5, 0.0], [s * 0.1, 0.48, -0.36], 0.05, leg, 8)); g.add(bar([s * 0.1, 0.48, -0.36], [s * 0.1, 0.04, -0.4], 0.045, leg, 8)); g.add(rbox(0.09, 0.06, 0.16, 0.02, std('#2a2a30', 0.6), [s * 0.1, 0.03, -0.45])); }
  return g;
}

function classroom(params = {}) {
  const P = { ...CLASSROOM_DEFAULTS, wall: '#efe3c8', wall2: '#cfe3d6', floor: '#c9b48e', trim: '#8a6a48', board: 'Silent reading\n3x + 5 = 20\nx = ?', clock: 11.9, figures: [], shirts: ['#6aa6e8', '#f0a35e', '#8bcf8f', '#d982b5', '#f2d36b', '#9b8cd9'], lights: true, seed: 8, ...params };
  const root = new THREE.Group(); root.name = 'classroom set';
  const scene = P.referenceScene;
  const finishes = scene ? classroomFinishes(P.seed) : null;
  const W = P.width, D = P.depth, H = P.height, zb = -D / 2 + 0.6, zf = D / 2 - 0.6; // board wall / back wall
  const zc = (zb + zf) / 2, Dd = zf - zb;
  const wall = std(P.wall, 0.92), wall2 = std(P.wall2, 0.92), trim = std(P.trim, 0.6);
  // floor: checker lino
  const lino = canvasTexture(512, 512, (g, w, h) => { const r = rng(P.seed); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? P.floor : '#dccaa6'; g.fillRect(i * 64, j * 64, 64, 64); g.fillStyle = `rgba(0,0,0,${r() * 0.04})`; g.fillRect(i * 64, j * 64, 64, 64); } }, { repeat: [W / 2, Dd / 2] });
  root.add(mesh(new THREE.PlaneGeometry(W, Dd), finishes?.floor || texMat(lino, P.floor, { roughness: 0.45 }), [0, 0, zc], [-Math.PI / 2, 0, 0], { cast: false }));
  const T = 0.12;
  // board wall (-Z) and back wall (+Z): lower half in wall2 (a painted dado), upper in wall
  for (const [z, s] of [[zb, 1], [zf, -1]]) {
    root.add(box(W, 1.0, T, wall2, [0, 0.5, z - s * T / 2]));
    root.add(box(W, H - 1.0, T, wall, [0, 1.0 + (H - 1.0) / 2, z - s * T / 2]));
    root.add(box(W, 0.05, 0.03, trim, [0, 1.0, z + s * 0.01], null, { cast: false }));
  }
  // +X wall: plain with a pin board; -X wall: three windows
  root.add(box(T, 1.0, Dd, wall2, [W / 2 + T / 2, 0.5, zc]), box(T, H - 1.0, Dd, wall, [W / 2 + T / 2, 1.0 + (H - 1.0) / 2, zc]));
  const winY0 = scene ? 0.87 : 1.05, winY1 = scene ? 2.74 : 2.45, wins = [zb + 1.5, zc, zf - 1.5], ww = scene ? 1.86 : 1.5;
  // build the -X wall around the window openings
  let zPrev = zb;
  for (const wz of wins) {
    root.add(box(T, H, wz - ww / 2 - zPrev, wall, [-W / 2 - T / 2, H / 2, (zPrev + wz - ww / 2) / 2]));
    root.add(box(T, winY0, ww, wall2, [-W / 2 - T / 2, winY0 / 2, wz]), box(T, H - winY1, ww, wall, [-W / 2 - T / 2, (winY1 + H) / 2, wz]));
    const fr = std('#f4f1ea', 0.5);
    root.add(box(0.14, 0.06, ww + 0.08, fr, [-W / 2, winY0, wz]), box(0.14, 0.06, ww + 0.08, fr, [-W / 2, winY1, wz]), box(0.14, winY1 - winY0, 0.05, fr, [-W / 2, (winY0 + winY1) / 2, wz]));
    root.add(box(0.14, winY1 - winY0, 0.05, fr, [-W / 2, (winY0 + winY1) / 2, wz - ww / 2]), box(0.14, winY1 - winY0, 0.05, fr, [-W / 2, (winY0 + winY1) / 2, wz + ww / 2]));
    root.add(box(0.26, 0.04, ww + 0.2, finishes?.wood || fr, [-W / 2 + 0.1, winY0 - 0.03, wz]));
    const view = canvasTexture(512, 512, (g, w, h) => drawWindowView(g, w, h, P.windowMode || 'day', 30 + Math.round(wz * 10)));
    root.add(mesh(new THREE.PlaneGeometry(ww, winY1 - winY0), owned(new THREE.MeshBasicMaterial({ map: view, color: view ? 0xffffff : '#9fc8ee' })), [-W / 2 - 0.12, (winY0 + winY1) / 2, wz], [0, Math.PI / 2, 0], { cast: false, receive: false }));
    if (scene) {
      const middle = (winY0 + winY1) / 2;
      root.add(box(0.11, 0.04, ww, fr, [-W / 2, middle, wz]));
      root.add(classroomCurtain([-W / 2 + 0.13, winY1 + 0.05, wz + ww * 0.37], winY1 - winY0 + 0.12));
    }
    zPrev = wz + ww / 2;
  }
  root.add(box(T, H, zf - zPrev, wall, [-W / 2 - T / 2, H / 2, (zPrev + zf) / 2]));
  // ceiling with light panels
  root.add(box(W + 0.3, 0.08, Dd + 0.3, std('#f3efe6', 0.95), [0, H + 0.04, zc]));
  const panel = std('#ffffff', 0.4, 0, { emissive: '#fff6e0', emissiveIntensity: 0.9 });
  if (!scene) {
    for (const x of [-1.6, 1.6]) for (const z of [zb + 2, zc, zf - 2]) root.add(box(1.2, 0.03, 0.45, panel, [x, H - 0.01, z], null, { cast: false, receive: false }));
  }
  // chalkboard + chalk text, tray, teacher's desk
  const boardTex = canvasTexture(1024, 448, (g, w, h) => {
    const r = rng(P.seed + 3);
    g.fillStyle = scene ? '#254943' : '#2f5a45'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${(scene ? 0.003 : 0.02) + r() * (scene ? 0.014 : 0.04)})`; g.beginPath(); g.ellipse(r() * w, r() * h, 60 + r() * 120, 12 + r() * 20, r(), 0, 7); g.fill(); }
    g.fillStyle = '#f2f2e8'; g.font = '64px "Comic Sans MS", "Chalkboard SE", cursive'; g.textBaseline = 'top';
    String(P.board).split('\n').forEach((line, i) => g.fillText(line, 60, 50 + i * 110));
  });
  const boardWidth = scene ? 4.78 : 3.6;
  root.add(box(boardWidth, 1.42, 0.05, std(scene ? '#9daea9' : '#6b4a2e', 0.6), [0, 1.72, zb + 0.03]));
  root.add(mesh(new THREE.PlaneGeometry(boardWidth - 0.15, 1.3), texMat(boardTex, '#2f5a45', { roughness: 0.9 }), [0, 1.72, zb + 0.058], null, { cast: false }));
  root.add(box(boardWidth - 0.10, 0.03, 0.08, std('#6b4a2e', 0.6), [0, 1.0, zb + 0.08]));
  const tdesk = new THREE.Group(); tdesk.position.set(2.2, 0, zb + 1.0);
  tdesk.add(rbox(1.4, 0.05, 0.7, 0.015, std('#9b6a3e', 0.55), [0, 0.76, 0]), box(1.36, 0.7, 0.04, std('#8a5c33', 0.6), [0, 0.38, 0.32]));
  for (const s of [-1, 1]) tdesk.add(box(0.04, 0.74, 0.66, std('#8a5c33', 0.6), [s * 0.66, 0.37, 0]));
  tdesk.add(sphere(0.07, std('#d9302c', 0.4), [-0.4, 0.84, 0], 14), box(0.3, 0.05, 0.22, std('#3f6db3', 0.6), [0.2, 0.81, 0]));
  root.add(tdesk);
  // wall clock (the time before lunch)
  const clk = new THREE.Group(); clk.position.set(scene ? 0.9 : -2.4, scene ? 2.68 : 2.45, zb + 0.06);
  clk.add(cyl(0.24, 0.24, 0.04, std('#2b3550', 0.5), [0, 0, 0], [Math.PI / 2, 0, 0], 40));
  const cface = canvasTexture(256, 256, (g, w, h) => { const c = w / 2; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill(); g.strokeStyle = '#2b3550'; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.lineWidth = i % 3 ? 4 : 9; g.beginPath(); g.moveTo(c + Math.cos(a) * c * 0.78, c + Math.sin(a) * c * 0.78); g.lineTo(c + Math.cos(a) * c * 0.92, c + Math.sin(a) * c * 0.92); g.stroke(); } });
  clk.add(mesh(new THREE.CircleGeometry(0.21, 40), texMat(cface, '#ffffff', { roughness: 0.6 }), [0, 0, 0.022], null, { cast: false }));
  const hr = P.clock % 12, mn = (P.clock % 1) * 60;
  const handH = box(0.022, 0.12, 0.008, std('#1b1820', 0.4), [0, 0.05, 0]), handM = box(0.014, 0.17, 0.008, std('#1b1820', 0.4), [0, 0.075, 0]);
  const gH = new THREE.Group(); gH.add(handH); gH.rotation.z = -(hr / 12) * Math.PI * 2; gH.position.z = 0.03;
  const gM = new THREE.Group(); gM.add(handM); gM.rotation.z = -(mn / 60) * Math.PI * 2; gM.position.z = 0.035;
  clk.add(gH, gM); root.add(clk);
  // back wall: door, posters, cubbies
  const door = new THREE.Group(); door.position.set(2.6, 0, zf - 0.05);
  door.add(box(1.0, 2.15, 0.05, std('#7a5636', 0.6), [0, 1.075, 0]), box(0.35, 0.5, 0.06, std('#bcd9ec', 0.1), [0, 1.55, 0]), sphere(0.04, std('#d8c27a', 0.3, 0.8), [-0.38, 1.05, -0.04], 10));
  root.add(door);
  const poster = (x, y, w, h, draw) => { const t = canvasTexture(256, Math.round(256 * h / w), draw); root.add(mesh(new THREE.PlaneGeometry(w, h), texMat(t, '#ffffff', { roughness: 0.8 }), [x, y, zf - 0.065], [0, Math.PI, 0], { cast: false })); };
  if (!scene) {
    poster(-0.6, 1.8, 0.8, 1.0, (g, w, h) => { g.fillStyle = '#fff7e0'; g.fillRect(0, 0, w, h); const cs = ['#f26b5b', '#f6b93b', '#78c26b', '#5aa9e6']; for (let i = 0; i < 4; i++) { g.fillStyle = cs[i]; g.beginPath(); g.moveTo(w / 2, 30 + i * 60); g.lineTo(w / 2 - 40 - i * 25, 90 + i * 60); g.lineTo(w / 2 + 40 + i * 25, 90 + i * 60); g.fill(); } });
    poster(-2.0, 1.75, 1.0, 0.7, (g, w, h) => { g.fillStyle = '#e8f4ff'; g.fillRect(0, 0, w, h); const r = rng(4); for (let i = 0; i < 26; i++) { g.fillStyle = ['#3f6db3', '#f26b5b', '#78c26b'][i % 3]; g.font = 'bold 34px Arial'; g.fillText('ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i], 14 + (i % 9) * 26, 50 + Math.floor(i / 9) * 50 + r() * 4); } });
    const cub = new THREE.Group(); cub.position.set(0.9, 0, zf - 0.25);
    cub.add(box(1.6, 0.9, 0.38, std('#b98a5e', 0.6), [0, 0.45, 0]));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) cub.add(box(0.34, 0.34, 0.02, std(['#e87b5e', '#5aa9e6', '#f6c94b', '#78c26b'][(i + j) % 4], 0.6), [-0.6 + i * 0.4, 0.25 + j * 0.42, -0.2]));
    root.add(cub);
  } else {
    classroomDressing(root, { W, H, zb, zf, mode: P.windowMode, wood: finishes.wood });
  }
  // pin board on the +X wall
  root.add(box(0.04, 1.0, 1.8, std('#c99c62', 0.9), [W / 2 - 0.03, 1.75, zc]));
  const pr = rng(P.seed + 7);
  for (let i = 0; i < 7; i++) root.add(box(0.01, 0.24 + pr() * 0.1, 0.2 + pr() * 0.1, std(['#ffffff', '#fff3a8', '#cde8ff', '#ffd6e0'][i % 4], 0.9), [W / 2 - 0.055, 1.45 + (i % 2) * 0.5 + pr() * 0.05, zc - 0.7 + Math.floor(i / 2) * 0.45], [0, 0, (pr() - 0.5) * 0.1], { cast: false }));
  // desks, chairs, books on desks, extras
  const wood = finishes?.wood || std('#d6a86b', 0.5);
  const metal = scene ? std('#74858a', 0.28, 0.46) : std('#4b5563', 0.4, 0.5);
  const seatC = finishes?.wood || std('#3f6db3', 0.55);
  const seats = seatMarks(P);
  const rr = rng(P.seed + 11);
  const figs = new Set(P.figures || []);
  for (const s of seats) {
    const d = desk(wood, metal, scene ? std('#435b6a', 0.47, 0.22) : metal); d.position.set(s.desk[0], 0, s.desk[2]); root.add(d);
    const c = chair(seatC, metal, scene); c.position.set(s.chair[0], 0, s.chair[2]); root.add(c);
    // an open exercise book and a pencil on every desk
    const bk = new THREE.Group(); bk.position.set(s.desk[0] + (rr() - 0.5) * 0.08, DESK_TOP + 0.004, s.desk[2] + 0.03); bk.rotation.y = (rr() - 0.5) * 0.3;
    for (const sx of [-1, 1]) bk.add(box(0.15, 0.006, 0.21, std('#fbfaf4', 0.9), [sx * 0.077, 0, 0], [0, 0, sx * 0.03]));
    bk.add(box(0.008, 0.007, 0.21, std('#c8322a', 0.6), [0, 0.001, 0]));
    for (let k = 0; k < 6; k++) bk.add(box(0.12, 0.0012, 0.004, std('#7fa7d9', 0.8), [-0.08 + (k % 2) * 0.16, 0.0045, -0.07 + Math.floor(k / 2) * 0.05], null, { cast: false }));
    if (!scene || s.index % 5 === 1 || s.index % 7 === 3) root.add(bk);
    if (figs.has(s.index)) {
      const f = extraStudent(P.shirts[s.index % P.shirts.length], ['#f2d3b8', '#d9a67a', '#a8724c', '#f6dcc8', '#c58c62'][s.index % 5], ['#3a2a20', '#1d1a18', '#6b3e1f', '#18120f', '#c9a15a'][s.index % 5], P.seed + s.index);
      f.position.set(s.root[0], 0, s.root[2]); f.rotation.y = Math.PI;
      root.add(f);
    }
  }
  if (P.lights) {
    const l1 = new THREE.PointLight(0xfff1dc, 3.2, 12, 1.4); l1.position.set(0.5, H - 0.4, zc - 0.5);
    const l2 = new THREE.PointLight(0xfff6ea, 2.0, 10, 1.5); l2.position.set(-1.5, H - 0.5, zf - 2.0);
    root.add(l1, l2);
  }
  return { root };
}

// ---------- lunch ----------
// sandwich: two bread triangles with lettuce and cheese, centred on its centroid, lying flat (+Y up);
// open = bitten 0..1 (a bite out of the long edge grows)
function sandwichGroup() {
  const g = new THREE.Group();
  const bread = std('#f0d29a', 0.85), crust = std('#c98b4a', 0.8), cheese = std('#f7c948', 0.5), lettuce = std('#6cc24a', 0.7);
  const tri = (y, m, h = 0.016) => { const s = new THREE.Shape(); s.moveTo(-0.047, -0.047); s.lineTo(0.093, -0.047); s.lineTo(-0.047, 0.093); s.closePath(); const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.004, bevelSegments: 2 }); geo.rotateX(-Math.PI / 2); return mesh(geo, m, [0, y, 0]); };
  g.add(tri(0.0, crust, 0.003), tri(0.002, bread), tri(0.02, lettuce, 0.006), tri(0.027, cheese, 0.005), tri(0.035, bread));
  return g;
}
function sandwich() {
  const root = new THREE.Group(); root.name = 'sandwich';
  const s = sandwichGroup(); root.add(s);
  // the bite: a bread-coloured "missing" notch is faked by scaling the far corner in
  return { root, setOpen: (o) => { const k = 1 - 0.35 * smooth(o); s.scale.set(k, 1, k); } };
}
function lunchbox(params = {}) {
  const root = new THREE.Group(); root.name = 'lunchbox';
  const color = params.color || '#4fb0a5';
  const shell = std(color, 0.4);
  const W = 0.28, Dp = 0.2, Hh = 0.07;
  root.add(rbox(W, 0.012, Dp, 0.006, shell, [0, 0.006, 0]));
  root.add(box(W, Hh, 0.008, shell, [0, Hh / 2, -Dp / 2 + 0.004]), box(W, Hh, 0.008, shell, [0, Hh / 2, Dp / 2 - 0.004]));
  root.add(box(0.008, Hh, Dp, shell, [-W / 2 + 0.004, Hh / 2, 0]), box(0.008, Hh, Dp, shell, [W / 2 - 0.004, Hh / 2, 0]));
  root.add(box(0.006, Hh * 0.8, Dp - 0.02, std('#e8f4f2', 0.5), [0.04, Hh * 0.4, 0])); // divider
  const food = new THREE.Group(); root.add(food);
  const crumbs = new THREE.Group(); root.add(crumbs);
  for (let i = 0; i < 9; i++) crumbs.add(sphere(0.004 + (i % 3) * 0.002, std('#c98b4a', 0.8), [-0.11 + (i * 0.029) % 0.2, 0.014, -0.07 + ((i * 0.047) % 0.14)], 6));
  if (params.sandwich !== false) { const sw = sandwichGroup(); sw.position.set(-0.07, 0.01, 0.02); sw.rotation.y = 0.2; food.add(sw); }
  // apple
  const apple = sphere(0.04, std('#e0302a', 0.35), [0.1, 0.045, -0.04], 22); apple.scale.set(1, 0.92, 1); food.add(apple);
  food.add(cyl(0.003, 0.003, 0.02, std('#6b4a2e', 0.6), [0.1, 0.09, -0.04], [0.2, 0, 0.2], 6));
  const leaf = sphere(0.012, std('#4f9a3c', 0.6), [0.108, 0.095, -0.036], 8); leaf.scale.set(1.6, 0.3, 0.8); food.add(leaf);
  for (let i = 0; i < 4; i++) food.add(cyl(0.006, 0.008, 0.08, std('#f28a2e', 0.6), [0.07 + i * 0.016, 0.02, 0.055], [0, 0.1 * i, Math.PI / 2], 8));
  // hinged lid at the back edge
  const lid = new THREE.Group(); lid.position.set(0, Hh, -Dp / 2);
  lid.add(rbox(W + 0.008, 0.014, Dp + 0.008, 0.006, shell, [0, 0.007, Dp / 2]));
  lid.add(rbox(0.12, 0.012, 0.03, 0.005, std('#f2f2ea', 0.5), [0, 0.016, Dp / 2]));
  root.add(lid);
  return { root, setState: (st) => { lid.rotation.x = -smooth(st.open ?? 0) * Math.PI * 0.58; const e = st.clip === 'empty'; food.visible = !e; crumbs.visible = e; } };
}
function sodaCan(params = {}) {
  const root = new THREE.Group(); root.name = 'soda can';
  const color = params.color || '#e8433b';
  const label = canvasTexture(512, 256, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 18; i++) { g.beginPath(); g.arc((i * 61) % w, 40 + ((i * 37) % 170), 6 + (i % 4) * 4, 0, 7); g.fill(); }
    g.fillStyle = '#ffffff'; g.font = 'bold 84px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(params.label || 'FIZZ', w * 0.5, h * 0.55);
  });
  const R = 0.033, Hc = 0.122;
  root.add(mesh(new THREE.CylinderGeometry(R, R, Hc - 0.02, 32, 1, true), owned(new THREE.MeshStandardMaterial({ color: 0xffffff, map: label || null, roughness: 0.3, metalness: 0.35 })), [0, Hc / 2, 0]));
  const alu = std('#d7dbe0', 0.25, 0.9);
  root.add(cyl(R * 0.86, R, 0.012, alu, [0, Hc - 0.004, 0], null, 32), cyl(R, R * 0.86, 0.012, alu, [0, 0.006, 0], null, 32));
  root.add(cyl(R * 0.8, R * 0.8, 0.002, alu, [0, Hc + 0.002, 0], null, 32));
  const tab = new THREE.Group(); tab.position.set(0, Hc + 0.004, -0.004);
  tab.add(rbox(0.016, 0.002, 0.026, 0.002, std('#c9ced4', 0.25, 0.9), [0, 0, 0.008]));
  root.add(tab);
  const hole = box(0.012, 0.003, 0.016, std('#1a1a1a', 0.8), [0, Hc + 0.003, 0.012]); hole.visible = false; root.add(hole);
  return { root, setOpen: (o) => { tab.rotation.x = -smooth(o) * 1.2; hole.visible = o > 0.5; } };
}

// ---------- mute button (the closing gag) ----------
function muteButton(params = {}) {
  const root = new THREE.Group(); root.name = 'mute button';
  const color = params.color || '#e8433b';
  root.add(rbox(0.26, 0.26, 0.04, 0.03, std('#2b3550', 0.45), [0, 0, 0.02]));
  root.add(mesh(new THREE.RingGeometry(0.095, 0.112, 48), std('#c9ced4', 0.3, 0.8), [0, 0, 0.0405], null, { cast: false }));
  const socket = cyl(0.095, 0.095, 0.01, std('#0c0e14', 0.9), [0, 0, 0.037], [Math.PI / 2, 0, 0], 40); root.add(socket);
  const icon = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(58, 104); g.lineTo(96, 104); g.lineTo(140, 64); g.lineTo(140, 192); g.lineTo(96, 152); g.lineTo(58, 152); g.closePath(); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(166, 100); g.lineTo(210, 156); g.moveTo(210, 100); g.lineTo(166, 156); g.stroke();
  });
  const btn = new THREE.Group();
  const cap = cyl(0.085, 0.09, 0.05, std(color, 0.35, 0, { emissive: new THREE.Color(color).multiplyScalar(0.2) }), [0, 0, 0.025], [Math.PI / 2, 0, 0], 40);
  btn.add(cap);
  btn.add(mesh(new THREE.CircleGeometry(0.084, 40), texMat(icon, color, { roughness: 0.4 }), [0, 0, 0.0505], null, { cast: false }));
  btn.position.z = 0.04; root.add(btn);
  // the empty version: loose wires and a tag
  const empty = new THREE.Group();
  const wire = (c, a) => { const pts = []; for (let k = 0; k <= 12; k++) { const u = k / 12; pts.push(new THREE.Vector3(Math.cos(a) * 0.03 + Math.sin(u * 9) * 0.015, Math.sin(a) * 0.03 - u * 0.05, 0.04 + u * 0.06)); } return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.005, 6), std(c, 0.5)); };
  empty.add(wire('#e8433b', 0.6), wire('#3f6db3', 2.4), wire('#f6c94b', -1.2));
  const tagTex = canvasTexture(256, 96, (g, w, h) => { g.fillStyle = '#fff7d6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8322a'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#c8322a'; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(params.tag || 'NOT INSTALLED', w / 2, h / 2); });
  const tag = mesh(new THREE.PlaneGeometry(0.2, 0.075), texMat(tagTex, '#fff7d6', { roughness: 0.8, side: THREE.DoubleSide }), [0.02, -0.17, 0.05], [0, 0, -0.12], { cast: false });
  empty.add(tag, bar([0.0, -0.1, 0.042], [0.02, -0.135, 0.05], 0.002, std('#8a8a8a', 0.5)));
  root.add(empty);
  return {
    root,
    setState: (s) => {
      const isEmpty = s.clip === 'empty';
      btn.visible = !isEmpty; empty.visible = isEmpty;
      btn.position.z = 0.04 - 0.03 * smooth(s.open ?? 0);
    },
  };
}

export const CLASSROOM_SCENE_DEFAULTS = { rows: 4, cols: 4, pitch: [1.26, 1.27], width: 7.4, depth: 9, height: 3.1, front: -1.65 };
export const SCHOOL_SETS = {
  'classroom-set': classroom,
  'classroom-scene': (params) => classroom({
    ...CLASSROOM_SCENE_DEFAULTS, wall: '#a5b4c2', wall2: '#7e919e', trim: '#b2b9b5',
    floor: '#647e97', board: '', lights: false, windowMode: 'day', ...params, referenceScene: true,
  }),
};
export const SCHOOL_PROPS = { lunchbox, sandwich, 'soda-can': sodaCan, 'mute-button': muteButton };
