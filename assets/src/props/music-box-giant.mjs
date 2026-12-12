// The carousel-sized music box (episodes/lullaby), in two props so the top can spin:
//   music-box-giant       the drum, legs and the open lid standing up at the back (fixed)
//   music-box-giant-top   the turning stage: brass pegs with thumb-sized pyjama kids twirling, one peg empty at the front-left,
//                         tiny Dex in green with a dino hood right at the front. Put it "on" the base at offset [0, 1.3, 0], spinAxis y.
//   music-box-giant-top-empty   the same stage with the pegs bare (after the kids are freed)
//   node assets/src/props/music-box-giant.mjs
import { T, mat, group, box, soft, cyl, mesh, writeProp } from '../../../tools/asset-kit.mjs';
const wood = mat('art:lullaby-indigo-lacquer', '#233959', { rough: .57 }), dark = mat('mb-dark', '#19263b'), gold = mat('mb-gold', '#b48b47', { metal: 0.62, rough: 0.38 }), felt = mat('mb-felt', '#2b4068'),
  mirror = mat('mb-mirror', '#778d9e', { rough: 0.34, metal: .53, glow: '#566b86', glowAmount: .15 }), skin = mat('mb-skin', '#f0c8a0', { glow: '#f0c8a0', glowAmount: 0.25 }), green = mat('mb-green', '#3fae4a'), greenDark = mat('mb-green-dark', '#2a7d34');
