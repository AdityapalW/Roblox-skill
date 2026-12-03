import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { cameraPose, Evaluation, smooth } from './animation';
import { acquireModel } from './assets';
import { Rig } from './rig';
import { dress,restyle } from './wardrobe';
import { ratioNumber, type Entity,type Lighting,type Project } from './project';
import { applyGrade, hollywoodShader, palettes, vividShader } from './look';
// Per-entity surface looks. Materials are shared between clones of one model, so each mesh gets its own copy first.
const GHOST_TINT=new T.Color('#d4e6ff'),GHOST_GLOW=new T.Color('#8fb8ff');
function surfaceLook(root:T.Object3D,e:Entity,glowBoost=1){
  const wet=e.wet||0,ghost=e.ghost||0;if(!wet&&!ghost)return;
  root.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    o.material=[o.material].flat().map((m:T.Material)=>{
      const c=m.clone() as T.MeshStandardMaterial;
      if(wet&&c.color){c.color.multiplyScalar(1-.3*wet);if('roughness' in c)c.roughness*=1-.75*wet;}
      if(ghost){
        c.transparent=true;c.opacity=1-.6*ghost;c.depthWrite=false;
        if(c.color)c.color.lerp(GHOST_TINT,.55*ghost);
        if(c.emissive){c.emissive.copy(GHOST_GLOW);c.emissiveIntensity=.45*ghost*glowBoost;}
      }
      return c;
    }) as any;
    if(Array.isArray(o.material)&&o.material.length===1)o.material=o.material[0];
    o.userData.localMaterial=true;
    if(ghost){o.castShadow=false;o.renderOrder=3;}
  });
}
type Part={node:T.Group; signature:string; assetData?:string; release?:()=>void; pending?:Promise<void>; mixer?:T.AnimationMixer; rig?:Rig};
// Placeholder geometry: this studio ships without characters or sets. Actors, props and sets draw as plain blocks
// until real assets are built for the new skill.
const box=(parent:T.Object3D,w:number,h:number,d:number,x:number,y:number,z:number,color:string)=>{
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.8}));
  mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;mesh.userData.localGeometry=mesh.userData.localMaterial=true;parent.add(mesh);return mesh;
};
const placeholderActor=(parent:T.Object3D,e:Entity)=>{
  const c=e.character;
  box(parent,.5,.6,.25,0,1.3,0,c?.shirt||'#4f7fbf');box(parent,.5,.7,.25,0,.35,0,c?.pants||'#3b4252');
  box(parent,.36,.36,.36,0,1.8,0,c?.skin||'#e0b48a');
};
const shader=new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,fog:false,
  uniforms:{top:{value:new T.Color()},mid:{value:new T.Color()},horizon:{value:new T.Color()},sun:{value:new T.Vector3(-.64,.18,-.86).normalize()}, cloud:{value:new T.Color()}, clouds:{value:.7}, disk:{value:.06}, photo:{value:0}, sky:{value:null as T.Texture|null}, puffy:{value:0}},
  vertexShader:`varying vec3 point; void main(){point=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`
    varying vec3 point; uniform vec3 top,mid,horizon,sun,cloud;uniform float clouds,disk,photo,puffy;uniform sampler2D sky;
    float hash(vec2 x){return fract(sin(dot(x,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 f=fract(p); vec2 i=floor(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<6;i++){v+=a*noise(p);p=m*p;a*=.5;}return v;}
    void main(){
      vec3 d=normalize(point);float h=max(0.,d.y);vec3 color=mix(horizon,mid,smoothstep(0.,.20,h));color=mix(color,top,smoothstep(.13,.65,h));
      float r=distance(d,sun);color+=vec3(1.,.73,.43)*(.55*exp(-r*4.)+8.*(1.-smoothstep(.011,.018,r)))*disk;
      vec2 uv=d.xz/(.17+max(.015,d.y));float n=noise(uv*vec2(2.8,6.5))*.55+noise(uv*vec2(7.0,15.5))*.25+noise(uv*vec2(13.,27.))*.2;
      float cloudLayer=smoothstep(.50,.73,n)*smoothstep(.035,.15,h)*(1.-smoothstep(.34,.64,h));
      if(puffy>0.){
        // Cumulus on a flat cloud deck: big soft shapes from fbm, a sunlit top edge and a cool grey underside,
        // thinning and hazing toward the horizon so they read as far away.
        vec2 cu=d.xz/max(.06,d.y)*.42+vec2(11.3,4.7);
        float n1=fbm(cu*.9),n2=fbm(cu*.9+normalize(sun.xz+1e-4)*.06);
        float cov=smoothstep(.50,.66,n1)*smoothstep(.015,.10,h);
        float lit=clamp(.55+(n1-n2)*7.,0.,1.);
        vec3 base=mix(vec3(.70,.76,.87),vec3(.82,.86,.93),smoothstep(.55,.75,n1));
        vec3 cl=mix(base,cloud,lit);
        cl=mix(cl,horizon,(1.-smoothstep(.02,.22,h))*.55);
        color=mix(color,cl,cov*clouds);
      }else{
      color=mix(color,cloud,cloudLayer*clouds);
      }
      // Photo sky (project.skyImage): wrapped round the horizon (mirrored, 3x), photo bottom at the horizon, top near the zenith.
      if(photo>0.){vec2 suv=vec2(atan(d.x,d.z)/6.2831853*3.,clamp(h/.62,0.,1.)*.98+.01);vec3 ph=texture2D(sky,suv).rgb;color=mix(color,ph,photo*smoothstep(-.02,.04,d.y));}
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
export class Stage {
  renderer:T.WebGLRenderer;
  scene=new T.Scene();
  editor=new T.PerspectiveCamera(49,1,.06,240);
  film=new T.PerspectiveCamera(49,9/16,.055,240);
  controls:OrbitControls;
  gizmo:TransformControls;
  helper:T.Object3D;
  grid=new T.GridHelper(90,90,'#66756e','#525c54');
  parts=new Map<string,Part>();
  evaluation:Evaluation;
  select: (id:string|undefined,multi:boolean)=>void=()=>{};
  startTransform:()=>void=()=>{};
  endTransform:(node:T.Object3D)=>void=()=>{};
  invalidate:()=>void=()=>{};
  error:(message:string)=>void=()=>{};
  speech:(t:number)=>boolean=()=>false;
  private sky=new T.Mesh(new T.SphereGeometry(145,28,12),shader.clone());
  private sun=new T.DirectionalLight(0xffffff,3);
  private rim=new T.DirectionalLight('#ffb27a',.65);
  private hemi=new T.HemisphereLight('#d7e6ff','#726052',1.5);
  private fog=new T.FogExp2('#c6a99a',.02);
  private click={x:0,y:0,gizmo:false};
  private selectionHelpers:T.BoxHelper[]=[];
  private pathGroup=new T.Group();
  // Rain: streaks in a box that follows the camera; density comes from the lighting preset (palette.rain).
  private rain=(()=>{
    const n=2600,pos=new Float32Array(n*6),seed=new Float32Array(n*3);
    for(let i=0;i<n;i++){seed[i*3]=Math.random()*24-12;seed[i*3+1]=Math.random()*14;seed[i*3+2]=Math.random()*24-12;}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));
    const lines=new T.LineSegments(g,new T.LineBasicMaterial({color:'#dfe9f5',transparent:true,opacity:.42,depthWrite:false,fog:false}));
    lines.frustumCulled=false;lines.visible=false;lines.name='rain';lines.userData={seed,n};return lines;
  })();
  private requestedSelection:string[]=[];
  private assetErrors=new Map<string,string>();
  private lighting?:Lighting;
  private collisionAt=-1;
  private collisionCamera?:string;
  private collision='';
  private revision=0;
  private evaluatedTime=0;
  private shadowSignatures=new WeakMap<T.WebGLRenderer,string>();
  private optics=new WeakMap<T.WebGLRenderer,{composer:EffectComposer; bokeh:BokehPass; color:RenderPass; output:OutputPass; bloom:UnrealBloomPass; grade:ShaderPass; vivid:ShaderPass; w:number; h:number}>();
  private filmFocus=5;
  private filmAperture=0;
  showTools=false;
  constructor(public mount:HTMLElement,public project:Project){
    this.renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
    this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;
    mount.append(this.renderer.domElement);
    this.editor.position.set(10.5,4.65,9.8);
    this.controls=new OrbitControls(this.editor,this.renderer.domElement);
    this.controls.target.set(.7,1.5,-4.55);this.controls.maxPolarAngle=Math.PI*.495;this.controls.maxDistance=100;this.controls.update();
    this.controls.addEventListener('change',()=>this.invalidate());
    this.gizmo=new TransformControls(this.editor,this.renderer.domElement);this.gizmo.setSize(.84);
    this.helper=this.gizmo.getHelper();this.scene.add(this.helper);
    this.gizmo.addEventListener('dragging-changed',(evt)=>{
      this.controls.enabled=!evt.value;
      if(evt.value)this.startTransform();else if(this.gizmo.object)this.endTransform(this.gizmo.object);
      this.invalidate();
    });
    this.gizmo.addEventListener('objectChange',()=>this.invalidate());
    this.sun.castShadow=true;this.sun.shadow.camera.left=-18;this.sun.shadow.camera.right=18;this.sun.shadow.camera.top=17;this.sun.shadow.camera.bottom=-17;this.sun.shadow.camera.far=75;
    this.sun.shadow.normalBias=.032;this.sun.shadow.bias=-.00019;
    this.sun.target.position.set(0,0,-3);
    this.rim.position.set(7,7,-16);
    this.grid.position.y=.019;const gm=this.grid.material as T.Material;gm.transparent=true;gm.opacity=.33;gm.depthWrite=false;
    this.scene.fog=this.fog;this.scene.add(this.sky,this.grid,this.sun,this.sun.target,this.hemi,this.rim,this.pathGroup,this.rain);
    this.evaluation=new Evaluation(project);
    this.sync(project);
    const canvas=this.renderer.domElement;
    canvas.addEventListener('pointerdown',e=>{this.click={x:e.clientX,y:e.clientY,gizmo:this.gizmo.dragging||Boolean(this.gizmo.axis)};});
    canvas.addEventListener('pointerup',e=>{
      if(e.button!==0||!this.controls.enabled||this.click.gizmo||Math.hypot(e.clientX-this.click.x,e.clientY-this.click.y)>4)return;
      const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),this.editor);
      const objects=[...this.parts.values()].map(p=>p.node).filter(n=>n.visible&&(!n.parent?.userData.entity||n.parent.visible));
      const object=ray.intersectObjects(objects,true).find(hit=>hit.object.visible);
      let o=object?.object;
      while(o&&!o.userData.entity)o=o.parent||undefined;
      this.select(o?.userData.entity,e.shiftKey||e.metaKey||e.ctrlKey);
    });
  }
  private signature(e:Entity){return JSON.stringify([e.kind,e.asset,e.character,e.color,e.wet,e.ghost,e.ghost&&this.project.grade,e.power,e.modelPart,e.modelHeight,e.outfit,e.outfit&&this.project.assets[e.outfit]?.data,e.hair]);}
  sync(project:Project){
    this.revision++;this.project=project;this.evaluation=new Evaluation(project);this.collisionAt=-1;
    const keep=new Set(project.entities.map(e=>e.id));
    for(const [id,part] of this.parts)if(!keep.has(id)){part.node.removeFromParent();this.disposePart(part);this.parts.delete(id);this.assetErrors.delete(id);}
    for(const e of project.entities){
      const signature=this.signature(e);
      const previous=this.parts.get(e.id);
      const rigged=e.kind==='actor'&&Boolean(project.assets[e.asset]);
      const assetData=e.kind==='model'||rigged?project.assets[e.asset]?.data:undefined;
      if(previous?.signature===signature&&previous.assetData===assetData)continue;
      if(previous){previous.node.removeFromParent();this.disposePart(previous);}
      const part:Part={node:new T.Group(),signature,assetData};this.parts.set(e.id,part);this.assetErrors.delete(e.id);
      part.node.userData.entity=e.id;part.node.name=e.name;
      if(rigged){
        // Cast actor: a rigged GLB from public/cast, posed by src/rig.ts.
        const imported=acquireModel(project.assets[e.asset],e.modelHeight??2);
        // Wardrobe: another cast GLB lends its outfit. Its geometry stays shared with the donor, so hold it as long as the actor.
        const outfit=e.outfit&&e.outfit!==e.asset&&project.assets[e.outfit]?acquireModel(project.assets[e.outfit],e.modelHeight??2):undefined;
        part.release=()=>{imported.release();outfit?.release();};
        part.pending=Promise.all([imported.result,outfit?.result]).then(([model,donor])=>{
          if(this.parts.get(e.id)!==part)return;
          if(donor)dress(model.scene,donor.scene);
          if(e.hair)restyle(model.scene,e.hair);
          surfaceLook(model.scene,e,this.project.grade==='Night Glow'?1.5:1);
          const body=new T.Group();body.add(model.scene);part.node.add(body);
          part.rig=new Rig(model.scene,body);this.invalidate();
        }).catch(err=>{if(this.parts.get(e.id)===part){const msg=`${e.name}: ${String(err.message)}`;this.assetErrors.set(e.id,msg);this.error(msg);}});
      }
      else if(e.kind==='actor')placeholderActor(part.node,e);
      else if(e.kind==='light'){
        const light=new T.PointLight(e.color||'#ffc788',e.power??32,15,2);light.position.y=.3;part.node.add(light);
        const marker=box(part.node,.18,.18,.18,0,.3,0,'#ffe0ab');marker.userData.helper=true;
      } else if(e.kind==='camera'){
        const marker=new T.CameraHelper(new T.PerspectiveCamera(48,1,.1,.68));marker.userData.helper=true;part.node.add(marker);
      } else if(e.kind==='model'){
        const asset=project.assets[e.asset];
        if(asset){
          const imported=acquireModel(asset,e.modelHeight,e.modelPart);part.release=imported.release;
          part.pending=imported.result.then(model=>{
            if(this.parts.get(e.id)!==part)return;
            part.node.add(model.scene);surfaceLook(model.scene,e,this.project.grade==='Night Glow'?1.5:1);
            if(model.animations.length){part.mixer=new T.AnimationMixer(model.scene.children[0]||model.scene);part.mixer.clipAction(model.animations[0]).play();}
            this.invalidate();
          }).catch(err=>{if(this.parts.get(e.id)===part){const msg=`${e.name}: ${String(err.message)}`;this.assetErrors.set(e.id,msg);this.error(msg);}});
        } else {
          const message=`Missing model for “${e.name}”. Reimport its source file or remove the scene object.`;this.assetErrors.set(e.id,message);this.error(message);
        }
      } else if(e.kind!=='group'){
        box(part.node,1,1,1,0,.5,0,e.color||(e.kind==='set'?'#8a8f98':'#c9a46a'));
      }
    }
    for(const e of project.entities){
      const node=this.parts.get(e.id)!.node;
      const parent=(e.parent&&this.parts.get(e.parent)?.node)||this.scene;
      if(node.parent!==parent)parent.add(node);
    }
    this.selection(this.requestedSelection);
  }
  private disposePart(part:Part){
    part.mixer?.stopAllAction();
    part.release?.();
    const visit=(obj:T.Object3D)=>{
      if(obj!==part.node&&obj.userData.entity)return;
      if(obj instanceof T.InstancedMesh)obj.dispose();
      if(obj instanceof T.CameraHelper)obj.dispose();
      if(obj instanceof T.SkinnedMesh)obj.skeleton.dispose();
      if(obj instanceof T.Mesh&&(obj.geometry?.type==='ExtrudeGeometry'||obj.userData.localGeometry))obj.geometry.dispose();
      if(obj instanceof T.Mesh&&obj.userData.localMaterial)[obj.material].flat().forEach((m:T.Material)=>m.dispose());
      for(const child of obj.children)visit(child);
    };
    visit(part.node);
  }
  async ready(){await Promise.all([...this.parts.values()].map(p=>p.pending));if(this.assetErrors.size)throw new Error([...this.assetErrors.values()][0]);}
  selection(ids:string[]){
    this.requestedSelection=ids;
    this.gizmo.detach();
    for(const h of this.selectionHelpers){h.removeFromParent();h.dispose();}
    this.selectionHelpers=[];
    this.pathGroup.traverse(n=>{if(n instanceof T.Line||n instanceof T.Points){n.geometry.dispose();(n.material as T.Material).dispose();}});this.pathGroup.clear();
    const others=ids.slice(0,-1);
    for(const id of others){
      const n=this.parts.get(id)?.node;if(!n)continue;
      const helper=new T.BoxHelper(n,'#f6bc77');this.scene.add(helper);this.selectionHelpers.push(helper);
    }
    const id=ids.at(-1);
    const entry=this.project.entities.find(e=>e.id===id);
    const part=id?this.parts.get(id):undefined;
    let ancestor=entry;
    let locked=false;
    while(ancestor){locked||=Boolean(ancestor.hidden||ancestor.locked);ancestor=this.project.entities.find(e=>e.id===ancestor?.parent);}
    if(entry&&part&&!locked)this.gizmo.attach(part.node);
    if(entry){
      const keys=this.project.keys.filter(k=>k.entity===entry.id&&k.p).sort((a,b)=>a.time-b.time);
      if(keys.length>1){
        const points=keys.map(k=>new T.Vector3(...k.p!));
        const line=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:entry.kind==='camera'?'#bed6f5':'#eab76a',depthTest:false,transparent:true,opacity:.8}));line.renderOrder=10;
        const knots=new T.Points(new T.BufferGeometry().setFromPoints(points),new T.PointsMaterial({color:'#f0bf80',size:.085,depthTest:false}));
        this.pathGroup.add(line,knots);
      }
    }
    this.invalidate();
  }
  focus(id:string|undefined){
    const node=id&&this.parts.get(id)?.node;
    if(!node)return;
    const bounds=new T.Box3().setFromObject(node);
    const center=bounds.isEmpty()?node.getWorldPosition(new T.Vector3()):bounds.getCenter(new T.Vector3());
    const extent=bounds.isEmpty()?1.5:Math.max(1.5,bounds.getSize(new T.Vector3()).length()*.85);
    const direction=this.editor.position.clone().sub(this.controls.target).normalize();
    this.controls.target.copy(center);this.editor.position.copy(center).addScaledVector(direction,extent);this.controls.update();this.invalidate();
  }
  light(value:Lighting){
    if(value===this.lighting)return;
    this.lighting=value;
    const p=palettes[value],u=this.sky.material.uniforms;
    u.top.value.set(p.top);u.mid.value.set(p.mid);u.horizon.value.set(p.horizon);
    u.cloud.value.set(p.cloud);u.clouds.value=p.clouds;u.disk.value=p.sunDisk;u.puffy.value=p.puffy||0;
    this.sun.position.set(...p.position);this.sun.color.set(p.sun);this.sun.intensity=p.key;
    this.hemi.color.set(p.fill);this.hemi.groundColor.set(p.ground);this.hemi.intensity=p.ambient;
    this.rim.color.set(p.rim);this.rim.intensity=p.edge;
    this.fog.color.set(p.haze);this.fog.density=p.fog;
  }
  evaluate(time:number,editing:boolean){
    const ev=this.evaluation;
    this.evaluatedTime=time;
    this.light(ev.clips('lighting',time).at(-1)?.light||this.project.lighting);
    this.grid.visible=editing;
    this.helper.visible=editing&&this.showTools;
    this.pathGroup.visible=editing&&this.showTools;
    for(const h of this.selectionHelpers){h.visible=editing;h.update();}
    for(const e of this.project.entities){
      const {p,r,s,visible}=ev.at(e,time);
      const part=this.parts.get(e.id)!,node=part.node;
      if(!(editing&&this.gizmo.dragging&&this.gizmo.object===node)){node.position.set(...p);node.rotation.set(...r);node.scale.set(...s);}
      node.visible=visible;
      for(const c of node.children)if(c.userData.helper)c.visible=editing&&this.showTools&&this.requestedSelection.includes(e.id);
      if(e.kind==='camera'&&e.target&&!(editing&&this.gizmo.dragging&&this.gizmo.object===node)){
        const target=new T.Vector3(...ev.at(e,time).target);
        if(target.distanceToSquared(node.position)>.001){
          node.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(node.position,target,node.up));
          node.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(...r)));
        }
      }
      part.mixer?.setTime(time);
      part.rig?.update(e,ev,time);
    }
    this.scene.updateMatrixWorld(true);
    // Props attached to a rigged actor ride on its hand, foot or head; their own p/r/s become an offset from that joint.
    for(const e of this.project.entities){
      if(!e.attach)continue;
      const anchor=this.parts.get(e.attach)?.rig?.anchor(e.attachJoint||'rightHand'),node=this.parts.get(e.id)?.node;
      if(!anchor||!node||(editing&&this.gizmo.dragging&&this.gizmo.object===node))continue;
      const local=new T.Matrix4().compose(node.position,node.quaternion,node.scale);
      const parent=node.parent?node.parent.matrixWorld.clone().invert():new T.Matrix4();
      parent.multiply(anchor).multiply(local).decompose(node.position,node.quaternion,node.scale);
      node.updateMatrixWorld(true);
    }
  }
  getCamera(time:number,aspect:number,override?:string){
    const shot=this.evaluation.shot(time);
    const id=override||shot?.entity;
    const e=this.project.entities.find(x=>x.kind==='camera'&&x.id===id) || this.project.entities.find(x=>x.kind==='camera');
    const c=this.film;
    c.aspect=aspect;
    const sample=(e:Entity,start:number,end:number)=>{
      const {p,target,r,focal}=cameraPose(e,this.evaluation,time,start,end);
      const parent=this.parts.get(e.id)?.node.parent;
      if(parent&&parent!==this.scene){parent.localToWorld(p);parent.localToWorld(target);}
      let aim=target;
      if(e.look&&this.parts.has(e.look)){
        aim=this.parts.get(e.look)!.node.getWorldPosition(new T.Vector3());aim.y+=1.38;
        if(e.movement==='Follow')p.add(aim.clone().sub(target));
      }
      const q=new T.Quaternion();
      if(e.target||e.look){
        if(Math.abs(aim.x-p.x)+Math.abs(aim.z-p.z)<.001)aim.z-=.001;
        q.setFromRotationMatrix(new T.Matrix4().lookAt(p,aim,new T.Vector3(0,1,0)));
        q.multiply(new T.Quaternion().setFromEuler(new T.Euler(...r)));
      }else q.setFromEuler(new T.Euler(...r));
      return {p,q,focal,focus:this.evaluation.at(e,time).focus,aperture:e.aperture||0};
    };
    if(e){
      const raw=sample(e,shot?.start||0,shot?.end||this.project.duration);
      const previous=shot?.transition&&time-shot.start<shot.transition&&!override?this.evaluation.shot(shot.start-.001):undefined;
      const old=this.project.entities.find(x=>x.kind==='camera'&&x.id===previous?.entity);
      if(old&&shot?.transition){const other=sample(old,previous!.start,previous!.end);const a=smooth((time-shot.start)/shot.transition);raw.p.lerpVectors(other.p,raw.p,a);raw.q.copy(other.q.slerp(raw.q,a));raw.focal=T.MathUtils.lerp(other.focal,raw.focal,a);}
      this.filmFocus=raw.focus;this.filmAperture=raw.aperture;
      c.position.copy(raw.p);c.quaternion.copy(raw.q);c.fov=2*Math.atan(24/(2*raw.focal))*180/Math.PI;
    }else {this.filmAperture=0;c.position.copy(this.editor.position);c.quaternion.copy(this.editor.quaternion);c.fov=49;}
    c.updateProjectionMatrix();c.updateMatrixWorld();return c;
  }
  cameraWarning(time:number,override?:string){
    if(this.collisionCamera===override&&Math.abs(time-this.collisionAt)<.1)return this.collision;
    this.collisionCamera=override;this.collisionAt=time;this.collision='';
    const c=this.getCamera(time,ratioNumber(this.project.ratio),override);
    const point=c.position;const local=new T.Vector3();
    for(const e of this.project.entities){
      if(e.kind!=='set')continue;
      const n=this.parts.get(e.id)?.node;if(!n?.visible)continue;
      n.traverse(o=>{
        if(this.collision||!(o instanceof T.Mesh)||!o.visible)return;
        if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
        if(o.geometry.boundingBox?.containsPoint(o.worldToLocal(local.copy(point))))this.collision=`Camera intersects ${e.name}`;
      });
    }
    return this.collision;
  }
  private shelter={key:'',value:false};
  /** True when something is overhead (a ceiling, a bridge deck): no rain indoors. Cached per camera spot. */
  private sheltered(at:T.Vector3){
    const key=`${this.revision}:${at.x.toFixed(1)},${at.y.toFixed(1)},${at.z.toFixed(1)}`;
    if(this.shelter.key===key)return this.shelter.value;
    const ray=new T.Raycaster(at.clone(),new T.Vector3(0,1,0),0,30);
    const sets=this.project.entities.filter(e=>e.kind==='model'||e.kind==='set').map(e=>this.parts.get(e.id)?.node).filter((n):n is T.Group=>!!n&&n.visible);
    const value=ray.intersectObjects(sets,true).some(h=>(h.object as T.Mesh).isMesh&&!((h.object as T.Mesh).material as T.Material).transparent);
    this.shelter={key,value};return value;
  }
  private updateRain(camera:T.Camera){
    const amount=palettes[this.lighting||this.project.lighting].rain||0;
    this.rain.visible=amount>0&&!this.sheltered(camera.position);if(!this.rain.visible)return;
    const {seed,n}=this.rain.userData as {seed:Float32Array;n:number};
    const attr=this.rain.geometry.attributes.position as T.BufferAttribute,a=attr.array as Float32Array;
    const t=this.evaluatedTime,c=camera.position,count=Math.floor(n*amount),len=.55,fall=11,wind=.18;
    for(let i=0;i<n;i++){
      const k=i*6;
      if(i>=count){a.fill(0,k,k+6);continue;}
      // Deterministic in time so renders match the editor: each streak loops through a 14 m column around the camera.
      const y=14-((seed[i*3+1]+t*fall)%14);
      const x=c.x+((seed[i*3]-c.x)%24+36)%24-12+wind*y, z=c.z+((seed[i*3+2]-c.z)%24+36)%24-12;
      const top=c.y-6+y;
      a[k]=x;a[k+1]=top;a[k+2]=z;a[k+3]=x-wind*len;a[k+4]=top-len;a[k+5]=z;
    }
    attr.needsUpdate=true;
  }
  /** Film frame for a time: the shot camera, or a split screen (shot camera on top, the clip's `split` camera or black
   *  below). Used by the editor's film view, the exporter and the headless renderer. */
  drawFilm(renderer:T.WebGLRenderer,time:number,aspect:number,override?:string){
    const shot=this.evaluation.shot(time),split=override?undefined:shot?.split;
    if(!split){const camera=this.getCamera(time,aspect,override),culled=this.cullLights([camera]);this.draw(renderer,camera);this.restoreLights(culled);return;}
    const culled=this.cullLights([this.getCamera(time,aspect*2).clone(),...(split!=='black'&&this.project.entities.some(e=>e.id===split&&e.kind==='camera')?[this.getCamera(time,aspect*2,split).clone()]:[])]);
    try{this.drawSplit(renderer,time,aspect,split);}finally{this.restoreLights(culled);}
  }
  /** Point lights (range 15 m) whose reach sphere is outside every film camera's view cannot change the frame, but each
   *  one still costs a lighting loop on every pixel. All sets share one scene, so a film easily carries 100+ of them.
   *  Hide those for this draw only; the frame is unchanged. */
  private cullLights(cameras:T.PerspectiveCamera[]){
    const culled:T.PointLight[]=[],frustums=cameras.map(c=>{
      if(c.far!==240){c.far=240;c.updateProjectionMatrix();}c.updateMatrixWorld();
      return new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
    }),sphere=new T.Sphere();
    for(const part of this.parts.values())for(const light of part.node.children){
      if(!(light instanceof T.PointLight)||!light.visible||light.distance<=0)continue;
      light.getWorldPosition(sphere.center);sphere.radius=light.distance;
      if(!frustums.some(f=>f.intersectsSphere(sphere))){light.visible=false;culled.push(light);}
    }
    return culled;
  }
  private restoreLights(culled:T.PointLight[]){for(const light of culled)light.visible=true;}
  private drawSplit(renderer:T.WebGLRenderer,time:number,aspect:number,split:string){
    const size=renderer.getSize(new T.Vector2()),half=Math.floor(size.y/2);
    const top=this.getCamera(time,aspect*2).clone();
    renderer.setScissorTest(true);
    renderer.setViewport(0,size.y-half,size.x,half);renderer.setScissor(0,size.y-half,size.x,half);
    this.drawPlain(renderer,top);
    renderer.setViewport(0,0,size.x,size.y-half);renderer.setScissor(0,0,size.x,size.y-half);
    if(split==='black'||!this.project.entities.some(e=>e.id===split&&e.kind==='camera')){renderer.setClearColor('#000000',1);renderer.clear();}
    else this.drawPlain(renderer,this.getCamera(time,aspect*2,split).clone());
    // A thin divider between the halves.
    renderer.setViewport(0,size.y-half-2,size.x,3);renderer.setScissor(0,size.y-half-2,size.x,3);renderer.setClearColor('#0b0b0d',1);renderer.clear();
    renderer.setScissorTest(false);renderer.setViewport(0,0,size.x,size.y);
  }
  private skyUrl='';
  /** project.skyImage replaces the painted sky in the day presets with a photo (user's 47 Ghosts opening, 2026-12-02). */
  private syncSky(){
    const u=this.sky.material.uniforms,url=this.project.skyImage||'';
    if(url!==this.skyUrl){
      this.skyUrl=url;u.sky.value?.dispose();u.sky.value=null;
      if(url)new T.TextureLoader().load(url,tex=>{if(this.skyUrl!==url){tex.dispose();return;}tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.MirroredRepeatWrapping;tex.wrapT=T.ClampToEdgeWrapping;u.sky.value=tex;this.revision++;});
    }
    const day=['Roblox Day','Blue Sky Day','Daylight','Clear Day','Mountain Day'].includes(this.lighting||this.project.lighting);
    u.photo.value=u.sky.value&&day?1:0;
  }
  private drawPlain(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera){
    applyGrade(renderer,this.project.grade||'Film',this.lighting||this.project.lighting);
    this.syncSky();
    camera.far=240;camera.updateProjectionMatrix();this.sky.position.copy(camera.position);this.updateRain(camera);
    renderer.shadowMap.needsUpdate=true;renderer.render(this.scene,camera);
  }
  draw(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera){
    applyGrade(renderer,this.project.grade||'Film',this.lighting||this.project.lighting);
    this.syncSky();
    const viewDistance=240;
    if(camera.far!==viewDistance){camera.far=viewDistance;camera.updateProjectionMatrix();}
    this.sky.scale.setScalar(viewDistance/240);
    this.sky.position.copy(camera.position);
    this.updateRain(camera);
    renderer.shadowMap.autoUpdate=false;
    const signature=[this.revision,this.evaluatedTime,this.sun.shadow.mapSize.x,this.lighting].join();
    if(this.gizmo.dragging||this.shadowSignatures.get(renderer)!==signature){
      renderer.shadowMap.needsUpdate=true;this.shadowSignatures.set(renderer,signature);
    }
    const hollywood=this.project.grade==='Hollywood',glow=this.project.grade==='Night Glow';
    if(camera!==this.film||(this.filmAperture<=0&&!hollywood&&!glow)||(renderer===this.renderer&&this.project.quality==='Eco')){
      renderer.render(this.scene,camera);return;
    }
    let passes=this.optics.get(renderer);
    if(!passes){
      const composer=new EffectComposer(renderer);
      const color=new RenderPass(this.scene,camera);
      const bokeh=new BokehPass(this.scene,camera,{focus:this.filmFocus,aperture:.002,maxblur:.011});
      // Hollywood: soft highlight bloom (halation) before tone mapping, then the grade in display space.
      const bloom=new UnrealBloomPass(new T.Vector2(256,256),.12,.4,.92);
      const output=new OutputPass();
      const grade=new ShaderPass(hollywoodShader);
      const vivid=new ShaderPass(vividShader);
      composer.addPass(color);composer.addPass(bokeh);composer.addPass(bloom);composer.addPass(output);composer.addPass(grade);composer.addPass(vivid);
      passes={composer,bokeh,color,output,bloom,grade,vivid,w:0,h:0};this.optics.set(renderer,passes);
    }
    const surface=renderer.domElement;
    if(passes.w!==surface.width||passes.h!==surface.height){
      passes.w=surface.width;passes.h=surface.height;
      passes.composer.setPixelRatio(1);passes.composer.setSize(surface.width,surface.height);
    }
    passes.bokeh.enabled=this.filmAperture>0;
    passes.bokeh.materialBokeh.uniforms.focus.value=this.filmFocus;
    passes.bokeh.materialBokeh.uniforms.aperture.value=this.filmAperture*.004;
    passes.bloom.enabled=hollywood||glow;passes.grade.enabled=hollywood;passes.vivid.enabled=glow;
    // Night Glow (user's reference look): selective bloom in Blue Night scenes only, threshold high so only the ghosts and
    // lamps glow; .75 strength washed everything white (user, 2026-12-02). Other scenes get the gentle Hollywood halation.
    const blue=glow&&(this.lighting||this.project.lighting).startsWith('Blue Night');
    passes.bloom.strength=blue?.32:.12;passes.bloom.radius=blue?.4:.4;passes.bloom.threshold=blue?.97:.92;
    const u=passes.grade.uniforms;
    u.time.value=this.evaluatedTime;u.aspect.value=surface.width/surface.height;u.resolution.value=Math.min(surface.width,surface.height);
    passes.composer.render(0);
  }
  release(renderer:T.WebGLRenderer){
    const passes=this.optics.get(renderer);
    if(passes){
      passes.bokeh.dispose();passes.bloom.dispose();passes.grade.dispose();passes.output.dispose();passes.color.dispose();passes.composer.dispose();
      this.optics.delete(renderer);
    }
  }
  dispose(){for(const part of this.parts.values())this.disposePart(part);this.controls.dispose();this.gizmo.dispose();this.renderer.dispose();this.renderer.forceContextLoss();}
  static exportRenderer(){
    const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    return renderer;
  }
  quality(quality:Project['quality'],forExport=false){
    const size=forExport||quality==='Cinematic'?2048:quality==='Balanced'?1024:512;
    if(size!==this.sun.shadow.mapSize.x){this.sun.shadow.map?.dispose();this.sun.shadow.map=null;this.sun.shadow.mapSize.set(size,size);}
    this.sun.shadow.needsUpdate=true;
  }
}
