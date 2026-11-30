// Beach surfaces, modelled on Southern California beaches (pale quartz sand, sandstone bluffs, ice plant, palms).
// Each entry is generated once into ./materials/ by ensureTextures; a same-named photo dropped there replaces it.
// meters = one texture repeat in world metres; ownUV = the mesh supplies its own UVs (cards, trunks, fronds).
import {fbm, worley, hash, clamp, smooth} from '../outdoor-kit.mjs';

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const grain = (u, v, s, n) => hash(Math.floor(u * n), Math.floor(v * n), s);

export const specs = {
  // Dry sand: wind ripples, footprint-scale dimples, coloured quartz grains. Neutral so vertex colour gives the hue.
  sand: {size: 1024, meters: 3.2, bump: 3.2, normalScale: 1,
    height: (u, v) => {
      const warp = fbm(u, v, {period: 3, seed: 4}) * 2.2;
      const ripple = Math.sin((v * 22 + u * 5 + warp) * Math.PI * 2) * .5 + .5;
      return ripple ** 1.6 * .32 + fbm(u, v, {period: 6, oct: 5, seed: 9}) * .55 + grain(u, v, 3, 512) * .13;
    },
    color: (u, v, h) => {
      const g = grain(u, v, 5, 1024), k = .86 + h * .16 + fbm(u, v, {period: 5, seed: 21}) * .06;
      const fleck = g > .985 ? [.55, .5, .46] : g < .012 ? [1.08, 1.05, 1.02] : g < .03 ? [1, .86, .8] : [1, 1, 1];
      return fleck.map(f => 247 * k * f);
    }},
  // Wet sand near the waterline: smoother, glossy, with backwash streaks and shell grit.
  wetsand: {size: 512, meters: 3, bump: 1.6, mat: {rough: .34},
    height: (u, v) => fbm(u, v, {period: 4, seed: 31}) * .6 + Math.sin((u * 3 + fbm(u, v, {period: 2, seed: 7}) * 1.5) * Math.PI * 2 * 6) * .06 + grain(u, v, 8, 256) * .1,
    color: (u, v, h) => {const g = grain(u, v, 11, 512); const k = .9 + h * .14; return (g > .992 ? [1.25, 1.2, 1.1] : [1, 1, 1]).map(f => 236 * k * f);}},
  // Ocean surface: long swell lines broken by wind chop. White so vertex colour carries the depth tint.
  water: {size: 512, meters: 14, bump: 2.4, normalScale: .9, mat: {rough: .06},
    height: (u, v) => {
      const warp = fbm(u, v, {period: 2, seed: 41}) * 1.6;
      return Math.sin((v * 7 + warp) * Math.PI * 2) * .25 + fbm(u, v, {period: 8, oct: 4, seed: 43}) * .55 + fbm(u, v, {period: 24, oct: 3, seed: 47}) * .2;
    },
    color: (u, v, h) => [232 + h * 20, 240 + h * 14, 248]},
  // Lacy foam ribbon (alpha) for the swash line; u runs along the shore, v across it.
  foam: {size: 512, alpha: true, ownUV: true, double: true, mat: {rough: .6},
    color: (u, v) => {
      const [d1, d2] = worley(u, v * .5, 10, 61), line = 1 - smooth(.015, .06, d2 - d1);
      const edge = smooth(0, .2, v) * (1 - smooth(.6, 1, v)), patch = fbm(u, v, {period: 5, seed: 62}), crest = smooth(.42, .3, v) * smooth(.12, .3, v);
      const a = line * edge * smooth(.38, .58, patch) + crest * smooth(.45, .7, patch);
      return [250, 252, 252, a > .5 ? 255 : 0];
    }},
  // Layered sandstone for the bluffs and headland: strata, cross-bedding, iron stains and cracks.
  sandstone: {size: 1024, meters: 7, bump: 4,
    height: (u, v) => {
      const strata = Math.sin((v * 26 + fbm(u, v, {period: 4, seed: 71}) * 3) * Math.PI * 2) * .5 + .5;
      const [d1, d2, id] = worley(u * 1.6, v * .7, 5, 73), crack = id > .55 ? smooth(0, .02, d2 - d1) : 1;
      return strata * .14 + fbm(u, v, {period: 10, oct: 6, seed: 75}) * .62 + crack * .14;
    },
    color: (u, v, h) => {
      const band = fbm(u * .3, v, {period: 14, seed: 77, oct: 4}), stain = fbm(u, v, {period: 4, seed: 79}), [d1, d2, id] = worley(u * 1.6, v * .7, 5, 73);
      const base = mix([224, 196, 154], [186, 142, 100], band), iron = mix(base, [160, 98, 62], smooth(.6, .85, stain) * .55);
      return iron.map(c => c * (.74 + h * .36) * (id > .55 && d2 - d1 < .012 ? .78 : 1));
    }},
  // Grey granite riprap for the jetty and reef boulders: speckled feldspar and dark mica, chipped facets.
  granite: {size: 512, meters: 2.2, bump: 4,
    height: (u, v) => {const [d1, d2] = worley(u, v, 6, 141); return smooth(0, .05, d2 - d1) * .25 + fbm(u, v, {period: 12, oct: 5, seed: 143}) * .75;},
    color: (u, v, h) => {const g = grain(u, v, 145, 512), k = .66 + h * .38 + fbm(u, v, {period: 4, seed: 147}) * .1; return (g > .9 ? [70, 70, 72] : g > .82 ? [236, 226, 218] : [178, 176, 172]).map(c => c * k);}},
  // Ice plant: fleshy green-to-red succulent carpet with magenta flowers (Carpobrotus on California bluffs).
  iceplant: {size: 512, meters: 2.4, bump: 4,
    height: (u, v) => {const [d1] = worley(u, v, 26, 81); return 1 - clamp(d1 * 1.4) + fbm(u, v, {period: 4, seed: 82}) * .3;},
    color: (u, v, h) => {
      const [d1, , id] = worley(u, v, 26, 81), [f1] = worley(u, v, 9, 85);
      if (f1 < .09 && hash(Math.floor(u * 9), Math.floor(v * 9), 86) > .5) return [222, 74, 168];
      const leaf = mix([104, 150, 70], [168, 96, 70], smooth(.55, .95, id)), shade = .55 + (1 - d1) * .55;
      return leaf.map(c => c * shade * (.8 + h * .3));
    }},
  // Painted timber boards (lifeguard towers, huts): horizontal siding, white so the tint is the paint colour.
  boards: {size: 512, meters: 2.4, bump: 3,
    height: (u, v) => {const row = (v * 10) % 1; return (row < .07 ? 0 : .8) + fbm(u * 3, v, {period: 4, seed: 91}) * .2;},
    color: (u, v) => {
      const row = Math.floor(v * 10), y = (v * 10) % 1, x = (u + hash(row, 1, 93) * .7) % 1;
      const seam = y < .06 ? .55 : y < .1 ? .82 : 1, butt = x < .006 ? .6 : 1;
      const worn = fbm(u, v, {period: 6, seed: 92}), k = seam * butt * (.93 + fbm(u * 4, v, {period: 4, seed: 94 + row}) * .09) - (worn > .82 ? .1 : 0);
      return [248 * k, 247 * k, 244 * k];
    }},
  // Woven canvas for umbrellas, towels, chairs and awnings.
  canvas: {size: 256, meters: .6, bump: 1.5, double: true,
    height: (u, v) => ((Math.floor(u * 128) + Math.floor(v * 128)) % 2) * .5 + grain(u, v, 3, 64) * .3,
    color: (u, v, h) => [244 - h * 18, 242 - h * 18, 238 - h * 18]},
  // Broom-finished concrete for the boardwalk path, sea wall and fire rings.
  concrete: {size: 512, meters: 4, bump: 1.4,
    height: (u, v) => fbm(u, v, {period: 16, oct: 4, seed: 101}) * .5 + Math.sin(v * Math.PI * 2 * 90) * .08 + ((u * 2) % 1 < .006 ? -.6 : 0),
    color: (u, v, h) => {const k = .8 + fbm(u, v, {period: 3, seed: 103}) * .2 + h * .08 + (grain(u, v, 7, 512) - .5) * .06; return [218 * k, 214 * k, 206 * k];}},
  // Palm trunk: stacked rings of leaf scars. u goes round the trunk, v along one trunk segment (ownUV).
  palmbark: {size: 256, ownUV: true, bump: 6,
    height: (u, v) => {const ring = (v * 3) % 1, scar = Math.abs(((u * 9 + Math.floor(v * 3) * .5) % 1) - .5) * 2; return smooth(.0, .35, ring) * (1 - smooth(.75, 1, ring)) * .7 + scar * .15 + fbm(u, v, {period: 8, seed: 111}) * .25;},
    color: (u, v, h) => {const k = .55 + h * .55; return [168 * k, 140 * k, 112 * k];}},
  // Pinnate palm frond (alpha): rachis down the middle, leaflets swept to the tip. v from base (0) to tip (1).
  frond: {size: 256, h: 512, alpha: true, ownUV: true, double: true, mat: {rough: .7},
    color: (u, v) => {
      const x = Math.abs(u - .5) * 2, width = Math.sin(Math.PI * clamp(v * 1.1)) * .95 + .05;
      if (x < .035) return [120, 118, 62, 255];
      const leaflet = ((v * 46 + x * 1.6) % 1), blade = leaflet < .55 && x < width && v > .06;
      const k = .75 + hash(Math.floor(v * 46 + x * 1.6), u > .5 ? 1 : 0, 9) * .35, tip = smooth(.85, 1, x / width) * .3;
      return [86 * k + tip * 90, 128 * k + tip * 40, 54 * k, blade ? 255 : 0];
    }},
  // Fan palm leaf (alpha): split segments radiating from the stalk.
  fanleaf: {size: 256, alpha: true, ownUV: true, double: true, mat: {rough: .7},
    color: (u, v) => {
      const dx = u - .5, dy = v - .05, r = Math.hypot(dx, dy) / .9, a = Math.atan2(dx, dy);
      const seg = (a / Math.PI * 26 + 13) % 1, inside = r < 1 && Math.abs(a) < 1.45 && dy > 0;
      const split = r > .55 && seg < .18;
      const k = .78 + hash(Math.floor(a / Math.PI * 26 + 13), 3, 5) * .26 - r * .1;
      return [96 * k, 132 * k, 74 * k, inside && !split ? 255 : 0];
    }},
  // Dune grass tuft (alpha card): thin blades from the bottom edge.
  dunegrass: {size: 256, alpha: true, ownUV: true, double: true, mat: {rough: .85},
    color: (u, v) => {
      const y = 1 - v; let on = false, k = 1;
      for (let i = 0; i < 26; i++) {
        const base = hash(i, 1, 2), lean = (hash(i, 3, 4) - .5) * .5, top = .45 + hash(i, 5, 6) * .55;
        const x = base + lean * y * y, w = .012 * (1 - y / top);
        if (y < top && Math.abs(u - x) < w) {on = true; k = .7 + hash(i, 7, 8) * .4; break;}
      }
      return [150 * k + y * 40, 160 * k + y * 20, 96 * k, on ? 255 : 0];
    }},
  // Volleyball net mesh (alpha).
  net: {size: 128, alpha: true, ownUV: true, double: true, color: (u, v) => {const m = (u * 12) % 1 < .3 || (v * 3) % 1 < .3; return [30, 30, 32, m ? 255 : 0];}},
  // Asphalt for the beach car park.
  asphalt: {size: 512, meters: 5, bump: 1.8,
    height: (u, v) => grain(u, v, 3, 512) * .6 + fbm(u, v, {period: 10, seed: 121}) * .4,
    color: (u, v, h) => {const g = grain(u, v, 5, 512); const k = .3 + h * .12 + (g > .97 ? .2 : 0) + fbm(u, v, {period: 3, seed: 123}) * .08; return [255 * k, 255 * k, 250 * k];}},
  // Lawn on the park terrace.
  lawn: {size: 512, meters: 2.5, bump: 3,
    height: (u, v) => grain(u, v, 4, 256) * .6 + fbm(u, v, {period: 8, seed: 131}) * .4,
    color: (u, v, h) => {const k = .7 + h * .4; return [196 * k, 232 * k, 168 * k];}},
  // CC0 photo scan copied from a Poly Haven asset already in the project (studio/environments/itlay/materials).
  planks: {meters: 2.6, photo: 'brown_planks_04', color: true, height: true, normalScale: .8},
};
