import {FontLoader} from 'three/addons/loaders/FontLoader.js';
import {TextGeometry} from 'three/addons/geometries/TextGeometry.js';
import {T, bake, box, cyl, group, materials, mesh, readFile, rng, soft, wall, writeSet} from '../set-kit.mjs';
import {embedSurfaceTextures, projectSurfaceUVs} from './surfaces.mjs';

const scene = new T.Scene();
const cell = group('Holding cell', scene);
const calling = group('Phone room', scene);
const hall = group('Access hall', scene);
const mat = materials();
const concrete = mat('dark concrete', '#535d60');
const floor = mat('worn sealed floor', '#44494a', {rough:.73});
const mortar = mat('recessed mortar', '#343d40');
const blocks = ['#526268','#58686e','#53636a','#4c5f66','#59696e','#526169']
  .map((color,i) => mat('painted masonry '+i,color));
const lower = mat('painted lower wall', '#3e5b56');
const edging = mat('skirting and steel frame', '#313c3d', {metal:.25});
const iron = mat('dark powder coated bars', '#283238', {rough:.5,metal:.42});
const steel = mat('brushed steel', '#819198', {rough:.45,metal:.38});
const enamel = mat('porcelain enamel', '#c7c9bd', {rough:.36});
const dark = mat('recesses', '#25292b');
const plexi = mat('cold window glass', '#a6d8e6', {glow:'#a8deef',glowAmount:1.1});
const warm = mat('caged lamp bulb', '#ffce89', {glow:'#ffb359',glowAmount:1.6});
const fluorescent = mat('fluorescent diffuser', '#dfeae1', {glow:'#e4f7ec',glowAmount:.62});
const canvas = mat('cot canvas', '#9e9a80');
const blanket = mat('washed gray blue blanket', '#6f8990');
const seam = mat('blanket hem', '#526d76');
const phonePlate = mat('phone powder coat', '#54706e', {rough:.51,metal:.14});
const phoneRubber = mat('receiver rubber', '#262d2c', {rough:.57});
const labelInk = mat('instruction plate ink', '#333e39');
const random = rng(1976);

const rear = -3.6, front = 3.6, height = 3.52, width = 6.4;
box(hall,12.8,.21,9.7,0,-.105,1.25,floor);
box(hall,12.8,.18,7.2,0,height+.09,0,concrete);
wall(cell,'z',-width,-3.6,3.6,0,height,.2,mortar);
wall(hall,'z',0,-3.6,3.6,0,height,.2,mortar);
wall(calling,'z',width,-3.6,3.6,0,height,.2,concrete);
wall(cell,'x',rear,-width,0,0,height,.24,mortar,[[-4.02,-2.43,2.15,3.18]]);
wall(calling,'x',rear,0,width,0,height,.22,concrete);
wall(calling,'x',front,0,width,0,height,.22,concrete,[[2.82,4.72,0,2.67]]);
wall(hall,'z',-width,3.6,6.1,0,height,.2,concrete);
wall(hall,'z',width,3.6,6.1,0,height,.2,concrete);

function masonry(g, along, coordinate, start, end, holes, outward) {
  for(let row=0;row<12;row++){
    const y=.147+row*.292;
    const spans=[[start,end]];
    if(holes && y+.14>holes[2] && y-.14<holes[3])spans.splice(0,1,[start,holes[0]],[holes[1],end]);
    for(const [first,last] of spans){
      for(let u=start-.58-(row%2)*.29;u<end;u+=.58){
        const a=Math.max(first,u), b=Math.min(last,u+.58);
        if(b-a<.028)continue;
        const face=coordinate+outward*(.115+random()*.006);
        const stone=blocks[Math.floor(random()*blocks.length)];
        if(along==='x')box(g,b-a-.012,.279,.035,(a+b)/2,y,face,stone);
        else box(g,.035,.279,b-a-.012,face,y,(a+b)/2,stone);
      }
    }
  }
}
masonry(cell,'x',rear,-width,0,[-4.02,-2.43,2.15,3.18],1);
masonry(cell,'z',-width,rear,front,null,1);
masonry(cell,'z',0,rear,front,null,-1);

for(const [x,z,direction] of [[3.2,-3.475,0],[6.277,0,Math.PI/2],[.123,0,Math.PI/2]]){
  const w=direction?7.19:6.39;
  for(const [y,h,material] of [[.08,.16,edging],[.66,1,lower],[1.19,.063,steel]])
    box(calling,w,h,.024,x,y,z,material,[0,direction,0]);
}

