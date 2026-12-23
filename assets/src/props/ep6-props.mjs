// First-draft props for episodes/ep6 (lightweight; the owner improves them later under the same ids).
//   node assets/src/props/ep6-props.mjs
// The Giant: a blocky stone figure about 13 m standing, 7.5 m kneeling, light in its cracks. Built in parts so the episode can move
// them (engine joints: a prop `on` another with a `pivot`), in variants swapped with `visible` keys:
//   giant-kneel(-dark)            kneeling body (thighs, shins behind, torso leaning forward); arms and head ride it
//   giant-arm(-dark|-healed)      one arm, hand at the bottom, shoulder pivot near the top; chip marks up the forearm and upper arm
//   giant-head(-dark|-healed)     head with a neck (chip marks round the neck), glowing eyes; neck pivot near the bottom
//   giant-torso-healed, giant-leg-healed   the standing body: torso and legs ride a small hips box in the episode
// Anchor points (metres from each model's bottom centre, as the engine places it) are printed at the end and kept in the notes.
import { T, mat, group, block, box, soft, cyl, mesh, writeProp } from '../../../tools/asset-kit.mjs';
const PI = Math.PI, tags = (...t) => ['ep6', ...t];
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ── materials per variant ──
const V = {
  lit: { crack: mat('ep6-crack-lit', '#ff7a1a', { glow: '#ff6a10', glowAmount: 1.6 }), eye: mat('ep6-eye-lit', '#ffb347', { glow: '#ff8a1a', glowAmount: 2.2 }), fresh: mat('ep6-mark-fresh', '#ff8f3a', { glow: '#ff6a10', glowAmount: 1.1 }) },
  dark: { crack: mat('ep6-crack-dark', '#241a15'), eye: mat('ep6-eye-dark', '#151110'), fresh: mat('ep6-mark-old', '#9a9187') },
  healed: { crack: mat('ep6-crack-gold', '#ffcf5a', { glow: '#ffc23a', glowAmount: 1.3 }), eye: mat('ep6-eye-gold', '#ffe08a', { glow: '#ffcf5a', glowAmount: 2.0 }), fresh: mat('ep6-seal-gold', '#ffd56a', { glow: '#ffc23a', glowAmount: 1.2 }) },
};
let STONE = mat('ep6-stone', '#4d4743'), STONE2 = mat('ep6-stone-b', '#5a534d');
const OLD = mat('ep6-mark-old', '#9a9187'), IRON = mat('ep6-iron', '#2b2b2e', { metal: 0.6, rough: 0.55 });

// a face group: local +z is the face's outward normal, local x/y lie in the face
const face = (g, p, ry, rx = 0) => group('face', g, p, [rx, ry, 0]);
// glowing cracks: zigzag polylines of thin boxes standing 3 cm proud of the face (never coplanar)
function cracks(f, w, h, n, R, m) {
  for (let i = 0; i < n; i++) { let x = (R() - 0.5) * w * 0.8, y = (R() - 0.5) * h * 0.8; const segs = 2 + Math.floor(R() * 4);
    for (let s = 0; s < segs; s++) { const a = -PI / 2 + (R() - 0.5) * 2.2, l = 0.25 + R() * 0.55, x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l;
      if (Math.abs(x2) > w / 2 - 0.08 || Math.abs(y2) > h / 2 - 0.08) break;
      box(f, l + 0.06, 0.07 + R() * 0.04, 0.05, (x + x2) / 2, (y + y2) / 2, 0.03, m, [0, 0, a]); x = x2; y = y2; } }
}
// chip marks: pale scars (old) and a few glowing ones (fresh), 2 cm proud; the healed variant seals every one in gold
function marks(f, w, h, n, R, v, freshShare = 0.25) {
  for (let i = 0; i < n; i++) { const mw = 0.16 + R() * 0.22, mh = 0.12 + R() * 0.16, x = (R() - 0.5) * (w - mw - 0.1), y = (R() - 0.5) * (h - mh - 0.1), a = (R() - 0.5) * 0.9, fresh = R() < freshShare;
    const m = v === 'healed' ? V.healed.fresh : fresh ? V[v].fresh : OLD;
    box(f, mw, mh, 0.04 + (i % 3) * 0.006, x, y, 0.02 + (i % 3) * 0.004, m, [0, 0, a]); }
}
// a rough stone block: a soft box with a few lumps, cracks on its four sides and front
function rock(g, w, h, d, x, y0, z, v, R, { crackN = 3, lumps = 3, top = false } = {}) {
  const b = group('rock', g, [x, y0 + h / 2, z]); soft(b, w, h, d, 0, 0, 0, STONE, Math.min(w, h, d) * 0.12);
  for (let i = 0; i < lumps; i++) { const lw = w * (0.25 + R() * 0.3), lh = h * (0.15 + R() * 0.25), side = R() < 0.5 ? -1 : 1;
    soft(b, lw, lh, d * 0.25, (R() - 0.5) * (w - lw) * 0.8, (R() - 0.5) * (h - lh) * 0.8, side * (d / 2 + d * 0.06), STONE2, 0.08); }
  for (const [p, ry, fw] of [[[0, 0, d / 2], 0, w], [[0, 0, -d / 2], PI, w], [[w / 2, 0, 0], PI / 2, d], [[-w / 2, 0, 0], -PI / 2, d]]) cracks(face(b, p, ry), fw, h, crackN, R, V[v].crack);
  if (top) cracks(face(b, [0, h / 2, 0], 0, -PI / 2), w, d, 2, R, V[v].crack);
  return b;
}

