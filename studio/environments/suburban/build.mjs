// Suburban: a night-time American street for "The Dark"-style stories.
// Fresh procedural geometry, all dimensions in metres, characters assumed ~2 m tall (studio default import height).
// Outputs three models so story-critical pieces stay separate:
//   Suburban.gltf            static street, houses, yards, park, cemetery, two bedrooms
//   Suburban-lamplight.gltf  lantern glass + glow pools for every street lamp (hide this entity for day / "lights out")
//   Streetlight-hero.gltf    the one lamp that acts: Base / Bend (pivot 2.2 m) / Head, with its own glass and pool
import * as T from 'three';
import {mergeGeometries, mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {FontLoader} from 'three/addons/loaders/FontLoader.js';
import {TextGeometry} from 'three/addons/geometries/TextGeometry.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {writeFile, mkdir, readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {deflateSync} from 'node:zlib';

class Reader {readAsDataURL(blob){blob.arrayBuffer().then(b=>{this.result=`data:${blob.type||'application/octet-stream'};base64,${Buffer.from(b).toString('base64')}`;this.onloadend?.();});}}
globalThis.FileReader = Reader;

let seed = 5150;
const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const pick = list => list[Math.floor(rnd() * list.length)];

// ---------- materials ----------
// Name prefix decides the post-export treatment: "siding"/"shingle" get the board texture, "glow" is emissive.
const mats = new Map();
function mat(name, color, extra = {}) {
  const id = `${name}-${color}`;
  if (!mats.has(id)) mats.set(id, new T.MeshStandardMaterial({name: id, color, roughness: .85, ...extra}));
  return mats.get(id);
}
const glow = (color = '#ffd27a') => mat('glow', color, {emissive: color, emissiveIntensity: 1, roughness: .4});
const windowGlass = () => mat('glow', '#f7dc9a', {emissive: '#ffc970', emissiveIntensity: 1, roughness: .3});
const C = {
  asphalt: mat('asphalt', '#b9babc', {roughness:.76}), yellow: mat('paint', '#e2b23a'), curb: mat('paint', '#b7b2a8'),
  sidewalk: mat('concrete', '#e1ded6'), chalk: mat('paint', '#f2f0ea'), lawn: mat('turf', '#afc39b'),
  hedge: mat('paint', '#2f6a2c'), leaf: mat('paint', '#2d5a29'), leaf2: mat('paint', '#3b6e2f'),
  trunk: mat('bark', '#b8ab9c'), white: mat('paint', '#f1efe8'), trim: mat('paint', '#e9e6de'),
  foundation: mat('paint', '#8d8a84'), black: mat('paint', '#1d1e22', {roughness: .5, metalness: .4}),
  bin: mat('paint', '#3c8a3a'), binLid: mat('paint', '#2f6d2e'), mailbox: mat('paint', '#2b2e35', {roughness: .5}),
  brick: mat('paint', '#8a4b3a'), stone: mat('rock', '#d6d6d8'), stoneDark: mat('rock', '#9a9a9e'), deck: mat('planks', '#d8d2c8'),
  wood: mat('paint', '#8a5a3a'), red: mat('paint', '#c8352f'), blue: mat('paint', '#2f6fcf'), sun: mat('paint', '#f2c23a'),
  sign: mat('paint', '#fbfaf6'), signRed: mat('paint', '#c8352f'),
};
const sidings = ['#b8bec6', '#e7e4dc', '#d9cdb3', '#a9b7c6', '#cfc9c0', '#9ea7b0'];
const roofs = ['#2c3a55', '#4e3a33', '#45484e', '#33425c'];
const doors = ['#9c2b2b', '#2c3a55', '#2f5a3a', '#f1efe8'];

// ---------- primitives ----------
function grp(name, parent) { const g = new T.Group(); g.name = name; parent?.add(g); return g; }
function mesh(g, geo, m, p = [0, 0, 0], r = [0, 0, 0]) { const o = new T.Mesh(geo, m); o.position.set(...p); o.rotation.set(...r); g.add(o); return o; }
const box = (g, w, h, d, x, y, z, m, r) => mesh(g, new T.BoxGeometry(w, h, d), m, [x, y, z], r);
const cyl = (g, rt, rb, h, x, y, z, m, n = 10, r) => mesh(g, new T.CylinderGeometry(rt, rb, h, n), m, [x, y, z], r);
const ball = (g, rad, x, y, z, m, detail = 1) => mesh(g, new T.IcosahedronGeometry(rad, detail), m, [x, y, z]);

// ---------- layout constants ----------
const ROAD = 4;        // road half-width
const WALK = 6.2;      // sidewalk outer edge (curb at ROAD)
const KERB = .15;      // sidewalk top height
const FRONT = 15;      // house front face distance from centreline
const LOTS = [45, 27, 9, -9, -27, -45, -63, -81];
const GARAGES = [
  {side:1, lot:45, wing:-1},
  {side:1, lot:-45, wing:-1},
  {side:-1, lot:9, wing:1},
  {side:-1, lot:-63, wing:1},
];
const garageOffset=7.65;
const ALLEY={x:36,half:2.75,entry:55.5};
const CROSS_Z = -100;  // T-junction cross street
const LILY = {side: 1, z: -9};             // the house with the two bedrooms
const HERO = [WALK - .6, -6];              // hero lamp, across the lawn from Lily's bedroom window
const lampsRight = [59, 34, 14, -6, -26, -46, -66, -86].map(z => [WALK - .6, z]);
const lampsLeft = [44, 24, 4, -16, -36, -56, -76].map(z => [-(WALK - .6), z]);
const lamps = [...lampsRight, ...lampsLeft].filter(([x, z]) => !(x === HERO[0] && z === HERO[1]));

// ---------- street ----------
const world = new T.Scene();
const street = grp('Street', world);
box(street, 140, .2, 220, 0, -.1, -10, C.lawn);                                  // ground (lawn everywhere)
box(street, ROAD * 2, .03, 196, 0, .015, -2, C.asphalt);                         // main road z 96..-100
box(street, 120, .03, ROAD * 2, 0, .015, CROSS_Z, C.asphalt);                    // cross street
for (const x of [-.13, .13]) box(street, .1, .01, 190, x, .035, 1, C.yellow);    // double yellow
for (const s of [-1, 1]) {
  const driveways=GARAGES.filter(entry=>entry.side===s).map(entry=>entry.lot+s*entry.wing*garageOffset).sort((a,b)=>a-b);
  let start=-93;
  const curbCuts=[...driveways.map(z=>({z,half:2.1,drive:true})),{z:97.1,half:2.1,drive:false}];
  if(s===1)curbCuts.push({z:ALLEY.entry,half:ALLEY.half,drive:false});
  curbCuts.sort((a,b)=>a.z-b.z);
  for(const {z,half,drive} of curbCuts){
    const end=Math.min(z-half,95);
    if(end>start)box(street,.25,KERB,end-start,s*(ROAD+.12),KERB/2,(start+end)/2,C.curb);
    if(drive){
      box(street,.28,.075,4.2,s*(ROAD+.11),.072,z,C.sidewalk,[0,0,s*.39]);
      box(street,.73,.024,4.2,s*(WALK+.23),.131,z,C.sidewalk,[0,0,-s*.16]);
    }
    start=z+half;
  }
  const spans=s<0?[[-93,95]]:[[-93,ALLEY.entry-ALLEY.half],[ALLEY.entry+ALLEY.half,95]];
  for(const [a,b] of spans){
    const x=s*(ROAD+.25+(WALK-ROAD-.25)/2);
    box(street,WALK-ROAD-.25,KERB,b-a,x,KERB/2,(a+b)/2,C.sidewalk);
    for(let z=94;z>-94;z-=1.6)
      if(z>a+.05&&z<b-.05)box(street,WALK-ROAD-.25,.004,.04,x,KERB+.002,z,C.curb);
  }
}
// At the T-junction, bridge the sidewalk gap without laying a slab across the road.
box(street,120,KERB,2.2,0,KERB/2,CROSS_Z-(ROAD+1.1),C.sidewalk);
const junction=grp('T-junction corner',street);
for(const s of [-1,1]) {
  const spans=s<0?[[-60,-WALK]]:[[WALK,ALLEY.x-ALLEY.half],[ALLEY.x+ALLEY.half,60]];
  for(const [a,b] of spans)box(junction,b-a,KERB,2.2,(a+b)/2,KERB/2,CROSS_Z+ROAD+1.1,C.sidewalk);
  box(junction,1.99,KERB,2.34,s*(ROAD+1.24),KERB/2,CROSS_Z+ROAD+2.18,C.sidewalk);
  box(junction,.42,.035,2.18,s*(ROAD+.12),.086,CROSS_Z+ROAD+2.12,C.sidewalk,[0,0,s*.31]);
}
for(let i=0;i<9;i++) box(junction,.36,.008,1.95,-3.49+i*.87,.035,CROSS_Z+ROAD+2.12,C.chalk);
box(junction,3.7,.01,.18,2,.037,CROSS_Z+ROAD+3.42,C.chalk);
cyl(junction,.035,.045,2.41,6.42,1.21,-93.2,C.foundation,10);
cyl(junction,.416,.416,.048,6.42,2.22,-93.2,C.white,8,[Math.PI/2,0,Math.PI/8]);
cyl(junction,.375,.375,.028,6.42,2.22,-93.157,C.red,8,[Math.PI/2,0,Math.PI/8]);
// Flush grates beaded into the gutter strip.
for(const side of [-1,1]) for(const z of [-78,-38,2,42,82]) {
  box(street,.31,.014,.64,side*(ROAD-.18),.039,z,C.black);
  for(let i=0;i<8;i++) box(street,.26,.008,.017,side*(ROAD-.18),.049,z-.264+i*.075,C.foundation);
}
// Hopscotch chalked on the right sidewalk (numbers are a story overlay).
const hop = grp('Hopscotch', street);
const hx = ROAD + 1.2;
[[0], [0], [-.5, .5], [0], [-.5, .5], [0], [-.5, .5], [0]].forEach((row, i) => row.forEach(dx => {
  const x = hx + .3 + dx, z = 22 - i * .95;
  for (const [w, d, ox, oz] of [[.9, .05, 0, -.45], [.9, .05, 0, .45], [.05, .9, -.45, 0], [.05, .9, .45, 0]]) box(hop, w, .004, d, x + ox, KERB + .003, z + oz, C.chalk);
}));

// ---------- houses ----------
const houses = grp('Houses', world);
const yards = grp('Yards', world);
function windowUnit(g, x, y, z, w = 1.5, h = 1.8, glass = true) {
  if (glass) { box(g, w + .22, h + .22, .12, x, y, z, C.white); box(g, w, h, .06, x, y, z + .05, windowGlass()); }
  else for (const [bw, bh, ox, oy] of [[w + .22, .11, 0, (h + .11) / 2], [w + .22, .11, 0, -(h + .11) / 2], [.11, h, (w + .11) / 2, 0], [.11, h, -(w + .11) / 2, 0]])
    box(g, bw, bh, .12, x + ox, y + oy, z, C.white);                         // open frame: the bedroom looks out through it
  box(g, .07, h, .05, x, y, z + .1, C.white);
  if(glass) box(g, w, .07, .05, x, y, z + .1, C.white);
  box(g, w + .4, .1, .22, x, y - h / 2 - .14, z + .08, C.white);                 // sill
}
// One two-storey porch house, built facing +z with its front face at z = D/2, then placed.
function house(name, x, z, rotY, opts = {}) {
  const g = grp(name, houses); g.position.set(x, 0, z); g.rotation.y = rotY;
  const W = opts.W ?? 11, D = 9, H = 6.4, pitch = 2.6;
  const siding = mat('siding', opts.siding ?? pick(sidings)), roof = mat('shingle', opts.roof ?? pick(roofs));
  box(g, W + .1, .55, D + .1, 0, .275, 0, C.foundation);
  if (opts.noGlass) {
    // Keep the upper front volume clear for the two independently modeled rooms.
    box(g,W,2.67,D,0,1.885,0,siding);
    box(g,W,3.18,1.66,0,4.81,-3.67,siding);
    for(const side of [-1,1]) box(g,.16,3.18,2.79,side*(W/2-.08),4.81,-1.447,siding);
    for(const side of [-1,1]) box(g,.16,3.18,4.52,side*(W/2-.08),4.81,2.24,siding);
    const cuts=[-W/2,...opts.noGlass.flatMap(center=>[center-.75,center+.75]).sort((a,b)=>a-b),W/2];
    for(let i=0;i<cuts.length-1;i++){
      const a=cuts[i],b=cuts[i+1];
      if(i%2===0) box(g,b-a,3.18,.14,(a+b)/2,4.81,D/2-.07,siding);
      else {
        box(g,b-a,.63,.14,(a+b)/2,3.535,D/2-.07,siding);
        box(g,b-a,.75,.14,(a+b)/2,6.025,D/2-.07,siding);
      }
    }
  } else box(g, W, H - .55, D, 0, .55 + (H - .55) / 2, 0, siding);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, .18, H - .55, .18, sx * W / 2, .55 + (H - .55) / 2, sz * D / 2, C.trim);
  box(g, W + .2, .22, D + .2, 0, H, 0, C.trim);
  // Gable roof, ridge parallel to the street.
  const run = D / 2 + .6, slope = Math.hypot(run, pitch), ang = Math.atan2(pitch, run);
  for (const s of [-1, 1]) box(g, W + .9, .2, slope, 0, H + pitch / 2 + .1, s * run / 2, roof, [s * ang, 0, 0]);
  box(g, W + .9, .16, .3, 0, H + pitch + .12, 0, roof);
  for(const side of [-1,1]) {
    box(g,W+.96,.13,.16,0,H+.08,side*(D/2+.57),C.trim);
    cyl(g,.048,.052,H-.46,side*(W/2-.28),H/2+.25,side*(D/2+.56),C.trim,8);
  }
  const tri = new T.Shape([new T.Vector2(-D / 2, 0), new T.Vector2(D / 2, 0), new T.Vector2(0, pitch)]);
  for (const s of [-1, 1]) mesh(g, new T.ShapeGeometry(tri), siding, [s * (W / 2 + .001), H + .1, 0], [0, s * Math.PI / 2, 0]);
  const cx = (opts.door ?? 1) * -(W / 2 - 1.6);
  box(g, 1.1, 3.4, 1.1, cx, H + 1.4, -1.4, C.brick);
  box(g,1.23,.14,1.23,cx,H+3.06,-1.4,C.foundation);                             // chimney
  // Front: door on one side, windows elsewhere, three upstairs.
  const dx = (opts.door ?? 1) * 2.6, f = D / 2 + .01;
  box(g, 2.2, 2.85, .1, dx, .55 + 1.4, f, C.white);
  box(g, 1.9, 2.6, .08, dx, .55 + 1.3, f + .06, mat('paint', opts.doorColor ?? pick(doors)));
  ball(g, .06, dx + .7, 1.75, f + .14, C.black, 0);
  for (const wx of [-2.6, 0, 2.6].filter(v => Math.abs(v - dx) > .1)) windowUnit(g, wx, 2.05, f);
  for (const wx of [-3.3, 0, 3.3]) windowUnit(g, wx, 4.75, f, 1.5, 1.8, !(opts.noGlass ?? []).includes(wx));
  for (const s of [-1, 1]) for (const wz of [-2, 2]) {                          // side windows for reverse angles
    const w = grp('side', g); w.position.set(s * (W / 2 + .01), 0, wz); w.rotation.y = s * Math.PI / 2;
    windowUnit(w, 0, 2.05, 0); windowUnit(w, 0, 4.75, 0);
  }
  // Rear elevations are visible from garden and reverse angles.
  const rear=grp('Rear elevation',g);
  rear.position.z=-D/2-.026;
  rear.rotation.y=Math.PI;
  for(const x of [-3.2,3.2]){
    windowUnit(rear,x,2.05,0,1.52,1.49);
    windowUnit(rear,x,4.65,0,1.36,1.57);
  }
  box(rear,2.6,2.79,.12,0,1.94,.025,C.trim);
  box(rear,2.33,2.52,.085,0,1.94,.075,mat('paint','#58716b'));
  for(const x of [-.56,.56]){
    box(rear,.88,1.57,.022,x,2.29,.128,windowGlass());
    box(rear,.88,.055,.032,x,2.28,.142,C.trim);
    box(rear,.043,1.57,.032,x,2.29,.142,C.trim);
  }
  box(rear,.045,.25,.054,.14,1.73,.15,C.black);
  for(const x of [-1.49,1.49]){
    box(rear,.15,.33,.16,x,2.56,.11,C.black);
    box(rear,.114,.25,.098,x,2.56,.213,glow('#ffd8a8'));
  }
  if(!opts.noGlass){
    box(rear,3.02,.48,1.36,0,.24,.77,C.deck);
    box(rear,1.76,.24,.52,0,.12,1.69,C.trim);
  }
  // Porch: deck, columns, rail, sloped roof, steps at the door.
  const pw = opts.fullPorch ? W : 6.4, px = opts.fullPorch ? 0 : dx - (opts.door ?? 1) * 1.2, pd = 2.6;
  box(g, pw, .55, pd, px, .275, f + pd / 2, C.deck);
  const cols = [px - pw / 2 + .2, px + pw / 2 - .2, ...(opts.fullPorch ? [px - pw / 6, px + pw / 6] : [])];
  for (const c of cols) {
    box(g,.3,2.75,.3,c,.55+1.375,f+pd-.2,C.white);
    const base=opts.fullPorch?C.brick:C.trim;
    box(g,.45,.60,.45,c,.86,f+pd-.2,base);
    box(g,.47,.09,.47,c,1.19,f+pd-.2,C.trim);
  }
  const lanternX=dx-(opts.door??1)*1.13;
  box(g,.21,.42,.18,lanternX,2.21,f+.14,C.black);
  box(g,.142,.29,.09,lanternX,2.21,f+.258,glow('#ffd5a0'));
  box(g,.28,.073,.25,lanternX,2.446,f+.177,C.black);
  for (const gx of [-W*.36,W*.36]) {
    box(g,.42,.19,.04,gx,.24,f+.03,C.black);
    for(const y of [.19,.24,.29]) box(g,.37,.013,.018,gx,y,f+.058,C.foundation);
  }
  box(g, pw + .4, .18, pd + .4, px, 3.4, f + pd / 2, roof, [-.08, 0, 0]);
  box(g, pw + .2, .16, .2, px, 3.25, f + pd - .2, C.white);
  for (const c of [[px - pw / 2 + .2, dx - 1.2], [dx + 1.2, px + pw / 2 - .2]]) {
    const len = c[1] - c[0]; if (len < .3) continue;
    box(g, len, .08, .08, (c[0] + c[1]) / 2, 1.5, f + pd - .2, C.white);
    for (let k = .3; k < len; k += .3) box(g, .05, .9, .05, c[0] + k, 1.0, f + pd - .2, C.white);
  }
  for (let i = 0; i < 3; i++) box(g, 2.2, .18 * (3 - i), .42, dx, .09 * (3 - i), f + pd + .21 + i * .42, C.trim);
  if(opts.garage){
    const gx=opts.garage*garageOffset;
    box(g,4.46,3.47,6.3,gx,1.735,.42,siding);
    box(g,4.65,.22,6.58,gx,3.56,.42,roof,[-.025,0,0]);
    const front=3.61;
    box(g,3.55,2.61,.11,gx,1.36,front,C.trim);
    box(g,3.22,2.33,.095,gx,1.31,front+.065,C.white);
    for(const y of [.55,.99,1.43,1.88]) box(g,3.16,.026,.017,gx,y,front+.121,C.foundation);
    for(const x of [-1.17,-.39,.39,1.17]){
      box(g,.64,.25,.033,gx+x,2.17,front+.124,C.trim);
      box(g,.55,.18,.02,gx+x,2.17,front+.15,mat('paint','#657587'));
    }
    box(g,.18,.052,.04,gx,1.0,front+.13,C.black);
  }
  return {g, dx, f: f + pd + 1.3};
}

