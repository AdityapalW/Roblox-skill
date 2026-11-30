import {T, bake, box, cyl, group, materials, mesh, readFile, rng, soft, wall, writeSet} from '../set-kit.mjs';
import {fbm, hash, png} from '../outdoor-kit.mjs';

const scene = new T.Scene();
const shell = group('Shop interior',scene);
const joinery = group('Barber stations',scene);
const display = group('Barber tools and products',scene);
const light = group('Lighting and storefront',scene);
const mat = materials();
const plaster = mat('Smoky olive plaster','#666451');
const painted = mat('Olive and brass wallpaper','#ffffff');
const floor = mat('Smoked walnut planks','#978b7e',{rough:.46});
const oak = mat('Petrol blue joinery','#33464b',{rough:.66});
const counterOak = mat('Dark counter','#3e4040',{rough:.42});
const edge = mat('Edge and reveal','#242321');
const brass = mat('Brushed brass','#bd9758',{metal:.66,rough:.35});
const chrome = mat('Polished steel','#c5cece',{metal:.58,rough:.24});
const glass = mat('Mirror glass','#656b62',{metal:.35,rough:.24});
const frontGlass = mat('Frosted storefront','#adbac1',{glow:'#9ab3c6',glowAmount:.24});
const white = mat('Paper and labels','#ece5d4');
const leather = mat('Caramel leather','#9d6338',{rough:.47});
const piping = mat('Leather piping','#4b433a');
const thread = mat('Upholstery stitching','#978472');
const cloth = mat('Woven towel','#d2d5c9');
const amber = mat('Amber bottle','#7b431f',{rough:.31});
const tesserae=['#8f611e','#bb8b42','#d6b578','#a57936'].map((color,i)=>mat('Brass tessera '+i,color,{metal:.48,rough:.40+i*.065}));
const shelfDark=mat('Shelf recess','#242f34');
const onyx=mat('Black enamel chair shell','#242625',{rough:.34});
const bulb=mat('Warm pendant bulb','#fff1cd',{glow:'#ffc677',glowAmount:2.0});
const pendantShade=mat('Burnished pendant brass','#80562e',{metal:.58,rough:.43});

const random = rng(5407);
const stations = [
  {side:-1,z:1.10,name:'West',file:'WestBarberChair.gltf'},
  {side:1,z:1.10,name:'East',file:'EastBarberChair.gltf'},
  {side:-1,z:-1.73,name:'Far west',file:'FarWestBarberChair.gltf'},
  {side:1,z:-1.73,name:'Far east',file:'FarEastBarberChair.gltf'},
];
const stationPoint = ({side,z},x,y,depth) => [side*(4.08-depth),y,z+side*x];
const led = mat('Warm task diffuser','#ffe3bd',{glow:'#ffce92',glowAmount:1.02});

function tube(parent, points, radius, material, segments=25) {
  const path = new T.CatmullRomCurve3(points.map(point=>new T.Vector3(...point)));
  mesh(parent,new T.TubeGeometry(path,segments,radius,7,false),material);
}
box(shell,8.32,.16,8.65,0,-.075,.97,floor);
box(shell,8.32,.15,8.65,0,3.245,.97,plaster);
wall(shell,'x',-3.25,-4.08,4.08,0,3.17,.12,plaster);
wall(shell,'x',5.18,-4.08,4.08,0,3.17,.12,plaster,[[-2.46,2.46,.71,2.86]]);
box(shell,8.08,.11,.025,0,.055,-3.17,oak);
for(const side of [-1,1]){
  wall(shell,'z',side*4.08,-3.25,5.18,0,3.17,.12,painted);
  box(shell,.025,.11,8.29,side*4.00,.055,.97,oak);
}
box(light,4.92,2.15,.018,0,1.785,5.17,frontGlass);
for(const x of [-2.46,-.82,.82,2.46])box(light,.029,2.18,.035,x,1.785,5.09,edge);
for(const y of [.71,1.23,2.86])box(light,4.95,.026,.035,0,y,5.09,edge);
box(light,5.03,.032,.15,0,.693,5.06,counterOak);
for(const info of stations){
  const [x,,z]=stationPoint(info,0,0,2.24);
  cyl(light,.009,.009,.51,x,2.895,z,edge,9);
  cyl(light,.046,.22,.13,x,2.58,z,pendantShade,28);
  cyl(light,.19,.175,.011,x,2.51,z,led,28);
  mesh(light,new T.SphereGeometry(.051,14,10),bulb,[x,2.488,z]);
}

