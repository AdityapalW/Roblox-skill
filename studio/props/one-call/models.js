import {T,group,box,ball,tube,rod,plane,mat,glow,label,artSlot,polygon} from './kit.js';
export const assets=[];
const C={ink:'#202937',steel:'#aab8c3',cream:'#fff0d5',teal:'#2eaea8',orange:'#ef8d51',blue:'#4179bb',wood:'#905a40'};
function asset(id,build,tags=[],notes=''){
 const root=group(null,id);build(root);root.updateMatrixWorld(true);
 // Library props stand on the ground. Head attachment offset is recorded below.
 const bounds=new T.Box3().setFromObject(root);root.children.forEach(o=>o.position.y-=bounds.min.y);root.updateMatrixWorld(true);
 const nodes=[];root.traverse(o=>{if(o!==root&&o.name)nodes.push(o.name);});
 assets.push({id,label:id.split('-').map(s=>s[0].toUpperCase()+s.slice(1)).join(' '),root,tags,nodes,notes});return root;
}
function phone(p,on=false,smashed=false){
 box(p,C.ink,.24,.46,.035,0,.23,0);const s=group(p,'screen',0,.23,.019);
 const off=mat('#111c29'),lit=glow('#71cbd6');off.name='screen.off';lit.name='screen.on';
 box(s,on?lit:off,.213,.397,.004);box(p,'#647c8c',.055,.009,.005,0,.433,.021);
 if(on){label(s,'CALL',.16,.045,0,.045,.004,'#72cbd6');box(s,'#e3f4ec',.06,.018,.002,0,-.13,.004);}
 if(smashed){for(const [a,b] of [[[0,.40,.024],[-.08,.12,.025]],[[-.03,.29,.025],[.10,.20,.025]],[[-.05,.19,.025],[.07,.04,.025]]])rod(p,'#c6d4df',a,b,.006);box(p,'#202937',.055,.1,.02,.14,.045,.02).rotation.z=.6;}
}
asset('smartphone',p=>phone(p),['phone','handheld'],'Screen material screen.off; screen node. Swap to smartphone-screen-on for a lit call.');
asset('smartphone-screen-on',p=>phone(p,true),['phone','handheld'],'Screen material screen.on; paired on/off GLBs.');
asset('smartphone-smashed',p=>phone(p,false,true),['phone','damaged']);
asset('digital-alarm-clock',p=>{box(p,C.ink,1.12,.49,.30,0,.28,0);box(p,'#090e16',1.0,.36,.015,0,.29,.159);box(p,'#738794',.22,.04,.13,.28,.54,0);for(const x of [-.38,.38])box(p,C.ink,.15,.055,.22,x,.027,0);group(p,'digit.mount',0,.29,.176);},['clock'],'Snap a digit-panel origin to [0, 0.11, 0.176] relative to this clock; see README.');
const segments={0:'ab cdef'.replaceAll(' ',''),1:'bc',2:'abdeg',3:'abcdg',4:'bcfg',5:'acdfg',6:'acdefg',7:'abc',8:'abcdefg',9:'abcdfg'};
for(const [time,color] of [['1200','red'],['1201','red'],['1202','red'],['1203','red'],['0947','red'],['1200','amber'],['1203','amber']]){
 // A hidden-size-free origin reference keeps the visible digits at exactly the housing mount height.
 asset(`clock-digits-${time}-${color}`,p=>{
 const ink=glow(color==='red'?'#ff3928':'#ffbb45'); const panel=group(p,'digits');
 box(panel,'#090e16',.99,.36,.012,0,.18,0);
 for(let i=0;i<4;i++){const x=-.359+i*.239;const digit=group(panel,'digit.'+i,x,.18,.009);for(const s of segments[Number(time[i])]){
 const def={a:[0,.127,.119,.026],g:[0,0,.119,.026],d:[0,-.127,.119,.026],f:[-.071,.066,.024,.103],b:[.071,.066,.024,.103],e:[-.071,-.066,.024,.103],c:[.071,-.066,.024,.103]}[s];box(digit,ink,def[2],def[3],.006,def[0],def[1],0);
 }}for(const y of [.13,.23])box(panel,ink,.025,.025,.008,0,y,.009);
 },['clock','digits'],'Place at [0, 0.11, 0.176] relative to digital-alarm-clock; panel bottom 0, digit centre 0.18.');
}
asset('birthday-cake-10',p=>{tube(p,C.cream,1.0,.12,0,.06,0);tube(p,'#d88f57',.88,.40,0,.31,0);tube(p,'#fff4e7',.90,.11,0,.54,0);for(let i=0;i<10;i++){const a=i*Math.PI/5;ball(p,'#e993a8',.09,.07,.09,Math.cos(a)*.35,.62,Math.sin(a)*.35);}label(p,'10',.30,.21,0,.76,.07,'#fff0d5','#d04e57');box(p,'#f1b363',.02,.20,.02,-.08,.70,0);ball(p,glow('#ffd058'),.045,.09,.03,-.08,.86,0);},['birthday']);
asset('number-10-balloon',p=>{const g=group(p,'balloon');box(g,'#eeb552',.17,1.04,.21,-.43,1.2,0);box(g,'#eeb552',.29,.14,.22,-.48,1.69,0);for(const x of [-.08,.43])box(g,'#eeb552',.14,1.0,.22,x,1.2,0);for(const y of [.76,1.64])box(g,'#eeb552',.55,.15,.22,.175,y,0);rod(p,C.cream,[-.4,.71,0],[0,0,0],.014);rod(p,C.cream,[.18,.7,0],[0,0,0],.014);},['birthday']);
asset('party-hat',p=>{const o=new T.Mesh(new T.ConeGeometry(.24,.55,12),mat(C.teal));o.position.y=.275;p.add(o);ball(p,C.orange,.11,.11,.11,0,.59,0);for(const x of [-.1,.08])ball(p,C.cream,.07,.07,.025,x,.23,.17);},['birthday','headwear']);
asset('claw-hammer',p=>{box(p,C.wood,.085,.65,.08,0,.325,0);box(p,C.steel,.34,.13,.14,0,.70,0);for(const z of [-.05,.05])box(p,C.steel,.14,.06,.035,-.20,.66,z).rotation.z=-.4;box(p,'#34434c',.09,.22,.09,0,.15,0);},['handheld']);
function ac(p,smashed){const u=group(p,'housing');if(smashed)u.rotation.z=.12;box(u,smashed?'#808b90':'#d8dfdc',1.25,.70,.65,0,.39,0);box(u,'#34454e',1.1,.51,.025,0,.39,.337);for(let i=0;i<9;i++)box(u,C.steel,1.08,.025,.04,0,.17+i*.053,.36);box(u,C.cream,.18,.16,.03,.42,.41,.39);if(smashed){box(p,C.steel,.5,.08,.45,.3,.1,.36).rotation.z=.35;for(let i=0;i<3;i++)box(u,'#34454e',.16,.06,.04,-.3+i*.2,.62-i*.09,.39).rotation.z=.5;}}
asset('window-ac-unit',p=>ac(p,false),['appliance','danger']);asset('window-ac-unit-smashed',p=>ac(p,true),['appliance','damaged']);
function wheel(p,x,z,r=.48){const g=group(p,`wheel.${z>0?'front':'rear'}.${x<0?'left':'right'}`,x,r,z);const tire=tube(g,'#202632',r*2,.22);tire.rotation.z=Math.PI/2;const hub=tube(g,C.steel,r*1.12,.235);hub.rotation.z=Math.PI/2;}
asset('ice-cream-truck',p=>{
 box(p,C.cream,2.65,2.35,4.5,0,1.78,-.20);box(p,C.teal,2.67,.48,4.53,0,.89,-.20);box(p,C.cream,2.65,1.0,1.2,0,1.3,2.35);box(p,'#92cbd8',2.35,.89,.04,0,2.2,2.075);box(p,C.steel,2.8,.18,.22,0,.60,2.96);for(const x of [-.95,.95])box(p,glow('#fff4c2'),.36,.24,.08,x,1.2,2.97);
 for(const x of [-1.36,1.36])for(const z of [-1.65,1.88])wheel(p,x,z);
 const door=group(p,'door.side',1.345,.95,.56);box(door,C.teal,.045,1.80,1.15,0,.9,-.575);box(door,'#91cedb',.05,.72,.91,0,1.36,-.575);box(door,C.ink,.07,.08,.22,.035,.73,-.93);
 box(p,C.ink,.04,1.02,1.9,-1.34,2.0,-.45);const hatch=group(p,'hatch.serving',-1.37,2.52,-.45);box(hatch,C.orange,.065,1.04,2.0,0,-.52,0);box(p,C.steel,.35,.08,2.12,-1.47,1.48,-.45);
 const sign=label(p,'FROST & SCOOP',2.2,.38,0,2.97,2.08,'#fff0d5','#286f7a');sign.name='livery';
},['vehicle'],'Front +Z. Wheels spin around local X. Door side pivots at front edge about Y; serving hatch pivots at top about Z.');
asset('school-bus',p=>{
 p.scale.x=1.23;const shell=group(p,'shell'),inside=group(p,'interior');
 box(shell,'#ecb83d',3.0,.73,9.4,0,1.05,0);box(shell,'#efbc3e',3.0,.27,8.4,0,3.23,-.5);box(shell,'#efbc3e',3,.65,1.2,0,1.50,4.1);box(shell,C.ink,3.1,.16,9.45,0,.66,0);box(inside,'#59616a',2.82,.15,8.6,0,.94,-.28);
 for(const side of [-1,1]){for(let i=0;i<=10;i++)box(shell,'#e5aa32',.12,1.84,.09,side*1.45,2.22,-4.34+i*.77);for(let i=1;i<=10;i++){
 const win=group(p,`window.${i}.${side<0?'left':'right'}`,side*1.465,2.47,-4.34+(i-.5)*.77);box(win,mat('#9bd1df',{transparent:true,opacity:.34,side:T.DoubleSide}),.025,1.16,.66);
 }}
 box(shell,'#efbc3e',3,2.23,.15,0,2.02,-4.61);box(shell,'#a8d5dc',2.7,1.12,.035,0,2.48,3.72);box(shell,'#efbc3e',3,.15,.15,0,3.22,3.72);
 const door=group(p,'door.front',1.51,.99,3.71);box(door,'#333f47',.055,2.10,1.00,0,1.05,-.5);box(door,'#9fcfda',.06,1.45,.8,0,1.23,-.5);
 for(const x of [-1.53,1.53])for(const z of [-3.1,3.0])wheel(p,x,z,.59);
 // Six rows, two single R6-width seats per row: twelve seated passengers plus driver station.
 for(const x of [-.79,.79])for(let row=0;row<6;row++){
 const seat=group(inside,`seat.${x<0?'left':'right'}.${row+1}`,x,1.40,-3.75+row*1.08);box(seat,'#376574',1.35,.18,.86);box(seat,'#376574',1.35,.94,.16,0,.46,-.40);for(const s of [-1,1])box(seat,C.steel,.07,.46,.07,s*.5,-.3,0);
 }box(inside,'#376574',.9,.85,.16,.68,1.9,2.15);label(shell,'SCHOOL',1.7,.29,0,3.01,3.81,'#efbc3e');for(const x of [-1.15,1.15])box(shell,glow('#ffdf9e'),.23,.22,.06,x,1.60,4.73);
},['vehicle','rescue'],'Front +Z. Windows window.1.left…window.10.left and window.1.right…window.10.right are independent top-level panes; hide/remove before rescue. Six double rows (12 passengers) plus driver. Seat width 1.66 m fits the 1.57 m R6 with arms at its sides; standing aisle is narrow.');
asset('lightning-bolt',p=>{const bolt=polygon(p,'bolt',[[.24,2.8],[-.50,1.27],[-.06,1.27],[-.35,0],[.62,1.70],[.16,1.70]],'#e4f7ff');bolt.material=glow('#e4f7ff');bolt.material.side=T.DoubleSide;},['fx','billboard'],'Unlit double-sided silhouette; orient plane to camera at shot time.');
asset('scorched-streetlight',p=>{box(p,'#34373e',.65,.12,.65,0,.06,0);rod(p,'#393a3d',[0,.12,0],[0,2.7,0],.17);const g=group(p,'bend',0,2.7,0);rod(g,'#272c33',[0,0,0],[.8,1.3,0],.16);rod(g,'#272c33',[.8,1.3,0],[1.5,1.15,0],.15);box(g,'#3e4140',.65,.19,.37,1.5,1.15,0);box(g,glow('#a74e28'),.4,.04,.24,1.5,1.03,0);},['danger','damaged']);
asset('split-tree',p=>{for(const s of [-1,1]){const g=group(p,'trunk.'+(s<0?'left':'right'),s*.16,0,0);box(g,'#704737',.34,2.4,.53,0,1.2,0).rotation.z=-s*.13;rod(g,'#5c3d32',[0,1.8,0],[s*1.05,3.0,0],.24);ball(g,'#3c6451',1.7,1.15,1.4,s*.8,3.15,0);rod(g,glow('#d75b30'),[s*.10,.30,.27],[s*.22,2.2,.27],.035);}},['danger','damaged']);
// FX are geometry silhouettes on planes, no generated illustrative textures. All face +Z.
asset('water-splash',p=>{polygon(p,'splash',[[-1,0],[-1.1,.8],[-.6,.5],[-.7,1.3],[-.2,.7],[0,1.6],[.24,.7],[.7,1.25],[.6,.4],[1.1,.9],[1,0]],'#c4f3fa');p.children[0].material.transparent=true;p.children[0].material.opacity=.88;p.children[0].material.depthWrite=false;},['fx','billboard'],'Unlit double-sided splash. Camera-facing rotation supplied by shot.');
asset('bubbles',p=>{for(let i=0;i<8;i++){const g=new T.TorusGeometry(.05+(i%3)*.025,.009,5,16);const m=new T.Mesh(g,new T.MeshBasicMaterial({color:'#d1f5ff',transparent:true,opacity:.72,side:T.DoubleSide}));m.position.set(Math.sin(i*2.4)*.32,.12+i*.19,0);m.name='bubble.'+i;p.add(m);}},['fx','billboard']);
asset('ripple-ring',p=>{const m=new T.Mesh(new T.RingGeometry(.82,1.0,32),new T.MeshBasicMaterial({color:'#c8f6ff',transparent:true,opacity:.55,side:T.DoubleSide,depthWrite:false}));m.name='ring';m.position.y=1;p.add(m);},['fx','billboard'],'Rotate X -PI/2 for water surface; animate scale/opacity.');
asset('rain-streaks-panel',p=>{const m=new T.MeshBasicMaterial({color:'#c2e5f4',transparent:true,opacity:.65,depthWrite:false,side:T.DoubleSide});for(let i=0;i<48;i++){const x=((i*37)%101)/101*4-2,y=((i*53)%103)/103*7;const o=plane(p,m,.024,.24+(i%4)*.10,x,y,0);o.rotation.z=-.14;}},['fx','billboard'],'Tall 4×7 m foreground layer. Slide down and repeat; camera-facing rotation is shot-owned.');
asset('debris-float',p=>{for(let i=0;i<6;i++){const m=new T.MeshBasicMaterial({color:i%2?C.wood:C.steel,transparent:true,opacity:.88,depthWrite:false,side:T.DoubleSide});plane(p,m,.13+(i%3)*.09,.10,Math.sin(i*2)*.6,.10+i*.13,0).rotation.z=i*.41;}},['fx','debris']);
asset('hot-dog-roller-grill',p=>{box(p,C.steel,1.02,.22,.66,0,.12,0);box(p,C.ink,.91,.05,.55,0,.245,0);const g=group(p,'rollers',0,.31,0);for(let i=0;i<7;i++){const r=group(g,'roller.'+i,0,0,-.24+i*.08);tube(r,C.steel,.061,.86).rotation.z=Math.PI/2;}box(p,glow('#e66c2a'),.05,.03,.03,.39,.14,.34);},['food','appliance'],'Roller group is an assembly; spin roller.0…roller.6 about local X individually.');
asset('hot-dog',p=>{tube(p,'#b86c40',.105,.42,0,.053,0).rotation.z=Math.PI/2;},['food']);
asset('hot-dog-in-bun',p=>{for(const z of [-.065,.065])ball(p,'#e5b76a',.50,.17,.13,0,.085,z);tube(p,'#b66b3e',.11,.44,0,.15,0).rotation.z=Math.PI/2;rod(p,'#e5b532',[-.18,.21,0],[.18,.21,0],.022);},['food']);
asset('barber-chair',p=>{tube(p,C.steel,1.05,.10,0,.05,0);tube(p,C.steel,.17,.63,0,.39,0);const g=group(p,'seat',0,.81,0);box(g,'#286c74',1.20,.23,.95);box(g,'#286c74',1.2,1.08,.20,0,.58,-.42);box(g,'#286c74',.64,.25,.18,0,1.24,-.42);for(const x of [-.69,.69]){box(g,C.steel,.07,.43,.08,x,.23,0);box(g,C.ink,.18,.1,.8,x,.47,0);}box(g,C.steel,.78,.07,.45,0,-.40,.85);},['furniture'],'seat pivot swivels around Y at pedestal top.');
asset('hair-clippers',p=>{box(p,C.ink,.15,.30,.11,0,.15,0);box(p,C.steel,.17,.05,.11,0,.325,0);for(let i=0;i<7;i++)box(p,C.steel,.014,.045,.09,-.066+i*.022,.36,.01);box(p,C.teal,.05,.07,.012,0,.19,.061);},['handheld']);
asset('barber-cape',p=>{const g=group(p,'cape');const shape=new T.Shape();shape.moveTo(-.68,1.04);shape.lineTo(-.40,1.35);shape.lineTo(.40,1.35);shape.lineTo(.68,1.04);shape.lineTo(.90,0);shape.lineTo(-.90,0);shape.closePath();const m=new T.Mesh(new T.ShapeGeometry(shape),mat('#d5dfe2',{side:T.DoubleSide}));g.add(m);label(g,'BARBER',.59,.13,0,.73,.008,'#d5dfe2');},['clothes'],'Draped flat cape; position over seated torso, top at collar.');
for(const [id,c] of [['bowl-cut-hair','#20212a'],['bowl-cut-hair-brown','#684832']])asset(id,p=>{
 // Head is approximately .46 m across at 2 m cast height; open underneath for head clearance.
 box(p,c,.56,.09,.56,0,.28,0);box(p,c,.56,.18,.05,0,.19,-.255);for(const x of [-.2575,.2575])box(p,c,.045,.18,.52,x,.19,0);box(p,c,.55,.105,.05,0,.205,.255);
},['hair','headwear'],'2 m R6 head overlay. After head-centre attachment start at local Y=+0.035 m (root grounded), hide original hair. Outer width .56 m; clear interior width .47 m, depth .46 m; verified over the 2 m Liam head (.452 m wide).');
asset('school-trash-can',p=>{box(p,'#5e7581',1.82,.10,1.12,0,.05,0);for(const x of [-.88,.88])box(p,'#667e89',.06,2.05,1.12,x,1.075,0);for(const z of [-.53,.53])box(p,'#667e89',1.82,2.05,.06,0,1.075,z);const lid=group(p,'lid',0,2.13,-.56);box(lid,'#354a57',1.94,.09,1.22,0,0,.56);box(lid,'#c1cbd0',.37,.10,.08,0,.08,.56);label(p,'WASTE',1.1,.26,0,1.3,.57,'#667e89','#f5f1e9');},['school','container'],'Clear interior 1.73×1.0×2.0 m; 1.57 m R6 fits feet-first. lid pivots about X on rear rim.');
asset('framed-newspaper',p=>{box(p,C.wood,1.15,1.52,.07,0,.76,0);box(p,C.cream,1.04,1.40,.015,0,.76,.043);artSlot(p,'newspaper-front-page.png',.96,1.32,0,.76,.055);},['wall','art']);
asset('candle-lit',p=>{tube(p,C.steel,.30,.04,0,.02,0);tube(p,C.cream,.13,.34,0,.20,0);box(p,C.ink,.012,.04,.012,0,.39,0);const f=group(p,'flame',0,.45,0);ball(f,glow('#ffbe51'),.10,.18,.075);},['lighting'],'Emissive flame only; add Point Light in editor for cast illumination.');
asset('bedside-lamp',p=>{tube(p,C.wood,.40,.065,0,.033,0);tube(p,C.steel,.06,.49,0,.30,0);const shade=new T.Mesh(new T.CylinderGeometry(.22,.36,.35,12,1,true),mat('#f4ddb2',{side:T.DoubleSide}));shade.position.y=.62;p.add(shade);ball(p,glow('#ffd894'),.14,.18,.14,0,.59,0);},['lighting'],'Add editor Point Light for cast illumination.');
asset('wall-calendar',p=>{box(p,C.cream,.64,.80,.025,0,.40,0);box(p,C.teal,.64,.12,.03,0,.74,.018);label(p,'JUNE',.55,.09,0,.74,.037);for(let x=0;x<7;x++)for(let y=0;y<4;y++)label(p,String(y*7+x+1),.073,.075,-.24+x*.08,.59-y*.12,.017);},['wall']);
for(const n of [1,2])asset('kid-poster-'+n,p=>{box(p,C.cream,.76,1.02,.025,0,.51,0);artSlot(p,`kid-poster-${n}.png`,.70,.96,0,.51,.017);},['wall','art']);
