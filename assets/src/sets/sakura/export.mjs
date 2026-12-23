import {T,group,mat} from '../../../../tools/asset-kit.mjs';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
const OURS='assets';
const r3=v=>v.toArray().map(x=>+x.toFixed(5));
// Reparent a contiguous set of siblings without changing their world placement.
export function unit(parent,first,id,pivot=[0,0,0],action=''){
 const children=parent.children.slice(first),o=group(id,parent,pivot);
 o.userData={unit:true,action};
 for(const obj of children){obj.position.sub(o.position);o.add(obj)}
 return o
}
export function handle(o,id,action=''){o.name=id;o.userData={unit:true,action};return o}
const finishes={
 '62372c':'home-walnut','39222a':'home-walnut','603c33':'home-walnut','9e5436':'home-oak','90543a':'home-oak','55403a':'home-walnut','e69653':'s8-maple','d48747':'s8-maple',
 'ffe0ac':'s8-lime','e6d3b6':'s8-lime','ddc4a0':'s8-lime','d3c5ae':'s8-lime','f3dfbb':'s8-lime','b6aca0':'s8-lime',
 '354057':'s8-roof','394155':'s8-roof','414559':'s8-roof','41495d':'s8-roof','484353':'s8-roof',
 '49313a':'s8-bark','50333a':'s8-bark','Washed indigo':'s8-indigo','Turned linen':'s8-linen','c98b88':'s8-rose','195353':'s8-indigo'
};
function bake(root){
 root.updateMatrixWorld(true);
 let triangles=0;
 const ids=new Set();
 function pack(node){
  if(ids.has(node.name))throw Error('duplicate '+node.name);
  ids.add(node.name);
  const out=group(node.name),inv=node.matrixWorld.clone().invert(),by=new Map();
  out.userData=node.userData;
  function collect(o){
   if(o.userData.unit){
    const part=pack(o);part.applyMatrix4(inv.clone().multiply(o.matrixWorld));out.add(part);return;
   }
   if(o.isMesh){
    let g=o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)),m=o.material;
    if(g.index)g=g.toNonIndexed();
    if(finishes[m.name]&&o.geometry.type!=='SphereGeometry'){
     const f=finishes[m.name],old=m;
     m=mat('art:'+f,'#ffffff',{side:old.side});
     if(['Washed indigo','Turned linen'].includes(old.name))m.side=T.DoubleSide;
    }
    if(['737686','c4bec0','948a86','b58752','c38a50','adb3b5'].includes(m.name)){m.roughness=.38;m.metalness=.42}
    if(['62a4a1','517570','ffefcd','527889'].includes(m.name))m.roughness=.27;
    if(!by.has(m))by.set(m,[]);by.get(m).push(g)
   }
   o.children.forEach(collect)
  }
  node.children.forEach(collect);
  for(const [m,geos] of by){
   const o=new T.Mesh(mergeGeometries(geos),m);o.name=node.name+'__'+m.name.replace(':','_');
   triangles+=o.geometry.attributes.position.count/3;out.add(o)
  }
  return out;
 }
 const out=pack(root);
 return {out,triangles,bounds:new T.Box3().setFromObject(out)};
}
async function glb(root) {
  const gltf = await new GLTFExporter().parseAsync(root, { binary: false, onlyVisible: true });
  for (const m of gltf.materials ?? []) {
    const art = /^art:(.+)$/.exec(m.name ?? ''), file = art && join(OURS, 'art', art[1] + '.png'); if (!art || !existsSync(file)) continue;
    gltf.images ??= []; gltf.textures ??= []; gltf.samplers ??= [{ magFilter: 9729, minFilter: 9987 }];
    gltf.images.push({ uri: 'data:image/png;base64,' + readFileSync(file).toString('base64') }); gltf.textures.push({ source: gltf.images.length - 1, sampler: 0 });
    m.pbrMetallicRoughness = { ...m.pbrMetallicRoughness, baseColorFactor: [1, 1, 1, 1], baseColorTexture: { index: gltf.textures.length - 1 } };
  }
  const bin = Buffer.from(gltf.buffers[0].uri.split(',')[1], 'base64'); delete gltf.buffers[0].uri;
  let json = Buffer.from(JSON.stringify(gltf)); json = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 0x20)]);
  const body = Buffer.concat([bin, Buffer.alloc((4 - bin.length % 4) % 4)]), head = Buffer.alloc(12), jh = Buffer.alloc(8), bh = Buffer.alloc(8);
  head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + json.length + body.length, 8);
  jh.writeUInt32LE(json.length, 0); jh.writeUInt32LE(0x4e4f534a, 4); bh.writeUInt32LE(body.length, 0); bh.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([head, jh, json, bh, body]);
}
export async function writeSet({ dir, name, tags = [], notes = '', lighting = 'Blue Sky Day', marks = {}, cameras = {}, root }) {
  const { out, triangles, bounds } = bake(root), file = `${dir}.glb`, data = await glb(out), folder = join(OURS, 'sets', dir);
  mkdirSync(folder, { recursive: true }); writeFileSync(join(folder, file), data);
  const set = { dir, name, tags, notes, lighting, models: [{ file, bounds: { min: r3(bounds.min), max: r3(bounds.max) } }], marks, cameras, triangles, bytes: data.length };
  writeFileSync(join(folder, 'set.json'), JSON.stringify(set, null, 1) + '\n');
  console.log(`set ${dir}: ${r3(bounds.getSize(new T.Vector3())).join(' × ')} m, ${triangles} triangles, ${(data.length / 1024).toFixed(1)} KB, ${Object.keys(marks).length} marks, ${Object.keys(cameras).length} cameras`);
  return set;
}
