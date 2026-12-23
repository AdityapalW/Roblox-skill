import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {readFileSync} from 'node:fs';
export const print=new T.MeshStandardMaterial({name:'Printed wrappers',roughness:.43,side:T.DoubleSide});
export function tile(geometry,id){
  const uv=geometry.attributes.uv;
  for(let j=0;j<uv.count;j++)uv.setXY(j,(id%4+.008+.984*uv.getX(j))/4,(Math.floor(id/4)+.008+.984*(1-uv.getY(j)))/4);
  return geometry;
}
export async function packed(root){
  const exporter=new GLTFExporter();
  exporter.register(writer=>({afterParse(){
    const doc=writer.json;
    const data=readFileSync(new URL('labels.png',import.meta.url));
    doc.images=[{uri:'data:image/png;base64,'+data.toString('base64')}];
    doc.textures=[{source:0}];
    doc.materials.find(m=>m.name===print.name).pbrMetallicRoughness.baseColorTexture={index:0};
  }}));
  return Buffer.from(await exporter.parseAsync(root,{binary:true}));
}
