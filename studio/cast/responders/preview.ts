/// <reference types="vite/client" />
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import baseUrl from '../../../Assets/Cast/roblox_rmen_base.glb?url';

type Point = [number, number, number];
const mat = (color: string, roughness = 0.85) => new T.MeshStandardMaterial({ color, roughness });
const scene = new T.Scene();
scene.background = new T.Color('#cdd3d3');
scene.add(new T.HemisphereLight('#fff5e5', '#8794a6', 2.15));
const key = new T.DirectionalLight('#fff0dc', 2.1);
key.position.set(-3, 6, 5);
scene.add(key);
const rim = new T.DirectionalLight('#c0ddff', 1.3);
rim.position.set(3, 5, -4);
scene.add(rim);

const fire = document.body.dataset.character === 'firefighter';
const actor = new T.Group();
actor.name = fire ? 'firefighter' : 'police-officer';
scene.add(actor);
const { scene: base } = await new GLTFLoader().loadAsync(baseUrl);
base.name = 'supplied-r6-base';
base.scale.setScalar(2.2);
base.position.y = 1.376;
actor.add(base);
actor.updateMatrixWorld(true);
const joint = (name: string) => {
  const bone = base.getObjectByName(name);
  if (!(bone instanceof T.Bone)) throw new Error(`Base rig is missing ${name}`);
  return bone;
};
function group(name: string, at: Point, parent: T.Object3D = actor) {
  const result = new T.Group();
  result.name = name;
  result.position.set(...at);
  parent.add(result);
  return result;
}
function mesh(parent: T.Object3D, geo: T.BufferGeometry, material: T.Material, at: Point) {
  const result = new T.Mesh(geo, material);
  result.position.set(...at);
  parent.add(result);
  return result;
}
function box(parent: T.Object3D, size: Point, at: Point, material: T.Material, radius = 0.04) {
  return mesh(parent, new RoundedBoxGeometry(...size, 3, radius), material, at);
}
function draw(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not create a texture canvas');
  paint(ctx);
  return canvas;
}
function decal(parent: T.Object3D, name: string, at: Point, size: [number, number], canvas: HTMLCanvasElement) {
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const result = mesh(parent, new T.PlaneGeometry(...size), new T.MeshBasicMaterial({
    map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
  }), at);
  result.name = name;
}
const skin = mat(fire ? '#dc9e73' : '#82513b');
const cloth = mat(fire ? '#a97538' : '#20222c');
const clothDark = mat(fire ? '#795027' : '#171a24');
const clothLight = mat(fire ? '#bf8e4f' : '#303543');
const thread = mat(fire ? '#d7a46b' : '#3e4454');
const black = mat('#171820', .66);
const rubber = mat('#101114', .87);
const leather = mat('#1b1b22', .49);
const steel = mat('#b8bdc1', .36);
const gold = mat('#b59b62', .44);
const lime = mat('#d9e82f', .46);
const silverTape = mat('#bbc6bc', .46);
const red = mat('#a82224', .55);

base.traverse(part => {
  if (!(part instanceof T.SkinnedMesh)) return;
  if (part.name === 'Object_18') {
    part.material = skin;
    return;
  }
  const indices = part.geometry.getAttribute('skinIndex');
  const colors = new Float32Array(indices.count * 3);
  for (let i = 0; i < indices.count; i++) {
    const bone = part.skeleton.bones[indices.getX(i)].name;
    const color = bone.includes('Arm') ? (fire ? cloth.color : skin.color) : cloth.color;
    color.toArray(colors, i * 3);
  }
  part.geometry.setAttribute('color', new T.BufferAttribute(colors,3));
  part.material = new T.MeshStandardMaterial({vertexColors:true,roughness:.94});
});

