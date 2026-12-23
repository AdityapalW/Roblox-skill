// Camera tool (2026-12-14, ep7, owner: "make it like Blender"): a large landscape viewport with the shot's camera as an object you
// can grab; the shot itself shows as a small picture in the corner. Toggle with the Camera button or C.
//   Viewport  drag to orbit, right-drag (or Shift-drag) to pan, scroll to zoom. F frames the camera, 0 looks through it.
//   Blender   G: move with the mouse (free, in the view plane). R: turn with the mouse (around the view).
//             While moving or turning press X, Y or Z to lock to that world axis, press it again for the camera's own axis,
//             a third time to free it. Click or Enter confirms, Esc or right-click cancels. Y is up here (Blender's Z).
//   Gizmo     or drag the arrows (one axis), the squares (two axes) or the centre (free); W / E switch the gizmo to move / turn.
//             L: gizmo axes of the camera or of the world. Hold Shift to snap (0.1 m, 15°).
// Letting go (or confirming) saves the shot at the playhead as a fixed camera: point, dist, yaw, pitch, roll, fov and
// "edited": true. Stage scripts keep shots marked edited when they regenerate the episode.
// Cast (2026-12-18, owner: "the cast editable like the camera, with a gizmo"): "Gizmo on" in the bar, or a click on a character
// in the viewport, puts the same gizmo (and G / R) on that character. They move on all three axes and turn about Y only (the
// engine keeps people upright). Letting go hands the change (metres, radians) to castSave; the editor writes it into the key
// that put them where they stand at the playhead, or their start spot. Click the camera (or "the camera") to go back.
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

const r3 = n => Math.round(n * 1000) / 1000;
const AXES = { X: new T.Vector3(1, 0, 0), Y: new T.Vector3(0, 1, 0), Z: new T.Vector3(0, 0, 1) }, COLOR = { X: '#ff5a5a', Y: '#6fdc6f', Z: '#5a9cff' };

