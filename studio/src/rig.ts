import * as T from 'three';
import { Evaluation, smooth } from './animation';
import { clamp, type Action, type Entity, type Face, type V } from './project';

// Drives the cast GLBs exported by cast/export/build.mjs: R6 bones (torso, head, arms, legs) and the 'face' decal.
// Rotations are written in the character's own space: x tips a limb forward(-)/back(+), z swings it out sideways.
type Joint = 'torso'|'head'|'leftArm'|'rightArm'|'leftLeg'|'rightLeg';
const patterns: Record<Joint,RegExp> = {torso:/^Torso/i,head:/^Head/i,leftArm:/^Left_?Arm/i,rightArm:/^Right_?Arm/i,leftLeg:/^Left_?Leg/i,rightLeg:/^Right_?Leg/i};
type Pose = Partial<Record<Joint,V>> & {lean?:number; drop?:number; bob?:number};

// Expression atlas cell (0-based, public/cast/faces.png) for each Studio face. Neutral keeps the character's own face.
const faceCell: Partial<Record<Face,number>> = {
  Happy:17,Laughing:1,Sad:13,Crying:14,Worried:12,Scared:4,Surprised:7,Shocked:7,Angry:9,Rage:22,Yell:9,Smirk:24,Grin:16,
  Confused:0,Annoyed:11,Flat:21,'Soft Smile':19,Confident:24,Serious:10,'Eyes Closed':23,'Nerd Smile':5,Undead:21,
  'Smug Glasses':18,'Glasses Smile':6,
};
let atlas: T.Texture|undefined;
const cells = new Map<number,T.Texture>();
function cellTexture(n:number){
  atlas ??= new T.TextureLoader().load(new URL('cast/faces.png',document.baseURI).href, ()=>{for(const t of cells.values())t.needsUpdate=true;});
  atlas.colorSpace = T.SRGBColorSpace;
  let t = cells.get(n);
  if(!t){t=atlas.clone();t.repeat.set(.2,.2);t.offset.set((n%5)*.2,1-.2-Math.floor(n/5)*.2);t.needsUpdate=true;cells.set(n,t);}
  return t;
}

function actionPose(action:Action|undefined,t:number,speed:number):Pose{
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
    case 'Turn':return {torso:[0,s(w*.5)*.4,0]};
    case 'Idle':default:return {leftArm:[s(w*.35)*.03,0,-.04],rightArm:[-s(w*.35)*.03,0,.04],head:[s(w*.22)*.03,s(w*.17)*.05,0],bob:speed};
  }
}

export class Rig {
  private bones = new Map<Joint,{bone:T.Bone; rest:T.Quaternion; frame:T.Quaternion}>();
  private face?: {mesh:T.Mesh; map:T.Texture|null; geometry:T.BufferGeometry; square:T.PlaneGeometry; current:number};
  private body: T.Object3D;
  private model: T.Object3D;
  private height = 1;
  /** World transform (position + rotation, unit scale) of the point props attach to: a hand, a foot or the head.
   *  It follows the limb: the limb's rotation away from its rest pose (in character space) swings the rest offset. */
  anchor(joint:'leftHand'|'rightHand'|'head'|'leftFoot'|'rightFoot'){
    // Rest offsets from the joint pivot, in character units (R6: limb pivot to hand/foot ≈ 1.25, neck to head centre ≈ 0.42).
    const map={leftHand:['leftArm',-1.25],rightHand:['rightArm',-1.25],leftFoot:['leftLeg',-1.25],rightFoot:['rightLeg',-1.25],head:['head',.42]} as const;
    const [name,offset]=map[joint];const b=this.bones.get(name);
    const arm=this.bones.get('leftArm')?.bone,leg=this.bones.get('leftLeg')?.bone;
    if(!b||!arm||!leg)return undefined;
    this.model.updateWorldMatrix(true,true);
    const pivot=b.bone.getWorldPosition(new T.Vector3());
    const unit=arm.getWorldPosition(new T.Vector3()).distanceTo(leg.getWorldPosition(new T.Vector3()))/1.37; // world metres per character unit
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
    const bounds=new T.Box3().setFromObject(model);this.height=bounds.max.y-bounds.min.y||1;
  }
  update(e:Entity,ev:Evaluation,time:number){
    const clip=ev.clips('action',time,e.id).at(-1);
    const moving=ev.movement(e,time);
    let action=clip?.action;
    if(!action&&moving>.25)action=moving>3.2?'Run':'Walk';
    const local=clip?(time-clip.start)*(clip.speed||1):time;
    const pose:Pose=actionPose(action,local,0);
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
      inv.copy(b.frame).invert();
      b.bone.quaternion.copy(inv).multiply(tmp).multiply(b.frame).multiply(b.rest);
    }
    const h=this.height;
    this.body.position.y=((pose.bob||0)-(pose.drop||0))*h*.5;
    this.body.rotation.x=pose.lean||0;
    // Expression.
    if(this.face){
      const face=ev.clips('face',time,e.id).at(-1)?.face;
      const n=face&&faceCell[face]!==undefined?faceCell[face]!:-1;
      if(n!==this.face.current){
        const m=this.face.mesh.material as T.MeshBasicMaterial;
        if(n<0){m.map=this.face.map;this.face.mesh.geometry=this.face.geometry;}
        else{m.map=cellTexture(n);this.face.mesh.geometry=this.face.square;}
        m.needsUpdate=true;this.face.current=n;
      }
    }
  }
}