function ball(parent:T.Object3D, size:Point, at:Point, material:T.Material) {
  const part = mesh(parent,new T.SphereGeometry(1,36,18),material,at);
  part.scale.set(...size);
  return part;
}
function ring(parent:T.Object3D, radius:number, thickness:number, at:Point, material:T.Material) {
  return mesh(parent,new T.TorusGeometry(radius,thickness,8,48),material,at);
}
function pipe(parent:T.Object3D, points:Point[], radius:number, material:T.Material) {
  const curve = new T.CatmullRomCurve3(points.map(point => new T.Vector3(...point)));
  return mesh(parent,new T.TubeGeometry(curve,32,radius,8),material,[0,0,0]);
}
function panel(parent:T.Object3D, points:[number,number][], z:number, material:T.Material) {
  const shape = new T.Shape();
  points.forEach(([x,y],i) => i===0 ? shape.moveTo(x,y) : shape.lineTo(x,y));
  shape.closePath();
  return mesh(parent,new T.ShapeGeometry(shape),material,[0,0,z]);
}
function titleDecal(parent:T.Object3D,text:string, at:Point, size:[number,number], ink:string) {
  decal(parent,text,at,size,draw(512,112,ctx => {
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 78px system-ui';
    ctx.fillText(text,256,59,490);
  }));
}
function shield(parent:T.Object3D, at:Point, width:number, height:number, outer:T.Material, inner:T.Material) {
  const badge = group('shield',at,parent);
  const outline:[number,number][] = [[-.47,.42],[0,.52],[.47,.42],[.43,-.04],[.20,-.35],[0,-.52],[-.20,-.35],[-.43,-.04]];
  panel(badge,outline.map(([x,y])=>[x*width,y*height]),.002,outer);
  panel(badge,outline.map(([x,y])=>[x*width*.79,y*height*.80]),.004,inner);
  return badge;
}
function reflective(parent:T.Object3D, y:number, width:number, depth:number, height:number) {
  box(parent,[width,height,depth],[0,y,0],lime,.015);
  box(parent,[width+.003,height*.35,depth+.003],[0,y,0],silverTape,.009);
}
function pocket(parent:T.Object3D, x:number, y:number, width:number, height:number, z:number) {
  box(parent,[width,height,.046],[x,y,z],clothDark,.025);
  box(parent,[width*.93,height*.91,.048],[x,y+.004,z+.015],cloth,.023);
  box(parent,[width*1.01,.077,.055],[x,y+height*.43,z+.044],clothLight,.012);
  mesh(parent,new T.CircleGeometry(.014,12),fire ? rubber : black,[x,y+height*.42,z+.073]);
}

const torso = group(fire ? 'turnout-coat' : 'uniform-shirt',[0,2.071,0]);
const head = group('head',[0,3.105,0]);
box(torso,fire ? [1.49,1.45,.768] : [1.425,1.405,.711],[0,0,0],cloth,.043);
if (fire) {
  box(torso,[1.472,.28,.758],[0,-.667,0],cloth,.045);
  reflective(torso,-.719,1.483,.776,.105);
  box(torso,[.52,.165,.57],[0,.671,-.019],clothDark,.055);
  box(torso,[.565,.106,.599],[0,.636,-.004],clothLight,.048);
}
box(torso,[.104,fire ? 1.31 : 1.15,.023],[0,fire ? -.038 : .06,fire ? .391 : .363],clothDark,.006);
box(torso,[.030,1.11,.013],[0,.079,fire ? .410 : .379],clothLight,.004);
for (const y of [-.58,-.395,-.21,-.025,.16,.345,.53]) {
  if (fire) {
    const clip = ring(torso,.033,.005,[.037,y,.426],steel);
    clip.scale.set(1.28,.66,1);
    box(torso,[.026,.021,.014],[-.01,y,.424],black,.004);
  } else {
    mesh(torso,new T.CircleGeometry(.014,12),black,[0,y,.389]);
  }
}

