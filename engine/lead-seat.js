import * as T from 'three'

// Opt-in bend for the original female lead's R6 proportions, in bind units.
// Move the thigh around the hip, then counterrotate the shin around the knee.
export function seatBend(root){
 const legs=[]
 root.traverse(o=>{
  if(!o.isSkinnedMesh)return
  const joints=o.skeleton.bones.map(b=>/^(Right|Left)Leg$/.test(b.name))
  const skin=o.geometry.attributes.skinIndex,ids=[]
  for(let i=0;i<skin.count;i++)if(joints[skin.getX(i)])ids.push(i)
  if(!ids.length)return
  const g=o.geometry=o.geometry.clone()
  legs.push({g,ids,base:g.attributes.position.array.slice(),norm:g.attributes.normal.array.slice()})
 })
 return amount=>{
  const a=amount*1.34,c=Math.cos(a),s=Math.sin(a)
  for(const {g,ids,base,norm} of legs){
   const {position:p,normal:n}=g.attributes
   for(const i of ids){
    const j=i*3,y=base[j+1],z=base[j+2]
    const k=T.MathUtils.smoothstep(y,.96,1.32)
    p.setY(i,T.MathUtils.lerp(y+1.01*(1-c),2.13+(y-2.13)*c+z*s,k))
    p.setZ(i,T.MathUtils.lerp(z+1.01*s,z*c-(y-2.13)*s,k))
    n.setY(i,norm[j+1]*Math.cos(k*a)+norm[j+2]*Math.sin(k*a))
    n.setZ(i,norm[j+2]*Math.cos(k*a)-norm[j+1]*Math.sin(k*a))
   }
   p.needsUpdate=n.needsUpdate=true
  }
 }
}
