import {T, readFile} from '../set-kit.mjs';
import {fbm, hash, png} from '../outdoor-kit.mjs';

const plasterBase = '../suburban/materials/rough_plaster_03';
const floorBase = '../suburban/materials/concrete_floor_01';
const masonry = {tile:.94, color:plasterBase+'-Diffuse.jpg', normal:plasterBase+'-nor_gl.jpg', strength:.43};
const plaster = {...masonry,tile:1.36,strength:.24};
const floor = {tile:2.1,color:floorBase+'-Diffuse.jpg',normal:floorBase+'-nor_gl.jpg',strength:.36};
const fabric = {tile:.28,color:'../beach/materials/canvas.jpg',normal:'../beach/materials/canvas-nor.jpg',strength:.47};
const steel = {tile:.56,color:'brushed steel',roughness:'steel roughness'};
const coatedSteel = {...steel,tile:.71,color:'paint wear'};
const surfaceByName = new Map([
  ...Array.from({length:6},(_,i)=>['painted masonry '+i,masonry]),
  ['recessed mortar',masonry], ['dark concrete',plaster], ['worn sealed floor',floor],
  ['painted lower wall',{...plaster,color:'paint wear'}],
  ...['cot canvas','washed gray blue blanket','blanket hem'].map(name=>[name,fabric]),
  ['brushed steel',steel], ['skirting and steel frame',coatedSteel], ['dark powder coated bars',coatedSteel],
  ['phone powder coat',{...coatedSteel,tile:.32}],
  ['receiver rubber',{tile:.23,color:'rubber finish'}],
]);

export function projectSurfaceUVs(...roots) {
  const point = new T.Vector3();
  const normal = new T.Vector3();
  const normalMatrix = new T.Matrix3();
  for(const root of roots){
    root.updateMatrixWorld(true);
    root.traverse(object=>{
      if(!object.isMesh)return;
      const surface = surfaceByName.get(object.material.name);
      if(!surface)return;
      const {position, normal:normals, uv} = object.geometry.attributes;
      const {tile} = surface;
      normalMatrix.getNormalMatrix(object.matrixWorld);
      for(let i=0;i<position.count;i++){
        point.fromBufferAttribute(position,i).applyMatrix4(object.matrixWorld);
        normal.fromBufferAttribute(normals,i).applyMatrix3(normalMatrix);
        const x=Math.abs(normal.x), y=Math.abs(normal.y), z=Math.abs(normal.z);
        if(y>=x && y>=z)uv.setXY(i,point.x/tile,-point.z/tile);
        else if(x>z)uv.setXY(i,-point.z/tile,point.y/tile);
        else uv.setXY(i,point.x/tile,point.y/tile);
      }
    });
  }
}

const size = 256;
const gray = value => [value,value,value];
const finishes = {
  'brushed steel':(x,y,u,v)=>gray(222+21*fbm(u,v,{period:6,oct:3,seed:35})+19*(hash(x,0,14)-.5)),
  'steel roughness':(x,y,u,v)=>[255,143+84*fbm(u,v,{period:8,oct:3,seed:16})+12*hash(x,0,21),255],
  'paint wear':(x,y,u,v)=>{
    const cloud = fbm(u,v,{period:5,oct:5,seed:19});
    const fleck = hash(x,y,51);
    return gray(221+31*cloud+(fleck<.014?16:0)-(fleck>.96?28:0));
  },
  'rubber finish':(x,y,u,v)=>gray(228+15*hash(x,y,33)+10*fbm(u,v,{period:7,oct:2,seed:47})),
};

const sourceCache = new Map();
function loadTexture(name) {
  if(!sourceCache.has(name)){
    const sampler = finishes[name];
    const resource = sampler
      ? Promise.resolve(['png',png(size,size,(x,y)=>sampler(x,y,x/size,y/size))])
      : readFile(new URL(name,import.meta.url)).then(data=>['jpeg',data]);
    sourceCache.set(name,resource);
  }
  return sourceCache.get(name);
}

export async function embedSurfaceTextures(gltf) {
  const materials = (gltf.materials ?? []).filter(material=>surfaceByName.has(material.name));
  if(!materials.length)return;
  gltf.images ??= [];
  gltf.textures ??= [];
  gltf.samplers ??= [];
  const sampler = gltf.samplers.push({magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497})-1;
  const indexes = new Map();
  async function texture(name){
    if(!indexes.has(name)){
      const [type,data] = await loadTexture(name);
      const source = gltf.images.push({name:name.split('/').at(-1),uri:`data:image/${type};base64,${data.toString('base64')}`})-1;
      indexes.set(name,gltf.textures.push({source,sampler})-1);
    }
    return indexes.get(name);
  }
  for(const material of materials){
    const {color,normal,roughness,strength} = surfaceByName.get(material.name);
    if(color)material.pbrMetallicRoughness.baseColorTexture={index:await texture(color)};
    if(normal)material.normalTexture={index:await texture(normal),scale:strength};
    if(roughness)material.pbrMetallicRoughness.metallicRoughnessTexture={index:await texture(roughness)};
  }
}
