import * as T from 'three';
import {ghostRegions,type GhostRegion} from './project';

function boneRegion(object?:T.Object3D):GhostRegion {
  for(let node=object;node;node=node.parent??undefined){
    if(!(node instanceof T.Bone))continue;
    if(/^(?:Left|Right)_?(?:Arm|ForeArm|Hand)/i.test(node.name))return 'arms';
    if(/^(?:Left|Right)_?(?:Leg|Foot|Toe)/i.test(node.name))return 'legs';
    if(/^Head/i.test(node.name))return 'head';
    if(/^Torso/i.test(node.name))return 'torso';
  }
  return 'torso';
}

type RegionMesh={mesh:T.Mesh;region:GhostRegion};
type TriangleRun={materialIndex:number;indices:number[]};

// Separate mixed R6 skins by dominant triangle weight. Each piece retains the original
// bones and bind pose, and can use its own material order and shadow mode.
function regions(mesh:T.SkinnedMesh):RegionMesh[]{
  const geometry=mesh.geometry, skin=geometry.getAttribute('skinIndex'), weight=geometry.getAttribute('skinWeight');
  if(!skin||!weight)return [{mesh,region:boneRegion(mesh.parent??undefined)}];

  const boneIndex=mesh.skeleton.bones.map(b=>ghostRegions.indexOf(boneRegion(b)));
  const source=geometry.index;
  const groups=geometry.groups.length?geometry.groups:[{start:0,count:source?.count??skin.count,materialIndex:0}];
  const byRegion=new Map<number,TriangleRun[]>();
  for(const group of groups){
    const stripe=new Map<number,number[]>();
    for(let i=group.start;i+2<group.start+group.count;i+=3){
      const triangle=[i,i+1,i+2].map(k=>source?source.getX(k):k);
      const scores=[0,0,0,0];
      for(const vertex of triangle){
        for(let j=0;j<4;j++){
          const region=boneIndex[skin.getComponent(vertex,j)];
          if(region!==undefined)scores[region]+=weight.getComponent(vertex,j);
        }
      }
      const best=scores.indexOf(Math.max(...scores)), indices=stripe.get(best)??[];
      indices.push(...triangle);stripe.set(best,indices);
    }
    for(const [region,indices] of stripe){
      const runs=byRegion.get(region)??[];
      runs.push({materialIndex:group.materialIndex??0,indices});byRegion.set(region,runs);
    }
  }

  if(byRegion.size<=1){
    const first=byRegion.keys().next().value;
    return [{mesh,region:first===undefined?'torso':ghostRegions[first]}];
  }

  return [...byRegion].map(([index,runs],i)=>{
    const piece=i===0?mesh:mesh.clone(false);
    if(i>0){
      piece.name=mesh.name+'.'+ghostRegions[index];
      mesh.parent?.add(piece);
    }
    piece.geometry=geometry.clone();
    piece.geometry.clearGroups();
    const indices:number[]=[];
    for(const run of runs){
      piece.geometry.addGroup(indices.length,run.indices.length,run.materialIndex);
      // Avoid argument-count limits on long index runs.
      for(const n of run.indices)indices.push(n);
    }
    piece.geometry.setIndex(indices);
    piece.userData.localGeometry=true;
    return {mesh:piece,region:ghostRegions[index]};
  });
}

export function rigRegionMeshes(root:T.Object3D):RegionMesh[]{
  const meshes:T.Mesh[]=[];
  root.traverse(node=>{if(node instanceof T.Mesh)meshes.push(node);});
  return meshes.flatMap(mesh=>mesh instanceof T.SkinnedMesh?regions(mesh):[{mesh,region:boneRegion(mesh.parent??undefined)}]);
}
