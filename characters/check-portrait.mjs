import fs from 'node:fs'
import assert from 'node:assert/strict'
export function check(dir,id){
 function read(path){
  const data=fs.readFileSync(new URL(path,dir)),end=20+data.readUInt32LE(12)
  const doc=JSON.parse(data.toString('utf8',20,end))
  function bytes(i){
   const a=doc.accessors[i],v=doc.bufferViews[a.bufferView],start=end+8+(v.byteOffset||0)
   return data.subarray(start,start+v.byteLength)
  }
  return {doc,bytes}
 }
 const base=read('sculpted/'+id+'.glb'),now=read(id+'.glb')
 const face=now.doc.nodes.find(n=>n.name==='face')
 assert(face.extras.animePortrait && face.extras.whiteLashes===(id!=='laura'))
 assert(now.doc.images.length && !now.doc.nodes.some(n=>n.name?.startsWith('Laura_')))
 for(const node of base.doc.nodes.filter(n=>n.mesh!=null&&!n.name.startsWith('Laura_'))){
  const other=now.doc.nodes.find(n=>n.name===node.name)
  const a=base.doc.meshes[node.mesh].primitives[0],b=now.doc.meshes[other.mesh].primitives[0]
  assert(base.bytes(a.attributes.POSITION).equals(now.bytes(b.attributes.POSITION)),node.name)
  assert(base.bytes(a.indices).equals(now.bytes(b.indices)),node.name)
 }
 console.log(id,'embedded portrait and preserved mesh positions and indices verified')
}
