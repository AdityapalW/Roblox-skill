// Fresh procedural scenery. All dimensions in meters; no source-video assets embedded.
import * as T from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {surface,projectUV,embedMaterials} from './materials.mjs';
import {addBeach,addSea,embedSea} from './coast.mjs';
import {addDistricts} from './districts.mjs';
import {addFountain} from './fountain.mjs';
import {addBanner,addMural} from './facades.mjs';
class Reader {readAsDataURL(blob){blob.arrayBuffer().then(b=>{this.result=`data:${blob.type||'application/octet-stream'};base64,${Buffer.from(b).toString('base64')}`;this.onloadend?.();});}}
globalThis.FileReader=Reader;
let seed=7391;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const scene=new T.Scene();scene.name='Itlay';
const mats=new Map();
// A color written '#rrggbb|surface' gets that surface's texture (materials.mjs), e.g. '#e6dcc8|rubble'.
function mat(color,metal=0){const [hex,tag]=color.split('|');const id=tag?`${hex}-${metal}-${tag}`:`${hex}-${metal}`;if(!mats.has(id))mats.set(id,new T.MeshStandardMaterial({name:id,color:hex,roughness:metal?.4:.86,metalness:metal}));return mats.get(id);}
const cream='#eee5cf',stone='#c4b59c',dark='#292e2d',green='#3f9a6e',blue='#3f6fa8',wood='#77543d',roof='#ae5135';
// Building kit sized against a 2 m R6 (Studio's default import height, 1.57 m wide):
// arcade doors 2.1 x 3.6 m, 4.6 m ground floor, 3.4 m storeys, so 4 storeys read as about 9 characters tall.
const GROUND=4.6,FLOOR=3.4,storey=f=>GROUND+1.3+f*FLOOR;
function group(name,parent=scene){const g=new T.Group();g.name=name;parent.add(g);return g;}
function mesh(g,geo,color,p=[0,0,0],r=[0,0,0],metal=0){const m=new T.Mesh(geo,mat(color,metal));m.position.set(...p);m.rotation.set(...r);m.castShadow=m.receiveShadow=true;g.add(m);return m;}
function box(g,w,h,d,x,y,z,c,r=[0,0,0],metal=0){return mesh(g,new T.BoxGeometry(w,h,d),c,[x,y,z],r,metal);}
function cyl(g,rt,rb,h,x,y,z,c,n=12,r=[0,0,0]){return mesh(g,new T.CylinderGeometry(rt,rb,h,n),c,[x,y,z],r);}
function ball(g,r,x,y,z,c){return mesh(g,new T.IcosahedronGeometry(r,1),c,[x,y,z]);}
function archShape(w,h){const s=new T.Shape(),rad=w/2;s.moveTo(-rad,0);s.lineTo(rad,0);s.lineTo(rad,h-rad);s.absarc(0,h-rad,rad,0,Math.PI,false);s.lineTo(-rad,0);return s;}
function arch(g,x,z,w=1.5,h=2.7){const frame=new T.ExtrudeGeometry(archShape(w+.3,h+.18),{depth:.12,bevelEnabled:false,curveSegments:12});mesh(g,frame,stone,[x,.08,z]);const panel=new T.ExtrudeGeometry(archShape(w,h),{depth:.04,bevelEnabled:false,curveSegments:12});mesh(g,panel,wood,[x,.08,z+.13]);box(g,.035,h-w/2,.03,x,h/2-w/4,z+.2,'#b29a77');for(const side of [-1,1])box(g,.025,h-1,.035,x+side*w*.35,(h-1)/2+.2,z+.2,'#4e382a');ball(g,.045,x+.16,1.05,z+.24,'#d9be6c');}
function window(parent,x,y,z,shutter=green,balcony=false){const g=group('Window',parent);g.position.set(x,y,z);g.scale.setScalar(1.25);box(g,1.32,1.95,.16,0,0,0,stone);box(g,1.11,1.7,.09,0,0,.1,Math.sin(x*8+y*3)>.18?'#4f6d78':'#72919e',undefined,.35);for(const dx of [-.28,.28])box(g,.022,1.7,.04,dx,0,.16,'#f3efdf');box(g,1.12,.045,.04,0,0,.17,'#f3efdf');for(const dx of [-.94,.94]){box(g,.53,1.82,.09,dx,0,.1,shutter);box(g,.45,1.66,.02,dx,0,.155,`${shutter}|louvre`);}box(g,1.5,.12,.3,0,-1,.13,'#e3d7bd');if(balcony){box(g,1.8,.14,.8,0,-1.05,.3,stone);for(let i=0;i<9;i++)box(g,.035,.72,.035,-.8+i*.2,-.64,.7,dark);box(g,1.85,.05,.05,0,-.28,.7,dark);}}
function building(parent,name,x,z,w=7,d=6,floors=3,color=cream,rotation=0,shutter=green,muralBay=false,noArch=false){const g=group(name,parent);g.position.set(x,0,z);g.rotation.y=rotation;const h=GROUND+floors*FLOOR;box(g,w,h,d,0,h/2,0,color);box(g,w+.18,.22,d+.18,0,GROUND-.04,0,stone);box(g,w+.3,.18,d+.3,0,h,0,'#eadfc9');if(noArch)box(g,w+.06,.9,d+.06,0,.45,0,stone);// Window with shutters is 3.0 m wide: keep 0.1 m from corners and 0.1 m between neighbours.
const n=Math.max(1,Math.floor((w-3.2)/3.1)+1);for(let i=0;i<n;i++){const wx=n===1?0:(i-(n-1)/2)*(w-3.2)/(n-1);if(!noArch)arch(g,wx,d/2+.01,2.1,3.6);for(let f=0;f<floors;f++)if(!muralBay||f===0||Math.abs(wx)>2.3)window(g,wx,storey(f),d/2+.1,shutter,!noArch&&f===0&&i%2===1);}
// The sides are finished too, for reverse angles and alleys.
for(const side of [-1,1]){const wall=group(`${name} side ${side}`,g);wall.position.x=side*(w/2+.01);wall.rotation.y=side*Math.PI/2;for(let f=0;f<floors;f++)for(const zz of d<6.2?[0]:[-(d/2-1.65),d/2-1.65])window(wall,zz,storey(f),0,shutter);}
for(const side of [-1,1]){const shape=new T.Shape();shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(0,1.5);shape.closePath();mesh(g,new T.ShapeGeometry(shape),color,[0,h,side*d/2],side===1?[0,0,0]:[0,Math.PI,0]);}
const angle=Math.atan2(1.5,w/2+.3),slope=Math.hypot(w/2+.3,1.5);for(const side of [-1,1])box(g,slope,.18,d+.7,side*(w/4+.15),h+.75,0,roof,[0,0,-side*angle]);for(let zz=-d/2;zz<=d/2;zz+=.3)cyl(g,.13,.13,.32,0,h+1.52,zz,'#bf6844',8,[Math.PI/2,0,0]);box(g,.7,1.3,.7,w*.24,h+1.1,-d*.22,'#c39b7b');box(g,.87,.15,.87,w*.24,h+1.8,-d*.22,'#96573d');return g;}
function lamp(g,x,z){cyl(g,.12,.18,.35,x,.18,z,dark);cyl(g,.055,.08,3.8,x,2.15,z,dark);box(g,.4,.54,.4,x,4.2,z,'#f7dfab');for(const dx of [-.22,.22])for(const dz of [-.22,.22])box(g,.035,.65,.035,x+dx,4.2,z+dz,dark);cyl(g,.05,.36,.27,x,4.65,z,dark,4,[0,Math.PI/4,0]);}
function bench(g,x,z,rotation=0){const b=group('Bench',g);b.position.set(x,0,z);b.rotation.y=rotation;for(let i=0;i<4;i++){box(b,1.9,.07,.14,0,.58,i*.16,wood);box(b,1.9,.13,.06,0,.86+i*.16,.54,wood);}for(const xx of [-.7,.7]){box(b,.08,.6,.5,xx,.29,.26,dark);box(b,.07,.9,.07,xx,.9,.58,dark);}}
function awning(g,x,z,w=4){const a=group('Striped shop awning',g);a.position.set(x,1.1,z);for(let i=0;i<12;i++){const c=i%2?'#f8f1da':'#dca949';box(a,w/12,.07,1.65,-w/2+(i+.5)*w/12,3.05,.55,c,[-.2,0,0]);box(a,w/12,.24,.06,-w/2+(i+.5)*w/12,2.78,1.35,c);}for(const xx of [-w/2,w/2])cyl(a,.035,.035,2.9,xx,1.45,1.3,dark);}
function tree(g,x,z,size=1){cyl(g,.14*size,.23*size,2.8*size,x,1.4*size,z,wood);for(let i=0;i<13;i++){const crown=ball(g,(.42+rnd()*.48)*size,x+(rnd()-.5)*1.7*size,(3+rnd()*1.55)*size,z+(rnd()-.5)*1.55*size,['#425535','#52643c','#647549'][i%3]);crown.scale.set(.8+rnd()*.5,1+rnd()*.38,.75+rnd()*.5);}}
const town=group('Town');
box(town,48,.3,72,0,-.15,-15,'#b5b1a5');
const ivory=building(town,'Mural arcade apartments',-10,-9,10,7,4,'#f3e7c9',0,green,true);
const peach=building(town,'Peach apartments',-19.5,-9,7,7,4,'#ec9a7c',0,blue);
const mint=building(town,'Yellow apartments',10,-9,7,7,4,'#f2d27a');
building(town,'Pink café',18,-9,8,7,3,'#e9a6a2',0,blue);awning(town,18,-5.35,5.8);
for(let i=0;i<3;i++){building(town,`West lane ${i}`,-9,-20-i*8,6,6,3,['#f0c27a','#a8c8dc','#e58e72'][i],Math.PI/2,i%2?blue:green);building(town,`East lane ${i}`,9,-20-i*8,6,6,3,['#c9dfa6','#ef9f95','#f3dc94'][i],-Math.PI/2,i%2?green:blue);}
// The piazza's painted building: mural in the windowless centre bay, banners and a flag, like the reference square.
const muralFrame=group('Mural',ivory);muralFrame.position.set(0,12.4,3.56);muralFrame.scale.setScalar(.8);
addMural(muralFrame,{box,mesh},0,0,0);
for(const [house,color] of [[peach,'#963d4d'],[mint,'#244d68']]){const banner=group('Banner',house);banner.position.set(0,storey(0)+FLOOR/2,3.86);banner.scale.setScalar(.68);addBanner(banner,{box,mesh},0,0,0,color);}
const top=GROUND+4*FLOOR;
cyl(ivory,.06,.08,6,2.6,top+3,2.9,dark);
for(const [i,c] of ['#2f8f4e','#f4f1e8','#cf3b36'].entries())box(ivory,.6,1.15,.03,2.6+.33+i*.6,top+5.3,2.9,c);
for(const [x,z,scale] of [[-14,7,.88],[13,6,1.1],[-6,-15,.58],[6,-16,.64],[-6.8,-28,.67],[6.8,-28,.69]]){
  cyl(town,.91,1.06,.22,x,.1,z,stone,10);
  tree(town,x,z,scale);
}
// Window boxes with flowers under the first-floor windows.
for(const house of [peach,mint,ivory]){
  for(const x of house===ivory?[-3.4,3.4]:[-1.9,1.9]){
    box(house,1.25,.3,.38,x,storey(0)-1.45,3.5+.3,'#ae735b');
    for(let i=0;i<6;i++)box(house,.17,.2,.17,x-.5+i*.2,storey(0)-1.2,3.5+.32,i%3===0?'#556744':i%2?'#e0aa52':'#bb5360');
  }
}
for(const x of [-21,-3.5,4,21])lamp(town,x,-3);for(const x of [-21,16,21])bench(town,x,6,Math.PI);for(const x of [-21,21]){box(town,2,.55,2,x,.25,8,stone);tree(town,x,8,.85);}
// Piazza foreground dressing (review 2026-11-27): potted lemon trees against the piers and parked scooters.
for(const x of [-24,-15,-6.2,6.4,13.4]){cyl(town,.42,.32,.62,x,.31,-4.3,'#b86a4b',12);cyl(town,.07,.09,1.1,x,1.15,-4.3,wood,6);for(let i=0;i<5;i++)ball(town,.36+rnd()*.12,x+(rnd()-.5)*.6,1.75+rnd()*.45,-4.3+(rnd()-.5)*.6,'#4f6b34');for(let i=0;i<7;i++)ball(town,.07,x+(rnd()-.5)*.9,1.55+rnd()*.7,-4.3+(rnd()-.5)*.9,'#f2cf3a');}
for(const [x,z,r,c] of [[-12,-1.6,.4,'#7fb8c9'],[8.6,-1.9,-.3,'#d94b3c'],[-17.5,2.6,1.9,'#f0e6cf']]){const v=group('Scooter',town);v.position.set(x,0,z);v.rotation.y=r;mesh(v,new T.CapsuleGeometry(.3,.8,4,10),c,[0,.55,-.1],[Math.PI/2,0,0]);box(v,.5,.75,.12,0,.75,.62,c,[-.25,0,0]);box(v,.36,.12,.7,0,.9,-.25,'#3a2f2a');cyl(v,.035,.035,.7,0,1.25,.68,dark,6,[0,0,Math.PI/2]);for(const zz of [-.55,.7])cyl(v,.2,.2,.1,0,.2,zz,'#222222',14,[0,0,Math.PI/2]);ball(v,.08,0,1.05,.76,'#fff4d0');}
// Small street props: bins, a crate, and café tables under the striped awning.
for(const x of [-16,15]){cyl(town,.32,.32,.8,x,.4,2,'#45574e');cyl(town,.36,.36,.08,x,.84,2,dark);}box(town,.6,.12,.8,18,.1,-2,'#b48855');
for(const x of [15.8,18,20.2]){cyl(town,.03,.03,.72,x,.36,-3.4,dark,6);cyl(town,.42,.42,.04,x,.74,-3.4,'#f4ead2',16);for(const dx of [-.6,.6]){box(town,.42,.05,.42,x+dx,.46,-3.4,dark);box(town,.42,.5,.04,x+dx,.72,-3.2,dark);for(const lx of [-.18,.18])box(town,.04,.46,.04,x+dx+lx,.23,-3.4,dark);}}

