/// <reference types="vite/client" />
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import baseUrl from '../../../Assets/Cast/roblox_women_base.glb?url';
import hairUrl from '../../../Assets/Cast/blond_poney_tail_hair.glb?url';
import expressionGallery from '../expression/index.html?raw';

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

const jessica = new T.Group();
jessica.name = 'jessica';
scene.add(jessica);
const loader = new GLTFLoader();
const [{scene: base}, {scene: ponytail}] = await Promise.all([
  loader.loadAsync(baseUrl),
  loader.loadAsync(hairUrl),
]);
base.name = 'supplied-women-base';
base.scale.setScalar(.23);
jessica.add(base);
jessica.updateMatrixWorld(true);
const joint = (name: string) => {
  const bone = base.getObjectByName(name);
  if (!(bone instanceof T.Bone)) throw new Error(`Base rig is missing ${name}`);
  return bone;
};
function group(name: string, at: Point, parent: T.Object3D = jessica) {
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
function piping(parent: T.Object3D, points: Point[], radius: number, material: T.Material) {
  const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
  return mesh(parent, new T.TubeGeometry(path, 36, radius, 8), material, [0,0,0]);
}

const skin = mat('#bb805b');
const blue = mat('#194b91');
const cuff = mat('#153b71');
const blueSeam = mat('#3566a3');
const denim = mat('#202128');
const darkThread = mat('#393a40');
const cream = mat('#e8e4dd');
const belt = mat('#79777a',.66);
const metal = mat('#b9b7bc',.37);
const leather = mat('#202127',.51);
const tan = mat('#b47e3f',.78);
const sole = mat('#885839');
const gold = mat('#bc9856',.42);

base.traverse(part => {
  if (!(part instanceof T.SkinnedMesh)) return;
  part.material = part.name === 'Object_24' || part.name === 'Object_25' ? denim : skin;
});

const torso = group('cropped-jersey-and-belt',[.001,2.084,.019]);
const head = group('head',[.001,3.105,.019]);
const cut = new T.Shape();
cut.moveTo(-.695,-.20);
cut.lineTo(.695,-.20);
cut.lineTo(.707,.46);
cut.quadraticCurveTo(.44,.464,.225,.508);
cut.quadraticCurveTo(-.229,.548,-.328,.677);
cut.lineTo(-.705,.70);
cut.closePath();
const jersey = mesh(torso,new T.ExtrudeGeometry(cut,{
  depth:.678,bevelEnabled:true,bevelSize:.02,bevelThickness:.023,bevelSegments:3,steps:1,
}),blue,[0,0,-.339]);
jersey.name = 'off-shoulder-jersey';
box(torso,[1.396,.081,.73],[0,-.185,0],cuff,.018);
piping(torso,[[-.69,.696,.347],[-.33,.672,.351],[-.19,.567,.354],[.201,.508,.354],[.45,.474,.352],[.699,.46,.349]],.023,cuff);
piping(torso,[[-.205,.695,.355],[-.132,.587,.369],[.041,.492,.375],[.212,.579,.366],[.254,.697,.346]],.008,gold);
mesh(torso,new T.SphereGeometry(.027,14,8),gold,[.041,.488,.378]).scale.set(.67,1,.4);
decal(torso,'number-98',[0,.148,.366],[1.13,.52],draw(720,330,ctx => {
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.fillStyle='#f2eee5';
  ctx.font='900 300px "Arial Black", Arial, sans-serif';
  ctx.fillText('98',360,175,680);
  ctx.globalCompositeOperation='destination-out';
  for (let i=0;i<145;i++) {
    ctx.globalAlpha=.17+(i%4)*.10;
    ctx.fillRect(22+(i*137%675),34+(i*79%272),2+i%11,1+i%5);
  }
}));

box(torso,[1.391,.113,.735],[0,-.647,0],belt,.019);
box(torso,[.285,.145,.045],[0,-.65,.387],metal,.026);
box(torso,[.199,.071,.015],[0,-.65,.415],leather,.019);
box(torso,[.108,.016,.013],[.03,-.649,.429],metal,.005);
for (const x of [-.64,-.48,-.34,-.19,.20,.34,.48,.64]) {
  box(torso,[.029,.137,.025],[x,-.647,.377],denim,.006);
}
for (let i=0;i<11;i++) {
  const x = -.58+i*.113;
  if (Math.abs(x)>.17) {
    mesh(torso,new T.CircleGeometry(.012,10),metal,[x,-.64,.394]);
  }
}

for(const side of [-1,1]) {
  const sleeve = group('oversized-sleeve',[side*1.035,2.76,.019]);
  const drop = side>0 ? .215 : .017;
  const length = 1.305-drop;
  box(sleeve,[.778,length,.768],[0,-drop-length/2+.012,0],blue,.064);
  box(sleeve,[.742,.121,.745],[0,-1.279,0],cuff,.038);
  piping(sleeve,[[side*.315,-.67,.365],[side*.296,-.79,.379],[side*.315,-.95,.365],[side*.258,-1.14,.372]],.010,blueSeam);
  if (side>0) {
    const bag = group('studded-black-handbag',[.346,-1.212,.092],sleeve);
    bag.rotation.z=.095;
    piping(bag,[[.046,.028,0],[.153,-.111,.006],[.225,-.372,.028],[.213,-.513,.036]],.034,leather);
    piping(bag,[[.049,.026,-.019],[.036,-.175,-.026],[.022,-.379,-.012],[.03,-.525,.006]],.026,leather);
    box(bag,[.438,.444,.237],[.112,-.653,.030],leather,.068);
    box(bag,[.401,.117,.040],[.112,-.527,.151],denim,.018);
    box(bag,[.106,.068,.027],[.112,-.529,.180],metal,.009);
    for(const [x,y] of [[-.035,-.609],[.073,-.637],[.173,-.607],[.249,-.650],[.017,-.735],[.124,-.765],[.232,-.738]]) {
      mesh(bag,new T.SphereGeometry(.017,12,9),metal,[x,y,.15]);
    }
  }
  joint(side<0?'RightArm_2_03':'LeftArm_02').attach(sleeve);

  const leg=group('baggy-denim-and-tan-shoe',[side*.39,1.38,.019]);
  const wash = new T.CanvasTexture(draw(280,384,ctx=>{
    ctx.fillStyle='#202127';
    ctx.fillRect(0,0,280,384);
    const fade=ctx.createRadialGradient(134,142,19,134,152,201);
    fade.addColorStop(0,'#46464a');
    fade.addColorStop(1,'#202127');
    ctx.fillStyle=fade;
    ctx.fillRect(0,0,280,384);
    for(let i=0;i<384;i+=4){
      ctx.fillStyle='#92949c0d';
      ctx.fillRect(0,i,280,1);
    }
  }));
  wash.colorSpace=T.SRGBColorSpace;
  box(leg,[.779,1.231,.776],[0,-.59,0],new T.MeshStandardMaterial({map:wash,roughness:.96}),.05);
  box(leg,[.767,.113,.781],[0,-1.164,.003],denim,.039);
  piping(leg,[[side*.24,-.08,.38],[side*.29,-.19,.396],[side*.333,-.26,.369]],.008,darkThread);
  piping(leg,[[-.31,-.947,.383],[-.09,-1.03,.396],[.08,-1.034,.396],[.276,-1.081,.383]],.008,darkThread);
  if(side<0){
    const points:Point[]=[];
    for(let i=0;i<=10;i++){
      const angle=Math.PI*i/5+Math.PI/2;
      const r=i%2===0?.222:.103;
      points.push([Math.cos(angle)*r-.031,Math.sin(angle)*r-.687,.397]);
    }
    piping(leg,points,.012,darkThread);
  }
  box(leg,[.683,.185,.864],[0,-1.269,.102],tan,.055);
  box(leg,[.703,.071,.885],[0,-1.344,.107],sole,.021);
  box(leg,[.383,.041,.267],[0,-1.178,.187],tan,.014);
  joint(side<0?'RightLeg_05':'LeftLeg_04').attach(leg);
}

// Preset 22, B5 in the supplied expression sheet. Match the shared gallery crop.
const referenceUrl = expressionGallery.match(/data:image\/png;base64,[A-Za-z0-9+/=]+/)?.[0];
if (!referenceUrl) throw new Error('The cast expression sheet is missing from the gallery');
const reference = new Image();
reference.src = referenceUrl;
await reference.decode();
const faceSize = 240;
const cropSize = 172;
const cropX = 483 - cropSize / 2;
const cropY = 1090 - cropSize / 2;
const unimpressed = draw(faceSize,faceSize,ctx => {
  ctx.save();
  ctx.beginPath();
  ctx.arc(120,120,106,0,Math.PI*2);
  ctx.clip();
  ctx.drawImage(reference,cropX,cropY,cropSize,cropSize,0,0,faceSize,faceSize);
  ctx.restore();

  const pixels = ctx.getImageData(0,0,faceSize,faceSize);
  const data = pixels.data;
  for (let i=0;i<data.length;i+=4) {
    const ink=1-Math.min(data[i],data[i+1],data[i+2])/255;
    data[i+3]*=ink;
    data.fill(22,i,i+3);
  }
  ctx.putImageData(pixels,0,0);
});
decal(head,'22-unimpressed',[0,-.057,.416],[.715,.674],unimpressed);

// The ponytail is made of locks with open space between them. A fitted root layer
// covers the temples and nape without changing how far the locks sit from the head.
const roots = new T.PlaneGeometry(1,1,96,28);
const rootVertices = roots.getAttribute('position');
const rootColors = new Float32Array(rootVertices.count * 3);
const shadowBlonde = new T.Color('#a48a4e');
const lightBlonde = new T.Color('#cdb674');
const strand = new T.Color();
const roundSquare = (value: number) => Math.sign(value) * Math.abs(value) ** .59;
for (let i=0;i<rootVertices.count;i++) {
  const turn = rootVertices.getX(i) + .5;
  const angle = turn * Math.PI * 2;
  const down = .5 - rootVertices.getY(i);
  const front = Math.cos(angle);
  const hairline = T.MathUtils.smoothstep(front,.48,.96);
  const hem = T.MathUtils.lerp(-.403,.292,hairline) + .006 * Math.sin(angle * 13);
  const crown = Math.sin(Math.min(1,down/.37)*Math.PI/2);
  const ribs = .003 * Math.cos(angle * 36 + down * 2.9);
  const radius = (.443 + ribs) * crown;
  rootVertices.setXYZ(i,radius*roundSquare(Math.sin(angle)),
    T.MathUtils.lerp(.467,hem,down**1.54),radius*roundSquare(front)-.002);
  const light = .48 + .18 * Math.cos(angle * 36 + down * 2.9) + .10 * Math.cos(angle * 13);
  strand.copy(shadowBlonde).lerp(lightBlonde,light).toArray(rootColors,i*3);
}
roots.setAttribute('color',new T.BufferAttribute(rootColors,3));
roots.computeVertexNormals();
mesh(head,roots,new T.MeshStandardMaterial({
  vertexColors:true,roughness:.79,side:T.DoubleSide,
}),[0,0,0]).name = 'blonde-temple-and-nape-coverage';

// Keep the supplied blonde texture. The source is upright with the tail toward -Z.
ponytail.name = 'supplied-blonde-ponytail';
ponytail.scale.set(.148,.137,.18);
ponytail.position.set(0,-1.091,.348);
head.add(ponytail);

jessica.updateMatrixWorld(true);
joint('Torso_01').attach(torso);
joint('Head_06').attach(head);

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
  {id: 'front', position: [.30,2.37,8], targetY: 1.87, height: 4.46},
  {id: 'back', position: [5.3,2.83,-7.4], targetY: 1.87, height: 4.46},
  {id: 'detail', position: [-2.7,3.17,8], targetY: 2.72, height: 2.40},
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
