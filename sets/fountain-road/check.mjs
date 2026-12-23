import * as T from 'three'
import {readFileSync} from 'node:fs'
import {homedir} from 'node:os'
import assert from 'node:assert/strict'
import {installWoods} from './woods.js'
const scene=new T.Scene()
for(const name of ['valley','wildflowers','meadow-stones','market-lanes']){
 const file=JSON.parse(readFileSync(homedir()+'/Documents/Youtube-Roblox-Skill/studio/public/environments/fantasy-town/town-'+name+'.gltf'))
 const parent=new T.Group()
 parent.name=file.nodes[0].name.replaceAll(' ','_')
 scene.add(parent)
 const buffers=file.buffers.map(b=>Buffer.from(b.uri.split(',')[1],'base64'))
 function attribute(id){
  const a=file.accessors[id],v=file.bufferViews[a.bufferView],b=buffers[v.buffer]
  const Type={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
  const size=a.type==='VEC3'?3:1
  return new T.BufferAttribute(new Type(b.buffer,b.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),a.count*size),size)
 }
 for(const m of file.meshes)for(const p of m.primitives){
  const g=new T.BufferGeometry()
  g.setAttribute('position',attribute(p.attributes.POSITION))
  if(p.indices!=null)g.setIndex(attribute(p.indices))
  parent.add(new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide})))
 }
}
const {group}=installWoods(scene)
scene.updateMatrixWorld(true)
for(const m of group.children){
 assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
 if(m.isInstancedMesh)assert.ok(m.instanceMatrix.array.every(Number.isFinite))
 console.log(m.name,m.isInstancedMesh?m.count:m.geometry.attributes.position.count+' vertices')
}
const ray=new T.Raycaster()
const targets=[...scene.getObjectByName('Valley').children,...scene.getObjectByName('Market_lanes').children,group.getObjectByName('Trail'),group.getObjectByName('Rolling woodland')]
for(let z=48;z<=207;z++){
 const x=z<=112?0:12*(1-Math.cos((z-112)/15))
 const u=T.MathUtils.clamp((z-112)/50,0,1),y=5*u*u*(3-2*u)
 ray.set(new T.Vector3(x,45,z),new T.Vector3(0,-1,0))
 const hit=ray.intersectObjects(targets,false)[0]
 assert.ok(hit&&Math.abs(hit.point.y-y)<.1,'surface at '+z+' measured '+hit?.point.y)
}
console.log('160 road centre samples passed')
