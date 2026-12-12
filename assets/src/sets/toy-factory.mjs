import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { OURS } from '../../../tools/library.mjs';
// The old Tick and Tune toy factory (episodes/lullaby): one dark hall, seen from inside, plus its front wall and name board
// from the street. Interior x −11..11, z −14..14, walls 8 m, with aged roof panels above the existing beams.
// The door (5 m wide, open) is in the +Z wall. The middle of the floor is left empty for the giant music box prop.
//   node assets/src/sets/toy-factory.mjs
import { T, mat, group, box, block, soft, cyl, mesh, plane, writeSet } from '../../../tools/asset-kit.mjs';
const upright = m => { const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); return m; };   // art slots come out upside down without this
const g = group('toy-factory');
const ground = mat('ground', '#3a3e52'), floor = mat('art:toy-factory-concrete', '#646866'), plank = mat('floor-line', '#363b3b'), wall = mat('art:toy-factory-painted-brick', '#535a5e'), pil = mat('pilaster', '#474e52'),
  brick = mat('front-brick', '#b5563e'), brickDark = mat('front-brick-dark', '#8a3e2c'), doorWood = mat('door', '#7a5434'), iron = mat('iron', '#2a2c33', { metal: 0.6, rough: 0.5 }),
  belt = mat('art:toy-factory-rubber', '#353a39'), steel = mat('art:toy-factory-metal', '#737b7b', { metal: 0.24, rough: 0.64 }), shelf = mat('shelf-wood', '#8a6444'), beam = mat('beam', '#5a463e'),
  fur = mat('art:toy-factory-plush', '#9c6944'), furLight = mat('bear-light', '#d2a878'), eye = mat('bear-eye', '#0e0e10'), bulb = mat('bulb', '#ffd9a0', { glow: '#ffb860', glowAmount: 1.6 }),
  pup = mat('puppet', '#d8532c'), pup2 = mat('puppet-2', '#f08a2c'), pupSkin = mat('puppet-wood', '#e2c08c'), string = mat('string', '#b9b2a2'), gold = mat('box-gold', '#d1a53a', { metal: 0.8, rough: 0.35 });

const ceiling = mat('Water-stained roof panels', '#3e4240');
const steelDark = mat('Painted machinery frame', '#333b40');
const warning = mat('Faded ochre safety paint', '#a17b39');
const seam = mat('Rough teddy stitching', '#624128');
const broken = mat('Dead bulb glass', '#4b4a44');
const exitRed = mat('Red status lamp', '#b24e39', {glow:'#ff4425',glowAmount:1.35});

function tiled(root, material, metres) {
  const point=new T.Vector3(), normal=new T.Vector3(), matrix=new T.Matrix3();
  root.updateMatrixWorld(true);
  root.traverse(object=>{
    if(!object.isMesh||object.material!==material)return;
    const {position,normal:normals,uv}=object.geometry.attributes;
    matrix.getNormalMatrix(object.matrixWorld);
    for(let i=0;i<position.count;i++){
      point.fromBufferAttribute(position,i).applyMatrix4(object.matrixWorld);
      normal.fromBufferAttribute(normals,i).applyMatrix3(matrix);
      if(Math.abs(normal.y)>.7)uv.setXY(i,point.x/metres,-point.z/metres);
      else uv.setXY(i,(Math.abs(normal.x)>.65?-point.z:point.x)/metres,point.y/metres);
    }
  });
}

