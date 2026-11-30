import * as T from 'three';

const placements = {
  mountain: [
    [-1.4,29.2,.46],[-1.9,28,.46],[-6,30.3,.46],[-6.7,28.9,.46],
    [14.1,20.2,3.16],[14.7,19.2,3.16],[17.7,19.7,3.16],
    [8.4,-51,29.89],[9,-53,29.89],[12,-52.2,29.89],[12.7,-51.6,29.89],
  ],
  beach: [[-1,7,.8],[.2,6.8,.8],[1.1,6.3,.8],[17,3,1.5],[18,4,1.5],[19,3.5,1.5],[22,1,1.5],[24,-1,1.5]],
  school: [[2.9,23,0],[3.15,22,0],[3.05,20.9,0],[-2.9,21.9,0],[-3.4,20.4,0],[-4,16.5,0],[5.8,15,0]],
  suburban: [[7.6,29,0],[8.3,27.5,0],[-7.6,28,0],[-8.9,25,0],[7.3,14,0],[8.6,12.5,0],[8.3,-12,0],[-10,73,0],[12,72,0]],
  itlay: [[41,11,0],[43,9.5,0],[46,13.9,0],[50,14,0],[54,9.8,0],[66,9.8,0],[68,14,0],[73,14,0],[78,9,0],[83,13.9,0]],
} satisfies Record<string, [number,number,number][]>;

export function addTrailGrass(scene: T.Object3D, surfaces: T.Object3D[], map: keyof typeof placements) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const palette = ['#394829', '#536438', '#687842', '#818552', '#9b925f'];
  for (let i = 0; i < 48; i++) {
    const base = 44 + (i * 29 % 40);
    const tip = 7 + (i * 53 % 114);
    const top = 9 + (i * 31 % 102);
    const bend = base * .68 + tip * .32;
    ctx.fillStyle = palette[i % palette.length];
    ctx.beginPath();
    ctx.moveTo(base - 1.5, 127);
    ctx.quadraticCurveTo(bend - 3, top + 29, tip, top);
    ctx.quadraticCurveTo(bend + 3, top + 25, base + 1.5, 127);
    ctx.fill();
  }

  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const material = new T.SpriteMaterial({map:texture, transparent:true, depthWrite:false, alphaTest:.18});
  const clumps = new T.Group();
  clumps.name = 'Grass cutouts';
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0,-1,0));
  for (const [x,z,ground] of placements[map]) {
    ray.ray.origin.set(x,ground+1.8,z);
    const hit = ray.intersectObjects(surfaces,true).find(intersection=>Math.abs(intersection.point.y-ground)<1.3);
    if (!hit) continue;
    const grass = new T.Sprite(material);
    const size = (.42 + Math.abs(Math.sin(x * 17 + z)) * .35) * (map==='school'||map==='suburban'?.65:1);
    grass.center.set(.5,0);
    grass.position.copy(hit.point);
    grass.position.y -= .015;
    grass.scale.set(size * 1.45,size,1);
    clumps.add(grass);
  }
  scene.add(clumps);
  return () => {
    clumps.removeFromParent();
    material.dispose();
    texture.dispose();
  };
}
