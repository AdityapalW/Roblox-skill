import * as THREE from 'three';
import { bar, box, canvasTexture, cyl, mesh, std } from '../kit.js';
import { rng } from '../../core/math.js';

function finish(map, color, roughness, bumpScale = 0) {
  const material = new THREE.MeshStandardMaterial({ color: map ? '#fff' : color, map, roughness, bumpMap: bumpScale ? map : null, bumpScale });
  material.userData.instanceOwned = true;
  return material;
}

function masonry() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    const random = rng(271);
    ctx.fillStyle = '#ab8c76';
    ctx.fillRect(0, 0, w, h);
    for (let row = 0; row < 16; row++) for (let col = -1; col < 8; col++) {
      const x = col * 64 + (row % 2) * 32;
      ctx.fillStyle = `hsl(${16 + random() * 8}, 34%, ${45 + random() * 14}%)`;
      ctx.fillRect(x + 1, row * 32 + 2, 62, 29);
    }
    for (let i = 0; i < 14500; i++) {
      ctx.fillStyle = i % 2 ? '#ecd6b328' : '#543d372a';
      ctx.fillRect(random() * w, random() * h, 2, 1.7);
    }
  }, { repeat: [1, 1] });
}

// Re-map a box's UVs to metres so a texture tile covers tileW × tileH of wall on every face, whatever the box size.
function worldUV(object, tileW, tileH) {
  const { position: p, normal: n, uv } = object.geometry.attributes;
  const s = object.scale || { x: 1, y: 1, z: 1 };
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
    const x = p.getX(i) + object.position.x, y = p.getY(i) + object.position.y, z = p.getZ(i) + object.position.z;
    if (ny > 0.5) uv.setXY(i, x / tileW, z / tileH);
    else if (nx > 0.5) uv.setXY(i, z / tileW, y / tileH);
    else uv.setXY(i, x / tileW, y / tileH);
  }
  uv.needsUpdate = true;
  return object;
}

function reflection() {
  return canvasTexture(512, 256, (ctx, w, h) => {
    const random = rng(114);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#607ea9'); sky.addColorStop(0.67, '#9daac0'); sky.addColorStop(1, '#5e645c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.filter = 'blur(5px)';
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = i % 2 ? '#38474533' : '#75816c55';
      ctx.beginPath();
      ctx.ellipse(random() * w, h * (0.66 + random() * 0.42), 3 + random() * 18, 7 + random() * 20, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = '#eee2dd26';
      ctx.fillRect(random() * w, h * 0.23 + random() * 38, 22 + random() * 84, 7 + random() * 12);
    }
  });
}

// Leafy surface for canopy masses: hundreds of small leaf shapes in mixed tones, with bump, so a smooth mass reads as foliage.
const foliageCache = {};
function foliageTexture(flowering) {
  const key = flowering ? 'blossom' : 'leaf';
  if (key in foliageCache) return foliageCache[key];
  return (foliageCache[key] = canvasTexture(256, 256, (ctx, w, h) => {
    const random = rng(flowering ? 41 : 42);
    const tones = flowering ? ['#b98487', '#e2b3b3', '#f3d6cf', '#cf9fa1', '#fbe9e2', '#7e7a4c'] : ['#3c4a1f', '#4d5c27', '#5d6d30', '#6e7a37', '#829048', '#34401b'];
    ctx.fillStyle = tones[0]; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = tones[Math.floor(random() * tones.length)];
      ctx.beginPath(); ctx.ellipse(random() * w, random() * h, 2 + random() * 4, 1 + random() * 2.2, random() * Math.PI, 0, Math.PI * 2); ctx.fill();
    }
  }, { repeat: [3, 3] }));
}