for (const side of [-1,1]) {
  const x = side*.351;
  if (fire) {
    pocket(torso,x,-.42,.427,.285,.395);
    pocket(torso,x,.343,.302,.233,.395);
    box(torso,[.602,.105,.033],[side*.389,.047,.396],lime,.011);
    box(torso,[.605,.037,.035],[side*.389,.047,.400],silverTape,.006);
    pipe(torso,[[side*.604,-.639,.379],[side*.625,-.27,.390],[side*.628,.44,.390],[side*.535,.666,.377]],.009,thread);
  } else {
    pocket(torso,x,.174,.372,.232,.365);
    panel(torso,[[side*.056,.434],[side*.258,.656],[side*.105,.695],[side*.01,.593]],.373,clothLight);
    box(torso,[.365,.029,.196],[side*.511,.707,.019],clothLight,.01);
    mesh(torso,new T.CircleGeometry(.017,12),gold,[side*.351,.395,.382]);
  }

  const arm = group('sleeve',[side*1.032,2.75,0]);
  if (fire) {
    box(arm,[.733,1.10,.744],[0,-.503,0],cloth,.057);
    reflective(arm,-.351,.747,.751,.122);
    reflective(arm,-.934,.749,.753,.119);
    box(arm,[.703,.125,.706],[0,-1.071,0],clothDark,.034);
    box(arm,[.715,.261,.729],[0,-1.239,.009],black,.056);
    box(arm,[.587,.114,.029],[0,-1.227,.376],rubber,.020);
    for (const ridge of [-.155,0,.155]) {
      box(arm,[.076,.079,.015],[ridge,-1.292,.377],clothDark,.014);
    }
    box(arm,[.132,.173,.225],[-side*.323,-1.184,.224],black,.045);
  } else {
    box(arm,[.729,.490,.728],[0,-.221,0],cloth,.033);
    box(arm,[.719,.052,.717],[0,-.458,0],clothDark,.018);
    const patch = shield(arm,[side*.371,-.215,.002],.275,.285,gold,clothDark);
    patch.rotation.y = side*Math.PI/2;
    titleDecal(patch,'POLICE',[0,.024,.008],[.225,.055],'#e5ce91');
    const stitch = shield(arm,[0,-.251,.370],.197,.216,gold,clothDark);
    titleDecal(stitch,'POLICE',[0,.022,.008],[.160,.047],'#dfc989');
  }
  joint(side < 0 ? 'Right_Arm_03' : 'Left_Arm_02').attach(arm);

  const leg = group('trouser-and-boot',[side*.346,1.376,0]);
  box(leg,fire ? [.706,1.258,.725] : [.688,1.228,.698],[0,-.582,0],cloth,.024);
  pipe(leg,[[side*.263,-.11,.347],[side*.275,-.58,.355],[side*.274,-1.12,.352]],.0057,thread);
  if (fire) {
    box(leg,[.551,.368,.057],[0,-.594,.356],clothDark,.048);
    box(leg,[.473,.302,.067],[0,-.592,.379],mat('#594b3c'),.039);
    for (const y of [-.509,-.598,-.686]) {
      box(leg,[.392,.012,.006],[0,y,.414],thread,.003);
    }
    reflective(leg,-.917,.709,.737,.100);
    reflective(leg,-1.103,.709,.737,.105);
  } else {
    box(leg,[.019,1.090,.009],[0,-.63,.352],clothDark,.001);
    box(leg,[.021,1.05,.029],[side*.343,-.59,.028],clothDark,.003);
  }
  box(leg,[.680,.210,.902],[0,-1.258,.100],leather,.057);
  box(leg,[.695,.061,.923],[0,-1.346,.107],rubber,.017);
  for (let i=0;i<4;i++) {
    box(leg,[.194,.010,.021],[0,-1.149,.108+i*.043],fire ? rubber : clothLight,.005);
    box(leg,[.043,.023,.057],[side*.333,-1.343,-.196+i*.14],black,.004);
  }
  joint(side < 0 ? 'Right_Leg_05' : 'Left_Leg_04').attach(leg);
}
if (fire) {
  const radio = group('radio-and-speaker',[-.31,.434,.429],torso);
  box(radio,[.174,.225,.094],[0,0,0],black,.024);
  for (const y of [-.032,-.003,.026,.055]) box(radio,[.105,.009,.009],[0,y,.052],clothLight,.003);
  pipe(torso,[[-.327,.47,.465],[-.395,.583,.429],[-.506,.662,.370],[-.502,.663,.285]],.015,black);
  const lamp = group('turnout-flashlight',[.259,.379,.474],torso);
  box(lamp,[.110,.31,.098],[0,-.054,0],red,.022);
  ball(lamp,[.082,.080,.053],[0,.109,.017],black);
  mesh(lamp,new T.CircleGeometry(.056,22),steel,[0,.109,.064]);
  mesh(lamp,new T.CircleGeometry(.047,22),mat('#f0e9cf',.35),[0,.109,.066]);
  const back = group('rear-marking',[0,-.05,-.398],torso);
  back.rotation.y = Math.PI;
  box(back,[1.006,.146,.023],[0,.113,0],clothDark,.012);
  titleDecal(back,'FIRE',[0,.115,.015],[.744,.132],'#e3e35f');
  reflective(torso,-.184,1.473,.774,.073);
} else {
  const badge = shield(torso,[.342,.443,.414],.160,.186,steel,gold);
  mesh(badge,new T.CircleGeometry(.029,16),steel,[0,.014,.008]);
  box(torso,[.187,.046,.018],[-.321,.401,.392],steel,.005);
  const mic = group('shoulder-radio',[-.505,.526,.384],torso);
  box(mic,[.130,.163,.066],[0,0,0],black,.018);
  for (const y of [-.026,.001,.028]) box(mic,[.081,.008,.008],[0,y,.037],clothLight,.002);
  pipe(torso,[[-.49,.457,.421],[-.561,.343,.394],[-.578,.099,.391],[-.547,-.175,.381],[-.476,-.522,.375]],.011,black);

  const belt = group('duty-belt',[0,-.593,0],torso);
  box(belt,[1.478,.159,.774],[0,0,0],leather,.029);
  box(belt,[.207,.112,.035],[0,0,.395],steel,.012);
  box(belt,[.149,.066,.017],[0,0,.416],black,.008);
  for (const [x,z] of [[-.603,.31],[.573,.319],[-.513,-.327],[.487,-.348]]) {
    box(belt,[.218,.239,.187],[x,-.047,z],black,.024);
    box(belt,[.222,.073,.193],[x,.040,z+.003],leather,.018);
  }
  const baton = mesh(belt,new T.CylinderGeometry(.032,.028,.701,14),black,[.758,-.296,.193]);
  baton.rotation.z = .031;
  box(belt,[.112,.082,.106],[.738,-.119,.193],leather,.015);
}