// Yard dressing for a lot centred on z, side s (+1 right of the street, -1 left).
function yard(s, z, doorOffset) {
  const doorZ = z + s * doorOffset;                                              // door's world z (house rotated to face the street)
  box(yards, 1.4, .03, FRONT - WALK, s * (WALK + (FRONT - WALK) / 2), .02, doorZ, C.sidewalk, [0, Math.PI / 2, 0]);
  const mulch=mat('paint','#483325');
  for(const dz of [-4.6,4.6]) {
    box(yards,1.38,.045,3.1,s*(FRONT-1.0),.034,z+dz,mulch);
    for(const shift of [-.84,0,.84]) {
      const shrub=ball(yards,.39,s*(FRONT-1.03),.31,z+dz+shift,C.hedge,1);
      shrub.scale.set(.88,.79,1.1);
    }
  }
  for (const oz of [-1.5, 1.5]) ball(yards, .55, s * (FRONT - 4.6), .5, doorZ + oz, C.hedge);
  for(const oz of [-1,1]){
    const hedgeZ=z+oz*8.6;
    const obstructsDrive=GARAGES.some(entry=>entry.side===s&&Math.abs(hedgeZ-(entry.lot+s*entry.wing*garageOffset))<4.45);
    const obstructsSidePath=s===LILY.side&&Math.abs(hedgeZ-(LILY.z+6.79))<3.45;
    const obstructsAlley=s>0&&Math.abs(hedgeZ-ALLEY.entry)<ALLEY.half+2.35;
    if(!obstructsDrive&&!obstructsSidePath&&!obstructsAlley)box(yards,4.6,.85,.8,s*(FRONT-3),.42,hedgeZ,C.hedge,[0,Math.PI/2,0]);
  }
  // Mailbox at the walk.
  cyl(yards, .05, .05, 1.1, s * (WALK + .35), .55, doorZ + 1.1, C.wood, 6);
  box(yards, .3, .3, .5, s * (WALK + .35), 1.2, doorZ + 1.1, C.mailbox, [0, Math.PI / 2, 0]);
  // Street tree on alternating lots, bins on the others.
  if (rnd() < .6) {
    const offset=(rnd()-.5)*6, scale=.9+rnd()*.3;
    const lilyLot=s===LILY.side&&z===LILY.z;
    tree(yards,s*(WALK+3.2),z+(lilyLot?-6.2:offset),scale);
  }
  else for (const oz of [0, .75]) bin(yards, s * (WALK - .5), z - 4 + oz);
}
function tree(g, x, z, k = 1) {
  const leaf = rnd() < .5 ? C.leaf : C.leaf2;
  const distant=g.name==='Backdrop';
  cyl(g,.14*k,.26*k,3.2*k,x,1.6*k,z,C.trunk,8);
  if(distant){
    const crown=ball(g,2.1*k,x,4.4*k,z,leaf,1);
    crown.scale.set(1,.9,1);
    return;
  }
  const rotation=Math.sin(x*12.7+z*8.1)*Math.PI;
  for(let i=0;i<5;i++){
    const azimuth=rotation+i*Math.PI*2/5;
    const reach=(i%2===0?1.35:1.02)*k;
    const start=new T.Vector3(x,2.12*k,z);
    const end=new T.Vector3(x+Math.cos(azimuth)*reach,(3.55+i*.17)*k,z+Math.sin(azimuth)*reach);
    const axis=end.clone().sub(start);
    const middle=start.clone().addScaledVector(axis,.5);
    const limb=cyl(g,.037*k,.082*k,axis.length(),middle.x,middle.y,middle.z,C.trunk,7);
    limb.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
    const crown=ball(g,(1.23+i%3*.13)*k,end.x,end.y+.48*k,end.z,i%3===0?C.leaf2:leaf,2);
    crown.scale.set(1.04,.81+i*.03,.94);
  }
  const top=ball(g,1.5*k,x-.12*k,4.75*k,z+.19*k,leaf,2);
  top.scale.set(1.12,1.04,.83);
}
function bin(g, x, z) {
  box(g, .62, .95, .7, x, KERB + .5, z, C.bin);
  box(g, .68, .06, .76, x, KERB + 1.0, z, C.binLid);
  for (const oz of [-.25, .25]) cyl(g, .12, .12, .06, x - .3, KERB + .12, z + oz, C.black, 8, [0, 0, Math.PI / 2]);
}

