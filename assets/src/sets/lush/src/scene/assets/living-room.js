import * as THREE from 'three';
import { bar, box, canvasTexture, cyl, mesh, rbox, sphere } from '../kit.js';
import { rng } from '../../core/math.js';
import { addKitchen } from './living-room-kitchen.js';

const matte = (color, options = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.88, ...options });

// params.time: 'day' (default), 'dusk' (low orange sun, darker sky, lamp up) or 'night' (dark window, cool moonlight).
// params.tv: true turns the TV on (screen picture plus a cool flickering wash on the sofa).
// params.lights: 'on' (default: floor lamp on), 'off' (lamp off) or 'all' (lamp and ceiling light on).
//   A `clip` track with the same values ('off' / 'on' / 'all', step keys) switches them inside a shot.
// Track `open`: the front door (right wall, by the front corner) 0 shut .. 1 open ≈ 95° into the room.
export function livingRoom(params = {}) {
  const dusk = params.time === 'dusk', night = params.time === 'night';
  const root = new THREE.Group();
  root.name = 'Living Room Scene';
  const add = (object) => { root.add(object); return object; };
  const plaster = matte('#bbab95');
  const trim = matte('#e4d8c4');
  const dark = matte('#392c21', { metalness: 0.45 });
  const woodMap = canvasTexture(512, 256, (ctx, w, h) => {
    const random = rng(9);
    ctx.fillStyle = '#99704d'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2700; i++) {
      const x = random() * w, y = random() * h, length = 20 + random() * 290;
      ctx.strokeStyle = random() < 0.52 ? '#492b171d' : '#f4c99023';
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + length / 3, y + 3, x + length * 0.7, y - 5, x + length, y);
      ctx.stroke();
    }
  });
  const oak = matte('#ffffff', { map: woodMap, bumpMap: woodMap, bumpScale: 0.007 });
  const floorRandom = rng(21);
  const floorColors = Array.from({ length: 8 }, (_, i) => matte(new THREE.Color().setHSL(0.09, 0.25, 0.51 + i * 0.037), { map: woodMap }));
  add(box(6, 0.14, 6.4, matte('#59422e'), [0, -0.085, 0.6]));
  for (let row = 0; row < 32; row++) {
    const seam = (row % 4) * 0.48 - 1;
    for (let x = -3; x < 2.999;) {
      const end = x < seam ? seam : Math.min(x + 2.15, 3);
      add(box(end - x - 0.002, 0.02, 0.198, floorColors[Math.floor(floorRandom() * 8)], [(x + end) / 2, -0.01, -2.5 + row * 0.2]));
      x = end;
    }
  }
  const shell = (w, h, d, m, xyz) => add(box(w, h, d, m, xyz, null, { cast: false }));
  shell(6, 3.3, 0.13, plaster, [0, 1.65, -2.58]);
  const doorZ = 2.55, doorW = 0.95, doorH = 2.1;
  shell(0.13, 3.3, doorZ - doorW / 2 + 2.6, plaster, [2.935, 1.65, (doorZ - doorW / 2 - 2.6) / 2]);
  shell(0.13, 3.3, 3.8 - doorZ - doorW / 2, plaster, [2.935, 1.65, (3.8 + doorZ + doorW / 2) / 2]);
  shell(0.13, 3.3 - doorH, doorW, plaster, [2.935, (3.3 + doorH) / 2, doorZ]);
  // left wall: the window (z −2.18..−0.05) and a wide cased opening to the kitchen (z 0.5..3.2, 2.45 m high)
  const openZ0 = 0.5, openZ1 = 3.2, openH = 2.45;
  shell(0.13, 0.63, openZ0 + 2.6, plaster, [-3, 0.315, (openZ0 - 2.6) / 2]);
  shell(0.13, 0.63, 3.8 - openZ1, plaster, [-3, 0.315, (3.8 + openZ1) / 2]);
  shell(0.13, 0.43, 6.4, plaster, [-3, 3.085, 0.6]);
  shell(0.13, 2.24, 0.42, plaster, [-3, 1.75, -2.39]);
  shell(0.13, 2.24, openZ0 + 0.05, plaster, [-3, 1.75, (openZ0 - 0.05) / 2]);
  shell(0.13, 2.24, 3.8 - openZ1, plaster, [-3, 1.75, (3.8 + openZ1) / 2]);
  shell(0.13, 2.87 - openH, openZ1 - openZ0, plaster, [-3, (2.87 + openH) / 2, (openZ0 + openZ1) / 2]);
  shell(6, 0.10, 6.4, matte('#c8b8a4'), [0, 3.32, 0.6]);
  for (const [y, h, depth] of [[0.065, 0.13, 0.05], [3.16, 0.045, 0.055], [3.21, 0.06, 0.09], [3.265, 0.05, 0.13]]) {
    shell(6, h, depth, trim, [0, y, -2.5 + depth / 2]);
    shell(6, h, depth, trim, [0, y, 3.67 - depth / 2]);
    if (y > 1) shell(depth, h, 6.3, trim, [-2.94 + depth / 2, y, 0.65]);
    if (y > 1) shell(depth, h, 6.3, trim, [2.87 - depth / 2, y, 0.65]);
  }
  // left baseboard stops at the kitchen opening; casing on both faces of the opening
  shell(0.05, 0.13, openZ0 + 2.5 - 0.07, trim, [-2.915, 0.065, (openZ0 - 0.07 - 2.5) / 2]);
  shell(0.05, 0.13, 3.67 - openZ1 - 0.07, trim, [-2.915, 0.065, (3.67 + openZ1 + 0.07) / 2]);
  for (const x of [-2.92, -3.08]) {
    for (const z of [openZ0 - 0.035, openZ1 + 0.035]) shell(0.03, openH + 0.07, 0.07, trim, [x, (openH + 0.07) / 2, z]);
    shell(0.03, 0.09, openZ1 - openZ0 + 0.14, trim, [x, openH + 0.045, (openZ0 + openZ1) / 2]);
  }
  // right baseboard stops at the door casing
  shell(0.05, 0.13, 4.5, trim, [2.845, 0.065, -0.25]);
  shell(0.05, 0.13, 0.575, trim, [2.845, 0.065, 3.3825]);

  const view = canvasTexture(256, 512, (ctx, w, h) => {
    const random = rng(33);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (night) { sky.addColorStop(0, '#070b1e'); sky.addColorStop(0.5, '#141c38'); sky.addColorStop(0.62, '#232a44'); sky.addColorStop(1, '#0e0f16'); }
    else if (dusk) { sky.addColorStop(0, '#46507a'); sky.addColorStop(0.45, '#b8775a'); sky.addColorStop(0.7, '#e89a5c'); sky.addColorStop(1, '#5a4636'); }
    else { sky.addColorStop(0, '#fffdf4'); sky.addColorStop(1, '#cbbb83'); }
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < (night ? 0 : dusk ? 420 : 950); i++) {
      const y = random() * h, x = random() * w;
      if (dusk && y < h * 0.55) continue; // dusk: lit windows and leaves only below the horizon
      ctx.fillStyle = dusk ? ['#2e2a2650', '#ffc47a48', '#3d362c40'][i % 3] : ['#aa975a30', '#d4af6838', '#fffff85e'][i % 3];
      ctx.beginPath(); ctx.ellipse(x, y, 3 + random() * 13, 2 + random() * 8, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (night) { // dark houses across the street, a few lit windows, one street lamp glow
      ctx.fillStyle = '#05060b'; ctx.fillRect(0, h * 0.6, w, h * 0.4);
      for (let i = 0; i < 16; i++) { ctx.fillStyle = i % 3 ? '#ffc46a' : '#ffe2a8'; ctx.fillRect(random() * w, h * (0.64 + random() * 0.2), 7 + random() * 6, 9 + random() * 5); }
      const lampGlow = ctx.createRadialGradient(w * 0.3, h * 0.56, 2, w * 0.3, h * 0.56, 40);
      lampGlow.addColorStop(0, '#ffd99aee'); lampGlow.addColorStop(1, '#ffd99a00');
      ctx.fillStyle = lampGlow; ctx.fillRect(0, h * 0.4, w, h * 0.3);
    }
  });
  add(mesh(new THREE.PlaneGeometry(2.13, 2.24), new THREE.MeshBasicMaterial({ map: view, color: view ? '#ffffff' : '#fff6d3' }), [-3.065, 1.75, -1.12], [0, Math.PI / 2, 0], { cast: false }));
  for (const z of [-2.18, -1.12, -0.055]) shell(0.15, 2.26, 0.045, trim, [-2.98, 1.75, z]);
  for (const y of [0.64, 1.38, 2.12, 2.86]) shell(0.12, 0.045, 2.16, trim, [-2.98, y, -1.12]);
  shell(0.27, 0.05, 2.25, trim, [-2.92, 0.61, -1.12]);
  add(bar([-2.79, 2.99, -2.32], [-2.79, 2.99, 0.15], 0.018, dark));
  const linen = matte('#f6e3c4', { side: THREE.DoubleSide, transparent: true, opacity: 0.52, depthWrite: false });
  for (const [z, width] of [[-2.19, 0.37], [-0.39, 0.66]]) {
    const cloth = new THREE.PlaneGeometry(width, 2.86, 72, 18);
    const vertices = cloth.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const u = vertices.getX(i), v = vertices.getY(i);
      vertices.setXYZ(i, Math.sin(u * 93 + v * 0.5) * (0.025 + (1.43 - v) * 0.006), v + 0.012 * Math.cos(u * 93), u * (1.06 - v * 0.04));
    }
    cloth.computeVertexNormals();
    add(mesh(cloth, linen, [-2.77, 1.49, z], null, { cast: false }));
  }

  const weave = canvasTexture(256, 256, (ctx, w, h) => {
    const random = rng(14);
    ctx.fillStyle = '#715135'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) for (let x = -16; x < w; x += 16) {
      const xx = x + (y % 32) / 2;
      const tone = 39 + random() * 22;
      ctx.fillStyle = `hsl(33, 40%, ${tone}%)`;
      ctx.beginPath(); ctx.ellipse(xx + 7, y + 8, 9, 6, -0.28, 0, Math.PI * 2); ctx.fill();
      for (let fiber = 0; fiber < 6; fiber++) {
        ctx.strokeStyle = fiber % 2 ? '#fff0b642' : '#42271442';
        ctx.beginPath(); ctx.moveTo(xx + 1, y + fiber + 7); ctx.lineTo(xx + 14, y + fiber + 3); ctx.stroke();
      }
    }
  }, { repeat: [27, 22] });
  const jute = matte(weave ? '#ffffff' : '#b68e61', { map: weave, bumpMap: weave, bumpScale: 0.012 });
  add(rbox(4.75, 0.035, 3.62, 0.015, jute, [0.06, 0.018, 0.44]));

  // Map the ribs in metres on each face so seats and bases share the same fabric.
  const cord = canvasTexture(128, 64, (ctx, w, h) => {
    const random = rng(7);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const ridge = Math.pow(0.5 - 0.5 * Math.cos(y / h * Math.PI * 2), 0.55);
      const shade = Math.round(15 + ridge * 24 + random() * 6);
      ctx.fillStyle = `rgb(${shade},${shade + 1},${shade + 2})`; ctx.fillRect(x, y, 1, 1);
    }
  }, { repeat: [1, 1] });
  const fabric = matte(cord ? '#ffffff' : '#242527', { map: cord, bumpMap: cord, bumpScale: 0.005 });
  function upholstered(w, h, d, rounding, position, rotation) {
    const piece = rbox(w, h, d, rounding, fabric, position, rotation);
    const { position: p, normal: n, uv } = piece.geometry.attributes;
    for (let i = 0; i < p.count; i++) {
      const horizontal = Math.abs(n.getY(i)) > 0.72;
      const side = Math.abs(n.getX(i)) > Math.abs(n.getZ(i));
      uv.setXY(i, (side && !horizontal ? p.getZ(i) : p.getX(i)) * 6, (horizontal ? p.getZ(i) : p.getY(i)) / 0.019);
    }
    return add(piece);
  }
  upholstered(1.18, 0.38, 1.87, 0.10, [-1.13, 0.24, -1.03]);
  upholstered(2.35, 0.38, 1.02, 0.10, [0.59, 0.24, -1.46]);
  upholstered(3.44, 0.73, 0.29, 0.11, [0.03, 0.64, -1.96]);
  upholstered(1.15, 0.17, 1.84, 0.09, [-1.13, 0.45, -1.03]);
  for (const x of [0, 1.05]) upholstered(1.08, 0.17, 0.86, 0.085, [x, 0.45, -1.43]);
  for (const x of [-1.05, 0.02, 1.09]) upholstered(1.08, 0.59, 0.26, 0.125, [x, 0.79, -1.76], [-0.17, 0, x * 0.025]);
  for (const x of [-1.76, 1.76]) upholstered(0.29, 0.57, 1.03, 0.12, [x, 0.34, -1.45]);
  upholstered(0.46, 0.46, 0.19, 0.092, [-1.36, 0.69, -1.50], [-0.27, -0.18, 0.16]);
  upholstered(0.49, 0.48, 0.19, 0.094, [1.40, 0.70, -1.46], [-0.28, 0.22, -0.24]);

  add(rbox(1.59, 0.082, 0.90, 0.015, oak, [0.15, 0.42, 0.75]));
  for (const x of [-0.45, 0.75]) add(rbox(0.12, 0.36, 0.72, 0.009, oak, [x, 0.21, 0.75]));
  for (const [y, color, angle] of [[0.487, '#3c4239', -0.09], [0.535, '#e3d1b4', 0.06]]) {
    add(box(0.37, 0.045, 0.28, matte(color), [0, y, 0.75], [0, angle, 0]));
    add(box(0.355, 0.031, 0.265, matte('#c9bda5'), [0.005, y, 0.751], [0, angle, 0]));
  }
  const lathe = (profile, material, at) => add(mesh(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 48), material, at));
  lathe([[0, 0], [0.065, 0], [0.096, 0.05], [0.094, 0.105], [0.07, 0.145], [0.038, 0.16], [0.038, 0.18], [0.032, 0.18], [0.031, 0.15]], matte('#ddd0b6'), [0, 0.558, 0.75]);
  lathe([[0, 0], [0.075, 0], [0.112, 0.021], [0.148, 0.066], [0.152, 0.081], [0.144, 0.084], [0.134, 0.061], [0.102, 0.029], [0, 0.014]], oak, [0.44, 0.461, 0.79]);

  const leaf = new THREE.SphereGeometry(1, 8, 5);
  const greens = ['#53563a', '#626943', '#7b7950'].map((c) => matte(c));
  const twig = matte('#625039');
  function foliage(base, size, seed) {
    const random = rng(seed);
    for (let branch = 0; branch < 16; branch++) {
      const angle = branch * 2.39996;
      const radius = size * (0.12 + random() * 0.43);
      const start = new THREE.Vector3(base[0], base[1] + size * branch / 36, base[2]);
      const end = new THREE.Vector3(base[0] + Math.cos(angle) * radius, base[1] + size * (0.48 + random() * 0.51), base[2] + Math.sin(angle) * radius);
      add(bar(start.toArray(), end.toArray(), size * 0.006, twig, 6));
      for (let i = 0; i < 10; i++) {
        const center = start.clone().lerp(end, 0.34 + 0.066 * i);
        const sign = i % 2 ? 1 : -1;
        const direction = new THREE.Vector3(Math.cos(angle + sign), 0.55 + random(), Math.sin(angle + sign)).normalize();
        center.addScaledVector(direction, size * 0.036);
        const shape = add(mesh(leaf, greens[i % 3], center.toArray()));
        shape.scale.set(size * 0.010, size * (0.029 + random() * 0.022), size * 0.003);
        shape.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
      }
    }
  }
  foliage([0, 0.72, 0.75], 0.31, 12);
  lathe([[0, 0], [0.21, 0], [0.26, 0.08], [0.29, 0.28], [0.25, 0.41], [0.25, 0.45], [0.23, 0.45], [0.22, 0.35]], matte('#98744e'), [2.35, 0, -1.98]);
  add(cyl(0.23, 0.23, 0.025, matte('#443324'), [2.35, 0.4, -1.98]));
  foliage([2.35, 0.4, -1.98], 2.16, 91);

  add(cyl(0.17, 0.18, 0.035, dark, [-2.22, 0.022, -1.86]));
  add(cyl(0.017, 0.021, 1.63, dark, [-2.22, 0.84, -1.86]));
  const shadeGlow = dusk || night ? 0.55 : 0.24;
  const shade = matte('#ffe0aa', { emissive: '#ffc477', emissiveIntensity: shadeGlow, side: THREE.DoubleSide });
  add(mesh(new THREE.CylinderGeometry(0.22, 0.29, 0.39, 64, 1, true), shade, [-2.22, 1.81, -1.86], null, { cast: false }));
  const bulb = add(sphere(0.045, new THREE.MeshBasicMaterial({ color: '#fff4d1' }), [-2.22, 1.75, -1.86]));
  const lampPower = dusk || night ? 15 : 8.5;
  const lamp = add(new THREE.PointLight('#ffc78a', lampPower, dusk || night ? 6 : 5));
  lamp.position.set(-2.22, 1.76, -1.86);
  // day: high soft daylight onto the rug; dusk: a low orange sun raking across to the back wall and plant;
  // night: faint cool moonlight through the glass
  const daylight = add(night ? new THREE.SpotLight('#8ea6e0', 30, 12, 0.5, 0.7)
    : dusk ? new THREE.SpotLight('#ff8a45', 260, 14, 0.36, 0.35) : new THREE.SpotLight('#fff1d9', 175, 12, 0.98, 0.75));
  daylight.position.set(...(night ? [-4.8, 3.1, -1.0] : dusk ? [-4.6, 1.95, -0.2] : [-3.12, 2.59, -0.89]));
  daylight.target.position.set(...(night ? [0.6, 0.2, -0.7] : dusk ? [2.2, 1.45, -2.3] : [0.56, 0.30, 0.2]));
  if (dusk) { // cool sky light through the glass, no shadows
    const sky = add(new THREE.SpotLight('#8193c4', 22, 8, 1.1, 1));
    sky.position.set(-3.2, 2.2, -1.1); sky.target.position.set(0, 0.4, -0.6); add(sky.target);
  }
  daylight.castShadow = true;
  daylight.shadow.mapSize.set(1024, 1024);
  daylight.shadow.normalBias = 0.018;
  daylight.shadow.radius = 4;
  add(daylight.target);

  const artwork = typeof document === 'undefined' ? null : new THREE.TextureLoader().load('./living-room/landscape.png');
  if (artwork) artwork.colorSpace = THREE.SRGBColorSpace;
  add(rbox(1.57, 1.10, 0.045, 0.008, dark, [0.53, 2.03, -2.487]));
  add(box(1.51, 1.04, 0.016, matte('#a07b52'), [0.53, 2.03, -2.461]));
  add(box(1.46, 0.99, 0.01, matte('#d7c8ac'), [0.53, 2.03, -2.450]));
  add(mesh(new THREE.PlaneGeometry(1.39, 0.91), matte(artwork ? '#ffffff' : '#a59475', { map: artwork }), [0.53, 2.03, -2.443]));

  const mediaX = 0.12;
  const tvY = 1.58;
  const tvWidth = 2.00;
  const tvHeight = tvWidth * 9 / 16;
  const halo = canvasTexture(512, 320, (ctx, width, height) => {
    const pixels = ctx.createImageData(width, height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const dx = Math.max(0, Math.abs(x / width - 0.5) * 2.62 - tvWidth / 2 + 0.034);
        const dy = Math.max(0, Math.abs(y / height - 0.5) * 1.74 - tvHeight / 2 + 0.034);
        const fade = Math.max(0, 1 - Math.hypot(dx, dy) / 0.29);
        pixels.data.set([255, 153, 58, Math.round(190 * fade ** 2.4)], (y * width + x) * 4);
      }
    }
    ctx.putImageData(pixels, 0, 0);
  });
  if (halo) {
    add(mesh(new THREE.PlaneGeometry(2.62, 1.74), new THREE.MeshBasicMaterial({
      map: halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }), [mediaX, tvY, 3.661], [0, Math.PI, 0], { cast: false, receive: false }));
  }
  const electronics = matte('#161413', { roughness: 0.45 });
  add(box(0.52, 0.36, 0.044, electronics, [mediaX, tvY, 3.638]));
  add(rbox(tvWidth, tvHeight, 0.048, 0.012, electronics, [mediaX, tvY, 3.589]));
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#090909', roughness: 0.20, clearcoat: 1, clearcoatRoughness: 0.10,
  });
  add(box(tvWidth - 0.023, tvHeight - 0.025, 0.005, glass, [mediaX, tvY + 0.003, 3.562]));

  const walnut = matte('#a47c60', { map: woodMap, bumpMap: woodMap, bumpScale: 0.005 });
  const shelfShadow = matte('#342019');
  const consoleZ = 3.39;
  for (const y of [0.22, 0.61]) {
    add(rbox(2.30, 0.045, 0.43, 0.009, walnut, [mediaX, y, consoleZ]));
  }
  add(box(2.26, 0.35, 0.025, shelfShadow, [mediaX, 0.415, 3.588]));
  for (const x of [-1.13, -0.39, 0.39, 1.13]) {
    add(box(0.035, 0.35, 0.41, walnut, [mediaX + x, 0.415, consoleZ]));
  }
  for (const x of [-0.76, 0.76]) {
    for (const y of [0.33, 0.50]) {
      add(rbox(0.70, 0.159, 0.035, 0.007, walnut, [mediaX + x, y, 3.184]));
      add(box(0.105, 0.013, 0.018, dark, [mediaX + x, y + 0.024, 3.16]));
    }
  }
  for (const x of [-0.98, 0.98]) for (const z of [-0.13, 0.13]) {
    add(bar([mediaX + x * 1.06, 0.008, consoleZ + z * 1.15],
      [mediaX + x, 0.22, consoleZ + z], 0.022, walnut));
  }
  add(box(0.76, 0.031, 0.40, walnut, [mediaX, 0.412, consoleZ]));
  add(rbox(0.46, 0.049, 0.27, 0.008, electronics, [mediaX, 0.45, 3.35]));
  add(box(0.17, 0.004, 0.005, dark, [mediaX, 0.447, 3.212]));
  add(rbox(1.20, 0.068, 0.115, 0.025, electronics, [mediaX, 0.666, 3.30]));
  add(cyl(0.059, 0.046, 0.092, matte('#b59571'), [mediaX - 0.96, 0.679, 3.34]));
  foliage([mediaX - 0.96, 0.709, 3.34], 0.22, 49);
  add(cyl(0.034, 0.034, 0.087, matte('#d1aa7a'), [mediaX + 0.91, 0.676, 3.30]));

  // front wall (toward +Z): a one-sided plane facing into the room, so cameras standing behind it
  // (the front-right wides at z ≈ 3.9) still see in, while every shot inside sees a wall
  const front = add(mesh(new THREE.PlaneGeometry(6, 3.3), plaster, [0, 1.65, 3.67], [0, Math.PI, 0], { cast: false }));
  front.receiveShadow = true;

  const tvOn = !!params.tv;
  const picture = tvOn ? canvasTexture(512, 288, (ctx, w, h) => {
    // a calm night-coast frame from a show: sky, moon, sea, a lit boat, a lower-third strip
    const g = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    g.addColorStop(0, '#0e1f4a'); g.addColorStop(1, '#3f6fb0');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#eaf2ff'; ctx.beginPath(); ctx.arc(w * 0.72, h * 0.22, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1c3460'; ctx.beginPath(); ctx.moveTo(0, h * 0.62);
    for (let x = 0; x <= w; x += 32) ctx.lineTo(x, h * (0.5 + 0.05 * Math.sin(x * 0.019)));
    ctx.lineTo(w, h * 0.62); ctx.fill();
    const sea = ctx.createLinearGradient(0, h * 0.62, 0, h);
    sea.addColorStop(0, '#2a5a98'); sea.addColorStop(1, '#0b1834');
    ctx.fillStyle = sea; ctx.fillRect(0, h * 0.62, w, h * 0.38);
    ctx.fillStyle = '#cfe2ff80'; for (let i = 0; i < 14; i++) ctx.fillRect(w * 0.72 - 30 + (i % 3) * 9, h * (0.65 + i * 0.022), 60 - i * 3, 2);
    ctx.fillStyle = '#ffcf7a'; ctx.fillRect(w * 0.27, h * 0.66, 34, 6); ctx.fillRect(w * 0.27 + 14, h * 0.63, 3, 10);
    ctx.fillStyle = '#00000088'; ctx.fillRect(w * 0.06, h * 0.84, w * 0.42, h * 0.08);
    ctx.fillStyle = '#ffffffcc'; ctx.fillRect(w * 0.08, h * 0.865, w * 0.26, h * 0.03);
  }) : null;
  // transparent so the ambient-occlusion pass leaves the glow alone; >1 colour lets bloom catch it
  if (tvOn) add(mesh(new THREE.PlaneGeometry(tvWidth - 0.05, tvHeight - 0.05),
    new THREE.MeshBasicMaterial({ map: picture, color: new THREE.Color(1.35, 1.35, 1.35), transparent: true }), [mediaX, tvY + 0.003, 3.558], [0, Math.PI, 0], { cast: false, receive: false }));
  let tvState = null;
  if (tvOn) {
    const glow = add(new THREE.SpotLight('#8db6ff', 170, 9, 0.6, 0.7, 1.6));
    glow.position.set(mediaX, tvY, 3.48);
    glow.target.position.set(0.15, 0.6, -1.5);
    glow.castShadow = true; glow.shadow.mapSize.set(1024, 1024); glow.shadow.normalBias = 0.02; glow.shadow.radius = 5;
    add(glow.target);
    const spill = add(new THREE.PointLight('#8fb4ff', 3, 2.2, 2)); // on the console and wall right around the set
    spill.position.set(mediaX, tvY - 0.2, 3.3);
    const base = glow.intensity, cool = new THREE.Color('#9cc0ff'), warm = new THREE.Color('#bccdff');
    // picture changes read as a slow, deterministic flicker in brightness and tint
    tvState = (t) => {
      const f = 0.86 + 0.09 * Math.sin(t * 1.7) + 0.05 * Math.sin(t * 4.3 + 1.1) + (Math.sin(t * 0.37) > 0.92 ? -0.18 : 0);
      glow.intensity = base * f; spill.intensity = 3 * f;
      glow.color.copy(cool).lerp(warm, 0.5 + 0.5 * Math.sin(t * 0.61));
    };
  }

  // ---- front door, entry and porch (right wall, z 2.075..3.025) ----
  const paint = matte('#e8dfd0', { roughness: 0.6 });
  const brass = matte('#b8955a', { metalness: 0.8, roughness: 0.35 });
  // casing on the room side
  for (const z of [doorZ - doorW / 2 - 0.035, doorZ + doorW / 2 + 0.035]) shell(0.03, doorH + 0.07, 0.07, trim, [2.855, (doorH + 0.07) / 2, z]);
  shell(0.03, 0.09, doorW + 0.14, trim, [2.855, doorH + 0.045, doorZ]);
  // the leaf: hinged on the front (+Z) jamb, swings into the room toward −X
  const hinge = add(new THREE.Group());
  hinge.position.set(2.935, 0, doorZ + doorW / 2 - 0.01);
  const leafW = doorW - 0.03, leafH = doorH - 0.05;
  const onLeaf = (o) => { hinge.add(o); return o; };
  onLeaf(box(0.045, leafH, leafW, paint, [0, 0.045 + leafH / 2, -leafW / 2]));
  for (const side of [-1, 1]) {
    for (const [y, h] of [[0.32, 0.5], [0.96, 0.62], [1.62, 0.52]]) for (const z of [-0.24, -0.66]) {
      onLeaf(box(0.012, h, 0.3, paint, [side * 0.028, y + 0.045, z]));
    }
    onLeaf(sphere(0.028, brass, [side * 0.06, 1.0, -leafW + 0.07]));
    onLeaf(cyl(0.008, 0.008, 0.035, brass, [side * 0.035, 1.0, -leafW + 0.07], [0, 0, Math.PI / 2]));
  }
  for (const y of [0.3, 1.05, 1.8]) onLeaf(box(0.05, 0.1, 0.012, brass, [0, y, -0.006]));
  // entry: switch plate, slim console with a key bowl and a mirror, coir doormat
  add(box(0.012, 0.12, 0.075, paint, [2.866, 1.2, 1.95]));
  add(box(0.014, 0.03, 0.014, matte('#d8d0c2'), [2.86, 1.2, 1.95]));
  const entryOak = matte('#ffffff', { map: woodMap });
  add(rbox(0.32, 0.03, 0.78, 0.006, entryOak, [2.7, 0.82, 1.45]));
  for (const z of [1.1, 1.8]) for (const x of [2.58, 2.83]) add(box(0.03, 0.8, 0.03, entryOak, [x, 0.4, z]));
  add(rbox(0.3, 0.02, 0.74, 0.004, entryOak, [2.7, 0.22, 1.45]));
  add(mesh(new THREE.LatheGeometry([[0, 0], [0.07, 0], [0.11, 0.035], [0.12, 0.05], [0.11, 0.05], [0.07, 0.015], [0, 0.012]].map(([x, y]) => new THREE.Vector2(x, y)), 32), matte('#3e4a48'), [2.7, 0.835, 1.3]));
  add(rbox(0.035, 0.85, 0.6, 0.01, dark, [2.85, 1.62, 1.45]));
  add(box(0.006, 0.79, 0.54, new THREE.MeshStandardMaterial({ color: '#9aa4a8', metalness: 0.35, roughness: 0.22 }) /* no env map: full metal renders black */, [2.83, 1.62, 1.45]));
  add(box(0.18, 0.11, 0.12, matte('#d7c8ac'), [2.7, 0.89, 1.68]));
  const coir = matte('#8a6a40', { map: weave, bumpMap: weave, bumpScale: 0.01 });
  add(rbox(0.6, 0.018, 0.9, 0.01, coir, [2.45, 0.01, doorZ]));

  // porch outside: boards, roof, two posts, a lantern, a doorbell, a front yard and a street backdrop
  const siding = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#7d8a8c'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) { ctx.fillStyle = '#5d686a'; ctx.fillRect(0, y, w, 2); ctx.fillStyle = '#93a0a2'; ctx.fillRect(0, y + 2, w, 2); }
  }, { repeat: [3, 6] });
  const sidingMat = matte(siding ? '#ffffff' : '#7d8a8c', { map: siding });
  const outside = (w, h, z) => add(mesh(new THREE.PlaneGeometry(w, h), sidingMat, [3.002, h / 2, z], [0, Math.PI / 2, 0], { cast: false }));
  outside(4.0, 3.3, doorZ - doorW / 2 - 2.0);
  outside(0.775, 3.3, (3.8 + doorZ + doorW / 2) / 2);
  add(mesh(new THREE.PlaneGeometry(doorW, 3.3 - doorH), sidingMat, [3.002, (3.3 + doorH) / 2, doorZ], [0, Math.PI / 2, 0], { cast: false }));
  for (const z of [doorZ - doorW / 2 - 0.04, doorZ + doorW / 2 + 0.04]) add(box(0.03, doorH + 0.08, 0.08, paint, [3.015, (doorH + 0.08) / 2, z]));
  add(box(0.03, 0.1, doorW + 0.16, paint, [3.015, doorH + 0.05, doorZ]));
  const deck = matte('#8b8273', { map: woodMap });
  add(box(2.3, 0.06, 3.0, deck, [4.15, -0.03, doorZ]));
  add(box(2.4, 0.08, 3.2, matte('#d9d2c4'), [4.2, 2.72, doorZ]));
  for (const z of [doorZ - 1.4, doorZ + 1.4]) add(box(0.12, 2.68, 0.12, paint, [5.2, 1.34, z]));
  add(box(0.4, 0.18, 1.4, matte('#77736a'), [5.5, -0.15, doorZ]));
  add(box(5, 0.1, 12, matte('#3f4a30'), [7.9, -0.36, doorZ]));
  const porchLantern = add(new THREE.Group());
  porchLantern.position.set(3.06, 1.95, doorZ - doorW / 2 - 0.3);
  porchLantern.add(box(0.03, 0.22, 0.12, dark, [-0.02, 0, 0]));
  const lanternGlass = matte('#fff0c8', { emissive: '#ffc977', emissiveIntensity: dusk || night ? 1.2 : 0 });
  porchLantern.add(box(0.12, 0.2, 0.12, lanternGlass, [0.07, 0, 0]));
  porchLantern.add(box(0.15, 0.03, 0.15, dark, [0.07, 0.115, 0]));
  if (dusk || night) {
    const porchLight = add(new THREE.PointLight('#ffc98a', 4, 5, 1.8));
    porchLight.position.set(3.25, 1.9, doorZ - doorW / 2 - 0.3);
  }
  add(rbox(0.04, 0.09, 0.055, 0.006, brass, [3.02, 1.22, doorZ - doorW / 2 - 0.16]));
  add(sphere(0.012, matte('#fff3d0', { emissive: '#ffd98a', emissiveIntensity: 0.6 }), [3.04, 1.22, doorZ - doorW / 2 - 0.16]));
  const street = canvasTexture(1024, 512, (ctx, w, h) => {
    const random = rng(58);
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.7);
    if (night) { sky.addColorStop(0, '#050816'); sky.addColorStop(1, '#1b2240'); }
    else if (dusk) { sky.addColorStop(0, '#3f4a78'); sky.addColorStop(0.6, '#c27a58'); sky.addColorStop(1, '#eb9d5e'); }
    else { sky.addColorStop(0, '#9fc3e6'); sky.addColorStop(1, '#e8eef0'); }
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    const lit = dusk || night;
    for (let i = 0; i < 6; i++) { // houses across the street
      const x = i * 180 + random() * 40, hw = 130 + random() * 30, top = h * (0.42 + random() * 0.08);
      ctx.fillStyle = night ? '#0b0c12' : dusk ? '#3b3238' : '#c9bfb0';
      ctx.fillRect(x, top, hw, h * 0.72 - top);
      ctx.beginPath(); ctx.moveTo(x - 10, top); ctx.lineTo(x + hw / 2, top - 45); ctx.lineTo(x + hw + 10, top); ctx.fill();
      for (let k = 0; k < 3; k++) { ctx.fillStyle = lit && random() < 0.7 ? '#ffc46a' : night ? '#141620' : '#5d6670'; ctx.fillRect(x + 15 + k * 40, top + 25, 22, 26); }
    }
    for (let i = 0; i < 9; i++) { // trees
      ctx.fillStyle = night ? '#06080a' : dusk ? '#2a2a26' : '#5f7a4a';
      ctx.beginPath(); ctx.ellipse(random() * w, h * 0.5, 40 + random() * 40, 60 + random() * 40, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = night ? '#101114' : dusk ? '#3d3a3a' : '#8d8f8e'; ctx.fillRect(0, h * 0.72, w, h * 0.28);
    if (lit) for (const x of [0.18, 0.62]) {
      const g = ctx.createRadialGradient(w * x, h * 0.45, 2, w * x, h * 0.45, 60);
      g.addColorStop(0, '#ffe2a8ff'); g.addColorStop(1, '#ffe2a800');
      ctx.fillStyle = g; ctx.fillRect(w * x - 60, h * 0.45 - 60, 120, 120);
    }
  });
  add(mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshBasicMaterial({ map: street, color: street ? '#ffffff' : '#555a66' }), [10.4, 2.0, doorZ], [0, -Math.PI / 2, 0], { cast: false }));

  // ceiling light (flush drum, centre of the room): on only with lights 'all'
  add(cyl(0.05, 0.05, 0.03, trim, [0.1, 3.255, 0.5]));
  const drumGlass = matte('#fff4e0', { emissive: '#ffe1b0', emissiveIntensity: 0 });
  add(cyl(0.24, 0.22, 0.1, drumGlass, [0.1, 3.2, 0.5]));
  const ceiling = add(new THREE.PointLight('#ffdcae', 0, 9, 1.6));
  ceiling.position.set(0.1, 3.0, 0.5);

  const kitchen = addKitchen(add, { matte, woodMap, floorColors, plaster, trim, dark, view, time: params.time || 'day' });

  const applyLights = (mode) => {
    kitchen.applyLights(mode);
    const lampOn = mode !== 'off', all = mode === 'all';
    lamp.intensity = lampOn ? lampPower : 0;
    shade.emissiveIntensity = lampOn ? shadeGlow : 0.02;
    bulb.material.color.set(lampOn ? '#fff4d1' : '#5a5246');
    ceiling.intensity = all ? 16 : 0;
    drumGlass.emissiveIntensity = all ? 1.4 : 0;
  };
  applyLights(params.lights || 'on');
  const setState = (s, t) => {
    hinge.rotation.y = Math.max(0, Math.min(1, s.open || 0)) * 1.66;
    applyLights(['off', 'on', 'all'].includes(s.clip) ? s.clip : params.lights || 'on');
    if (tvState) tvState(t);
  };
  return { root, setState };
}
