import { captionStyles,accessories,actions,bodyStyles,cameraMoves,faces,grades,hairShapes,joints,lightingPresets,outfits,personalities,type Project } from './project';

const isObject=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const string=(x:unknown,max=180):x is string=>typeof x==='string'&&x.length<=max;
const number=(x:unknown,min=-10000,max=10000):x is number=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
const vector=(x:unknown)=>Array.isArray(x)&&x.length===3&&x.every(n=>number(n));
const color=(x:unknown)=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
const member=(x:unknown,choices:readonly unknown[])=>choices.includes(x);
const opt=(x:unknown,test:(x:unknown)=>boolean)=>x===undefined||test(x);
const bool=(x:unknown)=>typeof x==='boolean';
// 'torso' is a rig.ts joint (cast actors) on top of the inspector's joint list.
const pose=(x:unknown)=>isObject(x)&&Object.entries(x).every(([key,value])=>(member(key,joints)||key==='torso')&&vector(value));
const lighting=lightingPresets;
const validId=(x:unknown):x is string=>typeof x==='string'&&/^[a-z0-9_-]{1,80}$/i.test(x);
const validData=(x:unknown)=>typeof x==='string'&&x.length<32_000_000&&/^data:[\w.+/-]*;base64,[a-z0-9+/=]+$/i.test(x);
// Same-origin files served by the studio (public/cast/liam.glb, public/episodes/<slug>/voice.wav): a root-relative
// path only. '//host', schemes, '..' and backslashes stay rejected, so a project can never pull from another host.
const sameOrigin=(x:unknown)=>typeof x==='string'&&x.length<=300&&/^\/(?!\/)[\w.\-/]+$/.test(x)&&!x.split('/').includes('..');
const character=(x:unknown)=>isObject(x)&&['skin','shirt','pants','hair'].every(c=>color(x[c]))&&member(x.face,faces)&&member(x.style,hairShapes)&&member(x.accessory,accessories)&&opt(x.accent,color)&&opt(x.outfit,value=>member(value,outfits))&&
  opt(x.hairDetail,bool)&&opt(x.faceStyle,value=>member(value,['Classic','Reference']))&&opt(x.beard,bool)&&opt(x.bodyStyle,value=>member(value,bodyStyles))&&opt(x.personality,value=>member(value,personalities));
