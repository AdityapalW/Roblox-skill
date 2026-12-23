export function palette(){
 const files={};let seed=101;
 const r=()=> (seed=seed*16807%2147483647)/2147483647,choose=a=>a[Math.floor(r()*a.length)],tau=Math.PI*2;
 function paint(id,w,h,col,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d');g.fillStyle=col;g.fillRect(0,0,w,h);
  function spot(x,y,a,b,color){
   g.save();g.translate(x,y);g.scale(a,b);
   let f=g.createRadialGradient(0,0,0,0,0,1);f.addColorStop(0,color);f.addColorStop(1,color.slice(0,7)+'00');g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore()
  }
  function grit(n=w*h/6){
   for(let i=0;i<n;i++){g.fillStyle=r()<.5?'#21111b18':'#ffffe521';g.fillRect(w*r(),h*r(),r()*3+.4,r()*2+.3)}
  }
  draw(g,w,h,spot,grit);files[id]=c.toDataURL('image/png').split(',')[1]
 }
 function grain(g,w,h){
  for(let i=0;i<h*1.2;i++){
   let y=h*r(),x0=w*r()-.3*w;g.strokeStyle=choose(['#4218212a','#ffd99135','#a056261f']);g.lineWidth=.3+r()*1.9;g.beginPath();
   for(let j=0;j<56;j++){let x=x0+w*j/88;g.lineTo(x,y+1.4*Math.sin(x*.036+y*.11)+3*Math.sin(x*.012+y*.051)+r()*.53)}
   g.stroke()
  }
 }
 paint('maple',768,512,'#db9354',(g,w,h,s,n)=>{grain(g,w,h);n();for(let y of [0,170,341,511]){g.fillStyle='#70341872';g.fillRect(0,y,w,2)}for(let i=0;i<22;i++)s(r()*w,r()*h,r()*75,3,'#78341e38')});
 paint('floor',1152,1280,'#4a2724',(g,w,h,s,n)=>{
  for(let j=0;j<36;j++)for(let i=-1;i<4;i++){
   let x=j*32,y=i*384+(j%3)*128;
   g.fillStyle=choose(['#a95930','#ac6340','#995535','#b66f48']);g.fillRect(x+1,y+1,31,383);
   g.fillStyle='#e7a765';g.fillRect(x+2,y+1,1,381)
  }
  g.save();g.rotate(Math.PI/2);g.translate(0,-w);grain(g,h,w);g.restore();n(90000);
  for(let y of [1117,841,565])for(let x of [248,904]){
   s(x,y,192,180,'#240f19ce');s(x,y,106,92,'#200e10ad')
  }
  for(let i=0;i<4;i++)s(168+240*i,350,266,109,'#2c132188');
  s(576,0,1100,227,'#260f14ae')
 });
 for(let [name,col] of [['lime','#ecd8b9'],['roof','#475265'],['indigo','#657faa'],['linen','#c9d4df'],['rose','#b86e72'],['bark','#55353a'],['soil','#75804c']]){
  paint(name,512,512,col,(g,w,h,s,n)=>{
   for(let i=0;i<165;i++)s(w*r(),h*r(),5+90*r(),4+60*r(),choose(['#3b172315','#ffe8bc14']));
   if(name==='bark'){g.rotate(Math.PI/2);g.translate(0,-w);grain(g,w,h)}
   if(['rose','indigo','linen'].includes(name)){
    for(let j=0;j<w;j+=4){g.fillStyle='#fffddb1e';g.fillRect(0,j,w,1);g.fillRect(j,0,1,h)}
    for(let j of [12,17,494,500]){g.fillStyle='#ffe6b89a';g.fillRect(0,j,w,1)}
    for(let y=28;y<h;y+=44)for(let x=18;x<w;x+=44){g.strokeStyle='#ffeed137';g.beginPath();g.moveTo(x,y-15);g.lineTo(x+14,y);g.lineTo(x,y+15);g.lineTo(x-14,y);g.closePath();g.stroke()}
   }
   if(name==='lime'){for(let i=0;i<21;i++)s(w*r(),h,60*r(),124*r(),'#67493736')}
   n()
  })
 }
 for(let q=0;q<6;q++)paint('paver'+q,300,232,['#998981','#998d8a','#a79a90','#91817d','#ab9c91','#a19089'][q],(g,w,h,s,n)=>{
  for(let i=0;i<80;i++)s(w*r(),h*r(),r()*74,r()*58,choose(['#ffe7ba24','#392e3924']));
  for(let i=0;i<7;i++){g.strokeStyle='#2d213727';g.strokeRect(i,i,w-2*i,h-2*i)}
  g.fillStyle='#fce9c163';g.fillRect(6,6,w-13,2);
  for(let i=0;i<30;i++)s(r()*w,r()>.5?h:0,r()*24,r()*25,'#39412870');
  if(q%2){g.beginPath();g.moveTo(0,35);for(let x=0;x<88;x+=6)g.lineTo(x,35+x*.42+r()*11);g.strokeStyle='#4e38385e';g.stroke()}
  n(15500)
 });
 for(let v=0;v<3;v++)paint('spray'+v,384,384,'#00000000',(g,w,h)=>{
  const colors=[['#c75477','#f495ac','#ffc1cb'],['#f398ac','#ffc8d7','#ffefeb'],['#e77e9d','#ffb6cb','#ffe3df']][v];
  for(let i=0;i<290;i++){
   const a=r()*tau,d=148*Math.sqrt(r()),x=192+d*Math.cos(a),y=192+d*Math.sin(a)*.84;
   g.save();g.translate(x,y);g.rotate(r()*tau);
   const size=4+r()*11;g.fillStyle=colors[Math.min(2,Math.floor((i/290+r())*1.55))];
   for(let k=0;k<5;k++){g.rotate(tau/5);g.beginPath();g.ellipse(0,-size*.57,size*.45,size*.66,0,0,tau);g.fill()}
   g.fillStyle='#c4456b';g.beginPath();g.arc(0,0,size*.28,0,tau);g.fill();
   g.fillStyle='#ffdf86';g.fillRect(-1,-1,3,3);g.restore()
  }
 });
 paint('ramen',360,540,'#ffe7b9',(g,w,h,s,n)=>{
  g.fillStyle='#ae3923';g.fillRect(9,9,342,522);g.fillStyle='#ffe7b9';g.fillRect(15,15,330,510);
  g.fillStyle='#8e2e1c';g.textAlign='center';g.font='900 58px "Hiragino Mincho ProN"';g.fillText('桜らーめん',180,94);
  function disk(x,y,a,b,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,tau);g.fill()}
  disk(180,286,134,118,'#20445a');disk(180,269,139,113,'#fff4db');disk(180,269,124,102,'#d77e30');
  for(let i=0;i<16;i++){g.strokeStyle='#fbd781';g.lineWidth=5;g.beginPath();g.arc(180,271,30+4*i,i,i+4);g.stroke()}
  disk(120,245,40,35,'#fff1dc');disk(120,245,24,23,'#ffa125');
  for(let i=0;i<20;i++)disk(197+r()*55,237+r()*68,7,6,'#52824c');
  g.fillStyle='#a63724';g.font='bold 46px Georgia';g.fillText('¥ 750',180,480);n()
 });
 return files
}
