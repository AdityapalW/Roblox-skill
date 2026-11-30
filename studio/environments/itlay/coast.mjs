import * as T from 'three';
import {png} from './materials.mjs';

const seaLevel = -1.34;
const beachEdge = [[34,20],[41,21.5],[49,25],[58,26.8],[67,26.2],[76,23.5],[85,20]];
const pathEdge = [[24,19],[34,16],[43,15.7],[53,16.7],[63,17.2],[74,16.7],[85,15.2],[93,16.2]];
const seaBlue = '#257e9a';

function strip(inner, outer, innerY, outerY) {
  const positions = [], uv = [], indices = [];
  inner.forEach(([x,z],i)=>{
    positions.push(x,innerY,z,outer[i][0],outerY,outer[i][1]);
    uv.push(x/3,-z/3,outer[i][0]/3,-outer[i][1]/3);
    const n = 2*i;
    if(i)indices.push(n-2,n-1,n,n,n-1,n+1);
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function addBeach(beach,{mesh,box,lamp,group,rnd}) {
  const dryEdge = beachEdge.map(([x,z])=>[x,z-1.65]);
  const cut = beachEdge.map(([x,z])=>[x,z+1.1]);
  const back = beachEdge.map(([x])=>{
    const i=pathEdge.findIndex(([end])=>end>=x);
    const [ax,az]=pathEdge[i-1], [bx,bz]=pathEdge[i];
    return [x,T.MathUtils.lerp(az,bz,(x-ax)/(bx-ax))+1.7];
  });
  mesh(beach,strip(back,dryEdge,-.22,-.94),'#e6c894|sand');
  mesh(beach,strip(dryEdge,cut,-.94,-1.57),'#b3946c|sand');
  const promenade = group('Beach promenade',beach);
  const north = pathEdge.map(([x,z])=>[x,z-1.65]);
  const south = pathEdge.map(([x,z])=>[x,z+1.65]);
  mesh(promenade,strip(north,south,.22,.22),'#b5b1a5');
  // Both faces of the retaining wall descend below the waterline.
  mesh(promenade,strip(south,south.map(([x,z])=>[x,z+.36]),.22,-1.63),'#b1b3ac|greyrock');
  mesh(promenade,strip(north.map(([x,z])=>[x,z-.36]),north,-1.63,.22),'#b1b3ac|greyrock');
  for(let i=0;i<south.length-1;i++){
    if(i===2)continue;
    const [x,z]=south[i],[xx,zz]=south[i+1];
    const length=Math.hypot(xx-x,zz-z);
    const angle=Math.atan2(xx-x,zz-z);
    box(promenade,.055,.07,length,(x+xx)/2,1.19,(z+zz)/2,'#292e2d',[0,angle,0]);
    for(let d=0;d<length;d+=1.7)box(promenade,.06,.98,.06,x+(xx-x)*d/length,.71,z+(zz-z)*d/length,'#292e2d');
  }
  for(const i of [1,3,5,7]) {
    const stand = group('Promenade lamp',promenade);
    stand.position.y=.22;
    lamp(stand,pathEdge[i][0],pathEdge[i][1]-.8);
  }
  for(let i=0;i<4;i++)box(promenade,3,.19,.42,47,.127-i*.175,17.48+i*.36,'#b5b1a5');
  for(let i=0;i<42;i++){
    const t=rnd(),side=t<.54,x=side?33+rnd()*10:76+rnd()*12,z=17+rnd()*(side?7:8);
    const r=.23+rnd()**2*1.42;
    const rock=mesh(beach,new T.IcosahedronGeometry(r,0),['#a9abaa|greyrock','#92989a|greyrock','#c0c0b7|greyrock'][i%3],[x,-.99+r*.18,z],[rnd()*.5,rnd()*6,rnd()*.5]);
    rock.scale.set(1+rnd()*.55,.55+rnd()*.6,.7+rnd()*.6);
  }
  mesh(beach,new T.IcosahedronGeometry(2.1,1),'#a9abaa|greyrock',[83,-.52,25],[.22,.36,-.15]).scale.set(1.45,1,1.1);
}

function distanceToEdge(x,z,i) {
  const [ax,az]=beachEdge[i],[bx,bz]=beachEdge[i+1];
  const dx=bx-ax,dz=bz-az;
  const t=T.MathUtils.clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);
  return Math.hypot(x-ax-t*dx,z-az-t*dz);
}

export function addSea(harbor,mesh) {
  const axis=(min,max)=>Array.from({length:(max-min)/2+1},(_,i)=>min+i*2);
  const xs=[-1400,...axis(8,106),1400];
  const zs=[-1200,...axis(0,54),1200];
  const positions=[],colors=[],uv=[],indices=[];
  const deep=new T.Color('#247187'), shallow=new T.Color('#56a697'), foam=new T.Color('#baded2');
  for(let j=0;j<zs.length;j++)for(let i=0;i<xs.length;i++){
    const x=xs[i],z=zs[j];
    positions.push(x,seaLevel,z);
    uv.push(x/17,-z/17);
    let distance=Infinity;
    for(let k=0;k<beachEdge.length-1;k++)distance=Math.min(distance,distanceToEdge(x,z,k));
    const tint=deep.clone().lerp(shallow,Math.exp(-((distance/9)**2)));
    const wash=(.52+.25*Math.sin(x*1.41+z*.71)+.14*Math.cos(x*.4-z*2.3))*Math.exp(-((distance/1.45)**2));
    tint.lerp(foam,wash);
    colors.push(tint.r,tint.g,tint.b);
    const n=j*xs.length+i;
    if(i&&j)indices.push(n-xs.length-1,n-1,n-xs.length,n-xs.length,n-1,n);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const sea=mesh(harbor,geo,seaBlue);
  sea.material.color.set('#ffffff');
  sea.material.vertexColors=true;
}

export function embedSea(gltf) {
  // Integer spatial frequencies make the capillary normal map tile seamlessly.
  const tau=Math.PI*2/192;
  const wave=(x,y)=>Math.sin(tau*(3*x+7*y)+1.2*Math.sin(tau*(2*x-3*y)))
    +.36*Math.sin(tau*(9*x-13*y)+.9*Math.cos(tau*(3*x+2*y)))
    +.16*Math.sin(tau*(14*x+23*y)+Math.sin(tau*(4*x-3*y)));
  const normal=png(192,192,(x,y)=>{
    const n=new T.Vector3((wave(x-1,y)-wave(x+1,y))*.6,(wave(x,y+1)-wave(x,y-1))*.6,1).normalize();
    return n.toArray().map(v=>Math.round((v*.5+.5)*255));
  });
  gltf.images=[{uri:`data:image/png;base64,${normal.toString('base64')}`}];
  gltf.samplers=[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}];
  gltf.textures=[{sampler:0,source:0}];
  const material=gltf.materials.find(m=>m.name.startsWith(seaBlue));
  material.normalTexture={index:0,scale:.7};
  material.pbrMetallicRoughness.roughnessFactor=.22;
  material.pbrMetallicRoughness.metallicFactor=.06;
}
