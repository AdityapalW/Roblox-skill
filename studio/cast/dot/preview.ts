/// <reference types="vite/client" />
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import baseUrl from '../../../Assets/Cast/roblox_women_base.glb?url';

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

const dot = new T.Group();
dot.name = 'dot';
scene.add(dot);
const { scene: base } = await new GLTFLoader().loadAsync(baseUrl);
base.name = 'supplied-women-base';
base.scale.setScalar(.23);
dot.add(base);
dot.updateMatrixWorld(true);
const joint = (name: string) => {
  const bone = base.getObjectByName(name);
  if (!(bone instanceof T.Bone)) throw new Error(`Base rig is missing ${name}`);
  return bone;
};
function group(name: string, at: Point, parent: T.Object3D = dot) {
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
const skin = mat('#eab48f');
const shirtColor = '#ded7ce';
const pantsColor = '#a89a83';
const shirt = mat(shirtColor);
const gold = mat('#ad813b', .45);
const taupe = mat('#b79779', .73);
const outsole = mat('#92715b');
const eyeRim = mat('#795839', .45);

function fabric(color: string, light: string, dark: string) {
  const map = new T.CanvasTexture(draw(128,128,ctx => {
    ctx.fillStyle = color;
    ctx.fillRect(0,0,128,128);
    for (let i = 0; i < 128; i += 4) {
      ctx.fillStyle = light;
      ctx.fillRect(i,0,1,128);
      ctx.fillStyle = dark;
      ctx.fillRect(0,i,128,1);
    }
  }));
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map, roughness: .97});
}
const knit = fabric(shirtColor, '#ffffff32', '#82736635');
const linen = fabric(pantsColor, '#e4d9c44f', '#75685355');
const seam = mat('#94846e');
base.traverse(part => {
  if (!(part instanceof T.SkinnedMesh)) return;
  part.material = part.name === 'Object_26' ? shirt : skin;
});

function piping(parent: T.Object3D, points: Point[], radius: number, material: T.Material) {
  const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
  return mesh(parent, new T.TubeGeometry(path, 36, radius, 8), material, [0,0,0]);
}

const torso = group('oatmeal-knit-top', [.001,2.084,.019]);
const head = group('head', [.001,3.105,.019]);
box(torso,[1.418,1.424,.729],[0,0,0],knit,.064);
box(torso,[1.39,.066,.713],[0,-.684,0],shirt,.026);
piping(torso,[[-.26,.69,.316],[-.17,.631,.364],[0,.61,.368],[.17,.631,.364],[.26,.69,.316]],.014,shirt);
piping(torso,[[-.238,.696,.34],[-.156,.341,.376],[0,.215,.379],[.149,.337,.376],[.225,.69,.34]],.008,gold);
mesh(torso,new T.SphereGeometry(.027,16,10),gold,[0,.195,.383]).scale.set(.71,1.18,.36);
box(torso,[1.365,.108,.703],[0,-.731,0],linen,.023);

for (const side of [-1,1]) {
  const arm = group('short-knit-sleeve',[side*1.035,2.76,.019]);
  box(arm,[.727,.446,.731],[0,-.208,0],knit,.055);
  box(arm,[.711,.055,.716],[0,-.408,0],shirt,.022);
  if (side > 0) {
    box(arm,[.705,.061,.702],[0,-1.147,0],gold,.017);
    mesh(arm,new T.CircleGeometry(.065,24),gold,[.075,-1.147,.365]);
    mesh(arm,new T.CircleGeometry(.050,24),shirt,[.075,-1.147,.370]);
  }
  joint(side < 0 ? 'RightArm_2_03' : 'LeftArm_02').attach(arm);

  const leg = group('linen-trouser-and-sandal',[side*.345,1.38,.019]);
  box(leg,[.718,1.203,.747],[0,-.594,0],linen,.022);
  box(leg,[.705,.047,.739],[0,-1.171,0],linen,.013);
  piping(leg,[[side*.22,-.12,.375],[side*.27,-.28,.376],[side*.317,-.36,.371]],.008,seam);
  box(leg,[.708,.046,.901],[0,-1.354,.103],outsole,.021);
  box(leg,[.679,.048,.865],[0,-1.312,.113],taupe,.022);
  box(leg,[.685,.088,.365],[0,-1.265,.277],skin,.038);
  box(leg,[.69,.113,.267],[0,-1.216,.224],taupe,.037);
  joint(side < 0 ? 'RightLeg_05' : 'LeftLeg_04').attach(leg);
}

