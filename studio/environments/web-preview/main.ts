import * as T from 'three';
import {Stage} from '../../src/stage';
import {validate} from '../../src/storage';
import {palettes} from '../../src/look';
import {addTrailGrass} from './grass';

const requestedMap=new URLSearchParams(location.search).get('map');
const map=document.body.dataset.map==='school'?'school':document.body.dataset.map==='suburban'?'suburban':requestedMap==='mountain'?'mountain':requestedMap==='jail'?'jail':requestedMap==='hospital'?'hospital':requestedMap==='barbershop'?'barbershop':'beach';
const names:Record<string,string>={school:'School',suburban:'Suburban',beach:'Beach',mountain:'Mountain',jail:'Jail',hospital:'Hospital',barbershop:'Barbershop'};
const title=names[map];
const root=document.querySelector<HTMLElement>('#view')!;
const status=document.querySelector<HTMLElement>('#status')!;
const cameras=document.querySelector<HTMLElement>('#cameras')!;
document.querySelector('#name')!.textContent=title;
document.title=`${title} — Environment preview`;
const projectLink=document.querySelector<HTMLAnchorElement>('#project')!;
projectLink.href=`/environments/${map}/${title}.blockfilm`;
let stage:Stage|undefined;
let activeCamera:string|undefined;
let orbit=false;
let scheduled=false;

type Mark = [number,number,number,number];
const staging:Record<string,Mark[][]>={
  'School Stair ascent': [[[-11.5,1.2,-30.57,-2.86]],[[-11.5,2,-29.37,-2.86]]],
  'School Theater dialogue': [[[13.92,.27,-68.1,.2],[15.54,.27,-68.1,-.2]]],
  'School Connector walk': [[[0,0,-78,0]]],
  'School Parking crossing': [[[0,.025,-95.5,0]]],
  'School Locker action': [[[1.61,0,-8.04,.14]],[[1.03,0,-8.04,.15]],[[.65,0,-8.86,.08]]],
};
let updateStaging=()=>{};
let portrait=map==='jail';
function frameSize(){
  if(map==='barbershop')return {width:innerWidth,height:Math.min(innerHeight,Math.floor(innerWidth*9/16))};
  return {width:portrait?Math.min(innerWidth,Math.floor(innerHeight*9/16)):innerWidth,height:innerHeight};
}

function draw(){
  scheduled=false;
  if(!stage)return;
  stage.evaluate(0,false);
  updateStaging();
  const {width,height}=frameSize();
  const camera=orbit?stage.editor:stage.getCamera(0,width/height,activeCamera);
  if(map==='suburban'&&!orbit){
    const name=stage.project.entities.find(entity=>entity.id===activeCamera)?.name;
    camera.near=name==='Suburban Rear lane overview'||name==='Suburban Neighborhood aerial'?2:.055;
    camera.updateProjectionMatrix();
  }
  stage.editor.aspect=width/height;
  stage.editor.updateProjectionMatrix();
  stage.draw(stage.renderer,camera);
}
function requestDraw(){
  if(scheduled)return;
  scheduled=true;
  requestAnimationFrame(draw);
}
function resize(){
  if(!stage)return;
  stage.renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));
  const {width,height}=frameSize();
  stage.renderer.setSize(width,height);
  stage.renderer.domElement.style.marginInline='auto';
  stage.renderer.domElement.style.marginTop=map==='barbershop'?`${(innerHeight-height)/2}px`:'0';
  requestDraw();
}
function select(id:string){
  activeCamera=id;
  const entity=stage!.project.entities.find(e=>e.id===id)!;
  stage!.editor.position.fromArray(entity.p);
  stage!.controls.target.fromArray(entity.target??[entity.p[0],entity.p[1],entity.p[2]-1]);
  stage!.controls.update();
  for(const button of cameras.querySelectorAll('button')){
    button.setAttribute('aria-pressed',String(button.dataset.camera===id));
  }
  requestDraw();
}
document.querySelector<HTMLButtonElement>('#orbit')!.onclick=event=>{
  orbit=!orbit;
  stage!.controls.enabled=orbit;
  (event.currentTarget as HTMLButtonElement).setAttribute('aria-pressed',String(orbit));
  document.querySelector('#hint')!.textContent=orbit?'Drag to orbit · scroll to zoom':'Choose a camera to explore';
  requestDraw();
};
addEventListener('resize',resize);