function tree(root, origin, height, flowering, seed) {
  const random = rng(seed), bark = std('#544033', 0.97);
  const at = (x, y, z) => [origin[0] + x, origin[1] + y, origin[2] + z];
  const crown = [];
  const fork = at(0.06, height * 0.42, 0);
  root.add(bar(origin, fork, height * 0.032, bark, 10));
  for (let limb = 0; limb < 12; limb++) {
    const angle = limb * 2.39996, reach = height * (0.13 + random() * 0.20);
    const x = Math.cos(angle) * reach, z = Math.sin(angle) * reach;
    const y = height * (0.66 + random() * 0.32);
    const joint = at(x * 0.52, y * 0.89, z * 0.52);
    root.add(bar(fork, joint, height * 0.011, bark, 7));
    root.add(bar(joint, at(x, y, z), height * 0.005, bark, 6));
    crown.push([x, y, z, 0.13 + random() * 0.06]);
    crown.push([x * 0.6, y * 0.9, z * 0.6, 0.11 + random() * 0.04]); // inner mass over the joint, so clumps merge
  }
  for (let i = 0; i < 3; i++) { // a crown top
    crown.push([(random() - 0.5) * height * 0.12, height * (0.86 + random() * 0.08), (random() - 0.5) * height * 0.12, 0.15]);
  }
  // each crown point carries a solid canopy mass (so no light shows through as confetti) covered in small leaves
  const leafy = foliageTexture(flowering);
  const bodyMaterial = new THREE.MeshStandardMaterial({ color: leafy ? '#ffffff' : flowering ? '#c9979a' : '#4a5726', map: leafy, bumpMap: leafy, bumpScale: 0.04, roughness: 0.97 });
  bodyMaterial.userData.instanceOwned = true;
  const bodies = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), bodyMaterial, crown.length);
  const clumpR = crown.map((c) => height * c[3]);
  const pose = new THREE.Object3D();
  crown.forEach(([x, y, z], i) => {
    // the masses are slightly squashed and turned so neighbours overlap into one canopy
    pose.position.set(...at(x, y, z)); pose.rotation.set(0, random() * 6, 0);
    pose.scale.set(clumpR[i], clumpR[i] * 0.72, clumpR[i]); pose.updateMatrix();
    bodies.setMatrixAt(i, pose.matrix);
  });
  bodies.castShadow = true; bodies.receiveShadow = true;
  root.add(bodies);
  const geometry = new THREE.IcosahedronGeometry(1, 0);
  const leafMaterial = new THREE.MeshStandardMaterial({ roughness: 0.92, side: THREE.DoubleSide });
  leafMaterial.userData.instanceOwned = true;
  const count = 3600;
  const leaves = new THREE.InstancedMesh(geometry, leafMaterial, count);
  const colors = (flowering ? ['#edb9b9', '#fff2df', '#e7c7ba', '#f8dfd3', '#d8a7a9'] : ['#5d682b', '#788340', '#596b38', '#6c7a35']).map((color) => new THREE.Color(color));
  const dir = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const c = i % crown.length, [x, y, z] = crown[c], r = clumpR[c];
    dir.set(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1).normalize().multiplyScalar(r * (0.82 + random() * 0.22));
    pose.position.set(...at(x + dir.x, y + dir.y * 0.72, z + dir.z));
    pose.rotation.set(random() * 6, random() * 6, random() * 6);
    const size = height * (0.009 + random() * 0.009);
    pose.scale.set(size, size * 0.4, size * 0.8);
    pose.updateMatrix();
    leaves.setMatrixAt(i, pose.matrix);
    leaves.setColorAt(i, colors[Math.floor(random() * colors.length)]);
  }
  leaves.castShadow = true;
  leaves.receiveShadow = true;
  root.add(leaves);
}

function grassTexture() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    const random = rng(19);
    ctx.fillStyle = '#56653a'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = ['#4a5a30', '#63733f', '#6f7d45', '#52622f', '#7a8650'][i % 5];
      ctx.fillRect(random() * w, random() * h, 1, 2 + random() * 3);
    }
  }, { repeat: [90, 90] });
}

// A painted sign: text on a plane, facing +Z.
function signPlane(text, width, height, ink, ground, font) {
  const texture = canvasTexture(1024, Math.round(1024 * height / width), (ctx, w, h) => {
    if (ground) { ctx.fillStyle = ground; ctx.fillRect(0, 0, w, h); } else ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = font.replace('{px}', Math.round(h * 0.56)); ctx.fillText(text, w / 2, h * 0.54);
  });
  const material = new THREE.MeshStandardMaterial({ map: texture, color: texture ? '#fff' : ink, roughness: 0.6, transparent: !ground });
  material.userData.instanceOwned = true;
  return mesh(new THREE.PlaneGeometry(width, height), material, null, null, { cast: false });
}

