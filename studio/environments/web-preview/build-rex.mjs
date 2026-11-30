// Build the current cast review as a reusable preview-only factory without editing cast files.
import {readFile,writeFile} from 'node:fs/promises';
import {build} from 'esbuild';
const source=await readFile(new URL('../../cast/rex/preview.ts',import.meta.url),'utf8');
const start=source.indexOf('const rex = new T.Group();');
const end=source.indexOf('const floor = mesh(scene,');
if(start<0||end<start)throw new Error('Rex review structure changed; inspect extraction.');
const imports=source.slice(0,source.indexOf('const scene = new T.Scene();'));
const body=source.slice(start,end).replace('scene.add(rex);','');
const result=await build({stdin:{contents:imports+'\nexport async function createRex(){\n'+body+'\nreturn rex;\n}',resolveDir:new URL('../../cast/rex/',import.meta.url).pathname,loader:'ts'},bundle:true,format:'esm',write:false,external:['three','three/*'],plugins:[{name:'asset-url',setup(b){b.onResolve({filter:/\.glb\?url$/},a=>({path:new URL(a.path.slice(0,-4),'file://'+a.resolveDir+'/').pathname}));}}],loader:{'.glb':'dataurl'}});
await writeFile(new URL('rex.js',import.meta.url),result.outputFiles[0].text);
