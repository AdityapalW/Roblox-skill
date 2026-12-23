// World-space position-based cloth, measured in metres. Fixed steps, no wall clock.
import * as T from 'three'
const V=T.Vector3, N=80, H=21, pin=N*(H-2), count=N*H
const index=(x,y)=>y*N+(x+N)%N
const up=new V(0,1,0)
const margin=.011

// A convex support cage for each moving body segment. Fit once, animate with the bone.
function cage(object,points,stats){
 const clearance=/Leg/.test(object.name)?.019:margin
 const box=new T.Box3().setFromPoints(points)
 const axes=[]
 for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
  if(!x&&!y&&!z)continue
  const dir=new V(x,y,z).normalize()
  axes.push({dir,offset:points.reduce((a,p)=>Math.max(a,p.dot(dir)),-Infinity)})
 }
 const bounds=new T.Box3(),inv=new T.Matrix4(),last=new T.Matrix4(),q=new V(),normal=new V(),travel=new V()
 let scale=1,first=true
 return {
  update(){
   const m=object.matrixWorld
   if(first)last.copy(m)
   inv.copy(m).invert()
   scale=object.getWorldScale(q).x
   bounds.copy(box).applyMatrix4(m).expandByScalar(clearance)
   first=false
  },
  commit(){last.copy(object.matrixWorld)},
  project(p,prev,friction){
   if(!bounds.containsPoint(p))return
   q.copy(p).applyMatrix4(inv)
   let gap=-Infinity,axis
   for(const a of axes){
    const d=(a.dir.dot(q)-a.offset)*scale
    if(d>=clearance)return
    if(d>gap){gap=d;axis=a.dir}
   }
   normal.copy(axis).transformDirection(object.matrixWorld)
   if(friction){
    travel.copy(q).applyMatrix4(last).sub(prev)
    travel.addScaledVector(normal,-travel.dot(normal))
    p.addScaledVector(travel,-Math.min(.65,.48*(clearance-gap)/(travel.length()+1e-8)))
   }
   p.addScaledVector(normal,clearance-gap)
   stats[object.name]=(stats[object.name]||0)+1
  }
 }
}
function contacts(root,obstacles,stats){
 const sets=new Map(),v=new V()
 root.traverse(o=>{
  if(!o.isSkinnedMesh||!o.name.startsWith('Source_'))return
  const {position,skinIndex}=o.geometry.attributes
  for(let i=0;i<position.count;i++){
   const j=skinIndex.getX(i),b=o.skeleton.bones[j]
   v.fromBufferAttribute(position,i)
   if(b.name==='Head'||(b.name==='Torso'&&v.y>2.53))continue
   if(!sets.has(b))sets.set(b,[])
   sets.get(b).push(v.clone().applyMatrix4(o.bindMatrix).applyMatrix4(o.skeleton.boneInverses[j]))
  }
 })
 for(const o of obstacles){
  const p=o.geometry.attributes.position
  sets.set(o,Array.from({length:p.count},(_,i)=>new V().fromBufferAttribute(p,i)))
 }
 return [...sets].map(([o,pts])=>cage(o,pts,stats))
}

// Spatial hash of cloth triangles. Separate nearby non-neighbour vertices
// from the face or its closest edge, sharing correction by barycentric mass.
function selfContact(points,triangles,stats){
 const cell=.055,thick=.009,hash=new Map()
 const hashKey=(x,y,z)=>x+4096*y+16777216*z
 const grid=x=>Math.floor(x/cell)
 for(let i=0;i<pin;i++){
  const p=points[i],k=hashKey(grid(p.x),grid(p.y),grid(p.z))
  if(!hash.has(k))hash.set(k,[])
  hash.get(k).push(i)
 }
 const tri=new T.Triangle(),q=new V(),d=new V(),w=new V(),bounds=new T.Box3()
 for(let j=0;j<triangles.length;j+=3){
  const a=triangles[j],b=triangles[j+1],c=triangles[j+2]
  tri.set(points[a],points[b],points[c])
  bounds.makeEmpty().expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c).expandByScalar(thick)
  const {min,max}=bounds
  for(let x=grid(min.x);x<=grid(max.x);x++)for(let y=grid(min.y);y<=grid(max.y);y++)for(let z=grid(min.z);z<=grid(max.z);z++){
   const ids=hash.get(hashKey(x,y,z))
   if(!ids)continue
   for(const i of ids){
    if(i===a||i===b||i===c||!bounds.containsPoint(points[i]))continue
    tri.closestPointToPoint(points[i],q)
    d.subVectors(points[i],q)
    const len=d.length()
    if(len>=thick||len<1e-8||!tri.getBarycoord(q,w))continue
    d.multiplyScalar((thick-len)/len/(1+w.lengthSq()))
    points[i].add(d)
    if(a<pin)points[a].addScaledVector(d,-w.x)
    if(b<pin)points[b].addScaledVector(d,-w.y)
    if(c<pin)points[c].addScaledVector(d,-w.z)
    stats.self++
   }
  }
 }
}

