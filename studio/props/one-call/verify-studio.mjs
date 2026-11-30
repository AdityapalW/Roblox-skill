// Uses the repository's existing playwright-core (CLI package is not installed/cached).
// Isolated Chromium context: no access to Claude's browser storage/session.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {renderBatch,validateProject} from './build-support.mjs';
const dir=new URL('./',import.meta.url);
await renderBatch('Studio set and two outfit integration',async browser=>{
 const context=await browser.newContext({viewport:{width:1600,height:1000}}),page=await context.newPage();const errors=[],badResponses=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))badResponses.push([r.status(),r.url()]);});
 await page.goto('http://localhost:5210');await page.waitForFunction(()=>!!window.blockfilm);await writeFile(new URL('studio-initial-ax.txt',dir),await page.locator('body').ariaSnapshot());
 await page.locator('[data-act="asset-tab"][data-name="Sets"]').click();await page.locator('[data-act="place-set"][data-id="corner-store"]').click();
 await page.waitForFunction(()=>window.blockfilm.project().entities.some(e=>e.name==='Corner Store'));await page.evaluate(()=>window.blockfilm.ready());
 await page.locator('[data-act="asset-tab"][data-name="Characters"]').click();
 async function actor(id,outfit,position){
 await page.locator(`[data-act="place-cast"][data-id="${id}"]`).click();
 await page.waitForFunction(id=>window.blockfilm.project().entities.some(e=>e.asset==='cast-'+id),id);await page.evaluate(()=>window.blockfilm.ready());
 await page.locator('[data-field="entity.outfit"]').selectOption('outfit-'+outfit);await page.evaluate(()=>window.blockfilm.ready());
 for(let i=0;i<3;i++){const input=page.locator(`[data-field="entity.p.${i}"]`);await input.fill(String(position[i]));await input.press('Enter');}
 return (await page.evaluate(()=>window.blockfilm.project())).entities.find(e=>e.asset==='cast-'+id).id;
 }
 const liam=await actor('liam','pyjamas-blue-stars-men',[-.9,0,.65]);const jessica=await actor('jessica','old-woman-floral',[1.0,0,.65]);
 await page.evaluate(()=>window.blockfilm.ready());
 await page.locator('#camera-choice').click();const camera=(await page.evaluate(()=>window.blockfilm.project())).entities.find(e=>e.kind==='camera'&&e.name==='Counter & roller');
 await page.locator(`[data-act="choose-view"][data-id="${camera.id}"]`).click();await page.evaluate(()=>window.blockfilm.ready());
 await page.screenshot({path:fileURLToPath(new URL('studio-integration.png',dir))});
 const project=await page.evaluate(()=>window.blockfilm.project());await validateProject(project);
 assert(project.entities.some(e=>e.id===liam&&e.outfit==='outfit-pyjamas-blue-stars-men'));assert(project.entities.some(e=>e.id===jessica&&e.outfit==='outfit-old-woman-floral'));
 const toast=await page.locator('#toast').textContent();assert(!await page.locator('#toast').evaluate(e=>e.classList.contains('error')),'Studio error: '+toast);
 assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);
 await writeFile(new URL('studio-integration.blockfilm',dir),JSON.stringify(project));await writeFile(new URL('studio-integration.json',dir),JSON.stringify({server:'http://localhost:5210',isolatedContext:true,set:'corner-store',outfits:['pyjamas-blue-stars-men','old-woman-floral'],world:await page.evaluate(ids=>ids.map(id=>({id,p:window.blockfilm.world(id)})),[liam,jessica]),errors,badResponses},null,2)+'\n');
 console.log('Studio UI: placed Corner Store, Liam in blue star pyjamas and Jessica in floral dress; model readiness, project validate, no page/request errors passed.');
 await context.close();
});
