// kit/52_overlay_v2.js — /roblox-short-v2 captions (one preset per genre) and the "rule UI" (numbers over heads, money pills,
// mascots, speech bubbles, banners, titles, text SFX, part cards, journal pages). All drawn on the 2D overlay canvas.
//
//   K.style('comedy')                       caption preset: mystery | horror | drama | comedy | anime | classic (v1 default)
//   K.captionColors({ three: 'red', nine: 'green' })   comedy keyword colours (lowercase word → green | red | yellow); numbers auto-green
//   K.ui.number(actor, t0, '7', { t1, color, dx })         big digit over a head (bobs, pops in with sparkles)
//   K.ui.pill(actor, t, '+$8,000', { dur })            green money pill that rises and fades (add the sound yourself with K.cue)
//   K.ui.mascot(actor, t0, t1, 'sun')                  smiling sun with a halo floating over a head
//   K.ui.bubble(actor, t, 'Thank you!', { dur })       white speech bubble over a head
//   K.ui.banner(t0, t1, '★ MAYOR ★', { color })        full-width top strip
//   K.ui.title(t0, t1, 'DAY 14', { y, color })         big display word
//   K.ui.textfx(actor, t, 'HAHA', { dur, color })      floating comic word by a head
//   K.ui.card(t0, t1, 'PART 6', { y })                 series card (anime / mystery)
//   K.ui.page(t0, t1, ['line 1', 'line 2', …], { at, y, h, w, dim }) journal page, lines appear one by one (y/h/w: fractions of the frame)
//   K.ui.peephole(t0, t1, { y, r })                    horror door-viewer mask (add first, so other graphics sit on top)
//   K.ui.clock(t0, t1, "12:00", { y, blink })          red digital clock reading
//   K.ui.knocks([t1, t2, t3], { y, hold })             "KNOCK" on each time + three dots filling
//   K.ui.photo(t0, t1, { sepia, frame, caption })      old-photo look over the live shot (frame: false = sepia memory grade)
//   K.ui.note(t0, t1, ["Ruth home.", "Ellen gone."], { at })   back of a photo, handwritten lines
// Everything takes times in seconds (use W('phrase')). Fonts: Poppins (kit), Comic + hand fonts come from the system (macOS).

const FONT_COMIC = '"Chalkboard SE", "Comic Sans MS", "Marker Felt", Poppins, sans-serif';
const FONT_HAND = '"Bradley Hand", "Noteworthy", "Segoe Print", "Comic Sans MS", cursive';

// ---------- caption presets (sizes and y live in a 1080x1920 frame; both scale with the picture HEIGHT, so 16:9 keeps the same share of the frame) ----------
export const CAPTION_STYLES = {
  classic: { mode: 'word', size: 112, y: 1222, stroke: 13, weight: 700, pop: 0.10, shadow: true, lower: true },
  mystery: { mode: 'word', size: 104, y: 1267, stroke: 14, weight: 700, pop: 0.12, shadow: true },
  horror:  { mode: 'word', size: 76,  y: 1190, stroke: 5,  weight: 700, pop: 0,    shadow: false },
  drama:   { mode: 'word', size: 108, y: 420,  stroke: 18, weight: 700, pop: 0.12, shadow: true },
  comedy:  { mode: 'chunk', size: 92, small: 58, y: 1385, stroke: 14, weight: 700, pop: 0.10, shadow: true, caps: true, maxWords: 4 },
  anime:   { mode: 'word', size: 64,  y: 1000, stroke: 6,  weight: 700, pop: 0, fade: 0.08, shadow: true, font: FONT_COMIC },
  outline: { mode: 'chunk', size: 74, small: 74, y: 1385, stroke: 12, weight: 700, pop: 0.08, shadow: true, maxWords: 9, plain: true, noFold: true },   // ep13 (owner, 2026-12-20, opt-in): phrase captions of up to 9 words on two equal lines, sentence case; plain: numbers stay white
};
const COLORS = { green: '#4cff4c', red: '#ff3b3b', yellow: '#ffe14a' };
const clean = w => String(w).replace(/\[[^\]]*\]/g, '').replace(/^[^A-Za-z0-9'$]+|[^A-Za-z0-9'$%]+$/g, '');