// Real window opening, deep sill, recessed light and protective grid.
const windowX=-3.225;
box(cell,1.73,.12,.37,windowX,2.11,-3.55,steel);
box(cell,1.59,1.03,.034,windowX,2.665,-3.74,plexi);
for(const x of [-4.02,-2.43]) box(cell,.11,1.07,.24,x,2.664,-3.56,iron);
for(const y of [2.16,3.17]) box(cell,1.61,.09,.24,windowX,y,-3.56,iron);
for(let i=1;i<=8;i++) box(cell,.043,1.01,.064,-4.02+i*1.59/9,2.66,-3.44,iron);
for(const y of [2.42,2.66,2.9]) box(cell,1.55,.041,.063,windowX,y,-3.45,iron);

// A subtle patch of window light on the floor, divided into bands by the iron grid.
for(const [spread,opacity] of [[.035,.030],[.019,.033],[0,.050]]){
  const light = new T.MeshBasicMaterial({name:'Window pattern '+spread,color:'#8cbdcf',transparent:true,
    opacity,depthWrite:false,side:T.DoubleSide});
  for(let i=0;i<7;i++){
    const x=-4.08+i*.235, z=-2.91+i*.032;
    const points=[
      x-spread,.004,z-spread, x+.193+spread,.004,z-spread,
      x+.57+spread,.004,-1.06+spread, x+.34-spread,.004,-1.07+spread,
    ];
    const shape=new T.BufferGeometry();
    shape.setAttribute('position',new T.Float32BufferAttribute(points,3));
    shape.setIndex([0,1,2,0,2,3]);
    shape.computeVertexNormals();
    mesh(cell,shape,light);
  }
}

// Barred front with a framed central gate and a low header.
const door = group('Barred cell door', cell);
for(let i=0;i<=26;i++){
  const x=-6.29+i*.236;
  cyl(x>=-4.45 && x<=-2.67?door:cell,.025,.025,3.30,x,1.65,front,iron,10);
}
for(const y of [.24,1.23,2.83,3.31]) box(cell,6.32,.075,.095,-3.2,y,front,iron);
for(const x of [-6.28,-4.49,-2.63,-.12]) box(cell,.085,3.31,.14,x,1.655,front,iron);
box(door,.20,.27,.13,-2.69,1.22,3.67,steel);
cyl(door,.023,.023,.029,-2.69,1.22,3.75,dark,12,[Math.PI/2,0,0]);
box(cell,6.4,.20,.25,-3.2,3.41,front,concrete);

// Cot and metal frame, with a turned-down blanket, pillow and raised fabric seams.
for(const x of [-1.86,-.66])for(const z of [-2.39,.63])
  box(cell,.072,.51,.073,x,.255,z,iron);
for(const x of [-1.86,-.66]) box(cell,.09,.10,3.25,x,.44,-.88,iron);
for(const z of [-2.48,.72]) box(cell,1.33,.1,.07,-1.26,.45,z,iron);
soft(cell,1.29,.18,3.19,-1.26,.58,-.88,canvas,.07);
soft(cell,.83,.17,.59,-1.29,.735,-2.15,enamel,.078,[0,-.07,.02]);
soft(cell,1.32,.08,2.18,-1.26,.708,-.29,blanket,.034);
for(const x of [-1.89,-.63])soft(cell,.10,.25,2.05,x,.634,-.28,blanket,.04);
soft(cell,1.32,.19,.11,-1.26,.639,.76,blanket,.045);
box(cell,1.21,.013,.022,-1.26,.749,.64,seam);
for(let i=0;i<6;i++){
  const x=-1.69+i*.17;
  soft(cell,.038,.023,1.25+random()*.51,x,.75,-.23+(random()-.5)*.21,seam,.011,[0,(random()-.5)*.12,0]);
}

