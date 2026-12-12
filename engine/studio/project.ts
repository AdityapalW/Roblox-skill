import type { CameraDirection } from './camera-direction';

export type V = [number, number, number];
export type Kind = 'set'|'prop'|'actor'|'camera'|'light'|'group'|'model';
export const actions = ['Idle','Dance','Walk','Run','Stop','Sit','Stand Up','Point','Wave','Turn','Surprised','Stumble','Fall','Punch','Lift','Cry','Lie','Cheer','Kick','Kneel','Grab',
  'Backflip','Belly Flop','Hug','Hug Low','Tackle Hug','Hold Hands L','Hold Hands R','Swing Hands L','Swing Hands R',
  'Kneel Cry','Mic Talk','Hold Up','Look Back L','Look Back R','Sit Look Back L','Sit Look Back R','Phone Look'] as const;
export const faces = ['Neutral','Happy','Angry','Worried','Surprised','Sad','Confused','Scared','Serious','Laughing','Crying','Confident','Eyes Closed','Undead','Nerd Smile','Smirk','Grin','Annoyed','Rage','Yell','Shocked','Flat','Smug Glasses','Glasses Smile','Soft Smile','Dread','Side Eye','Gasp','Exhausted','Hollow Stare','Quiet Cry'] as const;
export const cameraMoves = ['Static','Establishing','Close-up','Medium','Over-the-shoulder','Dolly in','Dolly out','Side tracking','Follow','Orbit','Crane rise','Crane fall','Pan','Tilt','Handheld','Whip Pan','Dolly Zoom','Dutch Orbit','FPV Dive'] as const;
export const joints = ['head','leftArm','rightArm','leftElbow','rightElbow','leftHand','rightHand','leftLeg','rightLeg','leftKnee','rightKnee','leftFoot','rightFoot'] as const;
export type Action = typeof actions[number];
export type Face = typeof faces[number];
export const outfits = ['Solid','Windbreaker','Stripe Knit','Varsity','Hoodie','Plaid'] as const;
export const accessories = ['None','Backpack','Cap','Beanie'] as const;
export const grades = ['Story','Film','Hollywood','Night Glow','Reference'] as const;
export const bodyStyles = ['Studio','R6'] as const;
export const hairShapes = ['Crop','Sweep','Bob','Spikes','Ponytail','Messy','Long','Twintails','Pigtails','Emo'] as const;
export const personalities = ['Default','Bubbly','Stoic','Curious','Cool','Nervous'] as const;
export type Personality = typeof personalities[number];
export type Grade = typeof grades[number];
export const ghostRegions=['head','torso','arms','legs'] as const;
export type GhostRegion=typeof ghostRegions[number];
export type Character = {
  hairDetail?:boolean; faceStyle?:'Classic'|'Reference'; beard?:boolean; bodyStyle?:typeof bodyStyles[number]; personality?:Personality; accent?:string; outfit?:typeof outfits[number];
  skin:string; shirt:string; pants:string; hair:string; style:typeof hairShapes[number]; accessory:typeof accessories[number]; face:Face;
};
export type Entity = {id:string; name:string; kind:Kind; asset:string; p:V; r:V; s:V; color?:string; power?:number; modelHeight?:number; modelPart?:string; effect?:{start:number;duration:number;offset?:number}; hidden?:boolean; locked?:boolean; parent?:string; character?:Character; target?:V; look?:string; focal?:number; focus?:number; aperture?:number; movement?:typeof cameraMoves[number]; strength?:number; ease?:number; pose?:Partial<Record<typeof joints[number], V>>; attach?:string; attachJoint?:'leftHand'|'rightHand'|'head'|'leftFoot'|'rightFoot'; wet?:number; texture?:string; textureTile?:number; textureTint?:string;
  direction?:CameraDirection;
  /** Ghost look 0..1: see-through, pale blue, soft glow, no shadow (47 Ghosts). */
  ghost?:number;
  /** Per-region ghost overrides for imported R6 cast. Omitted regions use ghost. */
  ghostParts?:Partial<Record<GhostRegion,number>>;
  /** Library actors: asset id of the cast GLB whose outfit this actor wears (src/wardrobe.ts). Unset = the character's own look. */
  outfit?:string;
  /** Library actors: tint the character's own hair (e.g. grey for an old self), hide it (hats, wig props) or give it an
   *  accidental cut: a bald stripe through the middle, front to back. */
  hair?:{color?:string; hidden?:boolean; cut?:boolean}};
