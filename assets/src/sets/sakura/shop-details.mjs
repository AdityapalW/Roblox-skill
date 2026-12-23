import {T,group,mat,box,mesh,plane,cyl,soft} from '../../../../tools/asset-kit.mjs';
import {unit} from './export.mjs';
export function dressing(root,closing){
 const pi=Math.PI;
 const M=c=>typeof c==='string'?mat(c,'#'+c):c;
 const b=(x,y,z,w,h,d,c,r)=>box(root,w,h,d,x,y,z,M(c),r);
 const c=(x,y,z,a,h,col,bb=a,n=16,r)=>cyl(root,a,bb,h,x,y,z,M(col),n,r);
 const dark='39222a',wood='62372c',steel='737686',gold='b58752',cream='f5e8cf';
 const maple=mat('art:s8-maple','#fff');
 const start=root.children.length;
 const floor=plane(root,9,10,0,.002,0,mat('art:s8-floor','#fff'),[-pi/2,0,0]);
 const uv=floor.geometry.attributes.uv;for(let i=0;i<4;i++)uv.setY(i,1-uv.getY(i));
 // tiled backsplash, copper supply and vent baffles
 for(let row=0;row<8;row++)for(let j=0;j<28;j++){
  const x=-4.185+j*.305;
  if(x>2.09&&x<3.61&&row>=2&&row<=5)continue;
  b(x,1.329+row*.287,-4.899,.296,.279,.027,['b5c4b8','e3d9bc','cdd2bd','d7d4b8'][(j*13+row*17+j*row)%4])
 }
 for(let j=0;j<17;j++)b(1.9+.127*j,3.05,-4.077,.066,.306,.037,steel,[0,0,-.16]);
 for(let x of [2.31,3.09]){
  for(let k of [-1,1])b(x+k*.316,1.594,-4.46,.135,.065,.136,dark);
  c(x,1.204,-4.46,.339,.056,dark);
 }
 for(let x of [-3.72,-1.54,.69]){
  b(x,2.08,-4.864,.085,2.06,.074,wood);
  for(let y of [1.54,2.16,2.78])b(x,y-.184,-4.68,.068,.44,.071,wood,[-.85,0,0])
 }
 for(let j=0;j<6;j++){
  let x=-3.44+j*.357;
  c(x,1.316,-4.344,.135,.27,['678788','9d512d','eee2c0'][j%3]);
  c(x,1.462,-4.344,.14,.042,dark);b(x,1.344,-4.204,.151,.1,.012,cream)
 }
 for(let k of [-1,1]){
  // Ramen posters on wooden pillar backs
  for(let i of [-1.42,1.43,4.19]){
   const x=k*4.094;
   b(x,2.03,i,.062,1.216,.808,dark);
   let uv=plane(root,.736,1.14,x-k*.036,2.03,i,mat('art:s8-ramen','#fff'),[0,-k*pi/2,0]).geometry.attributes.uv;
   for(let j=0;j<4;j++)uv.setY(j,1-uv.getY(j))
  }
  for(let j=0;j<4;j++){
   const x=k*(2.41+j*.475);
   b(x,3.14,5.43,.357,.608,.045,maple,[0,0,.032*(j-2)]);
   for(let i=0;i<3;i++)b(x,3.27-i*.124,5.457,.186-i*.027,.028,.017,dark)
  }
  // Downspouts, elbow braces and hanging chain
  c(k*4.697,1.59,5.38,.069,3.42,steel);
  for(let y of [.34,1.54,2.826])c(k*4.697,y,5.38,.083,.049,gold);
  b(k*4.47,3.053,5.361,.131,.865,.139,wood,[.74,0,0]);
  for(let i=0;i<14;i++)mesh(root,new T.TorusGeometry(.061,.009,5,10),M(gold),[k*4.92,3.33-.093*i,5.55],[0,i%2*pi/2,0])
 }
 unit(root,start,'ShopTrim');
 const display=root.children.length;
 b(-2.559,1.274,-2.12,1.164,.101,.62,dark);
 b(-2.559,1.962,-2.12,1.164,.067,.62,wood);
 for(let k of [-1,1])for(let j of [-1,1])b(-2.559+k*.543,1.614,-2.12+j*.274,.039,.66,.04,gold);
 for(let j=0;j<2;j++){
  const y=1.341+j*.294;
  b(-2.559,y,-2.12,1.109,.03,.55,maple);
  for(let i=0;i<3;i++){
   const x=-2.917+.353*i;
   c(x,y+.041,-2.11,.167,.046,cream,.104);
   const bun=mesh(root,new T.SphereGeometry(.13,12,7),M(j?'f6d6a0':'edb964'),[x,y+.139,-2.11]);bun.scale.y=.75;
   for(let a=0;a<6;a++)b(x+.045*Math.cos(a),y+.231,-2.11+.04*Math.sin(a),.011,.011,.025,cream,[0,a,0])
  }
 }
 if(closing)root.remove(...root.children.slice(display));else unit(root,display,'SteamedBuns',[-2.559,1.22,-2.12],'Lift from counter');
}