// comedy: words grouped into 2–4 word chunks, breaking after punctuation; each chunk shows from its first word to the next chunk
function chunks(words, max, noFold) {
  const out = []; let cur = [];
  words.forEach((w, i) => {
    cur.push(i);
    const punct = /[.,!?;:]$/.test(String(w.w).replace(/\[[^\]]*\]/g, '').trim());
    if (punct || cur.length >= max) { out.push(cur); cur = []; }
  });
  if (cur.length) out.push(cur);
  // fold a lone trailing word into the previous chunk when it fits
  if (noFold) return out;   // ep13 (opt-in): a one-word sentence ("Wait.") keeps its own caption
  return out.reduce((a, c) => { const p = a[a.length - 1]; if (c.length === 1 && p && p.length < max) p.push(...c); else a.push(c); return a; }, []);
}

export function createOverlay() {
  let style = CAPTION_STYLES.classic, chunkCache = null, colorMap = {};
  const items = [];
  const O = {
    setStyle(name) { style = CAPTION_STYLES[name] || CAPTION_STYLES.classic; style.name = name; chunkCache = null; },
    get style() { return style; },
    setColors(m) { colorMap = Object.fromEntries(Object.entries(m).map(([k, v]) => [k.toLowerCase(), v])); },
    add(it) { items.push(it); return it; },
    items,
  };

  // ---------- captions ----------
  O.caption = (words, t) => {
    if (style.mode === 'chunk') {
      chunkCache ??= chunks(words, style.maxWords, style.noFold);
      for (let k = 0; k < chunkCache.length; k++) {
        const c = chunkCache[k], s = words[c[0]].s, last = words[c[c.length - 1]], nx = chunkCache[k + 1];
        const end = nx ? Math.min(words[nx[0]].s, last.e + 0.6) : last.e + 0.4;
        if (t >= s && t < end) return { words: c.map(i => clean(words[i].w)).filter(Boolean), age: t - s };
      }
      return null;
    }
    for (let i = 0; i < words.length; i++) {
      const w = words[i], nx = words[i + 1], end = nx ? (nx.s - w.e > 0.6 ? w.e + 0.25 : nx.s) : w.e + 0.4;
      if (t >= w.s && t < end) { const txt = clean(w.w); return txt ? { words: [style.lower ? txt.toLowerCase() : txt], age: t - w.s } : null; }
    }
    return null;
  };
  O.drawCaption = (g, VW, VH, cap) => {
    if (!cap || !cap.words.length) return;
    const S = VH / 1920, Y = style.y * VH / 1920, st = style;
    const pop = st.pop ? 1 + st.pop * (1 - Math.min(1, cap.age / 0.08)) : 1;
    const alpha = st.fade ? Math.min(1, cap.age / st.fade) : 1;
    g.save(); g.globalAlpha = alpha; g.translate(VW / 2, Y); g.scale(pop, pop);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.miterLimit = 2;
    const font = (sz) => `${st.weight} ${sz * S}px ${st.font || 'Poppins'}`;
    const outline = (txt, x, y) => {
      if (st.shadow) { g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 12 * S; g.shadowOffsetY = 4 * S; }
      g.lineWidth = st.stroke * S; g.strokeStyle = '#000'; g.strokeText(txt, x, y); g.shadowColor = 'transparent'; g.strokeText(txt, x, y);
    };
    if (st.mode === 'chunk') {
      // two lines: the shorter half small, the half holding the punch (coloured / longest) word big
      const W = cap.words.map(w => st.caps ? w.toUpperCase() : w), n = W.length;
      const colorOf = w => COLORS[colorMap[w.toLowerCase()]] || (!st.plain && /^\$?\d/.test(w) ? COLORS.green : null);
      let punch = W.findIndex(w => colorOf(w)); if (punch < 0) punch = W.reduce((b, w, i) => (w.length > W[b].length ? i : b), 0);
      const split = n === 1 ? 0 : Math.max(1, Math.min(n - 1, punch >= Math.ceil(n / 2) ? Math.ceil(n / 2) - (n > 3 ? 0 : 0) : Math.ceil(n / 2)));
      const lines = n === 1 ? [[], W] : [W.slice(0, split), W.slice(split)];
      const bigLine = lines[1].some((_, i) => split + i === punch) ? 1 : 0;
      const sizes = lines.map((_, i) => (i === bigLine ? st.size : st.small));
      const ys = [-(sizes[1] * 0.55), sizes[0] * 0.55];
      lines.forEach((ln, li) => {
        if (!ln.length) return;
        g.font = font(sizes[li]);
        const sp = g.measureText(' ').width, widths = ln.map(w => g.measureText(w).width), total = widths.reduce((a, b) => a + b, 0) + sp * (ln.length - 1);
        let x = -total / 2;
        ln.forEach((w, i) => { const cx = x + widths[i] / 2; outline(w, cx, ys[li] * S); g.fillStyle = colorOf(w) || '#ffffff'; g.fillText(w, cx, ys[li] * S); x += widths[i] + sp; });
      });
    } else {
      g.font = font(st.size); outline(cap.words[0], 0, 0); g.fillStyle = '#ffffff'; g.fillText(cap.words[0], 0, 0);
    }
    g.restore();
  };

  // ---------- rule UI ----------
  O.draw = (g, VW, VH, t, project) => {
    const S = VH / 1920;   // the x offsets below were laid out for 9:16; in 16:9 they sit further in from the edges (skill/notes/landscape.md)
    for (const it of items) {
      if (t < it.t0 || t > it.t1) continue;
      const u = t - it.t0, out = it.t1 - t;
      let p = null;
      if (it.actor) { p = project(it.actor, t, it.above ?? 1.6); if (!p) continue; }
      g.save(); it.draw(g, S, VW, VH, u, out, p, t); g.restore();
    }
  };
  return O;
}

