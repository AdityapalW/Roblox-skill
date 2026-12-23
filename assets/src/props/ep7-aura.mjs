// ep7: Grandpa's dark aura (owner's reference: a black silhouette wrapped in ragged purple aura, glowing eyes, rising streaks).
//   node assets/src/props/ep7-aura.mjs
// All see-through, glow from the aura itself (purple #9b3dff edges, near-black cores), built round a 2 m R6 figure standing at the
// origin, facing +Z. Placed props, not held, except the eyes (held on the head anchor).
//   ep7-aura-dark-a / -b   the aura round the body (two seeds: swap them with `visible` every ~0.15 s for a flicker; slow `spin` on y)
//   ep7-aura-streaks       thin vertical purple lines in a ring round him (radius 2.6 m), the reference's rain-streak texture
//   ep7-aura-eyes          two narrow angry slits with a halo; hold on 'head', offset to the face front
//   ep7-aura-ground        a pool of purple glow and cracks in the stones round his feet
//   ep7-aura-flare         the burst into the power-up: shells, shock ring, spikes (key scale 0.2 -> 1 over 0.4 s with a flash)
import { T, mat, group, mesh, writeProp } from '../../../tools/asset-kit.mjs';
const PI = Math.PI, DS = T.DoubleSide, tags = (...t) => ['ep7', 'effect', 'aura', 'anime', ...t];
const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const EDGE = mat('ep7-aura-edge', '#9b3dff', { opacity: 0.42, glow: '#9b3dff', glowAmount: 1.4, side: DS });
const EDGE2 = mat('ep7-aura-edge-pale', '#c99bff', { opacity: 0.3, glow: '#b27cff', glowAmount: 1.8, side: DS });
const CORE = mat('ep7-aura-core', '#0d0614', { opacity: 0.5, glow: '#1a0630', glowAmount: 0.4, side: DS });
const HAZE = mat('ep7-aura-haze', '#2a0b45', { opacity: 0.16, glow: '#3a0f66', glowAmount: 0.5, side: DS });
const ASH = mat('ep7-aura-ash', '#120818', { opacity: 0.8, side: DS });

// a flame tongue: a tapered, bending strip that faces outward from the body, base at `p`, rising `h`
function tongue(g, p, out, h, w, bend, m, R) {
  const S = 10, pos = [], idx = [], side = new T.Vector3(-out.z, 0, out.x);
  for (let i = 0; i <= S; i++) { const t = i / S, ww = w * Math.pow(1 - t, 0.8) * (0.7 + 0.3 * Math.sin(t * PI)), wob = Math.sin(t * 6 + R() * 6) * 0.04 * t;
    const c = new T.Vector3(p[0], p[1] + t * h, p[2]).addScaledVector(out, bend * t * t).addScaledVector(side, wob);
    pos.push(...c.clone().addScaledVector(side, -ww / 2).toArray(), ...c.clone().addScaledVector(side, ww / 2).toArray());
    if (i < S) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); geo.setIndex(idx); geo.computeVertexNormals(); return mesh(g, geo, m);
}
// the body envelope: half-width of the figure at height y (legs, torso + arms, head), 2.05 m tall
const halfW = y => y < 0.95 ? 0.5 : y < 1.6 ? 0.85 : y < 1.62 ? 0.6 : 0.4;

