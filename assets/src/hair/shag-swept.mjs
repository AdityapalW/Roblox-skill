// Hair "shag-swept": a shaggy cap with a fringe swept from the character's right down to their left, pointed side
// and back locks, and one cowlick. Built from reference-catalog/cast/specs/H01-spiky-tufts-blond.md.
//   node assets/src/hair/shag-swept.mjs
// Units while building: HEAD (head cube width = 1), origin at the head centre, +Y up, +Z the face, +X the
// character's LEFT. The file is saved with its lowest point on y = 0; `grip.at` is where the head centre is, so
// engine/hair.js can seat it on any cast head. Wear it with a cast entry: { "id": "liam", "hair": "hair-shag-swept" }.
import { T, mat, group, mesh, soft, writeProp } from '../../../tools/asset-kit.mjs';

const g = group('hair-shag-swept');
const HAIR = mat('hair', '#F0DC2E', { rough: 0.8 }), CREASE = mat('hair-crease', '#D2B81A', { rough: 0.85 });
const rad = d => d * Math.PI / 180;

// a flat pointed lock: base `w` wide on the head, `len` long, its tip pushed `lean` sideways in its own plane.
// yaw = which way its outside faces (0 front, 90 character's left, 180 back, -90 right); flare tips the point off the head.
function blade(root, yaw, len, w, { lean = 0, flare = 8, thick = 0.045, m = HAIR, roll = 0 } = {}) {
  const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(lean + w * 0.12, -len * 0.55); s.lineTo(lean, -len); s.lineTo(lean - w * 0.2, -len * 0.5); s.closePath();
  const geo = new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }); geo.translate(0, 0, -thick / 2);
  const o = mesh(g, geo, m, root); o.rotation.order = 'YXZ'; o.rotation.set(rad(-flare), rad(yaw), rad(roll)); return o;
}
// a tapered, bent horn along a list of points (the cowlick)
function horn(points, r0, m = HAIR, sides = 6) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), N = 8, pos = [], idx = [];
  const fr = curve.computeFrenetFrames(N, false);
  for (let i = 0; i <= N; i++) { const c = curve.getPointAt(i / N), r = r0 * (1 - i / N) ** 0.8; for (let k = 0; k < sides; k++) { const a = k / sides * Math.PI * 2, v = c.clone().addScaledVector(fr.normals[i], Math.cos(a) * r).addScaledVector(fr.binormals[i], Math.sin(a) * r); pos.push(v.x, v.y, v.z); } }
  for (let i = 0; i < N; i++) for (let k = 0; k < sides; k++) { const a = i * sides + k, b = i * sides + (k + 1) % sides, c = a + sides, d = b + sides; idx.push(a, b, c, b, d, c); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); const flat = geo.toNonIndexed(); flat.computeVertexNormals(); flat.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(flat.attributes.position.count * 2), 2));
  return mesh(g, flat, m);
}

// 1. the cap, hugging the head: a faceted dome over the top (it also covers the forehead behind the fringe) and two
// rounded masses for the sides and back, flush with each other so no seam shows
const dome = mesh(g, new T.SphereGeometry(1, 14, 9).toNonIndexed(), HAIR, [0, 0.27, 0.0]); dome.scale.set(0.57, 0.345, 0.59); dome.geometry.computeVertexNormals();
soft(g, 1.11, 0.58, 0.845, 0, 0.31, -0.1425, HAIR, 0.22);         // top, sides down to ear level, back of the head
soft(g, 1.112, 0.65, 0.32, 0, 0.125, -0.406, HAIR, 0.13);           // lower back, to just above the nape

// 2. fringe: six chunky wedges of unequal length, all swept toward the character's left, lowest at the left end.
// A darker layer of four wide wedges behind fills the gaps.
const F = 0.545;
for (const [x, len, w, lean] of [[-0.34, 0.30, 0.30, 0.07], [-0.08, 0.33, 0.30, 0.08], [0.18, 0.37, 0.30, 0.08], [0.42, 0.38, 0.26, 0.05]])
  blade([x, 0.40, F - 0.03], 0, len, w, { lean, flare: 4, roll: 10, m: CREASE });
for (const [x, len, w, lean, flare] of [[-0.45, 0.30, 0.20, 0.06, 7], [-0.28, 0.40, 0.25, 0.09, 8], [-0.07, 0.36, 0.24, 0.10, 8], [0.12, 0.45, 0.26, 0.11, 9], [0.31, 0.41, 0.24, 0.09, 9], [0.46, 0.47, 0.20, 0.05, 8]])
  blade([x, 0.41, F], 0, len, w, { lean, flare, roll: 14 });

// 3. side locks: short points in front of the ear, ending at ear level; the right side a little longer
blade([0.538, 0.18, 0.31], 90, 0.19, 0.22, { lean: 0.03, flare: 3 });
blade([0.538, 0.12, 0.12], 90, 0.15, 0.20, { lean: 0.02, flare: 3 });
blade([-0.538, 0.20, 0.33], -90, 0.26, 0.22, { lean: -0.04, flare: 4 });
blade([-0.538, 0.13, 0.14], -90, 0.20, 0.20, { lean: -0.03, flare: 3 });

// 4. back: a ragged nape, five points of different lengths hanging just inside the cap's lower edge
for (const [x, len, w, lean] of [[-0.42, 0.16, 0.22, 0.03], [-0.21, 0.25, 0.24, -0.02], [0.01, 0.18, 0.24, 0.03], [0.22, 0.27, 0.24, -0.03], [0.42, 0.14, 0.22, -0.02]])
  blade([x, -0.17, -0.55], 180, len, w, { lean, flare: 3 });

// 5. the cowlick: one short leaf-shaped flick at the front of the crown, right of centre, pointing up and forward.
// Two tiny flicks break the outline of the dome.
horn([[-0.17, 0.575, 0.19], [-0.175, 0.66, 0.23], [-0.18, 0.725, 0.30]], 0.065);
horn([[-0.04, 0.59, -0.12], [-0.03, 0.635, -0.16], [-0.02, 0.66, -0.20]], 0.045);
horn([[0.22, 0.555, 0.02], [0.25, 0.60, 0.00], [0.28, 0.62, -0.03]], 0.04);

// save: lowest point on y = 0; grip.at = the head centre in the saved model
g.updateMatrixWorld(true);
const lowest = new T.Box3().setFromObject(g).min.y, root = group('hair-shag-swept'); g.position.y = -lowest; root.add(g);
await writeProp({ id: 'hair-shag-swept', label: 'Hair: shaggy swept fringe with cowlick', tags: ['hair', 'spiky', 'short', 'fringe', 'cowlick'],
  notes: 'Hair, not a held prop. HEAD units (head cube width = 1); grip.at is the head centre. Front faces +Z, fringe swept to the character\'s left, cowlick right of centre. Wear with cast { "hair": "hair-shag-swept", "hairColor": "#F0DC2E" }.',
  grip: { at: [0, +(-lowest).toFixed(4), 0], r: [0, 0, 0] }, root });
