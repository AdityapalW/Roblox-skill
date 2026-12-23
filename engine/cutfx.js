// Picture effects at a cut: they bend the finished 3D picture itself, before the captions go on, so captions stay sharp and
// any camera move carries on underneath. Shot options:
//   cut: 'land'   the hook's zoom landing: the picture flies in small, tilted and blurred, and settles exactly on the shot
//   cut: 'tear'   a glitch that breaks the picture (mirrored slabs, torn rows, blocks, colour split) on both sides of the cut
//   cutDur        seconds, land 0.35, tear 0.56.   cutLead: how much of a tear comes before the cut (default 3/7 of it)
// Times are episode seconds: at the usual 1.4x finish a landing takes 0.25 s and a tear 0.4 s, as measured in the references
// (skill/crush-shorts/SKILL.md). Everything is a function of t alone, so two render workers draw the same frame.
export const LAND = 0.35, TEAR = 0.56;

// the landing, one value per 1/30 s of the finished film (it ends at 7.5): tilt in degrees, height in % of the frame (+ is lower),
// shutter = how much of the move one frame smears. Size follows a curve and never overshoots.
const TILT = [7, 3, 2, 1, 1, 1, 0.6, 0], DROP = [-2, -1, 4, 7, 1, -4, -3.4, 0], SHUTTER = [0.24, 0.15, 0.12, 0.05, 0.12, 0.035, 0.02, 0];
const size = u => u >= 1 ? 1 : 0.53 + 0.47 * (1 - (1 - u) ** 1.5);
const along = (row, u) => {   // a smooth line through the row's values; flat before the start, 0 from the landing on
  if (u >= 1) return 0; if (u <= 0) return row[0];
  const x = u * 7.5, i = Math.min(7, Math.floor(x)), f = x - i, a = k => row[Math.max(0, k)] ?? 0, p = a(i), q = a(i + 1), m = (q - a(i - 1)) / 2, n = (a(i + 2) - p) / 2;
  if (i === 7) return p * (1 - f * 2);
  return (2 * f ** 3 - 3 * f * f + 1) * p + (f ** 3 - 2 * f * f + f) * m + (3 * f * f - 2 * f ** 3) * q + (f ** 3 - f * f) * n;
};

// the tear's seven held states: mirrored slabs (top edge, bottom edge as shares of the height), torn rows, blocks, slivers, crumbs, colour split
const STATES = [
  { top: 0.16, bottom: 0.88, rows: 16, blocks: 2, slivers: 2, crumbs: 0, split: 0.006 },
  { top: 0.32, bottom: 0.74, rows: 30, blocks: 5, slivers: 4, crumbs: 30, split: 0.014 },
  { top: 0.27, bottom: 0.78, rows: 46, blocks: 9, slivers: 12, crumbs: 130, split: 0.008 },
  { top: 0.21, bottom: 0.8, rows: 60, blocks: 11, slivers: 14, crumbs: 200, split: 0.004 },
  { top: 0, bottom: 0.84, rows: 44, blocks: 8, slivers: 10, crumbs: 150, split: 0 },
  { top: 0.12, bottom: 0.9, rows: 24, blocks: 6, slivers: 4, crumbs: 60, split: 0 },
  { top: 0, bottom: 0.95, rows: 12, blocks: 4, slivers: 2, crumbs: 0, split: 0 },
];
const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };

export const landing = (sh, t) => sh.cut === 'land' && t >= sh.t0 && t < sh.t0 + (sh.cutDur ?? LAND);

