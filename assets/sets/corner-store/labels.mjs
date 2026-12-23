// Bake original package artwork locally. The PNG is embedded in each GLB.
import {chromium} from '<roblox-shorts>/node_modules/playwright-core/index.mjs';
import {writeFileSync} from 'node:fs';
const browser=await chromium.launch({args:['--disable-gpu']});
try {
const page=await browser.newPage();
const png=await page.evaluate(()=>{
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=2048;
 const g=canvas.getContext('2d');
 function oval(x,y,w,h,c,a=0){g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fill()}
 function text(s,y,size,c,width=442){
   g.font='italic 1000 '+size+'px Arial';g.textAlign='center';g.fillStyle=c;g.fillText(s,256,y,width);
 }
 const names=['CRISP','ZING','POP!','WAVE','MOKA','BEAN','LATTE','BOLD','SUN','LIME','BERRY','PURE','CHOCO','PUFF','MELT','SNAP'];
 const colors=['#e72914','#11619a','#ee9020','#0e9281','#832d2a','#173958','#be6c30','#342034','#fa7214','#509841','#c02158','#167ec0','#602043','#e09c13','#cb3551','#1b9788'];
 const flavors=['SEA SALT','BBQ','CHEDDAR','HERB','DARK','BLEND','VANILLA','ESPRESSO','ORANGE','SPARKLING','RASPBERRY','SPRING WATER','COCOA','HONEY','STRAWBERRY','MINT'];
 names.forEach((name,i)=>{
   g.save();g.translate(i%4*512,Math.floor(i/4)*512);g.beginPath();g.rect(0,0,512,512);g.clip();
   const c=colors[i],ink='#321c38',milk='#fff4d3',yellow='#ffce36';
   g.fillStyle=c;g.fillRect(0,0,512,512);
   g.save();g.translate(256,292);
   for(let k=0;k<28;k++){g.rotate(Math.PI/14);g.fillStyle='#fff7aa21';g.beginPath();g.moveTo(0,0);g.lineTo(500,0);g.lineTo(500,48);g.fill()}
   g.restore();
   g.fillStyle=ink;g.fillRect(0,436,512,76);g.fillStyle=yellow;g.fillRect(0,430,512,7);
   for(const y of [0,482]){g.fillStyle=yellow;g.fillRect(0,y,512,30);for(let x=0;x<512;x+=9){g.fillStyle='#a341184a';g.fillRect(x,y,4,30)}}
   text('★   CORNER   ★',74,31,milk);
   oval(256,292,174,116,'#ffcf38',-.13);
   if(i<4){
     for(const [x,y,a] of [[186,316,-.55],[315,304,.51],[252,291,.16]]){
       oval(x,y+8,65,82,'#d9711b',a);oval(x,y,65,82,'#fff0a1',a);
       oval(x,y,57,73,'#ffbd32',a);
       for(let k=-3;k<=3;k++)oval(x+k*13,y,4,65-Math.abs(k)*9,'#ffe37a',a*.14);
     }
   }else if(i<8){
     oval(350,314,53,43,milk);oval(350,314,37,30,c);
     g.fillStyle=milk;g.fillRect(145,266,182,75);oval(236,340,91,39,milk);
     oval(236,266,91,32,milk);oval(236,267,79,24,'#59202a');oval(236,267,47,14,'#d59761');
   }else if(i<12){
     oval(250,296,96,98,milk);for(let j=0;j<10;j++){const a=j*.628;oval(250+Math.cos(a)*52,296+Math.sin(a)*52,33,14,c,a)}
     oval(329,231,54,20,'#459846',-.45);
   }else{
     oval(248,306,104,86,'#713526');oval(248,297,104,86,'#f3b464');
     for(let k=0;k<12;k++)oval(248+Math.cos(k*2.4)*Math.sqrt(k)*24,297+Math.sin(k*2.4)*Math.sqrt(k)*19,10,9,ink);
   }
   g.save();g.translate(0,25);g.transform(1,-.08,0,1,0,0);
   g.font='italic 1000 125px Arial';g.lineWidth=17;g.strokeStyle=ink;g.strokeText(name,256,202,422);text(name,199,125,milk,422);g.restore();
   text(flavors[i],472,34,milk);
   const foil=g.createLinearGradient(0,0,512,0);
   for(const [t,v] of [[0,'#210a2777'],[.13,'#ffffff45'],[.26,'#ffffff00'],[.74,'#ffffff00'],[.9,'#ffffff35'],[1,'#20002270']])foil.addColorStop(t,v);
   g.fillStyle=foil;g.fillRect(0,0,512,512);g.restore();
 });
 return canvas.toDataURL();
});
writeFileSync(new URL('labels.png',import.meta.url),Buffer.from(png.split(',')[1],'base64'));
}finally{await browser.close()}
