import * as T from 'three'
import {V,S,mix} from './body.js'
const {sin,cos,PI}=Math
function lightning(){
 const pts=[]
 for(let i=0;i<5;i++){
 let x=-26+13*i,y=26,z=71+sin(i*34)*8
 for(let j=0;j<17;j++){
 const a=new V(x,y,z);x+=sin(i*243+j*38)*2;y-=1.23;z+=cos(i*8+j*92)
 pts.push(a,new V(x,y,z))
 if(j%4===1)pts.push(a,new V(x+3*sin(j),y-3,z))
 }
 }
 return new T.LineSegments(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0xdcc6ff,toneMapped:false}))
}
function drain(scene){
 const woods=scene.getObjectByName('South woods'),list=[],grass=[]
 if(!woods)return ()=>{}
 for(const m of woods.children){
 if(m.isInstancedMesh&&m.instanceColor&&!/gravel|Trunks|Limbs/.test(m.name)){
 const mat=new T.Matrix4(),p=new V(),c=new T.Color()
 for(let i=0;i<m.count;i++){
 m.getMatrixAt(i,mat);p.setFromMatrixPosition(mat)
 if(Math.abs(p.x)>15||p.z>71)continue
 m.getColorAt(i,c);list.push({m,i,base:c.clone(),x:p.x,z:p.z,mat:mat.clone()})
 }
 }else if(m.name.includes('meadow grass')){
 const g=m.geometry,p=g.attributes.position
 m.material=m.material.clone();m.material.vertexColors=true;m.material.needsUpdate=true
 g.setAttribute('color',new T.BufferAttribute(new Float32Array(p.count*3).fill(1),3))
 for(let i=0;i<p.count;i+=4)if(p.getZ(i)<70&&Math.abs(p.getX(i))<15)grass.push({g,i,xp:[p.getX(i+2),p.getX(i+3)],x:p.getX(i),z:p.getZ(i),y:p.getY(i),h:p.getY(i+2)-p.getY(i)})
 }
 }
 const dry=new T.Color(0x4c3532),c=new T.Color(),mat=new T.Matrix4(),last={value:-1}
 return steps=>{
 if(last.value===steps)return
 last.value=steps
 const amount=(x,z)=>S(0,1,steps-Math.max(0,(59.5-z)/.72,(z-59.5)*.48)-Math.abs(x)*.135+.4*Math.min(steps,1))
 const changed=new Set()
 for(const v of list){
 const f=amount(v.x,v.z)
 v.m.setColorAt(v.i,c.copy(v.base).lerp(dry,f))
 mat.copy(v.mat).scale(new V(1-.32*f,1-.47*f,1-.32*f))
 v.m.setMatrixAt(v.i,mat);changed.add(v.m)
 }
 for(const m of changed){m.instanceColor.needsUpdate=true;m.instanceMatrix.needsUpdate=true}
 for(const v of grass){
 const f=amount(v.x,v.z),a=v.g.attributes
 for(let j=0;j<4;j++){
 a.color.setXYZ(v.i+j,1-.22*f,1-.84*f,1-.92*f)
 if(j>1){a.position.setY(v.i+j,v.y+v.h*(1-.73*f));a.position.setX(v.i+j,v.xp[j-2]+Math.sign(v.x)*.19*f)}
 }
 }
 if(grass.length){const a=grass[0].g.attributes;a.position.needsUpdate=a.color.needsUpdate=true}
 }
}
export function weather(stage,demon){
 const foot=i=>demon.root.getObjectByName(i%2?'RightAnkle':'LeftAnkle')
 const scene=stage.scene,drainLife=drain(scene)
 const bolt=lightning(),spark=new T.PointLight(0xb78aff,0,58),gloom=new T.HemisphereLight(0x9478da,0x402136,0)
 scene.add(bolt,spark,gloom);spark.position.set(1,10,57)
 const group=new T.Group();scene.add(group)
 const mesh=(g,c)=>{const m=new T.Mesh(g,new T.MeshBasicMaterial({color:c,side:T.DoubleSide,transparent:true,depthWrite:false}));group.add(m);return m}
 // A short pressure wave sweeps from the foot to the verge on each landing.
 const pulse=new T.Group();scene.add(pulse)
 for(let i=0;i<3;i++){
 const ring=new T.Mesh(new T.RingGeometry(.96+i*.012,1,74),new T.MeshBasicMaterial({color:[0x310f21,0xee4640,0x160815][i],transparent:true,side:T.DoubleSide,depthWrite:false}))
 ring.rotation.x=-PI/2;ring.position.y=i*.004;pulse.add(ring)
 }
 const motes=[]
 for(let i=0;i<84;i++){
 const m=new T.Mesh(new T.OctahedronGeometry(.015+.017*(i%4)/4),new T.MeshBasicMaterial({color:[0x1c1111,0x60202a,0xc68241][i%3]}))
 scene.add(m);motes.push(m)
 }
 const scars=[[0,60,2.1],[-2.59,40.4,1.76]].map(([x,z,r])=>{
 const points=[],colors=[]
 const v=(i,k)=>{const a=i*PI/48,l=r*k*(1+.11*sin(7*a)+.06*cos(23*a)+.08*sin(39*a))
 points.push(l*cos(a),k===1?.001:k===0?0:.035+.06*sin(a*19),l*sin(a))
 colors.push(...new T.Color(k===0?0x1c1419:k===1?0x83634a:i%3?0x382727:0x533a32).toArray())}
 for(let i=0;i<96;i++){
 v(i,0);v(i,.74);v(i+1,.74)
 v(i,.74);v(i,1);v(i+1,1);v(i,.74);v(i+1,1);v(i+1,.74)
 if(i%5===0){v(i,.8);v(i+1,.8);v(i+2,1.27)}
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const scar=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 scene.add(scar);scar.position.set(x,.085,z);return scar
 })
 const orb=mesh(new T.IcosahedronGeometry(.86,2),0xfff6bd)
 const fire=mesh(new T.ConeGeometry(1,18,22),0xffa22e)
 const core=mesh(new T.ConeGeometry(.58,24,16),0xfffdda)
 const light=new T.PointLight(0xff6421,0,24);group.add(light)
 const stones=Array.from({length:45},(_,i)=>mesh(new T.DodecahedronGeometry(.035+.14*(i%7)/7),i%4?0x3d2925:0xff9d46))
 const rings=[0,1,2].map(()=>mesh(new T.RingGeometry(.951,1,96),0xffe6ac))
 const smoke=stones.slice(0,16).map(()=>mesh(new T.IcosahedronGeometry(1,1),0xab9283))
 const sky=new T.Mesh(new T.SphereGeometry(143,48,32),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,transparent:true,uniforms:{time:{value:0},power:{value:0},strike:{value:0}},
 vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 ray; uniform float power,time,strike;
 float hash(vec2 p){return fract(sin(dot(p,vec2(41.71,87.67)))*4358.53);}
 float noise(vec2 p){vec2 u=fract(p),i=floor(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);}
 void main(){
 vec3 v=normalize(ray);vec2 p=v.xz/(.19+max(0.,v.y))*2.4+vec2(time*.043,time*.081);
 float d=0.,a=.52;
 for(int i=0;i<6;i++){d+=a*noise(p);p=mat2(1.7,-1.2,1.2,1.7)*p+1.7;a*=.51;}
 vec3 col=mix(vec3(.055,.032,.105),vec3(.42,.29,.63),smoothstep(.22,.88,d));
 col+=vec3(.58,.41,.86)*strike*smoothstep(.25,.72,d);
 gl_FragColor=vec4(col,smoothstep(-.04,.05,v.y)*power);
 }`}))
 sky.renderOrder=-3;sky.position.set(0,0,47);scene.add(sky)
 const trees=[]
 return (t,C,P,steps)=>{
 const dt=t-C(23),power=S(C(22)-.25,C(23)+1.8,t)*(1-S(C(56),C(57)+.45,t))
 const flash=Math.max(...[C(22)+1.12,C(23)+1.38,C(24)+.54,C(26),C(27)+.52,C(30),C(34)+.18,C(40),C(42)+1,C(48),C(51)].map(x=>Math.exp(-Math.abs(t-x)*14)+.51*Math.exp(-Math.abs(t-x-.21)*23)))
 const u=sky.material.uniforms
 u.time.value=t;u.power.value=power;u.strike.value=flash
 sky.visible=power>.001;bolt.visible=power>.1&&flash>.17
 spark.intensity=power*flash*960;gloom.intensity=power*(.49+flash*1.45)
 if(t>=C(22))P.clouds.node.visible=false
 if(!trees.length)for(const id of ['treeA','treeB','treeC','treeD'])P[id].node.traverse(m=>{
 if(m.isMesh&&m.material.color){m.material=m.material.clone();trees.push({m,c:m.material.color.clone(),id})}
 })
 for(const {m,c,id} of trees)m.material.color.copy(c).lerp(new T.Color(0x442823),S(0,1.2,steps-({treeA:1,treeB:0,treeC:11,treeD:13}[id]))*.94)
 P.crater.node.visible=P.crater2.node.visible=false
 scars.forEach((m,i)=>{const u=t-C(i?56:23);m.visible=u>=0;m.scale.setScalar(.01+.99*S(0,.29,u))})
 drainLife(steps)
 const segment=t<C(29)?[C(24)+.1,1.34,5]:t<C(38)?[C(29)+.1,1.34,4]:[C(38)+.5,1.17,2]
 const uStep=(t-segment[0])/segment[1],index=Math.floor(uStep+.12)
 const age=(uStep+.12-index)*segment[1]
 pulse.visible=index>0&&index<=segment[2]&&age<.64&&t<C(39)
 if(pulse.visible){
 const ankle=foot(index)
 ankle.getWorldPosition(pulse.position);pulse.position.y=.102
 pulse.children.forEach((m,i)=>{m.scale.setScalar(.12+age*(8-i*.55));m.material.opacity=(1-S(.08,.64,age))*(i===1?.38:.71)})
 }
 motes.forEach((m,i)=>{
 m.visible=pulse.visible
 if(!m.visible)return
 const a=i*2.4,r=(.45+age*9)*(1+i%6*.13)
 m.position.copy(pulse.position).add(new V(r*cos(a),age*(1+i%9*.27)-3*age*age,r*sin(a)))
 m.rotation.set(i+age*6,i,age*15);m.scale.setScalar(1-S(.35,.64,age))
 })
 for(const id of ['meteor','crashBlast','blastRing','endBlast','aura1','aura2'])P[id].node.visible=false
 group.visible=t>=C(22)&&dt<4.3
 if(!group.visible)return
 const f=Math.min(1,Math.max(0,(t-C(22))/(C(23)-C(22)))),height=.48+48*(1-f*f)
 orb.position.set(0,height,60);fire.position.set(0,height+9,60);core.position.set(0,height+12,60)
 for(const m of [orb,fire,core]){m.visible=dt<.12;m.material.opacity=1-S(0,.12,dt)}
 light.position.set(0,height+1,60);light.intensity=(dt<0?160:1400)*(1-S(0,2,dt))
 rings.forEach((m,i)=>{const q=dt-i*.12;m.visible=q>0&&q<1.4;m.position.set(0,.172+i*.3,60);m.rotation.x=-PI/2;m.scale.setScalar(.1+Math.max(0,q)*12);m.material.opacity=1-S(.05,1.4,q)})
 stones.forEach((m,i)=>{const v=(i%11)*.79+3,r=(2+(i%7))*dt,y=.12+v*dt-6.8*dt*dt;m.visible=dt>=0&&y>0;m.position.set(r*cos(i*74),y,60+r*sin(i*74));m.rotation.set(i,dt*8,i+dt*9)})
 smoke.forEach((m,i)=>{const r=(.87+dt*.61)*(1+i%4*.42)
 m.visible=dt>=0;m.position.set(r*cos(i*5),.13+dt*(i%4)*.25,60+r*sin(i*5));m.scale.setScalar(.2+S(0,.55,dt)*(1+i%3*.45));m.material.opacity=.64*(1-S(.38,3.8,dt))})
 }
}
