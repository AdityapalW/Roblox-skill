import { ACESFilmicToneMapping, NeutralToneMapping, type WebGLRenderer } from 'three';
import type { Grade, Lighting, V } from './project';

type Palette = {
  top: string; mid: string; horizon: string; haze: string;
  sun: string; fill: string; ground: string; rim: string; cloud: string;
  key: number; ambient: number; edge: number; fog: number;
  sunDisk: number; clouds: number; exposure: number; practical: number; position: V;
  /** 0..1 rain streak density drawn around the camera (src/stage.ts). */
  rain?: number;
  /** soft, sun-shaded cumulus instead of the flat painted cloud layer (src/stage.ts). */
  puffy?: number;
  /** Directional sunrise glow and camera-centred outdoor shadow coverage. */
  sunHalo?: number;
  sunHaloTint?: string;
  shadowSpan?: number;
  viewDistance?: number;
};

export const palettes: Record<Lighting, Palette> = {
  // Blue Sky Day (user, 2026-12-02): the Roblox Day light with the gradient of the user's sky photo (deep blue zenith to a pale
  // blue horizon) and soft sun-shaded cumulus clouds.
  'Blue Sky Day': {top:'#4677d5',mid:'#5e93e5',horizon:'#8ab8ec',haze:'#a9c8ea',sun:'#fff4dc',fill:'#d9ecff',ground:'#8c836d',rim:'#bde0f4',cloud:'#ffffff',key:3.1,ambient:1.32,edge:.25,fog:.0024,sunDisk:.012,clouds:.85,exposure:.95,practical:0,position:[-10,16,12],puffy:1},
  'Roblox Day': {top:'#169db5',mid:'#60c6ce',horizon:'#b4dfe2',haze:'#b0cecb',sun:'#fff4dc',fill:'#d9f4ff',ground:'#8c836d',rim:'#bde9f4',cloud:'#fff9ed',key:3.1,ambient:1.32,edge:.25,fog:.0026,sunDisk:.012,clouds:.68,exposure:.95,practical:0,position:[-10,16,12]},
  Daylight: {
    top:'#5799df',mid:'#8bc4ea',horizon:'#ccdce7',haze:'#c2d3de',
    sun:'#fff2d8',fill:'#d2e8ff',ground:'#b8a28a',rim:'#dbeaff',cloud:'#f8f6ef',
    key:2.65,ambient:1.74,edge:.29,fog:.013,
    sunDisk:.015,clouds:.77,exposure:.97,practical:0,position:[-9,16,10],
  },
  'Clear Day': {
    top:'#357ed7',mid:'#65b2eb',horizon:'#becfde',haze:'#afcede',
    sun:'#fff3e3',fill:'#d5eaff',ground:'#a29b8a',rim:'#c5e0ff',cloud:'#fff7e8',
    key:2.85,ambient:1.68,edge:.31,fog:.0058,
    sunDisk:.016,clouds:.58,exposure:1.02,practical:0,position:[-10,15,10],
  },
  'Mountain Day': {
    top:'#487fae',mid:'#80b0ce',horizon:'#c8d7db',haze:'#bccfd4',
    sun:'#fff2de',fill:'#d5e6f1',ground:'#a0a18f',rim:'#cee2ef',cloud:'#f7f1e6',
    key:2.85,ambient:1.68,edge:.31,fog:.0019,
    sunDisk:.016,clouds:.58,exposure:1.02,practical:0,position:[-10,15,10],
  },
  'Riverside Sunset': {
    top:'#548cae',mid:'#9ebac2',horizon:'#f1c69c',haze:'#c8bbae',
    sun:'#ffdbac',fill:'#d7e6f2',ground:'#b7a18b',rim:'#ffd5ad',cloud:'#fff0d9',
    key:2.6,ambient:1.65,edge:.48,fog:.0026,
    sunDisk:.05,clouds:.45,exposure:.98,practical:.52,position:[-14,9,9],
  },
  'Autumn Sunrise': {
    top:'#6e95b6',mid:'#b8ccd2',horizon:'#ffe5b6',haze:'#f3cca0',
    sun:'#ffcf89',fill:'#c3d9f1',ground:'#85916d',rim:'#d8e0ed',cloud:'#fff1d5',
    key:4.05,ambient:1.03,edge:.17,fog:.0037,
    sunDisk:.13,clouds:.15,exposure:1.15,practical:0,position:[34,8,-93],sunHalo:1.65,shadowSpan:96,viewDistance:385,
  },
  'Winter Overcast': {
    top:'#677e89',mid:'#a0b3ba',horizon:'#dbe7ea',haze:'#c8d9e0',
    sun:'#e2edf3',fill:'#c3d6e0',ground:'#a3adb0',rim:'#d0e0ec',cloud:'#637581',
    key:1.55,ambient:1.48,edge:.21,fog:.0027,
    sunDisk:0,clouds:.74,exposure:.88,practical:0,position:[-32,34,20],shadowSpan:76,viewDistance:390,
  },
  'Winter Sunrise': {
    top:'#102b51',mid:'#406896',horizon:'#bad0e4',haze:'#aac3dc',
    sun:'#ffe1a3',fill:'#d2e3f6',ground:'#bfc6ca',rim:'#e6eef4',cloud:'#e3ebf2',
    key:2.4,ambient:1.42,edge:.16,fog:.00465,
    sunDisk:.085,clouds:.18,exposure:1.04,practical:0,position:[-67,17,-51],
    sunHalo:1.14,sunHaloTint:'#ffeaa6',shadowSpan:100,viewDistance:390,puffy:1,
  },
  'Forest Sunset': {
    top:'#1c315b',mid:'#5b7399',horizon:'#e0a478',haze:'#bd9fa8',
    sun:'#ffc085',fill:'#b5cefa',ground:'#b8a2aa',rim:'#a5bedc',cloud:'#efb6a1',
    key:4.55,ambient:1.05,edge:.12,fog:.0039,
    sunDisk:.034,clouds:.26,exposure:1.04,practical:0,position:[-47,18,-86],
    sunHalo:1.35,sunHaloTint:'#ffb56c',shadowSpan:100,viewDistance:390,puffy:1,
  },
  Sunset: {
    top:'#5789c4',mid:'#91b2cb',horizon:'#f6c597',haze:'#d0b8a3',
    sun:'#ffdbac',fill:'#cddeff',ground:'#bb936c',rim:'#d2e5ff',cloud:'#ffedde',
    key:2.85,ambient:1.54,edge:.42,fog:.016,
    sunDisk:.065,clouds:.72,exposure:1.04,practical:.34,position:[-15,10,9],
  },
  'Roblox Storm': {top:'#050d23',mid:'#142441',horizon:'#34465a',haze:'#253a4b',sun:'#b2c9f0',fill:'#c6dff3',ground:'#606578',rim:'#6da9e6',cloud:'#40597a',key:1.45,ambient:1.05,edge:.55,fog:.0048,sunDisk:0,clouds:.88,exposure:1.02,practical:1,position:[-10,16,12]},
  // Blue Night (user-supplied reference look, 2026-12-02): a dark blue world, cool moon key upper-left, blue hemisphere fill,
  // dense blue exp2 fog for depth, exposure .82 under ACES. Pair with the Night Glow grade so only glowing things bloom.
  'Blue Night': {top:'#03081c',mid:'#06153d',horizon:'#0d2456',haze:'#102a64',sun:'#8aa7ff',fill:'#3958a8',ground:'#080914',rim:'#5f86ff',cloud:'#1a2c5c',key:1.4,ambient:.8,edge:.5,fog:.018,sunDisk:0,clouds:.45,exposure:.82,practical:.8,position:[-8,16,6]},
  'Blue Night Storm': {top:'#03081c',mid:'#06153d',horizon:'#0d2456',haze:'#102a64',sun:'#8aa7ff',fill:'#3958a8',ground:'#080914',rim:'#5f86ff',cloud:'#1a2c5c',key:1.3,ambient:.75,edge:.5,fog:.02,sunDisk:0,clouds:.85,exposure:.82,practical:.8,position:[-8,16,6],rain:1},
  // Horror close-ups in the storm (user, 2026-12-02): almost no fill, so one hard side/under key carves the face into light and shadow.
  'Storm Horror': {top:'#040a1c',mid:'#0d1a33',horizon:'#1e2b3c',haze:'#141f2e',sun:'#9fb6e6',fill:'#4a5a78',ground:'#15161d',rim:'#6da9e6',cloud:'#2c3e58',key:.55,ambient:.36,edge:.7,fog:.006,sunDisk:0,clouds:.88,exposure:.95,practical:1,position:[-10,16,12],rain:1},
  'Blue Night Storm Horror': {top:'#02061a',mid:'#050f30',horizon:'#0a1c46',haze:'#0c2152',sun:'#8aa7ff',fill:'#2a427e',ground:'#05060d',rim:'#5f86ff',cloud:'#16264f',key:.55,ambient:.36,edge:.7,fog:.02,sunDisk:0,clouds:.85,exposure:.85,practical:.8,position:[-8,16,6],rain:1},
  // Night Storm: the Roblox Storm look with rain (47 Ghosts dam night).
  'Night Storm': {top:'#050d23',mid:'#142441',horizon:'#34465a',haze:'#253a4b',sun:'#b2c9f0',fill:'#c6dff3',ground:'#606578',rim:'#6da9e6',cloud:'#40597a',key:1.45,ambient:1.05,edge:.55,fog:.0048,sunDisk:0,clouds:.88,exposure:1.02,practical:1,position:[-10,16,12],rain:1},
  Night: {
    top:'#030713',mid:'#101b30',horizon:'#27364a',haze:'#243340',
    sun:'#96b7ff',fill:'#b4cdff',ground:'#4c4e65',rim:'#658bff',cloud:'#475880',
    key:1.15,ambient:.62,edge:.42,fog:.009,
    sunDisk:0,clouds:.60,exposure:1.02,practical:1,position:[-12,11,-7],
  },
  // Overcast rain day: blue-grey, flat, cold; the lead's saturated colour is the only warm thing (One Call bridge study).
  'Overcast Rain': {top:'#5d6c7c',mid:'#7d8b98',horizon:'#a3adb5',haze:'#8e99a3',sun:'#dfe7f0',fill:'#c3cfdb',ground:'#5f646a',rim:'#b9c7d6',cloud:'#9aa6b1',key:1.5,ambient:1.6,edge:.3,fog:.018,sunDisk:0,clouds:.95,exposure:.98,practical:.4,position:[-6,18,8],rain:1},
  // Underwater: dense teal fog, light from above.
  Underwater: {top:'#3d8a96',mid:'#1f5f6c',horizon:'#123f4a',haze:'#1d5560',sun:'#bfeff0',fill:'#5fb3b8',ground:'#0d2b33',rim:'#7fd3d6',cloud:'#3d8a96',key:1.8,ambient:1.4,edge:.4,fog:.045,sunDisk:0,clouds:0,exposure:1.05,practical:.2,position:[0,30,2]},
  // A one-or-two-frame lighting cue for a lightning strike (put a 0.1–0.2 s cue on the lighting track).
  'Lightning Flash': {top:'#dfe8ff',mid:'#eef3ff',horizon:'#ffffff',haze:'#c9d4ea',sun:'#ffffff',fill:'#eaf0ff',ground:'#9aa3b8',rim:'#ffffff',cloud:'#ffffff',key:5.5,ambient:2.6,edge:.8,fog:.01,sunDisk:0,clouds:.9,exposure:1.45,practical:.2,position:[4,30,-6],rain:1},
  // Night interior memory scene: cool lavender moonlight, very dark (the "70 years later" look).
  // Hospital Dim: cold overcast daylight through the window, no ceiling glare (paralysis scenes).
  'Hospital Dim': {top:'#6d7d86',mid:'#8a979d',horizon:'#aab4b6',haze:'#7f8c8f',sun:'#d8e6ee',fill:'#9fb7c0',ground:'#4e5a5c',rim:'#a9c9d4',cloud:'#9aa6ab',key:1.25,ambient:.78,edge:.35,fog:.01,sunDisk:0,clouds:.9,exposure:.9,practical:.6,position:[8,9,-12]},
  // Moonlit Snow (owner reference painting, 2026-12-17, ep9-recut dead dragon): a full moon in a pale grey-blue sky, the snow lit
  // almost white with a cold cyan cast, soft haze in the trees. Opt-in per shot.
  'Moonlit Snow': {top:'#121a2a',mid:'#27344a',horizon:'#56667e',haze:'#43536b',sun:'#e2eeff',fill:'#5f86c0',ground:'#2a3850',rim:'#cfe4ff',cloud:'#3a465a',key:1.4,ambient:.6,edge:.6,fog:.022,sunDisk:1,clouds:.25,exposure:.66,practical:.8,position:[-6,14,22]},
  'Moonlit Memory': {top:'#0b0a1c',mid:'#1b1838',horizon:'#3a3560',haze:'#2b2747',sun:'#b9b2ff',fill:'#8e88c9',ground:'#2c2840',rim:'#a69cff',cloud:'#3c3866',key:1.0,ambient:.55,edge:.5,fog:.012,sunDisk:0,clouds:.4,exposure:.96,practical:1,position:[-6,9,-12]},
  // Interiors (2026-12-10, look stream). Meant for the `follow` shadow option: the ceiling then blocks the sun, daylight comes
  // in through the windows only and the room's own lamps (practical) carry the rest. Interior Day: a bright room by day.
  // Interior Warm: a lamp-lit room, the references' most common interior (warm, saturated, darker than day).
  'Interior Day': {top:'#4677d5',mid:'#5e93e5',horizon:'#8ab8ec',haze:'#a9c8ea',sun:'#fff1d6',fill:'#e9edf6',ground:'#8f8373',rim:'#dfeaff',cloud:'#ffffff',key:2.6,ambient:1.05,edge:.2,fog:.0012,sunDisk:.012,clouds:.85,exposure:.95,practical:1,position:[-10,16,12],puffy:1},
  'Interior Warm': {top:'#27365e',mid:'#5c6690',horizon:'#e0a070',haze:'#6a5a55',sun:'#ffc68a',fill:'#ffd2a0',ground:'#5c3f2c',rim:'#ffd9b0',cloud:'#e8b59a',key:1.0,ambient:.62,edge:.3,fog:.0015,sunDisk:.03,clouds:.4,exposure:.95,practical:1.7,position:[-14,7,9]},
  'City Neon': {
    top:'#0a132c',mid:'#182744',horizon:'#403552',haze:'#524762',
    sun:'#b7ccff',fill:'#d1daff',ground:'#63569b',rim:'#9f8fff',cloud:'#525479',
    key:.79,ambient:.87,edge:.82,fog:.022,
    sunDisk:0,clouds:.25,exposure:1.03,practical:.64,position:[-9,12,11],
  },
};

