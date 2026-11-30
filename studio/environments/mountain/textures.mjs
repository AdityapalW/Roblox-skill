// Mountain surfaces, modelled on the Canadian Rockies (Banff / Lake Louise / Moraine Lake country): grey layered
// limestone, talus, old snow, alpine meadow, packed dirt trails, spruce and golden larch, glacial turquoise water.
// Generated once into ./materials/ by ensureTextures; a same-named photo dropped there replaces it.
import {fbm, worley, hash, clamp, smooth} from '../outdoor-kit.mjs';

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const grain = (u, v, s, n) => hash(Math.floor(u * n), Math.floor(v * n), s);

// Feathered conifer spray (alpha card): u from trunk (0) to tip (1), v across. Side twigs angle toward the tip.
function spray(base, tip, density, seed) {
  return (u, v) => {
    const y = Math.abs(v - .5) * 2, width = (1 - u) ** .55 * .95 + .05;
    if (y > width) return [0, 0, 0, 0];
    if (y < .035 && u < .97) return [72, 56, 40, 255];
    // Side twigs leave the rachis angled toward the tip; needles make a ragged band around each twig.
    const p = (u - y * .55) * 13, k = Math.floor(p), f = p - k, reach = width * (.75 + hash(k, v > .5 ? 1 : 0, seed) * .25);
    const ragged = (hash(Math.floor(u * 160), Math.floor(v * 160), seed + 2) - .5) * .14;
    const band = .42 * density * (1 - y / reach) + ragged, on = y < reach && Math.abs(f - .5) < band;
    const c = mix(base, tip, clamp(y / reach * .8 + (Math.abs(f - .5) / Math.max(band, .01)) * .3));
    return [...c.map(x => x * (.82 + hash(Math.floor(u * 128), Math.floor(v * 128), seed + 1) * .3)), on ? 255 : 0];
  };
}

