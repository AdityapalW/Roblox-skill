import {readFile} from 'node:fs/promises';
import {deflateSync} from 'node:zlib';

// Poly Haven CC0 color and OpenGL normal maps, bundled into the model.
// [asset, meters per texture repeat, normal strength]. `louvre` is generated below, not a photo.
const materials = {
  cobbles: ['cobblestone_floor_04', 3.65, 1.15],
  plaster: ['rough_plaster_03', 2.8, .6],
  roof: ['clay_roof_tiles_03', 2.1, .85],
  timber: ['brown_planks_04', 2.4, .65],
  rock: ['rock_05', 4, 1],
  greyrock: ['rock_05', 2.2, 1.25],
  rubble: ['cobblestone_floor_04', 2.4, 1.4],
  sand: [null, 2.3, 0],
  louvre: [null, .19, 0],
};

const plaster = ['#eee5cf','#d5896f','#a9bea8','#e4b36a','#e5b86f','#b0bec6','#c48673','#bfd2aa','#d49785','#e2bd7c',
  '#dfa386','#e7ddc1','#dfb57c','#edc9a2','#e7ddc8','#d9b08f','#e9dfc7','#e8b79c','#dfcaa6','#e6d6b7','#c4b59c','#e9dfbe',
  // Brighter Ligurian palette used by the 2026-11-26 colour pass.
  '#f3e7c9','#ec9a7c','#f2d27a','#e9a6a2','#f0c27a','#a8c8dc','#e58e72','#c9dfa6','#ef9f95','#f3dc94','#f0cf72','#f2b9a5','#f4ead2'];

// Material names are `${color}-${metal}` or `${color}-${metal}-${surface}`.
export function surface(name) {
  const [color,,tag] = name.split('-');
  if (tag && materials[tag]) return tag;
  if (['#b5b1a5','#9a9288'].includes(color)) return 'cobbles';
  if (['#ae5135', '#bf6844'].includes(color)) return 'roof';
  if (['#77543d', '#8a7b64', '#9c8c72', '#675646', '#927354', '#a38664'].includes(color)) return 'timber';
  if (['#8c8275', '#a49680'].includes(color)) return 'rock';
  if (plaster.includes(color)) return 'plaster';
}

export function projectUV(geometry, name) {
  const [, meters] = materials[name];
  const {position, normal, uv} = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i);
    const horizontal = Math.abs(ny) >= Math.max(Math.abs(nx), Math.abs(nz));
    const side = Math.abs(nx) > Math.abs(nz);
    const u = horizontal || !side ? x : -z;
    const v = horizontal ? -z : y;
    uv.setXY(i, u / meters, v / meters);
  }
}

// Minimal RGB PNG writer; pixel(x,y) returns 0–255 grey or an RGB triplet.
export function png(width, height, pixel) {
  const raw = Buffer.alloc((width*3+1)*height);
  for (let y=0;y<height;y++) for (let x=0;x<width;x++) {
    const value = pixel(x,y), k = y*(width*3+1)+1+x*3;
    if (Array.isArray(value)) { [raw[k],raw[k+1],raw[k+2]]=value; }
    else raw[k]=raw[k+1]=raw[k+2]=value;
  }
  function chunk(type,data){const body=Buffer.concat([Buffer.from(type),data]);let crc=0xffffffff;for(const byte of body){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}const length=Buffer.alloc(4),tail=Buffer.alloc(4);length.writeUInt32BE(data.length);tail.writeUInt32BE((crc^0xffffffff)>>>0);return Buffer.concat([length,body,tail]);}
  const header=Buffer.alloc(13);header.writeUInt32BE(width,0);header.writeUInt32BE(height,4);header[8]=8;header[9]=2;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}

// One louvre slat per texture repeat: lit top edge, shaded underside. Replaces nine boxes per shutter.
function louvrePNG() {
  return png(8, 32, (x, y) => {
    const t = y / 32;
    return Math.round(255 * (t < .12 ? .42 : t < .22 ? 1 : .98 - (t - .22) * .45));
  });
}

export async function embedMaterials(gltf) {
  const sampler = gltf.samplers.push({magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}) - 1;
  const cache = new Map();
  function sandPNG() {
    return png(128,128,(x,y)=>{
      const grain=Math.imul(x+31,73856093)^Math.imul(y+43,19349663);
      const drift=Math.sin(x*Math.PI/32+Math.cos(y*Math.PI/32))*9;
      return Math.round(224+drift+(grain>>>24)/13-(grain%17===0?39:0));
    });
  }
  async function texture(file) {
    if (cache.has(file)) return cache.get(file);
    const uri = ['louvre','sand'].includes(file)
      ? `data:image/png;base64,${(file==='sand'?sandPNG():louvrePNG()).toString('base64')}`
      : `data:image/jpeg;base64,${(await readFile(new URL(`./materials/${file}.jpg`, import.meta.url))).toString('base64')}`;
    const source = gltf.images.push({uri}) - 1;
    const index = gltf.textures.push({sampler, source}) - 1;
    cache.set(file, index);
    return index;
  }
  for (const [name, [asset, , strength]] of Object.entries(materials)) {
    const users = gltf.materials.filter(material => surface(material.name) === name);
    if (!users.length) continue;
    const color = await texture(asset ? `${asset}-Diffuse` : name);
    const normal = asset ? await texture(`${asset}-nor_gl`) : undefined;
    for (const material of users) {
      const pbr = material.pbrMetallicRoughness;
      if (name !== 'greyrock') pbr.baseColorTexture = {index:color};
      if (normal !== undefined) material.normalTexture = {index:normal,scale:strength};
      // The source pavement and roof maps have their own natural color.
      if (material.name.startsWith('#b5b1a5') || name === 'roof') delete pbr.baseColorFactor;
    }
  }
}