let n = 0;
for (const s of [1, -1]) for (const z of LOTS) {
  const door = rnd() < .5 ? 1 : -1;
  const isLily = s === LILY.side && z === LILY.z;
  // Rotate so the front (+z local) faces the street; local +x maps to world -s*z direction.
  const garage=GARAGES.find(entry=>entry.side===s&&entry.lot===z);
  house(isLily ? 'Lily house' : `House ${++n}`, s * (FRONT + 4.5), z, s === 1 ? -Math.PI / 2 : Math.PI / 2,
    {door, garage:garage?.wing, fullPorch: rnd() < .45, ...(isLily ? {siding: '#e7e4dc', roof: '#2c3a55', doorColor: '#9c2b2b', fullPorch: true, noGlass: [-3.3, 3.3]} : {})});
  yard(s, z, door * 2.6);
  if(garage){
    const driveZ=z+s*garage.wing*garageOffset;
    const from=WALK+.48, end=FRONT+.93;
    box(yards,end-from,.065,4.0,s*(from+end)/2,.05,driveZ,C.sidewalk);
    for(let x=from+1.5;x<end;x+=1.8)box(yards,.023,.006,3.95,s*x,.085,driveZ,C.curb);
  }
}
house('End house', 0, CROSS_Z - ROAD - 2.2 - 6 - 4.5, 0, {door: 1, fullPorch: true, siding: '#e7e4dc', roof: '#4e3a33'});
for (const x of [-26, 26]) house(x < 0 ? 'Cross street west' : 'Cross street east', x, CROSS_Z - ROAD - 2.2 - 6 - 4.5, 0, {door: -1});

// ---------- backdrop: second-row shells and a tree line, cheap ----------
const back = grp('Backdrop', world);
for (const s of [-1, 1]) for (let z = 50; z > -95; z -= 14) {
  const g = grp('shell', back); g.position.set(s * ((s>0?48:40) + rnd() * 4), 0, z + rnd() * 4); g.rotation.y = s === 1 ? -Math.PI / 2 : Math.PI / 2;
  box(g, 10, 6, 8, 0, 3, 0, mat('siding', pick(sidings)));
  const r = mat('shingle', pick(roofs));
  for (const k of [-1, 1]) box(g, 10.6, .2, 5.4, 0, 7.2, k * 2.3, r, [k * .5, 0, 0]);
  windowUnit(g, -2.5, 4.6, 4.01); windowUnit(g, 2.5, 4.6, 4.01);
}
for(let i=0;i<70;i++){
  const s=i%2?1:-1;
  let x=s*(30+rnd()*30);
  const z=60-rnd()*160, size=1+rnd()*.5;
  if(s>0&&x>31&&x<41.3)x+=11.4;
  if(s>0&&x<42&&Math.abs(z-ALLEY.entry)<ALLEY.half+2.6)x=43.7;
  tree(back,x,z,size);
}

// Simple residential blocks and a treed horizon keep wide views inside the world.
const district=grp('Distant neighborhood',world);
const baseGround=new T.PlaneGeometry(640,640,32,32);
baseGround.rotateX(-Math.PI/2);
const terrainPositions=baseGround.getAttribute('position');
for(let i=0;i<terrainPositions.count;i++){
  const x=terrainPositions.getX(i), z=terrainPositions.getZ(i);
  const falloff=Math.max(0,Math.max(Math.abs(x),Math.abs(z))-205)/115;
  const rolling=1.25*Math.sin(x*.037+z*.017)+.86*Math.cos(z*.029-x*.012);
  terrainPositions.setY(i,-.20+falloff*(rolling-1.35));
}
baseGround.computeVertexNormals();
mesh(district,baseGround,mat('turf','#adbda0'),[0,0,-10]);
const farPave=mat('asphalt','#aaaead'), farApron=mat('concrete','#c9c5bc');
function crossRoad(x0,x1,z){
  box(district,x1-x0,.234,6.7,(x0+x1)/2,-.091,z,farPave);
}
function longRoad(x,z0,z1){
  box(district,6.7,.258,z1-z0,x,-.100,(z0+z1)/2,farPave);
}
// Align the extensions to the existing main-road and cross-street ends.
crossRoad(-198,-59.92,CROSS_Z);
crossRoad(59.92,198,CROSS_Z);
longRoad(0,95.92,197);
for(const z of [-164,114,179])crossRoad(-198,198,z);
for(const z of [-36,39])for(const side of [-1,1]){
  const [a,b]=side<0?[-198,-76]:[76,198];
  crossRoad(a,b,z);
}
for(const x of [-171,-125,-76,76,125,171])longRoad(x,-197,197);
for(const x of [-48,48])longRoad(x,-196,-104.0);
for(const x of [-76,0,76])for(const z of [-100,114]){
  if(x===0&&z===-100)continue;
  box(district,8.1,.015,.19,x,.037,z+4.1,farApron);
}
let districtSeed=982461;
function districtRandom(){
  districtSeed=(Math.imul(districtSeed,1664525)+1013904223)>>>0;
  return districtSeed/4294967296;
}
const houseColors=['#aab2ae','#cbc2ab','#b3bcc8','#c9c0bb','#a5af9e'];
const houseRoofs=['#424852','#554a43','#414958'];
const distantWin=mat('glow','#ebd3a9',{emissive:'#c29259',emissiveIntensity:.45,roughness:.75});
function distantHome(x,z,rotation){
  const g=grp('Background home',district);
  g.position.set(x,0,z);g.rotation.y=rotation;
  const width=7.4+districtRandom()*2.1, depth=7.4;
  const h=districtRandom()>.44?4.9:3.35;
  const siding=mat('paint',houseColors[Math.floor(districtRandom()*houseColors.length)]);
  const tile=mat('paint',houseRoofs[Math.floor(districtRandom()*houseRoofs.length)]);
  box(g,width,h+.23,depth,0,h/2-.115,0,siding);
  const pitch=1.51, half=depth/2+.28, angle=Math.atan2(pitch,half);
  for(const side of [-1,1])box(g,width+.37,.16,Math.hypot(half,pitch),0,h+pitch/2,side*half/2,tile,[side*angle,0,0]);
  const triangle=new T.Shape([new T.Vector2(-depth/2,0),new T.Vector2(depth/2,0),new T.Vector2(0,pitch)]);
  for(const side of [-1,1])mesh(g,new T.ShapeGeometry(triangle),siding,[side*width/2,h,0],[0,side*Math.PI/2,0]);
  if(Math.abs(x)<140&&Math.abs(z)<150){
    for(const side of [-1,1])box(g,.77,1.12,.035,side*width*.28,h-.96,depth/2+.034,distantWin);
    box(g,.95,1.81,.045,.37,.91,depth/2+.035,C.foundation);
    box(g,2.72,.085,2.4,.38,.052,depth/2+1.23,farApron);
  }
}
for(const side of [-1,1])for(const roadX of [76,125,171]){
  for(const verge of [-1,1])for(let z=-184;z<=191;z+=17){
    if([-164,-100,-36,39,114,179].some(cross=>Math.abs(cross-z)<8.7))continue;
    const x=(roadX+verge*(10+districtRandom()*3))*side;
    if(Math.abs(x)<70&&z>-118&&z<98)continue;
    distantHome(x,z+(districtRandom()-.5)*4,verge*side*-Math.PI/2);
  }
}
for(const streetZ of [-164,114,179])for(const side of [-1,1])for(let x=-56;x<=56;x+=16){
  if(Math.abs(x)<9&&streetZ>0)continue;
  if(Math.abs(Math.abs(x)-48)<7&&streetZ<0)continue;
  distantHome(x+(districtRandom()-.5)*2,streetZ+side*12,side>0?Math.PI:0);
}
for(let i=0;i<270;i++){
  const side=i%2?1:-1;
  const x=side*(62+districtRandom()*219), z=-238+districtRandom()*472;
  if(Math.abs(x)<199&&[-164,-100,-36,39,114,179].some(cross=>Math.abs(cross-z)<6.2))continue;
  if(Math.abs(z)<202&&[76,125,171].some(road=>Math.abs(Math.abs(x)-road)<6.0))continue;
  const h=2.6+districtRandom()*3.7;
  const crown=ball(district,h*.51,x,h*.69,z,i%3?C.leaf:C.leaf2,0);
  crown.scale.set(1.20,.96,1.09);
}
for(let i=0;i<58;i++){
  const x=-208+districtRandom()*416;
  const z=(i%2?1:-1)*(198+districtRandom()*47);
  if(Math.abs(x)<7)continue;
  const h=4+districtRandom()*4.9;
  ball(district,h*.48,x,h*.66,z,i%2?C.leaf:C.leaf2,1);
}

// The service lane forms a second route between the main road and its cross street.
const alley=grp('Rear lane',world);
const runZ=CROSS_Z+ROAD-.03, north=ALLEY.entry+ALLEY.half;
const entryClearance=new T.Box3(
  new T.Vector3(ROAD,.04,ALLEY.entry-ALLEY.half),
  new T.Vector3(ALLEY.x+ALLEY.half,2.2,ALLEY.entry+ALLEY.half),
);
const nearHomes=houses.children.filter(home=>home.position.x>0&&Math.abs(home.position.z-ALLEY.entry)<24);
for(const home of nearHomes){
  home.updateWorldMatrix(true,true);
  if(new T.Box3().setFromObject(home).intersectsBox(entryClearance))
    throw new Error(`Rear lane entrance is obstructed by ${home.name}`);
}
box(alley,ALLEY.half*2,.032,north-runZ,ALLEY.x,.014,(north+runZ)/2,C.asphalt);
box(alley,ALLEY.x+ALLEY.half-ROAD+.04,.038,ALLEY.half*2,
  (ROAD+ALLEY.x+ALLEY.half)/2-.02,.014,ALLEY.entry,C.asphalt);
const apron=mat('concrete','#a9a49a'), weathered=mat('planks','#8e7d6b');
const gravelEdge=mat('rock','#928779');
for(const side of [-1,1]){
  const x=ALLEY.x+side*(ALLEY.half+.48);
  box(alley,.94,.023,143.2,x,.009,-19.92,gravelEdge);
  for(const z of [-90,-68,-46,-24,-2,20,42]){
    box(alley,.42,.016,1.26,x,.021,z,apron);
  }
}
for(const [z,color] of [[-79,'#ddd2c0'],[-54,'#a9aeb7'],[-28,'#dedcd0'],[1,'#b6b8ac'],[27,'#d9c1a7']]){
  const gx=42.3, depth=5.2, width=4.85, edge=gx-depth/2-.02;
  box(alley,depth,2.78,width,gx,1.39,z,mat('siding',color));
  const roof=mat('shingle','#414653');
  for(const side of [-1,1]){
    box(alley,3.0,.16,width+.5,gx+side*1.4,3.15,z,roof,[0,0,side*(-.30)]);
  }
  box(alley,.16,2.37,3.47,edge,1.24,z,C.trim);
  box(alley,.07,2.12,3.23,edge-.086,1.23,z,C.white);
  for(const y of [.45,.85,1.26,1.67,2.05])box(alley,.018,.028,3.16,edge-.124,y,z,C.foundation);
  box(alley,.05,.057,.24,edge-.126,.81,z,C.black);
  box(alley,edge-(ALLEY.x+ALLEY.half),.035,4.3,(edge+ALLEY.x+ALLEY.half)/2,.02,z,apron);
}
for(const z of [-86,-63,-42,-21,-1,20,42]){
  const x=ALLEY.x+ALLEY.half+.39;
  cyl(alley,.073,.11,5.15,x,2.575,z,weathered,8);
  box(alley,1.15,.075,.08,x-.49,4.61,z,C.black);
  box(alley,.32,.15,.24,x-.94,4.57,z,glow('#ffd5a5'));
}
for(const z of [-88,-65,-42,-19,4,27,48]){
  for(let i=0;i<4;i++){
    const plant=ball(alley,.22+(i%3)*.11,ALLEY.x-ALLEY.half-.60,.24,z+(i-1.5)*.41,C.hedge,1);
    plant.scale.set(1.04,.86,1.11);
  }
}

