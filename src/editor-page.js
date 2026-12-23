// Editor: the stage page plus editing. The episode file (episodes/<id>/episode.json) is the only source of truth:
// every change is applied to the episode object, re-staged in the engine, and saved back to the file.
//   /?ep=<id>[&ratio=16:9]   &ratio=16:9 previews the landscape film: wide picture, no captions, cinematic look
//   (skill/notes/landscape.md). It changes the preview only; the episode file is the same portrait master either way.
//   Click a shot or an action (green diamond) to edit it in the panel. Drag a shot's left edge or a
//   diamond to retime it: it snaps to a word, and the time is stored as that phrase. ⌘Z undoes. Space plays.
import { createEngine, MOVES, CUTS, GRAPHICS } from '../engine/index.js';
import { FACE_NAMES, POSE_NAMES } from '../engine/actor.js';
import { lightingPresets } from '../engine/studio/project';
import { createAudio, SFX, MUSIC, musicBeds, musicUrl } from '../engine/audio.js';
import { applyReferenceStyle, pacing, phraseAt as phraseIn, wordAt as wordIn } from '../engine/style.js';
import { createCameraTool } from './camera-tool.js';

const $ = id => document.getElementById(id), id = new URLSearchParams(location.search).get('ep') || 'look-test';
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const r2 = n => Math.round(n * 100) / 100;

// episode.json layout: one shot / action / cast member per line, so the file stays readable and diffs stay small
const spaced = v => JSON.stringify(v).replace(/("(?:[^"\\]|\\.)*")|([,:])/g, (m, str, p) => str ? str : p + ' ');
const format = ep => '{\n' + Object.entries(ep).map(([k, v]) => {
  const kids = Array.isArray(v) ? v.map(spaced) : v && typeof v === 'object' && Object.values(v).every(x => x && typeof x === 'object' && !Array.isArray(x)) && Object.keys(v).length > 1 ? Object.entries(v).map(([n, x]) => `${JSON.stringify(n)}: ${spaced(x)}`) : null;
  return `  ${JSON.stringify(k)}: ` + (kids ? (Array.isArray(v) ? '[' : '{') + '\n    ' + kids.join(',\n    ') + '\n  ' + (Array.isArray(v) ? ']' : '}') : spaced(v));
}).join(',\n') + '\n}\n';

const land = new URLSearchParams(location.search).get('ratio') === '16:9';
const engine = await createEngine(...(land ? [960, 540] : [540, 960])); $('view').append(engine.canvas);
engine.canvas.style.aspectRatio = land ? '16 / 9' : '9 / 16';   // beats the 9:16 rule in index.html
let ep = await (await fetch(`/episodes/${id}/episode.json`, { cache: 'no-store' })).json();
let checks = null;   // last shot-check result (null = not run since the last edit)
let t = 0, playing = false, last = 0, sel = null, picking = null, saveTimer, good = JSON.stringify(ep), camTool = null;   // sel: { kind: 'shot' | 'key', i }
const history = [], audio = createAudio(); let muted = false;
// ───────── background music (2026-12-14, ep7): the bed on its own timeline row, your own files uploaded to episodes/<id>/music
let musicFiles = []; const loadMusicFiles = async () => { try { const r = await fetch(`/api/episodes/${id}/music`); musicFiles = r.ok ? await r.json() : []; } catch { musicFiles = []; } };
const OPEN_KEY = 'timeline-open', OPEN = JSON.parse(localStorage.getItem(OPEN_KEY) || '{}');   // which timeline groups are open (this browser only)
const clipLen = new Map();   // file url → seconds, once its waveform is decoded (packs audio lanes by drawn length)
const waves = new Map();   // url → Promise<{ duration, peaks }>
const waveOf = url => { if (!waves.has(url)) waves.set(url, fetch(url).then(r => r.arrayBuffer()).then(b => new OfflineAudioContext(1, 1, 44100).decodeAudioData(b)).then(buf => {
  const d = buf.getChannelData(0), N = 4000, per = Math.max(1, Math.floor(d.length / N)), peaks = new Float32Array(N);
  for (let i = 0; i < N; i++) { let m = 0; for (let j = i * per, e = Math.min(d.length, j + per); j < e; j += 4) m = Math.max(m, Math.abs(d[j])); peaks[i] = m; }
  return { duration: buf.duration, peaks }; }).catch(() => null)); return waves.get(url); };
const rawBeds = x => x.sound?.beds ?? (x.sound?.bed ? [x.sound.bed] : null);
function bedsOf(x) {   // the clips as stored: defaults filled in, `end` only where it was set
  const raw = rawBeds(x); return musicBeds(x, D()).map((b, j) => { const o = { file: b.file, at: b.at, offset: b.offset, db: b.db, fadeIn: b.fadeIn, fadeOut: b.fadeOut, loop: b.loop }; if (raw?.[j]?.end !== undefined) o.end = raw[j].end; return o; });
}
function writeBeds(x, list) { x.sound = { ...(x.sound || {}), beds: list }; delete x.sound.bed; delete x.sound.under; if (list.length) delete x.sound.music; else x.sound.music = null; }
function setBed(x, i, patch) { const list = bedsOf(x); list[i] = { ...list[i], ...patch }; for (const k of Object.keys(list[i])) if (list[i][k] === undefined) delete list[i][k]; writeBeds(x, list); }
// upload audio files: each becomes a new clip at the playhead (several at once is fine), or replaces clip `into`
const picker = el('input', { type: 'file', accept: 'audio/*,.mp3,.wav,.m4a,.ogg,.aac,.flac', style: 'display:none' }); document.body.append(picker);
function uploadAudio(into = null) {
  picker.value = ''; picker.multiple = into === null;
  picker.onchange = async () => {
    const urls = [];
    for (const f of picker.files) { $('saved').textContent = `uploading ${f.name}…`; const r = await fetch(`/api/episodes/${id}/music?name=${encodeURIComponent(f.name)}`, { method: 'POST', body: f });
      if (!r.ok) { $('saved').textContent = 'UPLOAD FAILED: ' + await r.text(); return; } urls.push((await r.json()).url); }
    if (!urls.length) return; await loadMusicFiles(); const n0 = musicBeds(ep, D()).length;
    if (await commit(x => { if (into !== null) setBed(x, into, { file: urls[0], offset: 0 }); else writeBeds(x, [...bedsOf(x), ...urls.map(u => ({ file: u, at: r2(t), offset: 0, db: -12, fadeIn: 0, fadeOut: 0, loop: false }))]); },
      { note: into !== null ? 'audio file replaced' : `added ${urls.length} audio file${urls.length > 1 ? 's' : ''}` })) select({ kind: 'music', i: into ?? n0 });
  };
  picker.click();
}
// ───────── images (2026-12-17): jpg / png / webp files uploaded to episodes/<id>/media, laid full-frame over the film on their
// own timeline row ("images": [{ at, dur, file }]), like sound effects; the shots underneath carry on. Drag a clip to move it,
// its right edge to change how long it shows.
let mediaFiles = []; const loadMediaFiles = async () => { try { const r = await fetch(`/api/episodes/${id}/media`); mediaFiles = r.ok ? await r.json() : []; } catch { mediaFiles = []; } };
const imagePicker = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp', style: 'display:none' }); document.body.append(imagePicker);
function uploadImage(into = null) {   // into: the image (index in ep.images) whose file this replaces; null = a new image at the playhead
  imagePicker.value = '';
  imagePicker.onchange = async () => {
    const f = imagePicker.files[0]; if (!f) return; $('saved').textContent = `uploading ${f.name}…`;
    const r = await fetch(`/api/episodes/${id}/media?name=${encodeURIComponent(f.name)}`, { method: 'POST', body: f });
    if (!r.ok) { $('saved').textContent = 'UPLOAD FAILED: ' + await r.text(); return; }
    const url = (await r.json()).url; engine.forgetImage(url); await loadMediaFiles();
    if (into !== null) { await commit(x => { x.images[into].file = url; }, { note: 'image replaced' }); panel(); }
    else if (await commit(x => { (x.images ||= []).push({ at: r2(t), dur: 3, file: url }); }, { note: 'image added' })) select({ kind: 'image', i: ep.images.length - 1 });
  };
  imagePicker.click();
}

