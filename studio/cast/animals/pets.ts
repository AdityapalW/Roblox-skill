import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

type Point = [number,number,number];
type Coat = 'tabby'|'tuxedo'|'golden'|'corgi';
export const pets = [
  {name:'Miso',coat:'tabby',label:'Orange tabby cat',main:'#c27a39',light:'#edd2a0',dark:'#824528',eye:'#a1b76b',collar:'#376e68'},
  {name:'Pepper',coat:'tuxedo',label:'Black-and-white tuxedo cat',main:'#2a2930',light:'#eee9df',dark:'#181921',eye:'#cbb257',collar:'#a54557'},
  {name:'Sunny',coat:'golden',label:'Golden retriever',main:'#c18a4b',light:'#edd0a0',dark:'#ab713a',eye:'#57382a',collar:'#496d8e'},
  {name:'Waffles',coat:'corgi',label:'Red-and-white corgi',main:'#bd793e',light:'#eee1c8',dark:'#94552d',eye:'#493127',collar:'#6e536f'},
] as const satisfies readonly {
  name:string;coat:Coat;label:string;main:string;light:string;dark:string;eye:string;collar:string;
}[];
type Look = (typeof pets)[number];
const mat=(color:string,roughness=.88)=>new T.MeshStandardMaterial({color,roughness});
const ink=mat('#211e23');
const highlight=mat('#fff5e5',.30);
const brass=mat('#bc9859',.38);
const tongue=mat('#ca7779');
const seedColor={tabby:39,tuxedo:77,golden:104,corgi:143};

function group(parent:T.Object3D,name:string,at:Point){
  const item=new T.Group();
  item.name=name;
  item.position.set(...at);
  parent.add(item);
  return item;
}
function mesh(parent:T.Object3D,geometry:T.BufferGeometry,material:T.Material|T.Material[],at:Point){
  const item=new T.Mesh(geometry,material);
  item.position.set(...at);
  parent.add(item);
  return item;
}
function box(parent:T.Object3D,size:Point,at:Point,material:T.Material|T.Material[],radius=.04){
  return mesh(parent,new RoundedBoxGeometry(...size,4,radius),material,at);
}
function ball(parent:T.Object3D,size:Point,at:Point,material:T.Material){
  const item=mesh(parent,new T.SphereGeometry(1,28,16),material,at);
  item.scale.set(...size);
  return item;
}
function pipe(parent:T.Object3D,points:Point[],radius:number,material:T.Material){
  const curve=new T.CatmullRomCurve3(points.map(point=>new T.Vector3(...point)));
  return mesh(parent,new T.TubeGeometry(curve,28,radius,8),material,[0,0,0]);
}