export function skirtCloth(actor,scene,obstacles){
 const original=actor.root.getObjectByName('Pencil_skirt')
 const source=original.geometry.attributes.position
 if(source.count!==490)throw Error('Expected the ten-ring lead skirt')
 const rest=[],verts=[],uv=[],triangles=[],constraints=[],stats={self:0}
 const bone=actor.rig.bones.get('torso').bone
 const bi=original.skeleton.bones.indexOf(bone)
 const bind=original.skeleton.boneInverses[bi].clone().multiply(original.bindMatrix)
 const scale=actor.root.getWorldScale(new V()).x
 for(let j=0;j<H;j++)for(let i=0;i<N;i++){
  const s=i/N*48,k=Math.floor(s),y=1.46+.93*j/(H-1)
  let r=0
  while(r<8&&source.getY((r+1)*49)<y)r++
  const row=r=>new V().fromBufferAttribute(source,r*49+k).lerp(new V().fromBufferAttribute(source,r*49+k+1),s-k)
  const a=row(r),b=row(r+1)
  rest.push(a.lerp(b,T.MathUtils.clamp((y-a.y)/(b.y-a.y),0,1)).applyMatrix4(bind))
  uv.push(i/N*6,j/(H-1)*1.72)
  const n=index(i,j),m=index(i+1,j)
  if(j)triangles.push(n-N,m-N,n,m-N,m,n)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(count*3),3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setIndex(triangles)
 const mesh=new T.Mesh(geometry,original.material.clone())
 mesh.name='Simulated_skirt';mesh.frustumCulled=false
 scene.add(mesh);original.visible=false
 const cages=contacts(actor.root,obstacles,stats)
 function link(i,j,k,extra=0){
  constraints.push([i,j,rest[i].distanceTo(rest[j])*scale*(1+extra),k])
 }
 for(let y=0;y<H;y++)for(let x=0;x<N;x++){
  const i=index(x,y)
  link(i,index(x+1,y),.91,.012)
  link(i,index(x+2,y),.12)
  if(y){
   link(i,i-N,.91,.081)
   link(i,index(x+1,y-1),.38)
   link(i,index(x-1,y-1),.38)
  }
  if(y>=2)link(i,i-2*N,.074)
 }
 // Resolve the cloth edge as well as its vertices at sharp thigh corners.
 const probe=new V(),midpoint=new V()
 function edges(){
  for(let i=0;i<pin;i++){
   for(const j of [i+N,i%N===N-1?i-N+1:i+1]){
    midpoint.lerpVectors(verts[i],verts[j],.5)
    probe.copy(midpoint)
    for(const collider of cages)collider.project(probe,midpoint,false)
    probe.sub(midpoint).clampLength(0,.014)
    verts[i].add(probe)
    if(j<pin)verts[j].add(probe)
   }
  }
 }
 // Tuck the shirt tail inside the belt to keep it clear of lap folds.
 const outer=[]
 actor.root.traverse(o=>{
  if(!/_(Blouse|Placket)$/.test(o.name))return
  outer.push({p:o.geometry.attributes.position,base:o.geometry.attributes.position.array.slice(),g:o.geometry})
 })
 function layer(){
  for(const {p,base,g} of outer){
   for(let i=0;i<p.count;i++){
    const x=base[3*i],y=base[3*i+1],z=base[3*i+2]
    if(y>2.45)continue
    const k=.71+.29*T.MathUtils.smoothstep(y,2.27,2.416)
    p.setXYZ(i,x*k,y,z*k)
   }
   p.needsUpdate=true;g.computeVertexNormals()
  }
 }
 const prev=[],delta=new V(),velocity=new V()
 function step(dt){
  actor.root.updateMatrixWorld(true)
  for(const cage of cages)cage.update()
  const start=!verts.length
  for(let i=0;i<count;i++){
   if(start){
    verts.push(rest[i].clone().applyMatrix4(bone.matrixWorld))
    prev.push(verts[i].clone())
   }
   const p=verts[i]
   if(i>=pin){p.copy(rest[i]).applyMatrix4(bone.matrixWorld);continue}
   velocity.subVectors(p,prev[i]).multiplyScalar(.965).clampLength(0,.05)
   prev[i].copy(p)
   p.add(velocity).addScaledVector(up,-9.81*dt*dt)
  }
  for(let it=0;it<8;it++){
   for(let n=0;n<constraints.length;n++){
    const [i,j,len,k]=constraints[it%2?n:constraints.length-1-n]
    if(i>=pin&&j>=pin)continue
    delta.subVectors(verts[j],verts[i])
    const distance=delta.length()||1e-9
    delta.multiplyScalar(k*(1-len/distance)*(i<pin&&j<pin?.5:1))
    if(i<pin)verts[i].add(delta)
    if(j<pin)verts[j].sub(delta)
   }
   if(it===6){selfContact(verts,triangles,stats);edges()}
   if(it%2===1)for(const collider of cages)for(let i=0;i<pin;i++)collider.project(verts[i],prev[i],it===7)
  }
  for(const cage of cages)cage.commit()
  layer()
  const p=geometry.attributes.position
  for(let i=0;i<count;i++)p.setXYZ(i,verts[i].x,verts[i].y,verts[i].z)
  p.needsUpdate=true;geometry.computeVertexNormals()
 }
 return {step,mesh,stats}
}
