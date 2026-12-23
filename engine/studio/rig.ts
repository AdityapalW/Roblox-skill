import * as T from 'three';
import { Evaluation, smooth } from './animation';
import { clamp, type Action, type Entity, type Face, type V } from './project';

// Drives the cast GLBs exported by cast/export/build.mjs: R6 bones (torso, head, arms, legs) and the 'face' decal.
// Rotations are written in the character's own space: x tips a limb forward(-)/back(+), z swings it out sideways.
type Joint = 'torso'|'head'|'leftArm'|'rightArm'|'leftLeg'|'rightLeg';
const patterns: Record<Joint,RegExp> = {torso:/^Torso/i,head:/^Head/i,leftArm:/^Left_?Arm/i,rightArm:/^Right_?Arm/i,leftLeg:/^Left_?Leg/i,rightLeg:/^Right_?Leg/i};
type Pose = Partial<Record<Joint,V>> & {
  lean?:number; drop?:number; bob?:number;
  /** X rotation about the hip and air height in fractions of the model height. */
  spin?:number; lift?:number;
  /** Cancel the upper-body twist for the foot and seated-leg orientations. */
  plantedYaw?:number;
};
const ease=(time:number,start:number,end:number)=>smooth(clamp((time-start)/(end-start),0,1));
const rad=(degrees:number)=>degrees*Math.PI/180;

// Aim a straight R6 arm using a character-space direction. Positive X is the actor's left.
function reach(x:number,y:number,z:number):V{
  return [-Math.atan2(z,-y),0,-Math.asin(clamp(x/Math.hypot(x,y,z),-1,1))];
}

function joinedHands(left:boolean,swing:boolean,time:number,speed:number,height:number):Pose{
  const side=left?1:-1;
  const stride=Math.sin(time*2*Math.PI*1.6)*smooth(clamp((speed-.12)/.42,0,1));
  const child=height<1.65;
  const step=Math.sin(time*2*Math.PI*1.6)*smooth(clamp(speed/.45,0,1));
  const y=child?-.11:-.72;
  // Equal reach along the path in metres, including a shorter arm on the child rig.
  const z=(.035+(swing?.153:.016)*step)/(height*.355);
  const joined=reach(side*Math.sqrt(Math.max(0,1-y*y-z*z)),y,z);
  const free:V=[side*stride*.62,0,side*.055];
  return {leftArm:left?joined:free,rightArm:left?free:joined,
    leftLeg:[-side*stride*.62,0,0],rightLeg:[side*stride*.62,0,0],
    head:[0,side*.057,0]};
}

function tumbling(action:'Backflip'|'Belly Flop',time:number):Pose{
  const load=ease(time,0,.15)*(1-ease(time,.15,.25));
  const flight=clamp((time-.16)/.72,0,1);
  const air=4*flight*(1-flight);
  const tuck=ease(time,.25,.43)*(1-ease(time,.63,.81));
  const catchWeight=ease(time,.82,.91)*(1-ease(time,.93,1.16));
  if(action==='Backflip'){
    return {spin:-2*Math.PI*ease(time,.21,.88),lift:.60*air+.006*load+.008*catchWeight,
      leftArm:[-.89*load-1.80*air+.78*tuck,0,-.15*air],rightArm:[-.89*load-1.80*air+.78*tuck,0,.15*air],
      leftLeg:[-.32*load-1.05*tuck-.28*catchWeight,0,0],rightLeg:[-.32*load-1.05*tuck-.28*catchWeight,0,0],
      torso:[.19*load+.24*tuck+.15*catchWeight,0,0],head:[.31*tuck,0,0]};
  }
  const dive=ease(time,.24,.73), settle=ease(time,.81,1.12);
  const landing=ease(time,.55,.85), bounce=ease(time,.85,.96)*(1-ease(time,.96,1.12));
  const impact=ease(time,.81,.875)*(1-ease(time,.89,1.07));
  return {spin:rad(100)*dive-rad(10)*settle,lift:.39*air+.008*load-.230*landing+.026*bounce+.025*impact,
    leftArm:[-.65*load-.48*air,0,-1.18*dive],rightArm:[-.65*load-.48*air,0,1.18*dive],
    leftLeg:[-.34*load-.38*tuck,0,0],rightLeg:[-.34*load-.24*tuck,0,0],
    head:[-.18*dive,0,0]};
}

