import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export {T};
const rounded=new RoundedBoxGeometry(1,1,1,1,.055);
const geo={box:rounded,ball:new T.SphereGeometry(.5,12,8),tube:new T.CylinderGeometry(.5,.5,1,12),plane:new T.PlaneGeometry()};
const cache=new Map();
export function mat(color,options={}){const key=JSON.stringify([color,options]);if(!cache.has(key))cache.set(key,new T.MeshStandardMaterial({color,roughness:.65,...options}));return cache.get(key);}
export const glow=c=>mat(c,{emissive:c,emissiveIntensity:1.8});
export function group(p,name,x=0,y=0,z=0){const g=new T.Group();g.name=name;g.position.set(x,y,z);p?.add(g);return g;}
export function mesh(p,g,c,w,h,d,x=0,y=0,z=0){const o=new T.Mesh(g,typeof c==='string'?mat(c):c);o.scale.set(w,h,d);o.position.set(x,y,z);p.add(o);return o;}
export const box=(p,c,w,h,d,x=0,y=0,z=0)=>mesh(p,geo.box,c,w,h,d,x,y,z);
export const ball=(p,c,w,h,d,x=0,y=0,z=0)=>mesh(p,geo.ball,c,w,h,d,x,y,z);
export const tube=(p,c,w,h,x=0,y=0,z=0)=>mesh(p,geo.tube,c,w,h,w,x,y,z);
export const plane=(p,c,w,h,x=0,y=0,z=0)=>mesh(p,geo.plane,c,w,h,1,x,y,z);
export function rod(p,c,a,b,w){const v=new T.Vector3(...a),delta=new T.Vector3(...b).sub(v);const o=tube(p,c,w,delta.length(),...v.addScaledVector(delta,.5).toArray());o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return o;}
export function label(p,text,w,h,x,y,z,bg='#eee9df',fg='#273746'){
 const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);ctx.fillStyle=fg;ctx.font='bold 38px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,64,490);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return plane(p,new T.MeshBasicMaterial({map,side:T.DoubleSide}),w,h,x,y,z);
}
const art=new Map();
for(const [file,data] of Object.entries(globalThis.__ART_DATA__||{})){const tex=await new T.TextureLoader().loadAsync(data);tex.colorSpace=T.SRGBColorSpace;art.set(file,tex);}
export function artSlot(p,file,w,h,x,y,z){
 const o=art.has(file)?plane(p,new T.MeshBasicMaterial({map:art.get(file),side:T.DoubleSide,transparent:['happy-10th-bunting.png','lemonade-empire-logo.png'].includes(file),alphaTest:['happy-10th-bunting.png','lemonade-empire-logo.png'].includes(file)?.01:0}),w,h,x,y,z):label(p,file.replace('.png','').replaceAll('-',' '),w,h,x,y,z);
 o.name='art.'+file.replace('.png','');o.userData.artSource='studio/public/art/'+file;o.userData.placeholder=!art.has(file);return o;
}
export function polygon(p,name,points,c){const shape=new T.Shape(points.map(v=>new T.Vector2(...v)));const o=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({color:c,side:T.DoubleSide}));o.name=name;p.add(o);return o;}
