import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { cameraPose, Evaluation, smooth } from './animation';
import { compileCameraDirection, verticalFov } from './camera-direction';
import { acquireModel } from './assets';
import { Rig, setFaceAtlas } from './rig';
import { rigRegionMeshes } from './rig-regions';
import { dress,restyle } from './wardrobe';
import { ratioNumber, type Entity,type Lighting,type Project } from './project';
import { applyGrade, gradeUniforms, hollywoodShader, palettes, referenceGrade, vividShader } from './look';
/** Look upgrades, all off by default (engine/looks.js names the bundles; skill/notes/look.md explains each).
 *  With an empty object the picture is pixel-identical to the snapshot of 2026-12-10. */
export type LookFx={
  /** the sun's shadow box follows the shot's subject and tightens on close shots (presets without shadowSpan) */
  follow?:boolean;
  /** sky reflections on every standard material (scene.environment), 0..1; the hemisphere fill is lowered to match */
  env?:number;
  /** a rim light that stays behind the subject, opposite the sun: strength 0..1 */
  rim?:number;
  /** lamps follow the lighting preset's `practical` value (off by day, on at night) */
  practicals?:boolean;
  /** skip point lights that cannot reach the picture (same pixels, fewer lights to shade) */
  cull?:boolean;
  /** 4x multisampling in the post chain (the grade path has no antialiasing without it) */
  aa?:boolean;
  /** screen-space ambient occlusion (GTAO), 0..1. The heavy option. */
  ao?:number;
  /** 'agx': Blender's AgX tone curve instead of the grade's own (meant for baked sets, to sit closer to a Cycles render) */
  tone?:'agx';
  /** depth of field on close shots, 0..1 */
  dof?:number;
  /** changes to the Reference grade: exposure is a multiplier, the rest replace referenceGrade's values; warm tints highlights */
  grade?:{exposure?:number;black?:number;white?:number;vibrance?:number;saturation?:number;contrast?:number;bloom?:number;warm?:number};
};
// Per-entity surface looks. Materials are shared between clones of one model, so each mesh gets its own copy first.
const GHOST_TINT=new T.Color('#d4e6ff'),GHOST_GLOW=new T.Color('#8fb8ff');
function applySurface(mesh:T.Mesh,wet:number,ghost:number,glowBoost:number){
  if(!wet&&!ghost)return;
  const materials=[mesh.material].flat().map((m:T.Material)=>{
    const c=m.clone() as T.MeshStandardMaterial;
    if(wet&&c.color){c.color.multiplyScalar(1-.3*wet);if('roughness' in c)c.roughness*=1-.75*wet;}
    if(ghost){
      c.transparent=true;c.opacity=1-.6*ghost;c.depthWrite=false;
      if(c.color)c.color.lerp(GHOST_TINT,.55*ghost);
      if(c.emissive){c.emissive.copy(GHOST_GLOW);c.emissiveIntensity=.45*ghost*glowBoost;}
    }
    return c;
  });
  mesh.material=materials.length===1?materials[0]:materials;
  mesh.userData.localMaterial=true;
  if(ghost){mesh.castShadow=false;mesh.renderOrder=3;}
}
function surfaceLook(root:T.Object3D,e:Entity,glowBoost=1){
  const wet=e.wet||0,ghost=e.ghost||0, overrides=e.kind==='actor'?e.ghostParts:undefined;
  if(overrides&&Object.values(overrides).some(value=>value!==ghost)){
    for(const {mesh,region} of rigRegionMeshes(root))applySurface(mesh,wet,overrides[region]??ghost,glowBoost);
    return;
  }
  if(wet||ghost)root.traverse(o=>{if(o instanceof T.Mesh)applySurface(o,wet,ghost,glowBoost);});
}
type ModelFade={node:T.Object3D; start:number; end:number; materials:{material:T.Material; opacity:number}[]};
type Part={node:T.Group; signature:string; assetData?:string; release?:()=>void; pending?:Promise<void>; mixer?:T.AnimationMixer; animationEnd?:number; fades?:ModelFade[]; rig?:Rig; reflectiveMaterials?:T.MeshStandardMaterial[]};

