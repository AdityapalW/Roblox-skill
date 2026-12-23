import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {lauraFace} from '../../engine/laura-face.js'
const load=async path=>(await new GLTFLoader().parseAsync(new Uint8Array(readFileSync(new URL(path,import.meta.url))).buffer,'')).scene
const model=await load('semi-professional-fit.glb'),pose=lauraFace(model)
assert.equal(lauraFace(await load('approved/semi-professional-fit.glb')),null)
for(const [mood,blink,name,key] of [['talk',false,'Voice','open'],['shock',false,'L_Iris','wide'],['sad',false,'Mouth','sad'],['angry',false,'R_Brow','stern'],['worried',false,'L_Brow','worry'],['neutral',false,'Mouth','flat'],['smile',true,'R_Lid','blink']]){
 const part=model.getObjectByName('Laura_'+name)
 pose(mood,blink)
 assert.equal(part.morphTargetInfluences[part.morphTargetDictionary[key]],1)
 pose('smile',false)
 assert.ok(part.morphTargetInfluences.every(x=>x===0))
}
console.log('Semi-Professional expression checks passed')
const prior=await load('approved/semi-professional-fit.glb')
const lead=await load('../laura/laura.glb')
prior.traverse(o=>{
 if(!o.isMesh||/_(Eye|Catchlight)$|^Smile$/.test(o.name))return
 const current=model.getObjectByName(o.name)
 assert.deepEqual(current.geometry.attributes.position.array,o.geometry.attributes.position.array)
 assert.equal(current.material.color.getHex(),o.material.color.getHex())
})
let lashes=0
lead.traverse(o=>{
 if(!o.name.startsWith('Laura_'))return
 const current=model.getObjectByName(o.name)
 assert.deepEqual(current.geometry.attributes.position.array,o.geometry.attributes.position.array)
 assert.deepEqual(current.morphTargetDictionary,o.morphTargetDictionary)
 if(/_(Lid|Lash[0-9]+)$/.test(o.name)){
  assert.equal(current.material.color.getHex(),0xfafaff)
  assert.equal(o.material.name,'ink')
  lashes++
 }else assert.equal(current.material.color.getHex(),o.material.color.getHex())
})
assert.equal(lashes,8)
console.log('Approved body and wardrobe, shared face and white lashes verified')
