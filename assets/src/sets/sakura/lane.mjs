import {garden,landscape} from './garden.mjs';
import {writeSet,unit,handle} from './export.mjs';
// The street is an independent model. The shop occupies the lot centred on (0,0,0).
import {T,group,box,cyl,mesh,mat} from '../../../../tools/asset-kit.mjs';
import {readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir='sakura-lane',base='assets/sets/',out=base+dir+'/',root=group('Lane');
let g=root,seed=8137;
const rand=()=> (seed=seed*16807%2147483647)/2147483647,pick=a=>a[Math.floor(rand()*a.length)];
const {sin,cos,PI:pi}=Math;
const timber='603c33',ink='352630',bark='49313a',cedar='90543a',slate='394155',stone='76737a',brass='c38a50';
const greens=['395147','567342','83954b','385842'],pinks=['ffdde2','f7a5bd','ffd1d9','fff0ed','e988a9'];
const m=c=>typeof c==='string'?mat(c,'#'+c):c;
const glow=(c,k)=>mat('warm'+c,'#'+c,{glow:'#'+c,glowAmount:k});
const bulb=glow('ffbc63',1.6),glass=glow('ffbf78',.45);
const B=(x,y,z,w,h,d,c,r)=>box(g,w,h,d,x,y,z,m(c),r);
const C=(x,y,z,a,h,c,b=a,n=8,r)=>cyl(g,a,b,h,x,y,z,m(c),n,r);
const shapes=[new T.IcosahedronGeometry(1),new T.OctahedronGeometry(1)];
function tuft(x,y,z,w,h,d,c,f=0){
 const o=mesh(g,shapes[f],m(c),[x,y,z]);o.scale.set(w,h,d);o.rotation.y=rand()*pi;return o;
}
function line(p,q,a,c,b=a,n=6){
 const v=new T.Vector3(...q).sub(new T.Vector3(...p));
 const o=C(...p.map((x,i)=>(x+q[i])/2),b,v.length(),c,a,n);
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
}
function local(x,z,yaw,fn){
 const old=g;g=group('module',g,[x,0,z],[0,yaw,0]);fn();g=old;
}
function flowers(x,z,s){
 C(x,.18*s-.08,z,.31*s,.36*s,pick(['a65337','597271','916451']),.22*s);
 C(x,.27*s,z,.332*s,.062*s,brass);
 for(let j=0;j<9;j++){
 const a=j*2.4,y=(.4+rand()*.22)*s;
 tuft(x+cos(a)*s*.2,y,z+sin(a)*s*.2,s*.14,s*.23,s*.12,pick(greens),1);
 if(j%2)tuft(x+cos(a)*s*.2,y+s*.24,z+sin(a)*s*.2,s*.1,s*.082,s*.108,pick(['ffbc46','ffd894','dd5752']));
 }
}
function lantern(x,y,z){
 B(x,y,z,.34,.57,.34,bulb);
 for(let i of [-1,1]){
 B(x,y+i*.31,z,.44,.067,.44,ink);
 for(let j of [-1,1])B(x+i*.164,y,z+j*.164,.032,.61,.032,timber);
 }
 B(x,y,z,.36,.024,.36,cedar);
}
function roof(w,d,y,col){
 const rise=.37*d;
 for(const s of [-1,1]){
 B(0,y+rise/2,s*d/2,w,.16,d*1.073,col,[s*.354,0,0]);
 B(0,y-.09,s*d,w+.08,.21,.19,ink);
 B(0,y-.19,s*d,w,.045,.18,cedar);
 for(let j=0,n=Math.ceil(w/.32);j<=n;j++){
 let x=w*(j/n-.5);
 line([x,y+rise+.11,0],[x,y+.09,s*(d+.07)],.056,'535c70',.083);
 }
 for(let j=1;j<d/.48;j++)B(0,y+rise+.09-j*.1776,s*j*.48,w,.045,.073,slate);
 }
 line([-w/2-.14,y+rise+.16,0],[w/2+.14,y+rise+.16,0],.145,slate);
}
function window(x,y,w,h,warm){
 B(x,y,.072,w,h,.084,warm?glass:'50616a');
 for(let i=-4;i<=4;i++)B(x+i*w/8,y,.155,.042,h,.073,timber);
 for(let i=-2;i<=2;i++)B(x,y+i*h/4,.168,w+.13,.058,.092,ink);
 B(x,y-h/2-.06,.19,w+.27,.1,.36,cedar);
}
function house(x,z,rot,w,tall,i){
 local(x,z,rot,()=>{
 const h=tall?5.84:3.24,wall=pick(['ddc4a0','d3c5ae','b6aca0','f3dfbb']),frame=pick([timber,cedar,'55403a']);
 B(0,h/2-.04,-3,w,h+.12,6,wall);
 B(0,.37,-3,w+.14,.86,6.16,stone);
 for(const s of [-1,1]){
 for(let j=0;j<4;j++)B(s*(w/2+.016),h/2,-j*2,.144,h,.18,frame);
 for(let j=0;j<8;j++)B(s*(w/2+.06),.99,-j*.78,.1,1.37,.72,timber);
 B(s*(w/2+.02),h+.27,-3,.16,.57,4.52,frame);
 for(let j=0;j<12;j++)B(s*(w/2+.03),h+.5*(1.3-.37*Math.abs(2.75-j*.5)),-.25-j*.5,.17,1.35-.37*Math.abs(2.75-j*.5),.5,frame);
 }
 for(let a=-1;a<=1;a++)B(a*(w/2-.08),h/2,.09,.18,h,.24,frame);
 for(let j=0;j<w/.167-1;j++)B(-w/2+.1+j*.167,.62,.148,.145,1.05,.07,frame);
 for(const y of [.21,1.11,2.88,h-.12])B(0,y,.134,w,.134,.18,ink);
 for(let s of [-1,1]){
 const xx=s*(w*.25+.46);
 window(xx,1.81,w*.312,1.31,(i+s+3)%3!==0);
 if(tall){
 window(s*w*.247,4.38,w*.42,1.84,i%3!==0);
 for(let a=-6;a<=6;a++)B(s*w*.247+a*w*.034,3.78,.57,.052,.77,.061,frame);
 for(let y of [3.41,4.13])B(s*w*.247,y,.58,w*.462,.08,.1,ink);
 B(s*w*.247,3.37,.26,w*.47,.13,.7,timber);
 }
 }
 const panel=g.children.length;
 B(0,1.33,.2,1.86,2.62,.14,ink);
 B(0,1.61,.277,1.67,1.96,.04,i%3?glass:'47505b');
 for(let j=-7;j<=7;j++)B(j*.119,1.4,.316,.056,2.42,.063,frame);
 for(let y of [.32,.88,2.54])B(0,y,.34,1.86,.1,.1,timber);
 B(.72,1.36,.403,.037,.351,.062,brass);
 unit(g,panel,'House'+i+'_screen',[0,0,.2],'Backdrop panel');
 B(0,.047,.573,2.39,.255,1.03,'948c83');
 B(0,.18,.383,2.1,.14,.59,frame);
 B(0,2.94,.48,w+.23,.113,1.45,slate,[.25,0,0]);
 for(let j=0;j<w/.37;j++)B(j*.37-w/2+.1,3.01,.48,.072,.09,1.48,'52586a',[.25,0,0]);
 B(0,2.74,1.19,w+.27,.146,.12,ink);
 for(let s of [-1,1]){
 B(s*.99,1.53,.32,.14,2.67,.17,frame);
 B(s*(w/2-.16),1.4,.36,.096,2.93,.105,'635357');
 }
 B(1.27,2.53,.45,.055,.55,.057,ink);lantern(1.27,2.07,.45);
 B(-1.25,1.4,.27,.42,.48,.27,i%2?'a7362b':'426062');
 B(-1.25,1.48,.413,.31,.055,.02,ink);B(-1.25,1.32,.413,.21,.084,.02,'ebdcc1');
 for(let j=0;j<3;j++)flowers((i%2?1:-1)*(1.69+j*.73),.72,.78+rand()*.45);
 if(i%2===0){
 for(let j=0;j<3;j++)B(-2.6,.39,.46+j*.18,2.1,.105,.162,cedar);
 for(let a of [-3.36,-1.84])B(a,.15,.64,.14,.46,.47,ink);
 }
 if(i%3===1){
 for(let j=0;j<4;j++)B((j-1.5)*.433,2.3,.47,.418,.66,.045,'274761');
 }
 for(let side of [-1,1]){
  line([side*(w/2-.28),2.17,.17],[side*(w/2-.28),2.744,1.12],.065,frame);
  for(let j=0;j<4;j++)B(side*(w/2-.17),.36+.61*j,.36,.147,.062,.152,brass);
  if(tall){
   for(let j=0;j<3;j++)line([side*(1.05+j*1.11),3.01,.2],[side*(1.05+j*1.11),3.37,.62],.047,frame);
   B(side*2.37,3.56,.57,1.66,.28,.35,cedar);
   for(let j=0;j<10;j++){
    const f=side*2.37+(j-4.5)*.149;
    mesh(g,shapes[0],m(greens[(i+j)%4]),[f,3.74+.07*sin(j*6.8),.65]).scale.set(.17,.164,.228);
    mesh(g,shapes[0],m(['eab45e','d55957','fff2c7'][i%3]),[f,3.82+.07*sin(j*6.8),.798]).scale.set(.062,.058,.067)
   }
  }
 }
 if(i===1||i===5){
  for(let j=0;j<3;j++){
   const x=-3.11+j*.51;
   C(x,.36,.61,.218,.76,cedar,.23);
   for(let y of [.12,.62])C(x,y,.61,.236,.043,ink);
   C(x,.747,.61,.193,.017,brass)
  }
 }
 if(i===2||i===4){
  line([-3,5.32,.64],[2.95,5.32,.64],.016,ink);
  for(let j=0;j<4;j++){
   const x=-2.26+1.18*j;
   B(x,4.911,.66,.93,.812,.039,['ece1bf','537680','914641','d2a471'][j],[.057,.022,0]);
   for(let k of [-1,1])B(x+k*.36,5.314,.675,.048,.118,.06,brass)
  }
 }
 // Rear lattice and service eaves finish the silhouettes seen over the canopy.
 local(0,-6,pi,()=>{
  for(let k of [-1,1]){
   window(k*w*.237,1.81,w*.294,1.19,false);
   if(tall)window(k*w*.237,4.34,w*.281,1.27,i%2===1);
  }
  B(0,2.72,.385,w+.25,.12,1.04,slate,[.23,0,0]);
  for(let a=-2;a<=2;a++)B(a*w*.241,h/2,.08,.131,h,.146,frame);
  for(let y of [.41,1.01,2.77,h-.19])B(0,y,.132,w,.115,.138,frame);
  for(let j=0;j<16;j++)B(-w/2+.245+j*w/16,.657,.071,w/16-.018,.738,.081,frame)
 });
 // Roofline variety, rain gutters and runs of clay end caps.
 if(i%3!==2){
  const px=i%2?-w*.31:w*.32;
  B(px,h+1.379,-3.89,.54,1.31,.69,'745447');
  B(px,h+2.03,-3.89,.69,.13,.86,slate);
  for(let j of [-1,1])C(px,h+2.217,-3.89+.165*j,.115,.287,'715344');
 }
 for(let j=0;j<4;j++){
  const x=-w/2+.64+j*.333;
  line([x,2.98,.21],[x,2.773,1.202],.024,brass);
 }
 for(let a of [-1,1]){
  line([-w/2-.45,h-.125,-3+a*3.82],[w/2+.45,h-.125,-3+a*3.82],.076,'5d504f');
  for(let j=0;j<16;j++){
   const z=-3+a*(.44+(j%6)*.54),x=-w*.46+((j*2.92+i*1.22)%(.89*w));
   mesh(g,shapes[0],m(greens[(i+j)%4]),[x,h+1.49-.37*Math.abs(z+3),z],[a*.352,0,0]).scale.set(.11+.061*(j%4),.034,.129);
  }
 }
 local(0,-3,0,()=>roof(w+.87,3.71,h,pick([slate,'41495d','484353'])));
 });
 handle(root.children.at(-1),"Residence_"+i);
}
// Three facades on the shop side, four opposite, one at the turn.
house(14.3,4.38,0,8.1,true,0);house(23.9,3.73,0,7.85,false,1);house(34,4.35,0,8.7,true,2);
house(-7,15.35,pi,8.6,false,3);house(4.1,16.32,pi,8.2,true,4);
house(15.9,15.21,pi,8.8,false,5);house(28.6,15.65,pi,9.35,true,6);
seed=1696312407; // Preserve the original street seed after replacing the end facade.
// Continuous stone walk. Match the shop apron seams and keep the centre level.
B(15,-.525,9,65,.74,29,'606d4d');
for(let j=0;j<10;j++)for(let i=13;i<=43;i++)
 B(i+(j%2)*.26,-.165,5.67+j*.774,.986,.17,.76,pick(['948586','a89a92','97898a','b3a196','928381']));
for(const s of [-1,1]){
 const z=s<0?5.13:13.17;
 B(14,-.119,z,53,.11,.43,'38363f');
 for(let x=-12;x<41;x++){
 B(x,-.065,z+s*.234,.989,.17,.172,stone);
 if(x%4===0)for(let j=0;j<10;j++)B(x-.45+j*.1,-.026,z,.041,.034,.342,'54555c');
 B(x,-.148,z+s*.906,.995,.131,1.19,pick(['a29588','968b7d','958675']));
 }
}
for(let x of [14.3,23.9,34,4.1,-7,15.9,28.6])B(x,-.048,x===14.3||x===23.9||x===34?5.17:13.22,2.13,.092,.86,'b7a696');
function wall(x,z,n,rot=0){
 local(x,z,rot,()=>{
 for(let j=0;j<n;j++){
 for(let h=0;h<3;h++)B(j*.72+(h%2)*.117,.068+h*.29,0,.697,.273,.48,pick(['69646a','7e7473','696974','908580']),[0,rand()*.07,0]);
 B(j*.72,.847,0,.728,.109,.57,stone);
 for(let t=0;t<5;t++)B(j*.72-.3+t*.144,1.27,0,.123,.83,.078,j%3?timber:cedar);
 if(j%3===0)B(j*.72,1.32,0,.13,1.02,.193,ink);
 for(let k=0;k<3;k++)tuft(j*.72+rand()*.46,.13,.31,.28,.24+rand()*.34,.23,pick(greens));
 }
 B((n-1)*.36,1.71,0,n*.72,.093,.19,ink);
 });
}
wall(17.65,4.94,6);wall(26.2,4.99,8);wall(36.78,5.03,9);
wall(1.35,14.28,7,pi);wall(13.35,14.1,12,pi);wall(26,14.03,10,pi);wall(40.6,14.27,13,pi);
wall(-11.7,13.74,15,pi/2);
function cherry(x,z,h,side){
 const p=(a,b,c)=>[x+a*h,b*h,z+c*h*side];
 const knee=p(-.24,1.45,.14);
 line(p(0,-.25,0),knee,.344*h,bark,.226*h,8);
 for(let j=0;j<5;j++){
 const a=j*2.4;
 line(p(.52*sin(a),-.06,.47*cos(a)),p(-.08,.52,.04),.088*h,bark,.18*h);
 const mid=p(.96*sin(a),2.31+rand()*.71,.84*cos(a)+.47);
 line(knee,mid,.165*h,bark,.097*h);
 for(let k=-1;k<=1;k++){
 const t=a+k*.57,len=1.57+rand()*.94;
 const top=p(sin(t)*len,3.04+rand()*1.38,cos(t)*len+.66);
 line(mid,top,.094*h,bark,.041*h);
 for(let u=0;u<8;u++){
 const r=(.32+rand()*.47)*h,X=top[0]+(rand()-.5)*1.49*h,Y=top[1]+(rand()-.5)*.97*h,Z=top[2]+(rand()-.5)*1.63*h;
 tuft(X,Y,Z,r,.67*r,r,pick(pinks));
 for(let v=0;v<3;v++){
 const f=v*2.4+u;
 tuft(X+sin(f)*r*.84,Y-r*.36,Z+cos(f)*r*.78,.151,.112,.148,pick(pinks),1);
 }
 }
 }
 }
}
for(const [x,z,h] of [[-9.4,12,1.3],[-2.35,12.32,1.47],[8.68,12.26,1.5],[19.2,12.41,1.37],[30.91,12.33,1.58],[38.56,12.44,1.32],[10.3,5.91,1.15],[20.57,5.85,1.47],[28.94,5.84,1.22],[38,5.72,1.57]]){
 cherry(x,z,h,z>9?-1:1);
 for(let j=0;j<11;j++){
 let a=j*pi*2/11;
 tuft(x+.66*sin(a),-.03,z+.61*cos(a),.26,.15,.27,pick([stone,'937e7b','737268']));
 }
 for(let i=0;i<117;i++){
 let a=i*2.4,r=rand()*2.3;
 B(x+r*sin(a),-.072+rand()*.003,z+r*cos(a),.045+rand()*.063,.004,.042,pick(pinks),[0,a,0]);
 }
}
for(let i=0;i<880;i++)B(11+rand()*31,-.075+rand()*.004,5.7+rand()*7,.056+rand()*.039,.004,.047,pick(pinks),[0,rand()*6,0]);
// Flower sprays along the inner canopy. Branches stay above head height.
for(const [x,z] of [[-2.35,12.32],[8.68,12.26],[19.2,12.41],[30.91,12.33],[38.56,12.44],[10.3,5.91],[20.57,5.85],[28.94,5.84],[38,5.72]]){
 const side=z>9?-1:1;
 for(let a of [-1,1]){
 const branch=[x+a*1.27,3.68,z+side*1.05];
 line([x-.25,2.49,z+.16*side],branch,.085,bark,.046);
 for(let t=0;t<6;t++){
 const end=[branch[0]+a*rand()*1.14,3.25+rand()*.79,branch[2]+side*rand()*.93];
 line(branch,end,.031,bark,.013,4);
 for(let n=0;n<5;n++){
 const u=end[0]+rand()*.4-.2,v=end[1]+rand()*.38-.19,w=end[2]+rand()*.36-.18;
 const r=.044+rand()*.047,col=pick(['ffe9ed','ffcade','fff3f0']);
 for(let j=0;j<5;j++){
 let q=j*pi*.4;
 tuft(u+sin(q)*r,v+cos(q)*r,w+sin(q)*r*.64,r*.79,r*.76,r*.71,col,1);
 }
 tuft(u,v,w,r*.61,r*.56,r*.81,'ff9a7e',1);
 }
 }
 }
}
// Utility poles, ceramic insulators and sagging service lines.
const poles=[-10,3.2,16.8,27.2,40.4];
for(const [i,x] of poles.entries()){
 C(x,3.87,12.84,.092,8,'63545a',.163);
 for(let j=0;j<6;j++)C(x,.32+j*.177,12.84,.171,.17,j%2?ink:'dca74b');
 B(x,7.47,12.84,.142,.114,2.75,'444454');
 B(x+.16,5.88,12.97,.43,.72,.49,'82828c');
 for(let z of [11.65,12.42,13.21,14.04]){
 C(x,7.62,z,.074,.29,'adb3b5');
 if(i===0)continue;
 const p=t=>[poles[i-1]+(x-poles[i-1])*t,7.74-3.31*t*(1-t),z];
 for(let j=0;j<12;j++)line(p(j/12),p((j+1)/12),.019,ink,.019,4);
 }
 line([x,3.92,12.84],[x,4.34,11.7],.049,ink);
 B(x,4.29,11.68,.38,.12,.68,slate);B(x,4.2,11.68,.32,.087,.58,bulb);
}
function bike(x,z,angle,col){
 local(x,z,angle,()=>{
 for(let k of [-1,1]){
 const a=k*.61;
 for(const [r,t,c] of [[.373,.042,ink],[.337,.012,'c9bcb0']])
 mesh(g,new T.TorusGeometry(r,t,6,28),m(c),[a,.33,0]);
 for(let j=0;j<12;j++)line([a,.33,0],[a+.345*sin(j*pi/6),.33+.345*cos(j*pi/6),0],.006,'a6adae',.006,4);
 }
 const pts=[[-.61,.33,0],[-.18,.88,0],[0,.32,0],[.47,.92,0],[.61,.33,0]];
 for(const [a,b] of [[0,1],[1,2],[2,0],[2,3],[3,4],[1,3]])line(pts[a],pts[b],.029,col);
 B(-.21,.94,0,.33,.084,.216,ink);
 line(pts[3],[.42,1.17,0],.019,stone);B(.42,1.17,0,.063,.055,.54,ink);
 B(.74,.85,0,.37,.038,.42,timber);
 for(let k=0;k<=4;k++)for(let s of [-1,1]){
 B(.74,.85+k*.063,s*.21,.38,.023,.024,brass);
 B(.74+s*.18,.85+k*.063,0,.021,.024,.42,brass);
 }
 line([0,.32,0],[-.18,-.08,.24],.018,ink);
 });
 handle(root.children.at(-1),'Bicycle_'+Math.round(x),'Move on ground');
}
bike(17.08,5.65,.13,'50868c');bike(6.25,13.73,-.12,'aa3c36');bike(24.52,13.44,.18,'456378');
// Lamps and garden details at the turn
const lights=[];
for(const x of [3.2,16.8,27.2,40.4])lights.push({name:'Street lamp '+x,p:[x,3.95,11.65],power:15,color:'#ffcd8b'});
for(const x of [9.21,18.63,26.86,36.34]){
 B(x,1.36,5.68,.15,2.88,.15,timber);C(x,.22,5.68,.205,.62,stone);
 lantern(x,2.93,5.68);C(x,3.32,5.68,.085,.194,slate,.47,4,[0,.785,0]);
 lights.push({name:'Path light '+x,p:[x,2.93,5.93],power:9,color:'#ff9851'});
}
// Spill from the lighted windows along Liam's walk.
lights.push({name:'Warm window return',p:[20.86,2.64,7.48],power:5.2,color:'#ffca93'});
for(let i=0;i<85;i++){
 const x=-11+rand()*55,z=pick([1.6,17.7]);
 if(z<5&&x>-6.6)continue;
 if(z>15&&[-7,4.1,15.9,28.6].some(a=>Math.abs(x-a)<6))continue;
 tuft(x,.88,z,1.57,1+rand()*2,1.3,pick(greens));
}
for(const [x,z] of [[-13,9],[41,2],[42,17],[35,20],[-12,15],[23,20]]){
 for(let i=0;i<8;i++){
 let a=x+rand()*4-2,b=z+rand()*4-2,h=3+rand()*5;
 C(a,h/2,b,.065,h,bark,.173);
 for(let j=0;j<4;j++)C(a,h*(.51+.153*j),b,0,h*.48,pick(['334745','3a5451','496557']),1.54-.21*j);
 }
}
// Distant silhouettes visible only through gaps, no extra village blocks.
for(let i=0;i<12;i++){
 const a=pi*i/6;
 tuft(14+(i===0?74:55)*cos(a),-3,9+47*sin(a),20,10+rand()*9,16,pick(['8c93aa','a2a1b4','78899c']));
}
garden(root,false);
const shopDir='sakura-noodles';
const shop=JSON.parse(readFileSync(base+shopDir+'/set.json'));
const home=JSON.parse(readFileSync(base+'sakura-home/set.json'));
const marks={...shop.marks,...home.marks};
const route=[[0,5],[0,6.65],[.9,8.19],[3.5,8.99],[8,9.18],[13.5,9.22],[18.5,9.1],[23.6,8.88],[28.3,8.8],[33.5,9],[37.7,9.15],[39.75,9.22],[40.72,9.22]];
for(const [i,[x,z]] of route.entries())marks['home_'+String(i).padStart(2,'0')]={p:[x,i?-.08:0,z],note:'Walk home in increasing order'};
const cameras={...home.cameras,...shop.cameras,
 front:{p:[.24,1.62,12.25],target:[0,2.21,5],focal:52},
 spring:{p:[-4.74,1.55,12.93],target:[-.22,2.42,5],focal:55},
 dusk:{p:[.4,1.62,12.2],target:[0,2.04,4.91],focal:49},
 duskEntrancePortrait:{p:[.31,1.52,12.25],target:[0,2.17,4.96],focal:65},
 aerial:{p:[-6,17.5,25],target:[14,1,8],focal:54},
 hillView:{p:[35.2,10.3,22.4],target:[11.3,3,8],focal:54},
 duskWalkPortrait:{p:[21,1.44,9.55],target:[34.3,1.64,9.04],focal:64},
 crossing:{p:[11.61,1.48,11.33],target:[16.14,2.1,4.35],focal:58},
 portrait:{p:[10.95,1.45,8.97],target:[24.7,2.1,9.23],focal:69},
 duskPortrait:{p:[8.25,1.46,10.61],target:[2.19,1.66,7.25],focal:66},
 lane:{p:[.08,1.6,8.58],target:[18,2.65,9.35],focal:54},
 shopView:{p:[7.87,1.76,11.43],target:[.35,2.03,5.85],focal:52},
 duskReceipt:{p:[12.1,1.57,9.56],target:[1.1,1.73,7.04],focal:46},
 walk:{p:[13,1.62,9.25],target:[27,2.06,9.58],focal:53},
 duskHome:{p:[22.58,1.44,9.34],target:[38,1.93,9.16],focal:48},
 gate:{p:[32.16,1.63,9.6],target:[42,1.82,10.8],focal:51}
};
// Check the entire route with a 1.1 m wide, 2.15 m tall clearance envelope.
root.updateMatrixWorld(true);
const blockers=[];
root.traverse(o=>{
 if(!o.isMesh)return;
 const bounds=new T.Box3().setFromObject(o);
 if(bounds.max.y>.04&&bounds.min.y<2.12)blockers.push(bounds);
});
for(let i=1;i<route.length;i++)for(let j=0;j<=60;j++){
 const [x,z]=route[i].map((a,k)=>route[i-1][k]+(a-route[i-1][k])*j/60);
 const hit=blockers.find(t=>t.min.x<x+.55&&t.max.x>x-.55&&t.min.z<z+.55&&t.max.z>z-.55);
 assert(!hit,JSON.stringify({x,z,hit}));
}
landscape(root);
const set=await writeSet({dir,name:'Sakura Lane · Walk Home',tags:['rural Japan','spring','street','ep8'],notes:'Shop at origin, walk east via home_00 to home_12.',lighting:'Clear Day',marks,cameras,root});
const models=[...set.models];
for(const model of shop.models.slice(0,1)){
 copyFileSync(base+shopDir+'/'+model.file,out+model.file);
 models.push(model);
}
for(const model of home.models){
 copyFileSync(base+home.dir+'/'+model.file,out+model.file);
 models.push(model);
}
writeFileSync(out+'set.json',JSON.stringify({...set,models,lights:[...shop.lights,...home.lights,...lights],triangles:set.triangles+(shop.primaryTriangles??shop.triangles)+home.triangles,bytes:set.bytes+(shop.primaryBytes??shop.bytes)+home.bytes},null,2));

// Include the lane as a removable backdrop beyond the storefront for both standalone shops.
for(const name of [shopDir,'sakura-noodles-closing']){
 const folder=base+name+'/',data=JSON.parse(readFileSync(folder+'set.json'));
 data.primaryTriangles??=data.triangles;data.primaryBytes??=data.bytes;
 data.models=[data.models[0],set.models[0]];
 data.triangles=data.primaryTriangles+set.triangles;data.bytes=data.primaryBytes+set.bytes;
 copyFileSync(out+set.models[0].file,folder+set.models[0].file);
 writeFileSync(folder+'set.json',JSON.stringify(data,null,2))
}
