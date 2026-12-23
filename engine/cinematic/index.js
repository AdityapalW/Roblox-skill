import {brace,formation} from "./motion.js";
import * as T from "three";
import { walkPose, applyWalk } from "./walk.js";
import { winterTrail } from "./trail.js";
import { recoil } from "./recoil.js";
const winter = {
  bg: 0x90aaba,
  fog: 0.086,
  hemi: [0xd0e8ff, 0x607895, 1.53],
  sun: [[0xfff5e8, 2.15, -9, 9, -6]],
  shadow: true,
};
const tavern = {
  bg: new T.Color(0x192937).lerp(new T.Color(0x485968), 0.39),
  fog: 0.02414,
  hemi: [0x88afbe, 0x54485a, 0.26],
  sun: [[0x92b7cd, 0.56, -12, 10, -9]],
  points: [
    [-1.8, 1.6, 4.42, 2.5],
    [3.45, 1.8, 4.69, 1.1],
    [-3.27, 0.55, -0.3, 3.4],
    [-1.47, 2.21, -1.63, 3.6],
    [1.47, 2.35, -1.63, 3.4],
    [-0.38, 2.12, -3.09, 1.2, 0x86bacc],
    [-1.8, 1.65, 3.1, 2, 0x89bedd],
    [-3.55, 1.42, 1.91, 1],
    [3.55, 1.42, 1.91, 1],
  ],
};
export const rigs = {
  cornerDay: {
    bg:0xfffaea, fog:.01, hemi:[0xfff9e9,0xece4db,2.04],
    shadow:true, aces:true, exposure:1.06,
    sun:[[0xfff2d5,.67,4,5,10]],
    points:[-3.5,-.5,2.5,5.5].flatMap(x=>[-2.8,-.4,2].map(z=>[x,3.27,z,5.1,0xfffdf6,5.6])),
  },
  cornerSunset: {
    bg:0xf2b09b, fog:.014, hemi:[0xe5edff,0xd6a9a0,1.29],
    shadow:true, aces:true, exposure:1.08,
    sun:[[0xffb35f,3.6,3.5,4.4,10]],
    points:[[4.86,2.58,-.92,6.8,0xffdbc1,5],[2.1,2.67,-2.59,7,0xff965a,4],
      [5.5,2.42,1.87,4.1,0xffc0a4,5],[-2.11,2.65,1.22,5,0xffc895,5],
      // Evenly spaced emitters along both recessed ceiling diffusers.
      ...[-2.5,1.5].flatMap(x=>[-.91,0,.91].map(dx=>[x+dx,3.32,-.4,6,0xe4f2ff,6]))],
  },
  schoolAfternoon: {
    bg:0xb5c4cf, fog:0.018, hemi:[0xc7deff,0xd4b5a5,0.75],
    shadow:true, aces:true, exposure:1.06, sun:[],
    points:[[-0.3,1.95,-9.55,3.1,0xffeee6,4],[2.08,2.78,-9.6,4,0xffe4b4,3.5],[-0.5,2.1,-12.5,8,0xc2deff,6]],
    windowKey:true,
  },
  walk: winter,
  injured: { ...winter, fog: 0.137 },
  window: {
    ...tavern,
    sun: [...tavern.sun, [0xc8e2ff, 1.67, 7, 9, -4]],
    optics: true,
  },
  transfer: {
    ...tavern,
    points: [
      ...tavern.points,
      [0.8, 2.4, 0.12, 2.6, 0x96caef, 4],
      [-0.23, 1.45, -1.47, 0.31, 0xffdfb3, 1],
      [0.22, 1.39, -1.84, 0.32, 0xffbd79, 0.86],
    ],
  },
  recoil: {
    bg: 0x1e2939,
    fog: 0.018,
    fogColor: 0x202a3a,
    hemi: [0x91aadb, 0x62403a, 0.7],
    sun: [
      [0xa9d7ff, 2.4, 6, 11, -9],
      [0xffd3b9, 1.15, -6, 7, 4],
    ],
    aces: true,
    exposure: 1.06,
    points: [
      [0, 0, 0, 0, 0xff5910, 38],
      [0, 0, 0, 0, 0xff8e28, 12],
      [0, 0, 0, 0, 0xff6819, 14],
    ],
  },
};
function lights(r) {
  const g = new T.Group();
  g.add(new T.HemisphereLight(...r.hemi));
  if (r.windowKey) {
    const key = new T.SpotLight(0xffe0b8, 52, 10, 0.63, 0.65, 1.65);
    key.position.set(-1.75,3.35,-7.35);
    key.target.position.set(1.35,1.05,-9.68);
    key.castShadow = true;
    key.shadow.mapSize.set(1024,1024);
    key.shadow.normalBias = 0.014;
    key.shadow.bias = -0.0003;
    g.add(key,key.target);
  }
  for (const [color, p, ...pos] of r.sun) {
    const l = new T.DirectionalLight(color, p);
    l.position.set(...pos);
    g.add(l, l.target);
    if (r.shadow) {
      l.castShadow = true;
      l.shadow.mapSize.set(2048, 2048);
      Object.assign(l.shadow.camera, {
        left: -9,
        right: 9,
        bottom: -9,
        top: 9,
        near: 0.1,
        far: 35,
      });
      l.shadow.camera.updateProjectionMatrix();
      l.shadow.normalBias = 0.012;
    }
  }
  for (const [x, y, z, p, c = 0xff9046, d = 4.4] of r.points ?? []) {
    const l = new T.PointLight(c, p, d);
    l.position.set(x, y, z);
    g.add(l);
  }
  return g;
}
export function createCinema(stage) {
  const smooth = new Map();
  const scene = stage.scene,
    cache = new Map();
  let trail,
    undo = [],
    pose;
  function reset() {
    for (const f of undo.reverse()) f();
    undo = [];
    stage.cinematicDraw = undefined;
    pose = null;
  }
  function change(o, k, v) {
    if (!o) return;
    const old = o[k];
    undo.push(() => (o[k] = old));
    o[k] = v;
  }
  function mount(g) {
    scene.add(g);
    undo.push(() => g.removeFromParent());
  }
  return {
    reset,
    dispose() {
      for (const m of smooth.values()) m.dispose();
      reset();
      for (const g of [...cache.values(), trail?.group])
        g?.traverse((o) => {
          o.shadow?.dispose();
          o.geometry?.dispose();
          o.material?.map?.dispose();
          o.material?.dispose();
          if (o.isInstancedMesh) o.dispose();
        });
    },
    walk(sh, t, actors) {
      const c = sh.cinematic,
        f = c?.follow;
      if (!f) return;
      const a = actors[f.actor],
        offset = sh.set.x ?? 0;
      if (!a) throw Error("Missing follow actor " + f.actor);
      const start = [...(f.start ?? [0, 0, 2])];
      start[0] += offset;
      if (c.trail) {
        trail ??= winterTrail();
        mount(trail.group);
        trail.group.rotation.y = f.heading ?? 0;
        trail.group.position
          .fromArray(start)
          .add(new T.Vector3(0, 0, -2).applyQuaternion(trail.group.quaternion));
      }
      pose = walkPose(
        t - sh.t0 + (f.offset ?? 0),
        { ...f, start },
        c.trail ? trail : null,
      );
      const order = a.root.rotation.order;
      undo.push(() => (a.root.rotation.order = order));
      if (f.size) {
        const base = a.root.scale.clone();
        undo.push(() => a.root.scale.copy(base));
        a.root.scale.multiplyScalar(f.size);
      }
      if (c.trail)
        a.root.traverse((o) => {
          if (o.isMesh) {
            if (o.receiveShadow) change(o, "receiveShadow", false);
            const m = o.material;
            if (m?.flatShading && o.geometry.attributes.normal) {
              if (!smooth.has(m))
                smooth.set(m, Object.assign(m.clone(), { flatShading: false }));
              change(o, "material", smooth.get(m));
            }
          }
          if (o.isMesh && !o.castShadow) change(o, "castShadow", true);
        });
      if (f.brace) brace(pose);
      applyWalk(a, pose);
      if (f.floorY !== undefined) {
        a.root.updateMatrixWorld(true);
        const bounds = new T.Box3();
        for (const leg of a.legs) bounds.expandByObject(a.rig.bones.get(leg).bone, true);
        a.root.position.y += f.floorY - bounds.min.y;
      }
      return a;
    },
    camera(cam, sh) {
      if (!pose || sh.cinematic.follow.camera === false) return;
      cam.clearViewOffset();
      cam.fov = sh.fov ?? 54;
      cam.position.copy(pose.eye);
      cam.lookAt(pose.target);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      return pose;
    },
    setup(sh, t, props, actors) {
      const c = sh.cinematic;
      if (!c) return;
      const x = sh.set.x ?? 0,
        d = c.recoil;
      if (c.snowGlow) {
        const glow = new T.PointLight(0xffdcb0, c.snowGlow.power, 4);
        glow.position.set(x - 1.95, .32, 12.25);
        mount(glow);
        const glowPetals = (prop, intensity, color = 0xff2743) => {
          if (intensity === undefined) return;
          const seen = new Set();
          prop?.node.traverse(mesh => {
            const material = mesh.material;
            if (material?.color?.getHex() !== 0xb01022 || !material.emissive || seen.has(material)) return;
            seen.add(material);
            change(material, 'emissive', new T.Color(color));
            change(material, 'emissiveIntensity', intensity);
          });
        };
        glowPetals(props.rose, c.snowGlow.petals);
        glowPetals(props.body, c.snowGlow.fallenPetals, c.snowGlow.fallenColor);
      }
      if (c.moonlight) {   /* moonlight (Claude, ep9-recut hook, opt-in): a cold white spot from `from` onto `to`, set-relative */
        const m = c.moonlight, g = new T.Group(),
          l = new T.SpotLight(m.color ?? 0xe4ecff, m.power ?? 80, m.range ?? 45, m.angle ?? .45, m.penumbra ?? .7, 1.2);
        l.position.set(x + m.from[0], m.from[1], m.from[2]);
        l.target.position.set(x + m.to[0], m.to[1], m.to[2]);
        g.add(l, l.target);
        mount(g);
      }
      let state;
      if (d) {
        const p = props[d.prop],
          u = ((t - sh.t0 + (d.offset ?? 0)) * 6) / (d.duration ?? 6);   /* offset (Claude, ep9, opt-in): start the recoil clock that many seconds in */
        if (!p?.inner) throw Error("Missing recoil prop " + d.prop);
        p.mixer?.setTime(u * 0.61);
        state = recoil(p.inner, d.bones ?? {}, u, {
          scale: d.scale ?? 1,
          yaw: d.yaw ?? 0,
          center: x + (d.center ?? 0),
        });
        undo.push(state.reset);
      }
      if (c.formation) formation(props[c.formation], t, x);
      if (!c.rig) return;
      const r = rigs[c.rig];
      if (!r) throw Error("Unknown cinematic rig " + c.rig);
      scene.traverse((o) => {
        if (o.isLight && o.visible) change(o, "visible", false);
      });
      change(stage.sky, "visible", false);
      change(stage.grid, "visible", false);
      change(scene, "environment", null);
      change(scene, "background", new T.Color(r.bg));
      change(
        scene,
        "fog",
        new T.FogExp2(r.fogColor ?? r.bg, c.density ?? r.fog),
      );
      if (!cache.has(c.rig)) cache.set(c.rig, lights(r));
      const g = cache.get(c.rig);
      mount(g);
      g.position.set(x, 0, 0);
      if (c.rig === "recoil") {
        const [fire, glint, bounce] = g.children.filter((l) => l.isPointLight);
        fire.intensity = glint.intensity = bounce.intensity = 0;
        /* palette (Claude, ep9, opt-in): "ice" recolours the fire, glint and bounce lights for the winter dragon; default unchanged */
        const pal = c.palette === "ice" ? [0x66ccff, 0xbfeaff, 0x4aa3ff] : [0xff5910, 0xff8e28, 0xff6819];
        fire.color.setHex(pal[0]); glint.color.setHex(pal[1]); bounce.color.setHex(pal[2]);
        if (state) {
          const { heat, release, blast, pulse, mouth } = state;
          fire.position.copy(mouth);
          fire.position.x -= x;
          fire.position.z += 0.48;
          fire.intensity = (35 + heat ** 2 * 810 + release * 680) * pulse;
          bounce.position.set(fire.position.x, 2.2, -5);
          bounce.intensity = 15 + heat ** 2 * 74;
          glint.position.copy(fire.position);
          const target = actors[d.target]?.root;
          if (target)
            glint.position.lerp(
              target.position.clone().add(new T.Vector3(-x, 1.32, 0)),
              blast,
            );
          glint.intensity = heat * 80 + blast * 55;
        }
      }
      stage.cinematicDraw = (renderer, cam) => {
        change(
          renderer,
          "toneMapping",
          r.aces ? T.ACESFilmicToneMapping : T.NoToneMapping,
        );
        change(renderer, "toneMappingExposure", c.exposure ?? r.exposure ?? 1);
        if (r.optics) return false;
        const sm = renderer.shadowMap;
        change(sm, "enabled", !!r.shadow);
        change(sm, "type", T.PCFSoftShadowMap);
        change(sm, "autoUpdate", true);
        renderer.render(scene, cam);
        return true;
      };
    },
  };
}