// ── parts ──
const ARM = { w: 1.7, d: 1.7, L: 5.0 }, TORSO = { w: 4.6, h: 4.6, d: 2.4 }, LEG = { w: 2.0, d: 2.0, L: 5.4 }, HEAD = { w: 2.5, h: 2.2, d: 2.3, neck: 0.7 };
function arm(v, seed) { const R = rng(seed), g = group('arm');
  rock(g, ARM.w + 0.25, 1.0, ARM.d + 0.25, 0, 0, 0, v, R, { crackN: 1, lumps: 1 });                 // the hand, a bit bigger than the arm
  rock(g, ARM.w, ARM.L - 1.0, ARM.d, 0, 1.0, 0, v, R, { crackN: 3, lumps: 3 });
  for (const yy of [1.05, 1.5]) block(g, ARM.w + 0.22, 0.32, ARM.d + 0.22, 0, yy, 0, IRON);          // iron cuff at the wrist (two bands)
  for (const [p, ry, fw] of [[[0, 3.0, ARM.d / 2 + 0.04], 0, ARM.w], [[ARM.w / 2 + 0.04, 3.0, 0], PI / 2, ARM.d], [[-ARM.w / 2 - 0.04, 3.0, 0], -PI / 2, ARM.d]]) marks(face(g, p, ry), fw, 3.6, 16, R, v);
  return g; }
function head(v, seed, stone) { const R = rng(seed), g = group('head'), H = HEAD; if (stone) { STONE = stone; STONE2 = stone; }
  rock(g, 1.5, H.neck + 0.1, 1.4, 0, 0, 0, v, R, { crackN: 1, lumps: 0 });                             // neck
  for (const [p, ry, fw] of [[[0, 0.4, 0.74], 0, 1.5], [[0.79, 0.4, 0], PI / 2, 1.4], [[-0.79, 0.4, 0], -PI / 2, 1.4], [[0, 0.4, -0.74], PI, 1.5]]) marks(face(g, p, ry), fw, 0.7, 6, R, v, 0.35);
  rock(g, H.w, H.h, H.d, 0, H.neck, 0, v, R, { crackN: 2, lumps: 2, top: true });
  const fz = H.d / 2;
  block(g, H.w * 0.92, 0.32, 0.4, 0, H.neck + H.h * 0.62, fz - 0.05, STONE2);                         // brow
  for (const sx of [-1, 1]) { box(g, 0.46, 0.2, 0.12, sx * 0.55, H.neck + H.h * 0.52, fz + 0.04, V[v].eye); box(g, 0.56, 0.3, 0.04, sx * 0.55, H.neck + H.h * 0.52, fz + 0.005, mat('ep6-socket', '#1a1513')); }
  block(g, 0.9, 0.12, 0.06, 0, H.neck + H.h * 0.2, fz + 0.02, mat('ep6-socket', '#1a1513'));           // a flat mouth line
  return g; }
