import * as T from "three";
const V = T.Vector3,
  step = T.MathUtils.smoothstep,
  sin = Math.sin;
// Apply after sampling the base clip. Restore before the next mixer sample.
export function recoil(
  rig,
  boneMap,
  t,
  { scale = 1, yaw = 0, center = 0 } = {},
) {
  const bone = (n) => {
    const key = boneMap[n] ?? n,
      b = typeof key === "string" ? rig.getObjectByName(key) : key;
    if (!b) throw Error("Recoil needs " + n);
    return b;
  };
  const head = bone("head25_21"),
    jaw = bone("jaw_0126_8"),
    root = bone("neck_0114_58"),
    mid = bone("neck_0619_51");
  const chain = [];
  for (let b = head.parent; b; b = b.parent) {
    if (b.isBone || b === root || b === mid)
      chain.push([b, b.position.clone()]);
    if (b === root) break;
  }
  if (chain.at(-1)?.[0] !== root) throw Error("Missing cervical chain");
  const restore = [head, jaw, ...chain.map(([b]) => b)].map((b) => {
    let p = b.position.clone(),
      q = b.quaternion.clone(),
      s = b.scale.clone();
    return () => {
      b.position.copy(p);
      b.quaternion.copy(q);
      b.scale.copy(s);
    };
  });
  const skull = head.scale.clone(),
    up = new V(0, 1, 0);
  rig.updateWorldMatrix(true, true);
  const axis = new V(1, 0, 0).applyAxisAngle(up, yaw);
  function pitch(b, a) {
    const local = axis
      .clone()
      .applyQuaternion(
        b.parent.getWorldQuaternion(new T.Quaternion()).invert(),
      );
    b.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(local, a));
    b.updateMatrixWorld(true);
  }
  const pos = (b) => b.getWorldPosition(new V());
  // Gather, draw back, hang at full tension, whip forward, kick back.
  const drawBack = step(t, 1.55, 4.29),
    snap = step(t, 4.82, 5.18),
    kick = step(t, 5.18, 5.45) - 0.56 * step(t, 5.45, 5.91),
    tension = drawBack - snap,
    compression = step(t, 4.13, 4.58) * (1 - step(t, 4.91, 5.14)),
    release = step(t, 5.08, 5.22),
    heat =
      (0.18 + 0.68 * step(t, 0.58, 4.2)) * (1 - 0.61 * compression) +
      0.14 * release,
    blast = Math.min(1, Math.max(0, (t - 5.14) / 0.65)),
    inhale = step(t, 0, 2.6) - step(t, 3.3, 5.64);
  const pulse = 1 + 0.06 * sin(29 * t) + 0.032 * sin(47 * t);
  const neck = bone("neck_0114_58");
  const yawAxis = new V(0, 1, 0).applyQuaternion(
    neck.parent.getWorldQuaternion(new T.Quaternion()).invert(),
  );
  neck.quaternion.premultiply(
    new T.Quaternion().setFromAxisAngle(
      yawAxis,
      -(pos(head).x - center) / (15 * scale),
    ),
  );
  neck.updateMatrixWorld(true);
  pitch(
    neck,
    0.62 - 0.17 * inhale - 0.42 * tension + 0.12 * snap - 0.21 * kick,
  );
  pitch(
    bone("neck_0619_51"),
    -0.45 + 0.23 * inhale + 1.04 * tension - 0.32 * snap + 0.44 * kick,
  );
  head.scale.copy(skull).multiplyScalar(1.16);
  const faceAxis = new V(0, 1, 0).applyQuaternion(
    head.parent.getWorldQuaternion(new T.Quaternion()).invert(),
  );
  head.quaternion.premultiply(
    new T.Quaternion().setFromAxisAngle(faceAxis, -0.15 * (1 - heat)),
  );
  pitch(head, -0.21 + 0.13 * heat - 0.73 * tension + 0.22 * snap - 0.27 * kick);
  pitch(
    jaw,
    0.14 + 0.38 * heat - 0.18 * compression + 0.32 * snap - 0.12 * kick,
  );
  const thrust = new V(
    0,
    1.74 * tension - 0.68 * snap + 1.34 * kick,
    -3.65 * tension + 1.6 * snap - 2.22 * kick,
  );
  thrust.applyAxisAngle(up, yaw).multiplyScalar(scale);
  for (const [b, rest] of chain) {
    const delta = thrust
      .clone()
      .multiplyScalar(1 / chain.length)
      .applyMatrix3(
        new T.Matrix3().setFromMatrix4(b.parent.matrixWorld).invert(),
      );
    b.position.copy(rest).add(delta);
  }
  neck.updateMatrixWorld(true);

  return {
    heat,
    release,
    blast,
    pulse,
    mouth: pos(head).lerp(pos(jaw), 0.65),
    reset() {
      restore.forEach((f) => f());
      rig.updateWorldMatrix(true, true);
    },
  };
}
