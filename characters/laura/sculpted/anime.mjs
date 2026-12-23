// Local face coordinates in the original character's rest space.
import * as T from 'three'
export function animeEyes(add,head,mats){
 for(const [name,color] of Object.entries({iris:0x703e30,honey:0xe59b58,lip:0x782d39,rose:0xf58989})){
  mats[name]=new T.MeshStandardMaterial({color,roughness:.78});mats[name].name=name
 }
 function feature(name,g,c,poses={}){
  const mesh=add(head,'Laura_'+name,g,c)
  const p=g.attributes.position
  g.morphAttributes.position=Object.entries(poses).map(([label,fn])=>{
   const a=p.clone();a.name=label
   for(let i=0;i<a.count;i++)a.setXYZ(i,...fn(p.getX(i),p.getY(i),p.getZ(i)))
   return a
  })
  mesh.updateMorphTargets()
 }
 const oval=(x,y,z,w,h,d)=>new T.SphereGeometry(1,24,14).scale(w,h,d).translate(x,y,z)
 const line=(pts,r)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),20,r,8,false)
 for(const s of [-1,1]){
  const side=s<0?'R_':'L_',x=s*.187,y=4.228
  const eye={blink:(u,v,z)=>[u,y+.003*(v-y),.39],wide:(u,v,z)=>[u,y+(v-y)*1.14,z]}
  feature(side+'White',oval(x,y,.454,.114,.098,.021),'snow',eye)
  feature(side+'IrisRing',oval(x,y,.475,.084,.101,.012),'ink',eye)
  feature(side+'Iris',oval(x,y,.486,.074,.091,.009),'iris',eye)
  feature(side+'Amber',oval(x,y-.047,.494,.056,.037,.005),'honey',eye)
  feature(side+'Pupil',oval(x,y+.013,.50,.05,.071,.007),'ink',eye)
  feature(side+'Gleam',oval(x-.028,y+.044,.51,.024,.026,.006),'snow',eye)
  feature(side+'Spark',oval(x+.032,y-.044,.51,.011,.012,.004),'snow',eye)
  const lash={blink:(u,v,z)=>[u,y+(v-y)-.12+.095*((u-x)/.125)**2,z],wide:eye.wide}
  const path=(pts,r)=>line(pts.map(([a,b])=>[x+s*a,y+b,.518]),r)
  feature(side+'Lid',path([[-.11,.015],[-.072,.077],[0,.1],[.077,.082],[.115,.043],[.14,.058]],.014),'ink',lash)
  for(let i=0;i<3;i++){
   const a=.066+.022*i,b=.09-.017*i
   feature(side+'Lash'+i,path([[a,b-.008],[a+.019,b+.005],[a+.048,b+.048]],.011),'ink',lash)
  }
  feature(side+'Brow',path([[-.083,.204],[.012,.226],[.085,.21]],.012),'ink',{
   stern:(u,v,z)=>[u,v+(s*u-.187)*.52-.035,z],
   worry:(u,v,z)=>[u,v-(s*u-.187)*.54,z],
   wide:(u,v,z)=>[u,v+.039,z]})
 }
 const mouth=line([[-.082,4.04,.475],[0,4.011,.475],[.082,4.04,.475]],.011)
 feature('Mouth',mouth,'ink',{sad:(x,y,z)=>[x,y+.03-8*x*x,z],flat:(x,y,z)=>[x,y-4*x*x,z],open:(x,y,z)=>[x,y+.035,z]})
 feature('Voice',oval(0,4.013,.39,.074,.051,.007),'lip',{open:(x,y,z)=>[x,y,z+.083]})
}