function embrace(low:boolean,time:number):Pose{
  const enter=ease(time,0,.36), squeeze=rad(3)*Math.sin(time*Math.PI*2*1.14)*ease(time,.39,.60);
  const lift=(low?-.96:-1.39)*enter+squeeze;
  return {leftArm:[lift,0,-(low?.31:.23)*enter],rightArm:[lift+.11*enter,0,(low?.31:.23)*enter],
    head:[.07*enter,-(low?.32:.15)*enter,-.16*enter],lean:(low?.13:.085)*enter};
}


// Expression atlases (5×5, 0-based cells). 'v1' = public/cast/faces.png, every episode up to Ep17 (its original cells).
// 'v2' = public/cast/faces-v2.png (Gemini Lego/Roblox atlas, project.faceAtlas 'v2', Ep18 onward): unique cells, auto-blink,
// and mouth-only talk frames on face clips marked talk (cast/faces-v2-talk.png, made by scripts/face-frames.py).
// Neutral keeps the character's own face.
const V1: Partial<Record<Face,number>> = {
  Happy:17,Laughing:1,Sad:13,Crying:14,Worried:12,Scared:4,Surprised:7,Shocked:7,Angry:9,Rage:22,Yell:9,Smirk:24,Grin:16,
  Confused:0,Annoyed:11,Flat:21,'Soft Smile':19,Confident:24,Serious:10,'Eyes Closed':23,'Nerd Smile':5,Undead:21,
  'Smug Glasses':18,'Glasses Smile':6,
};
// 100+ = cell in faces-v2-extra.png (Gemini, 2026-12-09; only its six good cells are named).
const V2: Partial<Record<Face,number>> = {...V1, Shocked:2, Confident:3, Yell:15, Undead:20,
  Dread:101, 'Side Eye':102, Gasp:104, Exhausted:105, 'Hollow Stare':106, 'Quiet Cry':109};
const NO_BLINK = new Set<Face>(['Eyes Closed','Crying','Laughing','Undead','Quiet Cry']);
let faceSet: 'v1'|'v2' = 'v1';
export function setFaceAtlas(name: string|undefined){ faceSet = name==='v2' ? 'v2' : 'v1'; }
const atlases = new Map<string,{tex:T.Texture,ok:boolean}>();
const cells = new Map<string,T.Texture>();
function atlas(file:string){
  let a=atlases.get(file);
  if(!a){
    const entry={tex:undefined as unknown as T.Texture,ok:true};
    entry.tex=new T.TextureLoader().load(new URL(file,document.baseURI).href,()=>{for(const [k,t] of cells)if(k.startsWith(file+'#'))t.needsUpdate=true;},undefined,()=>{entry.ok=false;});
    entry.tex.colorSpace=T.SRGBColorSpace; atlases.set(file,entry); a=entry;
  }
  return a;
}
function cellTexture(n:number,file='cast/faces.png'){
  const key=file+'#'+n; let t=cells.get(key);
  if(!t){t=atlas(file).tex.clone();t.repeat.set(.2,.2);t.offset.set((n%5)*.2,1-.2-Math.floor(n/5)*.2);t.needsUpdate=true;cells.set(key,t);}
  return t;
}
function hash(id:string){let h=0;for(const c of id)h=(h*31+c.charCodeAt(0))|0;return (h>>>0)/4294967296;}