for(const info of stations){
  const yaw=-info.side*Math.PI/2;
  const station=group('Barber station',joinery,stationPoint(info,0,0,.43),yaw);
  box(station,2.69,.037,.70,0,.954,.015,counterOak);
  box(station,2.63,.040,.62,0,.483,-.01,edge);
  for(const side of [-1,1]){
    const x=side*.97;
    box(station,.65,.70,.59,x,.545,-.01,oak);
    for(let row=0;row<3;row++){
      const y=.288+row*.224;
      box(station,.626,.208,.019,x,y,.304,counterOak);
      box(station,.133,.012,.024,x,y+.033,.325,brass);
      for(const dx of [-.049,.049])box(station,.009,.012,.025,x+dx,y+.033,.317,brass);
    }
  }
  // A thin mosaic band catches the warm highlights around each mirror.
  for(let row=0;row<37;row++)for(let col=0;col<50;col++){
    if(row>1 && row<35 && col>1 && col<48)continue;
    const x=(col-24.5)*.033, y=2.12+(row-18)*.033;
    box(station,.029,.029,.016+random()*.012,x,y,-.315,
      tesserae[Math.floor(random()*4)],[(random()-.5)*.4,(random()-.5)*.45,(random()-.5)*.32]);
  }

  // Labels and cap silhouettes keep the stock recognizable in close shots.
  const cabinet=group('Product shelving',display,stationPoint(info,-1.10,0,.46),yaw);
  box(cabinet,.40,1.72,.045,0,1.862,-.252,shelfDark);
  for(const x of [-.20,.20])box(cabinet,.025,1.72,.255,x,1.862,-.142,oak);
  for(let row=0;row<5;row++){
    const level=1.02+row*.33;
    box(cabinet,.40,.022,.253,0,level,-.147,oak);
    for(let column=0;column<3;column++){
      const x=(column-1)*.111, h=.094+random()*.10, z=-.121+random()*.026;
      const m=(row+column)%3===0?amber:edge;
      if(row%2===0)cyl(cabinet,.032,.035,h,x,level+.013+h/2,z,m,12);
      else box(cabinet,.059,h,.058,x,level+.013+h/2,z,m);
      cyl(cabinet,.024,.024,.015,x,level+.019+h,z,brass,12);
      box(cabinet,.042,.026,.004,x,level+.027+h*.50,z+.035,white);
    }
  }
  for(const x of [-.762,.762])box(station,.014,1.156,.024,x,2.12,-.323,brass);
  for(const y of [1.542,2.698])box(station,1.537,.014,.024,0,y,-.323,brass);
  box(station,1.516,1.14,.014,0,2.12,-.327,glass);
  for(const x of [-.93,.93]){
    cyl(station,.035,.035,.015,x,2.38,-.28,brass,14,[Math.PI/2,0,0]);
    cyl(station,.013,.013,.13,x,2.38,-.228,brass,12,[Math.PI/2,0,0]);
    soft(station,.041,.55,.041,x,2.38,-.163,led,.016);
  }

  const tray=group('Clipper station',display,stationPoint(info,0,0,.56),yaw);
  box(tray,.67,.012,.39,.44,.982,.032,edge);
  for(const x of [.112,.768])box(tray,.009,.011,.39,x,.993,.032,brass);
  for(const z of [-.158,.222])box(tray,.67,.011,.009,.44,.993,z,brass);
  const clipper=group('Clippers',tray,[.39,.998,.01],.34);
  soft(clipper,.082,.047,.196,0,.028,0,edge,.015);
  box(clipper,.064,.012,.027,0,.028,-.104,chrome);
  for(let i=0;i<11;i++)box(clipper,.003,.005,.015,(i-5)*.0057,.031,-.123,chrome);
  box(clipper,.029,.007,.020,0,.054,-.024,brass);
  tube(clipper,[[0,.021,.10],[0,.010,.157],[.066,.008,.169],[.136,.006,.122],[.154,.003,.05]],.004,rubberMaterial());
  const comb=group('Fine-tooth comb',tray,[.61,1.002,.009],-.32);
  box(comb,.013,.008,.204,0,0,0,edge);
  for(let i=0;i<18;i++)box(comb,.027,.006,.003,.017,0,(i-8.5)*.011,edge);
  for(let i=0;i<3;i++){
    const x=-1.13+i*.148,y=1.05+i*.018,z=-.122;
    cyl(tray,.047,.048,(y-.978)*2,x,y,z,i===1?edge:amber,16);
    box(tray,.060,.041,.009,x,1.062,z+.045,white);
    box(tray,.035,.004,.008,x,1.060,z+.050,edge);
    cyl(tray,.024,.030,.026,x,2*y-.964,z,chrome,14);
  }
  for(let i=0;i<3;i++)soft(tray,.27,.052,.23,-.34,.999+i*.048,-.086,cloth,.022);
}

