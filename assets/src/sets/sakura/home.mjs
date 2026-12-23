import {details} from './home-details.mjs';
import {writeSet,unit,handle} from './export.mjs';
import {T,group,box,cyl,mesh,plane,mat,soft} from '../../../../tools/asset-kit.mjs';
import {writeFileSync} from 'node:fs';
const dir='sakura-home',root=group(dir),R=Math.PI;
const house=group('FamilyHome',root,[43.6,.42,9.22],[0,-R/2,0]);
handle(house,"FamilyHome");
let g=house,seed=738;
const rand=()=> (seed=seed*16807%2147483647)/2147483647,pick=a=>a[Math.floor(rand()*a.length)];
const world=(x,y,z)=>[43.6-z,.42+y,9.22+x].map(a=>+a.toFixed(4));
const marks={},lights=[],cameras={};
function mark(key,x,y,z,note){marks[key]={p:world(x,y,z),note}}
function light(name,x,y,z,power,color='#ffc37b'){lights.push({name,p:world(x,y,z),power,color})}
function camera(name,p,t,focal){cameras[name]={p:world(...p),target:world(...t),focal}}
const M=c=>typeof c==='string'?mat(c,'#'+c):c;
const art=id=>mat('art:home-'+id,'#ffffff');
const oak=art('oak'),dark=art('walnut'),wood=art('cedar');
const ink='37262a',gold='b58752',cream='f5e2be',plaster='e6d3b6',red='903d35',jade='517570',blue='324358',roof='414559';
const lit=(c,n)=>mat('Paper'+c,'#'+c,{glow:'#'+c,glowAmount:n});
const lamp=lit('ffce83',1.15),paper=lit('ffda9b',.28),moon=lit('74acdf',.52);
const B=(x,y,z,w,h,d,c,r)=>box(g,w,h,d,x,y,z,M(c),r);
const S=(x,y,z,w,h,d,c,r=.035)=>soft(g,w,h,d,x,y,z,M(c),r);
const C=(x,y,z,a,h,c,b=a,n=16,r)=>cyl(g,a,b,h,x,y,z,M(c),n,r);
function oval(x,y,z,w,h,d,c,r=[0,0,0]){
 const o=mesh(g,new T.SphereGeometry(1,14,9),M(c),[x,y,z],r);o.scale.set(w,h,d);return o
}
function line(a,b,r,c,e=r){
 const v=new T.Vector3(...b).sub(new T.Vector3(...a));
 const o=C(...a.map((n,i)=>(n+b[i])/2),e,v.length(),c,r,8);
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
}
function frame(x,z,rot,fn){const prev=g;g=group('detail',prev,[x,0,z],[0,rot,0]);fn();g=prev}
function picture(x,y,z,w,h,id){
 const uv=plane(g,w,h,x,y,z,art(id)).geometry.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i))
}
function pot(x,y,z,s,flower=false){
 C(x,y+.14*s,z,.17*s,.28*s,jade,.111*s);C(x,y+.28*s,z,.179*s,.041*s,gold);
 C(x,y+.307*s,z,.154*s,.014*s,ink);
 for(let i=0;i<12;i++){
 const a=i*2.4,u=x+Math.sin(a)*s*.144,v=y+s*(.39+rand()*.23),w=z+Math.cos(a)*s*.144;
 oval(u,v,w,.061*s,.225*s,.029*s,pick(['476849','65834a','344d3e']),[.72,a,0,'YXZ']);
 if(flower&&i%3===0){
 line([x,y+s*.3,z],[u,v+.34*s,w],.009*s,'456341');
 for(let j=0;j<5;j++)oval(u+.049*s*Math.sin(j*1.257),v+.34*s+.049*s*Math.cos(j*1.257),w,.04*s,.04*s,.034*s,'ef9a9c');
 oval(u,v+s*.34,w+.03*s,.03*s,.03*s,.02*s,'ffcb61')
 }
 }
}
function lantern(x,y,z,w,h){
 B(x,y,z,w,h,w,lamp);
 for(let a of [-1,1]){
 B(x,y+a*h/2,z,w+.05,.044,w+.05,dark);
 for(let b of [-1,1]) B(x+a*w/2,y,z+b*w/2,.038,h+.09,.038,ink);
 B(x,y+h*.22*a,z,w+.02,.023,w+.02,oak);
 for(let i=-2;i<=2;i++){
 B(x+i*w/6,y,z+a*w*.51,.014,h,.014,oak);
 B(x+a*w*.51,y,z+i*w/6,.014,h,.014,oak);
 }
 }
}
function screen(x,y,z,w,h,c){
 B(x,y,z,w,h,.048,c);
 for(let s of [-1,1]){
 for(let j=0;j<=12;j++)B(x+w*(j/12-.5),y,z+s*.044,j%6?.023:.077,h,.044,oak);
 for(let j=0;j<=7;j++)B(x,y+h*(j/7-.5),z+s*.045,w+.08,j%7?.024:.08,.048,dark);
 B(x,y-h/2-.055,z+s*.05,w+.23,.094,.19,wood)
 }
}
// Room shell, open front and a pass-through at the right of the partition.
B(0,-.319,-6,7.45,.6,12.3,'706562');
for(let i=0;i<2;i++){
 const floor=plane(g,7.2,6,0,0,-3-6*i,art('floor'+i),[-R/2,0,0]);
 const uv=floor.geometry.attributes.uv;
 for(let j=0;j<uv.count;j++)uv.setY(j,1-uv.getY(j))
}
for(let i=0;i<24;i++)B(0,3.61,-.25-i*.5,7.4,.117,.493,i%3?oak:wood);
for(let z=0;z>=-12;z-=1.5)B(0,3.48,z,7.4,.175,.15,dark);
for(let k of [-1,1]){
 frame(3.62*k,-6,-k*R/2,()=>{
 B(0,1.75,-.08,12.24,3.61,.15,plaster);
 for(let j=-6;j<=6;j+=2)B(j,1.76,.03,.14,3.54,.19,dark);
 for(let y of [.116,2.83,3.4])B(0,y,.05,12,.127,.16,oak);
 for(let s of [-1,1]){
 const z=-s*k*3;
 if(k<0||s===1)screen(z,1.62,.125,5.48,2.18,s===1?moon:paper);
 else{
 for(let a of [-1,1]){
 B(z+a*1.29,1.39,.111,2.52,2.62,.087,'e7d7bb');
 C(z+a*.31,1.33,.177,.072,.041,ink,.072,20,[R/2,0,0])
 }
 picture(z,.65,.168,5.06,1.04,'mist');
 for(let a of [-1,0,1])B(z+2.56*a,1.41,.186,.063,2.68,.067,dark)
 }
 }
 });
 B(k*2.33,1.74,0,2.62,3.56,.16,plaster);
 screen(k*2.31,1.69,.121,2.17,1.66,paper);
 for(let i=0;i<13;i++)B(k*(1.15+.192*i),.42,.121,.179,.85,.096,oak);
 B(k*1.04,1.76,0,.164,3.54,.32,dark);
}
B(0,3.07,0,2.12,1,.17,oak);screen(0,2.97,.12,1.87,.46,paper);
B(-1.06,1.76,-6,5.16,3.55,.164,plaster);B(3.4,1.76,-6,.52,3.55,.164,plaster);
B(2.32,3.07,-6,1.73,1,.17,plaster);
for(let x of [-3.49,-.42,1.47,3.17])B(x,1.74,-6,.155,3.53,.25,dark);
B(0,2.59,-6,7.26,.14,.27,dark);B(2.33,.014,-6,1.68,.028,.19,wood);
B(0,1.76,-12,7.35,3.6,.17,plaster);
for(let i of [-1,1])B(i*1.8,1.77,-11.88,.117,3.54,.12,oak);
for(let y of [.125,2.91,3.43])B(0,y,-11.87,7.2,.127,.152,dark);
function drawers(x,z,w,h,n){
 B(x,h/2,z-.27,w,h,.04,dark);
 for(let k of [-1,1])B(x+k*(w/2-.02),h/2,z,.04,h,.58,dark);
 for(let j=0;j<=n;j++)B(x,Math.max(.012,Math.min(h-.012,j*h/n)),z,w,.024,.58,dark);
 for(let i=0;i<n;i++){
 const first=g.children.length;
 let y=(i+.5)*h/n;
 B(x,y-h/n*.345,z,w-.102,.025,.553,wood);
 for(let k of [-1,1])B(x+k*(w/2-.065),y,z,.025,h/n-.062,.541,oak);
 B(x,y,z-.233,w-.104,h/n-.06,.025,oak);
 B(x,y,z+.31,w-.075,h/n-.04,.05,oak);
 for(let k of [-1,1])C(x+k*w*.28,y,z+.356,.038,.05,gold,.039,10,[R/2,0,0]);
 unit(g,first,(n===2?'Bedside':'Tea')+'Drawer'+i,[x,y,z],'Slide local Z 0 to 0.32 m');
 }
}
function scroll(x,z){
 B(x,1.78,z,.93,1.81,.038,'546454');picture(x,1.79,z+.023,.696,1.6,'ink');
 for(let y of [.86,2.7])line([x-.54,y,z],[x+.54,y,z],.03,ink);
}
// Living room alcove and tea service
B(-1.98,.108,-5.49,2.98,.216,.79,oak);scroll(-2.05,-5.85);
pot(-2.96,.216,-5.4,1.36,true);
drawers(.47,-5.51,1.69,.71,3);
B(.48,1.65,-5.58,1.78,.072,.58,dark);
for(let i=0;i<7;i++){
 const h=.26+rand()*.24;
 B(-.24+.105*i,1.689+h/2,-5.5,.097,h,.286,pick([ink,jade,red,blue,wood]));
 B(-.24+.105*i,1.75,-5.352,.091,.018,.013,gold);
}
pot(.98,1.69,-5.56,.79);
for(let i=0;i<2;i++){
 B(.09+.56*i,.98,-5.5,.48,.53,.082,dark);
 picture(.09+.56*i,.99,-5.451,.408,.429,i?'ink':'mist')
}
for(let i=0;i<3;i++){
 C(-1.04,.267+i*.065,-5.32,.238,.077,jade,.14);
 C(-1.04,.308+i*.065,-5.32,.236,.013,gold)
}
const tx=-.35,tz=-3.11;
const furniture=g.children.length;
S(tx,.55,tz,2.26,.137,1.57,dark);
B(tx,.468,tz,2.07,.077,1.43,oak);
for(let i of [-1,1])for(let j of [-1,1])B(tx+i*.936,.243,tz+j*.61,.14,.486,.14,dark);
const chabudai=unit(g,furniture,'Chabudai',[tx,0,tz],'Move with tea service');
for(let j=0;j<4;j++){
 const begin=g.children.length;
 const x=tx+Math.sin(j*R/2)*1.69,z=tz+Math.cos(j*R/2)*1.36;
 S(x,.09,z,.94,.177,.89,'a36769',.083);S(x,.148,z,.862,.078,.82,'c98b88');
 B(x,.19,z,.35,.012,.35,blue,[0,.785,0]);C(x,.199,z,.093,.01,gold);C(x,.207,z,.071,.01,blue);
 unit(g,begin,'Zabuton'+j,[x,0,z],'Floor cushion');
 mark('cushion_'+j,x,0,z,'Seat surface 0.19 m above tatami')
}
const service=g.children.length;
C(-.57,.64,-3.25,.403,.042,'82392e',.39,32);
const teaStart=g.children.length;
oval(-.61,.806,-3.3,.223,.156,.196,jade);
C(-.61,.945,-3.3,.131,.04,jade);C(-.61,.984,-3.3,.033,.042,gold);
line([-.45,.81,-3.3],[-.29,.963,-3.3],.078,jade,.047);
mesh(g,new T.TorusGeometry(.218,.019,8,28,R),M(ink),[-.61,.87,-3.3]);
for(let i of [-1,1]){
 if(i===-1)unit(g,teaStart,'TeaPot',[-.61,.651,-3.3],'Lift and pour');
 C(tx+i*.826,.63,tz,.167,.021,ink);
 const cup=g.children.length;
 C(tx+i*.826,.716,tz,.102,.15,cream,.078);C(tx+i*.826,.793,tz,.083,.009,'8b552c');
 C(tx+i*.826,.747,tz,.098,.012,jade);
 unit(g,cup,i<0?'GrannyCup':'LiamCup',[tx+i*.826,.641,tz],'Lift from saucer')
}
C(.082,.648,-2.86,.235,.056,cream,.185);
for(let i=0;i<3;i++)oval(.082+.105*Math.sin(i*2.094),.737,-2.86+.105*Math.cos(i*2.094),.095,.087,.09,['f1cfca','f8ead2','a4ba79'][i]);
for(const o of g.children.slice(service)){o.position.sub(chabudai.position);chabudai.add(o)}
lantern(tx,2.951,tz,.91,.442);B(tx,2.716,tz,.874,.028,.874,lamp);B(tx,3.367,tz,.045,.45,.045,ink);
light('Tea pendant',tx,2.61,tz,10);light('Alcove',-2.35,2.41,-4.77,3);
mark('tea',tx,.619,tz,'Low table');mark('granny',-2.14,0,-4.35,'Faces the entrance');mark('liam_living',1.78,0,-1.6,'Faces Granny');
// Bed and bedding. The open long edge faces the camera on the right.
const bedStart=g.children.length;
const bx=-.83,bz=-9.68;
B(bx,.456,bz,2.46,.16,3.25,dark);
for(const a of [-1,1])for(const s of [-1,1])B(bx+a*1.083,.207,bz+s*1.485,.161,.414,.158,oak);
S(bx, .775,-11.36,2.54,.982,.145,dark);
B(bx,1.251,-11.36,2.62,.067,.2,wood);
S(bx,.676,bz,2.36,.28,3.17,'ede4d9',.128);
for(let a of [-1,1]){
 const pillow=S(bx+a*.553,.89,-10.79,1.056,.27,.747,'f4ebd7',.135);
 pillow.rotation.set(.155,.068*a,0);
 for(let i=0;i<2;i++)B(bx+a*(.862+i*.037),1.025,-10.817,.014,.008,.49,'a6b2bb',[.155,0,0])
}
function quilt(fold){
 const geo=new T.PlaneGeometry(2.87,fold?.44:2.67,94,fold?18:76),p=geo.attributes.position;
 for(let i=0;i<p.count;i++){
 const u=p.getX(i),v=p.getY(i),edge=Math.max(0,Math.abs(u)-1.092),foot=fold?0:Math.max(0,.955-v-2);
 const wr=.027*Math.sin(u*12+v*3)+.018*Math.sin(v*13-u*4)+.014*Math.cos(23*u+v*6)+.04*Math.cos(u*4-v*2);
 p.setXYZ(i,u-Math.sign(u)*edge*edge*1.77,.898+wr+.063*Math.exp(-u*u*3)-Math.hypot(edge,foot)**1.22*1.36+(fold?.109+.044*Math.cos(v*13):0),-v-1.48*foot*foot);
 }
 geo.computeVertexNormals();mesh(g,geo,mat(fold?'Turned linen':'Washed indigo',fold?'#bccade':'#718bb0',{side:T.DoubleSide}),[bx,0,fold?-10.11:-9.231]);
}
const cover=g.children.length;
quilt(false);quilt(true);
unit(g,cover,'Duvet',[bx,.83,-10.23],'Fold edge');
unit(g,bedStart,'Bed',[bx,0,bz]);
drawers(.951,-11.22,.94,.684,2);lantern(1.121,1.047,-11.311,.35,.621);
light('Reading lamp',1.118,1.215,-11.049,2.8,'#ffac59');
light('Blue hour',-2.77,2.22,-8.83,6,'#84bcff');
scroll(-.84,-11.759);
const deskStart=g.children.length;
frame(3.01,-9.65,-R/2,()=>{
 B(0,.898,0,2.74,.1,.941,wood);
 for(let i of [-1,1])B(i*1.19,.426,0,.121,.852,.781,dark);
 B(0,1.91,-.11,2.66,.086,.57,oak);
 for(const k of [-1,1]){
 B(k*1.21,1.415,-.32,.074,1.005,.083,dark);
 line([k*1.21,1.54,-.32],[k*1.21,1.864,.09],.027,gold);
 }

 for(let j=0;j<13;j++){
 const h=.277+rand()*.221;
 B(j*.107-.11,1.953+h/2,-.12,.1,h,.294,pick([red,jade,blue,cream,oak]));
 B(j*.107-.11,2.033,.03,.094,.017,.012,gold)
 }
 pot(-.96,1.953,0,.69);
 for(let j=0;j<4;j++)B(-.77,.977+.059*j,.05,.54,.057,.413,[blue,cream,wood,red][j],[0,.06*j,0]);
 B(.047,.958,.11,.622,.017,.451,cream,[0,-.124,0]);
 for(let j=0;j<6;j++)B(.03,.969,-.009+.048*j,.431,.003,.008,blue);
 C(.79,1.082,.141,.095,.265,jade);
 for(let i=0;i<6;i++)line([.79,1.05,.14],[.69+.044*i,1.4+rand()*.08,.16],.011,pick([gold,ink,red]));
 C(.423,.962,-.14,.155,.03,ink);line([.423,.962,-.14],[.423,1.55,-.14],.017,gold);
 line([.423,1.55,-.14],[.135,1.55,-.14],.021,gold);C(.135,1.47,-.14,.074,.177,blue,.166);
});
unit(g,deskStart,'WritingDesk',[3.01,0,-9.65]);
const chair=g.children.length;
C(2.06,.542,-9.645,.352,.095,oak);
for(let i=0;i<4;i++)line([2.06+Math.cos(i*R/2)*.29,0,-9.645+Math.sin(i*R/2)*.29],[2.06,.53,-9.645],.043,dark);
unit(g,chair,'DeskSeat',[2.06,0,-9.645],'Pull away from desk');
for(let i=0;i<3;i++)S(-2.75,.091+.161*i,-6.75,1.07,.16,.813,[blue,'bea089',cream][i],.078);
mark('box_hidden',-.29,.005,-9.05,'Base centre. Use a box up to 0.32 m high.');
mark('box_out',.994,.005,-9.05,'Slide along world +Z from box_hidden');
mark('liam_box',1.32,0,-8.065,'Kneeling space beside the bed');
mark('bedroom_door',2.33,.028,-6,'Clear opening');mark('bed',bx,.96,bz,'Duvet centre');
// Exterior plaster and timber gable, stepped porch and a shallow entrance canopy
for(let k of [-1,1]){
 B(k*3.746,1.64,-6,.11,3.64,12.25,plaster);
 for(let i=0;i<=6;i++)B(k*3.82,1.7,-i*2,.168,3.7,.16,dark);
 for(let y of [.12,2.91,3.42])B(k*3.82,y,-6,.166,.157,12.41,dark);
 B(k*3.79,1.72,0,.225,3.71,.33,oak);
 for(let j=0;j<7;j++)B(k*(1.15+j*.419),.804,.29,.13,.462,.11,dark);
 B(k*2.4,1.029,.302,2.62,.091,.145,dark);
 for(let j=0;j<5;j++)pot(k*(1.45+j*.403),1.09,.31,.596,j%2===0);
 B(k*2.35,1.055,.316,2.51,.061,.38,wood);
 B(k*1.139,1.28,.246,.187,2.59,.167,oak);
 B(k*1.41,1.955,.28,.081,.42,.53,dark);lantern(k*1.41,1.81,.527,.27,.51);
}
for(let i=-19;i<=19;i++){
 const x=i*.198,h=2.12-Math.abs(x)*.532;
 B(x,3.46+h/2,.027,.197,h,.148,i%3?oak:dark);
 B(x,3.46+h/2,-12,.197,h,.148,dark)
}
for(let a of [-1,1]){
 const angle=-a*.49;
 B(a*2.14,4.472,-6,4.92,.202,13.55,roof,[0,0,angle]);
 B(a*2.14,4.414,.806,5.01,.287,.158,dark,[0,0,angle]);
 B(a*2.14,4.317,.905,5.01,.053,.064,wood,[0,0,angle]);
 for(let j=0;j<47;j++)line([0,5.75,.72-j*.29],[a*4.35,3.416,.72-j*.29],.082,roof,.093);
}
line([0,5.808,.99],[0,5.808,-12.9],.15,roof);
B(0,3.48,.175,7.92,.245,.21,dark);
B(0,4.137,.133,1.75,.89,.13,ink);
for(let i=-6;i<=6;i++)B(i*.129,4.133,.229,.063,.819,.085,wood);
B(0,3.047,.83,8.37,.17,1.98,roof,[.293,0,0]);
for(let i=-14;i<=14;i++)line([i*.293,3.446,-.08],[i*.293,2.89,1.81],.066,'596174');
B(0,2.705,1.773,8.47,.159,.194,dark);
for(let k of [-1,1]){
 B(k*1.55,1.138,1.311,.165,3.126,.167,oak);
 line([k*1.55,2.342,1.322],[k*1.55,2.968,.355],.064,dark);
 B(k*2.68,.028,1.533,1.848,1.031,.328,'af9d87');
 B(k*2.68,.587,1.533,1.98,.088,.438,roof);
 for(let j=0;j<4;j++)pot(k*(2.01+j*.45),-.479,1.927,.8+rand()*.45,true);
 pot(k*1.24,-.476,1.808,1.28,true);
}
B(0,-.257,.514,2.92,.514,1.121,oak);
for(let j=0;j<3;j++){
 const y=-.125*(j+1);
 B(0,(y-.5)/2,1.261+.389*j,1.985,y+.5,.397,'b3a18e');
 B(0,y-.021,1.261+.389*j,2.038,.042,.421,'d6c2a8');
 mark('porch_'+j,0,y,1.261+.389*j,'Step')
}
B(-1.554,1.166,1.454,.438,.344,.22,red);B(-1.554,1.215,1.577,.33,.047,.045,ink);
mark('family_door',0,0,0,'Entrance faces -X');
light('Porch',0,2.06,1.61,6);
camera('House',[.28,1.38,10.41],[0,2.17,.11],49);
camera('duskHouse',[-1.62,1.24,8.18],[0,1.81,.21],56);
camera('LivingRoom',[.68,1.34,-.194],[-.47,1.36,-3.66],66);
camera('Tea',[-2.94,1.105,-1.61],[-.19,.92,-3.16],58);
camera('duskBedroom',[2.64,1.482,-6.55],[-.525,1.15,-9.362],62);
camera('duskReceiptBox',[1.837,.331,-8.035],[-.173,.317,-9.12],49);
camera('duskRoomDesk',[-2.76,1.69,-7.3],[2.75,1.34,-9.52],58);
camera('duskBedroomPortrait',[1.54,1.25,-6.48],[-.71,1.31,-9.899],75);
details({B,C,S,oval,frame,lantern,line,pot,house,wood,oak,dark,jade,gold,red,blue,ink,cream,lamp,mark,light,mesh,T,M});
camera('RoomReverse',[-1.74,1.67,-5.07],[1.66,1.4,-1.29],61);
camera('RoomPortrait',[1.61,1.54,-.54],[-1.29,1.35,-4.17],69);
camera('duskBedroomReverse',[1.58,1.45,-11.62],[-1.65,1.31,-7.11],63);
camera('duskTeaDetail',[-1.57,1.23,-2.04],[-.415,.77,-3.124],49);
const set=await writeSet({dir,name:'Liam and Granny • Sakura Lane',root,marks,cameras,tags:['ep8','Japan','tatami','bedroom'],lighting:'Blue Night',notes:'World coordinates match Sakura Lane. Two rooms only.'});
writeFileSync('assets/sets/'+dir+'/set.json',JSON.stringify({...set,lights},null,2));
