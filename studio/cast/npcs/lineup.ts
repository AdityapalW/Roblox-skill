/// <reference types="vite/client" />
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import menUrl from '../../../Assets/Cast/roblox_rmen_base.glb?url';
import womenUrl from '../../../Assets/Cast/roblox_women_base.glb?url';
import type { NpcLook } from './roster';

export type Point = [number, number, number];
export const mat = (color: string | T.Color) => new T.MeshStandardMaterial({color,roughness:.87});
const source = new GLTFLoader();
const [men,women] = await Promise.all([source.loadAsync(menUrl),source.loadAsync(womenUrl)]);
const wrist = {men:['Right_Arm_03','Left_Arm_02'],women:['RightArm_2_03','LeftArm_02']} as const;
const legBone = {men:['Right_Leg_05','Left_Leg_04'],women:['RightLeg_05','LeftLeg_04']} as const;

export function mesh(parent:T.Object3D,geometry:T.BufferGeometry,material:T.Material|T.Material[],at:Point) {
  const item=new T.Mesh(geometry,material);
  item.position.set(...at);
  parent.add(item);
  return item;
}
export function box(parent:T.Object3D,size:Point,at:Point,material:T.Material|T.Material[],radius=.03){
  return mesh(parent,new RoundedBoxGeometry(...size,3,radius),material,at);
}
export function sphere(parent:T.Object3D,size:Point,at:Point,material:T.Material){
  const item=mesh(parent,new T.SphereGeometry(1,22,13),material,at);
  item.scale.set(...size);
  return item;
}
export function group(parent:T.Object3D,name:string,at:Point){
  const item=new T.Group();
  item.name=name;
  item.position.set(...at);
  parent.add(item);
  return item;
}
function face(head:T.Group, expression:NpcLook['expression']){
  const texture=document.createElement('canvas');
  texture.width=320;
  texture.height=260;
  const pen=texture.getContext('2d');
  if(!pen) throw new Error('Face canvas unavailable');
  pen.lineCap='round';
  pen.strokeStyle='#251d1c';
  pen.fillStyle='#251d1c';
  pen.lineWidth=8;
  for(const [x,y] of [[91,85],[230,expression==='smirk'?73:85]]){
    pen.beginPath();
    pen.moveTo(x-23,y);
    pen.quadraticCurveTo(x,y-10,x+23,y-1);
    pen.stroke();
    pen.beginPath();
    pen.ellipse(x,119,9,15,0,0,Math.PI*2);
    pen.fill();
  }
  pen.beginPath();
  pen.moveTo(119,171);
  if(expression==='smile') pen.quadraticCurveTo(160,208,201,171);
  else if(expression==='smirk') pen.quadraticCurveTo(161,198,201,164);
  else pen.quadraticCurveTo(160,176,200,172);
  pen.stroke();
  const map=new T.CanvasTexture(texture);
  map.colorSpace=T.SRGBColorSpace;
  mesh(head,new T.PlaneGeometry(.64,.49),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),[0,-.051,.418]);
}

function styleHair(head:T.Group,look:NpcLook){
  const hair=mat(look.hairColor);
  hair.side=T.DoubleSide;
  const crown=new T.PlaneGeometry(1,1,56,17);
  const points=crown.getAttribute('position');
  const round=(value:number)=>Math.sign(value)*Math.abs(value)**.60;
  const isBob=look.hair==='bob';
  for(let i=0;i<points.count;i++){
    const angle=(points.getX(i)+.5)*Math.PI*2;
    const down=.5-points.getY(i);
    const front=Math.cos(angle);
    const opening=T.MathUtils.smoothstep(front,.49,.94);
    const hem=T.MathUtils.lerp(isBob?-.303:-.01,look.hair==='sweep'?.147:.263,opening)
      + (look.hair==='sweep'?.046*Math.sin(angle):0);
    const radius=(isBob?.443:.431)*Math.sin(Math.min(1,down/.45)*Math.PI/2);
    points.setXYZ(i,round(Math.sin(angle))*radius,T.MathUtils.lerp(.472,hem,down**1.46),round(front)*radius-.005);
  }
  crown.computeVertexNormals();
  mesh(head,crown,hair,[0,0,0]);
  if(look.hair==='curls'){
    for(let i=0;i<15;i++){
      const angle=i*2.39996;
      const spread=.354*Math.sqrt(i/15);
      sphere(head,[.131,.105,.133],[Math.cos(angle)*spread,.409-spread*.49,Math.sin(angle)*spread],hair);
    }
  }else if(look.hair==='sweep'){
    const tuft=sphere(head,[.383,.103,.211],[.046,.404,.229],hair);
    tuft.rotation.z=.16;
  }else if(look.hair==='bun'){
    sphere(head,[.229,.205,.226],[.02,.409,-.292],hair);
    const tie=mesh(head,new T.TorusGeometry(.169,.015,8,30),mat('#b592b1'),[.02,.429,-.216]);
    tie.rotation.x=-.42;
  }else if(look.hair==='cap'){
    const cap=mat(look.layerColor);
    sphere(head,[.451,.139,.443],[0,.383,-.017],cap);
    sphere(head,[.336,.035,.291],[0,.333,.31],cap);
    sphere(head,[.037,.018,.039],[0,.518,-.016],cap);
  }
}

