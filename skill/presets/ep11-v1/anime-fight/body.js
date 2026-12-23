import * as T from 'three'
export const V=T.Vector3,Q=T.Quaternion,S=(a,b,x)=>T.MathUtils.smoothstep(x,a,b),mix=T.MathUtils.lerp
export const wp=o=>o.getWorldPosition(new V()),bone=(a,n)=>a.root.getObjectByName(n)
const wq=o=>o.getWorldQuaternion(new Q())
function point(a,b,to){
 const p=wp(a),v=wp(b).sub(p).normalize(),u=to.clone().sub(p).normalize()
 a.quaternion.premultiply(wq(a.parent).invert().multiply(new Q().setFromUnitVectors(v,u)).multiply(wq(a.parent)))
}
// Two-link solve with a world-space pole. No inherited solver state across seeks.
export function solve(a,b,c,target,pole){
 const p=wp(a),l=p.distanceTo(wp(b)),r=wp(b).distanceTo(wp(c)),dir=target.clone().sub(p)
 const d=T.MathUtils.clamp(dir.length(),Math.abs(l-r)+.00001,l+r-.00001)
 dir.normalize()
 const x=(l*l-r*r+d*d)/(2*d),side=pole.clone().addScaledVector(dir,-pole.dot(dir)).normalize()
 point(a,b,p.addScaledVector(dir,x).addScaledVector(side,Math.sqrt(Math.max(0,l*l-x*x))))
 point(b,c,target)
 return wp(c).distanceTo(target)
}
export function arm(actor,side,target,pole){
 const a=bone(actor,side+(side==='Left'?'_Arm_02':'_Arm_03')),b=bone(actor,side+'Elbow'),c=bone(actor,side+'Wrist')
 return solve(a,b,c,target,pole)
}
export function scales(d){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512
 const g=canvas.getContext('2d')
 g.fillStyle='#575360';g.fillRect(0,0,512,512)
 for(let j=-2;j<18;j++)for(let i=-1;i<13;i++){
 const x=i*48+(j%2)*24,y=j*32
 const grad=g.createLinearGradient(x-13,y,x+12,y+46)
 for(const [f,c] of [[0,'#595360'],[.53,'#aea6ac'],[.91,'#ede3df'],[1,'#7a727f']])grad.addColorStop(f,c)
 g.fillStyle=grad;g.strokeStyle='#433f50';g.lineWidth=2
 g.beginPath();g.moveTo(x-24,y);g.lineTo(x+24,y);g.quadraticCurveTo(x+22,y+35,x,y+45);g.quadraticCurveTo(x-24,y+32,x-24,y);g.fill();g.stroke()
 }
 const map=new T.CanvasTexture(canvas);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace
 d.root.traverse(o=>{
 if(!o.isMesh||!/Core|Quad|Thigh|Brachialis|Biceps|Triceps|Extensor|Pauldron|Calf|Shin|Neck|Kneecap|Bracer|Gastrocnemius|Hamstring/.test(o.name))return
 o.geometry=o.geometry.clone();const p=o.geometry.attributes.position,uv=[]
 for(let i=0;i<p.count;i++)uv.push((p.getX(i)+p.getZ(i)*.57)*2.28,p.getY(i)*1.87)
 o.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 o.material=o.material.clone();Object.assign(o.material,{map,bumpMap:map,bumpScale:.008,roughness:.49})
 o.material.color.multiplyScalar(1.36);o.material.needsUpdate=true
 })
}
export function walk(d,t,start,duration,dist,angle,origin,steps){
 const u=T.MathUtils.clamp((t-start)/duration,0,steps-.00001),i=Math.floor(u),f=u-i
 const forward=new V(Math.sin(angle),0,Math.cos(angle)),side=new V(Math.cos(angle),0,-Math.sin(angle))
 const stride=dist/steps,phase=S(.12,.89,f)
 const distance=(i+f-.073*Math.sin(f*2*Math.PI))*stride
 const weight=Math.sin(Math.PI*f)**2
 d.root.position.copy(origin).addScaledVector(forward,distance).addScaledVector(side,(i%2?-1:1)*.068*weight)
 d.root.rotation.y=angle
 d.root.position.y+=-.115+.08*weight-.048*Math.exp(-((f-.87)**2)/.006)
 d.rig.body.rotation.set(0,0,0)
 const roll=Math.sin(Math.PI*u)
 bone(d,'Torso_00').rotation.set(.075+.035*weight,.065*roll,-.039*roll)
 bone(d,'Head_01').rotation.set(.047-.04*weight,-.052*roll,.026*roll)
 for(const [j,n] of ['Right','Left'].entries()){
 const sign=j?1:-1,swing=i%2===j
 const leg=bone(d,n+(j?'_Leg_04':'_Leg_05')),knee=bone(d,n+'Knee'),ankle=bone(d,n+'Ankle')
 const reach=swing?mix(Math.max(0,i-1),Math.min(i+1,steps),phase):i
 const lift=swing?.275*Math.sin(Math.PI*phase):0
 const target=origin.clone().addScaledVector(forward,reach*stride).addScaledVector(side,sign*.36)
 target.y+=.183+lift
 solve(leg,knee,ankle,target,forward)
 ankle.quaternion.copy(wq(ankle.parent).invert()).multiply(new Q().setFromAxisAngle(new V(0,1,0),angle)).multiply(new Q().setFromAxisAngle(new V(1,0,0),lift*.66))
 const shoulder=bone(d,n+(j?'_Arm_02':'_Arm_03'))
 shoulder.position.copy(d.shoulder[d.arms[j]].rest)
 shoulder.rotation.set(.08+sign*.16*Math.cos(Math.PI*u),0,sign*.072)
 bone(d,n+'Elbow').rotation.x=-.19
 }
}