function torso(g, v, R, y0 = 0) {
  rock(g, TORSO.w, TORSO.h, TORSO.d, 0, y0, 0, v, R, { crackN: 5, lumps: 4, top: true });
  for (const sx of [-1, 1]) soft(g, 1.2, 0.8, TORSO.d * 0.9, sx * 1.7, y0 + TORSO.h - 0.2, 0, STONE2, 0.15);   // shoulder caps
  // the chest: one big crack network glowing from inside
  const f = face(g, [0, y0 + TORSO.h * 0.55, TORSO.d / 2 + 0.02], 0); cracks(f, TORSO.w * 0.7, TORSO.h * 0.6, 4, R, V[v].crack);
  block(g, 1.6, 1.2, 0.06, 0, y0 + TORSO.h * 0.45, TORSO.d / 2 + 0.035, v === 'dark' ? V.dark.crack : V[v].crack);   // the core showing through
  block(g, 2.0, 1.6, 0.05, 0, y0 + TORSO.h * 0.4, TORSO.d / 2 + 0.01, STONE2);
}
// kneeling body: thighs upright, shins lying behind, torso leaning forward LEAN about the hips
const LEAN = 0.35, HIP_Y = 2.8, THIGH = { w: 2.0, d: 2.0 }, LEGX = 1.15;
function kneel(v, seed) { const R = rng(seed), g = group('kneel');
  for (const sx of [-1, 1]) { rock(g, THIGH.w, HIP_Y, THIGH.d, sx * LEGX, 0, 0, v, R, { crackN: 2, lumps: 1 });
    rock(g, THIGH.w * 0.95, 1.4, 3.0, sx * LEGX, 0, -THIGH.d / 2 - 1.4, v, R, { crackN: 2, lumps: 1 }); }
  const t = group('torso', g, [0, HIP_Y - 0.25, 0], [LEAN, 0, 0]); torso(t, v, R);
  return g; }
function standTorso(v, seed) { const R = rng(seed), g = group('torso'); block(g, 3.6, 0.5, 2.0, 0, 0, 0, STONE2); torso(g, v, R, 0.3); return g; }
function leg(v, seed) { const R = rng(seed), g = group('leg'); rock(g, LEG.w + 0.2, 0.7, LEG.d + 0.6, 0, 0, 0.2, v, R, { crackN: 1, lumps: 1 }); rock(g, LEG.w, LEG.L - 0.7, LEG.d, 0, 0.7, 0, v, R, { crackN: 3, lumps: 2 }); return g; }

// anchor points in each model's own frame, then measured against its bounding box (the engine's bottom centre)
const bottomCentre = root => { root.updateMatrixWorld(true); const b = new T.Box3().setFromObject(root), c = b.getCenter(new T.Vector3()); return [c.x, b.min.y, c.z]; };
const rel = (pt, bc) => pt.map((n, i) => +(n - bc[i]).toFixed(3));
const shoulderK = sx => { const p = new T.Vector3(sx * (TORSO.w / 2 + ARM.w / 2 - 0.15), TORSO.h - 0.35, 0).applyEuler(new T.Euler(LEAN, 0, 0)); return [p.x, p.y + HIP_Y - 0.25, p.z]; };
const neckK = () => { const p = new T.Vector3(0, TORSO.h - 0.1, 0.05).applyEuler(new T.Euler(LEAN, 0, 0)); return [p.x, p.y + HIP_Y - 0.25, p.z]; };
const anchors = {};

for (const v of ['lit', 'dark']) { const id = v === 'lit' ? 'giant-kneel' : 'giant-kneel-dark', g = kneel(v, 11); const bc = bottomCentre(g);
  anchors[id] = { shoulderR: rel(shoulderK(-1), bc), shoulderL: rel(shoulderK(1), bc), neck: rel(neckK(), bc), hips: rel([0, HIP_Y, 0], bc) };
  await writeProp({ id, label: `The Giant, kneeling: stone body${v === 'dark' ? ', cracks dark (no turn taken)' : ' with orange light in its cracks'}`, tags: tags('giant', 'creature', 'stone', 'kneeling', v),
    notes: `Faces +Z, kneels on both knees with shins behind (-Z), torso leaning forward ${LEAN} rad. Arms and head are separate props riding it (on: this, pivot at the joint). Anchors from the bottom centre: ${JSON.stringify(anchors[id])}. Draft.`, root: g }); }
