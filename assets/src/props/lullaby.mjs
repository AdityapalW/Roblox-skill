// Lullaby’s split props. Existing animation IDs, authored height, neck and crank offsets are preserved.
// Hands and crank carry forward unchanged. The episode supplies the dark library hair separately.
import { T, mat, group, box, cyl, mesh, writeProp } from '../../../tools/asset-kit.mjs';

const linen = mat('art:lullaby-aged-linen', '#dbcdb4', { rough: .96, glow: '#a3987a', glowAmount: .27, side: T.DoubleSide });
const lace = mat('Aged ivory lace', '#d8cbb2', { rough: .91, glow: '#a39880', glowAmount: .23, side: T.DoubleSide });
const lining = mat('Dust-dark petticoat', '#867759', { rough: .99, side: T.DoubleSide });
const china = mat('porcelain', '#f8f4ec', { rough: 0.25, glow: '#fff6ea', glowAmount: 0.4 });
const joint = mat('joint', '#7d776a', { rough: 0.6 });
const rust = mat('rust', '#b5622c', { rough: 0.9, glow: '#b5622c', glowAmount: 0.25 });
const rustDark = mat('rust-dark', '#8a4a22', { rough: 0.9, glow: '#8a4a22', glowAmount: 0.2 });
const thread = mat('Yellowed stitching', '#a49578', { rough: .99 });
const porcelain = mat('Antique bisque porcelain', '#dcd2bc', { rough: .46, glow: '#b7a991', glowAmount: .25 });
const soot = mat('Deep smoky eye sockets', '#332c2a', { rough: .94 });
const glaze = mat('Brown glazed eyelids', '#6f5e4d', { rough: .53 });
const iris = mat('Amber iris glass', '#c7a756', { rough: .27, glow: '#dd9b3d', glowAmount: .52 });
const pupil = mat('Doll black pupils', '#13111a', { rough: .22 });
const mouth = mat('Worn mauve glaze', '#78605a', { rough: .59 });
const fissure = mat('Dark porcelain fissures', '#4e4238', { rough: .94 });
const veil = mat('Yellowed sheer tulle', '#d7cab1', { rough: .95, opacity: .71, glow: '#978771', glowAmount: .18, side: T.DoubleSide });

function oval(g, material, position, scale, rotation = [0,0,0], segments = 18) {
  const obj = mesh(g,new T.SphereGeometry(1,segments,Math.ceil(segments*2/3)),material,position,rotation);
  obj.scale.set(...scale);
  return obj;
}

function tube(g, material, points, radius, samples = 18) {
  const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
  return mesh(g,new T.TubeGeometry(path,samples,radius,6,false),material);
}

