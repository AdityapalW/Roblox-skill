// Dead town: an overgrown, fenced-off town on the edge of a forest. city and crater rebuild, first used by episodes/echoes.
//   node assets/src/sets/dead-town.mjs
// One path runs down -Z through four zones. Keep the marks and the zone positions when the set is rebuilt properly
// (see DEAD_TOWN_HANDOFF.md): episodes are staged on them.
//   fence   z  40        chain-link fence across x, a cutout at x 0 to crawl through; outside is z > 40
//   street  z  34 … 0    road along z, two apartment blocks facing each other at z 18, a low wall at z 0
//   forest  z  -6 … -56  mossy ground, trunks either side of a 5 m wide path, a clearing at z -24
//   crater  centre (0, -75), rim radius 15 at y 0, floor radius 8 at y -2.5; the hut prop stands on the floor centre
import { T, mat, group, block, box, cyl, mesh, writeSet } from '../../../tools/asset-kit.mjs';
import { buildCity, makeDressing } from './dead-town-city.mjs';
import { buildCrater, dressHut } from './dead-town-crater.mjs';
import { addForestUnderstory, buildFence, buildGround, forestGrade } from './dead-town-ground.mjs';
import { addVehicles, parkedVehicles } from './dead-town-vehicles.mjs';

const g = group('dead-town');
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);
const moss = mat('art:dead-town-moss', '#4c6132');
const mud = mat('art:dead-town-basalt', '#5b4734'), concrete = mat('art:dead-town-concrete', '#7f7c72');
const bark = mat('weathered-bark', '#443e2e'), rust = mat('rust', '#73503c'), rust2 = mat('rust-dark', '#513928');
const dressing = makeDressing(g, rr, rnd);

buildGround(g,moss,rr,rnd);
buildFence(g,dressing);
buildCity(g,rr,rnd,dressing);
for (const {x,z,yaw,roof} of parkedVehicles) {
  const hoodX=x+.33*Math.cos(yaw)+1.15*Math.sin(yaw);
  const hoodZ=z+1.15*Math.cos(yaw)-.33*Math.sin(yaw);
  dressing.tree(x-.27,z-.36,rr(2.45,3.2),roof-.08);
  dressing.shrub(hoodX,roof*.63,hoodZ,.48,40);
  for(let n=0;n<9;n++) {
    const y=roof-n*.127;
    dressing.shrub(x-.81+Math.sin(n)*.11,y,z-.39,.23,11);
  }
}

// The low wall the sideways ground pulls toward. (The Ferris wheel stand was removed: owner, 2026-12-11.)
block(g,.5,1.6,9,-7.2,0,2,concrete);
block(g,.6,.12,9.2,-7.2,1.6,2,concrete);

// Existing forest route, with irregular trees at the city and crater transitions.
const forestTrees = [];
const echoMarks = [[-4.6,-30],[4.4,-35],[-3.6,-42]];
for (let i=0;i<166;i++) {
  const x=rr(-42,42),z=rr(-58,-4);
  if (Math.abs(x)<3.4 || Math.hypot(x,z+24)<6 || Math.hypot(x,z+75)<27 ||
      echoMarks.some(([px,pz])=>Math.hypot(x-px,z-pz)<1.4)) continue;
  dressing.tree(x,z,rr(6.2,12.5),forestGrade(x,z),Math.abs(x)<13);
  forestTrees.push([x,z]);
}
for (let i=0;i<208;i++) {
  const x=rr(-19,19),z=rr(-56,-6);
  if (Math.abs(x)<2.8 || Math.hypot(x,z+24)<4.5 || Math.hypot(x,z+75)<18) continue;
  if (i%3) dressing.shrub(x,forestGrade(x,z),z,rr(.38,1.13));
  else dressing.rubble(x,forestGrade(x,z),z,rr(.27,.88),mud);
}
cyl(g,.23,.31,2.2,-2.4,.26,-24.5,bark,8,[Math.PI/2,0,.4]);

