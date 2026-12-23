// Run from project root with node assets/src/props/ep4-meadow.mjs.
// Positions in suburban-autumn metres. Bake by pigment, not by individual plant.
import { T, group, mesh, mat, box, writeProp } from '../../../tools/asset-kit.mjs';
const root = group('Lantern garden');
let seed = 8173;
const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const tau = 2*Math.PI, {sin,cos,hypot} = Math;
const pigment = (c, glow=0) => mat('garden-'+c, '#'+c, {side:T.DoubleSide,glow:'#'+c,glowAmount:glow});
const petals = ['839bff','accdff','c095fb','9666e4','fff8f0','e2d4ff'].map(c=>pigment(c,.1));
const greens = ['406435','698844','375644'].map(c=>pigment(c));
const pollen=pigment('ffc652',.12), batches=new Map();
function tri(m,a,b,c) {
  if(!batches.has(m)) batches.set(m,[]);
  batches.get(m).push(...a,...b,...c);
}
const path = new T.CatmullRomCurve3([[6.45,69.3],[8.3,69.19],[9.94,70.34],[10.48,73.6],[12.16,76.05],[16.02,78.43],[20.1,78.7],[23,77.51],[26.75,78.23],[28.38,80.36]].map(([x,z])=>new T.Vector3(x,.057,z)));
const walk=path.getPoints(160);
const stones=[[20,63.9],[16.25,64.75],[20.5,66.25],[16.3,67],[13,70],[23.5,69.9],[21.75,69.9],[26.25,71.4],[16.25,73.1],[27.25,73.9],[14,81.75],[18.25,83.4],[26.75,64],[14,64.6]];
const plots=[...stones,[13.9,64.5],[17.5,70.6],[23.6,73.5],[26.8,66],[15.1,84.7],[22.5,83.2],[25.4,83.3],[26.7,85.9],
  [18.8,68.4],[22.5,65],[24.8,71.9],[19.6,75],[15.5,82.5],[25,85],[22,61.9]];
const ledgers=[[18.1,72.9],[21.2,74.4],[12.1,80.9],[19.5,85.8]];
function turf(x,z) {
  return x>8.83 && x<29.25 && z>60 && z<86.8 &&
    hypot((x-11.82)/1.15,(z-70)/.83)>1 && hypot(x-28.39,z-80.42)>1.52 &&
    !walk.some(p=>(x-p.x)**2+(z-p.z)**2<.87) &&
    !ledgers.some(([a,b])=>Math.abs(x-a)<1.1 && Math.abs(z-b)<1) &&
    !plots.some(([a,b])=>hypot(x-a+.6,z-b)<.46 || (Math.abs(x-a)<.49 && Math.abs(z-b)<.78));
}
function flower(x,z,color) {
  const s=.66+rand()*.64, h=(.17+rand()*.1)*s, a=rand()*tau;
  const X=x+.042*cos(a), Z=z+.042*sin(a), foot=[x,.021,z], bud=[X,h,Z];
  const green=greens[Math.floor(rand()*3)];
  tri(green,[x-.012,.021,z],[x+.012,.021,z+.012],bud);
  for(let j=0;j<2;j++){
    const t=a+j*2.6;
    tri(green,foot,[x+.05*cos(t),h*.5,z+.05*sin(t)],[x+.095*cos(t+.32),h*.88,z+.095*sin(t+.32)]);
  }
  const open=rand(), r=(.032+.043*open)*s, rise=(.09-.045*open)*s;
  const point=(t,d,y)=>[X+cos(t)*d,h+y,Z+sin(t)*d];
  for(let j=0;j<5;j++){
    const t=a+j*tau/5, tip=point(t+.26,r,rise), left=point(t-.26,r,rise*.97);
    const shoulder=point(t+tau/10,r*.74,rise*.63);
    tri(color,bud,shoulder,tip);
    tri(color,bud,tip,left);
    tri(j===0?petals[5]:color,bud,left,point(t-tau/10,r*.74,rise*.63));
  }
  tri(pollen,point(a,.015,.034),point(a+2,.015,.034),point(a+4,.015,rise+.006));
}
// Drifts follow the path, with pockets of white and violet through the blue.
for(let i=0;i<2700;i++){
  const x=8.8+rand()*20.5,z=60+rand()*27;
  const wave=sin(x*1.7+sin(z))+cos(z*1.4-x*.7);
  if(wave<-.9 && rand()<.78)continue;
  const hue=rand()<.12?4:sin(z*.68+x*.49)>.22?2:0;
  for(let j=0;j<7;j++){
    const t=j*2.4+rand()*.6,d=Math.sqrt(j)*(.103+rand()*.07);
    const u=x+cos(t)*d,v=z+sin(t)*d;
    if(turf(u,v))flower(u,v,petals[hue+(rand()<.46?1:0)]);
  }
}
// Give only this episode a slate skin over the set's baked cemetery monuments.
// Read the original triangles to preserve the leaned crosses and irregular bases.
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
const slate=mat('art:ep4-slate','#ffffff',{rough:1});
const source=JSON.parse(readFileSync(homedir()+'/Documents/Youtube-Roblox-Skill/studio/public/environments/suburban-autumn/Suburban.gltf','utf8'));
const binary=Buffer.from(source.buffers[0].uri.split(',')[1],'base64');
function accessor(i){
  const a=source.accessors[i],v=source.bufferViews[a.bufferView];
  const Type={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
  return new Type(binary.buffer,binary.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='VEC3'?3:1));
}
const markers=[...stones.slice(0,-1),[13.9,64.5],[17.5,70.6],[23.6,73.5],[26.8,66],[15.1,84.7],[22.5,83.2],[25.4,83.3],[26.7,85.9],...ledgers];
const vertices=[];
for(const node of source.nodes.filter(n=>/^Cemetery (granite|rock)-/.test(n.name))){
  const prim=source.meshes[node.mesh].primitives[0],pos=accessor(prim.attributes.POSITION),idx=accessor(prim.indices);
  for(let i=0;i<idx.length;i+=3){
    const a=pos[3*idx[i]],b=pos[3*idx[i]+2];
    const plot=markers.find(([x,z])=>Math.abs(x-a)<1.21 && Math.abs(z-b)<1.21);
    if(!plot || node.name.includes('a9a090'))continue;
    const [x,z]=plot, cross=[13.9,21.75,14].includes(x);
    for(let k=i;k<i+3;k++){
      const j=idx[k]*3;
      // Expand the crossbar around its own centre to cover the pale underside.
      const y=pos[j+1], arm=cross && y>.54 && Math.abs(pos[j+2]-z)>.18;
      vertices.push(x+(pos[j]-x)*(cross?1.06:1.032),arm ? y-.004 : y*1.012+.004,z+(pos[j+2]-z)*(cross?1.12:1.032));   // 1.032 / +4 mm (was 1.018 / +2 mm): the skin sat ~2 mm off the set's stones and z-fought in the far shots
    }
  }
}
const skin=new T.BufferGeometry();
skin.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
skin.computeVertexNormals();
mesh(root,skin,slate);