// A small public green sits between two rear lots, set back from the lane.
const green=grp('Lantern Green',world);
const greenZ=-54, walkWidth=2.28;
const redPaver=mat('concrete','#b99b83');
const joints=mat('paint','#665441');
const benchWood=mat('planks','#af9472');
box(green,3.63,.051,walkWidth,31.42,.007,greenZ,C.sidewalk);
box(green,5.4,.055,7.13,27.91,-.005,greenZ,redPaver);
for(let i=0;i<19;i++){
  const z=greenZ-3.42+i*.38;
  box(green,5.35,.003,.012,27.91,.025,z,joints);
  for(let column=0;column<9;column++){
    const x=25.55+column*.55+(i%2)*.27;
    box(green,.01,.003,.37,x,.026,z+.189,joints);
  }
}
const planter=mat('rock','#c5beb0');
for(const z of [greenZ-3.95,greenZ+3.95]){
  box(green,5.72,.29,.83,27.92,.14,z,planter);
  box(green,5.48,.035,.64,27.92,.295,z,mat('paint','#453b2e'));
  for(let j=0;j<7;j++){
    const x=25.76+j*.71;
    const tuft=ball(green,.23+(j%3)*.043,x,.47,z,j%2?C.leaf:C.hedge,1);
    tuft.scale.set(1.15,.76,.9);
  }
}
for(const x of [25.52,29.92])for(const z of [greenZ-2.91,greenZ+2.91]){
  box(green,.20,2.72,.20,x,1.36,z,C.trim);
  box(green,.30,.13,.30,x,.077,z,planter);
}
for(const x of [25.52,29.92])box(green,.24,.19,6.25,x,2.71,greenZ,C.trim);
for(let i=0;i<12;i++)box(green,4.94,.11,.082,27.72,2.84,greenZ-3.03+i*.55,C.white);
for(const z of [greenZ-2.03,greenZ+2.03]){
  // Bench backs are outboard so the middle of the pavilion stays usable.
  const facing=Math.sign(z-greenZ);
  for(let i=0;i<4;i++)box(green,1.85,.066,.082,27.25,.57,z+(i-1.5)*.096,benchWood);
  for(const y of [.83,.96])box(green,1.85,.088,.068,27.25,y,z+facing*.24,benchWood);
  for(const x of [26.58,27.9]){
    box(green,.075,.56,.48,x,.29,z,C.black);
    box(green,.062,.48,.055,x,.78,z+facing*.24,C.black);
  }
}
const greenSign=grp('Green entry sign',green);
box(greenSign,.22,1.52,.14,31.41,.77,greenZ+2.13,C.black);
box(greenSign,.14,.59,1.47,31.54,1.24,greenZ+2.13,mat('paint','#4a6b59'));
for(const z of [greenZ-2.64,greenZ+2.64]){
  cyl(green,.065,.076,2.71,30.06,1.37,z,C.black,8);
  box(green,.26,.16,.26,30.06,2.74,z,glow('#ffe0b0'));
}
green.updateWorldMatrix(true,true);
const laneEdge=ALLEY.x-ALLEY.half;
if(new T.Box3().setFromObject(green).max.x>laneEdge+.01)
  throw new Error('Lantern Green encroaches on the rear lane');

// ---------- park (playground + rule sign) and cemetery at the top of the street ----------
const park = grp('Park', world);
box(park, 26, .03, 30, -19, .02, 75, C.lawn);
const playMulch=mat('rock','#8e6747');
box(park,11,.05,9.8,-17,.042,71.3,playMulch);
box(park,6.3,.05,6.9,-22,.042,76.2,playMulch);
for(const [x,z,w,d] of [[-17,66.46,11,.17],[-17,76.18,11,.17],[-11.5,71.3,.17,9.8],[-22.5,71.3,.17,9.8]]) {
  box(park,w,.115,d,x,.074,z,C.deck);
}
box(park,8,.045,1.9,-10,.045,64.9,C.sidewalk);
box(park,1.9,.045,15.4,-10.1,.045,73.5,C.sidewalk);
for(const z of [62.7,66.6]) {
  box(park,.25,.84,.25,-7.06,.42,z,C.wood);
  box(park,.32,.09,.32,-7.06,.88,z,C.trim);
}
// Swing set.
for (const sx of [-2.2, 2.2]) for (const sz of [-.9, .9]) cyl(park, .07, .07, 3.1, -14.8 + sx, 1.5, 73.3 + sz, C.blue, 8, [sz > 0 ? -.28 : .28, 0, 0]);
cyl(park, .08, .08, 4.6, -14.8, 2.95, 73.3, C.blue, 8, [0, 0, Math.PI / 2]);
for (const sx of [-.9, .9]) { for (const sz of [-.15, .15]) cyl(park, .015, .015, 2.2, -14.8 + sx + sz, 1.85, 73.3, C.black, 4); box(park, .7, .06, .3, -14.8 + sx, .72, 73.3, C.red); }
// Slide: platform, ladder, chute.
box(park, 1.4, .12, 1.4, -22, 2, 76, C.sun);
for (const [ox, oz] of [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]]) cyl(park, .06, .06, 2, -22 + ox, 1, 76 + oz, C.red, 6);
for (let i = 0; i < 6; i++) box(park, 1, .05, .08, -22, .3 + i * .33, 77.3 + i * -.02, C.red);
box(park, 1, .08, 3.6, -22, 1.1, 73.6, C.sun, [-.62, 0, 0]);
// Rule sign by the gate: blank face, the rule text is a story overlay.
const sign = grp('Rule sign', park);
for (const sx of [-1.1, 1.1]) cyl(sign, .06, .06, 2.4, -8.36, 1.2, 64 + sx, C.black, 6);
box(sign, .08, 1.3, 2.6, -8.2, 2.05, 64, C.signRed, [0, 0, 0]);
box(sign, .1, 1.1, 2.4, -8.2, 2.05, 64, C.sign);
for (const [x, z] of [[-12, 84], [-28, 66], [-27, 86]]) tree(park, x, z, 1.1);
for (const z of [68, 80]) { const b = grp('Bench', park); b.position.set(-8.4, 0, z); for (let i = 0; i < 3; i++) box(b, .14, .06, 1.8, -.2 + i * .17, .55, 0, C.wood); box(b, .06, .4, 1.8, .2, .85, 0, C.wood); for (const oz of [-.7, .7]) box(b, .5, .55, .08, 0, .28, oz, C.black); }