// Back alley (reference 27.5 s and 155 s): a narrow, steep flight between tall pastel walls,
// a rubble retaining wall on the other side, an iron handrail, bunting and laundry overhead.
const alley=group('Stair alley');
const STEP={count:28,rise:.2,run:.33,start:-39.5,left:-2.5,right:2.5};
const alleyTop=STEP.count*STEP.rise, alleyEnd=STEP.start-STEP.count*STEP.run;
const stepY=z=>Math.max(0,Math.min(alleyTop,(STEP.start-z)/STEP.run*STEP.rise));
for(let i=0;i<STEP.count;i++){
  const height=(i+1)*STEP.rise,z=STEP.start-(i+.5)*STEP.run;
  box(alley,STEP.right-STEP.left,height,STEP.run+.002,0,height/2,z,'#d8cbb2|rubble');
  box(alley,STEP.right-STEP.left+.02,.07,.1,0,height-.03,z+STEP.run/2-.045,'#9a8f7c');box(alley,STEP.right-STEP.left+.01,.12,.012,0,height-.12,z+STEP.run/2+.003,'#a89c86');
}
// Upper terrace the alley climbs to, with a building closing the view.
box(alley,20,alleyTop,12.3,2,alleyTop/2,alleyEnd-6.15,'#e6dcc8|rubble');
box(alley,20,.06,12.3,2,alleyTop+.03,alleyEnd-6.15,'#b5b1a5');
building(alley,'Alley head house',-.5,alleyEnd-9.2,9,5,3,'#f0cf72',0,blue).position.y=alleyTop;
// West: tall plain-walled houses stepping up with the stair.
building(alley,'Alley west low',STEP.left-3.5,-42.2,5.4,7,4,'#f2b9a5',Math.PI/2,green,false,true);
const westHigh=building(alley,'Alley west high',STEP.left-3.5,-47.7,5.4,7,4,'#f0cf72',Math.PI/2,blue,false,true);westHigh.position.y=stepY(-45);
box(alley,7,stepY(-45),5.4,STEP.left-3.5,stepY(-45)/2,-47.7,'#e6dcc8|rubble');
// East: rubble retaining wall with a parapet, houses set back on the terrace above.
box(alley,12-STEP.right,alleyTop,STEP.start-alleyEnd,(STEP.right+12)/2,alleyTop/2,(STEP.start+alleyEnd)/2,'#e6dcc8|rubble');
box(alley,.6,.8,STEP.start-alleyEnd+12.3,STEP.right+.3,alleyTop+.4,(STEP.start+alleyEnd-12.3)/2,'#e6dcc8|rubble');
building(alley,'Alley terrace house',STEP.right+5.8,-44.2,8.6,7,3,'#ef9f95',-Math.PI/2,green).position.y=alleyTop;
// Iron handrail up the middle of the flight.
const railLength=Math.hypot(STEP.start-alleyEnd,alleyTop),railAngle=Math.atan2(alleyTop,STEP.start-alleyEnd);
box(alley,.05,.05,railLength,STEP.right-.25,alleyTop/2+.95,(STEP.start+alleyEnd)/2,dark,[railAngle,0,0]);
for(let z=STEP.start-.3;z>alleyEnd;z-=1.5)box(alley,.04,.95,.04,STEP.right-.25,stepY(z)+.47,z,dark);
// Bunting and laundry strung across, low enough to read in a 9:16 frame.
const flags=['#d9473c','#f2c14e','#3f9a6e','#3f6fa8','#f4f1e8','#e58eb0'];
for(const [n,z] of [-41,-44,-47].entries()){
  const y=stepY(z)+5.2;
  box(alley,STEP.right+1-STEP.left+.4,.02,.02,(STEP.left+STEP.right+1)/2,y,z,'#d8d2c4');
  for(let i=0;i<9;i++)box(alley,.3,.3,.012,STEP.left+.25+i*.55,y-.2,z,flags[(i+n*2)%flags.length],[0,0,Math.PI/4]);
}
{const y=stepY(-42.6)+4.2;box(alley,STEP.right-STEP.left+.4,.02,.02,0,y,-42.6,'#d8d2c4');for(const [i,c] of ['#f4f1e8','#7fa6c9','#f4f1e8','#e8b0a0'].entries())box(alley,.5,.72,.012,STEP.left+.9+i*1.15,y-.38,-42.6,c);}
// Covered bridge across the top of the flight, flower pots and a lamp on the landing.
box(alley,STEP.right+2.3-STEP.left,1.2,1.6,(STEP.left+STEP.right+2.3)/2,alleyTop+3.9+.6,alleyEnd+1.2,'#f2b9a5');
box(alley,STEP.right+2.3-STEP.left,.2,1.7,(STEP.left+STEP.right+2.3)/2,alleyTop+3.9,alleyEnd+1.2,stone);
for(const x of [-1.4,1.4]){cyl(alley,.3,.22,.5,x,alleyTop+.25,alleyEnd-.8,'#b86a4b',10);box(alley,.45,.3,.45,x,alleyTop+.62,alleyEnd-.8,'#556744');}
{const landing=group('Landing lamp',alley);landing.position.y=alleyTop;lamp(landing,-1.4,alleyEnd-2.4);}lamp(alley,STEP.left-.4,STEP.start+1.2);
const fountain=group('Piazza fountain');
fountain.position.set(0,0,4);
addFountain(fountain,{cyl,mesh,box});
const districts=group('Outer districts');
const outerBuildingCount=addDistricts(districts,{box,mesh,group,cyl,ball});
const harbor=group('Harbor');box(harbor,48,3,7,0,-1.6,20,'#a49680');box(harbor,48,.2,7,0,-.1,20,stone);addSea(harbor,mesh);const dock=group('Timber dock',harbor);for(let i=0;i<46;i++)box(dock,4.4,.13,.34,0,-.05,23+i*.36,i%3?'#8a7b64':'#9c8c72');for(let i=0;i<6;i++){const z=24+i*3;for(const x of [-2.12,2.12]){cyl(dock,.12,.16,2.5,x,-.45,z,wood);cyl(dock,.17,.17,.12,x,.87,z,'#b9a587');if(i<5)box(dock,.075,.09,3,x,.59,z+1.5,'#675646');}}for(const x of [-16,16])lamp(harbor,x,19);
// Reference harbor (16 s, 60 s, 124–145 s): a long lamp-lined pier, bollards, a railed edge and a lighthouse.
const pier=group('Long pier',harbor);const PIER={x:15,z0:23.5,z1:66};
for(let z=PIER.z0;z<PIER.z1;z+=.36)box(pier,2.6,.13,.34,PIER.x,-.05,z+.18,Math.round(z/.36)%3?'#8a7b64':'#9c8c72');
for(let z=PIER.z0+1;z<PIER.z1;z+=3)for(const dx of [-1.25,1.25]){cyl(pier,.12,.15,2.6,PIER.x+dx,-.5,z,wood);box(pier,.06,.95,.06,PIER.x+dx,.45,z,dark);}
for(const dx of [-1.25,1.25])for(const y of [.55,.9])box(pier,.04,.04,PIER.z1-PIER.z0,PIER.x+dx,y,(PIER.z0+PIER.z1)/2,dark);
for(let z=PIER.z0+6;z<PIER.z1-2;z+=9){const post=group('Pier lamp',pier);post.position.x=PIER.x+1.05;lamp(post,0,z);}
const light=group('Lighthouse',harbor);light.position.set(PIER.x,0,PIER.z1+2.6);
cyl(light,3.1,3.4,1.6,0,-.7,0,'#e6dcc8|rubble',16);
for(let i=0;i<5;i++)cyl(light,1.35-i*.07,1.42-i*.07,1.6,0,.9+i*1.6,0,i%2?'#f3efe6':'#c8443c',20);
cyl(light,1.15,1.15,.15,0,8.95,0,dark,20);cyl(light,.82,.82,1.2,0,9.6,0,'#d7ecf0',16);cyl(light,0,1.05,.9,0,10.65,0,'#c8443c',16);
for(let i=0;i<12;i++){const a=i*Math.PI/6;box(light,.04,.7,.04,Math.cos(a)*1.1,9.4,Math.sin(a)*1.1,dark);}
for(let x=-23;x<24;x+=4)if(Math.abs(x)>3&&Math.abs(x-PIER.x)>2){cyl(harbor,.17,.2,.55,x,.27,23.1,dark,10);cyl(harbor,.24,.24,.06,x,.56,23.1,dark,10);}
for(const [x0,x1] of [[-24,-2.6],[2.6,PIER.x-1.6],[PIER.x+1.6,24]]){box(harbor,x1-x0,.06,.06,(x0+x1)/2,.95,23.35,dark);for(let x=x0+.1;x<x1;x+=2)box(harbor,.05,.95,.05,x,.47,23.35,dark);}
const beach=group('Beach');
addBeach(beach,{mesh,box,lamp,group,rnd});
const park=group('Waterfront park');
box(park,48,1.78,21,63,-.9,4,'#53764a');
box(park,46,.14,3,63,.01,12.3,'#d0bd9c');
box(park,2.8,.14,19,61,.02,4,'#d0bd9c');
box(park,45,.14,2.1,63,.025,-3,'#d0bd9c');
for(const [x,z] of [[42,8],[47,1],[51,9],[55,2],[65,8],[70,1],[76,8],[81,2],[84,9]]){
  tree(park,x,z,.86+rnd()*.27);
}
for(const x of [52,68,78])bench(park,x,10.7,Math.PI);
for(let i=0;i<25;i++){
  const x=41+i*1.75,z=-5.8;
  mesh(park,new T.IcosahedronGeometry(.63,0),i%3?'#476740':'#64854b',[x,.46,z]).scale.set(1.35,.78,1);
}
const hills = group('Coastal mountains');
const forest = group('Mountain woodland');
box(forest,2099,.08,628,0,-.088,-559,'#4f6743');
function terrain(x, z, width, depth, height, segments=[45,32], treeCount=350) {
  const heightAt = (u,v) => {
    const outline=Math.max(0,1-u*u-v*v);
    return height*Math.pow(outline,1.42)*(.65+.13*Math.sin(u*10+v*9)+.11*Math.cos(u*17-v*13)
      +.055*Math.sin(u*31+Math.cos(v*16)*4)+.028*Math.cos(u*63-v*49));
  };
  const geometry = new T.PlaneGeometry(width, depth, ...segments).rotateX(-Math.PI / 2);
  const positions = geometry.attributes.position;
  const colors = [];
  for (let i = 0; i < positions.count; i++) {
    const u = positions.getX(i) / (width / 2), v = positions.getZ(i) / (depth / 2);
    const elevation=heightAt(u,v);
    positions.setY(i,elevation);
    const slope=Math.abs(heightAt(u+.012,v)-heightAt(u-.012,v))/width
      +Math.abs(heightAt(u,v+.018)-heightAt(u,v-.018))/depth;
    const mottling=Math.sin(u*123+Math.cos(v*89)*5)*Math.cos(v*145+u*52);
    const woodland = new T.Color('#305a34');
    const limestone = new T.Color('#756f60');
    woodland.lerp(limestone,T.MathUtils.clamp(slope*15-.13+mottling*.15,0,.64));
    woodland.multiplyScalar(.86+mottling*.15);
    colors.push(woodland.r, woodland.g, woodland.b);
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const material = mat('#ffffff');
  material.vertexColors = true;
  const slopeMesh=mesh(hills, geometry, '#ffffff', [x,-2,z]);
  slopeMesh.updateMatrixWorld(true);
  const ray=new T.Raycaster(undefined,new T.Vector3(0,-1,0));
  const canopyPalette=['#284d31','#35653c','#487349','#5b7943'];
  for(let i=0;i<treeCount;i++){
    const u=(rnd()-.5)*1.88,v=(rnd()-.5)*1.88;
    const elevation=heightAt(u,v);
    if(elevation<2 || Math.sin(u*10+v*7)+Math.cos(v*11-u*4)<-.72)continue;
    const worldX=x+u*width/2, worldZ=z+v*depth/2;
    ray.ray.origin.set(worldX,height+2,worldZ);
    const ground=ray.intersectObject(slopeMesh,false)[0];
    if(!ground || ground.point.y<0)continue;
    const r=1.45+rnd()*1.7;
    const crown=mesh(forest,new T.IcosahedronGeometry(r,0),canopyPalette[i%4],[
      worldX,ground.point.y+r*.24,worldZ],[0,rnd()*6,0]);
    crown.scale.set(1,1.25+rnd()*.4,.8+rnd()*.35);
  }

}
terrain(-168,-301,211,154,57);
terrain(-24,-316,234,168,72);
terrain(133,-308,192,157,67);
terrain(256,-307,186,162,60);
terrain(-325,-332,236,188,74,[35,25]);
terrain(396,-346,286,222,87,[36,25]);
terrain(-421,-484,351,239,108,[38,25],130);
terrain(-220,-473,289,225,125,[38,27],145);
terrain(-17,-467,318,240,132,[42,28],160);
terrain(209,-477,342,255,120,[39,27],150);
terrain(455,-499,360,265,130,[39,27],135);
terrain(-40,-661,800,440,175,[38,26],140);
const interior=group('Interior');interior.position.set(-58,-18,-10);box(interior,10,.18,9,0,-.1,0,wood);for(let i=0;i<29;i++)box(interior,.32,.025,9,-4.8+i*.34,.005,0,i%3?'#927354':'#a38664');box(interior,10,4.3,.2,0,2.15,-4.5,'#e9dfbe');box(interior,10,.18,9,0,4.34,0,'#e9dfbe');box(interior,.2,4.3,9,-5,2.15,0,'#e9dfbe');box(interior,.2,4.3,9,5,2.15,0,'#e9dfbe');for(const x of [-4.85,4.85])box(interior,.12,.18,9,x,.09,0,'#947a5e');box(interior,10,.18,.12,0,.09,-4.34,'#947a5e');window(interior,0,2.5,-4.32);box(interior,2.4,.18,1.3,-2,1,-2,wood);for(const x of [-2.95,-1.05])for(const z of [-2.5,-1.5])box(interior,.1,1,.1,x,.5,z,wood);box(interior,2.4,.35,1.2,2,.35,-2,'#ad8768');box(interior,2.4,.8,.2,2,.9,-2.6,'#ad8768');
// Reference kitchen (69–72 s): green units, a pale worktop, wall cupboards and a fridge.
for(let i=0;i<4;i++){box(interior,.62,.88,.9,-4.55,.44,1.6-i*.92,'#5d8a6e');box(interior,.02,.05,.3,-4.23,.75,1.6-i*.92,'#c9c3b5');}
box(interior,.68,.05,3.75,-4.55,.91,.22,'#ebe5d6');for(let i=0;i<3;i++)box(interior,.38,.72,.88,-4.7,2.25,1.6-i*.92,'#5d8a6e');
box(interior,.7,1.9,.75,-4.5,.95,-2.6,'#e8e8e3',undefined,.2);box(interior,.9,.03,.9,-4.55,.94,-.7,'#9ea7a9',undefined,.5);
const under=group('Underwater');under.position.set(65,0,-48);box(under,35,.5,35,0,-8,0,'#526b6d');for(const x of [-2,2])for(let z=-12;z<9;z+=4)cyl(under,.13,.22,8,x,-4,z,'#77543d');for(let i=0;i<22;i++){const r=.5+rnd();ball(under,r,(rnd()-.5)*28,-7+r*.3,(rnd()-.5)*28,'#5a7170');}for(let i=0;i<28;i++){const x=(rnd()-.5)*26,z=(rnd()-.5)*26;for(let k=0;k<3;k++)box(under,.06,.5+rnd()*1.4,.05,x+k*.1,-7.1,z,'#426d59',[0,0,(rnd()-.5)*.4]);}
// Bake transforms and merge per material within each semantic location.
scene.updateMatrixWorld(true);
for(const location of [...scene.children]){const buckets=new Map();location.traverse(o=>{if(!o.isMesh)return;const geo=o.geometry.clone().applyMatrix4(o.matrixWorld);const key=o.material;const mapped=surface(key.name);if(mapped)projectUV(geo,mapped);const list=buckets.get(key)||[];list.push(geo.index?geo.toNonIndexed():geo);buckets.set(key,list);});location.clear();location.position.set(0,0,0);for(const [material,geos] of buckets){const merged=mergeVertices(mergeGeometries(geos,false));merged.computeBoundingSphere();const m=new T.Mesh(merged,material);m.name=`${location.name} ${material.name}`;m.castShadow=m.receiveShadow=true;location.add(m);geos.forEach(g=>g.dispose());}}
const bounds=new T.Box3().setFromObject(scene),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
const gltf=await new GLTFExporter().parseAsync(scene,{binary:false,onlyVisible:true});
embedSea(gltf);
await embedMaterials(gltf);
const out=new URL('../../public/environments/itlay/',import.meta.url);await mkdir(out,{recursive:true});const json=JSON.stringify(gltf);await writeFile(new URL('Itlay.gltf',out),json);
const cameras=[['Town',[9.8,4.3,19],[0,2.9,1]],['Harbor',[.8,2.8,40],[0,4,-8]],['Beach',[38,3.8,37],[58,.35,18]],['Alley',[.9,2.1,-29.5],[0,5.4,-50]],['Interior',[-57,-15.4,-4],[-58,-16.2,-13]],['Underwater',[75,-3,-33],[65,-5,-49]]];
const project={version:1,id:'itlay-environment-v1',name:'Itlay',duration:cameras.length*5,entities:[{id:'itlay-set',name:'Itlay environment',kind:'model',asset:'itlay-model',p:[center.x,bounds.min.y,center.z],r:[0,0,0],s:[size.y/24,size.y/24,size.y/24],modelHeight:24},...cameras.map(([name,p,target],i)=>({id:`itlay-camera-${i}`,name:`Itlay ${name}`,kind:'camera',asset:'Film Camera',p,r:[0,0,0],s:[1,1,1],target,focal:38,movement:'Static'}))],keys:[],clips:cameras.map(([name],i)=>({id:`itlay-shot-${i}`,track:'shot',name:`Itlay ${name}`,start:i*5,end:(i+1)*5,entity:`itlay-camera-${i}`})),assets:{'itlay-model':{name:'Itlay',type:'model',data:`data:model/gltf+json;base64,${Buffer.from(json).toString('base64')}`}},lighting:'Clear Day',grade:'Film',ratio:'9:16',quality:'Balanced',guides:false,safe:false,safeMargin:10};
await writeFile(new URL('Itlay.blockfilm',out),JSON.stringify(project));await writeFile(new URL('manifest.json',out),JSON.stringify({name:'Itlay',source:'https://www.youtube.com/shorts/CXrGLa5-69o',approximate:true,cast:false,seed:7391,bounds:{min:bounds.min.toArray(),max:bounds.max.toArray()},cameras:[...cameras,['Aerial',[171,158,181],[0,0,-104]]],outerBuildingCount,sha256:createHash('sha256').update(json).digest('hex')},null,2));console.log(`Built Itlay: ${scene.children.reduce((n,g)=>n+g.children.length,0)} merged meshes; ${(json.length/1e6).toFixed(2)} MB glTF.`);
