import {radiance} from './radiance.js'
import {horizons} from './horizons.js'
import * as T from 'three'
import {V,Q,bone,wp,arm,S,mix,walk,scales} from './body.js'
import {weather} from './weather.js'
import {catchAction} from './catch.js'
import {drawInk} from './ink.js'
const {sin,cos,PI}=Math
export function direct(stage,A){
 const d=A.demon,r=A.rage,e=A.elder,air=weather(stage,d),catchPose=catchAction(stage.scene)
 scales(d)
 const emit=radiance(stage.scene,A),skyCuts=horizons(stage.scene)
 const save=[]
 for(const a of [d,e,r])a.root.traverse(o=>{
 if(o.isSkinnedMesh)o.frustumCulled=false
 if(o.isBone||o===a.root||o===a.rig.body)save.push({o,p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()})
 })
 let C,t,shot,M={},steps=0,walkPhase=0
 function punch(actor,side,contact,at,span,opponent){
 const u=t-at,a=bone(actor,side+(side==='Left'?'_Arm_02':'_Arm_03')),b=bone(actor,side+'Elbow')
 const coil=S(-span,-.29,u),strike=S(-.21,.005,u),recover=S(.085,.62,u),w=side==='Right'?1:-1
 // Chest loads over the rear hip, then unwinds ahead of the hand.
 const drive=S(-.29,-.018,u),load=coil*(1-drive),extension=drive*(1-recover)
 const twist=bone(actor,'Torso_00'),head=bone(actor,'Head_01')
 twist.rotation.set(-.24*load+.30*extension,w*(-.69*load+.24*extension),w*.085*load)
 head.rotation.set(.19*load-.15*extension,w*(.54*load-.17*extension),0)
 const wrist=bone(actor,side+'Wrist'),outside=new V(-opponent.z,0,opponent.x).multiplyScalar(w)
 const reach=wp(a).distanceTo(wp(b))+wp(b).distanceTo(wp(wrist))
 const pocket=wp(a).addScaledVector(opponent,reach*(.48-.10*load))
 pocket.y+=reach*(-.48+.58*coil)
 pocket.addScaledVector(outside,-.1*reach)
 const from=pocket
 const other=side==='Right'?'Left':'Right'
 const guard=bone(actor,other+(w===1?'_Arm_02':'_Arm_03'))
 const lead=wp(guard).addScaledVector(opponent,reach*(.31+.45*load))
 lead.y-=reach*(.35-.26*coil)
 arm(actor,other,lead,outside.clone().multiplyScalar(-.4).add(new V(0,-1,0)))
 const want=contact.clone().addScaledVector(opponent,-.14)
 const aim=from.lerp(want,strike*(1-recover*.83))
 M.error=arm(actor,side,aim,outside.clone().multiplyScalar(.46).add(new V(0,-1,0)).addScaledVector(opponent,-.56))
 M.fist=wp(wrist)
 const forearm=wp(wrist).sub(wp(b)).normalize()
 M.flex=T.MathUtils.radToDeg(wp(b).sub(wp(a)).angleTo(forearm))
 M.yaw=twist.rotation.y
 const rotation=new Q().setFromUnitVectors(new V(0,-1,0),forearm)
 wrist.quaternion.copy(wrist.parent.getWorldQuaternion(new Q()).invert()).multiply(rotation)
 if(actor===d)for(let i=0;i<5;i++)bone(actor,side+'Claw'+i).rotation.x=-1.69
 }
 function pose(engine,time,sh){
 t=time;shot=sh.index+1;M=engine.stormMetrics={}
 C=i=>engine.shots[i-1].t0
 const P=engine.props
 for(const v of save){v.p.copy(v.o.position);v.q.copy(v.o.quaternion);v.s.copy(v.o.scale)}
 const walking=(start,dur,len,origin,n,ang=PI)=>{
 walkPhase=(t-start)/dur;walk(d,t,start,dur,len,ang,origin,n)
 }
 
 const stomp=(start,duration,count)=>{
 const u=(t-start)/duration,i=Math.floor(u)
 return T.MathUtils.clamp(i+S(.76,1,u-i),0,count)
 }
 steps=stomp(C(24)+.1,1.34,5)+stomp(C(29)+.1,1.34,4)+stomp(C(38)+.5,1.17,2)+4*S(C(39),C(40),t)
 for(const name of Object.keys(P))if(name.startsWith('scrap'))P[name].node.visible=false
 // Only one form can be in the shot, even on backwards seeks.
 A.elderSit.root.visible=t>=C(2)&&t<C(41)||t>=C(60)+.9
 e.root.visible=t>=C(41)&&t<C(45)||t>=C(59)&&t<C(60)+.9
 r.root.visible=t<C(2)||t>=C(45)&&t<C(59)
 if(d.root.position.y>-10){
 
 bone(d,'Hips').position.y+=.086
 for(const side of ['Left','Right']){
 const ar=bone(d,side+(side==='Left'?'_Arm_02':'_Arm_03'))
 ar.position.copy(d.shoulder[side==='Left'?'leftArm':'rightArm'].rest)
 ar.scale.setScalar(1.16)
 bone(d,side+(side==='Left'?'_Leg_04':'_Leg_05')).scale.setScalar(1.09)
 const fist=Math.max(S(C(33),C(34),t)*(1-S(C(35),C(36),t)),S(C(40)-.4,C(40)+.4,t)*(1-S(C(46),C(47),t)),S(C(50),C(51),t)*(1-S(C(52),C(53),t)))
 for(let i=0;i<5;i++)bone(d,side+'Claw'+i).rotation.x=-1.32*fist
 }
 for(let j=0;j<12;j++){
 const m=bone(d,'Flame'+j)
 if(!m?.morphTargetInfluences)continue
 const k=t*(4+j%3)*2
 for(let i=0;i<7;i++)m.morphTargetInfluences[i]=Math.max(0,1-Math.abs(k%8-i-1))
 }
 if(shot===3)walking(C(3),1.25,2,new V(0,.07,60),3)
 if(t>=C(24)&&t<C(29))walking(C(24)+.1,1.34,3.15,new V(0,.07,59.5),5)
 if(t>=C(29)&&t<C(32))walking(C(29)+.1,1.34,2,new V(0,.07,56.35),4)
 if(shot===38)walking(C(38)+.5,1.17,1.75,new V(0,.07,54.35),2)
 if(shot===33){
 const thrust=S(C(33)+.38,C(33)+.53,t)*(1-S(C(33)+.68,C(33)+1.02,t))
 A.dax.root.position.z+=.37*thrust
 A.dax.root.rotation.y-=.55*thrust
 }
 if(t>=C(34)&&t<C(36))punch(d,'Left',new V(-.59,1.87,53.15),C(35)+.065,1.98,new V(0,0,-1))
 if(t>=C(40)&&t<C(41))punch(d,'Right',new V(-.33,1.51,40.044),C(41),1.4,new V(0,0,-1))
 if(t>=C(51)&&t<C(53)){
 d.root.rotation.y=PI/2
 punch(d,'Right',new V(-.04,1.89,40.54),C(51)+.75,.85,new V(1,0,0))
 }
 if(t>=C(54)+.6&&t<C(56))walking(C(54)+.6,.372,.77,new V(-1.82,.07,40.42),4,-PI/2)
 }
 if(t>=C(54)&&t<C(56)+.56){
 r.root.rotation.y=-PI/2
 punch(r,'Right',new V(-2.23,1.82,40.38),C(56),2.27,new V(-1,0,0))
 }
 if(t>=C(39)&&t<C(43)){
 A.liam.root.position.set(-.46,.07,39.07)
 A.liam.root.rotation.y=-.28
 }
 if(t>=C(47)&&t<C(51))d.root.rotation.y=1.45
 if(t>=C(50)&&t<C(51))r.root.rotation.y=-2.25
 if(t>=C(38)&&t<C(39))d.root.position.x+=.72*S(C(38),C(38)+.86,t)
 if(t>=C(54)&&t<C(55))P.cane.node.visible=false
 if(t>=C(51)+1.16&&t<C(54))d.root.position.x-=.68*S(C(51)+1.16,C(52),t)
 if(t>=C(54)&&t<C(54)+.6)d.root.position.x-=.68
 air(t,C,P,steps)
 catchPose(t,C,A,M)
 for(const a of [d,r,e])a.root.updateMatrixWorld(true)
 emit(t,C,shot);skyCuts(t,C,shot)
 }
 function camera(cam,placed){
 const dir=(p,f,fov=46)=>{
 cam.position.fromArray(p);placed.target.fromArray(f);cam.lookAt(placed.target)
 cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
 }
 const loc=(a)=>a.root.position,eye=wp(bone(d,'Head_01')),z=loc(d).z
 const dt=t-C(23),f=Math.min(1,Math.max(0,(t-C(22))/(C(23)-C(22))))
 const track=(v,off,fov)=>dir(v.clone().add(new V(...off)).toArray(),v.toArray(),fov)
 const fist=M.fist
 switch(shot){
 case 3:dir([.73,.56,z-6],[0,1.84,z],49);break
 case 5:dir([1.2,1.14,41.7],[0,1.02,37.78],41);break
 case 22:dir([0,3.2,45],[0,Math.max(4,48*(1-f*f)),60],44+f*9);break
 case 23:dir([.12,4.3+dt*1.4,51-dt],[0,2.06,60],49+S(0,.6,dt)*12);break
 case 24:dir([1.04,.43,z-5.9],[0,1.64,z],47);break
 case 25:dir([.63,.46,z-4.55],[0,2.5,z],53);break
 case 26:track(eye.add(new V(0,.26,-.19)),[.34,-.16,-2.07],38);break
 case 27:dir([1.69,.53,z-2.96],[.26,1.05,z],58);break
 case 28:dir([.32,1.01,43],[0,2.25,55],47);break
 case 30:dir([-.45,1.4,46.16],[1.37,1.72,50],61);break
 case 31:dir([4.8,1.41,51.73],[.22,1.66,53.28],61);break
 case 33:dir([3.9,1.59,52.73],[-.27,1.73,53.77],54);break
 case 34:if(t<C(35)-.3)track(fist,[-2.06,.34,1.03],43);else dir([3.24,1.62,52.52],[-.38,1.83,53.67],61);break
 case 35:dir([3.24,1.62,52.52],[-.38,1.83,53.67],61);break
 case 36:dir([1.35,1.29,50.25],[-.59,.82,53.15],53);break
 case 37:dir([1.44,1.52,50.21],[-.39,1.24,53.44],54);break
 case 38:dir([2.05,.56,z-4.8],[0,2.01,z],53);break
 case 39:dir([-2.71,1.63,41.5],[-.72,1.52,39.34],42);break
 case 40:if(t<C(41)-.24)track(fist,[2.32,.18,-1.27],44);else dir([3.8,1.55,39.53],[-.57,1.52,40.08],54);break
 case 41:dir([3.8,1.55,39.53],[-.57,1.52,40.08],54);break
 case 42:track(new V(...M.grip.p).add(new V(0,-.084,0)),[1.22,.43,-.8+S(C(42),C(43),t)*.5],38);break
 case 43:dir([1.45,2.19,38.41],[-.33,1.44,40.04],51);break
 case 44:case 45:dir([1.92,1.86,44.34],[-.08,1.58,40.32],45);break
 case 46:dir([-1.2,1.45,46.16],[-.81,1.78,40.4],60);break
 case 47:case 48:track(eye,[2.9,-.27,1.91],50);break
 case 49:dir([1.69,.62,44.63],[.05,2.85,37.77],53);break
 case 50:track(wp(bone(r,'Head_01')).add(new V(0,.19,0)),[-1.2,.13,-2.69],46);break
 case 51:if(t<C(51)+.53)track(wp(bone(d,'Spine')).lerp(fist,.32),[1.22,.08,3.93],54);else dir([-.87,1.55,45.74],[-.63,1.82,40.41],54);break
 case 52:dir([1,49+5*(t-C(52)),56],[0,19,40],63);break
 case 53:track(wp(bone(r,'Head_01')),[-1.66,.28,-1.37],47);break
 case 54:case 55:if(t<C(54)+1.11)dir([.72,1.41,36.58],[-.4,1.61,40.45],56);else if(t<C(56)-.17){
 const center=wp(bone(r,'Head_01')).lerp(fist,.32)
 track(center,[-2.01,.45,-.47],64);cam.rotateZ(1.06);cam.updateMatrixWorld(true)
 }else dir([-2.24,1.46,36.45],[-1.69,1.78,40.39],64);break
 case 57:case 56:if(t>C(56)+.48)dir([0,130,21],[0,137.9,0],55);else dir([-1.72,1.73,46.9],[-1.86,1.68,40.4],50);break
 case 62:dir([.85,1.25,56.5],[-.13,1.14,51.32],51);break
 case 58:dir([1.44,1.7,44.7],[-1.76,1.25,40.4],54);break
 }
 }
 return {pose,camera,reset(){for(const {o,p,q,s} of save){o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s)}},ink(ctx,w,h,cam,time){if(time===t)drawInk(ctx,w,h,cam,t,C,A,steps,shot)}}
}