buildCrater(g,rr,rnd,dressing);
for (let i=0;i<93;i++) {
  const a=i/93*Math.PI*2, k=rr(.94,1.06);
  const x=Math.sin(a)*72*k,z=Math.cos(a)*108*k-22;
  dressing.distantTree(x,z,rr(9,18));
}
for (let i=0;i<48;i++) {
  const a=i/48*Math.PI*2;
  if (Math.cos(a)>.48) continue;
  const radius=rr(27,36);
  dressing.tree(Math.sin(a)*radius,-75+Math.cos(a)*radius,rr(7,13),0,false);
}
// Staggered low-detail ranks dissolve into haze across the long views.
for(let row=0;row<5;row++) {
  for(let i=0;i<118;i++) {
    const a=(i+row*.25)/118*Math.PI*2, sk=rr(.95,1.05);
    const x=Math.sin(a)*(65+row*11)*sk;
    const z=Math.cos(a)*(97+row*13)*sk-27;
    if(z>36 && Math.abs(x)<12) continue;
    dressing.distantTree(x,z,rr(6.5,17.5),-.1);
  }
}
for(const [x,z,w,d] of [[-113,-27,67,270],[113,-27,67,270],[0,-154,161,28],[0,87,161,32]]) {
  const verge=new T.PlaneGeometry(w,d);
  const uv=verge.getAttribute('uv');
  for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*w/6,uv.getY(i)*d/6);
  mesh(g,verge,moss,[x,-.025,z],[-Math.PI/2,0,0]);
}
addForestUnderstory(dressing,forestTrees,rr,rnd);
dressHut(g,rr,rnd,dressing);
dressing.finish();

// Local pockets of mist preserve clear foreground textures and soften successive silhouettes.
const mist = mat('art:dead-town-mist', '#b8bdac', {
  opacity: .85, glow: '#7d8574', glowAmount: .36, side: T.DoubleSide,
});
mist.depthWrite = false;
for (const [x,y,z,width,height,yaw] of [
  [-3,.95,16,11,2.6,-.23], [2.5,.97,9,12,2.55,.34], [-1,1.65,1,19,4.2,-.21],
  [4,1.75,-8,24,4.1,.24], [1,2.7,-18,27,5.4,-.18],
  [23,1.22,19,6.7,2.9,.25], [23.9,1.12,11,8.2,2.4,-.21],
  [1,.92,-29,15,2.8,.37], [2,1.73,-39,26,3.85,-.29], [-1,1.25,-52,28,3.4,.24],
  [-12,2.8,-49,24,5.5,.53], [14,3.15,-61,32,6,.48], [2,3.25,-112,57,7.8,-.19],
  [-34,4.15,-104,51,10,.35], [37,4,-110,52,10.5,-.36], [0,4.8,-127,113,11,.09],
  [-28,7.6,-119,82,16,.31], [31,8.7,-128,92,17,-.28], [-64,5.6,-45,95,13,.96], [63,5.9,-54,100,13,-.96], [0,6.2,-141,146,14,-.06],
  [-4,-1.55,-82,18,2.1,.34], [4,-1.7,-84,16,2,-.18], [2,1.6,-94,30,4.1,.12],
  [8,2.55,-103,38,6.2,-.18], [-13,2.5,-103,28,5.4,.24],
]) mesh(g,new T.PlaneGeometry(width,height),mist,[x,y,z],[0,yaw,0]);