export type Key = {id:string; entity:string; time:number; p?:V; r?:V; s?:V; target?:V; pose?:Entity['pose']; visible?:boolean; focus?:number; ease?:number};
export type Clip = {id:string; track:'shot'|'action'|'face'|'audio'|'caption'|'lighting'; name:string; start:number; end:number; entity?:string; action?:Action; face?:Face; source?:string; volume?:number; mute?:boolean; fadeIn?:number; fadeOut?:number; offset?:number; speed?:number; loop?:boolean; blend?:number; text?:string; light?:Lighting; transition?:number; talk?:boolean;
  /** Shot clips: split-screen phone-call framing. The shot's camera fills the top half; the bottom half shows this camera
   *  (an entity id) or 'black' (nobody on the line). */
  split?:string};
export const lightingPresets = ['Daylight','Roblox Day','Roblox Storm','Clear Day','Mountain Day','Riverside Sunset','Autumn Sunrise','Winter Overcast','Winter Sunrise','Forest Sunset','Sunset','Night','City Neon','Overcast Rain','Underwater','Lightning Flash','Moonlit Memory','Hospital Dim','Night Storm','Blue Night','Blue Night Storm','Storm Horror','Blue Night Storm Horror','Blue Sky Day','Interior Day','Interior Warm'] as const;
export type Lighting = typeof lightingPresets[number];
export type Project = {version:1; id:string; name:string; duration:number; faceAtlas?:'v2'; animationOffset?:number; entities:Entity[]; keys:Key[]; clips:Clip[]; assets:Record<string,{name:string; data:string; type:'model'|'audio'}>; lighting:Lighting; grade?:Grade; skyImage?:string; ratio:'9:16'|'16:9'|'1:1'; quality:'Eco'|'Balanced'|'Cinematic'; guides:boolean; safe:boolean; safeMargin:number; captionStyle?:typeof captionStyles[number]; markers?:Marker[];
  /** Caption centre as a fraction of frame height (default 0.67; the One Call reference sits at about 0.2). */
  captionY?:number};
// Timeline edit notes: the user marks a moment and describes a change; an agent reads them from productions/<id>/edit-notes.json.
export type Marker = {id:string; time:number; text:string; done?:boolean; reply?:string};
export const captionStyles = ['Classic','Bold Mixed'] as const;
export const uid = () => crypto.randomUUID();
export const v = (x=0,y=0,z=0):V => [x,y,z];
export const copy = <T>(value:T):T => structuredClone(value);
export const make = (name:string,kind:Kind,asset:string,p:V=v(), extras:Partial<Entity>={}):Entity => ({id:uid(),name,kind,asset,p,r:v(),s:v(1,1,1),...extras});
export function empty(name='Untitled Film'):Project {
  return {version:1,id:uid(),name,duration:15,entities:[],keys:[],clips:[],assets:{},lighting:'Sunset',grade:'Story',ratio:'9:16',quality:'Balanced',guides:true,safe:false,safeMargin:10};
}
export const ratioNumber = (ratio:Project['ratio']) => ({'9:16':9/16,'16:9':16/9,'1:1':1})[ratio];
export const clamp = (x:number,a:number,b:number) => Math.min(b,Math.max(a,x));
export const timecode = (time:number) => {
  const f=Math.round(time*30);
  return [Math.floor(f/1800),Math.floor(f/30)%60,f%30].map(n=>String(n).padStart(2,'0')).join(':');
};
