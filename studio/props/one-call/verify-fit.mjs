import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {bundle,renderBatch} from './build-support.mjs';
const dir=new URL('./',import.meta.url),code=await bundle(new URL('verify-fit.js',dir));
await renderBatch('head-attached haircut fit still',async browser=>{const page=await browser.newPage();await page.setContent('<!doctype html><body></body>');await page.addScriptTag({type:'module',content:code});await page.waitForFunction(()=>!!window.fit);const {report,png}=await page.evaluate(()=>window.fit);console.log(JSON.stringify(report));await writeFile(new URL('hair-fit.png',dir),Buffer.from(png.split(',')[1],'base64'));await writeFile(new URL('hair-fit.json',dir),JSON.stringify(report,null,2)+'\n');assert(report.depthClearance>0,'Hair must enclose the R6 head depth');assert(report.widthClearance>0,'Hair must enclose the R6 head width');});