// ground and floor
block(g, 120, 0.5, 120, 0, -0.5, 10, ground); block(g, 22, 0.03, 28, 0, 0, 0, floor);
for (let x = -10; x <= 10; x += 2) box(g, 0.04, 0.01, 28, x, 0.034, 0, plank);
// walls: back, sides, front with the door opening (x −2.5..2.5, 5 m high)
block(g, 22.6, 8, 0.3, 0, 0, -14.15, wall); for (const s of [-1, 1]) block(g, 0.3, 8, 28.6, s * 11.15, 0, 0, wall);
for (const s of [-1, 1]) { block(g, 8.5, 8, 0.3, s * 6.75, 0, 14.15, wall); block(g, 8.5, 8, 0.12, s * 6.75, 0, 14.36, brick); }
block(g, 5, 3, 0.3, 0, 5, 14.15, wall); block(g, 5, 3, 0.12, 0, 5, 14.36, brick);
for (let y = 0.6; y < 8; y += 0.6) for (const s of [-1, 1]) box(g, 8.5, 0.04, 0.02, s * 6.75, y, 14.43, brickDark);
for (let z = -12; z <= 12; z += 4) for (const s of [-1, 1]) block(g, 0.25, 8, 0.5, s * 10.95, 0, z, pil);
// door frame, the two leaves swung open into the hall, the name board outside
for (const s of [-1, 1]) block(g, 0.3, 5.2, 0.5, s * 2.65, 0, 14.2, iron); block(g, 5.6, 0.3, 0.5, 0, 5, 14.2, iron);
for (const s of [-1, 1]) { const leaf = group('leaf', g, [s * 2.5, 0, 14.0], [0, s * -1.25, 0]); block(leaf, 2.5, 4.9, 0.14, s * -1.25, 0.03, 0, doorWood); for (const y of [0.9, 2.5, 4.1]) box(leaf, 2.5, 0.16, 0.18, s * -1.25, y, 0, iron); }
box(g, 4.6, 2.3, 0.14, 0, 6.5, 14.48, doorWood); upright(plane(g, 4.2, 2.0, 0, 6.5, 14.56, mat('art:sign-tick-and-tune', '#2a1a12', { glow: '#ffffff', glowAmount: 0.35 })));
for (const s of [-1, 1]) { cyl(g, 0.04, 0.04, 0.6, s * 3.4, 5.5, 14.75, iron, 8, [Math.PI / 2, 0, 0]); mesh(g, new T.SphereGeometry(0.16, 10, 8), bulb, [s * 3.4, 5.4, 15.05]); }
// roof beams and hanging bulbs
for (let z = -12; z <= 12; z += 4) box(g, 22.6, 0.4, 0.4, 0, 7.7, z, beam); for (const x of [-5.5, 5.5]) box(g, 0.4, 0.4, 28, x, 7.75, 0, beam);
for (let i=0;i<7;i++)box(g,22.6,.12,3.96,0,8.12,(i-3)*4,ceiling);
for(const [x,z,lit] of [[-4,-8,true],[4,-8,false],[-4,0,false],[4,0,true],[-4,8,true],[4,8,false],[0,11,false],[0,-11,true]]){
  box(g,.018,1.58,.018,x,6.82,z,string);
  cyl(g,.095,.34,.13,x,6.01,z,iron,18);
  mesh(g,new T.SphereGeometry(.095,10,8),lit?bulb:broken,[x,5.93,z]);
  for(let i=0;i<6;i++){
    const angle=i*Math.PI/3;
    const bar=box(g,.012,.21,.012,x+.108*Math.cos(angle),5.91,z+.108*Math.sin(angle),iron);
    bar.rotation.z=.12*Math.cos(angle); bar.rotation.x=-.12*Math.sin(angle);
  }
  cyl(g,.114,.114,.016,x,5.809,z,iron,18);
}
for(const sign of [-1,1]){
  for(const z of [-9,-3,3,9]){
    box(g,.041,.08,1.06,sign*7.60,.049,z,warning);
    for(let i=0;i<5;i++)
      box(g,.047,.011,.095,sign*7.60,.095,z-.41+i*.19,steelDark,[0,sign*.42,0]);
  }
  box(g,.18,.42,.34,sign*10.94,1.43,10.82,steelDark);
  box(g,.19,.055,.056,sign*10.91,1.54,10.82,exitRed);
  for(const y of [.43,2.51])box(g,.026,.028,22,sign*10.98,y,-.48,iron);
}

