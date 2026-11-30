import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
export const studio=new URL('../../',import.meta.url);
const collaboration=new URL('../COLLABORATION.md',studio);
export async function artData(){const result={};const dir=new URL('public/art/',studio);for(const f of await readdir(dir).catch(()=>[])){if(!f.endsWith('.png'))continue;result[f]='data:image/png;base64,'+(await readFile(new URL(f,dir))).toString('base64');}return result;}
export async function bundle(entry){return (await build({entryPoints:[fileURLToPath(entry)],bundle:true,format:'esm',write:false,loader:{'.glb':'dataurl'},define:{'globalThis.__ART_DATA__':JSON.stringify(await artData())}})).outputFiles[0].text;}
export async function renderBatch(title,work){
 let temperature;
 try{const raw=execFileSync('macmon',['pipe','-s','1','-i','500'],{encoding:'utf8',timeout:10000});const data=JSON.parse(raw.trim().split('\n').at(-1));const temps=data.temp??data.temperatures;const values=typeof temps==='object'?Object.values(temps).filter(v=>typeof v==='number'):[];if(!values.length)throw Error('No chip temperature in macmon output');temperature=Math.max(...values);}catch(e){if(e.code==='ENOENT')console.log('macmon not installed; chip temperature unavailable before '+title);else throw e;}
 if(temperature>=80)throw Error(`Chip ${temperature} C: do not start ${title}; cool below 80 C first.`);
 const before=await readFile(collaboration,'utf8');const active=before.split('\n').filter(s=>s.startsWith('|')&&/\|\s*Rendering\s*\|/.test(s));if(active.length)throw Error('Another render owns the Mac: '+active.join('\n'));
 const row=`| One Call serial batch: ${title} | Codex (asset build) | own asset outputs only | Rendering | ${new Date().toISOString()} |\n`;
 const marker='| --- | --- | --- | --- | --- |\n';const i=before.indexOf(marker,before.indexOf('## Task ownership'))+marker.length;await writeFile(collaboration,before.slice(0,i)+row+before.slice(i));
 let browser;
 try{browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});return await work(browser);}finally{await browser?.close();const current=await readFile(collaboration,'utf8');await writeFile(collaboration,current.replace(row,''));}
}
export async function mergeIndex(path,entries,key){await readFile(collaboration,'utf8');const existing=JSON.parse(await readFile(path,'utf8').catch(()=>'[]'));for(const item of entries){const i=existing.findIndex(e=>e[key]===item[key]);if(i<0)existing.push(item);else existing[i]={...existing[i],...item};}await mkdir(new URL('./',path),{recursive:true});await writeFile(path,JSON.stringify(existing,null,2)+'\n');}
export async function validateProject(project){const code=(await build({entryPoints:[fileURLToPath(new URL('src/storage.ts',studio))],bundle:true,platform:'node',format:'esm',write:false})).outputFiles[0].text;const {validate}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));validate(project);}