function rubberMaterial(){return mat('Rubber cable and pads','#252827');}
function makeChair(position, name) {
  const chair = group(name,undefined,position);
  cyl(chair,.32,.345,.049,0,.039,0,chrome,36);
  cyl(chair,.068,.103,.356,0,.232,0,chrome,21);
  cyl(chair,.036,.037,.17,0,.419,0,chrome,18);
  soft(chair,.65,.077,.63,0,.509,.016,onyx,.029);
  soft(chair,.63,.10,.61,0,.541,.016,leather,.034);
  const back = group('Raked seat back',chair,[0,.872,.335],0);
  back.rotation.x=.13;
  soft(back,.601,.563,.061,0,0,.03,onyx,.026);
  soft(back,.584,.55,.092,0,0,0,leather,.045);
  for(const x of [-.249,.249]){
    tube(back,[[x,-.223,-.047],[x,-.13,-.049],[x,.11,-.049],[x,.227,-.044]],.0038,piping);
    for(let i=0;i<23;i++){
      box(back,.002,.006,.002,x*.972,-.207+i*.018,-.0479,thread);
    }
    tube(chair,[[x,.594,-.246],[x,.597,-.17],[x,.597,.12],[x,.591,.26]],.004,piping);
    for(let i=0;i<23;i++)box(chair,.003,.002,.007,x*.982,.592,-.211+i*.019,thread);
  }
  for(const x of [-.093,.093])cyl(chair,.012,.012,.20,x,1.17,.35,chrome,12);
  soft(chair,.32,.127,.094,0,1.255,.36,leather,.028);
  for(const x of [-.36,.36]){
    tube(chair,[[x,.48,-.13],[x,.61,-.12],[x,.714,-.09],[x,.72,.18],[x,.61,.237],[x,.48,.22]],.017,chrome);
    soft(chair,.073,.034,.305,x,.728,.045,leather,.014);
    tube(chair,[[x*.72,.493,-.173],[x*.82,.31,-.366],[x*.88,.235,-.529],[x*.86,.235,-.675]],.014,chrome);
  }
  box(chair,.58,.028,.224,0,.237,-.581,chrome);
  for(let i=0;i<7;i++)box(chair,.515,.006,.008,0,.254,-.666+i*.028,rubberMaterial());
  tube(chair,[[.11,.14,.09],[.224,.129,.21],[.30,.158,.279]],.012,chrome);
  box(chair,.082,.018,.053,.302,.152,.288,rubberMaterial());
  return chair;
}

const chairs=stations.map(info=>{
  const name=info.name+' barber chair';
  return {name,file:info.file,node:makeChair(stationPoint(info,0,0,2.13),name),ry:-info.side*Math.PI/2};
});

const waiting=group('Waiting bench',joinery,[0,0,-2.83],Math.PI);
soft(waiting,1.94,.081,.45,0,.468,0,leather,.022);
soft(waiting,1.94,.32,.07,0,.72,.188,leather,.024);
for(const x of [-.82,.82])for(const z of [-.17,.17])box(waiting,.029,.41,.032,x,.22,z,brass);
const coat=mat('Painted coat hooks','#655444');
for(const x of [-.60,-.20,.20,.60]){
  box(waiting,.017,.077,.028,x,1.44,.53,coat);
  cyl(waiting,.014,.014,.043,x,1.467,.49,brass,12,[Math.PI/2,0,0]);
}

const pole = group('Striped barber pole',light,[-3.82,1.92,3.36]);
const red = mat('Barber pole red','#af3a35');
const blue = mat('Barber pole blue','#36576e');
cyl(pole,.088,.088,.61,0,0,0,white,32);
for(const [offset,material] of [[0,red],[Math.PI,blue]]){
  const points=Array.from({length:97},(_,i)=>{
    const t=i/96,a=t*Math.PI*6+offset;
    return [.089*Math.cos(a),-.294+.588*t,.089*Math.sin(a)];
  });
  tube(pole,points,.012,material,96);
}
for(const y of [-.317,.317]){
  cyl(pole,.10,.10,.035,0,y,0,chrome,26);
  box(pole,.14,.022,.04,-.11,y,0,chrome);
}

