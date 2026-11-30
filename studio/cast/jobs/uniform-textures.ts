/// <reference types="vite/client" />
import * as T from 'three';
import type { WardrobeMaps } from '../npcs/lineup';
import type { JobLook } from './roster';
import denimUrl from './textures/denim.jpg?url';
import linenUrl from './textures/linen.jpg?url';

const size = 512;
const cream = '#eee6d7';
const dark = '#2e3039';
const silver = '#bac2be';
const rust = '#a83140';
type Paint = (ctx:CanvasRenderingContext2D)=>void;

function canvas(paint:Paint){
  const result=document.createElement('canvas');
  result.width=result.height=size;
  const ctx=result.getContext('2d');
  if(!ctx) throw new Error('Uniform texture canvas unavailable');
  paint(ctx);
  return result;
}
async function photograph(url:string){
  const image=new Image();
  image.src=url;
  await image.decode();
  return canvas(ctx=>{
    ctx.drawImage(image,0,0,size,size);
    const pixels=ctx.getImageData(0,0,size,size);
    const data=pixels.data;
    const light=new Float32Array(size*size);
    let total=0;
    for(let i=0;i<light.length;i++){
      const o=i*4;
      light[i]=data[o]*.21+data[o+1]*.72+data[o+2]*.07;
      total+=light[i];
    }
    const mean=total/light.length;
    for(let i=0;i<light.length;i++){
      const value=128+Math.max(-108,Math.min(108,(light[i]-mean)*3.3));
      data.fill(value,i*4,i*4+3);
    }
    ctx.putImageData(pixels,0,0);
  });
}

const [linen,denim]=await Promise.all([photograph(linenUrl),photograph(denimUrl)]);

function path(ctx:CanvasRenderingContext2D,points:number[],fill?:string,stroke?:string,width=2){
  ctx.beginPath();
  ctx.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1]);
  if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.lineJoin='round';ctx.stroke();}
}
function text(ctx:CanvasRenderingContext2D,label:string,x:number,y:number,height:number,color=cream){
  ctx.fillStyle=color;
  ctx.font=`850 ${height}px system-ui,sans-serif`;
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.fillText(label,x,y);
}
function fabric(ctx:CanvasRenderingContext2D,color:string,photo:HTMLCanvasElement,opacity=.68){
  ctx.fillStyle=color;
  ctx.fillRect(0,0,size,size);
  ctx.save();
  ctx.globalCompositeOperation='soft-light';
  ctx.globalAlpha=opacity;
  ctx.drawImage(photo,0,0);
  ctx.restore();
}
function fold(ctx:CanvasRenderingContext2D,y:number,x:number,width:number,direction:number){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(direction);
  ctx.scale(width,10);
  for(const [offset,color] of [[-.26,'#ffffff20'],[.21,'#0000002b']] as const){
    const ridge=ctx.createRadialGradient(0,offset,0,0,offset,1);
    ridge.addColorStop(0,color);
    ridge.addColorStop(1,'#00000000');
    ctx.fillStyle=ridge;
    ctx.beginPath();
    ctx.ellipse(0,offset,1,1,0,0,Math.PI*2);
    ctx.fill();
  }
  ctx.restore();
}
function stitching(ctx:CanvasRenderingContext2D,points:number[],color='#f8e4ce62'){
  ctx.save();
  ctx.setLineDash([4,4]);
  path(ctx,points,undefined,color,1.55);
  ctx.restore();
}
function rectangle(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string){
  ctx.fillStyle=color;
  ctx.fillRect(x,y,w,h);
}
function dot(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,color:string){
  ctx.beginPath();
  ctx.arc(x,y,r,0,2*Math.PI);
  ctx.fillStyle=color;
  ctx.fill();
}
function pocket(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string){
  path(ctx,[x,y,x+w,y,x+w,y+h-9,x+w-10,y+h,x+10,y+h,x,y+h-9],color,'#15131a58',2.3);
  rectangle(ctx,x,y,w,12,'#ffffff29');
  stitching(ctx,[x+5,y+9,x+5,y+h-11,x+12,y+h-5,x+w-11,y+h-5,x+w-5,y+h-10,x+w-5,y+8]);
}
function shade(ctx:CanvasRenderingContext2D,clothesColor:string,photo=linen){
  fabric(ctx,clothesColor,photo);
  const edge=ctx.createLinearGradient(0,0,size,0);
  edge.addColorStop(0,'#17101738');
  edge.addColorStop(.19,'#18111900');
  edge.addColorStop(.48,'#ffffff12');
  edge.addColorStop(.83,'#00000000');
  edge.addColorStop(1,'#1b111b33');
  ctx.fillStyle=edge;
  ctx.fillRect(0,0,size,size);
  fold(ctx,328,113,98,.13);
  fold(ctx,374,431,88,-.17);
  fold(ctx,457,211,140,.026);
  rectangle(ctx,0,492,size,20,'#14101622');
  stitching(ctx,[2,499,510,499],'#dfd4d642');
}
function interlining(ctx:CanvasRenderingContext2D,look:JobLook){
  const doctor=look.job==='doctor';
  const open=['mayor','teacher','doctor'].includes(look.job);
  if(open){
    const color=doctor?'#57837f':look.layerColor;
    path(ctx,[177,0,335,0,325,133,300,270,300,512,209,512,209,268,186,130],color);
    stitching(ctx,[188,17,201,142,218,258,218,496],'#fff5db77');
    stitching(ctx,[324,17,312,142,291,258,291,496],'#fff5db77');
    if(look.job!=='teacher'){
      const lapelColor=doctor?'#f4f2e9':'#3a5087';
      path(ctx,[189,11,104,56,157,101,132,127,225,232,204,108],lapelColor,'#191b423b',3);
      path(ctx,[323,11,408,56,355,101,380,127,287,232,308,108],lapelColor,'#191b423b',3);
    }
    for(const y of [221,302,379,455]) dot(ctx,215,y,4,doctor?'#bab6ac':'#454250');
  }else if(look.top==='polo'){
    path(ctx,[150,8,223,12,248,42,212,99,177,79],look.layerColor);
    path(ctx,[362,8,289,12,264,42,300,99,335,79],look.layerColor);
    rectangle(ctx,239,12,34,127,'#19181e32');
    for(const y of [50,90,126]) dot(ctx,256,y,3,cream);
  }else{
    ctx.beginPath();
    ctx.ellipse(256,1,105,50,0,0,Math.PI);
    ctx.lineWidth=14;
    ctx.strokeStyle='#29202953';
    ctx.stroke();
  }
}

