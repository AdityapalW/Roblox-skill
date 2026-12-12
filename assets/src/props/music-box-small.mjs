// Grandpa’s walnut music box, also placed on Max's shelf. Original dancer and winding marks are preserved.
import { T, mat, group, box, soft, cyl, mesh, writeProp } from '../../../tools/asset-kit.mjs';

const walnut=mat('art:lullaby-walnut','#805936',{rough:.61});
const molding=mat('Oiled bevels','#55311e',{rough:.55});
const edge=mat('Burnished walnut edge','#8d5c33',{rough:.48});
const felt=mat('Worn burgundy velvet','#512630',{rough:1});
const brass=mat('Patinated brass','#a1783e',{metal:.62,rough:.44});
const polish=mat('Brass wear on raised edges','#d8ae62',{metal:.64,rough:.29});
const steel=mat('Blue-black tuned steel teeth','#6c716d',{metal:.65,rough:.39});
const dark=mat('Dark recessed joints','#36261d',{rough:.81});
const ivory=mat('Faded ivory maker cartouche','#c9b28a',{rough:.84});
const g=group('music-box-small');

function screw(parent,x,y,z,front=false){
  cyl(parent,.0025,.0025,.0008,x,y,z,polish,10,front?[Math.PI/2,0,0]:undefined);
  if(front)box(parent,.003,.0007,.0004,x,y,z+.0005,dark,[0,0,.35]);
  else box(parent,.003,.0004,.0007,x,y+.0005,z,dark,[0,.35,0]);
}

soft(g,.300,.129,.217,0,.079,0,walnut,.012);
soft(g,.320,.020,.240,0,.010,0,molding,.004);
soft(g,.320,.020,.240,0,.140,0,molding,.004);
soft(g,.314,.004,.231,0,.1485,0,edge,.0017);
for(const y of [.021,.117]){
  box(g,.281,.0013,.002,0,y,.109,polish);
  for(const x of [-.150,.150])box(g,.0016,.0013,.196,x,y,0,brass);
}
soft(g,.244,.005,.181,0,.151,0,felt,.0015);
soft(g,.079,.034,.007,0,.082,.111,brass,.005);
soft(g,.058,.020,.010,0,.082,.113,ivory,.004);
for(const s of [-1,1])screw(g,s*.030,.082,.118,true);
for(const x of [-.138,.138])for(const z of [-.098,.098])cyl(g,.015,.013,.008,x,.004,z,molding,14);
const lid=group('Hinged lid',g,[0,.24,-.115],[-.25,0,0]);
soft(lid,.30,.20,.020,0,0,0,walnut,.010);
soft(lid,.279,.181,.004,0,0,.010,molding,.007);
soft(lid,.251,.151,.006,0,0,.014,felt,.005);
for(const x of [-.084,.084]){
  box(g,.037,.004,.023,x,.147,-.091,brass);
  cyl(g,.004,.004,.035,x,.154,-.105,brass,14,[0,0,Math.PI/2]);
  screw(g,x-.010,.150,-.085);
  screw(g,x+.010,.150,-.085);
}
for(const x of [-.121,.121])for(const y of [-.066,.066]){
  screw(lid,x,y,.019,true);
}
const barrel=group('Pinned cylinder and tuned comb',g,[.077,.159,-.034]);
cyl(barrel,.013,.013,.078,-.025,.002,0,brass,24,[0,0,Math.PI/2]);
for(const x of [-.066,.016])cyl(barrel,.016,.016,.004,x,.002,0,polish,20,[0,0,Math.PI/2]);
for(let i=0;i<28;i++){
  const x=-.062+i*.0028;
  const a=((i*13)%17)/17*Math.PI*2;
  const pin=cyl(barrel,.00065,.00065,.0038,x,.002+Math.sin(a)*.013,Math.cos(a)*.013,brass,6);
  pin.rotation.x=Math.PI/2-a;
}
box(barrel,.081,.0032,.015,-.023,.001,.024,steel);
for(let i=0;i<23;i++)box(barrel,.0019,.0018,.020+(i%7)*.001,-.060+i*.0034,.002,.020,steel);
cyl(g,.045,.045,.012,0,.162,.01,brass,36);
mesh(g,new T.TorusGeometry(.038,.0013,7,36),polish,[0,.167,.01],[-Math.PI/2,0,0]);
cyl(g,.010,.010,.017,.151,.070,0,brass,18,[0,0,Math.PI/2]);
cyl(g,.0065,.0065,.073,.185,.070,0,polish,16,[0,0,Math.PI/2]);
for(const y of [.049,.091]){
  const hoop=mesh(g,new T.TorusGeometry(.016,.0035,9,32),brass,[.225,y,0],[0,Math.PI/2,0]);
  hoop.scale.y=1.24;
}
box(g,.012,.001,.001,.225,.07,0,brass);
box(g,.0004,.0004,.0004,0,.339165,-.14922,edge);

await writeProp({ id:'music-box-small',label:'Grandpa’s walnut music box',tags:['music box','wooden','walnut','mechanism','grandpa'],
  notes:'Front +Z. Open velvet-lined lid, brass pinned cylinder, steel comb and butterfly winding key. Original dancer stage top [0,.168,.01] preserved.',
  root:g });
