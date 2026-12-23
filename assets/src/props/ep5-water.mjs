// hose-water-arc: the stream from a garden hose that falls short (episodes/ep5, shot 35). Code-built, free.
//   node assets/src/props/ep5-water.mjs
// Local frame: the stream leaves the nozzle at (0, 1.019, -0.65) heading +Z, pitched 0.359 rad down (the nozzle's own angle in ep5),
// and falls on a parabola to the ground at (0, 0, 0.65): 1.30 m ahead, 1.019 m below. A see-through outer tube that widens as it
// falls, a brighter core so it reads at night (a little self-light, not a glowing beam), droplets round the last part and the landing,
// a small splash crown and a thin puddle on the ground. Place it with ry = the nozzle's heading and the start on the nozzle tip.
import { T, mat, group, mesh, writeProp } from '../../../tools/asset-kit.mjs';
const PI = Math.PI, P0 = 0.359, DROP = 1.019, RUN = 1.3, Z0 = -0.65;
const K = (DROP - Math.tan(P0) * RUN) / (RUN * RUN);                       // y(s) = DROP - tan(P0) s - K s², s = distance ahead
const at = s => new T.Vector3(0, DROP - Math.tan(P0) * s - K * s * s, Z0 + s);
const curve = new T.CatmullRomCurve3(Array.from({ length: 27 }, (_, i) => at(RUN * i / 26)));

// a tube along the curve whose radius grows from r0 to r1 (TubeGeometry is constant: push each ring out from its centre)
function taperTube(r0, r1, segs, radial) {
  const geo = new T.TubeGeometry(curve, segs, 1, radial, false), pos = geo.attributes.position, v = new T.Vector3();
  for (let i = 0; i <= segs; i++) { const t = i / segs, c = curve.getPointAt(t), r = r0 + (r1 - r0) * t;
    for (let j = 0; j <= radial; j++) { const k = i * (radial + 1) + j; v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c); pos.setXYZ(k, v.x, v.y, v.z); } }
  geo.computeVertexNormals(); return geo;
}
const g = group('hose-water-arc');
const shell = mat('ep5-water-shell', '#9fcfe8', { opacity: 0.62, glow: '#6fb8e0', glowAmount: 0.14, rough: 0.2, side: T.DoubleSide });   // toned down: brighter read as a light beam
const core = mat('ep5-water-core', '#d9f0fb', { opacity: 0.8, glow: '#b8e2f5', glowAmount: 0.22, rough: 0.15 });
const drop = mat('ep5-water-drop', '#cfeaf7', { opacity: 0.8, glow: '#a8d8ef', glowAmount: 0.2, rough: 0.15 });
const pool = mat('ep5-water-pool', '#8fb9cc', { opacity: 0.55, rough: 0.05 });
mesh(g, taperTube(0.03, 0.065, 64, 12), shell);
mesh(g, taperTube(0.014, 0.03, 64, 8), core);
// droplets: a loose cloud round the last third of the stream, and some thrown up round the landing
const R = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
for (let i = 0; i < 14; i++) { const s = RUN * (0.62 + 0.36 * R(i, 1)), p = at(s), r = 0.012 + 0.016 * R(i, 2);
  mesh(g, new T.SphereGeometry(r, 8, 6), drop, [p.x + (R(i, 3) - 0.5) * 0.18, p.y + (R(i, 4) - 0.3) * 0.12, p.z + (R(i, 5) - 0.5) * 0.12]); }
const L = at(RUN);
for (let i = 0; i < 10; i++) { const a = 2 * PI * R(i, 6), d = 0.06 + 0.2 * R(i, 7), r = 0.01 + 0.012 * R(i, 8);
  mesh(g, new T.SphereGeometry(r, 8, 6), drop, [Math.cos(a) * d, 0.03 + 0.16 * R(i, 9), L.z + Math.sin(a) * d * 0.8]); }
// splash crown: thin cones leaning out round the landing
for (let i = 0; i < 9; i++) { const a = 2 * PI * i / 9 + 0.3, h = 0.07 + 0.07 * R(i, 10);
  mesh(g, new T.ConeGeometry(0.018, h, 6), drop, [Math.cos(a) * 0.09, h / 2, L.z + Math.sin(a) * 0.09], [Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55]); }
// the puddle: a thin disc just above the ground (2 mm: no shared plane with the pavement)
mesh(g, new T.CylinderGeometry(0.32, 0.32, 0.004, 24), pool, [0, 0.002, L.z + 0.05]);
await writeProp({ id: 'hose-water-arc', label: 'Garden hose water stream, falling short onto the ground, with splash and puddle',
  tags: ['ep5', 'water', 'hose', 'stream', 'spray', 'splash', 'puddle', 'effect'],
  notes: 'Stream leaves the nozzle at local (0, 1.019, -0.65) heading +Z, 0.359 rad down; lands on the ground at (0, 0, 0.65). See-through, a little self-lit for night. Use ry = the nozzle heading and put the start on the nozzle tip (the engine recentres the model, so measure). Draft.',
  root: g });
