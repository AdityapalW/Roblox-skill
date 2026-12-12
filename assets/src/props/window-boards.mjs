// Planks nailed across a window (episodes/lullaby).   node assets/src/props/window-boards.mjs
import { mat, group, box, writeProp } from '../../../tools/asset-kit.mjs';
const g = group('window-boards'), wood = mat('plank', '#8a6238'), dark = mat('plank-dark', '#6e4b28'), nail = mat('nail', '#2b2b2e', { metal: 0.6, rough: 0.5 });
const plank = (y, tilt, m) => { box(g, 1.7, 0.2, 0.05, 0, y, 0, m, [0, 0, tilt]); for (const x of [-0.74, 0.74]) box(g, 0.05, 0.05, 0.03, x * Math.cos(tilt), y + x * Math.sin(tilt), 0.035, nail); };
plank(0.25, 0.06, wood); plank(0.62, -0.1, dark); plank(1.0, 0.12, wood); plank(1.35, -0.04, dark);
box(g, 1.7, 0.02, 0.02, 0, 0.01, 0, wood);   // keeps the base on y = 0
await writeProp({ id: 'window-boards', label: 'Boarded-up window planks', tags: ['window', 'boards', 'planks', 'nailed'], notes: 'Front faces +Z. 1.7 m wide, 1.5 m tall, 5 cm deep: stand it just in front of a window.', root: g });
