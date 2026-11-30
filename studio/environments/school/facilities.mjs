// The rear addition connects to the original hallway through the old rear exit.
import * as T from 'three';
export function addFacilities({scene, M, mat, group, mesh, box, wall, cyl, label}) {
  const oak = M.wood, dark = M.black;
  const blue = mat('court-blue', '#24517b'), red = mat('seat-red', '#793340');
  const gold = mat('court-gold', '#e5bb64'), asphalt = mat('parking-asphalt', '#323942');
  const terrazzo = mat('cafeteria-terrazzo', '#ffffff', {rough:.35});
  const cream = mat('cafeteria-cream', '#e9e3d3'), amber = mat('cafeteria-amber', '#eeb74d');
  const coral = mat('cafeteria-coral', '#ce643f'), lemon = mat('cafeteria-lemon', '#eed375');
  const booth = mat('cafeteria-booth', '#ffffff'), laminate = mat('cafeteria-laminate', '#ffffff', {rough:.39});
  const teal = mat('lab-teal', '#366e73'), felt = mat('theater-felt', '#54243a');
  const colors = ['#ca675d', '#6fa2bf', '#d6b877', '#719780'].map((value, i) => mat('facility-accent-' + i, value));
  const maple = mat('gym-maple','#ffffff',{rough:.21});
  const deck = mat('gym-deck','#ffffff');
  const stripe = mat('gym-stripe','#1683ac');
  const bleacher = mat('gym-bleachers','#172e54');
  const backboard = mat('gym-backboard','#bed8e4',{opacity:.31,rough:.15});
  const casework=mat('lab-casework','#ffffff');
  const slats=mat('acoustic-slats','#ffffff');
  const carpet=mat('auditorium-carpet','#343648');
  const cameras = [], lights = [];
  const light = (g, x, y, z, color = '#e4ebff', power = 95) => {
    box(g, 2.2, .075, .7, x, y + .7, z, M.panel);
    lights.push([g.name + ' light ' + lights.length, [x, y, z], color, power]);
  };
  const spine = group('Rear connector', scene);
  box(spine, 7.2, .1, 48, 0, -.05, -64, M.checker);
  box(spine, 7.2, .1, 48, 0, 4.25, -64, M.ceiling);
  box(spine, 7.45, .18, 48.2, 0, 4.36, -64, M.roof);
  for (const z of [-44, -54, -65, -75, -85]) light(spine, 0, 3.45, z, '#e3e8ff', 45);
  wall(spine, 'x', -88, -3.6, 3.6, 0, 4.2, .22, M.brick, [[-2, 2, 0, 3.2]]);
  const rooms = [
    {name:'Gymnasium', side:-1, near:-40.3, far:-65, width:37, height:10.2, floor:maple},
    {name:'Science lab', side:1, near:-40.3, far:-55, width:19, height:4.7, floor:M.vinyl},
    {name:'Theater', side:1, near:-55.2, far:-81, width:27, height:7, floor:carpet},
    {name:'Cafeteria', side:-1, near:-65.2, far:-88, width:34, height:5.5, floor:terrazzo},
  ];
  for (const side of [-1, 1]) {
    const openings = rooms.filter(r => r.side === side).map(r => {
      const middle = (r.near + r.far) / 2;
      return [middle - 2, middle + 2, 0, 3.2];
    });
    wall(spine, 'z', side * 3.6, -40, -88, 0, 4.2, .2, M.wall, openings);
    for (const [a,b] of openings) {
      box(spine, .14, .32, 4.35, side * 3.53, 3.28, (a+b)/2, M.steel);
      label(spine, rooms.find(r => r.side === side && Math.abs((r.near+r.far)/2-(a+b)/2)<.01).name.toUpperCase(), side*3.44, 3.28, (a+b)/2, -side*Math.PI/2, .17, M.white);
    }
  }
  for (const room of rooms) {
    const {name, side, near, far, width, height, floor} = room;
    const centerZ = (near+far)/2, depth = near-far, outer = side*(3.6+width);
    const centerX = side*(3.6+width/2), lo = Math.min(side*3.6,outer), hi = Math.max(side*3.6,outer);
    const g = group(name, scene);
    box(g, width, .1, depth, centerX, -.05, centerZ, floor);
    box(g, width+.24, .18, depth+.2, centerX, height+.09, centerZ, M.roof);
    const gym = name === 'Gymnasium';
    box(g, width, .07, depth, centerX, height-.035, centerZ, gym ? deck : M.ceiling);
    const dining = name === 'Cafeteria';
    for (const z of [near,far]) box(g,width,height,.2,centerX,height/2,z,dining ? (z === far ? amber : cream) : gym ? cream : M.brick);
    if (dining) wall(g,'z',outer,far,near,0,height,.2,cream,[[centerZ-9,centerZ+9,.55,4.95]]);
    else box(g,.2,height,depth,outer,height/2,centerZ,gym ? cream : M.brick);
    wall(g,'z',side*3.6,far,near,4.2,height,.18,M.wall);
    const originalWidth = {'Gymnasium':32,'Science lab':15,'Theater':22,'Cafeteria':29}[name];
    const x = offset => side*(3.6+(gym || name==='Science lab' ? offset*width/originalWidth : offset));
    if (name === 'Gymnasium') {
      function beam(a,b,size,material) {
        const start=new T.Vector3(...a), end=new T.Vector3(...b);
        const delta=end.clone().sub(start);
        const member=mesh(g,new T.BoxGeometry(size,delta.length(),size),material,start.lerp(end,.5).toArray());
        member.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
      }
      for (const z of [near-.14,far+.14]) box(g,width,.65,.08,centerX,7.4,z,stripe);
      for (const u of [.15,31.86]) box(g,.08,.65,depth,x(u),7.4,centerZ,stripe);
      for(const z of [near-2,near-6,near-10,near-14,near-18,near-22]) {
        for(const y of [8.55,9.85]) box(g,width-.3,.125,.13,x(16),y,z,M.trim);
        for(let u=0;u<originalWidth-2;u+=2.5) {
          const low=[x(u+.7),8.55,z], mid=[x(u+1.95),9.85,z], end=[x(u+3.2),8.55,z];
          beam(low,mid,.078,M.trim); beam(mid,end,.078,M.trim);
        }
      }
      for(const u of [9,23]) {
        cyl(g,.39,depth-.6,x(u),9.48,centerZ,M.trim,24,[Math.PI/2,0,0]);
        for(let z=far+1;z<near-1;z+=2.3) cyl(g,.408,.055,x(u),9.48,z,M.alu,24,[Math.PI/2,0,0]);
      }
      for(const z of [centerZ-7.5,centerZ+7.5]) box(g,28*width/originalWidth,.012,.105,x(16),.009,z,bleacher);
      for(const u of [2,16,30]) box(g,.095,.012,15,x(u),.009,centerZ,bleacher);
      mesh(g,new T.RingGeometry(1.77,1.85,56),bleacher,[x(16),.018,centerZ],[-Math.PI/2,0,0]);
      for (const u of [3.35,28.65]) {
        const direction = u < 16 ? 1 : -1;
        const face = x(u+direction*.07);
        for(const dz of [-.94,.94]) box(g,.10,1.18,.075,face,3.71,centerZ+dz,bleacher);
        for(const y of [3.14,4.28]) box(g,.10,.065,1.94,face,y,centerZ,bleacher);
        box(g,.028,1.10,1.84,face,3.71,centerZ,backboard);
        for(const dz of [-.3,.3]) box(g,.035,.44,.037,x(u+direction*.15),3.57,centerZ+dz,M.white);
        for(const y of [3.35,3.79]) box(g,.035,.035,.6,x(u+direction*.15),y,centerZ,M.white);
        const hoopX=x(u+direction*.47);
        mesh(g,new T.TorusGeometry(.26,.023,8,32),coral,[hoopX,3.12,centerZ],[-Math.PI/2,0,0]);
        for(let i=0;i<12;i++) {
          const a=i*Math.PI/6,b=a+.37;
          beam([hoopX+.255*Math.cos(a),3.12,centerZ+.255*Math.sin(a)],
               [hoopX+.14*Math.cos(b),2.77,centerZ+.14*Math.sin(b)],.012,M.white);
          beam([hoopX+.14*Math.cos(b),2.77,centerZ+.14*Math.sin(b)],
               [hoopX+.255*Math.cos(a+.52),3.12,centerZ+.255*Math.sin(a+.52)],.012,M.white);
        }
        for(const dz of [-.72,.72]) beam([x(u),4.05,centerZ+dz],[x(u-direction*2),8.64,centerZ+dz*1.7],.13,dark);
        beam([x(u),4.15,centerZ],[x(u+direction*2),8.64,centerZ],.083,dark);
        const angle= direction>0?-.5*Math.PI:.5*Math.PI;
        mesh(g,new T.RingGeometry(5.85,5.92,64,1,-Math.PI/2,Math.PI),bleacher,[x(u),.02,centerZ],[-Math.PI/2,0,angle]);
      }
      for(const z of [near-1.7,far+1.7]) {
        const sign=Math.sign(z-centerZ);
        for(const u of [7,16,25]) for(let row=0;row<9;row++) {
          const tierZ=z+sign*(row-4)*.29;
          box(g,7.5,.28,.49,x(u),.25+row*.29,tierZ,bleacher);
          box(g,7.55,.05,.53,x(u),.41+row*.29,tierZ,blue);
          if(u!==25) box(g,.82,.09,.35,x(u+4.51),.38+row*.29,tierZ,M.alu);
        }
        const galleryZ=z+sign*1.16;
        box(g,28*width/originalWidth,.19,.46,x(16),3.02,galleryZ,M.trim);
        box(g,28*width/originalWidth,.07,.07,x(16),4.08,galleryZ,bleacher);
        for(let u=2;u<=30;u+=.43) box(g,.035,1.03,.038,x(u),3.57,galleryZ,bleacher);
      }
      for(const u of [5,25]) {
        box(g,2.65,1.65,.09,x(u),5.65,far+.16,blue);
        label(g,'MAPLE GROVE',x(u),5.9,far+.22,0,.19,M.white);
        label(g,'ATHLETICS',x(u),5.42,far+.22,0,.22,gold);
      }
      for (const u of [3,29]) {
        box(g,1.9,2.76,.09,x(u),1.38,near-.18,oak);
        box(g,1.85,.12,.14,x(u),1.18,near-.24,M.alu);
        box(g,.28,.69,.12,x(u),2.08,near-.24,M.nightGlass);
      }
      box(g,5.2,1.55,.16,x(17),5.8,far+.2,dark);
      label(g,'HOME    00     00    GUEST',x(17),5.8,far+.31,0,.22,gold);
      for(const u of [4,12,20,28]) for(const z of [centerZ-7,centerZ,centerZ+7]) {
        box(g,1.8,.13,.83,x(u),8.89,z,M.alu);
        light(g,x(u),8.1,z,'#fff1dc',200);
      }
      cameras.push([name,[x(3),1.62,near-4.1],[x(18),4,centerZ-3],17]);
    }
    if (name === 'Science lab') {
      for (const u of [4.5,9,12.7]) for (const z of [centerZ-3,centerZ+3]) {
        box(g,2.5,1.05,1.15,x(u),.53,z,teal);
        box(g,2.65,.12,1.32,x(u),1.11,z,dark);
        for(const dz of [-1.3,1.3]) {
          cyl(g,.32,.08,x(u),.74,z+dz,M.desk);
          cyl(g,.07,.7,x(u),.35,z+dz,M.steel);
          cyl(g,.23,.055,x(u),.07,z+dz,M.steel);
        }
        box(g,.35,.045,.28,x(u)+.68,1.21,z,M.chrome);
        cyl(g,.047,.31,x(u)+.68,1.36,z-.15,M.chrome,9);
      }
      box(g,10,1.15,.83,x(8),.58,far+.58,casework);
      for(let i=0;i<9;i++) {
        const cx=x(3.6+i*1.08);
        box(g,1.01,.88,.04,cx,.57,far+1.02,casework);
        box(g,.26,.032,.06,cx,.86,far+1.061,M.chrome);
      }
      for(const u of [3.2,6,10.3,13]) {
        box(g,2.1,1.25,.34,x(u),2.63,near-.28,casework);
        box(g,1.94,1.02,.025,x(u),2.63,near-.46,M.nightGlass);
      }
      for(const u of [3.5,7,10.5]) {
        box(g,.055,2.1,.055,x(u),3.62,centerZ-2.6,M.steel);
        box(g,.26,.19,.12,x(u),2.57,centerZ-2.6,blue);
      }
      box(g,10,.57,.045,x(8),1.53,far+.13,M.white);
      for(const u of [5,10.8]) {
        box(g,.61,.055,.42,x(u),1.24,far+.62,M.chrome);
        cyl(g,.03,.27,x(u),1.36,far+.39,M.chrome,10);
        box(g,.065,.05,.22,x(u),1.49,far+.48,M.chrome);
      }
      box(g,10,.08,.9,x(8),1.19,far+.58,dark);
      box(g,5.6,1.65,.09,x(8.5),2.75,far+.14,M.board);
      label(g,'SCIENCE LAB',x(8.5),3.84,far+.17,0,.26,M.white);
      for(let row=0;row<4;row++) for(let col=0;col<8;col++)
        box(g,.22,.18,.026,x(8.5)-1.05+col*.3,2.42+row*.25,far+.204,colors[(row+col)%4]);
      for(const u of [5,11]) for(const z of [centerZ-4,centerZ+4]) light(g,x(u),3.96,z);
      cameras.push([name,[x(1.25),2.15,near-1.1],[x(9),1.7,centerZ-1],20]);
    }
    if (dining) {
      // Gold-framed picture window overlooking a planted strip.
      for(let i=0;i<=6;i++) box(g,.16,4.45,.068,outer+.035,2.75,centerZ-9+i*3,amber);
      for(const y of [.55,1.65,2.75,3.85,4.95]) box(g,.16,.067,18,outer+.035,y,centerZ,amber);
      box(g,.21,4.34,18,outer-.065,2.75,centerZ,mat('cafeteria-glazing','#d6edf1',{opacity:.11,rough:.17}));
      for(const u of [8.4,12.8,17.2,21.6,26]) {
        box(g,3.5,.06,1.18,x(u),5.31,centerZ,slats);
        box(g,3.5,.06,1.18,x(u),5.31,centerZ+3,slats);
      }
      box(g,18,.98,.09,x(17),.49,far+.12,M.wood);
      const lawn = mat('cafeteria-lawn','#92a572',{glow:'#475332'});
      box(g,24,.08,25,outer-12,-.037,centerZ,lawn);
      for (let i=0;i<16;i++) {
        const z=centerZ-13+i*1.7;
        const tx=outer-11-(i%4)*2.1;
        cyl(g,.16,3.3,tx,1.65,z,M.bark,8);
        mesh(g,new T.IcosahedronGeometry(1.6+(i%3)*.28,2),i%2?M.leaf:M.leaf2,[tx,3.3+(i%4)*.24,z]);
      }
      lights.push(['Cafeteria garden wash',[outer-7,6,centerZ],'#e8f4d2',480]);
      function pedestal(u,z,r,h,color) {
        cyl(g,r,.082,x(u),h,z,color,28);
        cyl(g,.075,h-.07,x(u),h/2,z,dark,12);
        cyl(g,r*.56,.062,x(u),.04,z,dark,20);
      }
      function chair(u,z,dir,color,tall=false) {
        const y=tall?1.01:.65;
        box(g,.53,.085,.49,x(u),y,z,color);
        box(g,.51,.45,.085,x(u),y+.31,z+dir*.22,color);
        for(const dx of [-.2,.2]) for(const dz of [-.17,.17])
          cyl(g,.019,y,x(u)+dx,y/2,z+dz,M.chrome,7);
        if(tall) box(g,.36,.035,.035,x(u),.46,z-dir*.16,M.chrome);
      }
      for(const u of [5,12,19]) for(const z of [centerZ-3.5,centerZ+2,centerZ+7.3]) {
        box(g,3.8,.092,.94,x(u),1.105,z,laminate);
        box(g,3.77,.045,.97,x(u),1.055,z,dark);
        for(const dx of [-1.48,1.48]) {
          box(g,.085,1,.06,x(u)+dx,.55,z,M.chrome);
          box(g,.08,.06,1.75,x(u)+dx,.09,z,M.chrome);
          for(const dz of [-.81,.81]) cyl(g,.098,.052,x(u)+dx,.098,z+dz,dark,12,[0,0,Math.PI/2]);
        }
        const stools = (u===5 || u===19) && z>centerZ;
        for(const dz of [-.91,.91]) {
          if(stools) for(const du of [-1.35,-.45,.45,1.35]) pedestal(u+du,z+dz,.22,.61,coral);
          else {
            box(g,3.75,.084,.35,x(u),.63,z+dz,laminate);
            for(const dx of [-1.4,1.4]) box(g,.055,.56,.22,x(u)+dx,.29,z+dz,dark);
          }
        }
      }
      for(const [u,dz] of [[23,-6],[17,-6],[7,-7],[22,3],[26,5]]) {
        const z=centerZ+dz;
        pedestal(u,z,.47,1.39,blue);
        chair(u,z-.87,-1,lemon,true); chair(u,z+.87,1,lemon,true);
      }
      for(const dz of [-6.7,1.5,7.7]) {
        const z=centerZ+dz;
        box(g,.91,.18,4.7,x(width-1.1),.64,z,booth);
        box(g,.19,.85,4.7,x(width-.61),1.08,z,booth);
        for(const offset of [-1.35,0,1.35]) box(g,.215,.8,.055,x(width-.71),1.08,z+offset,teal);
        for(const offset of [-1,1]) pedestal(width-2.4,z+offset,.46,1.04,laminate);
      }
      for(const u of [10,14]) {
        const z=centerZ-7.5;
        box(g,1.65,.08,.78,x(u),1.1,z,laminate);
        for(const dx of [-.57,.57]) box(g,.055,1.05,.5,x(u)+dx,.54,z,dark);
        chair(u,z-.83,-1,blue); chair(u,z+.83,1,blue);
      }
      box(g,6.8,1.05,1,x(5),.53,far+.75,teal);
      box(g,6.95,.09,1.14,x(5),1.095,far+.75,laminate);
      for(const u of [11.5,14.5,17.5]) {
        box(g,2.42,1.23,.082,x(u),3.32,far+.13,dark);
        box(g,2.27,1.07,.05,x(u),3.32,far+.192,blue);
        label(g,u<13?'FRESH DAILY':u<16?'HOT LUNCH':'GRAB & GO',x(u),3.53,far+.225,0,.15,M.white);
        for(let row=0;row<3;row++) box(g,.94-row*.13,.022,.01,x(u),3.23-row*.14,far+.23,cream);
      }
      label(g,'MAPLE GROVE DINING',x(7),3.78,far+.17,0,.37,blue);
      for(let i=0;i<3;i++){
        box(g,.49,.98,.4,x(25.4+i*.55),.49,far+.49,[blue,dark,teal][i]);
        box(g,.4,.1,.026,x(25.4+i*.55),.83,far+.71,dark);
      }
      for(const u of [6,15,24]) for(const z of [centerZ-6,centerZ,centerZ+7]) {
        cyl(g,.019,.41,x(u),5.27,z,dark,8);
        box(g,2.32,.12,.82,x(u),5.03,z,M.alu);
        box(g,2.16,.036,.68,x(u),4.96,z,M.panel);
      }
      for(const u of [6,15,24]) for(const z of [centerZ-6,centerZ,centerZ+7])
        light(g,x(u),4.76,z,'#fff3da',105);
      cameras.push([name,[x(4.3),4.05,near-2.8],[x(21),1.15,centerZ-1.8],20]);
    }
    if (name === 'Theater') {
      for(const u of [.23,width-.23]) for(let i=0;i<6;i++)
        box(g,.11,2.58,2.85,x(u),3.56,far+4+i*3.58,slats);
      for(const u of [6,11,16]) {
        box(g,1.14,.38,.46,x(u),5.91,far+4.9,dark);
        mesh(g,new T.CylinderGeometry(.16,.24,.42,18),M.steel,[x(u),5.7,far+4.9],[.7,0,0]);
      }
      for(let i=0;i<3;i++) box(g,2.1,.22*(i+1),.32,x(11),.11*(i+1),far+7.00-i*.32,oak);
      box(g,17,.66,5.9,x(11),.33,far+3.25,oak);
      box(g,18,4.8,.2,x(11),3.12,far+.48,felt);
      box(g,10.6,3.2,.12,x(11),3.43,far+.65,M.white);
      for (const u of [3.2,18.8]) for(let i=0;i<11;i++)
        cyl(g,.19,4.8,x(u)+(i-5)*.29,3.12,far+.77,felt,8);
      for(let row=0;row<7;row++){
        const z = far+8.8+row*2.05, rise = row*.135;
        box(g,19,rise+.1,2.05,x(11),rise/2-.05,z,carpet);
        // Seats fit a 2 m R6 (1.57 m wide) between the armrests; the centre aisle takes two characters side by side.
        for(const i of [0,1,2,3]) for(const s of [-1,1]){
          const u = 11+s*(1.7+.925+i*1.85);
          box(g,1.7,.16,.79,x(u),rise+.6,z,red);
          box(g,1.7,.77,.15,x(u),rise+.97,z+.39,red);
          for(const dx of [-.875,.875]) box(g,.095,.54,.56,x(u)+dx,rise+.43,z,dark);
        }
        for(const u of [9.45,12.55]) box(g,.12,.045,.13,x(u),rise+.033,z+.94,M.lamp);
      }
      for(const u of [4,18]) for(const z of [far+4,centerZ,near-3]) light(g,x(u),6.25,z,'#e6ac9f',92);
      cameras.push([name,[x(11),3.1,near-1.1],[x(11),2.5,far+4],19]);
    }
  }
  box(spine,1.25,.28,.08,0,3.48,-87.81,M.signText);
  label(spine,'REAR EXIT',0,3.48,-87.754,0,.15,M.white);
  for(const [side,z,material] of [[-1,-52.65,blue],[1,-47.65,teal],[1,-68.1,felt],[-1,-76.6,amber]]) {
    for(const offset of [-2,2]) box(spine,.14,3.23,.09,side*3.51,1.62,z+offset,material);
  }
  cameras.push(['Rear connector',[0,1.75,-42],[0,1.7,-77],21]);
  const lot = group('Rear parking lot',scene);
  box(lot,64,.1,32,-2,-.046,-107,asphalt);
  box(lot,7,.1,5.3,0,-.04,-90.5,M.concrete);
  for (const z of [-96,-118]) for(let i=0;i<=14;i++)
    if(z!==-96 || i!==8) box(lot,.11,.016,5.6,-30+i*4,.015,z,M.white);
  for(let i=0;i<11;i++) box(lot,3.25,.018,.31,0,.016,-92.6-i*.58,M.white);
  for(const x of [-30,-26,-22,-18,-14,-10,-6,-2,2,6,10,14,18,22]) {
    if(x!==-2 && x!==2) box(lot,1.6,.14,.19,x+2,.07,-98.7,M.concrete);
    box(lot,1.6,.14,.19,x+2,.07,-120.7,M.concrete);
  }
  for (const z of [-93.15,-120.85]) box(lot,56,.015,.12,-2,.014,z,M.white);
  // Three lamps so actors read anywhere on the lot at night (two left the middle bays black).
  for(const x of [-25,-2.5,20]) {
    cyl(lot,.13,6,x,3,-107,dark,12);
    box(lot,1.12,.24,.48,x,6,-107,M.lamp);
    lights.push(['Parking lamp '+x,[x,5.8,-107],'#f8ddb6',260]);
  }
  for (const z of [-94,-110,-122]) {
    box(lot,2.1,.18,6,-33,.08,z,M.concrete);
    cyl(lot,.19,2.9,-33,1.5,z,M.bark,9);
    mesh(lot,new T.IcosahedronGeometry(1.75,2),M.leaf,[-33,3.4,z]);
  }
  cameras.push(['Rear parking',[29,9,-119],[-6,1,-100],22]);
  return {cameras, lights};
}
