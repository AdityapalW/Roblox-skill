import { LoadingManager, PropertyBinding, Box3, Vector3, Group, Texture, type Material, type Object3D, type BufferGeometry } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { Project } from './project';

export const readData = (file:Blob)=>new Promise<string>((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(String(reader.result));
  reader.onerror=()=>reject(new Error('The asset could not be read.'));
  reader.readAsDataURL(file);
});
function checkModel(buffer:ArrayBuffer){
  const view=new DataView(buffer);
  const bin=buffer.byteLength>=20&&view.getUint32(0,true)===0x46546c67;
  const length=bin?view.getUint32(12,true):buffer.byteLength;
  if(bin&&(length>buffer.byteLength-20||view.getUint32(16,true)!==0x4e4f534a))throw new Error('Invalid GLB header.');
  const json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,bin?20:0,length)));
  if(String(json.asset?.version)!=='2.0')throw new Error('Import a glTF 2.0 model.');
  for(const item of [...(json.images||[]),...(json.buffers||[])])
    if(item.uri&&!/^data:(image\/(png|jpeg|webp)|application\/(octet-stream|gltf-buffer));base64,/i.test(item.uri))
      throw new Error('The model has external resources. Re-export it as a self-contained GLB.');
  if(json.extensionsRequired?.some((x:string)=>/draco|basisu|meshopt/i.test(x)))throw new Error('Export an uncompressed GLB to import this model.');
  return bin?buffer:JSON.stringify(json);
}
type Loaded={scene:Object3D; animations:Awaited<ReturnType<GLTFLoader['parseAsync']>>['animations'];dispose:()=>void};
type Entry={task:Promise<Loaded>;users:number};
const models=new Map<string,Entry>();
async function fetchModel(asset:Project['assets'][string]):Promise<Loaded>{
  const buffer=await (await fetch(asset.data)).arrayBuffer();
  const payload=checkModel(buffer);
  const manager=new LoadingManager();
  manager.setURLModifier(url=>{
    if(/^(data:|blob:)/i.test(url))return url;
    throw new Error('External model URLs are unavailable.');
  });
  const result=await new GLTFLoader(manager).parseAsync(payload,'');
  const geometries=new Set<BufferGeometry>(),materials=new Set<Material>(),textures=new Set<Texture>();
  result.scene.traverse(obj=>{
    if('geometry' in obj)geometries.add(obj.geometry as BufferGeometry);
    if('material' in obj){
      for(const material of [obj.material].flat() as Material[]){
        materials.add(material);
        for(const value of Object.values(material))if(value instanceof Texture)textures.add(value);
      }
    }
    if('isMesh' in obj){obj.castShadow=obj.userData.castShadow!==false;obj.receiveShadow=true;}
  });
  const images=new Set([...textures].map(t=>t.source.data));
  const dispose=()=>{
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());
    for(const image of images)if(typeof ImageBitmap!=='undefined'&&image instanceof ImageBitmap)image.close();
  };
  if([...images].some(image=>image&&(image.width>4096||image.height>4096))){
    dispose();throw new Error('An embedded texture exceeds 4096 pixels. Resize it and re-export the model.');
  }
  let root:Group;
  try{root=normalize(result.scene);}catch(error){dispose();throw error;}
  return {scene:root,animations:result.animations,dispose};
}
function normalize(scene:Object3D,height?:number){
  const bounds=new Box3().setFromObject(scene),size=bounds.getSize(new Vector3()),center=bounds.getCenter(new Vector3());
  const division=height===undefined?Math.max(size.x,size.y,size.z):size.y;
  if(!Number.isFinite(division)||division<.00001)throw new Error('This GLB contains no visible mesh.');
  const norm=(height??2)/division;
  const root=new Group();
  root.position.set(-center.x*norm,-bounds.min.y*norm,-center.z*norm);
  root.scale.setScalar(norm);root.add(scene);return root;
}
function instance(model:Loaded,height?:number,part?:string){
  const scene=clone(model.scene);
  if(!part&&height===undefined)return {scene,animations:model.animations};
  if(!part)return {scene:normalize(scene,height),animations:model.animations};
  scene.updateMatrixWorld(true);
  const node=scene.getObjectByName(PropertyBinding.sanitizeNodeName(part));
  if(!node)throw new Error('This hairstyle could not be found in the GLB.');
  const world=node.matrixWorld.clone();
  node.removeFromParent();
  world.decompose(node.position,node.quaternion,node.scale);
  return {scene:normalize(node,height),animations:[]};
}
export function acquireModel(asset:Project['assets'][string],height?:number,part?:string){
  let entry=models.get(asset.data);
  if(!entry){entry={task:fetchModel(asset),users:0};models.set(asset.data,entry);}
  entry.users++;
  const current=entry;
  let released=false;
  return {
    result:current.task.then(model=>instance(model,height,part)),
    release(){
      if(released)return;
      released=true;current.users--;
      void current.task.then(model=>{
        if(!current.users&&models.get(asset.data)===current){models.delete(asset.data);model.dispose();}
      },()=>{if(!current.users&&models.get(asset.data)===current)models.delete(asset.data);});
    },
  };
}
