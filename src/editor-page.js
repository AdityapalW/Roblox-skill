// Editor: the stage page plus editing. The episode file (episodes/<id>/episode.json) is the only source of truth:
// every change is applied to the episode object, re-staged in the engine, and saved back to the file.
//   /?ep=<id>   Click a shot or an action (green diamond) to edit it in the panel. Drag a shot's left edge or a
//   diamond to retime it: it snaps to a word, and the time is stored as that phrase. ⌘Z undoes. Space plays.
import { createEngine, MOVES, CUTS, GRAPHICS } from '../engine/index.js';
import { FACE_NAMES, POSE_NAMES } from '../engine/actor.js';
import { lightingPresets } from '../engine/studio/project';
import { createAudio, SFX, MUSIC } from '../engine/audio.js';
import { applyReferenceStyle, pacing, phraseAt as phraseIn, wordAt as wordIn } from '../engine/style.js';

const $ = id => document.getElementById(id), id = new URLSearchParams(location.search).get('ep') || 'look-test';
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const r2 = n => Math.round(n * 100) / 100;

// episode.json layout: one shot / action / cast member per line, so the file stays readable and diffs stay small
const spaced = v => JSON.stringify(v).replace(/("(?:[^"\\]|\\.)*")|([,:])/g, (m, str, p) => str ? str : p + ' ');
const format = ep => '{\n' + Object.entries(ep).map(([k, v]) => {
  const kids = Array.isArray(v) ? v.map(spaced) : v && typeof v === 'object' && Object.values(v).every(x => x && typeof x === 'object' && !Array.isArray(x)) && Object.keys(v).length > 1 ? Object.entries(v).map(([n, x]) => `${JSON.stringify(n)}: ${spaced(x)}`) : null;
  return `  ${JSON.stringify(k)}: ` + (kids ? (Array.isArray(v) ? '[' : '{') + '\n    ' + kids.join(',\n    ') + '\n  ' + (Array.isArray(v) ? ']' : '}') : spaced(v));
}).join(',\n') + '\n}\n';

const engine = await createEngine(540, 960); $('view').append(engine.canvas);
let ep = await (await fetch(`/episodes/${id}/episode.json`, { cache: 'no-store' })).json();
let checks = null;   // last shot-check result (null = not run since the last edit)
let t = 0, playing = false, last = 0, sel = null, picking = null, saveTimer, good = JSON.stringify(ep);   // sel: { kind: 'shot' | 'key', i }
const history = [], audio = createAudio(); let muted = false;

// ───────── apply an edit: change `ep`, re-stage, save. A mistake shows the message and keeps the last good staging.
async function commit(change, { record = true, note = '' } = {}) {
  const before = JSON.stringify(ep);
  if (change) change(ep);
  try { await engine.update(ep); $('error').textContent = ''; }
  catch (e) { $('error').textContent = String(e.message || e); draw(); return false; }   // the edit stays in the panel so it can be fixed
  if (record && before !== JSON.stringify(ep)) { history.push(good); if (history.length > 200) history.shift(); }
  good = JSON.stringify(ep); if (change || !record) checks = null;
  clearTimeout(saveTimer); $('saved').textContent = 'saving…';
  saveTimer = setTimeout(async () => { const r = await fetch('/api/episodes/' + id, { method: 'POST', body: format(ep) }); $('saved').textContent = r.ok ? `${note ? note + ' · ' : ''}saved to episodes/${id}/episode.json` : 'SAVE FAILED: ' + await r.text(); }, 350);
  draw(); return true;
}
async function undo() { if (!history.length) return; ep = JSON.parse(history.pop()); sel = null; await commit(null, { record: false }); panel(); }

// ───────── time helpers
const D = () => engine.duration, pct = time => (time / D() * 100) + '%';
const wordAt = time => wordIn(engine.words, time), phraseAt = time => phraseIn(engine.words, time);

