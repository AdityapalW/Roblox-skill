import { icon } from './icons';
import { cast,castAsset,castId,member } from './cast';
import { matches,outfits as wardrobeOutfits,outfitAsset,props as libraryProps,sets as librarySets } from './library';
import type { Editor } from './editor';
import type { Sound } from './audio';
import { accessories,actions,bodyStyles,cameraMoves,faces,grades,hairShapes,joints,lightingPresets,outfits,personalities,timecode,type Clip,type Entity,type V } from './project';
export const notesPath=(id:string)=>/^[a-z0-9-]{1,80}$/.test(id)?`productions/${id}/edit-notes.json`:`edit-notes/${id}.json`;
export const escape=(value:unknown)=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export const fmt=(value:number)=>Number(value.toFixed(3));
export const options=(items:readonly string[],value:unknown)=>items.map(item=>`<option ${item===value?'selected':''}>${escape(item)}</option>`).join('');
export const button=(label:string,symbol:string,act:string,classes='',extra='')=>`<button type="button" class="${classes}" data-act="${act}" ${extra}>${icon(symbol)}<span>${escape(label)}</span></button>`;
export const mini=(label:string,symbol:string,act:string,classes='',extra='')=>`<button type="button" class="icon-btn ${classes}" data-act="${act}" title="${escape(label)}" aria-label="${escape(label)}" ${extra}>${icon(symbol)}</button>`;
export const typeIcon=(e:Entity)=>({set:'cube',prop:'cube',actor:'person',camera:'camera',light:'sun',group:'folder',model:'cube'})[e.kind];
const colorType=(e:Entity)=>e.kind==='actor'?'cyan':e.kind==='camera'?'amber':e.kind==='light'?'amber':'';
export const field=(label:string,input:string)=>`<label class="field"><span>${escape(label)}</span>${input}</label>`;
export const input=(key:string,value:unknown,type='text',attrs='')=>`<input data-field="${key}" type="${type}" value="${escape(value)}" ${attrs}>`;
export const numeric=(key:string,value:number,min=-10000,max=10000,step=.01)=>input(key,fmt(value),'number',`min="${min}" max="${max}" step="${step}"`);
export const select=(key:string,items:readonly string[],value:unknown)=>`<select data-field="${key}">${options(items,value)}</select>`;
export const choose=(key:string,items:Entity[],value?:string,label='None')=>`<select data-field="${key}"><option value="">${label}</option>${items.map(e=>`<option value="${e.id}" ${value===e.id?'selected':''}>${escape(e.name)}</option>`).join('')}</select>`;
export const check=(key:string,label:string,yes:boolean)=>`<label class="check"><input type="checkbox" data-field="${key}" ${yes?'checked':''}>${escape(label)}</label>`;
function vec(title:string,key:string,value:V,deg=false,disabled=false){
  return `<div class="vector"><div class="label">${title}</div><div class="axes">${value.map((n,i)=>`<label class="axis axis-${i}"><span>${'XYZ'[i]}</span>${input(`${key}.${i}`,fmt(deg?n*180/Math.PI:n),'number',`step="${deg?1:.05}" aria-label="${title} ${'XYZ'[i]}" ${disabled?'disabled':''}`)}</label>`).join('')}</div></div>`;
}
const section=(title:string,body:string,symbol='',open=true)=>`<details class="property-section" data-section="${escape(title)}" ${open?'open':''}><summary>${symbol?icon(symbol,14):''}<span>${escape(title)}</span>${icon('down',13)}</summary><div class="property-fields">${body}</div></details>`;
export function tree(editor:Editor){
  const entities=editor.project.entities;
  const q=editor.search.trim().toLowerCase();
  const matches=(e:Entity):boolean=>!q||e.name.toLowerCase().includes(q)||entities.some(c=>c.parent===e.id&&matches(c));
  const row=(e:Entity,depth:number,children:Entity[]=[]):string=>{
    const closed=!q&&editor.collapsed.has(e.id);
    return `<div class="tree-row ${editor.selection.includes(e.id)?'selected':''} ${e.hidden?'hidden-entity':''}" style="--depth:${depth}"><button type="button" class="tree-expander" data-act="collapse" data-id="${e.id}" aria-label="Toggle ${escape(e.name)}" ${children.length?'':'style="visibility:hidden" tabindex="-1"'}>${icon(closed?'right':'down',13)}</button><button type="button" class="tree-label" data-act="select" data-id="${e.id}" title="${escape(e.name)}"><span class="${colorType(e)}">${icon(typeIcon(e),15)}</span><span>${escape(e.name)}</span></button>${mini(e.hidden?'Show object':'Hide object',e.hidden?'eyeOff':'eye','visibility',e.hidden?'attention':'',`data-id="${e.id}"`)}${mini(e.locked?'Unlock object':'Lock object',e.locked?'lock':'unlock','lock',e.locked?'attention':'',`data-id="${e.id}"`)}</div>${closed?'':children.map(n=>row(n,depth+1,entities.filter(c=>c.parent===n.id&&matches(c)))).join('')}`;
  };
  const group=(name:string,id:string,symbol:string,children:Entity[])=>children.length?`<div class="tree-group"><button data-act="collapse" data-id="${id}">${icon(editor.collapsed.has(id)&&!q?'right':'down',12)}${icon(symbol,14)}<span>${name}</span><small>${children.length}</small></button>${editor.collapsed.has(id)&&!q?'':children.map(e=>row(e,1,entities.filter(c=>c.parent===e.id&&matches(c)))).join('')}</div>`:'';
  const roots=entities.filter(e=>!e.parent&&matches(e));
  return group('Film Sets','sets','layers',roots.filter(e=>e.asset==='set-root'))+
    group('Actors','actors','person',roots.filter(e=>e.kind==='actor'))+
    group('Cameras','cameras','camera',roots.filter(e=>e.kind==='camera'))+
    group('Props & Lighting','props','cube',roots.filter(e=>e.asset!=='set-root'&&!['actor','camera'].includes(e.kind)))||
    `<div class="empty">${q?'No matching objects.':'Add a set or a prop from the asset library.'}</div>`;
}
export function inspect(editor:Editor,preview?:Partial<Pick<Entity,'p'|'r'|'s'|'target'|'pose'|'focus'>>){
  const original=editor.primary;
  const e=original?{...original,...preview}:undefined,k=editor.currentKey,c=editor.currentClip,p=editor.project;
  const locked=!!e&&((entity:Entity)=>{let current:Entity|undefined=entity;while(current){if(current.locked)return true;current=p.entities.find(n=>n.id===current?.parent);}return false;})(e);
  const entityHeader=(title:string,subtitle:string,symbol:string)=>`<div class="entity-head"><div class="entity-tile">${icon(symbol,22)}</div><div><strong>${escape(title)}</strong><small>${escape(subtitle)}</small></div>${mini('More actions','more','inspector-menu')}</div>`;
  const m=editor.currentMarker;
  if(m&&editor.inspector!=='Project'){
    const all=[...(p.markers||[])].sort((a,b)=>a.time-b.time);
    return entityHeader('Note at '+timecode(m.time),m.done?'Done':'Open · for Claude to action','info')+
      section('Edit note',`<label class="field note-field"><span>What should change here?</span><textarea id="marker-text" rows="6" maxlength="4000" placeholder="e.g. push the camera in faster; hold this shot longer">${escape(m.text)}</textarea></label>`+
        field('Time (s)',numeric('marker.time',m.time,0,p.duration,1/30))+check('marker.done','Done',!!m.done)+
        (m.reply?`<div class="note-reply"><b>Claude:</b> ${escape(m.reply)}</div>`:''),'info')+
      section(`All notes (${all.length})`,`<div class="note-list">${all.map(n=>`<button type="button" data-act="pick-marker" data-id="${n.id}" class="${n.id===m.id?'on':''} ${n.done?'done':''}"><small>${timecode(n.time)}</small><span>${escape(n.text||'(empty)')}</span></button>`).join('')}</div>`+
        `<p class="note-hint" id="notes-sync">Saved for Claude in <code>${escape(notesPath(p.id))}</code>. Ask Claude to “process my edit notes”.</p>`+button('Reload Claude replies','download','reload-notes','secondary'),'tracks')+
      `<div class="inspector-actions">${button('Delete note','trash','delete-marker','secondary')}</div>`;
  }
  if(editor.inspector==='Project')return entityHeader(p.name,'Project settings','film')+
    section('Production',field('Name',input('project.name',p.name,'text','maxlength="100"'))+field('Duration (s)',numeric('project.duration',p.duration,1/30,600,1/30))+field('Framing',select('project.ratio',['9:16','16:9','1:1'],p.ratio))+field('Preview quality',select('project.quality',['Eco','Balanced','Cinematic'],p.quality)), 'film')+
    section('Scene',field('Lighting',select('project.lighting',lightingPresets,p.lighting))+field('Color grade',select('project.grade',grades,p.grade||'Film'))+field('Caption height (0 top – 1 bottom)',numeric('project.captionY',p.captionY??.67,.05,.95,.01))+check('project.guides','Rule of thirds',p.guides)+check('project.safe','Platform and caption safe areas',p.safe)+field('Safe margin %',numeric('project.safeMargin',p.safeMargin,0,45,1)),'sun')+
    section('Playback range',check('loop','Loop playback range',editor.loop)+field('In (s)',numeric('loopStart',editor.loopStart,0,p.duration,1/30))+field('Out (s)',numeric('loopEnd',editor.loopEnd,0,p.duration,1/30)),'loop');
  if(c){
    const cam=p.entities.find(e=>e.id===c.entity);
    const tabs:Record<Clip['track'],[string,string]>={shot:['Shot clip','camera'],action:['Actor action','person'],face:['Expression','person'],audio:['Audio clip','wave'],caption:['Caption','captions'],lighting:['Lighting cue','sun']};
    let fields='';
    if(c.track==='shot')fields=field('Camera',choose('clip.entity',p.entities.filter(e=>e.kind==='camera'),c.entity,'Select camera'))+field('Split screen (bottom half)',`<select data-field="clip.split"><option value="">Off</option><option value="black" ${c.split==='black'?'selected':''}>Black (nobody there)</option>${p.entities.filter(e=>e.kind==='camera'&&e.id!==c.entity).map(e=>`<option value="${e.id}" ${c.split===e.id?'selected':''}>${escape(e.name)}</option>`).join('')}</select>`)+field('Blend (s)',numeric('clip.transition',c.transition||0,0,4))+ (cam?button('Edit film camera','camera','edit-clip-camera','secondary'):'');
    if(c.track==='action')fields=field('Action',select('clip.action',actions,c.action))+field('Speed',numeric('clip.speed',c.speed??1,.05,8))+field(c.action==='Dance'?'Beat phase (cycles)':'Offset (s)',numeric('clip.offset',c.offset||0,0,600))+field('Blend (s)',numeric('clip.blend',c.blend||0,0,10))+check('clip.loop','Loop action',!!c.loop);
    if(c.track==='face')fields=field('Expression',select('clip.face',faces,c.face));
    if(c.track==='audio')fields=field('Volume',numeric('clip.volume',c.volume??1,0,2))+field('Fade in (s)',numeric('clip.fadeIn',c.fadeIn||0,0,600))+field('Fade out (s)',numeric('clip.fadeOut',c.fadeOut||0,0,600))+field('Offset (s)',numeric('clip.offset',c.offset||0,0,600))+check('clip.mute','Mute clip',!!c.mute)+`<p class="hint">Name a voice clip “Dialogue” to drive the first actor’s mouth from audio amplitude.</p>`;
    if(c.track==='caption')fields=field('Text',`<textarea data-field="clip.text" rows="3" maxlength="1000">${escape(c.text)}</textarea>`);
    if(c.track==='lighting')fields=field('Light',select('clip.light',lightingPresets,c.light));
    return entityHeader(c.name,...tabs[c.track])+section('Clip timing',field('Name',input('clip.name',c.name,'text','maxlength="100"'))+field('Start (s)',numeric('clip.start',c.start,0,p.duration,1/30))+field('End (s)',numeric('clip.end',c.end,0,p.duration,1/30)),'tracks')+
      section(tabs[c.track][0],fields,tabs[c.track][1])+ `<div class="inspector-actions">${button('Delete clip','trash','delete','secondary')}</div>`;
  }
  if(k){
    const owner=p.entities.find(e=>e.id===k.entity);
    return entityHeader(owner?.name||'Object','Keyframe at '+timecode(k.time),'key')+
      section('Keyframe',field('Time (s)',numeric('key.time',k.time,0,p.duration,1/30))+field('Ease',numeric('key.ease',k.ease??.6,0,1))+check('key.visible','Visible',k.visible??!owner?.hidden)+(owner?.kind==='camera'?field('Focus distance',numeric('key.focus',k.focus??owner.focus??5,.01,300,.1)):''),'key')+
      section('Transform',vec('Position','key.p',k.p||owner?.p||[0,0,0])+vec('Rotation','key.r',k.r||owner?.r||[0,0,0],true)+vec('Scale','key.s',k.s||owner?.s||[1,1,1])+ (owner?.kind==='camera'?vec('Target','key.target',k.target||owner.target||[0,0,0]):''),'move')+
      `<div class="inspector-actions">${button('Delete keyframe','trash','delete','secondary')}</div>`;
  }
  if(!e)return `<div class="empty inspector-empty">${icon('cursor',27)}<strong>No object selected</strong><p>Select an object in the scene or a clip in the timeline to edit it here.</p></div>`;
  let appearance='',more='';
  if(e.kind==='camera'){
    more+=section('Lens',field('Focal length (mm)',`<div class="unit">${numeric('entity.focal',e.focal||33,8,400,1)}<small>mm</small></div>`)+field('Sensor',`<output>24 mm gate</output>`)+field('Focus distance (m)',numeric('entity.focus',e.focus||5,.01,300,.1))+field('Lens blur',numeric('entity.aperture',e.aperture||0,0,1,.05))+field('Framing',select('project.ratio',['9:16','16:9','1:1'],p.ratio)),'camera');
    more+=section('Camera movement',field('Preset',select('entity.movement',cameraMoves,e.movement||'Static'))+field('Strength',numeric('entity.strength',e.strength??1,0,8))+field('Easing',numeric('entity.ease',e.ease??.75,0,1))+field('Track target',choose('entity.look',p.entities.filter(a=>a.id!==e.id&&a.kind!=='camera'),e.look))+vec('Aim point','entity.target',e.target||[0,0,0])+button('Add shot at playhead','plus','add-shot','secondary'),'tracks');
  }
  if(e.kind==='actor'&&e.character){
    const char=e.character;
    appearance=section('Character',['Skin','Shirt','Pants','Hair'].map(s=>field(s,input('character.'+s.toLowerCase(),char[s.toLowerCase() as 'skin'],'color'))).join('')+
      field('Body style',select('character.bodyStyle',bodyStyles,char.bodyStyle||'Studio'))+field('Personality',select('character.personality',personalities,char.personality||'Default'))+
      field('Outfit',select('character.outfit',outfits,char.outfit||'Solid'))+field('Trim color',input('character.accent',char.accent||'#e4d6bb','color'))+
      field('Face drawing',select('character.faceStyle',['Classic','Reference'],char.faceStyle||'Classic'))+check('character.hairDetail','Sculpted hair',!!char.hairDetail)+check('character.beard','Beard',!!char.beard)+field('Hair shape',select('character.style',hairShapes,char.style))+field('Accessory',select('character.accessory',accessories,char.accessory))+field('Default expression',select('character.face',faces,char.face))+field('Look at',choose('entity.look',p.entities.filter(a=>a.id!==e.id),e.look))+button('Save character preset','download','save-character','secondary'),'person');
    more+=section('Acting',field('Action',select('actionChoice',actions,'Walk'))+button('Add action clip','plus','add-action','secondary')+field('Expression',select('faceChoice',faces,'Surprised'))+button('Add expression clip','plus','add-face','secondary'),'tracks');
    more+=section('Joint pose',`<p class="hint">Local joint angles in degrees.</p>`+joints.map(j=>vec(j.replace(/[A-Z]/g,m=>' '+m.toLowerCase()),'pose.'+j,e.pose?.[j]||[0,0,0],true)).join(''),'person',false);
  }else if(e.kind==='actor'&&p.assets[e.asset]){
    // Library actor: a rigged cast GLB. Outfit comes from the wardrobe (any cast member's clothes).
    const own=member(castId(e.asset)||'');
    const outfitChoices=`<select data-field="entity.outfit"><option value="">${escape(own?'Own outfit · '+own.outfit:'Own outfit')}</option><optgroup label="Cast outfits">${cast().filter(m=>castAsset(m.id)!==e.asset).map(m=>`<option value="${castAsset(m.id)}" ${e.outfit===castAsset(m.id)?'selected':''}>${escape(m.outfit+' ('+m.name+')')}</option>`).join('')}</optgroup>${wardrobeOutfits().length?`<optgroup label="Wardrobe">${wardrobeOutfits().map(o=>`<option value="${outfitAsset(o.id)}" ${e.outfit===outfitAsset(o.id)?'selected':''}>${escape(o.label+' · '+o.rig)}</option>`).join('')}</optgroup>`:''}</select>`;
    appearance=section('Cast',`<p class="hint">${escape(own?`${own.name} · ${own.role}`:p.assets[e.asset].name)}</p>`+field('Outfit',outfitChoices)+field('Hair colour',`<div class="unit">${input('hair.color',e.hair?.color||'#b9b9b9','color')}${check('hair.tint','Tint',!!e.hair?.color)}</div>`)+check('hair.hidden','Hide hair (hats, wigs)',!!e.hair?.hidden)+check('hair.cut','Cut through the middle',!!e.hair?.cut)+field('Height (m)',numeric('entity.modelHeight',e.modelHeight??2,.3,6))+field('Look at',choose('entity.look',p.entities.filter(a=>a.id!==e.id),e.look)),'person');
    more+=section('Acting',field('Action',select('actionChoice',actions,'Walk'))+button('Add action clip','plus','add-action','secondary')+field('Expression',select('faceChoice',faces,'Surprised'))+button('Add expression clip','plus','add-face','secondary'),'tracks');
    more+=section('Joint pose',`<p class="hint">Local joint angles in degrees.</p>`+joints.map(j=>vec(j.replace(/[A-Z]/g,m=>' '+m.toLowerCase()),'pose.'+j,e.pose?.[j]||[0,0,0],true)).join(''),'person',false);
  }else if(e.kind==='prop'||e.kind==='set'||e.kind==='light'){
    appearance+=field('Color',input('entity.color',e.color||(e.kind==='light'?'#ffc788':e.kind==='set'?'#8a8f98':'#c9a46a'),'color'));
    if(e.kind==='light')appearance+=field('Intensity',numeric('entity.power',e.power??32,0,500,1));
    if(e.effect?.offset!==undefined)appearance+=field('Elapsed at start (s)',numeric('effect.offset',e.effect.offset,0,600,1/30));
    if(e.kind==="prop")appearance+=field('Attach to character',choose('entity.attach',p.entities.filter(a=>a.kind==='actor'),e.attach))+(e.attach?field('Attachment joint',select('entity.attachJoint',['rightHand','leftHand','head','leftFoot','rightFoot'],e.attachJoint||'rightHand')):'');
    appearance=appearance?section('Appearance',appearance,'cube'):'';
  }else if(e.kind==='model'){
    appearance=section('Imported model',`<p class="hint">${escape(p.assets[e.asset]?.name||'Missing model')}</p>`+
      (e.modelHeight!==undefined?field('Height (m)',numeric('entity.modelHeight',e.modelHeight,.05,25)):'')+
      field('Attach to character',choose('entity.attach',p.entities.filter(a=>a.kind==='actor'),e.attach))+(e.attach?field('Attachment joint',select('entity.attachJoint',['rightHand','leftHand','head','leftFoot','rightFoot'],e.attachJoint||'rightHand')):''),'cube');
  }
  return entityHeader(e.name,e.kind==='camera'?'Film camera':e.kind==='actor'?'Character':e.asset,typeIcon(e))+
    (locked?`<div class="inspector-note">${icon('lock',14)} This object is locked.</div>`:'')+
    section('Transform',field('Name',input('entity.name',e.name,'text',`maxlength="100" ${locked?'disabled':''}`))+
      vec('Position','entity.p',e.p,false,locked)+vec('Rotation','entity.r',e.r,true,locked)+ (e.kind==='camera'?'':vec('Scale','entity.s',e.s,false,locked))+
      button('Add keyframe','key','add-key','secondary',locked?'disabled':''),'move')+appearance+more+
    `<div class="inspector-actions">${button('Duplicate','copy','duplicate','secondary')}${mini('Delete object','trash','delete')}</div>`;
}
// Placeholder library: every item places a plain block until the new skill builds real sets, props and characters.
const assetsByTab:Record<string,string[]>={Sets:['Set block'],Props:['Prop block'],Characters:['Actor'],Lighting:['Point Light',...lightingPresets]};
export function assets(editor:Editor,presets:Record<string,unknown>){
  const tab=editor.tab;
  const list=tab==='Characters'?[...new Set([...assetsByTab.Characters,...Object.keys(presets)])]:assetsByTab[tab]||[];
  if(tab==='Imports'){
    const imported=Object.entries(editor.project.assets);
    return imported.length?imported.map(([id,a])=>`<button class="asset-import-row" data-act="place-import" data-id="${escape(id)}">${icon(a.type==='audio'?'wave':'cube')}<span>${escape(a.name)}</span>${icon('plus',14)}</button>`).join('') :
    `<div class="empty">Import a self-contained GLB, glTF, or audio file.</div>`;
  }
  const q=editor.libraryQuery;
  const search=['Characters','Props','Sets'].includes(tab)?`<label class="search library-search">${icon('search',14)}<input data-library-search type="search" placeholder="Search ${escape(tab.toLowerCase())}…" value="${escape(q)}" aria-label="Search library"></label>`:'';
  const card=(act:string,id:string,label:string,sub:string,symbol:string)=>`<button class="asset-card" data-act="${act}" data-id="${escape(id)}" title="Add ${escape(label)}"><div class="asset-thumb">${icon(symbol,28)}<i>${icon('plus',13)}</i></div><span>${escape(label)}</span><small class="asset-sub">${escape(sub)}</small></button>`;
  const libraryCards=tab==='Props'?libraryProps().filter(x=>matches(q,x.label,x.packLabel,...x.tags)).map(x=>card('place-prop',x.key,x.label,x.packLabel,'cube')).join(''):
    tab==='Sets'?librarySets().filter(x=>matches(q,x.name,x.dir)).map(x=>card('place-set',x.dir,x.name,'Set','layers')).join(''):'';
  const castCards=tab==='Characters'?cast().filter(m=>matches(q,m.name,m.role,m.outfit)).map(m=>
    `<button class="asset-card" data-act="place-cast" data-id="${escape(m.id)}" title="Add ${escape(m.name)} (${escape(m.outfit)})"><div class="asset-thumb">${icon('person',28)}<i>${icon('plus',13)}</i></div><span>${escape(m.name)}</span><small class="asset-sub">${escape(m.role)}</small></button>`).join(''):'';
  return `${search}<div class="asset-list">${castCards}${libraryCards}${list.map(name=>
    `<button class="asset-card" data-act="place-asset" data-name="${escape(name)}" title="Add ${escape(name)}"><div class="asset-thumb">${icon(tab==='Characters'?'person':tab==='Lighting'?'sun':'cube',28)}<i>${icon('plus',13)}</i></div><span>${escape(name)}</span></button>`
  ).join('')}</div>`;
}
type Lane={name:string; icon:string; color:string; clips?:Clip[]; keys?:boolean; markers?:boolean};
export function timeline(editor:Editor,sound:Sound) {
  const p=editor.project, duration=p.duration, shots=p.clips.filter(c=>c.track==='shot').sort((a,b)=>a.start-b.start);
  const actors=p.entities.filter(e=>e.kind==='actor');
  const lanes:Lane[]=[
    {name:'Notes for Claude',icon:'info',color:'note',markers:true},
    {name:'Camera shots',icon:'camera',color:'shot',clips:shots},
    ...actors.map(e=>({name:e.name,icon:'person',color:'action',clips:p.clips.filter(c=>c.track==='action'&&c.entity===e.id)})),
    {name:'Transforms',icon:'key',color:'keys',keys:true},
    {name:'Expressions',icon:'eye',color:'face',clips:p.clips.filter(c=>c.track==='face')},
    {name:'Lighting',icon:'sun',color:'lighting',clips:p.clips.filter(c=>c.track==='lighting')},
    ...p.clips.filter(c=>c.track==='audio').map(c=>({name:c.name,icon:'wave',color:'audio',clips:[c]})),
    {name:'Captions',icon:'captions',color:'caption',clips:p.clips.filter(c=>c.track==='caption')},
  ];
  const pinned=editor.primary?.id;
  const keys=p.keys.filter(k=>!pinned||k.entity===pinned);
  const pct=(time:number)=>100*time/duration;
  const range=duration/editor.zoom;
  const step=[.25,.5,1,2,3,5,10,15,30,60].find(n=>range/n<=11)||120;
  const markers=Array.from({length:Math.floor(duration/step)+1},(_,i)=>i*step).filter(t=>duration-t>step*.45);
  markers.push(duration);
  const frameLabel=(n:number)=>n<60?`0:${String(Math.floor(n)).padStart(2,'0')}${n%1===0?'':'.'+Math.round((n%1)*100).toString().padStart(2,'0')}`:timecode(n).slice(0,5);
  const shotLabel=(c:Clip)=>c.name.replace(/^\d+\s*[·.-]\s*/, '');
  return `<div class="time-inner" style="--zoom:${editor.zoom};--ticks:${duration/step}">
  <div class="lane-labels"><div class="ruler-label">TRACKS <small>30 FPS</small></div>${lanes.map(l=>`<div class="lane-label ${l.color} ${l.color==='shot'?'tall':''}" title="${escape(l.name)}">${icon(l.icon,14)}<span>${escape(l.name)}</span></div>`).join('')}</div>
  <div class="time-body" id="time-body">
    <div class="ruler" data-scrub>${markers.map(t=>`<span style="left:${pct(t)}%">${frameLabel(t)}</span>`).join('')}</div>
    ${lanes.map(l=>`<div class="lane ${l.color} ${l.color==='shot'?'tall':''}" data-scrub>
      ${l.markers?(p.markers||[]).map(m=>`<button class="note-pin ${editor.marker===m.id?'chosen':''} ${m.done?'done':''}" data-marker="${m.id}" style="left:${pct(m.time)}%" title="${escape(timecode(m.time)+' · '+(m.text||'(empty note)'))}"><span>${escape((m.done?'✓ ':'')+(m.text||'New note'))}</span></button>`).join(''):''}
      ${l.keys?keys.map(k=>`<button class="key-point ${editor.key===k.id?'chosen':''}" data-key="${k.id}" style="left:${pct(k.time)}%" aria-label="Keyframe ${timecode(k.time)}" title="${escape(p.entities.find(e=>e.id===k.entity)?.name)} · ${timecode(k.time)}">${icon('key',11)}</button>`).join(''):''}
      ${l.clips?.map(c=>{
        const peaks=l.color==='audio'?sound.waveform(c.source):[];
        const shotIndex=shots.indexOf(c);
        return `<button class="clip ${l.color} ${editor.clip===c.id?'chosen':''} ${c.mute?'muted':''}" type="button" data-clip="${c.id}" style="left:${pct(c.start)}%;width:${pct(c.end-c.start)}%" title="${escape(c.name)} · ${fmt(c.start)}–${fmt(c.end)}s">
          ${peaks.length?`<svg class="waveform" viewBox="0 0 120 22" preserveAspectRatio="none" aria-hidden="true"><path d="${peaks.map((a,i)=>`M${i} ${11-a*10}v${a*20}`).join(' ')}" /></svg>`:''}
          <span>${l.color==='shot'?`<small>0${shotIndex+1}</small> ${escape(shotLabel(c))}`:escape(c.name)}</span>
          <i class="trim in" data-trim="start"></i><i class="trim out" data-trim="end"></i></button>`;
      }).join('')||''}</div>`).join('')}
    <div id="playhead" class="playhead" style="left:${pct(editor.time)}%"><i></i></div>
  </div></div>`;
}
