import * as T from 'three';

// Wardrobe: the outfits that cast/<id>/preview.ts, cast/npcs/lineup.ts and cast/jobs/* build are exported inside each
// cast GLB as plain (non-bone) groups parented to the R6 body bones of the rigged base (Assets/Cast/roblox_rmen_base.glb
// or roblox_women_base.glb): torso, both arms, both legs. Hair and the face decal stay with the wearer.
// A donor can add accessories by naming its direct Head children wardrobe-head-*. Both bases share the
// same bone layout in character units (within ~0.07), so body outfits transfer between either base.
type Slot = 'torso'|'leftArm'|'rightArm'|'leftLeg'|'rightLeg'|'head';
const slots: Record<Slot,RegExp> = {torso:/^Torso/i,leftArm:/^Left_?Arm/i,rightArm:/^Right_?Arm/i,leftLeg:/^Left_?Leg/i,rightLeg:/^Right_?Leg/i,head:/^Head/i};

function bones(model:T.Object3D){
  const found = new Map<Slot,T.Bone>();
  model.traverse(o=>{
    if(!(o as T.Bone).isBone||/_end/i.test(o.name))return;
    for(const [slot,pattern] of Object.entries(slots) as [Slot,RegExp][])if(!found.has(slot)&&pattern.test(o.name))found.set(slot,o as T.Bone);
  });
  return found;
}
// The exported character root (child of the glTF 'AuxScene'): its space is the shared "character units".
function characterRoot(torso:T.Object3D){
  let o:T.Object3D = torso;
  while(o.parent&&o.parent.name!=='AuxScene'&&o.parent.parent)o = o.parent;
  return o.parent?.name==='AuxScene'?o:torso.parent!;
}
const clothes = (bone:T.Object3D) => bone.children.filter(c=>!(c as T.Bone).isBone);
const headAccessory = (piece:T.Object3D) => piece.name.startsWith('wardrobe-head-');
const skinned = (model:T.Object3D) => {const list:T.SkinnedMesh[]=[];model.traverse(o=>{if((o as T.SkinnedMesh).isSkinnedMesh)list.push(o as T.SkinnedMesh);});return list;};

/** Puts the donor's outfit on the wearer. Both are rigged cast models in rest pose. Mutates the wearer only. */
export function dress(wearer:T.Object3D, donor:T.Object3D){
  wearer.updateMatrixWorld(true);donor.updateMatrixWorld(true);
  const wb = bones(wearer), db = bones(donor);
  const wTorso = wb.get('torso'), dTorso = db.get('torso');
  if(!wTorso||!dTorso)throw new Error('This outfit needs an R6 rigged cast model.');
  const wRoot = characterRoot(wTorso), dRoot = characterRoot(dTorso);
  const toW = wRoot.matrixWorld, fromD = dRoot.matrixWorld.clone().invert();
  for(const slot of Object.keys(slots) as Slot[]){
    const target = wb.get(slot), source = db.get(slot);
    if(!target||!source)continue;
    const outfitPieces = (bone:T.Bone) => slot==='head'?clothes(bone).filter(headAccessory):clothes(bone);
    for(const old of outfitPieces(target))old.removeFromParent();
    // Pieces keep their character-space place: both bases have the same body surface (bounds within 0.02), only the bone
    // pivots differ (shoulders ~0.03), so the clothes sit on the body as authored and rotate about the wearer's joint.
    const inBone = target.matrixWorld.clone().invert();
    for(const piece of outfitPieces(source)){
      const copy = piece.clone(true);
      const rel = fromD.clone().multiply(piece.matrixWorld);
      inBone.clone().multiply(toW).multiply(rel).decompose(copy.position,copy.quaternion,copy.scale);
      target.add(copy);
    }
  }
  // Body colours: on the women base the skinned legs and torso carry the pants and top colours. Same base → copy the
  // donor's body materials; different base → show the wearer's skin (the new clothes cover the rest).
  const wBody = skinned(wearer), dBody = skinned(donor);
  const color = (m:T.Material|T.Material[]) => Array.isArray(m)?'':(m as T.MeshStandardMaterial).color?.getHexString()||'';
  const skin = wBody[0]?.material, donorSkin = dBody[0]&&color(dBody[0].material);
  if(!skin||Array.isArray(skin))return;
  const sameBase = wBody.length===dBody.length&&wBody.every((m,i)=>m.name===dBody[i].name);
  // The torso body mesh can peek out at the shoulder seams of clothes cut for the other base, so it takes the colour
  // of the outfit's main torso piece instead of skin.
  const top = largest(clothes(db.get('torso')!));
  const inv = wRoot.matrixWorld.clone().invert();
  wBody.forEach((mesh,i)=>{
    const theirs = dBody[i]?.material;
    if(sameBase&&theirs&&!Array.isArray(theirs)&&color(theirs)!==donorSkin&&color(theirs)!=='ffffff')mesh.material = theirs;
    else if(color(mesh.material)==='ffffff')return;
    else if(!sameBase&&top&&isTorso(mesh,inv))mesh.material = top;
    else mesh.material = skin;
  });
  // The men base is one white body mesh painted with vertex colours (skin, top, trousers). Same base → the donor's
  // colours with the wearer's skin swapped in; other base → skin wherever the wearer's old clothes were painted.
  const painted = wBody.find(m=>m.geometry.attributes.color);
  if(!painted)return;
  const wSkin = (skin as T.MeshStandardMaterial).color, dSkin = (dBody[0]?.material as T.MeshStandardMaterial|undefined)?.color;
  const geometry = painted.geometry.clone();painted.geometry = geometry;painted.userData.localGeometry = true; // shared with the model cache
  const colors = geometry.attributes.color as T.BufferAttribute;
  const theirs = sameBase?dBody.find(m=>m.name===painted.name)?.geometry.attributes.color as T.BufferAttribute|undefined:undefined;
  const near = (a:T.BufferAttribute,i:number,c:T.Color) => Math.abs(a.getX(i)-c.r)+Math.abs(a.getY(i)-c.g)+Math.abs(a.getZ(i)-c.b)<.03;
  for(let i=0;i<colors.count;i++){
    if(theirs&&theirs.count===colors.count&&dSkin){
      if(near(theirs,i,dSkin))colors.setXYZ(i,wSkin.r,wSkin.g,wSkin.b);
      else colors.setXYZ(i,theirs.getX(i),theirs.getY(i),theirs.getZ(i));
    }else if(!near(colors,i,wSkin))colors.setXYZ(i,wSkin.r,wSkin.g,wSkin.b);
  }
  colors.needsUpdate = true;
}
// Material of the biggest mesh among the given clothes (the shirt body itself, not trims or decals).
function largest(pieces:T.Object3D[]){
  let best:T.Material|undefined, size = 0;
  for(const piece of pieces)piece.traverse(o=>{
    const m = o as T.Mesh;
    if(!m.isMesh||Array.isArray(m.material)||(m.material as T.MeshBasicMaterial).transparent)return;
    const s = new T.Box3().setFromObject(m).getSize(new T.Vector3()), v = s.x*s.y*s.z;
    if(v>size){size = v;best = m.material;}
  });
  return best;
}
// A skinned body part spanning the trunk only (not the head, an arm, a leg or the whole one-piece body).
function isTorso(mesh:T.SkinnedMesh, inv:T.Matrix4){
  const b = new T.Box3().setFromObject(mesh,true).applyMatrix4(inv);
  return Math.abs(b.min.x+b.max.x)<.2&&b.max.x-b.min.x<1.6&&b.min.y>1&&b.max.y<3;
}