// ───────── picture + timeline
function show(time) {
  t = Math.max(0, Math.min(D() - 1e-3, time)); engine.render(t);
  $('head').style.left = pct(t); if (playing) { const T = $('timeline'), x = $('tl').offsetWidth * t / D(); if (x < T.scrollLeft || x > T.scrollLeft + T.clientWidth - 40) T.scrollLeft = x - 60; } $('time').textContent = `${t.toFixed(2)} / ${D().toFixed(2)} s`;
  for (const b of $('shots').children) b.classList.toggle('now', t >= +b.dataset.t0 && t < +b.dataset.t1);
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
    b.onpointerdown = e => drag(e, show, (moved, time) => { if (!moved) { select({ kind: 'shot', i: s.index }); show(Math.max(s.t0, Math.min(s.t1 - 0.01, time))); } });
    if (n > 0) { const h = el('b', { title: 'drag to move this cut' }); h.onpointerdown = e => drag(e, time => { b.style.left = pct(engine.words[wordAt(time)].s); }, (moved, time) => moved && commit(x => { x.shots[s.index].at = phraseAt(time); })); b.append(h); }
    return b;
  }));
  $('tracks').replaceChildren(...Object.keys(ep.cast).map(role => el('div', { className: 'row' }, el('i', { textContent: role }), ...engine.keys.filter(k => k.who === role).map(k => {
    const d = el('div', { className: 'key' + (sel?.kind === 'key' && sel.i === k.index ? ' sel' : ''), title: [k.pose, k.face, k.to && 'walk', k.place && 'appear'].filter(Boolean).join(' · ') + ` @ ${k.t.toFixed(2)} s` });
    d.style.left = pct(k.t);
    d.onpointerdown = e => drag(e, time => { d.style.left = pct(engine.words[wordAt(time)].s); }, (moved, time) => moved ? commit(x => { x.keys[k.index].at = phraseAt(time); }) : (select({ kind: 'key', i: k.index }), show(k.t + 0.3)));
    return d;
  }))));
  const diamond = k => { const d = el('div', { className: 'key prop' + (sel?.kind === 'key' && sel.i === k.index ? ' sel' : ''), title: [k.hold && 'held by ' + k.hold, k.hold === null && 'put down', k.place && 'placed', k.visible === false && 'hidden'].filter(Boolean).join(' · ') + ` @ ${k.t.toFixed(2)} s` });
    d.style.left = pct(k.t); d.onpointerdown = e => drag(e, time => { d.style.left = pct(engine.words[wordAt(time)].s); }, (moved, time) => moved ? commit(x => { x.keys[k.index].at = phraseAt(time); }) : (select({ kind: 'key', i: k.index }), show(k.t + 0.3))); return d; };
  $('tracks').append(...Object.keys(ep.props || {}).map(name => el('div', { className: 'row' }, el('i', { textContent: name }), ...engine.keys.filter(k => k.prop === name).map(diamond))));
  if (engine.graphics.length) $('tracks').append(el('div', { className: 'row' }, el('i', { textContent: 'graphics' }), ...engine.graphics.map(g => {
    const end = Math.min(D(), g.t1 ?? (GRAPHICS[g.type] === 'held' ? D() : g.t0 + (g.dur ?? 1.5)));
    const b = el('div', { className: 'gfx' + (sel?.kind === 'graphic' && sel.i === g.index ? ' sel' : ''), textContent: `${g.type}${g.text ? ' · ' + g.text : ''}`, title: `${g.type} ${g.t0.toFixed(2)}–${end.toFixed(2)} s` });
    b.style.left = pct(g.t0); b.style.width = pct(end - g.t0); b.style.marginLeft = '0';
    b.onpointerdown = e => drag(e, time => { b.style.left = pct(engine.words[wordAt(time)].s); }, (moved, time) => moved ? commit(x => { x.graphics[g.index].at = phraseAt(time); }) : (select({ kind: 'graphic', i: g.index }), show(g.t0 + 0.4)));
    return b; })));
  if (engine.sounds.length) $('tracks').append(el('div', { className: 'row' }, el('i', { textContent: 'sounds' }), ...engine.sounds.map(s => {
    const d = el('div', { className: 'key snd' + (sel?.kind === 'sound' && sel.i === s.index ? ' sel' : ''), title: `${s.sfx} ${s.db ?? -6} dB @ ${s.t.toFixed(2)} s` }); d.style.left = pct(s.t);
    d.onpointerdown = e => drag(e, time => { d.style.left = pct(engine.words[wordAt(time)].s); }, (moved, time) => moved ? commit(x => { x.sounds[s.index].at = phraseAt(time); }) : (select({ kind: 'sound', i: s.index }), show(s.t)));
    return d; })));
  $('words').replaceChildren(...engine.words.map((w, i) => { const d = el('div', { className: 'word', textContent: w.w }); d.style.left = pct(w.s); d.style.width = pct((engine.words[i + 1]?.s ?? D()) - w.s); return d; }));
  $('undo').disabled = !history.length; $('del').disabled = !sel;
  show(t);
}
$('words').onpointerdown = e => drag(e, show, (moved, time) => show(time));
// zoom: the strip gets wider than its box and scrolls; the time under the pointer (or the playhead) stays where it is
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
    const view = s.camera ? 'camera' : s.point ? 'point' : 'on';
    P.append(el('h3', { textContent: `Shot ${engine.shots.findIndex(x => x.index === sel.i) + 1}` }),
      field('Starts at', text(s.at, v => commit(x => { S(x).at = when(v); }))), el('div', { className: 'hint', textContent: 'a phrase from the script, or seconds' }),
      field('Set', select_(setKey, sets, v => commit(x => { S(x).set = v; delete S(x).camera; }).then(panel))),
      field('Camera', select_(view, [['on', 'follows a character'], ['camera', 'a saved set camera'], ['point', 'looks at a spot']], v => commit(x => { const q = S(x); delete q.on; delete q.camera; delete q.point; if (v === 'on') q.on = roles[0]; if (v === 'camera') q.camera = cams[0]; if (v === 'point') q.point = [0, 1, 0]; }).then(panel))));
    if (view === 'on') P.append(field('Character or prop', select_(s.on, [...roles, ...Object.keys(ep.props || {})], v => commit(x => { S(x).on = v; }))));
    if (view === 'camera') P.append(field('Saved camera', select_(s.camera, cams, v => commit(x => { S(x).camera = v; }))));
    if (view === 'point') P.append(...position('Looks at', s, 'point', setKey, S));
    if (view !== 'camera') P.append(
      field('Distance (m)', num(s.dist ?? 12, v => commit(x => set(S(x), 'dist', v)), 0.1)),
      field('Turn', num(s.yaw ?? 0, v => commit(x => set(S(x), 'yaw', v)))), field('Tilt', num(s.pitch ?? 0.08, v => commit(x => set(S(x), 'pitch', v)), 0.02)),
      field('Aim up/down', num(s.off?.[1] ?? 0, v => commit(x => { const o = [...(S(x).off || [0, 0, 0])]; o[1] = v ?? 0; S(x).off = o; }))),
      field('Aim sideways', num(s.off?.[0] ?? 0, v => commit(x => { const o = [...(S(x).off || [0, 0, 0])]; o[0] = v ?? 0; S(x).off = o; }))));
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
  } else P.append(el('h3', { textContent: 'Nothing selected' }), el('div', { className: 'hint', textContent: 'Click a shot or a green diamond to edit it. Drag a shot’s left edge or a diamond to retime it.' }));
  const script = el('textarea', { value: ep.script || '' }); script.onchange = () => commit(x => { x.script = script.value.trim(); });
  if (checks) P.append(el('h3', { textContent: `Shot check: ${checks.filter(c => c.level === 'problem').length} problems, ${checks.filter(c => c.level === 'note').length} notes` }),
    ...(checks.length ? checks.map(c => el('div', { className: 'check ' + c.level, textContent: `Shot ${c.shot}: ${c.text}`, onclick: () => { select({ kind: 'shot', i: c.index }); show(c.t); } })) : [el('div', { className: 'hint', textContent: 'nothing found' })]));
  P.append(el('h3', { textContent: 'Script' }), script, field('Words / min', num(ep.timing?.wpm ?? 200, v => commit(x => { x.timing = { ...(x.timing || { mode: 'draft' }), wpm: v || 200 }; }), 5)),
    field('Title', text(ep.title, v => commit(x => { x.title = v; }))),
    field('Music', select_(ep.sound?.music === null ? '' : ep.sound?.music ?? MUSIC[0], [...MUSIC, ['', 'none']], v => commit(x => { x.sound = { ...(x.sound || {}), music: v || null }; }))));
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
$('addKey').onclick = async () => { const who = (sel?.kind === 'key' && ep.keys[sel.i]?.who) || engine.shotAt(t).subject; const role = ep.cast[who] ? who : Object.keys(ep.cast)[0];
  if (await commit(x => { (x.keys ||= []).push({ at: phraseAt(t), who: role, pose: 'wave' }); })) select({ kind: 'key', i: ep.keys.length - 1 }); };
