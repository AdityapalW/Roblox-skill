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
 joint(side+'Arm',s*.978,3.55,torso);joint(side+'Leg',s*.36,2.13,torso)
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
for(const [name,color] of Object.entries({poplin:0xf4f3ef,edge:0xe0e3e9,graphite:0x50515b,wine:0x591e29,piping:0x35121b})){
 mats[name]=new T.MeshStandardMaterial({color,roughness:name==='wine'?.32:.78,side:T.DoubleSide});mats[name].name=name
}
garment(torso,'Neck','skin',0,[[3.38,.47,.47],[3.7,.39,.4],[3.91,.32,.33]])
garment(torso,'Skirt','graphite',0,[[1.54,.765,.61],[1.59,.762,.60],[1.88,.747,.51],[2.12,.71,.48],[2.42,.563,.406]])
garment(torso,'Hem','graphite',0,[[1.525,.769,.615],[1.56,.768,.612]])
// Open both ends of the button stand, with a folded strip along each edge.
const rows=[[2.19,.736,.518,.105],[2.36,.65,.47,.044],[2.52,.553,.41,0],[2.68,.51,.39,0],[2.78,.528,.402,0],[3.01,.595,.51,0],[3.22,.667,.594,0],[3.41,.686,.548,0],[3.57,.714,.478,.128],[3.74,.68,.41,.252],[3.82,.38,.36,.27]]
function panel(name,c,lines){
 const v=[],f=[],n=lines[0].length
 lines.forEach((line,j)=>line.forEach((p,i)=>{
 v.push(...p)
 let k=j*n+i
 if(i&&j)f.push(k-n-1,k-n,k,k-n-1,k,k-1)
 }))
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(f);g.computeVertexNormals();add(torso,name,g,c)
}
for(const s of [-1,1]){
 const [arm,leg]=bones.slice(s>0?4:2),x=s*.978,u=s*.36,side=s>0?'L_':'R_'
 panel(side+'Shirt','poplin',rows.map(([y,a,d,gap])=>Array.from({length:25},(_,i)=>{
 const t=Math.asin((gap/a)**1.45),q=t+(Math.PI-t)*i/24
 return [s*a*Math.sin(q)**.69,y+.076*Math.sin(q)**2*Math.max(0,1-(y-2.19)*4),d*Math.sign(Math.cos(q))*Math.abs(Math.cos(q))**.72]
 })))
 panel(side+'Placket','edge',rows.map(([y,a,d,gap])=>[0,.012,.059,.07].map((dx,i)=>[s*(gap+dx),y,d+.009-.26*(gap+dx)**2+(i===1||i===2?.012:0)])))
 panel(side+'Collar','poplin',[[[.046,3.46,.55],[.35,3.32,.565]],[[.19,3.68,.48],[.46,3.65,.44]],[[.28,3.85,.37],[.382,3.84,.29]]].map(line=>line.map(([x,y,z])=>[x*s,y,z])))
 original(arm,side+'Hand',s>0?[55]:[72],'skin')
 scene.children.at(-1).geometry.translate(-s*1.1,0,0).scale(.77,1,.78).translate(x,0,0)
 garment(arm,side+'Sleeve','poplin',x,[[2.32,.26,.29],[2.47,.294,.326],[2.56,.27,.31],[2.89,.267,.31],[2.96,.292,.34],[3.01,.275,.32],[3.53,.313,.36],[3.7,.279,.31],[3.79,.158,.2]])
 garment(arm,side+'Cuff','edge',x,[[2.16,.31,.345],[2.39,.285,.32]])
 garment(leg,side+'Leg','skin',u,[[.8,.245,.28],[1.16,.266,.305],[1.34,.277,.31],[1.62,.30,.33],[1.72,.24,.25]])
 garment(leg,side+'Boot','wine',u,[[.079,.307,.534,.324],[.194,.31,.527,.324],[.29,.266,.37,.31],[.39,.24,.29],[.45,.264,.301],[.51,.25,.29],[.94,.306,.346],[1.114,.318,.353]])
 garment(leg,side+'Topline','piping',u,[[1.096,.322,.356],[1.124,.322,.356]])
 garment(leg,side+'Sole','piping',u,[[0,.309,.54,.332],[.099,.317,.547,.337]])
 dot(head,side+'Eye','ink',s*.18,4.21,.444,.042,.088,.022)
 dot(head,side+'Catchlight','snow',s*.18-.009,4.24,.465,.012,.016,.007)
}
const smile=new T.QuadraticBezierCurve3(new T.Vector3(-.1,4.06,.45),new T.Vector3(0,3.98,.45),new T.Vector3(.1,4.06,.45))
add(head,'Smile',new T.TubeGeometry(smile,12,.014,6,false),'ink')
for(const i of [2,3,5,6,7])dot(torso,'Button_'+i,'snow',0,rows[i][0],rows[i][2]+.028,.031,.031,.018)
globalThis.FileReader=class{async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}}
fs.writeFileSync('draft.glb',Buffer.from(await new GLTFExporter().parseAsync(scene,{binary:true})))
const check=(await load('draft.glb')).scene
const manifest={joints:{},meshes:[]}
check.traverse(o=>{if(o.isBone)manifest.joints[o.name]=o.getWorldPosition(new T.Vector3()).toArray()
if(o.isSkinnedMesh)manifest.meshes.push([o.name,o.material.name,o.skeleton.bones[o.geometry.attributes.skinIndex.getX(0)].name])})
if(Object.keys(manifest.joints).length!==6||manifest.meshes.length!==scene.children.length-1)throw Error('rig')
fs.writeFileSync('manifest.json',JSON.stringify(manifest,null,2))