export function createCameraTool({ engine, view, time, setX, shotIndex, save, onChange, seek, castSave, castInfo }) {
  // its own renderer, so the viewport can be any size (the engine's renderer stays 9:16 for the film)
  const renderer = new T.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(1.5, devicePixelRatio));
  const canvas = renderer.domElement; canvas.className = 'director'; canvas.tabIndex = 0;
  const eye = new T.PerspectiveCamera(50, 16 / 9, 0.05, 2000);
  const orbit = new OrbitControls(eye, canvas);
  const proxy = new T.Group(); proxy.name = 'camera-tool';
  const mat = new T.MeshBasicMaterial({ color: '#ffb347', depthTest: false, transparent: true, opacity: 0.95 });
  const body = new T.Mesh(new T.BoxGeometry(0.42, 0.3, 0.55), mat); body.position.z = 0.3;
  const lens = new T.Mesh(new T.CylinderGeometry(0.16, 0.11, 0.2, 20), mat); lens.rotation.x = Math.PI / 2; lens.position.z = -0.08;
  const lensCam = new T.PerspectiveCamera(40, 9 / 16, 0.1, 3.0);
  proxy.add(body, lens, lensCam);
  const frustum = new T.CameraHelper(lensCam);
  const gizmo = new TransformControls(eye, canvas); gizmo.setSize(1.1); gizmo.attach(proxy);
  const gizmoHelper = gizmo.getHelper();
  const guide = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), new T.LineBasicMaterial({ color: '#ffffff', depthTest: false })); guide.visible = false; guide.frustumCulled = false;
  // the character the gizmo holds: a marker ring at their feet; the actor itself is nudged in draw() while you drag
  const castProxy = new T.Group(); castProxy.name = 'cast-tool';
  const ring = new T.Mesh(new T.RingGeometry(0.42, 0.52, 40), new T.MeshBasicMaterial({ color: '#5ad1ff', depthTest: false, transparent: true, opacity: 0.9, side: T.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02;
  const nose = new T.Mesh(new T.ConeGeometry(0.09, 0.25, 12), ring.material); nose.rotation.x = Math.PI / 2; nose.position.set(0, 0.02, 0.62);   // points the way they face (+z)
  castProxy.add(ring, nose);
  const extras = [proxy, frustum, gizmoHelper, guide, castProxy];
  let on = false, dragging = false, home = null, idx = -1, modal = null, mouse = [0, 0];
  let target = null, castHome = null, nudge = null;   // target: the role the gizmo holds (null = the camera)
  const obj = () => target ? castProxy : proxy, yawOf = q => new T.Euler().setFromQuaternion(q, 'YXZ').y;

  // ───── the bar over the viewport
  const bar = Object.assign(document.createElement('div'), { className: 'camtool-bar' });
  const btn = (text, title, fn) => { const b = Object.assign(document.createElement('button'), { textContent: text, title }); b.onclick = () => { fn(); canvas.focus(); }; bar.append(b); return b; };
  const whoL = Object.assign(document.createElement('label'), { title: 'What the gizmo moves: the shot camera, or a character (or click one in the viewport)' });
  const whoSel = document.createElement('select'); whoSel.style.cssText = 'flex:none;width:auto;padding:1px 4px'; whoL.append('Gizmo on ', whoSel); bar.append(whoL);
  whoSel.onchange = () => { setTarget(whoSel.value); canvas.focus(); };
  btn('Move (G)', 'G: move with the mouse, then X / Y / Z to lock an axis; or drag the gizmo arrows', () => startModal('move'));
  btn('Turn (R)', 'R: turn with the mouse, then X / Y / Z to turn about an axis; or drag the gizmo rings', () => startModal('rotate'));
  const gizB = btn('Gizmo: move (W/E)', 'What the gizmo does when you drag it: move (W) or turn (E)', () => gizmoMode(gizmo.mode === 'translate' ? 'rotate' : 'translate'));
  const axisB = btn('Axes: all', 'The gizmo\'s axes (X / Y / Z keys lock one; again for all)', () => gizmoAxis(null));
  const spaceB = btn('Camera axes (L)', 'Gizmo axes of the camera or of the world', () => space());
  btn('Frame (F)', 'Bring the camera into view', () => frame());
  btn('Through (0)', 'Look through the camera', () => through());
  btn('Reset (Esc)', 'Put the camera back where the shot has it', () => reset());
  // path shots (cinematic.ownCamera {from, to, ...}, 2026-12-17 ep9-recut hook B): the camera glides from a start frame to an
  // end frame. Frame either end here; what you place in the first half of the shot saves as the start, in the second as the end.
  const pathShot = () => { const s = engine.shotAt(time()); return s?.cinematic?.ownCamera?.from ? s : null; };
  const pathEnd = () => { const s = pathShot(); return s && (time() - s.t0 < ((s.t1 ?? s.t0 + 5) - s.t0) / 2 ? 'start' : 'end'); };
  const startB = btn('Edit start', 'This shot glides between two frames: jump to its start frame and place the camera there', () => { const s = pathShot(); if (s) seek?.(s.t0 + 0.02); });
  const endB = btn('Edit end', 'This shot glides between two frames: jump to its end frame and place the camera there', () => { const s = pathShot(); if (s) seek?.((s.t1 ?? s.t0 + 5) - 0.02); });
  const lensL = Object.assign(document.createElement('label'), { title: 'Field of view in degrees (smaller = longer lens)' });
  const fovIn = Object.assign(document.createElement('input'), { type: 'number', step: 1, min: 10, max: 110 });
  lensL.append('Lens° ', fovIn); bar.append(lensL);
  fovIn.onchange = () => { lensCam.fov = Math.max(10, Math.min(110, +fovIn.value || 40)); lensCam.updateProjectionMatrix(); preview(); commit(); };
  const status = Object.assign(document.createElement('div'), { className: 'camtool-status' });

  function gizmoMode(m) { gizmo.setMode(m); gizB.textContent = m === 'translate' ? 'Gizmo: move (W/E)' : 'Gizmo: turn (W/E)'; if (target) gizmoAxis(null); }
  function gizmoAxis(a) {   // the gizmo's handles: one axis, or all
    gizmo.showX = gizmo.showY = gizmo.showZ = !a; if (a) gizmo['show' + a] = true;
    if (target && gizmo.mode === 'rotate') { gizmo.showX = gizmo.showZ = false; gizmo.showY = true; }   // people turn about Y only
    axisB.textContent = a ? `Axes: ${a} only` : 'Axes: all'; axisB.classList.toggle('on', !!a);
  }
  function space(s) { gizmo.setSpace(s ?? (gizmo.space === 'local' ? 'world' : 'local')); spaceB.textContent = gizmo.space === 'local' ? 'Camera axes (L)' : 'World axes (L)'; }

  // ───── the film camera at the playhead (no override)
  function filmPose() { engine.cameraOverride = null; const f = engine.stage.getCamera(0, 9 / 16); engine.render(time()); return { pos: f.position.clone(), quat: f.quaternion.clone(), fov: f.fov }; }
  function place(p) { proxy.position.copy(p.pos); proxy.quaternion.copy(p.quat); lensCam.fov = p.fov; lensCam.updateProjectionMatrix(); fovIn.value = Math.round(p.fov); }
  function frame() {
    const o = obj(), back = new T.Vector3(0, 0, 1).applyQuaternion(o.quaternion).setY(0).normalize(), aim = o.position.clone().add(new T.Vector3(0, target ? 1 : 0, 0));
    eye.position.copy(aim).addScaledVector(back, 4.5).add(new T.Vector3(0, 1.8, 0)).addScaledVector(new T.Vector3(-back.z, 0, back.x), 1.5);
    orbit.target.copy(aim); orbit.update(); draw();
  }
  function placeCast() {   // the ring at the held character as they stand at the playhead
    const a = target && engine.actors[target]; if (!a) return;
    a.root.updateMatrixWorld(true); a.root.getWorldPosition(castProxy.position); castProxy.rotation.set(0, yawOf(a.root.getWorldQuaternion(new T.Quaternion())), 0);
    castHome = { pos: castProxy.position.clone(), ry: castProxy.rotation.y }; nudge = null;
  }
  function setTarget(role) {
    if (modal) cancelModal(); target = role && engine.actors[role] ? role : null; whoSel.value = target ?? ''; lensL.style.display = target ? 'none' : '';
    gizmo.attach(obj()); gizmoMode(gizmo.mode); engine.cameraOverride = null; nudge = null; filmPose(); placeCast(); frame();
  }
  function through() { if (target) return; const fwd = new T.Vector3(0, 0, -1).applyQuaternion(proxy.quaternion); eye.position.copy(proxy.position).addScaledVector(fwd, -0.05); orbit.target.copy(proxy.position).addScaledVector(fwd, 3); orbit.update(); draw(); }
  function reset() { if (modal) return cancelModal(); if (target) { placeCast(); return draw(); } if (home) place(home); engine.cameraOverride = null; draw(); }
  function preview() { if (target) { nudge = { d: castProxy.position.clone().sub(castHome.pos), ry: T.MathUtils.euclideanModulo(yawOf(castProxy.quaternion) - castHome.ry + Math.PI, Math.PI * 2) - Math.PI }; return draw(); } engine.cameraOverride = { pos: proxy.position.toArray(), quat: proxy.quaternion.toArray(), fov: lensCam.fov }; draw(); }

  // ───── draw: the film picture (without the tool) into the corner, then the viewport (with it)
  function resize() { const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); eye.aspect = w / h; eye.updateProjectionMatrix(); draw(); }
  const ro = new ResizeObserver(() => on && resize());
  function draw() {
    if (!on) return;
    const scene = engine.stage.scene; if (proxy.parent !== scene) for (const o of extras) scene.add(o);   // a world rebuild makes a new scene
    for (const o of extras) o.visible = false;
    engine.render(time());
    if (target && nudge) { const a = engine.actors[target]; if (a) { a.root.position.add(nudge.d); a.root.rotation.y += nudge.ry; a.root.updateMatrixWorld(true); } }   // the drag, before it is saved
    for (const o of extras) o.visible = o === guide ? !!modal?.axis : o === castProxy ? !!target : true;
    scene.updateMatrixWorld(true); frustum.update();
    engine.stage.draw(renderer, eye);
    for (const o of extras) o.visible = false;
    const s = engine.shotAt(time()), m = modal ? `${modal.kind === 'move' ? 'MOVE' : 'TURN'} ${modal.axis ? '· ' + (modal.local ? 'camera ' : 'world ') + modal.axis + ' axis' : '· free'} — click / Enter confirms · Esc / right-click cancels · X Y Z lock` : '';
    if (target) { status.innerHTML = m ? `<b>${m}</b>` : `<b style="color:#5ad1ff">${target}</b> — ${castInfo?.(target) ?? ''} · drag the arrows (W move, E turn about Y) or G / R · click another character, or the camera to go back`; status.style.borderColor = modal?.axis ? COLOR[modal.axis] : '#5ad1ff'; startB.style.display = endB.style.display = 'none'; return; }
    status.innerHTML = m ? `<b>${m}</b>` : `Shot ${engine.shots.indexOf(s) + 1}${s.edited ? ' · edited by you' : ''} — G move · R turn · then X / Y / Z (Y is up) · drag orbit · right-drag pan · scroll zoom · F frame · 0 through`;
    status.style.borderColor = modal?.axis ? COLOR[modal.axis] : '';
    const ps = pathShot(); startB.style.display = endB.style.display = ps ? '' : 'none';
    if (ps && !m) { const e = pathEnd(); startB.classList.toggle('on', e === 'start'); endB.classList.toggle('on', e === 'end'); status.innerHTML += ` · <b>camera path: editing its ${e.toUpperCase()} frame</b> (first half of the shot = start, second half = end)`; }
  }

  // ───── Blender-style modal move / turn
  const ndc = (x, y) => { const r = canvas.getBoundingClientRect(); return new T.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2); };
  const rayAt = (x, y) => { const rc = new T.Raycaster(); rc.setFromCamera(ndc(x, y), eye); return rc.ray; };
  const screenOf = p => { const v = p.clone().project(eye), r = canvas.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; };
  function axisDir() { const a = AXES[modal.axis].clone(); return modal.local ? a.applyQuaternion(modal.q0) : a; }
  function startModal(kind) {
    if (modal) cancelModal();
    modal = { kind, axis: null, local: false, p0: obj().position.clone(), q0: obj().quaternion.clone(), m0: [...mouse] };
    orbit.enabled = false; gizmo.enabled = false; canvas.focus(); draw();
  }
  function setModalAxis(a) {   // X: world X, X again: camera X, again: free
    if (modal.axis !== a) { modal.axis = a; modal.local = false; } else if (!modal.local) modal.local = true; else modal.axis = null;
    modalMove(mouse[0], mouse[1]);
  }
  function modalMove(x, y) {
    if (!modal) return;
    const { p0, q0, m0 } = modal;
    if (modal.kind === 'move') {
      if (!modal.axis) {   // free: in the plane facing the viewport, through where the camera started
        const n = eye.getWorldDirection(new T.Vector3()), plane = new T.Plane().setFromNormalAndCoplanarPoint(n, p0);
        const a = rayAt(...m0).intersectPlane(plane, new T.Vector3()), b = rayAt(x, y).intersectPlane(plane, new T.Vector3());
        if (a && b) obj().position.copy(p0).add(b.sub(a));
      } else {   // along one axis: the point on the axis line nearest the mouse ray
        const d = axisDir(), along = r => { const w0 = p0.clone().sub(r.origin), b = d.dot(r.direction), dd = d.dot(w0), e = r.direction.dot(w0), den = 1 - b * b; return den < 1e-6 ? 0 : (b * e - dd) / den; };
        obj().position.copy(p0).addScaledVector(d, along(rayAt(x, y)) - along(rayAt(...m0)));
      }
      obj().quaternion.copy(q0);
    } else {   // turn by the angle swept round the camera on screen: around the view (free) or an axis
      const c = screenOf(p0), ang = Math.atan2(y - c[1], x - c[0]) - Math.atan2(m0[1] - c[1], m0[0] - c[0]);
      const axis = target ? AXES.Y : modal.axis ? axisDir() : eye.getWorldDirection(new T.Vector3()).negate();   // people turn about Y only
      obj().position.copy(p0); obj().quaternion.copy(new T.Quaternion().setFromAxisAngle(axis, -ang).multiply(q0));
    }
    if (modal.axis) { const d = axisDir(); guide.geometry.setFromPoints([p0.clone().addScaledVector(d, -60), p0.clone().addScaledVector(d, 60)]); guide.material.color.set(COLOR[modal.axis]); }
    preview();
  }
  function endModal(keep) { const m = modal; modal = null; orbit.enabled = true; gizmo.enabled = true; if (!keep) { obj().position.copy(m.p0); obj().quaternion.copy(m.q0); engine.cameraOverride = null; nudge = null; draw(); } else commit(); }
  const cancelModal = () => endModal(false);

  // ───── saving: the pose as shot fields the engine plays back exactly (lookAt with world up, then roll)
  function fields() {
    const pos = proxy.position, fwd = new T.Vector3(0, 0, -1).applyQuaternion(proxy.quaternion);
    const s = engine.shotAt(time()), d = Math.max(0.6, Math.min(30, s.dist ?? 4));
    const tgt = pos.clone().addScaledVector(fwd, d), dv = pos.clone().sub(tgt);
    const yaw = Math.atan2(dv.x, dv.z), pitch = Math.asin(T.MathUtils.clamp(dv.y / d, -1, 1));
    const q0 = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(pos, tgt, new T.Vector3(0, 1, 0)));
    const qr = q0.invert().multiply(proxy.quaternion), roll = 2 * Math.atan2(qr.z, qr.w);
    return { point: [r3(tgt.x - setX()), r3(tgt.y), r3(tgt.z)], dist: r3(d), yaw: r3(yaw), pitch: r3(pitch), roll: Math.abs(roll) > 0.003 ? r3(roll) : undefined, fov: Math.round(lensCam.fov * 10) / 10 };
  }
  function pathFields() {   // this end of the path: where the camera stands, a point it looks at, its lens (set metres)
    const pos = proxy.position, look = pos.clone().addScaledVector(new T.Vector3(0, 0, -1).applyQuaternion(proxy.quaternion), 20), x = setX();
    const P = v => [r3(v.x - x), r3(v.y), r3(v.z)], fov = Math.round(lensCam.fov * 10) / 10;
    return pathEnd() === 'start' ? { from: P(pos), look: P(look), fov } : { to: P(pos), lookTo: P(look), fovTo: fov };
  }
  async function commit() {
    if (target) { const n = nudge; nudge = null; if (n && (n.d.length() > 1e-4 || Math.abs(n.ry) > 1e-4)) await castSave(target, n.d.toArray(), n.ry); placeCast(); draw(); onChange?.(); return; }
    idx = shotIndex(); if (idx < 0) return; await save(idx, pathShot() ? { path: pathFields() } : fields()); engine.cameraOverride = null; home = { pos: proxy.position.clone(), quat: proxy.quaternion.clone(), fov: lensCam.fov }; draw(); onChange?.(); }

  // ───── events
  gizmo.addEventListener('dragging-changed', e => { dragging = e.value; orbit.enabled = !e.value; if (!e.value) commit(); });
  gizmo.addEventListener('objectChange', preview);
  orbit.addEventListener('change', draw);
  canvas.addEventListener('pointermove', e => { mouse = [e.clientX, e.clientY]; if (modal) modalMove(e.clientX, e.clientY); });
  canvas.addEventListener('pointerdown', e => { canvas.focus(); if (!modal) return; e.preventDefault(); e.stopImmediatePropagation(); endModal(e.button === 0); }, true);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  let down = null; canvas.addEventListener('pointerdown', e => { down = e.button === 0 && !gizmo.axis ? [e.clientX, e.clientY] : null; });
  canvas.addEventListener('pointerup', e => { const d = down; down = null; if (!d || modal || dragging || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 4) return; pick(e.clientX, e.clientY); });
  function pick(x, y) {   // a click on a character holds them; on the camera, the camera
    const rc = new T.Raycaster(); rc.setFromCamera(ndc(x, y), eye); let best = null;
    for (const [role, a] of Object.entries(engine.actors)) { if (!a.root.visible) continue; const h = rc.intersectObject(a.root, true)[0]; if (h && (!best || h.distance < best.d)) best = { role, d: h.distance }; }
    const c = rc.intersectObjects([body, lens], false)[0]; if (c && (!best || c.distance < best.d)) best = { role: null, d: c.distance };
    if (best && best.role !== target) setTarget(best.role);
  }
  canvas.addEventListener('keydown', e => {
    const k = e.code;
    if (modal) {
      if (k === 'KeyX' || k === 'KeyY' || k === 'KeyZ') setModalAxis(k.slice(3)); else if (k === 'Enter' || k === 'NumpadEnter') endModal(true);
      else if (k === 'Escape') cancelModal(); else if (k === 'KeyG') { modal.kind = 'move'; modalMove(...mouse); } else if (k === 'KeyR') { modal.kind = 'rotate'; modalMove(...mouse); } else return;
    } else if (k === 'KeyG') startModal('move'); else if (k === 'KeyR') startModal('rotate');
    else if (k === 'KeyW') gizmoMode('translate'); else if (k === 'KeyE') gizmoMode('rotate');
    else if (k === 'KeyX' || k === 'KeyY' || k === 'KeyZ') gizmoAxis(axisB.textContent === `Axes: ${k.slice(3)} only` ? null : k.slice(3));
    else if (k === 'KeyL') space(); else if (k === 'KeyF') frame(); else if (k === 'Digit0' || k === 'Numpad0') through(); else if (k === 'Escape') reset();
    else if (k === 'ShiftLeft' || k === 'ShiftRight') { gizmo.setTranslationSnap(0.1); gizmo.setRotationSnap(T.MathUtils.degToRad(15)); }
    else return;
    e.preventDefault(); e.stopPropagation();
  });
  canvas.addEventListener('keyup', e => { if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { gizmo.setTranslationSnap(null); gizmo.setRotationSnap(null); } });

  // ───── public: on / off, and follow the playhead
  function sync(reframe = false) {
    if (!on || dragging || modal) return;
    const i = shotIndex(), p = filmPose(); home = p; place(p); placeCast();
    if (reframe || i !== idx) { idx = i; gizmoAxis(null); frame(); } else draw();   // a new shot starts with all axes free
  }
  function toggle(v = !on) {
    on = v; view.classList.toggle('director', on);
    if (on) { whoSel.replaceChildren(...[['', 'the camera'], ...Object.keys(engine.actors).map(r => [r, r])].map(([v, t]) => Object.assign(document.createElement('option'), { value: v, textContent: t }))); target = null; gizmo.attach(proxy); whoSel.value = '';
      view.prepend(canvas); view.append(bar, status); ro.observe(view); gizmoMode('translate'); space('local'); gizmoAxis(null); resize(); sync(true); canvas.focus(); }
    else { if (modal) cancelModal(); ro.disconnect(); canvas.remove(); bar.remove(); status.remove(); for (const o of extras) o.removeFromParent(); engine.cameraOverride = null; engine.render(time()); }
    return on;
  }
  return { toggle, sync, get on() { return on; }, _test: { proxy, castProxy, setTarget, pick, get target() { return target; }, lensCam, commit, fields, preview, gizmo, eye, startModal, setModalAxis, modalMove, endModal, get modal() { return modal; }, set mouse(m) { mouse = m; } } };   // _test: for page tests
}