function paintCoat(look:Look,area:'body-side'|'body-top'|'body-front'|'head-front'|'plain',base:string=look.main){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=384;
  const ctx=canvas.getContext('2d');
  if(!ctx) throw new Error('Coat texture canvas unavailable');
  const size=384;
  ctx.fillStyle=base;
  ctx.fillRect(0,0,size,size);
  const bib=(color:string)=>{
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.moveTo(65,384);
    ctx.bezierCurveTo(85,303,124,288,128,138);
    ctx.quadraticCurveTo(194,225,249,132);
    ctx.bezierCurveTo(259,278,308,325,319,384);
    ctx.fill();
  };
  if(area==='body-front'&&look.coat!=='tabby') bib(look.light);
  if(area==='body-side'&&look.coat==='corgi'){
    ctx.fillStyle=look.light;
    ctx.beginPath();
    ctx.moveTo(0,296);
    ctx.bezierCurveTo(115,331,240,289,384,249);
    ctx.lineTo(384,384);
    ctx.lineTo(0,384);
    ctx.fill();
  }
  if(look.coat==='tabby'&&['body-side','body-top','head-front'].includes(area)){
    ctx.fillStyle=look.dark;
    const front=area==='head-front';
    if(front){
      ctx.lineWidth=9;
      ctx.lineCap='round';
      ctx.strokeStyle=look.dark;
      for(const [x,y,cx,cy,tx,ty] of [[144,35,168,94,181,110],[237,35,210,96,198,113],
        [88,57,103,97,123,119],[299,55,288,94,264,118],[36,166,62,182,88,185],[351,172,310,185,291,191]]){
        ctx.beginPath();
        ctx.moveTo(x,y);
        ctx.quadraticCurveTo(cx,cy,tx,ty);
        ctx.stroke();
      }
    }else{
      for(let i=0;i<6;i++){
        const x=11+i*69;
        ctx.beginPath();
        ctx.moveTo(x,-3);
        ctx.bezierCurveTo(x+33,75,x-8,92,x+32,217+(i%3)*21);
        ctx.bezierCurveTo(x+12,180,x-12,159,x-15,64);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  if(area==='head-front'&&look.coat==='corgi'){
    ctx.fillStyle=look.light;
    ctx.beginPath();
    ctx.moveTo(171,0);
    ctx.quadraticCurveTo(160,124,131,245);
    ctx.lineTo(110,384);
    ctx.lineTo(274,384);
    ctx.quadraticCurveTo(246,118,212,0);
    ctx.fill();
  }
  if(area==='head-front'&&look.coat==='tuxedo') bib(look.light);

  let seed=seedColor[look.coat]+area.length*113;
  const random=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
  ctx.lineCap='round';
  for(let i=0;i<7200;i++){
    const x=random()*size,y=random()*size,l=2+random()*12;
    ctx.strokeStyle=i%3===0?'#fff5e923':'#1b10181d';
    ctx.lineWidth=.45+random()*.75;
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.quadraticCurveTo(x+l*.25,y+l*.53,x+l*.69,y+l);
    ctx.stroke();
  }
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map:tex,roughness:.87});
}
function ear(parent:T.Group,size:Point,at:Point,outer:T.Material,inner:T.Material,flop:boolean,side:number){
  const pivot=group(parent,side<0?'ear.R':'ear.L',at);
  const outline=new T.Shape();
  if(flop){
    outline.moveTo(-.42,.20);
    outline.quadraticCurveTo(-.56,-.30,-.42,-.87);
    outline.quadraticCurveTo(-.30,-1,.05,-.95);
    outline.quadraticCurveTo(.43,-.87,.46,-.05);
    outline.quadraticCurveTo(.34,.24,-.42,.20);
  }else{
    outline.moveTo(-.49,0);
    outline.quadraticCurveTo(-.43,.53,-.03,.99);
    outline.quadraticCurveTo(.32,.82,.49,0);
    outline.closePath();
  }
  const leather=new T.ExtrudeGeometry(outline,{depth:.274,bevelEnabled:true,bevelThickness:.064,bevelSize:.047,bevelSegments:3,curveSegments:16});
  const shell=mesh(pivot,leather,outer,[0,0,-size[2]*.16]);
  shell.scale.set(...size);
  const insert=mesh(pivot,new T.ShapeGeometry(outline),inner,[0,flop?-.025:.046,size[2]*.254]);
  insert.scale.set(size[0]*.72,size[1]*.78,1);
  pivot.rotation.z=side*(flop?.21:-.15);
  pivot.rotation.y=side*.17;
}

export function buildPet(look:Look){
  const root=new T.Group();
  root.name=look.name.toLowerCase();
  const cat=look.coat==='tabby'||look.coat==='tuxedo';
  const corgi=look.coat==='corgi';
  const legHeight=cat?.63:corgi?.39:.79;
  const width=cat?.70:corgi?.87:.97;
  const length=cat?1.44:corgi?1.64:1.78;
  const torsoY=legHeight+(cat?.28:.36);
  const chestZ=length*.31;
  const neckY=torsoY+(cat?.23:corgi?.26:.31);
  const headY=neckY+(cat?.35:corgi?.38:.43);
  const headZ=length*.52;
  const coat=paintCoat(look,'plain');
  const dark=mat(look.dark), light=paintCoat(look,'plain',look.light);
  const rear=paintCoat(look,'body-side');
  const side=paintCoat(look,'body-side');
  const front=paintCoat(look,'body-front');
  const top=paintCoat(look,'body-top');
  const body=group(root,'body',[0,torsoY,0]);
  const bodyHeight=cat?.57:corgi?.66:.76;
  box(body,[width,bodyHeight,length],[0,0,0],[side,side,top,coat,front,rear],cat?.16:.18);
  const neck=group(body,'neck',[0,neckY-torsoY,chestZ]);
  const collar=mat(look.collar,.54);
  ball(neck,[width*.445,.266,.32],[0,0,0],coat);
  if(look.coat!=='tabby'){
    ball(neck,[width*.325,.253,.107],[0,-.18,.261],light);
  }
  const band=mesh(neck,new T.CylinderGeometry(1,1,.088,42,1,true),collar,[0,-.072,0]);
  band.scale.set(width*.452,1,.323);
  const collarTag=ball(neck,[.061,.079,.021],[.063,-.152,.324],brass);
  collarTag.rotation.z=-.19;
  ball(neck,[.018,.018,.005],[.060,-.123,.344],ink);

  for(const [end,z] of [['front',length*.345],['rear',-length*.348]] as const){
    for(const side of [-1,1]){
      const leg=group(body,`leg.${end}.${side<0?'right':'left'}`,[side*width*.326,-.08,z]);
      const pawHeight=cat?.137:corgi?.142:.183;
      const lower=torsoY-.08-pawHeight*.53;
      const limbWidth=cat?.204:corgi?.257:.289;
      box(leg,[limbWidth,lower+.109,limbWidth*.93],[0,-lower*.48,0],coat,.065);
      if(look.coat!=='golden'){
        const sock=look.coat==='tabby'&&end==='rear'?coat:light;
        box(leg,[limbWidth*1.03,lower*.27+.08,limbWidth*.98],[0,-lower*.83,0],sock,.052);
      }
      const paw=group(leg,'paw',[0,pawHeight*.5-(torsoY-.08),.046]);
      box(paw,[limbWidth*1.18,pawHeight,limbWidth*1.48],[0,0,0],look.coat==='golden'?coat:light,.052);
      for(const toe of [-1,1]){
        pipe(paw,[[toe*limbWidth*.17,pawHeight*.27,limbWidth*.69],
          [toe*limbWidth*.16,pawHeight*.47,limbWidth*.56],[toe*limbWidth*.15,pawHeight*.49,limbWidth*.42]],.0049,dark);
      }
      const pad=mat(cat?'#8c655e':'#514254');
      ball(paw,[limbWidth*.26,.012,limbWidth*.27],[0,-pawHeight*.48,-.025],pad);
      for(const toe of [-1,0,1]){
        ball(paw,[limbWidth*.105,.009,limbWidth*.105],[toe*limbWidth*.22,-pawHeight*.48,.074],pad);
      }
    }
  }

  const head=group(neck,'head',[0,headY-neckY,headZ-chestZ]);
  const headWidth=cat?.84:corgi?.88:.98;
  const headHeight=cat?.64:corgi?.68:.73;
  const headDepth=cat?.67:corgi?.75:.82;
  const face=paintCoat(look,'head-front');
  box(head,[headWidth,headHeight,headDepth],[0,0,0],[coat,coat,coat,coat,face,coat],cat?.135:.158);
  const earSize:Point=cat?[.267,.314,.21]:corgi?[.340,.457,.245]:[.354,.538,.25];
  for(const side of [-1,1]){
    ear(head,earSize,[side*headWidth*(cat?.318:corgi?.318:.507),
      cat?.219:corgi?.229:.248,cat?-.064:-.054],cat?coat:dark,mat(cat?'#b77872':corgi?'#bd867e':'#a66a52'),!cat&&!corgi,side);
  }
  const muzzleZ=headDepth*.475;
  if(cat){
    for(const side of [-1,1]){
      ball(head,[.135,.098,.092],[side*.108,-.147,muzzleZ],light);
    }
    const nose=ball(head,[.072,.045,.040],[0,-.127,muzzleZ+.092],mat(look.coat==='tabby'?'#915c58':'#9e6367',.62));
    nose.rotation.z=.05;
  }else{
    const muzzle=ball(head,[corgi?.28:.324,corgi?.166:.18,corgi?.233:.287],
      [0,-.129,muzzleZ+.079],light);
    muzzle.rotation.x=.07;
    ball(head,[corgi?.125:.142,.079,.070],[0,-.101,muzzleZ+(corgi?.287:.337)],ink);
    ball(head,[.049,.019,.010],[-.028,-.072,muzzleZ+(corgi?.353:.403)],mat('#665957',.42));
    if(!corgi){
      ball(head,[.115,.071,.021],[.028,-.272,muzzleZ+.243],ink);
      ball(head,[.058,.080,.028],[.047,-.295,muzzleZ+.251],tongue);
      pipe(head,[[.047,-.271,muzzleZ+.278],[.044,-.301,muzzleZ+.280],[.043,-.334,muzzleZ+.275]],.004,mat('#aa555b'));
    }
  }
  for(const side of [-1,1]){
    const x=side*headWidth*(cat?.257:.248);
    const y=cat?.033:.054;
    const z=headDepth*.489;
    const eye=group(head,side<0?'eye.R':'eye.L',[x,y,z]);
    eye.rotation.y=side*.17;
    ball(eye,[cat?.088:.083,cat?.099:.086,.038],[0,0,0],ink);
    ball(eye,[cat?.070:.060,cat?.079:.063,.022],[-side*.002,-.001,.026],mat(look.eye,.38));
    ball(eye,[cat?.021:.037,cat?.068:.041,.013],[0,0,.043],ink);
    ball(eye,[.019,.019,.010],[-.021,.027,.052],highlight);
    ball(eye,[.007,.007,.005],[.021,-.022,.053],highlight);
    if(!cat){
      const brow=ball(head,[.079,.026,.021],[x,.173,z-.011],look.coat==='corgi'?light:dark);
      brow.rotation.z=side*.145;
    }
    if(cat){
      for(let i=0;i<3;i++){
        const start:Point=[side*(.128+i*.016),-.155-i*.022,muzzleZ+.075-i*.009];
        const end:Point=[side*(.564+i*.017),-.108-i*.066,muzzleZ+.017-i*.012];
        pipe(head,[start,[side*.330,start[1]+.013,muzzleZ+.071],end],.0034,look.coat==='tuxedo'?highlight:mat('#e7d8bb'));
        ball(head,[.009,.008,.005],[side*(.116+i*.034),-.143-i*.014,muzzleZ+.089-i*.006],dark);
      }
    }
  }
  const mouthZ=muzzleZ+(cat?.094:corgi?.245:.257);
  if(cat||corgi) pipe(head,[[-.122,-.199,mouthZ],[0,-.228,mouthZ+.012],[.122,-.199,mouthZ]],.008,ink);
  if(cat) pipe(head,[[0,-.151,mouthZ],[0,-.175,mouthZ+.010],[0,-.215,mouthZ+.011]],.0067,ink);

  const tail=group(body,'tail',[0,.088,-length*.48]);
  const tailPoints:Point[]=cat?
    [[0,0,0],[.048,.199,-.19],[.116,.516,-.30],[.135,.802,-.35],[.087,1.01,-.29],[-.041,1.067,-.20]]:
    corgi?[[0,0,0],[.024,.128,-.135],[.042,.183,-.252]]:
      [[0,0,0],[.036,.079,-.246],[.13,.261,-.514],[.173,.550,-.763],[.268,.638,-.905]];
  const tailPath=new T.CatmullRomCurve3(tailPoints.map(point=>new T.Vector3(...point)));
  const sections=38;
  const radial=16;
  const frames=tailPath.computeFrenetFrames(sections,false);
  const coords:number[]=[];
  const rgb:number[]=[];
  const faces:number[]=[];
  const startColor=new T.Color(look.main);
  const endColor=new T.Color(cat&&look.coat==='tabby'?look.dark:look.light);
  for(let i=0;i<=sections;i++){
    const t=i/sections, center=tailPath.getPointAt(t);
    const fullness=(cat?.081:corgi?.126:.155)*(1-.93*t**2.1);
    const color=startColor.clone().lerp(endColor,look.coat==='tabby'? (Math.cos(t*39)>0.00?.93:.1): T.MathUtils.smoothstep(t,.47,1)*.87);
    for(let j=0;j<radial;j++){
      const angle=j/radial*Math.PI*2;
      const edge=center.clone().addScaledVector(frames.normals[i],Math.cos(angle)*fullness)
        .addScaledVector(frames.binormals[i],Math.sin(angle)*fullness);
      coords.push(edge.x,edge.y,edge.z);
      rgb.push(color.r,color.g,color.b);
      if(i===sections) continue;
      const v=i*radial+j,n=i*radial+(j+1)%radial;
      faces.push(v,n,v+radial,n,n+radial,v+radial);
    }
  }
  const tailGeo=new T.BufferGeometry();
  tailGeo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  tailGeo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  tailGeo.setIndex(faces);
  tailGeo.computeVertexNormals();
  mesh(tail,tailGeo,new T.MeshStandardMaterial({vertexColors:true,roughness:.87}),[0,0,0]);
  return {root,headPoint:new T.Vector3(0,headY,headZ)};
}
