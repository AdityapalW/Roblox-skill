import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const work='episodes/ep8/sakura/',out=work+'production/';
const json=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const manifest={version:2,units:'metres',axes:'Y up, +Z shop front, +X walk home',sets:{},models:{}};
for(const name of ['sakura-noodles','sakura-noodles-closing','sakura-home','sakura-lane']){
 const base='assets/sets/'+name+'/',set=json(base+'set.json'),old=json(work+'baseline/'+name+'/set.json');
 for(const [k,v] of Object.entries(old.marks))assert.deepEqual(set.marks[k].p,v.p,name+' '+k);
 let bytes=0,triangles=0;
 for(const model of set.models){
  const data=fs.readFileSync(base+model.file),hash=createHash('sha256').update(data).digest('hex');
  bytes+=data.length;
  const doc=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)));
  const count=doc.meshes.flatMap(m=>m.primitives).reduce((v,p)=>v+doc.accessors[p.indices??p.attributes.POSITION].count/3,0);
  triangles+=count;
  const existing=manifest.models[model.file];if(existing){assert.equal(existing.hash,hash);continue}
  assert.equal(data.readUInt32LE(8),data.length);
  const nodes=new Set(),controls={};
  for(const n of doc.nodes){
   if(n.name){assert(!nodes.has(n.name),n.name);nodes.add(n.name)}
   if(n.extras?.unit)controls[n.name]={control:n.extras.action||'group',transform:n.matrix??'identity',children:(n.children??[]).map(i=>doc.nodes[i].name)};
  }
  for(const m of doc.materials)if(m.name.startsWith('art:'))assert(m.pbrMetallicRoughness.baseColorTexture,m.name);
  for(const image of doc.images)assert(image.uri.startsWith('data:image/'));
  manifest.models[model.file]={hash,triangles:count,bytes:data.length,materials:doc.materials.length,textures:doc.images.length,controls};
 }
 assert.equal(bytes,set.bytes);assert.equal(triangles,set.triangles);
 manifest.sets[name]={geometry:set.models,triangles,bytes,originalMarksVerified:Object.keys(old.marks).length,marks:set.marks,cameras:set.cameras,lights:set.lights};
 console.log(name,Object.keys(old.marks).length,'original marks unchanged',triangles,'triangles',Object.keys(set.cameras).length,'cameras')
}
fs.writeFileSync(out+'manifest.json',JSON.stringify(manifest,null,2));
