// Town-law signs for episodes/lullaby: a board on a post, face from assets/art/<name>.png (assets/src/art/lullaby_signs.py).
//   node assets/src/props/sign-town-law.mjs      writes sign-town-law and sign-sleepovers
import { mat, group, block, box, plane, writeProp } from '../../../tools/asset-kit.mjs';
const upright = m => { const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); return m; };   // art slots come out upside down without this
for (const [id, label, base] of [['sign-town-law', 'Town law sign: bedtime lights out 8:00 PM', '#f4f1e6'], ['sign-sleepovers', 'Notice sign: sleepovers are banned', '#f6c21c']]) {
  const g = group(id), post = mat('post-' + id, '#6b6f76', { rough: 0.6, metal: 0.4 }), back = mat('back-' + id, '#3a3d44');
  block(g, 0.1, 1.5, 0.1, 0, 0, 0, post); block(g, 0.5, 0.06, 0.5, 0, 0, 0, post);
  box(g, 1.36, 1.04, 0.06, 0, 2.0, 0.06, back);
  upright(plane(g, 1.28, 0.96, 0, 2.0, 0.095, mat('art:' + id, base)));
  await writeProp({ id, label, tags: ['sign', 'street', 'law', 'lullaby'], notes: 'Front faces +Z. 2.5 m tall, board 1.3 x 1 m at head height. Face art: assets/art/' + id + '.png.', root: g });
}