export type LineupLook = NpcLook & { role?: string; reference?: {url:string; title:string}; shorts?: boolean };
export type WardrobeParts = {
  actor:T.Group; chest:T.Group; head:T.Group; sleeves:T.Group[]; legs:T.Group[];
};
export type WardrobeMaps = {
  chest:T.Material[]; sleeve:T.Material[]; leg:T.Material[];
};
function clothes(actor:T.Group,base:T.Object3D,look:LineupLook,maps?:WardrobeMaps):WardrobeParts{
  const female=look.rig==='women';
  const z=female?.019:0;
  const skin=mat(look.skinColor), shirt=mat(look.topColor), under=mat(look.layerColor);
  const pants=mat(look.pantsColor), shoes=mat(look.shoeColor);
  const seam=mat(new T.Color(look.topColor).multiplyScalar(.72));
  const stitch=mat(new T.Color(look.pantsColor).multiplyScalar(1.29));
  const sole=mat(new T.Color(look.shoeColor).multiplyScalar(.68));
  const open=['overshirt','cardigan','denim-jacket'].includes(look.top);
  base.traverse(part=>{
    if(!(part instanceof T.SkinnedMesh)) return;
    if(female){
      part.material=['Object_24','Object_25'].includes(part.name)&&!look.shorts?pants:part.name==='Object_26'?shirt:skin;
      return;
    }
    if(part.name==='Object_18'){part.material=skin;return;}
    const indices=part.geometry.getAttribute('skinIndex');
    const colors=new Float32Array(indices.count*3);
    const ownGeometry=part.geometry.clone();
    for(let i=0;i<indices.count;i++){
      const bone=part.skeleton.bones[indices.getX(i)].name;
      const color=bone.includes('Leg')?(look.shorts?skin.color:pants.color):bone.includes('Arm')?skin.color:shirt.color;
      color.toArray(colors,i*3);
    }
    ownGeometry.setAttribute('color',new T.BufferAttribute(colors,3));
    part.geometry=ownGeometry;
    part.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.89});
  });

  function attach(name:string,part:T.Group){
    const bone=base.getObjectByName(name);
    if(!(bone instanceof T.Bone)) throw new Error(`Missing ${name} on ${look.name}`);
    bone.attach(part);
  }
  const chest=group(actor,'shirt',[0,2.076,z]);
  box(chest,[1.419,1.405,.716],[0,0,0],maps?.chest ?? shirt);
  if(!maps) box(chest,[1.403,.072,.722],[0,-.675,0],seam,.012);
  if(!maps&&open){
    box(chest,[.37,1.326,.037],[0,.006,.369],under,.011);
    for(const side of [-1,1]){
      box(chest,[.034,1.258,.025],[side*.192,-.023,.391],seam,.006);
      if(look.top!=='cardigan') box(chest,[.187,.066,.026],[side*.411,.271,.374],seam,.006);
    }
    if(look.top==='denim-jacket'){
      for(let i=0;i<9;i++) box(chest,[.354,.035,.005],[0,.569-i*.146,.390],seam,.001);
    }
  }
  if(!maps&&look.top==='polo'){
    const collar=box(chest,[.318,.076,.023],[0,.595,.371],under,.008);
    collar.name='polo-collar';
    box(chest,[.047,.217,.016],[0,.475,.382],seam,.004);
  }
  if(!maps&&look.top==='hoodie'){
    sphere(chest,[.347,.21,.158],[0,.415,-.342],seam);
    box(chest,[.565,.245,.033],[0,-.354,.371],shirt,.037);
    for(const side of [-1,1]) box(chest,[.019,.23,.015],[side*.108,.475,.377],under,.005);
  }
  const long=open||look.top==='hoodie';
  const sleeves:T.Group[]=[];
  const legs:T.Group[]=[];
  for(const [i,side] of [-1,1].entries()){
    const sleeve=group(actor,'sleeve',[side*1.035,2.753,z]);
    const height=long?1.167:.439;
    box(sleeve,[.726,height,.722],[0,-height/2+.014,0],maps?.sleeve ?? shirt,.027);
    if(!maps) box(sleeve,[.719,.064,.722],[0,-height+.039,0],seam,.012);
    if(!maps&&long&&look.top!=='hoodie') box(sleeve,[.702,.047,.696],[0,-1.158,.003],under,.011);
    attach(wrist[look.rig][i],sleeve);
    sleeves.push(sleeve);

    const leg=group(actor,'trousers-and-shoes',[side*.347,1.38,z]);
    if(look.shorts){
      box(leg,[.707,.632,.724],[0,-.292,0],maps?.leg ?? pants,.023);
      if(!maps) box(leg,[.700,.055,.727],[0,-.576,0],stitch,.011);
    }else{
      box(leg,[.692,1.224,.717],[0,-.581,0],maps?.leg ?? pants,.023);
      if(!maps) box(leg,[.021,1.031,.006],[side*.265,-.607,.36],stitch,.001);
      if(!maps) box(leg,[.683,.067,.723],[0,-1.166,0],pants,.017);
    }
    box(leg,[.679,.185,.858],[0,-1.272,.101],shoes,.051);
    box(leg,[.693,.062,.879],[0,-1.347,.101],sole,.017);
    for(let j=0;j<3;j++) box(leg,[.178,.012,.019],[0,-1.179,.137+j*.038],sole,.004);
    attach(legBone[look.rig][i],leg);
    legs.push(leg);
  }

  const head=group(actor,'hair-and-face',[0,3.105,z]);
  face(head,look.expression);
  styleHair(head,look);
  attach(female?'Torso_01':'Torso_00',chest);
  attach(female?'Head_06':'Head_01',head);
  return {actor,chest,head,sleeves,legs};
}