const brassWear=mat('Bright worn brass edge','#d0a562',{metal:.66,rough:.28});
const iron=mat('Oiled black iron','#383232',{metal:.67,rough:.42});
function ring(root, material, radius, width, p, rotation) {
  return mesh(root,new T.TorusGeometry(radius,width,9,72),material,p,rotation);
}
function scroll(root, points, thickness=.018) {
  const line=new T.CatmullRomCurve3(points.map(x=>new T.Vector3(...x)));
  return mesh(root,new T.TubeGeometry(line,24,thickness,6,false),gold);
}
{
  const g = group('music-box-giant');
  cyl(g, 2.5, 2.5, 1.0, 0, 0.7, 0, wood, 64); cyl(g, 2.6, 2.6, 0.12, 0, 0.2, 0, dark, 64); cyl(g, 2.6, 2.6, 0.1, 0, 1.2, 0, gold, 64);
  for(const [y,r] of [[.23,2.573],[.31,2.525],[1.08,2.519],[1.211,2.568]])ring(g,brassWear,r,.018,[0,y,0],[Math.PI/2,0,0]);
  for(let i=0;i<14;i++){
    const a=i/14*Math.PI*2;
    const panel=group('Pressed brass ornament',g,[Math.sin(a)*2.473,.70,Math.cos(a)*2.473],[0,a,0]);
    soft(panel,.585,.65,.075,0,0,0,gold,.033);
    soft(panel,.495,.554,.071,0,0,.014,dark,.028);
    for(const side of [-1,1]){
      scroll(panel,[[0,-.215,.057],[side*.126,-.116,.061],[side*.143,.04,.059],
        [side*.101,.169,.059],[side*.027,.126,.057],[side*.051,.057,.062]],.012);
      for(const y of [-.247,.245])cyl(panel,.017,.017,.011,side*.228,y,.053,brassWear,9,[Math.PI/2,0,0]);
    }
    ring(panel,brassWear,.038,.007,[0,-.129,.065],[0,0,0]);
  }
  for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * Math.PI * 2; cyl(g, 0.22, 0.16, 0.14, Math.sin(a) * 2.2, 0.07, Math.cos(a) * 2.2, gold, 10); }
  // the lid, wide open: a round lid standing nearly upright behind the stage, mirror inside
  const lid = group('lid', g, [0, 1.25, -2.5], [-0.22, 0, 0]);
  cyl(lid, 2.5, 2.5, 0.16, 0, 2.5, -0.08, wood, 28, [Math.PI / 2, 0, 0]); cyl(lid, 2.3, 2.3, 0.02, 0, 2.5, 0.01, mirror, 28, [Math.PI / 2, 0, 0]); cyl(lid, 2.55, 2.55, 0.06, 0, 2.5, -0.17, gold, 28, [Math.PI / 2, 0, 0]);
  for (const x of [-1.2, 1.2]) box(g, 0.3, 0.2, 0.2, x, 1.3, -2.45, gold);   // hinges
  // A cast-metal center medallion and worn mirror rim.
  ring(lid,brassWear,2.30,.020,[0,2.50,.016],[0,0,0]);
  ring(lid,gold,2.415,.036,[0,2.50,.021],[0,0,0]);
  for(let i=0;i<48;i++) {
    const a=i*Math.PI*2/48;
    cyl(lid,.019,.019,.016,Math.cos(a)*2.466,2.50+Math.sin(a)*2.466,.012,brassWear,10,[Math.PI/2,0,0]);
  }
  cyl(lid,.248,.248,.025,0,3.71,.022,gold,32,[Math.PI/2,0,0]);
  ring(lid,brassWear,.196,.012,[0,3.71,.041],[0,0,0]);
  for(const side of [-1,1])scroll(lid,[[0,3.57,.048],[side*.114,3.66,.05],[side*.121,3.78,.05],[0,3.86,.048]],.013);
  // Stepped collar and bow-shaped key.
  cyl(g,.224,.224,.086,2.48,.70,0,iron,32,[0,0,Math.PI/2]);
  cyl(g,.158,.158,.129,2.55,.70,0,gold,28,[0,0,Math.PI/2]);
  cyl(g,.079,.084,.70,2.88,.7,0,brassWear,24,[0,0,Math.PI/2]);
  for(const y of [.47,.93])ring(g,gold,.184,.039,[3.23,y,0],[0,Math.PI/2,0]);
  soft(g,.133,.185,.22,3.23,.70,0,gold,.05);
  for (const x of [-3.35, 3.35]) box(g, 0.0004, 0.0004, 0.0004, x*1.00143, 0.0002, 3.6048, dark); box(g, 0.0004, 0.0004, 0.0004, 0, 0.0002, 3.6048, dark);
  await writeProp({ id: 'music-box-giant', label: 'Carousel-sized music box: drum and open lid', tags: ['music box', 'giant', 'carousel', 'factory', 'lullaby'],
    notes: 'Front faces +Z. Drum 5 m across, top at 1.25 m; the open lid stands behind to about 6 m. The stage is a separate prop: music-box-giant-top at offset [0, 1.3, 0].', root: g });
}
// a thumb-sized dancer: blocky kid in pyjamas, arms out, one leg lifted (0.42 m so it reads on screen)
function dancer(parent, a, r, colour, colour2, hood) {
  const d = group('dancer', parent, [Math.sin(a) * r, 0.42, Math.cos(a) * r], [0, a, 0]), pj = mat('pj-' + colour, colour), pj2 = mat('pj-' + colour2, colour2);
  box(d, 0.05, 0.14, 0.06, -0.035, 0.07, 0, pj); box(d, 0.05, 0.14, 0.06, 0.035, 0.09, 0.03, pj, [-0.5, 0, 0]);
  box(d, 0.14, 0.15, 0.08, 0, 0.215, 0, pj); box(d, 0.14, 0.03, 0.082, 0, 0.215, 0, pj2);
  box(d, 0.05, 0.14, 0.05, -0.12, 0.26, 0, pj, [0, 0, -1.1]); box(d, 0.05, 0.14, 0.05, 0.12, 0.26, 0, pj, [0, 0, 1.1]);
  box(d, 0.13, 0.13, 0.13, 0, 0.36, 0, skin);
  if (hood) { box(d, 0.15, 0.06, 0.15, 0, 0.42, -0.005, pj); box(d, 0.15, 0.13, 0.03, 0, 0.36, -0.075, pj); for (const s of [-1, 1]) box(d, 0.02, 0.13, 0.14, s * 0.07, 0.36, -0.01, pj);
    for (let i = 0; i < 3; i++) box(d, 0.03, 0.05, 0.035, 0, 0.465 - i * 0.012, 0.03 - i * 0.05, pj2); box(d, 0.04, 0.04, 0.12, 0, 0.16, -0.1, pj, [0.5, 0, 0]); }
  else box(d, 0.134, 0.035, 0.134, 0, 0.415, 0, mat('mb-cap', '#5a4632'));   // a flat nightcap band, not hair
}
function stage(id, kids) {
  const g = group(id);
  cyl(g, 2.25, 2.25, 0.1, 0, 0.05, 0, felt, 28); cyl(g, 2.3, 2.3, 0.04, 0, 0.02, 0, gold, 64);
  ring(g,brassWear,2.245,.015,[0,.065,0],[Math.PI/2,0,0]);
  ring(g,gold,2.105,.007,[0,.103,0],[Math.PI/2,0,0]);
  cyl(g, 0.5, 0.6, 0.12, 0, 0.16, 0, mat('mb-glow', '#f2a23a', { glow: '#f2a23a', glowAmount: 0.8 }), 16);   // centre plinth (top at 0.22)
  const colours = [['#4f7fd9', '#f2f2f2'], ['#e06aa0', '#ffffff'], ['#f0c23a', '#d96a2a'], ['#8a5fd0', '#e8e0ff'], ['#e05a4a', '#ffffff'], ['#35b0b8', '#f2f2f2'], ['#f08a3a', '#fff2c0'], ['#6aa0e0', '#1f3a7a']];
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2, r = 1.75;
    cyl(g, 0.03, 0.03, 0.32, Math.sin(a) * r, 0.26, Math.cos(a) * r, gold, 8); cyl(g, 0.09, 0.09, 0.02, Math.sin(a) * r, 0.41, Math.cos(a) * r, gold, 10);
    cyl(g,.066,.081,.037,Math.sin(a)*r,.117,Math.cos(a)*r,iron,16);
    ring(g,brassWear,.073,.008,[Math.sin(a)*r,.404,Math.cos(a)*r],[Math.PI/2,0,0]);
    if (!kids || i === 9) continue;                                  // peg 9 (front-left) stays empty
    if (i === 0) dancer(g, a, r, '#3fae4a', '#2a7d34', true); else dancer(g, a, r, ...colours[i - 1]);
  }
  return g;
}
await writeProp({ id: 'music-box-giant-top', label: 'Giant music box: spinning stage with tiny pyjama dancers', tags: ['music box', 'giant', 'dancers', 'pegs', 'lullaby'],
  notes: 'Put on music-box-giant at offset [0, 1.3, 0] and spin about y. 10 brass pegs at radius 1.75; nine tiny kids (0.42 m), the green one with a dino hood at the front (+Z), the peg to its left empty. Centre plinth top at 0.22.', root: stage('music-box-giant-top', true) });
await writeProp({ id: 'music-box-giant-top-empty', label: 'Giant music box: stage with bare pegs', tags: ['music box', 'giant', 'pegs', 'lullaby'], notes: 'Same as music-box-giant-top without the dancers.', root: stage('music-box-giant-top-empty', false) });
