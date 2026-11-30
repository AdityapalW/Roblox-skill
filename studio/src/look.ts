import { ACESFilmicToneMapping, NeutralToneMapping, type WebGLRenderer } from 'three';
import type { Grade, Lighting, V } from './project';

type Palette = {
  top: string; mid: string; horizon: string; haze: string;
  sun: string; fill: string; ground: string; rim: string; cloud: string;
  key: number; ambient: number; edge: number; fog: number;
  sunDisk: number; clouds: number; exposure: number; practical: number; position: V;
  /** 0..1 rain streak density drawn around the camera (src/stage.ts). */
  rain?: number;

};

export const palettes: Record<Lighting, Palette> = {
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
  Sunset: {
    top:'#5789c4',mid:'#91b2cb',horizon:'#f6c597',haze:'#d0b8a3',
    sun:'#ffdbac',fill:'#cddeff',ground:'#bb936c',rim:'#d2e5ff',cloud:'#ffedde',
    key:2.85,ambient:1.54,edge:.42,fog:.016,
    sunDisk:.065,clouds:.72,exposure:1.04,practical:.34,position:[-15,10,9],
  },
  'Roblox Storm': {top:'#050d23',mid:'#142441',horizon:'#34465a',haze:'#253a4b',sun:'#b2c9f0',fill:'#c6dff3',ground:'#606578',rim:'#6da9e6',cloud:'#40597a',key:1.45,ambient:1.05,edge:.55,fog:.0048,sunDisk:0,clouds:.88,exposure:1.02,practical:1,position:[-10,16,12]},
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
  'Moonlit Memory': {top:'#0b0a1c',mid:'#1b1838',horizon:'#3a3560',haze:'#2b2747',sun:'#b9b2ff',fill:'#8e88c9',ground:'#2c2840',rim:'#a69cff',cloud:'#3c3866',key:1.0,ambient:.55,edge:.5,fog:.012,sunDisk:0,clouds:.4,exposure:.96,practical:1,position:[-6,9,-12]},
  'City Neon': {
    top:'#0a132c',mid:'#182744',horizon:'#403552',haze:'#524762',
    sun:'#b7ccff',fill:'#d1daff',ground:'#63569b',rim:'#9f8fff',cloud:'#525479',
    key:.79,ambient:.87,edge:.82,fog:.022,
    sunDisk:0,clouds:.25,exposure:1.03,practical:.64,position:[-9,12,11],
  },
};

export function applyGrade(renderer: WebGLRenderer, grade: Grade, light: Lighting) {
  // Neutral preserves clothing hues while rolling bright key lights off smoothly.
  renderer.toneMapping = grade === 'Story' ? NeutralToneMapping : ACESFilmicToneMapping;
  renderer.toneMappingExposure = palettes[light].exposure * (grade === 'Story' ? .91 : 1.06);
}