// draws the effect in force at t over ctx, which holds the finished picture. Does nothing outside an effect's own time.
export function makePictureFx(W, H) {
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d');
  let tile, src, channel;   // made on first use

  function land(ctx, sh, t) {
    const u = (t - sh.t0) / (sh.cutDur ?? LAND);
    tile ??= canvas(W * 2, H * 2);   // the picture and its mirror images: repeated, they fill the frame around the small picture without a seam
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { tile.setTransform(sx, 0, 0, sy, sx < 0 ? W * 2 : 0, sy < 0 ? H * 2 : 0); tile.drawImage(ctx.canvas, 0, 0); }
    const pattern = ctx.createPattern(tile.canvas, 'repeat'), smear = along(SHUTTER, u), N = smear > 0.1 ? 24 : 12;
    ctx.save(); ctx.fillStyle = pattern;
    for (let i = 0; i < N; i++) {   // motion blur: the average of N moments inside the shutter, the last of them t itself
      const v = u - smear * (1 - i / (N - 1)), s = size(v), a = along(TILT, v) * Math.PI / 180, c = Math.cos(a) * s, n = Math.sin(a) * s;
      ctx.setTransform(c, n, -n, c, W / 2 - c * W / 2 + n * H / 2, H / 2 + along(DROP, v) / 100 * H - n * W / 2 - c * H / 2);
      ctx.globalAlpha = 1 / (i + 1); ctx.fillRect(-4 * W, -4 * H, 9 * W, 9 * H);
    }
    ctx.restore();
  }

  function tear(ctx, sh, t, start, dur) {
    const step = Math.min(6, Math.floor((t - start) / dur * 7)), S = STATES[step], rnd = random((sh.index + 1) * 7919 + step * 104729);
    const R = (a, b) => a + rnd() * (b - a), px = (v, full) => Math.round(v * full);
    src ??= canvas(W, H); src.drawImage(ctx.canvas, 0, 0);
    const from = src.canvas, piece = (sx, sy, w, h, x, y, flip) => {   // a rectangle of the picture put somewhere else; kept inside the picture
      w = Math.max(2, px(w, W)); h = Math.max(2, px(h, H)); sx = Math.max(0, Math.min(W - w, px(sx, W))); sy = Math.max(0, Math.min(H - h, px(sy, H)));
      ctx.setTransform(1, 0, 0, flip ? -1 : 1, px(x, W), flip ? px(y, H) + h : px(y, H)); ctx.drawImage(from, sx, sy, w, h, 0, 0, w, h);
    };
    ctx.save();
    // the top and bottom of the frame become mirror images of what is next to them
    if (S.top) piece(0, S.top, 1, S.top, 0, 0, true);
    if (S.bottom < 1) piece(0, 2 * S.bottom - 1, 1, 1 - S.bottom, 0, S.bottom, true);
    // slabs from elsewhere in the picture, mostly near the mirror lines
    const lines = [S.top || 0.05, S.bottom, R(0.03, 0.15), R(0.4, 0.62)], near = spread => lines[Math.floor(rnd() * lines.length)] + R(-spread, spread);
    for (let i = 0; i < S.blocks; i++) { const w = R(0.12, 0.55), h = R(0.012, 0.055); piece(R(0, 1 - w), R(0.2, 0.75), w, h, rnd() < 0.5 ? R(-0.05, 0.1) : 1 - w + R(-0.1, 0.05), near(0.07), rnd() < 0.4); }
    // crumbs: a patch in the middle breaks into small squares that have slipped
    const cx = R(0.3, 0.7), cy = R(0.38, 0.58);
    for (let i = 0; i < S.crumbs; i++) { const g = 0.011 * (1 + Math.floor(rnd() * 3)), x = Math.round((cx + (rnd() + rnd() - 1) * 0.42) / 0.011) * 0.011, y = Math.round((cy + (rnd() + rnd() - 1) * 0.13) / 0.0062) * 0.0062; piece(x + R(-0.12, 0.12), y + R(-0.05, 0.05), g, 0.0062 * (rnd() < 0.7 ? 1 : 2), x, y, false); }
    // torn rows: thin stacked strips that slide sideways, with stepped ends
    for (let i = 0; i < S.rows;) { let y = near(0.05); const run = 3 + Math.floor(rnd() * 5), left = rnd() < 0.5, dx = R(-0.3, 0.3), dy = R(-0.12, 0.12), base = R(0.3, 0.8);
      for (let k = 0; k < run && i < S.rows; k++, i++) { const h = R(0.0025, 0.011), w = Math.min(1, base * R(0.5, 1.25)); piece(left ? Math.max(0, dx) : 1 - w + Math.min(0, dx), y + dy, w, h, left ? 0 : 1 - w, y); y += h + (rnd() < 0.3 ? R(0, 0.006) : 0); } }
    // slivers of plain white and near black
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < S.slivers; i++) { const w = R(0.04, 0.3); ctx.fillStyle = rnd() < 0.6 ? 'rgba(255,255,255,0.92)' : 'rgba(12,10,14,0.9)'; ctx.fillRect(px(rnd() < 0.5 ? R(0, 0.12) : 1 - w - R(0, 0.12), W), px(near(0.05), H), px(w, W), Math.max(1, px(R(0.0015, 0.006), H))); }
    // colour split: red slides one way, blue the other
    const d = px(S.split, W);
    if (d) {
      channel ??= canvas(W, H); src.drawImage(ctx.canvas, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter';
      for (const [colour, x] of [['#ff0000', -d], ['#00ff00', 0], ['#0000ff', d]]) {
        channel.globalCompositeOperation = 'copy'; channel.drawImage(from, 0, 0); channel.globalCompositeOperation = 'multiply'; channel.fillStyle = colour; channel.fillRect(0, 0, W, H);
        ctx.drawImage(channel.canvas, x, 0); if (x) { const e = x < 0 ? W - d : 0; ctx.drawImage(channel.canvas, e, 0, d, H, e, 0, d, H); }   // the strip the slide leaves empty keeps its own colour
      }
    }
    ctx.restore();
  }

  return (ctx, shots, t) => {
    for (const sh of shots) {
      if (landing(sh, t)) land(ctx, sh, t);
      else if (sh.cut === 'tear') { const dur = sh.cutDur ?? TEAR, start = sh.t0 - (sh.t0 > 0 ? sh.cutLead ?? dur * 3 / 7 : 0); if (t >= start && t < start + dur) tear(ctx, sh, t, start, dur); }
    }
  };
}