function aura(seed) {
  const R = rng(seed), g = group('aura');
  // a faint dark haze round the whole figure (a soft lathe), so the figure reads darker inside the aura
  const prof = []; for (let i = 0; i <= 12; i++) { const y = i / 12 * 2.5; prof.push(new T.Vector2(Math.max(0.05, (halfW(Math.min(y, 2.0)) + 0.32) * (y > 2.0 ? Math.max(0.1, 1 - (y - 2.0) * 1.6) : 1)), y)); }
  const haze = mesh(g, new T.LatheGeometry(prof, 20), HAZE); haze.scale.set(1, 1, 0.75);
  // tongues all round: dark cores close in, purple edges outside, pale tips on the shoulders and head
  for (let i = 0; i < 70; i++) {
    const a = R() * PI * 2, y = Math.pow(R(), 0.7) * 1.9, r = (halfW(y) + 0.08 + R() * 0.12), out = new T.Vector3(Math.sin(a), 0, Math.cos(a) * 0.75).normalize();
    const p = [Math.sin(a) * r, y, Math.cos(a) * r * 0.6], high = y > 1.3, h = (high ? 0.5 : 0.3) + R() * (high ? 0.7 : 0.4);
    tongue(g, p, out, h, 0.12 + R() * 0.16, 0.1 + R() * 0.25, i % 3 === 0 ? CORE : EDGE, R);
    if (high && R() < 0.4) tongue(g, [p[0] * 1.05, y + h * 0.4, p[2] * 1.05], out, h * 0.8, 0.06 + R() * 0.06, 0.2, EDGE2, R);
  }
  // wisps peeling off the shoulders and head
  for (let i = 0; i < 14; i++) { const a = R() * PI * 2, out = new T.Vector3(Math.sin(a), 0, Math.cos(a)).normalize(), x = (R() - 0.5) * 1.4;
    tongue(g, [x, 1.9 + R() * 0.3, (R() - 0.5) * 0.4], out, 0.6 + R() * 0.8, 0.08 + R() * 0.08, 0.35, i % 2 ? CORE : EDGE, R); }
  // ash flakes drifting up
  for (let i = 0; i < 40; i++) { const a = R() * PI * 2, r = 0.5 + R() * 0.9;
    mesh(g, new T.PlaneGeometry(0.04 + R() * 0.04, 0.03 + R() * 0.03), i % 4 ? ASH : EDGE2, [Math.sin(a) * r, 0.4 + R() * 2.6, Math.cos(a) * r * 0.7], [R() * 3, R() * 3, R() * 3]); }
  return g;
}
await writeProp({ id: 'ep7-aura-dark-a', label: 'Dark aura round a standing figure (seed a)', tags: tags('dark', 'purple', 'anger'), notes: 'Place at the actor\'s feet, same ry. About 2.3 m wide, 3 m tall. Swap with ep7-aura-dark-b every ~0.15 s; slow spin. Purple glow, dark cores; light the figure from behind.', root: aura(11) });
await writeProp({ id: 'ep7-aura-dark-b', label: 'Dark aura round a standing figure (seed b)', tags: tags('dark', 'purple', 'anger'), notes: 'The second flicker frame of ep7-aura-dark-a; same size and placement.', root: aura(29) });

// streaks: thin vertical lines in a ring, glowing purple, different heights and brightness
{ const R = rng(7), g = group('streaks'), m = [mat('ep7-streak', '#a35cff', { opacity: 0.35, glow: '#9b3dff', glowAmount: 1.6, side: DS }), mat('ep7-streak-faint', '#7a2ee0', { opacity: 0.18, glow: '#7a2ee0', glowAmount: 1.0, side: DS })];
  for (let i = 0; i < 90; i++) { const a = R() * PI * 2, r = 1.6 + R() * 1.4, h = 0.8 + R() * 3.6, y0 = R() * 1.5;
    const s = mesh(g, new T.PlaneGeometry(0.018 + R() * 0.02, h), m[i % 3 ? 1 : 0], [Math.sin(a) * r, y0 + h / 2, Math.cos(a) * r], [0, a, 0]); }
  await writeProp({ id: 'ep7-aura-streaks', label: 'Aura streaks: thin rising purple lines in a ring', tags: tags('streaks', 'lines'), notes: 'Same place as the aura. Ring 1.6 to 3 m out, up to 5 m tall. Key `to` upward slowly (0.5 m/s) for the rising feel, or show briefly in close-ups.', root: g }); }

// eyes: two narrow slits angled down toward the nose (angry), white-hot core, purple glow, a soft halo behind each
{ const g = group('eyes'), core = mat('ep7-eye-core', '#f4e8ff', { glow: '#efe0ff', glowAmount: 3.0 }), glow = mat('ep7-eye-glow', '#b06bff', { opacity: 0.55, glow: '#a35cff', glowAmount: 2.2, side: DS }), halo = mat('ep7-eye-halo', '#9b3dff', { opacity: 0.22, glow: '#9b3dff', glowAmount: 1.5, side: DS });
  for (const s of [-1, 1]) { const x = s * 0.11, rz = -s * 0.28;
    mesh(g, new T.BoxGeometry(0.15, 0.028, 0.012), core, [x, 0, 0.012], [0, 0, rz]);
    mesh(g, new T.PlaneGeometry(0.22, 0.07), glow, [x, 0, 0.022], [0, 0, rz]);
    mesh(g, new T.CircleGeometry(0.13, 18), halo, [x, 0, 0.03]);
    mesh(g, new T.PlaneGeometry(0.34, 0.025), halo, [x + s * 0.08, 0.02, 0.026], [0, 0, rz * 1.4]); }   // a short trailing streak off each eye
  await writeProp({ id: 'ep7-aura-eyes', label: 'Glowing angry eye slits (white-purple)', tags: tags('eyes', 'glow'), notes: 'Hold on hand: "head" with steady: true; offset to the front of the face, a few mm proud of it (the head is 0.63 m wide, 0.48 m tall). Faces +Z.', root: g }); }

