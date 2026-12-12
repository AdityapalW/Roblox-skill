// A plain wooden wall shelf (episodes/lullaby).   node assets/src/props/wall-shelf.mjs
import { mat, group, box, writeProp } from '../../../tools/asset-kit.mjs';
const g = group('wall-shelf'), wood = mat('shelf', '#9a6a3a'), dark = mat('bracket', '#5c3d1f');
box(g, 1.2, 0.05, 0.3, 0, 0.225, 0, wood);
for (const x of [-0.45, 0.45]) { box(g, 0.05, 0.2, 0.05, x, 0.1, -0.12, dark); box(g, 0.05, 0.05, 0.22, x, 0.175, -0.02, dark); }
await writeProp({ id: 'wall-shelf', label: 'Wooden wall shelf', tags: ['shelf', 'bedroom', 'wood'], notes: 'Front faces +Z, back edge against the wall. Top of the plank is 0.25 m above the base.', root: g });