async function textures(gltf) {
  const materials=gltf.materials??[];
  const ground=materials.find(m=>m.name===floor.name);
  const paper=materials.find(m=>m.name===painted.name);
  const upholstery=materials.find(m=>m.name===leather.name);
  gltf.extensionsUsed ??= [];
  function texture(bytes,type){
    gltf.images ??= []; gltf.textures ??= []; gltf.samplers ??= [];
    const source=gltf.images.push({uri:`data:image/${type};base64,${bytes.toString('base64')}`})-1;
    const sampler=gltf.samplers.push({magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497})-1;
    return gltf.textures.push({source,sampler})-1;
  }
  function mapped(index,scale){
    if(!gltf.extensionsUsed.includes('KHR_texture_transform'))gltf.extensionsUsed.push('KHR_texture_transform');
    return {index,extensions:{KHR_texture_transform:{scale}}};
  }
  if(ground){
    const asset=suffix=>readFile(new URL(`../itlay/materials/brown_planks_04-${suffix}.jpg`,import.meta.url));
    ground.pbrMetallicRoughness.baseColorTexture=mapped(texture(await asset('Diffuse'),'jpeg'),[4,5]);
    ground.normalTexture={...mapped(texture(await asset('nor_gl'),'jpeg'),[4,5]),scale:.45};
  }
  if(paper){
    const pattern=png(192,192,(x,y)=>{
      const u=x/192, v=y/192;
      const wrap=n=>n-Math.round(n);
      const arcA=Math.abs(Math.hypot(wrap(u),wrap(v))-.447);
      const arcB=Math.abs(Math.hypot(wrap(u-.5),wrap(v-.5))-.447);
      const line=Math.max(0,1-Math.min(arcA,arcB)/.037);
      const weave=(hash(x,y,19)-.5)*13+(fbm(u,v,{period:8,oct:2,seed:68})-.5)*13;
      return [58+line*41+weave,62+line*23+weave,43+line*10+weave];
    });
    paper.pbrMetallicRoughness.baseColorTexture=mapped(texture(pattern,'png'),[27,10]);
  }
  if(upholstery){
    const grain=png(128,128,(x,y)=>{
      const value=226+31*(hash(x,y,11)-.5)+17*(fbm(x/128,y/128,{period:14,oct:2,seed:30})-.5);
      return [value,value,value];
    });
    upholstery.pbrMetallicRoughness.baseColorTexture=mapped(texture(grain,'png'),[2,2]);
  }
  if(!gltf.extensionsUsed.length)delete gltf.extensionsUsed;
}

bake(scene);
for(const {node:chair} of chairs){
  const holder=group('Chair bake',undefined);
  holder.add(chair);
  bake(holder);
  chair.removeFromParent();
}
await writeSet({
  dir:'barbershop', Name:'Barbershop', id:'barbershop', scene, lighting:'Night', finishGltf:textures,
  props:chairs,
  cameras:[
    ['Shop wide',[0,1.92,4.85],[0,1.38,-1.63],13],
    ['Chair detail',[-.95,1.40,-.04],[-1.95,.76,1.10],29],
    ['Clippers insert',[-3.06,1.49,1.15],[-3.51,.99,.60],44],
    ['Left stations',[.85,1.65,2.97],[-3.28,1.29,-.32],20],
    ['Right stations',[-.85,1.65,2.97],[3.28,1.29,-.32],20],
  ],
  lights:[
    ['Cool storefront fill',[0,2.15,4.04],'#dbe7f2',10],
    ...stations.flatMap((info,i)=>[
      [`Station ${i+1} task light`,stationPoint(info,0,2.24,1.68),'#ffe0b5',18],
      [`Station ${i+1} ceiling fill`,stationPoint(info,0,2.05,2.26),'#ffd19d',13],
    ]),
  ],
  spots:Object.fromEntries(stations.flatMap(info=>[
    [info.name+' customer',stationPoint(info,0,.59,2.13)],
    [info.name+' barber',stationPoint(info,0,0,2.91)],
  ])),
  extra:{textureCredits:['Brown Planks 04 by Poly Haven (CC0).']},
  notes:'Two styling stations on each opposing side wall. All four hydraulic chairs are independent props. Mirrors are static surfaces in the Studio export.',
});
