import { copy,uid,type Project } from './project';
import { save } from './storage';
export type Mode='Build'|'Animate'|'Camera'|'Preview';
export class Editor {
  past:Project[]=[];
  future:Project[]=[];
  selection:string[]=[];
  clip?:string;
  key?:string;
  marker?:string;
  time=0;
  activeMode:Mode='Build';
  transform:'translate'|'rotate'|'scale'='translate';
  snap=false;
  snappingTime=true;
  play=false;
  loop=false;
  loopStart=0;
  loopEnd=15;
  zoom=1;
  tab='Sets';
  libraryQuery='';
  inspector='Properties';
  search='';
  collapsed=new Set<string>();
  camera?:string;
  exportController?:AbortController;
  dirty=true;
  private saveSequence=0;
  onSave:(message:string)=>void=()=>{};
  constructor(public project:Project){this.loopEnd=project.duration;}
  get primary(){return this.project.entities.find(x=>x.id===this.selection.at(-1));}
  get currentClip(){return this.project.clips.find(x=>x.id===this.clip);}
  get currentMarker(){return this.project.markers?.find(x=>x.id===this.marker);}
  get currentKey(){return this.project.keys.find(x=>x.id===this.key);}
  get selectedCamera(){return this.project.entities.find(e=>e.id===this.camera&&e.kind==='camera');}
  record(){
    this.past.push(copy(this.project));if(this.past.length>45)this.past.shift();
    this.future=[];
  }
  undo(){
    const p=this.past.pop();if(!p)return false;
    this.future.push(this.project);this.project=p;return true;
  }
  redo(){
    const p=this.future.pop();if(!p)return false;
    this.past.push(this.project);this.project=p;return true;
  }
  newProject(project:Project){this.project=project;this.past=[];this.future=[];this.selection=[];this.clip=undefined;this.key=undefined;this.marker=undefined;this.camera=undefined;this.time=0;this.loopStart=0;this.loopEnd=project.duration;}
  setSelection(id?:string,multi=false){
    this.clip=undefined;this.key=undefined;this.marker=undefined;
    this.selection=id?(multi?(this.selection.includes(id)?this.selection.filter(x=>x!==id):[...this.selection,id]):[id]):[];
  }
  clean(){
    this.selection=this.selection.filter(id=>this.project.entities.some(e=>e.id===id));
    if(this.clip&&!this.currentClip)this.clip=undefined;
    if(this.key&&!this.currentKey)this.key=undefined;
    if(this.marker&&!this.currentMarker)this.marker=undefined;
    if(this.camera&&!this.selectedCamera)this.camera=undefined;
    this.time=Math.min(this.time,this.project.duration);
  }
  saveSoon(){
    this.onSave('Saving…');
    void this.flush().catch(()=>{});
  }
  async flush(){
    const sequence=++this.saveSequence,project=this.project;
    try{
      await save(project);
      if(sequence===this.saveSequence){localStorage.setItem('studio-current-v1',project.id);this.onSave('Saved locally');}
    }catch(error){if(sequence===this.saveSequence)this.onSave('Storage unavailable · download project');throw error;}
  }
  duplicate(){
    const selected=this.descendants(this.selection);
    const map=new Map([...selected].map(id=>[id,uid()]));
    for(const e of [...this.project.entities]){
      const id=map.get(e.id);if(!id)continue;
      const n=copy(e);n.id=id;
      if(this.selection.includes(e.id)){n.name=`${n.name} copy`;n.p[0]+=.5;n.p[2]+=.5;}
      if(e.parent)n.parent=map.get(e.parent)||e.parent;
      if(e.look)n.look=map.get(e.look)||e.look;
      if(e.attach)n.attach=map.get(e.attach)||e.attach;
      this.project.entities.push(n);
    }
    for(const k of [...this.project.keys]){
      const entity=map.get(k.entity);if(!entity)continue;
      const n=copy(k);n.id=uid();n.entity=entity;
      if(n.p&&this.selection.includes(k.entity)){n.p[0]+=.5;n.p[2]+=.5;}
      this.project.keys.push(n);
    }
    for(const c of [...this.project.clips]){
      if(c.track==='shot'||!c.entity||!map.has(c.entity))continue;
      this.project.clips.push({...copy(c),id:uid(),entity:map.get(c.entity)});
    }
    this.selection=this.selection.map(id=>map.get(id)!);
  }
  descendants(ids:string[]){
    const set=new Set(ids);
    for(let change=true;change;){
      change=false;for(const e of this.project.entities)if(e.parent&&set.has(e.parent)&&!set.has(e.id)){set.add(e.id);change=true;}
    }
    return set;
  }
  remove(){
    if(this.currentClip){this.project.clips=this.project.clips.filter(c=>c.id!==this.clip);this.clip=undefined;return;}
    if(this.currentKey){this.project.keys=this.project.keys.filter(k=>k.id!==this.key);this.key=undefined;return;}
    const selected=this.descendants(this.selection);
    this.project.entities=this.project.entities.filter(e=>!selected.has(e.id));
    this.project.clips=this.project.clips.filter(c=>!c.entity||!selected.has(c.entity));
    this.project.keys=this.project.keys.filter(k=>!selected.has(k.entity));
    for(const e of this.project.entities){if(e.look&&selected.has(e.look))delete e.look;if(e.attach&&selected.has(e.attach))delete e.attach;}
    this.selection=[];
  }
}
