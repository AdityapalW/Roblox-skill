import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import fs from 'node:fs'
process.chdir(import.meta.dirname)
const load=async path=>new GLTFLoader().parseAsync(new Uint8Array(fs.readFileSync(path)).buffer,'')
const src=await load('../../assets/I added/roblox_female.glb')
const parts=[],sources=[]
src.scene.traverse(o=>{
 if(!o.isMesh)return
 let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,p=g.attributes.position
 const ids=new Map(),parent=[]
 function root(i){return parent[i]===i?i:parent[i]=root(parent[i])}
 for(let i=0;i<p.count;i++){
 let k=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>x.toFixed(4)).join()
 parent[i]=i
 if(ids.has(k))parent[i]=root(ids.get(k))
 ids.set(k,i)
 parent[root(i)]=root(i-i%3)
 }
 const groups=Map.groupBy([...parent.keys()],root)
 const mapping=new Map();sources.push({o,mapping})
 for(const arr of groups.values()){
 let geo=new T.BufferGeometry()
 for(const key of ['position','normal'])geo.setAttribute(key,new T.Float32BufferAttribute(arr.flatMap(i=>Array.from(g.attributes[key].array.slice(i*3,i*3+3))),3))
 geo.translate(1,-7.6,0).rotateX(-Math.PI/2);geo.computeBoundingBox()
 for(const i of arr)mapping.set(o.geometry.index?.getX(i)??i,parts.length)
 parts.push(geo)
 }
})
const scene=new T.Scene(), bones=[],mats={}
for(const [name,color] of Object.entries({skin:0xd99670,snow:0xfafaff,ink:0x251b28,knit:0x5999a2,rib:0x386772,cream:0xffebc9,denim:0x515a76,leather:0x754635,sole:0x221d25,brass:0xeab86b})){
 mats[name]=new T.MeshStandardMaterial({color,roughness:.78,side:T.DoubleSide});mats[name].name=name
}
function joint(name,x,y,parent=scene){
 const b=new T.Bone();b.name=name;b.position.set(x,y,0);if(parent!==scene)b.position.sub(parent.position)
 parent.add(b);bones.push(b);return b
}
const torso=joint('Torso',0,2.12),head=joint('Head',0,3.8,torso)
for(const s of [-1,1]){
 const side=s>0?'Left':'Right'
 joint(side+'Arm',s*1.10,3.55,torso);joint(side+'Leg',s*.38,2.13,torso)
}
scene.updateMatrixWorld()
const rig=new T.Skeleton(bones)
function add(b,name,g,color){
 const mesh=new T.SkinnedMesh(g,mats[color]);mesh.name=name
 const count=g.attributes.position.count,idx=new Uint16Array(count*4),w=new Float32Array(count*4)
 for(let i=0;i<count;i++){idx[i*4]=bones.indexOf(b);w[i*4]=1}
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(idx,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(w,4))
 scene.add(mesh);mesh.bind(rig);return mesh
}
function dot(b,name,c,x,y,z,a,h,d){
 add(b,name,new T.SphereGeometry(1,16,10).scale(a,h,d).translate(x,y,z),c)
}
for(const [name,color] of Object.entries({poplin:0xf4f3ef,edge:0xe0e3e9,graphite:0x81716f,black:0x100e13,shoe:0x17141a,gold:0xeac27d,wine:0x591e29,piping:0x35121b})){
 mats[name]=new T.MeshStandardMaterial({color,roughness:name==='shoe'?.32:.78,side:T.DoubleSide});mats[name].name=name
}
// Keep every original vertex and triangle, including all covered surfaces.
const groups=[[46,47,48,49,50,51,52,56,57,66,67,68],[62],[69,70,71,72],[58,59,60,61],[53,54,55],[63,64,65]]
const align=new T.Matrix4().makeRotationY(Math.PI).multiply(new T.Matrix4().makeRotationX(-Math.PI/2)).multiply(new T.Matrix4().makeTranslation(1,-7.6,0))
for(const {o,mapping} of sources){
 const g=o.geometry.clone().applyMatrix4(align)
 add(torso,'Source_'+o.name,g,o.name==='Object_2'?'black':'skin')
 const attr=g.attributes.skinIndex
 for(let i=0;i<attr.count;i++){
  const id=mapping.get(i),j=id<46?1:groups.findIndex(a=>a.includes(id))
  if(j<0)throw Error('Unmapped vertex')
  attr.setX(i,j)
 }
}
// Intersect source triangles with horizontal planes. Offset the supporting
// lines of each cross section and sample the resulting envelope radially.
function section(ids,y,cx,pad){
 const pts=[]
 for(const id of ids){
  const p=parts[id].attributes.position
  for(let i=0;i<p.count;i++){
   const j=i%3===2?i-2:i+1,a=p.getY(i),b=p.getY(j)
   if((a<=y)===(b<=y))continue
   const t=(y-a)/(b-a)
   pts.push([-T.MathUtils.lerp(p.getX(i),p.getX(j),t)-cx,-T.MathUtils.lerp(p.getZ(i),p.getZ(j),t)])
  }
 }
 if(!pts.length)throw Error('Empty section '+y)
 const planes=Array.from({length:40},(_,i)=>{
  const a=i*Math.PI/20,x=Math.sin(a),z=Math.cos(a)
  return [x,z,Math.max(...pts.map(([u,v])=>x*u+z*v))+pad]
 })
 return angle=>{
  const x=Math.sin(angle),z=Math.cos(angle)
  let r=Infinity
  for(const [u,v,h] of planes)if(x*u+z*v>0)r=Math.min(r,h/(x*u+z*v))
  return [cx+r*x,y,r*z]
 }
}
function panel(b,name,c,lines){
 const v=[],f=[],n=lines[0].length
 lines.forEach((line,j)=>line.forEach((p,i)=>{
 v.push(...p)
 let k=j*n+i
 if(i&&j)f.push(k-n-1,k-n,k,k-n-1,k,k-1)
 }))
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(f);g.computeVertexNormals();add(b,name,g,c)
}
function wrap(b,name,c,ids,x,rows){
 panel(b,name,c,rows.map(([y,pad,sample=y,toe=0])=>{
 const at=section(ids,sample,x,pad)
 return Array.from({length:49},(_,i)=>{
 const a=i*Math.PI/24,[u,,z]=at(a)
 if((name.endsWith("Sleeve")&&y===3.816)||(name.endsWith("Sole")&&y===-.04))return [x,y,0]
 if(name==="Pencil_skirt"){
  const pleat=.024*(1+Math.cos(16*a))*Math.max(0,2.16-y)

  return [u+pleat*Math.sin(a),y,z+Math.sign(z)*Math.max(0,2.14-y)*.25+pleat*Math.cos(a)]
 }
 return [u,y,z+toe*Math.max(0,Math.cos(a))]
 })
 }))
}
const hips=[...groups[0],...groups[3],...groups[5]]
wrap(torso,'Pencil_skirt','graphite',hips,0,[[1.46,.085,1.54],[1.5,.085,1.58],[1.62,.085,1.7],[1.77,.08],[1.9,.067],[2,.06],[2.12,.04],[2.23,.04],[2.33,.04],[2.39,.04]])
const shirt=[2.19,2.27,2.34,2.4,2.48,2.56,2.65,2.76,2.85,2.86,2.89,2.91,2.98,3.06,3.15,3.22,3.29,3.38,3.46,3.54,3.62,3.7,3.76,3.81]
const sections=shirt.map(y=>section(groups[0],Math.min(y,3.73),0,y<2.42?.082:y>=2.85&&y<3.13?.083:.048))
for(const s of [-1,1]){
 const k=s>0?4:2,arm=bones[k],leg=bones[k+1],x=s*1.1,u=s*.38,side=s>0?'L_':'R_'
 const edge=y=>Math.max(0,(2.5-y)*.65,(y-3.39)*1.45)
 panel(torso,side+'Blouse','poplin',sections.map((at,j)=>Array.from({length:33},(_,i)=>{
 const y=shirt[j],a=edge(y),[xx,,z]=at(s*(a+(Math.PI-a)*i/32)
 )
 return [xx,y,z]
 })))
 panel(torso,side+'Placket','edge',sections.map((at,j)=>[0,.02,.09,.11].map(t=>{
 const y=shirt[j],[xx,,z]=at(s*(edge(y)+t))
 return [xx,y,z+.012]
 })))
 panel(torso,side+'Collar','poplin',[[[.04,3.44,.68],[.35,3.32,.769]],[[.18,3.66,.53],[.48,3.63,.54]],[[.28,3.83,.44],[.42,3.81,.36]]].map(line=>line.map(([x,y,z])=>[x*s,y,z])))
 wrap(arm,side+'Sleeve','poplin',groups[k],x,[[3.19,.046],[3.26,.043],[3.42,.032],[3.56,.034],[3.65,.044],[3.72,.05],[3.8,.032,3.7],[3.815,.025,3.7],[3.816,-.25,3.7]])
 wrap(arm,side+'Sleeve_band','edge',groups[k],x,[[3.17,.052],[3.24,.055]])
 wrap(leg,side+'Sock','poplin',groups[k+1],u,[[.19,.021],[.43,.025],[.62,.018],[.81,.023]])
 wrap(leg,side+'Ribbing','edge',groups[k+1],u,[[.78,.033],[.86,.033]])
 wrap(leg,side+'Mary_Jane','shoe',groups[k+1],u,[[.015,.04,.14,.21],[.14,.044,.14,.2],[.21,.042,.21,.15],[.25,.04,.25,.07],[.26,.028,.26,0]])
 wrap(leg,side+'Strap','black',groups[k+1],u,[[.326,.043],[.394,.043]])
 dot(leg,side+'Buckle','gold',s*.774,.36,.205,.032,.043,.049)
 wrap(arm,side+'Bracelet','gold',groups[k],x,[[2.205,.026],[2.241,.026]])
 const ring=new T.TorusGeometry(.155,.016,8,40)
 add(head,side+'Round_frames',ring.translate(s*.195,4.245,.559),'black')
 function curve(label,points,r,c='black'){
  const path=new T.CatmullRomCurve3(points.map(([a,b,d])=>new T.Vector3(s*a,b,d)))
  add(head,side+label,new T.TubeGeometry(path,24,r,8,false),c)
 }
 curve('Temple',[[.35,4.25,.559],[.506,4.24,.39],[.545,4.23,0]],.015)
 // Tapered locks, moving as a unit with the head.
 function wave(label,points,width,depth){
  const path=new T.CatmullRomCurve3(points.map(([a,b,d])=>new T.Vector3(s*a,b,d)))
  panel(head,side+label,'black',Array.from({length:29},(_,j)=>{
   const t=j/28,p=path.getPoint(t),r=Math.min(1,.4+5*t,Math.pow((1-t)*4,.73))
   return Array.from({length:15},(_,i)=>{
    const a=i*Math.PI/7
    return [p.x+width*r*Math.cos(a),p.y,p.z+depth*r*Math.sin(a)]
   })
  }))
 }
 wave('Front_wave',[[.23,4.97,0],[.61,4.61,.18],[.62,4.13,.39],[.55,3.79,.55],[.62,3.41,.69],[.52,3.02,.74],[.6,2.71+s*.12,.62]],.169,.117)
 wave('Back_wave',[[.32,4.91,-.21],[.59,4.41,-.37],[.6,3.98,-.55],[.48,3.51,-.7],[.53,3.05,-.69],[.32,2.53,-.86]],.265,.188)
 wrap(leg,side+'Sole','black',groups[k+1],u,[[-.04,-.29,.14],[-.039,.04,.14,.22],[.06,.044,.14,.22]])
 dot(head,side+'Eye','ink',s*.18,4.21,.444,.042,.088,.022)
 dot(head,side+'Catchlight','snow',s*.18-.009,4.24,.465,.012,.016,.007)
}
add(head,'Bridge',new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(-.048,4.26,.56),new T.Vector3(0,4.30,.56),new T.Vector3(.048,4.26,.56)),10,.014,8,false),'black')
const smile=new T.QuadraticBezierCurve3(new T.Vector3(-.1,4.06,.45),new T.Vector3(0,3.98,.45),new T.Vector3(.1,4.06,.45))
add(head,'Smile',new T.TubeGeometry(smile,12,.014,6,false),'ink')
for(const i of [5,7,11,13,16])dot(torso,"Button_"+i,"snow",0,shirt[i],sections[i](0)[2]+.025,.032,.032,.021)
globalThis.FileReader=class{async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}}
fs.writeFileSync('laura.glb',Buffer.from(await new GLTFExporter().parseAsync(scene,{binary:true})))
const check=(await load('laura.glb')).scene
const manifest={joints:{},meshes:[]}
check.traverse(o=>{if(o.isBone)manifest.joints[o.name]=o.getWorldPosition(new T.Vector3()).toArray()
if(o.isSkinnedMesh)manifest.meshes.push([o.name,o.material.name,o.skeleton.bones[o.geometry.attributes.skinIndex.getX(0)].name])})
if(Object.keys(manifest.joints).length!==6||manifest.meshes.length!==scene.children.length-1)throw Error('rig')
manifest.sourceCheck=[]
for(const {o} of sources){
 const mesh=check.getObjectByName('Source_'+o.name),g=mesh.geometry,base=o.geometry
 if(g.attributes.position.count!==base.attributes.position.count||g.index.count!==base.index.count||!base.index.array.every((v,i)=>v===g.index.array[i]))throw Error('Source topology mismatch')
 let maxError=0
 const joints=new Set()
 for(let i=0;i<base.attributes.position.count;i++){
  const target=new T.Vector3().fromBufferAttribute(base.attributes.position,i).applyMatrix4(align)
  const actual=mesh.getVertexPosition(i,new T.Vector3())
  maxError=Math.max(maxError,target.distanceTo(actual))
  joints.add(mesh.skeleton.bones[g.attributes.skinIndex.getX(i)].name)
 }
 if(!(maxError<1e-6))throw Error('Source mismatch '+maxError)
 manifest.meshes.find(row=>row[0]===mesh.name)[2]=[...joints]
 manifest.sourceCheck.push({name:o.name,vertices:base.attributes.position.count,triangles:g.index.count/3,maxError})
}
console.table(manifest.sourceCheck)
fs.writeFileSync('manifest.json',JSON.stringify(manifest,null,2))
