import {dressEpisode7} from './ep7-outfit.js';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const dark='#24252a', cream='#ede8df', steel='#b4bbbc', lime='#e5ec56', brass='#c59a48';
const unitBox=new RoundedBoxGeometry(1,1,1,2,.085);
const unitBall=new T.SphereGeometry(.5,24,14);
const cache=new Map();
function material(color,roughness=.74) {
  const key=color+'|'+roughness;
  if(!cache.has(key)) cache.set(key,new T.MeshStandardMaterial({color,roughness}));
  return cache.get(key);
}
function blend(color, rgb, amount) {
  return '#'+new T.Color(color).lerp(new T.Color(rgb),amount).getHexString();
}
function mesh(p,g,color,x,y,z,w=1,h=1,d=1) {
  const m=new T.Mesh(g,typeof color==='string'?material(color):color);
  m.position.set(x,y,z);
  m.scale.set(w,h,d);
  m.castShadow=true;
  m.receiveShadow=true;
  m.userData.localGeometry=g!==unitBox&&g!==unitBall;
  p.add(m);
  return m;
}
const box=(p,c,x,y,z,w,h,d)=>mesh(p,unitBox,c,x,y,z,w,h,d);
const ball=(p,c,x,y,z,w,h,d)=>mesh(p,unitBall,c,x,y,z,w,h,d);
const tube=(p,c,points,r=.005)=>mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q))),Math.max(8,points.length*2),r,6,false),c,0,0,0);
const line=(p,c,a,b,r)=>tube(p,c,[a,b],r);

function patch(p,c,points,z,depth=.012) {
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  return mesh(p,new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.002,bevelSize:.002,bevelSegments:1}),c,0,0,z);
}
function fastener(p,c,x,y,z,diameter=.027) {
  ball(p,c,x,y,z,diameter,diameter,.013);
}
function stitch(p,c,x,y,z,w,h) {
  const points=[[x-w/2,y+h/2,z],[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z]];
  for(let n=1;n<points.length;n++) line(p,c,points[n-1],points[n],.0025);
}
function pocket(p,c,x,y,z,w=.16,h=.125,flap=true) {
  const side=blend(c,dark,.28);
  box(p,side,x,y,z,w+.012,h+.014,.018);
  box(p,c,x,y,z+.012,w,h,.018);
  stitch(p,blend(c,cream,.20),x,y,z+.023,w-.018,h-.018);
  if(flap) {
    box(p,c,x,y+h*.48,z+.021,w+.012,.042,.017);
    fastener(p,side,x,y+h*.42,z+.031,.013);
  }
}
function band(p,c,y,w,d,h=.046) {
  box(p,c,0,y,0,w,h,d);
}
function zipper(p,c,y1,y2,z,x=0) {
  box(p,blend(c,dark,.35),x,(y1+y2)/2,z,.024,y2-y1,.018);
  for(let y=y1+.012;y<y2;y+=.018) box(p,steel,x,y,z+.011,.013,.004,.004);
  box(p,steel,x,y2-.025,z+.020,.020,.044,.014);
}