function drape(g, material, rows, options = {}) {
  const { start=0, end=Math.PI*2, waves=15, folds=.08, hem=0 } = options;
  const n=64, positions=[], uvs=[], indices=[];
  for (const [r,[y,w,d,z=0]] of rows.entries()) {
    for (let i=0;i<=n;i++) {
      const u=i/n, a=start+(end-start)*u;
      const ripple=1+folds*Math.cos(a*waves+r*.16)+folds*.31*Math.sin(a*7-r*.36);
      positions.push(Math.sin(a)*w*ripple,y+(r===0?hem*Math.sin(a*9):0),z+Math.cos(a)*d*ripple);
      uvs.push(u,r/(rows.length-1));
      if(i&&r){const j=r*(n+1)+i;indices.push(j-n-2,j-n-1,j,j-n-2,j,j-1);}
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return mesh(g,geo,material);
}

function datum(g, x, y, z, material) {
  // Microscopic datum keeps the recentered library prop stable across silhouette swaps.
  box(g,.0003,.0003,.0003,x,y,z,material);
}
function arm(parent, side, reach) {
  const a = group('arm', parent, [side * 0.37, 2.98, 0], reach ? [-1.1, 0, side * 0.05] : [0.04, 0, side * 0.07]);
  drape(a, linen, [[-.78,.072,.071],[-.58,.092,.079],[-.35,.093,.081],[-.17,.120,.086],[-.05,.123,.10],[.04,.083,.075]], { waves: 8, folds: .075 });
  drape(a, linen, [[-1.33,.061,.063],[-1.10,.083,.075],[-.90,.078,.072],[-.72,.069,.067]], { waves: 7, folds: .065 });
  drape(a, lace, [[-1.36,.084,.085],[-1.31,.071,.071],[-1.272,.066,.064]], { waves: 12, folds: .11, hem: .009 }); mesh(a, new T.SphereGeometry(0.05, 10, 8), joint, [0, -1.4, 0]);
  box(a, 0.15, 0.14, 0.06, 0, -1.49, 0, china);
  for (let i = 0; i < 4; i++) {
    const point = reach && i === 1, curl = reach && !point, f = group('finger', a, [(i - 1.5) * 0.042, -1.56, 0], [curl ? 1.5 : 0, 0, (i - 1.5) * (reach ? 0.02 : 0.07)]);
    const seg = curl ? 0.07 : point ? 0.2 : 0.15;
    for (let s = 0; s < 3; s++) { box(f, 0.03, seg, 0.03, 0, -(seg + 0.022) * s - seg / 2, 0, china); if (s < 2) box(f, 0.022, 0.022, 0.022, 0, -(seg + 0.022) * (s + 1) + 0.011, 0, joint); }
  }
}

function body(id, reach) {
  const g=group(id);
  const skirt=[
    [.08,.66,.59,-.11],[.18,.68,.57,-.10],[.37,.61,.53,-.08],[.64,.52,.46,-.065],
    [.98,.46,.40,-.035],[1.28,.37,.34,-.023],[1.66,.30,.27,-.014],[1.99,.253,.205],
    [2.20,.230,.180],[2.34,.226,.172],
  ];
  drape(g,lining,[[.058,.735,.648,-.075],[.14,.72,.625,-.071],[.32,.61,.53,-.055]],{folds:.16,hem:.051,waves:12});
  drape(g,linen,skirt,{folds:.13,hem:.022});
  drape(g,lace,[[.115,.678,.600,-.105],[.183,.687,.588,-.098],[.214,.661,.579,-.087]],{folds:.145,hem:.027,waves:23});
  drape(g,linen,[[2.27,.232,.177],[2.49,.241,.169],[2.74,.271,.166],[2.92,.306,.164],[3.011,.295,.157],[3.054,.108,.078]],{folds:.035,waves:11});
  drape(g,linen,skirt.slice(2).map(([y,w,d,z=0]) => [y+.005,w*1.02,d*1.035,z+.014]),{start:-.70,end:.70,folds:.13});
  drape(g,lace,[[2.287,.244,.192],[2.356,.243,.190]],{folds:.025});
  drape(g,lace,[[3.032,.104,.097],[3.098,.097,.090],[3.152,.080,.076]],{folds:.11,waves:17});
  for (let i=0;i<19;i++){
    const a=i*Math.PI*2/19;
    oval(g,lace,[Math.sin(a)*.09,3.126,Math.cos(a)*.085],[.016,.026,.015]);
  }
  for (const side of [-1,1]){
    tube(g,thread,[[side*.166,2.94,.135],[side*.138,2.74,.155],[side*.13,2.52,.155],[side*.132,2.35,.154]],.006);
  }
  for(let i=0;i<4;i++)oval(g,lace,[0,2.49+i*.103,.174],[.014,.014,.009]);
  cyl(g, .055, .065, .2, 0, 3.14, 0, china, 14);
  box(g,.26,.26,.05,0,2.35,-.17,rustDark);
  cyl(g,.06,.06,.1,0,2.35,-.22,rust,14,[Math.PI/2,0,0]);
  arm(g,-1,reach);
  arm(g,1,false);
  for(const x of [-.905,.905])for(const z of [-2.405,2.405])datum(g,x,.00015,z,lining);
  return g;
}

for(const [id,reach] of [['lullaby-body',false],['lullaby-body-reach',true]]) {
  await writeProp({id,label:reach?'Lullaby · reaching doll':'Lullaby · aged linen dress',
    tags:['lullaby','doll','creature','nightgown',reach?'reach':'tall'],
    notes:'Front +Z. Existing 3.24 m neck, hand silhouettes, head offset [0,3.22,0] and crank offset [0,2.35,-0.3]. Swap body and reach on visible keys.',
    root:body(id,reach)});
}

function head() {
  const g=group('lullaby-head');
  // Wider temples and brow, shallow cheek planes, a small rounded chin, and slightly inset eye sockets.
  drape(g,porcelain,[
    [.040,.025,.042],[.072,.113,.114,.035],[.111,.163,.161,.025],[.153,.203,.207,.015],
    [.209,.240,.226,.008],[.267,.263,.249],[.304,.274,.251],[.348,.278,.245],
    [.397,.271,.249],[.447,.255,.242,-.005],[.495,.221,.207,-.009],[.540,.156,.164,-.006],
    [.572,.083,.095],[.5877,.001,.001],
  ],{folds:0});
  cyl(g,.073,.085,.06,0,.030,0,porcelain,18);
  for(const s of [-1,1]){
    const x=s*.117;
    oval(g,soot,[x,.351,.218],[.075,.071,.025],[0,s*.18,s*-.13]);
    oval(g,glaze,[x,.354,.237],[.047,.045,.015],[0,s*.14,0]);
    oval(g,iris,[x,.354,.250],[.027,.028,.012]);
    oval(g,pupil,[x,.354,.260],[.014,.016,.006]);
    oval(g,lace,[x-.006,.363,.264],[.0036,.0039,.002]);
    tube(g,soot,[[x-s*.044,.403,.231],[x,.419,.230],[x+s*.037,.406,.213]],.006,11);
    tube(g,fissure,[[x+s*.018,.300,.234],[x+s*.023,.267,.236],[x+s*.019,.230,.228],[x+s*.037,.187,.202]],.0054);
    tube(g,soot,[[x-s*.021,.307,.237],[x-s*.025,.275,.248],[x-s*.018,.252,.250]],.0041,10);
  }
  oval(g,porcelain,[0,.251,.237],[.036,.071,.042]);
  oval(g,porcelain,[0,.214,.263],[.040,.023,.028]);
  tube(g,mouth,[[-.042,.158,.206],[-.019,.165,.230],[0,.161,.239],[.024,.163,.228],[.043,.153,.207]],.0068,15);
  tube(g,mouth,[[-.034,.151,.214],[0,.143,.233],[.031,.150,.216]],.0054,11);
  tube(g,fissure,[[.073,.536,.151],[.026,.501,.192],[.060,.469,.222],[.022,.449,.232],[.033,.419,.246]],.0037,14);
  tube(g,fissure,[[.058,.467,.222],[.101,.463,.208],[.130,.444,.196]],.0025,10);
  tube(g,fissure,[[-.208,.264,.159],[-.178,.228,.182],[-.182,.206,.189],[-.149,.184,.181]],.0029,11);
  for(const x of [-.28,.28])for(const z of [-.28,.28])datum(g,x,.294,z,porcelain);
  return g;
}

await writeProp({id:'lullaby-head',label:'Lullaby · cracked porcelain face and amber eyes',
  tags:['lullaby','doll','head','porcelain','cracked'],
  notes:'Faces +Z, base at neck. Keep the episode’s existing separate dark hair, veil offsets and head turn.',root:head()});
// the crank: shaft out of the back (along −z), a long arm, a handle
{
  const g = group('lullaby-crank');
  cyl(g, 0.04, 0.04, 0.3, 0, 0, -0.15, rust, 10, [Math.PI / 2, 0, 0]);
  box(g, 0.07, 0.48, 0.05, 0, 0.21, -0.3, rustDark); cyl(g, 0.07, 0.07, 0.06, 0, 0, -0.3, rustDark, 10, [Math.PI / 2, 0, 0]);
  cyl(g, 0.045, 0.045, 0.3, 0, 0.42, -0.46, rust, 10, [Math.PI / 2, 0, 0]); cyl(g, 0.06, 0.06, 0.04, 0, 0.42, -0.61, rustDark, 10, [Math.PI / 2, 0, 0]);
  await writeProp({ id: 'lullaby-crank', label: 'Lullaby: rusty back crank', tags: ['lullaby', 'crank', 'rusty', 'handle'], notes: 'Shaft along −Z from the origin side; the arm points up. Spin it with spinAxis "z" and pivot [0, 0.07, 0.315] (the shaft end that meets the back).', root: g });
}

{
  const g=group('lullaby-veil');
  const fall=[
    [-.754,.50,.66,-.16],[-.57,.493,.521,-.164],[-.29,.416,.427,-.126],[-.04,.349,.359,-.064],
    [.17,.311,.312,-.027],[.30,.254,.268,-.005],[.38,.195,.196,-.009],
  ];
  drape(g,veil,fall,{start:.99,end:Math.PI*2-.99,folds:.113,waves:16,hem:.037});
  drape(g,lace,[[-.753,.501,.665,-.159],[-.725,.507,.672,-.159]],{start:.99,end:Math.PI*2-.99,folds:.116,waves:16,hem:.037});
  const rose=mat('Wilted ivory fabric petals','#e7d8b9',{rough:.91,glow:'#a39777',glowAmount:.14});
  const inner=mat('Muted ochre rosette centres','#a99979',{rough:.89});
  for(let i=0;i<11;i++){
    const a=-1.87+i*.375,x=Math.sin(a)*.252,z=Math.cos(a)*.238,y=.297+Math.cos(a)*.047;
    const pos=[x,y,z];
    for(let petal=0;petal<7;petal++){
      const phase=petal*2.39996,r=.012+petal*.0037;
      oval(g,rose,[pos[0]+Math.cos(phase)*r,pos[1]+Math.sin(phase)*r,pos[2]+.008],[.025,.013,.015],[0,a,phase],10);
    }
    oval(g,inner,[x,y,z+.018],[.011,.012,.01],[0,0,0],10);
  }
  for(const x of [-.505,.505])for(const z of [-1.005,1.005])datum(g,x,-.7998,z,inner);
  datum(g,0,.39989,0,inner);
  await writeProp({id:'lullaby-veil',label:'Lullaby · tulle veil and wilted floral crown',
    tags:['lullaby','veil','headwear','doll','flower crown'],
    notes:'Face open at +Z. Fits at the existing on-head offset [0,-0.5,0], h 1.2. Rear hem leaves the back crank accessible.',root:g});
}