const cemetery = grp('Cemetery', world);
{
  const lawn = mat('turf', '#879376');
  const limestone = mat('rock', '#c5c2ad', {roughness:.96});
  const granite = mat('granite', '#a6a8a5', {roughness:.69});
  const sandstone = mat('rock', '#aaa18c');
  const iron = mat('paint', '#303331', {roughness:.68, metalness:.32});
  const gravel = mat('gravel', '#b6a992', {roughness:.96});
  const soil = mat('soil', '#79604a', {roughness:.99});
  const foliage = ['#3b4b32','#526542','#687752','#778159'].map(color => mat('turf',color));
  let gardenSeed=26273;
  const gardenRandom=()=>((gardenSeed=(Math.imul(gardenSeed,1664525)+1013904223)>>>0)/4294967296);
  const variation=()=>gardenRandom()-.5;
  box(cemetery, 24, .034, 30, 19, .015, 75, lawn);

  function limb(start, end, r0, r1, material, sides=6) {
    const axis=new T.Vector3().fromArray(end).sub(new T.Vector3().fromArray(start));
    const center=start.map((value,i)=>(value+end[i])/2);
    const piece=cyl(cemetery,r1,r0,axis.length(),...center,material,sides);
    piece.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
  }
  function rail(parent, points, material, radius=.022) {
    const curve=new T.CatmullRomCurve3(points.map(point=>new T.Vector3(...point)));
    mesh(parent,new T.TubeGeometry(curve,Math.max(12,points.length*2),radius,5,false),material);
  }

  // Low masonry plinth, taller iron panels and a clear, permanently open entrance.
  for (const [x,z,angle,length] of [[7.5,63.85,Math.PI/2,6.7],[7.5,80.3,Math.PI/2,17.8],[19,89.2,0,23]]) {
    const run=grp('Iron perimeter',cemetery);
    run.position.set(x,0,z); run.rotation.y=angle;
    box(run,length,.37,.38,0,.185,0,sandstone);
    box(run,length,.085,.48,0,.405,0,limestone);
    for (const y of [.55,1.20]) box(run,length,.04,.045,0,y,0,iron);
    for (let u=-length/2+.17;u<length/2;u+=.24) {
      box(run,.023,.81,.023,u,.845,0,iron);
      cyl(run,0,.039,.11,u,1.3,0,iron,4);
    }
    for (let u=-length/2+.28;u<length/2;u+=3.25) {
      box(run,.075,.91,.075,u,.915,0,iron);
      ball(run,.067,u,1.4,0,iron,0);
    }
  }
  const gateCenter=69.2;
  for (const z of [67.45,70.95]) {
    box(cemetery,.81,.16,.82,7.5,.08,z,C.stoneDark);
    for(let course=0;course<5;course++)
      box(cemetery,.64+variation()*.034,.344,.64,7.5,.325+course*.352,z,course===1?sandstone:limestone);
    box(cemetery,.84,.14,.86,7.5,1.96,z,C.stoneDark);
    cyl(cemetery,.22,.41,.23,7.5,2.145,z,limestone,4,[0,Math.PI/4,0]);
    ball(cemetery,.19,7.5,2.37,z,limestone,1);
    const direction=Math.sign(gateCenter-z);
    const leaf=grp('Open wrought iron gate',cemetery);
    leaf.position.set(7.77,.035,z+direction*.25);
    leaf.rotation.y=-direction*.09;
    for (const y of [.23,.74]) box(leaf,1.48,.039,.049,.74,y,0,iron);
    const top=[];
    for(let i=0;i<8;i++){
      const u=.05+i*.195, h=1.06+.28*Math.sin(u*Math.PI/3);
      box(leaf,.026,h-.17,.026,u,(h+.17)/2,0,iron);
      cyl(leaf,0,.043,.125,u,h+.063,0,iron,4);
      top.push([u,h-.06,0]);
    }
    rail(leaf,top,iron);
    for (const u of [.34,1.02]) rail(leaf,[[u-.19,.83,0],[u-.07,1,0],[u+.12,.99,0],[u+.11,.87,0],[u,.9,0]],iron,.016);
  }
  for (const [height, thickness] of [[2.8,.033],[2.61,.021]]) {
    const points=Array.from({length:13},(_,i)=>{
      const u=i/6-1;
      return [7.5,height+.69*(1-u*u),gateCenter+1.47*u];
    });
    rail(cemetery,points,iron,thickness);
  }
  for (const u of [-1,-.66,-.33,0,.33,.66,1]){
    const archRise=.69*(1-u*u), z=gateCenter+1.47*u;
    limb([7.5,2.61+archRise,z],[7.5,2.8+archRise,z],.016,.016,iron,5);
  }
  for(const direction of [-1,1]){
    limb([7.5,2.49,gateCenter+direction*1.75],[7.5,2.61,gateCenter+direction*1.47],.025,.023,iron);
    rail(cemetery,[[7.5,2.03,gateCenter+direction*1.65],[7.5,2.53,gateCenter+direction*1.55],
      [7.5,2.91,gateCenter+direction*1.09],[7.5,2.88,gateCenter+direction*.69],
      [7.5,2.76,gateCenter+direction*.75],[7.5,2.81,gateCenter+direction*.88]],iron);
  }

  function walk(points,width) {
    const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,.057,z)));
    const vertices=[], indices=[], uv=[];
    for(let i=0;i<=36;i++){
      const point=curve.getPoint(i/36), tangent=curve.getTangent(i/36);
      const halfWidth=width/2+Math.sin(i*.72)*.052;
      for(const side of [-1,1]){
        vertices.push(point.x-tangent.z*halfWidth*side,point.y,point.z+tangent.x*halfWidth*side);
        uv.push(side,i/36);
      }
      const a=i*2;
      if(i>0)indices.push(a-2,a-1,a,a,a-1,a+1);
    }
    const ground=new T.BufferGeometry();
    ground.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    ground.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    ground.setIndex(indices);
    ground.computeVertexNormals();
    mesh(cemetery,ground,gravel);
  }
  // Bridge the raised street sidewalk, then curve between the separate family plots.
  box(cemetery,1.64,.13,1.94,6.65,.085,gateCenter,gravel,[0,0,-.06]);
  walk([[6.45,gateCenter],[8.3,69.19],[9.94,70.34],[10.48,73.6],[12.16,76.05],[16.02,78.43],[20.1,78.7],[23,77.51],[26.75,78.23],[28.38,80.36]],1.78);
  cyl(cemetery,1.44,1.45,.03,28.39,.040,80.42,gravel,32);
  for(const z of [79.72,81.0]) box(cemetery,.39,.39,.21,29.05,.223,z,granite);
  box(cemetery,.50,.13,1.61,29.05,.479,80.36,granite);

  function tablet(parent, width, height, depth, masonry, arch) {
    const w=width/2;
    const shape=new T.Shape();
    shape.moveTo(-w,0); shape.lineTo(w,0);
    if(arch) {
      shape.lineTo(w,height-width*.33);
      shape.quadraticCurveTo(w,height,w*.01,height);
      shape.quadraticCurveTo(-w,height,-w,height-width*.33);
    } else {
      shape.lineTo(w,height-.12); shape.lineTo(w-.12,height);
      shape.lineTo(-w+.12,height); shape.lineTo(-w,height-.12);
    }
    shape.closePath();
    const solid=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:1,bevelSize:.026,bevelThickness:.023,curveSegments:9});
    mesh(parent,solid,masonry,[0,0,-depth/2]);
  }
  function monument(x,z,type,masonry,hero=false) {
    const g=grp(hero?'Hero tombstone':'Grave marker',cemetery);
    g.position.set(x,.025,z); g.rotation.set(hero?0:variation()*.13,-Math.PI/2+(hero?0:variation()*.28),hero?0:variation()*.12);
    const k=hero?1.2: .78+gardenRandom()*.43;
    g.scale.setScalar(k);
    box(g,type==='ledger'?1.55:1.13,.12,type==='ledger'?1.75:.57,0,.06,0,C.stoneDark);
    box(g,.98,.11,.48,0,.175,0,masonry);
    if(type==='obelisk'){
      box(g,.61,.18,.62,0,.29,0,limestone);
      cyl(g,.10,.245,1.57,0,1.16,0,masonry,4,[0,Math.PI/4,0]);
      cyl(g,0,.14,.23,0,2.06,0,limestone,4,[0,Math.PI/4,0]);
    }else if(type==='cross'){
      box(g,.18,1.08,.17,0,.77,0,masonry);
      box(g,.65,.17,.18,0,.91,0,masonry);
    }else if(type==='ledger'){
      box(g,1.21,.14,1.45,0,.19,0,masonry);
      box(g,.79,.29,.47,0,.23,-.38,masonry,[.14,0,0]);
    }else{
      tablet(g,hero?1.13:.83,hero?1.08:.61+gardenRandom()*.49,.19,masonry,type==='arch');
      if(hero){
        // Keep the central tablet smooth, blank and readable from the dialogue mark.
        box(g,.83,.55,.036,0,.46,.119,C.stoneDark);
        box(g,.76,.49,.035,0,.46,.139,mat('granite','#aca89e',{roughness:.77}));
        box(g,1.16,.10,.36,0,.125,0,limestone);
      }
    }
  }
  monument(13,70,'arch',limestone,true);
  for(const [x,z,type] of [
    [13.9,64.5,'cross'],[16.2,64.8,'arch'],[16.4,67.0,'tablet'],[17.5,70.6,'obelisk'],
    [16.2,73.1,'arch'],[18.1,72.9,'ledger'],[20.0,63.8,'arch'],[20.4,66.3,'tablet'],
    [21.7,69.9,'cross'],[23.4,69.8,'arch'],[21.2,74.4,'ledger'],[23.6,73.5,'obelisk'],
    [26.7,64.1,'tablet'],[26.8,66.0,'arch'],[26.2,71.3,'arch'],[27.2,73.9,'tablet'],
    [12.1,80.9,'ledger'],[14.0,81.7,'cross'],[15.1,84.7,'tablet'],[18.2,83.5,'arch'],
    [19.5,85.8,'ledger'],[22.5,83.2,'obelisk'],[25.4,83.3,'arch'],[26.7,85.9,'tablet'],
  ]) monument(x,z,type,[limestone,granite,sandstone][Math.floor(gardenRandom()*3)]);

  // Uneven shoulder of disturbed earth with individual clods and a low rim at the turf.
  const moundCenterX=11.82, moundHalfLength=.99, moundHalfWidth=.66;
  const moundVertices=[moundCenterX,.166,70], moundUV=[.5,.5], moundIndices=[];
  const segments=28;
  for(const fraction of [.35,.7,1]){
    for(let i=0;i<segments;i++){
      const a=i*Math.PI*2/segments, edgeNoise=1+variation()*.14;
      const x=Math.cos(a)*moundHalfLength*fraction*edgeNoise, z=Math.sin(a)*moundHalfWidth*fraction*edgeNoise;
      moundVertices.push(moundCenterX+x,.034+.13*(1-fraction*fraction)+variation()*(fraction===1?.001:.038),70+z);
      moundUV.push(x,z);
    }
  }
  for(let i=0;i<segments;i++){
    const j=(i+1)%segments;
    moundIndices.push(0,1+j,1+i);
    for(const offset of [1,1+segments]) {
      const a=offset+i,b=offset+j;
      moundIndices.push(a,b,a+segments,b,b+segments,a+segments);
    }
  }
  const mound=new T.BufferGeometry();
  mound.setAttribute('position',new T.Float32BufferAttribute(moundVertices,3));
  mound.setAttribute('uv',new T.Float32BufferAttribute(moundUV,2));
  mound.setIndex(moundIndices); mound.computeVertexNormals();
  mesh(cemetery,mound,soil);
  for(let i=0;i<39;i++){
    const a=gardenRandom()*Math.PI*2,r=Math.sqrt(gardenRandom())*.93;
    const clod=ball(cemetery,.026+gardenRandom()*.042,moundCenterX+Math.cos(a)*moundHalfLength*r,.037+.13*(1-r*r),70+Math.sin(a)*moundHalfWidth*r,soil,0);
    clod.scale.set(1.2,.5,.92);
  }

  // Layered leaves and exposed limbs give the garden enclosure a mature canopy.
  for(const [x,z,k,bare] of [[10.5,62.7,.95,true],[17.9,61.8,1.25,false],[28.7,62.4,1.48,false],
    [29.7,72.3,1.28,false],[30.5,87.7,1.47,false],[17.3,88.4,1.32,false],[9.8,86.3,1.27,false]]) {
    const fork=[x+k*.24,2.31*k,z-k*.12], trunk=[x,.012,z];
    limb(trunk,fork,k*.30,k*.165,C.trunk,8);
    for(let i=0;i<5;i++){
      const a=(i+variation()*.4)*Math.PI*2/5;
      const reach=(1.19+gardenRandom()*.49)*k;
      const mid=[x+Math.cos(a)*reach*.56,(3.16+variation()*.73)*k,z+Math.sin(a)*reach*.56];
      const tip=[x+Math.cos(a)*reach,(4.12+variation()*.89)*k,z+Math.sin(a)*reach];
      limb(fork,mid,k*.12,k*.063,C.trunk);
      limb(mid,tip,k*.063,k*.019,C.trunk);
      for(const side of [-1,1]){
        const out=[tip[0]+Math.cos(a+side*.8)*k*.72,tip[1]+k*(.73+variation()*.38),tip[2]+Math.sin(a+side*.8)*k*.72];
        limb(tip,out,k*.023,k*.006,C.trunk,5);
        if(!bare){
          const crown=ball(cemetery,k*(.84+gardenRandom()*.55),out[0],out[1]+.14*k,out[2],foliage[(i+side+1)%3],2);
          crown.scale.set(1.07,.78,.94); crown.rotation.set(.2*side,a,.18*i);
        }
      }
      limb([x+Math.cos(a)*.68*k,.017,z+Math.sin(a)*.68*k],[x,.25*k,z],.014,.105*k,C.trunk);
    }
  }
  // Evergreen screening breaks up the suburban facades behind the hero headstone.
  for(let i=0;i<25;i++){
    const z=60.8+i*1.17,x=30.74+variation()*.36;
    const height=1.22+gardenRandom()*.67;
    for(let j=0;j<3;j++){
      const hedge=ball(cemetery,.65+j*.13,x+variation()*.45,height*.46+j*.16,z+variation()*.64,foliage[(i+j)%3],1);
      hedge.scale.set(.94,.88+j*.21,1.08);
    }
    if(i%3===1){
      const h=2.5+gardenRandom()*2.15;
      cyl(cemetery,.052,.092,h*.84,x,h*.42,z,C.trunk,6);
      for(const [heightRatio,radiusRatio] of [[.37,.17],[.56,.148],[.75,.112]]){
        const tier=ball(cemetery,h*radiusRatio,x,h*heightRatio,z,foliage[i%3],1);
        tier.scale.set(.85,1.9,.8);
      }
    }
  }
  for(const [x,z,k] of [[8.6,64,.46],[9,83,.54],[14.7,62.7,.65],[19.7,87,.75],[26.6,88,.53],[29,75.2,.57],[28.4,66,.67],[15.9,79.9,.35],[19.8,75.7,.4],[13.8,73.5,.27],[10.4,66.6,.22],[10.8,84.5,.37]]) {
    for(let i=0;i<6;i++){
      const tuft=ball(cemetery,k*(.29+gardenRandom()*.35),x+variation()*k,k*(.26+gardenRandom()*.35),z+variation()*k,foliage[(i+1)%foliage.length],1);
      tuft.scale.set(1.21,.63,.89);
    }
  }
  for(const [x,z] of [[12.47,69.2],[16.15,72.55],[21.5,69.55],[24,73.45],[26.35,86]]) {
    const vase=mat('rock','#a9a090');
    cyl(cemetery,.093,.066,.21,x,.13,z,vase,8);
    for(let i=0;i<6;i++){
      const dx=variation()*.25,dz=variation()*.25,y=.29+gardenRandom()*.14;
      limb([x,.18,z],[x+dx,y,z+dz],.009,.006,foliage[2],4);
      ball(cemetery,.041,x+dx,y,z+dz,mat('paint',i%3===0?'#b88772':'#d9c7a6'),1);
    }
  }
  const lampHousing=mat('paint','#403a31',{roughness:.72});
  for(const [x,z] of [[8.93,68.06],[11.6,75.58],[23.0,79.0]]){
    cyl(cemetery,.095,.16,.26,x,.15,z,lampHousing,8);
    cyl(cemetery,.043,.065,.59,x,.48,z,lampHousing,8);
    cyl(cemetery,.104,.075,.14,x,.83,z,glow('#e7bf8c'),8);
    cyl(cemetery,.054,.147,.09,x,.94,z,lampHousing,8);
  }
}

// ---------- street lamps (static ones; glass lives in the lamplight model) ----------
const lampGroup = grp('Streetlights', world);
const LAMP_H = 5.6;
function lampBody(g, glass, glassMat) {
  // Local origin at the sidewalk surface; returns nothing. Height ~2.8x a 2 m character, like the reference.
  cyl(g, .2, .24, .5, 0, .25, 0, C.black, 8);
  cyl(g, .07, .1, 2, 0, 1.4, 0, C.black, 8);
  return g;
}
function lampTop(g, glassMat) {
  // Everything above the 2.2 m bend pivot, in pivot-local coordinates.
  cyl(g, .06, .07, LAMP_H - 2.2 - .75, 0, (LAMP_H - 2.2 - .75) / 2, 0, C.black, 8);
  const y = LAMP_H - 2.2 - .45;
  box(g, .39, .07, .39, 0, y - .35, 0, C.black);
  box(g, .61, .075, .61, 0, y + .32, 0, C.black);
  box(g, .18, .1, .18, 0, y - .42, 0, C.black);
  for (const ox of [-.22, .22]) for (const oz of [-.22, .22]) box(g, .036, .72, .036, ox, y, oz, C.black, [Math.sign(oz)*.13,0,-Math.sign(ox)*.13]);
  cyl(g, .05, .42, .3, 0, y + .45, 0, C.black, 4, [0, Math.PI / 4, 0]);
  ball(g, .07, 0, y + .66, 0, C.black, 0);
  if (glassMat) cyl(g,.31,.21,.61,0,y,0,glassMat,4,[0,Math.PI/4,0]);
  else cyl(g,.298,.20,.595,0,y,0,mat('paint','#6f6a5e'),4,[0,Math.PI/4,0]);                  // unlit glass, seen when the glow model is hidden
}
for (const [x, z] of lamps) {
  const g = grp('Lamp', lampGroup); g.position.set(x, KERB, z);
  lampBody(g); const top = grp('top', g); top.position.y = 2.2; lampTop(top);
}