export function applyGrade(renderer: WebGLRenderer, grade: Grade, light: Lighting) {
  // Neutral preserves clothing hues while rolling bright key lights off smoothly.
  // Night Glow only changes the Blue Night scenes; day scenes keep the Hollywood exposure (user: "too bright, all white", 2026-12-02).
  const blue = grade === 'Night Glow' && light.startsWith('Blue Night');
  renderer.toneMapping = grade === 'Film' || blue ? ACESFilmicToneMapping : NeutralToneMapping;
  renderer.toneMappingExposure = palettes[light].exposure * (grade === 'Story' ? .91 : grade === 'Reference' ? referenceGrade.exposure : grade === 'Hollywood' || grade === 'Night Glow' ? (blue ? .85 : .9) : 1.06);
}

/** Reference grade (2026-12-10): fitted to the 25 user reference videos (reference/analysis/corpus-stats.json).
 *  Measured gap vs our earlier renders: blacks lifted (L* p02 2.7 vs 0.4), whites hotter (L* p98 88 vs 84),
 *  saturation top end flatter (p90 .72 vs .80), overall brighter (L* 40 vs 46). Display-space levels + vibrance via the
 *  vivid pass; values are calibrated estimates, re-measured with reference/tools/analyze.py after each change. */
export const referenceGrade = { exposure: .9, black: .03, white: .985, vibrance: .3, saturation: 1.12, contrast: 1.04, bloom: .1 };
export function gradeUniforms(grade: Grade) {
  return grade === 'Reference'
    ? { vibrance: referenceGrade.vibrance, saturation: referenceGrade.saturation, contrast: referenceGrade.contrast, black: referenceGrade.black, white: referenceGrade.white }
    : { vibrance: .45, saturation: 1.12, contrast: 1.08, black: 0, white: 1 };
}