// ground: a purple pool and glowing cracks round the feet (all raised off the ground, never coplanar)
{ const R = rng(3), g = group('ground'), pool = mat('ep7-pool', '#5a1d99', { opacity: 0.35, glow: '#7a2ee0', glowAmount: 1.2, side: DS }), crack = mat('ep7-crack', '#c08aff', { glow: '#a35cff', glowAmount: 2.0 }), dark = mat('ep7-pool-dark', '#0d0614', { opacity: 0.45, side: DS });
  mesh(g, new T.CircleGeometry(1.0, 32), dark, [0, 0.012, 0], [-PI / 2, 0, 0]);
  mesh(g, new T.RingGeometry(0.6, 1.7, 40), pool, [0, 0.02, 0], [-PI / 2, 0, 0]);
  for (let i = 0; i < 12; i++) { let a = R() * PI * 2, r = 0.5, x = Math.sin(a) * r, z = Math.cos(a) * r;
    for (let s = 0; s < 4; s++) { const l = 0.18 + R() * 0.25; a += (R() - 0.5) * 0.9; const x2 = x + Math.sin(a) * l, z2 = z + Math.cos(a) * l;
      mesh(g, new T.BoxGeometry(0.035, 0.012, l), crack, [(x + x2) / 2, 0.031, (z + z2) / 2], [0, a, 0]); x = x2; z = z2; } }
  await writeProp({ id: 'ep7-aura-ground', label: 'Aura pool: purple glow and cracks round the feet', tags: tags('ground', 'cracks'), notes: '3.4 m across, 3 cm high. Place at the actor\'s feet. Fade in with scale or visible.', root: g }); }

// flare: the burst into the power-up
{ const R = rng(5), g = group('flare'), shells = [['ep7-flare-1', '#f2e6ff', 0.35, 3.0, 0.6], ['ep7-flare-2', '#b27cff', 0.22, 2.0, 1.2], ['ep7-flare-3', '#7a2ee0', 0.12, 1.4, 2.0]];
  for (const [n, c, o, ga, r] of shells) { const s = mesh(g, new T.SphereGeometry(r, 24, 14), mat(n, c, { opacity: o, glow: c, glowAmount: ga, side: DS }), [0, 1.1, 0]); s.scale.set(1, 1.3, 1); }
  mesh(g, new T.RingGeometry(1.6, 3.2, 48), mat('ep7-flare-ring', '#c99bff', { opacity: 0.4, glow: '#b27cff', glowAmount: 2.0, side: DS }), [0, 0.05, 0], [-PI / 2, 0, 0]);
  const spike = mat('ep7-flare-spike', '#efe0ff', { opacity: 0.6, glow: '#d9c2ff', glowAmount: 2.5, side: DS });
  for (let i = 0; i < 24; i++) { const a = R() * PI * 2, e = 0.05 + R() * 1.0, l = 1.5 + R() * 2.0, d = new T.Vector3(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a));
    const m = mesh(g, new T.ConeGeometry(0.05, l, 4), spike, d.clone().multiplyScalar(0.8 + l / 2).add(new T.Vector3(0, 1.1, 0)).toArray());
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d); }
  await writeProp({ id: 'ep7-aura-flare', label: 'Aura burst: white-purple flare, shock ring and spikes', tags: tags('flare', 'burst', 'powerup'), notes: 'About 6.4 m across. Place at the actor\'s feet; key scale 0.2 -> 1 over 0.4 s with cut: flash, impact and a boom; hide after ~0.6 s.', root: g }); }