// ---------- drawing helpers ----------
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const popIn = (u, d = 0.18) => { const k = Math.min(1, u / d); return k < 1 ? 0.4 + 0.75 * Math.sin(k * Math.PI * 0.62) / Math.sin(Math.PI * 0.62) : 1; };
const fadeOut = (out, d = 0.15) => Math.max(0, Math.min(1, out / d));
function outlinedText(g, txt, x, y, size, S, { fill = '#fff', stroke = '#000', sw = 0.13, font = 'Poppins', weight = 700 } = {}) {
  g.font = `${weight} ${size * S}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = size * sw * S; g.strokeStyle = stroke; g.strokeText(txt, x, y); g.fillStyle = fill; g.fillText(txt, x, y);
}
function sparkles(g, x, y, S, u, n = 6, r0 = 40) {
  if (u > 0.5) return; g.fillStyle = `rgba(255,245,180,${1 - u * 2})`;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = (r0 + u * 160) * S; g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, (7 - u * 10) * S, 0, 7); g.fill(); }
}

// item factories (bound to an overlay + the runtime's head projection inside runtime.js)
export function uiApi(O) {
  const head = (actor, o = {}) => ({ actor, above: o.above ?? 1.6 });
  return {
    number(actor, t0, text, o = {}) {
      const color = { gold: '#ffd23f', white: '#ffffff', red: '#ff4d4d', green: '#5cff6b' }[o.color || 'white'] || o.color;
      return O.add({ ...head(actor, { above: o.above ?? 2.4 }), t0, t1: o.t1 ?? 1e9, draw(g, S, VW, VH, u, out, p, t) {
        const s = popIn(u) * (o.scale ?? 1), bob = Math.sin(t * 3) * 6 * S;
        sparkles(g, p.x + (o.dx ?? 0) * S, p.y + bob, S, u);
        g.translate(p.x + (o.dx ?? 0) * S, p.y + bob); g.scale(s, s); outlinedText(g, String(text), 0, 0, o.size ?? 110, S, { fill: color, sw: 0.12, weight: 700 });
      } });
    },
    pill(actor, t, text, o = {}) {
      const dur = o.dur ?? 1.2;
      return O.add({ ...head(actor, { above: o.above ?? 4.2 }), t0: t, t1: t + dur, draw(g, S, VW, VH, u, out, p) {
        const k = popIn(u), rise = -u * 70 * S; g.globalAlpha = fadeOut(out, 0.3);
        g.translate(p.x + (o.dx ?? 0) * S, p.y + rise); g.scale(k, k);
        g.font = `700 ${58 * S}px Poppins`; const w = g.measureText(text).width + 56 * S, h = 84 * S;
        rrect(g, -w / 2, -h / 2, w, h, h / 2); g.fillStyle = o.color || '#26c94a'; g.fill(); g.lineWidth = 6 * S; g.strokeStyle = '#ffffff'; g.stroke();
        g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 3 * S);
      } });
    },
    mascot(actor, t0, t1, kind = 'sun', o = {}) {
      return O.add({ ...head(actor, { above: o.above ?? 3.2 }), t0, t1, draw(g, S, VW, VH, u, out, p, t) {
        const k = popIn(u, 0.25), bob = Math.sin(t * 2.4) * 8 * S, R = (o.size ?? 62) * S; g.globalAlpha = fadeOut(out, 0.25);
        g.translate(p.x, p.y + bob); g.scale(k, k);
        // halo
        g.strokeStyle = '#ffe680'; g.lineWidth = 7 * S; g.beginPath(); g.ellipse(0, -R * 1.25, R * 0.75, R * 0.22, 0, 0, 7); g.stroke();
        // rays
        g.save(); g.rotate(t * 0.8); g.fillStyle = '#ffcc1a';
        for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(-R * 0.16, -R * 1.02); g.lineTo(R * 0.16, -R * 1.02); g.lineTo(0, -R * 1.5); g.closePath(); g.fill(); }
        g.restore();
        const gr = g.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.1, 0, 0, R); gr.addColorStop(0, '#fff7a8'); gr.addColorStop(1, '#ffc81a');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.lineWidth = 4 * S; g.strokeStyle = '#e8a400'; g.stroke();
        // face
        g.fillStyle = '#3a2a00'; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * R * 0.32, -R * 0.12, R * 0.1, R * 0.15, 0, 0, 7); g.fill(); }
        g.fillStyle = '#ff8fa3'; for (const sx of [-1, 1]) { g.beginPath(); g.arc(sx * R * 0.55, R * 0.18, R * 0.12, 0, 7); g.fill(); }
        g.strokeStyle = '#3a2a00'; g.lineWidth = 5 * S; g.lineCap = 'round'; g.beginPath(); g.arc(0, R * 0.1, R * 0.38, 0.2, Math.PI - 0.2); g.stroke();
      } });
    },
    bubble(actor, t, text, o = {}) {
      const dur = o.dur ?? 1.4;
      return O.add({ ...head(actor, { above: o.above ?? 1.9 }), t0: t, t1: t + dur, draw(g, S, VW, VH, u, out, p) {
        const k = popIn(u, 0.15); g.globalAlpha = fadeOut(out);
        g.translate(p.x + (o.dx ?? 60) * S, p.y - 40 * S); g.scale(k, k);
        g.font = `700 ${(o.size ?? 46) * S}px Poppins`; const lines = String(text).split('\n'), lw = Math.max(...lines.map(l => g.measureText(l).width));
        const w = lw + 60 * S, h = lines.length * (o.size ?? 46) * 1.25 * S + 40 * S;
        g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 16 * S; g.shadowOffsetY = 6 * S;
        rrect(g, -w / 2, -h, w, h, 28 * S); g.fillStyle = '#ffffff'; g.fill();
        g.beginPath(); g.moveTo(-30 * S, -2 * S); g.lineTo(-60 * S, 34 * S); g.lineTo(0, -2 * S); g.closePath(); g.fill();
        g.shadowColor = 'transparent'; g.lineWidth = 4 * S; g.strokeStyle = '#1b1b1b'; rrect(g, -w / 2, -h, w, h, 28 * S); g.stroke();
        g.fillStyle = '#1b1b1b'; g.textAlign = 'center'; g.textBaseline = 'middle';
        lines.forEach((l, i) => g.fillText(l, 0, -h + 20 * S + (i + 0.5) * (o.size ?? 46) * 1.25 * S));
      } });
    },
    banner(t0, t1, text, o = {}) {
      return O.add({ t0, t1, draw(g, S, VW, VH, u, out) {
        const k = Math.min(1, u / 0.18), y = (o.y ?? 170) * S * (VH / 1920) / S;
        g.globalAlpha = fadeOut(out, 0.2); g.translate(VW / 2 + (1 - k) * -VW, y);
        const h = (o.h ?? 150) * S; g.fillStyle = o.color || '#1d3ea8'; g.fillRect(-VW / 2, -h / 2, VW, h);
        g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(-VW / 2, -h / 2, VW, h * 0.12);
        outlinedText(g, text, 0, 4 * S, o.size ?? 96, S, { fill: o.textColor || '#ffe14a', stroke: '#14246b', sw: 0.08 });
      } });
    },
    title(t0, t1, text, o = {}) {
      return O.add({ t0, t1, draw(g, S, VW, VH, u, out) {
        const k = popIn(u); g.globalAlpha = fadeOut(out); g.translate(VW / 2, (o.y ?? 300) * VH / 1920); g.scale(k, k);
        outlinedText(g, text, 0, 0, o.size ?? 120, S, { fill: o.color || '#ffd23f', stroke: '#3b2600', sw: 0.1 });
      } });
    },
    textfx(actor, t, text, o = {}) {
      const dur = o.dur ?? 0.9;
      return O.add({ ...head(actor, { above: o.above ?? 1.2 }), t0: t, t1: t + dur, draw(g, S, VW, VH, u, out, p) {
        const k = popIn(u, 0.12), wob = Math.sin(u * 30) * 0.06; g.globalAlpha = fadeOut(out, 0.2);
        g.translate(p.x + (o.dx ?? 150) * S, p.y - u * 30 * S); g.rotate(-0.12 + wob); g.scale(k, k);
        outlinedText(g, text, 0, 0, o.size ?? 84, S, { fill: o.color || '#ffffff', stroke: '#000', sw: 0.12, font: FONT_COMIC, weight: 700 });
      } });
    },
    card(t0, t1, text, o = {}) {
      return O.add({ t0, t1, draw(g, S, VW, VH, u, out) {
        g.globalAlpha = Math.min(1, u / 0.15) * fadeOut(out, 0.3);
        g.translate((o.x ?? 300) * S, (o.y ?? 200) * VH / 1920);
        outlinedText(g, text, 0, 0, o.size ?? 110, S, { fill: o.color || '#ffffff', stroke: '#000', sw: 0.1 });
      } });
    },
    // horror: looking through a door viewer. Everything outside a soft-edged circle is black; a faint lens ring and a slight
    // barrel tint sell the glass. Add it BEFORE other graphics in the episode so they draw on top of the mask.
    peephole(t0, t1, o = {}) {
      return O.add({ t0, t1, draw(g, S, VW, VH, u, out) {
        g.globalAlpha = Math.min(1, u / 0.12) * fadeOut(out, 0.12);
        const cx = VW / 2, cy = (o.y ?? 760) * VH / 1920, R = (o.r ?? 470) * S;
        const gr = g.createRadialGradient(cx, cy, R * 0.82, cx, cy, R * 1.02); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.75, 'rgba(0,0,0,0.75)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
        g.fillStyle = '#000'; g.beginPath(); g.rect(0, 0, VW, VH); g.arc(cx, cy, R, 0, 7); g.fill('evenodd');
        g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R * 1.02, 0, 7); g.fill();
        g.strokeStyle = 'rgba(255,240,200,0.10)'; g.lineWidth = 3 * S; g.beginPath(); g.arc(cx, cy, R * 0.93, 0, 7); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.05)'; g.beginPath(); g.ellipse(cx - R * 0.35, cy - R * 0.4, R * 0.22, R * 0.1, -0.6, 0, 7); g.fill();
      } });
    },
    // horror: a small digital clock reading (e.g. '12:00'), plain white with a faint red glow, top-centre. No pop.
    clock(t0, t1, text = '12:00', o = {}) {
      return O.add({ t0, t1, draw(g, S, VW, VH, u, out, p, t) {
        g.globalAlpha = Math.min(1, u / 0.1) * fadeOut(out, 0.2) * (o.blink && Math.floor(t * 2) % 2 ? 0.55 : 1);
        g.translate(VW / 2, (o.y ?? 330) * VH / 1920); g.shadowColor = 'rgba(255,40,40,0.8)'; g.shadowBlur = 24 * S;
        outlinedText(g, text, 0, 0, o.size ?? 120, S, { fill: '#ff4a4a', stroke: '#1a0000', sw: 0.05, weight: 600 });
      } });
    },
    // horror: the knocks. 'KNOCK' cuts on at each time (no pop, a tiny shake) and a row of dots fills ● ● ●.
    knocks(times, o = {}) {
      const t0 = times[0], t1 = times[times.length - 1] + (o.hold ?? 0.9), n = o.n ?? times.length;
      return O.add({ t0, t1, draw(g, S, VW, VH, u, out, p, t) {
        g.globalAlpha = fadeOut(out, 0.25); const y = (o.y ?? 520) * VH / 1920;
        const k = times.filter(x => t >= x).length, last = times[k - 1], age = t - last;
        if (age < 0.35) { const sh = (1 - age / 0.35) * 8 * S; g.save(); g.translate(VW / 2 + Math.sin(t * 90) * sh, y); outlinedText(g, 'KNOCK', 0, 0, o.size ?? 104, S, { fill: '#ffffff', stroke: '#000', sw: 0.08, weight: 800 }); g.restore(); }
        for (let i = 0; i < n; i++) { const x = VW / 2 + (i - (n - 1) / 2) * 70 * S; g.beginPath(); g.arc(x, y + 100 * S, 16 * S, 0, 7); g.lineWidth = 4 * S; g.strokeStyle = '#ffffff'; g.stroke(); if (i < k) { g.fillStyle = '#ffffff'; g.fill(); } }
      } });
    },
    // an old photograph: the live 3D shot shows through a white print border with a sepia wash, grain and a soft vignette.
    // frame: false drops the border (a plain sepia "memory" grade for flashback shots).
    // src: an image file (e.g. '/Verison 2/Assets_V2/interiors/x.png') drawn inside the print instead of the live shot (cover-fit, slow push).
    photo(t0, t1, o = {}) {
      let img = null; if (o.src) { img = new Image(); img.src = encodeURI(o.src); }
      return O.add({ t0, t1, draw(g, S, VW, VH, u, out, p, t) {
        g.globalAlpha = Math.min(1, u / 0.15) * fadeOut(out, 0.15);
        if (img && img.complete && img.naturalWidth) {
          const m = 60 * S, top = (o.y ?? 230) * VH / 1920, bot = (o.bottom ?? 1450) * VH / 1920, bw = VW - 2 * m, bh = bot - top;
          const k = Math.max(bw / img.naturalWidth, bh / img.naturalHeight) * (1 + 0.04 * Math.min(1, u / Math.max(0.1, t1 - t0)));
          const iw = img.naturalWidth * k, ih = img.naturalHeight * k;
          g.fillStyle = '#000'; g.fillRect(0, 0, VW, VH);
          g.save(); g.beginPath(); g.rect(m, top, bw, bh); g.clip(); g.drawImage(img, m + (bw - iw) / 2, top + (bh - ih) / 2, iw, ih); g.restore();
        }
        g.fillStyle = `rgba(150,105,55,${o.sepia ?? 0.42})`; g.fillRect(0, 0, VW, VH);
        const vg = g.createRadialGradient(VW / 2, VH * 0.45, VW * 0.3, VW / 2, VH * 0.45, VH * 0.65); vg.addColorStop(0, 'rgba(40,25,10,0)'); vg.addColorStop(1, 'rgba(40,25,10,0.7)'); g.fillStyle = vg; g.fillRect(0, 0, VW, VH);
        let s = Math.floor(t * 24) * 9301 + 49297; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
        g.fillStyle = 'rgba(255,240,210,0.07)'; for (let i = 0; i < 220; i++) g.fillRect(rnd() * VW, rnd() * VH, 2 * S, 2 * S);
        if (o.frame !== false) {
          const m = 60 * S, top = (o.y ?? 230) * VH / 1920, bot = (o.bottom ?? 1450) * VH / 1920;
          g.fillStyle = '#f3ecdc'; g.beginPath(); g.rect(0, 0, VW, VH); g.rect(m, top, VW - 2 * m, bot - top); g.fill('evenodd');
          g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 3 * S; g.strokeRect(m, top, VW - 2 * m, bot - top);
          if (o.caption) { g.font = `${64 * S}px ${FONT_HAND}`; g.fillStyle = '#3a2a1a'; g.textAlign = 'center'; g.fillText(o.caption, VW / 2, bot + 120 * S); }
        }
      } });
    },
    // the back of a photo / a card: full-frame cream card with handwritten lines appearing at their times
    note(t0, t1, lines, o = {}) {
      const at = o.at || lines.map(() => t0);
      return O.add({ t0, t1, draw(g, S, VW, VH, u, out, p, t) {
        g.globalAlpha = Math.min(1, u / 0.15) * fadeOut(out, 0.2);
        g.fillStyle = '#0b0906'; g.fillRect(0, 0, VW, VH);
        const pw = VW * 0.84, ph = VH * 0.52, x = (VW - pw) / 2, y = VH * 0.2;
        g.save(); g.translate(VW / 2, y + ph / 2); g.rotate(o.tilt ?? -0.03); g.translate(-VW / 2, -(y + ph / 2));
        g.fillStyle = '#efe4c8'; g.fillRect(x, y, pw, ph);
        const st = g.createRadialGradient(x + pw * 0.8, y + ph * 0.2, 10, x + pw * 0.8, y + ph * 0.2, pw * 0.35); st.addColorStop(0, 'rgba(120,85,40,0.25)'); st.addColorStop(1, 'rgba(120,85,40,0)'); g.fillStyle = st; g.fillRect(x, y, pw, ph);
        g.font = `${(o.size ?? 104) * S}px ${FONT_HAND}`; g.fillStyle = '#1e2433'; g.textAlign = 'center'; g.textBaseline = 'middle';
        lines.forEach((l, i) => { if (t < at[i]) return; g.globalAlpha = Math.min(1, (t - at[i]) / 0.2) * fadeOut(out, 0.2); g.fillText(l, VW / 2, y + ph * (lines.length === 1 ? 0.5 : 0.32 + i * 0.36 / (lines.length - 1))); });
        g.restore();
      } });
    },
    page(t0, t1, lines, o = {}) {
      const at = o.at || lines.map((_, i) => t0 + (t1 - t0) * i / lines.length);
      return O.add({ t0, t1, draw(g, S, VW, VH, u, out, p, t) {
        g.globalAlpha = Math.min(1, u / 0.2) * fadeOut(out, 0.2);
        g.fillStyle = `rgba(30,20,10,${o.dim ?? 0.55})`; g.fillRect(0, 0, VW, VH);
        const pw = VW * (o.w ?? 0.86), ph = VH * (o.h ?? 0.5), x = (VW - pw) / 2, y = VH * (o.y ?? 0.27);
        g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 30 * S; rrect(g, x, y, pw, ph, 18 * S); g.fillStyle = '#fbf6e9'; g.fill(); g.shadowColor = 'transparent';
        g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(VW / 2 - 3 * S, y, 6 * S, ph);
        const LH = (o.size ?? 76) * 1.35 * S;
        g.strokeStyle = 'rgba(80,120,200,0.25)'; g.lineWidth = 2 * S; for (let ly = y + 60 * S + LH; ly < y + ph - 30 * S; ly += LH) { g.beginPath(); g.moveTo(x + 30 * S, ly); g.lineTo(x + pw - 30 * S, ly); g.stroke(); }
        g.fillStyle = '#9b1d1d'; g.fillRect(VW / 2 + 40 * S, y - 10 * S, 14 * S, 70 * S);
        g.font = `${(o.size ?? 76) * S}px ${FONT_HAND}`; g.fillStyle = '#1e2433'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        // a line starting with '~' is crossed out: the text appears, then a pen stroke draws through it
        lines.forEach((l, i) => { if (t < at[i]) return; const a = Math.min(1, (t - at[i]) / 0.25), cross = l[0] === '~', txt = cross ? l.slice(1) : l, ly = y + 60 * S + LH * (i + 1) - 12 * S;
          g.globalAlpha = a; g.fillStyle = '#1e2433'; g.fillText(txt, VW / 2, ly);
          if (cross) { const w = g.measureText(txt).width, k = Math.min(1, Math.max(0, (t - at[i] - 0.3) / 0.45)); g.strokeStyle = '#1e2433'; g.lineWidth = 7 * S; g.lineCap = 'round'; g.beginPath(); g.moveTo(VW / 2 - w / 2 - 10 * S, ly - LH * 0.22); g.lineTo(VW / 2 - w / 2 - 10 * S + (w + 20 * S) * k, ly - LH * 0.22 - 4 * S * k); g.stroke(); } });
      } });
    },
  };
}