const fabricCache=new Map();
function fabric(c,pattern) {
  const key=c+pattern;
  if(fabricCache.has(key))return fabricCache.get(key);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const g=canvas.getContext('2d');
  g.fillStyle=c;g.fillRect(0,0,256,256);
  for(let i=0;i<3600;i++){
    const x=(i*137)%256,y=(i*47+Math.floor(i/17)*11)%256;
    g.fillStyle=i%2?'#ffffff13':'#1616261f';
    g.fillRect(x,y,1+(i%3),pattern==='knit'?6:2);
  }
  if(pattern==='plaid') {
    for(const u of [25,89,153,217]){
      g.fillStyle='#281d2777';g.fillRect(u,0,22,256);g.fillRect(0,u,256,22);
      g.fillStyle='#f7bc8355';g.fillRect(u+26,0,3,256);g.fillRect(0,u+26,256,3);
    }
  }
  if(pattern==='houndstooth'){
    for(let y=0;y<256;y+=16) for(let x=0;x<256;x+=16){
      g.fillStyle='#f3eee4';g.fillRect(x,y,8,8);g.fillRect(x+8,y+8,8,8);
      for(let i=0;i<4;i++)g.fillRect(x+8+i,y+2*i,3,2);
    }
  }
  if(pattern==='denim'){
    g.fillStyle='#ffffff15';
    for(let i=0;i<256;i+=4)g.fillRect(i,0,1,256);
    for(const x of [39,192]){
      const fade=g.createRadialGradient(x,150,0,x,150,59);
      fade.addColorStop(0,'#f0d9b745');fade.addColorStop(1,'#f0d9b700');
      g.fillStyle=fade;g.fillRect(x-59,90,118,120);
    }
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const result=new T.MeshStandardMaterial({map,roughness:.87});
  fabricCache.set(key,result);
  return result;
}

function shirt(p,o){
  const c=o.top, shade=blend(c,dark,.38), z=.211;
  const plaid=['construction','overalls'].includes(o.cut);
  const knit=['hoodie','sweater','fleece','cardigan','quarter-zip','blazer'].includes(o.cut);
  const cloth=fabric(c,plaid?'plaid':knit?'knit':o.cut==='denim-jacket'?'denim':'woven');
  box(p,cloth,0,.367,0,.765,.742,.420);
  const fatigue=['police','coverall','denim-jacket'].includes(o.cut);
  const coat=['suit','blazer','lab-coat','robe'].includes(o.cut);
  const openTop=coat||['sweater','cardigan','quarter-zip','fleece','vest','coverall','scrubs','waist-apron','police','construction','overalls'].includes(o.cut);
  if(openTop){
    const under=o.cut==='lab-coat'?(o.id==='look-doctor'?'#78a7c6':cream):o.cut==='robe'?cream:o.cut==='police'?blend(c,cream,.30):cream;
    const wide=['suit','blazer','lab-coat','quarter-zip','fleece','cardigan','sweater','scrubs'].includes(o.cut);
    const width=wide?.164:.116, bottom=o.cut==='sweater'?.525:wide?.412:.516;
    if(o.cut!=='robe')patch(p,under,[[-width,.733],[width,.733],[0,bottom]],z);
    if(coat||['police','waist-apron','cardigan','coverall','construction','overalls'].includes(o.cut)){
      for(const s of [-1,1]) patch(p,blend(c,cream,.09),[[0,.64],[s*.13,.482],[s*.235,.640],[s*.163,.746]],z+.014);
    }
  }
  if(coat){
    const robe=o.cut==='robe';
    const lapel=blend(c,dark,.17);
    for(const s of [-1,1]){
      if(robe)patch(p,cream,[[s*.041,.717],[s*.108,.671],[s*.134,.485],[s*.048,.469]],z+.029);
      else patch(p,lapel,[[s*.16,.734],[s*.247,.633],[s*.145,.57],[s*.197,.54],[s*.053,.285],[s*.046,.624]],z+.027);
      if(o.cut==='lab-coat'||robe){
        box(p,cloth,s*.192,-.144,0,.375,.35,.515);
        if(robe) for(let n=1;n<=4;n++) box(p,shade,s*(.040+n*.073),-.117,.264,.012,.30,.006);
        else pocket(p,c,s*.245,-.12,.264,.20,.15,false);
      }else pocket(p,c,s*.24,.19,z+.006,.201,.076,true);
    }
    if(o.cut==='suit'){
      patch(p,'#192737',[[0,.662],[.045,.626],[.035,.579],[.059,.362],[0,.302],[-.050,.362],[-.035,.58],[-.045,.626]],z+.031);
      box(p,cream,.244,.486,z+.017,.133,.027,.011);
    }
    line(p,shade,[0,.11,-z],[0,.67,-z],.003);
  }
  if(['hoodie','fleece','quarter-zip','courier-vest'].includes(o.cut)){
    ball(p,c,0,.636,-.209,.508,.295,.219);
    tube(p,shade,[[-.21,.719,-.225],[-.10,.527,-.306],[0,.495,-.318],[.12,.542,-.307],[.21,.724,-.225]],.008);
    if(o.cut==='hoodie'){
      pocket(p,c,0,.18,z+.014,.35,.167,false);
      for(const s of [-1,1]) tube(p,shade,[[s*.087,.697,z+.03],[s*.068,.598,z+.028],[s*.076,.502,z+.031]],.009);
    }else zipper(p,c,o.cut==='quarter-zip'?.447:.056,.688,z+.038);
  }
  if(fatigue||o.cut==='scrubs') for(const s of o.cut==='scrubs'?[1]:[-1,1]) pocket(p,c,s*.201,.405,z+.012,.204,.155,o.cut!=='scrubs');
  if(['police','cardigan','varsity','suit','blazer','lab-coat','chef','waist-apron'].includes(o.cut)){
    const xs=o.cut==='chef'?[-.107,.111]:[0];
    for(const x of xs) for(let i=0;i<5;i++)fastener(p,o.cut==='varsity'?cream:shade,x,.168+i*.081,z+.037);
  }
  if(o.cut==='waist-apron'||o.cut==='bib-apron'||o.cut==='chef'){
    const bib=o.cut==='bib-apron', a=bib?'#614839':o.cut==='chef'?cream:'#333033';
    box(p,a,0,bib?.246:.025,z+.025,bib?.602:.745,bib?.70:.36,.038);
    if(bib && o.apronDepth) {
      // Continuous curved bib over the fitted blouse, dimensions in metres.
      const d=o.apronDepth;
      const seam=1.35;
      for(const [start,span,color] of [[0,seam,c],[seam,Math.PI-seam,a]]) {
        const panel=new T.SphereGeometry(.5,32,12,0,Math.PI*2,start,span);
        mesh(p,panel,color,0,.421,.208,.746,.512,2*d);
      }
      for(const side of [-1,1]) {

        tube(p,a,[[side*.212,.735,.21],[side*.216,.625,.21+d*.51],[side*.214,.55,.21+d*.73],[side*.214,.465,.21+d*.82]],.028);
        box(p,c,side*.108,.682,.247,.161,.114,.04).rotation.z=side*.44;
      }
    }
    pocket(p,a,0,bib?.06:.047,z+.051,.50,.143,false);
    if(bib) for(const s of [-1,1]) box(p,a,s*.181,.647,z+.036,.052,.186,.022).rotation.z=s*.15;
    band(p,a,.13,.775,.444,.041);
    for(const s of [-1,1]) {
      tube(p,a,[[0,.13,-.239],[s*.093,.165,-.250],[s*.106,.108,-.252],[0,.13,-.239],[s*.085,.015,-.24]],.012);
    }
  }
  if(['construction','courier-vest','bunker'].includes(o.cut)){
    const bunker=o.cut==='bunker', vest=bunker?c:o.cut==='construction'?'#ef842d':'#d2e844';
    if(!bunker) for(const s of [-1,1]) for(const f of [-1,1]){
      patch(p,vest,[[s*.036,.079],[s*.349,.079],[s*.350,.709],[s*.194,.716],[s*.064,.444]],f*z+(f===1?.032:-.030),.024);
      box(p,steel,s*.245,.493,f*.266,.046,.426,.011);
    }
    for(const y of bunker?[.102,.378]:[.202,.300]){
      band(p,bunker?lime:vest,y,.799,.502,.066);
      band(p,steel,y,.801,.505,.024);
    }
    if(bunker) {
      band(p,shade,.709,.55,.40,.075);
      zipper(p,c,.022,.689,.279);
    }
  }
  if(o.cut==='overalls'){
    const denim='#52779c';
    box(p,fabric(denim,'denim'),0,.265,.238,.54,.471,.047);
    pocket(p,denim,0,.327,.269,.294,.188,false);
    for(const s of [-1,1]){
      box(p,denim,s*.197,.575,.241,.078,.295,.035).rotation.z=s*.14;
      box(p,brass,s*.179,.516,.268,.081,.052,.014);
      box(p,denim,s*.106,.490,-.237,.078,.49,.035).rotation.z=-s*.34;
    }
  }
  if(o.cut==='varsity'){
    for(const y of [.069,.096]) band(p,cream,y,.777,.433,.012);
    const x=.209,y=.503;
    for (const [a,b] of [[[x-.056,y-.058],[x-.056,y+.057]],[[x-.056,y+.057],[x,y-.004]],[[x,y-.004],[x+.056,y+.057]],[[x+.056,y+.057],[x+.056,y-.058]]])
      line(p,cream,[...a,z+.033],[...b,z+.033],.008);
    for(const s of [-1,1])box(p,cream,s*.237,.222,z+.025,.016,.101,.012).rotation.z=s*.39;
  }
  if(o.cut==='police'){
    const gold=o.id==='look-police'?brass:steel;
    patch(p,gold,[[.170,.566],[.299,.566],[.306,.500],[.241,.451],[.171,.499]],z+.033);
    fastener(p,blend(gold,cream,.3),.24,.52,z+.055,.052);
    box(p,gold,-.228,.536,z+.013,.118,.022,.015);
  }
}
function arm(p,o,skin,side){
  const c=o.cut==='varsity'?cream:o.top;
  const cuff=blend(c,dark,.22);
  const short=['tank','scrubs','bib-apron','waist-apron','construction','overalls'].includes(o.cut);
  const exposedTop=o.cut==='tank'?.009:short?-.255:-.602;
  box(p,skin,0,(-.731+exposedTop)/2,0,.390,.731+exposedTop,.386);
  if(o.cut!=='tank'){
    const length=short?.276:.632;
    const textile=['construction','overalls'].includes(o.cut)?'plaid':['sweater','cardigan','hoodie','blazer','fleece'].includes(o.cut)?'knit':o.cut==='denim-jacket'?'denim':'woven';
    if(o.roundShoulders){
      // Round the cap and slope it away from the neck. Keep the cuff edge square.
      const cap=new RoundedBoxGeometry(.409,length,.421,5,.135);
      const pos=cap.attributes.position;
      for(let i=0;i<pos.count;i++){
        const y=pos.getY(i), outward=side*pos.getX(i)/.409+.5;
        if(y<0) pos.setY(i,-length/2+(y+length/2)*.095);
        else pos.setY(i,y-.058*outward*(y/(length/2)));
      }
      cap.computeVertexNormals();
      mesh(p,cap,fabric(c,textile),0,.007-length/2,0).name='Rounded sleeve cap';
    }else box(p,fabric(c,textile),0,.007-length/2,0,.409,length,.421);
    band(p,cuff,.014-length,.409,.427,.045);
    if(o.cut==='varsity'||o.cut==='bunker'){
      for(const y of o.cut==='bunker'?[-.235,-.501]:[-.56,-.596]){
        band(p,o.cut==='bunker'?lime:o.top,y,.415,.434,.048);
        if(o.cut==='bunker')band(p,steel,y,.418,.436,.017);
      }
    }
    if(o.cut==='blazer')ball(p,'#684834',0,-.383,-.215,.176,.179,.027);
    if(o.cut==='police'){
      box(p,cuff,0,.021,0,.35,.028,.169);
      patch(p,steel,[[-.065,-.117],[.065,-.117],[.07,-.207],[0,-.253],[-.07,-.207]],.215);
      fastener(p,o.id==='look-police'?brass:'#50667b',0,-.177,.232,.038);
    }
  }
  if(['look-firefighter','look-nurse','look-scientist'].includes(o.id)){
    const glove=o.id==='look-firefighter'?dark:'#489bcd';
    box(p,glove,0,-.650,0,.411,.174,.409);
    band(p,blend(glove,cream,.18),-.573,.422,.423,.048);
  }
}

// Horizontal garment sections, bottom to top. Each row gives height, half width,
// front and back depth, lateral shift and optional panel half-angle in radians.
function tailoredPanel(parent,name,color,rows){
  const xyz=[],indices=[],steps=32;
  rows.forEach(([y,w,front,back,shift=0,arc=Math.PI],i)=>{
    for(let j=0;j<=steps;j++){
      const angle=(2*j/steps-1)*arc, c=Math.cos(angle);
      const a=xyz.length/3;
      xyz.push(shift+w*Math.sin(angle),y,c*(c>0?front:back));
      if(i && j) indices.push(a-steps-2,a-steps-1,a,a-steps-2,a,a-1);
    }
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const cloth=new T.MeshStandardMaterial({color,roughness:.88,side:T.DoubleSide});
  mesh(parent,geo,cloth,0,0,0).name=name;
}

function drapedUniform(g,o,legSide){
  if(legSide){
    const s=legSide;
    tailoredPanel(g,'Flared trouser',o.pants,[
      [-.675,.155,.174,.162,s*.023],[-.63,.169,.182,.175,s*.023],
      [-.52,.143,.146,.143,s*.02],[-.39,.119,.124,.126,s*.014],
      [-.32,.122,.134,.142,s*.014],[-.21,.149,.158,.178,s*.013],
      [-.12,.171,.176,.203,s*.011],[-.045,.174,.178,.212,s*.009],
      [.035,.154,.149,.173],[.083,.115,.118,.127]]);
    box(g,o.shoe,s*.023,-.694,.038,.271,.109,.365);
    box(g,dark,s*.023,-.733,.038,.274,.037,.37);
    return;
  }
  const coffee='#553932',trim='#815c47';
  tailoredPanel(g,'High waist',o.pants,[
    [-.132,.265,.139,.165],[-.085,.32,.172,.211],[-.03,.338,.194,.221],
    [.028,.321,.189,.21],[.09,.269,.163,.172],[.164,.209,.139,.143]]);
  // The front falls from the fullest point to the tie without an under-bust seam.
  const blouse=[[.105,.226,.163,.154],[.165,.206,.16,.143],
    [.225,.209,.178,.149],[.32,.235,.224,.16],[.403,.262,.258,.167],
    [.461,.274,.271,.171],[.515,.274,.262,.174],[.597,.266,.215,.17],
    [.676,.278,.167,.156],[.712,.26,.146,.14],[.748,.14,.126,.125],[.76,.06,.06,.06]];
  tailoredPanel(g,'Blouse',o.top,blouse);
  const bib=blouse.slice(0,7).map(([y,w,f,b])=>[y,w+.014,f+.015,b,0,.91]);
  tailoredPanel(g,'Apron bib',coffee,bib);
  tailoredPanel(g,'Waist tie',coffee,[[.108,.267,.199,.184],[.145,.232,.183,.166],[.18,.218,.18,.158]]);
  tailoredPanel(g,'Apron hem',coffee,[[-.142,.368,.244,.22,0,.87],
    [-.048,.361,.234,.237,0,.9],[.034,.341,.215,.22,0,.97],[.119,.259,.193,.177,0,1.07]]);
  for(const s of [-1,1]){
    tube(g,coffee,[[s*.173,.501,.237],[s*.176,.587,.182],[s*.18,.68,.137],
      [s*.181,.737,.056],[s*.18,.739,-.054],[s*.171,.676,-.14],
      [s*.115,.45,-.17],[s*.035,.159,-.16]],.019);
    box(g,o.top,s*.075,.675,.169,.104,.124,.027).rotation.z=s*.54;
    fastener(g,'#d9ab63',s*.173,.501,.242,.024);
    tube(g,trim,[[0,.14,-.171],[s*.082,.166,-.18],[s*.091,.132,-.185],
      [0,.14,-.171],[s*.063,.014,-.226]],.011);
  }
}

function leg(p,o,skin){
  const c=o.pants, short=['skirt','shorts'].includes(o.bottom);
  const shoe=o.shoe, shade=blend(c,dark,.23);
  const textile=['denim','houndstooth'].includes(o.bottom)?o.bottom:o.bottom==='joggers'?'knit':'woven';
  if(short){
    box(p,skin,0,-.337,0,.376,.683,.372);
    if(o.bottom==='shorts')box(p,fabric(c,textile),0,-.155,0,.392,.335,.403);
    else box(p,c,0,-.091,0,.383,.193,.394);
    band(p,cream,-.55,.39,.397,.133);
  }else {
    const cut=o.bottom==='cargo'?.397:.380;
    box(p,fabric(c,textile),0,-.315,0,cut,.652,.405);
    if(['cargo','utility','bunker','scrubs'].includes(o.bottom)){
      pocket(p,c,0,-.219,.209,.254,.139);
      if(o.bottom==='bunker'){
        box(p,dark,0,-.415,.222,.225,.150,.046);
        band(p,lime,-.572,.396,.429,.054);
        band(p,steel,-.572,.401,.432,.021);
      }
    }
    if(['denim','cargo','utility','chinos'].includes(o.bottom)){
      const back=new T.Group(); back.rotation.y=Math.PI;p.add(back);
      pocket(back,c,0,-.133,.205,.216,.123,false);
      line(p,shade,[.155,-.55,.199],[.155,-.07,.199],.003);
    }
    if(['cargo','joggers','denim'].includes(o.bottom)) band(p,shade,-.610,.387,.418,.040);
  }
  const runner=['look-athleisure','look-streetwear','look-smart-casual','look-developer'].includes(o.id);
  const boot=['construction','bunker','overalls','coverall','police'].includes(o.cut);
  const sole=blend(shoe,dark,.15);   // owner 2026-12-12: the sole matches the shoe (a shade darker so the edge reads); was white on runners, near-black on the rest
  box(p,sole,0,-.722,.033,.394,.057,.493);
  box(p,shoe,0,-.669,.034,.389,.107,.483);
  if(boot||runner){
    box(p,blend(shoe,dark,.14),0,-.627,-.002,.323,.106,.356);
    for(let i=0;i<4;i++)box(p,runner?cream:blend(shoe,cream,.26),0,-.575+i*.002,.067+i*.034,.193,.009,.010);
    if(boot)for(const side of [-1,1]) for(let i=0;i<7;i++) box(p,sole,side*.181,-.742,-.13+i*.056,.035,.025,.038);
  }else if(o.bottom==='scrubs'){
    for(const x of [-.09,0,.09])box(p,blend(shoe,dark,.52),x,-.612,.164,.037,.007,.024);
  }else if(o.cut==='fleece'){
    box(p,fabric(shoe,'knit'),0,-.618,.139,.379,.078,.191);
  }else box(p,blend(shoe,cream,.12),0,-.625,.107,.336,.020,.184);
}

function shell(p,c,rings,shape=()=>0) {
  const sides=48, vertices=[], indices=[];
  rings.forEach(([y,x,z],tier)=>{
    for(let i=0;i<sides;i++){
      const a=i/sides*Math.PI*2;
      const side=shape(a,tier);
      vertices.push(Math.sin(a)*x,y+side,Math.cos(a)*z);
      if(!tier)continue;
      const prev=(tier-1)*sides, row=tier*sides,j=(i+1)%sides;
      indices.push(prev+i,prev+j,row+i,prev+j,row+j,row+i);
    }
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat=material(c).clone();mat.side=T.DoubleSide;
  const surface=mesh(p,geo,mat,0,0,0);
  surface.userData.localMaterial=true;
  return surface;
}
function oval(rx,rz,y) {
  return Array.from({length:29},(_,i)=>{
    const a=i*Math.PI/14;
    return [Math.sin(a)*rx,y,Math.cos(a)*rz];
  });
}
function capVisor(p,c,darkEdge=c){
  const points=[[-.164,.184,-.113],[-.121,.174,-.048],[0,.159,0],[.121,.174,-.048],[.164,.184,-.113]];
  // A curved wedge spans the forehead instead of a rectangular bar.
  const plate=new T.Shape([[-.192,-.105],[-.148,.003],[-.071,.035],[0,.043],[.071,.035],[.148,.003],[.192,-.105],[.142,-.139],[-.142,-.139]].map(([x,z])=>new T.Vector2(x,z)));
  const brim=mesh(p,new T.ExtrudeGeometry(plate,{depth:.012,bevelEnabled:true,bevelThickness:.006,bevelSize:.007,bevelSegments:2}),c,0,.166,.280);
  brim.rotation.x=Math.PI/2;
  tube(p,darkEdge,points.map(([x,y,z])=>[x,y,.340+z]),.004);
  tube(p,blend(c,cream,.25),points.map(([x,y,z])=>[x*.89,y+.013,.326+z]),.0025);
}
function glasses(p,c,lens){
  for(const s of [-1,1]){
    const x=s*.102;
    tube(p,c,[[x-.088,.057,.211],[x-.072,-.027,.232],[x+.062,-.031,.233],[x+.087,.054,.210],[x+.059,.087,.217],[x-.061,.087,.216],[x-.088,.057,.211]],.007);
    if(lens)box(p,lens,x,.031,.218,.166,.103,.034).userData.localMaterial=true;
    tube(p,c,[[s*.189,.065,.213],[s*.230,.065,.109],[s*.229,.046,-.105]],.007);
  }
  tube(p,c,[[-.021,.059,.226],[0,.074,.239],[.021,.059,.226]],.008);
}
function headwear(p,o){
  const id=o.headwear;
  if(id==='beanie'){
    const c='#839887';
    shell(p,c,[[.145,.217,.217],[.186,.234,.226],[.256,.231,.225],[.330,.211,.205],[.394,.169,.17],[.428,.097,.101],[.446,.001,.001]]);
    shell(p,'#728879',[[.145,.219,.221],[.160,.238,.235],[.226,.238,.235],[.242,.228,.229]]);
    for(let i=0;i<36;i++){
      const a=i*Math.PI/18;
      const x=Math.sin(a),z=Math.cos(a),shade=blend(c,i%2?cream:dark,.14);
      tube(p,shade,[[x*.234,.164,z*.231],[x*.244,.197,z*.241],[x*.235,.229,z*.232]],.0036);
      if(i%2===0)tube(p,shade,[[x*.228,.243,z*.223],[x*.216,.322,z*.212],[x*.171,.396,z*.173],[x*.082,.433,z*.09]],.0035);
    }
    box(p,'#5c6a5e',.094,.198,.229,.057,.036,.008).rotation.y=.34;
  }else if(id==='sweatband'||id==='visor'){
    const visor=id==='visor',c=visor?o.top:cream;
    shell(p,c,[[.126,.214,.215],[.144,.224,.225],[.186,.225,.225],[.207,.204,.209]]);
    tube(p,blend(c,dark,.22),oval(.223,.224,.142),.003);
    if(visor){
      capVisor(p,c,blend(c,dark,.25));
      box(p,blend(c,dark,.28),-.02,.165,-.231,.090,.045,.026);
      box(p,steel,-.034,.165,-.245,.014,.033,.007);
      ball(p,dark,-.231,.002,.002,.055,.124,.114);
      tube(p,dark,[[-.239,-.031,.054],[-.223,-.091,.170],[-.132,-.099,.225]],.008);
      ball(p,dark,-.118,-.097,.228,.060,.032,.022);
    } else for(let i=0;i<52;i++){
      const a=i*Math.PI/26;
      line(p,'#d6d3ca',[Math.sin(a)*.225,.152,Math.cos(a)*.226],[Math.sin(a)*.226,.189,Math.cos(a)*.227],.0018);
    }
  }else if(id==='police-cap'){
    shell(p,dark,[[.134,.21,.218],[.151,.228,.231],[.212,.232,.233]]);
    shell(p,o.top,[[.201,.229,.229],[.244,.278,.25],[.304,.268,.246],[.344,.181,.181],[.351,.001,.001]],(a,i)=>i===2?.018*Math.cos(a*5)+.02*Math.cos(a):0);
    tube(p,'#47546a',oval(.237,.236,.226),.004);
    capVisor(p,'#222730','#485063');
    patch(p,brass,[[-.043,.259],[0,.284],[.044,.261],[.036,.221],[0,.199],[-.036,.221]],.241);
    fastener(p,'#e1c175',0,.244,.259,.038);
    for(const s of [-1,1])ball(p,brass,s*.229,.183,.067,.017,.025,.025);
  }else if(id==='hard-hat'||id==='fire-helmet'){
    const fire=id==='fire-helmet',c=fire?'#dfb931':'#e7ba2a', rim='#b68429';
    shell(p,c,[[.134,.214,.215],[.163,.262,fire?.294:.255],[.181,.258,fire?.289:.252],[.197,.225,.224],[.262,.217,.211],[.326,.170,.168],[.383,.093,.103],[.398,.001,.001]]);
    tube(p,rim,oval(.255,fire?.289:.251,.171),.005);
    for(const x of [-.045,0,.045])tube(p,blend(c,cream,.22),[[x,.195,.225],[x,.287,.177],[x,.390,.051],[x,.369,-.102],[x,.242,-.199]],x===0?.011:.005);
    box(p,steel,0,.137,-.215,.119,.034,.036);
    for(let i=-4;i<=4;i++)box(p,dark,i*.008,.137,-.236,.003,.016,.005);
    if(fire){
      const visor=new T.MeshStandardMaterial({color:'#bed9dc',transparent:true,opacity:.24,roughness:.17,metalness:.17,depthWrite:false});
      const shield=ball(p,visor,0,.133,.194,.439,.188,.133);
      shield.castShadow=false;shield.userData.localMaterial=true;
      patch(p,'#7e4924',[[-.059,.292],[.058,.292],[.059,.222],[0,.204],[-.059,.224]],.222);
      fastener(p,lime,0,.253,.238,.047);
      for(const s of [-1,1]){
        box(p,dark,s*.238,.166,.067,.047,.082,.092);
        tube(p,dark,[[s*.233,.132,.089],[s*.223,-.093,.101],[s*.167,-.164,.113],[0,-.185,.121]],.010);
        box(p,lime,s*.167,.258,.172,.061,.033,.021).rotation.y=s*.55;
      }
      box(p,steel,0,.154,-.286,.051,.047,.021);
    }
  }else if(id==='toque'){
    shell(p,cream,[[.146,.215,.216],[.179,.228,.226],[.335,.228,.226],[.349,.216,.218]]);
    tube(p,'#cfcbc3',oval(.227,.228,.339),.005);
    shell(p,'#f3f0e8',[[.323,.202,.192],[.369,.244,.211],[.433,.297,.243],[.497,.291,.244],[.550,.212,.194],[.575,.001,.001]],(a,i)=>i>0&&i<5?Math.sin(a*12)*.009:0);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,x=Math.sin(a),z=Math.cos(a);
      tube(p,'#ddd9d1',[[x*.221,.346,z*.211],[x*.251,.407,z*.225],[x*.289,.480,z*.235],[x*.198,.543,z*.174]],.004);
    }
  }else if(id==='straw-hat'){
    const c='#b99a62';
    shell(p,c,[[.152,.227,.226],[.142,.289,.265],[.159,.355,.316],[.175,.367,.324]],(a,i)=>Math.abs(Math.sin(a))**3*i*.036);
    shell(p,c,[[.155,.220,.218],[.236,.211,.196],[.329,.181,.172],[.381,.142,.145],[.381,.001,.001]],(a,i)=>i>=3?.028*Math.sin(a)**2-.012*Math.cos(a):0);
    shell(p,'#775037',[[.165,.225,.224],[.199,.224,.219],[.221,.216,.206]]);
    for(let i=0;i<39;i++){
      const a=i*Math.PI*2/39,x=Math.sin(a),z=Math.cos(a);
      tube(p,i%2?'#c8ad78':'#967749',[[x*.234,.154+Math.abs(x)**3*.016,z*.234],[x*.292,.163+Math.abs(x)**3*.054,z*.269],[x*.351,.176+Math.abs(x)**3*.099,z*.309]],.0035);
    }
  }else if(id==='beret'){
    const cap=new T.Group();cap.rotation.z=-.17;cap.position.x=-.021;p.add(cap);
    shell(cap,'#772f3c',[[.149,.223,.218],[.177,.233,.231],[.190,.233,.233]]);
    shell(cap,'#a43e4b',[[.172,.229,.222],[.223,.299,.261],[.286,.300,.255],[.327,.235,.221],[.351,.10,.113],[.350,.001,.001]],(a,i)=>i===3?.009*Math.cos(a*6):0);
    tube(cap,'#862e3b',oval(.238,.236,.182),.004);
    tube(cap,'#962e3a',[[0,.344,0],[-.018,.373,.004],[-.029,.389,.004]],.011);
  }else if(id==='goggles'){
    glasses(p,'#889da5',new T.MeshStandardMaterial({color:'#bee5eb',transparent:true,opacity:.21,depthWrite:false}));
    tube(p,'#596b73',[[.226,.061,.123],[.225,.054,-.143],[0,.041,-.233],[-.225,.054,-.143],[-.226,.061,.123]],.014);
  }else if(id==='teacher-glasses'||id==='reading-glasses'){
    if(id==='teacher-glasses')glasses(p,'#4c382b');
  }else if(id==='earpiece'){
    ball(p,dark,-.226,.049,.012,.051,.080,.074);
    tube(p,dark,[[-.231,.047,-.013],[-.245,-.060,-.036],[-.230,-.141,-.095]],.008);
  }
}
function satchel(p,c,x,y,z,w,h,d) {
  box(p,blend(c,dark,.28),x,y,z,w,h,d);
  box(p,c,x,y+h*.016,z+d*.49,w*.90,h*.86,.018);
  pocket(p,c,x,y-h*.18,z+d*.52,w*.76,h*.33,false);
  line(p,steel,[x-w*.37,y+h*.43,z+d*.53],[x+w*.37,y+h*.43,z+d*.53],.004);
  box(p,steel,x+w*.23,y+h*.35,z+d*.56,.021,.033,.009);
}
function fittings(p,o){
  const c=o.top;
  switch(o.accessory){
    case 'crossbody':
      for(const f of [-1,1])box(p,'#5b7162',0,.397,f*.237,.078,.737,.022).rotation.z=.83*f;
      satchel(p,'#697f70',.180,.271,.275,.322,.165,.091);
      box(p,steel,-.224,.553,.259,.070,.055,.012).rotation.z=.79;
      break;
    case 'laptop-pack': {
      const bag=new T.Group();bag.rotation.y=Math.PI;p.add(bag);
      satchel(bag,'#41464c',0,.359,.299,.487,.579,.215);
      for(const s of [-1,1])box(p,'#53595d',s*.249,.418,.234,.057,.544,.034).rotation.z=s*.075;
      tube(p,dark,[[-.15,.703,.208],[0,.455,.248],[.15,.703,.208]],.009);
      pocket(p,steel,0,.409,.246,.124,.143,false);
      box(p,cream,0,.413,.276,.087,.073,.008);
      break;
    }
    case 'name-tag':
      box(p,steel,.174,.529,.241,.136,.048,.012);
      for(let i=0;i<3;i++)box(p,'#67605b',.174,.516+i*.01,.250,.068-i*.008,.003,.004);
      break;
    case 'harness':
      for(const f of [-1,1])for(const s of [-1,1]){
        box(p,'#403e37',s*.223,.424,f*.267,.074,.544,.037);
        box(p,steel,s*.223,.27,f*.288,.086,.045,.016);
      }
      band(p,'#454540',.123,.804,.53,.053);
      box(p,steel,0,.123,.278,.151,.055,.028);
      break;
    case 'duty-belt':
    case 'tool-belt': {
      const work=o.accessory==='tool-belt', belt=work?'#775235':dark;
      band(p,belt,.075,.830,.492,.085);
      box(p,steel,0,.075,.253,.107,.069,.027);
      box(p,belt,0,.075,.270,.069,.041,.016);
      for(const f of [-1,1])for(const x of [-.283,-.149,.172,.306]){
        box(p,belt,x,.041,f*.261,work?.134:.092,.144,.063);
        box(p,blend(belt,cream,.13),x,.097,f*.288,work?.143:.099,.035,.025);
        if(work&&f===1)box(p,x>0?steel:'#a44635',x,.157,.274,.022,.109,.025).rotation.z=x*.81;
      }
      if(!work){
        box(p,dark,.341,.035,-.279,.090,.154,.072);
        line(p,dark,[.357,.095,-.30],[.357,.229,-.30],.007);
        box(p,'#373b3e',-.346,.024,.302,.050,.192,.055).rotation.z=.13;
      }
      break;
    }
    case 'stethoscope':
      tube(p,dark,[[-.137,.718,.191],[-.209,.597,.244],[-.258,.462,.250],[-.201,.345,.249],[-.074,.352,.252],[-.066,.508,.244]],.011);
      tube(p,dark,[[.139,.718,.191],[.169,.656,.252],[.196,.476,.262]],.012);
      ball(p,steel,.198,.478,.275,.071,.071,.030);
      ball(p,dark,.198,.478,.293,.048,.048,.012);
      break;
    case 'shears':
      for(const s of [-1,1]) tube(p,dark,oval(.026,.017,0).map(([x,,z])=>[-.190+s*.027+x,.267+z,.25]),.005);
      box(p,steel,-.191,.226,.249,.021,.077,.01).rotation.z=.25;
      pocket(p,c,-.195,.171,.242,.145,.108,false);
      break;
    case 'rag':
      patch(p,'#a54c46',[[.192,.079],[.281,.105],[.331,-.244],[.246,-.262]],-.239,.02);
      line(p,'#783832',[.240,.067,-.241],[.263,-.230,-.242],.009);
      break;
  }
  if(o.headwear==='headphones'){
    tube(p,'#595550',[[-.230,.696,.094],[-.239,.708,-.094],[0,.727,-.203],[.239,.708,-.094],[.230,.696,.094]],.022);
    for(const s of [-1,1]){
      ball(p,'#777470',s*.184,.665,.153,.143,.151,.108).rotation.z=s*.23;
      ball(p,'#514e49',s*.176,.661,.198,.095,.109,.033);
    }
  }
  if(o.headwear==='reading-glasses'){
    const pair=new T.Group();pair.position.set(0,.421,.028);p.add(pair);
    glasses(pair,'#62534a');
    for(const s of [-1,1])tube(p,brass,[[s*.168,.466,.269],[s*.223,.548,.258],[s*.193,.663,.238],[s*.095,.732,.204]],.0045);
  }
  if(o.bottom==='skirt'){
    shell(p,'#b3a696',[[-.296,.435,.270],[-.264,.432,.262],[.028,.375,.226]]);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,x=Math.sin(a),z=Math.cos(a);
      line(p,'#948677',[x*.379,.019,z*.229],[x*.436,-.286,z*.270],.005);
    }
    band(p,'#998b7b',.026,.706,.437,.049);
  }
  if(o.accessory==='paint-palette'){
    for(const f of [-1,1])for(let i=0;i<29;i++){
      const x=((i*29)%61-30)/92,y=.12+(i*19%57)/101;
      ball(p,['#dfab46','#92b98e','#b54d51','#d7ddd7','#76a9c6'][i%5],x,y,f*.215,.010+(i%4)*.012,.013+(i%3)*.010,.010);
    }
  }
}

function held(p,o){
  switch(o.accessory){
    case 'watch':
      band(p,'#6a4c39',-.588,.410,.422,.051);
      box(p,steel,.07,-.586,.224,.107,.077,.028);
      box(p,'#263142',.07,-.586,.242,.079,.057,.009);
      break;
    case 'duffel':
    case 'tote':
    case 'briefcase': {
      const brief=o.accessory==='briefcase', tote=o.accessory==='tote', c=brief?dark:tote?'#c5b48d':'#565b60';
      const y=tote?-.876:brief?-.893:-.779,z=.147,w=brief?.361:.310;
      satchel(p,c,0,y,z,w,.260,.121);
      for(const s of [-1,1]){
        tube(p,blend(c,dark,.16),[[s*.089,y+.10,z],[s*.085,y+.213,z],[0,y+.239,z]],.012);
      }
      if(brief)for(const s of [-1,1])box(p,steel,s*.099,y+.085,z+.071,.049,.035,.014);
      break;
    }
    case 'scanner':
      box(p,'#34373a',0,-.719,.199,.107,.258,.092).rotation.x=-.16;
      box(p,'#81b8a5',0,-.684,.262,.071,.100,.012).rotation.x=-.16;
      break;
    case 'books':
      for(const [i,c] of ['#355567','#8e4243','#9a8f62'].entries()){
        const pile=new T.Group();pile.position.set(0,-.682+i*.058,.218);pile.rotation.y=.13*i-.12;p.add(pile);
        box(p,c,0,0,0,.308,.057,.212);box(p,cream,0,0,.018,.287,.036,.191);
      }
      break;
    case 'gavel':
      line(p,'#795035',[0,-.785,.228],[0,-.395,.249],.020);
      const mallet=ball(p,'#87583b',0,-.399,.247,.217,.105,.107);
      mallet.rotation.z=.11;
      box(p,brass,0,-.398,.247,.048,.104,.104).rotation.z=.11;
      break;
    case 'clipboard':
      box(p,'#9e7952',0,-.608,.237,.239,.338,.034).rotation.z=.20;
      box(p,cream,0,-.606,.256,.200,.286,.016).rotation.z=.20;
      box(p,steel,-.024,-.466,.269,.094,.052,.015).rotation.z=.20;
      for(let i=0;i<7;i++)box(p,'#9fa6a2',.009,-.514-i*.029,.269,.126,.004,.006).rotation.z=.20;
      break;
    case 'paint-palette':
      ball(p,'#b48e64',0,-.730,.245,.257,.058,.210);
      for(let i=0;i<6;i++) {
        const a=i*Math.PI/3;
        ball(p,['#d25d52','#e0bd58','#7b9a65','#5c87b5','#745e78','#ddd8c5'][i],.089*Math.sin(a),-.697,.245+.067*Math.cos(a),.043,.018,.033);
      }
      break;
  }
}

function addFittedGroup(bone,name,position,scale,build) {
  const g=new T.Group();
  g.name=name;
  g.position.copy(position);
  g.scale.setScalar(scale);
  build(g);
  g.updateMatrixWorld(true);
  bone.attach(g);
}
const fittedHats=new Set(['beanie','sweatband','visor','police-cap','hard-hat','fire-helmet','toque','straw-hat','beret']);
export function applyCastOutfit(part,look,height=2,hair){
  const bones=part.rig.bones;
  const boneFor=name=>bones.get(name)?.bone;
  const torso=boneFor('torso'),head=boneFor('head');
  if(!torso||!head) throw new Error('A fitted cast outfit requires the R6 torso and head.');
  part.node.updateWorldMatrix(true,true);
  const pos=bone=>bone.getWorldPosition(new T.Vector3());
  const hip=pos(torso);
  // Move the joints with the fitted costume so anchors remain on the narrower rig.
  const petite=look.fit==='petite';
  const armWidth=look.armWidth ?? 1;
  if(petite) for(const name of ['leftArm','rightArm','leftLeg','rightLeg']){
    const joint=boneFor(name);
    if(!joint) continue;
    const point=pos(joint);
    point.x=hip.x+(point.x-hip.x)*(name.endsWith('Arm')?.73:.78);
    joint.position.copy(joint.parent.worldToLocal(point));
    joint.updateWorldMatrix(false,true);
  }
  const scale=height/2;
  const face=part.rig.face?.mesh;
  const measuredHead=face?.getWorldPosition(new T.Vector3());
  const headPosition=pos(head);
  headPosition.y=(measuredHead?.y??headPosition.y+.212*scale)+.036*scale;
  let skin;
  part.rig.model.traverse(node=>{
    if(node.isSkinnedMesh&&!skin&&!Array.isArray(node.material)&&node.material.color?.getHexString()!=='ffffff')
      skin=node.material.color;
  });
  const skinColor=look.skinColor ?? (skin?'#'+skin.getHexString():'#d5a67e');
  if(look.skinColor && skin) part.rig.model.traverse(node=>{
    if(node.isSkinnedMesh && node.material.color?.equals(skin)){
      node.material=node.material.clone();
      node.material.color.set(skinColor);
    }
  });
  for(const name of ['torso','leftArm','rightArm','leftLeg','rightLeg']){
    const bone=boneFor(name);
    if(!bone)continue;
    for(const child of [...bone.children]) if(!child.isBone&&!child.isSkinnedMesh)child.removeFromParent();
    const at=pos(bone);
    if(name.endsWith('Arm')){
      at.x+=Math.sign(at.x-hip.x)*(petite ? .108*armWidth : .177)*scale;
      at.y=hip.y+.726*scale;
    }
    if(name.endsWith('Leg'))at.y=hip.y;
    addFittedGroup(bone,'fitted-'+name,at,scale,g=>{
      if(look.drape && look.cut==='bib-apron' && !name.endsWith('Arm')){
        return drapedUniform(g,look,name==='torso'?0:Math.sign(at.x-hip.x));
      }
      if(petite) {
        if(name.endsWith('Arm'))g.scale.multiply(new T.Vector3(.56*armWidth,1,.59*armWidth));
        else if(name.endsWith('Leg'))g.scale.multiply(new T.Vector3(.78,1,.83));
        else g.scale.multiply(new T.Vector3(.70,1,.84));
      }
      if(look.cut==='ep7')return dressEpisode7(g,name,look,skinColor);
      if(name==='torso'){shirt(g,look);fittings(g,look);}
      else if(name.endsWith('Arm')){
        arm(g,look,skinColor,Math.sign(at.x-hip.x));
        if(name==='rightArm')held(g,look);
      }else leg(g,look,skinColor);
    });
  }
  // Scale the head joint so the portrait and attached hair follow the skull.
  if(look.headWidth) head.scale.x*=look.headWidth;
  if((fittedHats.has(look.headwear)||look.cut==='ep7'&&look.headwear!=='liam')&&!hair){
    head.traverse(node=>{if(node.isMesh&&node!==face&&!node.isSkinnedMesh)node.visible=false;});
  }
  addFittedGroup(head,'wardrobe-head-fitted',headPosition,scale,g=>look.cut==='ep7'?dressEpisode7(g,'head',look,skinColor):headwear(g,look));
}

// Keep the original skinned head and neck. The fitted outfit supplies the visible rigid torso and limbs.
export function keepOriginalHead(part){
  const head=part.rig.bones.get('head').bone;
  part.rig.model.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return;
    const geo=mesh.geometry, skin=geo.getAttribute('skinIndex'), weights=geo.getAttribute('skinWeight');
    if(!skin||!weights)return;
    const ancestors=mesh.skeleton.bones.map(bone=>{
      for(let joint=bone;joint?.isBone;joint=joint.parent)if(joint===head)return true;
      return false;
    });
    const index=geo.index;
    const count=index?.count??skin.count;
    const groups=geo.groups.length?geo.groups:[{start:0,count,materialIndex:0}];
    const kept=[];
    const headVertex=i=>[0,1,2,3].some(k=>weights.getComponent(i,k)>.10&&ancestors[skin.getComponent(i,k)]);
    const filtered=geo.clone();
    filtered.clearGroups();
    for(const {start,count:span,materialIndex} of groups){
      const begin=kept.length;
      for(let i=start;i+2<Math.min(start+span,count);i+=3){
        const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2;
        if(headVertex(a)||headVertex(b)||headVertex(c))kept.push(a,b,c);
      }
      if(kept.length>begin)filtered.addGroup(begin,kept.length-begin,materialIndex);
    }
    if(mesh.userData.localGeometry)geo.dispose();
    mesh.geometry=filtered;
    mesh.userData.localGeometry=true;
    filtered.setIndex(kept);
  });
}
