import * as T from 'three'
import {createEngine,cameraShot} from '../../engine/index.js'
const e=await createEngine(1080,720)
await e.load({id:'road',script:'',duration:10,look:{lighting:'Blue Sky Day',grade:'Reference',quality:'Balanced'},sets:{s:{dir:'fantasy-town'}},cast:{figure:{id:'liam',at:[0,.07,50]}},shots:[{at:0,set:'s',on:'figure',dist:7,K:0}]})
document.body.append(e.canvas)
import {installWoods} from './woods.js'
const {group,edits}=installWoods(e.stage.scene)
const views={
 Flowers:[[0,.86,55],[2.4,.44,59]],Ridge:[[0,19,68],[1,0,76]],Outbound:[[.8,1.85,44],[0,1.25,60]],Forest:[[0,2,63],[0,1.7,88]],Bend:[[0,2,108],[3,1.7,126]],Overlook:[[-19,48,42],[0,0,89]],Return:[[0,2,60],[0,1.6,36]],Trail:[[6,3,128],[17,4,142]]
}
const toggle=document.querySelector('#toggle'),nav=document.querySelector('#views')
nav.replaceChildren()
function draw(view='Outbound'){
 const s=cameraShot(...views[view])
 Object.assign(e.shots[0],{on:undefined,at:s.point,dist:s.dist,yaw:s.yaw,pitch:s.pitch,frame:null,fov:48})
 e.render(1)
 return e.canvas.toDataURL('image/jpeg',.92)
}
let current='Outbound'
for(const name in views){
 const b=document.createElement('button')
 b.textContent=name;b.onclick=()=>draw(current=name);nav.append(b)
}
toggle.onclick=()=>{
 group.visible=!group.visible
 for(const {m,g,old} of edits)m.geometry=group.visible?g:old
 toggle.textContent=group.visible?'Show original':'Show forest'
 draw(current)
}
draw()
window.review={draw,e,group}
