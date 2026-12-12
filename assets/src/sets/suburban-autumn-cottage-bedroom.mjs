import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { OURS } from '../../../tools/library.mjs';
import { T, box, cyl, group, mat, mesh, soft, writeSet } from '../../../tools/asset-kit.mjs';

const room = group('Suburban Autumn cottage bedroom');
// A small diffuse bounce term keeps the enclosed set legible with the skill's exterior light presets.
const lit = (name,color,options={}) => mat(name,color,{glow:color,glowAmount:.43,...options});
const textured = (name,color,options={})=>lit('art:autumn-cottage-'+name,color,options);
const cream = lit('Warm ivory limewash', '#e3d6b0');
const paper = textured('paper', '#ddd4b1');
const stem = lit('Wallpaper stems', '#a4a785');
const wood = lit('Honey oak trim', '#9a6941');
const darkWood = lit('Old oak beams', '#654934');
const floor = ['#936640','#a1744d','#9b6e45','#a67850'].map((c,i)=>textured('oak-'+i,c,{glowAmount:.24}));
const sage = lit('Painted sage sash', '#647b59');
const blue = textured('curtain', '#627f84', {side:T.DoubleSide});
const linen = textured('linen', '#eee7d5', {side:T.DoubleSide});
const printBase = textured('quilt', '#c7bc98', {side:T.DoubleSide});
const printGreen = lit('Quilt leaves', '#63704a', {side:T.DoubleSide});
const printRed = lit('Quilt flowers', '#a4543b', {side:T.DoubleSide});
const rust = lit('Rust pillow', '#a3543c');
const weave = lit('Woven cane', '#c29862');
const brass = mat('Aged brass', '#9a7d42', {metal:.34,rough:.58});
const shade = mat('Ochre lampshade', '#c4a46e', {glow:'#dfb36a',glowAmount:.16,side:T.DoubleSide});
const glass = mat('Clear window glass','#d4e6df',{opacity:.08,rough:.14,side:T.DoubleSide});
const sashX = 2/1.16, halfSash = .70/1.16;
const sill = (3.90-3.31)/1.05, lintel = (5.60-3.31)/1.05;
const sashHeight = lintel-sill, sashMid = (lintel+sill)/2;

box(room,5.19,.13,5.18,0,-.07,0,darkWood);
for(let i=0;i<23;i++){
  const x=(i-11)*.222;
  for(const [length,z] of i%2?[[2.02,-1.55],[3.12,1.03]]:[[3.12,-1.0],[2.02,1.58]])
    box(room,.217,.016,length-.01,x,-.008,z,floor[i%4]);
}
for(const sign of [-1,1]){
  const x=sign*2.53;
  box(room,.12,2.19,5.14,x,1.095,0,paper);
  box(room,.06,.12,5.05,sign*2.45,.065,0,wood);
  const slope=Math.atan2(.99,1.37);
  box(room,Math.hypot(1.37,.99),.095,5.14,sign*1.85,2.69,0,paper,[0,0,-sign*slope]);
}
box(room,2.36,.10,5.16,0,3.23,0,cream);

function gable(z, openings, color) {
  const shape=new T.Shape();
  for(const [i,[x,y]] of [[-2.59,0],[2.59,0],[2.59,2.19],[1.16,3.22],[-1.16,3.22],[-2.59,2.19]].entries()){
    if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);
  }
  shape.closePath();
  for(const [left,right,bottom,top] of openings){
    const hole=new T.Path();
    hole.moveTo(left,bottom);hole.lineTo(left,top);hole.lineTo(right,top);hole.lineTo(right,bottom);hole.closePath();
    shape.holes.push(hole);
  }
  mesh(room,new T.ExtrudeGeometry(shape,{depth:.10,bevelEnabled:false}),color,[0,0,z]);
}
gable(-2.56,[[sashX-halfSash,sashX+halfSash,sill,lintel]],paper);
gable(2.46,[[-1.99,-.72,0,2.43]],cream);
for(const z of [-1.31,.63,2.13]){
  box(room,2.41,.12,.125,0,3.105,z,darkWood);
  for(const sign of [-1,1])
    box(room,1.68,.112,.116,sign*1.83,2.64,z,darkWood,[0,0,-sign*.62]);
}