// ───────── apply an edit: change `ep`, re-stage, save. A mistake shows the message and keeps the last good staging.
async function commit(change, { record = true, note = '' } = {}) {
  const before = JSON.stringify(ep), shotsBefore = (ep.shots || []).map(x => JSON.stringify(x));
  if (change) { change(ep); (ep.shots || []).forEach((x, i) => { if (JSON.stringify(x) !== shotsBefore[i]) x.edited = true; }); }   // a shot changed or added here is the owner's: stage scripts keep it
  try { await engine.update(ep); $('error').textContent = ''; }
  catch (e) { $('error').textContent = String(e.message || e); draw(); return false; }   // the edit stays in the panel so it can be fixed
  if (record && before !== JSON.stringify(ep)) { history.push(good); if (history.length > 200) history.shift(); }
  good = JSON.stringify(ep); if (change || !record) checks = null;
  clearTimeout(saveTimer); $('saved').textContent = 'saving…';
  saveTimer = setTimeout(() => save(note), 350);
  draw(); return true;
}
let saving = Promise.resolve();
const save = note => (saveTimer = null, saving = (async () => { const r = await fetch('/api/episodes/' + id, { method: 'POST', body: format(ep) }); $('saved').textContent = r.ok ? `${note ? note + ' · ' : ''}saved to episodes/${id}/episode.json` : 'SAVE FAILED: ' + await r.text(); })());
const flushSave = async () => { if (saveTimer) { clearTimeout(saveTimer); save(''); } await saving; };   // before leaving the page
// open the editor again with these URL params changed (the engine's picture size is fixed when it is made)
async function reopen(params) { setPlaying(false); await flushSave(); const q = new URLSearchParams(location.search); for (const [k, v] of Object.entries(params)) v == null ? q.delete(k) : q.set(k, v); location.search = q; }
async function undo() { if (!history.length) return; ep = JSON.parse(history.pop()); sel = null; await commit(null, { record: false }); panel(); }

// ───────── time helpers
const D = () => engine.duration, pct = time => (time / D() * 100) + '%';
const wordAt = time => wordIn(engine.words, time), phraseAt = time => phraseIn(engine.words, time);

