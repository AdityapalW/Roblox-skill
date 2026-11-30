import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createRex} from '../../environments/web-preview/rex.js';
import {placeCamera} from './camera.mjs';

// 9:16 preview (the Shorts format): each shot visits a different Itlay set piece and Rex walks a short path in it.
const view=document.querySelector('#view');
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1));
renderer.toneMapping=T.AgXToneMapping;renderer.toneMappingExposure=1.08;
view.append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#8fbde0');scene.fog=new T.Fog('#a6cce5',110,700);
scene.add(new T.HemisphereLight('#d4ecff','#b3a28c',2.0));
const sun=new T.DirectionalLight('#fff0ce',3.6);sun.position.set(-28,40,24);scene.add(sun);
const camera=new T.PerspectiveCamera(40,9/16,.3,1800);
// Rex path [from, to] in metres (x, z); y comes from the ground under him. Frame [x, y]: subject on the lower third.
const shorts=[
 {label:'01 · Piazza crane reveal',move:'reveal',dist:13,yaw:.25,pitch:.12,K:6,path:[[-3,12],[-3,8]],frame:[.5,.6]},
 {label:'02 · Alley creep up the steps',move:'creep',dist:6,yaw:0,pitch:.06,K:10,path:[[0,-37],[0,-39.6]],frame:[.5,.7]},
 {label:'03 · Pier side track',move:'trackR',dist:7,yaw:Math.PI/2,pitch:.06,K:2,path:[[15,30],[15,36]],frame:[.42,.6]},
 {label:'04 · Lighthouse snap close-up',move:'snap',dist:3.2,yaw:Math.PI+.35,pitch:.04,K:5,path:[[15,62],[15,61]],frame:[.36,.42]},
 {label:'05 · Mural orbit',move:'arcR',dist:7,yaw:-.2,pitch:.1,K:6,path:[[-10,-1],[-10,-2.5]],frame:[.5,.62]},
 {label:'06 · Café dolly zoom',move:'dollyZoom',dist:5.5,yaw:.1,pitch:.05,K:5,path:[[17,1.5],[17,-.5]],frame:[.5,.6]},
].map((shot,i)=>({...shot,t0:i*4,t1:(i+1)*4,fov:40}));
const cinematic=new URLSearchParams(location.search).has('cinematic');
const shots=cinematic?[{label:'Lighthouse reveal',t0:0,t1:10,path:[[15,60],[15,62]]}]:shorts;
const duration=shots.at(-1).t1;
const smoothstep=(x)=>{const u=T.MathUtils.clamp(x,0,1);return u*u*(3-2*u);};
if(cinematic){
 document.querySelector('header small').textContent='Cinematic study · reveal, settle, hold';
 document.querySelector('#shots').hidden=true;
}
let time=0,playing=false,last=0,frameId=0,rex,world;
const play=document.querySelector('#play'),slider=document.querySelector('#time'),select=document.querySelector('#shots');
slider.max=String(duration);
shots.forEach((shot,i)=>select.add(new Option(shot.label,String(i))));
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
function ground(x,z){ray.set(new T.Vector3(x,60,z),down);const hit=ray.intersectObject(world,true)[0];return hit?hit.point.y:0;}
function draw(){
 if(!rex)return;
 const index=Math.min(shots.length-1,Math.floor(time/4)),shot=shots[index];
 const u=cinematic?smoothstep(time/6):Math.min(1,(time-shot.t0)/4);
 // Walk: slide along the path with a step bob and face the direction of travel.
 const [[ax,az],[bx,bz]]=shot.path,x=ax+(bx-ax)*u,z=az+(bz-az)*u;
 rex.position.set(x,ground(x,z)+Math.abs(Math.sin(u*Math.PI*6))*.06,z);rex.rotation.y=Math.atan2(bx-ax,bz-az);
 const head=new T.Vector3(x,rex.position.y+1.65,z);
 if(cinematic){
  // The camera travels with Rex, then rises to give the tower more room above him.
  const glide=smoothstep(time/7),rise=smoothstep((time-1)/6);
  camera.position.set(14+1.85*glide,.85+1.35*rise,52+3.2*glide);
  camera.lookAt(15-.85*glide,2.05+2.1*rise,65);
  camera.fov=40+12*rise;
  camera.updateProjectionMatrix();
 }else{
  placeCamera(camera,{...shot,at:head.toArray()},Math.min(time,duration-.001));
 }
 renderer.render(scene,camera);
 select.value=String(index);slider.value=String(time);
 document.querySelector('#label').textContent=shot.label;
 document.querySelector('#clock').textContent=`${time.toFixed(1)} / ${duration} s`;
}
function resize(){const w=view.clientWidth,h=view.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();draw();}
function pause(){cancelAnimationFrame(frameId);frameId=0;playing=false;play.textContent='Play';}
function frame(now){frameId=0;if(!playing)return;time=Math.min(duration,time+(now-last)/1000);last=now;draw();if(time>=duration)pause();else frameId=requestAnimationFrame(frame);}
play.onclick=()=>{if(playing){pause();return;}if(time>=duration)time=0;playing=true;play.textContent='Pause';last=performance.now();frameId=requestAnimationFrame(frame);};
slider.oninput=()=>{pause();time=Number(slider.value);draw();};
select.onchange=()=>{pause();time=Number(select.value)*4+.5;draw();};
addEventListener('resize',resize);
addEventListener('pagehide',()=>{pause();renderer.dispose();},{once:true});
try{
 const [gltf,cast]=await Promise.all([new GLTFLoader().loadAsync('/environments/itlay/Itlay.gltf'),createRex()]);
 for(const name of ['Interior','Underwater']){const node=gltf.scene.getObjectByName(name);if(node)node.visible=false;}
 // Harbor paving overlaps the town slab at y=0. Give the paving a distinct
 // depth so the GPU never alternates between the two surfaces as the camera moves.
 const harbor=gltf.scene.getObjectByName('Harbor');
 const paving=harbor?.children.find(node=>node.name==='Harbor_#c4b59c-0');
 if(paving)paving.position.y+=.008;
 scene.add(gltf.scene);world=gltf.scene;world.updateMatrixWorld(true);
 const inner=cast;inner.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(inner,true),scale=2/(bounds.max.y-bounds.min.y);
 inner.scale.setScalar(scale);inner.position.y=-bounds.min.y*scale;rex=new T.Group();rex.add(inner);scene.add(rex);
 play.disabled=false;document.querySelector('#status').hidden=true;resize();
 window.cameraSample={seek(t){pause();time=Math.max(0,Math.min(duration,t));draw();},shots:shots.map(s=>s.label),ready:true};
}catch(error){document.querySelector('#status').textContent=String(error);console.error(error);}
