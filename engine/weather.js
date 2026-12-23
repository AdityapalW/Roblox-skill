// Weather (2026-12-16, ep9 "The Last Tavern", opt-in): falling snow or rain in layers near and far, blown by one wind
// with gusts, a haze that closes the distance, and smoke torn by the same wind. Nothing changes for an episode without
// "weather". Deterministic on the film clock: every flake is a pure function of t (no state kept between frames).
//
// episode.json
//   "weather": { "preset": "blizzard" | "snow" | "rain",          (rain only when the owner asks: owner-preferences §4)
//     "intensity": 1,                    0..1, how many flakes (a per-flake threshold, so a change fades instead of popping)
//     "wind": { "dir": 0, "speed": 8 },  dir in degrees in the set's ground plane: 0 blows toward +x, 90 toward +z
//     "gust": 0.6,                       0..1, curtains of stronger snow travelling downwind (+ the haze breathing with them)
//     "haze": 0.04,                      FogExp2 density while it snows (0.04: 3/4 gone at 30 m, nearly all by 50 m); never
//                                        thinner than the lighting's own fog; a shot's own fog wins
//     "clear": [{ "set": "main", "box": [[x0,y0,z0], [x1,y1,z1]] }],   no snow inside these boxes (an interior)
//     "glow": [{ "set": "main", "at": [x,y,z], "color": "#ffb46a", "radius": 5 }],   flakes lit by a warm window (≤ 2)
//     "smoke": [{ "set": "main", "at": [x,y,z], "size": 1 }],   a chimney: puffs rise and are torn along by the wind
//     "keys": [{ "at": "phrase or seconds", "dur": 2, "wind": { "dir", "speed" }, "intensity", "gust", "haze" }] }
//   shot: "weather": false (none in this shot, e.g. a closed interior) or { "intensity", "haze", "gust", "wind" }
//   overrides for that shot only. A shot's wind is integrated like a key, so flakes and smoke keep their places at a cut.
//   engine.wind(t) → { x, z, speed } in m/s and gust 0..1: what props and cloth should follow (§4, physics). Nothing reads
//   it yet: a prop's `sway` must be keyed to match by hand.
//   Not with a `Storm` lighting: the studio's own rain is switched off while weather is on (so a Lightning Flash cue adds none).
//   Rain is a preset but untested on screen (2026-12-16).
import * as T from 'three';

// layers: n flakes in a box (m) that always surrounds the camera; size in metres; alpha; stretch = shutter seconds
const PRESETS = {
  blizzard: { wind: { dir: 0, speed: 8 }, fall: 1.3, gust: 0.6, haze: 0.04, flutter: 0.35, color: '#e8f1ff', streak: 1 / 48,
    layers: [{ n: 6000, box: [14, 9, 14], size: 0.05, alpha: 0.95, bright: 2.6 }, { n: 30000, box: [40, 20, 40], size: 0.05, alpha: 0.85, bright: 2 }, { n: 40000, box: [110, 36, 110], size: 0.1, alpha: 0.35, far: true }] },
  snow: { wind: { dir: 0, speed: 1.2 }, fall: 0.8, gust: 0.2, haze: 0.025, flutter: 0.25, color: '#eef5ff', streak: 1 / 120,
    layers: [{ n: 1500, box: [14, 9, 14], size: 0.028, alpha: 0.85, bright: 2.4 }, { n: 10000, box: [40, 20, 40], size: 0.035, alpha: 0.7, bright: 1.8 }, { n: 14000, box: [100, 34, 100], size: 0.08, alpha: 0.35, far: true }] },
  rain: { wind: { dir: 0, speed: 1 }, fall: 9, gust: 0.15, haze: 0.02, flutter: 0, color: '#b8c6d8', streak: 1 / 30,
    layers: [{ n: 1500, box: [14, 12, 14], size: 0.008, alpha: 0.35 }, { n: 6000, box: [40, 20, 40], size: 0.008, alpha: 0.25, far: true }] },
};
export const WEATHER = Object.keys(PRESETS);
const STEP = 1 / 60;   // the wind is integrated on this fixed grid, so frame t looks the same however it was reached

const rand = seed => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const MAXBOX = 4;

