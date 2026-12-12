// Echoes hero creature. Run this file to rebuild only echo-figure.
import { T, group, mat, mesh, writeProp } from '../../../tools/asset-kit.mjs';

const root = group('Echo');
const skin = mat('art:echo-weathered-skin', '#424438', { rough: 0.73 });
const cloth = mat('art:echo-torn-linen', '#575c51', { rough: 0.92, side: T.DoubleSide });
const hollow = mat('Echo eye and mouth recesses', '#121710', { rough: 0.92 });
const pale = mat('Echo pale eyes', '#b5bb99', { rough: 0.43, glow: '#8e986e', glowAmount: 0.18 });
const fiber = mat('Echo dry fibers', '#686652', { rough: 0.93 });
const vec = p => new T.Vector3(...p);

function grid(rows, cols, sample, material) {
  const pos = [], uv = [], index = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      sample(i / cols, j / rows).toArray(pos, pos.length);
      uv.push(i / cols, 1 - j / rows);
      if (i < cols && j < rows) {
        const a = j * (cols + 1) + i, b = a + cols + 1;
        index.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return mesh(root, g, material);
}

// Continuous elliptical cross sections supply the bends, knuckles and tendon ridges.
function sweep(points, material = skin, rows = 30, cols = 24, detail = 0.08, axis = [1, 0, 0]) {
  const curve = new T.CatmullRomCurve3(points.map(p => vec(p.slice(0, 3))));
  const guide = vec(axis);
  grid(rows, cols, (u, v) => {
    const t = Math.min(1 - 1e-7, v);
    const scaled = t * (points.length - 1);
    const i = Math.floor(scaled), mix = scaled - i;
    const rx = T.MathUtils.lerp(points[i][3], points[i + 1][3], mix);
    const ry = T.MathUtils.lerp(points[i][4], points[i + 1][4], mix);
    const tangent = curve.getTangent(t);
    const forward = new T.Vector3().crossVectors(tangent, guide).normalize();
    const side = new T.Vector3().crossVectors(forward, tangent).normalize();
    const a = u * Math.PI * 2;
    const relief = 1 + detail * (0.53 * Math.cos(a * 5 + Math.sin(v * 9)) +
      0.29 * Math.sin(v * 79 + a * 3) + 0.18 * Math.cos(a * 12 - v * 71));
    return curve.getPoint(t).addScaledVector(side, Math.cos(a) * rx * relief)
      .addScaledVector(forward, Math.sin(a) * ry * relief);
  }, material);
}

function oval(at, radii, material, angle = 0) {
  const piece = mesh(root, new T.SphereGeometry(1, 24, 16), material, at, [0, 0, angle]);
  piece.scale.set(...radii);
  return piece;
}

// Hips sit back while the rib cage and skull project forward.
sweep([
  [.41, 1.89, -.43, .02, .02], [.38, 2.08, -.4, .25, .20],
  [.23, 2.33, -.29, .21, .21], [.01, 2.62, -.09, .25, .26],
  [-.23, 2.80, .12, .34, .28], [-.43, 2.80, .34, .27, .22],
  [-.48, 2.68, .46, .02, .02],
], skin, 50, 44, .11, [0, 0, 1]);
sweep([
  [-.29, 2.73, .28, .12, .14], [-.44, 2.78, .43, .14, .13],
  [-.55, 2.76, .60, .11, .12], [-.55, 2.78, .67, .02, .02],
], skin, 22, 24, .12);

const head = [-.56, 2.92, .65];
grid(54, 64, (u, v) => {
  const longitude = u * Math.PI * 2, latitude = v * Math.PI;
  const sphereX = -Math.sin(latitude) * Math.sin(longitude);
  const sphereY = Math.cos(latitude);
  const sphereZ = Math.sin(latitude) * Math.cos(longitude);
  const cheekbone = 1 + .10 * Math.exp(-((sphereY + .12) ** 2) / .018);
  const jaw = 1 - Math.max(0, -sphereY - .12) * .45;
  const x = sphereX * .207 * cheekbone * jaw;
  const y = sphereY * .34;
  const wrinkle = .007 * Math.sin(v * 96 + Math.cos(u * 25) * 1.5) * Math.sin(latitude);
  const sockets = Math.max(0, sphereZ) * .05 * Math.exp(-(((Math.abs(x) - .084) / .046) ** 2 + ((y + .068) / .054) ** 2));
  return vec([head[0] + x + y * .10, head[1] + y, head[2] + sphereZ * .217 - y * .22 - sockets + wrinkle]);
}, skin);

for (const side of [-1, 1]) {
  const x = head[0] + side * .083;
  oval([x, 2.853, .833], [.042, .023, .022], hollow, side * .29);
  oval([x - side * .002, 2.854, .853], [.020, .007, .005], pale, side * .42);
  sweep([[x - .047, 2.87, .816, .006, .006], [x, 2.89, .85, .014, .011],
    [x + .044, 2.87, .815, .006, .005]], skin, 11, 12, .13, [0, 1, 0]);
}
oval([-.575, 2.722, .827], [.064, .037, .008], hollow, -.13);
sweep([[-.626, 2.728, .822, .004, .004], [-.57, 2.753, .865, .010, .008],
  [-.514, 2.725, .83, .004, .004]], skin, 16, 12, .1, [0, 1, 0]);

const arms = [
  [[-.46, 2.75, .28, .025, .025], [-.60, 2.74, .30, .14, .15], [-.79, 2.50, .37, .13, .125], [-.88, 2.06, .48, .086, .086],
    [-.99, 1.56, .53, .085, .075], [-1.03, 1.31, .65, .083, .076], [-1.20, 1.04, .72, .093, .05],
    [-1.28, .78, .78, .064, .035], [-1.28, .72, .78, .013, .012]],
  [[-.22, 2.79, .22, .033, .032], [-.10, 2.74, .29, .152, .145], [-.06, 2.47, .43, .116, .11], [.02, 1.89, .50, .078, .077],
    [.06, 1.50, .53, .083, .081], [-.04, 1.18, .66, .063, .068], [-.25, .81, .83, .086, .058],
    [-.34, .50, .87, .080, .043], [-.36, .44, .89, .018, .016]],
];
for (const path of arms) {
  sweep(path, skin, 50, 28, .14);
  const [x, y, z] = path.at(-2);
  for (let finger = 0; finger < 5; finger++) {
    const spread = (finger - 2) * .043, thumb = finger === 4;
    const length = thumb ? .33 : .45 + .06 * Math.sin(finger * 1.3);
    const tip = Math.max(.025, y - length);
    sweep([
      [x + spread * .67, y + .075, z, .026, .023],
      [x + spread * 1.28, y - .07, z + .055, .021, .019],
      [x + spread * 1.60 - .02, tip + .09, z + .073, .011, .011],
      [x + spread * 1.18 - .045, tip, z + .086, .0015, .002],
    ], skin, 19, 12, .12);
  }
}

const legs = [
  [[.32, 2.10, -.42, .19, .17], [.23, 1.86, -.24, .154, .15], [-.03, 1.56, .04, .119, .114],
    [-.22, 1.30, .24, .108, .091], [-.14, .98, .04, .082, .079], [.03, .43, -.24, .062, .061],
    [.10, .11, -.39, .092, .087]],
  [[.52, 2.17, -.41, .19, .19], [.66, 1.91, -.39, .163, .158], [.72, 1.35, -.14, .107, .099],
    [.71, 1.16, -.12, .112, .094], [.70, .75, -.23, .085, .075], [.69, .31, -.15, .058, .067],
    [.69, .11, -.09, .091, .089]],
];
for (const [legIndex, path] of legs.entries()) {
  const [x, , z] = path.at(-1);
  sweep([...path, [x, .059, z + .041, .060, .051]], skin, 54, 28, .12);
  const turn = legIndex === 0 ? -.19 : .03;
  sweep([[x, .109, z - .065, .064, .053], [x + turn * .20, .075, z + .05, .108, .055],
    [x + turn * .73, .049, z + .18, .128, .045],
    [x + turn, .034, z + .22, .08, .027]], skin, 23, 22, .10);
  for (let i = -1; i <= 1; i++) {
    sweep([[x + turn * .64 + i * .054, .049, z + .14, .042, .038],
      [x + turn + i * .079, .031, z + .28, .035, .028],
      [x + turn * 1.25 + i * .109, .019, z + .36 - Math.abs(i) * .03, .002, .003]], skin, 16, 12, .09);
  }
}

// Drawn-tight bedding follows the back and tears around the shoulders.
const spine = new T.CatmullRomCurve3([
  vec([-.47, 2.97, .44]), vec([-.26, 3.035, .16]), vec([.03, 2.92, -.10]),
  vec([.30, 2.63, -.27]), vec([.50, 2.27, -.44]),
]);
grid(42, 42, (u, v) => {
  const side = u * 2 - 1;
  const p = spine.getPoint(v);
  const tear = Math.pow(Math.abs(side), 4);
  const width = .33 * Math.sin(v * 2.45 + .45);
  p.x += side * width;
  p.y -= (side * side) * (.07 + .39 * Math.sin(Math.PI * v)) + tear * (.07 * Math.sin(v * 59) + .035 * Math.cos(v * 123));
  p.y += .019 * Math.cos(u * 51 + v * 7) * (.6 + .4 * tear);
  p.z -= .09 * Math.abs(side) + .032 * Math.sin(u * 30 - v * 11);
  return p;
}, cloth);

for (let i = 0; i < 17; i++) {
  const v = .22 + i * .040;
  const side = i % 2 ? 1 : -1;
  const p = spine.getPoint(v);
  const x = p.x + side * .31 * Math.sin(v * 2.45 + .45);
  const y = p.y - .07 - .39 * Math.sin(Math.PI * v) - .07 * Math.sin(v * 59);
  const z = p.z - .09;
  const length = .20 + .55 * (Math.sin(i * 2.32) * .5 + .5) ** 2;
  sweep([[x, y, z, .012, .009], [x + side * .04, y - length * .34, z + .02, .008, .005],
    [x + Math.sin(i) * .09, y - length * .74, z + .06, .005, .003],
    [x + Math.cos(i) * .12, y - length, z + .10, .001, .001]], i % 3 ? fiber : cloth, 18, 8, .14);
}
sweep([[.54, 2.24, -.60, .026, .018], [.73, 1.54, -.62, .023, .014], [.84, .62, -.56, .015, .01],
  [.91, .13, -.52, .011, .008], [1.00, .018, -.79, .008, .007],
  [1.23, .016, -1.01, .001, .001]], cloth, 37, 12, .12);

const bounds = new T.Box3().setFromObject(root);
const center = bounds.getCenter(new T.Vector3());
const scale = 3.3 / (bounds.max.y - bounds.min.y);
for (const piece of root.children) {
  piece.position.sub(vec([center.x, bounds.min.y, center.z])).multiplyScalar(scale);
  piece.scale.multiplyScalar(scale);
}
await writeProp({
  id: 'echo-figure',
  label: 'Echo · hunched creature in torn grey linen',
  tags: ['echoes', 'creature', 'sheet', 'horror'],
  notes: '3.3 m, +Z forward, floor-centred. Posed mesh for the existing Echo prop sway. Weathered skin and linen artwork embedded.',
  root,
});
