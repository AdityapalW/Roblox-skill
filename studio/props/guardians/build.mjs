import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';

const directory=new URL('./',import.meta.url);
const file=name=>new URL(name,directory);
const bundle=await build({entryPoints:[fileURLToPath(file('review.js'))],bundle:true,minify:true,format:'esm',write:false});
const html=await readFile(file('review.html'),'utf8');
const code=bundle.outputFiles[0].text.replaceAll('</script','<\\/script');
await writeFile(file('guardians-review.html'),html.replace('<script type="module" src="./review.js"></script>',()=>`<script type="module">${code}</script>`));

const browser=await chromium.launch({
  executablePath:process.env.GUARDIANS_CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'],
});
try {
  const page=await browser.newPage({viewport:{width:1440,height:960},deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',error=>{errors.push(error.message);console.error(error.message);});
  await page.goto(file('guardians-review.html?export').href);
  await page.waitForFunction(()=>!!window.guardians);
  const assets=await page.evaluate(()=>window.guardians.assets);
  assert.equal(assets.length,30);
  const exports=[];
  for(const asset of assets){
    const item=await page.evaluate(id=>window.guardians.export(id),asset.id);
    const glb=Buffer.from(item.data.split(',')[1],'base64');
    assert.equal(glb.toString('ascii',0,4),'glTF');
    assert.equal(glb.readUInt32LE(4),2);
    assert.equal(glb.readUInt32LE(8),glb.length);
    assert(glb.length<1_000_000,`${asset.id} exceeds the 1 MB limit`);
    const json=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
    const nodes=new Set(json.nodes.map(node=>node.name));
    if(asset.id.endsWith('guardian')||asset.id.startsWith('grey-tabby')){
      for(const name of ['head','body','tail','leg.front.right','leg.front.left','leg.rear.right','leg.rear.left']) assert(nodes.has(name),name);
    }
    if(asset.id==='wooden-desk') assert(nodes.has('drawer'));
    exports.push({...asset,...item,bytes:glb.length});
    await writeFile(file(`${asset.id}.glb`),glb);
  }
  const pngs=await page.evaluate(()=>window.guardians.pngs);
  for(const [id,data] of Object.entries(pngs)) await writeFile(file(`${id}.png`),Buffer.from(data.split(',')[1],'base64'));
  await page.evaluate(entries=>window.guardians.checkExports(entries),exports.map(({id,label,data})=>({id,label,data})));
  assert.equal(await page.locator('#sheet img').count(),assets.length*3);
  assert.deepEqual(errors,[]);
  await page.locator('main').screenshot({path:fileURLToPath(file('guardians-review.png'))});

  const school=JSON.parse(await readFile(new URL('../../public/environments/school/School.blockfilm',import.meta.url),'utf8'));
  const playground=exports.find(asset=>asset.id==='school-playground');
  const id=playground.id;
  school.id='school-guardians-v1';
  school.name='Guardians · School and Playground';
  school.lighting='Roblox Day';
  school.assets[id]={name:playground.label,type:'model',data:playground.data};
  school.entities.push({id,name:playground.label,kind:'model',asset:id,p:[25,-.028,7],r:[0,0,0],s:[1,1,1],modelHeight:playground.height});
  const camera='guardians-playground-camera';
  school.entities.push({id:camera,name:'Guardians Playground',kind:'camera',asset:'Film Camera',p:[33,6.4,20],r:[0,0,0],s:[1,1,1],target:[25,1.4,6.4],focal:17,movement:'Static'});
  school.clips.push({id:'guardians-playground-shot',name:'Guardians Playground',track:'shot',start:school.duration,end:school.duration+5,entity:camera});
  school.duration+=5;
  await writeFile(file('Guardians-school.blockfilm'),JSON.stringify(school));
  await writeFile(file('manifest.json'),JSON.stringify(exports.map(({id,label,height,bytes})=>({id,label,height,bytes,file:`${id}.glb`})),null,2)+'\n');
  console.log(`Verified ${exports.length} reloaded GLBs, ${assets.length*3} views, largest ${Math.max(...exports.map(asset=>asset.bytes))} bytes.`);
} finally {
  await browser.close();
}
