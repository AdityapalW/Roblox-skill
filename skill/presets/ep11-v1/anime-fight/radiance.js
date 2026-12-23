import {mantle} from './mantle.js'
import * as T from 'three'
import {V,bone,S} from './body.js'
export function radiance(scene,A){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64
 const g=canvas.getContext('2d'),grad=g.createRadialGradient(32,32,0,32,32,32)
 for(const [p,a] of [[0,1],[.16,.59],[.45,.18],[1,0]])grad.addColorStop(p,'rgba(255,255,255,'+a+')')
 g.fillStyle=grad;g.fillRect(0,0,64,64)
 const map=new T.CanvasTexture(canvas),power={value:0},mask=[]
 A.rage.root.traverse(m=>{
 if(!m.isMesh)return
 const mat=m.material=m.material.clone()
 if(/Eye|Catchlight/.test(m.name)){
 mat.emissive.set(0xfff6cc);mat.emissiveIntensity=6
 }else if(/Bald|Ear|Brow|Lid|Nose|Furrow|Crease|Jaw|Sweep|Wisp|Curl/.test(m.name))mask.push([mat,mat.color.clone()])
 if(mat.map&&/Trunk|UpperArm|ForearmSkin/.test(m.name))mat.onBeforeCompile=s=>{
 s.uniforms.heat=power
 s.fragmentShader='uniform float heat;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
 float scar=1.-smoothstep(.06,.37,texture2D(map,vMapUv).g);
 totalEmissiveRadiance+=vec3(1.,.33,.025)*heat*scar;`)
 }
 })
 const halos=['RightEye','LeftEye'].map(name=>{
 const m=bone(A.rage,name)
 const halo=new T.Sprite(new T.SpriteMaterial({map,blending:T.AdditiveBlending,depthWrite:false,color:0xffdb78}))
 const core=new T.Mesh(new T.SphereGeometry(.028,16,10),new T.MeshBasicMaterial({color:0xfffbdc,toneMapped:false}))
 scene.add(halo,core);return {halo,m,core}
 })
 function field(actor,red){
 const root=new T.Group();scene.add(root)
 const burn=mantle(root,red)
 const color=red?0xff1529:0xff980c
 const light=new T.PointLight(color,0,4);root.add(light);light.position.set(0,1.6,.57)
 const clouds=Array.from({length:46},()=>{
 const sprite=new T.Sprite(new T.SpriteMaterial({map,color,alphaTest:.003,blending:T.AdditiveBlending,depthWrite:false}))
 root.add(sprite);return sprite})
 const tracers=new T.BufferGeometry(),lines=new T.BufferAttribute(new Float32Array(90*6),3)
 tracers.setAttribute('position',lines)
 const threads=new T.LineSegments(tracers,new T.LineBasicMaterial({color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 root.add(threads);threads.frustumCulled=false
 const geom=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(360*3),3)
 geom.setAttribute('position',pos)
 const sparks=new T.Points(geom,new T.PointsMaterial({color:red?0xff3749:0xffde7d,size:.032,map,alphaTest:.03,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 sparks.frustumCulled=false;root.add(sparks)
 return (t,k)=>{
 root.visible=actor.root.visible&&k>0
 if(!root.visible)return
 root.position.copy(actor.root.position);light.intensity=k*3.4;burn(t,k)
 for(let i=0;i<pos.count;i++){
 const f=(t*(.57+.17*Math.sin(i))+i*.618)%1,a=i*2.4+.39*t+.27*Math.sin(i+f*5)
 const radius=(red?.64:.49)+f*(.47+.42*Math.sin(i*14))+.1*Math.cos(t*8+i)
 const x=radius*Math.cos(a),z=radius*Math.sin(a),y=.07+f*(red?3.9:2.96)
 pos.setXYZ(i,x,y,z)
 if(i<90){
 const life=(f*2)%1,dist=.38+life*1.13
 const h=.4+(i%13)*.13+life*life
 lines.setXYZ(2*i,dist*Math.cos(a),h,dist*Math.sin(a))
 const tail=.29*Math.sin(life*Math.PI)
 lines.setXYZ(2*i+1,(dist-tail)*Math.cos(a-.05),h-tail*life,(dist-tail)*Math.sin(a-.05))
 }
 if(i<clouds.length){
 const s=clouds[i];s.position.set(x,y,z);s.scale.set(.84,1.65,1)
 s.material.opacity=.16*k*Math.sin(f*Math.PI)
 }
 }
 threads.material.opacity=.61*k;lines.needsUpdate=true
 sparks.material.opacity=k;pos.needsUpdate=true
 }
 }
 const dark=field(A.demon,true),gold=field(A.rage,false)
 return(t,C,i)=>{
 const charged=S(C(53),C(54),t)*(1-S(C(56)+.19,C(57),t))
 const k=(1.08+.15*Math.sin(9*t)+charged)*S(C(45),C(46),t)
 dark(t,i===3||i>=24&&i<52?i===42?.19:i>=40?1.36:1.12:0)
 gold(t,i===1?.8:i<=56?k:0)
 power.value=i===1?3:5.4*k
 for(const [mat,c] of mask)mat.color.copy(c).multiplyScalar(1-.993*charged)
 for(const {halo,m,core} of halos){
 core.visible=halo.visible=A.rage.root.visible
 if(!halo.visible)continue
 m.geometry.computeBoundingBox()
 m.geometry.boundingBox.getCenter(halo.position)
 m.applyBoneTransform(0,halo.position);m.localToWorld(halo.position)
 halo.position.add(new V(0,0,.025).applyQuaternion(bone(A.rage,'Head_01').getWorldQuaternion(new T.Quaternion())))
 core.position.copy(halo.position);core.scale.setScalar(1+.41*charged)
 halo.scale.setScalar(.17+.11*charged)
 }
 }
}
