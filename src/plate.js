// Blender plate test: plays a studio .blockfilm and hands out, for one moment of it, the pieces of a composite:
//   pass(t,'full')    the frame as the studio draws it (for comparison)
//   exportSet(t)      downloads everything that does not move at t (sets + still props) as one GLB for Blender
//   camera(t)         that frame's camera and sun, for tools/plate.py
//   pass(t,'cast')    cast and moving props only, hidden behind the set where the set is in front (transparent PNG)
//   pass(t,'shadow')  only the shadows the cast throws on the set (transparent PNG)
// /plate.html?film=/episodes/red-dragon/red-dragon-cinematic.blockfilm&w=1920
import * as T from '@studio-three';
import { Stage } from '@studio/stage';
import { ratioNumber } from '@studio/project';
import { palettes, hollywoodShader } from '@studio/look';
import { GLTFExporter } from '@studio-jsm/exporters/GLTFExporter.js';

const q = new URLSearchParams(location.search);
try {
  const project = await (await fetch(q.get('film'))).json();
  const aspect = ratioNumber(project.ratio), W = +(q.get('w') || 1920), H = Math.round(W / aspect);
  const stage = new Stage(document.getElementById('mount'), project); await stage.ready();
  const film = Stage.exportRenderer(); film.setSize(W, H, false); stage.quality(project.quality, true);
  const clear = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  clear.shadowMap.enabled = true; clear.shadowMap.type = T.PCFSoftShadowMap; clear.setSize(W, H, false); clear.setClearColor(0, 0);
  const moving = new Set(project.keys.map(k => k.entity)), byId = new Map(project.entities.map(e => [e.id, e]));
  const isSet = id => { const e = byId.get(id); return e && e.kind === 'model' && !moving.has(id); };
  const nodes = set => [...stage.parts].filter(([id]) => byId.get(id) && byId.get(id).kind !== 'group' && !!isSet(id) === set).map(([, p]) => p.node);
  const depthOnly = new T.MeshBasicMaterial({ colorWrite: false }), catcher = new T.ShadowMaterial({ opacity: 0.55, transparent: false }), hidden = new T.MeshBasicMaterial({ colorWrite: false });   // catcher opaque: only the nearest surface writes
  const swap = (list, material, cast) => { const undo = []; for (const n of list) n.traverse(o => { if (!o.isMesh) return; undo.push([o, o.material, o.castShadow, o.receiveShadow]); o.material = material; if (cast !== undefined) o.castShadow = cast; o.receiveShadow = true; }); return () => undo.forEach(([o, m, c, r]) => { o.material = m; o.castShadow = c; o.receiveShadow = r; }); };
  const png = c => c.toDataURL('image/png');
  window.pass = (t, mode) => {
    stage.evaluate(t, false);
    if (mode === 'full') { stage.drawFilm(film, t, aspect); return png(film.domElement); }
    const camera = stage.getCamera(t, aspect).clone(), fog = stage.scene.fog, back = stage.scene.background, sky = stage.sky.visible;
    // shadow: only the darkening the cast adds. The set casts too (so roofs and walls still block the sun), and the frame
    // with the cast's shadows minus the frame without them leaves just the cast's own shadows on the nearest surface.
    const render = (cast) => {
      const undo = mode === 'cast' ? [swap(nodes(true), depthOnly)] : [swap(nodes(true), catcher, true), swap(nodes(false), hidden, cast)];
      stage.sky.visible = false; stage.scene.background = null; if (mode !== 'cast') stage.scene.fog = null;
      try { stage.shadowSignatures?.delete(clear); stage.draw(clear, camera); stage.shadowSignatures?.delete(clear); stage.draw(clear, camera); }
      finally { undo.reverse().forEach(f => f()); stage.sky.visible = sky; stage.scene.background = back; stage.scene.fog = fog; }
      const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(clear.domElement, 0, 0); return [c, g.getImageData(0, 0, W, H)];
    };
    if (mode === 'cast') { render(); return png(clear.domElement); }
    const [c, withCast] = render(undefined), [, without] = render(false), a = withCast.data, b = without.data;
    for (let i = 3; i < a.length; i += 4) { a[i] = Math.max(0, a[i] - b[i]); a[i - 3] = a[i - 2] = a[i - 1] = 0; }
    c.getContext('2d').putImageData(withCast, 0, 0); return png(c);
  };
  window.camera = t => {
    stage.evaluate(t, false); const c = stage.getCamera(t, aspect), name = stage.lighting || project.lighting, p = palettes[name];
    c.updateMatrixWorld();
    const lamps = [], at = new T.Vector3();   // point lights within 40 m that are on now (light entities are not set parts, so read them before any hiding)
    stage.scene.traverse(o => { if (!o.isPointLight || o.intensity <= 0) return; for (let a = o; a; a = a.parent) if (!a.visible) return; o.getWorldPosition(at); if (at.distanceTo(c.position) < 40) lamps.push({ p: at.toArray(), color: '#' + o.color.getHexString(), intensity: o.intensity, distance: o.distance }); });
    return { t, width: W, height: H, fov: c.fov, position: c.position.toArray(), quaternion: c.quaternion.toArray(), lighting: name, sun: stage.sun.position.clone().sub(stage.sun.target.position).toArray(),   // light direction as the engine aims it (target 0,0,-3)
      sunColor: p.sun, key: p.key, ambient: p.ambient, top: p.top, mid: p.mid, horizon: p.horizon,
      fill: p.fill, ground: p.ground, rim: p.rim, edge: p.edge, exposure: p.exposure * (project.grade === 'Hollywood' ? .9 : 1), viewDistance: p.viewDistance ?? 240, lamps };
  };
  window.exportSet = async (t, name) => {   // the whole scene with everything but the still set hidden, so every piece keeps its place
    stage.evaluate(t, false);
    const keep = new Set(nodes(true)), off = [], hide = o => { if (o.visible) { off.push(o); o.visible = false; } };
    for (const [id, part] of stage.parts) if (!keep.has(part.node) && byId.get(id)?.kind !== 'group') hide(part.node);
    stage.scene.traverse(o => {
      if (o.isLight) hide(o);
      else if (o.isLine || o.isPoints || o.isSprite || o.userData.helper || o.material?.isShaderMaterial || o === stage.grid || o === stage.helper || o === stage.pathGroup || o === stage.gizmo) hide(o);
    });
    try {
      const data = await new GLTFExporter().parseAsync(stage.scene, { binary: true, onlyVisible: true });
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = name; a.click();
      return { parts: keep.size, bytes: data.byteLength };
    } finally { off.forEach(o => { o.visible = true; }); }
  };
  // grade(png, t): the engine's Hollywood grade (display space) on a finished composite, so it matches pass(t,'full').
  const gradeGL = new T.WebGLRenderer({ preserveDrawingBuffer: true }); gradeGL.setSize(W, H, false);
  const gradeMat = new T.ShaderMaterial({ ...hollywoodShader, uniforms: T.UniformsUtils.clone(hollywoodShader.uniforms) });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), gradeMat), quadScene = new T.Scene().add(quad), quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  window.grade = async (url, t) => {
    const img = new Image(); img.src = url; await img.decode();
    const tex = new T.Texture(img); tex.colorSpace = T.NoColorSpace; tex.needsUpdate = true;
    const u = gradeMat.uniforms; u.tDiffuse.value = tex; u.time.value = t; u.aspect.value = W / H; u.resolution.value = Math.min(W, H);
    gradeGL.render(quadScene, quadCam); tex.dispose(); return png(gradeGL.domElement);
  };
  window.matStats = t => { stage.evaluate(t, false); const n = {}, ex = []; for (const node of nodes(true)) node.traverse(o => { if (!o.isMesh) return; const m = [].concat(o.material)[0], k = `${o.type}/${m.type}/vc${+!!m.vertexColors}/map${+!!m.map}/gc${+!!o.geometry.attributes.color}`; n[k] = (n[k] || 0) + 1; if (ex.length < 3) ex.push([o.name, m.name, m.color?.getHexString()]); }); return { n, ex }; };
  window.info = { W, H, duration: project.duration, set: nodes(true).length, cast: nodes(false).length };
  window.READY = true; document.getElementById('log').textContent = 'ready ' + JSON.stringify(window.info);
} catch (e) { window.ERROR = String(e.stack || e); document.getElementById('log').textContent = window.ERROR; }