// teddy bear, sitting, facing +Z (the door)
function bear(x, y, z, k = 1) {
  const b = group('bear', g, [x, y, z]); b.scale.setScalar(k);
  soft(b, 0.46, 0.44, 0.36, 0, 0.26, 0, fur, 0.1); soft(b, 0.26, 0.24, 0.03, 0, 0.25, 0.18, furLight, 0.08);
  soft(b, 0.4, 0.36, 0.36, 0, 0.66, 0.02, fur, 0.1); soft(b, 0.18, 0.13, 0.1, 0, 0.6, 0.21, furLight, 0.04); box(b, 0.06, 0.04, 0.02, 0, 0.64, 0.265, eye);
  for(let i=0;i<6;i++)box(b,.023,.009,.009,.025*Math.sin(i*.45),.19+i*.026,.199,seam,[0,0,.24]);
  for(const side of [-1,1]){
    cyl(b,.021,.021,.009,side*.10,.72,.221,eye,12,[Math.PI/2,0,0]);
    box(b,.007,.007,.004,side*.10+.005,.725,.226,steelDark);
  }
  for (const s of [-1, 1]) { box(b, 0.028, 0.033, 0.016, s * 0.1, 0.717, 0.202, eye); soft(b, 0.13, 0.13, 0.08, s * 0.17, 0.87, 0, fur, 0.04); soft(b, 0.15, 0.15, 0.3, s * 0.15, 0.09, 0.22, fur, 0.05); soft(b, 0.13, 0.3, 0.14, s * 0.29, 0.3, 0.05, fur, 0.05, [0, 0, s * 0.35]); box(b, 0.1, 0.1, 0.02, s * 0.15, 0.09, 0.375, furLight); }
}
// conveyor belts along both sides of the aisle, a row of bears on each
for (const s of [-1, 1]) {
  const x = s * 6.6;
  block(g, 1.5, 0.12, 21, x, 0.78, -0.5, belt); for (const e of [-0.72, 0.72]) block(g, 0.08, 0.16, 21, x + e, 0.8, -0.5, steel);
  for (let z = -10.5; z <= 9.6; z += 3) for (const e of [-0.6, 0.6]) block(g, 0.12, 0.78, 0.12, x + e, 0, z, steel);
  for (let z = -10.4; z <= 9.5; z += 0.9) box(g, 1.36, 0.01, 0.05, x, 0.905, z, steel);
  for (const z of [-11, 10]) cyl(g, 0.18, 0.18, 1.5, x, 0.78, z, steel, 12, [0, 0, Math.PI / 2]);
  for (let z = -9.8; z <= 9.4; z += 1.6) bear(x, 0.9, z);
}
// Belt drives, bolted faceplates and roller hardware stay clear of the main aisle.
for(const side of [-1,1]){
  const x=side*6.60;
  for(const z of [-9.9,9.25]){
    box(g,.37,.44,.57,x+side*.65,.51,z,steelDark);
    cyl(g,.16,.16,.28,x+side*.87,.51,z,steel,16,[0,0,Math.PI/2]);
    cyl(g,.062,.062,.038,x+side*1.025,.51,z,iron,12,[0,0,Math.PI/2]);
  }
  for(let i=0;i<14;i++){
    const z=-10+i*1.48;
    for(const xOffset of [-.72,.72])cyl(g,.024,.024,.011,x+xOffset,.958,z,iron,6);
  }
}
// shelves packed with little music boxes: both side walls and the back wall
const colours = ['#7a4a24', '#1d2a5c', '#8a1f2e', '#2f6b4a', '#6a3f8a', '#c08a2c'].map((c, i) => mat('mini-' + i, c));
let n = 0;
function miniBox(x, y, z, ry) { const m = group('mini', g, [x, y, z], [0, ry, 0]), c = colours[(n * 7 + (n >> 2)) % colours.length], w = 0.3 + (n % 3) * 0.05; n++;
  block(m, w, 0.2, 0.26, 0, 0, 0, c); box(m, w, 0.2, 0.02, 0, 0.3, -0.13, c, [-0.3, 0, 0]); cyl(m, 0.03, 0.03, 0.09, 0, 0.245, 0, gold, 6); }
for (const y of [1.3, 2.4, 3.5, 4.6, 5.7]) {
  for (const s of [-1, 1]) { block(g, 0.6, 0.08, 27, s * 10.65, y - 0.08, 0, shelf); for (let z = -13; z <= 13; z += 0.62) miniBox(s * 10.62, y, z, s * -Math.PI / 2); }
  block(g, 21, 0.08, 0.6, 0, y - 0.08, -13.7, shelf); for (let x = -10; x <= 10; x += 0.62) miniBox(x, y, -13.68, 0);
}
for (const s of [-1, 1]) for (let z = -13.4; z <= 13.4; z += 4.46) block(g, 0.6, 6, 0.1, s * 10.65, 0, z, shelf);
// a few big bears on the floor under the shelves
for (const [x, z, k] of [[-9.6, -12.4, 1.8], [9.5, -12.2, 1.6], [-9.4, 11.6, 1.5], [9.6, 6, 1.4], [-9.7, 2, 1.3]]) bear(x, 0.03, z, k);