$('mute').onclick = () => { muted = !muted; $('mute').textContent = muted ? 'Sound off' : 'Sound on'; if (muted) audio.stop(); else if (playing) audio.play(engine, t); };
$('addSound').onclick = async () => { if (await commit(x => { (x.sounds ||= []).push({ at: phraseAt(t), sfx: 'pop', db: -6 }); })) { select({ kind: 'sound', i: ep.sounds.length - 1 }); audio.preview('pop'); } };
$('addGraphic').onclick = async () => { const who = engine.shotAt(t).subject, role = ep.cast[who] ? who : Object.keys(ep.cast)[0];
  if (await commit(x => { (x.graphics ||= []).push({ at: phraseAt(t), type: 'number', over: role, text: '1' }); })) select({ kind: 'graphic', i: ep.graphics.length - 1 }); };
$('del').onclick = async () => { if (!sel) return; const s = sel; if (s.kind === 'shot' && ep.shots.length < 2) return; sel = null; await commit(x => { ({ shot: x.shots, key: x.keys, graphic: x.graphics, sound: x.sounds })[s.kind].splice(s.i, 1); }); panel(); };
addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
  if (e.code === 'Space') { e.preventDefault(); setPlaying(!playing); }
  if (e.code === 'ArrowRight') show(t + 1 / 30); if (e.code === 'ArrowLeft') show(t - 1 / 30);
  if ((e.metaKey || e.ctrlKey) && e.code === 'KeyZ') { e.preventDefault(); undo(); }
  if (e.code === 'Backspace' || e.code === 'Delete') $('del').click();
  if (e.code === 'Escape') { picking = null; $('view').classList.remove('picking'); }
});
engine.canvas.onclick = e => {   // choosing a position in the picture
  if (!picking) return; const r = engine.canvas.getBoundingClientRect(), hit = engine.pick((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  if (!hit) return; const p = picking; picking = null; $('view').classList.remove('picking');
  p.done([r2(hit[0] - engine.sets[p.setKey].x), r2(hit[1]), r2(hit[2])]);
};
const episodes = await (await fetch('/api/episodes')).json();
$('episode').append(...episodes.map(e => el('option', { value: e, textContent: e, selected: e === id }))); $('episode').onchange = () => { location.search = '?ep=' + $('episode').value; };

try { await engine.update(ep); } catch (e) { $('error').textContent = String(e.message || e); window.ERROR = String(e.stack || e); throw e; }
panel(); draw();
// the contract the headless render and still checks drive, plus hooks for tests
Object.assign(window, { engine, check: () => engine.check(), render: time => engine.render(time), still: time => { setPlaying(false); show(time); }, editor: { commit, select, undo, audio, get episode() { return ep; } }, READY: true });
Object.defineProperty(window, 'DUR', { get: D });