// Small painted leaves form a repeat on the knee walls and sloping ceiling.
const motif = new T.Shape();
motif.moveTo(0,0);motif.quadraticCurveTo(-.047,.055,0,.137);motif.quadraticCurveTo(.051,.064,0,0);
const leafShape=new T.ShapeGeometry(motif,5);
const leafDouble=lit('Botanical ink','#8e956c',{side:T.DoubleSide});
for(const sign of [-1,1]){
  const wall=group('Knee-wall botanical print',room,[sign*2.465,0,0],[0,-sign*Math.PI/2,0]);
  const ceiling=group('Sloped botanical print',room,[sign*1.824,2.643,0],[0,0,-sign*.625]);
  for(let col=0;col<14;col++){
    for(let row=0;row<7;row++){
      const u=-2.30+col*.35+(row%2)*.084, v=.20+row*.288;
      box(wall,.008,.14,.003,u,v,0,stem,[0,0,-.27]);
      mesh(wall,leafShape,leafDouble,[u+.011,v-.033,.004],[0,0,-.65]);
      mesh(wall,leafShape,leafDouble,[u-.01,v+.015,.004],[0,0,.82]);
      if(row>=4)continue;
      mesh(ceiling,leafShape,leafDouble,[v-.63,0,u],[Math.PI/2,0,-sign*.65]);
      mesh(ceiling,leafShape,leafDouble,[v-.60,0,u+.09],[Math.PI/2,0,sign*.83]);
    }
  }
}

// The casing bridges the gap from the interior wall to the existing facade.
for(const sign of [-1,1]){
  const x=sashX+sign*(halfSash+.034);
  box(room,.073,sashHeight+.13,.34,x,sashMid,-2.64,sage);
}
for(const y of [sill,lintel])box(room,2*halfSash+.14,.066,.34,sashX,y,-2.64,sage);
box(room,2*halfSash+.23,.062,.26,sashX,sill-.05,-2.39,wood);
box(room,.030,sashHeight,.038,sashX,sashMid,-2.47,sage);

function casement(name,x,turn,direction){
  const sash=group(name,room,[x,sashMid,-2.47],[0,turn,0]);
  const center=direction*halfSash/2, width=halfSash-.048, height=sashHeight-.09;
  for(const y of [-height/2,height/2])box(sash,width,.039,.042,center,y,0,sage);
  for(const side of [-1,1])box(sash,.036,height,.042,center+side*(width/2-.018),0,0,sage);
  box(sash,width-.048,.026,.028,center,0,0,sage);
  box(sash,width-.062,height-.063,.007,center,0,0,glass);
  box(sash,.033,.07,.038,center+direction*(width/2-.04),-.10,.029,brass);
}
casement('Fixed casement',sashX-halfSash,0,1);
casement('Open casement',sashX+halfSash,.91,-1);

for(const offset of [-.93,.77])box(room,.042,.042,.19,sashX+offset,lintel+.17,-2.39,brass);
cyl(room,.014,.014,1.70,sashX-.085,lintel+.17,-2.28,brass,12,[0,0,Math.PI/2]);
for(const [offset,width] of [[-.79,.25],[.72,.16]]){
  const cloth=new T.PlaneGeometry(width,sashHeight+.22,30,12);
  const p=cloth.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), y=p.getY(i);
    p.setZ(i,.025*Math.sin(x*103)+.008*Math.cos(y*7+x*19));
  }
  cloth.computeVertexNormals();
  mesh(room,cloth,blue,[sashX+offset,sashMid,-2.28]);
  for(let i=0;i<4;i++)cyl(room,.020,.020,.012,sashX+offset+(i-1.5)*width/4,lintel+.155,-2.28,brass,9,[0,0,Math.PI/2]);
}

// Bed across the room, with its head at the right wall and a clear aisle at the foot.
const bed=group('Oak bed and linens',room,[.81,0,.41],[0,-Math.PI/2,0]);
soft(bed,1.63,.24,2.41,0,.33,0,wood,.035);
soft(bed,1.66,.24,2.36,0,.56,0,linen,.075);
for(const x of [-.79,.79])for(const z of [-1.115,1.115])cyl(bed,.033,.045,.64,x,.32,z,darkWood,12);
for(const x of [-.78,.78])cyl(bed,.043,.043,1.22,x,.61,-1.17,wood,14);
soft(bed,1.52,.59,.078,0,.87,-1.174,wood,.04);
box(bed,1.43,.48,.032,0,.87,-1.12,weave);
for(let i=0;i<30;i++)box(bed,.007,.469,.006,(i-14.5)*.047,.87,-1.10,wood);
for(let i=0;i<12;i++)box(bed,1.41,.007,.008,0,.651+i*.040,-1.1,wood);
for(const x of [-.41,.41]){
  soft(bed,.72,.141,.46,x,.724,-.775,linen,.066,[-.12,0,0]);
  soft(bed,.45,.15,.28,x,.769,-.54,rust,.052,[-.31,0,0]);
}
function drape(x,z){
  const edge=Math.max(0,Math.abs(x)-.75);
  return .704-.54*Math.min(1,edge/.14)**1.5-.22*Math.max(0,z-1.10)/.18
    +.011*Math.sin(z*13+x*9)*Math.sin(x*9);
}
function blanket(x0,x1,z0,z1,material,lift=0){
  const geometry=new T.PlaneGeometry(x1-x0,z1-z0,32,22).rotateX(-Math.PI/2);
  const p=geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)+(x0+x1)/2,z=p.getZ(i)+(z0+z1)/2;
    p.setXYZ(i,x,drape(x,z)+lift,z);
  }
  geometry.computeVertexNormals();
  mesh(bed,geometry,material);
}
blanket(-.878,.878,-.40,1.24,linen);
blanket(-.889,.889,.48,1.19,printBase,.012);
for(const z of [.516,.552,1.115,1.153])blanket(-.887,.887,z,z+.009,printRed,.020);
for(let ix=0;ix<13;ix++)for(let iz=0;iz<4;iz++){
  const x=(ix-6)*.129,z=.63+iz*.115+(ix%2)*.019;
  mesh(bed,leafShape,printGreen,[x-.024,drape(x,z)+.024,z-.027],[Math.PI/2,0,.61]).scale.setScalar(.30);
  mesh(bed,new T.CircleGeometry(.016,7),printRed,[x,drape(x,z)+.025,z],[-Math.PI/2,0,0]);
}

