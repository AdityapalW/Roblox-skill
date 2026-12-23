import * as T from 'three'
import {V,Q,bone,wp,S,mix,arm} from './body.js'
const {sin,cos,PI}=Math
export function catchAction(scene){
 const hold=new T.Group(),shreds=[],cloth=[]
 scene.add(hold)
 const flesh=new T.MeshStandardMaterial({color:0xf1be88,roughness:.77})
 const pad=new T.Mesh(new T.SphereGeometry(1,12,8),flesh)
 pad.scale.set(.129,.14,.157);hold.add(pad)
 const digits=[]
 for(let i=0;i<5;i++){
 const g=new T.TorusGeometry(.137,.033,9,24,Math.PI*1.53)
 const m=new T.Mesh(g,flesh);hold.add(m);digits.push(m)
 }
 for(const sign of [-1,1]){
 const g=new T.PlaneGeometry(1,1,26,46),colors=[]
 for(let i=0;i<g.attributes.position.count;i++){
 const u=(i%27)/26,v=Math.floor(i/27)/46
 colors.push(...new T.Color(u<.24?(v>.53&&v<.61?0xb37632:0xe9ddbd):u<.3?0x363954:0x59638e).toArray())
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const m=new T.Mesh(g,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true}));m.frustumCulled=false
 scene.add(m);cloth.push({sign,m})
 }
 for(let i=0;i<31;i++){
 const m=new T.Mesh(new T.PlaneGeometry(.04+i%3*.052,.09+i%6*.067),new T.MeshStandardMaterial({color:i%4?0x515a83:0xe9ddb9,side:T.DoubleSide}))
 scene.add(m);shreds.push(m)
 }
 return (t,C,A,metrics)=>{
 const start=C(41),end=C(46),change=C(45)
 const tear=t-change,active=t>=start&&t<end
 hold.visible=active
 for(const {m} of cloth)m.visible=tear>=0&&tear<1.08
 for(const m of shreds)m.visible=false
 if(!active&&!(tear>=0&&tear<1.09))return
 const strong=tear>=0,e=strong?A.rage:A.elder,d=A.demon
 const compression=S(start,start+.32,t)*(.68+.32*S(C(42)+.17,C(42)+.83,t))
 const strain=sin((t-C(42))*8)*S(C(42),C(42)+.22,t)*(1-S(C(42)+1.7,C(43),t))
 const k=S(0,.58,tear)
 const grip=new V(-.33-.055*k,1.51+.33*k+.021*strain,40.184)
 if(active){
 d.root.rotation.y=3.08
 bone(d,'Torso_00').rotation.set(.265-.15*k+.06*strain,-.09+.04*strain,0)
 const err=arm(d,'Right',grip,new V(.46,-1,.42))
 const p=wp(bone(d,'RightWrist'))
 const wrist=bone(d,'RightWrist')
 wrist.rotation.x=.29
 e.root.rotation.y=-1.37+.73*S(C(43),C(45)+.45,t)
 e.root.position.set(strong?.18:.025,.07,strong?40.56:40.32)
 bone(e,'Torso_00').rotation.set(strong?.04:.21,0,0)
 const target=p.clone().add(new V(.127,0,.015))
 let gap=arm(e,'Right',target,new V(.4,-1,-.45))
 if(gap>.002){
 const delta=target.clone().sub(wp(bone(e,'RightWrist')))
 e.root.position.x+=delta.x;e.root.position.z+=delta.z
 const shoulder=bone(e,'Right_Arm_03')
 if(Math.abs(delta.y)>.001)shoulder.position.y+=delta.y/shoulder.parent.getWorldScale(new V()).y
 gap=arm(e,'Right',target,new V(.4,-1,-.45))
 }
 if(strong){
 // Match the fist centre to the grip pad instead of extending past the demon.
 const wrist=bone(e,'RightWrist')
 wrist.quaternion.copy(wrist.parent.getWorldQuaternion(new Q()).invert()).multiply(new Q().setFromAxisAngle(new V(0,0,1),-.94))
 }
 hold.position.copy(p)
 hold.quaternion.copy(wrist.getWorldQuaternion(new Q())).multiply(new Q().setFromAxisAngle(new V(1,0,0),PI/2))
 pad.position.set(-.14,0,0)
 digits.forEach((m,i)=>{
 m.position.z=i===4?.105:(i-1.5)*.065
 m.rotation.set(i===4?.54:0,i===4?.47:0,(i===4?-.92:1.16)+compression*.88)
 m.scale.setScalar((i===4?1.24:1.4)-compression*.39)
 })
 metrics.grip={gap,err,p:p.toArray()}
 }
 // The left hand pinches at the sternum, pulls diagonally and flings the torn half.
 const center=wp(bone(e,'Spine')),side=new V(.9,0,.436),front=new V(-.436,0,.9)
 const pull=S(-.08,.55,tear),release=S(.53,.87,tear)
 const goal=center.clone().addScaledVector(front,(strong?.435:.31)+.18*sin(PI*pull)).addScaledVector(side,.02+pull*(strong?1.02:.25))
 goal.y+=.05+.26*pull-.36*release
 if(active){
 const hand='LeftWrist'
 const prev=wp(bone(e,hand))
 arm(e,'Left',prev.lerp(goal,S(C(43),C(44)+.16,t)),new V(.12,-1,.91))
 }
 if(!strong)return
 const hand=bone(e,'LeftWrist').localToWorld(new V(0,-.08,.01))
 for(const {sign,m} of cloth){
 const pos=m.geometry.attributes.position
 for(let j=0;j<=46;j++)for(let i=0;i<=26;i++){
 const u=i/26,v=j/46,split=S(.02+.19*v,.35+.25*v,tear)
 const flight=S(.31+.24*v,.9+.16*v,tear)
 const edge=(.024*sin(31*j)+.036*cos(7*j))*(1-u)*split
 const span=(.45+.26*k)*(.95+.2*cos(6*v))
 const x=sign*(span*u+.53*split*(1-u)+flight*(2.24+.45*cos(6*v)))+edge
 const q=center.clone().addScaledVector(side,x).addScaledVector(front,.45+.11*cos(15*u+v*3+tear*9)+.21*split-.19*u*u)
 q.z+=.094*(1-flight);q.y=mix(center.y+.21+.12*k,.135,v)+.11*sin(u*4+tear*9)*split+flight*(.48+sin(u*5)*.34)
 if(sign===1&&active)q.lerp(hand,(1-S(.38,.66,tear))*(1-S(0,.79,u))*(1-S(0,.54,v)))
 pos.setXYZ(j*27+i,q.x,q.y,q.z)
 }
 pos.needsUpdate=true;m.geometry.computeVertexNormals()
 }
 shreds.forEach((m,i)=>{
 const dt=tear-.13-(i%6)*.04;m.visible=dt>0&&dt<.94
 m.position.copy(center).addScaledVector(side,(i%2?1:-1)*dt*(1.8+i%5)).addScaledVector(front,.6+dt*sin(i*32))
 m.position.y+=dt*(i%5)*.78-5*dt*dt;m.rotation.set(i+dt*12,dt*9,i)
 })
 }
}
