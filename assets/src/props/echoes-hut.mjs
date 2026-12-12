import { T, mat, group, block, box, mesh, cyl, writeProp } from '../../../tools/asset-kit.mjs';

const stone = mat('art:dead-town-hut-stone-dark','#626761',{rough:.84});
const lightStone = mat('art:dead-town-hut-stone','#75817b',{rough:.8});
const mortar = mat('art:dead-town-hut-mortar','#5c5d51',{rough:.95});
const slate = [
  mat('art:dead-town-hut-slate','#596264',{rough:.52}),
  mat('art:dead-town-hut-slate-dark','#495251',{rough:.62}),
  mat('art:dead-town-hut-slate-pale','#6a6c65',{rough:.47}),
];
const wood = mat('art:dead-town-hut-timber','#584330',{rough:.75});
const beam = mat('hut-beam','#30281e');
const iron = mat('hut-black-iron','#30312a',{rough:.52,metal:.55});
const amber = mat('hut-window-amber','#ebae66',{glow:'#ffb553',glowAmount:2.05});
const fire = mat('hut-lantern-amber','#ffd392',{glow:'#ffab57',glowAmount:2.8});
const moss = mat('art:dead-town-moss','#4c6132');

let seed=348;
const rnd=()=> (seed=seed*16807%2147483647)/2147483647;
const between=(a,b)=>a+(b-a)*rnd();
// Split faces have a broad, almost flat bed and narrow fractured arrises.
function fieldstone(g,x,y,z,w,h,d,tone,rotation=0) {
  const facets=[
    [-.49,between(-.29,-.17)], [between(-.39,-.25),between(-.49,-.42)],
    [between(.21,.39),between(-.49,-.39)], [.49,between(-.31,-.12)],
    [.48,between(.18,.39)], [between(.16,.38),between(.39,.49)],
    [between(-.39,-.13),between(.38,.49)], [-.49,between(.14,.33)],
  ].map(([px,py])=>[px*w,py*h]);
  const edge=Math.min(.027,h*.19,w*.115);
  const arris=facets.map(([px,py])=>[px*(1-edge/w),py*(1-edge/h)]);
  const positions=[between(-.12,.12)*w,between(-.12,.12)*h,d*.32];
  for(const [px,py] of arris) positions.push(px,py,d*.32+between(-.007,.007));
  for(const [px,py] of facets) positions.push(px,py,d*.32-edge*between(.6,1.06));
  for(const [px,py] of facets) positions.push(px,py,-d*.39);
  const indices=[];
  for(let i=0;i<8;i++){
    const next=(i+1)%8;
    indices.push(0,1+i,1+next,1+i,9+i,9+next,1+i,9+next,1+next,
      9+i,17+i,17+next,9+i,17+next,9+next);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  const uv=[];
  const phaseX=between(0,1),phaseY=between(0,1);
  for(let i=0;i<positions.length;i+=3)
    uv.push(phaseX+positions[i]*1.12+positions[i+2]*.33,phaseY+positions[i+1]*1.12+positions[i+2]*.24);
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  // Face normals stay crisp where the narrow chipped bevel meets the flat bed.
  const split=geo.toNonIndexed();
  split.computeVertexNormals();
  mesh(g,split,tone,[x,y,z],[0,0,rotation]);
}
function courses(g,a,b,bottom,top,depth=.31) {
  const span=b-a;
  if(span<=.025 || top<=bottom) return;
  block(g,span,top-bottom,depth,a+span/2,bottom,-.052,mortar);
  let base=bottom;
  while(base<top-.006) {
    const row=Math.min(top-base,between(.139,.267));
    for(let x=a;x<b-.011;) {
      const remaining=b-x;
      const w=remaining<.27?remaining:Math.min(remaining,between(.155,.525));
      const h=row*between(.79,1.13);
      const tone=base<.42 && rnd()<.18 ? moss : rnd()<.31 ? stone : lightStone;
      fieldstone(g,x+w*.5,base+row*.5+between(-.011,.011),
        depth*.50+between(-.055,-.028),w,h,depth*.37,tone,between(-.075,.075));
      x+=w;
    }
    base+=row;
  }
}
function lattice(g,x,y,z,w,h) {
  box(g,w+.11,h+.12,.12,x,y,z,beam);
  box(g,w,h,.035,x,y,z+.069,amber);
  for(const d of [-1,1]) for(let i=-3;i<=3;i++) {
    const k=i*.137;
    const lo=Math.max(-h/2,Math.min((-w/2-k)/d,(w/2-k)/d));
    const hi=Math.min(h/2,Math.max((-w/2-k)/d,(w/2-k)/d));
    if(lo>=hi) continue;
    box(g,.022,Math.SQRT2*(hi-lo),.030,x+k+d*(lo+hi)/2,y+(lo+hi)/2,z+.094,iron,[0,0,-d*Math.PI/4]);
  }
  box(g,w+.22,.083,.23,x,y-h/2-.043,z+.025,lightStone);
}
function lantern(g,x,y,z) {
  box(g,.14,.21,.135,x,y,z,fire);
  for(const dx of [-.073,.073]) for(const dz of [-.071,.071]) box(g,.016,.245,.016,x+dx,y,z+dz,iron);
  box(g,.195,.047,.18,x,y-.124,z,iron);
  mesh(g,new T.ConeGeometry(.137,.092,4),iron,[x,y+.15,z],[0,Math.PI/4,0]);
  box(g,.048,.06,.26,x,y+.191,z-.078,iron);
}

export async function writeEchoesHut() {
  const g=group('hut');
  const eave=2.64, ridge=4.26, xWall=2.08, front=1.8, roofEdge=2.36;
  block(g,4.25,.12,3.7,0,0,0,lightStone);
  for(let i=0;i<13;i++) box(g,.305,.036,3.49,(i-6)*.315,.109,0,wood);
  const face=group('door elevation',g,[0,0,front]);
  courses(face,-xWall,-.9,.12,eave);
  courses(face,.2,.91,.12,eave);
  courses(face,1.64,xWall,.12,eave);
  courses(face,.91,1.64,.12,1.12);
  courses(face,.91,1.64,2.03,eave);
  courses(face,-.9,.2,2.32,eave);
  lattice(face,1.275,1.575,.18,.64,.79);
  // The stone eyebrow sits above the unchanged rectangular opening and swing.
  for(let k=0;k<=12;k++) {
    const a=Math.PI*k/12;
    fieldstone(face,-.35+.69*Math.cos(a),2.24+.44*Math.sin(a),.18,.18,.19,.2,lightStone,a-Math.PI/2);
  }
  for(const side of [-1,1]) {
    box(face,.097,2.2,.16,-.35+side*.575,1.22,.095,beam);
    lantern(face,side*1.64,2.14,.26);
  }
  const back=group('back elevation',g,[0,0,-front],[0,Math.PI,0]);
  courses(back,-xWall,xWall,.12,eave);
  for(const side of [-1,1]) {
    const wall=group('long wall',g,[side*xWall,0,0],[0,side*Math.PI/2,0]);
    courses(wall,-front,-.39,.12,eave);
    courses(wall,.39,front,.12,eave);
    courses(wall,-.39,.39,.12,1.16);
    courses(wall,-.39,.39,1.91,eave);
    lattice(wall,0,1.54,.153,.68,.64);
  }
  for(const wall of [face,back]) {
    const apex=new T.Shape();
    apex.moveTo(-xWall,eave); apex.lineTo(xWall,eave); apex.lineTo(0,ridge-.09); apex.closePath();
    mesh(wall,new T.ExtrudeGeometry(apex,{depth:.16,bevelEnabled:false}),mortar,[0,0,-.115]);
    for(let y=eave+.04;y<ridge-.08;y+=.164) {
      const size=xWall*(1-(y-eave)/(ridge-eave))-.095;
      if(size>.04) courses(wall,-size,size,y,Math.min(ridge-.07,y+.151),.20);
    }
  }
  const slope=Math.atan2(ridge-eave,roofEdge), slant=Math.hypot(ridge-eave,roofEdge);
  for(const side of [-1,1]) {
    const roof=group('slate roof',g,[0,ridge,0],[0,0,-side*slope]);
    box(roof,slant,.11,4.46,side*slant/2,-.044,0,beam);
    for(let row=0;row<14;row++) {
      let z=-2.22;
      while(z<2.196) {
        const width=z===-2.22 && row%2 ? between(.10,.19) : between(.19,.35);
        const w=Math.min(2.22-z,width);
        const x=side*(.085+row*.195);
        const at=.015+between(-.009,.01);
        const tile=new T.Shape();
        tile.moveTo(-.139,-w*.48);
        tile.lineTo(.103+between(-.018,.014),-w*.5);
        tile.lineTo(.143+between(-.015,.011),-w*.34);
        tile.lineTo(.142+between(-.026,.012),w*.31);
        tile.lineTo(.111,w*.48);
        tile.lineTo(-.14,w*.5);
        tile.closePath();
        const geometry=new T.ExtrudeGeometry(tile,{depth:between(.014,.026),bevelEnabled:false});
        const uv=geometry.getAttribute('uv'), shift=between(0,1);
        for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*2.6+shift,uv.getY(i)*2.6+shift*.7);
        mesh(roof,geometry,slate[rnd()>.69?Math.floor(between(1,3)):0],
          [x,at,z+w*.5],[-Math.PI/2,0,between(-.018,.018)]);
        z+=w+.007;
      }
    }
    for(const z of [-2.19,2.19]) box(roof,slant+.12,.145,.08,side*slant/2,-.077,z,beam);
  }
  for(let z=-2.08;z<2.19;z+=.29) box(g,.37,.112,.32,0,ridge+.018,z,slate[1]);
  const chimney=group('stone chimney',g,[1.05,0,-.69]);
  block(chimney,.56,2.1,.54,0,2.78,0,mortar);
  for (let i=0;i<4;i++){
    const yaw=i*Math.PI/2;
    const side=group('chimney stone face',chimney,[Math.sin(yaw)*.245,0,Math.cos(yaw)*.245],[0,yaw,0]);
    courses(side,-.264,.264,2.83,4.88,.155);
  }
  block(chimney,.72,.114,.68,0,4.88,0,lightStone);
  for(const x of [-.21,.21]) box(chimney,.09,.23,.095,x,5.09,0,iron);
  mesh(chimney,new T.ConeGeometry(.47,.16,4),slate[2],[0,5.24,0],[0,Math.PI/4,0]);
  for(const [x,z,w] of [[-.35,2.075,1.38],[-1.48,1.94,.52],[1.14,1.94,.57]]) {
    box(g,w,.11,.28,x,.055,z,lightStone);
    fieldstone(g,x-w*.43,.089,z+.07,.24,.07,.2,moss);
  }
  await writeProp({id:'hut',label:'Wish hut · fieldstone and wet slate',tags:['echoes','hut','cabin','stone','room'],
    notes:'Front and walkable doorway face +Z. Existing 1.10 × 2.20 m door opening and hinge maintained. Separate hut-door uses the episode swing keys.',root:g});

  const door=group('hut-door');
  for(let i=0;i<6;i++) block(door,.1813,2.2,.068,(i-2.5)*.1837,0,0,wood);
  for(const side of [-1,1]) {
    for(const y of [.41,1.76]) {
      box(door,1.072,.091,.027,0,y,side*.048,beam);
      box(door,.44,.041,.022,-.306,y,side*.066,iron);
      for(const x of [-.46,-.31,-.15]) cyl(door,.021,.021,.016,x,y,side*.082,iron,7,[Math.PI/2,0,0]);
    }
    box(door,.096,.19,.022,.372,1.06,side*.046,iron);
    mesh(door,new T.TorusGeometry(.058,.012,6,13),iron,[.372,1.041,side*.084]);
  }
  await writeProp({id:'hut-door',label:'Wish hut door · weathered timber and iron',tags:['echoes','hut','door'],
    notes:'Front faces +Z. 1.10 × 2.20 m, hinge on -X. Existing pivot [-.55,0,0].',root:door});
}

await writeEchoesHut();