function actionPose(action:Action|undefined,t:number,speed:number,height:number):Pose{
  const s=Math.sin, w=t*Math.PI*2;
  switch(action){
    case 'Walk':{const a=s(w*1.6)*.62;return {leftArm:[a,0,0],rightArm:[-a,0,0],leftLeg:[-a,0,0],rightLeg:[a,0,0],bob:Math.abs(s(w*1.6))*.05};}
    case 'Run':{const a=s(w*2.6)*1.05;return {leftArm:[a,0,0],rightArm:[-a,0,0],leftLeg:[-a*.9,0,0],rightLeg:[a*.9,0,0],lean:.18,bob:Math.abs(s(w*2.6))*.1};}
    case 'Point':return {rightArm:[-1.5,0,0],head:[0,0,0]};
    case 'Wave':return {rightArm:[0,0,2.5+s(w*2.2)*.35]};
    case 'Surprised':return {leftArm:[-.3,0,-1.2],rightArm:[-.3,0,1.2],head:[-.15,0,0],lean:-.08};
    case 'Sit':return {leftLeg:[-1.5,0,0],rightLeg:[-1.5,0,0],drop:.42};
    case 'Fall':case 'Lie':return {lean:-1.5,drop:-.2,leftArm:[0,0,-.4],rightArm:[0,0,.4]};
    case 'Stumble':return {lean:.35+s(w*3)*.1,leftArm:[-1,0,-.5],rightArm:[-1,0,.5]};
    case 'Dance':return {leftArm:[0,0,-1.8+s(w*2)*.5],rightArm:[0,0,1.8+s(w*2)*.5],torso:[0,s(w)*.3,0],bob:Math.abs(s(w*2))*.08};
    case 'Punch':{const p=smooth(clamp(t/.22,0,1))*(1-smooth(clamp((t-.5)/.4,0,1)));return {rightArm:[-1.55*p,0,0],leftArm:[-.6,0,-.2],torso:[0,-.45*p,0],lean:.12*p};}
    case 'Kick':{const p=smooth(clamp(t/.18,0,1))*(1-smooth(clamp((t-.45)/.35,0,1)));return {rightLeg:[-1.7*p,0,0],leftArm:[.5*p,0,-.6*p],rightArm:[-.4*p,0,.6*p],lean:-.18*p};}
    case 'Kneel':return {leftLeg:[1.5,0,0],rightLeg:[1.5,0,0],drop:.62,leftArm:[-.4,0,-.1],rightArm:[-.4,0,.1],head:[.25,0,0]};
    case 'Grab':{const p=smooth(clamp(t/.15,0,1));return {rightArm:[-1.5*p,0,0],leftArm:[-.2,0,-.15],lean:.06*p};}
    case 'Lift':{const p=smooth(clamp(t/.35,0,1));return {leftArm:[-2.9*p,0,0],rightArm:[-2.9*p,0,0],lean:-.08*p};}
    case 'Cry':return {leftArm:[-2.2,0,.5],rightArm:[-2.2,0,-.5],head:[.35+s(w*3)*.04,0,0],bob:Math.abs(s(w*3))*.02};
    case 'Cheer':return {leftArm:[0,0,-2.6+s(w*2.5)*.25],rightArm:[0,0,2.6-s(w*2.5)*.25],bob:Math.abs(s(w*2.5))*.06};
    case 'Backflip':case 'Belly Flop':return tumbling(action,t);
    case 'Hug':case 'Hug Low':return embrace(action==='Hug Low',t);
    case 'Tackle Hug':{
      const hit=ease(t,.50,.70), rush=ease(t,0,.14)*(1-hit), stride=s(w*2.3)*rush;
      const low=embrace(height<1.65,.4);
      return {leftArm:[-1.30*rush+(low.leftArm?.[0]??0)*hit,0,-.61*rush-.31*hit],
        rightArm:[-1.41*rush+(low.rightArm?.[0]??0)*hit,0,.61*rush+.31*hit],
        leftLeg:[.77*stride,0,0],rightLeg:[-.77*stride,0,0],
        head:[-.21*rush,-.32*hit,-.16*hit],lean:rad(25)*rush+.13*hit,bob:Math.abs(stride)*.035};
    }
    case 'Hold Hands L':case 'Hold Hands R':case 'Swing Hands L':case 'Swing Hands R':
      return joinedHands(action.endsWith(' L'),action.startsWith('Swing'),t,speed,height);
    case 'Kneel Cry':{
      const kneel=ease(t,0,.31), cry=ease(t,.16,.47), sob=s(w*2.9)*cry;
      return {leftLeg:[1.5*kneel,0,0],rightLeg:[1.5*kneel,0,0],drop:.463*kneel,lift:.155*Math.sin(Math.PI*kneel),
        leftArm:[-1.89*cry,0,.47*cry],rightArm:[-1.89*cry,0,-.47*cry],
        head:[.29*kneel+.06*cry+.05*sob,0,0],bob:Math.abs(sob)*.025,lean:.08*kneel};
    }
    case 'Mic Talk':{
      const enter=ease(t,0,.24), gesture=(.5-.5*Math.cos(w*.65))*ease(t,.20,.60);
      return {rightArm:[-1.72*enter,0,-.92*enter],leftArm:[-.22*enter-.72*gesture,0,-.24*gesture],
        head:[.052*s(w*.80)*enter,-.065*gesture,0]};
    }
    case 'Hold Up':{
      const up=ease(t,0,.38);
      return {leftArm:[-1.15*up,0,.21*up],rightArm:[-1.15*up,0,-.21*up],head:[-.035*up,0,0]};
    }
    case 'Look Back L':case 'Look Back R':case 'Sit Look Back L':case 'Sit Look Back R':{
      const yaw=(action.endsWith(' L')?1:-1)*ease(t,0,.60), seated=action.startsWith('Sit ');
      return {torso:[0,rad(70)*yaw,0],head:[0,rad(60)*yaw,-.05*yaw],
        leftLeg:[seated?-1.5:0,0,0],rightLeg:[seated?-1.5:0,0,0],
        drop:seated?.42:0,plantedYaw:rad(70)*yaw};
    }
    case 'Phone Look':{
      const lift=ease(t,0,.34);
      return {rightArm:[-.91*lift,0,-.47*lift],leftArm:[-.09*lift,0,-.065*lift],
        head:[.38*lift,-.11*lift,0],lean:.046*lift};
    }
    case 'Turn':return {torso:[0,s(w*.5)*.4,0]};
    case 'Idle':default:return {leftArm:[s(w*.35)*.03,0,-.04],rightArm:[-s(w*.35)*.03,0,.04],head:[s(w*.22)*.03,s(w*.17)*.05,0],bob:0};
  }
}

