// Snapshot of the timeline tracks and pose table from roblox-shorts kit/20_r6.js (copied 2026-12-10, unchanged).
// ───────────────────────── timeline tracks (deterministic, keyed in seconds) ─────────────────────────
export const ease = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
const lerpV = (a, b, e) => {
  if (typeof a === 'number') return a + (b - a) * e;
  if (Array.isArray(a)) return a.map((x, i) => x + (b[i] - x) * e);
  const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = (a[k] || 0) + ((b[k] || 0) - (a[k] || 0)) * e; return o;
};
export class Track {
  constructor(init, step = false) { this.init = init; this.step = step; this.segs = []; this.done = false; }
  add(t, to, dur = 0.25, fn = ease) { this.segs.push({ t0: t, to, dur: Math.max(1e-4, dur), fn }); this.done = false; return this; }
  _fin() {
    this.segs.sort((a, b) => a.t0 - b.t0);
    let prev = null;
    for (const s of this.segs) { s.from = prev ? this._at(prev, s.t0) : this.init; prev = s; }
    this.done = true;
  }
  _at(s, t) { return this.step ? s.to : lerpV(s.from, s.to, s.fn((t - s.t0) / s.dur)); }
  at(t) {
    if (!this.done) this._fin();
    let cur = null; for (const s of this.segs) { if (s.t0 > t) break; cur = s; }
    return cur ? this._at(cur, t) : this.init;
  }
  last(t) { if (!this.done) this._fin(); let cur = null; for (const s of this.segs) { if (s.t0 > t) break; cur = s; } return cur; }
}

// ───────────────────────── poses ─────────────────────────
// channels (radians): rAf/lAf arm forward, rAo/lAo arm out to the side, rLf/lLf leg forward, lean torso pitch (+ forward),
// hX head pitch (+ down), hY head yaw, tw torso twist; sit / climb / flail are 0..1 procedural blends
export const POSES = {
  idle: {}, talk: { rAf: 0.55, lAf: 0.12 }, point: { rAf: 1.5 }, pointUp: { rAf: 2.7 }, wave: { rAo: 2.6, rAf: 0.2 },
  armsUp: { rAo: 2.8, lAo: 2.8 }, fwd: { rAf: 1.45, lAf: 1.45 }, lift: { rAf: 2.9, lAf: 2.9, lean: -0.08 }, cheer: { rAo: 2.5, lAo: 2.5, hX: -0.25 },
  kick: { rLf: 1.25, lean: -0.22, rAo: 0.7, lAo: 0.7 }, hopToe: { rLf: -0.9, lLf: 0.25, rAf: 0.5, lAo: 0.6, lean: 0.25, hX: 0.3 },
  sneezeIn: { lean: -0.38, rAf: 0.5, lAf: 0.5, hX: -0.35 }, sneezeOut: { lean: 0.42, rAf: -0.3, lAf: -0.3, hX: 0.45 },
  shrug: { rAo: 0.85, lAo: 0.85, rAf: 0.4, lAf: 0.4 }, cover: { rAf: 2.4, lAf: 2.4, rAo: -0.35, lAo: -0.35, hX: 0.3 },
  hug: { rAf: 1.35, lAf: 1.35, rAo: -0.45, lAo: -0.45, lean: 0.12 }, pull: { rAf: 1.45, lAf: 1.45, lean: -0.35, rLf: 0.45, lLf: -0.2 },
  push: { rAf: 1.5, lAf: 1.5, lean: 0.3, rLf: -0.4, lLf: 0.3 }, climb: { climb: 1 }, sit: { rLf: 1.57, lLf: 1.57, sit: 1, rAf: 0.3, lAf: 0.3 },
  sad: { hX: 0.5, lean: 0.15, rAo: -0.08, lAo: -0.08 }, lookUp: { hX: -0.55 }, lookDown: { hX: 0.45 }, duck: { lean: 0.6, hX: -0.3, rLf: 0.5, lLf: 0.5 },
  facepalm: { rAf: 2.3, rAo: -0.5, hX: 0.35 }, think: { rAf: 2.0, rAo: -0.6, hX: -0.15, hY: 0.2 }, stop: { rAf: 1.6, lAf: 0.0, lean: -0.1 },
  scared: { rAf: 1.0, lAf: 1.0, rAo: 0.5, lAo: 0.5, lean: -0.2, hX: -0.1 }, flail: { flail: 1 }, bow: { lean: 0.8, hX: 0.2 },
  crouch: { lean: 0.5, rLf: 0.9, lLf: 0.9, sit: 0.45, rAf: 0.6, lAf: 0.6 }, reach: { rAf: 2.2, lAf: 0.4, lean: 0.25, hX: -0.3 },
  hold: { rAf: 1.2, lAf: 1.2, rAo: -0.2, lAo: -0.2 }, fall: { rAo: 2.2, lAo: 2.2, rLf: 0.6, lLf: -0.4, lean: -0.6, hX: -0.4 },
  // whole-body channels: rx tips the body forward (+) / back (-) around the feet, rz rolls it, lift raises it (studs at scale 1)
  crawl: { rx: 1.35, lift: 1.0, rAf: 1.35, lAf: 1.35, rLf: 0.6, lLf: 0.6, hX: -0.9 }, faint: { rx: -1.5, lift: 0.5, rAo: 1.1, lAo: 1.1, hX: -0.2 },
  faceplant: { rx: 1.5, lift: 0.5, rAf: 2.9, lAf: 2.9 }, tiptoe: { lift: 0.3, rAo: 0.55, lAo: 0.55, rAf: 0.35, lAf: 0.35, lean: 0.12, hX: 0.25 },
  jog: { rAf: 0.5, lAf: 0.5, lean: 0.18 }, listen: { hY: 0.5, hX: 0.15, rAf: 1.9, rAo: -0.9 }, holdBreath: { rAo: 0.15, lAo: 0.15, lean: -0.05, hX: -0.1 },
  sneak: { lean: 0.22, rAf: 0.55, lAf: 0.55, hX: -0.1 },
};