const vert = /* glsl */`
  attribute vec4 seed;
  uniform vec3 uCam, uDrift, uBox, uVel; uniform vec2 uWind;
  uniform float uSize, uStretch, uIntensity, uMinPx, uH, uTime, uGust, uGustK, uGustPhase, uFlutter, uAlpha;
  uniform vec3 uBoxMin[${MAXBOX}], uBoxMax[${MAXBOX}]; uniform int uBoxes;
  varying vec2 vUv; varying float vA; varying vec3 vWorld; varying float vFogDepth;
  void main() {
    vec3 p = seed.xyz * uBox + uDrift;
    float ph = seed.w * 61.7;
    // gusts: a wave travelling downwind, so curtains of snow sweep through instead of every flake speeding up together
    float s = dot(seed.xz * uBox.xz, uWind);
    p.xz += uWind * uGust * sin(s * uGustK - uGustPhase + ph * 0.05);   // phase = k × the wind's integrated travel: smooth when the speed is keyed
    p += uFlutter * vec3(sin(uTime * 1.7 + ph), 0.4 * sin(uTime * 2.3 + ph * 1.3), cos(uTime * 1.3 + ph * 1.7));
    vec3 rel = mod(p - uCam + 0.5 * uBox, uBox) - 0.5 * uBox;   // world space, wrapped round the camera: parallax kept
    vec3 w = uCam + rel; vWorld = w;
    vec3 e = abs(rel) / (0.5 * uBox);
    float a = uAlpha * (1.0 - smoothstep(0.8, 1.0, max(e.x, max(e.y, e.z))));          // no popping at the box edges
    a *= 1.0 - smoothstep(uIntensity - 0.06, uIntensity, seed.w);                       // intensity: a per-flake threshold
    for (int i = 0; i < ${MAXBOX}; i++) if (i < uBoxes && all(greaterThan(w, uBoxMin[i])) && all(lessThan(w, uBoxMax[i]))) a = 0.0;
    vec4 mv = viewMatrix * vec4(w, 1.0);
    float z = max(-mv.z, 0.05), size = uSize;
    float px = size * projectionMatrix[1][1] * uH * 0.5 / z;
    if (px < uMinPx) { float k = uMinPx / px; size *= k; a /= k * k; }                  // never sub-pixel: fade instead (no shimmer)
    a *= smoothstep(0.25, 1.0, z);                                                     // nothing smeared over the lens
    vec2 v = (viewMatrix * vec4(uVel, 0.0)).xy;                                        // shutter blur along the flake's own motion
    float len = min(length(v) * uStretch, size * 6.0);
    vec2 dir = length(v) > 1e-4 ? normalize(v) : vec2(0.0, 1.0), side = vec2(-dir.y, dir.x);
    mv.xy += side * position.x * size + dir * position.y * (size + len);
    a *= size / (size + len);
    vUv = position.xy * 2.0; vA = a; vFogDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
    if (a <= 0.002) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;
const frag = /* glsl */`
  uniform vec3 uColor, fogColor, uGlowPos[2], uGlowCol[2]; uniform float fogDensity, uGlowR[2];
  varying vec2 vUv; varying float vA; varying vec3 vWorld; varying float vFogDepth;
  void main() {
    float a = vA * exp(-3.5 * dot(vUv, vUv));
    if (a < 0.004) discard;
    vec3 c = uColor;
    for (int i = 0; i < 2; i++) c += uGlowCol[i] * pow(1.0 - smoothstep(0.0, uGlowR[i], distance(vWorld, uGlowPos[i])), 2.0);
    float f = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    gl_FragColor = vec4(mix(c, fogColor, f), a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

function layer(def, i) {
  const quad = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry();
  g.index = quad.index; g.setAttribute('position', quad.attributes.position);
  const r = rand(0x9e3779b1 ^ (i + 1) * 7919), seed = new Float32Array(def.n * 4).map(() => r());
  g.setAttribute('seed', new T.InstancedBufferAttribute(seed, 4)); g.instanceCount = def.n;
  const u = {
    uCam: { value: new T.Vector3() }, uDrift: { value: new T.Vector3() }, uBox: { value: new T.Vector3(...def.box) }, uVel: { value: new T.Vector3() }, uWind: { value: new T.Vector2(1, 0) },
    uSize: { value: def.size }, uStretch: { value: 0 }, uIntensity: { value: 1 }, uMinPx: { value: def.far ? 1.5 : 1.2 }, uH: { value: 960 }, uTime: { value: 0 },
    uGust: { value: 0 }, uGustK: { value: 2 * Math.PI / 24 }, uGustPhase: { value: 0 }, uFlutter: { value: 0 }, uAlpha: { value: def.alpha },
    uBoxMin: { value: Array.from({ length: MAXBOX }, () => new T.Vector3()) }, uBoxMax: { value: Array.from({ length: MAXBOX }, () => new T.Vector3()) }, uBoxes: { value: 0 },
    uColor: { value: new T.Color() }, fogColor: { value: new T.Color() }, fogDensity: { value: 0 },
    uGlowPos: { value: [new T.Vector3(), new T.Vector3()] }, uGlowCol: { value: [new T.Color(0), new T.Color(0)] }, uGlowR: { value: [1, 1] },
  };
  const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, toneMapped: true, side: T.DoubleSide }));   // the quad is turned in view space: either face
  m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = 10; m.name = 'weather'; m.def = def;
  // the camera this draw uses (film, editor camera tool, Eco path alike)
  const _v = new T.Vector2();
  m.onBeforeRender = (renderer, scene, camera, geometry, material) => { g.instanceCount = material === m.material ? def.n : 0;   // none in a depth-of-field / AO override pass
    u.uCam.value.copy(camera.position); u.uH.value = renderer.getDrawingBufferSize(_v).y || 960; };
  return m;
}

