import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import menURL from '../../../Assets/Cast/roblox_rmen_base.glb';
import womenURL from '../../../Assets/Cast/roblox_women_base.glb';
import {group,box,ball,mat,polygon} from '../../props/one-call/kit.js';
const loader=new GLTFLoader();
const bases={men:(await loader.loadAsync(menURL)).scene,women:(await loader.loadAsync(womenURL)).scene};
const skin=mat('#d8a47f');
const definitions=[
 ['pyjamas-blue-stars','Blue Star Pyjamas','#5a88ba','#5a88ba','both','stars'],
 ['pyjamas-striped-green','Green Stripe Pyjamas','#6b9988','#6b9988','both','stripes'],
 ['pyjamas-pink-hearts','Pink Heart Pyjamas','#c984a0','#c984a0','women','hearts'],
 ['prison-jumpsuit-orange','Orange Prison Jumpsuit','#ed8d42','#ed8d42','both','jumpsuit'],
 ['white-suit','White Suit','#f3ecd9','#e6ddc5','men','suit'],
 ['old-man-cardigan','Brown Cardigan and Slacks','#8b654c','#5b5c5c','men','cardigan'],
 ['old-woman-floral','Floral Dress and Lilac Cardigan','#a092b8','#577e7c','women','floral'],
 ['bus-driver-uniform','Bus Driver Uniform','#7395af','#314b61','both','driver'],
 ['barber-smock','Barber Smock','#d9dfd6','#3c6266','both','smock'],
 ['yellow-raincoat','Yellow Raincoat','#e9be43','#3a5d71','both','raincoat'],
];
export const outfits=[];
function star(p,x,y,z,size=.115){const points=[];for(let i=0;i<10;i++){const a=i*Math.PI/5+Math.PI/2,r=i%2?.42:1;points.push([Math.cos(a)*r*size,Math.sin(a)*r*size]);}const o=polygon(p,'',points,'#e8d89a');o.position.set(x,y,z);}
function heart(p,x,y,z){ball(p,'#f3cbd6',.10,.10,.018,x-.033,y+.022,z);ball(p,'#f3cbd6',.10,.10,.018,x+.033,y+.022,z);box(p,'#f3cbd6',.094,.094,.017,x,y-.013,z).rotation.z=Math.PI/4;}
function flower(p,x,y,z){for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ball(p,'#e7c1c5',.068,.082,.018,x+Math.sin(a)*.046,y+Math.cos(a)*.046,z);}ball(p,'#e8d58d',.038,.038,.022,x,y,z+.01);}
for(const [id,label,top,pants,rigs,style] of definitions)for(const rig of rigs==='both'?['men','women']:[rigs]){
 const root=group(null,rigs==='both'?`${id}-${rig}`:id);root.name=root.name.toLowerCase();const base=clone(bases[rig]);base.scale.setScalar(rig==='women'?.23:2.2);if(rig==='men')base.position.y=1.376;root.add(base);root.updateMatrixWorld(true);
 const topMat=mat(top),pantsMat=mat(pants),shoeMat=mat(['stars','stripes','hearts'].includes(style)?'#ced7cf':'#34414a');
 base.traverse(part=>{
 if(!part.isSkinnedMesh)return;
 if(rig==='women'){part.material=['Object_24','Object_25'].includes(part.name)?(style==='floral'?skin:pantsMat):part.name==='Object_26'?topMat:skin;return;}
 if(part.name==='Object_18'){part.material=skin;return;}
 const indices=part.geometry.getAttribute('skinIndex'),colors=new Float32Array(indices.count*3);part.geometry=part.geometry.clone();
 for(let i=0;i<indices.count;i++){const name=part.skeleton.bones[indices.getX(i)].name;const color=name.includes('Leg')?pantsMat.color:name.includes('Arm')?skin.color:topMat.color;color.toArray(colors,i*3);}
 part.geometry.setAttribute('color',new T.BufferAttribute(colors,3));part.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.89});
 });
 const z=rig==='women'?.019:0;
 function attach(bone,part){root.updateMatrixWorld(true);const b=base.getObjectByName(bone);if(!b?.isBone)throw Error('Missing '+bone);b.attach(part);}
 const chest=group(root,'outfit.torso',0,2.076,z);box(chest,top,1.419,1.405,.716);
 const contrast=['cardigan','floral'].includes(style)?'#e6d8bf':['suit','driver'].includes(style)?'#f5f0df':new T.Color(top).multiplyScalar(.77).getStyle();
 box(chest,contrast,.055,1.25,.018,0,0,.368);
 if(['cardigan','floral','suit'].includes(style)){
 box(chest,style==='floral'?pants:'#eadfc7',style==='floral'?.60:.37,1.31,.028,0,.01,.372);for(const s of [-1,1]){box(chest,contrast,.08,1.24,.03,s*.23,.015,.388);box(chest,top,.32,.26,.04,s*.46,-.35,.39);}
 }
 if(style==='suit'){for(const s of [-1,1])box(chest,'#fff4df',.18,.64,.035,s*.22,.36,.41).rotation.z=s*.25;box(chest,'#3b777c',.11,.68,.022,0,.22,.414);}
 if(style==='driver'){for(const x of [-.44,.44]){box(chest,'#344f64',.33,.12,.03,x,.31,.378);box(chest,'#9eb4c2',.32,.25,.02,x,.17,.377);}box(chest,'#354d60',.10,.65,.03,0,.23,.40);}
 if(style==='jumpsuit'){box(chest,'#c66d32',.30,.30,.025,-.42,.27,.376);box(chest,'#e5d6bb',.24,.08,.02,-.42,.32,.395);}
 if(style==='smock'){box(chest,'#eef0df',1.13,1.14,.04,0,-.13,.39);box(chest,'#648e8d',.64,.29,.025,0,-.30,.418);for(const x of [-.27,.27])box(chest,'#588386',.055,1.18,.025,x,.08,.428);}
 if(style==='raincoat'){for(const x of [-.43,.43])box(chest,'#c6972e',.36,.22,.036,x,-.29,.378);for(const y of [-.35,.03,.40])box(chest,'#4c615c',.25,.045,.03,0,y,.404);}
 if(['stars','hearts','floral'].includes(style))for(let i=0;i<8;i++){const x=-.50+(i%3)*.48,y=.49-Math.floor(i/3)*.42;if(style==='stars')star(chest,x,y,.371,.10);else if(style==='hearts')heart(chest,x,y,.378);else if(Math.abs(x)<.25)flower(chest,x,y,.415);}
 if(style==='stripes')for(let i=0;i<8;i++)box(chest,'#b7d0b7',1.42,.035,.725,0,.57-i*.16,0);
 if(['stars','stripes','hearts','cardigan','floral'].includes(style))for(const y of [-.44,-.1,.23,.52])ball(chest,'#e2dac5',.038,.038,.018,0,y,.403);
 if(style==='floral'){const skirtGeo=new T.BoxGeometry(1,.76,.82);const pos=skirtGeo.getAttribute('position');for(let n=0;n<pos.count;n++)pos.setX(n,pos.getX(n)*(pos.getY(n)>0?1.43:1.78));skirtGeo.computeVertexNormals();const skirt=new T.Mesh(skirtGeo,pantsMat);skirt.position.set(0,-1.06,.02);chest.add(skirt);for(let j=0;j<8;j++)flower(chest,-.65+(j%4)*.43,-.83-Math.floor(j/4)*.39,.444);}
 for(const [i,side] of [-1,1].entries()){
 const sleeve=group(root,'outfit.sleeve.'+(side<0?'right':'left'),side*1.035,2.753,z);box(sleeve,top,.726,1.167,.722,0,-.57,0);box(sleeve,contrast,.728,.08,.727,0,-1.10,0);
 if(style==='driver')box(sleeve,'#314b61',.60,.06,.60,0,.02,0);
 if(style==='stripes')for(let j=0;j<7;j++)box(sleeve,'#b7d0b7',.733,.035,.730,0,-.08-j*.15,0);
 attach((rig==='men'?['Right_Arm_03','Left_Arm_02']:['RightArm_2_03','LeftArm_02'])[i],sleeve);
 const leg=group(root,'outfit.leg.'+(side<0?'right':'left'),side*.347,1.38,z);if(style!=='floral')box(leg,pants,.692,1.224,.717,0,-.581,0);
 
 if(style==='raincoat')box(leg,top,.715,.38,.74,0,-.12,0);
 if(style==='stripes')for(let j=0;j<7;j++)box(leg,'#b7d0b7',.696,.035,.721,0,-.08-j*.16,0);
 if(style==='stars')for(const y of [-.23,-.63,-.95])star(leg,side*.08,y,.368,.085);
 if(style==='hearts')for(const y of [-.23,-.63,-.95])heart(leg,0,y,.371);
 box(leg,shoeMat,.679,.185,.858,0,-1.272,.101);box(leg,'#a0aaa4',.693,.062,.879,0,-1.347,.101);
 attach((rig==='men'?['Right_Leg_05','Left_Leg_04']:['RightLeg_05','LeftLeg_04'])[i],leg);
 }
 attach(rig==='men'?'Torso_00':'Torso_01',chest);root.updateMatrixWorld(true);
 outfits.push({id:root.name,label:label+(rigs==='both'?` (${rig})`:''),rig,file:'outfits/'+root.name+'.glb',tags:[style,'outfit-only'],root});
}
