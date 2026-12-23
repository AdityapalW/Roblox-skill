import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {lauraFace} from '../../engine/laura-face.js'
const load=async path=>(await new GLTFLoader().parseAsync(new Uint8Array(readFileSync(new URL(path,import.meta.url))).buffer,'')).scene
const model=await load('laura.glb'),pose=lauraFace(model)
assert.equal(lauraFace(await load('approved/laura.glb')),null)
for(const [mood,blink,name,key] of [['talk',false,'Voice','open'],['shock',false,'L_Iris','wide'],['sad',false,'Mouth','sad'],['angry',false,'R_Brow','stern'],['worried',false,'L_Brow','worry'],['neutral',false,'Mouth','flat'],['smile',true,'R_Lid','blink']]){
 const part=model.getObjectByName('Laura_'+name)
 pose(mood,blink)
 assert.equal(part.morphTargetInfluences[part.morphTargetDictionary[key]],1)
 pose('smile',false)
 assert.ok(part.morphTargetInfluences.every(x=>x===0))
}
console.log('Laura expression checks passed')
