import {T,group,box,rod,glow,artSlot,mat} from '../../props/one-call/kit.js';
const root=group(null,'Apartment Block'),brick='#a95e46',mortar='#c8a991',trim='#e7d5b9';
box(root,'#9caaa9',15,.18,5,0,-.09,.8);box(root,'#7e8a8a',15,.15,.25,0,-.075,3.42);box(root,'#58636e',18,.12,5,0,-.15,5.9);
// Front wall is assembled around real openings, including the third-floor hero window.
const wall=group(root,'Brick facade');
const cols=[-4.8,-1.65,1.65,4.8],W=13.2,H=12.9;
for(let floor=0;floor<4;floor++){
 const bottom=floor*3.2,winBottom=bottom+1.05,winTop=bottom+2.82;
 box(wall,brick,W,1.05,.35,0,bottom+.525,-.15);box(wall,brick,W,.38,.35,0,winTop+.19,-.15);
 const edges=[-6.6,...cols.flatMap(x=>[x-.97,x+.97]),6.6];for(let i=0;i<edges.length-1;i+=2)box(wall,brick,edges[i+1]-edges[i],1.77,.35,(edges[i]+edges[i+1])/2,(winBottom+winTop)/2,-.15);
 for(const [i,x] of cols.entries()){
 const g=group(root,`window.floor${floor+1}.${i+1}`,x,winBottom,.08),hero=floor===2&&i===0;
 for(const s of [-1,1])box(g,trim,.13,1.9,.16,s*.98,.89,0);for(const y of [-.03,1.82])box(g,trim,2.08,.13,.16,0,y,0);
 box(g,'#263c4e',1.82,1.65,.02,0,.88,-.25);
 const pane=group(g,hero?'window.hero.open':'window.pane',-.90,0,0);box(pane,mat('#91b7c8',{transparent:true,opacity:.30}),1.80,1.66,.025,.9,.87,0);if(hero)pane.rotation.y=-1.2;
 box(g,trim,2.25,.12,hero?.82:.34,0,-.12,hero?.28:.06);
 }
 // Mortar courses and staggered joints remain geometry, with a clear original brick palette.
 for(let row=0;row<10;row++){const y=bottom+.15+row*.31;if(y>winBottom&&y<winTop){const e=[-6.6,...cols.flatMap(x=>[x-.97,x+.97]),6.6];for(let j=0;j<e.length-1;j+=2)box(wall,mortar,e[j+1]-e[j],.018,.008,(e[j+1]+e[j])/2,y,.032);}else box(wall,mortar,W,.018,.008,0,y,.032);for(let col=0;col<15;col++){const x=-6.4+col*.90+(row%2)*.45;if(Math.abs(x)>6.55)continue;const inHole=y>winBottom&&y<winTop&&cols.some(c=>Math.abs(x-c)<1.04);if(!inHole)box(wall,mortar,.018,.29,.010,x,y+.15,.038);}}
}
// Entrance sits forward of the brick; practical door opening reads as a recessed vestibule.
box(root,'#3b464d',2.3,2.85,.16,0,1.425,.15);const door=group(root,'door.entrance',-.98,0,.26);box(door,'#2a5962',1.96,2.7,.09,.98,1.35,0);box(door,'#93c0cb',1.64,1.80,.02,.98,1.65,.06);box(door,trim,.08,.45,.09,1.68,1.15,.11);
for(const x of [-1.23,1.23])box(root,trim,.22,3.03,.40,x,1.5,.23);box(root,trim,2.7,.22,.40,0,3.04,.23);artSlot(root,'apartment-plaque.png',2.75,.53,0,3.55,.11);
box(root,trim,13.6,.24,.65,0,H,.05);box(root,'#7e5445',.35,H,1.3,-6.73,H/2,-.60);box(root,'#7e5445',.35,H,1.3,6.73,H/2,-.60);
const lamp=group(root,'Street lamp',5.15,0,2.4);box(lamp,'#344952',.55,.12,.55,0,.06,0);rod(lamp,'#344952',[0,.12,0],[0,4.8,0],.13);rod(lamp,'#344952',[0,4.8,0],[-.75,4.8,0],.12);box(lamp,'#344952',.65,.12,.38,-.75,4.77,0);box(lamp,glow('#ffd995'),.5,.025,.29,-.75,4.69,0);
window.environment={root,lighting:'Roblox Day',cameras:[['Facade establish',[5,6.8,17],[-.4,6.3,0],26],['AC ledge danger',[-4.8,8.5,5.8],[-4.8,7.58,.35],21],['Sidewalk near miss',[-4.4,1.5,7.1],[-4.8,1.1,.9],23],['Entrance reaction',[3.4,2.1,8],[0,1.4,.5],24]],spots:{acLedge:[-4.8,7.39,.29],fallLanding:[-4.8,0,1.0],entrance:[0,0,.8],sidewalk:[-3.2,0,1.8]},lights:[]};
