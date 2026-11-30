// Shared asset library for the editor: everything a past episode made is listed here so new episodes reuse it.
//   public/props/index.json           → [{pack,label,manifest}]; each manifest is [{id,label,height,file,tags?,nodes?}]
//   public/environments/index.json    → [{name,dir,project,model,files?:{assetId:file}}]  (sets: an editor project per set)
//   public/cast/wardrobe.json         → [{id,label,rig,file}]  outfit-only donors for src/wardrobe.ts
// Everything is referenced by same-origin URL (storage.ts accepts root-relative paths), so projects stay small.
import type { Project } from './project';

export type LibraryProp = {key:string; pack:string; packLabel:string; id:string; label:string; file:string; height:number; tags:string[]};
export type LibrarySet = {name:string; dir:string; project:string; model:string; files?:Record<string,string>};
export type LibraryOutfit = {id:string; label:string; rig:'men'|'women'; file:string};

let propList:LibraryProp[]=[], setList:LibrarySet[]=[], outfitList:LibraryOutfit[]=[];
const url=(path:string)=>new URL(path,document.baseURI).href;
const json=async<T>(path:string,fallback:T):Promise<T>=>{try{const r=await fetch(url(path));return r.ok?await r.json() as T:fallback;}catch{return fallback;}};
const safe=(s:unknown):s is string=>typeof s==='string'&&/^[\w.\-/]{1,200}$/.test(s)&&!s.split('/').includes('..');

export async function loadLibrary(){
  const packs=await json<{pack:string;label?:string;manifest:string}[]>('props/index.json',[]);
  const lists=await Promise.all(packs.filter(p=>safe(p.pack)&&safe(p.manifest)).map(async p=>{
    const items=await json<{id:string;label?:string;height?:number;file:string;tags?:string[]}[]>('props/'+p.manifest,[]);
    const dir=p.manifest.split('/').slice(0,-1).join('/');
    return items.filter(i=>safe(i.id)&&safe(i.file)).map(i=>({key:`${p.pack}/${i.id}`,pack:p.pack,packLabel:p.label||p.pack,id:i.id,label:i.label||i.id,
      file:`/props/${dir?dir+'/':''}${i.file}`,height:typeof i.height==='number'&&i.height>0?i.height:1,tags:Array.isArray(i.tags)?i.tags.map(String):[]}));
  }));
  propList=lists.flat();
  setList=(await json<LibrarySet[]>('environments/index.json',[])).filter(s=>safe(s.dir)&&safe(s.project)&&safe(s.model));
  outfitList=(await json<LibraryOutfit[]>('cast/wardrobe.json',[])).filter(o=>safe(o.id)&&safe(o.file)&&(o.rig==='men'||o.rig==='women'));
}
export const props=()=>propList;
export const sets=()=>setList;
export const outfits=()=>outfitList;
export const propAsset=(p:LibraryProp)=>`prop-${p.pack}-${p.id}`;
export const propModel=(p:LibraryProp):Project['assets'][string]=>({name:p.label,type:'model',data:p.file});
export const outfitAsset=(id:string)=>'outfit-'+id;
export const outfitModel=(o:LibraryOutfit):Project['assets'][string]=>({name:o.label,type:'model',data:'/cast/'+o.file});
export const outfitById=(asset:string|undefined)=>asset?.startsWith('outfit-')?outfitList.find(o=>outfitAsset(o.id)===asset):undefined;
export const matches=(query:string,...text:string[])=>!query.trim()||text.join(' ').toLowerCase().includes(query.trim().toLowerCase());
