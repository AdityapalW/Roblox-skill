import {V,S,wp,bone} from './body.js'
const {cos,sin,PI}=Math
const rand=i=>{let n=sin(i*17.134)*12416.8;return n-Math.floor(n)}
// All marks are tied to world points or cue-relative time, including when seeking.
export function drawInk(g,w,h,cam,t,C,A,steps,shot){
 if(shot===52||shot===56&&t>C(56)+.48)return
 if(shot!==1&&shot!==3&&(shot<22||shot>56))return
 const d=A.demon,r=A.rage
 function px(v){const q=v.clone().project(cam);return [(q.x+1)*w*.5,(1-q.y)*h*.5,q.z]}
 const unit=h/900
 function stroke(p,col,size=1,fill=false){
 g.beginPath();g.moveTo(...p[0]);for(let i=1;i<p.length;i++)g.lineTo(...p[i])
 if(fill){g.fillStyle=col;g.fill()}else{g.strokeStyle=col;g.lineWidth=size*unit;g.stroke()}
 }
 function flare(x,y,size,col,intensity){
 if(size<=0)return
 const gradient=g.createRadialGradient(x,y,0,x,y,size)
 gradient.addColorStop(0,col);gradient.addColorStop(1,col.slice(0,7)+'00')
 g.save();g.globalCompositeOperation='lighter';g.globalAlpha*=intensity;g.fillStyle=gradient;g.fillRect(x-size,y-size,2*size,2*size);g.restore()
 }
 function speed(x,y,a,c){
 if(a<=0)return
 g.save();g.globalAlpha*=a
 for(let i=0;i<128;i++){
 const angle=i*2.4+rand(i)*.06+Math.floor(t*12)*.013,dx=cos(angle)*w,dy=sin(angle)*h
 const tip=.19+.37*rand(i+23),thick=unit*(1+rand(i+10)*9)
 stroke([[x+dx*tip,y+dy*tip],[x+dx*.86-dy/h*thick,y+dy*.86+dx/w*thick],[x+dx*.86,y+dy*.86]],i%5? '#140d23cc':c,1,true)
 }
 g.restore()
 }
 g.save()
 const storm=shot===1||shot===3?1:S(C(22),C(23)+1,t)*(1-S(C(56),C(57),t))
 const vignette=g.createRadialGradient(w/2,h*.46,.12*h,w/2,h*.46,.68*h)
 vignette.addColorStop(0,'#170b3400');vignette.addColorStop(1,'#200932ab')
 g.globalAlpha=storm;g.fillStyle=vignette;g.fillRect(0,0,w,h);g.globalAlpha=1
 if(shot===22){
 const f=Math.min(1,Math.max(0,(t-C(22))/(C(23)-C(22)))),[x,y]=px(new V(0,.48+48*(1-f*f),60))
 const radius=h*.019/(1.25-f*.96)
 flare(x,y,radius*3.9,'#ff5712ff',.67)
 for(let i=0;i<54;i++){
 const off=(rand(i)-.5)*radius*1.28,len=h*(.09+.46*rand(i+7))
 const jitter=sin(t*39+i)*.39
 stroke([[x+off,y],[x+off*.73+radius*jitter,y-len],[x+off+radius*.21,y-radius*.45]],i%3?'#ffa1389a':'#fffadfb0',1,true)
 }
 flare(x,y,radius*1.39,'#ffda73ff',1)
 speed(x,y,.26*f,'#ffedd5')
 }
 if([22,23,24,25,26,27,28,30,38,40,48,51].includes(shot)){
 const flash=Math.pow(Math.max(0,sin((t-C(shot))*5.9+.82)),14)
 if(flash>.01)for(let i=0;i<2;i++){
 const x=w*(i?.79:.17),path=Array.from({length:14},(_,j)=>[x+w*(.104*(rand(29*i+j)-.5)+.006*j),j*h*.024])
 g.globalAlpha=.78*flash
 stroke(path,'#8651fb85',12);stroke(path,'#b781ff',4);stroke(path,'#fff5ff',1.7)
 const branch=path.slice(4,10).map(([a,b],k)=>[a-w*k*.029,b-h*k*.011])
 stroke(branch,'#e6d1ff',1.4);flare(x,h*.09,h*.33,'#a25cffed',.84)
 g.globalAlpha=1
 }
 }
 const blasts=[[C(23),[0,.17,60],1.17],[C(35)+.22,[-.59,.17,53.15],.58],[C(51)+.75,[.1,.17,40.45],1.72],[C(56),[-2.59,.17,40.4],.98]]
 for(const [start,p,duration] of blasts){
 const a=(t-start)/duration
 if(a<0||a>1)continue
 const [x,y]=px(new V(...p)),q=1-(1-a)**3,size=h*(.06+.65*q),origin=y-h*.095
 g.globalAlpha=1-S(.08,1,a)
 if(start===C(23)||start===C(56)){
 for(let i=0;i<47;i++){
 const dx=(rand(i)-.5)*size*.71,dy=h*(.12+rand(i+2)**3*.94)*(1-a*.85)
 stroke([[x+dx*.17,y],[x+dx,y-dy],[x+dx*.46+unit*6,y]],i%4?'#fffbe5cb':'#3a1e33ac',1,true)
 }
 }
 for(let i=0;i<105;i++){
 const b=i*2.4,dy=sin(b)*(shot===52?.89:.24),dx=cos(b),l=size*(.81+rand(i)*.28)
 stroke([[x+dx*l,y+dy*l],[x+dx*l*1.42,y+dy*l*1.42-rand(i+6)*h*.098],[x+dx*(l+unit*6),y+dy*l]],i%3?'#fff9ee':'#23162c',1,true)
 }
 g.strokeStyle='#fffef6';g.lineWidth=unit*(2+6*(1-q))
 for(let j=0;j<5;j++){g.beginPath();g.ellipse(x,y,size*(.83+j*.065),size*(shot===52?.82:.23),-.03,t*8+j*1.7,t*8+j*1.7+2.08);g.stroke()}
 flare(x,origin,h*.42,'#ffd2a0ff',1-q)
 g.globalAlpha=1
 }
 for(const hit of [C(33)+.5,C(35)+.065,C(41),C(51)+.75,C(56)]){
 const dt=t-hit
 if(dt<-.55||dt>.38)continue
 const point=hit===C(33)+.5?[-.12,1.65,53.94]:hit===C(41)?[-.33,1.51,40.184]:hit===C(56)?[-2.32,1.82,40.4]:hit===C(51)+.75?[-.12,1.8,40.45]:[-.59,1.83,53.15]
 const [x,y]=px(new V(...point)),a=S(-.55,-.04,dt)*(1-S(.03,.38,dt))
 speed(dt<-.22?w/2:x,dt<-.22?h/2:y,a*.94,'#fff6d9')
 if(dt>=0&&dt<.22){
 flare(x,y,h*.17,'#ffecbcff',.67*(1-dt/.22))
 for(let i=0;i<21;i++){
 const b=i*2.4,z=h*(.06+.26*rand(i))
 stroke([[x,y],[x+cos(b)*z,y+sin(b)*z],[x+cos(b+.12)*z*.28,y+sin(b+.12)*z*.28]],i%4?'#fff7dca6':'#240e199e',1,true)
 }
 }
 }
 g.restore()
}