for (const v of ['lit', 'dark', 'healed']) { const id = 'giant-arm' + (v === 'lit' ? '' : '-' + v), g = arm(v, 21); const bc = bottomCentre(g);
  anchors[id] = { shoulder: rel([0, ARM.L - 0.45, 0], bc) };
  await writeProp({ id, label: `The Giant's arm (${v}): hand at the bottom, iron cuff at the wrist, chip marks up the arm`, tags: tags('giant', 'arm', v), notes: `${ARM.L} m. Pivot at the shoulder: ${JSON.stringify(anchors[id].shoulder)} from the bottom centre. Front +Z. Draft.`, root: g }); }
for (const v of ['lit', 'dark', 'healed']) { const id = 'giant-head' + (v === 'lit' ? '' : '-' + v), g = head(v, 31); const bc = bottomCentre(g);
  anchors[id] = { neck: rel([0, 0.3, 0], bc) };
  await writeProp({ id, label: `The Giant's head (${v}${v === 'dark' ? ': eyes out' : ''}), with chip marks round the neck`, tags: tags('giant', 'head', v), notes: `Faces +Z. Pivot at the neck: ${JSON.stringify(anchors[id].neck)}. ${HEAD.neck + HEAD.h} m tall. Draft.`, root: g }); }
// a night close-up face: the same healed head with its stone faintly lit from within, so it reads behind a window at night
{ const id = 'giant-head-glow', keep = [STONE, STONE2], g = head('healed', 31, mat('ep6-stone-glow', '#4d4743', { glow: '#ff9a40', glowAmount: 0.07 })); [STONE, STONE2] = keep;
  await writeProp({ id, label: "The Giant's head, healed, stone faintly lit (night close-ups through a window)", tags: tags('giant', 'head', 'healed', 'night'), notes: 'Same model and anchors as giant-head-healed. Draft.', root: g }); }
{ const id = 'giant-torso-healed', g = standTorso('healed', 41); const bc = bottomCentre(g);
  anchors[id] = { shoulderR: rel([-(TORSO.w / 2 + ARM.w / 2 - 0.15), 0.3 + TORSO.h - 0.35, 0], bc), shoulderL: rel([TORSO.w / 2 + ARM.w / 2 - 0.15, 0.3 + TORSO.h - 0.35, 0], bc), neck: rel([0, 0.3 + TORSO.h - 0.1, 0.05], bc) };
  await writeProp({ id, label: 'The Giant standing: torso, light sealed gold', tags: tags('giant', 'torso', 'healed'), notes: `Pivot at its bottom (the hips). Anchors: ${JSON.stringify(anchors[id])}. Draft.`, root: g }); }
{ const id = 'giant-leg-healed', g = leg('healed', 51); const bc = bottomCentre(g);
  anchors[id] = { hip: rel([0, LEG.L - 0.3, 0], bc) };
  await writeProp({ id, label: 'The Giant standing: one leg (foot at the bottom, toes +Z)', tags: tags('giant', 'leg', 'healed'), notes: `${LEG.L} m. Pivot at the hip: ${JSON.stringify(anchors[id].hip)}. Draft.`, root: g }); }

// ── chains, posts, lock ──
function chain(g, len) { const L = 0.5, n = Math.floor(len / (L * 0.78)); for (let i = 0; i < n; i++) { const r = group('link', g, [0, 0.2, -len / 2 + L / 2 + i * L * 0.78], [0, 0, i % 2 ? PI / 2 : 0]);
  for (const sx of [-1, 1]) box(r, 0.07, 0.07, L, sx * 0.13, 0, 0, IRON); for (const sz of [-1, 1]) box(r, 0.33, 0.07, 0.07, 0, 0, sz * (L / 2 - 0.035), IRON); } }
