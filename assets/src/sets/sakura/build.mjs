import {garden} from './garden.mjs';
import {dressing} from './shop-details.mjs';
import {writeSet,unit,handle} from './export.mjs';
import {T,group,box,cyl,mesh,plane,mat} from '../../../../tools/asset-kit.mjs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {writeFileSync,readFileSync} from 'node:fs';
const closing=process.argv.includes('--closing');
const dir=closing?'sakura-noodles-closing':'sakura-noodles',root=group(dir),marks={},lights=[],pi=Math.PI;
let seed=871;
const rnd=()=> (seed=seed*16807%2147483647)/2147483647, pick=a=>a[Math.floor(rnd()*a.length)];
const wood='62372c',dark='39222a',cedar='9e5436',gold='e1a55f',cream='ffe0ac',blue='193953',tile='354057',red='ad3023',green='527247';
const M=c=>typeof c==='string'?mat(c,'#'+c):c;
const lit=(c,n)=>mat('lit'+c,'#'+c,{glow:'#'+c,glowAmount:n});
const b=(x,y,z,w,h,d,c,r)=>box(root,w,h,d,x,y,z,M(c),r);
const cy=(x,y,z,a,h,c,q=a,n=12,r)=>cyl(root,a,q,h,x,y,z,M(c),n,r);
const blob=(x,y,z,w,h,d,c,n=0)=>{let o=mesh(root,new T.IcosahedronGeometry(1,n),M(c),[x,y,z]);o.scale.set(w,h,d);o.rotation.y=rnd()*6;return o};
function stick(p,q,s,c,end=s,n=8){
 let a=new T.Vector3(...p),v=new T.Vector3(...q).sub(a),mid=a.addScaledVector(v,.5);
 let o=cy(...mid.toArray(),end,v.length(),c,s,n);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
}
const art=(name,x,y,z,w,h,ry=0)=>{
 const uv=plane(root,w,h,x,y,z,mat(name==='chef'?'art:s8-chef':'art:sakura-'+name,'#ffffff'),[0,ry,0]).geometry.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i));
};
const mark=(id,x,y,z,note)=>marks[id]={p:[x,y,z],note};
function lamp(x,y,z,s=1,white=false){
 const mount=root.children.length;
 const col=white?lit('ffbb61',.7):lit('ff481c',.62);
 stick([x,y,z],[x,3.52,z],.018,dark);
 for(let i=-6;i<=6;i++){
  let rad=s*(.29-.0029*i*i);
  cy(x,y+i*.061*s,z,rad,.059*s,col,rad,20);
  cy(x,y+(i+.48)*.061*s,z,rad,.007*s,white?cedar:red,rad,20)
 }
 for(const k of [-1,1])cy(x,y+k*.42*s,z,.17*s,.078*s,dark);
 unit(root,mount,'Lantern_'+Math.round(x*100)+'_'+Math.round(z*100),[x,3.52,z],'Swing local Z ±0.04 rad');
}
const light=(name,p,power,color='#ffb367')=>lights.push({name,p,power,color});
function plant(x,y,z,s){
 cy(x,y+.23*s,z,.27*s,.46*s,pick([cedar,blue,wood]),.185*s);
 cy(x,y+.44*s,z,.292*s,.07*s,gold);cy(x,y+.48*s,z,.24*s,.02*s,dark);
 for(let j=0;j<17;j++){
  const a=j*2.4,l=s*(.28+rnd()*.36),p=[x+Math.cos(a)*l*.55,y+.45*s+l*.65,z+Math.sin(a)*l*.55];
  const o=blob(...p,s*.095,l*.62,s*.068,pick([green,'77954f','355641','adc35e']));
  o.rotation.set(.8,a,0,'YXZ');
 }
}
// Shop module. Front faces +Z.
b(0,-.2,0,9.4,.3,10.4,'5f5353');
for(let i=0;i<36;i++)b(-4.375+i*.25,-.05,0,.248,.1,10,pick(['b57047','a66240','b8764b','ae6841']));
b(0,1.9,-5,9,.1+3.7,.17,cream);
b(0,3.79,0,9,.15,10,wood);
for(let i=-4;i<=4;i+=2)b(0,3.57,i,9.3,.23,.2,dark);
for(const k of [-1,1]){
 b(k*4.5,1.84,0,.16,3.68,10,cream);
 b(k*4.39,.62,0,.1,1.24,10,wood);
 for(let i=-5;i<=5;i++)b(k*4.33,1.85,i,.15,3.7,.11,dark);
 for(const y of [1.2,3.15])b(k*4.29,y,0,.17,.1,10,cedar);
 for(const z of [-2.5,.5,3.5]){
  b(k*4.25,2.17,z,.06,1.69,2.72,lit('ffcc87',.26));
  for(let i=-4;i<=4;i++)b(k*4.2,2.17,z+i*.33,.06,1.72,.035,wood);
  for(let i=-2;i<=2;i++)b(k*4.19,2.17+i*.41,z,.07,.04,2.76,wood);
 }
 // Shop windows and sliding entrance
 const X=k*2.8;
 b(X,.48,5,3.4,.96,.16,wood);
 for(let i=-8;i<=8;i++)b(X+i*.194,.5,5.1,.16,.88,.07,i%2?cedar:wood);
 for(let i=-4;i<=4;i++)b(X+i*.417,2.12,5,.055,2.22,.14,wood);
 for(const y of [.12,1,2.65,3.12])b(X,y,5,3.5,.095,.26,dark);
 for(const x of [1.08,4.47])b(k*x,1.85,5,.21,3.7,.35,dark);
 const doorStart=root.children.length;
 b(k*1.53,1.41,5.23,1.01,2.82,.09,cedar);
 for(let j=-3;j<=3;j++)b(k*1.53+j*.114,1.45,5.31,.055,2.7,.08,dark);
 for(const y of [.1,1.12,2.75])b(k*1.53,y,5.35,.88,.1,.1,wood);
 b(k*1.19,1.36,5.39,.05,.36,.06,gold);
 unit(root,doorStart,k<0?'ShopLeft':'ShopRight',[k*1.53,0,5.23],'Close along X by '+(-k*1.025)+' m');
 for(const x of [2.32,3.18,4.04])plant(k*x,1.06,5.26,.47);
 b(k*3.1,1,5.26,2.48,.095,.52,cedar);
 lamp(k*1.64,2.37,5.74,1.23);light('Door '+k,[k*1.64,2.39,5.95],6);
 plant(k*1.81,-.08,5.99,.96);plant(k*4.25,-.08,5.96,1.47);
 plant(k*3.7,-.08,6.26,.83);
 // Long tiled roof, ridge along X
 const slope=.355;
 b(0,4.7,k*2.75,10.2,.21,5.92,tile,[k*slope,0,0]);
 for(let i=-19;i<=19;i++){
  let x=i*.264;
  stick([x,5.86,0],[x,3.72,k*5.55],.08,pick(['485269','505970','3c465b']),.099);
  cy(x,3.72,k*5.56,.061,.031,'788193',.061,10,[pi/2,0,0]);
 }
 for(let i=1;i<=12;i++)b(0,5.84-i*.17,k*i*.44,10.25,.04,.074,'293548',[k*slope,0,0]);
 b(0,3.52,k*5.48,10.32,.23,.21,dark);
 for(let i=-10;i<=10;i++)b(i*.469,3.44,k*5.24,.13,.15,.82,cedar,[k*slope,0,0]);
 for(let i=0;i<36;i++)b(k*4.49,3.73+(1.88-Math.abs(i-17.5)*.104)/2,(i-17.5)*.277,.14,1.88-Math.abs(i-17.5)*.104,.275,wood);
}
stick([-5.3,5.92,0],[5.3,5.92,0],.17,tile);
b(0,3.32,5,9,.51,.24,wood);
b(0,3.53,5.71,4.54,1,.14,cedar);art('sign',0,3.53,5.79,4.42,.92);
stick([-1.33,3,5.48],[1.33,3,5.48],.04,gold);
for(let i=-2;i<=2;i++){
 const panel=root.children.length;
 b(i*.496,2.659,5.48,.48,.69,.043,blue);art('crest',i*.496,2.64,5.505,.47,.47);
 b(i*.496,2.35,5.508,.48,.018,.01,cream);
 unit(root,panel,'Noren_'+(i+3),[i*.496,3,5.48],'Pitch local X at rail');
}
b(-4.88,2.26,5.55,.75,2.25,.05,red);art('flag',-4.88,2.26,5.58,.75,2.25);
b(-4.78,3.43,5.55,1.28,.07,.09,dark);b(-4.3,3.28,5.3,.1,.37,.68,dark);
b(0,-.065,5.52,2.62,.13,1.12,'948880');
mark('door',0,0,5,'Open entrance');mark('queue',0,-.08,6.6,'Queue extends east');
// Dining room
function condiments(x,y,z){
 b(x,y+.025,z,.34,.05,.65,dark);
 cy(x,y+.18,z,.09,.26,red,.11);cy(x,y+.33,z,.067,.063,dark);
 cy(x,y+.16,z-.21,.105,.25,blue);
 for(let i=0;i<10;i++)stick([x,y+.14,z-.21],[x+rnd()*.17-.085,y+.47+rnd()*.09,z-.3+rnd()*.18],.009,gold);
 cy(x,y+.112,z+.19,.069,.135,cream);cy(x,y+.192,z+.19,.07,.033,red);
}
for(const k of [-1,1])for(let i=0;i<3;i++){
 const x=k*2.56,z=3.73-i*2.16,id=k===-1&&!i?'liam':'table'+(i+(k===1?4:1));
 const top=root.children.length;
 b(x,.84,z,1.48,.12,1.32,wood);b(x,.925,z,1.53,.05,1.37,'e69653');
 b(x,.415,z,.21,.83,.21,dark);b(x,.044,z,.83,.088,.8,dark);
 const tray=root.children.length;
 condiments(x,.95,z-.343);
 if(closing&&id!=='liam')root.remove(...root.children.slice(tray));else unit(root,tray,id+'_tray',[x,.95,z-.343],'Lift tray');
 if(closing&&id==='liam'){
  const raw=readFileSync('assets/props/noodle-bowl.glb');
  const {scene}=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
  for(const side of [-1,1]){
   const name=side<0?'LiamBowl':'LunaBowl',o=handle(group(name,root,[x+side*.396,.951,z+.164]),name,'Separate service bowl');
   const bowl=scene.clone();bowl.scale.setScalar(1.32);bowl.rotation.y=side*1.27;
   const bounds=new T.Box3().setFromObject(bowl);
   bowl.position.y=-bounds.min.y;
   bowl.traverse(m=>{if(m.isMesh&&!m.material.name)m.material.name='Ceramic'+m.material.id});
   const pair=handle(group(name+'Chopsticks',bowl,[.06,.15,.02]),name+'Chopsticks','Lift chopsticks');
   const pieces=[];bowl.traverse(m=>{if(m.isMesh)pieces.push(m)});
   for(const part of pieces){
    if(part.material.name==='ep8-chopstick'){pair.attach(part);continue}
    if(part.material.name==='ep8-bowl-red')part.material=mat('Lacquer','#364e54',{rough:.28});
   }
   const soup=mat('Shoyu','#c07936',{rough:.18});
   cyl(bowl,.138,.137,.004,0,.126,0,soup,36);
   for(let j=0;j<6;j++){
    const curve=[];
    for(let t=0;t<20;t++)curve.push(new T.Vector3(-.093+t*.009,.13+.003*Math.sin(t+j),-.051+.014*j+.013*Math.cos(t*.86+j)));
    mesh(bowl,new T.TubeGeometry(new T.CatmullRomCurve3(curve),22,.004,5),mat('EggNoodles','#f6d58b'));
   }
   for(let j=0;j<12;j++)mesh(bowl,new T.TorusGeometry(.009,.003,4,10),mat('Onion','#408249'),[.057+.032*Math.sin(j*1.8),.137,.044+.029*Math.cos(j*2.5)],[pi/2,0,0]);
   mesh(bowl,new T.SphereGeometry(.042,18,10),mat('EggWhite','#fff4d6'),[-.056,.135,.055]).scale.set(.97,.43,1.19);
   mesh(bowl,new T.SphereGeometry(.024,14,9),mat('EggGold','#ff9a25'),[-.056,.152,.052]).scale.y=.45;
   for(let j=0;j<2;j++)box(bowl,.05,.061,.005,-.039+.046*j,.152,-.089,mat('Nori','#28423b'),[-.33,0,.11]);
   o.add(bowl);mark(name,x+side*.396,.951,z+.164,'Base centre, closing only');
  }
 }
 unit(root,top,id+'_table',[x,0,z],'Move with tray');
 mark(id,x,.95,z,'Tabletop');
 for(const side of [-1,1]){
  const a=x+side*1.14;
  const stacked=closing&&id!=="liam";
  const start=root.children.length;
  if(!stacked)mark(id+(side===-1?'_west':'_east'),a,0,z,'Seat top .54 m, face table');
  cy(a,.49,z,.382,.10,cedar);cy(a,.552,z,.352,.054,red);
  for(let j=0;j<4;j++){
   let A=j*pi/2+.785;
   stick([a+.34*Math.sin(A),0,z+.34*Math.cos(A)],[a+.28*Math.sin(A),.48,z+.28*Math.cos(A)],.044,wood);
  }
  cy(a,.187,z,.298,.042,wood);
  const name=id+(side<0?'_stoolW':'_stoolE');
  if(stacked){
   const stools=root.children.slice(start);
   const pivot=handle(group(name,root,[x+side*.39,1.529,z],[0,0,pi]),name,'Upside down foot pivot');
   for(const o of stools){o.position.x-=a;o.position.z-=z;pivot.add(o)}
  }else unit(root,start,name,[a,0,z],"Seat base");
 }
 if(!closing||id==="liam")lamp(x,2.87,z,.87,i===1);
}
if(closing)light('Last table',[-2.56,2.39,3.73],8);
else for(const k of [-1,1])light('Table glow '+k,[k*2.56,2.43,1.57],10);
mark('aisle',0,0,1.5,'Central aisle');
b(-.57,.54,-2.12,7.5,1.08,.78,blue);
for(let j=0;j<37;j++)b(-4.16+j*.2,.54,-1.72,.174,1.04,.06,j%2?wood:cedar);
b(-.57,1.14,-2.12,7.63,.16,.97,'d48747');
b(-.57,.18,-1.66,7.58,.11,.1,dark);
mark('luna',0,0,-3.03,'Behind till, faces +Z');mark('customer',0,0,-1.05,'Faces -Z');
mark('receipt',0,1.22,-2,'Counter');
for(const x of [-3.66,-1.65,2.73])condiments(x,1.22,-2.09);
const register=root.children.length;
b(.99,1.38,-2.14,.73,.32,.57,'42404a');b(.99,1.56,-2.24,.66,.12,.34,dark);
b(.99,1.44,-1.848,.49,.095,.02,lit('79cba9',.45));b(.99,1.3,-1.84,.64,.025,.04,gold);
for(let a=-2;a<=2;a++)for(let j=0;j<3;j++)b(.99+a*.098,1.546,-2.029+j*.063,.08,.024,.044,j===2?gold:cream);
b(.99,1.608,-2.052,.324,.044,.017,cream);
unit(root,register,'Till',[.99,1.22,-2.14],'Counter prop');
for(const x of [-3.95,3.03])b(x,2.4,-2.46,.16,2.38,.16,dark);
b(-.46,3.35,-2.46,7.22,.29,.24,wood);
b(-.46,2.96,-2.45,4.26,1.18,.09,cedar);art('menu',-.46,2.96,-2.398,4.18,1.11);
for(const x of [-3.28,2.38])lamp(x,2.68,-2.13,.89,true);
light('Kitchen',[0,2.43,-3.32],13);light('Service',[0,2.58,-1.35],9);
b(0,.54,-4.49,8.74,1.08,.76,wood);
b(0,1.12,-4.48,8.74,.11,.81,'948a86');
for(let i=-5;i<=5;i++){
 b(i*.76,.55,-4.088,.712,.93,.05,cedar);b(i*.76,.89,-4.04,.32,.046,.06,gold);
}
for(const y of [1.54,2.16,2.78]){
 b(-1.23,y,-4.66,5.81,.074,.54,wood);
 for(let i=0;i<10;i++){
 const x=-3.75+i*.55,col=pick([cream,'62a4a1','e1b384',blue]);
 for(let j=0,n=1+rnd()*4;j<n;j++){
 let yy=y+.13+j*.076;
 cy(x,yy,-4.56,.216,.178,col,.103);
 cy(x,yy+.073,-4.56,.222,.026,cream);
 cy(x,yy+.091,-4.56,.186,.01,wood);
 }
 }
}
for(const x of [2.31,3.09]){
 cy(x,1.45,-4.46,.313,.54,'737686');cy(x,1.74,-4.46,.33,.067,'c4bec0');cy(x,1.81,-4.46,.066,.1,dark);
}
b(2.91,3.06,-4.53,2.4,.42,.88,'545268');
const mount=root.children.length;
for(const k of [-1,1]){
 b(2.85+k*.462,2.292,-4.845,.048,.716,.089,dark);
 b(2.85,2.292+k*.341,-4.845,.946,.047,.089,dark);
}
art('chef',2.85,2.292,-4.837,.886,.641);
unit(root,mount,'FamilyFrame',[2.85,2.292,-4.845],'Frame surrounding photo insert');
mark('photo',2.85,2.23,-4.876,'Wall reserved for framed photograph, faces +Z');
// Forecourt module
b(0,-.31,1,25,.38,26,'657043');
for(let i=-12;i<=12;i++)for(let j=0;j<10;j++)
 b(i+(j%2)*.26,-.165,5.67+j*.774,.986,.17,.76,pick(['948586','a89a92','97898a','b3a196','928381']));