// ---------- the two bedrooms inside Lily's house (upstairs, front corners) ----------
// Built in Lily-house local space so the windows line up with the facade; omitted facade glass leaves the view open.
const rooms = grp('Bedrooms', world);
const lilyFrame = new T.Object3D(); lilyFrame.position.set(LILY.side * (FRONT + 4.5), 0, LILY.z); lilyFrame.rotation.y = -Math.PI / 2; lilyFrame.updateMatrixWorld();
function bedroom(name, x0, x1, wall, rug, bedColor, accent) {
  const g = grp(name, rooms);
  const fz = 4.38, bz = .1, y0 = 3.25, y1 = 6.15, wx = (x0 + x1) / 2, cx = x0 < 0 ? -3.3 : 3.3;
  const W = mat('plaster', wall);
  box(g, x1 - x0, .06, fz - bz, wx, y0, (fz + bz) / 2, mat('planks', '#ffffff'));   // floor
  box(g, x1 - x0, .06, fz - bz, wx, y1, (fz + bz) / 2, mat('plaster', '#f4efe9'));   // ceiling
  const doorX=x0<0?x1-1.02:x0+1.02;
  const doorLeft=doorX-.87, doorRight=doorX+.87;
  box(g,doorLeft-x0,y1-y0,.08,(x0+doorLeft)/2,(y0+y1)/2,bz,W);
  box(g,x1-doorRight,y1-y0,.08,(x1+doorRight)/2,(y0+y1)/2,bz,W);
  box(g,1.74,.46,.08,doorX,y1-.23,bz,W);
  for(const dx of [-.88,.88]) box(g,.12,2.47,.13,doorX+dx,y0+1.23,bz,C.trim);
  box(g,1.88,.115,.14,doorX,y0+2.47,bz,C.trim);
  if(x0<0){
    // Open toward the bedroom, clear of the opening and the bed.
    const leaf=grp('Boy bedroom door open',g);
    leaf.position.set(doorLeft+.035,y0,bz+.095);
    leaf.rotation.y=-Math.PI/2-.16;
    box(leaf,1.68,2.4,.065,.84,1.22,0,C.trim);
    for(const side of [-1,1]){
      box(leaf,1.33,.91,.025,.84,1.79,side*.043,mat('paint','#e1d7c8'));
      box(leaf,1.33,.71,.025,.84,.58,side*.043,mat('paint','#e1d7c8'));
      ball(leaf,.054,1.49,1.09,side*.076,C.black,1);
    }
  }                        // back wall
  for (const x of [x0, x1]) box(g, .08, y1 - y0, fz - bz, x, (y0 + y1) / 2, (fz + bz) / 2, W);
  // Front wall with the window opening (1.5 x 1.8 at y 4.75).
  const wl = cx - .75, wr = cx + .75, wb = 3.85, wt = 5.65;
  box(g, wl - x0, y1 - y0, .08, (x0 + wl) / 2, (y0 + y1) / 2, fz, W);
  box(g, x1 - wr, y1 - y0, .08, (wr + x1) / 2, (y0 + y1) / 2, fz, W);
  box(g, 1.5, wb - y0, .08, cx, (y0 + wb) / 2, fz, W);
  box(g, 1.5, y1 - wt, .08, cx, (wt + y1) / 2, fz, W);
  // Curtains either side, rug, bed against the side wall, bedside table under a picture frame.
  for(const s of [-1,1]) for(let i=0;i<7;i++)
    cyl(g,.052,.062,2.1,cx+s*(.84+i*.055),4.7,fz-.10-(i%2)*.04,mat('paint',accent),9);
  box(g, .1, .08, .1, cx, 5.8, fz - .1, C.white); box(g, 2.6, .05, .05, cx, 5.8, fz - .1, C.white);
  box(g, 2.8, .025, 1.95, wx, y0 + .04, 2.1, mat('paint', rug));
  const bx = x0 < 0 ? x0 + 1.1 : x1 - 1.1;
  box(g, 2, .45, 2.4, bx, y0 + .25, 1.5, C.white);
  box(g, 1.94, .28, 2.26, bx, y0 + .62, 1.54, mat('paint', bedColor));
  for(const dx of [-.95,.95]) box(g,.095,.27,1.67,bx+dx,y0+.51,1.8,mat('paint',bedColor));
  box(g,1.96,.035,.49,bx,y0+.777,1.99,mat('paint',accent));
  for(const dx of [-.96,.96]) cyl(g,.065,.065,1.25,bx+dx,y0+.69,.25,C.white,12);
  box(g, .9, .18, .5, bx, y0 + .78, .55, C.white);
  box(g, 2.1, 1.1, .12, bx, y0 + .6, .22, C.white);                              // headboard
  const tx = x0 < 0 ? x0 + 2.55 : x1 - 2.55;
  const tableZ=x0<0?2.18:.50;
  box(g, .6, .6, .5, tx, y0 + .3, tableZ, mat('paint', '#d98c3a'));
  box(g, .34, .44, .04, tx, y0 + .85, tableZ-.12, C.white); box(g, .26, .34, .02, tx, y0 + .85, tableZ-.09, mat('paint', '#9fd0ea'));
  const deskX=x0<0?x0+.82:x1-.82;
  box(g,1.24,.085,.59,deskX,4.16,3.9,C.white);
  for(const dx of [-.52,.52]) for(const dz of [-.23,.23]) box(g,.06,.86,.06,deskX+dx,3.69,3.9+dz,C.white);
  cyl(g,.09,.12,.047,tx,3.93,tableZ+.01,C.white,16);
  cyl(g,.018,.024,.23,tx,4.07,tableZ+.01,C.black,10);
  cyl(g,.115,.20,.18,tx,4.25,tableZ+.01,glow('#ffcfac'),16);
  g.applyMatrix4(lilyFrame.matrixWorld);
  return {g, cx, fz};
}
const lily = bedroom("Lily's bedroom", .9, 5.3, '#e8b4c2', '#8fd3e0', '#f29cc0', '#f2c84b');
// Fairy lights along the top of Lily's walls (emissive, part of the static model so the room reads at night).
{ const fl = grp('Fairy lights', rooms); const local = [];
  for (let x = 1; x < 5.25; x += .3) local.push([x, 5.9 - Math.abs(Math.sin(x * 2.1)) * .14, .22]);
  for (let z = .3; z < 4.3; z += .3) local.push([1.02, 5.9 - Math.abs(Math.sin(z * 2.1)) * .14, z]);
  for (const p of local) { const v = new T.Vector3(...p).applyMatrix4(lilyFrame.matrixWorld); ball(fl, .05, v.x, v.y, v.z, glow('#fff1c4'), 0); }
}
bedroom("Boy's bedroom", -5.3, -.9, '#7d6aa8', '#3d7fd0', '#2c4f8f', '#3f3a6b');

// Lily's side path continues from the sidewalk to a fenced yard and rear porch.
const backYard=grp('Lily side yard and rear porch',yards);
const pathEdge=5.72, pathWidth=2.14, pathX=pathEdge+pathWidth/2;
const actorWidth=1.57;
if(pathWidth<actorWidth+.42)throw new Error('Lily side walk needs shoulder clearance');
const fence=mat('planks','#a69375'), fencePost=mat('planks','#7a6550');
const gravel=mat('rock','#8e8271');
box(backYard,pathWidth+.16,.026,20.95,pathX,.014,2.33,gravel);
box(backYard,pathWidth,.056,.62,pathX,.076,13.13,C.sidewalk,[-.15,0,0]);
for(let i=0;i<13;i++){
  const z=12.12-i*1.56;
  box(backYard,pathWidth,.045,1.49,pathX,.032,z,C.sidewalk);
}
box(backYard,6.8,.046,2.1,3.22,.033,-7.86,C.sidewalk);
for(let i=0;i<5;i++){
  const z=-8.9-i*.94, x=.37+.053*i;
  box(backYard,1.85,.049,.89,x,.032,z,C.sidewalk,[0,(i%2)*.06,0]);
}
function privacyFence(x,z,length,angle=0){
  const segment=grp('Privacy screen',backYard);
  segment.position.set(x,0,z);segment.rotation.y=angle;
  for(let i=0;i<=Math.ceil(length/.16);i++){
    const u=Math.min(length,i*.16)-length/2;
    box(segment,.148,1.72,.075,u,.9,0,fence);
  }
  for(const y of [.37,1.3])box(segment,length+.11,.11,.095,0,y,.06,fencePost);
  const count=Math.ceil(length/2.55);
  for(let i=0;i<=count;i++)box(segment,.15,1.91,.16,length*(i/count-.5),.96,.045,fencePost);
}
privacyFence(8.45,-4.44,15.6,Math.PI/2);
privacyFence(-8.45,-9.1,6.5,Math.PI/2);
privacyFence(-4.57,-13,7.88);
privacyFence(5.22,-13,6.57);
box(backYard,2.32,.046,2.75,.64,.033,-13.23,C.sidewalk);
const deckBack=-4.63, deckFront=-7.02;
box(backYard,6.95,.53,deckBack-deckFront,0,.265,(deckBack+deckFront)/2,C.deck);
for(let i=0;i<3;i++){
  const height=.18*(3-i), z=deckFront-.19-.34*i;
  box(backYard,2.5,height,.34,0,height/2,z,C.deck);
}
for(const x of [-3.18,3.18]){
  box(backYard,.17,2.71,.18,x,1.875,-6.86,C.trim);
  box(backYard,.33,.52,.34,x,.79,-6.86,C.brick);
}
box(backYard,7.20,.15,2.75,0,3.3,-5.88,mat('shingle','#2c3a55'),[.08,0,0]);
for(const side of [-1,1]){
  const x=side*2.31;
  box(backYard,1.85,.09,.11,x,1.49,-6.88,C.white);
  for(let i=0;i<7;i++)box(backYard,.055,.87,.065,x+(i-3)*.26,1.03,-6.88,C.white);
  for(const oz of [-.46,0,.46]) {
    const shrub=ball(backYard,.37,side*4.16,.29,-6.4+oz,C.hedge,2);
    shrub.scale.set(1.15,.73,1);
  }
}
const duskWire=mat('paint','#41464a');
for(let i=0;i<20;i++){
  const x=(i/19-.5)*6.12;
  const y=3.24-.26*(1-(x/3.06)**2);
  ball(backYard,.040,x,y-.059,-6.94,glow('#ffe5b9'),1);
  if(i>0){
    const oldX=((i-1)/19-.5)*6.12;
    const oldY=3.24-.26*(1-(oldX/3.06)**2);
    box(backYard,Math.hypot(x-oldX,y-oldY),.026,.027,(x+oldX)/2,(y+oldY)/2,-6.94,duskWire,[0,0,Math.atan2(y-oldY,x-oldX)]);
  }
}
backYard.applyMatrix4(lilyFrame.matrixWorld);