for (const len of [4, 7]) { const g = group('chain'); chain(g, len);
  await writeProp({ id: `iron-chain-${len}m`, label: `Heavy iron chain, ${len} m, straight`, tags: tags('chain', 'iron'), notes: `Runs along Z, ${len} m long, links 0.5 m. Lay it flat on the ground, or pitch it with r to run from a post up to a cuff. Draft.`, root: g }); }
{ const g = group('post'); cyl(g, 0.24, 0.3, 1.3, 0, 0.65, 0, IRON, 10); cyl(g, 0.3, 0.3, 0.12, 0, 1.36, 0, IRON, 10); cyl(g, 0.42, 0.5, 0.15, 0, 0.075, 0, mat('ep6-iron-base', '#3a3a3d', { metal: 0.5, rough: 0.6 }), 10);
  mesh(g, new T.TorusGeometry(0.22, 0.05, 6, 14), IRON, [0, 1.2, 0.32], [0, 0, 0]);
  await writeProp({ id: 'chain-post', label: 'Iron post set in the road, with a ring for a chain', tags: tags('post', 'iron', 'chain'), notes: '1.42 m tall, ring on its +Z side at 1.2 m. Draft.', root: g }); }
{ const g = group('lock'), brass = mat('ep6-lock', '#8a7a52', { metal: 0.6, rough: 0.5 }); soft(g, 0.3, 0.26, 0.12, 0, 0.13, 0, brass, 0.03); mesh(g, new T.TorusGeometry(0.1, 0.025, 6, 12, PI), IRON, [0, 0.26, 0]);
  box(g, 0.05, 0.08, 0.02, 0, 0.12, 0.065, mat('ep6-socket', '#1a1513'));
  await writeProp({ id: 'padlock-big', label: 'Big iron padlock (oversized)', tags: tags('lock', 'padlock'), notes: '0.36 m tall, keyhole on +Z. Draft.', root: g }); }