decal(head,'gentle-preview-face',[0,-.054,.416],[.62,.48],draw(460,320,ctx => {
  ctx.strokeStyle = '#5b4137';
  ctx.fillStyle = '#3a2923';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  for (const [x,side] of [[122,-1],[338,1]]) {
    ctx.beginPath();
    ctx.moveTo(x-28,94);
    ctx.quadraticCurveTo(x,77,x+26,94);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x,127,10,17,0,0,Math.PI*2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(124, 78, 63, .56)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - side*12,153);
    ctx.quadraticCurveTo(x + side*4,164,x + side*22,156);
    ctx.moveTo(x + side*27,140);
    ctx.quadraticCurveTo(x + side*37,143,x + side*45,150);
    ctx.moveTo(x + side*28,151);
    ctx.quadraticCurveTo(x + side*33,156,x + side*39,160);
    ctx.stroke();
    ctx.strokeStyle='#5b4137';
    ctx.lineWidth=8;
  }
  ctx.strokeStyle = 'rgba(124, 78, 63, .53)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(162,187);
  ctx.quadraticCurveTo(148,198,147,213);
  ctx.moveTo(302,181);
  ctx.quadraticCurveTo(316,191,317,208);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(172,200);
  ctx.quadraticCurveTo(226,217,288,197);
  ctx.quadraticCurveTo(266,258,222,252);
  ctx.quadraticCurveTo(191,247,172,200);
  ctx.fill();
  ctx.fillStyle = '#fff0df';
  ctx.beginPath();
  ctx.moveTo(187,205);
  ctx.quadraticCurveTo(230,218,274,202);
  ctx.quadraticCurveTo(262,230,201,225);
  ctx.fill();
}));

// One fitted shell forms the bob, with a higher edge over the eyes and tucked ends at the jaw.
const hair = group('close-fitting-white-bob',[0,0,0],head);
const bob = new T.PlaneGeometry(1,1,88,28);
const positions = bob.getAttribute('position');
const shading = new Float32Array(positions.count * 3);
const shade = new T.Color('#d9d7d4');
const highlight = new T.Color('#f2f1ed');
for (let i=0; i<positions.count; i++) {
  const angle = (positions.getX(i)+.5) * Math.PI * 2;
  const down = .5 - positions.getY(i);
  const front = Math.cos(angle);
  const fringe = T.MathUtils.smoothstep(front,.51,.79);
  const hem = T.MathUtils.lerp(-.389 + .033*Math.cos(angle*2),.198 + .024*Math.sin(angle*9),fringe);
  const dome = Math.sin(Math.min(1,down/.39) * Math.PI/2);
  const tuck = 1 - (.045 + .04*(1-fringe))*T.MathUtils.smoothstep(down,.83,1);
  const ridges = .004*Math.cos(31*angle + down*2.4) + .003*Math.cos(15*angle - down*2);
  const rx = (.462 + ridges) * dome * tuck;
  const rz = (.462 + ridges) * dome * tuck;
  const squircle = (value: number) => Math.sign(value)*Math.abs(value)**.57;
  const y = T.MathUtils.lerp(.484,hem,down**1.57);
  positions.setXYZ(i,rx*squircle(Math.sin(angle)),y,rz*squircle(front)-.016);
  shade.clone().lerp(highlight,.67+.18*Math.cos(31*angle+down*2.4)+.12*Math.cos(angle*15)).toArray(shading,i*3);
}
bob.setAttribute('color',new T.BufferAttribute(shading,3));
bob.computeVertexNormals();
mesh(hair,bob,new T.MeshStandardMaterial({vertexColors:true,roughness:.83,side:T.DoubleSide}),[0,0,0]);

const glasses = group('round-glasses',[0,.012,.451],head);
for (const side of [-1,1]) {
  const rim = mesh(glasses,new T.TorusGeometry(.135,.014,10,44),eyeRim,[side*.157,0,0]);
  rim.scale.y=.91;
  const lens = mesh(glasses,new T.CircleGeometry(.128,44),new T.MeshBasicMaterial({
    color:'#fff7eb',transparent:true,opacity:.08,depthWrite:false,
  }),[side*.157,0,-.001]);
  lens.scale.y=.91;
  piping(glasses,[[side*.286,.029,-.01],[side*.361,.039,-.026],[side*.428,.036,-.134],[side*.427,.018,-.271]],.012,eyeRim);
}
piping(glasses,[[-.025,.021,0],[0,.042,.009],[.025,.021,0]],.011,eyeRim);

dot.updateMatrixWorld(true);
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
  {id: 'front', position: [.30,2.37,8], targetY: 1.87, height: 4.24},
  {id: 'back', position: [5.3,2.83,-7.4], targetY: 1.87, height: 4.24},
  {id: 'detail', position: [-3.8,3.50,8], targetY: 2.85, height: 2.26},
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
