// Procedural textures for the school, generated as PNGs at build time (no downloaded images).
import {deflateSync} from 'node:zlib';

// Integer hash -> 0..1, so every texture is deterministic.
const hash = (a, b) => { let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

function png(n, pixel) {
  const raw = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) raw.set(pixel(x, y).map(v => Math.max(0, Math.min(255, Math.round(v)))), y * (n * 3 + 1) + 1 + x * 3);
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    let crc = 0xffffffff;
    for (const byte of body) { crc ^= byte; for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0); }
    const len = Buffer.alloc(4), tail = Buffer.alloc(4); len.writeUInt32BE(data.length); tail.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
    return Buffer.concat([len, body, tail]);
  };
  const header = Buffer.alloc(13); header.writeUInt32BE(n, 0); header.writeUInt32BE(n, 4); header[8] = 8; header[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

// Material name -> one image repeat in metres (at the 2 m character height) and its pixels.
// Neutral surface maps preserve each material's tint when multiplied in the renderer.
function surface(meters, pattern) {
  return {meters, image: () => png(256, (x,y) => {
    const value = pattern(x,y);
    return [value,value,value];
  })};
}
const paint = surface(1.1, (x,y) => 241 + hash(x,y)*12 - hash(x>>3,y>>3)*11);
const rubber = surface(1.8, (x,y) => 217 + hash(x,y)*30 - (hash(x>>1,y>>1)>.93 ? 39 : 0));
const weave = surface(.45, (x,y) => 180 + ((x+y)%2)*30 + hash(x>>2,y>>2)*21);
const metal = surface(.8, (x,y) => 220 + hash(0,y)*22 + hash(x,y)*12);
export const textures = {
  wall:paint, dado:paint, 'cafeteria-cream':paint, 'cafeteria-amber':paint,
  vinyl:rubber, concrete:rubber, 'parking-asphalt':rubber, 'auditorium-carpet':weave,
  'seat-red':weave, 'theater-felt':weave, steel:metal, alu:metal,
  locker:paint, lockerRed:paint, 'gym-bleachers':paint,
  'lab-casework': {meters:1.3,image:()=>png(256,(x,y)=>{
    const v=.94+.045*Math.sin(x*.7+Math.sin(y*.045)*1.7)+hash(x,y)*.07;
    return [203,175,133].map(c=>c*v);
  })},
  'acoustic-slats': {meters: .64,image:()=>png(128,(x,y)=>{
    const v=(x%16<3?.42:1)*(.92+hash(x,y)*.1);
    return [158,112,73].map(c=>c*v);
  })},
  'gym-maple': {meters: 3.2, image: () => png(512, (x,y) => {
    const strip = y >> 4, along = x + Math.floor(hash(strip,71)*127);
    const piece = Math.floor(along/128);
    const variation = .85 + hash(piece%4,strip)*.24;
    const grain = 1 + Math.sin(y*2.1+Math.sin(x*.025+strip)*1.8)*.022 + (hash(x,y)-.5)*.06;
    const seam = y%16===0 || along%128===0 ? .84 : 1;
    return [212,166,105].map(v=>v*variation*grain*seam);
  })},
  'gym-deck': {meters: 1.6, image: () => png(128, (x,y) => {
    const rib = x%16===0 ? .66 : x%16===1 ? .8 : 1;
    return [226,217,193].map(v=>v*rib*(.98+.035*hash(x,y)));
  })},
  'cafeteria-booth': {meters: .45, image: () => png(128, (x,y) => {
    const thread = .86+.14*((x+y)%2)+hash(x>>2,y>>2)*.18;
    const fleck = (x%8<3 && y%8<4) ? .70 : 1;
    return [71,139,139].map(v=>v*thread*fleck);
  })},
  'cafeteria-laminate': {meters: 1.6, image: () => png(256, (x,y) => {
    const grain = .965+.025*Math.sin(y*1.5+Math.sin(x*.024)*1.5)+hash(x,y)*.038;
    return [221,215,200].map(v=>v*grain);
  })},
  'cafeteria-terrazzo': {meters: 2.2, image: () => png(256, (x,y) => {
    const grain = hash(x,y), aggregate = hash(x >> 1, y >> 1);
    const value = 1 + (grain-.5)*.15 + (aggregate>.95?.22:aggregate<.10?-.18:0);
    return [144*value,133*value,119*value];
  })},
    // 0.5 m tiles in pale sky blue and white, as in the reference hallway.
  checker: {meters: 1.0, image: () => png(128, (x, y) => {
    const blue = ((x >> 6) ^ (y >> 6)) & 1;
    const grout = x % 64 === 0 || y % 64 === 0 ? .82 : 1;
    const fleck = .96 + hash(x, y) * .065;
    const wear = .985 + Math.sin(x * .16 + Math.sin(y * .1)) * .015;
    return (blue ? [122, 156, 212] : [232, 235, 240]).map(v => v * grout * fleck * wear);
  })},
  // Drop-ceiling tiles with a faint speckle and a grey grid.
  ceiling: {meters: 1.2, image: () => png(128, (x, y) => {
    if (x < 2 || y < 2) return [168, 172, 184];
    const s = 222 + hash(x, y) * 14; return [s, s + 2, s + 8];
  })},
  // Chunky running-bond brick, 0.4 x 0.2 m bricks.
  brick: {meters: 1.6, image: () => png(128, (x, y) => {
    const row = y >> 4, shifted = x + (row & 1) * 16, col = shifted >> 5;
    if (y % 16 < 2 || shifted % 32 < 2) return [196, 188, 176];
    const k = .86 + hash(row, col & 3) * .28;
    return [168 * k, 74 * k, 56 * k];
  })},
  // Classroom floor planks.
  wood: {meters: 2, image: () => png(128, (x, y) => {
    const plank = y >> 4, k = .88 + hash(plank, 7) * .22, edge = y % 16 === 0 ? .72 : 1, grain = 1 + Math.sin(x * .19 + plank * 3) * .03;
    return [184 * k * edge * grain, 130 * k * edge * grain, 80 * k * edge * grain];
  })},
};

// World-projected UVs so tiles keep their real size on any box face.
export function projectUV(geometry, name) {
  const {meters} = textures[name];
  const {position, normal, uv} = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const nx = Math.abs(normal.getX(i)), ny = Math.abs(normal.getY(i)), nz = Math.abs(normal.getZ(i));
    const [u, v] = ny >= Math.max(nx, nz) ? [x, -z] : nx > nz ? [-z, y] : [x, y];
    uv.setXY(i, u / meters, v / meters);
  }
}

export function embedTextures(gltf) {
  gltf.images ??= []; gltf.textures ??= []; gltf.samplers ??= [];
  for (const [name, {nearest, image}] of Object.entries(textures)) {
    const material = gltf.materials?.find(m => m.name === name);
    if (!material) continue;
    const sampler = gltf.samplers.push({magFilter: nearest ? 9728 : 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497}) - 1;
    const source = gltf.images.push({uri: `data:image/png;base64,${image().toString('base64')}`}) - 1;
    material.pbrMetallicRoughness.baseColorTexture = {index: gltf.textures.push({sampler, source}) - 1};
  }
}