export function mountLineup<Look extends LineupLook>(roster:readonly Look[],decorate?:(parts:WardrobeParts,look:Look)=>void,buildMaps?:(look:Look)=>WardrobeMaps){
  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.setSize(560,530,false);
  const uniforms=roster.some(look=>look.role);
  const halfWidth=uniforms?2.37:2.26;
  const halfHeight=uniforms?2.24:2.14;
  const camera=new T.OrthographicCamera(-halfWidth,halfWidth,halfHeight,-halfHeight,.1,30);
  const parent=document.querySelector('#roster');
  if(!parent) throw new Error('Missing NPC lineup container');
  const entries=roster.map(look=>{
    const scene=new T.Scene();
    scene.background=new T.Color('#cdd3d3');
    scene.add(new T.HemisphereLight('#fff3e7','#8d9bb0',2.15));
    const key=new T.DirectionalLight('#fff1dd',2.10);
    key.position.set(-4,6,5);
    const rim=new T.DirectionalLight('#d9e7ff',1.25);
    rim.position.set(2,4,-4);
    scene.add(key,rim);
    const actor=new T.Group();
    actor.name=look.name.toLowerCase();
    const base=clone((look.rig==='women'?women:men).scene);
    base.scale.setScalar(look.rig==='women'?.23:2.2);
    if(look.rig==='men') base.position.y=1.376;
    actor.add(base);
    scene.add(actor);
    scene.updateMatrixWorld(true);
    const parts=clothes(actor,base,look,buildMaps?.(look));
    decorate?.(parts,look);

    const floor=mesh(scene,new T.CircleGeometry(1.43,56),mat('#aab5b6'),[0,.006,0]);
    floor.rotation.x=-Math.PI/2;
    const card=document.createElement('figure');
    const canvas=document.createElement('canvas');
    canvas.width=560;
    canvas.height=530;
    canvas.setAttribute('aria-label',look.name+' wearing '+look.outfit);
    const caption=document.createElement('figcaption');
    const name=document.createElement('strong');
    name.textContent=look.role?look.role+' · '+look.name:look.name;
    const outfit=document.createElement('small');
    outfit.textContent=look.outfit;
    caption.append(name,outfit);
    if(look.reference){
      const link=document.createElement('a');
      link.href=look.reference.url;
      link.textContent=look.reference.title;
      link.target='_blank';
      link.rel='noopener noreferrer';
      link.className='outfit-reference';
      caption.append(link);
    }
    card.append(canvas,caption);
    parent.append(card);
    const ctx=canvas.getContext('2d');
    if(!ctx) throw new Error('Missing NPC output canvas');
    return {scene,canvas,ctx};
  });
  const buttons=[...document.querySelectorAll<HTMLButtonElement>('[data-view]')];
  function show(view:'front'|'back'|'detail'){
    const detail=view==='detail';
    const at:Point=view==='back'?[4.6,2.78,-8.1]:detail?[.60,2.81,9]:[.9,2.76,9];
    camera.zoom=detail?1.76:1;
    camera.updateProjectionMatrix();
    camera.position.set(...at);
    camera.lookAt(0,detail?2.70:uniforms?1.92:1.84,0);
    for(const {scene,canvas,ctx} of entries){
      renderer.render(scene,camera);
      ctx.drawImage(renderer.domElement,0,0);
      canvas.dataset.ready=view;
    }
    for(const button of buttons) button.setAttribute('aria-pressed',String(button.dataset.view===view));
  }
  for(const button of buttons) button.addEventListener('click',()=>show(button.dataset.view==='back'?'back':button.dataset.view==='detail'?'detail':'front'));
  show('front');
}
