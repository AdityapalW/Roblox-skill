// Small things for episodes/lullaby:  music-notes (float round Lullaby), plush-sheep (Dex's), dino-hood (Dex's headwear).
//   node assets/src/props/lullaby-extras.mjs
import { T, mat, group, box, block, soft, cyl, mesh, writeProp } from '../../../tools/asset-kit.mjs';
{ // a loose ring of blocky music notes, glowing white and pink; ride it "on" Lullaby's body and spin it slowly
  const g = group('music-notes'), white = mat('note-white', '#ffffff', { glow: '#ffffff', glowAmount: 0.9 }), pink = mat('note-pink', '#ff9ad0', { glow: '#ff7ac0', glowAmount: 0.9 });
  const note = (a, r, y, m, two) => { const n = group('n', g, [Math.sin(a) * r, y, Math.cos(a) * r], [0, a, 0.2]);
    soft(n, 0.13, 0.1, 0.05, 0, 0, 0, m, 0.04, [0, 0, 0.4]); box(n, 0.025, 0.32, 0.03, 0.055, 0.17, 0, m);
    if (two) { soft(n, 0.13, 0.1, 0.05, 0.24, 0.04, 0, m, 0.04, [0, 0, 0.4]); box(n, 0.025, 0.32, 0.03, 0.295, 0.21, 0, m); box(n, 0.27, 0.05, 0.03, 0.175, 0.34, 0, m, [0, 0, 0.16]); } else box(n, 0.12, 0.05, 0.03, 0.11, 0.3, 0, m, [0, 0, -0.5]); };
  [[0, 1.1, 0.6, white, 1], [1.3, 1.3, 1.5, pink, 0], [2.4, 1.0, 0.2, white, 0], [3.5, 1.25, 1.1, pink, 1], [4.6, 1.05, 1.9, white, 0], [5.6, 1.35, 0.85, pink, 0]].forEach(n => note(...n));
  box(g, 0.01, 0.01, 0.01, 0, 0.005, 0, white); for (const [x, z] of [[-1.7, -1.7], [1.7, 1.7]]) box(g, 0.01, 0.01, 0.01, x, 0.005, z, white);
  await writeProp({ id: 'music-notes', label: 'Floating music notes (white and pink)', tags: ['music', 'notes', 'lullaby', 'effect'], notes: 'Six notes in a ring about 2.6 m across and 2.2 m tall. Put it on a figure at chest height and spin it slowly about y.', root: g });
}
{ // a white plush sheep
  const g = group('plush-sheep'), wool = mat('wool', '#f6f4ee', { rough: 1 }), face = mat('sheep-face', '#2a2a2e'), eye = mat('sheep-eye', '#ffffff');
  soft(g, 0.34, 0.24, 0.24, 0, 0.22, 0, wool, 0.09); soft(g, 0.16, 0.15, 0.15, 0, 0.3, 0.17, face, 0.04); soft(g, 0.18, 0.08, 0.12, 0, 0.385, 0.14, wool, 0.03);
  for (const x of [-0.045, 0.045]) { box(g, 0.03, 0.03, 0.01, x, 0.32, 0.248, eye); box(g, 0.05, 0.03, 0.07, x * 2.4, 0.34, 0.15, face); }
  for (const [x, z] of [[-0.1, 0.07], [0.1, 0.07], [-0.1, -0.07], [0.1, -0.07]]) block(g, 0.06, 0.11, 0.06, x, 0, z, face);
  await writeProp({ id: 'plush-sheep', label: 'White plush sheep', tags: ['sheep', 'plush', 'toy', 'sleep'], notes: 'Faces +Z. 0.43 m tall, 0.34 m wide.', grip: { at: [0, 0.34, 0], r: [0, 0, 0] }, root: g });
}
{ // dinosaur hood: an open-faced green hood with back spikes and white teeth over the brow. HEAD units: the inside is 1 wide.
  const g = group('dino-hood'), green = mat('dino', '#3fae4a'), dark = mat('dino-dark', '#2a7d34'), tooth = mat('tooth', '#ffffff'), eye = mat('dino-eye', '#141414');
  // the cast's head is 1 wide and 0.76 tall, so the hood's inside is 0.96 x 0.8
  box(g, 1.16, 0.16, 1.3, 0, 0.88, 0.05, green); box(g, 1.16, 0.8, 0.1, 0, 0.4, -0.55, green); for (const s of [-1, 1]) box(g, 0.1, 0.8, 1.06, s * 0.53, 0.4, -0.02, green);
  box(g, 0.9, 0.22, 0.36, 0, 0.93, 0.56, green);   // snout over the brow
  for (let i = 0; i < 5; i++) box(g, 0.1, 0.13, 0.06, (i - 2) * 0.19, 0.76, 0.7, tooth);
  for (const s of [-1, 1]) { box(g, 0.16, 0.14, 0.04, s * 0.3, 0.97, 0.745, tooth); box(g, 0.08, 0.08, 0.05, s * 0.3, 0.97, 0.755, eye); }
  for (let i = 0; i < 3; i++) box(g, 0.12, 0.22 - i * 0.03, 0.24, 0, 1.05 - i * 0.02, 0.25 - i * 0.32, dark);
  for (let i = 0; i < 2; i++) box(g, 0.12, 0.22, 0.16, 0, 0.6 - i * 0.32, -0.66, dark);
  box(g, 0.01, 0.01, 0.01, 0, 0.005, 0, green);
  await writeProp({ id: 'dino-hood', label: 'Green dinosaur hood (onesie hood with teeth and spikes)', tags: ['dinosaur', 'hood', 'onesie', 'headwear', 'pyjamas'],
    notes: 'Headwear, HEAD units: the opening is 0.96 wide and 0.8 tall for the cast head (1 wide, 0.76 tall), face side open on +Z, base at the chin line. On a 0.63 m wide head: h 0.8, held on the head with offset [0, -0.26, -0.03].', root: g });
}