// a soft round puff for the smoke
let PUFF;
const puffMap = () => PUFF ??= (() => { const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), g = c.getContext('2d'), f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  f.addColorStop(0, 'rgba(255,255,255,1)'); f.addColorStop(0.5, 'rgba(255,255,255,0.45)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();

// The episode's weather, worked out and checked without touching the scene (index.js calls it before anything on screen
// changes, so a mistake leaves the old staging up). null when the episode has none.
export function planWeather(ep, time, sets, shots, duration, first) {
  const w = ep.weather; if (!w) return null;
  const P = PRESETS[w.preset ?? 'snow']; if (!P) throw new Error(`weather: unknown preset "${w.preset}" (have: ${WEATHER.join(', ')})`);
  const setX = (key, what) => { const s = sets[key ?? first]; if (!s) throw new Error(`${what}: no set "${key}" (have: ${Object.keys(sets).join(', ')})`); return s.x; };
  const xyz = (v, what) => { if (!Array.isArray(v) || v.length !== 3 || v.some(n => typeof n !== 'number')) throw new Error(`${what}: needs [x, y, z]`); return v; };
  if ((w.clear || []).length > MAXBOX) throw new Error(`weather: at most ${MAXBOX} clear boxes`);
  if ((w.glow || []).length > 2) throw new Error('weather: at most 2 glows');
  // keyed values, eased like the engine's tracks; a key starts from wherever the value is when it begins
  const base = { speed: w.wind?.speed ?? P.wind.speed, dir: w.wind?.dir ?? P.wind.dir, intensity: w.intensity ?? 1, gust: w.gust ?? P.gust, haze: w.haze ?? P.haze };
  const tr = {}; for (const k in base) tr[k] = { init: base[k], segs: [] };
  (w.keys || []).forEach((k, i) => { const t = time(k.at, `weather key ${i + 1}`), dur = Math.max(1e-3, k.dur ?? 1.5);
    for (const [name, v] of [['speed', k.wind?.speed], ['dir', k.wind?.dir], ['intensity', k.intensity], ['gust', k.gust], ['haze', k.haze]]) if (v !== undefined) tr[name].segs.push({ t, v, dur }); });
  const ease = (g, t) => { const u = Math.min(1, (t - g.t) / g.dur); return g.from + (g.v - g.from) * u * u * (3 - 2 * u); };
  const at = (k, t) => { let cur = null; for (const g of tr[k].segs) { if (g.t > t) break; cur = g; } return cur ? ease(cur, t) : tr[k].init; };
  for (const k in tr) { tr[k].segs.sort((a, b) => a.t - b.t); const done = [];
    for (const g of tr[k].segs) { const prev = done.at(-1); g.from = prev ? ease(prev, g.t) : tr[k].init;
      if (k === 'dir') g.v = g.from + ((((g.v - g.from) % 360) + 540) % 360 - 180);   // turn the short way (350 → 10 is +20)
      done.push(g); } }
  const shotAt = t => { let sh = shots[0]; for (const s of shots) if (s.t0 <= t) sh = s; return sh; };
  const value = (k, t) => { const o = shotAt(t).weather; return o && typeof o === 'object' && o[k] !== undefined ? o[k] : at(k, t); };
  const windAt = t => { const o = shotAt(t).weather, wo = o && typeof o === 'object' ? o.wind : null;
    const speed = wo?.speed ?? at('speed', t), dir = (wo?.dir ?? at('dir', t)) * Math.PI / 180; return [Math.cos(dir) * speed, Math.sin(dir) * speed, speed, dir]; };
  // the wind's travel since t = 0 (x, z, and distance), integrated once on a fixed grid (trapezoid), in doubles
  const n = Math.ceil((duration + 2) / STEP) + 1, DX = new Float64Array(n), DZ = new Float64Array(n), DS = new Float64Array(n);
  let [px, pz, ps] = windAt(0);
  for (let i = 1; i < n; i++) { const [x, z, sp] = windAt(i * STEP); DX[i] = DX[i - 1] + (px + x) * STEP / 2; DZ[i] = DZ[i - 1] + (pz + z) * STEP / 2; DS[i] = DS[i - 1] + (ps + sp) * STEP / 2; px = x; pz = z; ps = sp; }
  const drift = t => { const f = Math.max(0, t) / STEP, i = Math.min(n - 2, Math.floor(f)), u = Math.min(1, f - i), L = A => A[i] + (A[i + 1] - A[i]) * u; return [L(DX), L(DZ), L(DS)]; };
  const clear = (w.clear || []).map((c, i) => { const what = `weather clear ${i + 1}`, x = setX(c.set, what), a = xyz(c.box?.[0], what), b = xyz(c.box?.[1], what);
    return [[Math.min(a[0], b[0]) + x, Math.min(a[1], b[1]), Math.min(a[2], b[2])], [Math.max(a[0], b[0]) + x, Math.max(a[1], b[1]), Math.max(a[2], b[2])]]; });
  const glow = (w.glow || []).map((g, i) => { const what = `weather glow ${i + 1}`, a = xyz(g.at, what); return { at: [a[0] + setX(g.set, what), a[1], a[2]], color: new T.Color(g.color ?? '#ffb46a'), radius: g.radius ?? 5, strength: g.strength ?? 0.6 }; });
  const smoke = (w.smoke || []).map((s, j) => { const what = `weather smoke ${j + 1}`, a = xyz(s.at, what); return { at: [a[0] + setX(s.set, what), a[1], a[2]], size: s.size ?? 1 }; });
  return { P, value, windAt, drift, clear, glow, smoke };
}

/** Weather in one scene. prepare(plan) once per update(); haze() and apply() every pose(). */
export function makeWeather(scene) {
  const group = new T.Group(); group.name = 'weather'; scene.add(group);
  let layers = [], preset = null, plan = null, smoke = [], rainN = null;
  const tmp = new T.Color(), fill = new T.Color();
  // the studio's own rain (lighting palettes with rain, a Lightning Flash cue) must not fall in our weather: its streak count goes to 0
  const studioRain = on => { const r = scene.getObjectByName('rain'); if (!r?.userData) return; if (on && rainN === null) { rainN = r.userData.n; r.userData.n = 0; } if (!on && rainN !== null) { r.userData.n = rainN; rainN = null; } };
  // depth of field and AO draw the scene again with one override material: the weather must not take part
  const own = (o, mat) => (renderer, sc, camera, geometry, material) => { if (material !== mat) { o.userData.s = o.scale.x; o.scale.setScalar(1e-9); o.updateMatrixWorld(); } };
  const back = o => () => { if (o.userData.s !== undefined) { o.scale.setScalar(o.userData.s); delete o.userData.s; o.updateMatrixWorld(); } };
  const clearSmoke = () => { for (const p of smoke) { p.removeFromParent(); p.material.dispose(); } smoke = []; };

  return {
    get on() { return !!plan; },
    prepare(next) {
      plan = next; studioRain(!!plan);
      if (!plan) { group.visible = false; return; }
      const { P } = plan;
      if (P !== preset) { for (const l of layers) { l.removeFromParent(); l.geometry.dispose(); l.material.dispose(); } layers = P.layers.map(layer); group.add(...layers); preset = P; }
      const sig = JSON.stringify(plan.smoke);   // world positions, so a reordered set moves it too
      if (sig !== smoke.sig) { clearSmoke(); smoke = plan.smoke.flatMap(d => Array.from({ length: 48 }, (_, i) => {
        const p = new T.Sprite(new T.SpriteMaterial({ map: puffMap(), transparent: true, depthWrite: false, color: '#9aa6b4' })); p.def = { ...d, i }; p.renderOrder = 9; p.raycast = () => {};
        p.onBeforeRender = own(p, p.material); p.onAfterRender = back(p); group.add(p); return p; })); smoke.sig = sig; }
    },
    // the episode's wind at t in m/s, gust 0..1 (none in a weather:false shot is not assumed: the storm still blows outside)
    wind(t) { if (!plan) return { x: 0, z: 0, speed: 0, gust: 0 }; const [x, z, speed] = plan.windAt(t); return { x, z, speed, gust: plan.value('gust', t) }; },
    // fog to hand to atmosphere() for this shot, or null: { density, mix } toward the palette's night haze. Never thinner
    // than the lighting's own fog, so a calmed storm is not clearer than no weather.
    haze(sh, t, palette) { if (!plan || sh.weather === false) return null; const g = plan.value('gust', t), wave = 1 + 0.12 * g * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1);
      return { density: Math.max(palette?.fog ?? 0, plan.value('haze', t) * Math.min(1, plan.value('intensity', t) * 1.5) * wave), mix: 0.15 }; },   // mix: stays the palette's dark blue haze (owner §3: lift the subject, not the haze)
    apply(sh, t, palette, fog) {
      group.visible = !!plan && sh.weather !== false; if (!group.visible) return;
      const { P, value, windAt, drift, clear, glow } = plan, [wx, wz, speed, dir] = windAt(t), [dx, dz, ds] = drift(t);
      // flakes take the scene's light: the preset's white toward the palette's fill; near and mid layers are pushed past 1
      // (`bright`) so the tone curve lands them near white, which can bloom a little in a bright grade
      const col = tmp.set(P.color).lerp(fill.set(palette.fill), 0.35).multiplyScalar(Math.min(1, 0.72 + 0.15 * (palette.key ?? 1)));
      for (const l of layers) { const u = l.material.uniforms, b = l.def.box;
        u.uDrift.value.set(((dx % b[0]) + b[0]) % b[0], -((P.fall * t) % b[1]), ((dz % b[2]) + b[2]) % b[2]);   // reduced in doubles: exact at long times
        u.uVel.value.set(wx, -P.fall, wz); u.uWind.value.set(Math.cos(dir), Math.sin(dir));
        u.uTime.value = t; u.uGustPhase.value = (u.uGustK.value * ds) % (2 * Math.PI); u.uIntensity.value = value('intensity', t); u.uGust.value = 1.6 * value('gust', t) * Math.min(1, speed / 4); u.uFlutter.value = P.flutter;
        u.uStretch.value = l.def.far ? 0 : P.streak; u.uColor.value.copy(col).multiplyScalar(l.def.bright ?? 1);
        u.fogColor.value.copy(fog?.color ?? col); u.fogDensity.value = fog?.isFogExp2 ? fog.density : 0;
        u.uBoxes.value = clear.length; clear.forEach((c, i) => { u.uBoxMin.value[i].fromArray(c[0]); u.uBoxMax.value[i].fromArray(c[1]); });
        for (let i = 0; i < 2; i++) { const g = glow[i]; if (g) { u.uGlowPos.value[i].fromArray(g.at); u.uGlowCol.value[i].copy(g.color).multiplyScalar(g.strength); u.uGlowR.value[i] = g.radius; } else u.uGlowCol.value[i].setRGB(0, 0, 0); } }
      // smoke: each puff left the source `age` seconds ago; it rises and is carried by the wind it met on the way. A
      // strong wind tears it apart sooner (a shorter life). The cycle runs on time + travel, so a keyed wind never strobes it.
      const LIFE = 5 / (1 + 0.3 * speed), cycle = (t + 0.3 * ds) / 5, smokeCol = tmp.set('#c3cbd6').lerp(fill.set(palette.fill), 0.25).multiplyScalar(Math.min(1, 0.65 + 0.15 * (palette.key ?? 1)));
      for (const p of smoke) { const d = p.def, u = (d.i / 48 + cycle) % 1, age = u * LIFE, [ex, ez] = drift(Math.max(0, t - age)), k = d.size;
        const carry = Math.min(1, age / 0.6);   // leaving the flue it is still the chimney's; then the wind has it
        p.position.set(d.at[0] + (dx - ex) * 0.85 * carry + 0.15 * Math.sin(d.i * 2.1 + t * 1.3) * u, d.at[1] + (0.9 + 1.2 / (1 + speed * 0.4)) * age * 0.6, d.at[2] + (dz - ez) * 0.85 * carry + 0.15 * Math.cos(d.i * 1.7 + t) * u);
        p.scale.setScalar(k * (0.35 + 2.2 * u)); p.material.opacity = 0.55 * Math.min(1, u / 0.06) * (1 - u) ** 1.6; p.material.color.copy(smokeCol); }
    },
    dispose() { studioRain(false); for (const l of layers) { l.geometry.dispose(); l.material.dispose(); } clearSmoke(); group.removeFromParent(); layers = []; preset = null; plan = null; },
  };
}
