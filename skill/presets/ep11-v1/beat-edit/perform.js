import {radiance} from './glow.js'
import {V,bone,wp,arm} from '../anime-fight/body.js'
// Focus above the floor, radius, starting and ending azimuth, lens lift, roll, torso turn.
const views=[
 [2.06,2.16,-.69,-.48,.25,0,0],
 [2.23,1.72,.39,.09,.13,-.06,.22],
 [1.41,3.46,-.92,-.67,-.71,.08,-.29],
 [1.96,2.21,.16,.42,-.29,0,.15],
 [1.48,3.84,.93,.55,.38,-.04,.28],
 [1.74,2.93,-.32,-.05,.12,.09,-.25],
 [1.76,2.42,1.21,.88,-.38,0,.48],
 [2.18,1.56,-.08,-.32,.04,0,0],
 [1.32,4.26,-.33,.17,-.66,-.03,-.12],
 [1.77,2.94,.68,.33,-.52,.05,.24],
 [1.84,2.54,-.18,-.42,-.17,-.05,-.25],
 [1.48,3.58,-1.35,-.79,.71,.07,-.5]
]
export function direct(stage,A){
 const r=A.rage,emit=radiance(stage.scene,A)
 const rest=[]
 r.root.traverse(o=>{if(o.isSkinnedMesh)o.frustumCulled=false
 if(o.isBone)rest.push([o,o.quaternion.clone()])})
 let u,beat,view,move,cycle
 function pose(engine,t,s){
 view=views[s.motif]||views[0];cycle=s.index>=20?2:s.index>=11?1:0
 u=Math.min(1,Math.max(0,(t-s.t0)/(s.t1-s.t0)))
 beat=Math.exp(-9*u)
 move=.47*(1-Math.exp(-u*9))+.53*u
 const lift=Math.sin(Math.PI*move),turn=view[6]+.12*(move-.5)
 bone(r,'Torso_00').rotation.set(.04-.07*lift,turn,.03*Math.sin(t*3))
 bone(r,'Head_01').rotation.set(.14-.16*move,-turn*.51+.11*(move-.5),.05*view[2])
 const chest=wp(bone(r,'Spine'))
 for(const [j,side] of ['Right','Left'].entries()){
 const sign=j?1:-1
 const guard=[3,5,9,10].includes(s.motif)&&(!j||s.motif===5)
 const raised=s.motif===2||s.motif===11
 const reach=guard?.62:raised?.33:.17
 const hand=chest.clone().add(new V(-reach,guard?(s.motif===5?.03+.14*move:s.motif===10?.32-.17*move:.39+.16*move):raised?-.09:-.35+.04*lift,sign*(guard?.37:raised?.87:.69)))
 arm(r,side,hand,new V(.58,-1,sign*.52))
 }
 r.root.updateMatrixWorld(true);emit(t,beat)
 }
 function camera(cam,placed){
 const [height,dist,start,end,dy,roll]=view
 const a=start+(end-start)*move+cycle*.047
 const radius=dist*(1.04-.125*move-.022*cycle)
 const p=r.root.position.clone();p.z+=view[2]*.09;p.y+=height+.06*(move-.5)
 const pos=p.clone().add(new V(-Math.cos(a)*radius,dy+.14*(.5-move),Math.sin(a)*radius))
 cam.position.copy(pos);placed.target.copy(p);cam.lookAt(p)
 cam.rotateZ(roll*(1.18-.48*move));cam.fov=46+2*beat;cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
 }
 return {pose,camera,reset(){for(const [b,q] of rest)b.quaternion.copy(q)},ink(g,w,h){
 g.save()
 const edge=g.createRadialGradient(w/2,h*.44,h*.18,w/2,h*.46,h*.64)
 edge.addColorStop(0,'#140c2400');edge.addColorStop(1,'#100516bd')
 g.fillStyle=edge;g.fillRect(0,0,w,h)
 g.globalAlpha=.14*beat;g.fillStyle='#ffda8f';g.fillRect(0,0,w,h);g.restore()
 }}
}
