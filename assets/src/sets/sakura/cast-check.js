import * as T from 'three';
import {Rig} from '../../../../engine/studio/rig.ts';
import {acquireModel} from '../../../../engine/studio/assets.ts';
import {Actor,loadFaces} from '../../../../engine/actor.js';
import {applyCastOutfit,keepOriginalHead} from '../../../../engine/cast-outfit.js';
import {castLook} from '../../../../engine/wardrobe-catalog.js';

export async function assemble(scene,set){
 for(const {file,bounds:{min,max}} of set.models){
  const model=await acquireModel({data:'/'+file},max[1]-min[1]).result;
  let parent=new T.Group();parent.position.set((max[0]+min[0])/2,min[1],(max[2]+min[2])/2);
  parent.add(model.scene);scene.add(parent);parent.updateMatrixWorld(true);
  const actual=new T.Box3().setFromObject(parent);
  if(actual.min.distanceTo(new T.Vector3(...min))>.001||actual.max.distanceTo(new T.Vector3(...max))>.001)throw Error('Scale mismatch '+file);
 }
 const find=name=>{const o=scene.getObjectByName(name);if(!o)throw Error('No '+name);return o};
 const checks=[['ShopLeft','x',1.025],['ShopRight','x',-1.025],['Noren_3','rx',.12],['liam_stoolW','x',.19],['Till','z',.025]];
 if(set.dir==='sakura-lane')checks.push(['EntryLeft','x',1.025],['EntryRight','x',-1.025],['ClockMinute','rz',.73],['BedsideDrawer0','z',.3],['TeaDrawer2','z',.3],['LiamCup','y',.23],['TeaPot','rz',.38],['DeskSeat','x',-.22]);
 if(set.dir.endsWith('closing'))checks.push(['LiamBowl','x',.05],['LunaBowlChopsticks','y',.16]);
 for(const [name,axis,d] of checks){
  const o=find(name),ref=axis.length===2?o.rotation:o.position,k=axis.slice(-1),old=ref[k];
  let m;o.traverse(child=>{if(child.isMesh)m=child});if(!m)throw Error(name+' missing mesh');
  const point=()=>m.localToWorld(new T.Vector3(.11,.11,.11));
  const p=point();ref[k]+=d;
  if(p.distanceTo(point())<.001)throw Error('No motion '+name);
  ref[k]=old;if(p.distanceTo(point())>.0001)throw Error('Failed reset')
 }
 console.log('Passed scale and motion checks '+set.dir+' '+checks.length);
}
export async function pose(scene,set){
 await loadFaces();
 async function cast(id,look,at,angle,pose,face){
 const model=await acquireModel({data:'/cast/'+id+'.glb'},2).result;
 const node=new T.Group(),body=new T.Group();node.add(body);body.add(model.scene);
 const part={node,rig:new Rig(model.scene,body)};
 if(look)applyCastOutfit(part,castLook(look));
 const actor=new Actor(id,part,at,angle);if(look)keepOriginalHead(part);
 actor.set({pose,face,walk:pose==='walk'?1:0});actor.update(.36);scene.add(node);
 node.traverse(m=>{if(m.isMesh)m.castShadow=true});return node
 }
 switch(set.test){
 case 'entrance':await cast('liam',null,set.marks.queue.p,0,'idle','smile');break;
 case 'portrait':await cast('dot','look-chef',[-.6,0,-3.22],.07,'waveBent','happy');break;
 case 'home':await cast('priya','look-senior',set.marks.granny.p,-1,'talkBent','smile');await cast('liam',null,set.marks.liam_living.p,2.18,'idle','worried');break;
 case 'walk':await cast('liam',null,set.marks.home_06.p,1.56,'walk','sad');break;
 case 'sit':await cast('liam',null,[-3.7,.345,3.73],1.57,'sit','smile');break;
 }
}
