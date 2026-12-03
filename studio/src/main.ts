import {paintCaption} from './export';
import './style.css';
import * as T from 'three';
import { icon } from './icons';
import { Editor, type Mode } from './editor';
import { Stage } from './stage';
import { Sound } from './audio';
import { dimensions } from './film-format';
import { acquireModel, readData } from './assets';
import { all,download,latest,validate } from './storage';
import { castAsset,castId,castModel,loadCast,member } from './cast';
import { loadLibrary,outfitById,outfitModel,propAsset,propModel,props as libraryProps,sets as librarySets,type LibrarySet } from './library';
import { actions,clamp,copy,empty,lightingPresets,make,ratioNumber,timecode,uid,v,type Action,type Character,type Clip,type Entity,type Face,type Key,type Project,type V } from './project';
import { assets,button,check,escape,field,fmt,input,inspect,mini,numeric,select,timeline,tree } from './views';

// Cast library (public/cast/manifest.json) for the Characters tab. The editor still opens if it is missing.
try{await Promise.all([loadCast(),loadLibrary()]);}catch{/* no cast or library exported yet */}
const captionFont=new FontFace('Poppins','url(./fonts/Poppins-Bold.ttf)',{weight:'700'});await captionFont.load();document.fonts.add(captionFont);
const app=document.querySelector<HTMLDivElement>('#app')!;
const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const modes:Mode[]=['Build','Animate','Camera','Preview'];
const modeIcons=['cube','tracks','camera','play'];
app.innerHTML=`
<header class="topbar">
  <a class="brand" href="./" aria-label="BlockFilm Studio home"><span class="brand-logo">${icon('film',21)}</span><span>BlockFilm <b>Studio</b></span></a>
  <div class="header-divider"></div>
  <button class="project-button" data-act="projects"><span class="project-name" id="project-name">Untitled Film</span>${icon('down',13)}</button>
  <span id="saved" class="save-state"><i></i><span>Saved locally</span></span>
  <nav class="modes" id="modes" aria-label="Workspace">${modes.map((m,i)=>button(m,modeIcons[i],'mode',i===0?'active':'',`data-name="${m}"`)).join('')}</nav>
  <div class="header-tools">${mini('Undo (Ctrl/⌘ Z)','undo','undo')}${mini('Redo (Ctrl/⌘ Shift Z)','redo','redo')}<div class="header-divider"></div>${button('Export','download','export','primary')}</div>
</header>
<main class="workspace" id="workspace">
  <section class="panel hierarchy" aria-label="Scene hierarchy">
    <div class="panel-head"><span>${icon('layers',16)} Scene</span><div>${mini('Add object','plus','create')}${mini('Scene options','more','scene-menu')}</div></div>
    <label class="search">${icon('search',15)}<input id="search" type="search" placeholder="Search scene…" aria-label="Search scene"></label>
    <div id="tree" class="tree"></div>
    <div class="panel-foot"><span id="object-count"></span>${mini('Focus selection (F)','focus','focus')}</div>
  </section>
  <div class="split left-split" data-resize="left" role="separator" aria-label="Resize scene panel" tabindex="0"></div>
  <section class="viewport" aria-label="3D viewport">
    <div id="stage"></div>
    <div id="frame-guide" class="frame-guide"><i></i><i></i><i></i><i></i><div class="thirds"></div><div id="safe-overlay"></div></div>
    <div class="viewport-top">
      <div class="tool-strip" id="view-tools">
        ${mini('Translate (W)','move','transform','active','data-name="translate"')}
        ${mini('Rotate (E)','rotate','transform','','data-name="rotate"')}
        ${mini('Scale (R)','scale','transform','','data-name="scale"')}
        <div class="tool-divider"></div>
        ${mini('Toggle snapping','snap','snap')}
        ${mini('Focus selection (F)','focus','focus')}
      </div>
      <div class="viewport-right">${mini('Toggle inspector','tracks','compact-inspector','compact-toggle')}<div class="tool-strip view-selector">${button('Perspective','camera','view','', 'id="camera-choice"')} ${icon('down',12)}</div></div>
    </div>
    <div class="view-coordinate" aria-hidden="true"><svg width="47" height="49" viewBox="0 0 47 49"><path d="M23 25V7" stroke="#8fc7a0" stroke-width="1.6"/><path d="m23 25 16 12" stroke="#ed9b91" stroke-width="1.6"/><path d="M23 25 7 36" stroke="#91b7f1" stroke-width="1.6"/><circle cx="23" cy="25" r="2.6" fill="#eae3d5"/><g font-size="8" font-family="monospace"><text x="21" y="7" fill="#a7e1b2">Y</text><text x="39" y="44" fill="#efa59d">X</text><text x="2" y="44" fill="#9bc3fa">Z</text></g></svg></div>
    <canvas id="screen-caption" class="film-caption-layer"></canvas>
    <div class="viewport-bottom">
      <div class="shot-label"><span class="record-dot"></span><div><small id="shot-number">SHOT 01</small><strong id="shot-name">Establishing</strong></div></div>
      <div id="camera-warning"></div>
      <div class="tool-strip guides">${mini('Rule of thirds','grid','guides','active')}${mini('Safe areas','safe','safe')}${button('9:16','more','framing','frame-ratio','id="ratio-button"')}</div>
    </div>
  </section>
  <div class="split right-split" data-resize="right" role="separator" aria-label="Resize inspector" tabindex="0"></div>
  <aside class="panel inspector" aria-label="Inspector">
    <div class="panel-head"><span>${icon('tracks',16)} Inspector</span>${mini('Inspector options','more','inspector-menu')}</div>
    <div class="inspector-tabs" id="inspector-tabs"><button class="on" data-act="inspect-tab" data-name="Properties">Properties</button><button data-act="inspect-tab" data-name="Project">Project</button></div>
    <div class="inspect-scroll" id="inspect"></div>
  </aside>
  <div class="split horizontal-split" data-resize="bottom" role="separator" aria-label="Resize lower panels" tabindex="0"></div>
  <section class="panel library" aria-label="Asset library">
    <div class="panel-head"><span>${icon('folder',16)} Asset Library</span>${mini('Import asset','upload','import-asset')}</div>
    <div class="asset-tabs" id="asset-tabs"></div>
    <div class="asset-scroll" id="assets"></div>
  </section>
  <div class="split library-split" data-resize="left" role="separator" aria-label="Resize asset library" tabindex="0"></div>
  <section class="panel timeline" aria-label="Timeline">
    <div class="timeline-head">
      <div class="timeline-title">${icon('tracks',16)} <b>Timeline</b><button data-act="auto-key" id="auto-key" class="active" title="Automatically create keys for animated properties">◆ Auto-key</button>${mini('Add timeline clip','plus','add-track')}<button data-act="add-marker" class="note-add" title="Add a note for Claude at the playhead (M)">${icon('info',13)} Note</button></div>
      <div class="transport">
        ${mini('Go to beginning (Home)','start','start')}
        ${mini('Previous frame (←)','previous','previous')}
        ${mini('Play (Space)','play','play','play-button','id="play-button"')}
        ${mini('Next frame (→)','next','next')}
        ${mini('Go to end (End)','end','end')}
        ${mini('Loop range','loop','loop')}
      </div>
      <div class="tick"><output id="timecode">00:00:00</output><span> / </span><span id="duration">00:15:00</span></div>
      <div class="timeline-right">${mini('Snap timeline to frames','snap','time-snap','active')}${mini('Zoom out','minus','zoom-out')}<input id="zoom" type="range" min="1" max="8" value="1" step=".25" aria-label="Timeline zoom">${mini('Zoom in','plus','zoom-in')}</div>
    </div>
    <div class="timeline-scroll" id="timeline"></div>
  </section>
</main>
<footer class="status"><div><span class="live-dot"></span><span>WebGL</span><i></i><button data-act="quality" id="quality">Balanced ${icon('down',11)}</button><i></i><span id="metrics">— FPS</span></div><div><span class="status-mode" id="status-mode">Orbit: drag · Pan: right drag · Zoom: scroll</span><i></i><button data-act="help">${icon('help',14)} Shortcuts</button></div></footer>
<div id="menu" class="menu" hidden></div><div id="toast" role="status" hidden></div><dialog id="dialog"></dialog>
<input id="project-file" type="file" accept=".blockfilm,.json" hidden>
<input id="asset-file" type="file" accept=".glb,.gltf,audio/*,.wav,.mp3,.ogg,.m4a,.flac" hidden>
<input id="character-file" type="file" accept=".json" hidden>`;
let autoKey=true;
let initialWarning='';
let initial:Project;
try{initial=(await latest())||empty();}
catch(error){initial=empty();initialWarning=(error as Error).message;}
const state=new Editor(initial);
state.activeMode='Preview';
const sound=new Sound();
let stage:Stage;
try{stage=new Stage(el('stage'),state.project);}
catch{el('stage').innerHTML='<div class="empty webgl-error"><strong>WebGL 2 is unavailable</strong><p>Enable hardware acceleration or open BlockFilm Studio in a desktop browser with WebGL 2.</p></div>';throw new Error('WebGL 2 unavailable');}
if(initial.entities.some(e=>e.asset==='City Pavement')){stage.editor.position.set(3.05,3.12,8.85);stage.controls.target.set(0,1.36,-2.8);stage.controls.update();}
if(initialWarning&&initialWarning!=='Unexpected end of JSON input')console.debug('Demo or recovery fallback',initialWarning);
state.collapsed.add(state.project.entities.find(e=>e.asset==='set-root')?.id||'');
state.selection=[state.project.entities.find(e=>e.kind==='camera')?.id||''].filter(Boolean);
let manualView=false, explore=false, hasAudioStarted=false, playOrigin=0, wallOrigin=0, audioOrigin=0, lastPaint=0, statsAt=0, statsFrames=0, statsMs=0, toastTimer=0, gizmoBefore:Project|undefined;
const keysDown=new Set<string>();
let showGizmo=false;
const walkPosition=new T.Vector3();
let lastExplore=0;
// Plain placeholder look for a new actor; real characters come later.
const defaultCharacter:Character={skin:'#e0b48a',shirt:'#4f7fbf',pants:'#3b4252',hair:'#3a2a22',style:'Crop',accessory:'None',face:'Neutral'};
let presets:Record<string,Character>={};
try{presets=JSON.parse(localStorage.getItem('studio-character-presets-v1')||'{}');}catch{}
function message(message:string,error=false){
  const toast=el('toast');toast.innerHTML=icon(error?'info':'check')+`<span>${escape(message)}</span>`;
  toast.classList.toggle('error',error);toast.hidden=false;clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>toast.hidden=true,error?6500:3100);
}
state.onSave=text=>{const saved=el('saved');saved.classList.toggle('danger',text.includes('unavailable'));saved.querySelector('span')!.textContent=text;};
sound.error=text=>message(text,true);stage.error=text=>message(text,true);
stage.speech=time=>sound.speech(state.project,time);
stage.invalidate=()=>state.dirty=true;
stage.select=(id,multi)=>selectEntity(id,multi);
stage.startTransform=()=>{gizmoBefore=copy(state.project);};
stage.endTransform=node=>{
  const before=gizmoBefore;gizmoBefore=undefined;
  const entity=state.primary;if(!before||!entity)return;
  let p=node.position.toArray() as V;
  const s=node.scale.toArray() as V;
  const aim=stage.evaluation.at(entity,state.time).target;
  const orientation=node.quaternion.clone();
  const hand=undefined as T.Object3D|undefined; // No character rig yet, so nothing has a hand to attach to.
  if(hand){
    p=hand.worldToLocal(node.getWorldPosition(new T.Vector3())).toArray() as V;
    orientation.copy(hand.getWorldQuaternion(new T.Quaternion()).invert()).multiply(node.getWorldQuaternion(new T.Quaternion()));
  }
  if(entity.kind==='camera'&&entity.target){
    const look=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(node.position,new T.Vector3(...aim),node.up));
    orientation.premultiply(look.invert());
  }
  const rotation=new T.Euler().setFromQuaternion(orientation),r=v(rotation.x,rotation.y,rotation.z);
  const past=before.entities.find(e=>e.id===entity.id);
  if(!past)return;
  const change=state.transform==='translate'?'p':state.transform==='rotate'?'r':'s';
  const raw={p,r,s}[change];
  const evaluated=stage.evaluation.at(entity,state.time)[change];
  if(raw.every((n,i)=>Math.abs(n-evaluated[i])<.00001))return;
  if(!autoKey&&state.project.keys.some(k=>k.entity===entity.id&&k[change])){stage.evaluate(state.time,true);message('Enable Auto-key or add an explicit key to edit this animated channel.');return;}
  state.past.push(before);state.future=[];
  const animated=autoKey&&(state.activeMode==='Animate'||state.project.keys.some(k=>k.entity===entity.id&&k[change]));
  if(animated)putKey(entity,{[change]:raw});
  else entity[change]=raw;
  finish();
};
function renderTree(){
  el('tree').innerHTML=tree(state);
  const count=state.project.entities.length;
  el('object-count').textContent=`${count} ${count===1?'object':'objects'}${state.selection.length>1?` · ${state.selection.length} selected`:''}`;
}
let contextIdentity='';
function renderInspector(){
  const old=el('inspect'),cursor=`${state.inspector}:${state.primary?.id||''}:${state.clip||''}:${state.key||''}`;
  const details=[...old.querySelectorAll<HTMLDetailsElement>('details')];
  const display=new Map(details.map(d=>[d.dataset.section,d.open]));
  const scroll=old.scrollTop;
  const entity=state.primary;
  const sample=entity?stage.evaluation.at(entity,state.time):undefined;
  old.innerHTML=inspect(state,sample);
  if(cursor===contextIdentity){
    for(const d of old.querySelectorAll<HTMLDetailsElement>('details'))if(display.has(d.dataset.section))d.open=display.get(d.dataset.section)!;
    old.scrollTop=scroll;
  }else old.scrollTop=0;
  contextIdentity=cursor;
  el('inspector-tabs').querySelectorAll<HTMLElement>('button').forEach(b=>b.classList.toggle('on',b.dataset.name===state.inspector));
}
function renderTimeline(){
  const scroll=el('timeline');
  const left=scroll.scrollLeft,top=scroll.scrollTop;
  scroll.innerHTML=timeline(state,sound);
  scroll.scrollLeft=left;scroll.scrollTop=top;
  el('zoom').setAttribute('value',String(state.zoom));
  el<HTMLInputElement>('zoom').value=String(state.zoom);
  updateTime();
}
function renderAssets(){
  const tabs=['Sets','Props','Characters','Lighting','Imports'];
  el('asset-tabs').innerHTML=tabs.map(tab=>`<button data-act="asset-tab" data-name="${tab}" class="${tab===state.tab?'on':''}">${tab}</button>`).join('');
  el('assets').innerHTML=assets(state,presets);
}
function frameMode(){return !explore&&(state.activeMode==='Camera'||state.activeMode==='Preview'||manualView);}
function renderChrome(){
  el('project-name').textContent=state.project.name;
  document.title=`BlockFilm Studio — ${state.project.name}`;
  el('modes').querySelectorAll<HTMLElement>('button').forEach(b=>b.classList.toggle('active',b.dataset.name===state.activeMode));
  const cam=el('camera-choice');cam.querySelector('span')!.textContent=frameMode()?(state.selectedCamera?.name||'Film camera'):'Perspective';
  el('ratio-button').querySelector('span')!.textContent=state.project.ratio;
  el('quality').innerHTML=escape(state.project.quality)+' '+icon('down',11);
  const tool=el('view-tools');
  tool.classList.toggle('view-only',frameMode());
  tool.querySelectorAll<HTMLElement>('[data-act="transform"]').forEach(b=>b.classList.toggle('active',b.dataset.name===state.transform));
  for(const [id,active] of [['snap',state.snap],['guides',state.project.guides],['safe',state.project.safe],['loop',state.loop],['time-snap',state.snappingTime]] as const)app.querySelector(`[data-act="${id}"]`)?.classList.toggle('active',active);
  app.querySelector<HTMLButtonElement>('[data-act="undo"]')!.disabled=!state.past.length;
  app.querySelector<HTMLButtonElement>('[data-act="redo"]')!.disabled=!state.future.length;
  el('status-mode').textContent=explore?'Explore: WASD · Esc to exit':frameMode()?'Film camera · View only':'Orbit: drag · Pan: right drag · Zoom: scroll';
  stage.gizmo.enabled=!frameMode()&&!state.play&&showGizmo;
  stage.controls.enabled=!frameMode()&&!stage.gizmo.dragging;
  stage.gizmo.setMode(state.transform);
  stage.gizmo.setTranslationSnap(state.snap?.25:null);stage.gizmo.setRotationSnap(state.snap?Math.PI/12:null);stage.gizmo.setScaleSnap(state.snap?.1:null);
  stage.quality(state.project.quality);
}
function paintUI(){renderTree();renderInspector();renderAssets();renderTimeline();renderChrome();state.dirty=true;}
function rescheduleAudio(){
  playOrigin=state.time;wallOrigin=performance.now();
  const origin=sound.play(state.project,state.time,state.loop?state.loopEnd:state.project.duration);
  if(origin!==undefined)audioOrigin=origin;
}
function finish({sync=true,audio=false}={}){
  state.clean();
  showGizmo=showGizmo||Boolean(state.primary&&state.primary.kind!=='camera');
  if(sync)stage.sync(state.project);
  if(audio)void sound.load(state.project).then(()=>{renderTimeline();if(state.play&&hasAudioStarted)rescheduleAudio();});
  else if(state.play&&hasAudioStarted)rescheduleAudio();
  paintUI();state.saveSoon();
}
function commit(change:()=>void,opts?:Parameters<typeof finish>[0]){state.record();change();finish(opts);}
function selectEntity(id?:string,multi=false){
  state.setSelection(id,multi);state.inspector='Properties';
  if(state.activeMode==='Camera'&&state.primary?.kind==='camera'){state.camera=state.primary.id;renderChrome();}
  stage.selection(state.selection);showGizmo=true;stage.gizmo.enabled=!frameMode()&&!state.play;
  renderTree();renderInspector();renderTimeline();state.dirty=true;
}
function updateTime(){
  const p=state.project;
  el('timecode').textContent=timecode(state.time);el('duration').textContent=timecode(p.duration);
  const line=document.getElementById('playhead');if(line)line.style.left=`${state.time/p.duration*100}%`;
  const c=stage.evaluation.shot(state.time);
  const sorted=p.clips.filter(c=>c.track==='shot').sort((a,b)=>a.start-b.start);
  el('shot-number').textContent=c?`SHOT ${String(sorted.indexOf(c)+1).padStart(2,'0')}`:'SCENE VIEW';
  el('shot-name').textContent=c?.name.replace(/^\d+\s*[·.-]\s*/, '')||p.name;
  const captionCanvas=el<HTMLCanvasElement>('screen-caption');
  const view=el('frame-guide').getBoundingClientRect(),port=el('stage').getBoundingClientRect();
  captionCanvas.width=1080;captionCanvas.height=1920;captionCanvas.style.cssText=`position:absolute;pointer-events:none;left:${view.left-port.left}px;top:${view.top-port.top}px;width:${view.width}px;height:${view.height}px;z-index:3`;
  const context=captionCanvas.getContext('2d')!;context.clearRect(0,0,1080,1920);if(frameMode())paintCaption(context,stage.evaluation.caption(state.time),1080,1920,state.project.captionStyle,state.project.captionY);
}
function pause(){
  state.play=false;sound.stop();state.dirty=true;
  const b=el('play-button');b.innerHTML=icon('play');b.setAttribute('aria-label','Play (Space)');b.title='Play (Space)';
  renderChrome();
}
async function play(){
  if(state.play){pause();return;}
  if(state.exportController)return;
  if(state.time>=state.project.duration-.001)state.time=state.loop?state.loopStart:0;
  if(state.loop&&(state.time<state.loopStart||state.time>=state.loopEnd))state.time=state.loopStart;
  state.play=true;hasAudioStarted=false;wallOrigin=performance.now();playOrigin=state.time;
  const b=el('play-button');b.innerHTML=icon('pause');b.setAttribute('aria-label','Pause (Space)');b.title='Pause (Space)';
  renderChrome();
  try{await sound.unlock();if(state.play){hasAudioStarted=true;rescheduleAudio();}}
  catch(error){message('Audio playback unavailable. Check site audio permissions.',true);}
}
function seek(time:number,stop=true){
  if(stop&&state.play)pause();
  state.time=clamp(state.snappingTime?Math.round(time*30)/30:time,0,state.project.duration);
  if(state.play){if(hasAudioStarted)rescheduleAudio();else {wallOrigin=performance.now();playOrigin=state.time;}}
  updateTime();state.dirty=true;
}
function draw(now:number){
  if(document.hidden||state.exportController)return;
  const film=frameMode()&&!explore;
  const cap=state.project.quality==='Eco'?24:state.project.quality==='Balanced'?45:60;
  if(!state.dirty&&!state.play&&!explore||now-lastPaint<1000/cap-.7)return;
  const start=performance.now();
  const frame=el('stage');
  const w=frame.clientWidth,h=frame.clientHeight;
  if(!w||!h)return;
  let fw=w,fh=h;
  const ratio=ratioNumber(state.project.ratio);
  if(film){fw=Math.min(w,h*ratio);fh=fw/ratio;}
  const renderer=stage.renderer,canvas=renderer.domElement;
  const mr=state.project.quality==='Eco'?Math.min(.8,950/fw,620/fh):state.project.quality==='Cinematic'?Math.min(devicePixelRatio,1.7,2100/fw):Math.min(devicePixelRatio,1.2,1650/fw);
  if(canvas.width!==Math.floor(fw*mr)||canvas.height!==Math.floor(fh*mr)){
    renderer.setPixelRatio(mr);renderer.setSize(fw,fh);
  }
  canvas.style.transform=film?'translate(-50%, -50%)':'none';
  canvas.style.left=film?'50%':'0';canvas.style.top=film?'50%':'0';
  const guides=el('frame-guide');
  const gw=Math.min(w*.94,h*.91*ratio),gh=gw/ratio;
  guides.style.width=`${film?fw:gw}px`;guides.style.height=`${film?fh:gh}px`;
  guides.classList.toggle('has-guides',state.project.guides&&!explore);
  guides.classList.toggle('is-film',film);
  guides.classList.toggle('has-safe',state.project.safe&&!explore);
  el('safe-overlay').style.inset=`${state.project.safeMargin}% ${state.project.safeMargin}% ${Math.min(48,state.project.safeMargin+8)}%`;
  stage.editor.aspect=w/h;stage.editor.updateProjectionMatrix();
  stage.showTools=showGizmo;
  stage.evaluate(state.time,!film&&!explore);
  if(explore){
    const dt=Math.min(.04,(now-lastExplore)*.001);lastExplore=now;
    const side=Number(keysDown.has('d'))-Number(keysDown.has('a')),forward=Number(keysDown.has('w'))-Number(keysDown.has('s'));
    const dir=new T.Vector3();stage.editor.getWorldDirection(dir);dir.y=0;dir.normalize();
    const right=new T.Vector3().crossVectors(dir,new T.Vector3(0,1,0));
    const delta=dir.multiplyScalar(forward).addScaledVector(right,side).normalize().multiplyScalar(dt*3.2);
    walkPosition.add(delta);stage.editor.position.add(delta);stage.controls.target.add(delta);
    const actor=state.project.entities.find(e=>e.kind==='actor');
    if(actor){
      const node=stage.parts.get(actor.id)?.node;
      if(node){node.position.copy(walkPosition);if(delta.lengthSq())node.rotation.y=Math.atan2(delta.x,delta.z);}
    }
  }
  updateTime();
  if(film)stage.drawFilm(renderer,state.time,fw/fh,state.camera);else stage.draw(renderer,stage.editor);
  const warning=film?stage.cameraWarning(state.time,state.camera):'';
  el('camera-warning').textContent=warning;
  const elapsed=performance.now()-start;
  if(!statsAt)statsAt=now;
  statsFrames++;statsMs+=elapsed;
  const i=renderer.info;
  if(now-statsAt>=500||lastPaint===0){
    const fps=state.play||explore?Math.min(cap,Math.round(statsFrames*1000/Math.max(16,now-statsAt))):0;
    el('metrics').textContent=`${fps?fps+' FPS':'Idle'} · ${(statsMs/statsFrames).toFixed(1)} ms · ${i.render.calls} draws · ${(i.render.triangles/1000).toFixed(1)}k tris`;
    const approx=(renderer.domElement.width*renderer.domElement.height*8/1048576).toFixed(1);
    el('metrics').title=`Approx. ${approx} MiB for preview color and depth buffers. ${i.memory.geometries} geometries, ${i.memory.textures} textures. Frame time measures main-thread render submission.`;
    statsAt=now;statsFrames=0;statsMs=0;
  }
  lastPaint=now;state.dirty=false;
}
function loop(now:number){
  requestAnimationFrame(loop);
  if(document.hidden||state.exportController)return;
  if(state.play){
    const end=state.loop?state.loopEnd:state.project.duration;
    const next=playOrigin+(hasAudioStarted&&sound.context?.state==='running'?sound.context.currentTime-audioOrigin:(now-wallOrigin)/1000);
    if(next>=end){if(state.loop){seek(state.loopStart,false);}else {state.time=end;pause();updateTime();}}
    else {state.time=next;updateTime();}
  }
  draw(now);
}
new ResizeObserver(()=>state.dirty=true).observe(el('stage'));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.play)pause();else state.dirty=true;});
function setMode(mode:Mode){
  if(explore)stopExplore();
  state.activeMode=mode;manualView=false;state.camera=undefined;
  if(mode==='Camera'){
    const camera=stage.evaluation.shot(state.time)?.entity;
    if(camera)selectEntity(camera);
  }
  renderChrome();updateTime();state.dirty=true;
}
function startExplore(){
  if(explore){stopExplore();return;}
  pause();explore=true;lastExplore=performance.now();
  const actor=state.project.entities.find(e=>e.kind==='actor');
  walkPosition.set(...(actor?stage.evaluation.at(actor,state.time).p:v()));
  stage.editor.position.copy(walkPosition).add(new T.Vector3(4,3,5));
  stage.controls.target.copy(walkPosition).add(new T.Vector3(0,1,0));stage.controls.enabled=true;stage.controls.update();
  renderChrome();stage.controls.enabled=true;state.dirty=true;
}
function stopExplore(){explore=false;keysDown.clear();renderChrome();state.dirty=true;}
function putKey(entity:Entity,fields?:Partial<Key>){
  const time=Math.round(state.time*30)/30;
  const match=state.project.keys.find(k=>k.entity===entity.id&&Math.abs(k.time-time)<.0001);
  const actual=stage.evaluation.at(entity,state.time);
  const chosen=fields||{p:actual.p,r:actual.r,s:actual.s,pose:actual.pose,visible:actual.visible,...(entity.kind==='camera'?{target:actual.target,focus:actual.focus}:{})};
  if(match){Object.assign(match,chosen);return match;}
  const key={id:uid(),entity:entity.id,time,ease:.6,...chosen};
  state.project.keys.push(key);return key;
}
function objectPosition():V{
  const t=stage.controls.target;
  return v(clamp(Math.round(t.x),-10000,10000),.11,clamp(Math.round(t.z),-10000,10000));
}
function place(name:string){
  if(lightingPresets.some(preset=>preset===name)){commit(()=>state.project.lighting=name as Project['lighting']);return;}
  let entity:Entity;
  if(name==='Film Camera'){
    const cam=stage.editor;
    entity=make('Camera '+(state.project.entities.filter(e=>e.kind==='camera').length+1),'camera','Camera',cam.position.toArray() as V,{target:stage.controls.target.toArray() as V,focal:32,movement:'Static',ease:.7});
  }else if(name==='Actor'||Object.hasOwn(presets,name)){
    entity=make(name,'actor','Actor',objectPosition(),{character:copy(presets[name]||defaultCharacter)});
  }else if(name==='Set block'){
    entity=make(name,'set',name,objectPosition());
  }else if(name==='Point Light'){
    const p=objectPosition();p[1]+=2.1;entity=make(name,'light',name,p,{color:'#ffc788'});
  }else entity=make(name,'prop',name,objectPosition());
  commit(()=>{state.project.entities.push(entity);state.setSelection(entity.id);state.inspector='Properties';});
}
// Places a library prop as a model entity that references its GLB by URL.
function placeProp(key:string){
  const item=libraryProps().find(x=>x.key===key);if(!item)return;
  const asset=propAsset(item);
  const entity=make(item.label,'model',asset,objectPosition(),{modelHeight:item.height});entity.p[1]=0;
  commit(()=>{state.project.assets[asset]??=propModel(item);state.project.entities.push(entity);state.setSelection(entity.id);state.inspector='Properties';});
}
// Places a library set: its models, cameras and lights under one group, with fresh ids, models by URL.
async function placeSet(set:LibrarySet){
  message(`Loading ${set.name}…`);
  const doc=validate(await (await fetch(new URL('environments/'+set.project,document.baseURI))).json());
  const tag=`${set.dir}-${uid().slice(0,6)}`.replace(/[^a-z0-9_-]/gi,'');
  const ids=new Map(doc.entities.map(e=>[e.id,`${tag}-${e.id}`.slice(0,80)]));
  const group=make(set.name,'group','set-root',v());group.id=`${tag}-root`;
  const assetId=(id:string)=>`${set.dir}-${id}`.slice(0,80);
  const firstSet=!state.project.entities.some(e=>e.asset==='set-root');
  commit(()=>{
    const p=state.project;
    for(const [id,a] of Object.entries(doc.assets)){const file=set.files?.[id];p.assets[assetId(id)]??=file?{...a,data:`/environments/${set.dir}/${file}`}:a;}
    p.entities.push(group);
    for(const e of doc.entities){
      const copy:Entity={...e,id:ids.get(e.id)!,asset:doc.assets[e.asset]?assetId(e.asset):e.asset,parent:e.parent&&ids.has(e.parent)?ids.get(e.parent):group.id};
      for(const k of ['look','attach'] as const)if(copy[k])copy[k]=ids.get(copy[k]!);
      p.entities.push(copy);
    }
    for(const k of doc.keys)p.keys.push({...k,id:`${tag}-${k.id}`.slice(0,80),entity:ids.get(k.entity)!});
    if(firstSet)p.lighting=doc.lighting;
    state.setSelection(group.id);state.inspector='Properties';
  });
  message(`${set.name} placed with ${doc.entities.filter(e=>e.kind==='camera').length} framing cameras.`);
}
// Places a library character: an actor bound to its rigged cast GLB, posed by src/rig.ts.
function placeCast(id:string){
  const m=member(id);if(!m)return;
  const asset=castAsset(id);
  const entity=make(m.name,'actor',asset,objectPosition(),{modelHeight:1.95});
  entity.p[1]=0;
  commit(()=>{state.project.assets[asset]??=castModel(id);state.project.entities.push(entity);state.setSelection(entity.id);state.inspector='Properties';});
}
function appendClip(track:Clip['track'],extra:Partial<Clip>={},duration=2){
  let time=Math.min(Math.round(state.time*30)/30,state.project.duration-1/30);
  time=Math.max(0,time);
  const clip:Clip={id:uid(),track,name:track[0].toUpperCase()+track.slice(1),start:time,end:Math.min(state.project.duration,time+duration),...extra};
  state.project.clips.push(clip);state.clip=clip.id;state.key=undefined;state.inspector='Properties';
}
function saveProject(){
  download(new Blob([JSON.stringify(state.project,null,2)],{type:'application/json'}),filename(state.project.name)+'.blockfilm');
  message('Project downloaded. Keep the bundled audio and texture folders with this production.');
}
function filename(name:string){return name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'blockfilm';}
function openProject(project:Project){
  pause();setMode('Build');state.newProject(project);void reloadNoteReplies();
  state.collapsed.clear();
  if(project.entities.some(e=>e.asset==='City Pavement')){
    stage.editor.position.set(3.05,3.12,8.85);stage.controls.target.set(0,1.36,-2.8);
  }else{
    stage.editor.position.set(10.5,4.65,9.8);stage.controls.target.set(.7,1.5,-4.55);
  }
  stage.controls.update();
  state.project.entities.filter(e=>e.asset==='set-root').forEach(e=>state.collapsed.add(e.id));
  state.selection=state.project.entities.filter(e=>e.kind==='camera').slice(0,1).map(e=>e.id);
  finish({audio:true});closeDialog();
}
type MenuItem={label:string;icon:string;action:string;name?:string;id?:string;active?:boolean;disabled?:boolean};
function menu(anchor:HTMLElement,items:MenuItem[]){
  const menu=el('menu');
  if(!menu.hidden&&menu.dataset.anchor===anchor.dataset.act){menu.hidden=true;return;}
  menu.dataset.anchor=anchor.dataset.act;
  menu.innerHTML=items.map(item=>button(item.label,item.icon,item.action,item.active?'selected':'',`${item.name!==undefined?`data-name="${escape(item.name)}"`:''} ${item.id?`data-id="${escape(item.id)}"`:''} ${item.disabled?'disabled':''}`)).join('');
  menu.hidden=false;
  const r=anchor.getBoundingClientRect(),width=menu.offsetWidth,height=menu.offsetHeight;
  menu.style.left=`${Math.max(8,Math.min(innerWidth-width-8,r.left))}px`;
  menu.style.top=`${Math.max(8,r.bottom+height+8<innerHeight?r.bottom+6:r.top-height-6)}px`;
}
function closeDialog(){const d=el<HTMLDialogElement>('dialog');if(d.open)d.close();}
function dialog(title:string,description:string,content:string){
  const d=el<HTMLDialogElement>('dialog');
  d.innerHTML=`<div class="dialog-head"><div><h2>${escape(title)}</h2><p>${escape(description)}</p></div>${mini('Close','x','close-dialog')}</div>${content}`;
  if(!d.open)d.showModal();
}
async function projectMenu(anchor:HTMLElement){
  menu(anchor,[{label:'New project…',icon:'plus',action:'new-project'},{label:'Open saved project…',icon:'folder',action:'saved-projects'},{label:'Import project…',icon:'upload',action:'import-project'},{label:'Download project',icon:'download',action:'save-project'}]);
}
async function showProjects(){
  const rows:Project[]=[];
  try{for(const p of await all()){try{rows.push(validate(p));}catch{}}}
  catch{message('Browser storage could not be opened. Import a downloaded project.',true);return;}
  dialog('Saved projects','Projects and their imported media are stored in this browser.',`<div class="project-list">${rows.length?rows.map(p=>button(p.name,'folder','open-saved','',`data-id="${p.id}"`)).join(''):'<p class="empty">No local projects yet.</p>'}</div>`);
}
function showHelp(){
  const shortcuts=[['W / E / R','Move / rotate / scale'],['F','Focus selection'],['Shift + click','Select multiple objects'],['Ctrl / ⌘ + Z','Undo'],['Ctrl / ⌘ + Shift + Z','Redo'],['Ctrl / ⌘ + D','Duplicate'],['Delete / Backspace','Delete selection'],['K','Add keyframe'],['Space','Play or pause'],['← / →','Step one frame'],['Home / End','Start or end'],['W A S D','Move in Explore mode'],['Esc','Exit Explore or dismiss a menu']];
  dialog('Keyboard shortcuts','Viewport, editing, and timeline controls.',`<div class="shortcut-list">${shortcuts.map(([k,l])=>`<span>${l}</span><kbd>${k}</kbd>`).join('')}</div>`);
}
function showExport(){
  pause();
  const [w,h]=dimensions(state.project,1080);
  dialog('Export film','Render the timeline frame by frame with the mixed audio track.',
    `<form id="export-form" class="dialog-body">
      <div class="export-summary">${icon('film',22)}<div><strong>${escape(state.project.name)}</strong><p id="export-spec">${w} × ${h} · 30 FPS · ${state.project.ratio}</p></div></div>
      ${field('Quality',select('export.resolution',['1080','720'],'1080'))}
      ${field('Container',select('export.format',['Auto','MP4','WebM'],'Auto'))}
      <div class="two-fields">${field('Start (s)',numeric('export.start',0,0,state.project.duration,1/30))}${field('End (s)',numeric('export.end',state.project.duration,0,state.project.duration,1/30))}</div>
      ${check('export.captions','Burn in captions',true)}
      ${'showSaveFilePicker' in window?check('export.stream','Write directly to a file (MP4 or WebM)',false):''}
      <div id="export-progress" hidden><progress value="0" max="1"></progress><p></p></div>
      <p id="export-error" class="dialog-error" hidden></p>
      <div class="dialog-actions">${button('Cancel','x','cancel-export','secondary')}<button id="render-export" class="primary" type="submit">${icon('download')} Render video</button></div>
    </form>`);
}
type SavePicker = (options:{suggestedName:string;types:{description:string;accept:Record<string,string[]>}[]})=>Promise<FileSystemFileHandle>;
async function exportUI(){
  const form=el<HTMLFormElement>('export-form');
  const find=(name:string)=>form.querySelector<HTMLInputElement>(`[data-field="export.${name}"]`);
  const resolution=Number(find('resolution')!.value) as 720|1080;
  const format=find('format')!.value as 'Auto'|'MP4'|'WebM';
  const error=el('export-error'),progress=el('export-progress'),run=el<HTMLButtonElement>('render-export');
  error.hidden=true;
  const abort=new AbortController();
  state.exportController=abort;
  run.disabled=true;
  form.querySelectorAll<HTMLInputElement|HTMLSelectElement>('input,select').forEach(input=>input.disabled=true);
  let writable:FileSystemWritableFileStream|undefined;
  try{
    if(find('stream')?.checked){
      if(format==='Auto')throw new Error('Choose MP4 or WebM before writing directly to a file.');
      const choose=(window as unknown as {showSaveFilePicker:SavePicker}).showSaveFilePicker;
      const ext=format.toLowerCase();
      const file=await choose({suggestedName:`${filename(state.project.name)}.${ext}`,types:[{description:format,accept:{[`video/${ext}`]:[`.${ext}`]}}]});
      writable=await file.createWritable();
    }
    const options={start:Number(find('start')!.value),end:Number(find('end')!.value),resolution,captions:find('captions')!.checked,format,writable};
    const {renderMovie}=await import('./export');
    const result=await renderMovie(stage,sound,state.project,options,abort.signal,(n,total,phase)=>{
      progress.hidden=false;const bar=progress.querySelector('progress')!;bar.max=total;bar.value=n;
      progress.querySelector('p')!.textContent=`${phase} · ${n} / ${total} frames`;
    });
    if(result.blob)download(result.blob,`${filename(state.project.name)}.${result.extension}`);
    closeDialog();message(`Video exported as ${result.extension.toUpperCase()}.`);
  }catch(err){
    if(writable)await writable.abort().catch(()=>{});
    if((err as Error).name==='AbortError'){closeDialog();message('Export cancelled.');}
    else {error.textContent=(err as Error).message;error.hidden=false;progress.hidden=true;}
  }finally{
    run.disabled=false;
    form.querySelectorAll<HTMLInputElement|HTMLSelectElement>('input,select').forEach(input=>input.disabled=false);
    state.exportController=undefined;state.dirty=true;
  }
}
const entityMenu:MenuItem[]=[
  {label:'Duplicate selection',icon:'copy',action:'duplicate'},
  {label:'Group selected objects',icon:'folder',action:'group'},
  {label:'Ungroup selected group',icon:'layers',action:'ungroup'},
  {label:'Delete selection',icon:'trash',action:'delete'},
];
function groupSelection(){
  const ids=state.selection,entities=state.project.entities.filter(e=>ids.includes(e.id));
  if(entities.length<2){message('Shift-click multiple objects to group them.');return;}
  const parent=entities[0].parent;
  if(entities.some(e=>e.parent!==parent)){message('Select objects in the same hierarchy branch to group them.',true);return;}
  commit(()=>{
    const group=make('Group','group','Group',v(),{parent});
    for(const entity of entities)entity.parent=group.id;
    state.project.entities.push(group);state.setSelection(group.id);
  });
}
function ungroupSelection(){
  const g=state.primary;
  if(!g||g.kind!=='group')return;
  const transformed=[...g.p,...g.r].some(x=>Math.abs(x)>.00001)||g.s.some(s=>Math.abs(s-1)>.00001)||state.project.keys.some(k=>k.entity===g.id);
  if(transformed){message('Reset the group transform and remove its keyframes before ungrouping.',true);return;}
  commit(()=>{
    const children=state.project.entities.filter(e=>e.parent===g.id);children.forEach(e=>e.parent=g.parent);
    state.project.entities=state.project.entities.filter(e=>e.id!==g.id);state.selection=children.map(e=>e.id);
  });
}
function sceneMenu(anchor:HTMLElement){
  menu(anchor,[...entityMenu,{label:'Explore set (WASD)',icon:'move',action:'explore'},{label:'Keyboard shortcuts',icon:'help',action:'help'}]);
}
function trackMenu(anchor:HTMLElement){
  menu(anchor,[{label:'Shot from selected camera',icon:'camera',action:'add-shot'},{label:'Action for selected actor',icon:'person',action:'add-action'},{label:'Expression for selected actor',icon:'eye',action:'add-face'},{label:'Transform keyframe',icon:'key',action:'add-key'},{label:'Visibility keyframe',icon:'eye',action:'add-visible'},{label:'Caption',icon:'captions',action:'add-caption'},{label:'Lighting cue',icon:'sun',action:'add-lighting'},{label:'Import audio',icon:'wave',action:'import-asset'}]);
}
async function act(action:string,anchor:HTMLElement,event:MouseEvent){
  const {id,name}=anchor.dataset,e=state.primary,p=state.project;
  if(state.exportController&&!['close-dialog','cancel-export'].includes(action))return;
  switch(action){
    case 'auto-key':autoKey=!autoKey;el('auto-key').classList.toggle('active',autoKey);el('auto-key').textContent=autoKey?'◆ Auto-key':'◇ Auto-key';return;
    case 'projects':return projectMenu(anchor);
    case 'add-marker':{
      pause();const marker={id:uid(),time:Math.round(state.time*30)/30,text:''};
      commit(()=>{(state.project.markers??=[]).push(marker);state.marker=marker.id;state.clip=undefined;state.key=undefined;state.inspector='Properties';});
      syncNotes();requestAnimationFrame(()=>document.getElementById('marker-text')?.focus());return;}
    case 'pick-marker':{const m=state.project.markers?.find(x=>x.id===anchor.dataset.id);if(!m)return;state.marker=m.id;state.clip=undefined;state.key=undefined;state.inspector='Properties';seek(m.time);renderInspector();renderTimeline();return;}
    case 'delete-marker':{const id=state.marker;if(!id)return;commit(()=>{state.project.markers=state.project.markers?.filter(x=>x.id!==id);state.marker=undefined;});syncNotes();return;}
    case 'reload-notes':await reloadNoteReplies();return;
    case 'new-project':
      dialog('New film','Create a named project in this browser.',`<form id="new-form" class="dialog-body">${field('Project name','<input id="new-name" value="Untitled Film" maxlength="100" required>')}<div class="dialog-actions"><button class="primary" type="submit">${icon('plus')} Create project</button></div></form>`);return;
    case 'saved-projects':return showProjects();
    case 'open-saved':{
      const p=(await all()).find(x=>(x as Project)?.id===id);if(p)openProject(validate(p));return;}
    case 'save-project':saveProject();return;
    case 'import-project':el<HTMLInputElement>('project-file').click();return;
    case 'mode':setMode(name as Mode);return;
    case 'undo':if(state.undo())finish({audio:true});return;
    case 'redo':if(state.redo())finish({audio:true});return;
    case 'create':return menu(anchor,[...['Prop block','Set block','Actor','Film Camera','Point Light'].map(label=>({label,icon:label.includes('Camera')?'camera':label.includes('Light')?'sun':'cube',action:'place-asset',name:label})),{label:'Import model or audio',icon:'upload',action:'import-asset'}]);
    case 'scene-menu':case 'inspector-menu':sceneMenu(anchor);return;
    case 'collapse':if(id){if(state.collapsed.has(id))state.collapsed.delete(id);else state.collapsed.add(id);renderTree();}return;
    case 'select':selectEntity(id,event.shiftKey||event.metaKey||event.ctrlKey);return;
    case 'visibility':case 'lock':{
      const object=p.entities.find(e=>e.id===id);if(!object)return;
      const property=action==='lock'?'locked':'hidden';commit(()=>object[property]=!object[property]);return;}
    case 'focus':if(e){if(frameMode())setMode('Build');stage.focus(e.id);}return;
    case 'transform':if(!frameMode()){showGizmo=true;state.transform=name as typeof state.transform;renderChrome();state.dirty=true;}return;
    case 'snap':state.snap=!state.snap;renderChrome();return;
    case 'guides':commit(()=>p.guides=!p.guides,{sync:false});return;
    case 'safe':commit(()=>p.safe=!p.safe,{sync:false});return;
    case 'framing':return menu(anchor,['9:16','16:9','1:1'].map(label=>({label,icon:'safe',action:'choose-framing',name:label,active:p.ratio===label})));
    case 'choose-framing':commit(()=>p.ratio=name as Project['ratio'],{sync:false});return;
    case 'quality':return menu(anchor,['Eco','Balanced','Cinematic'].map(label=>({label,icon:'bolt',action:'choose-quality',name:label,active:p.quality===label})));
    case 'choose-quality':commit(()=>p.quality=name as Project['quality'],{sync:false});return;
    case 'view':return menu(anchor,[
      {label:'Perspective',icon:'cube',action:'choose-view',name:'perspective',active:!frameMode()},
      {label:'Active shot camera',icon:'film',action:'choose-view',name:'film',active:frameMode()&&!state.camera},
      ...p.entities.filter(e=>e.kind==='camera').map(e=>({label:e.name,icon:'camera',action:'choose-view',name:'film',id:e.id,active:e.id===state.camera})),
      {label:'Explore set (WASD)',icon:'move',action:'explore'}]);
    case 'choose-view':
      if(explore)stopExplore();
      if(name==='perspective')setMode(state.activeMode==='Animate'?'Animate':'Build');
      else {manualView=true;state.camera=id;if(id)selectEntity(id);}
      renderChrome();updateTime();state.dirty=true;return;
    case 'explore':startExplore();return;
    case 'compact-inspector':el('workspace').classList.toggle('compact-inspect');return;
    case 'inspect-tab':state.inspector=name!;renderInspector();return;
    case 'asset-tab':state.tab=name!;renderAssets();return;
    case 'place-asset':if(name)place(name);return;
    case 'place-cast':if(id)placeCast(id);return;
    case 'place-prop':if(id)placeProp(id);return;
    case 'place-set':{const set=librarySets().find(x=>x.dir===id);if(set)void placeSet(set).catch(err=>message(err.message,true));return;}
    case 'place-import':if(id&&p.assets[id]){
      const asset=p.assets[id];
      if(asset.type==='model'){const e=make(asset.name,'model',id,objectPosition());commit(()=>{p.entities.push(e);state.setSelection(e.id);});}
      else commit(()=>appendClip('audio',{source:id,name:asset.name,volume:1},3),{audio:true});
    }return;
    case 'import-asset':
      if(anchor.closest('.library')&&state.tab==='Characters')return menu(anchor,[{label:'Import character preset',icon:'person',action:'import-character'},{label:'Import model or audio',icon:'upload',action:'raw-asset'}]);
      el<HTMLInputElement>('asset-file').click();return;
    case 'raw-asset':el<HTMLInputElement>('asset-file').click();return;
    case 'play':return play();
    case 'start':seek(0);renderInspector();return;
    case 'end':seek(p.duration);renderInspector();return;
    case 'previous':seek(Math.round(state.time*30)/30-1/30);renderInspector();return;
    case 'next':seek(Math.round(state.time*30)/30+1/30);renderInspector();return;
    case 'loop':state.loop=!state.loop;renderChrome();renderInspector();if(state.play)seek(state.time,false);return;
    case 'time-snap':state.snappingTime=!state.snappingTime;renderChrome();return;
    case 'zoom-in':case 'zoom-out':state.zoom=clamp(state.zoom+(action==='zoom-in'?.5:-.5),1,8);renderTimeline();return;
    case 'add-track':return trackMenu(anchor);
    case 'add-key':case 'add-visible':
      if(!e||locked(e)){message('Select an unlocked scene object first.');return;}
      commit(()=>{const key=putKey(e,action==='add-visible'?{visible:!e.hidden}:undefined);state.key=key.id;state.clip=undefined;state.inspector='Properties';});return;
    case 'add-shot':
      if(e?.kind!=='camera'){message('Select a film camera first.');return;}
      commit(()=>appendClip('shot',{name:e.name,entity:e.id},3));return;
    case 'edit-clip-camera':if(state.currentClip?.entity)selectEntity(state.currentClip.entity);return;
    case 'add-action':case 'add-face':{
      if(!e||e.kind!=='actor'){message(action==='add-face'?'Select a character to add an expression.':'Select a character first.');return;}
      const actionValue=app.querySelector<HTMLSelectElement>('[data-field="actionChoice"]')?.value as Action||'Walk';
      const faceValue=app.querySelector<HTMLSelectElement>('[data-field="faceChoice"]')?.value as Face||'Surprised';
      if(action==='add-action')commit(()=>appendClip('action',{name:actionValue,action:actionValue,entity:e.id,loop:['Idle','Walk','Run'].includes(actionValue),speed:1,blend:.12}));
      else commit(()=>appendClip('face',{name:faceValue,face:faceValue,entity:e.id}));
      return;}
    case 'add-caption':commit(()=>appendClip('caption',{name:'Caption',text:'New caption'}));return;
    case 'add-lighting':commit(()=>appendClip('lighting',{name:p.lighting,light:p.lighting},3));return;
    case 'import-character':el<HTMLInputElement>('character-file').click();return;
    case 'save-character':
      if(e?.character){
        const configuration=copy(e.character);
        presets={...presets,[e.name]:configuration};
        try{localStorage.setItem('studio-character-presets-v1',JSON.stringify(presets));}catch{}
        download(new Blob([JSON.stringify({name:e.name,character:configuration},null,2)],{type:'application/json'}),filename(e.name)+'.character.json');
        state.tab='Characters';renderAssets();message('Character preset saved and downloaded.');
      }return;
    case 'duplicate':if(state.selection.length)commit(()=>state.duplicate());return;
    case 'delete':if(state.currentMarker)return act('delete-marker',anchor,event);if(state.selection.length||state.currentClip||state.currentKey)commit(()=>state.remove(),{audio:true});return;
    case 'group':return groupSelection();
    case 'ungroup':return ungroupSelection();
    case 'help':showHelp();return;
    case 'export':showExport();return;
    case 'cancel-export':case 'close-dialog':
      if(state.exportController)state.exportController.abort();else closeDialog();
  }
}
function locked(e:Entity){
  let current:Entity|undefined=e;
  while(current){if(current.locked)return true;current=state.project.entities.find(e=>e.id===current?.parent);}
  return false;
}
function trackPointer(event:PointerEvent){
  if(event.button!==0)return;
  const target=event.target as HTMLElement,clipButton=target.closest<HTMLElement>('[data-clip]'),keyButton=target.closest<HTMLElement>('[data-key]'),body=el('time-body');
  if(!body)return;
  const pin=target.closest<HTMLElement>('[data-marker]');
  if(pin){
    const m=state.project.markers?.find(x=>x.id===pin.dataset.marker);if(!m)return;
    event.preventDefault();pause();state.marker=m.id;state.clip=undefined;state.key=undefined;state.inspector='Properties';
    const origin=event.clientX,w=body.getBoundingClientRect().width,start=m.time;let moved=false,next=start;
    const move=(e:PointerEvent)=>{if(!moved&&Math.abs(e.clientX-origin)<4)return;moved=true;next=clamp(Math.round((start+(e.clientX-origin)/w*state.project.duration)*30)/30,0,state.project.duration);pin.style.left=`${next/state.project.duration*100}%`;};
    const up=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);
      if(moved){commit(()=>{m.time=next;});syncNotes();}seek(m.time);renderInspector();renderTimeline();
      if(!moved)requestAnimationFrame(()=>document.getElementById('marker-text')?.focus());};
    window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);return;
  }
  if(keyButton){
    const key=state.project.keys.find(k=>k.id===keyButton.dataset.key);if(!key)return;
    event.preventDefault();state.clip=undefined;state.key=key.id;state.selection=[key.entity];state.inspector='Properties';
    stage.selection(state.selection);seek(key.time);renderTree();renderInspector();renderTimeline();return;
  }
  if(clipButton){
    const clip=state.project.clips.find(c=>c.id===clipButton.dataset.clip);if(!clip)return;
    event.preventDefault();pause();
    const trim=target.dataset.trim,origin=event.clientX,w=body.getBoundingClientRect().width,start=clip.start,end=clip.end,duration=state.project.duration;
    let moved=false,nextStart=start,nextEnd=end;
    const snapped=(t:number)=>state.snappingTime?Math.round(t*30)/30:t;
    const move=(event:PointerEvent)=>{
      if(!moved&&Math.abs(event.clientX-origin)<4)return;
      moved=true;const offset=(event.clientX-origin)/w*duration;
      if(trim==='start')nextStart=clamp(snapped(start+offset),0,end-1/30);
      else if(trim==='end')nextEnd=clamp(snapped(end+offset),start+1/30,duration);
      else {nextStart=clamp(snapped(start+offset),0,duration-end+start);nextEnd=nextStart+end-start;}
      clipButton.style.left=`${nextStart/duration*100}%`;clipButton.style.width=`${(nextEnd-nextStart)/duration*100}%`;
      clipButton.classList.add('dragging');
    };
    const up=()=>{
      window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);
      state.clip=clip.id;state.key=undefined;state.inspector='Properties';
      if(moved){
        commit(()=>{
          if(trim==='start'&&clip.track==='audio')clip.offset=Math.max(0,(clip.offset||0)+nextStart-start);
          clip.start=nextStart;clip.end=nextEnd;
        },{audio:clip.track==='audio'});
      }else {seek(clip.start);renderInspector();renderTimeline();}
    };
    window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);return;
  }
  if(!target.closest('[data-scrub]'))return;
  event.preventDefault();
  const scrub=(e:PointerEvent)=>{const r=el('time-body').getBoundingClientRect();seek((e.clientX-r.left)/r.width*state.project.duration);};
  const release=()=>{renderInspector();window.removeEventListener('pointermove',scrub);window.removeEventListener('pointerup',release);window.removeEventListener('pointercancel',release);};
  scrub(event);window.addEventListener('pointermove',scrub);window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
}
el('timeline').addEventListener('pointerdown',trackPointer);
el('timeline').addEventListener('click',(event)=>{
  const target=event.target as HTMLElement;
  if(event.detail!==0)return;
  const clip=state.project.clips.find(c=>c.id===target.closest<HTMLElement>('[data-clip]')?.dataset.clip);
  const key=state.project.keys.find(k=>k.id===target.closest<HTMLElement>('[data-key]')?.dataset.key);
  if(clip){state.clip=clip.id;state.key=undefined;state.inspector='Properties';seek(clip.start);renderInspector();renderTimeline();}
  if(key){selectEntity(key.entity);state.key=key.id;seek(key.time);renderInspector();renderTimeline();}
});
document.addEventListener('click',event=>{
  const target=event.target as HTMLElement,control=target.closest<HTMLElement>('[data-act]');
  if(!control){if(!target.closest('#menu'))el('menu').hidden=true;return;}
  const action=control.dataset.act!;
  const isMenu=['projects','create','scene-menu','inspector-menu','view','quality','framing','add-track'].includes(action);
  if(!isMenu&&!(action==='import-asset'&&control.closest('.library')&&state.tab==='Characters'))el('menu').hidden=true;
  void act(action,control,event).catch(err=>message(err.message,true));
});
el('assets').addEventListener('input',event=>{const target=event.target as HTMLInputElement;if(!target.matches('[data-library-search]'))return;const caret=target.selectionStart;state.libraryQuery=target.value;renderAssets();const next=el('assets').querySelector<HTMLInputElement>('[data-library-search]');next?.focus();if(caret!==null)next?.setSelectionRange(caret,caret);});
el('search').addEventListener('input',event=>{state.search=(event.target as HTMLInputElement).value;renderTree();});
el('zoom').addEventListener('input',event=>{state.zoom=Number((event.target as HTMLInputElement).value);renderTimeline();});
const n0=(value:unknown)=>typeof value==='number'&&Number.isFinite(value)?value:0;
// Edit notes are mirrored to the repo by the dev server (vite.config.ts) so an agent can read and action them.
let notesTimer=0;
function noteContext(t:number){
  const ev=stage.evaluation,shot=ev.shot(t),p=state.project;
  const shots=p.clips.filter(c=>c.track==='shot').sort((a,b)=>a.start-b.start);
  const visible=p.entities.filter(e=>e.kind==='actor'&&ev.at(e,t).visible).map(e=>e.name);
  return {shot:shot?{number:shots.indexOf(shot)+1,name:shot.name,start:shot.start,end:shot.end}:null,caption:ev.caption(t)||null,actorsInScene:visible};
}
function syncNotes(now=false){
  clearTimeout(notesTimer);
  notesTimer=window.setTimeout(async()=>{
    const p=state.project,notes=[...(p.markers||[])].sort((a,b)=>a.time-b.time);
    const body={projectId:p.id,projectName:p.name,duration:p.duration,updated:new Date().toISOString(),
      notes:notes.map(m=>({id:m.id,time:m.time,frame:Math.round(m.time*30),timecode:timecode(m.time),text:m.text,done:!!m.done,reply:m.reply||null,...noteContext(m.time)}))};
    try{
      const r=await fetch('/__edit-notes',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
      const info=r.ok?await r.json() as {path:string}:undefined;
      const hint=document.getElementById('notes-sync');if(hint&&info)hint.innerHTML=`Saved for Claude in <code>${escape(info.path)}</code>. Ask Claude to “process my edit notes”.`;
    }catch{const hint=document.getElementById('notes-sync');if(hint)hint.textContent='Notes are saved in this browser project; the file sync needs the dev server (npm run dev).';}
  },now?0:500);
}
async function reloadNoteReplies(){
  const p=state.project;if(!p.markers?.length)return;
  try{
    const r=await fetch('/__edit-notes?id='+encodeURIComponent(p.id));if(!r.ok)return;
    const file=await r.json() as {notes?:{id:string;done?:boolean;reply?:string|null}[]};
    let changed=false;
    for(const n of file.notes||[]){const m=p.markers.find(x=>x.id===n.id);if(!m)continue;
      const reply=typeof n.reply==='string'&&n.reply.length<=4000?n.reply:undefined;
      if(m.reply!==reply||(!!m.done)!==(!!n.done)){m.reply=reply;m.done=n.done?true:undefined;changed=true;}}
    if(changed){renderInspector();renderTimeline();state.saveSoon();message('Loaded Claude’s replies to your notes.');}
  }catch{}
}
function fieldChange(target:HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement){
  let key=target.dataset.field;
  if(!key)return;
  const e=state.primary,p=state.project,k=state.currentKey,c=state.currentClip;
  const value=target.type==='number'?(target as HTMLInputElement).valueAsNumber:target.type==='checkbox'?(target as HTMLInputElement).checked:target.value;
  if(typeof value==='number'&&!Number.isFinite(value)){renderInspector();return;}
  if(key.startsWith('export.')){
    if(key==='export.resolution'){const [w,h]=dimensions(p,Number(value));el('export-spec').textContent=`${w} × ${h} · 30 FPS · ${p.ratio}`;}
    return;
  }
  const mk=state.currentMarker;
  if(key==='marker.time'&&mk){commit(()=>{mk.time=clamp(Math.round(n0(value)*30)/30,0,p.duration);});seek(mk.time);syncNotes();return;}
  if(key==='marker.done'&&mk){commit(()=>{mk.done=Boolean(value)||undefined;});syncNotes();return;}
  const [scope,property,axis]=key.split('.');
  const n=typeof value==='number'?clamp(value,Number((target as HTMLInputElement).min||-10000),Number((target as HTMLInputElement).max||10000)):0;
  const object=scope==='entity'?e:scope==='project'?p:scope==='character'?e?.character:scope==='clip'?c:scope==='key'?k:undefined;
  if(scope==='clip'&&c&&['start','end'].includes(property)){
    commit(()=>{
      const time=Math.round(n*30)/30;
      if(property==='start'){const from=clamp(time,0,c.end-1/30);if(c.track==='audio')c.offset=Math.max(0,(c.offset||0)+from-c.start);c.start=from;}
      else c.end=clamp(time,c.start+1/30,p.duration);
    },{audio:c.track==='audio'});return;
  }
  if(key==='loop'||key==='loopStart'||key==='loopEnd'){
    if(key==='loop')state.loop=Boolean(value);
    else if(key==='loopStart')state.loopStart=clamp(Math.round(n*30)/30,0,state.loopEnd-1/30);
    else state.loopEnd=clamp(Math.round(n*30)/30,state.loopStart+1/30,p.duration);
    renderChrome();renderInspector();if(state.play)seek(state.time,false);return;
  }
  if(key==='project.duration'){
    commit(()=>{
      p.duration=clamp(Math.round(n*30)/30,1/30,600);
      p.clips=p.clips.filter(c=>c.start<p.duration).map(c=>({...c,end:Math.min(c.end,p.duration)}));
      p.keys=p.keys.filter(k=>k.time<=p.duration);
      state.loopEnd=Math.min(p.duration,state.loopEnd);state.loopStart=Math.min(state.loopStart,state.loopEnd-1/30);
    },{audio:true});return;
  }
  if((scope==='entity'||scope==='character'||scope==='pose')&&e&&locked(e)){message('Unlock the object before editing its properties.');renderInspector();return;}
  if(key==='character.preset'){
    return;
  }
  if(key==='entity.outfit'&&e){
    const outfit=String(value||'');const donor=castId(outfit),loose=outfitById(outfit);
    if(outfit&&!(donor&&member(donor))&&!loose){message('Pick an outfit from the cast wardrobe.');renderInspector();return;}
    commit(()=>{if(!outfit){delete e.outfit;return;}p.assets[outfit]??=loose?outfitModel(loose):castModel(donor!);e.outfit=outfit;});return;
  }
  if(scope==='hair'&&e){
    commit(()=>{
      const hair={...e.hair};
      if(property==='hidden')hair.hidden=Boolean(value)||undefined;
      else if(property==='cut')hair.cut=Boolean(value)||undefined;
      else if(property==='tint')hair.color=value?(hair.color||'#c9c9c9'):undefined;
      else if(property==='color'&&typeof value==='string')hair.color=value;
      if(hair.color===undefined)delete hair.color;if(!hair.hidden)delete hair.hidden;if(!hair.cut)delete hair.cut;
      if(Object.keys(hair).length)e.hair=hair;else delete e.hair;
    });return;
  }
  if(key==='entity.attach'&&e){
    commit(()=>{
      if(value){e.attach=String(value);e.p=v();e.r=v();}
      else {
        const node=stage.parts.get(e.id)?.node;
        if(node){e.p=node.position.toArray() as V;e.r=v(node.rotation.x,node.rotation.y,node.rotation.z);}
        delete e.attach;
      }
    });return;
  }
  if(key==='entity.focus'&&e&&e.kind==='camera'&&(state.activeMode==='Animate'||p.keys.some(k=>k.entity===e.id&&k.focus!==undefined))){
    if(!autoKey){message('Enable Auto-key or select an explicit focus keyframe.');renderInspector();return;}
    commit(()=>putKey(e,{focus:n}));return;
  }
  if(!autoKey&&e&&((scope==='pose'&&p.keys.some(k=>k.entity===e.id&&k.pose))||(scope==='entity'&&p.keys.some(k=>k.entity===e.id&&k[property as 'p'])))){message('Enable Auto-key or select an explicit keyframe to edit this animated channel.');renderInspector();return;}
  if(scope==='effect'&&e){commit(()=>{e.effect={start:e.effect?.start??0,duration:e.effect?.duration??.35,[property]:n};});return;}
  if(scope==='pose'&&e){
    commit(()=>{
      const joint=property as keyof NonNullable<Entity['pose']>;
      const actual=stage.evaluation.at(e,state.time).pose;
      const v=copy(actual[joint]||[0,0,0]);v[Number(axis)]=n*Math.PI/180;
      if(autoKey&&(state.activeMode==='Animate'||p.keys.some(k=>k.entity===e.id&&k.pose)))putKey(e,{pose:{...actual,[joint]:v}});
      else e.pose={...e.pose,[joint]:v};
    });return;
  }
  if(object){
    const properties=object as Record<string,unknown>;
    commit(()=>{
      if(axis!==undefined){
        const channel=property as 'p'|'r'|'s'|'target';
        const animated=autoKey&&scope==='entity'&&e&&(state.activeMode==='Animate'||p.keys.some(k=>k.entity===e.id&&k[channel]));
        const values=copy((animated?stage.evaluation.at(e,state.time)[channel]:properties[property]||e?.[channel]||[0,0,0]) as V);
        values[Number(axis)]=channel==='r'?n*Math.PI/180:channel==='s'?Math.max(.001,n):n;
        if(animated)putKey(e,{[channel]:values});
        else properties[property]=values;
      }else if(['look','attach','entity','split'].includes(property)&&value==='')delete properties[property];
      else if(property==='name'&&typeof value==='string')properties[property]=value.trim()||'Untitled';
      else if(key==='key.time'){properties[property]=Math.round(n*30)/30;seek(Number(properties[property]));}
      else properties[property]=typeof value==='number'?n:value;
    },{audio:scope==='clip'&&c?.track==='audio'});
  }
}
document.addEventListener('change',event=>fieldChange(event.target as HTMLInputElement));
let noteTyping=false;
document.addEventListener('focusin',event=>{if((event.target as HTMLElement).id==='marker-text'){state.record();noteTyping=true;}});
document.addEventListener('input',event=>{
  const t=event.target as HTMLTextAreaElement;if(t.id!=='marker-text')return;
  const m=state.currentMarker;if(!m)return;m.text=t.value.slice(0,4000);
  const pin=document.querySelector<HTMLElement>(`[data-marker="${m.id}"] span`);if(pin)pin.textContent=m.text||'New note';
  const row=document.querySelector<HTMLElement>(`[data-act="pick-marker"][data-id="${m.id}"] span`);if(row)row.textContent=m.text||'(empty)';
  state.saveSoon();syncNotes();
});
document.addEventListener('focusout',event=>{if((event.target as HTMLElement).id==='marker-text'&&noteTyping){noteTyping=false;renderTimeline();}});
document.addEventListener('focusout',event=>{
  const field=event.target;
  if(!(field instanceof HTMLInputElement||field instanceof HTMLTextAreaElement)||!field.isConnected||
    !field.dataset.field||field.dataset.field.startsWith('export.')||field.type==='checkbox'||field.type==='color')return;
  if(field.value!==field.defaultValue)fieldChange(field);
});
document.addEventListener('keydown',event=>{
  const field=event.target;
  if(event.key==='Enter'&&field instanceof HTMLInputElement&&field.closest('#inspect')&&field.dataset.field){
    event.preventDefault();field.blur();
  }
});

document.addEventListener('submit',event=>{
  const form=event.target as HTMLFormElement;
  event.preventDefault();
  if(form.id==='new-form'){
    const p=empty(el<HTMLInputElement>('new-name').value.trim()||'Untitled Film');
    openProject(p);
  }
  if(form.id==='export-form'&&!state.exportController)void exportUI();
});
el<HTMLDialogElement>('dialog').addEventListener('cancel',event=>{
  if(state.exportController){event.preventDefault();state.exportController.abort();}
});
function fileEvent(id:string,callback:(file:File)=>Promise<void>){
  el<HTMLInputElement>(id).addEventListener('change',event=>{
    const input=event.target as HTMLInputElement,file=input.files?.[0];input.value='';
    if(file)void callback(file).catch(err=>message(err.message,true));
  });
}
fileEvent('project-file',async file=>{
  if(file.size>120_000_000)throw new Error('This project exceeds the 120 MB import limit.');
  const project=validate(JSON.parse(await file.text()));
  project.id=uid();
  openProject(project);
  message('Project opened as a local copy.');
});
fileEvent('character-file',async file=>{
  if(file.size>10_000)throw new Error('Choose a BlockFilm character preset JSON file.');
  const spec=JSON.parse(await file.text()) as {name:unknown;character:Character};
  if(typeof spec.name!=='string'||!spec.name.trim()||spec.name.length>100||['__proto__','prototype','constructor'].includes(spec.name))throw new Error('The preset needs a valid character name.');
  const probe=empty();probe.entities.push(make(spec.name,'actor','Actor',v(),{character:spec.character}));validate(probe);
  if(!spec.character)throw new Error('This file has no character configuration.');
  presets={...presets,[spec.name]:copy(spec.character)};
  try{localStorage.setItem('studio-character-presets-v1',JSON.stringify(presets));}catch{}
  state.tab='Characters';renderAssets();message('Character preset imported.');
});
fileEvent('asset-file',async file=>{
  if(file.size>23_000_000)throw new Error('This asset exceeds 23 MB. Compress or split it and import again.');
  const type=/\.(glb|gltf)$/i.test(file.name)?'model':'audio';
  const id=uid(),data=await readData(file),name=file.name.replace(/\.[^.]+$/,'').slice(0,120);
  const asset={type,name,data} as Project['assets'][string];
  const preflight=type==='model'?acquireModel(asset):undefined;
  try{await preflight?.result;}catch(error){preflight?.release();throw error;}
  if(type==='audio'){
    const test=copy(state.project);test.assets[id]=asset;test.clips=[{id:uid(),track:'audio',source:id,name,start:0,end:1}];
    await sound.load(test,true);
  }
  commit(()=>{
    state.project.assets[id]=asset;
    state.tab='Imports';
    if(type==='model'){const entity=make(name,'model',id,objectPosition());state.project.entities.push(entity);state.setSelection(entity.id);}
    else appendClip('audio',{name,source:id,volume:1},3);
  },{audio:type==='audio'});
  preflight?.release();
  message(`${name} imported into the project.`);
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'){el('menu').hidden=true;if(explore)stopExplore();return;}
  if(state.exportController||el<HTMLDialogElement>('dialog').open||(/^(INPUT|TEXTAREA|SELECT)$/.test((event.target as HTMLElement).tagName)||(event.key===' '&&(event.target as HTMLElement).tagName==='BUTTON')))return;
  const key=event.key.toLowerCase();
  if(explore&&'wasd'.includes(key)&&key.length===1){event.preventDefault();keysDown.add(key);return;}
  const mod=event.ctrlKey||event.metaKey;
  let action:string|undefined;
  if(mod&&key==='z')action=event.shiftKey?'redo':'undo';
  else if(mod&&key==='y')action='redo';
  else if(mod&&key==='d')action='duplicate';
  else if(!mod)action=({m:'add-marker',f:'focus',k:'add-key',' ':'play',arrowleft:'previous',arrowright:'next',home:'start',end:'end',delete:'delete',backspace:'delete'} as Record<string,string>)[key];
  if(action){event.preventDefault();void act(action,app,new MouseEvent('click'));return;}
  if(!mod&&!frameMode()&&['w','e','r'].includes(key)){
    showGizmo=true;state.transform=key==='w'?'translate':key==='e'?'rotate':'scale';renderChrome();state.dirty=true;
  }
});
document.addEventListener('keyup',event=>keysDown.delete(event.key.toLowerCase()));
window.addEventListener('blur',()=>keysDown.clear());
function resize(which:string,position:number){
  const workspace=el('workspace'),r=workspace.getBoundingClientRect();
  if(which==='left')workspace.style.setProperty('--left',`${clamp(position-r.left,168,Math.min(390,r.width*.34))}px`);
  if(which==='right')workspace.style.setProperty('--right',`${clamp(r.right-position,225,Math.min(440,r.width*.38))}px`);
  if(which==='bottom')workspace.style.setProperty('--bottom',`${clamp(r.bottom-position,165,r.height*.6)}px`);
}
for(const splitter of app.querySelectorAll<HTMLElement>('[data-resize]')){
  const axis=splitter.dataset.resize!;
  splitter.addEventListener('pointerdown',event=>{
    splitter.setPointerCapture(event.pointerId);
    const move=(event:PointerEvent)=>resize(axis,axis==='bottom'?event.clientY:event.clientX);
    const release=()=>{splitter.removeEventListener('pointermove',move);splitter.removeEventListener('lostpointercapture',release);};
    splitter.addEventListener('pointermove',move);splitter.addEventListener('lostpointercapture',release);
  });
  splitter.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
    event.preventDefault();const r=splitter.getBoundingClientRect();
    const offset=['ArrowLeft','ArrowUp'].includes(event.key)?-14:14;
    resize(axis,(axis==='bottom'?r.top:r.left)+offset);
  });
}
stage.sync(state.project);
void stage.ready().catch(error=>message(error.message,true));
paintUI();void reloadNoteReplies();
void sound.load(state.project).then(renderTimeline);
state.saveSoon();
requestAnimationFrame(loop);

(window as any).blockfilm={project:()=>copy(state.project),world:(id:string)=>stage.parts.get(id)?.node.getWorldPosition(new T.Vector3()).toArray(),bounds:(id:string)=>{const n=stage.parts.get(id)?.node;if(!n)return null;const b=new T.Box3().setFromObject(n);return [b.min.toArray(),b.max.toArray()];},seek:(t:number)=>seek(t),select:(id:string)=>selectEntity(id),ready:()=>stage.ready(),snapshot:(t:number)=>{stage.evaluate(t,false);return [...stage.parts].filter(([id])=>state.project.entities.find(e=>e.id===id)?.kind==='actor').map(([id,part])=>({id,p:part.node.position.toArray(),r:part.node.rotation.toArray()}));}};
