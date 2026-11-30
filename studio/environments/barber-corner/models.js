import {T,group,box,tube,mat,glow,label} from '../../props/one-call/kit.js';
import {assets} from '../../props/one-call/models.js';
const root=group(null,'Barber Corner');box(root,'#d8d4c4',7,.10,6,0,-.05,0);box(root,'#d5b48e',7,3.5,.15,0,1.75,-3);box(root,'#275e66',7,.84,.025,0,.42,-2.91);
for(let i=0;i<10;i++)box(root,'#bbb5a7',.012,.008,6,-3.3+i*.7,.006,0);
box(root,'#674a3e',3.5,.86,.68,-.6,.43,-2.52);box(root,'#e4d8bf',3.7,.09,.80,-.6,.91,-2.48);for(const x of [-1.65,-.6,.45]){box(root,'#4e3a33',.025,.67,.025,x,.44,-2.16);box(root,'#c5af85',.18,.04,.06,x+.25,.64,-2.13);}
box(root,'#d8c7a7',2.8,1.85,.10,-.6,2.05,-2.88);box(root,mat('#a7c2cb',{metalness:.75,roughness:.13}),2.58,1.63,.02,-.6,2.05,-2.815);label(root,'CUT & COMB',2.0,.24,-.6,3.15,-2.87,'#d5b48e','#315b60');
const chair=assets.find(a=>a.id==='barber-chair').root.clone(true);chair.name='Barber chair';chair.position.set(-.6,0,-.25);root.add(chair);
const clipper=assets.find(a=>a.id==='hair-clippers').root.clone(true);clipper.position.set(.6,.96,-2.5);root.add(clipper);
for(let i=0;i<4;i++){box(root,['#679e9b','#e8d2ab'][i%2],.16,.31,.16,-1.6+i*.28,1.11,-2.60);tube(root,'#293a42',.07,.08,-1.6+i*.28,1.305,-2.60);}
const waiting=group(root,'Waiting chair',2.6,0,-1.3);box(waiting,'#a87556',1.05,.14,.82,0,.62,0);box(waiting,'#a87556',1.05,.90,.12,0,1.10,-.36);for(const x of [-.41,.41])for(const z of [-.3,.3])box(waiting,'#3b4c53',.07,.59,.07,x,.295,z);
for(const x of [-2.15,.95])box(root,glow('#fff6df'),.09,1.6,.08,x,2.05,-2.73);
window.environment={root,lighting:'Daylight',cameras:[['Chair gag two-shot',[3.8,2.5,5.4],[-.5,1.15,-.5],20],['Haircut reveal',[-.6,1.90,3.4],[-.6,1.5,-.2],28],['Barber over shoulder',[-2.9,2.15,1.7],[-.3,1.5,-.8],22]],spots:{chair:[-.6,0,-.25],customerSeat:[-.6,.83,-.25],barber:[.8,0,-.65],waiting:[2.6,.70,-1.3]},lights:[['Mirror bulbs',[-.6,2.8,-2.4],'#ffedd0',40]]};