// params.hall: the building name on the canopy.
// The campus path runs from the forecourt out along +Z (x = 3.56) for the walk-to-class shots.
export function schoolExterior(params = {}) {
  const hall = params.hall || 'MERIDIAN HALL';
  const root = new THREE.Group();
  root.name = 'School Exterior';
  const random = rng(140);
  const brick = finish(masonry(), '#a8745e', 0.94, 0.017);
  const glass = finish(reflection(), '#71859e', 0.32);
  const cream = std('#c9bca7', 0.92), ivory = std('#ded8c7', 0.60);
  const frame = std('#606661', 0.47, 0.34), recess = std('#494745', 0.88);
  const concrete = std('#a39b91', 0.94), paving = std('#a3998e', 0.92);
  const canopy = std('#56565a', 0.65, 0.18);
  const grass = grassTexture();
  const lawn = finish(grass, '#53613c', 0.99);
  root.add(box(125, 0.20, 120, lawn, [0, -0.13, 7]));
  root.add(box(29, 0.11, 19, paving, [0, -0.06, 10.7]));
  for (let x = -14; x < 15; x += 1.4) root.add(box(0.012, 0.003, 18.8, concrete, [x, -0.003, 10.7], null, { cast: false }));
  for (let z = 2; z < 20; z += 1.4) root.add(box(28.9, 0.004, 0.013, concrete, [0, -0.003, z], null, { cast: false }));

  const window = (x, y, z, w, h, entry = false) => {
    const metal = entry ? frame : ivory;
    root.add(box(w + 0.16, h + 0.16, 0.08, recess, [x, y, z - 0.035]));
    root.add(mesh(new THREE.PlaneGeometry(w, h), glass, [x, y, z + 0.011], null, { cast: false }));
    const panes = entry ? 2 : 4;
    for (let i = 0; i <= panes; i++) root.add(box(i === 0 || i === panes ? 0.066 : 0.043, h + 0.05, 0.065, metal, [x + w * (i / panes - 0.5), y, z + 0.028]));
    for (const v of [-0.5, 0.25, 0.5]) root.add(box(w + 0.065, 0.047, 0.066, metal, [x, y + h * v, z + 0.028]));
    if (entry) root.add(box(0.14, 0.035, 0.08, metal, [x + 0.14, y - 0.18, z + 0.072]));
    else root.add(box(w + 0.23, 0.075, 0.19, cream, [x, y - h / 2 - 0.044, z + 0.04]));
  };

  for (const [center, bays, front] of [[-11.96, 3, -1.55], [2.0, 6, 0]]) {
    const pitch = 3.12, width = bays * pitch;
    root.add(worldUV(box(width, 9.86, 8, brick, [center, 5.0, front - 4]), 1.4, 1.2));
    root.add(box(width + 0.32, 0.21, 8.20, cream, [center, 10.02, front - 4]));
    root.add(box(width + 0.43, 0.095, 8.28, frame, [center, 10.17, front - 4]));
    for (let bay = 0; bay < bays; bay++) {
      const x = center + (bay - (bays - 1) / 2) * pitch;
      const entry = front === 0 && bay >= 2 && bay <= 4;
      if (bay % 2 === 0) root.add(box(pitch - 0.28, 9.78, 0.09, cream, [x, 5.0, front + 0.038]));
      for (let level = 0; level < 3; level++) {
        const mainDoor = entry && level === 0;
        window(x, mainDoor ? 1.85 : 1.92 + level * 3.0, front + 0.10, mainDoor ? 2.62 : 2.48, mainDoor ? 2.55 : 1.81, mainDoor);
      }
      root.add(worldUV(box(0.18, 9.83, 0.24, bay % 2 ? cream : brick, [x - pitch / 2 + 0.10, 5, front + 0.04]), 1.4, 1.2));
    }
    for (const x of [center - width * 0.29, center + width * 0.14]) {
      root.add(box(0.68, 0.71, 0.88, cream, [x, 10.40, front - 1]));
      root.add(box(0.81, 0.12, 1.0, ivory, [x, 10.79, front - 1]));
    }
  }

  root.add(box(9.73, 0.54, 2.72, canopy, [3.56, 3.54, 1.15]));
  root.add(box(9.79, 0.065, 2.78, frame, [3.56, 3.84, 1.15]));
  for (const x of [-0.88, 7.99]) root.add(worldUV(box(0.44, 3.08, 0.44, brick, [x, 1.73, 2.27]), 1.4, 1.2));
  // building name on the canopy fascia
  const fascia = signPlane(hall, 5.2, 0.34, '#efe6d2', null, '600 {px}px Georgia, "Times New Roman", serif');
  fascia.position.set(3.56, 3.54, 2.515); root.add(fascia);
  for (let step = 0; step < 4; step++) {
    const depth = 3.18 - step * 0.39, height = 0.14 * (step + 1);
    root.add(box(10.4, height, depth, concrete, [3.56, height / 2, depth / 2]));
    root.add(box(10.4, 0.023, 0.05, cream, [3.56, height, depth - 0.021]));
  }
  for (const x of [-1.45, 8.55]) {
    for (const [y, z] of [[0.95, 3.03], [1.29, 1.82]]) root.add(bar([x, y - 0.82, z], [x, y, z], 0.023, frame));
    root.add(bar([x, 0.95, 3.15], [x, 1.31, 1.77], 0.027, frame));
  }

  const benchWood = std('#996c43', 0.72);
  for (const y of [0.50, 0.78, 0.90, 1.02]) root.add(box(1.75, 0.085, y < 0.6 ? 0.39 : 0.056, benchWood, [9.58, y, y < 0.6 ? 6.10 : 5.91]));
  for (const x of [8.87, 10.29]) {
    root.add(bar([x, 0.04, 5.93], [x, 1.04, 5.89], 0.034, frame));
    root.add(bar([x, 0.04, 6.26], [x, 0.49, 6.26], 0.034, frame));
  }
  root.add(cyl(0.22, 0.20, 0.73, canopy, [8.25, 0.365, 6.0]));
  for (const [x, z, h, blossom, seed] of [
    [-6.1, 3.2, 4.8, true, 8], [-9.7, 11.4, 7.2, true, 32], [12.1, 3.0, 7.1, false, 55],
    [-15.7, 1.5, 5.8, false, 5], [-1.8, 1.5, 1.25, false, 9], [9.1, 1.55, 1.38, false, 13],
    [-7.6, 3.6, 0.95, false, 61], [-5.0, 3.5, 0.85, true, 12], [11.6, 5.7, 1.25, false, 44],
  ]) tree(root, [x, 0, z], h, blossom, seed);
  const mulch = std('#514638', 0.95);
  for (const [x, z, width] of [[-5.95, 3.15, 6.7], [-12.5, 2.7, 4.7], [10.85, 3.38, 3.0]]) {
    root.add(box(width, 0.13, 1.46, concrete, [x, 0.055, z]));
    root.add(box(width - 0.16, 0.035, 1.28, mulch, [x, 0.125, z]));
    const plantCount = Math.ceil(width * 8);
    const shrubLeafy = foliageTexture(false);
    const shrubMat = new THREE.MeshStandardMaterial({ color: '#ffffff', map: shrubLeafy, bumpMap: shrubLeafy, bumpScale: 0.03, roughness: 0.96 });
    shrubMat.userData.instanceOwned = true;
    const shrubs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), shrubMat, plantCount);
    const shrub = new THREE.Object3D();
    const tones = ['#d6dcc6', '#ffffff', '#e8ecd2', '#c4cdb0'].map((color) => new THREE.Color(color)); // tints over the leaf map
    for (let i = 0; i < plantCount; i++) {
      const radius = 0.16 + random() * 0.20;
      shrub.position.set(x + (random() - 0.5) * (width - 0.32), 0.14 + radius * 0.49, z + (random() - 0.5) * 0.93);
      shrub.scale.set(radius, radius * 0.77, radius);
      shrub.updateMatrix();
      shrubs.setMatrixAt(i, shrub.matrix);
      shrubs.setColorAt(i, tones[i % tones.length]);
    }
    shrubs.castShadow = true;
    shrubs.receiveShadow = true;
    root.add(shrubs);
  }

  const petal = new THREE.IcosahedronGeometry(0.025, 0);
  const fallen = new THREE.InstancedMesh(petal, std('#e5baad', 0.92), 380);
  const pose = new THREE.Object3D();
  for (let i = 0; i < fallen.count; i++) {
    pose.position.set(-11 + random() * 21, 0.009, 3.7 + random() * 12);
    pose.scale.set(1, 0.22, 0.65);
    pose.rotation.y = random() * Math.PI;
    pose.updateMatrix();
    fallen.setMatrixAt(i, pose.matrix);
  }
  root.add(fallen);

  // ---- campus path: forecourt → out across the lawn, lampposts, lining trees, a distant tree line ----
  const px = 3.56, pz0 = 20.2, pz1 = 60;
  root.add(box(3.2, 0.1, pz1 - pz0, paving, [px, -0.06, (pz0 + pz1) / 2]));
  for (let z = pz0 + 1.6; z < pz1; z += 1.6) root.add(box(3.18, 0.004, 0.014, concrete, [px, -0.006, z], null, { cast: false }));
  for (const side of [-1, 1]) root.add(box(0.12, 0.12, pz1 - pz0, concrete, [px + side * 1.66, -0.04, (pz0 + pz1) / 2]));
  const lampMetal = std('#2c2f2e', 0.5, 0.4);
  const lampGlass = std('#f4ecd8', 0.3);
  for (let i = 0, z = pz0 + 4; z < pz1 - 2; z += 9, i++) {
    const x = px + (i % 2 ? 2.3 : -2.3);
    root.add(cyl(0.11, 0.14, 0.3, lampMetal, [x, 0.15, z]));
    root.add(cyl(0.045, 0.055, 3.5, lampMetal, [x, 1.9, z]));
    root.add(cyl(0.12, 0.17, 0.36, lampGlass, [x, 3.8, z]));
    root.add(cyl(0.2, 0.05, 0.12, lampMetal, [x, 4.04, z]));
    root.add(cyl(0.18, 0.12, 0.05, lampMetal, [x, 3.6, z]));
  }
  for (const [x, z, h, blossom, seed] of [
    [px - 5.2, 27, 6.4, false, 71], [px + 5.4, 33, 7.0, false, 72], [px - 5.6, 41, 5.6, true, 73],
    [px + 5.0, 47, 6.6, false, 74], [px - 5.0, 54, 7.2, false, 75], [px + 6.2, 23, 4.2, true, 76],
  ]) tree(root, [x, 0, z], h, blossom, seed);
  for (const z of [30, 44]) { // benches facing the path
    const bx = px + (z === 30 ? -2.6 : 2.6), face = z === 30 ? 1 : -1;
    for (const [y, d, off] of [[0.48, 0.39, 0], [0.74, 0.056, -0.2], [0.88, 0.056, -0.2]]) root.add(box(d, 0.08, 1.75, benchWood, [bx + face * off, y, z]));
    for (const dz of [-0.7, 0.7]) {
      root.add(box(0.05, 0.46, 0.05, frame, [bx + face * 0.12, 0.23, z + dz]));
      root.add(box(0.05, 0.94, 0.05, frame, [bx - face * 0.2, 0.47, z + dz]));
    }
  }
  // distant tree line around the lawn so reverse shots never see the edge of the world
  const lineLeafy = foliageTexture(false);
  const lineMat = new THREE.MeshStandardMaterial({ color: '#ffffff', map: lineLeafy, bumpMap: lineLeafy, bumpScale: 0.05, roughness: 0.97 });
  lineMat.userData.instanceOwned = true;
  const ring = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), lineMat, 900);
  const blob = new THREE.Object3D();
  const lineTones = ['#c8d0b8', '#ffffff', '#dfe6c8', '#b4bea0', '#eef0dc', '#a9b58e'].map((c) => new THREE.Color(c)); // tints over the leaf map
  for (let i = 0; i < ring.count; i++) {
    const a = random() * Math.PI * 2;
    const r = 50 + random() * 8;
    const sz = 1.1 + random() * 1.6;
    blob.position.set(Math.cos(a) * r * 1.1, sz * 0.6 + random() * 7, 12 + Math.sin(a) * r);
    blob.rotation.set(random() * 6, random() * 6, random() * 6);
    blob.scale.set(sz, sz * 0.8, sz); blob.updateMatrix();
    ring.setMatrixAt(i, blob.matrix);
    ring.setColorAt(i, lineTones[i % lineTones.length]);
  }
  ring.receiveShadow = true;
  root.add(ring);
  return { root };
}
