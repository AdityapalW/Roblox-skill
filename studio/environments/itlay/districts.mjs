// The detailed waterfront is reserved. Outer neighborhoods use simple shells,
// pitched roofs, and a shared palette so they can be batched for wide shots.
import {Shape,ExtrudeGeometry,ShapeGeometry,IcosahedronGeometry} from 'three';

const walls = ['#cd947a','#e1c19c','#ae7a67','#d8b374','#a9b397','#b0afbb'];
const roofs = ['#995840','#a36348','#ae6b4b','#8d5543','#a8785c'];
const shoreline = [[-1050,-96],[-790,-74],[-570,-35],[-401,-23],[-300,0],[-230,9],[-186,22],[-143,21],[-104,29],[-66,23],[-33,17],[-24,16],
  [24,16],[31,10],[39,9],[59,7],[92,20],[130,26],[167,28],[220,17],[276,8],[345,-18],[448,-33],[597,-56],[820,-94],[1050,-117]];
const inland = -244;

function coastAt(x) {
  for (let i=1;i<shoreline.length;i++) {
    const [right,z1]=shoreline[i];
    if(x>right)continue;
    const [left,z0]=shoreline[i-1];
    return z0+(z1-z0)*(x-left)/(right-left);
  }
  return shoreline.at(-1)[1];
}

