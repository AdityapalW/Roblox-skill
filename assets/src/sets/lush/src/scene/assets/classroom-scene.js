import * as THREE from 'three';
import { box, rbox, bar, canvasTexture, mesh, std } from '../kit.js';
import { rng } from '../../core/math.js';

export function classroomFinishes(seed) {
  const grain = canvasTexture(512, 256, (ctx, w, h) => {
    const random = rng(seed);
    ctx.fillStyle = '#b68959';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2900; i++) {
      const x = random() * w, y = random() * h, n = 8 + random() * 180;
      ctx.strokeStyle = i % 3 ? '#57341c1c' : '#ffdca535';
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.quadraticCurveTo(x + n / 2, y + random() * 6 - 3, x + n, y);
      ctx.stroke();
    }
  });
  const tiles = canvasTexture(256, 256, (ctx, w, h) => {
    const random = rng(seed + 30);
    ctx.fillStyle = '#344653'; ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) for (let y = 0; y < h; y += 64) {
      ctx.fillStyle = `hsl(211, 17%, ${41 + random() * 7}%)`;
      ctx.fillRect(x + 1, y + 1, 63, 63);
    }
    for (let i = 0; i < 3800; i++) {
      ctx.fillStyle = i % 2 ? '#d8e1ee13' : '#1426361b';
      ctx.fillRect(random() * w, random() * h, 1.4, 1.4);
    }
  }, { repeat: [4, 4] });
  const material = (map, fallback, roughness, bumpScale) => {
    const m = new THREE.MeshStandardMaterial({ color: map ? '#ffffff' : fallback, map, roughness, bumpMap: map, bumpScale });
    m.userData.instanceOwned = true;
    return m;
  };
  return { wood: material(grain, '#b68959', 0.48, 0.003), floor: material(tiles, '#647e97', 0.42, 0.002) };
}

export function classroomCurtain(position, height) {
  const geo = new THREE.PlaneGeometry(0.53, height, 48, 30);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), fall = 0.5 - y / height;
    p.setXYZ(i, Math.sin(x * 71 + fall * 2) * (0.023 + fall * 0.029) + 0.21 * fall ** 2, y - height / 2, x * (0.61 + 0.39 * fall));
  }
  geo.computeVertexNormals();
  const cloth = std('#e3e8e5', 0.96, 0, { side: THREE.DoubleSide, transparent: true, opacity: 0.86, depthWrite: false });
  return mesh(geo, cloth, position, null, { cast: false });
}

export function classroomDressing(root, { W, H, zb, zf, mode, wood }) {
  const cabinet = std('#758689', 0.65, 0.17), frame = std('#8a9b9d', 0.51, 0.28);
  const recess = std('#39494e', 0.82);
  const doors = ['#9eaaa1', '#a6afa5', '#a0aca7'].map((c) => std(c, 0.57, 0.16));
  root.add(box(3.04, 2.05, 0.41, cabinet, [-1.29, 1.065, zf - 0.25]));
  for (let row = 0; row < 3; row++) for (let col = 0; col < 5; col++) {
    const x = -2.49 + col * 0.60, y = 0.39 + row * 0.675, z = zf - 0.47;
    root.add(rbox(0.586, 0.66, 0.036, 0.009, doors[(row + col * 2) % doors.length], [x, y, z]));
    root.add(box(0.079, 0.12, 0.008, frame, [x + 0.206, y + 0.013, z - 0.021]));
    root.add(box(0.046, 0.086, 0.004, recess, [x + 0.206, y + 0.013, z - 0.027]));
    for (let line = 0; line < 6; line++) {
      root.add(box(0.125, 0.005, 0.002, recess, [x - 0.18, y + 0.265 - line * 0.014, z - 0.019], null, { cast: false }));
      if (line < 3) root.add(box(0.085, 0.005, 0.002, recess, [x + 0.206, y + 0.265 - line * 0.017, z - 0.019], null, { cast: false }));
    }
  }

  const steel = std('#778b9c', 0.42, 0.35);
  const diffuser = std('#e5e8e8', 0.78, 0, { emissive: '#dce8ff', emissiveIntensity: 0.06 });
  for (const x of [-1.8, 1.2]) for (const z of [zb + 1.3, -0.2, zf - 1.35]) {
    const y = H - 0.23;
    root.add(box(1.48, 0.057, 0.135, steel, [x, y, z]));
    root.add(box(1.38, 0.018, 0.105, diffuser, [x, y - 0.031, z]));
    for (const offset of [-0.56, 0.56]) root.add(bar([x + offset, y, z], [x + offset, H, z], 0.009, steel));
  }
  root.add(rbox(0.76, 0.45, 0.074, 0.024, recess, [-2.74, H - 0.43, zb + 0.30], [0, 0.17, 0]));
  root.add(bar([-2.74, H, zb + 0.30], [-2.74, H - 0.36, zb + 0.30], 0.018, steel));
  root.add(box(0.20, 0.02, 0.09, std('#c2aa75'), [0.47, 1.023, zb + 0.09]));
  root.add(box(0.08, 0.008, 0.012, std('#e6dfcb'), [-0.14, 1.023, zb + 0.08]));
  root.add(box(1.18, 0.80, 0.42, wood, [2.89, 0.40, zb + 0.32]));
  for (let i = 0; i < 7; i++) {
    const cover = std(['#706951', '#7a8885', '#9f775a', '#515f7b'][i % 4], 0.86);
    root.add(box(0.037, 0.18 + (i % 3) * 0.026, 0.13, cover, [2.88 + i * 0.045, 0.907, zb + 0.38]));
  }

  // Light originates outside the window wall so mullions and furniture cast the same shadows.
  const levels = { day: ['#fff0d7', 2.25, 2.8], dusk: ['#ffaf76', 1.83, 1.55], night: ['#84abff', 0.46, 2.65] };
  const [color, intensity, height] = levels[mode] || levels.day;
  const sun = new THREE.DirectionalLight(color, intensity);
  sun.position.set(-W / 2 - 2, height, 2.05);
  sun.target.position.set(1.45, 0.85, -2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 5, bottom: -5, near: 0.1, far: 16 });
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00018;
  root.add(sun, sun.target);
  const windowFill = new THREE.PointLight(mode === 'night' ? '#a5c7ff' : '#d3e8ff', mode === 'night' ? 15 : 40, 10);
  windowFill.position.set(-3.32, 2.18, 0.56);
  root.add(windowFill);
}