// Toilet and basin set beside the rear wall, away from the main standing mark.
soft(cell,.54,.38,.56,-5.47,.19,-2.93,enamel,.13);
soft(cell,.65,.22,.78,-5.47,.43,-2.78,enamel,.10);
mesh(cell,new T.TorusGeometry(.217,.040,8,24),enamel,[-5.47,.553,-2.70],[Math.PI/2,0,0]).scale.y=1.28;
cyl(cell,.207,.18,.012,-5.47,.546,-2.70,dark,24).scale.z=1.27;
soft(cell,.60,.58,.21,-5.47,.76,-3.28,enamel,.05);
box(cell,.083,.035,.060,-5.19,1.02,-3.14,steel);
soft(cell,.56,.16,.69,-5.97,1.31,-1.53,steel,.065);
soft(cell,.38,.024,.49,-5.94,1.397,-1.53,dark,.012);
box(cell,.16,.31,.055,-6.04,1.14,-1.53,steel);
cyl(cell,.031,.031,.19,-6.14,1.46,-1.54,steel,10);
cyl(cell,.029,.029,.18,-6.069,1.552,-1.54,steel,10,[0,0,Math.PI/2]);

// Set dressing and practicals.
soft(cell,.17,.47,.31,-.18,2.30,-2.21,iron,.055);
soft(cell,.125,.29,.22,-.275,2.30,-2.21,warm,.044);
for(const j of [-1,0,1])cyl(cell,.015,.015,.35,-.342,2.30,-2.21+j*.073,iron,7);
for(const y of [2.18,2.37])box(cell,.025,.02,.27,-.343,y,-2.21,iron);
for(let i=0;i<13;i++){
  const j=i%5;
  box(cell,.013,.088+random()*.04,.012,-2.73+Math.floor(i/5)*.22+j*.033,1.25+(i%2)*.012,-3.457,mortar,[0,0,j===4?-.67:.12]);
}
const drain = group('Floor drain',cell);
cyl(drain,.15,.15,.013,-4.83,.008,-.82,steel,18);
for(let i=-2;i<=2;i++)box(drain,.018,.004,.17-Math.abs(i)*.018,-4.83+i*.044,.016,-.82,dark);

function tube(g, points, radius, material, segments=24){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  mesh(g,new T.TubeGeometry(curve,segments,radius,7,false),material);
}

// Detention phone is scaled to a 2 m performer. The handset remains a separate Studio model.
const px=3.71, py=1.67;
const font = new FontLoader().parse(JSON.parse(await readFile(
  new URL('../../node_modules/three/examples/fonts/droid/droid_sans_bold.typeface.json',import.meta.url),'utf8')));
function label(value,x,y,z,size,material=labelInk){
  const lettering = new TextGeometry(value,{font,size,depth:.0016,curveSegments:2});
  lettering.computeBoundingBox();
  const bounds = lettering.boundingBox;
  mesh(calling,lettering,material,[x-(bounds.min.x+bounds.max.x)/2,y,z]);
}
soft(calling,.71,1.0,.15,px,py,-3.36,edging,.06);
soft(calling,.64,.90,.20,px,py,-3.245,phonePlate,.05);
box(calling,.56,.23,.028,px,1.95,-3.126,steel);
box(calling,.27,.135,.028,px+.133,1.757,-3.107,dark);
for(let row=0;row<4;row++)for(let col=0;col<3;col++){
  const x=px+.068+col*.067, y=1.61-row*.065;
  soft(calling,.056,.054,.025,x,y,-3.083,enamel,.009);
  label('123456789*0#'[row*3+col],x,y-.010,-3.067,.021);
}
label('READY',px+.133,1.743,-3.091,.026,fluorescent);
for(let i=0;i<5;i++)box(calling,.081,.009,.008,px+.135,2.011-i*.028,-3.11,labelInk);
for(const y of [1.99,1.38])soft(calling,.17,.13,.12,px-.20,y,-3.077,iron,.016);
cyl(calling,.023,.023,.013,px+.257,1.95,-3.105,mat('phone status LED','#b2d7ac',{glow:'#9dd897',glowAmount:.53}),14,[Math.PI/2,0,0]);
box(calling,.99,.55,.04,px,2.51,-3.466,steel);
box(calling,.894,.45,.018,px,2.51,-3.438,enamel);
label('PHONE',px,2.601,-3.425,.079);
label('LIFT RECEIVER',px,2.50,-3.425,.035);
label('DIAL NUMBER',px,2.430,-3.425,.035);
const receiver = group('Phone handset',undefined,[px-.20,1.69,-2.98]);
tube(receiver,[[0,-.28,-.027],[-.013,-.18,.025],[-.032,0,.047],[-.013,.18,.025],[0,.28,-.027]],.061,phoneRubber,18);
for(const y of [-.295,.295]){
  soft(receiver,.186,.147,.133,.004,y,-.03,phoneRubber,.045);
  cyl(receiver,.056,.056,.013,.004,y,-.10,iron,14,[Math.PI/2,0,0]);
}
const tether = group('Phone tether',undefined);
const cord=[];
for(let i=0;i<=110;i++){
  const t=i/110, loop=t*Math.PI*2*15;
  cord.push([px+.21-.41*t+.014*Math.cos(loop),1.29-.43*Math.sin(Math.PI*t)+.067*t,-3.035+.055*Math.sin(Math.PI*t)+.014*Math.sin(loop)]);
}
tube(tether,cord,.010,phoneRubber,135);

