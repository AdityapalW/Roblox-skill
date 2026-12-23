import * as T from 'three'
export function installWoods(scene){
const group=new T.Group()
group.name='South woods'
scene.add(group)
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
scene.updateMatrixWorld(true)
scene.traverse(m=>{
 if(!m.isMesh||!['Valley','Wildflowers','Meadow_stones'].includes(m.parent.name))return
 const old=m.geometry,g=old.clone(),p=g.attributes.position,v=new T.Vector3(),inv=m.matrixWorld.clone().invert()
 g.computeBoundingBox()
 const distant=m.parent.name==='Valley'&&g.boundingBox.min.y< -20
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
  }else if(m.parent.name==='Wildflowers'){
    // Keep all four vertices of a tuft together at the boundary.
    const root=i-i%4
    if(p.getZ(root)>46&&abs(p.getX(root))<43)v.y-=22
  }else if(z>46&&abs(x)<43)v.y-=22
  v.applyMatrix4(inv);p.setXYZ(i,v.x,v.y,v.z)
 }
 if(m.parent.name==='Valley')g.computeVertexNormals()
 g.computeBoundingSphere()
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
// All detail follows the layout RNG so edits cannot move the approved trees.
function firGeometry(){
 const g=new T.ConeGeometry(1,1,16,3),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),a=Math.atan2(x,z)
  const t=.93+.12*cos(a*8)+.05*sin(a*3)
  p.setXYZ(i,x*t,p.getY(i)-.09*cos(8*a)*Math.hypot(x,z),z*t)
 }
 g.computeVertexNormals()
 return g
}
const up=new T.Vector3(0,1,0)
function limb(start,end,r){
 const dir=end.clone().sub(start)
 const mat=new T.Matrix4().compose(start.clone().lerp(end,.5),
  new T.Quaternion().setFromUnitVectors(up,dir.clone().normalize()),new T.Vector3(r,dir.length(),r))
 ;(batches.Limbs??=[]).push([mat,0x67432c])
}
for(const [matrix] of batches.Trunks){
 const base=new T.Vector3().setFromMatrixPosition(matrix),{x,z}=base
 if(z>162||abs(x-path(z))>17)continue
 const h=(matrix.elements[5]-1)/.6
 for(let j=0;j<5;j++){
  const a=j*2.4+z,r=.55+rand()*.55
  limb(new T.Vector3(x,land(x,z)+.42,z),new T.Vector3(x+sin(a)*r,land(x+sin(a)*r,z+cos(a)*r)-.12,z+cos(a)*r),.15)
  const y=base.y+h*(.13+j*.045)
  limb(new T.Vector3(x,y,z),new T.Vector3(x+sin(a)*h*.17,y+h*.14,z+cos(a)*h*.17),h*.016)
 }
}
for(const [matrix] of batches.Crowns){
 const {x,y,z}=new T.Vector3().setFromMatrixPosition(matrix)
 if(z>166||abs(x-path(z))>19)continue
 const r=new T.Vector3().setFromMatrixScale(matrix).x
 for(let j=0;j<7;j++){
  const a=j*2.4+z,t=r*(.23+rand()*.32)
  add('Leaf sprays',x+sin(a)*r*.86,y+(.55-rand())*r,z+cos(a)*r*.86,t,t*.85,t,pick([0x87ae47,0x689939,0x6b9f4b,0x488455]))
 }
}
for(const [matrix,color] of batches.Fir){
 const {x,y,z}=new T.Vector3().setFromMatrixPosition(matrix)
 if(z>160||abs(x-path(z))>16)continue
 const r=new T.Vector3().setFromMatrixScale(matrix).x
 for(let j=0;j<9;j++){
  const a=j*2.4+y,t=r*(.24+rand()*.19)
  add('Boughs',x+sin(a)*r*.74,y-matrix.elements[5]*.32+rand()*.34,z+cos(a)*r*.74,t,t*.7,t,color)
 }
}
// Use the loaded town atlas with the same four UV strips and upward normals.
const flowers=edits.find(({m})=>m.parent.name==='Wildflowers').m
const pos=[],normals=[],uv=[],indices=[]
function tuft(x,z,h,k,a){
 const y=land(x,z)-.065,dx=.61*h*cos(a),dz=.61*h*sin(a),u=k/4,i=pos.length/3
 const tx=.48*h*sin(a),tz=-.48*h*cos(a)
 pos.push(x-dx,y,z-dz,x+dx,y,z+dz,x+dx+tx,y+h,z+dz+tz,x-dx+tx,y+h,z-dz+tz)
 uv.push(u,1,u+.25,1,u+.25,0,u,0)
 normals.push(0,1,0,0,1,0,0,1,0,0,1,0)
 indices.push(i,i+1,i+2,i,i+2,i+3,i+2,i+1,i,i+3,i+2,i)
}
for(let i=0;i<34000;i++){
 const z=46+rand()*148,d=rand()**1.7*17,side=rand()<.5?-1:1
 const slope=(path(z+.01)-path(z-.01))*50
 const x=path(z)+side*(1.68*Math.hypot(1,slope)+d)
 if(z<54&&d>2+(z-46)*.9)continue
 const patch=.5+.22*sin(z*.53+x*.74)+.21*cos(z*1.1-x*.36)+.09*sin(x*2.4+z)
 const h=(.25+.28*rand())*(.5+patch)*smooth(0,.65,d)
 if(h<.12)continue
 const a=rand()*6.28
 tuft(x,z,h,rand()<.28?1:0,a)
 if(rand()<(patch-.39)*3.2)tuft(x,z,h*1.52,rand()<.55?2:3,a+1.57)
}
const grass=new T.BufferGeometry()
for(const [name,data,size] of [['position',pos,3],['normal',normals,3],['uv',uv,2]])grass.setAttribute(name,new T.Float32BufferAttribute(data,size))
grass.setIndex(indices)
const verge=new T.Mesh(grass,flowers.material)
verge.name='Town daisies and meadow grass'
verge.receiveShadow=true
group.add(verge)
for(let i=0;i<1250;i++){
 const z=49+rand()*148,slope=(path(z+.01)-path(z-.01))*50
 const x=path(z)+(rand()<.5?-1:1)*(1.5*Math.hypot(1,slope)+rand()**2*.72)
 const r=.04+rand()**3*.18
 add('Trail gravel',x,land(x,z)+.028,z,r,.02+r*.12,r*.76,pick([0xdcc994,0xcdb786,0xe7cf96,0xb5a486]))
}

for(const [name,items] of Object.entries(batches)){
 const geo=['Trunks','Limbs'].includes(name)?new T.CylinderGeometry(.6,1,1,7):name==='Fir'?firGeometry():new T.DodecahedronGeometry()
 const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({flatShading:true}),items.length)
 items.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(c))})
 mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh)
}
return {group,edits}
}