box(room,.53,.051,.44,1.97,.65,-.95,wood);
for(const x of [1.75,2.19])for(const z of [-1.12,-.78])box(room,.036,.62,.036,x,.31,z,darkWood);
cyl(room,.077,.10,.036,1.95,.697,-.95,brass,16);
cyl(room,.016,.016,.356,1.95,.883,-.95,brass,12);
cyl(room,.113,.18,.232,1.95,1.115,-.95,shade,24);
for(const [x,y,z,w,h] of [[-1.54,1.82,-2.431,.54,.65],[.28,1.94,-2.431,.47,.56]]){
  box(room,w,h,.028,x,y,z,darkWood);
  box(room,w-.046,h-.046,.02,x,y,z+.022,linen);
  box(room,w-.105,h-.12,.01,x,y,z+.036,sage);
  for(let i=0;i<4;i++)
    mesh(room,leafShape,i%2?printGreen:weave,[x+(i-1.5)*.042,y-.09+i*.022,z+.044],[0,0,(i-1.5)*.33]);
}
soft(room,1.12,.018,1.72,-1.35,.014,.72,printBase,.008);
for(const x of [-1.81,-.89])box(room,.018,.005,1.60,x,.025,.72,printRed);
for(const z of [-.024,1.466])box(room,.95,.005,.018,-1.35,.025,z,printRed);

const set = await writeSet({
  dir:'suburban-autumn-cottage-bedroom',
  name:'Suburban Autumn · Cottage Bedroom',
  tags:['suburban','autumn','bedroom','cottage','interior'],
  lighting:'Blue Sky Day',
  notes:'Alternate Suburban Autumn interior. Sloped cottage ceiling, botanical wallpaper, sash window and patterned quilt. Doorway on the +Z wall.',
  root:room,
  marks:{
    doorway:{p:[-1.35,0,2.49],note:'Inside the doorway; keep the exit clear.'},
    bedside:{p:[-.91,0,-.21],note:'Clear floor near the foot of the bed.'},
    window:{p:[1.36,0,-1.70],note:'Standing in front of the sash window.'},
    bed_edge:{p:[.78,.70,1.19],note:'Mattress edge height for seated pose.'},
    pillow:{p:[1.59,.77,.41],note:'Pillow height for a lying pose.'},
  },
  cameras:{
    'Doorway wide':{p:[-2.23,1.79,2.22],target:[.31,1.19,-.54],focal:24},
    'Window and bed':{p:[-1.93,1.78,2.22],target:[.46,1.25,-.90],focal:30},
    'Open window':{p:[1.45,1.69,-.20],target:[1.90,1.34,-3.6],focal:27},
    'Bedside dialogue':{p:[-.78,1.61,-1.20],target:[1.18,1.04,.44],focal:36},
    'Quilt insert':{p:[-.85,1.40,1.20],target:[.17,.70,.46],focal:42},
  },
});

// Use the second floor of the east-side house at street coordinate z=9.
set.placement = {
  dir:'suburban-autumn', origin:[19.5,3.31,6.50], scale:[1.16,1.05,1.10],
  cameraPrefix:'Cottage Bedroom · ', markPrefix:'cottage_',
  baseModel:{
    asset:'suburban-autumn-suburban-model', file:'SuburbanCottageWindow.gltf',
    sha256:createHash('sha256').update(await readFile(join(OURS,'sets',set.dir,'SuburbanCottageWindow.gltf'))).digest('hex'),
  },
};
const output = join(OURS,'sets',set.dir);
set.sha256 = createHash('sha256').update(await readFile(join(output,set.models[0].file))).digest('hex');
await writeFile(join(output,'set.json'),JSON.stringify(set,null,1)+'\n');
