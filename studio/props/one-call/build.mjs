import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {bundle,renderBatch,mergeIndex,studio} from './build-support.mjs';
const dir=new URL('./',import.meta.url),out=new URL('public/props/one-call/',studio);
const code=await bundle(new URL('review.js',dir)),html=await readFile(new URL('review.html',dir),'utf8');
await mkdir(out,{recursive:true});
await writeFile(new URL('one-call-review.html',dir),html.replace('<script type="module" src="./review.js"></script>',()=>`<script type="module">${code.replaceAll('</script','<\\/script')}</script>`));
await renderBatch('props export and still review',async browser=>{
 const page=await browser.newPage({viewport:{width:1440,height:960},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(new URL('one-call-review.html?export',dir).href);await page.waitForFunction(()=>!!window.oneCall);
 const assets=await page.evaluate(()=>window.oneCall.assets),exports=[],manifest=[];
 for(const a of assets){const item=await page.evaluate(id=>window.oneCall.export(id),a.id);const glb=Buffer.from(item.data.split(',')[1],'base64');
 assert.equal(glb.toString('ascii',0,4),'glTF');assert.equal(glb.readUInt32LE(4),2);assert.equal(glb.readUInt32LE(8),glb.length);assert(glb.length<1_000_000,a.id+' exceeds 1 MB');
 const json=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));assert(!json.extensionsRequired?.some(x=>/draco|meshopt/i.test(x)));
 for(const v of [...json.buffers??[],...json.images??[]])assert(!v.uri||v.uri.startsWith('data:'),a.id+' external URI');
 for(const name of a.nodes)assert(json.nodes.some(n=>n.name===name),'Missing node '+name);
 await writeFile(new URL(a.id+'.glb',dir),glb);await writeFile(new URL(a.id+'.glb',out),glb);manifest.push({...a,height:item.height,bytes:glb.length,file:a.id+'.glb'});exports.push({...a,...item});
 }
 await page.evaluate(entries=>window.oneCall.checkExports(entries),exports);assert.equal(await page.locator('#sheet img').count(),assets.length*3);assert.deepEqual(errors,[]);
 await page.locator('main').screenshot({path:fileURLToPath(new URL('one-call-review.png',dir))});
 // Individual rows keep tiny handheld props inspectable without loading a giant contact sheet.
 for(const id of ['ice-cream-truck','school-bus','bowl-cut-hair','digital-alarm-clock','clock-digits-1203-red'])await page.locator(`[data-asset="${id}"]`).screenshot({path:fileURLToPath(new URL(id+'-review.png',dir))});
 for(const path of [dir,out])await writeFile(new URL('manifest.json',path),JSON.stringify(manifest,null,2)+'\n');
 await mergeIndex(new URL('public/props/index.json',studio),[{pack:'one-call',label:'One Call',manifest:'one-call/manifest.json'}],'pack');
 console.log(`Verified ${manifest.length} self-contained GLBs, ${manifest.length*3} reloaded views; max ${Math.max(...manifest.map(a=>a.bytes))} bytes.`);
});
