// Procedural surface maps for the two rooms, generated locally.
export async function surfaces(){
 let seed=821;const R=()=> (seed=seed*16807%2147483647)/2147483647;
 const files={};
 function paint(id,w,h,c,draw){
 const a=document.createElement('canvas');a.width=w;a.height=h;
 const g=a.getContext('2d');g.fillStyle=c;g.fillRect(0,0,w,h);
 draw(g,w,h);
 for(let i=0;i<w*h/11;i++){g.fillStyle=R()>.5?'#ffffff14':'#200f0915';g.fillRect(R()*w,R()*h,2,1)}
 files[id]=a.toDataURL().split(',')[1];
 }
 paint('reed',768,384,'#cbb987',(g,w,h)=>{
 for(let j=0;j<h;j+=3){g.fillStyle=j%6?'#967e536a':'#fffbc965';g.fillRect(0,j,w,1.6)}
 for(let i=0;i<w;i+=16)for(let j=0;j<h;j+=6){g.fillStyle='#5e502f54';g.fillRect(i+j%12/6,j,1.3,3)}
 for(let x of [0,w-15]){g.fillStyle='#38463d';g.fillRect(x,0,15,h);for(let j=0;j<h;j+=7){g.fillStyle='#e6c98d66';g.fillRect(x+6,j,3,3)}}
 });
 for(let [id,c] of [['oak','#895135'],['walnut','#56332b'],['cedar','#ac7347']])paint(id,768,192,c,(g,w,h)=>{
 for(let i=0;i<230;i++){
 let y=R()*h,a=R()*3;g.beginPath();g.strokeStyle=R()>.5?'#ffbf741b':'#210c0c20';g.lineWidth=R()*1.7;
 for(let x=0;x<=w;x+=6)g.lineTo(x,y+a*Math.sin(x*.016+y*.13)+Math.sin(x*.05+y*.02)*.6+R()*.45);
 g.stroke()}
 });
 paint('mist',1536,576,'#ede0bd',(g,w,h)=>{
 for(let i=0;i<4;i++){
 g.beginPath();g.moveTo(0,h);
 for(let x=0;x<w;x+=3)g.lineTo(x,340+i*57+28*Math.sin(x*.013+i)+46*Math.sin(x*.005+i)+R()*5);
 g.lineTo(w,h);g.fillStyle=['#cdbea5','#b5a792','#949187','#68766e'][i];g.fill()}
 g.fillStyle='#b84232';g.beginPath();g.arc(1150,242,48,0,7);g.fill();
 });
 paint('ink',384,896,'#f3e3c1',(g,w,h)=>{
 g.fillStyle='#ba4431';g.beginPath();g.arc(242,184,86,0,7);g.fill();
 function twig(x,y,a,l,n){
 let u=x+l*Math.cos(a),v=y+l*Math.sin(a);
 g.strokeStyle='#383435';g.lineWidth=n*n*.49;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
 if(n>1){twig(u,v,a+R()*.44-.26,l*.81,n-1);twig(u,v,a+R()*1.82-.91,l*.61,n-1)}
 else for(let i=0;i<11;i++){g.fillStyle=R()>.42?'#bb5557bc':'#ed9193be';g.beginPath();g.arc(u+R()*56-28,v+R()*38-19,2+R()*6,0,7);g.fill()}
 }
 twig(0,782,-1.1,176,6);twig(390,644,-2.04,126,5);g.fillStyle='#963e37';g.fillRect(40,785,36,38)
 });
 // Occlusion on the woven floor, matching the fixed furniture.
 const tile=await createImageBitmap(await (await fetch('data:image/png;base64,'+files.reed)).blob());
 for(let i=0;i<2;i++)paint('floor'+i,1536,1920,'#372e22',(g,w,h)=>{
 for(let row=0;row<5;row++)for(let col=0;col<4;col++)g.drawImage(tile,col*384,row*384,383,383);
 g.scale(w/7.2,h/6);g.translate(3.6,6*(i+1));
 function shade(x,z,a,b,opacity){
 g.save();g.translate(x,z);g.scale(a,b);
 let grad=g.createRadialGradient(0,0,.16,0,0,1);
 grad.addColorStop(0,'rgba(31,15,21,'+opacity+')');grad.addColorStop(1,'rgba(31,15,21,0)');
 g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
 }
 for(let k of [-1,1])shade(k*3.62,-3-6*i,.57,6,.46);
 for(let k of [0,-6,-12])shade(0,k,6,.57,.5);
 shade(-.35,-3.11,1.96,1.56,.68);
 for(let j=0;j<4;j++)shade(-.35+Math.sin(j*Math.PI/2)*1.69,-3.11+Math.cos(j*Math.PI/2)*1.36,.86,.81,.56);
 shade(-1.3,-5.57,3.41,1,.62);
 shade(-.83,-9.68,2.21,2.69,.9);shade(-.83,-9.68,1.83,2.49,.76);
 shade(.96,-11.22,.9,.79,.81);shade(3,-9.65,1.33,2.25,.67);shade(2.06,-9.65,.66,.66,.63);shade(-2.75,-6.75,1,.87,.54);
 });
 delete files.reed;
 return files;
}
