// Look bundles: named sets of the stage's opt-in upgrades (engine/studio/stage.ts LookFx). An episode picks one with
//   "look": { "lighting": "Blue Sky Day", "grade": "Reference", "style": "plus" }
// and may add or override single options with "look": { "fx": { "dof": 0 } }. No style = the picture approved on 2026-12-10.
// What each option does, what it costs and when to use it: skill/notes/look.md.
import * as T from 'three';

export const LOOKS = {
  classic: {},
  // one option each, for judging them alone on the comparison page
  shadows: { follow: true },
  reflections: { env: 0.6 },
  rim: { rim: 0.6 },
  lamps: { practicals: true },
  smooth: { aa: true },
  grounded: { contact: 0.5 },
  ao: { ao: 0.8, aa: true },
  blur: { dof: 1 },
  deep: { grade: { exposure: 0.94, black: 0.035, white: 0.96, saturation: 1.2, warm: 0.035 } },
  // the recommended bundle: everything cheap
  plus: { follow: true, env: 0.6, rim: 0.6, practicals: true, aa: true, contact: 0.5, dof: 1, grade: { exposure: 0.94, black: 0.035, white: 0.96, saturation: 1.2, warm: 0.035 } },
  // The owner's "cinematic lighting" for landscape films (2026-12-17): `max` with a deeper grade and more depth of field.
  // Named `landscape`, not `cinematic`, because that word already means the episode preset and the per-shot `cinematic` block.
  // engine/index.js puts it on every 16:9 picture; the episode keeps its `lighting` time of day, its `fx` and its per-shot rigs.
  landscape: { follow: true, env: 0.7, rim: 0.7, practicals: true, aa: true, contact: 0.35, ao: 0.9, dof: 1.3, grade: { exposure: 0.92, black: 0.045, white: 0.95, saturation: 1.08, contrast: 1.06, warm: 0.02 } },
  // plus ambient occlusion: for final renders when the chip has room
  max: { follow: true, env: 0.6, rim: 0.6, practicals: true, aa: true, contact: 0.35, ao: 0.8, dof: 1, grade: { exposure: 0.94, black: 0.035, white: 0.96, saturation: 1.2, warm: 0.035 } },
};
export const lookFx = look => ({ ...(LOOKS[look?.style] || {}), ...(look?.fx || {}) });
// what the studio's world builder is given: the look without our own keys, and never a lighting preset it does not know
const BUILDER_LIGHTS = /^(Interior Day|Interior Warm)$/;
export const builderLook = look => { const { style, fx, ...rest } = look || {}; if (BUILDER_LIGHTS.test(rest.lighting)) rest.lighting = 'Blue Sky Day'; return rest; };

