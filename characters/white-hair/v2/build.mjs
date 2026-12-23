import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import fs from 'node:fs'
process.chdir(import.meta.dirname)
const load=async path=>new GLTFLoader().parseAsync(new Uint8Array(fs.readFileSync(path)).buffer,'')
const src=await load('../../assets/I added/roblox_female.glb')
const parts=[]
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
 for(const arr of groups.values()){
 let geo=new T.BufferGeometry()
 for(const key of ['position','normal'])geo.setAttribute(key,new T.Float32BufferAttribute(arr.flatMap(i=>Array.from(g.attributes[key].array.slice(i*3,i*3+3))),3))
 geo.translate(1,-7.6,0).rotateX(-Math.PI/2);geo.computeBoundingBox()
 parts.push(geo)
 }
})
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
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
 joint(side+'Arm',s*1.1,3.55,torso);joint(side+'Leg',s*.39,2.13,torso)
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
function original(b,name,ids,c){add(b,name,mergeGeometries(ids.map(i=>parts[i])).rotateY(Math.PI),c)}
original(head,'Ponytail_and_fringe',Array.from({length:46},(_,i)=>i),'snow')
original(head,'Complexion',[62],'skin')
function dot(b,name,c,x,y,z,a,h,d){
 add(b,name,new T.SphereGeometry(1,16,10).scale(a,h,d).translate(x,y,z),c)
}
// Rounded rectangular fabric panels with independently flared cross sections.
function garment(b,name,c,x,rows){
 const v=[],faces=[],n=32
 for(const [j,[y,a,front,back=front]] of rows.entries()){
 for(let i=0;i<n;i++){
 const t=i*2*Math.PI/n,f=u=>Math.sign(u)*Math.pow(Math.abs(u),.54)
 v.push(x+a*f(Math.sin(t)),y,(front-back)/2+(front+back)/2*f(Math.cos(t)))
 let k=j*n+i,l=j*n+(i+1)%n
 if(j)faces.push(k-n,l-n,k,l-n,l,k)
 }}
 const end=v.length/3;v.push(...v.slice(0,n*3),...v.slice(-n*3))
 for(let i=1,k=end+n;i<n-1;i++)faces.push(end,end+i+1,end+i,k,k+i,k+i+1)
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(faces);g.computeVertexNormals();add(b,name,g,c)
}
garment(torso,'Pullover','knit',0,[[2.02,.76,.55,.64],[2.29,.84,.63,.68],[2.39,.81,.6,.65],[2.45,.77,.58,.61],[2.68,.71,.555,.55],[2.93,.75,.67,.58],[3.23,.816,.76,.57],[3.63,.87,.59,.54],[3.77,.77,.45,.47],[3.84,.44,.39,.43]])
garment(torso,'Waistband','rib',0,[[1.99,.77,.55,.65],[2.15,.82,.61,.68]])
garment(torso,'Rollneck','cream',0,[[3.69,.59,.53,.57],[3.77,.63,.55,.58],[3.92,.58,.49,.55]])
for(const s of [-1,1]){
 const [arm,leg]=bones.slice(s>0?4:2),x=s*1.1,u=s*.405,side=s>0?'L_':'R_'
 original(arm,side+'Hand',s>0?[55]:[72],'skin')
 garment(arm,side+'Sleeve','knit',x,[[2.29,.36,.37,.46],[2.48,.47,.45,.54],[2.58,.43,.42,.52],[2.66,.46,.45,.54],[3.42,.42,.41,.49],[3.62,.41,.4,.48],[3.76,.34,.33,.39],[3.82,.22,.23,.29]])
 garment(arm,side+'Cuff','rib',x,[[2.17,.38,.38,.49],[2.36,.4,.4,.51]])
 garment(arm,side+'Stripe','cream',x,[[2.23,.39,.39,.5],[2.28,.4,.4,.51]])
 garment(leg,side+'Jeans','denim',u,[[.41,.35,.42,.5],[.63,.39,.46,.52],[.72,.36,.41,.5],[.79,.39,.45,.52],[1.2,.37,.42,.5],[1.91,.404,.48,.58],[2.16,.38,.45,.55]])
 garment(leg,side+'Boot','leather',u,[[.07,.4,.69,.54],[.26,.395,.67,.53],[.36,.38,.5,.52],[.54,.39,.46,.54]])
 garment(leg,side+'Sole','sole',u,[[0,.395,.69,.54],[.115,.405,.71,.55]])
 dot(head,side+'Eye','ink',s*.18,4.21,.444,.042,.088,.022)
 dot(head,side+'Catchlight','snow',s*.18-.009,4.24,.465,.012,.016,.007)
}
const smile=new T.QuadraticBezierCurve3(new T.Vector3(-.1,4.06,.45),new T.Vector3(0,3.98,.45),new T.Vector3(.1,4.06,.45))
add(head,'Smile',new T.TubeGeometry(smile,12,.014,6,false),'ink')
for(let i=0;i<3;i++)dot(torso,'Button_'+i,'brass',0,3.59-i*.16,.625+i*.066,.041,.041,.026)
globalThis.FileReader=class{async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}}
fs.writeFileSync('draft.glb',Buffer.from(await new GLTFExporter().parseAsync(scene,{binary:true})))
const check=(await load('draft.glb')).scene
const manifest={joints:{},meshes:[]}
check.traverse(o=>{if(o.isBone)manifest.joints[o.name]=o.getWorldPosition(new T.Vector3()).toArray()
if(o.isSkinnedMesh)manifest.meshes.push([o.name,o.material.name,o.skeleton.bones[o.geometry.attributes.skinIndex.getX(0)].name])})
if(Object.keys(manifest.joints).length!==6||manifest.meshes.length!==scene.children.length-1)throw Error('rig')
fs.writeFileSync('manifest.json',JSON.stringify(manifest,null,2))
