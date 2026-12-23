// Headless render page (tools/render.mjs drives it): /render.html?ep=<id>&w=1080[&h=608] → the engine's canvas at full size.
// h wider than w is landscape: no captions and the cinematic look (skill/notes/landscape.md). Default is 9:16.
//   window.READY, window.DUR, window.SOUNDS, window.SOUND, window.render(t)
import { createEngine } from '../engine/index.js';
const q = new URLSearchParams(location.search), w = +(q.get('w') || 1080), h = +(q.get('h') || 0) || Math.round(w * 16 / 9 / 2) * 2;
try {
  const engine = await createEngine(w, h); document.body.append(engine.canvas);
  await engine.load(`/episodes/${q.get('ep')}/episode.json`);
  Object.assign(window, { engine, render: t => engine.render(t), DUR: engine.duration, SOUNDS: engine.sounds.map(s => ({ t: s.t, sfx: s.sfx, db: s.db ?? -6 })), SOUND: engine.episode.sound || {}, READY: true });
} catch (e) { window.ERROR = String(e.stack || e); throw e; }