/** Opt-in glTF extras for one-shot models and fades on their named groups. */
function bindModelAnimation(part:Part,root:T.Object3D,clip:T.AnimationClip){
  part.mixer=new T.AnimationMixer(root);
  part.mixer.clipAction(clip).play();
  root.traverse(node=>{
    if(node.userData.studioAnimationOnce===true)part.animationEnd=clip.duration;
    const range:unknown=node.userData.studioFade;
    if(!Array.isArray(range)||range.length!==2)return;
    const [start,end]=range;
    if(!Number.isFinite(start)||!Number.isFinite(end)||start<0||end<=start||end>clip.duration)return;
    const materials:ModelFade['materials']=[];
    node.traverse(mesh=>{
      if(!(mesh instanceof T.Mesh))return;
      const current:T.Material[]=[mesh.material].flat();
      const local=current.map(source=>{
        const material=mesh.userData.localMaterial?source:source.clone();
        if(!material.transparent)material.alphaHash=true;
        material.needsUpdate=true;
        materials.push({material,opacity:material.opacity});
        return material;
      });
      mesh.material=Array.isArray(mesh.material)?local:local[0];
      mesh.userData.localMaterial=true;
      mesh.castShadow=false;
    });
    (part.fades??=[]).push({node,start,end,materials});
  });
}

/** A low-resolution sky and ground probe for materials that opt in through glTF extras. */
function skyReflection(p:typeof palettes[Lighting]){
  const width=128,height=64;
  const pixels=new Float32Array(width*height*4);
  const zenith=new T.Color(p.top),mid=new T.Color(p.mid),horizon=new T.Color(p.horizon);
  const ground=new T.Color(p.ground).multiplyScalar(.29);
  const halo=new T.Color(p.sunHaloTint??p.sun);
  const sun=new T.Vector3(...p.position).normalize();
  const color=new T.Color();
  for(let y=0;y<height;y++){
    const latitude=Math.PI*((y+.5)/height-.5);
    const vertical=Math.sin(latitude),radius=Math.cos(latitude);
    for(let x=0;x<width;x++){
      const longitude=2*Math.PI*((x+.5)/width-.5);
      const towardSun=radius*(sun.x*Math.cos(longitude)+sun.z*Math.sin(longitude))+sun.y*vertical;
      color.copy(horizon).lerp(mid,T.MathUtils.smoothstep(vertical,0,.20));
      color.lerp(zenith,T.MathUtils.smoothstep(vertical,.13,.65));
      color.lerp(ground,T.MathUtils.smoothstep(-vertical,0,.42));
      const glow=Math.max(0,towardSun)**22*(p.sunHalo??0)*.88;
      pixels.set([color.r+halo.r*glow,color.g+halo.g*glow,color.b+halo.b*glow,1],(y*width+x)*4);
    }
  }
  const texture=new T.DataTexture(pixels,width,height,T.RGBAFormat,T.FloatType);
  texture.mapping=T.EquirectangularReflectionMapping;
  texture.magFilter=T.LinearFilter;
  texture.minFilter=T.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}