// ───────── picture + timeline
function show(time) {
  t = Math.max(0, Math.min(D() - 1e-3, time)); engine.render(t);
  $('head').style.left = pct(t); if (playing) { const T = $('timeline'), x = $('tl').offsetWidth * t / D(); if (x < T.scrollLeft || x > T.scrollLeft + T.clientWidth - 40) T.scrollLeft = x - 60; } $('time').textContent = `${t.toFixed(2)} / ${D().toFixed(2)} s`;
  for (const b of $('shots').children) b.classList.toggle('now', t >= +b.dataset.t0 && t < +b.dataset.t1);
  camTool?.sync();   // the camera tool follows the playhead
  [...$('words').children].forEach((w, i) => w.classList.toggle('now', t >= engine.words[i].s && t < (engine.words[i + 1]?.s ?? D())));
}
function drag(e, onMove, onEnd) {   // pointer drag along the timeline → time
  e.stopPropagation(); e.preventDefault(); setPlaying(false);
  const box = $('tl').getBoundingClientRect(), at = ev => Math.max(0, Math.min(D(), (ev.clientX - box.left) / box.width * D()));
  let moved = false; const x0 = e.clientX;
  const move = ev => { if (Math.abs(ev.clientX - x0) > 3) moved = true; if (moved) onMove(at(ev)); };
  const up = ev => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); onEnd(moved, at(ev)); };
  addEventListener('pointermove', move); addEventListener('pointerup', up);
}
function draw() {
  $('title').textContent = ep.title || id;
  const pace = pacing(engine);
  $('sub').textContent = `${engine.shots.length} shots · median ${pace.median.toFixed(2)} s (references ${pace.target}) · ${pace.cutsPerMin.toFixed(0)} cuts/min (references ${pace.targetCuts.toFixed(0)}) · ${D().toFixed(1)} s · silent draft at ${ep.timing?.wpm ?? 200} wpm`;
  $('shots').replaceChildren(...engine.shots.map((s, n) => {
    const b = el('div', { className: 'shot' + (sel?.kind === 'shot' && sel.i === s.index ? ' sel' : ''), textContent: `${n + 1} · ${s.subject} · ${s.move ?? 'push'}`, title: `shot ${n + 1}: ${s.t0.toFixed(2)}–${s.t1.toFixed(2)} s` });
    Object.assign(b.dataset, { t0: s.t0, t1: s.t1 }); b.style.left = pct(s.t0); b.style.width = pct(s.t1 - s.t0);
    b.onpointerdown = e => { const box = $('tl').getBoundingClientRect(), g0 = (e.clientX - box.left) / box.width * D(), mid = n > 0 && n < engine.shots.length - 1;   // a middle shot slides; the first and last scrub
      drag(e, time => { if (!mid) return show(time); const d = slideBy(n, time - g0); b.style.left = pct(s.t0 + d); b.title = `move by ${d >= 0 ? '+' : ''}${d.toFixed(2)} s`; },
        (moved, time) => { if (!moved) { select({ kind: 'shot', i: s.index }); show(Math.max(s.t0, Math.min(s.t1 - 0.01, time))); } else if (mid) slideShot(n, slideBy(n, time - g0)); }); };
    if (n > 0) { const h = el('b', { title: 'drag to move this cut' }); h.onpointerdown = e => drag(e, time => { b.style.left = pct(engine.words[wordAt(time)].s); }, (moved, time) => moved && commit(x => { x.shots[s.index].at = phraseAt(time); })); b.append(h); }
    return b;
  }));
  // scenes (2026-12-18): one block per run of shots on the same set, above the shots; click one to jump to it
  const scenes = []; for (const s of engine.shots) { const k = s.set?.key ?? '', c = scenes.at(-1); if (c?.k === k) { c.t1 = s.t1; c.n++; } else scenes.push({ k, dir: s.set?.dir, t0: s.t0, t1: s.t1, n: 1 }); }
  $('scenes').replaceChildren(...scenes.map(c => { const b = el('div', { className: 'scene', textContent: `${c.k} · ${c.n} shot${c.n > 1 ? 's' : ''}`, title: `scene "${c.k}"${c.dir ? ' (' + c.dir + ')' : ''}: ${c.t0.toFixed(2)}–${c.t1.toFixed(2)} s, ${c.n} shots · click to jump here` });
    b.style.left = pct(c.t0); b.style.width = pct(c.t1 - c.t0); b.onpointerdown = e => drag(e, show, (moved, time) => { if (!moved) show(c.t0); }); return b; }));
  // tracks (2026-12-18, owner: "the timeline is a mess"): Cast, Props and Audio are groups. Folded (▸) a group is one row holding
  // all its items; open (▾) Cast and Props get a row per character or prop, and Audio a sound-effects row plus its music and
  // ambience clips packed into the fewest lanes where none overlap. Open/folded is kept in this browser, not in the episode.
  const rows = [], row = (label, cls = '') => { const r = el('div', { className: 'row ' + cls }, el('i', { textContent: label })); rows.push(r); return r; };
  const isOpen = (g, n) => OPEN[g] ?? n <= 3;   // small groups start open
  const group = (g, label, n) => { const open = isOpen(g, n), i = row(`${open ? '▾' : '▸'} ${label} (${n})`, 'thin').firstChild;   // the header row, then (folded) one row with everything
    i.className = 'g'; i.title = open ? 'fold into one row' : 'open: a row for each'; i.onpointerdown = e => { e.stopPropagation(); OPEN[g] = !open; localStorage.setItem(OPEN_KEY, JSON.stringify(OPEN)); draw(); }; return open ? null : row('', 'grp'); };
  const retime = (d, onEnd) => e => drag(e, time => { d.style.left = pct(engine.words[wordAt(time)].s); }, onEnd);
  const castKey = k => { const d = el('div', { className: 'key' + (sel?.kind === 'key' && sel.i === k.index ? ' sel' : ''), title: `${k.who}: ` + [k.pose, k.face, k.to && 'walk', k.place && 'appear'].filter(Boolean).join(' · ') + ` @ ${k.t.toFixed(2)} s` });
    d.style.left = pct(k.t); d.onpointerdown = retime(d, (moved, time) => moved ? commit(x => { x.keys[k.index].at = phraseAt(time); }) : (select({ kind: 'key', i: k.index }), show(k.t + 0.3))); return d; };
  const diamond = k => { const d = el('div', { className: 'key prop' + (sel?.kind === 'key' && sel.i === k.index ? ' sel' : ''), title: `${k.prop}: ` + [k.hold && 'held by ' + k.hold, k.hold === null && 'put down', k.place && 'placed', k.visible === false && 'hidden'].filter(Boolean).join(' · ') + ` @ ${k.t.toFixed(2)} s` });
    d.style.left = pct(k.t); d.onpointerdown = retime(d, (moved, time) => moved ? commit(x => { x.keys[k.index].at = phraseAt(time); }) : (select({ kind: 'key', i: k.index }), show(k.t + 0.3))); return d; };
  { const roles = Object.keys(ep.cast), keys = engine.keys.filter(k => !k.prop), h = group('cast', 'Cast', roles.length);
    if (isOpen('cast', roles.length)) for (const role of roles) row(role).append(...keys.filter(k => k.who === role).map(castKey)); else h.append(...keys.map(castKey)); }
  { const names = Object.keys(ep.props || {}), keys = engine.keys.filter(k => k.prop);
    if (names.length) { const h = group('props', 'Props', names.length); if (isOpen('props', names.length)) for (const name of names) row(name).append(...keys.filter(k => k.prop === name).map(diamond)); else h.append(...keys.map(diamond)); } }
  if (engine.graphics.length) row('graphics').append(...engine.graphics.map(g => {
    const end = Math.min(D(), g.t1 ?? (GRAPHICS[g.type] === 'held' ? D() : g.t0 + (g.dur ?? 1.5)));
    const b = el('div', { className: 'gfx' + (sel?.kind === 'graphic' && sel.i === g.index ? ' sel' : ''), textContent: `${g.type}${g.text ? ' · ' + g.text : ''}`, title: `${g.type} ${g.t0.toFixed(2)}–${end.toFixed(2)} s` });
    b.style.left = pct(g.t0); b.style.width = pct(end - g.t0); b.style.marginLeft = '0';
    b.onpointerdown = retime(b, (moved, time) => moved ? commit(x => { x.graphics[g.index].at = phraseAt(time); }) : (select({ kind: 'graphic', i: g.index }), show(g.t0 + 0.4)));
    return b; }));
  { const r = row('images', 'imgrow');   // images (2026-12-17): their own row, like sounds
    for (const m of engine.images) {
      const name = m.file.split('/').pop(), b = el('div', { className: 'imgclip' + (sel?.kind === 'image' && sel.i === m.index ? ' sel' : ''), title: `${name} · ${m.t0.toFixed(2)}–${m.t1.toFixed(2)} s · drag to move, drag the right edge to change its length` });
      b.style.left = pct(m.t0); b.style.width = pct(Math.max(0.05, Math.min(D(), m.t1) - m.t0)); b.style.backgroundImage = `url("${m.file}")`;
      const end = el('b', { title: 'drag to change how long it shows' }); b.append(el('span', { textContent: '▣ ' + name }), end);
      b.onpointerdown = e => { const box = $('tl').getBoundingClientRect(), g0 = (e.clientX - box.left) / box.width * D();
        drag(e, time => { b.style.left = pct(Math.max(0, m.t0 + time - g0)); }, (moved, time) => moved ? commit(x => { x.images[m.index].at = r2(Math.max(0, m.t0 + time - g0)); }) : (select({ kind: 'image', i: m.index }), show(Math.max(m.t0, Math.min(m.t1 - 0.01, time))))); };
      end.onpointerdown = e => drag(e, time => { b.style.width = pct(Math.max(0.1, time - m.t0)); }, (moved, time) => moved && commit(x => { const q = x.images[m.index]; q.dur = r2(Math.max(0.1, time - m.t0)); delete q.until; }));
      r.append(b);
    }
    if (!engine.images.length) { const add = el('div', { className: 'imgclip empty', textContent: '+ add image', title: 'Upload a jpg, png or webp; it shows full-frame from the playhead for 3 s' }); add.onpointerdown = e => { e.stopPropagation(); uploadImage(); }; r.append(add); } }
  { const beds = musicBeds(ep, D()), n = beds.length + engine.sounds.length, open = isOpen('audio', n), h = group('audio', 'Audio', n);
    const sfx = s => { const d = el('div', { className: 'key snd' + (sel?.kind === 'sound' && sel.i === s.index ? ' sel' : ''), title: `${s.sfx} ${s.db ?? -6} dB @ ${s.t.toFixed(2)} s` }); d.style.left = pct(s.t);
      d.onpointerdown = retime(d, (moved, time) => moved ? commit(x => { x.sounds[s.index].at = phraseAt(time); }) : (select({ kind: 'sound', i: s.index }), show(s.t))); return d; };
    const clip = (bed, bi, wave) => {   // one music / ambience clip; the waveform is drawn only when the group is open
      const name = bed.file.split('/').pop(), b = el('div', { className: 'mus' + (wave ? '' : ' thin') + (sel?.kind === 'music' && (sel.i ?? 0) === bi ? ' sel' : ''), title: `${name} · starts ${bed.at.toFixed(2)} s · ${bed.db} dB · drag to move, click to edit` });
      const cv = el('canvas'); b.append(cv, el('span', { textContent: '♪ ' + name }));
      const place = len => { const end = bed.loop || len == null ? bed.end : Math.min(bed.end, bed.at + len - bed.offset); b.style.left = pct(bed.at); b.style.width = pct(Math.max(0.3, end - bed.at)); return end; };
      place(null);
      if (wave) waveOf(musicUrl(bed.file)).then(w => { if (w && !clipLen.has(musicUrl(bed.file))) { clipLen.set(musicUrl(bed.file), w.duration); clearTimeout(clipLen.redraw); clipLen.redraw = setTimeout(draw, 50); } if (!w || !b.isConnected) return; const end = place(w.duration); requestAnimationFrame(() => {
        const W = Math.max(2, Math.min(8000, b.clientWidth)), H = b.clientHeight; cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.fillStyle = bed.loop ? '#9fe0bd' : '#c9b6ff';
        const span = Math.max(0.01, w.duration - bed.offset), level = Math.min(1, 10 ** (bed.db / 20) * 4);
        for (let x = 0; x < W; x++) { const ft = bed.at + x / W * (end - bed.at), into = ft - bed.at, fileT = bed.offset + (bed.loop ? into % span : into);
          const env = Math.max(0, Math.min(1, bed.fadeIn > 0 ? into / bed.fadeIn : 1, bed.fadeOut > 0 ? (end - ft) / bed.fadeOut : 1));
          const p = w.peaks[Math.min(w.peaks.length - 1, Math.floor(fileT / w.duration * w.peaks.length))] * env * level, hh = Math.max(1, p * H * 0.9); g.fillRect(x, (H - hh) / 2, 1, hh); } }); });
      b.onpointerdown = e => { const box = $('tl').getBoundingClientRect(), t0 = (e.clientX - box.left) / box.width * D(), at0 = bed.at;
        drag(e, time => { b.style.left = pct(Math.max(0, at0 + time - t0)); }, (moved, time) => moved ? commit(x => setBed(x, bi, { at: r2(Math.max(0, at0 + time - t0)) })) : (select({ kind: 'music', i: bi }), show(Math.max(bed.at, t)))); };
      return b; };
    if (!open) { h.classList.add('musicrow'); h.append(...beds.map((b, bi) => clip(b, bi, false)), ...engine.sounds.map(sfx)); }
    else {
      if (engine.sounds.length) row('sound effects').append(...engine.sounds.map(sfx));
      const lanes = [];   // greedy: each clip goes in the first lane that is free by its start
      for (const [b, bi] of beds.map((b, bi) => [b, bi]).sort((a, b) => a[0].at - b[0].at)) { let L = lanes.find(l => l.end <= b.at + 1e-3); if (!L) lanes.push(L = { end: 0, r: row(lanes.length ? '' : 'music', 'musicrow') }); const len = clipLen.get(musicUrl(b.file)); L.end = b.loop || len == null ? b.end : Math.min(b.end, b.at + len - b.offset); L.r.append(clip(b, bi, true)); }
      const add = el('div', { className: 'mus empty', textContent: '+ add audio file', title: 'Upload one or more audio files; each becomes its own clip at the playhead' });
      add.onpointerdown = e => { e.stopPropagation(); uploadAudio(); }; row(beds.length ? '' : 'music', 'musicrow').append(add); } }
  $('tracks').replaceChildren(...rows);
  $('words').replaceChildren(...engine.words.map((w, i) => { const d = el('div', { className: 'word', textContent: w.w }); d.style.left = pct(w.s); d.style.width = pct((engine.words[i + 1]?.s ?? D()) - w.s); return d; }));
  $('undo').disabled = !history.length; $('del').disabled = !sel;
  show(t);
}
$('words').onpointerdown = e => drag(e, show, (moved, time) => show(time));
// zoom: the strip gets wider than its box and scrolls; the time under the pointer (or the playhead) stays where it is
// whole-shot move (2026-12-18, owner: "yes, build it"): drag a middle shot's body. Its start snaps to a word; the shot keeps its
// length, so the shot before grows or shrinks by the same amount and the one after gives or takes it (each keeps ≥ 0.2 s).
// Everything that starts inside the shot moves with it: actions, prop actions, sound effects, graphics (and their "until"),
// images, and music / ambience clips that lie wholly inside it. A phrase time keeps its word and gets an offset ("phrase+0.4"),
// so a later voice still reflows it; seconds stay seconds. Light cues ("lights") are not moved.
const MIN_SHOT = 0.2;
function slideBy(n, want) {   // the snapped, clamped move in seconds for shot n (index into engine.shots)
  const S = engine.shots, s = S[n], lo = Math.min(0, S[n - 1].t0 + MIN_SHOT - s.t0), hi = Math.max(0, S[n + 1].t1 - MIN_SHOT - s.t1);
  const d = Math.max(lo, Math.min(hi, want)), snapped = engine.words.length ? engine.words[wordAt(s.t0 + d)].s - s.t0 : d;
  return snapped >= lo - 1e-6 && snapped <= hi + 1e-6 ? snapped : d;
}
function shiftAt(at, d) {   // "phrase", "phrase+0.3" or seconds, moved d seconds later
  if (typeof at === 'number') return Math.round(Math.max(0, at + d) * 1000) / 1000;
  const m = /^(.*\S)\s*([+-]\d*\.?\d+)$/.exec(at), base = m ? m[1] : at, off = Math.round(((m ? +m[2] : 0) + d) * 1000) / 1000;
  return Math.abs(off) < 0.0005 ? base : `${base}${off > 0 ? '+' : ''}${off}`;
}
async function slideShot(n, d) {
  if (Math.abs(d) < 0.005) return draw();
  const s = engine.shots[n], next = engine.shots[n + 1], inside = time => time >= s.t0 - 1e-3 && time < s.t1 - 1e-3, within = time => time <= s.t1 + 1e-3;
  const near = (a, b) => Math.abs(a - b) < 1e-3, snap = JSON.stringify(ep), raw = bedsOf(ep);
  const ks = engine.keys.filter(k => inside(k.t) || near(k.t, s.t1)), ss = engine.sounds.filter(x => inside(x.t) || near(x.t, s.t1));
  const gs = engine.graphics.filter(g => inside(g.t0)), ms = engine.images.filter(m => inside(m.t0));
  const bs = musicBeds(ep, D()).map((b, i) => [b, i]).filter(([b, i]) => raw[i] && inside(b.at) && (raw[i].end === undefined || raw[i].end <= s.t1 + 1e-3));
  let a0, a1;   // the two cuts' new times: anything sitting exactly on a cut takes the cut's own time, so it stays in its shot
  const move = (t, at) => near(t, s.t0) ? a0 : near(t, s.t1) ? a1 : shiftAt(at, d);
  const ok = await commit(x => {
    const ph = phraseAt(s.t0 + d), onWord = engine.words.some(w => near(w.s, s.t0 + d));
    a0 = onWord && typeof ph === 'string' ? ph : shiftAt(x.shots[s.index].at, d); a1 = shiftAt(x.shots[next.index].at, d);
    x.shots[s.index].at = a0; x.shots[next.index].at = a1;
    for (const k of ks) x.keys[k.index].at = move(k.t, x.keys[k.index].at);
    for (const q of ss) x.sounds[q.index].at = move(q.t, x.sounds[q.index].at);
    for (const g of gs) { const G = x.graphics[g.index]; G.at = move(g.t0, G.at); if (G.until !== undefined && g.t1 != null && within(g.t1)) G.until = near(g.t1, s.t1) ? a1 : shiftAt(G.until, d); }
    for (const m of ms) { const M = x.images[m.index]; M.at = move(m.t0, M.at); if (M.until !== undefined && within(m.t1)) M.until = near(m.t1, s.t1) ? a1 : shiftAt(M.until, d); }
    if (bs.length) { const list = bedsOf(x); for (const [, i] of bs) { list[i].at = r2(list[i].at + d); if (list[i].end !== undefined) list[i].end = r2(list[i].end + d); } writeBeds(x, list); }
  }, { note: `shot ${n + 1} moved ${d >= 0 ? '+' : ''}${d.toFixed(2)} s with ${ks.length} actions, ${ss.length + bs.length} sounds, ${gs.length + ms.length} graphics/images` });
  if (ok) select({ kind: 'shot', i: s.index });
  else { const err = $('error').textContent; ep = JSON.parse(snap); await engine.update(ep); draw(); $('error').textContent = `shot not moved: ${err}`; }   // all or nothing
}
function zoomTo(z, clientX) { const T = $('timeline'), tl = $('tl'), box = tl.getBoundingClientRect(), x = clientX ?? box.left + box.width * t / D(), u = (x - box.left) / box.width;
  z = Math.max(1, Math.min(40, z)); $('zoom').value = z; tl.style.width = z * 100 + '%'; T.scrollLeft = u * tl.offsetWidth - (x - T.getBoundingClientRect().left); }
