import {T, dataUri, readFile, sha, writeFile} from '../set-kit.mjs';
import {fbm, hash, png} from '../outdoor-kit.mjs';

const plaster = {repeat:1.25, normal:'rough_plaster_03-nor_gl.jpg', strength:.24};
const vinyl = {repeat:.62, pattern:'vinyl'};
const linen = {repeat:.25, pattern:'linen', strength:.32};
const wood = {repeat:.85, pattern:'oak'};
const surfaces = new Map([
  ['Warm white walls',plaster], ['Sea glass wainscot',plaster],
  ...[0,1,2].map(i=>['Vinyl tile '+i,vinyl]),
  ...['Pale linen','Sage blanket','Folded blanket edge','Muted teal privacy curtain'].map(name=>[name,linen]),
  ['Light oak laminate',wood],
]);

export function projectSurfaceUVs(root) {
  root.updateMatrixWorld(true);
  const point = new T.Vector3(), normal = new T.Vector3(), matrix = new T.Matrix3();
  root.traverse(object=>{
    if(!object.isMesh || !surfaces.has(object.material.name))return;
    const {repeat} = surfaces.get(object.material.name);
    const {position, normal:normals, uv} = object.geometry.attributes;
    matrix.getNormalMatrix(object.matrixWorld);
    for(let i=0;i<position.count;i++){
      point.fromBufferAttribute(position,i).applyMatrix4(object.matrixWorld);
      normal.fromBufferAttribute(normals,i).applyMatrix3(matrix);
      const x=Math.abs(normal.x), y=Math.abs(normal.y), z=Math.abs(normal.z);
      if(y>=x && y>=z)uv.setXY(i,point.x/repeat,-point.z/repeat);
      else if(x>z)uv.setXY(i,-point.z/repeat,point.y/repeat);
      else uv.setXY(i,point.x/repeat,point.y/repeat);
    }
  });
}

const texels=256;
const tau=2*Math.PI;
const grain = (x,y)=>Math.sin(x*tau/8)*Math.sin(y*tau/8);
const patterns = {
  vinyl(x,y,u,v){
    const fleck=hash(x,y,65);
    return 245+13*(fbm(u,v,{period:10,oct:3,seed:50})-.5)+(fleck<.08?-22:fleck>.94?9:0);
  },
  linen(x,y,u,v){
    return 245+grain(x,y)*9+8*(hash(x,y,17)-.5)+13*(fbm(u,v,{period:6,oct:2,seed:33})-.5);
  },
  oak(x,y,u,v){
    const wobble=fbm(u,v,{period:4,oct:3,seed:12});
    const band=Math.sin(tau*(v*31+wobble*.64));
    const pores=Math.sin(tau*(v*58+wobble*.73));
    return 230+band*11+pores*5+(wobble-.5)*36;
  },
};

export async function embedSurfaceTextures({project, manifest}) {
  const dir=new URL('../../public/environments/hospital/',import.meta.url);
  const plasterNormal=await readFile(new URL('../suburban/materials/'+plaster.normal,import.meta.url));
  const maps=new Map([[plaster.normal,['jpeg',plasterNormal]]]);
  for(const [name, sample] of Object.entries(patterns)){
    maps.set(name,['png',png(texels,texels,(x,y)=>{
      const value=sample(x,y,x/texels,y/texels);
      return [value,value,value];
    })]);
  }
  maps.set('linen normal',['png',png(32,32,(x,y)=>[
    128+(grain(x-1,y)-grain(x+1,y))*18,
    128+(grain(x,y+1)-grain(x,y-1))*18,253,
  ])]);

  for(const [assetId, filename] of [['hospital-model','Hospital.gltf'],['hospital-prop-0','HospitalBed.gltf']]){
    const path=new URL(filename,dir);
    const gltf=JSON.parse(await readFile(path,'utf8'));
    gltf.images ??= [];
    gltf.textures ??= [];
    gltf.samplers ??= [];
    const sampler=gltf.samplers.push({magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497})-1;
    const indexes=new Map();
    function texture(name){
      if(indexes.has(name))return indexes.get(name);
      const [type,data]=maps.get(name);
      const source=gltf.images.push({name,uri:`data:image/${type};base64,${data.toString('base64')}`})-1;
      const index=gltf.textures.push({source,sampler})-1;
      indexes.set(name,index);
      return index;
    }
    for(const material of gltf.materials ?? []){
      const surface=surfaces.get(material.name);
      if(!surface)continue;
      if(surface.pattern)material.pbrMetallicRoughness.baseColorTexture={index:texture(surface.pattern)};
      const normal=surface.normal ?? (surface===linen?'linen normal':undefined);
      if(normal)material.normalTexture={index:texture(normal),scale:surface.strength};
    }
    const json=JSON.stringify(gltf);
    await writeFile(path,json);
    project.assets[assetId].data=dataUri(json);
    if(assetId==='hospital-model'){
      manifest.sha256=sha(json);
      manifest.bytes=Buffer.byteLength(json);
    }
  }
  manifest.textureCredits=['Rough Plaster 03 normal map by Poly Haven (CC0), https://polyhaven.com/a/rough_plaster_03.','Procedural vinyl, fabric and oak laminate textures.'];
  await writeFile(new URL('Hospital.blockfilm',dir),JSON.stringify(project));
  await writeFile(new URL('manifest.json',dir),JSON.stringify(manifest,null,2)+'\n');
}
