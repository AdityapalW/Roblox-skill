import * as T from 'three';
import { clamp, type Entity, type V } from './project';

export const cameraPresets = ['locked', 'dolly-in', 'dolly-out', 'truck', 'arc', 'crane', 'tracking', 'whip-pan', 'reveal'] as const;
export const cameraVelocities = ['constant', 'ease-in', 'ease-out', 'ease-in-out', 'whip'] as const;
type Velocity = typeof cameraVelocities[number];
type Cue<T> = { at: number; value: T };

export type CameraDirection = {
  preset?: typeof cameraPresets[number];
  amount?: number;
  velocity?: Velocity;
  path?: V[];
  aim?: Cue<V>[];
  rotation?: Cue<V>[];
  orientation?: 'look-at' | 'absolute';
  focal?: Cue<number>[];
  focus?: Cue<number>[];
  sensorHeight?: number;
  tracking?: { actor: string; lag?: number; position?: number; aim?: number };
  /** Layered operator shake: 0 = subtle dialogue (~6 mm, 0.15°), 1 = energetic (~50 mm, 1.25°). Seeded, film-time deterministic. */
  handheld?: { amount: number; seed?: number };
  /** Focus pulls between cues use a quintic (smootherstep) ease instead of linear. */
  rackEase?: boolean;
};

// Body drift (~0.17 Hz), operator correction (~0.8 Hz) and fine vibration (~2.7 Hz), never white noise.
function shake(time: number, seed: number, axis: number) {
  const phase = (k: number) => ((Math.sin((seed + 1) * 12.9898 + axis * 78.233 + k * 37.719) * 43758.5453) % 1) * Math.PI * 2;
  return .5 * Math.sin(time * 2 * Math.PI * (.17 + axis * .013) + phase(1))
    + .35 * Math.sin(time * 2 * Math.PI * (.79 + axis * .041) + phase(2))
    + .15 * Math.sin(time * 2 * Math.PI * (2.71 + axis * .113) + phase(3));
}

const UP = new T.Vector3(0, 1, 0);
const velocity: Record<Velocity, (t: number) => number> = {
  constant: t => t,
  'ease-in': t => t * t,
  'ease-out': t => 1 - (1 - t) ** 3,
  'ease-in-out': t => t ** 3 * (10 + t * (-15 + 6 * t)),
  whip: t => {
    const f = clamp((t - .15) / .52, 0, 1);
    return f ** 3 * (10 + f * (-15 + 6 * f));
  },
};

function cue<T, U>(keys: Cue<T>[] | undefined, time: number, fallback: U, convert: (value: T) => U, blend: (a: U, b: U, t: number) => U): U {
  if (!keys?.length) return fallback;
  const index = keys.findIndex(key => key.at > time);
  if (index === 0) return convert(keys[0].value);
  if (index < 0) return convert(keys[keys.length - 1].value);
  const a = keys[index - 1], b = keys[index];
  return blend(convert(a.value), convert(b.value), (time - a.at) / (b.at - a.at));
}

function presetPath(p: T.Vector3, target: T.Vector3, preset: CameraDirection['preset'], amount: number) {
  const forward = target.clone().sub(p).normalize();
  const right = new T.Vector3().crossVectors(forward, UP).normalize();
  if (!right.lengthSq()) right.set(1, 0, 0);
  switch (preset) {
    case 'dolly-in': return [p, p.clone().addScaledVector(forward, amount)];
    case 'dolly-out': return [p, p.clone().addScaledVector(forward, -amount)];
    case 'truck': return [p, p.clone().addScaledVector(right, amount)];
    case 'arc': return Array.from({ length: 5 }, (_, i) =>
      p.clone().sub(target).applyAxisAngle(UP, amount * i / 4).add(target));
    case 'crane': return [p, p.clone().addScaledVector(UP, amount * .45).addScaledVector(forward, -amount * .25),
      p.clone().addScaledVector(UP, amount).addScaledVector(forward, -amount * .65)];
    case 'reveal': return [p, p.clone().addScaledVector(right, amount * .6).addScaledVector(forward, amount * .15),
      p.clone().addScaledVector(right, amount).addScaledVector(forward, amount * .55).addScaledVector(UP, amount * .12)];
    default: return [p];
  }
}

const vector = (p: V) => new T.Vector3(...p);
const rotation = (r: V) => new T.Quaternion().setFromEuler(new T.Euler(...r));

export function compileCameraDirection(entity: Entity, direction: CameraDirection) {
  const { preset = 'locked', amount = preset === 'arc' ? .65 : preset === 'whip-pan' ? .9 : 1,
    velocity: profile = preset === 'whip-pan' ? 'whip' : preset === 'tracking' ? 'constant' : 'ease-in-out' } = direction;
  const anchor = vector(entity.p), baseAim = vector(entity.target ?? [0, 0, 0]);
  const points = direction.path?.map(vector) ?? presetPath(anchor, baseAim, preset, amount);
  const path = points.length > 2 ? new T.CatmullRomCurve3(points) : undefined;
  if (path) {
    path.arcLengthDivisions = Math.max(200, points.length * 20);
    path.updateArcLengths();
  }
  const whip = preset === 'whip-pan' ? [{ at: 0, value: entity.r },
    { at: 1, value: [entity.r[0], entity.r[1] + amount, entity.r[2]] as V }] : undefined;

  return (time: number, start: number, end: number, positionAt: (id: string, time: number) => V | undefined) => {
    const t = clamp((time - start) / Math.max(.001, end - start), 0, 1);
    const travel = velocity[profile](t);
    const p = path ? path.getPointAt(travel) : points[0].clone().lerp(points.at(-1)!, travel);
    const target = cue(direction.aim, t, baseAim.clone(), vector, (a, b, f) => a.lerp(b, f));
    if (direction.tracking) {
      const { actor, lag = .12, position = 1, aim = 1 } = direction.tracking;
      const origin = positionAt(actor, start);
      const current = positionAt(actor, clamp(time - lag, start, end));
      if (origin && current) {
        const displacement = vector(current).sub(vector(origin));
        p.addScaledVector(displacement, position);
        target.addScaledVector(displacement, aim);
      }
    }
    const r = cue(direction.rotation ?? whip, direction.rotation ? t : travel, rotation(entity.r), rotation, (a, b, f) => a.slerp(b, f));
    const focal = cue(direction.focal, t, entity.focal ?? 33, n => n, T.MathUtils.lerp);
    const focus = cue(direction.focus, t, entity.focus ?? 5, n => n,
      direction.rackEase ? (a, b, f) => T.MathUtils.lerp(a, b, velocity['ease-in-out'](f)) : T.MathUtils.lerp);
    if (direction.handheld) {
      const { amount, seed = 0 } = direction.handheld;
      const move = .006 + .044 * amount, turn = T.MathUtils.degToRad(.15 + 1.1 * amount);
      const forward = target.clone().sub(p).normalize();
      const side = new T.Vector3().crossVectors(forward, UP).normalize();
      p.addScaledVector(side, shake(time, seed, 0) * move).addScaledVector(UP, shake(time, seed, 1) * move * .7);
      r.multiply(new T.Quaternion().setFromEuler(new T.Euler(shake(time, seed, 2) * turn, shake(time, seed, 3) * turn, shake(time, seed, 4) * turn * .4)));
    }
    return { p, target, r, focal, focus, sensorHeight: direction.sensorHeight ?? 24 };
  };
}

export function verticalFov(focal: number, sensorHeight = 24) {
  return T.MathUtils.radToDeg(2 * Math.atan(sensorHeight / (2 * focal)));
}
