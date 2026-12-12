// Reference style pass: re-cuts an episode to the pacing and camera-move mix measured on the owner's reference videos
// (engine/reference-style.json). Episode in, episode out: it only rewrites `shots`, so the result is ordinary data the
// editor can change or undo. Same episode in → same result (moves are drawn from a seed, not at random).
//   1. Pacing: a shot longer than 2.05 s that follows a character or looks at a spot is cut into ~1.2 s pieces on word
//      starts. Pieces alternate the original framing, a punch-in and a low angle. The opening shot holds 1.6 s first.
//      Saved-camera shots are never split (there is no second framing to cut to); the checker lists them as long.
//   2. Moves: plain shots (no move, push or pull) get a move from the measured mix: 45% locked with a slow creep,
//      35% push-in, 10% sideways slide, 7% rise/fall, 3% pull-out, at the measured speed for the shot's length.
//      A move someone chose on purpose (orbit, snap, whip, crane…) is left alone. Saved set cameras only zoom the lens.
import R from './reference-style.json';

const clean = w => w.w.toLowerCase().replace(/[^a-z0-9' ]/g, ''), r2 = n => Math.round(n * 100) / 100;
export function wordAt(words, time) { let best = 0; words.forEach((w, i) => { if (Math.abs(w.s - time) < Math.abs(words[best].s - time)) best = i; }); return best; }
// a time as the file stores it: the phrase starting at the nearest word (if that phrase first occurs there), else seconds
export function phraseAt(words, time) {
  if (time < 0.05 || !words.length) return 0;
  const i = wordAt(words, time), flat = words.map(clean);
  for (let n = 3; n <= 5; n++) { const part = flat.slice(i, i + n), phrase = part.join(' '); if (flat.findIndex((_, j) => flat.slice(j, j + part.length).join(' ') === phrase) === i) return phrase; }
  return r2(words[i].s);
}
const rng = seed => () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822507) ^ Math.imul(seed ^ (seed >>> 13), 3266489909), (seed ^= seed >>> 16) >>> 0) / 4294967296);
const PLAIN = new Set([undefined, 'push', 'pull']);

// kit move strength K for a measured rate. kit/cam.js: amt = K·0.03; push/pull change distance by ±0.7·amt (log zoom ≈
// 1.4·amt); slide shifts 1.1·amt·dist and rise/fall 0.8·amt·dist, where the 9:16 frame at fov 40° is 0.41·dist wide.
function move(seed, seconds, fixed) {
  const r = rng(seed), pick = r(), between = ([a, b]) => a + (b - a) * r(), M = R.motion_mix, V = R.motion_rates, side = r() < 0.5;
  const zoom = rate => r2(Math.min(V.max_log_zoom, rate * seconds) / 0.042), pan = (rate, per) => r2(Math.min(V.max_pan_widths, rate * seconds) / per);
  if (fixed) {   // a saved set camera sits where someone placed it (often against a wall): zoom the lens, never move the body
    const lens = rate => r2(Math.min(V.max_log_zoom, rate * seconds) / 0.036);
    return pick < M.locked + M.truck + M.pedestal ? { move: 'zoomIn', K: lens(between(V.locked_creep_per_s)) } : pick < 1 - M.pull_out ? { move: 'zoomIn', K: lens(between(V.push_in_mag_per_s)) } : { move: 'zoomOut', K: lens(between(V.pull_out_mag_per_s)) };
  }
  if (pick < M.locked) return { move: 'push', K: zoom(between(V.locked_creep_per_s)) };
  if (pick < M.locked + M.push_in) return { move: 'push', K: zoom(between(V.push_in_mag_per_s)) };
  if (pick < M.locked + M.push_in + M.truck) return { move: side ? 'slideL' : 'slideR', K: pan(between(V.truck_widths_per_s), 0.0805) };
  if (pick < M.locked + M.push_in + M.truck + M.pedestal) return { move: side ? 'rise' : 'fall', K: pan(between(V.pedestal_widths_per_s), 0.0585) };
  return { move: 'pull', K: zoom(between(V.pull_out_mag_per_s)) };
}

// engine: an engine that has this episode loaded (for shot times and words). Returns { episode, report }.
export function applyReferenceStyle(ep, engine) {
  const P = R.pacing, C = R.coverage, words = engine.words, out = [];
  let split = 0, moved = 0;
  for (const sh of engine.shots) {
    const src = ep.shots[sh.index], d = sh.t1 - sh.t0, cuts = [sh.t0];
    if (d > P.split_above_s && !src.camera) {
      const first = sh.t0 === 0 ? P.hold_first_s : 0, n = Math.max(2, Math.round((d - first) / P.target_shot_s) + (first ? 1 : 0));
      for (let i = 1; i < n; i++) {
        const want = first ? sh.t0 + first + (d - first) * (i - 1) / (n - 1) : sh.t0 + d * i / n, w = words[wordAt(words, want)];
        const t = w && Math.abs(w.s - want) <= P.snap_to_word_s ? w.s : want;
        if (t - cuts.at(-1) >= P.min_piece_s && sh.t1 - t >= P.min_piece_s) cuts.push(t);
      }
      if (cuts.length > 1) split++;
    }
    cuts.forEach((t0, i) => {
      const piece = { ...src, at: i ? phraseAt(words, t0) : src.at }, variant = i % 3, seconds = (cuts[i + 1] ?? sh.t1) - t0;
      if (variant === 1) piece.dist = r2((src.dist ?? 12) * C.punch_in_distance);
      if (variant === 2) { piece.dist = r2((src.dist ?? 12) * C.low_angle_distance); piece.pitch = C.low_angle_pitch; }
      if (PLAIN.has(src.move)) { Object.assign(piece, move(Math.round(t0 * 100) * 7919 + 17, seconds, !!src.camera)); moved++; }
      out.push(piece);
    });
  }
  return { episode: { ...ep, shots: out }, report: { before: ep.shots.length, after: out.length, split, moved } };
}

// pacing numbers for a staged episode, next to the reference targets
export function pacing(engine) {
  const d = engine.shots.map(s => s.t1 - s.t0).sort((a, b) => a - b);
  return { median: d[Math.floor(d.length / 2)], cutsPerMin: (engine.shots.length - 1) / engine.duration * 60, target: R.pacing.target_shot_s, targetCuts: R.pacing.cuts_per_min, longAbove: R.pacing.split_above_s };
}
