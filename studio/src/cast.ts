// Cast library for the editor: every character exported by cast/export/build.mjs (public/cast/manifest.json).
// A library actor is an 'actor' entity bound to the asset 'cast-<id>' → '/cast/<id>.glb' (same convention as the
// Guardians episode), posed by src/rig.ts. Its outfit can be swapped for any other cast member's (src/wardrobe.ts).
import type { Project } from './project';

export type CastMember = {id:string; name:string; rig:'men'|'women'; role:string; outfit:string};
// Display names and outfit labels. The outfit text comes from the rosters / previews in cast/.
const known: Record<string,Omit<CastMember,'id'>> = {
  liam:{name:'Liam',rig:'men',role:'Main cast',outfit:'Blue zip hoodie'},
  jessica:{name:'Jessica',rig:'women',role:'Main cast',outfit:'Cropped 98 jersey · baggy denim'},
  rex:{name:'Rex',rig:'men',role:'Main cast',outfit:'Single-breasted suit'},
  dot:{name:'Dot',rig:'women',role:'Main cast',outfit:'Oatmeal knit · linen trousers'},
  noah:{name:'Noah',rig:'men',role:'NPC',outfit:'Navy tee · blue jeans'},
  mateo:{name:'Mateo',rig:'men',role:'NPC',outfit:'Rust overshirt · black jeans'},
  kai:{name:'Kai',rig:'men',role:'NPC',outfit:'Green hoodie · gray joggers'},
  owen:{name:'Owen',rig:'men',role:'NPC',outfit:'Cream polo · olive chinos'},
  maya:{name:'Maya',rig:'women',role:'NPC',outfit:'Purple cardigan · tan trousers'},
  avery:{name:'Avery',rig:'women',role:'NPC',outfit:'Denim jacket · black jeans'},
  brock:{name:'Brock',rig:'men',role:'NPC',outfit:'Red wrestling singlet'},
  helena:{name:'Helena',rig:'women',role:'Mayor',outfit:'Mayor · navy suit and sash'},
  theo:{name:'Theo',rig:'men',role:'Baker',outfit:'Baker · apron'},
  priya:{name:'Priya',rig:'women',role:'Teacher',outfit:'Teacher · burgundy cardigan'},
  gus:{name:'Gus',rig:'men',role:'Custodian',outfit:'Custodian · work polo'},
  lina:{name:'Lina',rig:'women',role:'Grocery clerk',outfit:'Grocer · green apron'},
};
export const castAsset = (id:string) => 'cast-'+id;
export const castModel = (id:string):Project['assets'][string] => ({name:known[id]?.name||id,type:'model',data:`/cast/${id}.glb`});

let library: CastMember[] = [];
/** Loads public/cast/manifest.json once. Unknown ids (new exports) still appear, named after their id. */
export async function loadCast(){
  const manifest = await (await fetch(new URL('cast/manifest.json',document.baseURI))).json() as Record<string,unknown>;
  library = Object.keys(manifest).filter(id=>/^[a-z0-9_-]{1,60}$/.test(id)).map(id=>({id,...(known[id]||{name:id[0].toUpperCase()+id.slice(1),rig:'men',role:'Cast',outfit:id})}));
  return library;
}
export const cast = () => library;
export const member = (id:string) => library.find(m=>m.id===id);
/** Cast id behind an asset id such as 'cast-liam', if it is a library asset. */
export const castId = (asset:string|undefined) => asset?.startsWith('cast-')?asset.slice(5):undefined;