export function addDistricts(city,{box,mesh,group,cyl,ball}) {
  let seed=30691;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const choose=items=>items[Math.floor(random()*items.length)];
  const ground=new Shape(shoreline.map(([x,z])=>({x,y:-z})));
  ground.lineTo(1050,875);
  ground.lineTo(-1050,875);
  ground.closePath();
  mesh(city,new ExtrudeGeometry(ground,{depth:1.9,bevelEnabled:false}),
    '#aba18f',[0,-1.96,0],[-Math.PI/2,0,0]);
  const paving=group('Streets, sidewalks and courtyards',city);
  function ribbon(x1,z1,x2,z2,width,y,color){
    const length=Math.hypot(x2-x1,z2-z1);
    box(paving,width,.014,length+.045,(x1+x2)/2,y,(z1+z2)/2,color,
      [0,Math.atan2(x2-x1,z2-z1),0]);
  }
  function street(x1,z1,x2,z2,width,stone=false){
    ribbon(x1,z1,x2,z2,width+1.8,-.039,'#b8ae9e');
    ribbon(x1,z1,x2,z2,width,stone?-.0215:-.023,stone?'#9a9288':'#6f6860');
  }

  // A network follows the same block spacing as the buildings. Cross streets
  // run along the gaps, while narrower paved lanes run through the blocks.
  for(let row=0;row<10;row++){
    const z=-3-row*24;
    street(-219,z,211,z,row%3===0?4.0:3.1,true);
    if(row<9)street(-219,z-12,211,z-12,4.7,row%2===0);
    if(row===9)continue;
    const offset1=Math.sin(row*.69)*6, offset2=Math.sin((row+1)*.69)*6;
    for(let col=0;col<16;col++){
      const x=-208+col*25.4+12.0;
      street(x+offset1,z,x+offset2,z-24,col%4===0?4.6:3.3,col%4!==0);
    }
  }

  street(-216,8,-36,8,3.2,true);
  street(26,4,36,4,3.2,true);
  street(91,10,211,10,3.2,true);
  for(const side of [-1,1]){
    // Tie the outlying neighborhoods into the core without running into the sea.
    for(let row=1;row<6;row++){
      const z=-30-row*22+10;
      street(side*209,z,side*392,z,3.8);
    }
    for(const x of [232,281,331,381]){
      street(side*x,-53,side*x,-147,3.6,true);
    }
  }

  function court(x,z,w,d){
    box(paving,w,.036,d,x,-.012,z,'#b5b1a5');
    for(const side of [-1,1]){
      ribbon(x+side*(w/2-1),z-d/2+.6,x+side*(w/2-1),z+d/2-.6,.19,.014,'#dbd1b9');
      ribbon(x-w/2+.6,z+side*(d/2-1),x+w/2-.6,z+side*(d/2-1),.19,.014,'#dbd1b9');
      for(const end of [-1,1]){
        const tx=x+side*(w/2-2.6),tz=z+end*(d/2-2.7);
        box(city,2.1,.29,2.1,tx,.125,tz,'#b8ae9e');
        box(city,1.8,.03,1.8,tx,.28,tz,'#676448');
        cyl(city,.08,.13,2.05,tx,1.25,tz,'#6a5643',7);
        ball(city,.88,tx,2.43,tz,'#576747');
        ball(city,.63,tx+.36,2.86,tz-.23,'#677951');
      }
    }
  }
  court(-60,-79,17,25);
  court(103,-171,15,16);
  court(30,0,10.6,15);
  court(-29,3,8,14);
  // The open parcel by the waterfront is a public garden with paths and beds.
  court(40,-15,19,14);
  for(const x of [34.5,45.5]){
    box(city,6.1,.2,8.4,x,.084,-15,'#c3b69b');
    box(city,5.6,.045,7.9,x,.202,-15,'#65724b');
    for(const z of [-17.7,-15,-12.3]){
      ball(city,.47,x-2.25,.41,z,'#576747');
      ball(city,.47,x+2.25,.41,z,'#576747');
    }
  }
  for(let row=0;row<9;row++)for(let col=0;col<15;col++){
    if((row*7+col*3)%6>2)continue;
    const x=-208+col*25.4+14.7+Math.sin(row*.69)*6,z=-11-row*24;
    if(Math.abs(x)<37&&z>-57)continue;
    box(city,1.24,.22,1.24,x,.1,z,'#b8ae9e');
    cyl(city,.07,.115,1.85,x,1,z,'#6a5643',6);
    for(const [dx,dy,dz] of [[0,2.35,0],[.37,2.62,.21],[-.34,2.44,.1]]){
      mesh(city,new IcosahedronGeometry(.59,0),(row+col)%3?'#576747':'#677951',[x+dx,dy,z+dz]);
    }
  }
  let buildings=0;

  function house(x,z,w,d,h,rotation,detail) {
    const lot=group('Roofscape house',city);
    lot.position.set(x,-.06,z);
    lot.rotation.y=rotation;
    const wall=choose(walls), tile=choose(roofs);
    box(lot,w,h,d,0,h/2,0,wall);
    const rise=w*(.15+random()*.14), run=w/2+.16, angle=Math.atan2(rise,run);
    for(const side of [-1,1]) {
      box(lot,Math.hypot(run,rise),.14,d+.34,side*run/2,h+rise/2,0,tile,[0,0,-side*angle]);
    }
    const gable=new Shape();
    gable.moveTo(-w/2,0);gable.lineTo(w/2,0);gable.lineTo(0,rise);gable.closePath();
    for(const side of [-1,1])mesh(lot,new ShapeGeometry(gable),wall,[0,h,side*d/2],[0,side===1?0:Math.PI,0]);
    if(detail){
      box(lot,.47,1.25,.5,w*.21,h+rise*.64,-d*.2,'#987862');
      for(let y=2.2;y<h-.7;y+=2.5){
        for(const side of [-1,1])for(const wx of [-w*.28,w*.28]){
          box(lot,.73,1.27,.025,wx,y,side*(d/2+.018),'#55514b');
        }
        for(const zz of [-d*.24,d*.24])box(lot,.025,1.22,.69,w/2+.018,y,zz,'#55514b');
      }
    }
    buildings++;
  }

  // Blocks contain rows of narrow houses around interior yards. Offset street
  // alignments by district and leave openings for squares and cross streets.
  for(let row=0;row<10;row++){
    const baseZ=-3-row*24;
    for(let col=0;col<17;col++){
      const baseX=-208+col*25.4+Math.sin(row*.69)*6;
      const skew=Math.sin(col*.63+row*.4)*.21;
      if(Math.abs(baseX)<39&&baseZ>-60)continue;
      if(baseX>36&&baseX<90&&baseZ>-29)continue;
      if((row===3||row===4)&&Math.abs(baseX+60)<18)continue;
      if(row===7&&Math.abs(baseX-103)<16)continue;
      for(const side of [-1,1]){
        let cursor=-9.7;
        for(let lot=0;lot<3;lot++){
          const w=5.15+random()*1.25, d=5.7+random()*2.55;
          const x=baseX+cursor+w/2, z=baseZ+side*(5.7+random())+(cursor+w/2)*skew;
          cursor+=w+.22+random()*.45;
          if(z+d/2>coastAt(x)-1||z-d/2<inland+2)continue;
          if(Math.abs(x)<25&&z>-54)continue;
          house(x,z,w,d,5.7+random()*6.7,-skew+(random()-.5)*.1,Math.abs(x)<92&&z>-120);
        }
      }
    }
  }

  function tower(x,z,h) {
    box(city,5,h,5,x,h/2-.06,z,'#aa8068');
    for(const side of [-1,1]){
      box(city,1.3,2.5,.06,x,h-2,z+side*2.53,'#55514b');
      box(city,.06,2.5,1.3,x+side*2.53,h-2,z,'#55514b');
    }
    box(city,5.5,.45,5.5,x,h,z,'#cbb8a0');
    const cap=group('Bell tower roof',city);
    cap.position.set(x,h+.2,z);
    for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2]){
      const face=group('Roof face',cap);
      face.rotation.y=angle;
      const triangle=new Shape([{x:-2.8,y:0},{x:2.8,y:0},{x:0,y:Math.hypot(2.8,6)}]);
      mesh(face,new ShapeGeometry(triangle),'#995840',[0,0,2.8],[Math.atan2(2.8,6)*-1,0,0]);
    }
  }
  // Loose satellite blocks continue along both sides of the built-up core.
  for(const side of [-1,1])for(let row=0;row<6;row++)for(let col=0;col<17;col++){
    const x=side*(225+col*10+Math.sin(row*.8)*5), z=-30-row*22+Math.sin(col*.55)*6;
    if(z+6>coastAt(x)||random()<.13+col*.014)continue;
    house(x,z,5.7+random()*2.1,6.4+random()*2.2,5.3+random()*5.5,(random()-.5)*.4,false);
  }
  // Smaller infill around the original street ties its edge into the city.
  house(-31,-25,7,9,9,.06,true);
  house(-31,-37,7,9,11,.05,true);
  house(31,-32,7.5,8,10,-.06,true);
  house(32,-44,8,9,11,-.06,true);
  tower(-61,-94,22);
  tower(101,-172,20);
  tower(-141,-157,19);
  return buildings;
}
