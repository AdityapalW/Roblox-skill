import {Shape,ShapeGeometry} from 'three';

export function addBanner(parent,{box,mesh},x,y,z,color){
  box(parent,1.4,.056,.09,x,y+.92,z,'#504536');
  const cloth=new Shape([{x:-.57,y:.88},{x:-.57,y:-.78},{x:0,y:-1.14},{x:.57,y:-.78},{x:.57,y:.88}]);
  mesh(parent,new ShapeGeometry(cloth),color,[x,y,z+.055]);
  for(const side of [-1,1])box(parent,.047,1.6,.02,x+side*.47,y+.03,z+.065,'#e7c78b');
  box(parent,.33,.33,.025,x,y+.13,z+.071,'#e7c78b',[0,0,Math.PI/4]);
}

export function addMural(parent,{box,mesh},x,y,z){
  box(parent,4.6,2.75,.13,x,y,z,'#c4b59c');
  box(parent,4.28,2.43,.13,x,y,z+.06,'#e7d9b7');
  box(parent,4.03,2.19,.06,x,y,z+.143,'#8eb7b1');
  function paint(points,color,depth){
    mesh(parent,new ShapeGeometry(new Shape(points.map(([x,y])=>({x,y})))),color,[x,y,z+depth]);
  }
  paint([[-2,-.59],[-2,.24],[-1.58,.47],[-.93,.79],[-.32,.5],[.16,.57],[.88,.38],[2,.13],[2,-.59]],'#647d69',.177);
  paint([[-2,-1.08],[-2,-.33],[-1.45,-.57],[-1.04,-.39],[-.36,-.56],[.47,-.27],[1.24,-.37],[2,-.15],[2,-1.08]],'#4a8685',.181);
  for(let i=0;i<6;i++){
    const px=-1.63+i*.44, py=-.2+Math.sin(i*.75)*.11;
    box(parent,.24,.23,.015,x+px,y+py,z+.185,i%2?'#dfa780':'#e6ce98');
    paint([[px-.145,py+.1],[px,py+.24],[px+.14,py+.1]],'#a96249',.196);
  }
  for(let i=0;i<6;i++)box(parent,.57,.024,.012,x-.87+i*.44,y-.69-(i%2)*.14,z+.196,'#a8c9bc');
}