/** Hair on the head bone (everything there except the face decal and see-through decals such as glasses):
 *  tint it, e.g. grey for an old self, or hide it so a hat or a wig prop can sit on the head. */
export function restyle(model:T.Object3D, hair:{color?:string; hidden?:boolean; cut?:boolean}){
  let head:T.Object3D|undefined;
  model.traverse(o=>{if(!head&&(o as T.Bone).isBone&&/^Head/i.test(o.name)&&!/_end/i.test(o.name))head=o;});
  if(!head)return;
  const tint = hair.color?new T.Color(hair.color):undefined;
  const hairMeshes:T.Mesh[] = [];
  for(const group of clothes(head).filter(piece=>!headAccessory(piece)))group.traverse(o=>{
    const mesh = o as T.Mesh;
    if(!mesh.isMesh||mesh.name==='face'||/glass|lens|eye|mouth|brow/i.test(mesh.name+' '+(mesh.parent?.name||'')))return;
    const material = mesh.material as T.MeshStandardMaterial;
    if(Array.isArray(material)||material.transparent)return;
    hairMeshes.push(mesh);
    if(hair.hidden){mesh.visible = false;return;}
    if(tint){
      // Materials are shared with the model cache: give this actor its own, flat-tinted copy.
      mesh.material = new T.MeshStandardMaterial({color:tint,roughness:material.roughness??.8,normalMap:material.normalMap||null});
      mesh.userData.localMaterial = true;
    }
  });
  if(hair.cut&&!hair.hidden&&hairMeshes.length)cutStripe(model,head,hairMeshes);
}

/** The accidental haircut: the hair's own triangles are removed along a stripe through the middle, front to back,
 *  over the top half of the hair, so the scalp shows through. Measured in world space while the model is at rest
 *  (upright, facing +Z); each mesh gets its own trimmed copy of the geometry. */
function cutStripe(model:T.Object3D, _head:T.Object3D, hair:T.Mesh[]){
  model.updateWorldMatrix(true,true);
  const box = new T.Box3();
  for(const mesh of hair)box.expandByObject(mesh,true);
  if(box.isEmpty())return;
  const size = box.getSize(new T.Vector3()), cx = box.getCenter(new T.Vector3()).x;
  const half = size.x * .11, floor = box.max.y - size.y * .5;
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for(const mesh of hair){
    const source = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    const pos = source.getAttribute('position'), keep:number[] = [];
    for(let t = 0; t < pos.count; t += 3){
      a.fromBufferAttribute(pos, t).applyMatrix4(mesh.matrixWorld);
      b.fromBufferAttribute(pos, t + 1).applyMatrix4(mesh.matrixWorld);
      c.fromBufferAttribute(pos, t + 2).applyMatrix4(mesh.matrixWorld);
      const x = (a.x + b.x + c.x) / 3, y = (a.y + b.y + c.y) / 3;
      if(!(Math.abs(x - cx) < half && y > floor))keep.push(t, t + 1, t + 2);
    }
    if(keep.length === pos.count)continue;
    const trimmed = new T.BufferGeometry();
    for(const [name, attr] of Object.entries(source.attributes)){
      const src = attr as T.BufferAttribute, out = new Float32Array(keep.length * src.itemSize);
      keep.forEach((v, k) => {for(let j = 0; j < src.itemSize; j++)out[k * src.itemSize + j] = src.getComponent(v, j);});
      trimmed.setAttribute(name, new T.BufferAttribute(out, src.itemSize, src.normalized));
    }
    mesh.geometry = trimmed;mesh.userData.localGeometry = true;
  }
}
