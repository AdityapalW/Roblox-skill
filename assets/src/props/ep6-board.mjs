// The ep6 turn board (art drawn by assets/src/art/ep6_board.py): a framed blackboard hung on the corner market wall.
//   node assets/src/props/ep6-board.mjs
import { mat, group, block, box, plane, writeProp } from '../../../tools/asset-kit.mjs';
const upright = m => { const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); return m; };   // art slots come out upside down without this
for (const id of ['ep6-turn-board', 'ep6-turn-board-liam']) { const g = group(id), wood = mat('ep6-board-wood', '#5b3a22');
  block(g, 1.7, 1.2, 0.06, 0, 0, 0, wood);
  upright(plane(g, 1.6, 1.1, 0, 0.6, 0.035, mat('art:' + id, '#24302a')));
  box(g, 1.7, 0.06, 0.12, 0, 0.03, 0.05, wood);   // chalk ledge
  await writeProp({ id, label: id.endsWith('liam') ? 'Turn board, LIAM chalked under FRIDAY' : 'Turn board: a blackboard of whose turn it is each day', tags: ['ep6', 'board', 'chalk', 'sign'],
    notes: 'Front faces +Z, 1.7 x 1.2 m, back on -Z: hang it on a wall about 1.2 m up. Art: assets/art/' + id + '.png. Draft.', root: g }); }
