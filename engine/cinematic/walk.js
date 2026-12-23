import * as T from "three";
const { sin, cos, PI } = Math;
function limp(t) {
  const u = Math.min(6.88, t),
    c = u % 1.72;
  return 2 * Math.floor(u / 1.72) + (c < 1.1 ? c / 1.1 : 1 + (c - 1.1) / 0.62);
}
export function walkPose(
  t,
  {
    start = [0, 0, 2],
    heading = 0,
    pace = 1,
    injured = false,
    curve,
    lowInsert = false,
  } = {},
  trail,
) {
  const time = Math.max(0, t * pace),
    steps = (u) => (injured ? limp(u) : u / 0.64),
    position = (u) => 2 - steps(u) * (injured ? 0.39 : 0.49);
  const path =
    trail?.trailX ??
    (curve === "winter"
      ? (z) => 0.49 * sin(0.24 * z) + Math.max(0, -z - 6) * 0.18 * sin(0.18 * z)
      : () => 0);
  const z = position(time),
    x = path(z),
    y = trail?.ground(x, z) ?? 0,
    phase = PI * steps(time),
    load = Math.max(0, sin(phase)) ** 2,
    stop = T.MathUtils.smoothstep(time, 6.3, 6.88);
  const stride = cos(phase) * (injured ? 0.25 * (1 - stop) : 0.31);
  const world = (a, b, c) =>
    new T.Vector3(a, b, c - 2)
      .applyAxisAngle(new T.Vector3(0, 1, 0), heading)
      .add(new T.Vector3(...start));
  const camera = injured
    ? [x - 0.74 + 0.08 * time, 0.91, z + 5.85 - 0.24 * time]
    : [
        x - 0.78 + 0.09 * time,
        0.86 + 0.014 * sin(2 * phase),
        z + 6.1 - 0.32 * time,
      ];
  const low = injured && lowInsert && time >= 4 && time < 6;
  trail?.update(time, x, z, injured, position);
  return {
    phase,
    time,
    center: world(x, y, z),
    eye: world(...(low ? [x - 0.58, 0.42, z + 1.96] : camera)),
    target: low
      ? world(x - 0.22, 0.25, z + 0.76)
      : world(x, injured ? 1.34 : 1.46, z - (injured ? 0.2 : 0.19)),
    root: world(
      x + (injured ? 0.097 * sin(phase) - 0.045 : 0.047 * sin(phase)),
      y -
        (trail ? 0.125 : 0) -
        (injured
          ? 0.07 * load + 0.05 * stop + 0.015 * sin(5 * time)
          : 0.024 * cos(2 * phase)),
      z,
    ),
    rotation: injured
      ? [
          0.12 + 0.065 * load,
          heading + PI + 0.085 * cos(phase),
          -0.07 - 0.086 * load,
        ]
      : [
          0,
          heading +
            PI +
            Math.atan((path(z + 0.1) - path(z - 0.1)) * 5) +
            0.05 * sin(phase),
          0,
        ],
    angles: injured
      ? [
          stride,
          -stride * 0.81,
          -0.37 + 0.04 * stride,
          0.08 + 0.55 * stride,
          0.21 + 0.07 * load,
        ]
      : [
          stride,
          -stride,
          -stride * 0.68,
          stride * 0.68,
          0.06 + 0.035 * sin(phase),
        ],
  };
}
export function applyWalk(a, p) {
  a.root.position.copy(p.root);
  a.root.rotation.set(...p.rotation, "YXZ");
  a.rig.body.position.set(0, 0, 0);
  a.rig.body.rotation.set(0, 0, 0);
  const names = [
    "Left_Leg_04",
    "Right_Leg_05",
    "Left_Arm_02",
    "Right_Arm_03",
    "Head_01",
  ];
  for (const [j, b] of a.rig.bones) {
    const i = names.indexOf(b.bone.name);
    if (j === "torso" || i >= 0) b.bone.quaternion.copy(b.rest);
    if (i >= 0)
      b.bone.quaternion.premultiply(
        new T.Quaternion().setFromAxisAngle(
          new T.Vector3(1, 0, 0),
          p.angles[i],
        ),
      );
    if (a.shoulder[j]) b.bone.position.copy(a.shoulder[j].rest);
  }
  a.gaitPhase = p.phase;
  a.cloth?.(p.time, p.phase);
}
