import {LatheGeometry, QuadraticBezierCurve3, TubeGeometry, Vector2, Vector3} from 'three';

export function addFountain(fountain, {cyl, mesh, box}) {
  const limestone = '#c4b59c';
  const polished = '#d8cdb5';
  const inset = '#948876';
  const basinWater = '#397b84';
  const spray = '#afdad9';

  function profile(points, color, height=0, segments=64) {
    mesh(fountain, new LatheGeometry(points.map(([r,y])=>new Vector2(r,y)),segments),
      color,[0,height,0]);
  }

  // Broad octagonal paving steps and a hollow, molded limestone basin.
  cyl(fountain,3.82,3.96,.11,0,.055,0,inset,8);
  cyl(fountain,3.55,3.71,.16,0,.18,0,limestone,8);
  profile([[3.22,.23],[3.35,.28],[3.37,.4],[3.24,.47],[3.11,.79],
    [3.16,.87],[3.15,.99],[3.04,1.04],[2.92,.99],[2.91,.89],[2.98,.76],[2.91,.41]],limestone);
  profile([[3.13,.87],[3.18,.91],[3.18,.98],[3.12,1.025],[2.99,1.038],[2.93,.99]],polished);
  cyl(fountain,2.965,2.965,.025,0,.8,0,basinWater,64);

  // A carved pedestal supports two shallow bowls with water spilling toward the basin.
  profile([[.83,.78],[.83,.95],[.72,1.02],[.65,1.14],[.49,1.23],[.41,1.57],
    [.49,1.84],[.62,1.93],[.61,2.03],[.37,2.04]],polished);
  for(let i=0;i<12;i++){
    const angle=i*Math.PI/6;
    cyl(fountain,.055,.064,.41,Math.cos(angle)*.424,1.48,Math.sin(angle)*.424,limestone,8);
  }
  profile([[.32,1.92],[.47,2.02],[.82,2.11],[1.17,2.24],[1.26,2.31],
    [1.25,2.39],[1.11,2.4],[1.06,2.32],[.72,2.23],[.32,2.18]],limestone);
  cyl(fountain,1.1,1.1,.02,0,2.335,0,basinWater,48);
  profile([[.28,2.34],[.31,2.48],[.22,2.64],[.22,2.82],[.51,2.92],[.64,3.05],
    [.64,3.12],[.55,3.12],[.48,3.04],[.2,2.99]],polished);
  cyl(fountain,.54,.54,.02,0,3.058,0,basinWater,48);
  profile([[.16,3.05],[.2,3.19],[.14,3.31],[.08,3.38],[.035,3.42]],inset);

  function jet(angle, startR, startY, crestR, crestY, endR, endY, width) {
    const at=(r,y)=>new Vector3(r*Math.cos(angle),y,r*Math.sin(angle));
    const curve=new QuadraticBezierCurve3(at(startR,startY),at(crestR,crestY),at(endR,endY));
    mesh(fountain,new TubeGeometry(curve,18,width,5,false),spray,[0,0,0],[0,0,0],.36);
  }
  for(let i=0;i<8;i++){
    const angle=i*Math.PI/4;
    jet(angle,.085,3.39,.33,4.36,.51,3.07,.023);
    jet(angle+Math.PI/8,1.205,2.365,1.56,2.47,2.03,.82,.018);
    const x=Math.cos(angle)*2.87,z=Math.sin(angle)*2.87;
    box(fountain,.18,.03,.18,x,.824,z,'#74a5aa',[0,angle,0]);
  }
}
