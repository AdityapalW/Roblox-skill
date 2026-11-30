import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const materials = new Map();
const bevelSource = new RoundedBoxGeometry(1, 1, 1, 1, .09);
const bevel = new T.BufferGeometry();
for (const name of ['position','normal','uv']) bevel.setAttribute(name, bevelSource.getAttribute(name));
const sphere = new T.SphereGeometry(.5, 16, 10);
const cylinder = new T.CylinderGeometry(.5, .5, 1, 12);
const cone = new T.ConeGeometry(.5, 1, 10);
const plane = new T.PlaneGeometry();
const ink = '#211e27', white = '#fff8ed', red = '#ed303a', blue = '#237ded';
const gold = '#f8b53d', tan = '#ffd278', wood = '#aa6336', steel = '#8395a4';
const green = '#62c744', navy = '#203768', pink = '#f78bb9';

function material(color) {
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({color, roughness:.53}));
  return materials.get(color);
}
function group(parent, name, x=0, y=0, z=0) {
  const node = new T.Group();
  node.name = name;
  node.position.set(x,y,z);
  parent?.add(node);
  return node;
}
function mesh(parent, geometry, color, w,h,d,x,y,z) {
  const node = new T.Mesh(geometry, typeof color === 'string' ? material(color) : color);
  node.scale.set(w,h,d);
  node.position.set(x,y,z);
  parent.add(node);
  return node;
}
const box = (p,c,w,h,d,x=0,y=0,z=0) => mesh(p,bevel,c,w,h,d,x,y,z);
const ball = (p,c,w,h,d,x=0,y=0,z=0) => mesh(p,sphere,c,w,h,d,x,y,z);
const tube = (p,c,w,h,x,y,z) => mesh(p,cylinder,c,w,h,w,x,y,z);
const tip = (p,c,w,h,x,y,z) => mesh(p,cone,c,w,h,w,x,y,z);
function rod(p,c,a,b,width) {
  const start = new T.Vector3(...a), end = new T.Vector3(...b);
  const axis = end.clone().sub(start);
  const node = tube(p,c,width,axis.length(),...start.lerp(end,.5).toArray());
  node.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
  return node;
}
function image(p,w,h,x,y,z,draw,res=[256,128],opacity=1) {
  const canvas = document.createElement('canvas');
  [canvas.width,canvas.height] = res;
  draw(canvas.getContext('2d'),...res);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshBasicMaterial({map,transparent:true,opacity,depthWrite:false,side:T.DoubleSide});
  mesh(p,plane,mat,w,h,1,x,y,z);
  return canvas;
}
function lettering(ctx,w,h,words,color,size,italic=false) {
  ctx.fillStyle=color;
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.font=`${italic?'italic ':''}900 ${size}px sans-serif`;
  ctx.fillText(words,w/2,h/2,w*.96);
}
export const assets = [];
function asset(id,label,build) {
  const root = group(null,id);
  build(root);
  assets.push({id,label,root});
  return root;
}
function pet(root,cat,sitting=false) {
  const coat = cat?'#9a9caa':gold, dark = cat?'#535767':'#c27a22';
  const light = cat?'#dcd9d3':tan;
  const body=group(root,'body',0,sitting?.69:1.02,0);
  const trunk=box(body,coat,1,.75,1.66);
  if(sitting) trunk.rotation.x=-.26;
  box(body,light,.74,.59,.39,0,.02,.66);
  const head=group(body,'head',0,sitting?.66:.58,.67);
  box(head,coat,.96,.76,.8);
  for(const s of [-1,1]) {
    if(cat) {
      tip(head,dark,.34,.38,s*.3,.49,0).rotation.z=-s*.16;
      tip(head,'#e399a4',.19,.23,s*.31,.51,.063);
      for(let i=0;i<3;i++) {
        const stripe=box(body,dark,.055,.38,.105,s*.49,.09,-.51+i*.30);
        stripe.rotation.x=.25;
        const z=.407;
        rod(head,dark,[s*.32,-.10-i*.055,z],[s*.57,-.06-i*.095,z+.01],.012);
      }
    } else {
      box(head,dark,.26,.62,.32,s*.46,-.09,.04).rotation.z=s*.16;
    }
    box(head,ink,cat?.20:.12,cat?.052:.16,.055,s*.21,.10,.404).rotation.z=cat?s*.12:0;
    if(!cat) ball(head,white,.039,.039,.02,s*.21-.015,.125,.438);
    for(const front of [true,false]) {
      const leg=group(body,`leg.${front?'front':'rear'}.${s<0?'right':'left'}`,s*.33,-.14,front?.56:-.58);
      const reach=sitting?.55:.89;
      if(sitting&&!front) leg.rotation.x=1.05;
      box(leg,coat,.30,reach,.30,0,-reach*.43,0);
      box(leg,light,.32,.20,.40,0,-reach*.86,.07);
    }
  }
  if(cat) {
    for(const i of [-1,0,1]) box(head,dark,.068,.21,.025,i*.11,.255,.403).rotation.z=i*.22;
    ball(head,light,.46,.20,.22,0,-.16,.386);
    box(head,'#a96077',.115,.067,.06,0,-.105,.51);
    rod(head,ink,[-.11,-.207,.497],[.11,-.207,.497],.018);
  } else {
    box(head,ink,.49,.26,.16,0,-.246,.406);
    box(head,'#f36f91',.22,.29,.09,.055,-.338,.50);
    box(head,'#c6486d',.019,.14,.02,.055,-.33,.545);
    box(head,light,.60,.28,.43,0,-.097,.49);
    ball(head,ink,.27,.139,.17,0,-.03,.716);
  }
  const tail=group(body,'tail',0,.12,-.79);
  const points=sitting?[[0,0,0],[.5,-.28,-.19],[.79,-.36,.20],[.67,-.39,.60]]:[[0,0,0],[0,.08,-.37],[.09,.34,-.68],[.17,.60,-.84]];
  for(let i=1;i<points.length;i++) rod(tail,i===points.length-1?dark:coat,points[i-1],points[i],.22-i*.036);
  root.updateMatrixWorld(true);
  body.position.y-=new T.Box3().setFromObject(root).min.y;
}
asset('golden-dog-guardian','Golden dog guardian',p=>pet(p,false));
asset('grey-tabby-standing','Grey tabby · standing',p=>pet(p,true));
asset('grey-tabby-sitting','Grey tabby · sitting',p=>pet(p,true,true));
asset('pink-slipper','Pink fuzzy slipper',p=>{
  box(p,'#cf548e',.15,.031,.30,0,.018,0);
  box(p,pink,.15,.076,.17,0,.061,.065);
  box(p,'#ad416f',.119,.012,.133,0,.039,-.063);
  for(let i=0;i<23;i++) {
    const a=i*2.399, r=Math.sqrt((i+.5)/23);
    ball(p,i%3===0?'#ffd2e6':'#ffa8ce',.039,.024,.045,Math.cos(a)*r*.057,.097,Math.sin(a)*r*.064+.065);
  }
});
asset('toy-dinosaur','Green T-rex plush',p=>{
  box(p,green,.15,.15,.17,0,.12,0);
  box(p,'#a9e859',.102,.10,.039,0,.12,.081);
  box(p,green,.169,.128,.181,0,.234,.062);
  rod(p,green,[0,.113,-.06],[0,.043,-.203],.069);
  for(const s of [-1,1]) {
    box(p,green,.077,.055,.096,s*.053,.031,.03);
    box(p,green,.032,.034,.069,s*.071,.147,.093).rotation.x=-.35;
    ball(p,ink,.02,.024,.009,s*.048,.254,.155);
    ball(p,'#39882c',.013,.009,.008,s*.033,.224,.155);
  }
  box(p,'#3d912b',.091,.009,.009,0,.202,.154);
  for (let i=0;i<5;i++) box(p,'#52a939',.018,.004,.005,0,.099+i*.014,.103);
});
asset('wrapped-gummy-bear','Wrapped gummy bear',p=>{
  const gummy=new T.MeshStandardMaterial({color:'#f62558',transparent:true,opacity:.86,roughness:.25});
  const wrapper=new T.MeshStandardMaterial({color:'#a9e9ff',transparent:true,opacity:.25,roughness:.24,depthWrite:false});
  ball(p,gummy,.064,.064,.033,0,.048,0);
  ball(p,gummy,.065,.055,.035,0,.089,0);
  for(const s of [-1,1]) {
    ball(p,gummy,.027,.029,.024,s*.024,.113,0);
    ball(p,gummy,.026,.034,.024,s*.034,.053,.002);
    ball(p,gummy,.027,.025,.027,s*.023,.022,.005);
    ball(p,ink,.006,.007,.005,s*.013,.094,.018);
    box(p,'#fdc5e2',.018,.123,.013,s*.061,.062,0);
  }
  box(p,wrapper,.14,.12,.042,0,.063,0);
  box(p,white,.115,.008,.004,0,.104,.024);
});
asset('red-dodgeball','Red rubber dodgeball',p=>{
  ball(p,red,.29,.29,.29,0,.145,0);
  for(const y of [-.056,0,.056]) {
    const radius=Math.sqrt(.145**2-y*y);
    const ring=new T.TorusGeometry(radius-.002,.0024,4,32);
    mesh(p,ring,'#c81c31',1,1,1,0,.145+y,0).rotation.x=Math.PI/2;
  }
});
for(const [id,color] of [['navy',navy],['red',red]]) asset(`backpack-${id}`,`${id==='navy'?'Navy':'Red'} backpack`,p=>{
  box(p,color,.40,.50,.23,0,.25,0);
  box(p,color,.31,.20,.082,0,.145,.129);
  box(p,white,.12,.045,.009,0,.32,.117);
  box(p,ink,.32,.012,.014,0,.235,.164);
  box(p,steel,.03,.036,.023,.112,.223,.17);
  for(const s of [-1,1]) {
    box(p,ink,.055,.355,.04,s*.123,.25,-.151).rotation.z=s*.12;
    box(p,color,.06,.052,.08,s*.103,.426,-.132);
    box(p,color,.06,.052,.08,s*.145,.075,-.132);
  }
  for(const x of [-.07,.07]) box(p,ink,.026,.075,.032,x,.52,0);
  box(p,ink,.145,.026,.032,0,.556,0);
});
asset('paper-lunch-bag','Paper lunch bag',p=>{
  box(p,'#c98e4e',.22,.29,.14,0,.145,0);
  box(p,'#ac7138',.227,.046,.145,0,.267,.008).rotation.x=-.12;
  for(const s of [-1,1]) box(p,'#ba7e43',.007,.24,.055,s*.106,.139,0);
  box(p,'#dbac69',.181,.015,.004,0,.235,.071);
});
asset('lunch-tray','Lunch tray',p=>{
  box(p,'#ffb943',.43,.036,.32,0,.019,0);
  for(const z of [-.15,.15]) box(p,'#e98e31',.41,.033,.022,0,.038,z);
  for(const x of [-.205,.205,.021]) box(p,'#e98e31',.023,.033,.28,x,.038,0);
  box(p,'#e98e31',.179,.031,.019,.114,.039,-.014);
  for(const [y,c] of [[.052,tan],[.066,green],[.077,red],[.093,tan]]) box(p,c,.147,.023,.127,-.098,y,0).rotation.y=.16;
  ball(p,red,.074,.074,.073,.112,.072,.067);
  box(p,wood,.009,.024,.009,.112,.109,.067);
  box(p,white,.08,.092,.071,.112,.087,-.083);
  box(p,blue,.083,.034,.074,.112,.084,-.083);
});
export let graffiti;
asset('locker-graffiti','Locker graffiti',p=>{
  graffiti=image(p,.63,.34,0,.17,0,(ctx,w,h)=>{
    ctx.translate(w/2,h/2);
    ctx.rotate(-.10);
    ctx.translate(-w/2,-h/2);
    const marker={
      N:[[[0,1],[.05,0],[.85,.95],[.98,.05]]],
      O:[[[.84,.14],[.49,0],[.12,.17],[0,.6],[.19,.95],[.62,1],[.93,.8],[1,.37],[.84,.14]]],
      G:[[[.92,.16],[.52,.02],[.13,.26],[0,.67],[.21,.94],[.63,.98],[.96,.72],[.92,.49],[.56,.52]]],
      U:[[[0,.03],[.03,.63],[.17,.93],[.50,1],[.83,.83],[.97,.02]]],
      A:[[[0,1],[.49,.01],[.99,.98]],[[.25,.62],[.79,.58]]],
      R:[[[.01,1],[.07,.03],[.59,.01],[.9,.20],[.76,.43],[.11,.49]],[[.42,.48],[.99,.99]]],
      D:[[[.03,1],[.07,.02],[.53,.07],[.93,.36],[.99,.65],[.62,.91],[.03,1]]],
      I:[[[.14,.04],[.86,.02]],[[.53,.04],[.45,.98]],[[.10,.97],[.93,.99]]],
    };
    ctx.strokeStyle='#17161b';
    ctx.lineCap='round';ctx.lineJoin='round';
    for(const [word,left,top,step,width,height] of [['NO',94,10,38,31,40],['GUARDIAN',12,64,29,22,41]]){
      [...word].forEach((letter,index)=>{
        ctx.lineWidth=5.5+(index%3)*.45;
        for(const stroke of marker[letter]){
          ctx.beginPath();
          stroke.forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo'](left+index*step+x*width,top+(index%3-1)*2+y*height));
          ctx.stroke();
        }
      });
    }
    ctx.lineWidth=3.3;
    ctx.beginPath();ctx.moveTo(17,118);ctx.quadraticCurveTo(126,124,235,111);ctx.stroke();
  });
});
asset('bathroom-mirror','Bathroom mirror',p=>{
  box(p,'#dde9ee',.82,.99,.062,0,.495,0);
  const glass=new T.MeshStandardMaterial({color:'#adcce3',metalness:.34,roughness:.15});
  box(p,glass,.738,.901,.017,0,.494,.034);
  image(p,.71,.87,0,.496,.043,(ctx,w,h)=>{
    const gradient=ctx.createLinearGradient(0,h,w,0);
    gradient.addColorStop(0,'#708da8');
    gradient.addColorStop(.48,'#b5d8eb');
    gradient.addColorStop(1,'#ecf7ff');
    ctx.fillStyle=gradient; ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#ffffff5c';
    ctx.beginPath(); ctx.moveTo(0,74); ctx.lineTo(w,13); ctx.lineTo(w,26); ctx.lineTo(0,89); ctx.fill();
  },[128,128]);
});
asset('birthday-cake','Birthday cake',p=>{
  tube(p,'#53c3ea',.63,.04,0,.020,0);
  tube(p,'#e6a16d',.52,.224,0,.143,0);
  tube(p,'#fff3de',.54,.063,0,.248,0);
  tube(p,pink,.525,.034,0,.129,0);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    ball(p,pink,.056,.048,.056,Math.sin(a)*.216,.281,Math.cos(a)*.216);
  }
  tube(p,blue,.044,.16,0,.358,0);
  for(const y of [.32,.37,.412]) tube(p,white,.047,.011,0,y,0);
  tube(p,ink,.009,.044,0,.445,0);
  const flame=ball(p,'#ff9717',.066,.103,.054,0,.509,0);
  flame.name='flame';
  ball(flame,'#fff38c',.58,.63,.79,0,-.10,.13);
});
asset('birthday-balloons','Three balloons',p=>{
  for (const [x,y,z,c] of [[-.34,1.35,.07,red],[.05,1.60,-.09,blue],[.34,1.27,.12,'#ffcb29']]) {
    ball(p,c,.50,.64,.47,x,y,z);
    tip(p,c,.086,.095,x,y-.33,z);
    rod(p,white,[x,y-.36,z],[0,.035,0],.012);
  }
});
asset('birthday-bunting','Happy Birthday bunting',p=>{
  const colors=[red,blue,'#eb9e08','#16a88d'];
  const chars='HAPPY BIRTHDAY';
  const curve=x=>.36+.11*x*x;
  for(let i=0;i<chars.length;i++){
    const x=(i-(chars.length-1)/2)*.158;
    if(i<chars.length-1) rod(p,wood,[x,curve(x),0],[x+.158,curve(x+.158),0],.017);
    if(chars[i]===' ') continue;
    image(p,.16,.22,x,curve(x)-.105,.012,(ctx,w,h)=>{
      ctx.fillStyle=colors[i%colors.length];
      ctx.beginPath(); ctx.moveTo(2,0); ctx.lineTo(w-2,0); ctx.lineTo(w-2,h); ctx.lineTo(w/2,h*.80); ctx.lineTo(2,h); ctx.closePath(); ctx.fill();
      lettering(ctx,w,h*.78,chars[i],white,49);
    },[64,80]);
  }
});
asset('single-bed','Blue single bed',p=>{
  box(p,navy,1.14,.28,2.12,0,.24,0);
  box(p,blue,1.17,.94,.12,0,.47,-1.03);
  box(p,white,1.08,.22,1.99,0,.47,0);
  box(p,blue,1.10,.18,1.42,0,.61,.29);
  box(p,'#64bcff',1.108,.05,.16,0,.69,-.37);
  box(p,white,.73,.16,.38,0,.65,-.70);
  for(const x of [-.48,.48]) for(const z of [-.88,.88]) box(p,navy,.12,.20,.12,x,.10,z);
});
asset('rocket-poster','Rocket poster',p=>{
  image(p,.61,.87,0,.435,0,(ctx,w,h)=>{
    ctx.fillStyle='#232b62';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#75b4ff';
    for(let i=0;i<33;i++) ctx.fillRect((i*41+7)%w,(i*i*17+31)%h,2+i%3,2+i%3);
    ctx.translate(w*.51,h*.47);ctx.rotate(.42);
    ctx.fillStyle='#ffb831';ctx.beginPath();ctx.moveTo(-14,26);ctx.lineTo(0,72);ctx.lineTo(14,26);ctx.fill();
    ctx.fillStyle='#ed5265';ctx.fillRect(-23,3,46,30);
    ctx.fillStyle='#fff5dd';ctx.beginPath();ctx.moveTo(0,-62);ctx.quadraticCurveTo(32,-23,15,29);ctx.lineTo(-15,29);ctx.quadraticCurveTo(-32,-23,0,-62);ctx.fill();
    ctx.fillStyle='#43adef';ctx.beginPath();ctx.arc(0,-14,9,0,Math.PI*2);ctx.fill();
    ctx.setTransform(1,0,0,1,0,0);
    ctx.translate(0,h*.80);lettering(ctx,w,h*.16,'LIFT OFF',white,21);
  },[160,224]);
});
asset('wooden-desk','Wooden desk · working drawer',p=>{
  box(p,wood,1.24,.102,.66,0,.745,0);
  for(const x of [-.525,.525]) for(const z of [-.244,.244]) box(p,'#895234',.08,.71,.08,x,.355,z);
  box(p,wood,.41,.20,.047,.29,.608,-.265);
  for(const x of [.074,.505]) box(p,wood,.038,.20,.52,x,.605,-.011);
  const drawer=group(p,'drawer',.29,.59,.014);
  box(drawer,'#c68853',.38,.029,.46,0,-.073,0);
  for(const x of [-.173,.173]) box(drawer,'#c68853',.029,.123,.45,x,-.025,0);
  box(drawer,'#c68853',.37,.123,.03,0,-.025,-.214);
  box(drawer,'#b97641',.416,.157,.056,0,0,.249);
  box(drawer,ink,.12,.028,.046,0,.015,.289);
  p.userData.drawerTravel = .33;
});
asset('sleeping-bag','Floor sleeping bag',p=>{
  box(p,'#2a9e91',.71,.15,1.76,0,.076,0);
  box(p,'#45c9b3',.677,.119,1.37,0,.159,.16);
  box(p,'#b6eddb',.63,.12,.38,0,.129,-.64);
  for(const z of [-.40,-.20,0,.20,.40,.60]) box(p,'#2ba897',.55,.008,.015,0,.221,z);
  box(p,navy,.019,.01,1.25,.294,.221,.18);
  box(p,white,.028,.013,.064,.293,.224,-.387);
});
const playground = [];
function equipment(id,label,x,z,build) {
  playground.push({root:asset(id,label,build),x,z});
}
equipment('swings','Swing set',-5,-2,p=>{
  for (const x of [-2.1,2.1]) for (const z of [-.92,.92]) rod(p,blue,[x,0,z],[x,2.85,0],.13);
  rod(p,blue,[-2.21,2.85,0],[2.21,2.85,0],.145);
  for (const x of [-1,1]) {
    const seat=group(p,`swing.${x<0?'left':'right'}`,x,2.79,0);
    for(const s of [-1,1]) rod(seat,steel,[s*.29,0,0],[s*.29,-2.12,0],.032);
    box(seat,red,.69,.105,.35,0,-2.12,0);
  }
});
equipment('slide','Slide',-.5,-3,p=>{
  for(const x of [-.42,.42]) {
    rod(p,steel,[x,.05,-1.4],[x,1.94,-.13],.09);
    rod(p,blue,[x,0,-.28],[x,2.40,-.28],.115);
  }
  for(let i=0;i<7;i++){
    const t=i/7;
    rod(p,steel,[-.42,.18+1.76*t,-1.34+1.22*t],[.42,.18+1.76*t,-1.34+1.22*t],.06);
  }
  box(p,blue,.94,.12,.66,0,1.95,.02);
  const points=[[1.96,.28],[1.78,.72],[1.33,1.26],[.67,1.96],[.22,2.52],[.17,2.90]];
  for(let i=1;i<points.length;i++){
    const [a,z]=points[i-1], [b,w]=points[i];
    box(p,red,.78,.09,Math.hypot(b-a,w-z)+.045,0,(a+b)/2,(z+w)/2).rotation.x=-Math.atan2(b-a,w-z);
    for(const x of [-.37,.37]) rod(p,'#da2638',[x,a+.10,z],[x,b+.10,w],.105);
  }
});
equipment('climbing-frame','Climbing frame',-5,3,p=>{
  for(const x of [-1.12,1.12]) for(const z of [-.77,.77]){
    rod(p,green,[x,0,z],[x,2.29,z],.13);
    ball(p,'#ffc827',.17,.17,.17,x,2.29,z);
  }
  for(const z of [-.77,.77]) rod(p,green,[-1.12,2.26,z],[1.12,2.26,z],.12);
  for(let i=0;i<7;i++){
    const x=-1.12+i*.373;
    rod(p,'#ffc827',[x,2.26,-.77],[x,2.26,.77],.072);
  }
  for(const x of [-1.12,1.12]) for(let i=1;i<=6;i++) rod(p,blue,[x,i*.32,-.77],[x,i*.32,.77],.074);
});
equipment('sandbox','Wood-border sandbox',-.7,3,p=>{
  box(p,'#f4cc82',3.45,.19,2.95,0,.107,0);
  for(const z of [-1.49,1.49]) box(p,wood,3.66,.28,.19,0,.143,z);
  for(const x of [-1.73,1.73]) box(p,wood,.20,.28,3.18,x,.143,0);
  for(const x of [-1.74,1.74]) for(const z of [-1.49,1.49]) box(p,'#d58d4e',.31,.075,.31,x,.284,z);
  for(let i=0;i<31;i++){
    const x=((i*17)%37/36-.5)*3.15,z=((i*31)%53/52-.5)*2.6;
    ball(p,i%2?'#f8d799':'#e9b975',.06,.012,.068,x,.204,z);
  }
});
equipment('chain-link-fence','Chain-link fence · modular panel',0,0,p=>{
  for(const x of [-1.5,1.5]){
    tube(p,steel,.092,1.83,x,.915,0);
    ball(p,steel,.115,.115,.115,x,1.83,0);
  }
  for(const y of [.17,1.73]) rod(p,steel,[-1.5,y,0],[1.5,y,0],.068);
  for(const direction of [-1,1]) for(let step=-21;step<=21;step++){
    const x=step*.14;
    const lo=Math.max(0,x+1.5-3,x-1.5);
    const hi=Math.min(1.56,x+1.5);
    if(hi<=lo) continue;
    rod(p,'#a9bbc6',[direction*(x-lo),.17+lo,0],[direction*(x-hi),.17+hi,0],.021);
  }
});
equipment('basketball-court','Basketball hoop and asphalt',5.15,0,p=>{
  box(p,'#414852',6.65,.095,8.35,0,.05,0);
  for(const x of [-3,3]) box(p,white,.045,.005,7.70,x,.099,0);
  for(const z of [-3.85,3.85]) box(p,white,6,.005,.045,0,.099,z);
  for(const x of [-1.26,1.26]) box(p,white,.042,.005,2.83,x,.100,-2.41);
  box(p,white,2.52,.005,.049,0,.100,-1);
  for(let i=0;i<14;i++){
    const a=i*Math.PI/14,b=(i+1)*Math.PI/14;
    rod(p,white,[1.26*Math.cos(a),.105,-1+1.26*Math.sin(a)],[1.26*Math.cos(b),.105,-1+1.26*Math.sin(b)],.033);
  }
  tube(p,steel,.16,3.57,0,1.80,-3.4);
  box(p,blue,.30,.79,.32,0,.43,-3.4);
  box(p,white,1.60,.96,.085,0,3.63,-3.23);
  for(const x of [-.34,.34]) box(p,red,.048,.445,.02,x,3.52,-3.18);
  for(const y of [3.30,3.74]) box(p,red,.70,.042,.02,0,y,-3.18);
  rod(p,red,[0,3.25,-3.19],[0,3.25,-2.96],.07);
  mesh(p,new T.TorusGeometry(.239,.025,6,20),red,1,1,1,0,3.25,-2.71).rotation.x=Math.PI/2;
  for(let i=0;i<10;i++) for(const dir of [-1,1]){
    const a=i*Math.PI/5,b=a+dir*.46;
    rod(p,white,[.235*Math.cos(a),3.23,-2.71+.235*Math.sin(a)],
      [.14*Math.cos(b),2.89,-2.71+.14*Math.sin(b)],.015);
  }
});
asset('school-playground','Assembled school playground',p=>{
  box(p,'#86c65a',17.7,.095,10.9,0,.0475,0);
  box(p,'#d4c5ac',17.7,.045,1.1,0,.12,5.1);
  box(p,'#d4c5ac',1.65,.046,1.75,.78,.12,5.45);
  for(const {root,x,z} of playground){
    if(root.name==='chain-link-fence') {
      for(const fx of [-7.4,-4.4,-1.4,1.6,4.6,7.6]){
        const piece=root.clone();piece.position.set(fx,.10,-5.18);p.add(piece);
      }
      for(const fx of [-8.8,8.85]) for(const fz of [-3.65,-.65,2.35]){
        const piece=root.clone();piece.position.set(fx,.10,fz);piece.rotation.y=Math.PI/2;p.add(piece);
      }
    } else {
      const piece=root.clone();piece.position.set(x,.098,z);p.add(piece);
    }
  }
});
function glow(ctx,x,y,r,center,edge) {
  const gradient=ctx.createRadialGradient(x,y,0,x,y,r);
  gradient.addColorStop(0,center);gradient.addColorStop(1,edge);
  ctx.fillStyle=gradient;ctx.fillRect(x-r,y-r,r*2,r*2);
}
asset('sandbox-dust-burst','Sandbox dust burst · sprite',p=>{
  image(p,2.8,1.53,0,.76,0,(ctx,w,h)=>{
    for(const [x,y,r] of [[.20,.65,.19],[.31,.47,.22],[.46,.59,.26],[.58,.39,.24],[.73,.55,.23],[.83,.69,.15]]){
      glow(ctx,w*x,h*y,h*r,'#e1ad69dc','#e1ad6900');
    }
    ctx.fillStyle='#c99554b5';
    for(let i=0;i<13;i++){ctx.beginPath();ctx.arc(w*(.14+(i*11%29)/40),h*(.15+(i*13%31)/59),1.5+i%4,0,Math.PI*2);ctx.fill();}
  },[256,160]);
});
asset('guardian-shimmer','Guardian appears · shimmer sprite',p=>{
  image(p,2.55,2.55,0,1.275,0,(ctx,w,h)=>{
    glow(ctx,w/2,h/2,w*.49,'#a5e8ff98','#54b8ff00');
    glow(ctx,w/2,h/2,w*.33,'#fff2afab','#fff8c500');
    for(const [x,y,r] of [[.23,.31,14],[.8,.29,17],[.63,.18,11],[.31,.72,11],[.72,.69,10],[.55,.48,19]]){
      const a=x*w,b=y*h;
      glow(ctx,a,b,r*1.8,'#ffffffaa','#ffffff00');
      ctx.fillStyle='#fffde8';ctx.beginPath();ctx.moveTo(a,b-r);ctx.quadraticCurveTo(a+2,b-2,a+r*.65,b);
      ctx.quadraticCurveTo(a+2,b+2,a,b+r);ctx.quadraticCurveTo(a-2,b+2,a-r*.65,b);
      ctx.quadraticCurveTo(a-2,b-2,a,b-r);ctx.fill();
    }
  },[224,224]);
});
export let speechBubble;
asset('speech-bubble','Speech bubble · blank overlay',p=>{
  speechBubble=image(p,1.8,1.05,0,.525,0,(ctx,w,h)=>{
    ctx.beginPath();
    ctx.moveTo(34,8);ctx.lineTo(w-34,8);ctx.quadraticCurveTo(w-8,8,w-8,34);
    ctx.lineTo(w-8,h-53);ctx.quadraticCurveTo(w-8,h-27,w-34,h-27);
    ctx.lineTo(81,h-27);ctx.lineTo(49,h-8);ctx.lineTo(52,h-27);ctx.lineTo(34,h-27);
    ctx.quadraticCurveTo(8,h-27,8,h-53);ctx.lineTo(8,34);ctx.quadraticCurveTo(8,8,34,8);
    ctx.closePath();ctx.lineJoin='round';ctx.fillStyle='#fff';ctx.fill();
    ctx.lineWidth=7;ctx.strokeStyle='#17171c';ctx.stroke();
  },[320,186]);
});
