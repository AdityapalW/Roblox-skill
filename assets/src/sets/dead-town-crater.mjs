import { T, mat, mesh } from '../../../tools/asset-kit.mjs';

const moss = mat('art:dead-town-moss', '#515f2e');
const basalt = mat('art:dead-town-basalt', '#5f574b');
// Glowing pool (owner's cave reference, 2026-12-11): deep blue water that lights itself, with brighter specks on it.
const water = mat('art:dead-town-water', '#0c3f96', {
  rough:.18, metal:.1, glow:'#1e96ff', glowAmount:3.2,
});
const speck = mat('crater-pool-speck', '#bfefff', { glow:'#6fd8ff', glowAmount:4.5 });
const glowCap = mat('crater-glowcap', '#8fe9ff', { glow:'#35c9ff', glowAmount:3 });
const glowStalk = mat('crater-glowstalk', '#d5f1f4', { glow:'#8fdcf5', glowAmount:.7 });
const reed = mat('crater-reed', '#4d6a35');
const petal = [mat('crater-flower-white', '#e9e6d6'), mat('crater-flower-violet', '#8a78c8'), mat('crater-flower-yellow', '#d9b94a')];
const firefly = mat('crater-firefly', '#d8f6ff', { glow:'#9fe6ff', glowAmount:6 });
const rimStone = mat('weathered-rim-outcrops', '#6d6554');
const ground = mat('art:dead-town-crater', '#6d5c42');
const centerZ = -75;
const segments = 112;
const tau = Math.PI * 2;

// Keep the old north approach grade. The far side takes the erosion and the water.
function pitWeight(a) {
  return Math.min(1,Math.max(0, -Math.cos(a) + .29) ** .74);
}
function shape(radius, a) {
  const south = pitWeight(a);
  const rimNoise = Math.sin(a*5+.5)*.93 + Math.sin(a*9-.6)*.43 + Math.sin(a*17)*.19;
  const rimShift = rimNoise * Math.max(0, Math.min(1, (radius-8)/6)) *
    Math.min(1, (1-Math.cos(a))*1.9);
  const r = radius + rimShift;
  let y = radius <= 8 ? -2.5 : Math.min(0, -2.5+(radius-8)/7*2.5);
  if (radius > 8) {
    const cut = Math.max(0, 1-Math.abs(radius-11.1)/3.1);
    const ledges = Math.sin(radius*3.65+Math.sin(a*11)*.8)*.15 +
      Math.sin(a*24+radius*.92)*.11+Math.sin(a*43+radius*.9)*.1;
    y += ledges * Math.sin(Math.PI*Math.min(1,(radius-8)/7)) * (1-Math.max(0,Math.cos(a))**7);
    y -= cut*south*2.8;
    y += Math.max(0,1-Math.abs(radius-15.3)/2.7) * (1-Math.max(0,Math.cos(a))**7) *
      (.36+Math.sin(a*7)*.22+Math.sin(a*15)*.15);
  }
  return [Math.sin(a)*r,y,centerZ+Math.cos(a)*r];
}

