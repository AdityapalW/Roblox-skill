import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {outfits} from './models.js';
const exporter=new GLTFExporter(),loader=new GLTFLoader();
window.wardrobe={entries:outfits.map(({root,...meta})=>meta),async export(id){
 const entry=outfits.find(o=>o.id===id),root=entry.root;root.position.set(0,0,0);root.updateMatrixWorld(true);
 const buffer=await exporter.parseAsync(root,{binary:true,onlyVisible:false,maxTextureSize:512});const loaded=await loader.parseAsync(buffer,'');
 const bones=[];loaded.scene.traverse(o=>{if(o.isBone)bones.push({name:o.name,clothes:o.children.filter(c=>!c.isBone).map(c=>c.name)});});
 const mesh=[];loaded.scene.traverse(o=>{if(o.isSkinnedMesh)mesh.push(o);});if(!mesh.length||mesh[0].material.color.getHexString()!=='d8a47f')throw Error('Head skin or rig missing on '+id);
 const slots=bones.filter(b=>/^(Torso|Left_?Arm|Right_?Arm|Left_?Leg|Right_?Leg)/.test(b.name)&&!/_end/.test(b.name));if(slots.filter(b=>b.clothes.length).length!==5)throw Error('Five clothed bones required on '+id);
 if(bones.filter(b=>/^Head/.test(b.name)).some(b=>b.clothes.length))throw Error('Outfit donors must not carry head accessories');
 let raw='';const bytes=new Uint8Array(buffer);for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));return {data:btoa(raw),bones};
},async review(){
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(260,340);renderer.toneMapping=T.ACESFilmicToneMapping;
 for(const {id,label,root} of outfits){const scene=new T.Scene();scene.background=new T.Color('#c0cbd0');scene.add(root,new T.HemisphereLight('#fff4e3','#8d9daf',2.1));const key=new T.DirectionalLight('#fff0d6',2.4);key.position.set(-3,6,6);scene.add(key);
 const article=document.createElement('article'),h=document.createElement('h2');h.textContent=label;article.append(h);for(const [name,x,z] of [['Front',.4,9],['Back',-.4,-9]]){const camera=new T.OrthographicCamera(-1.65,1.65,2.16,-2.16,.1,30);camera.position.set(x,2.3,z);camera.lookAt(0,1.87,0);renderer.render(scene,camera);const img=new Image();img.src=renderer.domElement.toDataURL();img.alt=id+' '+name;article.append(img);}document.querySelector('#sheet').append(article);scene.remove(root);}
 renderer.dispose();renderer.forceContextLoss();await Promise.all([...document.images].map(i=>i.decode()));
}};
