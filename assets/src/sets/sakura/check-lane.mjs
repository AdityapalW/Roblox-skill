import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three';
const folder='assets/sets/sakura-lane/';
const set=JSON.parse(fs.readFileSync(folder+'set.json'));
const doc=JSON.parse(fs.readFileSync('episodes/ep8/sakura/lane/.cache/world.blockfilm'));
const path=Object.keys(set.marks).filter(k=>k.startsWith('home_')).sort().map(k=>new T.Vector3(...set.marks[k].p));
const bounds=[];
let length=0;
for(let i=1;i<path.length;i++){
 const a=path[i-1],b=path[i];
 length+=a.distanceTo(b);
 for(let j=0;j<=60;j++){
 const v=a.clone().lerp(b,j/60);v.y=1.08;
 bounds.push(new T.Box3().setFromCenterAndSize(v,new T.Vector3(1.1,2.08,1.1)));
 }
}
// Sweep a 54 x 40 x 32 cm box, local long side parallel to the bed.
const boxPath=new T.Box3();
for(const key of ['box_hidden','box_out']){
 const center=new T.Vector3(...set.marks[key].p);center.y+=.16;
 boxPath.union(new T.Box3().setFromCenterAndSize(center,new T.Vector3(.54,.32,.40)));
}
const tri=new T.Box3(),v=new T.Vector3();
for(const model of set.models){
 assert(Object.values(doc.assets).some(a=>a.data==='/'+folder+model.file));
 const bytes=fs.readFileSync(folder+model.file),end=20+bytes.readUInt32LE(12);
 const gltf=JSON.parse(bytes.toString('utf8',20,end));
 const transforms=new Map();
 function visit(index,parent){
  const node=gltf.nodes[index],matrix=new T.Matrix4();
  if(node.matrix)matrix.fromArray(node.matrix);
  else matrix.compose(new T.Vector3(...(node.translation??[0,0,0])),new T.Quaternion(...(node.rotation??[0,0,0,1])),new T.Vector3(...(node.scale??[1,1,1])));
  matrix.premultiply(parent);
  if(node.mesh!==undefined)transforms.set(node.mesh,matrix);
  for(const child of node.children??[])visit(child,matrix)
 }
 for(const n of gltf.scenes[0].nodes)visit(n,new T.Matrix4());
 for(const [index,mesh] of gltf.meshes.entries())for(const p of mesh.primitives){
 assert.equal(p.indices,undefined);
 const a=gltf.accessors[p.attributes.POSITION],bv=gltf.bufferViews[a.bufferView];
 const pos=new Float32Array(bytes.buffer,bytes.byteOffset+end+8+(bv.byteOffset||0)+(a.byteOffset||0),a.count*3);
 for(let i=0;i<pos.length;i+=9){
 tri.makeEmpty();
 for(let k=0;k<9;k+=3)tri.expandByPoint(v.fromArray(pos,i+k).applyMatrix4(transforms.get(index)));
 assert(!boxPath.intersectsBox(tri),JSON.stringify([model.file,mesh.name,tri]));
 if(tri.max.y<.04||tri.min.y>2.12||tri.max.z<4.4||tri.max.x<-.55)continue;
 assert(!bounds.some(b=>b.intersectsBox(tri)),JSON.stringify([model.file,mesh.name,tri]));
 }
 }
 console.log(model.file,'clear');
}
console.log(length.toFixed(1),'m',bounds.length,'samples');