export const specs = {
  // Grey Rockies limestone: tilted strata, vertical joints, lichen and rust stains. Mostly neutral; vertex colour tints.
  limestone: {size: 1024, meters: 10, bump: 6,
    height: (u, v) => {
      const tilt = v + u * .18, strata = Math.sin((tilt * 14 + fbm(u, v, {period: 3, seed: 201}) * 1.8) * Math.PI * 2);
      const [d1, d2, id] = worley(u * 1.4, v * .6, 6, 203), joint = id > .5 ? smooth(0, .025, d2 - d1) : 1;
      const blocks = worley(u * 3, v * 1.2, 5, 207)[2];
      return (strata * .5 + .5) * .1 + fbm(u, v, {period: 6, oct: 7, seed: 205, gain: .55}) * .62 + joint * .16 + blocks * .12;
    },
    color: (u, v, h) => {
      const band = fbm(0, v + u * .18, {period: 16, oct: 3, seed: 207}), lichen = fbm(u, v, {period: 10, seed: 209}), rust = fbm(u, v, {period: 3, seed: 211});
      let c = mix([214, 212, 206], [168, 166, 162], band);
      c = mix(c, [190, 168, 140], smooth(.62, .82, rust) * .5);
      c = mix(c, [172, 184, 150], smooth(.7, .8, lichen) * .35);
      return c.map(x => x * (.72 + h * .4));
    }},
  // Talus / scree: angular broken stones with gaps.
  scree: {size: 512, meters: 3.2, bump: 5,
    height: (u, v) => {const [d1, d2, id] = worley(u, v, 24, 221); return (id > .25 ? smooth(0, .22, d2 - d1) * (.5 + id * .5) : .05) + fbm(u, v, {period: 8, seed: 223}) * .3;},
    color: (u, v, h) => {const [d1, d2, id] = worley(u, v, 24, 221), gap = id <= .25 || d2 - d1 < .05; const k = .58 + id * .38; return (gap ? [128, 118, 104] : [208 * k, 205 * k, 198 * k]).map(x => x * (.7 + h * .4));}},
  // Old wind-packed snow: soft sastrugi ripples and sparkle.
  snow: {size: 512, meters: 6, bump: 1.6, mat: {rough: .55},
    height: (u, v) => fbm(u, v, {period: 4, seed: 231}) * .7 + Math.sin((v * 9 + fbm(u, v, {period: 2, seed: 233}) * 2) * Math.PI * 2) * .12 + grain(u, v, 3, 512) * .05,
    color: (u, v, h) => {const s = grain(u, v, 5, 512) > .995 ? 1.06 : 1; return [244 * s - (1 - h) * 14, 248 * s - (1 - h) * 9, 255 * s];}},
  // Alpine meadow: short grass with flower flecks (paintbrush red, lupine violet, arnica yellow).
  meadow: {size: 512, meters: 2.6, bump: 3.2,
    height: (u, v) => grain(u, v, 4, 256) * .55 + fbm(u, v, {period: 10, seed: 241}) * .45,
    color: (u, v, h) => {
      const f = grain(u, v, 7, 128), k = .62 + h * .45;
      if (f > .992) return [226, 74, 58]; if (f > .985) return [150, 112, 210]; if (f > .978) return [238, 206, 72];
      return [212 * k, 236 * k, 176 * k];
    }},
  // Forest floor: spruce needle duff, moss and twigs.
  forestfloor: {size: 512, meters: 3, bump: 3,
    height: (u, v) => fbm(u, v, {period: 12, oct: 5, seed: 251}) * .7 + grain(u, v, 3, 256) * .3,
    color: (u, v, h) => {const moss = smooth(.5, .85, fbm(u, v, {period: 9, seed: 253})) * .55; return mix([150, 126, 96], [112, 134, 80], moss).map(x => x * (.7 + h * .45));}},
  // Packed dirt trail with embedded pebbles and boot scuffs.
  trail: {size: 512, meters: 2.6, bump: 3.4,
    height: (u, v) => {const [d1, , id] = worley(u, v, 14, 261); return (id > .82 ? 1 - smooth(.16, .3, d1) : 0) * .5 + fbm(u, v, {period: 8, seed: 263}) * .5;},
    color: (u, v, h) => {const [d1, , id] = worley(u, v, 14, 261), stone = id > .82 && d1 < .26; const k = .78 + h * .3 + (fbm(u, v, {period: 4, seed: 265}) - .5) * .15; return (stone ? [128 + id * 30, 122 + id * 28, 112 + id * 24] : [170, 142, 110]).map(x => x * k);}},
  // Lake and tarn water: calm, with fine wind ripples.
  water: {size: 512, meters: 9, bump: 1.4, normalScale: .7, mat: {rough: .05},
    height: (u, v) => fbm(u, v, {period: 6, oct: 4, seed: 271}) * .6 + Math.sin((v * 12 + fbm(u, v, {period: 2, seed: 273}) * 2) * Math.PI * 2) * .08,
    color: () => [245, 250, 252]},
  // White water for the waterfall and stream rapids (alpha streaks), v runs down the fall.
  cascade: {size: 256, alpha: true, ownUV: true, double: true, mat: {rough: .3},
    color: (u, v) => {const s = fbm(u * 1, v * .15, {period: 12, seed: 281}), streak = fbm(u, v * .1, {period: 24, oct: 2, seed: 283}); const a = s * .7 + streak * .5; return [236 + a * 18, 246 + a * 9, 252, a > .52 ? 255 : 0];}},
  // Spruce bark: scaly grey-brown plates (cylinder UVs).
  bark: {size: 256, ownUV: true, bump: 5,
    height: (u, v) => {const [d1, d2] = worley(u * 2, v * .5, 10, 291); return smooth(0, .12, d2 - d1) * .7 + fbm(u, v, {period: 8, seed: 293}) * .3;},
    color: (u, v, h) => {const k = .45 + h * .5; return [150 * k, 128 * k, 112 * k];}},
  // Dense needle mass for the inner crowns (opaque, world projected).
  needles: {size: 256, meters: 1.4, bump: 4,
    height: (u, v) => grain(u, v, 3, 128) * .6 + fbm(u, v, {period: 8, seed: 301}) * .4,
    color: (u, v, h) => {const k = .5 + h * .6; return [96 * k, 128 * k, 104 * k];}},
  larchmass: {size: 256, meters: 1.4, bump: 4,
    height: (u, v) => grain(u, v, 5, 128) * .6 + fbm(u, v, {period: 8, seed: 305}) * .4,
    color: (u, v, h) => {const k = .55 + h * .55; return [226 * k, 170 * k, 64 * k];}},
  spruce: {size: 256, alpha: true, ownUV: true, double: true, mat: {rough: .8}, color: spray([34, 58, 44], [86, 120, 82], 1.05, 311)},
  larch: {size: 256, alpha: true, ownUV: true, double: true, mat: {rough: .8}, color: spray([176, 124, 36], [240, 194, 80], .9, 321)},
  // Alpine grass tuft with flowers (alpha card).
  tuft: {size: 256, alpha: true, ownUV: true, double: true, mat: {rough: .85},
    color: (u, v) => {
      const y = 1 - v;
      for (let i = 0; i < 30; i++) {
        const base = hash(i, 1, 9), lean = (hash(i, 3, 9) - .5) * .4, top = .35 + hash(i, 5, 9) * .5, x = base + lean * y;
        if (y < top && Math.abs(u - x) < .014 * (1 - y / top) + .002) {const k = .7 + hash(i, 7, 9) * .4; return [96 * k + y * 50, 136 * k + y * 30, 66 * k, 255];}
        if (i < 6 && Math.hypot(u - x, (y - top) * 1.2) < .035) return [[226, 74, 58], [150, 112, 210], [238, 206, 72]][i % 3].concat(255);
      }
      return [0, 0, 0, 0];
    }},
  // Painted trail-sign wood and the hut's log walls reuse the plank scan; boulders reuse the rock scan.
  planks: {meters: 2.4, photo: 'brown_planks_04', color: true, height: true, normalScale: .8},
  boulder: {meters: 3.5, photo: 'rock_05', color: true, height: true, normalScale: 1.2},
  // Fieldstone masonry for the hut base, chimney and the summit cairn wall.
  masonry: {size: 512, meters: 2.4, bump: 5,
    height: (u, v) => {const [d1, d2] = worley(u, v * 1.6, 9, 331); return smooth(0, .1, d2 - d1) * .8 + fbm(u, v, {period: 12, seed: 333}) * .2;},
    color: (u, v, h) => {const [, , id] = worley(u, v * 1.6, 9, 331); const k = .62 + id * .35; return (h < .15 ? [120, 116, 108] : [206 * k, 200 * k, 190 * k]).map(x => x * (.75 + h * .3));}},
  // Green standing-seam metal roof.
  roofmetal: {size: 256, meters: 2, bump: 3, mat: {rough: .5, metal: 0},
    height: (u) => (u * 6) % 1 < .08 ? 1 : 0, color: (u, v) => {const k = .9 + fbm(u, v, {period: 4, seed: 341}) * .1 - ((u * 6) % 1 < .08 ? .1 : 0); return [255 * k, 255 * k, 255 * k];}},
};
