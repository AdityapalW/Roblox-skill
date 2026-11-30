import {whiteMasks} from './white-masks.mjs';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const out=fileURLToPath(new URL('.',import.meta.url));
const cast = {pip:'Liam',dot:'Grandma Dot',rex:'Rex',responders:'Police officer',firefighter:'Firefighter',jessica:'Jessica'};
const requested=process.argv.slice(2);
for(const name of requested) if(!Object.hasOwn(cast,name)) throw new Error('Unknown cast preview: '+name);
for (const [character,name] of Object.entries(cast)) {
if(requested.length && !requested.includes(character)) continue;
const dir=resolve(out,'..',character==='firefighter'?'responders':character);
const {build}=createRequire(resolve(out,'../../package.json'))('esbuild');
let code=await readFile(resolve(dir,'preview.ts'),'utf8');
const originalFace=character==='jessica'
  ? /\/\/ Preset 22,[\s\S]*?decal\(head,'22-unimpressed',[^\n]*\);/
  : /decal\(head,\s*'(?:flat-preview-face|gentle-preview-face|confident-preview-face|temporary-face)',[\s\S]*?\n\}\)\);/;
if(character==='jessica') code=code.replace("import expressionGallery from '../expression/index.html?raw';\n",'');
if (!originalFace.test(code)) throw new Error('Missing face decal in '+character);
code=code.replace(originalFace, "const faceCanvas = draw(240, 240, () => {});\ndecal(head, 'flat-preview-face', [0,-.035,.416], [.75,.75], faceCanvas);");
code=code.slice(0,code.indexOf('const views:'))+`
const canvas = document.querySelector('canvas')!;
const camera = new T.OrthographicCamera(-1.02,1.02,1.02,-1.02,.1,30);
camera.position.set(0,3.07,8);
camera.lookAt(0,2.98,0);
const renderer = new T.WebGLRenderer({canvas, antialias:true});
renderer.setSize(620,620,false);
renderer.toneMapping = T.ACESFilmicToneMapping;
const face = head.getObjectByName('flat-preview-face') as T.Mesh;
const map = (face.material as T.MeshBasicMaterial).map!;
const ctx = faceCanvas.getContext('2d')!;
const select = document.querySelector('select')!;
const whiteFill = document.querySelector<HTMLInputElement>('#white-fill')!;
const autoBlink = document.querySelector<HTMLInputElement>('#auto-blink')!;
const blinkButton = document.querySelector<HTMLButtonElement>('#blink-now')!;
const openFace = draw(240,240,()=>{});
const openCtx = openFace.getContext('2d')!;
const closedPresets = new Set([2,13,18,23,24,33,34]);
const blinkPeriod = 3.2;
const blinkDuration = .11;
const phase = ${Object.keys(cast).indexOf(character) * .53};
let manualUntil = 0;
let wasBlinking = false;
function renderFace(blinking: boolean) {
  ctx.clearRect(0,0,240,240);
  ctx.drawImage(openFace,0,0);
  if(blinking){
    const top=70, height=72, eyelid=104;
    ctx.clearRect(18,top,204,height);
    ctx.strokeStyle='#161616';
    ctx.lineWidth=4;
    ctx.lineCap='round';
    for(const x of [42,128]){
      ctx.beginPath();
      ctx.moveTo(x,eyelid);
      ctx.quadraticCurveTo(x+29,eyelid+13,x+59,eyelid-1);
      ctx.stroke();
    }
  }
  map.needsUpdate=true;
  renderer.render(scene,camera);
  canvas.dataset.blinking=String(blinking);
}
function tick(now: number) {
  const seconds=now/1000;
  const blinking=!closedPresets.has(Number(select.value)+1) &&
    (seconds<manualUntil || (autoBlink.checked && (seconds+phase)%blinkPeriod<blinkDuration));
  if(blinking!==wasBlinking){
    renderFace(blinking);
    wasBlinking=blinking;
  }
  requestAnimationFrame(tick);
}
blinkButton.addEventListener('click',()=>{
  manualUntil=performance.now()/1000+blinkDuration;
});
async function show() {
  const n=Number(select.value);
  const img=new Image();
  if(n<25) img.src=document.body.dataset.reference!;
  else img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent((whiteFill.checked ? whiteAdditions : additions)[n-25]);
  await img.decode();
  if(n!==Number(select.value)) return;
  ctx.clearRect(0,0,240,240);
  ctx.save();
  ctx.beginPath();
  ctx.arc(120,120,n>=5 && n<25 ? 106 : 113,0,Math.PI*2);
  ctx.clip();
  if(n<25){
    const x=[270,483,698,920,1142][n%5], y=[258,472,678,885,1090][Math.floor(n/5)];
    ctx.drawImage(img,x-86,y-86,172,172,0,0,240,240);
  }else ctx.drawImage(img,0,0,240,240);
  ctx.restore();
  const pixels=ctx.getImageData(0,0,240,240);
  const data=pixels.data;
  const size=240;
  const visited=new Uint8Array(size*size);
  const keepWhite=new Uint8Array(size*size);
  const isPaper=(p:number)=>!data[p*4+3] || Math.min(data[p*4],data[p*4+1],data[p*4+2])>150;
  if(whiteFill.checked){
    for(let start=0;start<visited.length;start++){
      if(visited[start]||!isPaper(start)) continue;
      const queue=[start];
      visited[start]=1;
      let left=size,right=0,top=size,bottom=0,outside=false;
      for(let k=0;k<queue.length;k++){
        const p=queue[k],x=p%size,y=Math.floor(p/size);
        left=Math.min(left,x); right=Math.max(right,x);
        top=Math.min(top,y); bottom=Math.max(bottom,y);
        outside ||= !data[p*4+3];
        for(const q of [x>0?p-1:-1,x<size-1?p+1:-1,y>0?p-size:-1,y<size-1?p+size:-1]){
          if(q<0||visited[q]||!isPaper(q))continue;
          visited[q]=1;
          queue.push(q);
        }
      }
      const width=right-left+1,height=bottom-top+1;
      const eye=top>=48 && bottom<=154 && width>=17 && width<=105 && height>=7;
      const teeth=top>=140 && bottom<=211 && width>=9 && height>=4 && width>=height*1.35 && height<=27;
      if(!outside&&((eye&&!whiteMasks[n+1])||teeth)) for(const p of queue) keepWhite[p]=1;
    }
  }
  for(let p=0;p<visited.length;p++){
    const i=p*4;
    const ink=1-Math.min(data[i],data[i+1],data[i+2])/255;
    if(keepWhite[p] || (n>=25 && whiteFill.checked && ink<.12 && data[i+3])) data.fill(255,i,i+4);
    else{
      data[i+3]*=ink;
      data.fill(22,i,i+3);
    }
  }
  ctx.putImageData(pixels,0,0);
  const handPainted: Record<number,string[]> = {
    0:['M198 244Q211 213 231 219Q250 221 255 244Q260 266 231 267Q205 268 198 244Z','M279 241Q284 214 305 213Q326 212 336 237Q347 266 310 264Q282 264 279 253Z'],
    1:['M426 279Q457 294 538 274Q531 293 496 300Q454 304 434 289Z'],
    3:['M848 240Q850 222 872 218Q892 214 905 233L910 242Q881 251 853 251Q847 251 848 240Z','M924 232Q940 211 959 216Q975 219 986 240Q957 245 928 240Z'],
    5:['M200 459Q199 435 227 433Q251 434 267 469Q241 475 214 474Q198 474 200 459Z','M287 466Q298 433 319 430Q340 426 348 453Q356 478 333 477Z']
  };
  const masks=whiteMasks[n+1] ?? handPainted[n];
  if(whiteFill.checked && masks){
    ctx.save();
    ctx.globalCompositeOperation='destination-over';
    ctx.fillStyle='#fff';
    const x=[270,483,698,920,1142][n%5],y=[258,472,678,885,1090][Math.floor(n/5)];
    ctx.scale(240/172,240/172);
    ctx.translate(86-x,86-y);
    for(const shape of masks) ctx.fill(new Path2D(shape),'evenodd');
    ctx.restore();
  }
  // Only presets with cheek marks in the reference receive a tint.
  const blushCenters: Record<number, [number,number,number,number]> = {
    6:[216,486,306,487], 7:[445,486,511,481], 8:[641,496,738,495],
    9:[875,492,965,492], 10:[1091,499,1185,500], 15:[1109,689,1187,682],
    17:[452,863,505,858], 18:[651,873,740,862], 20:[1096,903,1177,895],
  };
  const cheeks=blushCenters[n+1];
  if(cheeks){
    const x=[270,483,698,920,1142][n%5],y=[258,472,678,885,1090][Math.floor(n/5)];
    const pink=skin.color.clone().lerp(new T.Color('#ec5383'),.59).getStyle();
    ctx.save();
    ctx.globalCompositeOperation='destination-over';
    ctx.scale(240/172,240/172);
    ctx.translate(86-x,86-y);
    for(let i=0;i<cheeks.length;i+=2){
      ctx.save();
      ctx.translate(cheeks[i],cheeks[i+1]);
      ctx.scale(1,.52);
      const tint=ctx.createRadialGradient(0,0,0,0,0,24);
      tint.addColorStop(0,pink.replace('rgb(','rgba(').replace(')',', .66)'));
      tint.addColorStop(1,pink.replace('rgb(','rgba(').replace(')',', 0)'));
      ctx.fillStyle=tint;
      ctx.fillRect(-24,-24,48,48);
      ctx.restore();
    }
    ctx.restore();
  }
  openCtx.clearRect(0,0,240,240);
  openCtx.drawImage(faceCanvas,0,0);
  wasBlinking=false;
  renderFace(false);
  canvas.dataset.ready=String(n+1);
}
select.addEventListener('change',show);
whiteFill.addEventListener('change',show);
await show();
requestAnimationFrame(tick);
`;
const gallery=await readFile(resolve(out,'index.html'),'utf8');
const reference=gallery.match(/data:image\/png;base64,[^"]+/)[0];
const labels=[...gallery.matchAll(/<h2>(.*?)<\/h2>/g)].map(m=>m[1]);
const additions=[...gallery.matchAll(/<article class="card">(<svg.*?<\/svg>)/g)].slice(25).map(m=>m[1].replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ').replace(/<circle cx="100" cy="100" r="77"\/>/,''));
if(labels.length!==34||additions.length!==9) throw Error('Missing faces');
const whiteAdditions=additions.map((svg,index)=>{
  let eye=0;
  return svg.replace(/<path d="([^"]+)"\/>/g,(tag,path)=>(++eye<=2 || (index===7 && path.startsWith('M65 139'))) && path.endsWith('Z') ? tag.replace('/>',' fill="#fff"/>') : tag);
});
code='const whiteAdditions='+JSON.stringify(whiteAdditions)+';\nconst whiteMasks='+JSON.stringify(whiteMasks)+';\nconst additions='+JSON.stringify(additions)+';\n'+code;
const result=await build({stdin:{contents:code,resolveDir:dir,loader:'ts'},bundle:true,format:'esm',write:false,loader:{'.glb':'dataurl'},plugins:[{name:'model',setup(b){b.onResolve({filter:/\.glb\?url$/},a=>({path:resolve(a.resolveDir,a.path.slice(0,-4))}));}}]});
await writeFile(resolve(out,character+'.html'),`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${name} expressions</title><style>body{margin:24px auto;max-width:620px;padding:0 16px;background:#ece9e1;color:#222;font:16px system-ui}canvas{display:block;width:100%;height:auto;margin-top:14px;border-radius:12px;background:#cdd3d3}select{font:inherit;padding:8px;margin-left:8px}</style><body data-character="${character}" data-reference="${reference}"><nav>${Object.entries(cast).map(([id,label])=>'<a style="margin-right:12px" href="'+id+'.html">'+label+'</a>').join('')}</nav><h1>${name} expressions</h1><label>Expression <select>${labels.map((l,i)=>(i===0?'<optgroup label="Default expressions">':i===25?'</optgroup><optgroup label="Fallback only when necessary">':'')+'<option value="'+i+'">'+l+'</option>').join('')}</optgroup></select></label> <label><input id="white-fill" type="checkbox" checked> White eyes and teeth</label><p><label><input id="auto-blink" type="checkbox" checked> Auto blink</label> <button id="blink-now" type="button">Blink now</button></p><canvas width="620" height="620" aria-label="${name} wearing the selected expression"></canvas><p>Reference drawings 01–25 by @nyazuline. Use expressions 26–34 only when 01–25 cannot convey the story beat.</p><script type="module">${result.outputFiles[0].text.replaceAll('</script','<\\/script')}</script>`);
}
