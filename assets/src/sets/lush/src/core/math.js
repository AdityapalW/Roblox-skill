// Pure math helpers shared by the evaluator, audio synth and exporter.
// No DOM or THREE dependency so they run identically in Node tests.

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const smoothstep = (a, b, x) => {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};
export const DEG = Math.PI / 180;

export const EASINGS = {
  linear: (u) => u,
  step: () => 0,
  smooth: (u) => u * u * (3 - 2 * u),
  easeIn: (u) => u * u * u,
  easeOut: (u) => 1 - Math.pow(1 - u, 3),
  easeInOut: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  snap: (u) => 1 - Math.pow(1 - u, 5), // fast gesture: most of the move in the first third
  back: (u) => backOut(u),
  backIn: (u) => backIn(u),
  backInOut: (u) => (u < 0.5 ? backIn(2 * u, 1.70158 * 1.525) / 2 : 0.5 + backOut(2 * u - 1, 1.70158 * 1.525) / 2),
  backSoft: (u) => backOut(u, 0.9), // ≈ 5 % overshoot (back is ≈ 10 %)
  elastic: (u) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.pow(2, -10 * u) * Math.sin((u * 10 - 0.75) * (2 * Math.PI / 3))),
};
// Overshoot easings (squash-and-stretch, pops). s = overshoot amount (1.70158 ≈ 10 % past the target).
export function backOut(u, s = 1.70158) { const c3 = s + 1; return 1 + c3 * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2); }
export function backIn(u, s = 1.70158) { return (s + 1) * u * u * u - s * u * u; }
export const INTERPOLATIONS = [...Object.keys(EASINGS), 'catmull'];

// Deterministic PRNG (mulberry32). Same seed -> same sequence on every machine.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Smooth 1D value noise, deterministic in (seed, x). Used for handheld camera.
export function noise1(seed, x) {
  const i = Math.floor(x), f = x - i;
  const h = (n) => {
    let v = Math.imul((n + seed * 374761393) | 0, 668265263);
    v = Math.imul(v ^ (v >>> 13), 1274126177);
    return (((v ^ (v >>> 16)) >>> 0) / 4294967296) * 2 - 1;
  };
  const u = f * f * (3 - 2 * f);
  return lerp(h(i), h(i + 1), u);
}

// Damped spring response to an impulse at dt=0: starts at 0, peaks, settles to 0.
export function dampedImpulse(dt, freq = 6, damping = 5) {
  if (dt <= 0) return 0;
  return Math.exp(-damping * dt) * Math.sin(2 * Math.PI * freq * dt);
}
// Response that moves to 1 and settles (with small overshoot).
export function dampedStep(dt, freq = 3, damping = 6) {
  if (dt <= 0) return 0;
  return 1 - Math.exp(-damping * dt) * Math.cos(2 * Math.PI * freq * dt);
}
