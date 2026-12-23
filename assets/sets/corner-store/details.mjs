import * as T from 'three';
import {packed,print,tile} from './pack.mjs';

import {writeFileSync} from 'node:fs';
globalThis.FileReader=class {
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer(); this.onloadend();}
};
import {readFileSync} from 'node:fs';
import {FontLoader} from 'three/addons/loaders/FontLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const font=new FontLoader().parse(JSON.parse(readFileSync(new URL('../../../node_modules/three/examples/fonts/helvetiker_bold.typeface.json',import.meta.url))));
const root=new T.Group(), batches=new Map();
const teal=0x903229, cream=0xffedc7, gold=0xf7af35, dark=0x372339, red=0xcd4432;
const stock=[red,0x39aba0,gold,0x5063a2,0xff8151,0x8cb456];
const wrappers=[];
function wrapper(id,x,y,z,w,h,side=false){
  const geo=tile(new T.PlaneGeometry(w,h),id);
  wrappers.push(geo.rotateY(side?Math.PI/2:0).translate(x,y,z));
}
let area='Interior';
function add(c,g,x,y,z,ry=0){
  const key=area+'_'+c;
  if(!batches.has(key))batches.set(key,[]);
  const geo=g.index?g.toNonIndexed():g;
  geo.deleteAttribute('uv');
  batches.get(key).push(geo.rotateY(ry).translate(x,y,z));
}
function box(c,x,y,z,w,h,d){add(c,new T.BoxGeometry(w,h,d),x,y,z)}
function label(text,x,y,z,size,c=cream,ry=0){
  const geo=new T.ShapeGeometry(font.generateShapes(text,size),3);
  add(c,geo.center(),x,y,z,ry);
}
// Suspended cream tiles below the base set's hanging fixtures.
box(0xffedb8,2.5,3.466,0,15,.08,8);
for(let j=-5;j<=10;j++)box(0x998f78,j,3.423,0,.012,.01,8);
for(let j=-5;j<=5;j++)box(0x998f78,2.5,3.423,j*.8,15,.01,.012);
box(teal,0,3.18,-3.88,10,.62,.06);
box(gold,0,2.9,-3.83,10,.065,.06);
box(teal,-4.86,2.82,0,.08,.62,8);
box(gold,-4.8,2.51,0,.06,.06,8);
for(const x of [-3.5,-.5,2.5,5.5,8.5])for(const z of [-2.8,-.4,2]){
  box(0x777777,x,3.413,z,.985,.023,.785);
  box(0xe3f2ff,x,3.398,z,.904,.012,.70);
}
// Storefront mullions cast long afternoon shadows across the tiles.
for(const x of [-4.5,-2.8,-1.1,.6,2.3,4]){
  box(0x573d45,x,1.62,3.83,.095,3.24,.105);
}
box(0x573d45,0,1.22,3.83,10,.086,.108);
box(0x573d45,0,2.65,3.83,10,.084,.108);
label('COLD DRINKS',-1.18,3.17,-3.81,.27);