$('zoom').oninput = e => zoomTo(+e.target.value);
$('timeline').addEventListener('wheel', e => { if (!e.metaKey && !e.ctrlKey) return; e.preventDefault(); zoomTo(+$('zoom').value * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX); }, { passive: false });
$('timeline').onpointerdown = e => { if (e.target === $('timeline') || e.target === $('tl') || e.target.classList.contains('row')) drag(e, show, (moved, time) => show(time)); };

// ───────── inspector
const field = (label, input) => el('label', {}, el('span', { textContent: label }), input);
const select_ = (value, options, onChange) => { const s = el('select'); for (const o of options) { const [v, text] = Array.isArray(o) ? o : [o, o]; s.append(el('option', { value: v, textContent: text, selected: v === value })); } s.onchange = () => onChange(s.value); return s; };
const text = (value, onChange) => { const i = el('input', { type: 'text', value: value ?? '' }); i.onchange = () => onChange(i.value.trim()); return i; };
const num = (value, onChange, step = 0.05) => { const i = el('input', { type: 'number', step, value: value ?? '' }); i.onchange = () => onChange(i.value === '' ? undefined : +i.value); return i; };
const set = (obj, k, v) => { if (v === undefined || v === '' || v === null) delete obj[k]; else obj[k] = v; };
const when = v => /^-?\d+(\.\d+)?$/.test(v) ? +v : v.toLowerCase();   // "2.5" → seconds, anything else → a phrase
function position(label, obj, k, setKey, onDone) {   // a mark name, or x y z, or "click the picture"
  const marks = Object.keys(engine.sets[setKey]?.marks || {}), v = obj[k], isMark = typeof v === 'string';
  const rows = [field(label, select_(isMark ? v : '', [['', 'x, y, z…'], ...marks], m => commit(x => { onDone(x)[k] = m || [0, 0, 0]; }).then(panel)))];
  if (!isMark) rows.push(field('', el('span', { style: 'display:flex;gap:4px;flex:1' }, ...[0, 1, 2].map(a => num((v || [0, 0, 0])[a], n => commit(x => { const p = [...(onDone(x)[k] || [0, 0, 0])]; p[a] = n ?? 0; onDone(x)[k] = p; }), 0.1)))),
    field('', el('button', { textContent: 'Click the picture to choose', onclick: () => { picking = { setKey, done: p => commit(x => { onDone(x)[k] = p; }).then(panel) }; $('view').classList.add('picking'); } })));
  return rows;
}
function panel() {
  const P = $('panel'); P.replaceChildren();
  const sets = Object.keys(engine.sets), roles = Object.keys(ep.cast);
  if (sel?.kind === 'shot' && ep.shots[sel.i]) {
    const s = ep.shots[sel.i], S = x => x.shots[sel.i], setKey = s.set ?? sets[0], cams = Object.keys(engine.sets[setKey]?.cameras || {});
    if (s.walk) {
      P.append(el('h3',{textContent:s.purpose}),
        field('Starts at',num(s.at,v=>commit(x=>{S(x).at=v;}),.01)));
      for (const [key,label] of Object.entries({
        offset:'Source time (s)',speed:'Playback speed',limp:'Limp strength',
        x:'Camera X (m)',y:'Camera Y (m)',z:'Camera Z (m)',
        pan:'Pan (rad)',tilt:'Tilt (rad)',lens:'FOV adjustment (°)'
      })) {
        P.append(field(label,num(s.walk[key],v=>commit(x=>{S(x).walk[key]=v ?? s.walk[key];}),.01)));
      }
      P.append(field('Visor overlay',select_(String(s.walk.visor),[['true','On'],['false','Off']],
        v=>commit(x=>{S(x).walk.visor=v==='true';}))));
      return;
    }
    const view = s.camera ? 'camera' : s.point ? 'point' : 'on';
    P.append(el('h3', { textContent: `Shot ${engine.shots.findIndex(x => x.index === sel.i) + 1}` }),
      field('Starts at', text(s.at, v => commit(x => { S(x).at = when(v); }))), el('div', { className: 'hint', textContent: 'a phrase from the script, or seconds' }),
      field('Set', select_(setKey, sets, v => commit(x => { S(x).set = v; delete S(x).camera; }).then(panel))),
      field('Camera', select_(view, [['on', 'follows a character'], ['camera', 'a saved set camera'], ['point', 'looks at a spot']], v => commit(x => { const q = S(x); delete q.on; delete q.camera; delete q.point; if (v === 'on') q.on = roles[0]; if (v === 'camera') q.camera = cams[0]; if (v === 'point') q.point = [0, 1, 0]; }).then(panel))));
    if (s.dissolve !== undefined) {
      P.append(field('Dissolve (s)', num(s.dissolve, v => commit(x => {
        S(x).dissolve = Math.max(0, v ?? 0);
      }), .05)));
    }
    if (s.cinematic?.snowGlow) {
      for (const [key, label] of [['power', 'Light on Liam'], ['petals', 'Rose glow']]) {
        P.append(field(label, num(s.cinematic.snowGlow[key], v => commit(x => {
          S(x).cinematic.snowGlow[key] = Math.max(0, v ?? 0);
        }), .05)));
      }
    }
    if (view === 'on') P.append(field('Character or prop', select_(s.on, [...roles, ...Object.keys(ep.props || {})], v => commit(x => { S(x).on = v; }))));
    if (view === 'camera') P.append(field('Saved camera', select_(s.camera, cams, v => commit(x => { S(x).camera = v; }))));
    if (view === 'point') P.append(...position('Looks at', s, 'point', setKey, S));
    if (view !== 'camera') P.append(
      field('Distance (m)', num(s.dist ?? 12, v => commit(x => set(S(x), 'dist', v)), 0.1)),
      field('Turn', num(s.yaw ?? 0, v => commit(x => set(S(x), 'yaw', v)))), field('Tilt', num(s.pitch ?? 0.08, v => commit(x => set(S(x), 'pitch', v)), 0.02)),
      field('Aim up/down', num(s.off?.[1] ?? 0, v => commit(x => { const o = [...(S(x).off || [0, 0, 0])]; o[1] = v ?? 0; S(x).off = o; }))),
      field('Aim sideways', num(s.off?.[0] ?? 0, v => commit(x => { const o = [...(S(x).off || [0, 0, 0])]; o[0] = v ?? 0; S(x).off = o; }))));
    P.append(field('Lens (fov°)', num(s.fov ?? 40, v => commit(x => set(S(x), 'fov', v)), 1)));
    if (s.edited) P.append(el('div', { className: 'hint', textContent: 'placed with the camera tool (kept when the episode is restaged)' }));
    P.append(field('Move', select_(s.move ?? 'push', MOVES, v => commit(x => { S(x).move = v; }))),
      field('Move strength', num(s.K ?? 4, v => commit(x => set(S(x), 'K', v)), 0.5)),
      field('Cut effect', select_(s.cut ?? '', [['', 'none'], ...CUTS], v => commit(x => set(S(x), 'cut', v)))),
      field('Lighting', select_(s.light ?? '', [['', 'the set’s own'], ...lightingPresets], v => commit(x => set(S(x), 'light', v)))));
  } else if (sel?.kind === 'key' && ep.keys?.[sel.i]?.prop) {
    const k = ep.keys[sel.i], K = x => x.keys[sel.i], setKey = k.set ?? engine.shotAt((engine.keys.find(x => x.index === sel.i)?.t ?? 0) + 1e-3).set.key;
    const state = k.hold ? 'hold' : k.place ? 'place' : k.visible === false ? 'hide' : 'show';
    P.append(el('h3', { textContent: 'Prop action' }),
      field('Starts at', text(k.at, v => commit(x => { K(x).at = when(v); }))), el('div', { className: 'hint', textContent: 'a phrase from the script, or seconds' }),
      field('Prop', select_(k.prop, Object.keys(ep.props || {}), v => commit(x => { K(x).prop = v; }))),
      field('It is', select_(state, [['hold', 'held by a character'], ['place', 'put somewhere'], ['hide', 'hidden'], ['show', 'shown again']], v => commit(x => { const q = K(x); delete q.hold; delete q.hand; delete q.place; delete q.visible; if (v === 'hold') q.hold = roles[0]; if (v === 'place') q.place = [0, 0, 0]; if (v === 'hide') q.visible = false; if (v === 'show') q.visible = true; }).then(panel))));
    if (state === 'hold') P.append(field('Held by', select_(k.hold, roles, v => commit(x => { K(x).hold = v; }))), field('In', select_(k.hand ?? 'right', [['right', 'right hand'], ['left', 'left hand'], ['head', 'on the head']], v => commit(x => { K(x).hand = v; }))));
    if (state === 'place') P.append(...position('Put at', k, 'place', setKey, K));
  } else if (sel?.kind === 'sound' && ep.sounds?.[sel.i]) {
    const s = ep.sounds[sel.i], S = x => x.sounds[sel.i];
    P.append(el('h3', { textContent: 'Sound effect' }),
      field('Starts at', text(s.at, v => commit(x => { S(x).at = when(v); }))), el('div', { className: 'hint', textContent: 'a phrase from the script, or seconds' }),
      field('Sound', select_(s.sfx, SFX, v => { audio.preview(v); commit(x => { S(x).sfx = v; }); })),
      field('Volume (dB)', num(s.db ?? -6, v => commit(x => set(S(x), 'db', v)), 1)),
      field('', el('button', { textContent: 'Hear it', onclick: () => audio.preview(s.sfx) })));
  } else if (sel?.kind === 'image' && ep.images?.[sel.i]) {   // images (2026-12-17)
    const m = ep.images[sel.i], M = x => x.images[sel.i], live = engine.images.find(x => x.index === sel.i);
    P.append(el('h3', { textContent: 'Image' }),
      field('Starts at', text(m.at, v => commit(x => { M(x).at = when(v); }))), el('div', { className: 'hint', textContent: 'a phrase from the script, or seconds (or drag it on the timeline)' }),
      field('Lasts (s)', num(live ? r2(live.t1 - live.t0) : m.dur ?? 3, v => commit(x => { M(x).dur = Math.max(0.1, v ?? 3); delete M(x).until; }), 0.1)),
      field('Image', select_(m.file, [...new Set([...mediaFiles, m.file])].map(f => [f, f.split('/').pop()]), v => commit(x => { M(x).file = v; }).then(panel))),
      field('', el('button', { textContent: 'Replace with a file…', onclick: () => uploadImage(sel.i) })),
      el('div', { className: 'hint', textContent: `jpg, png or webp, saved in episodes/${id}/media. Laid full-frame over the film, cropped to fill 9:16 or 16:9; the shots underneath carry on, and captions and graphics draw over it.` }),
      field('', el('button', { textContent: 'Remove this image', onclick: () => $('del').click() })));
  } else if (sel?.kind === 'graphic' && ep.graphics?.[sel.i]) {
    const g = ep.graphics[sel.i], G = x => x.graphics[sel.i], kind = GRAPHICS[g.type];
    P.append(el('h3', { textContent: 'Graphic' }),
      field('Type', select_(g.type, Object.keys(GRAPHICS).filter(t => !['page', 'note', 'photo', 'peephole'].includes(t) || t === g.type), v => commit(x => { G(x).type = v; if (GRAPHICS[v] !== 'timed' && !G(x).over) G(x).over = roles[0]; }).then(panel))),
      field('Starts at', text(g.at, v => commit(x => { G(x).at = when(v); }))),
      field(kind === 'pop' ? 'Lasts (s)' : 'Until', kind === 'pop' ? num(g.dur ?? 1.5, v => commit(x => set(G(x), 'dur', v)), 0.1) : text(g.until, v => commit(x => set(G(x), 'until', v === '' ? undefined : when(v))))),
      el('div', { className: 'hint', textContent: kind === 'held' ? 'empty = stays to the end' : kind === 'pop' ? '' : 'a phrase or seconds; empty = 1.5 s' }));
    if (kind !== 'timed') P.append(field('Over', select_(g.over, roles, v => commit(x => { G(x).over = v; }))));
    if (g.type === 'mascot') P.append(field('Kind', text(g.kind ?? 'sun', v => commit(x => set(G(x), 'kind', v)))));
    else if (!['photo', 'peephole'].includes(g.type)) P.append(field('Text', text(g.text, v => commit(x => { G(x).text = v; }))));
    P.append(field('Colour', text(g.color, v => commit(x => set(G(x), 'color', v)))), el('div', { className: 'hint', textContent: 'gold, white, red, green or a #hex; empty = default' }));
  } else if (sel?.kind === 'key' && ep.keys?.[sel.i]) {
    const k = ep.keys[sel.i], K = x => x.keys[sel.i], setKey = k.set ?? engine.shotAt((engine.keys.find(x => x.index === sel.i)?.t ?? 0) + 1e-3).set.key;
    const travel = k.to ? 'to' : k.place ? 'place' : '';
    P.append(el('h3', { textContent: 'Action' }),
      field('Starts at', text(k.at, v => commit(x => { K(x).at = when(v); }))), el('div', { className: 'hint', textContent: 'a phrase from the script, or seconds' }),
      field('Character', select_(k.who, roles, v => commit(x => { K(x).who = v; }))),
      field('Pose', select_(k.pose ?? '', [['', '(no change)'], ...POSE_NAMES], v => commit(x => set(K(x), 'pose', v)))),
      field('Face', select_(k.face ?? '', [['', '(no change)'], ...FACE_NAMES], v => commit(x => set(K(x), 'face', v)))),
      field('Moves', select_(travel, [['', 'stays put'], ['to', 'walks to'], ['place', 'appears at']], v => commit(x => { const q = K(x), p = q.to ?? q.place ?? [0, 0, 0]; delete q.to; delete q.place; if (v) q[v] = p; }).then(panel))));
    if (travel) P.append(...position(travel === 'to' ? 'Walks to' : 'Appears at', k, travel, setKey, K));
    P.append(field('Facing', num(k.ry, v => commit(x => set(K(x), 'ry', v)), 0.1)), el('div', { className: 'hint', textContent: 'radians; empty = faces where they walk' }));
  } else if (sel?.kind === 'music') {
    const beds = musicBeds(ep, D()), i = Math.max(0, Math.min(sel.i ?? 0, beds.length - 1)), bed = beds[i], raw = rawBeds(ep);
    const check = (value, onChange) => { const c = el('input', { type: 'checkbox', checked: !!value }); c.style.flex = 'none'; c.onchange = () => onChange(c.checked); return c; };
    if (bed) {
      const B = patch => commit(x => setBed(x, i, patch)).then(() => { panel(); draw(); }), files = [...new Set(['background_loop', ...musicFiles, bed.file])];
      P.append(el('h3', { textContent: i ? `Audio ${i + 1}` : 'Music' }),
        field('File', select_(bed.file, files.map(f => [f, f.split('/').pop()]), v => B({ file: v }))),
        field('', el('button', { textContent: 'Replace with a file…', onclick: () => uploadAudio(i) })),
        field('Starts at (s)', num(bed.at, v => B({ at: Math.max(0, v ?? 0) }), 0.1)), el('div', { className: 'hint', textContent: 'where in the film it begins (or drag it on the timeline)' }),
        field('Trim start (s)', num(bed.offset, v => B({ offset: Math.max(0, v ?? 0) }), 0.1)), el('div', { className: 'hint', textContent: 'skip this much of the file\'s beginning' }),
        field('Volume (dB)', num(bed.db, v => B({ db: v ?? -18 }), 1)), el('div', { className: 'hint', textContent: 'the voice plays at about -3 dB; -18 sits under it' }),
        field('Fade in (s)', num(bed.fadeIn, v => B({ fadeIn: Math.max(0, v ?? 0) }), 0.1)),
        field('Fade out (s)', num(bed.fadeOut, v => B({ fadeOut: Math.max(0, v ?? 0) }), 0.1)),
        field('Ends at (s)', num(raw?.[i]?.end, v => B({ end: v === undefined ? undefined : Math.max(0, v) }), 0.1)), el('div', { className: 'hint', textContent: 'empty = the end of the film' }),
        field('Loop', check(bed.loop, v => B({ loop: v }))),
        field('', el('button', { textContent: 'Play from the playhead', onclick: () => setPlaying(true) })),
        field('', el('button', { textContent: 'Remove this audio', onclick: () => $('del').click() })));
      // crossfade: this clip fades in while the audio playing before it fades out and ends (over this clip's fade-in, or 2 s)
      const prevOf = list => list.map((b, j) => [b, j]).filter(([b, j]) => j !== i && b.at <= list[i].at).sort((a, b) => b[0].at - a[0].at)[0];
      if (prevOf(beds)) P.append(field('', el('button', { textContent: `Crossfade from “${prevOf(beds)[0].file.split('/').pop()}”`, title: 'This clip fades in while the one before fades out and stops (over this clip\'s fade-in, or 2 s)',
        onclick: () => commit(x => { const list = bedsOf(x), me = list[i], p = prevOf(list); if (!p) return; const d = me.fadeIn > 0 ? me.fadeIn : 2; me.fadeIn = d; list[p[1]].end = r2(me.at + d); list[p[1]].fadeOut = d; writeBeds(x, list); }, { note: 'crossfade set' }).then(() => { panel(); draw(); }) })),
        el('div', { className: 'hint', textContent: 'set this clip’s Fade in first to choose how long the crossfade lasts' }));
    } else P.append(el('h3', { textContent: 'Audio' }), el('div', { className: 'hint', textContent: 'no music or audio clips yet' }));
    if (musicFiles.length) P.append(field('Add clip', select_('', [['', 'from your uploads…'], ...musicFiles.map(f => [f, f.split('/').pop()])], v => v && commit(x => writeBeds(x, [...bedsOf(x), { file: v, at: r2(t), offset: 0, db: -12, fadeIn: 0, fadeOut: 0, loop: false }]), { note: 'audio clip added' }).then(ok => ok && select({ kind: 'music', i: musicBeds(ep, D()).length - 1 })))),
      el('div', { className: 'hint', textContent: 'a file you already uploaded, as a new clip at the playhead' }));
    P.append(field('', el('button', { textContent: '+ Add another audio file…', onclick: () => uploadAudio() })),
      el('div', { className: 'hint', textContent: `mp3, wav, m4a, ogg, aac or flac (several at once is fine); each becomes its own clip at the playhead; saved in episodes/${id}/music` }));
  } else P.append(el('h3', { textContent: 'Nothing selected' }), el('div', { className: 'hint', textContent: 'Click a shot or a green diamond to edit it. Drag a shot’s left edge or a diamond to retime it.' }));
  const script = el('textarea', { value: ep.script || '' }); script.onchange = () => commit(x => { x.script = script.value.trim(); });
  if (checks) P.append(el('h3', { textContent: `Shot check: ${checks.filter(c => c.level === 'problem').length} problems, ${checks.filter(c => c.level === 'note').length} notes` }),
    ...(checks.length ? checks.map(c => el('div', { className: 'check ' + c.level, textContent: `Shot ${c.shot}: ${c.text}`, onclick: () => { select({ kind: 'shot', i: c.index }); show(c.t); } })) : [el('div', { className: 'hint', textContent: 'nothing found' })]));
  P.append(el('h3', { textContent: 'Script' }), script, field('Words / min', num(ep.timing?.wpm ?? 200, v => commit(x => { x.timing = { ...(x.timing || { mode: 'draft' }), wpm: v || 200 }; }), 5)),
    field('Title', text(ep.title, v => commit(x => { x.title = v; }))),
    field('Music', el('button', { textContent: 'Edit background music…', onclick: () => select({ kind: 'music', i: 0 }) })));
}
function select(s) { sel = s; panel(); draw(); }

