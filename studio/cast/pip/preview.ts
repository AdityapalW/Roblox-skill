/// <reference types="vite/client" />
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import baseUrl from '../../../Assets/Cast/roblox_rmen_base.glb?url';
import hairUrl from '../../../Assets/Cast/roblox_girl_hair_and_boy_hair_yellow_and_blue.glb?url';

type Point = [number, number, number];
const look = {
  skin: '#cf996c',
  hoodie: '#285b83',
  ribbing: '#1e4466',
  denim: '#444750',
  boots: '#be883e',
  hair: '#17171a',
};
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

const pip = new T.Group();
pip.name = 'pip';
scene.add(pip);
const loader = new GLTFLoader();
const [{ scene: base }, { scene: suppliedHair }] = await Promise.all([
  loader.loadAsync(baseUrl),
  loader.loadAsync(hairUrl),
]);
base.name = 'supplied-r6-base';
base.scale.setScalar(2.2);
base.position.y = 1.376;
pip.add(base);
pip.updateMatrixWorld(true);
const joint = (name: string) => {
  const bone = base.getObjectByName(name);
  if (!(bone instanceof T.Bone)) throw new Error(`Base rig is missing ${name}`);
  return bone;
};
function group(name: string, at: Point, parent: T.Object3D = pip) {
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
function curve(points: Point[]) {
  return new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
}
function cord(parent: T.Object3D, points: Point[], radius: number, material: T.Material) {
  return mesh(parent, new T.TubeGeometry(curve(points), 24, radius, 8), material, [0, 0, 0]);
}

const torso = group('torso', [0, 2.071, 0]);
const head = group('head', [0, 3.105, 0]);
const skin = mat(look.skin);
const blue = mat(look.hoodie);
base.traverse(part => {
  if (!(part instanceof T.SkinnedMesh)) return;
  if (part.name === 'Object_18') {
    part.material = skin;
    return;
  }
  const indices = part.geometry.getAttribute('skinIndex');
  const vertex = part.geometry.getAttribute('position');
  const colors = new Float32Array(vertex.count * 3);
  for (let i = 0; i < vertex.count; i++) {
    const name = part.skeleton.bones[indices.getX(i)].name;
    const color = new T.Color(name.includes('Leg') ? look.denim : name.includes('Arm') ? look.skin : look.hoodie);
    color.toArray(colors, i * 3);
  }
  part.geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
  part.material = new T.MeshStandardMaterial({vertexColors: true, roughness: .95});
});
const navy = mat(look.ribbing);
const seam = mat('#36688d');
const zipper = mat('#97a8ad', 0.46);
box(torso, [1.14, 1.01, .68], [0, 0, 0], blue, .10);
box(torso, [1.10, .14, .67], [0, -.46, 0], navy, .05);
box(torso, [.49, .16, .47], [0, .48, -.015], navy, .06);
torso.scale.set(1.24, 1.39, 1.09);

// The hood is a continuous fabric panel tucked into the jacket at the sides.
const hood = group('lowered-hood', [0, 0, 0], torso);
function hoodPoint(across: number, down: number): Point {
  const edge = Math.abs(across);
  const top = .50 - .12 * edge * edge;
  const hem = .045 + .275 * edge ** 2.6;
  const billow = Math.sin(Math.PI * down) * (1 - edge * edge);
  const fold = .054 * Math.exp(-((down - .25) ** 2) / .019) * (1 - edge ** 2);
  return [across * (.425 - .055 * down), T.MathUtils.lerp(top, hem, down),
    -.345 - .104 * billow - fold + .016 * edge];
}
const hoodPanel = new T.PlaneGeometry(1, 1, 32, 20);
const hoodVertices = hoodPanel.getAttribute('position');
for (let i = 0; i < hoodVertices.count; i++) {
  hoodVertices.setXYZ(i, ...hoodPoint(hoodVertices.getX(i) * 2, .5 - hoodVertices.getY(i)));
}
hoodPanel.computeVertexNormals();
const hoodFabric = blue.clone();
hoodFabric.side = T.DoubleSide;
mesh(hood, hoodPanel, hoodFabric, [0,0,0]);
const foldStitch = Array.from({length: 9}, (_, i): Point => {
  const [x, y, z] = hoodPoint((i - 4) * .19, .89);
  return [x,y,z - .004];
});
cord(hood, foldStitch, .006, seam);

const zipTape = mat('#173a5a');
box(torso, [.044, .88, .014], [0,.005,.346], zipTape, .004);
box(torso, [.013, .88, .012], [0,.005,.354], zipper, .003);
box(torso, [.038, .072, .021], [0,.42,.369], zipper, .008).rotation.z = -.14;
for (const side of [-1, 1]) {
  cord(torso, [[side*.46,-.31,.331],[side*.39,-.19,.347],[side*.34,-.14,.347]], .013, navy);
  const arm = group(side < 0 ? 'right-sleeve' : 'left-sleeve', [side*1.032,2.75,0]);
  box(arm, [.745,1.06,.755], [0,-.515,0], blue, .04);
  box(arm, [.714,.14,.727], [0,-1.055,0], navy, .033);
  joint(side < 0 ? 'Right_Arm_03' : 'Left_Arm_02').attach(arm);
  const leg = group(side < 0 ? 'right-leg' : 'left-leg', [side*.349,1.376,0]);
  const map = new T.CanvasTexture(draw(256, 256, ctx => {
    ctx.fillStyle = look.denim;
    ctx.fillRect(0, 0, 256, 256);
    const wash = ctx.createRadialGradient(119, 110, 4, 119, 110, 129);
    wash.addColorStop(0, '#797b82');
    wash.addColorStop(.55, '#5a5c64');
    wash.addColorStop(1, look.denim);
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 3) {
      ctx.fillStyle = y % 2 ? '#ffffff0b' : '#00000011';
      ctx.fillRect(0, y, 256, 1);
    }
  }));
  map.colorSpace = T.SRGBColorSpace;
  box(leg, [.694,1.25,.734], [0,-.60,0], new T.MeshStandardMaterial({map, roughness: 1}), .054);
  cord(leg, [[side*.284,-.08,.367],[side*.304,-.55,.368],[side*.284,-1.17,.368]], .006, mat('#62636a'));
  box(leg, [.674,.25,.89], [0,-1.245,.09], mat(look.boots), .067);
  box(leg, [.683,.07,.908], [0,-1.34,.09], mat('#775131'), .028);
  box(leg, [.42,.05,.29], [0,-1.13,.29], mat('#a56e32'), .015);
  joint(side < 0 ? 'Right_Leg_05' : 'Left_Leg_04').attach(leg);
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
decal(torso, 'original-cream-and-blue-print', [0,.13,.350], [.815,.53], draw(500, 326, ctx => {
  // Original skyline and brush marks echo the reference's cream-on-blue graphic.
  ctx.fillStyle = '#649acb66';
  for (let n = 0; n < 73; n++) {
    const x = 50 + (n * 73 % 410), y = 65 + (n * 51 % 188);
    if (Math.abs(x + y * 1.24 - 433) < 130) ctx.fillRect(x, y, 5 + n % 19, 3 + n % 11);
  }
  ctx.fillStyle = '#eee6c9';
  const heights = [31, 64, 45, 88, 58, 105, 50, 74, 42, 60, 27];
  ctx.save();
  ctx.translate(95, 66);
  ctx.rotate(.14);
  heights.forEach((height, i) => {
    ctx.fillRect(i * 28, 110 - height, 15 + i % 4 * 3, height);
    if (i % 3 === 0) ctx.fillRect(i * 28 + 6, 103 - height, 4, 9);
  });
  ctx.restore();
  ctx.strokeStyle = '#eee6c9';
  ctx.lineCap = 'round';
  for (const [x,y,width] of [[77,188,14],[114,210,9],[171,232,5]]) {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.bezierCurveTo(215,y-21,294,y+69,424,y+16);
    ctx.stroke();
  }
}));

decal(head, 'flat-preview-face', [0,-.08,.416], [.61,.44], draw(460, 320, ctx => {
  ctx.strokeStyle = '#211612';
  ctx.fillStyle = '#211612';
  ctx.lineCap = 'round';
  ctx.lineWidth = 12;
  for (const x of [133,324]) {
    ctx.beginPath();
    ctx.moveTo(x-31,104);
    ctx.quadraticCurveTo(x,87,x+27,101);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x,139,13,24,0,0,Math.PI*2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(168,209);
  ctx.quadraticCurveTo(219,234,291,198);
  ctx.quadraticCurveTo(275,280,226,272);
  ctx.quadraticCurveTo(188,265,168,209);
  ctx.fill();
  ctx.fillStyle = '#fff1de';
  ctx.beginPath();
  ctx.moveTo(179,216);
  ctx.quadraticCurveTo(238,233,278,207);
  ctx.quadraticCurveTo(266,242,189,235);
  ctx.closePath();
  ctx.fill();
}));

// The source scene displays two hairstyles on mannequins. Fit only the boy mesh.
const boyHair = suppliedHair.getObjectByName('boy_hair_2');
if (!boyHair) throw new Error('Supplied hair asset is missing the boy hairstyle');
suppliedHair.updateMatrixWorld(true);
const hairBounds = new T.Box3().setFromObject(boyHair, true);
const hairCenter = hairBounds.getCenter(new T.Vector3());
const width = 1.04 / hairBounds.getSize(new T.Vector3()).x;
const heightScale = width * .71;
const hair = group('supplied-boy-hair', [0,0,0], head);
const sourcePlacement = new T.Group();
sourcePlacement.attach(boyHair);
hair.add(sourcePlacement);
sourcePlacement.position.set(-hairCenter.x * width, .54 - hairBounds.max.y * heightScale, -hairCenter.z * width);
sourcePlacement.scale.set(width, heightScale, width);
const blackHair = mat(look.hair, .61);
blackHair.side = T.DoubleSide;
boyHair.traverse(part => {
  if (part instanceof T.Mesh) part.material = blackHair;
});

pip.updateMatrixWorld(true);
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
