import {T,group,box,ball,mat,glow,label,artSlot} from '../../props/one-call/kit.js';
import {assets} from '../../props/one-call/models.js';
const root=group(null,'Corner Store'),white='#eee9d9',teal='#297f85',steel='#8198a4';
box(root,'#dbddd7',10,.10,8,0,-.05,0);box(root,white,10,3.8,.16,0,1.9,-4);box(root,white,.16,3.8,8,-5,1.9,0);
for(let x=-4.5;x<5;x++)for(let z=-3.5;z<4;z++)if((Math.round(x+z)%2)===0)box(root,'#b9c8c6',.98,.008,.98,x,.005,z);
box(root,teal,10,.72,.03,0,.36,-3.90);box(root,teal,.03,.72,8,-4.90,.36,0);
// Open front and right walls let portrait camera setups see counter and queue.
const counter=group(root,'Counter',1,0,-.80);box(counter,teal,4.4,1.12,1.0,0,.56,0);box(counter,'#eee7d2',4.6,.12,1.14,0,1.18,0);box(counter,'#a1c1be',4.40,.06,.035,0,.23,.515);
const grill=assets.find(a=>a.id==='hot-dog-roller-grill').root.clone(true);grill.name='counter.roller-grill';grill.position.set(.15,1.24,-.75);root.add(grill);
for(let i=0;i<3;i++){const dog=assets.find(a=>a.id==='hot-dog').root.clone(true);dog.position.set(.15,1.58,-.90+i*.13);root.add(dog);}
box(counter,'#263a42',.58,.13,.48,1.40,1.31,-.1);box(counter,'#263a42',.48,.42,.10,1.4,1.56,-.22);box(counter,glow('#7ac8b9'),.39,.27,.02,1.4,1.58,-.16);
for(let col=0;col<3;col++){
 const fridge=group(root,'fridge.'+(col+1),-2.8+col*1.55,0,-3.45);box(fridge,'#314753',1.46,2.9,.08,0,1.45,-.40);for(const x of [-.69,.69])box(fridge,'#314753',.08,2.9,.87,x,1.45,0);for(const y of [.05,2.85])box(fridge,'#314753',1.46,.10,.87,0,y,0);
 for(let y=0;y<4;y++){box(fridge,steel,1.29,.055,.65,0,.39+y*.62,.04);for(let x=0;x<4;x++){const colors=['#edb547','#6db19d','#ba707b'];box(fridge,colors[(x+y)%3],.18,.35,.20,-.44+x*.29,.59+y*.62,.19);}}
 const door=group(fridge,'fridge.door.'+(col+1),-.69,.1,.46);box(door,mat('#b7e4dc',{transparent:true,opacity:.16}),1.37,2.72,.025,.685,1.36,0);for(const x of [0,1.37])box(door,glow('#c6f0e3'),.035,2.72,.05,x,1.36,.02);box(door,steel,.05,.65,.08,1.24,1.37,.08);
}
const shelf=group(root,'Shelf aisle',-3.9,0,.65);for(const x of [-.70,.70])box(shelf,steel,.08,2.2,2.8,x,1.1,0);for(let y=0;y<3;y++){box(shelf,'#e0d9c9',1.5,.09,2.8,0,.40+y*.72,0);for(let z=0;z<7;z++)for(const x of [-.42,.35])box(shelf,['#d7a455','#779d80','#ae6e63'][z%3],.30,.40,.28,x,.64+y*.72,-1.15+z*.38);}
for(const x of [-2.5,1.5]){box(root,'#bac5c5',2.9,.09,.4,x,3.55,-.4);box(root,glow('#f4fcf0'),2.7,.025,.30,x,3.49,-.4);}
box(root,white,10,.50,.18,0,3.58,3.94);for(const x of [-4.9,4.9])box(root,teal,.18,3.6,.18,x,1.8,3.94);box(root,teal,4.4,.86,.14,.5,3.15,3.99);artSlot(root,'corner-store-sign.png',4.15,.66,.5,3.15,4.07);
window.environment={root,lighting:'Daylight',cameras:[['Counter & roller',[4.2,2.6,5.4],[.2,1.25,-.7],18],['Hot-dog insert',[1.45,2.14,1.0],[.15,1.45,-.75],29],['Shop wide',[5.0,3.2,7.8],[-.7,1.45,-1.3],17],['Exterior sign',[.5,2.8,9.5],[.5,2.4,3.8],23]],spots:{customer:[.15,0,.65],clerk:[1.2,0,-2.0],roller:[.15,1.24,-.75],shelfAisle:[-2.0,0,1]},lights:[['Fluorescent counter',[.2,3.1,-.3],'#e9fff5',65],['Fridge fill',[-2,2.6,-2.4],'#c6f4eb',45]]};