/** Hollywood grade, applied after tone mapping (display space): S-curve contrast, teal shadows / warm highlights
 *  with skin protected, slightly muted saturation, lifted blacks, lens vignette, edge chromatic aberration and fine
 *  film grain. Grain is seeded by film time so exports match the editor. */
// Vivid (Night Glow grade, user 2026-12-02 "more vivid and vibrant"): display-space vibrance that lifts dull colours more than
// already-saturated ones (skin stays natural), a touch of saturation and a gentle contrast S-curve around mid grey.
export const vividShader = {
  uniforms: { tDiffuse: { value: null }, vibrance: { value: .45 }, saturation: { value: 1.12 }, contrast: { value: 1.08 }, black: { value: 0 }, white: { value: 1 }, warm: { value: 0 } },
  vertexShader: /* glsl */`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;uniform float vibrance;uniform float saturation;uniform float contrast;uniform float black;uniform float white;uniform float warm;varying vec2 vUv;
    void main(){
      vec4 c=texture2D(tDiffuse,vUv);vec3 col=c.rgb;
      col=max(col-black,0.)/(1.-black)*white;
      float l=dot(col,vec3(.2126,.7152,.0722));
      float mx=max(col.r,max(col.g,col.b)),mn=min(col.r,min(col.g,col.b)),sat=mx-mn;
      col=mix(vec3(l),col,saturation*(1.+vibrance*(1.-sat)));
      col=(col-.5)*contrast+.5;
      col*=mix(vec3(1.),vec3(1.+warm,1.,1.-warm),smoothstep(.15,.7,l));   // warm: highlights only; 0 leaves the picture as it was
      gl_FragColor=vec4(clamp(col,0.,1.),c.a);
    }`,
};
export const hollywoodShader = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, aspect: { value: 9 / 16 }, resolution: { value: 1080 } },
  vertexShader: /* glsl */`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;uniform float time;uniform float aspect;uniform float resolution;varying vec2 vUv;
    float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    void main(){
      vec2 d=vUv-.5;d.x*=aspect;float r=length(d);
      vec2 ca=(vUv-.5)*.0028*r*r*4.;
      vec3 c=vec3(texture2D(tDiffuse,vUv+ca).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-ca).b);
      float l=dot(c,vec3(.2126,.7152,.0722));
      c=mix(c,c*c*(3.-2.*c),.55);
      float skin=smoothstep(.12,0.,abs((c.r-c.g)-(c.g-c.b)-.08))*step(c.b,c.g)*step(c.g,c.r);
      vec3 tone=vec3(-.05,.018,.06)*(1.-smoothstep(0.,.5,l))+vec3(.06,.022,-.045)*smoothstep(.45,1.,l);
      c+=tone*(1.-.6*skin);
      l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,.96);
      c=c*.975+.01;
      c*=mix(.68,1.,smoothstep(.95,.28,r));
      float g=hash(floor(vUv*resolution)/resolution+fract(time*7.31))-.5;
      c+=g*.04*(1.-l*.6);
      gl_FragColor=vec4(clamp(c,0.,1.),1.);
    }`,
};
