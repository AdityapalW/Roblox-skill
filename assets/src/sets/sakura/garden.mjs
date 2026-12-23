import {T,box,mesh,mat,plane,cyl} from '../../../../tools/asset-kit.mjs';
import {unit} from './export.mjs';
let seed=9246;
const r=()=> (seed=seed*16807%2147483647)/2147483647,choose=a=>a[Math.floor(r()*a.length)];
const green=['456544','78913d','8fa548','647d45','395f40'];
const m=c=>mat(c,'#'+c);
export function garden(root,shop){
 const trees=[];
 root.traverse(o=>{
 if(!o.isMesh)return;
 const col=o.material.name;
 if(['948586','a89a92','97898a','b3a196','928381'].includes(col)&&o.position.y===-.165){
  o.material=mat('art:s8-paver'+Math.floor(r()*6),'#ffffff');
  o.rotation.y=(r()-.5)*.012;
  o.scale.x=.993+r()*.006;
  o.scale.z=.992+r()*.007;
 }
 if(o.geometry.type==='IcosahedronGeometry'&&o.position.y>2.6&&o.scale.x>.19&&['ed8ea9','f9acbe','ffced6','ffdbe0','ffa8be','ffdde2','f7a5bd','ffd1d9','fff0ed','e988a9'].includes(col))trees.push(o);
 });
 const start=root.children.length;
 for(let o of trees){
  const {x,y,z}=o.position,s=o.scale.x;
  o.scale.multiplyScalar(.59);
  const id=r()>.72?0:r()>.42?1:2;
  const material=mat('art:s8-spray'+id,'#ffffff',{side:T.DoubleSide});
  material.alphaTest=.41;material.emissive.setHex(0xffafca);material.emissiveIntensity=.095;
  for(let j=0;j<4;j++){
   const a=r()*6.28;
   const spray=plane(root,2.64*s,2.27*s,x+Math.cos(a)*s*.33,Math.max(2.38+s*1.88,y+s*(r()-.64)*.7),z+Math.sin(a)*s*.33,material,[j===3?1.38:r()*.87-.46,j*1.9+r()*.54,r()*.84-.42 ,'YXZ']);
   if(shop&&Math.abs(spray.position.z)<5.2+1.8*s&&Math.abs(spray.position.x)<4.7+1.8*s){
    spray.position.y=Math.max(spray.position.y,4.12+s*1.8)
   }
  }
 }
 unit(root,start,shop?'ShopPetals':'LanePetals',[0,0,0],'Blossom sprays • visibility');
}
export function landscape(root){
 const start=root.children.length;
 const q=new T.PlaneGeometry(166,144,142,128);q.rotateX(-Math.PI/2);
 function elevation(x,z){
  const d=Math.hypot(Math.max(-13-x,x-57,0),Math.max(-6-z,z-22,0));
  return -.22+Math.min(1,d*.18)*(1.1+.7*Math.sin(x*.56+z*.23)+.37*Math.cos(z*.74+x*.17)+Math.max(0,d-6)*(.27+.082*Math.sin(x*.23)+.121*Math.cos(z*.31)));
 }
 const p=q.attributes.position,colors=[];
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)+18,z=p.getZ(i)+8,h=elevation(x,z);
  p.setXYZ(i,x,h,z);const c=new T.Color(h>6?0x66837c:h>2?0x69844b:0x85934c);c.multiplyScalar(.77+r()*.4);colors.push(c.r,c.g,c.b)
 }
 q.setAttribute('color',new T.Float32BufferAttribute(colors,3));q.computeVertexNormals();
 const hill=mat('Hills','#ffffff');hill.vertexColors=true;mesh(root,q,hill);
 for(let j=0;j<850;j++){
  let x=-28+r()*104,z=-29+r()*77;
  if(x>-14&&x<59&&z>-7&&z<23)continue;
  let y=elevation(x,z),h=1.64+r()*4.54;
  const tint=m(choose(['335955','415e50','536e56','476752','567661']));
  if(j%3===0){
   for(let k=0;k<3;k++)cyl(root,.012,h*(.31-.056*k),h*.61,x,y+h*(.32+k*.225),z,tint,7);
  }else{
   cyl(root,.075,.165,h*.73,x,y+h*.24,z,m('483932'),5);
   for(let k=0;k<4;k++){
    const a=k*2.4,d=k===3?0:h*.184;
    mesh(root,new T.IcosahedronGeometry(1),k===3?m(choose(['758845','789453','476953'])):tint,[x+d*Math.cos(a),y+h*(.58+k*.068),z+d*Math.sin(a)],[.14,k*.69,.19]).scale.set(h*.28,h*.322,h*.291)
   }
  }
 }
 // Groundcover follows each residential lot beyond the camera-facing walls.
 for(const [x,z,side] of [[14.3,-1.62,-1],[23.9,-2.27,-1],[34,-1.65,-1],[-7,21.35,1],[4.1,22.32,1],[15.9,21.21,1],[28.6,21.65,1]]){
  const z0=z+side*1.85;
  for(let j=0;j<3;j++){
   box(root,7.59,.09,.07,x,.3+j*.28,z0,m('603c33'));
   for(let k of [-1,1])box(root,.07,.09,1.91,x+k*3.78,.3+j*.28,z+side*.948,m('603c33'))
  }
  for(let j=-3;j<=3;j++)box(root,.144,1.324,.133,x+j*1.26,.42,z0,m('49313a'));
  for(let j=0;j<46;j++){
   const u=x+(r()-.5)*8.02,v=z0+side*(.28+r()*.97);
   const size=.27+r()*.57;
   mesh(root,new T.IcosahedronGeometry(1),m(choose(green)),[u,elevation(u,v)+size*.47,v],[r(),r(),r()]).scale.set(size,size*.93,size*.79)
  }
 }
 unit(root,start,'Valley');
 const edge=root.children.length;
 const pos=[],cols=[];
 function leaf(x,y,z,h,a,w,c){
  const u=Math.cos(a)*w,v=Math.sin(a)*w;
  pos.push(x-u,y,z-v,x+u,y,z+v,x+v*2.8,y+h,z-u*2.8);
  const color=new T.Color(c);
  for(let f of [.46,.58,1.23])cols.push(color.r*f,color.g*f,color.b*f)
 }
 for(let j=0;j<480;j++){
  let x=-11+r()*52,z=r()>.5?12.63+r()*1.21:4.53+r()*.99;
  if(Math.abs(x)<4.8&&z<7||[14.3,23.9,34,4.1,-7,15.9,28.6].some(a=>Math.abs(a-x)<1.32))continue;
  if(Math.abs(z-13.17)<.24||Math.abs(z-5.13)<.21)continue;
  for(let k=0;k<18;k++){
   let X=x+(r()-.5)*.55,Z=z+(r()-.5)*.27;
   leaf(X,-.12,Z,.126+r()*.32,r()*6.28,.018+r()*.027,parseInt(choose(green),16))
  }
  if(r()>.58){
   const h=.16+r()*.17;
   cyl(root,.006,.011,h+.114,x,(h-.114)/2,z,m('4e763b'),4);
   const cc=m(choose(['fff3c9','ffd278','e57881']));
   for(let j=0;j<6;j++){
    const a=j*1.047;
    mesh(root,new T.OctahedronGeometry(.033),cc,[x+.036*Math.cos(a),h,z+.036*Math.sin(a)]).scale.y=.47
   }
   cyl(root,.025,.025,.024,x,h+.009,z,m('e0a138'),6)
  }
  if(r()>.46)mesh(root,new T.IcosahedronGeometry(.13),m(choose(['8a8173','7b7562','58664b'])),[x,-.096,z]).scale.set(1.52,.45+r()*.48,.91)
 }
 const grass=new T.BufferGeometry();grass.setAttribute('position',new T.Float32BufferAttribute(pos,3));grass.setAttribute('color',new T.Float32BufferAttribute(cols,3));grass.computeVertexNormals();
 const gm=mat('SpringGrass','#ffffff',{side:T.DoubleSide});gm.vertexColors=true;mesh(root,grass,gm);
 unit(root,edge,'GrassAndDaisies')
}
