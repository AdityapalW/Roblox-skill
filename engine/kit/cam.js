// kit/40_cam.js — words → time (W), shots pinned to words, a camera that never stops, one-word captions. Stays between episodes.
import * as THREE from 'three';
import { ease } from './pose.js';

// ───────────── words ─────────────
export const norm = s => String(s).toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9']+/g, ' ').trim();
export function makeW(words) {
  const toks = words.map(w => norm(w.w).replace(/'/g, ''));
  // W('then he sneezed') → start time of that phrase. W('clink', 2) → 2nd occurrence. W('key', { after: 30 }) → first one after 30 s.
  // W('achoo', { end: true }) → end time of the phrase's last word.
  function W(phrase, opt = 1) {
    const o = typeof opt === 'number' ? { n: opt } : { n: 1, ...opt };
    const q = norm(phrase).replace(/'/g, '').split(' ').filter(Boolean);
    let seen = 0;
    for (let i = 0; i + q.length <= toks.length; i++) {
      if (o.after !== undefined && words[i].s < o.after) continue;
      if (q.every((x, j) => toks[i + j] === x) && ++seen === o.n) return o.end ? words[i + q.length - 1].e : words[i].s;
    }
    const near = toks.filter(x => x.startsWith(q[0].slice(0, 3))).slice(0, 6);
    throw new Error(`W("${phrase}"${o.n > 1 ? ', ' + o.n : ''}): not in the voiceover. ${near.length ? 'Close words: ' + near.join(', ') : 'Check script.txt / words.json.'}`);
  }
  return W;
}
// [pause] / [pause 1.2] in a script: a held silence in the draft timing (default 0.8 s); like every [tag] it is never captioned (ep6)
export const pauseMarks = text => text.replace(/\[pause(?:\s+([\d.]+))?\]/gi, (m, s) => ' \u23F8' + (s || '0.8') + ' ');
// placeholder timings for a script with no voice yet: 223 wpm, word length weighted, sentence gaps 0.12 s
export function fakeWords(text, wpm = 223) {
  const out = [], per = 60 / wpm; let t = 0;
  for (const raw of text.split(/\s+/).filter(Boolean)) {
    const pz = /^\u23F8([\d.]+)$/.exec(raw); if (pz) { t += +pz[1]; continue; }   // a [pause 1.2] tag in the script (pauseMarks below): silence in the draft
    const n = norm(raw).replace(/'/g, ''); if (!n) continue;
    const d = per * (0.55 + 0.45 * Math.min(2.2, n.length / 4.5));
    out.push({ w: raw.replace(/^[^\w']+|[^\w'!?.,]+$/g, ''), s: +t.toFixed(3), e: +(t + d * 0.92).toFixed(3) });
    t += d + (/[.!?]$/.test(raw) ? 0.12 : /[,;:]$/.test(raw) ? 0.05 : 0);
  }
  return out;
}

// ───────────── shots ─────────────
// shot(t, { at:[x,y,z] | on: actor, off:[dx,dy,dz], dist, yaw, pitch, roll, fov, move, K, dof, fx, under, label })
// move: push | pull | orbitL | orbitR | slideL | slideR | craneUp | craneDown | rise | fall | zoomIn | zoomOut | shake  (K = strength, default 4)
export const MOVES = ['push', 'pull', 'orbitL', 'orbitR', 'slideL', 'slideR', 'craneUp', 'craneDown', 'rise', 'fall', 'zoomIn', 'zoomOut', 'shake',
  // v2 moves (genre grammar): snap / snapOut (meme punch-in), crash (fast lens zoom), whipIn / whipOut (whip pan into / out of the shot),
  // arcL / arcR (big half-orbit), dollyZoom / dollyZoomOut (vertigo), handheld (nervous camera), impact (hit shake that dies out),
  // reveal (low → high crane reveal), trackL / trackR (long side track, follow a walker), creep (very slow horror push)
  'snap', 'snapOut', 'crash', 'whipIn', 'whipOut', 'arcL', 'arcR', 'dollyZoom', 'dollyZoomOut', 'handheld', 'impact', 'reveal', 'trackL', 'trackR', 'creep'];
const outCubic = x => 1 - Math.pow(1 - x, 3), outBack = x => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const _v = new THREE.Vector3(), _r = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);

export function shotTarget(sh, out = new THREE.Vector3()) {
  if (sh.on) { sh.on.headPos(out); const sc = sh.on.height(sh._t ?? 0) / 5.22; if (sh.off) out.add(_v.fromArray(sh.off).multiplyScalar(sh.offAbs ? 1 : sc)); return out; }
  if (typeof sh.at === 'function') return out.fromArray(sh.at(sh._t ?? 0));
  return out.fromArray(sh.at);
}
// put the camera where shot `sh` wants it at time t (actors must already be updated to t)
// Picture size in pixels, set by createEngine. The composition lens shift and the caption scale are relative to it,
// so a 16:9 picture composes and reads like the 9:16 one instead of snapping back to portrait.
// shortcut: module-level, so one page draws one picture size; upgrade to a per-engine value if a page ever shows two sizes at once.
export const FRAME = { w: 1080, h: 1920 };
export const setFrame = (w, h) => { FRAME.w = w; FRAME.h = h; };

export function placeCamera(camera, sh, t) {
  sh._t = t;
  const u = Math.min(1, Math.max(0, (t - sh.t0) / Math.max(0.05, sh.t1 - sh.t0))), e = ease(u), c = e - 0.5;
  const amt = (sh.K ?? 4) * 0.03, mv = sh.move || 'push';
  const tgt = shotTarget(sh, new THREE.Vector3());
  // with `on`, yaw is relative to the subject's facing (0 = in front of their face); worldYaw: true opts out
  let dist = sh.dist ?? 12, yaw = (sh.yaw ?? 0) + (sh.on && !sh.worldYaw ? sh.on.root.rotation.y : 0), pitch = sh.pitch ?? 0.08, fov = sh.fov ?? 40, roll = sh.roll ?? 0, side = 0, lift = 0, shake = 0;
  if (mv === 'push') dist *= 1 - amt * c * 1.4;
  else if (mv === 'pull') dist *= 1 + amt * c * 1.4;
  else if (mv === 'orbitL') yaw += amt * c * 1.6;
  else if (mv === 'orbitR') yaw -= amt * c * 1.6;
  else if (mv === 'slideL') side = -amt * c * 1.1;
  else if (mv === 'slideR') side = amt * c * 1.1;
  else if (mv === 'craneUp') { pitch += amt * c * 1.2; lift = amt * c * 0.25; }
  else if (mv === 'craneDown') { pitch -= amt * c * 1.2; lift = -amt * c * 0.25; }
  else if (mv === 'rise') lift = amt * c * 0.8;
  else if (mv === 'fall') lift = -amt * c * 0.8;
  else if (mv === 'zoomIn') fov *= 1 - amt * c * 1.2;
  else if (mv === 'zoomOut') fov *= 1 + amt * c * 1.2;
  else if (mv === 'shake') shake = amt * 0.05;
  else if (mv === 'snap' || mv === 'snapOut') {   // 0.16 s punch from 1.8× away (snapOut: the reverse), then a slow creep
    const age = t - sh.t0, k = Math.min(1, age / (sh.snapTime ?? 0.16)), p = mv === 'snap' ? outBack(k) : 1 - outCubic(k);
    dist *= (mv === 'snap' ? 1 + 0.8 * (1 - p) : 1 + 0.8 * (1 - p)) * (1 - 0.04 * u);
    if (age < 0.12) shake = 0.012 * (1 - age / 0.12);
  }
  else if (mv === 'crash') { const k = Math.min(1, (t - sh.t0) / 0.2); fov *= 1.6 - 0.6 * outCubic(k); }
  else if (mv === 'whipIn') { const k = Math.min(1, (t - sh.t0) / (sh.whipTime ?? 0.18)); yaw += (sh.whipFrom ?? 1) * 0.9 * (1 - outCubic(k)); roll += 0.12 * (1 - k) * (sh.whipFrom ?? 1); sh._whip = 1 - k; }
  else if (mv === 'whipOut') { const left = sh.t1 - t, k = Math.min(1, Math.max(0, 1 - left / (sh.whipTime ?? 0.18))); yaw -= (sh.whipTo ?? 1) * 0.9 * k * k; roll -= 0.12 * k * (sh.whipTo ?? 1); sh._whip = k; }
  else if (mv === 'arcL') yaw += c * 1.6;
  else if (mv === 'arcR') yaw -= c * 1.6;
  else if (mv === 'dollyZoom' || mv === 'dollyZoomOut') {   // keep the subject the same size while the background stretches (vertigo)
    const f0 = fov, f1 = mv === 'dollyZoom' ? fov * 1.9 : fov * 0.55, f = f0 + (f1 - f0) * e;
    dist *= Math.tan(f0 * Math.PI / 360) / Math.tan(f * Math.PI / 360); fov = f;
  }
  else if (mv === 'handheld') shake = 0.006;
  else if (mv === 'impact') { const age = t - sh.t0; shake = 0.05 * Math.exp(-age * 7); dist *= 1 - 0.05 * Math.exp(-age * 9); }
  else if (mv === 'reveal') { pitch += 0.6 * e - 0.02; lift = 0.3 * e; }   // starts at the given (low) pitch and cranes up over the scene
  else if (mv === 'trackL') side = -c * 0.9;
  else if (mv === 'trackR') side = c * 0.9;
  else if (mv === 'creep') dist *= 1 - 0.12 * e;
  else throw new Error(`shot at ${sh.t0.toFixed(2)}s: unknown move "${mv}" (have: ${MOVES.join(', ')})`);
  if (sh.shake) shake += sh.shake;
  // a hand that never quite holds still
  const hx = Math.sin(t * 1.3 + sh.t0 * 7) * 0.004 + Math.sin(t * 2.9 + sh.t0) * 0.002, hy = Math.cos(t * 1.1 + sh.t0 * 3) * 0.003;
  yaw += hx; pitch += hy;
  if (shake) { yaw += Math.sin(t * 37) * shake * 0.4; pitch += Math.sin(t * 43 + 1) * shake * 0.3; roll += Math.sin(t * 29) * shake * 0.2; }
  const cp = Math.cos(pitch);
  _v.set(Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp);
  _r.crossVectors(_up, _v).normalize();
  tgt.addScaledVector(_r, side * dist).y += lift * dist;
  camera.position.copy(tgt).addScaledVector(_v, dist);
  // Optional fixed world-space eye height for human-height street photography.
  if (sh.eyeHeight !== undefined) camera.position.y = sh.eyeHeight;
  camera.fov = fov; camera.updateProjectionMatrix();
  camera.up.set(0, 1, 0); camera.lookAt(tgt);
  if (roll) camera.rotateZ(roll);
  // composition: place the subject on the frame with a lens shift (verticals stay vertical).
  // frame: [fx, fy] (0..1, y from the top) | 'center' | 'auto' (default with `on`: eyes on the upper third, lead room ahead of the face)
  const fr = compose(sh, yaw);
  // setViewOffset also sets camera.aspect, so it must be given the real picture size (clearViewOffset does not put the aspect back).
  if (fr) camera.setViewOffset(FRAME.w, FRAME.h, (0.5 - fr[0]) * FRAME.w, (0.5 - fr[1]) * FRAME.h, FRAME.w, FRAME.h); else { camera.clearViewOffset(); camera.aspect = FRAME.w / FRAME.h; camera.updateProjectionMatrix(); }
  camera.updateMatrixWorld();
  return { target: tgt, dist, frame: fr };
}

// where the subject sits in the frame. Thirds are softened a touch (0.36 / 0.64) so faces never kiss the edge.
export const THIRDS = { L: 0.36, R: 0.64, UP: 0.36, LO: 0.62 };
function compose(sh, camYaw) {
  let f = sh.frame ?? (sh.on ? 'auto' : null);
  if (!f || f === 'center') return f === 'center' ? [0.5, sh.on ? THIRDS.UP + 0.04 : 0.5] : null;
  if (Array.isArray(f)) return f;
  if (f === 'auto' && sh.on) {
    if (sh._lead === undefined) {            // decided once per shot, from where the subject faces at the cut
      const ry = sh.on.T.ry.at(sh.t0 + 0.02), look = -Math.sin(camYaw - ry);   // +1: looking screen-right
      sh._lead = look > 0.25 ? THIRDS.L : look < -0.25 ? THIRDS.R : 0.5;
    }
    return [sh._lead, THIRDS.UP];
  }
  return null;
}

// ───────────── captions: one lowercase word, white, heavy black outline ─────────────
export const CAP = { size: 112, base: 1222, stroke: 13 };
export const capText = w => String(w).toLowerCase().replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, '');
export function captionAt(words, t) {
  for (let i = 0; i < words.length; i++) {
    const w = words[i], nx = words[i + 1];
    const end = nx ? (nx.s - w.e > 0.6 ? w.e + 0.25 : nx.s) : w.e + 0.4;
    if (t >= w.s && t < end) return { text: capText(w.w), age: t - w.s, color: w.c };   // w.c (ep15, opt-in): this word's fill colour; words without it stay white
  }
  return null;
}
export function drawCaption(g, VW, VH, cap) {
  g.clearRect(0, 0, VW, VH);
  if (!cap || !cap.text) return;
  const S = VH / 1920, pop = 1 + 0.1 * (1 - Math.min(1, cap.age / 0.07));   // text is sized to the picture height, so 9:16 is unchanged and 16:9 keeps the same share of the frame
  g.save(); g.translate(VW / 2, CAP.base * S); g.scale(pop, pop);
  g.font = `700 ${CAP.size * S}px Poppins`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.miterLimit = 2;
  g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 14 * S; g.shadowOffsetY = 4 * S;
  g.lineWidth = CAP.stroke * S; g.strokeStyle = '#000'; g.strokeText(cap.text, 0, 0);
  g.shadowColor = 'transparent'; g.strokeText(cap.text, 0, 0);
  g.fillStyle = cap.color || '#ffffff'; g.fillText(cap.text, 0, 0);
  g.restore();
}