if (fire) {
  const helmet = group('fire-helmet',[0,.264,-.006],head);
  ball(helmet,[.492,.290,.478],[0,.066,0],mat('#ae6b1e'));
  ball(helmet,[.498,.052,.567],[0,.010,.013],black);
  ball(helmet,[.501,.028,.577],[0,.026,.011],gold);
  box(helmet,[.795,.089,.682],[0,-.036,-.047],black,.031);
  const front = shield(helmet,[0,.175,.480],.292,.309,black,red);
  titleDecal(front,'FIRE',[0,.071,.011],[.215,.070],'#fff0db');
  mesh(front,new T.CircleGeometry(.037,18),gold,[0,-.021,.010]);
  box(helmet,[.155,.072,.071],[0,.055,.543],black,.021);
  mesh(helmet,new T.CircleGeometry(.026,18),steel,[0,.055,.582]);
  for (const side of [-1,1]) {
    box(helmet,[.092,.213,.226],[side*.427,-.095,-.109],clothDark,.029);
    box(helmet,[.074,.091,.145],[side*.441,-.057,.047],black,.018);
  }
  pipe(head,[[-.405,.189,-.033],[-.405,-.093,.003],[-.309,-.33,.188],[-.112,-.377,.343],[.113,-.372,.339],[.322,-.291,.174],[.410,.188,-.018]],.014,black);
  box(head,[.099,.037,.024],[-.087,-.376,.358],steel,.008);
} else {
  const cap = group('peaked-uniform-cap',[0,.294,0],head);
  ball(cap,[.480,.124,.443],[0,.111,-.041],clothDark);
  ball(cap,[.443,.071,.422],[0,.049,-.024],black);
  ball(cap,[.391,.039,.271],[0,.004,.267],leather).rotation.x = .115;
  for (const side of [-1,1]) {
    mesh(cap,new T.CircleGeometry(.021,14),gold,[side*.332,.051,.302]);
  }
  const emblem = shield(cap,[0,.105,.398],.098,.103,steel,clothLight);
  mesh(emblem,new T.CircleGeometry(.015,14),gold,[0,.013,.008]);
}

