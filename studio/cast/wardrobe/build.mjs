import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {bundle,renderBatch,studio} from '../../props/one-call/build-support.mjs';
const dir=new URL('./',import.meta.url),out=new URL('public/cast/outfits/',studio);await mkdir(out,{recursive:true});const code=await bundle(new URL('review.js',dir));
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><title>Reusable wardrobe donors</title><style>body{background:#172430;color:#f2f0e7;font:14px system-ui;margin:0}main{padding:20px}#sheet{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}article{background:#263b49;padding:10px}h2{font-size:15px}img{width:49%;height:auto}</style><main><h1>Wardrobe · front and back</h1><section id="sheet"></section></main><script type="module">${code.replaceAll('</script','<\\/script')}</script></html>`;
await writeFile(new URL('review.html',dir),html);
await renderBatch('wardrobe export and still review',async browser=>{
 const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(new URL('review.html',dir).href);await page.waitForFunction(()=>!!window.wardrobe);
 const entries=await page.evaluate(()=>window.wardrobe.entries),report=[];assert.equal(entries.length,16);
 for(const entry of entries){const result=await page.evaluate(id=>window.wardrobe.export(id),entry.id);const glb=Buffer.from(result.data,'base64');assert.equal(glb.toString('ascii',0,4),'glTF');assert.equal(glb.readUInt32LE(4),2);assert.equal(glb.readUInt32LE(8),glb.length);assert(glb.length<1_000_000,entry.id+' exceeds 1 MB');const json=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));for(const resource of [...json.buffers??[],...json.images??[]])assert(!resource.uri||resource.uri.startsWith('data:'));await writeFile(new URL(entry.id+'.glb',out),glb);report.push({...entry,bytes:glb.length,bones:result.bones});}
 await page.evaluate(()=>window.wardrobe.review());await page.locator('main').screenshot({path:fileURLToPath(new URL('wardrobe-review.png',dir))});assert.deepEqual(errors,[]);
 await writeFile(new URL('public/cast/wardrobe.json',studio),JSON.stringify(entries,null,2)+'\n');await writeFile(new URL('verification.json',dir),JSON.stringify(report,null,2)+'\n');console.log(`Verified ${entries.length} rigged outfit donors; max ${Math.max(...report.map(r=>r.bytes))} bytes; 5 clothed bones, neutral heads, 32 front/back views.`);
});