// Shelves face the camera aisle. Local u is distance along the shelf.
function rack(name,x,z,width,side,rows,cols){
  area=name;
  const slab=(c,u,y,v,w,h,d)=>side?box(c,x+v,y,z-u,d,h,w):box(c,x+u,y,z+v,w,h,d);
  slab(dark,0,1.2,0,width,2.4,.1);
  for(const s of [-1,1])slab(teal,s*width/2,1.19,.18,.07,2.38,.42);
  const step=width/cols;
  for(let r=0;r<rows;r++){
    const y=.16+r*2.18/rows;
    slab(cream,0,y,.18,width,.055,.47);
    slab(teal,0,y,.42,width,.085,.03);
    for(let j=0;j<cols;j++){
      const u=(j+.5)*step-width/2;
      const c=stock[(Math.floor(j/2)+r*2)%stock.length];
      const h=.26+.037*((j+2*r)%3);
      slab(cream,u,y,.44,.13,.05,.015);
      slab(dark,u,y,.45,.07,.013,.008);
      if((j+3*r)%17===7) continue;
      const id=(name==='COFFEE'?4:name==='TREATS'?12:r%2?0:8)+(Math.floor(j/2)+r)%4;
      const can=(r+j%2)%3===0;
      const px=side?x+.25:x+u,pz=side?z-u:z+.25;
      if(can){
        const radius=step*.38;
        for(const angle of [0,Math.PI]){
          const geo=tile(new T.CylinderGeometry(radius,radius,h,12,1,true,-Math.PI/2,Math.PI),id);
          wrappers.push(geo.rotateY(angle+(side?Math.PI/2:0)).translate(px,y+.03+h/2,pz));
        }
        for(const cy of [y+.035,y+h+.03])add(0xbfc1c6,new T.CylinderGeometry(radius+.002,radius+.002,.012,16),px,cy,pz);
      }else{
        slab(c,u,y+.03+h/2,.25,step*.8,h,.23);
        wrapper(id,side?x+.367:px,y+.03+h/2,side?pz:z+.367,step*.8,h,side);
        slab(gold,u,y+.034+h,.25,step*.82,.009,.24);
      }
    }
  }
  slab(teal,0,2.43,.18,width,.3,.5);
  slab(gold,0,2.27,.42,width,.035,.035);
  label(name,side?x+.44:x,2.43,side?z:z+.44,.156,cream,side?Math.PI/2:0);
}
rack('SNACKS',-3.12,.65,2.84,true,5,10);
rack('COFFEE',2.92,-3.83,3.3,false,5,12);
rack('TREATS',-4.79,2.99,1.68,true,5,6);
area='Cooler';
for(let i=0;i<3;i++){
  const x=-2.8+i*1.55;
  for(let j=0;j<4;j++){
    const y=.39+.62*j;
    box(0x7bd7dd,x,y,-2.965,1.27,.042,.045);
    for(let k=0;k<4;k++){
      const u=x-.44+k*.29;
      wrapper(8+(i+j)%4,u,y+.201,-3.152,.185,.349);
      box(stock[i+j],u,y+.41,-3.26,.099,.053,.096);
    }
  }
  box(teal,x,2.66,-2.953,1.31,.32,.044);
  label(['FIZZ','JUICE','WATER'][i],x,2.66,-2.92,.132);
}
area='Till';
for(let j=0;j<10;j++)box(j%2?0xe73d23:0xbf301e,3.209,.56,-1.25+j*.1,.02,1.07,.086);
box(gold,3.225,1.047,-.8,.03,.05,.99);
box(dark,3.23,.109,-.8,.04,.16,1);
box(cream,3.238,.64,-.8,.04,.43,.73);
box(teal,3.265,.64,-.8,.02,.376,.68);
label('MART',3.28,.64,-.8,.125,cream,Math.PI/2);
box(0x8b9894,1,1.125,-.8,4.58,.028,1.13);
box(dark,2.402,1.58,-1.08,.422,.326,.034);
box(0x6de9be,2.4,1.58,-1.101,.353,.188,.015);
box(teal,1.61,1.29,-.62,.62,.1,.31);
for(let i=0;i<6;i++)box(stock[i],1.36+i*.1,1.38,-.62,.083,.14,.25);
for(let i=0;i<6;i++)wrapper(12+i%4,1.36+i*.1,1.38,-.493,.084,.14);
// The insert looks down on the display from the short end.
for(let i=0;i<6;i++){
  const top=tile(new T.PlaneGeometry(.235,.081),12+i%4);
  wrappers.push(top.rotateX(-Math.PI/2).rotateY(Math.PI/2).translate(1.36+i*.1,1.454,-.62));
}
wrapper(13,1.821,1.39,-.62,.233,.128,true);
box(dark,2.401,1.58,-.947,.426,.34,.014);
box(0x236a70,2.401,1.58,-.935,.397,.312,.015);
label('$  2.49',2.401,1.578,-.923,.061);
for(let i=0;i<3;i++){
  const z=-.90+i*.13;
  for(let j=0;j<7;j++)box(0x792e20,-.085+.078*j,1.641,z,.018,.004,.067);
}
area='Stone';
box(0xfffbe7,2.5,.011,0,15,.004,8);
for(let i=0;i<15;i++)for(let j=0;j<8;j++)
  box([0xc3bdb1,0xd2cbbb,0xcac4b8,0xd5cfc1][(i+3*j)%4],i-4.5,.014,j-3.5,.989,.005,.989);
for(const x of [-3.55,-1.85,-.15,1.55,3.25,4.85])
  box(0x452e41,x,1.52,3.76,.19,3.04,.13);
const packages=new T.Mesh(mergeGeometries(wrappers),print);
packages.name='Printed cans cartons and sweets';root.add(packages);
area='Clock';
const clock=(c,r,z)=>add(c,new T.CylinderGeometry(r,r,.035,40).rotateX(Math.PI/2),2.93,3.14,z);
clock(dark,.38,-3.72);clock(cream,.336,-3.69);
for(let i=0;i<12;i++){
  const a=i*Math.PI/6;
  add(dark,new T.BoxGeometry(.017,.051,.014).rotateZ(-a),2.93+.294*Math.sin(a),3.14+.294*Math.cos(a),-3.66);
}
box(dark,3.06,3.14,-3.635,.26,.024,.024);
add(red,new T.BoxGeometry(.187,.032,.021).rotateZ(-.131),3.022,3.128,-3.62);
clock(red,.032,-3.59);
for(const [key,parts] of batches){
  const obj=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({color:Number(key.split('_')[1]),roughness:.72}));
  if(key.endsWith('_'+0xffedb8)){
    obj.material.emissive.setHex(0xffecad);obj.material.emissiveIntensity=.58;
  }
  if(key.endsWith('_'+0xe3f2ff)){
    obj.material.emissive.setHex(0xe6f4ff);obj.material.emissiveIntensity=3.1;
  }
  if(key.startsWith('Stone_'))obj.material.roughness=.39;
  if(key.startsWith('Clock_')){
    // Place the 3:15 clock in the sightline from the end of the checkout.
    obj.geometry.translate(-2.93,-3.14,3.72).scale(1.38,1.38,1.38).rotateY(Math.PI/2).translate(-4.81,1.94,-1.78);
  }
  obj.name=key;root.add(obj);
}
const file='shop-details.glb',url=name=>new URL(name,import.meta.url);
const bounds=new T.Box3().setFromObject(root);
const set=JSON.parse(readFileSync(url('set.json')));
set.models=set.models.filter(m=>m.file!==file);
set.models.push({file,bounds:{min:bounds.min.toArray(),max:bounds.max.toArray()}});
writeFileSync(url(file),await packed(root));
writeFileSync(url('set.json'),JSON.stringify(set,null,2)+'\n');
