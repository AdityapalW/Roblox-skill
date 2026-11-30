import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {bundle,renderBatch,mergeIndex,validateProject,studio} from './build-support.mjs';
export async function buildEnvironment(source,slug,file,name){
 const directory=new URL('./',source),out=new URL(`public/environments/${slug}/`,studio);await mkdir(out,{recursive:true});
 const code=await bundle(new URL('models.js',directory));
 // A browser supplies embedded canvas/PNG image support, just as the props exporter does.
 const exportCode=await bundle(new URL('environment-review.js',import.meta.url));
 await renderBatch(name+' export and camera stills',async browser=>{
 const page=await browser.newPage({viewport:{width:1320,height:820},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setContent('<!doctype html><html><head><style>body{margin:0;background:#172430;color:#f5f0e5;font:15px system-ui}main{padding:18px}#sheet{display:flex;flex-wrap:wrap;gap:12px}figure{margin:0}img{width:300px;display:block}figcaption{padding:8px}</style></head><body><main><h1></h1><section id="sheet"></section></main></body></html>');
 await page.addScriptTag({type:'module',content:exportCode});await page.addScriptTag({type:'module',content:code});
 await page.waitForFunction(()=>!!window.environment&&!!window.environmentReview);
 const result=await page.evaluate(()=>window.environmentReview(window.environment));
 const text=JSON.stringify(result.gltf);const hash=createHash('sha256').update(text).digest('hex');
 await writeFile(new URL(file+'.gltf',out),text);
 const cameras=result.cameras;
 const project={version:1,id:slug+'-environment-v1',name,duration:cameras.length*4,lighting:result.lighting,grade:'Film',ratio:'9:16',quality:'Balanced',guides:false,safe:false,safeMargin:10,
 entities:[{id:slug+'-set',name,kind:'model',asset:slug+'-model',p:[result.bounds.center[0],result.bounds.min[1],result.bounds.center[2]],r:[0,0,0],s:[1,1,1],modelHeight:result.bounds.size[1]},
 ...cameras.map(([label,p,target,focal=22],i)=>({id:slug+'-camera-'+i,name:label,kind:'camera',asset:'Film Camera',p,target,focal,r:[0,0,0],s:[1,1,1],movement:'Static'})),
 ...(result.lights||[]).map(([label,p,color,power],i)=>({id:slug+'-light-'+i,name:label,kind:'light',asset:'Point Light',p,color,power,r:[0,0,0],s:[1,1,1]}))],keys:[],
 clips:cameras.map(([label],i)=>({id:slug+'-shot-'+i,name:label,track:'shot',start:i*4,end:(i+1)*4,entity:slug+'-camera-'+i})),
 assets:{[slug+'-model']:{name,type:'model',data:'data:model/gltf+json;base64,'+Buffer.from(text).toString('base64')}}};
 await validateProject(project);await writeFile(new URL(file+'.blockfilm',out),JSON.stringify(project));
 await writeFile(new URL('manifest.json',out),JSON.stringify({name,characterHeight:2,bounds:result.bounds,cameras,spots:result.spots,lighting:result.lighting,sha256:hash,bytes:Buffer.byteLength(text),nodes:result.nodes,artSlots:result.artSlots},null,2)+'\n');
 for(const [i,png] of result.pngs.entries())await writeFile(new URL(`camera-${i+1}.png`,directory),Buffer.from(png.split(',')[1],'base64'));
 await page.locator('main').screenshot({path:fileURLToPath(new URL('review.png',directory))});assert.deepEqual(errors,[]);
 await mergeIndex(new URL('public/environments/index.json',studio),[{name,dir:slug,project:`${slug}/${file}.blockfilm`,model:`${slug}/${file}.gltf`,files:{[slug+'-model']:file+'.gltf'}}],'dir');
 console.log(`${name}: ${Buffer.byteLength(text)} bytes, ${cameras.length} cameras; GLTF reload and Studio validate passed.`);
 });
}
export async function validateEnvironment(source,slug,file){
 const out=new URL(`public/environments/${slug}/`,studio),text=await readFile(new URL(file+'.gltf',out),'utf8'),gltf=JSON.parse(text),manifest=JSON.parse(await readFile(new URL('manifest.json',out),'utf8')),project=JSON.parse(await readFile(new URL(file+'.blockfilm',out),'utf8'));
 assert.equal(gltf.asset.version,'2.0');assert.equal(createHash('sha256').update(text).digest('hex'),manifest.sha256);assert.equal(manifest.characterHeight,2);assert(manifest.cameras.length>=3&&manifest.cameras.length<=6);assert(manifest.bounds.size.every(n=>Number.isFinite(n)&&n>0));
 for(const resource of [...gltf.buffers??[],...gltf.images??[]])assert(!resource.uri||resource.uri.startsWith('data:'));
 for(const a of gltf.accessors??[])for(const v of [...a.min??[],...a.max??[]])assert(Number.isFinite(v));
 assert(Buffer.byteLength(text)<23_000_000);await validateProject(project);assert.equal(Buffer.from(Object.values(project.assets)[0].data.split(',')[1],'base64').toString(),text);
 console.log(slug+': embedded GLTF, hash, bounds, cameras and Studio validate passed.');
}