// Placeholder geometry: this studio ships without characters or sets. Actors, props and sets draw as plain blocks
// until real assets are built for the new skill.
const box=(parent:T.Object3D,w:number,h:number,d:number,x:number,y:number,z:number,color:string)=>{
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.8}));
  mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;mesh.userData.localGeometry=mesh.userData.localMaterial=true;parent.add(mesh);return mesh;
};
// Image textures for boxes (public/textures/<name>.png, Gemini set materials). UVs are scaled per face so one image
// covers `tile` metres, whatever the box size, and repeats instead of stretching.
const textureCache=new Map<string,T.Texture>();
function surfaceTexture(name:string){
  let t=textureCache.get(name);
  if(!t){t=new T.TextureLoader().load(new URL(`textures/${name}.png`,document.baseURI).href);t.colorSpace=T.SRGBColorSpace;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;textureCache.set(name,t);}
  return t;
}
function textureBox(mesh:T.Mesh,e:Entity){
  const g=mesh.geometry as T.BoxGeometry, uv=g.getAttribute('uv') as T.BufferAttribute, [sx,sy,sz]=e.s.map(Math.abs), k=1/(e.textureTile||2);
  const span=[[sz,sy],[sz,sy],[sx,sz],[sx,sz],[sx,sy],[sx,sy]];   // BoxGeometry face order: +x -x +y -y +z -z
  for(let i=0;i<uv.count;i++){const [u,v]=span[Math.floor(i/4)];uv.setXY(i,uv.getX(i)*u*k,uv.getY(i)*v*k);}
  uv.needsUpdate=true;
  const m=mesh.material as T.MeshStandardMaterial;m.map=surfaceTexture(e.texture!);m.color.set(e.textureTint||'#ffffff');m.needsUpdate=true;
}
const placeholderActor=(parent:T.Object3D,e:Entity)=>{
  const c=e.character;
  box(parent,.5,.6,.25,0,1.3,0,c?.shirt||'#4f7fbf');box(parent,.5,.7,.25,0,.35,0,c?.pants||'#3b4252');
  box(parent,.36,.36,.36,0,1.8,0,c?.skin||'#e0b48a');
};
const shader=new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,fog:false,
  uniforms:{top:{value:new T.Color()},mid:{value:new T.Color()},horizon:{value:new T.Color()},sun:{value:new T.Vector3(-.64,.18,-.86).normalize()}, cloud:{value:new T.Color()}, clouds:{value:.7}, disk:{value:.06}, photo:{value:0}, sky:{value:null as T.Texture|null}, puffy:{value:0},sunHalo:{value:0},sunHaloTint:{value:new T.Color(1,.61,.24)}},
  vertexShader:`varying vec3 point; void main(){point=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`
    varying vec3 point; uniform vec3 top,mid,horizon,sun,cloud,sunHaloTint;uniform float clouds,disk,photo,puffy,sunHalo;uniform sampler2D sky;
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
      if(sunHalo>0.){
        float lowGlow=exp(-r*3.8)*(.35+exp(-abs(d.y)*8.));
        float brightHalo=exp(-r*18.)*2.4;
        color+=sunHaloTint*(lowGlow+brightHalo)*sunHalo;
      }
      // Photo sky (project.skyImage): wrapped round the horizon (mirrored, 3x), photo bottom at the horizon, top near the zenith.
      if(photo>0.){vec2 suv=vec2(atan(d.x,d.z)/6.2831853*3.,clamp(h/.62,0.,1.)*.98+.01);vec3 ph=texture2D(sky,suv).rgb;color=mix(color,ph,photo*smoothstep(-.02,.04,d.y));}
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
// How much of the hemisphere fill the sky reflections replace at env 1 (tuned so a day frame keeps its mean brightness).
const ENV_FILL=.3;
const collisionSurface=new T.MeshBasicMaterial({side:T.DoubleSide});
const collisionAxes=[new T.Vector3(1,0,0),new T.Vector3(0,1,0),new T.Vector3(0,0,1)];
/** Confirm penetration or near-surface clearance after the broad mesh-box check. */
function intersectsCamera(mesh:T.Mesh,point:T.Vector3,clearance:number){
  const surface=new T.Mesh(mesh.geometry,collisionSurface);
  surface.matrixWorld.copy(mesh.matrixWorld);
  const ray=new T.Raycaster();
  let enclosed=0;
  for(const axis of collisionAxes){
    let sides=0;
    for(const sign of [-1,1]){
      ray.set(point,axis.clone().multiplyScalar(sign));
      const hits=ray.intersectObject(surface,false);
      if(hits[0]?.distance<=clearance)return true;
      // A ray through a shared edge can return two triangles at the same distance.
      const crossings=hits.filter((hit,i)=>i===0||hit.distance-hits[i-1].distance>1e-5).length;
      sides+=crossings%2;
    }
    if(sides===2&&++enclosed===2)return true;
  }
  return false;
}