export class Rig {
  private bones = new Map<Joint,{bone:T.Bone; rest:T.Quaternion; frame:T.Quaternion}>();
  private face?: {mesh:T.Mesh; map:T.Texture|null; geometry:T.BufferGeometry; square:T.PlaneGeometry; current:number};
  private body: T.Object3D;
  private model: T.Object3D;
  private height = 1;
  private hip = .5;
  private restUnit = 0;   // left shoulder to left hip at rest, in the model's own units / 1.37 (see anchor)
  /** World transform (position + rotation, unit scale) of the point props attach to: a hand, a foot or the head.
   *  It follows the limb: the limb's rotation away from its rest pose (in character space) swings the rest offset. */
  anchor(joint:'leftHand'|'rightHand'|'head'|'leftFoot'|'rightFoot', steady=false){
    // Rest offsets from the joint pivot, in character units (R6: limb pivot to hand/foot ≈ 1.25, neck to head centre ≈ 0.42).
    const map={leftHand:['leftArm',-1.25],rightHand:['rightArm',-1.25],leftFoot:['leftLeg',-1.25],rightFoot:['rightLeg',-1.25],head:['head',.42]} as const;
    const [name,offset]=map[joint];const b=this.bones.get(name);
    const arm=this.bones.get('leftArm')?.bone,leg=this.bones.get('leftLeg')?.bone;
    if(!b||!arm||!leg)return undefined;
    this.model.updateWorldMatrix(true,true);
    const pivot=b.bone.getWorldPosition(new T.Vector3());
    // world metres per character unit. Measured live from the left shoulder to the left hip, which moves when the left arm is posed;
    // for the feet (only ep5 holds props there) use the rest-pose distance instead, so a raised arm does not shift the foot anchors (ep5, 2026-12-13).
    // steady (opt-in, a held prop's `steady: true`): use the rest-pose size for any joint, so the anchor does not slide when the left arm moves
    const foot=joint==='leftFoot'||joint==='rightFoot';
    const unit=(foot||steady)&&this.restUnit?this.restUnit*this.model.getWorldScale(new T.Vector3()).x:arm.getWorldPosition(new T.Vector3()).distanceTo(leg.getWorldPosition(new T.Vector3()))/1.37;
    const root=this.model.getWorldQuaternion(new T.Quaternion());
    const now=root.clone().invert().multiply(b.bone.getWorldQuaternion(new T.Quaternion())); // bone in character space now
    const delta=now.multiply(b.frame.clone().multiply(b.rest).invert());                    // rotation away from rest, character space
    const world=root.clone().multiply(delta);
    pivot.add(new T.Vector3(0,offset*unit,0).applyQuaternion(world));
    return new T.Matrix4().compose(pivot,world,new T.Vector3(1,1,1));
  }
  static detect(model:T.Object3D){let n=0;model.traverse(o=>{if((o as T.Bone).isBone&&Object.values(patterns).some(p=>p.test(o.name)))n++;});return n>=6;}
  constructor(model:T.Object3D, body:T.Object3D){
    this.body = body;this.model = model;
    model.updateMatrixWorld(true);
    const rootInv = model.getWorldQuaternion(new T.Quaternion()).invert();
    model.traverse(o=>{
      if(!(o as T.Bone).isBone)return;
      for(const [joint,pattern] of Object.entries(patterns) as [Joint,RegExp][]){
        if(this.bones.has(joint)||!pattern.test(o.name))continue;
        // Parent orientation relative to the character root, so offsets can be written in character space.
        const frame = rootInv.clone().multiply(o.parent!.getWorldQuaternion(new T.Quaternion()));
        this.bones.set(joint,{bone:o as T.Bone,rest:o.quaternion.clone(),frame});
      }
    });
    model.traverse(o=>{
      if(o.name!=='face'||!(o as T.Mesh).isMesh||this.face)return;
      const mesh=o as T.Mesh, material=(mesh.material as T.MeshBasicMaterial).clone();mesh.material=material;
      const g=mesh.geometry;g.computeBoundingBox();const size=g.boundingBox!.getSize(new T.Vector3());
      const side=Math.max(size.x,size.y)*1.12;
      this.face={mesh,map:material.map,geometry:g,square:new T.PlaneGeometry(side,side),current:-1};
    });
    { const la=this.bones.get('leftArm')?.bone, ll=this.bones.get('leftLeg')?.bone;
      if(la&&ll)this.restUnit=model.worldToLocal(la.getWorldPosition(new T.Vector3())).distanceTo(model.worldToLocal(ll.getWorldPosition(new T.Vector3())))/1.37; }
    const bounds=new T.Box3().setFromObject(model);this.height=bounds.max.y-bounds.min.y||1;
    const hips=this.bones.get('torso')?.bone;
    this.hip=hips?body.worldToLocal(hips.getWorldPosition(new T.Vector3())).y:this.height*.5;
  }
  update(e:Entity,ev:Evaluation,time:number){
    const clip=ev.clips('action',time,e.id).at(-1);
    const moving=ev.movement(e,time);
    let action=clip?.action;
    if(!action&&moving>.25)action=moving>3.2?'Run':'Walk';
    const local=clip?(time-clip.start)*(clip.speed||1):time;
    const pose:Pose=actionPose(action,local,moving,this.height);
    if(action==='Idle'||!action)pose.bob=0;
    const authored=ev.at(e,time).pose||{};
    const tmp=new T.Quaternion(),inv=new T.Quaternion(),euler=new T.Euler();
    for(const [joint,b] of this.bones){
      const a=pose[joint]||[0,0,0], k=(authored as Record<string,V|undefined>)[joint]||[0,0,0];
      const down=0;
      // Character space here faces +Z, while this file's conventions (x<0 forward, z<0 swings the left limb out) were
      // written facing −Z: both x and z flip (a 180° yaw). Checked with front and side stills (Point now points forward).
      euler.set(a[0]+k[0],a[1]+k[1],-(down+a[2]+k[2]),'XYZ');
      tmp.setFromEuler(euler);
      if(pose.plantedYaw&&(joint==='leftLeg'||joint==='rightLeg')){
        tmp.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-pose.plantedYaw));
      }
      inv.copy(b.frame).invert();
      b.bone.quaternion.copy(inv).multiply(tmp).multiply(b.frame).multiply(b.rest);
    }
    const h=this.height;
    const spin=pose.spin??0;
    const lift=((pose.bob||0)-(pose.drop||0))*h*.5+(pose.lift??0)*h;
    this.body.position.set(0,lift+this.hip*(1-Math.cos(spin)),-this.hip*Math.sin(spin));
    this.body.rotation.x=pose.spin??pose.lean??0;
    // Expression.
    if(this.face){
      const clip=ev.clips('face',time,e.id).at(-1), face=clip?.face;
      const map=faceSet==='v2'?V2:V1;
      let n=face&&map[face]!==undefined?map[face]!:-1;
      const file=faceSet==='v1'?'cast/faces.png':n>=100?'cast/faces-v2-extra.png':'cast/faces-v2.png';
      let sheet=file; const id=n; if(n>=100)n-=100;
      if(faceSet==='v2'&&n>=0){
        // Only the mouth moves: clip.talk marks the moments the voice is loud (build splits clips on the audio envelope),
        // drawn from faces-v2-talk.png, the same faces with only the mouth redrawn. Blinks use faces-v2-blink.png (eyes only).
        const blink=!NO_BLINK.has(face!)&&((time+hash(e.id)*7)%(3.4+hash(e.id)*1.6))<.11;
        if(clip?.talk&&atlas(file.replace('.png','-talk.png')).ok)sheet=file.replace('.png','-talk.png');
        else if(blink&&atlas(file.replace('.png','-blink.png')).ok)sheet=file.replace('.png','-blink.png');
      }
      const key=id<0?-1:id+(sheet===file?0:sheet.includes('talk')?300:600)+(faceSet==='v2'?1000:0);
      if(key!==this.face.current){
        const m=this.face.mesh.material as T.MeshBasicMaterial;
        if(n<0){m.map=this.face.map;this.face.mesh.geometry=this.face.geometry;}
        else{m.map=cellTexture(n,sheet);this.face.mesh.geometry=this.face.square;}
        m.needsUpdate=true;this.face.current=key;
      }
    }
  }
}