// Upstairs landing: connects the two bedroom doorways and supports hallway dialogue.
const landing=grp('Upstairs landing',world);
const landingPaint=mat('plaster','#d9d0bf');
const railWood=mat('planks','#806046');
box(landing,10.6,.06,2.81,0,3.25,-1.305,mat('planks','#ece1cf'));
box(landing,10.6,.07,2.81,0,6.15,-1.305,landingPaint);
box(landing,10.6,2.9,.08,0,4.7,-2.71,landingPaint);
for(const x of [-5.28,5.28]) box(landing,.075,2.9,2.81,x,4.7,-1.305,landingPaint);
box(landing,10.6,.24,.055,0,3.39,-2.64,railWood);
for(const x of [-4.65,0,4.65]){
  box(landing,.66,.83,.052,x,4.89,-2.64,railWood);
  box(landing,.52,.68,.025,x,4.89,-2.601,C.trim);
  box(landing,.40,.54,.024,x,4.89,-2.584,mat('paint','#637c70'));
}
for(const x of [-4,0,4]){
  cyl(landing,.024,.024,.20,x,5.99,-1.3,C.black,10);
  cyl(landing,.20,.26,.14,x,5.82,-1.3,glow('#ffd9ad'),16);
}
landing.applyMatrix4(lilyFrame.matrixWorld);

// One storefront, with an open customer aisle and a two-sided checkout counter.
const shop=grp('Corner market',world);
shop.position.set(20,0,-91);
const tile=mat('concrete','#d8d4ca'), shopWood=mat('planks','#a98566');
const shopRed=mat('paint','#753e3a'), windowPane=mat('paint','#b8ced7',{transparent:true,opacity:.14,roughness:.2});
box(shop,11.4,.12,6.9,0,.045,0,tile);
box(shop,11.6,.25,7.15,0,3.88,0,C.foundation);
box(shop,11.4,3.75,.22,0,1.92,3.38,C.brick);
for(const x of [-5.62,5.62]) box(shop,.23,3.75,6.82,x,1.92,0,C.brick);
box(shop,11.4,.78,.23,0,3.39,-3.36,shopRed);
box(shop,11.25,.065,6.71,0,3.72,0,mat('paint','#e7dfd0'));
for(let x=-5.4;x<=5.41;x+=.9) box(shop,.016,.008,6.69,x,3.683,0,C.foundation);
for(let z=-3.15;z<=3.16;z+=.9) box(shop,11.22,.008,.016,0,3.682,z,C.foundation);
for(let x=-5.4;x<=5.41;x+=.9) box(shop,.014,.003,6.69,x,.107,0,C.foundation);
for(let z=-3.15;z<=3.16;z+=.9) box(shop,11.22,.003,.014,0,.108,z,C.foundation);
const marketFont=new FontLoader().parse(JSON.parse(await readFile(
  new URL('../../node_modules/three/examples/fonts/droid/droid_sans_bold.typeface.json',import.meta.url),'utf8')));
const greenLegend=new TextGeometry('LANTERN GREEN',{font:marketFont,size:.115,depth:.008,curveSegments:2});
greenLegend.center();
mesh(greenSign,greenLegend,C.white,[31.625,1.24,greenZ+2.13],[0,Math.PI/2,0]);
const stopLegend=new TextGeometry('STOP',{font:marketFont,size:.128,depth:.008,curveSegments:2});
stopLegend.center();
mesh(junction,stopLegend,C.white,[6.42,2.22,-93.131]);
const marketSign=new TextGeometry('CORNER MARKET',{font:marketFont,size:.29,depth:.014,curveSegments:2});
marketSign.center();
mesh(shop,marketSign,C.trim,[0,3.48,-3.49],[0,Math.PI,0]);
for(const x of [-5.45,-1.1,1.1,5.45]) box(shop,.19,3.0,.25,x,1.52,-3.36,C.trim);
for(const x of [-3.27,3.27]){
  box(shop,4.24,.69,.22,x,.37,-3.36,shopRed);
  box(shop,4.2,2.24,.036,x,1.82,-3.36,windowPane);
  box(shop,.075,2.28,.15,x,1.82,-3.36,C.black);
}
for(let i=0;i<12;i++)
  box(shop,.94,.075,1.1,-5.17+i*.94,3.07,-3.94,i%2?C.trim:shopRed,[.19,0,0]);
box(shop,11.4,.14,1.72,0,.075,-4.22,C.sidewalk);
for(const x of [-4.1,4.1]) box(shop,.33,.35,.07,x,2.79,-3.51,glow('#ffd7a4'));
box(shop,.69,1.04,3.15,2.18,.63,.63,shopWood);
box(shop,.86,.10,3.26,2.18,1.19,.63,C.black);
for(const z of [-.3,.55,1.4]) box(shop,.055,.68,.74,1.812,.65,z,shopRed);
for(const x of [-3.8,-1.2,4.25]) {
  const side=x>0?1:-1;
  const shelfZ=side>0?1.3:2.77;
  box(shop,1.73,2.26,.16,x,1.24,shelfZ+.29,shopWood);
  for(const y of [.33,.87,1.39,1.93,2.35])
    box(shop,1.73,.08,.61,x,y,shelfZ,shopWood);
  for(const dx of [-.85,.85])box(shop,.07,2.28,.63,x+dx,1.24,shelfZ,shopWood);
  for(let row=0;row<4;row++)for(let j=0;j<7;j++){
    const pkg=mat('paint',['#9a5749','#ccad72','#7b946d','#466777'][(row+j*3)%4]);
    box(shop,.17,.25+(j%3)*.033,.23,x-.66+j*.22,.51+row*.53,shelfZ-.052,pkg);
  }
}
for(const x of [-3.6,0,3.6]) box(shop,1.35,.06,.38,x,3.67,.42,glow('#fff0d4'));

// ---------- merge + export helpers ----------
// Metres per texture tile. siding/shingle use distinct generated cladding maps; the rest are Poly Haven CC0 photo maps (see materials/).
const STRIPE_M = {siding: .9, shingle: 1.2, planks: 2.4, plaster: 2.8, rock: 1.6, asphalt:2, concrete:2, turf:2.65, bark:.85, soil:.72, gravel:.76, granite:1.1};
const PHOTO = {planks: ['brown_planks_04', .65], plaster: ['rough_plaster_03', .6], rock: ['rock_05', 1], asphalt:['asphalt_track',.65], concrete:['concrete_floor_01',.52], turf:['leafy_grass',.46], bark:['bark_brown_02',.55]};
function projectUV(geo, metres) {
  const {position: p, normal: nrm, uv} = geo.attributes;
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i)), nz = Math.abs(nrm.getZ(i));
    const flat = ny >= Math.max(nx, nz), side = nx > nz;
    // Boards run horizontally: v follows height on walls; on roofs it follows the slope direction.
    const u = flat ? (side ? p.getZ(i) : p.getX(i)) : (side ? p.getZ(i) : p.getX(i));
    const v = flat ? (nx > nz ? p.getX(i) : p.getZ(i)) + p.getY(i) : p.getY(i);
    uv.setXY(i, u / metres, v / metres);
  }
}
function merged(root, name) {
  // Bake transforms and merge per material inside each top-level group: few draw calls, deterministic order.
  const out = grp(name); root.updateMatrixWorld(true);
  for (const part of [...root.children]) {
    const g = grp(part.name, out), buckets = new Map();
    part.traverse(o => {
      if (!o.isMesh) return;
      let geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
      geo = geo.index ? geo.toNonIndexed() : geo;
      for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) geo.deleteAttribute(k);
      const kind = o.material.name.split('-')[0];
      if (STRIPE_M[kind]) projectUV(geo, STRIPE_M[kind]);
      (buckets.get(o.material) ?? buckets.set(o.material, []).get(o.material)).push(geo);
    });
    for (const [material, geometries] of buckets) {
      const baked = mergeGeometries(geometries, false);
      const geometry = part.name === 'Cemetery' ? mergeVertices(baked) : baked;
      const surface = new T.Mesh(geometry, material);
      surface.name = `${part.name} ${material.name}`;
      g.add(surface);
    }
  }
  return out;
}
function png(w, h, f) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = f(x, y), k = y * (w * 3 + 1) + 1 + x * 3; raw[k] = raw[k + 1] = raw[k + 2] = v; }
  const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]); let c = 0xffffffff; for (const b of body) { c ^= b; for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0); } const L = Buffer.alloc(4), Tl = Buffer.alloc(4); L.writeUInt32BE(data.length); Tl.writeUInt32BE((c ^ 0xffffffff) >>> 0); return Buffer.concat([L, body, Tl]); };
  const hdr = Buffer.alloc(13); hdr.writeUInt32BE(w, 0); hdr.writeUInt32BE(h, 4); hdr[8] = 8; hdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
// Neutral cladding maps keep the per-house colors and break the uniform stripe at close range.
function noisePixel(x,y){
  let v=Math.imul(x,374761393)+Math.imul(y,668265263)|0;
  v=Math.imul(v^(v>>>13),1274126177);
  return ((v^(v>>>16))>>>0)/4294967296;
}
const sidingMap=png(256,256,(x,y)=>{
  const row=y>>6, lap=y%64;
  if(lap<2)return 156;
  const grain=4*Math.sin(y*.59+Math.sin(x*Math.PI/64+row)*1.7)+noisePixel(x,y)*8;
  return Math.round(224+12*noisePixel(row,71)+grain-38*Math.exp(-lap*.21));
});
const roofMap=png(256,256,(x,y)=>{
  const row=y>>5, lap=y%32;
  const stagger=(x+(row%2)*31)%256;
  const tab=stagger>>6, seam=stagger%64;
  const aggregate=noisePixel(x,y);
  const shadow=lap<2?35:seam<2&&lap>10?24:0;
  return Math.round(171+26*noisePixel(tab,row)+44*aggregate-shadow);
});
const soilMap=png(256,256,(x,y)=>{
  const clumps=noisePixel(x>>2,y>>2), grains=noisePixel(x,y);
  const waves=Math.sin(x*Math.PI/32)*Math.sin(y*Math.PI/64);
  return Math.round(145+clumps*42+grains*39+waves*15);
});
const gravelMap=png(256,256,(x,y)=>{
  const chip=noisePixel(Math.floor((x+(y%3)*2)/4),y>>2);
  return Math.round(156+chip*66+noisePixel(x,y)*21);
});
const graniteMap=png(256,256,(x,y)=>{
  const veins=Math.sin(x*Math.PI/64+Math.sin(y*Math.PI/64)*1.9);
  return Math.round(202+noisePixel(x,y)*24+veins*9+noisePixel(x>>3,y>>3)*12);
});
async function exportModel(scene) {
  const gltf = await new GLTFExporter().parseAsync(scene, {binary: false});
  const kinds = new Set((gltf.materials ?? []).map(m => m.name.split('-')[0]).filter(k => STRIPE_M[k]));
  if (!kinds.size) return gltf;
  gltf.images = []; gltf.textures = []; gltf.samplers = [{magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497}];
  const tex = uri => { gltf.images.push({uri}); return gltf.textures.push({sampler: 0, source: gltf.images.length - 1}) - 1; };
  const cladding={};
  for(const [kind,buffer] of [['siding',sidingMap],['shingle',roofMap],['soil',soilMap],['gravel',gravelMap],['granite',graniteMap]])
    if(kinds.has(kind))cladding[kind]=tex(`data:image/png;base64,${buffer.toString('base64')}`);
  const jpg = async f => `data:image/jpeg;base64,${(await readFile(new URL(`./materials/${f}.jpg`, import.meta.url))).toString('base64')}`;
  const photo = {};
  for (const k of Object.keys(PHOTO)) if (kinds.has(k)) photo[k] = [tex(await jpg(`${PHOTO[k][0]}-Diffuse`)), tex(await jpg(`${PHOTO[k][0]}-nor_gl`))];
  for (const m of gltf.materials) {
    const k = m.name.split('-')[0];
    if (k in cladding) m.pbrMetallicRoughness.baseColorTexture = {index: cladding[k]};
    else if (photo[k]) { m.pbrMetallicRoughness.baseColorTexture = {index: photo[k][0]}; m.normalTexture = {index: photo[k][1], scale: PHOTO[k][1]}; }
  }
  return gltf;
}
function bounds(obj) { const b = new T.Box3().setFromObject(obj); return {min: b.min.toArray(), max: b.max.toArray(), center: b.getCenter(new T.Vector3()).toArray(), size: b.getSize(new T.Vector3()).toArray()}; }

