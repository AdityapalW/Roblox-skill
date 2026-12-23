import * as T from "three";
const ease = T.MathUtils.smoothstep;
export function brace(p) {
  const sag = ease(p.time, 4.88, 6.68),
    catchStep = ease(p.time, 4.7, 5.55) - ease(p.time, 5.55, 6.55);
  p.rotation[0] += 0.11 + 0.14 * sag;
  p.rotation[2] -= 0.075 * catchStep;
  p.root.y -= 0.14 * sag;
  p.angles[0] += 0.51 * sag;
  p.angles[1] -= 0.18 * sag;
  p.angles[2] = -0.76 - 0.18 * sag;
  p.angles[3] = -0.21 - 0.81 * catchStep;
  p.angles[4] += 0.15 * sag;
}
const cache = new WeakMap();
function soldier(node) {
  const joints = [];
  for (const [name, amount] of [
    ["Left_Leg_04", 1],
    ["Right_Leg_05", -1],
    ["Left_Arm_02", -0.8],
    ["Right_Arm_03", 0.8],
  ]) {
    const b = node.getObjectByName(name);
    if (b) joints.push({ b, amount, rest: b.quaternion.clone() });
  }
  const shadow = new T.Mesh(
    new T.CircleGeometry(1, 14),
    new T.MeshBasicMaterial({
      color: 0x1c3046,
      transparent: true,
      opacity: 0.29,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  node.parent.add(shadow);
  const arrow = new T.Group();
  const shaft = new T.Mesh(
    new T.CylinderGeometry(0.014, 0.014, 0.87, 6),
    new T.MeshLambertMaterial({ color: 0x392923 }),
  );
  const feather = new T.Mesh(
    new T.ConeGeometry(0.047, 0.18, 5),
    new T.MeshLambertMaterial({ color: 0x612833 }),
  );
  feather.position.y = 0.34;
  arrow.add(shaft, feather);
  node.parent.add(arrow);
  return { joints, shadow, arrow, yaw: node.rotation.y };
}
const up = new T.Vector3(0, 1, 0),
  axis = new T.Vector3(1, 0, 0),
  q = new T.Quaternion(),
  v = new T.Vector3();
export function formation(prop, t, offset) {
  if (!prop?.node.visible) return;
  const { grid } = prop.def.formation;
  prop.node.updateMatrixWorld(true);
  const start = prop.T.vis.segs.find((s) => s.to)?.t0 ?? 0;
  const u = t - start;
  for (const [i, m] of prop.members.entries()) {
    const n = m.node;
    if (!cache.has(n)) cache.set(n, soldier(n));
    const { joints, shadow, arrow, yaw } = cache.get(n);
    v.copy(n.position).applyMatrix4(prop.node.matrixWorld);
    const x = T.MathUtils.clamp(v.x - offset + 41, 0, 27.99),
      z = T.MathUtils.clamp(v.z - 14, 0, 22.99);
    const j = Math.floor(z) * 29 + Math.floor(x);
    const row = (k) => T.MathUtils.lerp(grid[k], grid[k + 1], x % 1);
    const h =
      T.MathUtils.lerp(row(j), row(j + 29), z % 1) - prop.node.position.y;
    const flight = u - (1.63 + 0.059 * (i % 16));
    arrow.visible = flight > -0.42 && flight < 0.06;
    if (arrow.visible) {
      const dt = Math.min(flight, 0);
      arrow.position.set(
        n.position.x + dt * 2,
        h + 1.06 - dt * 4 - 4.9 * dt * dt,
        n.position.z - dt * 19,
      );
      arrow.quaternion.setFromUnitVectors(
        up,
        v.set(-2, 4 + 9.8 * dt, 19).normalize(),
      );
    }
    const fall = ease(u, 1.63 + 0.059 * (i % 16), 2.18 + 0.059 * (i % 16));
    const phase = 7.15 * u + m.phase,
      step = Math.sin(phase) * 0.34 * (1 - fall);
    n.position.y =
      h - 0.055 + 0.025 * Math.abs(Math.sin(phase)) * (1 - fall) + 0.13 * fall;
    n.rotation.set(
      fall * (i % 2 ? 1.48 : -1.44) + 0.08,
      yaw,
      0.15 * fall * Math.sin(i),
      "YXZ",
    );
    for (const { b, amount, rest } of joints)
      b.quaternion
        .copy(rest)
        .premultiply(
          q.setFromAxisAngle(axis, step * amount + 0.19 * fall * amount),
        );
    shadow.position.set(n.position.x, h + 0.024, n.position.z);
    shadow.scale.set(0.51, 0.32 + fall * 0.55, 1);
  }
}
