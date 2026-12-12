// Look test: the same draft-timed script on both existing engines, one shared scrub bar. Silent (draft mode).
import { Stage } from '@studio/stage';
import { paintCaption } from '@studio/export';
import { ratioNumber } from '@studio/project';
import { createMix } from './mix.js';

const W = 540, H = 960, $ = id => document.getElementById(id);
const status = s => { $('status').textContent = s; };

// A: studio engine
const project = await (await fetch('/look-test/studio.blockfilm')).json();
const stage = new Stage($('mount'), project);
await document.fonts.load('700 60px Poppins'); await stage.ready();
const renderer = Stage.exportRenderer(); renderer.setSize(W, H, false); stage.quality(project.quality, false);
const a = $('a'); a.width = W; a.height = H; const ctx = a.getContext('2d');
const drawA = t => {
  stage.evaluate(t, false); stage.drawFilm(renderer, t, ratioNumber(project.ratio));
  ctx.drawImage(renderer.domElement, 0, 0, W, H);
  paintCaption(ctx, stage.evaluation.caption(t), W, H, project.captionStyle, project.captionY);
};

// C: the mix
const mix = await createMix($('mountC'), W, H);
const c = $('c'); c.width = W; c.height = H; const ctxC = c.getContext('2d');
const drawC = t => {
  mix.draw(t); ctxC.drawImage(mix.renderer.domElement, 0, 0, W, H);
  mix.caption(ctxC, t);
};

// B: kit engine in its own page
const kit = $('b').contentWindow;
await new Promise((ok, bad) => { const i = setInterval(() => { if (kit.READY) { clearInterval(i); ok(); } else if (kit.ERROR) { clearInterval(i); bad(new Error(kit.ERROR)); } }, 100); });
const drawB = t => kit.render(t);

const DUR = project.duration; $('scrub').max = DUR;
const fit = () => {
  const h = Math.floor(Math.min($('panes').clientHeight - 50, (innerWidth - 80) / 3 * H / W));
  for (const [frame, el] of [[$('frameA'), a], [$('frameB'), $('b')], [$('frameC'), c]]) { frame.style.height = h + 'px'; frame.style.width = h * W / H + 'px'; el.style.transform = `scale(${h / H})`; }
};
addEventListener('resize', fit); fit();

let t = 0, playing = false, last = 0;
const show = time => { t = Math.max(0, Math.min(DUR - 1e-3, time)); drawA(t); drawB(t); drawC(t); $('scrub').value = t; $('time').textContent = `${t.toFixed(2)} / ${DUR.toFixed(2)} s`; };
const tick = now => { if (!playing) return; t += (now - last) / 1000; last = now; show(t >= DUR ? 0 : t); requestAnimationFrame(tick); };
$('play').onclick = () => { playing = !playing; $('play').textContent = playing ? 'Pause' : 'Play'; if (playing) { last = performance.now(); requestAnimationFrame(tick); } };
$('scrub').oninput = e => show(+e.target.value);
window.show = show; window.DUR = DUR; window.mix = mix;
window.still = time => { playing = false; $('play').textContent = 'Play'; show(time); };   // for checks: pauses first
setTimeout(() => show(t), 300);          // textures that finish loading after the first frame
show(0); status('silent draft timing · 200 wpm');
