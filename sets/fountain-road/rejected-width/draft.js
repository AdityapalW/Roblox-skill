import * as T from 'three'
import {createEngine,cameraShot} from '../../engine/index.js'
const e=await createEngine(1080,720)
await e.load({id:'road',script:'',duration:10,look:{lighting:'Blue Sky Day',grade:'Reference',quality:'Balanced'},sets:{s:{dir:'fantasy-town'}},cast:{figure:{id:'liam',at:[0,.07,50]}},shots:[{at:0,set:'s',on:'figure',dist:7,K:0}]})
document.body.append(e.canvas)
const group=new T.Group()
group.name='Fountain approach'
group.position.set(e.sets.s.x,0,47.5)
e.stage.scene.add(group)
const views={
 Square:[[5,22,67],[0,0,46]],Road:[[1,2.6,59],[0,1.5,39]],Reverse:[[-1,14,40],[0,0,50]],Plan:[[0,34,48],[0,0,47]],Side:[[5,3,53],[0,1,48]]
}
const input=document.querySelector('input'),toggle=document.querySelector('#toggle'),nav=document.querySelector('#views')
nav.replaceChildren()
function draw(view='Square'){
 const s=cameraShot(...views[view])
 Object.assign(e.shots[0],{on:undefined,at:s.point,dist:s.dist,yaw:s.yaw,pitch:s.pitch,frame:null,fov:48})
 e.render(1)
 return e.canvas.toDataURL('image/jpeg',.92)
}
let current='Square'
for(const name in views){
 const b=document.createElement('button')
 b.textContent=name;b.onclick=()=>draw(current=name);nav.append(b)
}
// Lower the verge on private geometry copies and restore it for comparison.
const verge=[]
e.stage.scene.updateMatrixWorld(true)
e.stage.scene.traverse(m=>{
 if(!m.isMesh||!['Valley','Wildflowers','Meadow_stones','Market_lanes'].includes(m.parent.name))return
 const original=m.geometry,copy=original.clone(),p=copy.attributes.position,points=[]
 const v=new T.Vector3()
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld)
  if(Math.abs(v.x)<15&&v.z>40&&v.z<65&&v.y<4)points.push([i,Math.abs(v.x),v.z-47.5,v.y])
 }
 const inv=m.matrixWorld.clone().invert()
 verge.push({m,original,copy,points,scale:inv.elements[5]})
})
function build(){
 for(const m of group.children){m.geometry.dispose();m.material.dispose()}
 group.clear()
 const w=input.value/2
 document.querySelector('output').value=2*w+' m'
 const rows=[[ -6,2],[-4,w*.7],[-1,w],[1,w],[6,w],[8,w-.6],[13,2],[15,1.5]]
 for(const {m,original,copy,points,scale} of verge){
  const p=copy.attributes.position
  for(const [i,x,z,y] of points){
   const j=rows.findIndex(r=>r[0]>=z)
   let sink=0
   if(j>0){
    const [a,b]=rows[j-1],[c,d]=rows[j]
    const edge=b+(d-b)*(z-a)/(c-a)
    sink=Math.min(1,Math.max(0,m.parent.name==="Valley"?(edge+4-x)/3:(edge+.45-x)*2))*Math.max(0,y+.025)
   }
   p.setY(i,original.attributes.position.getY(i)-sink*scale)
  }
  p.needsUpdate=true
  m.geometry=group.visible?copy:original
 }
 for(const [name,l,r,color] of [['Field',-1,1,0xe7cf96],['West',-1,-.93,0xbfa386],['East',.93,1,0xbfa386]]){
 const v=[],idx=[]
 rows.forEach(([z,x],i)=>{
 const h=name==='Field'?.06:.078
 v.push(l*x,h,z,r*x,h,z)
 const a=i*2
 if(i)idx.push(a-2,a,a-1,a-1,a,a+1)
 })

 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals()
 const m=new T.Mesh(g,new T.MeshStandardMaterial({color}))
 m.name=name;m.receiveShadow=true;group.add(m)
 }
 draw(current)
}
toggle.onclick=()=>{group.visible=!group.visible;toggle.textContent=group.visible?'Show original':'Show draft';build()}
input.oninput=build
build()
window.review={draw,e,group}
