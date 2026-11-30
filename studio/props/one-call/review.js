import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { assets } from './models.js';

const exporter = new GLTFExporter();
const loader = new GLTFLoader();
const sheet = document.querySelector('#sheet');

function render(models) {
  const renderer = new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(252,190);
  renderer.setClearColor('#405668');
  const scene = new T.Scene();
  const key = new T.DirectionalLight('#fff0db',2.35);
  key.position.set(4,7,5);
  scene.add(new T.HemisphereLight('#eef6ff','#c0a69a',1.55),key);
  sheet.replaceChildren();
  for(const {id,label,root} of models) {
    const card=document.createElement('article');
    const title=document.createElement('h2');
    title.textContent=label;
    const views=document.createElement('div');
    views.className='views';
    card.append(title,views);
    sheet.append(card);
    scene.add(root);
    const drawer=root.getObjectByName('drawer');
    const closed=drawer?.position.z;
    for(const [angle,direction,up] of [
      ['Front',[0,0,1],[0,1,0]],['¾',[1,.65,1.3],[0,1,0]],['Top',[0,1,0],[0,0,-1]],
    ]) {
      if(drawer) drawer.position.z=closed+(angle==='Front'?0:.33);
      const bounds=new T.Box3().setFromObject(root), center=bounds.getCenter(new T.Vector3());
      const size=bounds.getSize(new T.Vector3());
      const distance=Math.max(size.length(),1)*2;
      const camera=new T.OrthographicCamera(-1,1,1,-1,.001,distance*3);
      camera.up.set(...up);
      camera.position.copy(center).addScaledVector(new T.Vector3(...direction).normalize(),distance);
      camera.lookAt(center);camera.updateMatrixWorld();
      const projected=new T.Box2();
      for(const x of [bounds.min.x,bounds.max.x]) for(const y of [bounds.min.y,bounds.max.y]) for(const z of [bounds.min.z,bounds.max.z]){
        const point=new T.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse);
        projected.expandByPoint(new T.Vector2(point.x,point.y));
      }
      const ratio=252/190;
      const half=Math.max(projected.max.y,-projected.min.y,projected.max.x/ratio,-projected.min.x/ratio)*1.15;
      camera.left=-half*ratio;camera.right=half*ratio;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();
      renderer.render(scene,camera);
      const figure=document.createElement('figure'), still=document.createElement('img'), caption=document.createElement('figcaption');
      still.alt=`${label}, ${angle}`;
      still.width=252;still.height=190;
      still.src=renderer.domElement.toDataURL('image/png');
      caption.textContent=angle;
      figure.append(still,caption);views.append(figure);
    }
    if(drawer) drawer.position.z=closed;
    scene.remove(root);
    card.dataset.asset=id;
  }
  renderer.dispose();
  renderer.forceContextLoss();
  document.body.dataset.ready='true';
}

function toData(buffer) {
  const bytes=new Uint8Array(buffer);
  let binary='';
  for(let i=0;i<bytes.length;i+=8192) binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return 'data:model/gltf-binary;base64,'+btoa(binary);
}
window.oneCall={
  assets: assets.map(({id,label,tags,nodes,notes})=>({id,label,tags,nodes,notes})),
  async export(id){
    const {root}=assets.find(asset=>asset.id===id);
    const scene=new T.Scene();
    scene.add(root);
    try {
      const buffer=await exporter.parseAsync(scene,{binary:true,maxTextureSize:512});
      const reloaded=await loader.parseAsync(buffer,'');
      const model=reloaded.scene.getObjectByName(id);
      reloaded.scene.traverse(o=>{for(const m of [o.material].flat().filter(Boolean))for(const value of Object.values(m))if(value?.isTexture&&value.image&&(value.image.width>2048||value.image.height>2048))throw Error('Oversize texture: '+id);});
      if(!model || new T.Box3().setFromObject(model).isEmpty()) throw new Error(`Empty export: ${id}`);
      return {data:toData(buffer),height:new T.Box3().setFromObject(model).getSize(new T.Vector3()).y};
    } finally { scene.remove(root); }
  },
  
  async checkExports(entries) {
    const models=[];
    for (const {id,label,data} of entries){
      const gltf=await loader.loadAsync(data);
      const root=gltf.scene.getObjectByName(id);
      if(!root) throw new Error(`Missing root: ${id}`);
      models.push({id,label,root});
    }
    render(models);
    await Promise.all([...sheet.querySelectorAll('img')].map(image=>image.decode()));
  }
};
if(!new URLSearchParams(location.search).has('export')) render(assets);