// ---------- lamplight model: glass + glow pools for every static lamp ----------
const poolMat = new T.MeshBasicMaterial({name: 'pool', color: '#ffffff', vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide});
function pool(g, x, z, radius = 3.6) {
  // A flat disc that hugs road / kerb / lawn heights, alpha fading outward; unlit so it reads in any grade.
  const rings = 7, segs = 36, pos = [], col = [], idx = [];
  const heightAt = (px) => { const a = Math.abs(px); return a < ROAD ? .04 : a < WALK ? KERB + .02 : .03; };
  for (let r = 0; r <= rings; r++) for (let s = 0; s < segs; s++) {
    const rr = radius * r / rings, a = s / segs * Math.PI * 2, px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr;
    pos.push(px, heightAt(px), pz); const alpha = .42 * (1 - r / rings) ** 1.6; col.push(1, .78, .42, alpha);
  }
  for (let r = 0; r < rings; r++) for (let s = 0; s < segs; s++) {
    const a = r * segs + s, b = r * segs + (s + 1) % segs, c = a + segs, d = b + segs; idx.push(a, c, b, b, c, d);
  }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 4)); geo.setIndex(idx); geo.computeVertexNormals();
  mesh(g, geo, poolMat);
}
const lampGlass = glow('#ffd27a');
const lightScene = new T.Scene();
const lightRoot = grp('Lamplight', lightScene);
for (const [x, z] of lamps) { cyl(lightRoot,.31,.21,.61,x,KERB+LAMP_H-.45,z,lampGlass,4,[0,Math.PI/4,0]); pool(lightRoot, x, z); }

// ---------- hero streetlight: kept as a hierarchy so it can bend ----------
const heroScene = new T.Scene();
const hero = grp('Streetlight hero', heroScene); hero.position.set(HERO[0], KERB, HERO[1]);
const heroBase = grp('Base', hero); lampBody(heroBase);
const bend = grp('Bend', hero); bend.position.y = 2.2;                           // rotate this node to bend the lamp toward the house
const head = grp('Head', bend); lampTop(head, glow('#ffd27a'));
const heroPool = grp('Glow pool', hero); heroPool.position.set(-HERO[0], -KERB, -HERO[1]); pool(heroPool, HERO[0], HERO[1], 4);

// ---------- write ----------
const out = new URL('../../public/environments/suburban/', import.meta.url);
await mkdir(out, {recursive: true});
const mapScene = new T.Scene(); mapScene.name = 'Suburban'; mapScene.add(merged(world, 'Suburban'));
const files = {};
for (const [file, scene] of [['Suburban.gltf', mapScene], ['Suburban-lamplight.gltf', lightScene], ['Streetlight-hero.gltf', heroScene]]) {
  const json = JSON.stringify(await exportModel(scene));
  await writeFile(new URL(file, out), json);
  files[file] = {bytes: json.length, sha256: createHash('sha256').update(json).digest('hex'), ...bounds(scene)};
}

// Studio project: each model keeps real metres (modelHeight = its true height, scale 1), placed at its own bounds.
const data = buf => `data:model/gltf+json;base64,${buf.toString('base64')}`;
const model = (id, name, file, asset) => {
  const b = files[file];
  return {id, name, kind: 'model', asset, p: [b.center[0], b.min[1], b.center[2]], r: [0, 0, 0], s: [1, 1, 1], modelHeight: +b.size[1].toFixed(4)};
};
// Bedroom window position in world space (for the bedroom camera and the manifest).
const lilyWin = new T.Vector3(3.3, 4.75, 4.5).applyMatrix4(lilyFrame.matrixWorld).toArray().map(v => +v.toFixed(3));
const boyWin = new T.Vector3(-3.3, 4.75, 4.5).applyMatrix4(lilyFrame.matrixWorld).toArray().map(v => +v.toFixed(3));
const localLight=(x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(lilyFrame.matrixWorld).toArray();
const practicals=[
  ['Lily bedroom warm fill', localLight(2.9,5.13,2.95), '#ffd0a8', 16],
  ['Lily bedside bounce',localLight(3.9,4.83,1.24),'#ffe1c5', 9],
  ['Boy bedroom warm fill', localLight(-2.9,5.13,2.95), '#ffe1c3', 14],
  ['Green entrance light',[34.7,2.84,-55.58],'#ffddb2',38],
  ['Green pavilion light',[27.9,2.39,-54.3],'#f9dfba',27],
  ['Rear lane south return',[34.2,3.85,-87.9],'#f8d0a3',82],
  ...[-66,-42,-2,21,41].map((z,i)=>['Rear lane practical '+(i+1),[38.0,4.13,z],'#f5cfac',55]),
  ['Rear lane middle',[37.9,4.2,-25.5],'#f3c79a',85],
  ['Rear lane main-street join',[12.0,3.95,54.3],'#ffcf9f',51],
  ['Rear lane north return',[34.8,4.1,53.5],'#ffe1ae',68],
  ['Lily side yard fill',localLight(7.2,2.85,1.15),'#e5ddc8',26],
  ['Lily rear porch practical',localLight(.82,2.64,-7.33),'#ffc996',33],
  ['Junction crossing fill',[-5.1,3.25,-92.1],'#f4d4a7',43],
  ['Park entrance practical',[-6.9,2.75,61.2],'#eecfad',37],
  ...[-3.8,0,3.8].map(x=>['Landing pendant '+x,localLight(x,5.56,-1.26),'#ffd1a0',14]),
  ...[-3.1,0,3.2].map(x=>['Market practical '+x,[20+x,3.02,-90.9],'#fff1da',24]),
  ['Cemetery path practical',[9.7,3.5,70.0],'#c5d6f7',27],
  ...[[8.93,68.06],[11.6,75.58],[23.0,79.0]].map(([x,z],i)=>['Cemetery path lantern '+(i+1),[x,.84,z],'#ffd8a4',7]),
  ['Hero lamp practical', [HERO[0],KERB+LAMP_H-.74,HERO[1]], '#ffc37e', 110],
  ...lamps.filter(([,z])=>z>=-26&&z<=34).map(([x,z],i)=>['Street practical '+(i+1),[x,KERB+LAMP_H-.74,z],'#ffd19a',75]),
];
const cameras = [
  ['Street night', [-1.2, 1.5, 34], [0, 2.6, -60]],
  ['Lamp row', [ROAD + .9, .9, 20], [ROAD + .6, 4.5, -10]],
  ['Lily house', [-3.4, 2.24, -14], [10.7, 3.15, -7.5], 19],
  ["Lily's bedroom window", [lilyWin[0] + 3.76, 4.66, lilyWin[2] - .58], [lilyWin[0] - .4, 4.67, lilyWin[2] + .16], 17],
  ["Boy's bedroom", [boyWin[0] + .5, 4.8, boyWin[2] + 2.1], [boyWin[0] + 3.4, 3.6, boyWin[2] - 1.1], 18],
  ['Hero lamp worm', [-1.5, .92, -9.8], [HERO[0], 4.48, HERO[1]]],
  ['Playground sign', [-3.5, 1.6, 60], [-8.2, 2, 64]],
  ['Cemetery', [9.5, 1.6, 64], [13, 1, 70]],
  ['End of street', [0, 7, -30], [0, 3, -110]],
  ['Rule sign dialogue',[-3.1,1.75,60.15],[-8.7,1.55,63.4],14],
  ['Hero grave dialogue',[8.65,1.65,68.15],[12.35,1.25,70.0],14],
  ['Upstairs landing',localLight(-4.66,4.97,-1.63),localLight(2.3,4.4,-.73),19],
  ['Corner market exterior',[15,2.65,-106.8],[20,1.87,-94.35],18],
  ['Corner market counter',[21.43,1.86,-94.20],[21.97,1.35,-89.63],12],
  ['Boy bedroom reverse',localLight(-2.28,4.85,3.72),localLight(-1.90,4.36,-.16),15],
  ['Boy bedroom threshold',localLight(-4.12,4.85,-2.18),localLight(-1.87,4.39,.46),15],
  ['Lily bedside reaction',localLight(4.42,5.05,.38),localLight(2.98,4.53,3.13),15],
  ['Driveway and porch',[-3.2,2.08,36.4],[14.0,2.15,40.95],18],
  ['T-junction crossing',[-7.5,1.72,-88],[1,1.4,-102],17],
  ['Lily side yard approach',localLight(7.02,1.75,12.55),localLight(6.78,1.14,6.8),18],
  ['Lily side yard passage',localLight(6.78,1.72,5.48),localLight(6.78,1.27,-1.1),23],
  ['Lily rear porch',localLight(4.38,1.94,-11.4),localLight(.27,1.61,-5.35),18],
  ['Rear lane overview',[18,104,-17.3],[18,0,-22],13],
  ['Rear lane walk',[34.8,1.72,-32.5],[36.85,1.2,-22.8],21],
  ['Rear lane return',[35.3,1.74,-85.3],[36.3,1.19,-96.3],19],
  ['Rear lane entrance',[8.4,1.76,56.4],[25,1.21,55.38],20],
  ['Lantern Green entrance',[38.1,1.75,-57.5],[29.5,1.28,-53.45],17],
  ['Lantern Green bench',[29.67,1.71,-51.18],[27.5,1.17,-54.74],14],
  ['Neighborhood aerial',[68,104,21],[10,0,-23],24],
  ['Cemetery gate',[2.38,1.75,68.73],[8.16,1.62,69.30],15],
  ['Cemetery garden path',[10.04,1.77,73.49],[17.4,1.30,76.39],16],
  ['Cemetery overview',[10.3,14.0,59.8],[18.1,0,75.1],19],
];
const project = {version: 1, id: 'suburban-environment-v1', name: 'Suburban', duration: cameras.length * 5,
  entities: [
    model('suburban-set', 'Suburban street', 'Suburban.gltf', 'suburban-model'),
    model('suburban-lamplight', 'Lamplight (hide for day / lights out)', 'Suburban-lamplight.gltf', 'suburban-lamplight'),
    model('suburban-hero-lamp', 'Streetlight hero', 'Streetlight-hero.gltf', 'suburban-hero-lamp'),
    ...practicals.map(([name,p,color,power],i)=>({id:'suburban-light-'+i,name,kind:'light',asset:'Point Light',p,r:[0,0,0],s:[1,1,1],color,power})),
    ...cameras.map(([name, p, target, focal = 30], i) => ({id: `suburban-camera-${i}`, name: `Suburban ${name}`, kind: 'camera', asset: 'Film Camera', p, r: [0, 0, 0], s: [1, 1, 1], target, focal, movement: 'Static'})),
  ],
  keys: [],
  clips: cameras.map(([name], i) => ({id: `suburban-shot-${i}`, track: 'shot', name: `Suburban ${name}`, start: i * 5, end: (i + 1) * 5, entity: `suburban-camera-${i}`})),
  assets: Object.fromEntries(await Promise.all([['suburban-model', 'Suburban', 'Suburban.gltf'], ['suburban-lamplight', 'Suburban lamplight', 'Suburban-lamplight.gltf'], ['suburban-hero-lamp', 'Streetlight hero', 'Streetlight-hero.gltf']]
    .map(async ([id, name, file]) => [id, {name, type: 'model', data: data(await readFile(new URL(file, out)))}]))),
  lighting: 'Night', grade: 'Film', ratio: '9:16', quality: 'Balanced', guides: false, safe: false, safeMargin: 10};
await writeFile(new URL('Suburban.blockfilm', out), JSON.stringify(project));
await writeFile(new URL('manifest.json', out), JSON.stringify({name: 'Suburban', source: 'https://www.youtube.com/shorts/5oNCSNqaW4M', approximate: true, cast: false, seed: 5150,
  characterHeightAssumed: 2, heroLamp: {position: [HERO[0], KERB, HERO[1]], bendPivotHeight: 2.2, height: LAMP_H},
  windows: {lily: lilyWin, boy: boyWin}, lamps: lamps.map(([x, z]) => [x, KERB, z]), cameras, files}, null, 2));
console.log(Object.entries(files).map(([f, b]) => `${f} ${(b.bytes / 1e6).toFixed(2)} MB, ${b.size.map(v => v.toFixed(1)).join('x')} m`).join('\n'));