// marionettes hanging in the air: strings run up to a crossbar that hangs from nothing
function puppet(x, y, z, ry, a, c) {
  const p = group('puppet', g, [x, y, z], [0, ry, a * 0.3]);
  box(p, 0.3, 0.42, 0.18, 0, 0, 0, c); box(p, 0.3, 0.08, 0.19, 0, 0.1, 0, pupSkin); soft(p, 0.3, 0.3, 0.28, 0, 0.4, 0, pupSkin, 0.05);
  for (const s of [-1, 1]) { box(p, 0.05, 0.05, 0.02, s * 0.07, 0.43, 0.145, eye); box(p, 0.09, 0.4, 0.09, s * 0.24, -0.02, 0, c, [0, 0, s * (0.5 + a)]); box(p, 0.1, 0.44, 0.1, s * 0.09, -0.44, 0.04 * s, c, [s * a * 0.6, 0, 0]); box(p, 0.02, 0.9, 0.02, s * 0.33, 0.62, 0, string); }
  box(p, 0.02, 0.5, 0.02, 0, 0.8, 0, string); box(p, 0.16, 0.03, 0.02, 0, 0.33, 0.145, mat('puppet-mouth', '#7a1f1f'));
  box(p, 0.8, 0.05, 0.07, 0, 1.08, 0, shelf); box(p, 0.07, 0.05, 0.5, 0, 1.08, 0, shelf);
  box(p, 0.3, 0.14, 0.3, 0, 0.6, 0, c);   // a little hat, not hair
}
[[-3.2, 4.6, 9, 0.2, 0.5], [0.4, 5.3, 8, -0.3, -0.4], [3.4, 4.3, 9.5, 0.1, 0.2], [-2.2, 5.6, 5, 0.5, -0.6], [2.4, 5.0, 4.5, -0.2, 0.7], [-4.4, 4.4, 1, 0.3, 0.3], [4.6, 5.4, 0.5, -0.4, -0.2],
 [-3.4, 5.2, -4, 0.1, 0.6], [3.2, 4.5, -4.6, -0.5, -0.5], [0, 5.8, -7, 0.2, 0.1], [-1.6, 4.9, -10, -0.2, 0.4], [2.2, 5.5, -10.5, 0.4, -0.3]].forEach(([x, y, z, ry, a], i) => puppet(x, y, z, ry, a, i % 2 ? pup2 : pup));

tiled(g,floor,4.2);
tiled(g,wall,2.65);
tiled(g,belt,1.0);

const set = await writeSet({ dir: 'toy-factory', name: 'Tick and Tune toy factory', tags: ['factory', 'toys', 'interior', 'horror', 'night', 'warehouse', 'music boxes', 'teddy bears', 'marionettes'],
  notes: 'Door in the +Z wall, open. Conveyor belts with seated teddy bears at x ±6.6, shelves of music boxes on three walls, marionettes hanging over the aisle. Weathered concrete, roof panels, partially lit pendants and worn conveyor machinery. The centre (0,0,0) is empty for the music-box-giant prop.',
  lighting: 'Blue Night',
  marks: { outside: { p: [0, 0, 22], note: 'on the street facing the door (ry = pi)' }, door: { p: [0, 0.03, 12.5], note: 'just inside the door' }, aisle: { p: [0, 0.03, 8] }, box_front: { p: [0, 0.03, 4.4], note: 'in front of the giant music box' },
    box_left: { p: [-4.2, 0.03, 1.5] }, behind_box: { p: [0.5, 0.03, -5.2], note: 'hidden behind the music box lid' }, corner: { p: [4.4, 0.03, -3.2], note: 'where Lullaby comes round the box' }, floor: { p: [-1.5, 0.03, 6] } },
  cameras: { 'Factory from the door': { p: [0, 2.2, 13], target: [0, 2.6, 0], focal: 16 }, 'Factory front outside': { p: [0, 1.8, 27], target: [0, 4.2, 14], focal: 20 }, 'Factory conveyor bears': { p: [-4.6, 1.5, 9.5], target: [-6.6, 1.3, 2], focal: 24 },
    'Factory shelves': { p: [-3, 2.2, 5], target: [-10.6, 3.6, -2], focal: 20 }, 'Factory marionettes': { p: [0, 1.4, 11.5], target: [0, 5.2, 4], focal: 18 }, 'Factory music box high': { p: [0, 6.5, 7], target: [0, 1.4, 0], focal: 20 } },
  root: g });
set.lights = [
  {name:'Cold door spill',p:[0,3.1,12.5],color:'#97bdf8',power:48},
  {name:'West conveyor pendant',p:[-4,5.35,8],color:'#ffd3a2',power:102},
  {name:'East aisle pendant',p:[4,5.35,0],color:'#ffcc9b',power:105},
  {name:'West rear pendant',p:[-4,5.35,-8],color:'#ffe3b8',power:85},
  {name:'Rear obscured glow',p:[0,5.30,-11],color:'#e5bd8d',power:62},
  {name:'Conveyor warning light',p:[7.9,1.25,-6.3],color:'#ff492b',power:8},
  {name:'Front sign light',p:[0,5.90,15.7],color:'#ffd1a0',power:24},
];
await writeFile(join(OURS,'sets',set.dir,'set.json'),JSON.stringify(set,null,1)+'\n');