// Bolted seat, conduit, vent, double wall lights and the walk-in door frame.
soft(calling,2.23,.115,.62,5.86,.54,.14,phonePlate,.035,[0,Math.PI/2,0]);
for(const z of [-.65,.92]) box(calling,.28,.49,.10,5.85,.25,z,iron);
for(const x of [2.83,4.71]) box(calling,.10,2.73,.26,x,1.365,front,edging);
box(calling,2.08,.10,.26,3.77,2.69,front,edging);
box(calling,1.81,.059,.35,3.77,.031,front,steel);
box(calling,.31,.70,.034,5.47,2.91,-3.462,edging);
for(let i=0;i<9;i++)box(calling,.28,.019,.031,5.47,2.65+i*.065,-3.436,steel);
tube(calling,[[4.12,1.77,-3.42],[4.35,1.77,-3.42],[4.4,1.88,-3.42],[4.4,3.42,-3.42]],.018,steel,15);
for(const [x,z] of [[3.45,-1.62],[3.22,1.99]]){
  box(calling,1.93,.10,.34,x,3.45,z,edging);
  box(calling,1.80,.050,.24,x,3.378,z,fluorescent);
}
box(hall,2.92,.092,.35,-3.22,3.38,4.67,edging);
box(hall,2.78,.045,.25,-3.22,3.327,4.67,fluorescent);

projectSurfaceUVs(scene,receiver,tether);
bake(scene);
const cameras=[
  ['Through the bars',[-3.66,1.70,5.71],[-3.12,1.66,-1.73],24],
  ['Cell interior',[-5.27,1.59,2.77],[-2.53,1.32,-2.11],17],
  ['Cot and barred window',[-3.78,1.36,1.32],[-2.08,1.36,-2.58],23],
  ['Phone room',[5.05,1.93,3.35],[4.59,1.45,-2.24],19],
  ['Call angle',[5.76,1.83,.76],[3.88,1.40,-2.55],24],
  ['Phone insert',[3.27,1.74,-1.52],[3.72,1.65,-3.10],30],
];
const lights=[
  ['Window spill',[-3.22,2.45,-3.15],'#a5d6ee',42],
  ['Cell soft fill',[-3.75,2.31,.71],'#92aab7',13],
  ['Amber cage lamp',[-.52,2,-2.20],'#ffbd71',14],
  ['Hall practical',[-3.14,2.86,4.49],'#b2d1db',21],
  ['Phone room ceiling practical',[3.38,2.9,-1.71],'#d9ecde',31],
  ['Phone room forward practical',[3.21,2.85,1.91],'#c9dfdb',22],
  ['Phone plate fill',[3.98,2.06,-2.1],'#c3ded2',8],
];
await writeSet({
  dir:'jail',Name:'Jail',id:'jail',scene,cameras,lights,lighting:'Night',
  props:[
    {name:'Phone handset',file:'PhoneHandset.gltf',node:receiver,notes:'Independent receiver. Position against the caller’s ear for the call.'},
    {name:'Phone tether',file:'PhoneTether.gltf',node:tether,notes:'Resting-pose coil. Hide or restage when lifting the handset.'},
  ],
  spots:{cellStanding:[-3.54,0,-.92],phoneCaller:[3.71,0,-2.14],phoneEntry:[3.77,.061,3.6]},
  notes:'Two rooms with a shared access hall. Portrait presets cover the barred cell and a staged phone call. All measurements are in metres.',
  finishGltf:embedSurfaceTextures,
  extra:{textureCredits:[
    'Concrete Floor 01 and Rough Plaster 03 by Poly Haven (CC0), reused from the Suburban material library.',
    'Canvas maps reused from Beach. Metal, painted finish and rubber textures generated procedurally.',
  ]},
});
