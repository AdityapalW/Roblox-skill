// Seeded set from docs/ep9-approved-walk/winter.js. No actor or camera baked in.
import * as T from "three";
import { ImprovedNoise } from "three/addons/math/ImprovedNoise.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const noise = new ImprovedNoise(),
  V = T.Vector3,
  C = T.Color;
const { sin, cos, abs, max, min, exp } = Math;
function rough(x, z) {
  let h = 0;
  for (let i = 1; i <= 64; i *= 2)
    h += noise.noise(x * i, z * i, 7.25) / i ** 0.85;
  return h;
}
function field(scene, w, d, n, z0, height, shade) {
  const g = new T.PlaneGeometry(w, d, n, n)
      .rotateX(-Math.PI / 2)
      .translate(0, 0, z0),
    p = g.attributes.position,
    colors = [];
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  for (let i = 0; i < p.count; i++)
    shade(p.getX(i), p.getY(i), p.getZ(i), g.attributes.normal.getY(i)).toArray(
      colors,
      i * 3,
    );
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const m = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true }));
  m.receiveShadow = true;
  scene.add(m);
}
function batch(
  scene,
  g,
  items,
  material = new T.MeshLambertMaterial(),
  shadow = false,
) {
  const m = new T.InstancedMesh(g, material, items.length);
  items.forEach(([matrix, color], i) => {
    m.setMatrixAt(i, matrix);
    m.setColorAt(i, color);
  });
  m.castShadow = m.receiveShadow = shadow;
  scene.add(m);
}
function random(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function bark(r) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#88939a";
  ctx.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 23000; i++) {
    let x = r() * 512,
      y = r() * 1024,
      w = 1 + r() ** 4 * 55;
    ctx.fillStyle = r() < 0.57 ? "#12192380" : "#f0fcff70";
    ctx.fillRect(x, y, w, 1 + r() * 3);
  }
  for (let i = 0; i < 110; i++) {
    let x = r() * 512,
      y = r() * 1024;
    for (let j = 0; j < 70; j++) {
      ctx.fillStyle = r() < 0.8 ? "#101a22cc" : "#444849aa";
      ctx.fillRect(x + r() * 36, y + r() * 14, r() * 33, r() * 7);
      x += r() * 6 - 3;
      y += r() * 2 - 1;
    }
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapT = T.RepeatWrapping;
  map.repeat.y = 5;
  return new T.MeshLambertMaterial({ map });
}
export function winterTrail() {
  const s = new T.Group(),
    r = random(149);
  const trailX = (z) =>
    0.49 * sin(0.24 * z) + max(0, -z - 6) * 0.18 * sin(0.18 * z);
  function ground(x, z) {
    let d = abs(x - trailX(z));
    return (
      0.022 * rough(2 * x, 2 * z) +
      0.04 * sin(z * 0.68) +
      T.MathUtils.smoothstep(d, 0.52, 3.6) *
        (0.44 + 0.48 * rough(x * 0.48, z * 0.48) + d * 0.1)
    );
  }
  field(s, 40, 60, 420, -18, ground, (x, y, z, u) =>
    new C(0xd4e8f6).multiplyScalar(
      (0.83 + 0.13 * rough(x * 4, z * 4) + 0.06 * r()) * u,
    ),
  );
  const trunks = [],
    branches = [],
    rocks = [],
    up = new V(0, 1, 0),
    o = new T.Object3D();
  function rod(a, b, w, color, list) {
    const d = b.clone().sub(a);
    o.position.lerpVectors(a, b, 0.5);
    o.quaternion.setFromUnitVectors(up, d.clone().normalize());
    o.scale.set(w, d.length(), w);
    o.updateMatrix();
    list.push([o.matrix.clone(), new C(color)]);
  }
  function fork(a, d, w, depth) {
    const b = a.clone().add(d);
    rod(a, b, w, 0x27323b, branches);
    if (w > 0.027)
      rod(
        a.clone().addScaledVector(up, w * 0.69),
        b.clone().addScaledVector(up, w * 0.45),
        w * 0.62,
        0xc6dbea,
        branches,
      );
    if (depth > 0)
      for (let i = 0; i < 2; i++) {
        let v = d
          .clone()
          .multiplyScalar(0.69)
          .applyAxisAngle(up, (i ? 1 : -1) * (0.27 + r() * 0.72));
        v.y += r() * 0.47 - 0.09;
        fork(b, v, w * 0.62, depth - 1);
      }
  }
  for (let i = 0; i < 510; i++) {
    const z = i < 10 ? 4.5 - Math.floor(i / 2) * 3.15 - r() : 6 - r() * 48;
    const x =
      trailX(z) +
      (i % 2 ? 1 : -1) * (i < 10 ? 1.32 + r() * 0.49 : 2 + r() * 17);
    const w = 0.11 + r() ** 2 * 0.37,
      a = new V(x, ground(x, z) - 0.31, z),
      d = new V(r() * 1.9 - 0.95, 13 + r() * 7, r() * 2 - 1);
    rod(a, a.clone().add(d), w, r() < 0.24 ? 0xe3e9e9 : 0x515965, trunks);
    if (abs(x) < 7 && z > -18)
      for (let k = 0; k < 32; k++) {
        const f = r() * 0.56,
          angle = r() * 6.28;
        o.position
          .copy(a)
          .addScaledVector(d, f)
          .add(
            new V(cos(angle), 0, sin(angle)).multiplyScalar(
              w * (0.96 - 0.49 * f),
            ),
          );
        o.rotation.set(r() * 0.2, -angle, r() * 0.2);
        o.scale.set(0.04, w * (0.08 + r() * 0.18), w * (0.15 + r() * 0.54));
        o.updateMatrix();
        rocks.push([o.matrix.clone(), new C(0xc9dfef)]);
      }
    for (let j = 0; j < 7; j++) {
      const theta = r() * 6.28,
        l = 0.45 + r() * 1.7;
      fork(
        a.clone().addScaledVector(d, (2.6 + j * 1.22 + r()) / d.y),
        new V(l * cos(theta), r() * 1.6, l * sin(theta)),
        w * 0.18,
        abs(x) < 6 && z > -18 ? 3 : 1,
      );
    }
  }
  for (let i = 0; i < 970; i++) {
    const z = 6 - r() * 26,
      x = trailX(z) + (i % 2 ? 1 : -1) * (0.83 + r() * 5),
      w = 0.036 + r() ** 4 * 0.36;
    o.position.set(x, ground(x, z) - 0.04, z);
    o.rotation.set(r(), r(), r());
    o.scale.set(w, w * 0.62, w * 0.83);
    o.updateMatrix();
    rocks.push([o.matrix.clone(), new C(r() < 0.7 ? 0xcbdfea : 0x374454)]);
    if (i % 5 === 0)
      fork(
        o.position.clone(),
        new V(r() * 0.33 - 0.16, 0.1 + r() * 0.33, r() * 0.26),
        0.013,
        1,
      );
  }
  batch(s, new T.CylinderGeometry(0.51, 1, 1, 12), trunks, bark(r), true);
  batch(s, new T.CylinderGeometry(0.52, 1, 1, 5), branches, undefined, true);
  batch(s, new T.IcosahedronGeometry(1, 0), rocks, undefined, true);
  const flakes = new T.BufferGeometry(),
    coords = new Float32Array(3300).map(() => r());
  flakes.setAttribute("position", new T.BufferAttribute(coords.slice(), 3));
  const snow = new T.Points(
    flakes,
    new T.PointsMaterial({
      color: 0xf3fbff,
      size: 0.022,
      transparent: true,
      opacity: 0.78,
    }),
  );
  snow.frustumCulled = false;
  s.add(snow);
  const contact = new T.Mesh(
    new T.PlaneGeometry(1.7, 1.25),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;void main(){gl_FragColor=vec4(.035,.085,.14,.62*exp(-16.*dot(v-.5,v-.5)));}`,
    }),
  );
  contact.rotation.x = -Math.PI / 2;
  s.add(contact);
  const prints = [];
  for (let i = -4; i < 13; i++) {
    const mark = new T.Mesh(
      new T.SphereGeometry(1, 12, 6),
      new T.MeshLambertMaterial({ color: 0x859eb1 }),
    );
    let z = 2 - i * 0.49;
    mark.scale.set(0.125, 0.025, 0.2);
    const x = trailX(z) + (i % 2 ? 0.18 : -0.18);
    mark.position.set(x, ground(x, z), z);
    s.add(mark);
    prints.push(mark);
  }
  const red = new T.MeshStandardMaterial({ color: 0x650810, roughness: 0.43 });
  const drops = [
    0.6, 1.48, 2.25, 3.18, 3.95, 4.22, 5.04, 5.44, 7.5, 7.86, 8.72, 9.3,
  ].map((start, i) => {
    const group = new T.Group();
    for (let j = 0; j < 8; j++) {
      const m = new T.Mesh(new T.SphereGeometry(1, 14, 9), red);
      if (j) {
        m.position.set(
          Math.sin(j * 13 + i) * 0.096,
          0,
          Math.cos(j * 7 + i) * 0.084,
        );
        m.scale.set(0.012, 0.006, 0.009);
      }
      group.add(m);
    }
    return { group, start, i };
  });

  return {
    group: s,
    ground,
    trailX,
    update(t, x, z, injured, position) {
      const p = flakes.attributes.position;
      for (let i = 0; i < coords.length; i += 3)
        p.setXYZ(
          i / 3,
          (((coords[i] + t * 0.028) % 1) - 0.5) * 10,
          6 - ((coords[i + 1] * 6 + t * 0.67) % 6),
          coords[i + 2] * 19 - 13,
        );
      p.needsUpdate = true;

      contact.position.set(x, ground(x, z) + 0.044, z);
      prints.forEach((m, i) => {
        const f = 2 - (i - 4) * (injured ? 0.39 : 0.49);
        m.position.set(
          trailX(f) + (i % 2 ? 1 : -1) * (injured ? 0.17 : 0.18),
          ground(trailX(f), f),
          f,
        );
        m.visible = f > z + 0.22;
      });
      const scene = s,
        path = trailX;
      for (const { group, start, i } of drops) {
        if (!group.parent) scene.add(group);
        const age = t - start;
        group.visible = injured && age >= 0;
        const z =
            position(start) +
            (start < 6 ? 0.64 : -0.43 + 0.11 * Math.sin(i * 4)) -
            0.32 * Math.min(0.38, age),
          x =
            path(position(start)) -
            (start < 6 ? 0.28 : 0.11) +
            (start < 6 ? 0.06 : 0.14) * Math.sin(i * 2);
        const height = Math.max(0, 0.71 - 4.905 * age * age);
        group.position.set(x, ground(x, z) + 0.009 + height, z);
        const size = 0.025 + 0.026 * Math.min(1, Math.max(0, (age - 0.38) * 9));
        group.children[0].scale.set(size, height ? 0.048 : 0.009, size * 1.27);
        group.children.slice(1).forEach((m) => (m.visible = !height));
      }
    },
  };
}