decal(head,'temporary-face',[0,-.069,.418],[.65,.48],draw(460,320,ctx => {
  ctx.strokeStyle = '#211915';
  ctx.fillStyle = '#211915';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  for (const [x,side] of [[132,-1],[326,1]]) {
    ctx.beginPath();
    ctx.moveTo(x+side*29,fire ? 96 : 105);
    ctx.quadraticCurveTo(x,fire ? 75 : 103,x-side*31,fire ? 96 : 118);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x,139,11,16,0,0,Math.PI*2);
    ctx.fill();
  }
  if (fire) {
    ctx.beginPath();
    ctx.moveTo(153,195);
    ctx.quadraticCurveTo(224,218,304,190);
    ctx.quadraticCurveTo(278,267,223,263);
    ctx.quadraticCurveTo(183,258,153,195);
    ctx.fill();
    ctx.fillStyle = '#fff0dc';
    ctx.beginPath();
    ctx.moveTo(169,203);
    ctx.quadraticCurveTo(228,216,290,197);
    ctx.quadraticCurveTo(266,232,188,228);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(170,215);
    ctx.quadraticCurveTo(227,196,288,215);
    ctx.stroke();
    ctx.strokeStyle = '#624031';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(211,233);
    ctx.quadraticCurveTo(228,236,245,231);
    ctx.stroke();
  }
}));

actor.updateMatrixWorld(true);
joint('Torso_00').attach(torso);
joint('Head_01').attach(head);

const floor = mesh(scene, new T.CircleGeometry(1.55, 64), mat('#aab4b6'), [0,.006,0]);
floor.rotation.x = -Math.PI / 2;
const shadow = draw(128, 128, ctx => {
  const gradient = ctx.createRadialGradient(64,64,8,64,64,64);
  gradient.addColorStop(0, '#22323c75');
  gradient.addColorStop(1, '#22323c00');
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,128,128);
});
const contact = mesh(scene, new T.PlaneGeometry(2.05,1.55), new T.MeshBasicMaterial({
  map: new T.CanvasTexture(shadow), transparent: true, depthWrite: false,
}), [0,.01,.08]);
contact.rotation.x = -Math.PI / 2;

const views: {id: string; position: Point; targetY: number; height: number}[] = [
  {id: 'front', position: [.30,2.37,8], targetY: 1.97, height: 4.47},
  {id: 'back', position: [5.3,2.83,-7.4], targetY: 1.97, height: 4.47},
  {id: 'detail', position: [-3.8,3.50,8], targetY: 2.88, height: 2.44},
];
for (const view of views) {
  const canvas = document.getElementById(view.id);
  if (!(canvas instanceof HTMLCanvasElement)) throw new Error(`Missing preview canvas: ${view.id}`);
  const aspect = canvas.width / canvas.height;
  const half = view.height / 2;
  const camera = new T.OrthographicCamera(-half*aspect, half*aspect, half, -half, .1, 30);
  camera.position.set(...view.position);
  camera.lookAt(0,view.targetY,0);
  const renderer = new T.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  renderer.setSize(canvas.width, canvas.height, false);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.render(scene, camera);
  canvas.dataset.ready = 'true';
}