// Tall, tilted slate tablets with a recessed-looking border and a carved rosette.
const moss=pigment('778136'), shade=pigment('544f42'), lip=pigment('b0a792');
for(const [x,z,lean,yaw,height] of [[18.8,68.4,-.16,-1.3,1.38],[22.5,65,.08,-1.7,1.65],[24.8,71.9,.19,-1.42,1.48],[19.6,75,-.09,-1.6,1.27],[15.5,82.5,.14,-1.25,1.5],[25,85,-.2,-1.8,1.65],[22,61.9,.1,-1.4,1.42]]){
  const base=group('Old plot',root,[x,.03,z],[0,yaw,0]);
  const rock=slate;
  base.scale.set(1.16,1.21+rand()*.06,1.25);
  box(base,1,.15,.46,0,.075,0,rock);
  const slab=group('Tablet',base,[0,.09,0],[0,0,lean]);
  const outline=new T.Shape();
  outline.moveTo(-.39,0); outline.lineTo(-.39,height-.39);
  outline.absarc(0,height-.39,.39,Math.PI,0,true); outline.lineTo(.39,0);
  mesh(slab,new T.ExtrudeGeometry(outline,{depth:.16,bevelThickness:.024,bevelSize:.024,bevelSegments:2}),rock,[0,0,-.08]);
  mesh(slab,new T.TorusGeometry(.325,.011,5,24,Math.PI),lip,[0,height-.39,.107]);
  for(const side of [-1,1])box(slab,.021,height-.56,.018,side*.325,(height-.22)/2,.109,lip);
  for(let j=0;j<8;j++){
    const a=j*tau/8;
    mesh(slab,new T.OctahedronGeometry(.054).scale(.43,1,.3),lip,[.069*sin(a),height-.32+.069*cos(a),.111],[0,0,-a]);
  }
  for(let j=0;j<5;j++){
    const w=[.44,.31,.38,.26,.15][j];
    for(let k=0;k<10;k++)box(slab,w*.078,.014+rand()*.015,.009,w*(k-4.5)/10,height-.54-j*.073,.107,lip);
  }
  for(let j=0;j<95;j++){
    const t=rand()*1.24+.28,d=.375+rand()*.046;
    mesh(slab,new T.IcosahedronGeometry(.009+rand()**3*.043).scale(1,1.35,.62),j%3?moss:shade,
      [cos(t)*d,height-.39+sin(t)*d-rand()**5*.21,.102]);
  }
}
// Gravel shoulders taper into the flowers.
for(let i=0;i<1150;i++){
  const t=.12+rand()*.87,p=path.getPoint(t),v=path.getTangent(t);
  const d=(rand()<.5?-1:1)*(.65+rand()*.34);
  mesh(root,new T.IcosahedronGeometry(.009+rand()*.032).scale(1,.44,.7),[lip,shade,moss][i%3],[p.x+d*v.z,.056,p.z-d*v.x],[0,rand()*tau,0]);
}
for(const [m,vertices] of batches){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(vertices.length/3*2),2));
  g.computeVertexNormals(); mesh(root,g,m);
}
// Project along the dominant face normal so the grain continues round the bevels.
root.updateMatrixWorld(true);
root.traverse(o=>{
  if(o.material!==slate)return;
  const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,uv=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const top=Math.abs(n.getY(i))>.7;
    uv.push((Math.abs(n.getX(i))>.7?z:x)*.72+.37,(top?z:-y)*.57+.83);
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
});

const bounds=new T.Box3().setFromObject(root), center=bounds.getCenter(new T.Vector3());
const anchor=[center.x,bounds.min.y,center.z];
for(const child of root.children)child.position.sub(new T.Vector3(...anchor));
console.log('Place at',anchor);
await writeProp({id:'ep4-meadow',label:'Lantern garden · scilla and crocuses',tags:['ep4','graveyard'],notes:'Suburban Autumn only. Place at '+anchor.join(', '),root});