export function validate(input:unknown):Project {
  if(!isObject(input)||input.version!==1||!validId(input.id)||!string(input.name)||!number(input.duration,1/30,600)||!opt(input.animationOffset,x=>number(x,0,600))||
    !member(input.lighting,lighting)||!opt(input.grade,x=>member(x,grades))||!opt(input.skyImage,x=>string(x,500))||!member(input.ratio,['9:16','16:9','1:1'])||!member(input.quality,['Eco','Balanced','Cinematic'])||
    !bool(input.guides)||!bool(input.safe)||!number(input.safeMargin,0,45)||!opt(input.captionStyle,x=>member(x,captionStyles))||!opt(input.captionY,x=>number(x,.05,.95))||!opt(input.markers,x=>Array.isArray(x)&&x.length<=500&&x.every(m=>isObject(m)&&validId(m.id)&&number(m.time,0,600)&&string(m.text,4000)&&opt(m.done,bool)&&opt(m.reply,y=>string(y,4000))))||!Array.isArray(input.entities)||input.entities.length>2500||
    !Array.isArray(input.keys)||input.keys.length>15000||!Array.isArray(input.clips)||input.clips.length>5000||!isObject(input.assets))
    throw new Error('Open a valid BlockFilm Studio project (version 1).');
  for(const [id,a] of Object.entries(input.assets)){
    if(!validId(id)||!isObject(a)||!string(a.name)||!(validData(a.data)||sameOrigin(a.data)||(typeof a.data==='string'&&/^\.\/audio\/[a-zA-Z0-9_.-]+$/.test(a.data)&&a.type==='audio'))||!member(a.type,['model','audio']))throw new Error('A project asset has invalid data.');
  }
  const ids=new Set<string>();
  for(const e of input.entities){
    if(!isObject(e)||!validId(e.id)||ids.has(e.id)||!string(e.name)||!string(e.asset)||
      !member(e.kind,['set','prop','actor','camera','light','group','model'])||!vector(e.p)||!vector(e.r)||!vector(e.s)||
      !opt(e.color,color)||!opt(e.power,x=>number(x,0,500))||!opt(e.modelHeight,x=>number(x,.001,25))||!opt(e.modelPart,x=>string(x,100))||!opt(e.effect,x=>isObject(x)&&number(x.start,0,600)&&number(x.duration,.033,600)&&opt(x.offset,y=>number(y,0,600)))||!opt(e.hidden,bool)||!opt(e.locked,bool)||!opt(e.parent,validId)||!opt(e.hair,x=>isObject(x)&&opt(x.color,color)&&opt(x.hidden,bool)&&opt(x.cut,bool))||!opt(e.outfit,x=>validId(x)&&isObject(input.assets)&&isObject(input.assets[x as string]))||!opt(e.character,character)||
      !opt(e.target,vector)||!opt(e.look,validId)||!opt(e.attach,validId)||!opt(e.attachJoint,x=>member(x,['leftHand','rightHand','head','leftFoot','rightFoot']))||!opt(e.pose,pose)||
      !opt(e.movement,x=>member(x,cameraMoves))||!opt(e.focal,x=>number(x,8,400))||!opt(e.focus,x=>number(x,.01,300))||!opt(e.aperture,x=>number(x,0,1))||
      !opt(e.strength,x=>number(x,0,8))||!opt(e.ease,x=>number(x,0,1))||!opt(e.wet,x=>number(x,0,1))||!opt(e.ghost,x=>number(x,0,1)))throw new Error('A scene object has invalid properties.');
    ids.add(e.id);
  }
  const project=input as Project;
  const nodes=new Map(project.entities.map(e=>[e.id,e]));
  for(const e of project.entities){
    const seen=new Set([e.id]);let current=e;
    while(current.parent){const parent=nodes.get(current.parent);if(!parent||seen.has(parent.id))throw new Error('The project contains an invalid hierarchy.');seen.add(parent.id);current=parent;}
  }
  for(const key of project.keys){
    if(!isObject(key)||!validId(key.id)||ids.has(key.id)||!nodes.has(key.entity)||!number(key.time,0,600)||
      !['p','r','s','target'].every(name=>opt(key[name as 'p'],vector))||!opt(key.pose,pose)||!opt(key.visible,bool)||!opt(key.focus,x=>number(x,.01,300))||!opt(key.ease,x=>number(x,0,1)))
      throw new Error('A keyframe has invalid data.');
    ids.add(key.id);
  }
  for(const c of project.clips){
    if(!isObject(c)||!validId(c.id)||ids.has(c.id)||!string(c.name)||!member(c.track,['shot','action','face','audio','caption','lighting'])||
      !number(c.start,0,600)||!number(c.end,0,600)||c.end<=c.start||
      !opt(c.entity,x=>validId(x)&&nodes.has(x))||!opt(c.action,x=>member(x,actions))||!opt(c.face,x=>member(x,faces))||
      !opt(c.light,x=>member(x,lighting))||!opt(c.text,x=>string(x,1000))||!opt(c.source,x=>string(x))||
      !opt(c.split,x=>x==='black'||(validId(x)&&nodes.has(x as string)))||!opt(c.speed,x=>number(x,.05,8))||!opt(c.volume,x=>number(x,0,2))||!opt(c.mute,bool)||!opt(c.loop,bool)||
      !['fadeIn','fadeOut','offset','blend','transition'].every(name=>opt(c[name as 'offset'],x=>number(x,0,600))))
      throw new Error('A timeline clip has invalid data.');
    ids.add(c.id);
  }
  return project;
}
let database:IDBDatabase|undefined;
let opening:Promise<IDBDatabase>|undefined;
function db(){
  opening??=new Promise<IDBDatabase>((resolve,reject)=>{
    const open=indexedDB.open('studio-projects-v1',1);
    open.onupgradeneeded=()=>{if(!open.result.objectStoreNames.contains('projects'))open.result.createObjectStore('projects');};
    open.onsuccess=()=>{
      database=open.result;
      database.onversionchange=()=>{database?.close();database=undefined;opening=undefined;};
      resolve(database);
    };
    open.onerror=()=>{opening=undefined;reject(open.error);};
  });
  return opening;
}
async function transaction<T>(mode:IDBTransactionMode,work:(s:IDBObjectStore)=>IDBRequest<T>){
  const handle=database||await db();
  return await new Promise<T>((resolve,reject)=>{
    const tx=handle.transaction('projects',mode);
    const request=work(tx.objectStore('projects'));
    tx.oncomplete=()=>resolve(request.result);
    tx.onabort=tx.onerror=()=>reject(tx.error||request.error);
  });
}
export const save=(p:Project)=>transaction('readwrite',s=>s.put(p,p.id));
export const all=()=>transaction<unknown[]>('readonly',s=>s.getAll());
export async function latest(){
  const id=localStorage.getItem('studio-current-v1');
  if(!id)return undefined;
  const p=await transaction<unknown>('readonly',s=>s.get(id));
  return p?validate(p):undefined;
}
export function download(blob:Blob,name:string){
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60_000);
}
