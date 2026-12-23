import * as T from 'three';

export const DENSE_FOREST = 'dense-forest';

const mist = new T.Color('#85978d');
const nightMist = new T.Color('#485f74');

export function forestFogWeight(camera) {
  const { x, y, z } = camera.position;
  const smooth = T.MathUtils.smoothstep;
  return smooth(z,-59,-52) * (1-smooth(z,-12,-4)) *
    (1-smooth(Math.abs(x),17,35)) * (1-smooth(y,6,16));
}

/** City haze (episodes/echoes): thin fog over the street side, so the forest entrance fades out when seen from the town. */
export function cityHazeWeight(camera) {
  const { y, z } = camera.position, smooth = T.MathUtils.smoothstep;
  return smooth(z,-12,-4) * (1-.6*smooth(y,6,16));
}

/** Apply the story fog after Stage.evaluate updates the selected lighting palette. */
export function makeAtmosphere(scene, base, sky) {
  const forest = new T.FogExp2();
  let skyWasFogged = false;
  return (preset, camera, setX, palette) => {
    // a shot's own fog, in any set (episodes/ep4 graveyard): { density, mix } — density as FogExp2, mix 0..1 toward the mist colour
    const own = preset && typeof preset === 'object' ? preset : null;
    const local = {position:{ x:camera.position.x-setX, y:camera.position.y, z:camera.position.z }};
    const dense = preset === DENSE_FOREST ? forestFogWeight(local) : 0;
    const haze = preset === DENSE_FOREST ? cityHazeWeight(local) : 0;
    const weight = own ? (own.mix ?? .75) : Math.max(dense,haze*.6);
    const active = weight > 0 && base?.isFogExp2;
    if (active) {
      forest.color.copy(base.color).lerp(palette.key < 1.6 ? nightMist : mist,own ? weight : weight*.91);
      forest.density=own ? own.density : T.MathUtils.lerp(T.MathUtils.lerp(base.density,.034,haze),.136,dense);
    }
    scene.fog=active ? forest : base;

    // The distant sky must fade with the trees, including the gaps between trunks.
    const u=sky?.material.uniforms;
    if (u && (active || skyWasFogged)) {
      for (const [key,mix] of [['top',.84],['mid',.96],['horizon',1],['cloud',.97]]) {
        u[key].value.set(palette[key]);
        if (active) u[key].value.lerp(forest.color,weight*mix);
      }
      u.clouds.value=palette.clouds*(1-weight*.88);
      u.disk.value=palette.sunDisk*(1-weight);
      u.sunHalo.value=(palette.sunHalo ?? 0)*(1-weight);
    }
    skyWasFogged=active;
  };
}