export class Stage {
  cinematicDraw?: (renderer:T.WebGLRenderer,camera:T.PerspectiveCamera)=>boolean;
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
  private skyProbes=new Map<Lighting,T.DataTexture>();
  private collisionAt=-1;
  private collisionCamera?:string;
  private collision='';
  private revision=0;
  private evaluatedTime=0;
  private shadowSignatures=new WeakMap<T.WebGLRenderer,string>();
  private optics=new WeakMap<T.WebGLRenderer,{composer:EffectComposer; bokeh:BokehPass; color:RenderPass; output:OutputPass; bloom:UnrealBloomPass; grade:ShaderPass; vivid:ShaderPass; ao?:GTAOPass; build:string; w:number; h:number}>();
  private filmFocus=5;
  private directions=new WeakMap<Entity,ReturnType<typeof compileCameraDirection>>();
  /** The sampled world-space composition target, used by the render checks. */
  filmAim?:T.Vector3;
  private filmAperture=0;
  showTools=false;
  fx:LookFx={};
  /** What the current shot looks at and from how far (set by the engine each frame; used by follow, rim and dof). */
  fxShot?:{focus:T.Vector3;dist:number};
  setFx(fx:LookFx){
    this.fx=fx;this.revision++;
    this.rim.position.set(7,7,-16);this.rim.target.position.set(0,0,0);
    const lighting=this.lighting;this.lighting=undefined;if(lighting)this.light(lighting);
  }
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
    this.scene.fog=this.fog;this.scene.add(this.sky,this.grid,this.sun,this.sun.target,this.hemi,this.rim,this.rim.target,this.pathGroup,this.rain);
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
  private signature(e:Entity){return JSON.stringify([e.kind,e.asset,e.character,e.color,e.wet,e.ghost,e.ghostParts,(e.ghost||e.ghostParts)&&this.project.grade,e.power,e.modelPart,e.modelHeight,e.outfit,e.outfit&&this.project.assets[e.outfit]?.data,e.hair,e.texture,e.textureTile,e.textureTint,e.texture&&e.s]);}
  sync(project:Project){
    this.revision++;this.project=project;setFaceAtlas(project.faceAtlas);this.evaluation=new Evaluation(project);this.collisionAt=-1;this.directions=new WeakMap();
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
            this.bindSkyReflections(part,model.scene);
            if(model.animations.length)bindModelAnimation(part,model.scene.children[0]||model.scene,model.animations[0]);
            this.invalidate();
          }).catch(err=>{if(this.parts.get(e.id)===part){const msg=`${e.name}: ${String(err.message)}`;this.assetErrors.set(e.id,msg);this.error(msg);}});
        } else {
          const message=`Missing model for “${e.name}”. Reimport its source file or remove the scene object.`;this.assetErrors.set(e.id,message);this.error(message);
        }
      } else if(e.kind!=='group'){
        const mesh=box(part.node,1,1,1,0,.5,0,e.color||(e.kind==='set'?'#8a8f98':'#c9a46a'));
        if(e.texture)textureBox(mesh,e);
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
  private bindSkyReflections(part:Part,root:T.Object3D){
    const reflective=(material:T.Material):material is T.MeshStandardMaterial=>
      material instanceof T.MeshStandardMaterial&&Number.isFinite(material.userData.skyReflection);
    root.traverse(node=>{
      if(!(node instanceof T.Mesh))return;
      const materials=[node.material].flat() as T.Material[];
      if(!materials.some(reflective))return;
      const local=node.userData.localMaterial?materials:materials.map(material=>material.clone());
      node.material=Array.isArray(node.material)?local:local[0];
      node.userData.localMaterial=true;
      for(const material of local.filter(reflective)){
        material.envMapIntensity=T.MathUtils.clamp(material.userData.skyReflection,0,2);
        (part.reflectiveMaterials??=[]).push(material);
      }
    });
    this.updateSkyReflections(part,this.lighting??this.project.lighting);
  }
  private updateSkyReflections(part:Part,lighting:Lighting){
    if(!part.reflectiveMaterials?.length)return;
    let probe=this.skyProbes.get(lighting);
    if(!probe){probe=skyReflection(palettes[lighting]);this.skyProbes.set(lighting,probe);}
    for(const material of part.reflectiveMaterials){
      material.envMap=probe;
      material.needsUpdate=true;
    }
  }
  light(value:Lighting){
    if(value===this.lighting)return;
    this.lighting=value;
    const p=palettes[value],u=this.sky.material.uniforms;
    u.top.value.set(p.top);u.mid.value.set(p.mid);u.horizon.value.set(p.horizon);
    u.cloud.value.set(p.cloud);u.clouds.value=p.clouds;u.disk.value=p.sunDisk;u.puffy.value=p.puffy||0;
    u.sunHalo.value=p.sunHalo??0;
    if(p.sunHaloTint)u.sunHaloTint.value.set(p.sunHaloTint);
    else u.sunHaloTint.value.setRGB(1,.61,.24);
    if(p.sunHalo)u.sun.value.set(...p.position).normalize();
    else u.sun.value.set(-.64,.18,-.86).normalize();
    this.sun.target.position.set(0,0,-3);
    this.sun.position.set(...p.position);this.sun.color.set(p.sun);this.sun.intensity=p.key;
    const shadow=this.sun.shadow.camera,span=p.shadowSpan;
    shadow.left=-(span??18);shadow.right=span??18;shadow.top=span??17;shadow.bottom=-(span??17);
    shadow.far=span?270:75;shadow.updateProjectionMatrix();
    this.hemi.color.set(p.fill);this.hemi.groundColor.set(p.ground);this.hemi.intensity=p.ambient;
    this.rim.color.set(p.rim);this.rim.intensity=p.edge;
    this.fog.color.set(p.haze);this.fog.density=p.fog;
    for(const part of this.parts.values())this.updateSkyReflections(part,value);
    const f=this.fx;
    if(f.env){
      let probe=this.skyProbes.get(value);
      if(!probe){probe=skyReflection(p);this.skyProbes.set(value,probe);}
      this.scene.environment=probe;this.scene.environmentIntensity=f.env;
      this.hemi.intensity=p.ambient*(1-ENV_FILL*f.env);
    }else this.scene.environment=null;
    const lamps=f.practicals?p.practical:1;
    for(const part of this.parts.values())for(const lamp of part.node.children)if(lamp instanceof T.PointLight){
      lamp.userData.power??=lamp.intensity;lamp.intensity=lamp.userData.power*lamps;lamp.visible=lamps>0;
    }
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
      if(part.mixer){
        let local=time;
        if(e.effect){
          const {start,duration,offset=0}=e.effect;
          const elapsed=T.MathUtils.clamp(time-start,0,duration);
          local=offset+(part.animationEnd===undefined?elapsed:elapsed/duration*Math.max(0,part.animationEnd-offset));
        }
        part.mixer.setTime(part.animationEnd===undefined?local:Math.min(local,Math.max(0,part.animationEnd-.000001)));
        for(const fade of part.fades??[]){
          const amount=1-smooth(T.MathUtils.clamp((local-fade.start)/(fade.end-fade.start),0,1));
          fade.node.visible=amount>0;
          for(const {material,opacity} of fade.materials)material.opacity=opacity*amount;
        }
      }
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
    const sample=(e:Entity,start:number,end:number,at=time)=>{
      const parent=this.parts.get(e.id)?.node.parent;
      if(e.direction){
        let direction=this.directions.get(e);
        if(!direction){
          direction=compileCameraDirection(e,e.direction);
          this.directions.set(e,direction);
        }
        const {p,target,r,focal,focus,sensorHeight}=direction(at,start,end,(id,t)=>{
          const actor=this.project.entities.find(node=>node.id===id);
          return actor ? this.evaluation.at(actor,t).p : undefined;
        });
        if(parent&&parent!==this.scene){parent.localToWorld(p);parent.localToWorld(target);}
        const q=e.direction.orientation==='absolute' ? r :
          new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(p,target,new T.Vector3(0,1,0))).multiply(r);
        return {p,q,aim:target,focal,focus,sensorHeight,aperture:e.aperture??0};
      }
      const {p,target,r,focal}=cameraPose(e,this.evaluation,at,start,end);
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
      return {p,q,aim:aim,focal,focus:this.evaluation.at(e,at).focus,sensorHeight:24,aperture:e.aperture||0};
    };
    if(e){
      const raw=sample(e,shot?.start||0,shot?.end||this.project.duration);
      const previous=shot?.transition&&time-shot.start<shot.transition&&!override?this.evaluation.shot(shot.start-.001):undefined;
      const old=this.project.entities.find(x=>x.kind==='camera'&&x.id===previous?.entity);
      if(old&&previous&&shot?.transition){
        const directed=!!(e.direction||old.direction);
        const other=sample(old,previous.start,previous.end,directed ? previous.end : time);
        const a=smooth((time-shot.start)/shot.transition);
        raw.p.lerpVectors(other.p,raw.p,a);
        raw.q.copy(other.q.slerp(raw.q,a));
        raw.focal=T.MathUtils.lerp(other.focal,raw.focal,a);
        if(directed){
          raw.aim.lerpVectors(other.aim,raw.aim,a);
          raw.sensorHeight=T.MathUtils.lerp(other.sensorHeight,raw.sensorHeight,a);
          raw.focus=T.MathUtils.lerp(other.focus,raw.focus,a);
          raw.aperture=T.MathUtils.lerp(other.aperture,raw.aperture,a);
        }
      }
      this.filmAim=e.direction ? raw.aim : undefined;
      this.filmFocus=raw.focus;this.filmAperture=raw.aperture;
      c.position.copy(raw.p);c.quaternion.copy(raw.q);c.fov=verticalFov(raw.focal,raw.sensorHeight);
    }else {this.filmAim=undefined;this.filmAperture=0;c.position.copy(this.editor.position);c.quaternion.copy(this.editor.quaternion);c.fov=49;}
    c.updateProjectionMatrix();c.updateMatrixWorld();return c;
  }
  cameraWarning(time:number,override?:string,exact=false){
    if(!exact&&this.collisionCamera===override&&Math.abs(time-this.collisionAt)<.1)return this.collision;
    this.collisionCamera=override;this.collisionAt=time;this.collision='';
    const c=this.getCamera(time,ratioNumber(this.project.ratio),override);
    const point=c.position;const local=new T.Vector3();
    for(const e of this.project.entities){
      if(e.kind!=='set'&&(!exact||!['actor','model','prop'].includes(e.kind)))continue;
      const n=this.parts.get(e.id)?.node;if(!n?.visible)continue;
      n.traverse(o=>{
        if(this.collision||!(o instanceof T.Mesh)||!o.visible)return;
        if(exact)for(let ancestor=o.parent;ancestor;ancestor=ancestor.parent)if(!ancestor.visible)return;
        if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
        if(o.geometry.boundingBox?.containsPoint(o.worldToLocal(local.copy(point)))&&(!exact||intersectsCamera(o,point,c.near)))
          this.collision=`Camera intersects ${e.name}`;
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
    const far=palettes[this.lighting||this.project.lighting].viewDistance??240;
    const culled:T.PointLight[]=[],frustums=cameras.map(c=>{
      if(c.far!==far){c.far=far;c.updateProjectionMatrix();}c.updateMatrixWorld();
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
    if(this.fx.tone==='agx')renderer.toneMapping=T.AgXToneMapping;
    this.syncSky();
    camera.far=palettes[this.lighting||this.project.lighting].viewDistance??240;
    camera.updateProjectionMatrix();this.sky.scale.setScalar(camera.far/240);this.sky.position.copy(camera.position);this.updateRain(camera);
    this.frameOutdoorShadow(camera);
    renderer.shadowMap.needsUpdate=true;renderer.render(this.scene,camera);
  }
  private frameOutdoorShadow(camera:T.PerspectiveCamera){
    const p=palettes[this.lighting||this.project.lighting];
    if(!p.shadowSpan){
      // fx.follow: the fixed 36 m box around the origin becomes a box around the subject: 14 m on close shots, 24 m on
      // mediums, 36 m on wides. Sets placed away from the origin get shadows, and close shots get 2.5x the detail.
      const shot=this.fxShot;
      if(!this.fx.follow||!shot)return '';
      const span=shot.dist<4.5?7:shot.dist<10?12:18,shadow=this.sun.shadow.camera;
      if(shadow.right!==span){shadow.left=shadow.bottom=-span;shadow.right=shadow.top=span;shadow.updateProjectionMatrix();}
      const step=span/8,x=Math.round(shot.focus.x/step)*step,z=Math.round(shot.focus.z/step)*step;
      this.sun.target.position.set(x,0,z);
      this.sun.position.set(x+p.position[0],p.position[1],z+p.position[2]);
      return x+','+z+','+span;
    }
    const direction=camera.getWorldDirection(new T.Vector3());
    const ahead=T.MathUtils.clamp(camera.position.y/Math.max(-direction.y,.075),12,p.shadowSpan*.92);
    const round=(coordinate:number)=>Math.round(coordinate/8)*8;
    const x=round(camera.position.x+direction.x*ahead),z=round(camera.position.z+direction.z*ahead);
    this.sun.target.position.set(x,0,z);
    this.sun.position.set(x+p.position[0],p.position[1],z+p.position[2]);
    return x+','+z;
  }
  draw(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera){
    applyGrade(renderer,this.project.grade||'Film',this.lighting||this.project.lighting);
    if(this.fx.tone==='agx')renderer.toneMapping=T.AgXToneMapping;
    this.syncSky();
    const viewDistance=palettes[this.lighting||this.project.lighting].viewDistance??240;
    if(camera.far!==viewDistance){camera.far=viewDistance;camera.updateProjectionMatrix();}
    this.sky.scale.setScalar(viewDistance/240);
    this.sky.position.copy(camera.position);
    this.updateRain(camera);
    renderer.shadowMap.autoUpdate=false;
    const signature=[this.revision,this.evaluatedTime,this.sun.shadow.mapSize.x,this.lighting,this.frameOutdoorShadow(camera)].join();
    if(this.gizmo.dragging||this.shadowSignatures.get(renderer)!==signature){
      renderer.shadowMap.needsUpdate=true;this.shadowSignatures.set(renderer,signature);
    }
    const hollywood=this.project.grade==='Hollywood',ref=this.project.grade==='Reference',glow=this.project.grade==='Night Glow'||ref;
    const f=this.fx,shot=this.fxShot,p=palettes[this.lighting||this.project.lighting];
    if(f.rim&&shot){
      // behind the subject as the camera sees it, low, on the side away from the sun: an edge on hair and shoulders
      const ahead=camera.getWorldDirection(new T.Vector3()).setY(0).normalize(),right=new T.Vector3(-ahead.z,0,ahead.x);
      const side=right.x*p.position[0]+right.z*p.position[2]>0?-1:1;
      this.rim.target.position.copy(shot.focus);
      this.rim.position.copy(shot.focus).addScaledVector(ahead,10).addScaledVector(right,side*5);this.rim.position.y+=3.2;
      this.rim.intensity=p.edge+f.rim*Math.max(.7,p.key*.5);
    }
    if(this.cinematicDraw?.(renderer,camera))return;
    // depth of field: full on close shots, fading out by 7 m (the references blur the background in 4 shots of 10)
    const blur=f.dof&&shot&&camera===this.film?f.dof*T.MathUtils.clamp((7-shot.dist)/3.5,0,1):0;
    const aperture=blur>0?blur:this.filmAperture;
    if(camera!==this.film||(aperture<=0&&!hollywood&&!glow)||(renderer===this.renderer&&this.project.quality==='Eco')){
      const culled=f.cull?this.cullLights([camera]):[];
      renderer.render(this.scene,camera);this.restoreLights(culled);return;
    }
    let passes=this.optics.get(renderer);
    const build=`${!!f.aa}|${!!f.ao}`;
    if(passes&&passes.build!==build){this.release(renderer);passes=undefined;}
    if(!passes){
      const size=renderer.getDrawingBufferSize(new T.Vector2());
      const composer=new EffectComposer(renderer,f.aa?new T.WebGLRenderTarget(size.x,size.y,{type:T.HalfFloatType,samples:4}):undefined);
      const color=new RenderPass(this.scene,camera);
      const bokeh=new BokehPass(this.scene,camera,{focus:this.filmFocus,aperture:.002,maxblur:.011});
      // Hollywood: soft highlight bloom (halation) before tone mapping, then the grade in display space.
      const bloom=new UnrealBloomPass(new T.Vector2(256,256),.12,.4,.92);
      const output=new OutputPass();
      const grade=new ShaderPass(hollywoodShader);
      const vivid=new ShaderPass(vividShader);
      const ao=f.ao?new GTAOPass(this.scene,camera,size.x,size.y):undefined;
      composer.addPass(color);if(ao)composer.addPass(ao);composer.addPass(bokeh);composer.addPass(bloom);composer.addPass(output);composer.addPass(grade);composer.addPass(vivid);
      passes={composer,bokeh,color,output,bloom,grade,vivid,ao,build,w:0,h:0};this.optics.set(renderer,passes);
    }
    const surface=renderer.domElement;
    if(passes.w!==surface.width||passes.h!==surface.height){
      passes.w=surface.width;passes.h=surface.height;
      passes.composer.setPixelRatio(1);passes.composer.setSize(surface.width,surface.height);
    }
    passes.bokeh.enabled=aperture>0;
    if(blur>0){
      // the kit's depth of field (roblox-shorts kit/30_post.js): aperture eases off with distance so a far subject stays sharp
      const focus=camera.position.distanceTo(shot!.focus),u=passes.bokeh.materialBokeh.uniforms;
      u.focus.value=focus;u.aperture.value=.0015*blur/Math.max(.6,focus*.12);u.maxblur.value=.012*blur;
    }else{
    passes.bokeh.materialBokeh.uniforms.focus.value=this.filmFocus;
    passes.bokeh.materialBokeh.uniforms.aperture.value=this.filmAperture*.004;passes.bokeh.materialBokeh.uniforms.maxblur.value=.011;
    }
    if(passes.ao){
      passes.ao.blendIntensity=f.ao!;
      passes.ao.updateGtaoMaterial({radius:.45,distanceExponent:1.2,thickness:1,scale:1.1,samples:8,distanceFallOff:1,screenSpaceRadius:false});
    }
    passes.bloom.enabled=hollywood||glow;passes.grade.enabled=hollywood;passes.vivid.enabled=glow;
    // Night Glow (user's reference look): selective bloom in Blue Night scenes only, threshold high so only the ghosts and
    // lamps glow; .75 strength washed everything white (user, 2026-12-02). Other scenes get the gentle Hollywood halation.
    const blue=glow&&(this.lighting||this.project.lighting).startsWith('Blue Night');
    const tweak=ref?f.grade:undefined;   // fx.grade only reshapes the Reference grade
    if(tweak?.exposure)renderer.toneMappingExposure*=tweak.exposure;
    passes.bloom.strength=blue?.32:ref?tweak?.bloom??referenceGrade.bloom:.12;passes.bloom.radius=blue?.4:.4;passes.bloom.threshold=blue?.97:.92;
    const vu=passes.vivid.uniforms,gu={...gradeUniforms(this.project.grade??'Film'),...tweak};
    vu.vibrance.value=gu.vibrance;vu.saturation.value=gu.saturation;vu.contrast.value=gu.contrast;vu.black.value=gu.black;vu.white.value=gu.white;vu.warm.value=tweak?.warm??0;
    const u=passes.grade.uniforms;
    u.time.value=this.evaluatedTime;u.aspect.value=surface.width/surface.height;u.resolution.value=Math.min(surface.width,surface.height);
    const culled=f.cull?this.cullLights([camera]):[];
    passes.composer.render(0);this.restoreLights(culled);
  }
  release(renderer:T.WebGLRenderer){
    const passes=this.optics.get(renderer);
    if(passes){
      passes.ao?.dispose();passes.bokeh.dispose();passes.bloom.dispose();passes.grade.dispose();passes.output.dispose();passes.color.dispose();passes.composer.dispose();
      this.optics.delete(renderer);
    }
  }
  dispose(){for(const part of this.parts.values())this.disposePart(part);for(const probe of this.skyProbes.values())probe.dispose();this.skyProbes.clear();this.controls.dispose();this.gizmo.dispose();this.renderer.dispose();this.renderer.forceContextLoss();}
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