// Contact shadows: a soft dark patch under each character so feet sit on the ground in shade, indoors and at night,
// where the sun's shadow is missing or too faint. Flat planes, no extra pass.
let blobMap;
export function contactShadows(scene) {
  if (!blobMap) {
    const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(0.45, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    blobMap = new T.CanvasTexture(c);
  }
  const blobs = new Map(), geo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  return {
    update(actors, strength) {
      for (const a of actors) {
        let b = blobs.get(a);
        if (!b) { b = new T.Mesh(geo, new T.MeshBasicMaterial({ map: blobMap, color: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); b.renderOrder = 1; scene.add(b); blobs.set(a, b); }
        const s = a.root.getWorldScale(b.scale).x;
        b.visible = strength > 0 && a.root.visible; b.material.opacity = strength;
        b.position.copy(a.root.position); b.position.y += 0.012; b.rotation.y = a.root.rotation.y; b.scale.set(1.5 * s, 1, 1.0 * s);
      }
      for (const [a, b] of blobs) if (!actors.includes(a)) { scene.remove(b); b.material.dispose(); blobs.delete(a); }
    },
  };
}

// Baked light (look.fx.bake, 0..1.5): a set with a bake/ folder (tools/bake_light.py) is drawn with light worked out in
// Blender Cycles (real sun, lamps and bounce light, stored in a texture) instead of the live lights. Which texture: the
// lighting preset, through bake.json. Sets without a bake are untouched. The cast is still lit live.
const bakes = new Map(), baked = new WeakMap();
const loadBake = base => bakes.get(base) ?? bakes.set(base, (async () => {
  let doc; try { doc = await (await fetch(base + 'bake.json')).json(); } catch { return null; }   // no bake for this set
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), maps = {};
  const scene = (await new GLTFLoader().loadAsync(base + doc.model)).scene, own = [];
  for (const [mode, m] of Object.entries(doc.maps)) { const t = await new T.TextureLoader().loadAsync(base + m.file); t.flipY = false; t.channel = 1; t.colorSpace = T.SRGBColorSpace; maps[mode] = t; }
  scene.traverse(o => {
    if (!o.isMesh) return; o.castShadow = true; const m = o.material;
    if (m.transparent || doc.glass?.includes(m.name)) { m.transparent = true; m.opacity = Math.min(m.opacity, 0.25); m.depthWrite = false; o.castShadow = false; return; }   // glass keeps its own material
    o.material = own.find(x => x.userData.from === m) ?? own[own.push(Object.assign(new T.MeshBasicMaterial({ map: m.map, side: m.side, vertexColors: m.vertexColors, name: m.name }), { userData: { from: m, base: m.color.clone() } })) - 1];
  });
  return { doc, scene, maps, own };
})()).get(base);
export function bakedLight(stage, strength, lighting, agx) {
  const waits = [];
  for (const part of stage.parts.values()) {
    const base = /^(\/assets\/sets\/[^/]+\/)/.exec(part.assetData || '')?.[1]; if (!base) continue;
    let s = baked.get(part); if (!s) { if (!strength) continue; baked.set(part, s = {}); waits.push(s.task = loadBake(base + 'bake/').then(b => { s.bake = b; })); }
    const b = s.bake; if (!b || part.assetData !== base + b.doc.source) continue;   // only the model that was baked, not its neighbours in the folder
    const live = s.live ??= part.node.children.find(c => !c.isLight && !c.userData.helper); if (!live) continue;
    if (!s.root) {   // the loader wraps the model in groups that centre and size it: the baked copy takes the same place
      const M = new T.Matrix4(); for (let n = live; n && !n.isMesh; n = n.children[0]) { n.updateMatrix(); M.multiply(n.matrix); if (n.children.length !== 1) break; }
      s.root = new T.Group(); M.decompose(s.root.position, s.root.quaternion, s.root.scale); s.root.add(b.scene.clone()); part.node.add(s.root);
      // lamps for the cast: baked surfaces ignore live lights, so these reach only characters and props
      s.lamps = Object.entries(b.doc.maps).flatMap(([mode, m]) => (m.lights || []).map(l => { const lamp = new T.PointLight(l.color, l.power, 12, 2); lamp.position.set(...l.p); lamp.userData.mode = mode; s.root.add(lamp); return lamp; }));
    }
    s.root.visible = strength > 0; live.visible = !strength; if (!strength) continue;
    const mode = b.doc.lighting[lighting] ?? b.doc.default, map = b.doc.maps[mode];
    for (const lamp of s.lamps) lamp.visible = lamp.userData.mode === mode;
    for (const m of b.own) {   // under AgX the bake keeps Blender's own exposure (map.agx), else the brightened one (map.gain)
      const show = map.show?.[m.name], light = show ? null : b.maps[mode];
      if (!!m.lightMap !== !!light) m.needsUpdate = true;
      m.lightMap = light; m.lightMapIntensity = map.scale * Math.PI * strength * ((agx ? map.agx : map.gain) ?? 1); m.color.copy(show ? new T.Color(show) : m.userData.base);
    }
  }
  return Promise.all(waits);
}