try{
  const response=await fetch(projectLink.href);
  if(!response.ok)throw new Error(`Project could not load (${response.status})`);
  const project=validate(await response.json());
  stage=new Stage(root,project);
  stage.controls.enabled=false;
  stage.controls.maxDistance=230;
  stage.invalidate=requestDraw;
  stage.error=message=>{status.hidden=false;status.textContent=message;};
  stage.quality('Balanced');
  await stage.ready();
  if(map!=='jail' && map!=='hospital' && map!=='barbershop'){
    stage.evaluate(0,false);
    stage.scene.updateMatrixWorld(true);
    const surfaces=project.entities.flatMap(entity=>{
      if(entity.kind!=='model')return [];
      const node=stage!.parts.get(entity.id)?.node;
      return node?[node]:[];
    });
    const disposeGrass=addTrailGrass(stage.scene,surfaces,map);
    addEventListener('pagehide',disposeGrass,{once:true});
  }
  if(map==='jail'){
    const framing=document.createElement('button');
    framing.textContent='9:16';
    framing.setAttribute('aria-pressed','true');
    framing.onclick=()=>{
      portrait=!portrait;
      framing.setAttribute('aria-pressed',String(portrait));
      resize();
    };
    document.querySelector('footer .panel')!.prepend(framing);
    addEventListener('keydown',event=>{
      if(event.key.toLowerCase()==='h')
        for(const overlay of document.querySelectorAll<HTMLElement>('header,footer'))overlay.hidden=!overlay.hidden;
    });
  }
  if(map==='school'){
    // Preview-only cast: retain the map and shipped project unchanged.
    const {createRex}=await import('./rex.js');
    const [rex,partner]=await Promise.all([createRex(),createRex()]);
    rex.updateMatrixWorld(true);
    const bounds=new T.Box3().setFromObject(rex,true);
    const height=bounds.max.y-bounds.min.y;
    const actors=[rex,partner];
    const panel=document.querySelector('footer .panel')!;
    for(const actor of actors){
      actor.scale.setScalar(2/height);
      stage.scene.add(actor);
    }
    let castVisible=true;
    let poseIndex=0;
    let previousCamera:string|undefined;
    const button=document.createElement('button');
    button.textContent='Rex · 2 m';button.setAttribute('aria-pressed','true');
    button.onclick=()=>{castVisible=!castVisible;button.setAttribute('aria-pressed',String(castVisible));requestDraw();};
    const portraitButton=document.createElement('button');
    portraitButton.textContent='9:16';portraitButton.setAttribute('aria-pressed','false');
    portraitButton.onclick=()=>{portrait=!portrait;portraitButton.setAttribute('aria-pressed',String(portrait));resize();};
    const phase=document.createElement('button');
    phase.hidden=true;
    phase.onclick=()=>{
      const name=stage!.project.entities.find(e=>e.id===activeCamera)?.name??'';
      poseIndex=(poseIndex+1)%(staging[name]?.length??1);
      requestDraw();
    };
    addEventListener('keydown',event=>{
      if(event.key.toLowerCase()!=='h'||event.metaKey||event.ctrlKey||event.altKey||event.repeat)return;
      for(const overlay of document.querySelectorAll<HTMLElement>('header,footer'))overlay.hidden=!overlay.hidden;
    });
    panel.prepend(button,portraitButton,phase);
    const arm=rex.getObjectByName('Left_Arm_02');
    const armRest=arm?.quaternion.clone();
    updateStaging=()=>{
      if(previousCamera!==activeCamera){poseIndex=0;previousCamera=activeCamera;}
      const cameraName=stage!.project.entities.find(e=>e.id===activeCamera)?.name??'';
      const marks=staging[cameraName];
      phase.hidden=(marks?.length??0)<2;
      phase.textContent=cameraName==='School Locker action'?(['Door closed','Door half open','Door open'][poseIndex]):(poseIndex?'Upper tread':'Lower tread');
      phase.setAttribute('aria-pressed',String(poseIndex>0));
      const activeMarks=marks?.[poseIndex]??[[1.55,0,-8.55,0]];
      actors.forEach((actor,index)=>{
        const mark=activeMarks[index];
        actor.visible=castVisible&&!!mark;
        if(!mark)return;
        const [x,y,z,yaw]=mark;
        actor.position.set(x,y-bounds.min.y*2/height,z);
        actor.rotation.y=yaw;
      });
      if(arm&&armRest){
        arm.quaternion.copy(armRest);
        if(cameraName==='School Locker action'&&arm.parent){
          const doorEntity=project.entities.find(entity=>entity.id==='school-prop-0')!;
          const angle=doorEntity.r[1]-poseIndex*Math.PI/4;
          const handle=new T.Vector3(
            doorEntity.p[0]+1.46*Math.cos(angle),
            1.22,
            doorEntity.p[2]-1.46*Math.sin(angle),
          );
          const shoulder=arm.getWorldPosition(new T.Vector3());
          const inverseParent=arm.parent.getWorldQuaternion(new T.Quaternion()).invert();
          const down=new T.Vector3(0,-1,0).applyQuaternion(inverseParent);
          const reach=handle.sub(shoulder).normalize().applyQuaternion(inverseParent);
          arm.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(down,reach));
        }
      }
      if(cameraName==='School Locker action'&&poseIndex){
        const door=stage!.parts.get('school-prop-0')?.node;
        if(door)door.rotation.y=-Math.PI/2-poseIndex*Math.PI/4;
      }
    };
  }
  if(map==='suburban'){
    const portraitButton=document.createElement('button');
    portraitButton.textContent='9:16';portraitButton.setAttribute('aria-pressed','false');
    portraitButton.onclick=()=>{portrait=!portrait;portraitButton.setAttribute('aria-pressed',String(portrait));resize();};
    document.querySelector('footer .panel')!.prepend(portraitButton);
    addEventListener('keydown',event=>{
      if(event.key.toLowerCase()!=='h'||event.metaKey||event.ctrlKey||event.altKey||event.repeat)return;
      for(const overlay of document.querySelectorAll<HTMLElement>('header,footer'))overlay.hidden=!overlay.hidden;
    });
    const panel=document.querySelector('footer .panel')!;
    const times=['Night','Sunset','Daylight'] as const;
    let timeIndex=0;
    const timeButton=document.createElement('button');
    timeButton.textContent=times[timeIndex];
    timeButton.title='Cycle time of day';
    timeButton.onclick=()=>{
      timeIndex=(timeIndex+1)%times.length;
      timeButton.textContent=times[timeIndex];
      requestDraw();
    };
    panel.prepend(timeButton);
    const staticLamps=stage.parts.get('suburban-lamplight')?.node;
    const fixedLights=project.entities.filter(entity=>entity.kind==='light')
      .map(entity=>stage!.parts.get(entity.id)?.node);
    const nightMaterials=new Map<T.MeshStandardMaterial,number>();
    const sky=stage.scene.children.find(object=>object instanceof T.Mesh && object.material instanceof T.ShaderMaterial && 'horizon' in object.material.uniforms) as T.Mesh<T.BufferGeometry,T.ShaderMaterial>|undefined;
    const key=stage.scene.children.find(object=>object instanceof T.DirectionalLight);
    const ambient=stage.scene.children.find(object=>object instanceof T.HemisphereLight);
    stage.parts.get('suburban-set')?.node.traverse(object=>{
      if(object instanceof T.Mesh && object.material instanceof T.MeshStandardMaterial && object.material.name.startsWith('glow-'))
        nightMaterials.set(object.material,object.material.emissiveIntensity);
    });
    const powerButton=document.createElement('button');
    const poseButton=document.createElement('button');
    const hero=stage.parts.get('suburban-hero-lamp')?.node;
    const practicalEntity=project.entities.find(entity=>entity.name==='Hero lamp practical');
    const practical=practicalEntity&&stage.parts.get(practicalEntity.id)?.node;
    const bend=hero?.getObjectByName('Bend');
    const pool=hero?.getObjectByName('Glow_pool');
    const glass=hero?.getObjectByName('Head')?.children.find(child=>
      child instanceof T.Mesh&&child.material.name.startsWith('glow-')) as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>|undefined;
    if(hero&&practical&&bend&&pool&&glass){
      const bulb=practical.children.find(child=>child instanceof T.PointLight);
      const uprightPower=bulb?.intensity??0;
      const litGlass=glass.material;
      const darkGlass=litGlass.clone();
      darkGlass.color.set('#534d40');darkGlass.emissiveIntensity=0;
      let testActor:T.Group|undefined;
      let marketPartner:T.Group|undefined;
      let showActor=false;
      const actorButton=document.createElement('button');
      actorButton.textContent='2 m scale actor';actorButton.setAttribute('aria-pressed','false');
      actorButton.onclick=async()=>{
        if(!testActor){
          actorButton.disabled=true;
          try{
            const {createRex}=await import('./rex.js');
            [testActor,marketPartner]=await Promise.all([createRex(),createRex()]);
            const bounds=new T.Box3().setFromObject(testActor,true);
            const scale=2/(bounds.max.y-bounds.min.y);
            testActor.scale.setScalar(scale);
            testActor.userData.floorOffset=-bounds.min.y*scale;
            marketPartner.scale.setScalar(scale);
            marketPartner.position.set(23.37,.106+testActor.userData.floorOffset,-89.76);
            marketPartner.rotation.y=-2.76;
            marketPartner.visible=false;
            stage!.scene.add(testActor,marketPartner);
          }finally{actorButton.disabled=false;}
        }
        showActor=!showActor;
        actorButton.setAttribute('aria-pressed',String(showActor));
        requestDraw();
      };
      let lit=true;
      let near=false;
      powerButton.textContent='Hero lamp on';
      powerButton.setAttribute('aria-pressed','true');
      powerButton.onclick=()=>{
        lit=!lit;
        powerButton.textContent=lit?'Hero lamp on':'Hero lamp off';
        powerButton.setAttribute('aria-pressed',String(lit));
        requestDraw();
      };
      poseButton.textContent='Near-window pose';
      poseButton.setAttribute('aria-pressed','false');
      poseButton.onclick=()=>{
        near=!near;
        poseButton.setAttribute('aria-pressed',String(near));
        requestDraw();
      };
      panel.prepend(powerButton,poseButton,actorButton);
      addEventListener('pagehide',()=>darkGlass.dispose(),{once:true});
      updateStaging=()=>{
        const name=project.entities.find(entity=>entity.id===activeCamera)?.name??'';
        const marks:Record<string,Mark>={
          "Suburban Lily's bedroom window":[16.30,3.29,-5.34,Math.PI/2],
          'Suburban Rule sign dialogue':[-8.1,.06,61.9,1.52],
          'Suburban Hero grave dialogue':[12.02,.04,70.95,-2.15],
          'Suburban Cemetery gate':[8.34,.057,69.60,-1.23],
          'Suburban Upstairs landing':[20.76,3.28,-7.08,Math.PI],
          'Suburban Corner market counter':[20.61,.106,-89.83,2.68],
          'Suburban Boy bedroom reverse':[19.74,3.29,-10.90,-1.92],
          'Suburban Boy bedroom threshold':[19.44,3.29,-10.90,2.19],
          'Suburban Lily bedside reaction':[16.77,3.29,-6.42,1.09],
          'Suburban T-junction crossing':[-5.06,.15,-92.65,-.48],
          'Suburban Lily side yard approach':[12.62,.055,-2.22,-Math.PI/2],
          'Suburban Lily side yard passage':[20.32,.055,-2.22,-Math.PI/2],
          'Suburban Lily rear porch':[25.47,.53,-8.3,1.21],
          'Suburban Rear lane walk':[36.10,.031,-26.7,-2.92],
          'Suburban Rear lane return':[36.06,.031,-91.10,-.13],
          'Suburban Rear lane entrance':[14.53,.033,55.55,-Math.PI/2],
          'Suburban Lantern Green entrance':[32.32,.032,-54.28,1.78],
          'Suburban Lantern Green bench':[28.37,.026,-55.06,.76],
        };
        const mark=marks[name];
        actorButton.hidden=!mark;
        if(testActor){
          testActor.visible=showActor&&!!mark;
          if(mark){
            testActor.position.set(mark[0],mark[1]+testActor.userData.floorOffset,mark[2]);
            testActor.rotation.y=mark[3];
          }
        }
        const time=times[timeIndex];
        if(marketPartner)marketPartner.visible=showActor&&name==='Suburban Corner market counter';
        stage!.light(time);
        if(time==='Sunset'){
          const uniforms=sky?.material.uniforms;
          uniforms?.top.value.set('#182443');
          uniforms?.mid.value.set('#654d72');
          uniforms?.horizon.value.set('#da8d78');
          uniforms?.cloud.value.set('#986270');
          if(uniforms){uniforms.clouds.value=.38;uniforms.disk.value=.023;}
          if(key){key.position.set(-17,4,9);key.color.set('#ffa569');key.intensity=1.37;}
          if(ambient){ambient.color.set('#a0afd9');ambient.intensity=.84;}
          const fog=stage!.scene.fog;
          if(fog instanceof T.FogExp2){fog.color.set('#77718e');fog.density=.006;}
        }
        const aerial=['Suburban Rear lane overview','Suburban Neighborhood aerial'].includes(name);
        const sceneFog=stage!.scene.fog;
        if(sceneFog instanceof T.FogExp2)
          sceneFog.density=aerial?.0022:time==='Sunset'?.006:palettes[time].fog;
        const daylight=time==='Daylight';
        for(const [material,emissive] of nightMaterials){
          material.emissiveIntensity=daylight?0:emissive;
          if(material.name==='glow-#f7dc9a')material.color.set(daylight?'#849aad':'#f7dc9a');
        }
        powerButton.disabled=daylight;
        for(const node of fixedLights) if(node)node.visible=!daylight;
        if(staticLamps)staticLamps.visible=!daylight;
        const heroLit=lit&&!daylight;
        bend.rotation.z=near?-.66:0;
        if(near)hero.position.x+=6.86;
        glass.material=heroLit?litGlass:darkGlass;
        pool.visible=heroLit&&!near;
        practical.visible=heroLit;
        if(bulb)bulb.intensity=uprightPower*(near?.17:1);
        if(near){
          glass.getWorldPosition(practical.position);
          practical.position.y-=.4;
        }
      };
    }
  }
  for(const entity of project.entities.filter(e=>e.kind==='camera')){
    const button=document.createElement('button');
    button.textContent=entity.name.replace(new RegExp(`^${title}\\s*`),'');
    button.dataset.camera=entity.id;
    button.onclick=()=>select(entity.id);
    cameras.append(button);
  }
  const first=project.entities.find(e=>e.kind==='camera');
  if(!first)throw new Error('This project has no cameras.');
  document.querySelector<HTMLButtonElement>('#orbit')!.disabled=false;
  select(first.id);
  resize();
  status.hidden=true;
}catch(error){
  status.hidden=false;
  status.textContent=String(error);
  console.error(error);
}
addEventListener('pagehide',()=>stage?.dispose(),{once:true});