export function buildCrater(g, rr, rnd, { rubble, shrub, leaf, stem }) {
  const rings = [0, 8, 8.5, 9, 9.5, 10, 10.5, 11, 11.5, 12, 12.5, 13, 13.5, 14, 14.5, 15, 15.5, 16, 17, 18];
  const pos = [], uvs = [], index = [];
  const geometry = new T.BufferGeometry();
  for (const r of rings) {
    for (let j = 0; j <= segments; j++) {
      const p = shape(r,j/segments*tau);
      pos.push(...p);
      uvs.push((p[0]+20)/40,(p[2]-centerZ+20)/40);
    }
  }
  // Smooth the rock contours with shared normals while keeping material boundaries.
  for (let i = 0; i < rings.length-1; i++) {
    for (let j = 0; j < segments; j++) {
      const k = i*(segments+1)+j, l = k+segments+1;
      if (i === 0) index.push(k,l,l+1);
      else index.push(k,l,k+1,k+1,l,l+1);
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs,2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const normals = geometry.getAttribute('normal');
  for (let i = 1; i < rings.length; i++) {
    const first=i*(segments+1), last=first+segments;
    const n = new T.Vector3().fromBufferAttribute(normals,first)
      .add(new T.Vector3().fromBufferAttribute(normals,last)).normalize();
    normals.setXYZ(first,n.x,n.y,n.z);
    normals.setXYZ(last,n.x,n.y,n.z);
  }
  mesh(g,geometry,ground);

  // Meet the forest slab at z = -57. The rim is exactly level at the outer join.
  const terrain = new T.Shape();
  terrain.moveTo(-80,56.98); terrain.lineTo(80,56.98); terrain.lineTo(80,140);
  terrain.lineTo(-80,140); terrain.closePath();
  const hole = new T.Path();
  for (let j=0; j<segments; j++) {
    const [x,,z]=shape(18,j/segments*tau);
    if (j===0) hole.moveTo(x,-z);
    else hole.lineTo(x,-z);
  }
  hole.closePath(); terrain.holes.push(hole);
  const surround = new T.ShapeGeometry(terrain);
  const uv = surround.getAttribute('uv');
  for (let i=0; i<uv.count; i++) uv.setXY(i,uv.getX(i)*.33,uv.getY(i)*.33);
  mesh(g,surround,moss,[0,-.002,0],[-Math.PI/2,0,0]);

  // One broad side pocket. The mesh clips naturally against the rock at constant elevation.
  const lake = new T.Shape();
  for (let j=0;j<=56;j++) {
    const t=j/56, a=1.23+t*3.82;
    const [x,,z]=shape(14.9,a);
    if (j===0) lake.moveTo(x,centerZ-z);
    else lake.lineTo(x,centerZ-z);
  }
  for (let j=56;j>=0;j--) {
    const [x,,z]=shape(8.08,1.23+j/56*3.82);
    lake.lineTo(x,centerZ-z);
  }
  lake.closePath();
  const lakeGeometry = new T.ShapeGeometry(lake);
  const lakeUV = lakeGeometry.getAttribute('uv');
  for (let i=0; i<lakeUV.count; i++) lakeUV.setXY(i,(lakeUV.getX(i)+15)/30,(lakeUV.getY(i)+15)/30);
  mesh(g,lakeGeometry,water,[0,-2.585,centerZ],[-Math.PI/2,0,0]);

  for (let i=0;i<455;i++) {
    const a=rr(0,tau), r=rr(8.3,19), p=shape(r,a);
    if ((Math.abs(p[0])<2.4 && p[2]>centerZ) || p[1]<-2.585) continue;
    if (i%4) {
      const size=r>14.4 ? rr(.145,.56) : rr(.11,.4);
      rubble(...p,size,rnd()<.42 ? basalt : rimStone);
    } else if (r>12.5 || (r>8.4 && r<9.5)) shrub(...p,rr(.25,.66),16);
  }
  for (const [r,a,s] of [[14.5,2.39,1.02],[13.6,2.43,.79],[15.1,3.35,.95],[14.1,3.5,.79],[14.2,4.26,1.02],[16,4.94,.85],
    [13.9,1.42,.88],[17.4,5.87,1.05],[17.7,.47,.89],[15.5,5.25,.66]]) {
    rubble(...shape(r,a),s,basalt);
  }

}

// Called last by dead-town.mjs, so the random placement of everything built before it stays as it was.
export function dressHut(g, rr, rnd, { rubble, shrub, leaf, stem }) {
  // ── Small things round the hut (owner, 2026-12-11): bushes against the walls, grass, pebbles, flowers, glowing
  //    mushrooms, reeds, light specks on the pool and fireflies. The door path north of the hut stays clear for the actors. ──
  const floorY = -2.5;
  const path = (x,z) => Math.abs(x) < 2.3 && z > centerZ + 1.6;
  const inHut = (x,z) => Math.abs(x) < 2.6 && Math.abs(z-centerZ) < 2.45;
  const spot = (r0,r1) => { for (let n=0;n<20;n++) { const a=rr(0,tau), r=rr(r0,r1), x=Math.sin(a)*r, z=centerZ+Math.cos(a)*r; if (!path(x,z) && !inHut(x,z)) return [x,z]; } return null; };
  for (let i=0;i<120;i++) {                                            // bushes hugging the walls, thick enough to read in a close shot
    const side=i%4, t=rr(-1,1); let x, z;
    if (side===0) { x=-2.7-rr(0,.7); z=centerZ+t*2.6; } else if (side===1) { x=2.7+rr(0,.7); z=centerZ+t*2.6; }
    else if (side===2) { x=t*2.9; z=centerZ-2.55-rr(0,.7); } else { x=t<0 ? -rr(1.05,3.1) : rr(2.1,3.1); z=centerZ+2.45+rr(0,.35); }
    const size=rr(.5,1.15); shrub(x,floorY,z,size,46);
    if (i%3===0) shrub(x,floorY+size*.55,z,size*.7,30);                  // some climb the wall
  }
  for (let i=0;i<300;i++) {                                            // grass tufts across the floor
    const p=spot(2.9,8.3); if (!p) continue;
    for (let k=0;k<6;k++) leaf(p[0]+rr(-.14,.14),floorY,p[1]+rr(-.14,.14),rr(.1,.26),Math.floor(rr(0,4)),rr(0,6.28),rr(.04,.28));
  }
  for (let i=0;i<110;i++) { const p=spot(2.8,8.2); if (p) rubble(p[0],floorY,p[1],rr(.05,.18),rnd()<.5 ? basalt : rimStone); }
  const bloom = new T.IcosahedronGeometry(1,0);
  for (let i=0;i<70;i++) {                                             // small flowers on thin stems
    const p=spot(3,8.2); if (!p) continue; const h=rr(.14,.34);
    stem([p[0],floorY,p[1]],[p[0]+rr(-.04,.04),floorY+h,p[1]+rr(-.04,.04)],.008,.005,reed);
    mesh(g,bloom,petal[i%3],[p[0],floorY+h,p[1]]).scale.setScalar(rr(.03,.055));
  }
  const capShape = new T.SphereGeometry(1,8,4,0,tau,0,Math.PI/2);
  for (let c=0;c<34;c++) {                                             // glowing mushrooms, in clumps
    const p=spot(2.9,8.3); if (!p) continue;
    for (let k=0;k<Math.floor(rr(3,7));k++) {
      const x=p[0]+rr(-.45,.45), z=p[1]+rr(-.45,.45), h=rr(.14,.46), r=rr(.07,.19);
      if (path(x,z) || inHut(x,z)) continue;
      mesh(g,new T.CylinderGeometry(.02,.032,h,5),glowStalk,[x,floorY+h/2,z]);
      const cap=mesh(g,capShape,glowCap,[x,floorY+h,z]); cap.scale.set(r,r*.7,r);
    }
  }
  for (let i=0;i<260;i++) {                                            // reeds at the waterline, specks on the water
    const a=rr(1.28,5),r=rr(8.05,14.6),p=shape(r,a);
    if (p[1] < -2.5 && p[1] > -2.8 && i%2) {
      for (let k=0;k<3;k++) stem([p[0]+rr(-.1,.1),p[1],p[2]+rr(-.1,.1)],[p[0]+rr(-.2,.2),p[1]+rr(.45,1.15),p[2]+rr(-.2,.2)],.013,.004,reed);
    } else if (p[1] < -2.68) {
      const d=mesh(g,new T.CircleGeometry(rr(.03,.13),6),speck,[p[0],-2.572,p[2]],[-Math.PI/2,0,0]); d.scale.x=rr(.6,1.8);
    }
  }
  for (let i=0;i<46;i++) {                                             // fireflies over the pool and round the hut
    const a=rr(0,tau), r=rr(3.2,13.5), x=Math.sin(a)*r, z=centerZ+Math.cos(a)*r; if (path(x,z) || inHut(x,z)) continue;
    mesh(g,bloom,firefly,[x,floorY+rr(.3,2.4),z]).scale.setScalar(rr(.018,.035));
  }
}
