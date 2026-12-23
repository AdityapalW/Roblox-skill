import fs from 'node:fs';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
const {chromium}=await import(os.homedir()+'/Documents/Youtube-Roblox-Skill/studio/node_modules/playwright-core/index.mjs');
const {build}=await import('esbuild');
const kit=await build({entryPoints:['assets/src/sets/sakura/cast-check.js'],bundle:true,write:false,format:'esm',external:['three','three/addons/*']});
const lane=process.argv.includes('--lane');
const dir=lane?'assets/sets/sakura-lane':'assets/sets/sakura-noodles'+(process.argv.includes('--closing')?'-closing':'');
const home=process.argv.includes('--home'),surface=process.argv.includes('--surfaces');
const palette=process.argv.includes('--palette');
const art=palette||surface||process.argv.includes('--art');
const lock='/tmp/roblox-render.lock';
if(!art){
 const {temp}=JSON.parse(execFileSync('macmon',['pipe','-s','1','-i','500'],{encoding:'utf8'}).trim().split('\n').pop());
 console.log(temp);
 if(Math.max(temp.cpu_temp_avg,temp.gpu_temp_avg)>=80)throw Error('Wait for cooling');
 fs.mkdirSync(lock);
}
let browser;
try{
browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking','--use-angle=metal']});
const page=await browser.newPage();
page.on('console',msg=>{if(msg.type()==='log'||msg.type()==='error')console.log(msg.text().slice(0,200))});
await page.route('**/*',route=>{
 const path=new URL(route.request().url()).pathname;
 if(path==='/')return route.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"/build/three.module.js","three/addons/":"/examples/jsm/"}}</script>'});
 if(path==='/cast-check.js')return route.fulfill({body:kit.outputFiles[0].text,contentType:'text/javascript'});
 if(/^\/cast\/[a-z]+\.glb$/.test(path))return route.fulfill({path:os.homedir()+'/Documents/Youtube-Roblox-Skill/studio/public'+path});
 if(/^\/faces\/classic\/[a-z_]+\.png$/.test(path))return route.fulfill({path:'public'+path});
 if(['/sakura-noodles-closing.glb','/sakura-lane.glb','/sakura-noodles.glb','/sakura-home.glb'].includes(path))return route.fulfill({path:dir+path});
 if(path==='/shop.glb')return route.fulfill({path:dir+'/'+dir.split('/').pop()+'.glb'});
 if(/^\/(build|examples)\//.test(path))return route.fulfill({path:'node_modules/three'+path});
 return route.abort();
});
await page.goto('http://localhost/');
if(palette){
 const files=await page.evaluate((await import('./palette.mjs')).palette);
 for(const [name,data] of Object.entries(files))fs.writeFileSync('assets/art/s8-'+name+'.png',Buffer.from(data,'base64'));
}else if(surface){
 const files=await page.evaluate((await import('./surfaces.mjs')).surfaces);
 for(const [name,data] of Object.entries(files))fs.writeFileSync('assets/art/home-'+name+'.png',Buffer.from(data,'base64'));
}else if(art){
 const files=await page.evaluate(()=>{
 const out={};
 function panel(id,w,h,bg,paint){
 const c=document.createElement('canvas'); c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,w,h);
 const text=(s,x,y,size,col)=>{g.fillStyle=col;g.font='900 '+size+'px "Hiragino Mincho ProN",serif';g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y)};
 const flower=(x,y,r,col)=>{g.save();g.translate(x,y);g.fillStyle=col;for(let i=0;i<5;i++){g.rotate(2*Math.PI/5);g.beginPath();g.ellipse(0,-r*.54,r*.32,r*.48,0,0,7);g.fill()}g.restore()};
 paint(g,text,flower);
 for(let i=0;i<w*h/28;i++){g.fillStyle='rgba(67,23,12,.07)';g.fillRect(Math.random()*w,Math.random()*h,4,2)}
 out[id]=c.toDataURL().split(',')[1];
 }
 const ivory='#fff1ca',red='#bc3929',ink='#30212a';
 panel('sign',1536,320,'#34212a',(g,t,f)=>{g.strokeStyle='#dfa465';g.lineWidth=6;g.strokeRect(14,14,1508,292);for(const x of [180,1356])f(x,160,94,'#f6a598');t('さ く ら 麺 店',768,127,170,ivory);t('N  O  O  D  L  E  S',768,252,62,'#ffd987')});
 panel('menu',1200,320,'#ffe7b7',(g,t,f)=>{['醤油らーめん','味噌らーめん','塩らーめん','つけ麺','焼き餃子','煮たまご','おにぎり','麦茶'].forEach((s,i)=>{let x=75+150*i;g.fillStyle=red;g.fillRect(x-72,0,5,320);[...s].forEach((a,j)=>t(a,x,28+j*38,36,ink));t(['750','850','750','900','350','100','200','150'][i],x,282,36,red)})});
 panel('crest',384,384,'#193953',(g,t,f)=>{f(192,185,133,ivory);f(192,185,38,red);g.strokeStyle=ivory;g.lineWidth=6;g.beginPath();g.arc(192,185,145,0,7);g.stroke()});
 panel('flag',256,768,red,(g,t,f)=>{f(128,103,68,ivory);[...'らーめん'].forEach((a,i)=>t(a,128,248+135*i,122,ivory))});
 return out;
 });
 for(const [name,data] of Object.entries(files))fs.writeFileSync('assets/art/sakura-'+name+'.png',Buffer.from(data,'base64'));
}else{
const set=JSON.parse(fs.readFileSync(dir+'/set.json'));
const only=process.argv.find(a=>a.startsWith('--views='));
if(only)set.cameras=Object.fromEntries(Object.entries(set.cameras).filter(([k])=>only.slice(8).split(',').includes(k)));
if(home) set.cameras=Object.fromEntries(Object.entries(set.cameras).filter(([k])=>/House|Room|Bedroom|ReceiptBox|Tea/.test(k)));
set.test=process.argv.find(a=>a.startsWith('--test='))?.slice(7);
if(set.test)set.cameras={
 entrance:{EntryCastPortrait:{p:[.31,1.52,12.25],target:[0,2.17,4.96],focal:65}},
 portrait:{Chef:{p:[-.6,1.68,-1.1],target:[-.6,1.57,-3.17],focal:44}},
 home:{RoomCast:{p:[2.95,1.42,-.11],target:[-.27,1.32,-3.05],focal:57}},
 walk:{duskWalkCastPortrait:{p:[22.83,1.28,9.5],target:[18.5,1,9.1],focal:64}},
 sit:{SeatCast:{p:[-.67,1.49,2.38],target:[-3.43,1.14,3.73],focal:49}}
}[set.test];
if(set.test==='home')set.cameras.RoomCast={p:[43.94,1.96,6.45],target:[46.68,1.8,9.03],focal:77};
const files=await page.evaluate(async set=>{
 const T=await import('three'),{GLTFLoader}=await import('/examples/jsm/loaders/GLTFLoader.js');
 const scene=new T.Scene(),kit=await import('/cast-check.js');
 await kit.assemble(scene,set);
 if(set.test)await kit.pose(scene,set);
 const r=new T.WebGLRenderer({antialias:true});r.setSize(1440,960);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
 scene.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});
 const sky=new T.HemisphereLight(0xfff0ee,0xd4a19d,1.45),sun=new T.DirectionalLight(0xffdfb6,2.1);sun.position.set(-7,10,6);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14});sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.018;scene.add(sky,sun);
 for(const l of set.lights){let p=new T.PointLight(l.color,l.power,7);p.position.fromArray(l.p);scene.add(p)}
 const files={};
 for(const [name,{p,target,focal}] of Object.entries(set.cameras)){
 const night=name.startsWith('dusk')||set.dir.endsWith('closing');
 sky.intensity=night?.64:1.45;sky.color.set(night?0x9cb6ff:0xfff0ee);sun.intensity=night?.28:2.1;const skytex=document.createElement('canvas');skytex.width=4;skytex.height=256;
 const ctx=skytex.getContext('2d'),gradient=ctx.createLinearGradient(0,0,0,256);
 gradient.addColorStop(0,night?'#131d43':'#75adda');gradient.addColorStop(.58,night?'#785e87':'#ffe4c9');gradient.addColorStop(1,night?'#c28782':'#ffefe1');ctx.fillStyle=gradient;ctx.fillRect(0,0,4,256);
 scene.background=new T.CanvasTexture(skytex);scene.background.colorSpace=T.SRGBColorSpace;
 if(set.models.length>1){scene.fog=new T.FogExp2(night?0x384164:0xffedee,night?.024:.016);sun.position.set(p[0]-5,14,16);sun.target.position.set(p[0]+2,0,9);scene.add(sun.target)}
 const vertical=name.toLowerCase().includes("portrait");
 r.setSize(vertical?810:1440,vertical?1440:960);
 if(set.test==='portrait')r.setSize(768,548);
 const c=new T.PerspectiveCamera(focal,set.test==='portrait'?768/548:vertical?9/16:1.5,.035,100);c.position.fromArray(p);c.lookAt(...target);r.render(scene,c);files[name]=r.domElement.toDataURL(set.test==='portrait'?'image/png':'image/jpeg',.94).split(',')[1];
 }
 return files;
},set);
if(set.test==='portrait')fs.writeFileSync('assets/art/s8-chef.png',Buffer.from(files.Chef,'base64'));
else for(const [name,data] of Object.entries(files))fs.writeFileSync('episodes/ep8/sakura/production/'+(dir.endsWith('closing')?'closing-':lane?'lane-':'shop-')+name+'.jpg',Buffer.from(data,'base64'));
}
}finally{await browser?.close();if(!art)fs.rmdirSync(lock)}