// ── chips, bucket, hook, key, cane, cart, blanket, cross ──
function chip(g, core, shell) { const R = rng(7); for (let i = 0; i < 4; i++) box(g, 0.14 + R() * 0.08, 0.1 + R() * 0.08, 0.12 + R() * 0.06, (R() - 0.5) * 0.12, 0.08 + R() * 0.06, (R() - 0.5) * 0.1, core, [R() * 2, R() * 2, R() * 2]);
  if (shell) soft(g, 0.32, 0.24, 0.28, 0, 0.12, 0, shell, 0.08); }
{ const g = group('chip'); chip(g, mat('ep6-chip-core', '#ff9a3c', { glow: '#ff7a1a', glowAmount: 2.2 }), mat('ep6-chip-shell', '#ff8a2a', { glow: '#ff7a1a', glowAmount: 0.8, opacity: 0.35 }));
  await writeProp({ id: 'ember-chip', label: 'A glowing chip of the Giant (oversized): orange core in a soft glow', tags: tags('chip', 'glow', 'stone', 'ember'), notes: 'About 0.32 m. Held: use a hand hold with no offset. Draft.', root: g }); }
{ const g = group('chip'); chip(g, mat('ep6-chip-dull', '#6d6560'));
  await writeProp({ id: 'ember-chip-dull', label: 'A dead grey chip of the Giant (oversized)', tags: tags('chip', 'stone'), notes: 'Same shape as ember-chip, no light. Draft.', root: g }); }
{ const g = group('bucket'), m = mat('ep6-bucket', '#3d3f44', { metal: 0.6, rough: 0.5 }); cyl(g, 0.34, 0.27, 0.55, 0, 0.275, 0, m, 14); cyl(g, 0.3, 0.3, 0.03, 0, 0.42, 0, mat('ep6-bucket-in', '#1d1d20'), 14);
  mesh(g, new T.TorusGeometry(0.34, 0.025, 5, 16, PI), m, [0, 0.55, 0], [0, 0, 0]);
  await writeProp({ id: 'iron-bucket', label: 'Iron bucket with a handle', tags: tags('bucket', 'iron'), notes: '0.55 m tall plus handle, 0.68 m across. A chip sits inside at y 0.45. Draft.', root: g }); }
{ const g = group('hook'); block(g, 0.08, 0.36, 0.05, 0, 0, 0, IRON); box(g, 0.08, 0.06, 0.2, 0, 0.06, 0.12, IRON); box(g, 0.08, 0.12, 0.05, 0, 0.12, 0.2, IRON);
  await writeProp({ id: 'door-hook', label: 'Iron hook for the hammer above a front door', tags: tags('hook', 'iron', 'door'), notes: 'Back on -Z against the wall, hook sticks out to +Z 0.22 m. 0.36 m tall. Draft.', root: g }); }
{ const g = group('key'), m = mat('ep6-key', '#4a4a4e', { metal: 0.7, rough: 0.45 }); mesh(g, new T.TorusGeometry(0.08, 0.025, 6, 14), m, [0, 0.36, 0]); box(g, 0.035, 0.28, 0.035, 0, 0.14, 0, m);
  box(g, 0.1, 0.035, 0.035, 0.05, 0.02, 0, m); box(g, 0.06, 0.035, 0.035, 0.03, 0.08, 0, m);
  await writeProp({ id: 'iron-key', label: 'Big old iron key (oversized)', tags: tags('key', 'iron'), notes: '0.46 m, bow at the top. Hangs from a hook by its bow; held: grip at the bow. Draft.', grip: { at: [0, 0.36, 0], r: [0, 0, 0] }, root: g }); }
{ const g = group('cane'), m = mat('ep6-cane', '#5a3a22'); cyl(g, 0.025, 0.025, 0.9, 0, 0.45, 0, m, 8); cyl(g, 0.03, 0.03, 0.2, 0.08, 0.9, 0, m, 8, [0, 0, PI / 2]);
  await writeProp({ id: 'walking-cane', label: 'Wooden walking cane', tags: tags('cane', 'stick', 'old'), notes: '0.93 m. Lay it on the road with r [PI/2,0,0]. Draft.', root: g }); }
{ const g = group('cart'), wood = mat('ep6-cart', '#6a4a30'), dark = mat('ep6-cart-dark', '#3d2a1c');
  block(g, 1.4, 0.12, 2.2, 0, 0.55, 0, wood); for (const sx of [-1, 1]) block(g, 0.08, 0.45, 2.2, sx * 0.66, 0.67, 0, wood); for (const sz of [-1, 1]) block(g, 1.4, 0.45, 0.08, 0, 0.67, sz * 1.06, wood);
  for (const sx of [-1, 1]) { cyl(g, 0.5, 0.5, 0.1, sx * 0.78, 0.5, 0.2, dark, 12, [0, 0, PI / 2]); } for (const sx of [-1, 1]) box(g, 0.08, 0.08, 1.4, sx * 0.4, 0.62, 1.8, wood);
  block(g, 1.1, 0.25, 1.8, 0, 0.67, 0, mat('ep6-cloth', '#8b8270'));
  await writeProp({ id: 'hand-cart', label: 'Old wooden hand cart with a cloth over its load', tags: tags('cart', 'plague', 'old'), notes: '1.6 x 1.1 x 2.6 m, handles toward +Z. Draft.', root: g }); }
{ const g = group('blanket'), m = mat('ep6-blanket', '#7a6a8a'), m2 = mat('ep6-blanket-b', '#6a5a7a');
  soft(g, 1.1, 0.9, 0.75, 0, 0.45, 0, m, 0.2); soft(g, 1.2, 0.3, 0.8, 0, 0.75, 0.02, m2, 0.12);
  await writeProp({ id: 'blanket-wrap', label: 'A blanket wrapped round a seated person\'s shoulders and body (a soft shell)', tags: tags('blanket', 'sick', 'seated'), notes: '1.2 x 0.9 x 0.8 m, open to fit round a seated R6 torso; hold on the head anchor and size it to the actor. Draft.', root: g }); }
{ const g = group('cross'), m = mat('ep6-paint-red', '#9a1f1a', { opacity: 0.85 }); box(g, 0.14, 1.2, 0.01, 0, 0.6, 0, m); box(g, 0.8, 0.14, 0.01, 0, 0.78, 0.004, m);
  await writeProp({ id: 'door-cross', label: 'A red cross painted on a door (plague mark)', tags: tags('plague', 'paint', 'door'), notes: 'Flat, faces +Z, 1.2 m tall. Stand it 2 cm in front of a door. Draft.', root: g }); }

console.log('\nanchors (metres from each model\'s bottom centre):\n' + JSON.stringify(anchors, null, 1));