function apron(ctx:CanvasRenderingContext2D,color:string){
  ctx.save();
  path(ctx,[149,125,362,125,431,512,81,512],color);
  ctx.clip();
  fabric(ctx,color,linen,.60);
  fold(ctx,385,240,205,-.08);
  ctx.restore();
  path(ctx,[147,128,140,57,111,1],undefined,color,20);
  path(ctx,[366,127,374,57,401,1],undefined,color,20);
  stitching(ctx,[151,135,357,135,419,510],'#4e485a75');
  stitching(ctx,[151,135,90,510],'#4e485a75');
  pocket(ctx,144,357,224,118,color);
}
function sash(ctx:CanvasRenderingContext2D,reverse=false){
  ctx.save();
  ctx.translate(reverse?275:256,250);
  ctx.rotate(reverse?-.82:.82);
  rectangle(ctx,-357,-50,705,100,'#b99958');
  rectangle(ctx,-357,-45,705,89,cream);
  stitching(ctx,[-355,-39,343,-39],'#9e805aaa');
  stitching(ctx,[-355,38,343,38],'#9e805aaa');
  if(!reverse) text(ctx,'MAYOR',0,0,43,'#323751');
  ctx.restore();
}
function vest(ctx:CanvasRenderingContext2D){
  const hiVis='#bbc93d';
  for(const [x,w] of [[16,184],[312,184]]){
    rectangle(ctx,x,23,w,477,hiVis);
    rectangle(ctx,x+w/2-17,24,34,382,silver);
    rectangle(ctx,x,363,w,28,silver);
    stitching(ctx,[x+6,499,x+w-6,499],'#354a3377');
  }
}
function front(ctx:CanvasRenderingContext2D,look:JobLook){
  shade(ctx,look.topColor,look.job==='mechanic'?denim:linen);
  interlining(ctx,look);
  switch(look.job){
    case 'mayor':
      path(ctx,[242,15,268,15,281,150,254,173,233,148],rust);
      pocket(ctx,345,117,112,24,'#24365d');
      path(ctx,[355,116,363,101,381,109,412,100,428,116],rust);
      sash(ctx);
      break;
    case 'baker': apron(ctx,'#e7e6de'); break;
    case 'grocer':
      apron(ctx,'#37614d');
      rectangle(ctx,303,152,53,26,cream);
      text(ctx,'MARKET',329,166,11,'#345344');
      break;
    case 'teacher':
      fold(ctx,289,132,97,-.09);
      fold(ctx,364,389,74,.16);
      break;
    case 'custodian':
      pocket(ctx,313,135,130,104,'#486774');
      text(ctx,'FACILITIES',379,153,20);
      break;
    case 'doctor':
      pocket(ctx,329,312,133,97,'#e8e7e0');
      pocket(ctx,52,310,133,97,'#e6e5de');
      rectangle(ctx,353,315,4,38,'#324d73');
      rectangle(ctx,358,317,4,34,'#242a36');
      break;
    case 'nurse':
      path(ctx,[153,12,196,84,256,137,316,84,359,12],undefined,'#68a8a9',13);
      stitching(ctx,[158,11,201,78,252,131,310,79,355,12]);
      pocket(ctx,331,134,122,102,'#397f88');
      rectangle(ctx,86,121,70,45,cream);
      text(ctx,'CARE',121,144,21,'#24606b');
      break;
    case 'mechanic':
      rectangle(ctx,0,0,size,115,'#ad433f');
      stitching(ctx,[0,110,512,110]);
      rectangle(ctx,252,54,8,434,'#a9a7a5');
      for(let y=73;y<488;y+=7) rectangle(ctx,250,y,12,2,'#39343a');
      pocket(ctx,75,143,133,81,'#282b35');
      text(ctx,'AUTO',142,158,24);
      break;
    case 'construction': vest(ctx); break;
    case 'mail':
      pocket(ctx,59,146,115,100,'#608caf');
      text(ctx,'MAIL',116,129,23,'#2c5077');
      break;
    case 'lifeguard':
      text(ctx,'LIFEGUARD',256,126,55);
      rectangle(ctx,245,199,22,68,cream);
      rectangle(ctx,223,222,66,22,cream);
      break;
    case 'ranger':
      pocket(ctx,46,135,143,102,'#526b57');
      text(ctx,'PARKS',118,157,25);
      rectangle(ctx,0,450,size,29,dark);
      rectangle(ctx,226,446,59,37,'#bc9e64');
      break;
  }
}
function back(ctx:CanvasRenderingContext2D,look:JobLook){
  shade(ctx,look.topColor,look.job==='mechanic'?denim:linen);
  stitching(ctx,[34,79,196,91,317,91,480,79],'#f9f0dd49');
  if(look.job==='mayor') sash(ctx,true);
  if(look.job==='baker'||look.job==='grocer'){
    const apronColor=look.job==='baker'?'#e7e6de':'#37614d';
    path(ctx,[156,0,184,108,256,206,39,205],undefined,apronColor,17);
    path(ctx,[356,0,328,108,256,206,473,205],undefined,apronColor,17);
    path(ctx,[256,206,220,231,244,248,256,206,282,235,263,251,256,206,243,272],undefined,apronColor,10);
  }
  if(look.job==='construction') vest(ctx);
  if(look.job==='mechanic') rectangle(ctx,0,0,size,115,'#ad433f');
  if(look.job==='lifeguard') text(ctx,'LIFEGUARD',256,119,50);
  if(look.job==='ranger') rectangle(ctx,0,450,size,29,dark);
}
function map(paint:Paint){
  const diffuse=new T.CanvasTexture(canvas(paint));
  diffuse.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map:diffuse,roughness:.86});
}
function six(generic:T.Material,frontMap:T.Material,backMap=frontMap){
  return [generic,generic,generic,generic,frontMap,backMap];
}
export function uniformMaps(look:JobLook):WardrobeMaps{
  const outer=map(ctx=>shade(ctx,look.topColor));
  const chest=six(outer,map(ctx=>front(ctx,look)),map(ctx=>back(ctx,look)));
  const sleeve=map(ctx=>{
    shade(ctx,look.topColor,look.job==='mechanic'?denim:linen);
    stitching(ctx,[29,0,33,496]);
    fold(ctx,413,260,235,-.11);
    if(look.job==='mechanic') rectangle(ctx,0,0,size,156,'#ad433f');
    if(look.job==='ranger'){
      path(ctx,[179,70,332,70,320,171,256,205,192,171],'#485f48');
      text(ctx,'PARKS',256,125,30);
    }
  });
  const pants=map(ctx=>{
    const rough=['mechanic','construction','custodian','baker'].includes(look.job);
    shade(ctx,look.pantsColor,rough?denim:linen);
    stitching(ctx,[43,0,40,512],'#dbd0c450');
    stitching(ctx,[49,0,46,512],'#17141e55');
    const shift=look.name.charCodeAt(0)%39;
    for(const [x,y,d] of [[159,96,.15],[302,205,-.17],[233,350,.073],[336,466,-.13]]) fold(ctx,y+shift,x,154,d);
    if(look.job==='mechanic') pocket(ctx,103,190,180,122,'#303340');
  });
  return {chest,sleeve:six(sleeve,sleeve),leg:six(pants,pants)};
}
export function apronHemMap(color:string){
  return map(ctx=>{
    fabric(ctx,color,linen);
    fold(ctx,288,291,240,.04);
    stitching(ctx,[15,26,15,477,490,477,490,27],'#776e67ab');
  });
}