const set = await writeSet({ dir: 'dead-town', name: 'Dead Town · Overgrown City & Crater',
  tags: ['abandoned', 'overgrown', 'town', 'street', 'apartments', 'forest', 'fence', 'crater', 'exterior', 'jungle', 'ruins'],
  notes: 'Overgrown apartment district and flooded service lane. The crater keeps its dry north approach and hut floor, with eroded rock strata and a pool cut into the far side. One continuous route: fence at z 40, street, forest and crater centred at (0, -75).',
  lighting: 'Autumn Sunrise',
  marks: {
    outside: { p: [0, 0, 47], note: 'between the tracks outside the fence, facing it (ry = pi)' }, fence_gap: { p: [0, 0, 40.6], note: 'outside the cut chain-link opening' }, fence_in: { p: [0, 0, 37.5], note: 'just inside the fence' },
    sign: { p: [3, 0, 40.5], note: 'warning sign prop, faces +Z' }, street_top: { p: [0, 0, 32] }, car: { p: [-2.6, 0, 26], note: 'rusted car' }, shimmer_a: { p: [1.2, 0, 24], note: 'first shimmer, on the road' },
    street_mid: { p: [0, 0, 19], note: 'between the two blocks' }, echo: { p: [0, 0, 12], note: 'where the Echo stands, facing +Z' }, shimmer_b: { p: [0, 0, 15], note: 'shimmer in front of the Echo' },
    pull: { p: [-2, 0, 3], note: 'where the ground pulls, toward the wall at x -7' }, wall: { p: [-6.6, 0, 3], note: 'at the low wall' },
    forest_in: { p: [0, 0, -8] }, moss_can: { p: [0.8, 0, -15], note: 'the flat red can' }, camp: { p: [0, 0, -24], note: 'clearing, night camp' }, forest_out: { p: [0, 0, -52] },
    rim: { p: [0, 0, -59.5], note: 'top of the crater, facing the hut (ry = pi)' }, slope: { p: [0, -1.25, -63.5], note: 'half way down' }, hut_front: { p: [0, -2.5, -71.5], note: 'at the hut door' }, hut: { p: [0, -2.5, -75], note: 'hut prop, door to +Z' } },
  cameras: { 'Fence from outside': { p: [2.5, 1.6, 50], target: [0, 1.6, 40], focal: 24 }, 'Street down from the fence': { p: [0, 2.2, 36], target: [0, 5, 14], focal: 18 }, 'Street blocks low': { p: [-1.5, 1.2, 27], target: [2, 7, 16], focal: 18 },
    'Forest path': { p: [0, 1.6, -8], target: [0, 2.5, -24], focal: 22 }, 'Clearing': { p: [3.5, 1.5, -19.5], target: [0, 1, -24], focal: 24 },
    'Crater from the rim': { p: [0, 2.6, -55], target: [0, -1.5, -75], focal: 22 }, 'Hut door': { p: [0, -1, -66.5], target: [0, -1.2, -73], focal: 28 }, 'Crater back to the rim': { p: [0, -1.2, -72], target: [0, 0.8, -59.5], focal: 24 },
    'Fence · Cut wires': { p:[.66,.85,42.55], target:[.08,.62,40], focal:25 },
    'Fence · Tire tracks': { p:[-.35,1.63,51.5], target:[.35,.08,43.5], focal:24 },
    'Forest · Into the mist': { p:[.3,1.74,-17.6], target:[.1,2,-45], focal:23 },
    'City · Buried car': { p:[.62,1.46,30.55], target:[-2.65,1.9,25.8], focal:24 },
    'City · Overgrown avenue': { p: [3.3,1.72,28.6], target: [-3.55,4.6,12.8], focal: 24 },
    'City · Flooded service lane': { p: [23.4,1.35,29.3], target: [23,3.1,10.2], focal: 25 },
    'City · Rooftops': { p: [19,28,50], target: [0,7,1], focal: 24 },
    'Crater · Wish hut and pool': { p:[12.25,3.25,-64.2], target:[.45,-.48,-78.7], focal:25 },
    'Crater · Glowing bank': { p:[11.2,1.15,-86.7], target:[-.4,-1.1,-76.3], focal:26 },
    'Crater · Eroded rim': { p: [-8.1,4.1,-60.6], target: [.3,-1.5,-80], focal: 24 },
    'Crater · Bowl overview': { p: [8,25,-45], target: [0,-.5,-76.4], focal: 26 } },
  root: g });
set.lights = [
  {name:'Crater pool spill west',p:[-5.4,-2.06,-83.3],color:'#3fb6ff',power:34},
  {name:'Crater pool spill east',p:[5.5,-2.08,-83.1],color:'#35a8ff',power:36},
  {name:'Crater pool spill far bank',p:[.4,-1.97,-86.1],color:'#49c0ff',power:30},
];
await addVehicles(set);
