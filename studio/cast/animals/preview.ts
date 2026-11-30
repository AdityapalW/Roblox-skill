import * as T from 'three';
import { buildPet, pets } from './pets';

const container=document.querySelector('#pets');
if(!container) throw new Error('Missing pet lineup');
const width=592;
const height=402;
const renderer=new T.WebGLRenderer({antialias:true});
renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.setSize(width,height,false);
const camera=new T.OrthographicCamera(-2.05,2.05,2.05*height/width,-2.05*height/width,.1,28);

const shadowCanvas=document.createElement('canvas');
shadowCanvas.width=shadowCanvas.height=128;
const shadowCtx=shadowCanvas.getContext('2d');
if(!shadowCtx) throw new Error('Missing ground shadow canvas');
const falloff=shadowCtx.createRadialGradient(64,64,12,64,64,64);
falloff.addColorStop(0,'#36434e65');
falloff.addColorStop(1,'#36434e00');
shadowCtx.fillStyle=falloff;
shadowCtx.fillRect(0,0,128,128);
const shadow=new T.CanvasTexture(shadowCanvas);

const cards=pets.map(look=>{
  const scene=new T.Scene();
  scene.background=new T.Color('#cdd3d3');
  scene.add(new T.HemisphereLight('#fff4e8','#9ea9bb',2.22));
  const key=new T.DirectionalLight('#fff2df',2.03);
  key.position.set(-4,5.8,6);
  const rim=new T.DirectionalLight('#dce7ff',1.50);
  rim.position.set(1.7,4,-4);
  scene.add(key,rim);
  const {root,headPoint}=buildPet(look);
  scene.add(root);
  const ground=new T.Mesh(new T.PlaneGeometry(2.19,3.62),new T.MeshBasicMaterial({
    map:shadow,transparent:true,depthWrite:false,
  }));
  ground.rotation.x=-Math.PI/2;
  ground.position.y=.007;
  scene.add(ground);
  const card=document.createElement('figure');
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  canvas.setAttribute('aria-label',look.name+', '+look.label);
  const caption=document.createElement('figcaption');
  const name=document.createElement('strong');
  name.textContent=look.name;
  const species=document.createElement('small');
  species.textContent=look.label;
  caption.append(name,species);
  card.append(canvas,caption);
  container.append(card);
  const ctx=canvas.getContext('2d');
  if(!ctx) throw new Error('Missing pet preview canvas');
  return {scene,headPoint,canvas,ctx};
});
const buttons=[...document.querySelectorAll<HTMLButtonElement>('[data-view]')];
type View='look'|'side'|'face';
function show(view:View){
  for(const {scene,headPoint,canvas,ctx} of cards){
    camera.zoom=view==='face'?1.95:1;
    camera.updateProjectionMatrix();
    if(view==='face'){
      camera.position.copy(headPoint).add(new T.Vector3(2.65,1.0,6.55));
      camera.lookAt(headPoint.clone().add(new T.Vector3(0,.05,.14)));
    }else{
      camera.position.set(view==='side'?7.2:5,view==='side'?2.55:3.12,view==='side'?0:7.1);
      camera.lookAt(0,headPoint.y*.62,.05);
    }
    renderer.render(scene,camera);
    ctx.drawImage(renderer.domElement,0,0);
    canvas.dataset.ready=view;
  }
  for(const button of buttons) button.setAttribute('aria-pressed',String(button.dataset.view===view));
}
for(const button of buttons){
  button.addEventListener('click',()=>show(button.dataset.view==='side'?'side':button.dataset.view==='face'?'face':'look'));
}
show('look');
