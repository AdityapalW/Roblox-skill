/// <reference types="vite/client" />
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import baseUrl from '../../../Assets/Cast/roblox_rmen_base.glb?url';
import hairUrl from '../../../Assets/Cast/hair_rex.glb?url';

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

const rex = new T.Group();
rex.name = 'rex';
scene.add(rex);
const loader = new GLTFLoader();
const [{ scene: base }, { scene: suppliedHair }] = await Promise.all([
  loader.loadAsync(baseUrl),
  loader.loadAsync(hairUrl),
]);
base.name = 'supplied-r6-base';
base.scale.setScalar(2.2);
base.position.y = 1.376;
rex.add(base);
rex.updateMatrixWorld(true);
const joint = (name: string) => {
  const bone = base.getObjectByName(name);
  if (!(bone instanceof T.Bone)) throw new Error(`Base rig is missing ${name}`);
  return bone;
};
function group(name: string, at: Point, parent: T.Object3D = rex) {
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
const skin = mat('#ebbb90');
const wool = mat('#191a20', .89);
const lapel = mat('#242630', .64);
const trousers = mat('#17181d', .91);
const shirt = mat('#e8e8ec');
const trim = mat('#30313b');
const tie = mat('#15161b', .54);
const leather = mat('#12131a', .34);
const soles = mat('#161619');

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
    const color = bone.includes('Leg') ? trousers.color : bone.includes('Arm') ? skin.color : wool.color;
    color.toArray(colors, i * 3);
  }
  part.geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
  part.material = new T.MeshStandardMaterial({vertexColors: true, roughness: .9});
});

const torso = group('single-breasted-suit', [0,2.06,0]);
const head = group('head', [0,3.105,0]);
box(torso, [1.424,1.415,.71], [0,0,0], wool, .04);
box(torso, [1.345,.20,.699], [0,-.705,0], wool, .045);
box(torso, [.48,.119,.45], [0,.693,-.012], shirt, .025);

function panel(name: string, material: T.Material, points: [number, number][], z: number) {
  const shape = new T.Shape();
  points.forEach(([x,y], i) => i === 0 ? shape.moveTo(x,y) : shape.lineTo(x,y));
  shape.closePath();
  const part = mesh(torso, new T.ShapeGeometry(shape), material, [0,0,z]);
  part.name = name;
}
panel('shirt-front', shirt, [[-.257,.679],[.257,.679],[.163,.421],[.018,.135],[-.137,.419]], .357);
panel('tie', tie, [[-.047,.554],[.049,.554],[.077,.254],[.006,.155],[-.065,.264]], .363);
panel('tie-knot', lapel, [[-.063,.604],[.061,.604],[.039,.545],[-.038,.545]], .365);
for (const side of [-1, 1]) {
  panel('shirt-collar', shirt, [[side*.017,.628],[side*.197,.695],[side*.165,.522]], .366);
  panel('notched-lapel', lapel, [[side*.232,.68],[side*.4,.606],[side*.303,.499],
    [side*.36,.475],[side*.154,.227],[side*.012,.077],[side*.183,.443]], .369);
  box(torso, [.278,.058,.024], [side*.455,-.343,.359], trim, .011).rotation.z = side*.025;

  const sleeve = group('suit-sleeve', [side*1.032,2.75,0]);
  box(sleeve, [.724,1.155,.728], [0,-.56,0], wool, .026);
  box(sleeve, [.698,.085,.687], [0,-1.155,0], shirt, .013);
  for (let i = 0; i < 3; i++) {
    mesh(sleeve, new T.CircleGeometry(.018, 12), lapel, [side*.27,-1.02+i*.057,.368]);
  }
  joint(side < 0 ? 'Right_Arm_03' : 'Left_Arm_02').attach(sleeve);

  const leg = group('trouser-and-dress-shoe', [side*.345,1.376,0]);
  box(leg, [.688,1.228,.696], [0,-.582,0], trousers, .02);
  const crease = box(leg, [.013,1.01,.004], [0,-.634,.35], trim, .001);
  crease.name = 'pressed-crease';
  box(leg, [.68,.213,.90], [0,-1.256,.103], leather, .069);
  box(leg, [.695,.057,.916], [0,-1.347,.103], soles, .019);
  for (let i = 0; i < 3; i++) {
    box(leg, [.19,.011,.014], [0,-1.145,.18 + i*.042], trim, .004);
  }
  joint(side < 0 ? 'Right_Leg_05' : 'Left_Leg_04').attach(leg);
}
panel('pocket-square', shirt, [[.384,.252],[.488,.271],[.557,.246],[.386,.232]], .364);
box(torso, [.21,.033,.02], [.477,.233,.366], trim, .007).rotation.z = .036;
box(torso, [.009,.736,.004], [.019,-.397,.357], trim, .001);
for (const y of [-.16,-.405]) {
  mesh(torso, new T.CircleGeometry(.032, 18), lapel, [.045,y,.367]);
  mesh(torso, new T.CircleGeometry(.013, 12), wool, [.045,y,.368]);
}
box(torso, [.009,.23,.004], [0,-.618,-.354], trim, .001);

decal(head, 'confident-preview-face', [0,-.068,.416], [.62,.46], draw(460, 320, ctx => {
  ctx.strokeStyle = '#28201b';
  ctx.fillStyle = '#28201b';
  ctx.lineCap = 'round';
  ctx.lineWidth = 11;
  for (const [x,y,rise] of [[140,103,13],[314,98,29]]) {
    ctx.beginPath();
    ctx.moveTo(x-39,y+7);
    ctx.quadraticCurveTo(x,y-rise,x+37,y);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x+3,y+38,12,19,0,0,Math.PI*2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(176,213);
  ctx.quadraticCurveTo(237,225,304,191);
  ctx.quadraticCurveTo(279,254,222,248);
  ctx.quadraticCurveTo(193,243,176,213);
  ctx.fill();
  ctx.fillStyle = '#fff1df';
  ctx.beginPath();
  ctx.moveTo(188,216);
  ctx.quadraticCurveTo(245,224,293,199);
  ctx.quadraticCurveTo(267,236,204,230);
  ctx.fill();
}));

// Keep the source silhouette and normalize its imported dimensions to Rex’s head.
suppliedHair.updateMatrixWorld(true);
const bounds = new T.Box3().setFromObject(suppliedHair, true);
if (bounds.isEmpty()) throw new Error('Rex hair has no mesh geometry');
const center = bounds.getCenter(new T.Vector3());
const size = bounds.getSize(new T.Vector3());
const fit = [.889 / size.x, .55 / size.y, .96 / size.z] as const;
const hair = group('slicked-back-blonde-hair', [0,0,0], head);
hair.add(suppliedHair);
suppliedHair.scale.set(...fit);
suppliedHair.position.set(-center.x * fit[0], .552 - bounds.max.y * fit[1], -center.z * fit[2] - .019);
const blonde = mat('#b9863c', .62);
blonde.side = T.DoubleSide;
suppliedHair.traverse(part => {
  if (part instanceof T.Mesh) part.material = blonde;
});

rex.updateMatrixWorld(true);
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
  {id: 'front', position: [.30,2.37,8], targetY: 1.87, height: 4.24},
  {id: 'back', position: [5.3,2.83,-7.4], targetY: 1.87, height: 4.24},
  {id: 'detail', position: [-3.8,3.50,8], targetY: 2.83, height: 2.23},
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