for(const k of [-1,1]){
 for(let j=-10;j<=10;j++){
  b(k*8,-.015,j*.49,.44,.26,.474,'726973');
  if(j%4===0)b(k*8,.64,j*.49,.19,1.24,.19,wood);
  for(let a=0;a<4;a++)blob(k*(5.1+rnd()*3.2),.12,j*.5,.43+rnd()*.32,.21+rnd()*.51,.44,pick([green,'314d3c','8b9d4a']));
 }
 for(let y of [.43,1])b(k*8,y,0,.13,.15,10.5,cedar);
}
// Sakura. Tapered boughs and sprays of pale blooms
const flowers=[];
function cherry(x,z,h){
 const treeStart=root.children.length;
 const p=(u,v,w)=>[x+u*h,v*h,z+w*h];
 const bark='50333a';
 stick(p(0,-.18,0),p(.26,1.7,0),.38*h,bark,.264*h);
 for(let j=0;j<7;j++){
 let a=j*2.4,d=1.36+rnd()*1.1;
 const point=(l,y,t=0)=>p(l*Math.cos(a+t),y,l*Math.sin(a+t));
 let elbow=point(d*.48,2.46+rnd()*.85);
 stick(p(.26,1.65,0),elbow,.188*h,bark,.12*h);
 for(let k=-1;k<=1;k++){
 let tip=point(d+k*.49,3.4+rnd()*1.51,k*.44);
 stick(elbow,tip,.11*h,bark,.036*h);
 for(let m=0;m<9;m++){
 let [u,v,w]=tip,s=h*(.22+rnd()*.47);
 u+=h*(rnd()-.5)*1.61;v+=h*(rnd()-.5)*.95;w+=h*(rnd()-.5)*1.44;
 blob(u,v,w,s,s*.68,s*.94,pick(['ed8ea9','f9acbe','ffced6','ffdbe0','ffa8be']),m%4===0?1:0);
 if(w>5.7&&m%2===1)flowers.push([u,v,w+s*.84]);
 for(let n=0;n<4;n++)blob(u+(rnd()-.5)*s*1.37,v+(rnd()-.5)*s*.98,w+(rnd()-.5)*s*1.35,.115,.084,.12,pick(['fff0ea','ffe4ed','fc95b9']));
 }
 }
 }
 for(const o of root.children.slice(treeStart)){
  if(Math.abs(o.position.z)<5.69&&Math.abs(o.position.x)<5.48)o.position.x=Math.sign(x)*5.48;
 }
}
cherry(-6.74,5.88,1.39);cherry(6.82,6.15,1.47);cherry(-6.52,-3.5,1.18);cherry(6,-3.4,1.32);
for(let i=0;i<980;i++){
 let x=(rnd()-.5)*21,z=6.11+rnd()*6.36;
 b(x,-.075+rnd()*.003,z,.038+rnd()*.065,.005,.04,pick(['ffcbde','fff1e8','fa90ab']),[0,rnd()*6,0]);
}
// Ivy trailing over the eaves and small five-petal lantern emblems.
for(const k of [-1,1]){
 for(let i=0;i<22;i++){
  let x=k*(2.48+i*.105),len=.13+rnd()**2*.94;
  for(let j=0;j<len/.105;j++){
   let y=3.42-j*.105;
   blob(x+Math.sin(j)*.067,y,5.73+rnd()*.09,.129,.132,.082,pick([green,'809f47','436045','aec662']));
  }
 }
 for(let i=0;i<5;i++){
  let a=i*pi*.4;
  let o=blob(k*1.64+.103*Math.sin(a),2.37+.103*Math.cos(a),6.098,.061,.103,.025,lit('ffdd99',.42),1);o.rotation.set(0,0,-a);
 }
 cy(k*1.64,2.37,6.116,.042,.03,red,.042,12,[pi/2,0,0]);
 // Garden screening immediately beside the building
 for(let j=0;j<21;j++){
  const x=k*(5.12+j*.36);
  blob(x,.78,1.25,.87,.93+rnd()*1.61,.95,pick([green,'476244','829955']),1);
 }
}
// A scatter of blossom rosettes along the low branches
for(const [x,y,z] of flowers){
 const size=.045+rnd()*.071;
 for(let j=0;j<5;j++){
  const a=j*2*pi/5;
  blob(x+size*Math.cos(a),y+size*Math.sin(a),z,size*.83,size*.79,.035,'ffe2e9');
 }
 blob(x,y,z+.03,size*.47,size*.47,.025,'fba06f');
}
dressing(root,closing);
garden(root,true);
const cameras=closing?{duskLast:{p:[.37,1.73,5.03],target:[-1.6,1.23,.76],focal:65}}:{
 spring:{p:[-4.74,1.55,12.93],target:[-.22,2.64,5],focal:54},
 front:{p:[.24,1.62,12.25],target:[0,2.21,5],focal:52},
 dusk:{p:[.4,1.62,12.2],target:[0,2.12,4.8],focal:43},
 dining:{p:[0,1.85,5.18],target:[-.3,1.43,-1.25],focal:65},
 two:{p:[-1.55,1.64,4.86],target:[-2.46,1.29,3.24],focal:69},
 counter:{p:[.8,1.76,.22],target:[0,1.8,-2.55],focal:57}
};
Object.assign(cameras,{
 duskEntrancePortrait:{p:[.31,1.52,12.25],target:[0,2.17,4.96],focal:65},
 duskTablePortrait:{p:[-.56,1.56,4.73],target:[-2.64,1.3,3.68],focal:61},
 duskReverse:{p:[0,1.71,-3.99],target:[0,1.54,2.7],focal:60},
 kitchenMemory:{p:[2.44,2.145,-3.29],target:[2.85,2.282,-4.836],focal:37},
 duskReceiptPass:{p:[1.76,1.7,-.31],target:[0,1.38,-2.03],focal:49},
 duskAisle:{p:[.27,1.5,4.69],target:[-.38,1.41,-1.3],focal:61},
 duskCorner:{p:[-3.89,1.67,2.69],target:[.23,1.26,-1.3],focal:58},
 duskSupper:{p:[-2.17,1.845,4.731],target:[-2.56,1.02,3.749],focal:54},
 duskLastPair:{p:[-.78,1.46,2.39],target:[-2.55,1.22,3.62],focal:56}
});
const set=await writeSet({dir,name:closing?'Sakura Noodles · Last Night':'Sakura Noodles',tags:['Japan','spring','ep8','restaurant'],notes:'Luna’s noodle shop. Lane runs east–west. Open doorway faces +Z.',lighting:closing?'Blue Night':'Clear Day',marks,cameras,root});
if(closing)for(const l of lights)if(l.name!=='Last table')l.power*=.34;
writeFileSync('assets/sets/'+dir+'/set.json',JSON.stringify({...set,lights},null,2));