// ───────── toolbar
function setPlaying(on) { playing = on; $('play').textContent = on ? 'Pause' : 'Play'; if (on) { last = performance.now(); requestAnimationFrame(tick); if (!muted) audio.play(engine, t); } else audio.stop(); }
const tick = now => { if (!playing) return; t += (now - last) / 1000; last = now; if (t >= D()) { show(0); if (!muted) audio.play(engine, 0); } else show(t); requestAnimationFrame(tick); };
$('play').onclick = () => setPlaying(!playing);
$('undo').onclick = undo;
$('check').onclick = () => { setPlaying(false); checks = engine.check(); show(t); panel(); };
$('style').onclick = async () => { const { episode, report } = applyReferenceStyle(ep, engine); if (await commit(x => { x.shots = episode.shots; }, { note: `reference style: ${report.before} → ${report.after} shots (${report.split} split, ${report.moved} moves set), Undo reverts it` })) { sel = null; panel(); } };
$('addShot').onclick = async () => { const cur = engine.shotAt(t), src = ep.shots[cur.index], at = phraseAt(t); if (t - cur.t0 < 0.15) return;
  if (await commit(x => { x.shots.push({ ...src, at }); })) select({ kind: 'shot', i: ep.shots.length - 1 }); };
$('addImage').onclick = () => { setPlaying(false); uploadImage(); };
$('addKey').onclick = async () => { const who = (sel?.kind === 'key' && ep.keys[sel.i]?.who) || engine.shotAt(t).subject; const role = ep.cast[who] ? who : Object.keys(ep.cast)[0];
  if (await commit(x => { (x.keys ||= []).push({ at: phraseAt(t), who: role, pose: 'wave' }); })) select({ kind: 'key', i: ep.keys.length - 1 }); };
