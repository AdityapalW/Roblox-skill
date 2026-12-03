import * as T from 'three';
import { actions, clamp, v, type Clip, type Entity, type Key, type Project, type V } from './project';
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const smooth=(t:number)=>t*t*(3-2*t);
export const mixV=(a:V,b:V,t:number):V=>v(mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t));
const left=new T.Quaternion(),right=new T.Quaternion(), euler=new T.Euler();
function mixR(a:V,b:V,t:number){
  left.setFromEuler(euler.set(...a));right.setFromEuler(euler.set(...b));left.slerp(right,t);euler.setFromQuaternion(left);
  return v(euler.x,euler.y,euler.z);
}
const order=(a:Key,b:Key)=>a.time-b.time;
type Channel='p'|'r'|'s'|'target';
export class Evaluation {
  private byEntity=new Map<string,Key[]>();
  constructor(public project:Project){
    for(const k of project.keys){const list=this.byEntity.get(k.entity)||[];list.push(k);this.byEntity.set(k.entity,list);}
    for (const list of this.byEntity.values()) list.sort(order);
  }
  private segment(entity:string,time:number,accept:(k:Key)=>unknown){
    const list=this.byEntity.get(entity)||[];
    let a:Key|undefined,b:Key|undefined;
    for(const k of list){if(!accept(k))continue;if(k.time<=time)a=k;else{b=k;break;}}
    if(!a) return {a:b,b,t:0};
    if(!b) return {a,b:a,t:0};
    const f=clamp((time-a.time)/Math.max(.0001,b.time-a.time),0,1);
    return {a,b,t:mix(f,smooth(f),a.ease??.6)};
  }
  at(e:Entity,time:number){
    const channel=(name:Channel,base:V)=>{
      const {a,b,t}=this.segment(e.id,time,k=>k[name]);
      return a&&b?(name==='r'?mixR(a[name]!,b[name]!,t):mixV(a[name]!,b[name]!,t)):base;
    };
    const {a,b,t}=this.segment(e.id,time,k=>k.pose);
    const pose={...e.pose};
    if(a?.pose&&b?.pose)for(const joint of Object.keys({...a.pose,...b.pose}) as (keyof NonNullable<Entity['pose']>)[]){
      const start=a.pose[joint]||v(),end=b.pose[joint]||v();
      pose[joint]=mixR(start,end,t);
    }
    const focalTrack=this.segment(e.id,time,k=>k.focus!==undefined);
    const focus=focalTrack.a&&focalTrack.b?mix(focalTrack.a.focus!,focalTrack.b.focus!,focalTrack.t):e.focus??5;
    const visibility=(this.byEntity.get(e.id)||[]).filter(k=>k.time<=time&&k.visible!==undefined).at(-1);
    return {p:channel('p',e.p),r:channel('r',e.r),s:channel('s',e.s),target:channel('target',e.target||v()),pose,focus,visible:!e.hidden&&(visibility?.visible??true)};
  }
  clips(track:Clip['track'],time:number,entity?:string){
    return this.project.clips.filter(c=>c.track===track&&c.start<=time&&time<c.end&&(entity===undefined||entity===c.entity)).sort((a,b)=>a.start-b.start);
  }
  shot(time:number){return this.clips('shot',Math.min(time,this.project.duration-.00001)).at(-1);}
  caption(time:number){return this.clips('caption',time).at(-1)?.text||'';}
  movement(e:Entity,time:number){
    const a=this.at(e,time-.012).p,b=this.at(e,time+.012).p;
    return Math.hypot(b[0]-a[0],b[2]-a[2])/.024;
  }
}
export function cameraPose(e:Entity,evaluation:Evaluation,time:number,start:number,end:number){
  const current=evaluation.at(e,time);
  const p=new T.Vector3(...current.p),target=new T.Vector3(...current.target);
  const f=clamp((time-start)/Math.max(.001,end-start),0,1);
  const q=mix(f,smooth(f),e.ease??.75);
  const strength=e.strength??1;
  const r=[...current.r] as V;
  let focal=e.focal||33;
  const radial=p.clone().sub(target), lateral=new T.Vector3().crossVectors(new T.Vector3(0,1,0),radial).normalize();
  switch(e.movement){
    case 'Establishing':case 'Dolly in':p.addScaledVector(radial,-.22*q*strength);break;
    case 'Dolly out':p.addScaledVector(radial,.24*q*strength);break;
    case 'Close-up':p.addScaledVector(radial,-.43*strength);break;
    case 'Medium':p.addScaledVector(radial,-.2*strength);break;
    case 'Over-the-shoulder':p.addScaledVector(lateral,.8*strength);break;
    case 'Side tracking':p.addScaledVector(lateral,3.5*q*strength);target.addScaledVector(lateral,3.5*q*strength);break;
    case 'Orbit':p.copy(radial.applyAxisAngle(new T.Vector3(0,1,0),.65*q*strength).add(target));break;
    case 'Crane rise':p.y+=3*q*strength;break;
    case 'Crane fall':p.y-=3*q*strength;break;
    case 'Pan':target.addScaledVector(lateral,3*q*strength);break;
    case 'Tilt':target.y+=2*q*strength;break;
    case 'Whip Pan':{
      const whip=smooth(clamp((f-.14)/.53,0,1));
      target.addScaledVector(lateral,(whip-.5)*Math.min(3.8,radial.length()*.72)*strength);
      r[2]+=.115*strength*Math.sin(Math.PI*whip);break;
    }
    case 'Dolly Zoom':{
      const closer=1-clamp(.42*strength,0,.68)*q;
      p.copy(target).addScaledVector(radial,closer);
      focal=clamp(focal*closer,8,400);break;
    }
    case 'Dutch Orbit':
      p.copy(radial.applyAxisAngle(new T.Vector3(0,1,0),(.55*q-.121)*strength).add(target));
      r[2]+=(.12+.105*Math.sin(q*Math.PI))*strength;break;
    case 'FPV Dive':
      p.addScaledVector(radial,-.22*q*strength);
      p.y+=2.32*(1-q)**2*strength;
      p.addScaledVector(lateral,.82*Math.sin(q*Math.PI)*strength);
      r[2]-=.15*Math.sin(q*Math.PI)*strength;break;
    case 'Handheld':p.addScaledVector(lateral,(Math.sin(time*3.17)*.026+Math.cos(time*5.43)*.012)*strength);p.y+=Math.sin(time*4.07)*.018*strength;break;
  }
  return {p,target,r,focal};
}
export { actions };
