// A drool bubble for a sleeping face (episodes/lullaby).   node assets/src/props/drool-bubble.mjs
import { T, mat, group, mesh, writeProp } from '../../../tools/asset-kit.mjs';
const g = group('drool-bubble');
mesh(g, new T.SphereGeometry(0.06, 14, 10), mat('drool', '#bfe6ff', { rough: 0.15, opacity: 0.75, glow: '#9fd4ff', glowAmount: 0.25 }), [0, 0.06, 0]);
mesh(g, new T.SphereGeometry(0.014, 8, 6), mat('drool-shine', '#ffffff', { rough: 0.1 }), [0.022, 0.09, 0.045]);
await writeProp({ id: 'drool-bubble', label: 'Drool bubble', tags: ['drool', 'bubble', 'sleep'], notes: '12 cm ball. Place at a sleeping mouth.', root: g });