$('mute').onclick = () => { muted = !muted; $('mute').textContent = muted ? 'Sound off' : 'Sound on'; if (muted) audio.stop(); else if (playing) audio.play(engine, t); };
$('addSound').onclick = async () => { if (await commit(x => { (x.sounds ||= []).push({ at: phraseAt(t), sfx: 'pop', db: -6 }); })) { select({ kind: 'sound', i: ep.sounds.length - 1 }); audio.preview('pop'); } };
$('addGraphic').onclick = async () => { const who = engine.shotAt(t).subject, role = ep.cast[who] ? who : Object.keys(ep.cast)[0];
  if (await commit(x => { (x.graphics ||= []).push({ at: phraseAt(t), type: 'number', over: role, text: '1' }); })) select({ kind: 'graphic', i: ep.graphics.length - 1 }); };
$('del').onclick = async () => { if (!sel) return; const s = sel; if (s.kind === 'music') { sel = null; await commit(x => { const list = bedsOf(x); list.splice(s.i ?? 0, 1); writeBeds(x, list); }); panel(); return; } if (s.kind === 'shot' && ep.shots.length < 2) return; sel = null; await commit(x => { ({ shot: x.shots, key: x.keys, graphic: x.graphics, sound: x.sounds, image: x.images })[s.kind].splice(s.i, 1); }); panel(); };
// copy / paste (2026-12-17): a sound effect, an audio clip or an image; Paste puts the copy at the playhead (⌘C / ⌘V)
let clipboard = null;   // { kind, item }
const COPYABLE = { sound: 'sound effect', music: 'audio clip', image: 'image' };
function copySel() {
  if (!COPYABLE[sel?.kind]) { $('saved').textContent = 'select a sound effect, an audio clip or an image to copy'; return; }
  const i = sel.i ?? 0, item = sel.kind === 'sound' ? { ...ep.sounds[i] } : sel.kind === 'music' ? { ...bedsOf(ep)[i] } : { ...ep.images[i] };
  if (sel.kind === 'image') { const m = engine.images.find(x => x.index === i); item.dur = r2(m.t1 - m.t0); delete item.until; }   // keep its length
  if (sel.kind === 'music' && item.end !== undefined) { item.len = item.end - item.at; delete item.end; }   // keep its length, not its end time
  clipboard = { kind: sel.kind, item }; $('paste').disabled = false;
  $('saved').textContent = `copied ${COPYABLE[sel.kind]}: paste puts it at the playhead (⌘V)`;
}
async function paste() {
  if (!clipboard) return; setPlaying(false);
  const { kind, item } = clipboard, at = r2(t), note = `pasted ${COPYABLE[kind]} at ${at.toFixed(2)} s`;
  if (kind === 'sound' && await commit(x => { (x.sounds ||= []).push({ ...item, at }); }, { note })) select({ kind, i: ep.sounds.length - 1 });
  if (kind === 'image' && await commit(x => { (x.images ||= []).push({ ...item, at }); }, { note })) select({ kind, i: ep.images.length - 1 });
  if (kind === 'music') { const { len, ...bed } = item; if (len !== undefined) bed.end = r2(at + len);
    if (await commit(x => writeBeds(x, [...bedsOf(x), { ...bed, at }]), { note })) select({ kind, i: musicBeds(ep, D()).length - 1 }); }
}
$('copy').onclick = copySel; $('paste').onclick = paste;
addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
  if ((e.metaKey || e.ctrlKey) && (e.code === 'KeyC' || e.key?.toLowerCase() === 'c')) { e.preventDefault(); copySel(); return; }
  if ((e.metaKey || e.ctrlKey) && (e.code === 'KeyV' || e.key?.toLowerCase() === 'v')) { e.preventDefault(); paste(); return; }
  if (e.code === 'Space') { e.preventDefault(); setPlaying(!playing); }
  if (e.code === 'ArrowRight') show(t + 1 / 30); if (e.code === 'ArrowLeft') show(t - 1 / 30);
  if ((e.metaKey || e.ctrlKey) && e.code === 'KeyZ') { e.preventDefault(); undo(); }
  if (e.code === 'Backspace' || e.code === 'Delete') $('del').click();
  if (e.code === 'Escape') { picking = null; $('view').classList.remove('picking'); }
  if (e.code === 'KeyC' && !e.metaKey && !e.ctrlKey) $('camtool').click();
});
engine.canvas.onclick = e => {   // choosing a position in the picture
  if (!picking) return; const r = engine.canvas.getBoundingClientRect(), hit = engine.pick((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  if (!hit) return; const p = picking; picking = null; $('view').classList.remove('picking');
  p.done([r2(hit[0] - engine.sets[p.setKey].x), r2(hit[1]), r2(hit[2])]);
};
const episodes = await (await fetch('/api/episodes')).json();
$('episode').append(...episodes.map(e => el('option', { value: e, textContent: e, selected: e === id }))); $('episode').onchange = async () => { await flushSave(); location.search = '?ep=' + $('episode').value + (land ? '&ratio=16:9' : ''); };
// portrait / landscape preview (2026-12-17): the same as ?ratio=16:9 (skill/notes/landscape.md). Preview only: nothing is saved.
$('ratio').textContent = land ? 'Portrait 9:16' : 'Landscape 16:9';
$('ratio').title = land ? 'Preview the portrait master (9:16, captions)' : 'Preview the landscape film (16:9, no captions, cinematic look); the episode file is not changed';
$('ratio').onclick = () => reopen({ ratio: land ? null : '16:9' });

await Promise.all([loadMusicFiles(), loadMediaFiles()]);
try { await engine.update(ep); } catch (e) { $('error').textContent = String(e.message || e); window.ERROR = String(e.stack || e); throw e; }
// cast gizmo (2026-12-18): the camera tool can hold a character. A move or turn at the playhead is written into the key that
// put them where they stand (its walk "to", else its "place"; and its "ry": a walk that faces its path gets a new turn key instead), or into their cast start spot ("at", "ry") when no key
// has moved them yet, so the keys before and after keep working. A mark name becomes x, y, z. Mid-walk, the walk's end moves.
const r3 = n => Math.round(n * 1000) / 1000;
function castGov(role) {   // the keys that set where the character stands and which way they face at the playhead
  const mine = engine.keys.filter(k => k.who === role && !k.prop && k.t <= t + 1e-3);
  return { pos: mine.filter(k => k.place || k.to).at(-1), ry: mine.filter(k => k.place || k.to || k.ry !== undefined).at(-1), ride: engine.actors[role]?.T.ride?.at(t) };
}
function castInfo(role) {
  const g = castGov(role), n = k => `action ${k.index + 1} at ${k.t.toFixed(2)} s`;
  if (g.ride) return `rides ${g.ride.on}: move what they ride instead`;
  const walking = g.pos?.to && t < g.pos.t + (g.pos.dur ?? 1e9) && engine.actors[role]?.T.walk.some(w => t >= w.t0 && t < w.t1);
  return `a move edits ${g.pos ? n(g.pos) + (g.pos.to ? (walking ? ' (mid-walk: moves where the walk ends)' : ' (where they walk to)') : ' (where they appear)') : 'their start spot'}, a turn ${g.ry ? (g.ry.ry === undefined ? 'adds a turn here (the walk keeps facing its path)' : n(g.ry)) : 'their start facing'}`;
}
async function castSave(role, d, dry) {
  const g = castGov(role); if (g.ride) { $('saved').textContent = `${role} rides ${g.ride.on}: not moved`; return; }
  const c = engine.cast[role], local = (v, setKey) => typeof v === 'string' ? engine.sets[setKey].marks[v].p : v ?? [0, 0, 0];
  const add = (v, setKey) => local(v, setKey).map((n, a) => r3(n + d[a])), moved = Math.hypot(...d) > 1e-4, turned = Math.abs(dry) > 1e-4;
  const ry = r3((g.ry?.ry ?? engine.actors[role].T.ry.at(t)) + dry), autoFace = g.ry && g.ry.ry === undefined;   // a walk with no ry faces its path: keep that, turn with a new key here
  await commit(x => {
    if (moved) { if (g.pos) { const q = x.keys[g.pos.index], f = q.to ? 'to' : 'place'; q[f] = add(q[f], q.set ?? engine.shotAt(g.pos.t + 1e-3).set.key); }
      else x.cast[role].at = add(c.at, c.set ?? Object.keys(engine.sets)[0]); }
    if (turned) { if (autoFace) (x.keys ||= []).push({ at: r2(t), who: role, ry }); else if (g.ry) x.keys[g.ry.index].ry = ry; else x.cast[role].ry = ry; }
  }, { note: `${role} ${[moved && 'moved', turned && 'turned'].filter(Boolean).join(' and ')}` });
}
// camera tool: saves the pose into the shot at the playhead as a fixed camera, marked edited
camTool = createCameraTool({ engine, view: $('view'), time: () => t, setX: () => engine.shotAt(t).set?.x ?? 0, shotIndex: () => engine.shotAt(t)?.index ?? -1,
  seek: time => { setPlaying(false); show(time); camTool?.sync(); },
  save: (i, f) => commit(x => { const q = x.shots[i]; if (f.path) { q.cinematic = { ...q.cinematic, ownCamera: { ...q.cinematic.ownCamera, ...f.path } }; q.edited = true; return; } for (const k of ['on', 'camera', 'off', 'offAbs', 'worldYaw', 'eyeHeight', 'frame', 'roll']) delete q[k]; Object.assign(q, f); if (f.roll === undefined) delete q.roll; q.edited = true; }, { note: 'camera placed' }),
  castSave, castInfo,
  onChange: () => { if (sel?.kind === 'shot' || sel?.kind === 'key') panel(); } });
$('camtool').onclick = () => { setPlaying(false); $('camtool').classList.toggle('on', camTool.toggle()); };
panel(); draw();
// the contract the headless render and still checks drive, plus hooks for tests
Object.assign(window, { engine, check: () => engine.check(), render: time => engine.render(time), still: time => { setPlaying(false); show(time); }, editor: { commit, select, undo, audio, get episode() { return ep; }, get camTool() { return camTool; } }, READY: true });
Object.defineProperty(window, 'DUR', { get: D });
