import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { T } from '../../../tools/asset-kit.mjs';
import { OURS, STUDIO } from '../../../tools/library.mjs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const parkedVehicles = [
  { id:'suv-range-rover-sport', x:-2.6, z:26, yaw:.25, scale:.81, roof:1.69 },
  { id:'suv-escalade', x:5.65, z:7.8, yaw:-.37, scale:.76, roof:1.78 },
  { id:'suv-range-rover-sport', x:27, z:28, yaw:.62, scale:.74, roof:1.56 },
];

function pack(doc, bin) {
  const raw = Buffer.from(JSON.stringify(doc));
  const json = Buffer.concat([raw,Buffer.alloc((4-raw.length%4)%4,32)]);
  const head = Buffer.alloc(20);
  head.writeUInt32LE(0x46546c67); head.writeUInt32LE(2,4);
  head.writeUInt32LE(head.length+json.length+bin.length,8);
  head.writeUInt32LE(json.length,12); head.writeUInt32LE(0x4e4f534a,16);
  return Buffer.concat([head,json,bin]);
}

export async function addVehicles(set) {
  const library = join(STUDIO,'public/props/red-dragon');
  const folder = join(OURS,'sets/dead-town');
  for (const [i, car] of parkedVehicles.entries()) {
    const source = readFileSync(join(library, car.id+'.glb'));
    const jsonEnd = 20+source.readUInt32LE(12);
    const doc = JSON.parse(source.subarray(20,jsonEnd));
    const bin = source.subarray(jsonEnd);
    for (const material of doc.materials ?? []) {
      const name = material.name ?? '';
      delete material.emissiveTexture;
      material.emissiveFactor = [0,0,0];
      if(material.extensions) delete material.extensions.KHR_materials_emissive_strength;
      // Rusted through (owner, 2026-12-11: the line says the cars rust where they were parked). Each car a different rust.
      const pbr=material.pbrMetallicRoughness ??= {};
      const rust=[[.17,.085,.045],[.13,.065,.04],[.19,.105,.055]][i];   // dark brown rust (linear colour; brighter values came out orange)
      const dull=(rgb,rough=1,metal=0)=>{ pbr.baseColorFactor=[...rgb,pbr.baseColorFactor?.[3] ?? 1]; pbr.roughnessFactor=rough; pbr.metallicFactor=metal; };
      if (/clearcoat|black pearl/i.test(name)) { dull(rust); if(material.extensions) delete material.extensions.KHR_materials_clearcoat; }
      else if (/chrome|aluminium|brake rotor/i.test(name)) dull([rust[0]*.62,rust[1]*.7,rust[2]*.8],.92,.15);
      else if (/wheel graphite|caliper|badge/i.test(name)) dull([.15,.09,.06],.95,.1);
      else if (/LED|dash display/i.test(name)) dull([.17,.15,.12],.9);
      else if (/glass|windshield/i.test(name)) { pbr.baseColorFactor=[.2,.19,.15,.9]; pbr.roughnessFactor=.85; }
      else if (/black trim|grille/i.test(name)) dull([.07,.05,.04],1);
    }
    const scene = doc.scenes[doc.scene ?? 0];
    const q = new T.Quaternion().setFromAxisAngle(T.Object3D.DEFAULT_UP,car.yaw);
    const index = doc.nodes.length;
    doc.nodes.push({name:'Dead Town parked '+car.id,children:scene.nodes,
      translation:[car.x,.028,car.z], rotation:q.toArray(), scale:Array(3).fill(car.scale)});
    scene.nodes = [index];
    const file = `parked-${i+1}-${car.id}.glb`;
    const placed = pack(doc,bin);
    // Read a geometry-only copy for accurate bounds. The placed GLB retains the original textures, with dormant lamps and dulled paint.
    delete doc.images; delete doc.textures; delete doc.samplers;
    for (const mesh of doc.meshes) for (const primitive of mesh.primitives) delete primitive.material;
    delete doc.materials; delete doc.extensionsUsed; delete doc.extensionsRequired;
    const probe = pack(doc,bin);
    const result = await new GLTFLoader().parseAsync(probe.buffer.slice(probe.byteOffset,probe.byteOffset+probe.byteLength),'');
    const bounds = new T.Box3().setFromObject(result.scene,true);
    writeFileSync(join(folder,file),placed);
    set.models.push({file,bounds:{ min:bounds.min.toArray(),max:bounds.max.toArray() }});
  }
  writeFileSync(join(folder,'set.json'),JSON.stringify(set,null,1)+'\n');
}
