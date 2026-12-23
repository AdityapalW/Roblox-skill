import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// Fitted coordinates in metres at the native 2 m cast height. Front is +Z.
export function dressEpisode7(parent,part,look,skin){
 const role=look.headwear, cmd=role==='commander', guard=role==='guard', priest=role==='priest',
 elder=role==='grandpa', sweep=elder||role==='liam', closed=cmd||role==='knight';
 const ink='#161620',coal='#2b2931',steel=look.top,edge=guard?'#dde2dc':'#94969d',shadow=guard?'#67727d':'#242531',
 leather=guard?'#754f34':'#3a2c28',brass='#c59d59',ivory='#e3dac3',red='#9e362c',lime='#d4bb62',dark='#544b40';
 const s=part.startsWith('left')?1:-1;
 let p=parent;
 function mesh(name,c,geo,x,y,z,angle=0){
  const metal=[steel,edge,shadow].includes(c)&&!sweep&&!priest||c===brass;
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:metal?.34:.86,metalness:metal?.29:0,side:T.DoubleSide}));
  m.name=role+'-'+name;m.userData.localGeometry=true;m.position.set(x,y,z);m.rotation.z=angle;
  m.castShadow=m.receiveShadow=true;p.add(m);return m;
 }
 function box(n,c,x,y,z,w,h,d,a=0,r=.009){
  return mesh(n,c,new RoundedBoxGeometry(w,h,d,1,Math.min(r,w/2,h/2,d/2)),x,y,z,a);
 }
 function panel(n,c,z,pts,d=.008){
  const path=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)));
  return mesh(n,c,new T.ExtrudeGeometry(path,{depth:d,bevelEnabled:false}),0,0,z);
 }
 function dot(n,c,x,y,z,r){return mesh(n,c,new T.SphereGeometry(r,10,7),x,y,z)}
 // Superelliptic cross sections, with optional fluted cloth and open face.
 function form(n,c,rows,power=.58,gap=0,pleat=0){
  const v=[],idx=[],N=48,sp=a=>Math.sign(a)*Math.pow(Math.abs(a),power);
  rows.forEach(([y,w,d,offset=0],j)=>{
   for(let i=0;i<=N;i++){
    const a=gap+(Math.PI-gap)*2*i/N,k=v.length/3,f=1+pleat*Math.cos(12*a);
    v.push(w*sp(Math.sin(a))*f+offset,y,d*sp(Math.cos(a))*f);
    if(j&&i)idx.push(k-N-2,k-N-1,k,k-N-2,k,k-1);
   }
  });
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();
  return mesh(n,c,g,0,0,0);
 }
 function cross(c,x,y,z,h){
  const pts=[[-1,2],[1,2],[.54,1.47],[.54,.73],[1.55,.73],[2,1.1],[2,-.58],[1.55,-.26],[.54,-.26],[.54,-2.52],[.93,-3],[-.93,-3],[-.54,-2.52],[-.54,-.26],[-1.55,-.26],[-2,-.58],[-2,1.1],[-1.55,.73],[-.54,.73],[-.54,1.47]];
  panel('cross',c,z,pts.map(([a,b])=>[x+a*h/5,y+b*h/5]),.004);
 }
 function pocket(x,y,z,w){
  box('welt',dark,x,y,z,w,.144,.023);
  box('pocket',steel,x,y,z+.009,w-.012,.13,.025);
  panel('flap','#756956',z+.025,[[x-w/2,y+.075],[x+w/2,y+.075],[x+w/2,y+.026],[x,y+.003],[x-w/2,y+.026]]);
  dot('snap',brass,x,y+.031,z+.035,.009);
 }
 if(part==='head'){
  if(role==='liam'||look.bareHead)return;   // bareHead (2026-12-18, ep11, opt-in via outfitColors): a soldier look with no helm, his own hair shows
  if(priest||elder){
   if(elder){
    form('silver-crown','#c6c1b6',[[.108,.24,.239],[.192,.23,.221],[.238,.188,.177],[.26,.001,.001]],.78);
    form('sideburns','#a6a399',[[-.1,.231,.222],[.09,.247,.24],[.15,.24,.235]],.78,.99);
    for(let i=-3;i<=3;i++)box('lock',ivory,i*.052,.148+.022*Math.abs(i),.209-.009*Math.abs(i),.084,.112,.054,.36,.024);
   }
   for(const a of [-1,1]){
    box('brow',ivory,a*.086,.06,.222,.115,.021,.019,a*(elder?-.13:.26));
    if(elder)box('whisker','#c6c1b6',a*.045,-.079,.229,.109,.033,.03,-a*.27,.014);
   }
   return;
  }
  form('helm',cmd?'#60626a':steel,[[.058,.276,.27],[.157,.261,.25],[.246,.214,.2],[.31,.124,.13],[cmd?.413:.349,.001,.001]],.81);
  form('brim',edge,[[.048,.279,.274],[.064,.279,.274]],.81);
  if(guard||look.visorUp){
   form('neck-guard',steel,[[-.211,.31,.29],[-.137,.266,.259],[.06,.276,.27]],.81,.87);
   form('rolled-edge',shadow,[[-.219,.311,.29],[-.2,.31,.29]],.81,.87);
   if(guard)for(let i=-3;i<=3;i++)panel('fringe','#b78a51',.251-.004*Math.abs(i),[[i*.046-.041,.076],[i*.046+.03,.081],[i*.046+.017,-.026+.019*Math.abs(i)]]);
  }else{
   form('visor-dark','#090911',[[-.235,.24,.248],[.058,.271,.265]],.74);
   form('bevor',steel,[[-.235,.23,.26],[-.14,.266,.299],[.001,.274,.283]],.74,.085);
   for(const a of [-1,1]){
    panel('visor-brow',cmd?'#64656c':'#393946',.275,[[0,.013],[a*.214,.071],[a*.167,.147],[0,.157]]);
    panel('cheek',cmd?'#61616a':'#41414c',.29,[[a*.02,-.026],[a*.198,.013],[a*.174,-.155],[a*.026,-.238]]);
    box('visor-trim',edge,a*.096,.043,.284,.195,.008,.009,a*.27);
    dot('hinge',edge,a*.269,.021,0,.026);
   }
   panel('crest',edge,.285,[[-.015,.035],[0,.155],[.015,.035]]);
   for(const a of [-1,1]){
    panel('sight','#060609',.302,[[a*.007,.017],[a*.2,.066],[a*.18,.016],[a*.012,-.028]]);
    for(let j=0;j<3;j++)box('vent',ink,a*(.069+j*.033),-.105+j*.011,.304,.011,.05,.006,-a*.16);
   }
  }
  return;
 }
 if(part==='torso'){
  box('body',sweep||priest?steel:ink,0,.369,0,.75,.735,.411,0,.046);
  if(sweep){
   panel('undershirt',ink,.208,[[-.184,.737],[.184,.737],[.014,.324]]);
   for(const a of [-1,1]){
    panel('lapel',lime,.221,[[a*.119,.74],[a*.224,.747],[a*.239,.663],[a*.17,.657],[a*.203,.608],[0,.311]]);
    pocket(a*.244,.482,.21,.185);
    box('waist-dart',dark,a*.208,.166,.207,.009,.19,.009,-a*.19);
   }
   box('zip',dark,0,.165,.212,.014,.33,.017);
   box('pull',brass,0,.303,.226,.025,.051,.014);
   box('waistband','#655c4c',0,.065,0,.758,.071,.424);
   for(let i=-2;i<=2;i++)box('loop',steel,i*.144,.063,.219,.033,.087,.02);
   return;
  }
  if(priest){
   box('collar',ink,0,.725,0,.468,.109,.44,0,.045);
   box('clerical-tab','#fff9e9',0,.716,.222,.132,.076,.014);
   box('placket',ink,-.024,.393,.206,.012,.556,.008,-.078);
   for(let j=0;j<6;j++)dot('button','#101117',-.036+j*.006,.196+j*.085,.216,.016);
   form('cassock',steel,[[-.65,.499,.294],[-.6,.49,.29],[-.1,.411,.237],[.091,.375,.219]],.51,0,.052);
   if(look.book!==false){
    p=new T.Group();p.name='priest-missal';parent.add(p);p.position.set(0,.315,.587);p.rotation.x=-.36;
    for(const a of [-1,1]){
     const leaf=new T.Group();leaf.rotation.y=a*.41;p.add(leaf);const prev=p;p=leaf;
     box('pages',ivory,a*.118,0,-.019,.226,.295,.042);
     box('oxblood','#57272b',a*.121,0,.01,.245,.319,.022);
     for(const b of [-1,1]){
      box('foil',brass,a*.121,b*.137,.024,.205,.005,.005);
      box('foil',brass,a*.121+b*.101,0,.024,.005,.279,.005);
     }
     if(a===1)cross(brass,.12,.021,.025,.138);
     p=prev;
    }
    box('spine','#462328',0,0,.014,.044,.323,.04);
    for(let j=-2;j<=2;j++)box('binding',brass,0,j*.062,.035,.044,.009,.01);
    p=parent;
   }
  }else{
   form('cuirass',steel,[[.008,.358,.225],[.235,.355,.221],[.522,.405,.279],[.689,.379,.244],[.739,.256,.223]],.52);
   form('gorget',cmd?ivory:coal,[[.581,.321,.283],[.673,.309,.303],[.755,.266,.262]],.81);
   box('baldric',leather,0,.371,.281,.836,.064,.027,.51);
   if(closed){
    box('crossbelt',ink,0,.371,.299,.836,.065,.023,-.51);
    box('cape',coal,0,.036,-.284,.986,1.33,.091,0,.04);
    form('mantle',cmd?ivory:shadow,[[.458,.434,.309],[.664,.481,.295],[.742,.287,.271]],.51);
    panel('mantle-points',cmd?ivory:shadow,.307,[[-.412,.608],[.411,.608],[.414,.449],[.25,.437],[.214,.399],[.199,.44],[.025,.308],[-.13,.391],[-.17,.372],[-.155,.424],[-.337,.397],[-.314,.446],[-.42,.424]]);
    panel('tabard',cmd?ivory:shadow,.288,[[-.202,.077],[.2,.077],[.228,-.619],[.032,-.633],[.008,-.431],[-.007,-.62],[-.193,-.651]]);
    cross(cmd?red:edge,0,.544,.318,.264);
    cross(cmd?red:edge,0,-.214,.3,.351);
   }else{
    form('tunic',coal,[[-.134,.432,.261],[.074,.368,.222]],.52,0,.022);
    panel('keel',edge,.281,[[-.012,.495],[0,.17],[.012,.495],[0,.554]]);
   }
   box('pouch',leather,-.327,.014,.284,.164,.206,.098,-.11,.02);
   box('flap','#503824',-.327,.065,.339,.169,.076,.026,-.11);
   dot('stud',brass,-.328,.05,.359,.013);
  }
  const z=priest?.248:.314;
  box('belt',priest?ink:leather,0,.101,0,.77,.084,z*2);
  box('buckle',edge,0,.1,z,.141,.102,.021);
  box('buckle-inset',ink,0,.1,z+.012,.11,.071,.016);
  return;
 }
 if(part.endsWith('Arm')){
  if(elder&&s<0&&look.wrapped===false){box('bare-arm',skin,0,-.36,0,.372,.742,.38,0,.041);return;}
  const cloth=sweep||priest?steel:coal;
  box('sleeve',cloth,0,sweep?-.171:priest?-.303:-.182,0,.396,sweep?.362:priest?.622:.395,.403,0,.05);
  box('hand',guard?leather:closed?ink:skin,0,sweep?-.527:-.64,0,.365,sweep?.409:.184,.365,0,.044);
  if(sweep){
   box('turnback',lime,0,-.332,0,.412,.083,.414,.036*s,.018);
   for(const [r,c,x] of [[.105,ivory,.198],[.095,coal,.206],[.071,brass,.212]]){
    mesh('service-badge',c,new T.CylinderGeometry(r,r,.012,32),s*x,-.147,0).rotation.z=Math.PI/2;
   }
   box('badge-bar',ink,s*.224,-.147,0,.013,.056,.196).rotation.x=.25;
   for(let i=0;i<3;i++)box('gather','#756955',0,-.232-i*.027,.2,.261-i*.034,.011,.008,s*(i===1?.08:-.085));
   if(s<0&&(look.wrapped??elder)){
    for(let i=0;i<5;i++)box('wrist-wrap',i%2?ivory:'#c2b9a6',0,-.562+i*.041,0,.381,.055,.385,i%2?.042:-.044,.015);
   }
  }else if(priest){
   box('cuff',ink,0,-.584,0,.407,.058,.409);
  }else{
   const big=cmd&&s===1,f=big?1.23:1;
   for(let j=0;j<(guard?1:3);j++){
    const b=-.166-j*.064,w=(.247-j*.013)*f;
    form('pauldron',j?shadow:steel,[[b,w,w,s*.032],[b+.094,w*.937,w*.921,s*.033],[b+.197,w*.62,w*.62,s*.04],[b+(big?.32:.24),.003,.003,s*.063]],.79);
    form('rolled-rim',edge,[[b-.013,w,w,s*.032],[b+.009,w*1.01,w*1.01,s*.032]],.79);
    for(const a of [-1,1])dot('rivet',edge,s*.032+a*.119,b+.035,w*.893,.013);
   }
   if(cmd&&big){
    form('silver-mantle','#71717a',[[-.151,.303,.305,.032],[-.064,.291,.282,.033],[.041,.194,.197,.04],[.167,.003,.003,.063]],.79);
    panel('fin',steel,.14,[[.014,.026],[.234,.217],[.219,.034],[.35,-.136],[.081,-.132]],.064);
    cross(red,.081,-.06,.309,.143);
   }
   box('vambrace',guard?leather:steel,0,-.509,0,.401,.279,.409,0,.05);
   box('gauntlet-rim',guard?'#906440':edge,0,-.395,0,.431,.073,.435,s*.081,.022);
   for(let j=0;j<3;j++)box('finger-plate',guard?'#64422e':shadow,0,-.618-j*.042,.197,.333,.038,.056,0,.015);
   if(closed)panel('ridge',edge,.21,[[-.063,-.42],[0,-.594],[.063,-.42]]);
  }
  return;
 }
 box('trousers',priest?ink:closed?coal:look.pants,0,-.314,0,.374,.636,.385,0,.037);
 const shoe=priest?ink:sweep?look.shoe:steel;
 box('boot',shoe,0,-.629,.03,.377,.183,.461,0,.05);
 box('sole',ink,0,-.704,.032,.379,.045,.469,0,.019);
 if(sweep){
  pocket(s*.06,-.208,.19,.213);
  box('boot-top',shoe,0,-.523,0,.381,.139,.403,0,.022);
  for(let i=0;i<4;i++)for(const a of [-1,1])box('laces','#b19973',0,-.49-i*.034,.213,.158,.009,.011,a*.19);
 }else if(!priest){
  form('greave',steel,[[-.62,.186,.222],[-.51,.194,.206],[-.312,.21,.227]],.53);
  box('poleyn',steel,0,-.312,.184,.344,.242,.139,0,.063);
  panel('knee-ridge',edge,.254,[[-.146,-.303],[0,-.214],[.146,-.303],[.024,-.267],[0,-.405],[-.024,-.267]]);
 }
}
