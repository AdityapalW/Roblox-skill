import * as T from 'three'
import {createEngine,cameraShot} from '../../engine/index.js'
const e=await createEngine(1080,720)
await e.load({id:'road',script:'',duration:10,look:{lighting:'Blue Sky Day',grade:'Reference',quality:'Balanced'},sets:{s:{dir:'fantasy-town'}},cast:{figure:{id:'liam',at:[0,.07,50]}},shots:[{at:0,set:'s',on:'figure',dist:7,K:0}]})
document.body.append(e.canvas)
const group=new T.Group()
group.name='South woods'
e.stage.scene.add(group)
const {sin,cos,abs,max,min}=Math
const smooth=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const path=z=>z<=112?0:12*(1-cos((z-112)/15))
const rise=z=>smooth(112,162,z)*5
function land(x,z){
 const d=abs(x-path(z))
 return rise(z)+smooth(2,18+4*sin(z*.13),d)*(3.7+1.6*sin(z*.1+x*.09)+1.2*cos(x*.23-z*.15))+
 smooth(4,10,d)*.26*sin(x*.74+z*.36)
}
const edits=[]
e.stage.scene.updateMatrixWorld(true)
e.stage.scene.traverse(m=>{
 if(!m.isMesh||!['Valley','Wildflowers','Meadow_stones'].includes(m.parent.name))return
 const old=m.geometry,g=old.clone(),p=g.attributes.position,v=new T.Vector3(),inv=m.matrixWorld.clone().invert()
 const distant=p.count===25740
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld)
  const {x,y,z}=v
  if(z<43)continue
  if(distant){
    v.z+=115*smooth(43,65,z)*(1-smooth(39,85,abs(x)))
  }else if(m.parent.name==='Valley'){
    if(y< -1||z>100)continue
    const f=smooth(44,54,z)*(1-smooth(24,45,abs(x)))
    v.y=T.MathUtils.lerp(y,land(x,z),f)
  }else if(z>46&&abs(x)<43)v.y-=22
  v.applyMatrix4(inv);p.setXYZ(i,v.x,v.y,v.z)
 }
 g.computeVertexNormals();g.computeBoundingSphere()
 edits.push({m,old,g});m.geometry=g
})
function sheet(name,n,k,point,color){
 const v=[],idx=[],colors=[]
 for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
  const [x,y,z]=point(i,j),a=v.length/3
  v.push(x,y,z)
  const c=new T.Color(color).multiplyScalar(.89+.08*sin(x*.45+z*.13)+.05*cos(z*.7))
  colors.push(...c.toArray())
  if(i&&j)idx.push(a-n-2,a-1,a-n-1,a-n-1,a-1,a)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(idx);g.computeVertexNormals()
 const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true}))
 m.receiveShadow=true;m.name=name;group.add(m)
}
sheet('Rolling woodland',140,110,(i,j)=>[i-70,land(i-70,j+100),j+100],0x84b455)
sheet('Trail',1,192,(i,j)=>{
 const z=112+j*.5,dx=(path(z+.01)-path(z-.01))*50
 return [path(z)+(i-.5)*3*Math.hypot(1,dx),rise(z)+.045,z]
},0xe7cf96)
let seed=611
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const batches={}
function add(type,x,y,z,w,h,d,color){
 ;(batches[type]??=[]).push([new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),rand()*6),new T.Vector3(w,h,d)),color])
}
const pick=a=>a[Math.floor(rand()*a.length)]
for(let z=51;z<199;z+=4)for(const side of [-1,1])for(let row=0;row<7;row++){
 if(rand()<.19)continue
 const b=z+rand()*3,x=path(b)+side*(4+row*4.5+rand()*3),y=land(x,b),h=5+rand()*8
 if(b<56&&abs(x)>10)continue
 add('Trunks',x,y+h*.26-.5,b,.19+h*.012,h*.6+1,.24,0x694735)
 if(rand()<.48){
 for(let j=0;j<3;j++)add('Fir',x,y+h*(.44+j*.18),b,h*(.26-j*.047),h*.49,h*(.26-j*.047),[0x235c48,0x317553,0x518753][j])
 }else for(let j=0;j<5;j++)add('Crowns',x+cos(j*2)*1.35,y+h*(.55+j*.067),b+sin(j*2)*1.35,h*.235,h*.24,h*.23,pick([0x467941,0x67983f,0x3e804c,0x81a744]))
}
for(let i=0;i<2200;i++){
 const z=48+rand()*140,x=path(z)+(rand()<.5?-1:1)*(2.25+rand()**2*12),r=.12+rand()**3*.78
 add('Understory',x,land(x,z)-.06,z,r,r*(.45+rand()),r*.8,pick([0x638c39,0x508244,0x90ad48,0x999681]))
}
for(const [name,items] of Object.entries(batches)){
 const geo=name==='Trunks'?new T.CylinderGeometry(.6,1,1,7):name==='Fir'?new T.ConeGeometry(1,1,8):new T.DodecahedronGeometry()
 const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({flatShading:true}),items.length)
 items.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(c))})
 mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh)
}
const views={
 Outbound:[[.8,1.85,44],[0,1.25,60]],Forest:[[0,2,63],[0,1.7,88]],Bend:[[0,2,108],[3,1.7,126]],Overlook:[[-19,48,42],[0,0,89]],Return:[[0,2,60],[0,1.6,36]],Trail:[[6,3,128],[17,4,142]]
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
 toggle.textContent=group.visible?'Show original':'Show draft'
 draw(current)
}
draw()
window.review={draw,e,group}
