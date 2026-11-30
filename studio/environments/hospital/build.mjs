import {T, bake, box, cyl, group, materials, mesh, soft, wall, writeSet} from '../set-kit.mjs';
import {embedSurfaceTextures, projectSurfaceUVs} from './surfaces.mjs';

const scene = new T.Scene();
const shell = group('Patient room', scene);
const equipment = group('Bedside equipment', scene);
const fixtures = group('Window and furnishings', scene);
const bed = group('Hospital bed', undefined, [-.5,0,-.36]);
const mat = materials();
const plaster = mat('Warm white walls','#ebe8de');
const teal = mat('Sea glass wainscot','#86aca6');
const trim = mat('Off-white powder coat','#e3e9e5',{rough:.43});
const grout = mat('Floor joints','#a5afac');
const tiles = ['#b6c4bf','#b9c7c3','#bfcbc7'].map((color,i)=>mat('Vinyl tile '+i,color));
const steel = mat('Brushed metal','#9eacaf',{metal:.55,rough:.34});
const rubber = mat('Caster rubber','#333e42');
const fabric = mat('Pale linen','#f4f1e8');
const green = mat('Sage blanket','#699d8c');
const greenHem = mat('Folded blanket edge','#83ada0');
const oak = mat('Light oak laminate','#c49c74');
const diffuser = mat('Ceiling light','#f5fcf6',{glow:'#e7fff4',glowAmount:.72});
const sky = mat('Frosted window','#b9dae6',{glow:'#9ccfe5',glowAmount:.52});
const glass = mat('IV bag','#cbe4df',{opacity:.62,rough:.24});
const screen = mat('Monitor screen','#152c2b',{glow:'#244c3c',glowAmount:.24});
const signal = mat('Monitor trace','#91eb9d',{glow:'#83ec8c',glowAmount:1.15});

box(shell,6.75,.18,5.9,0,-.09,0,grout);
for(let x=0;x<10;x++)for(let z=0;z<9;z++){
  box(shell,.644,.021,.624,(x-4.5)*.65,.005,(z-4)*.63,tiles[(x*7+z*3+x*z)%3]);
}
box(shell,6.75,.18,5.9,0,3.34,0,plaster);
wall(shell,'x',-2.9,-3.3,3.3,0,3.25,.17,plaster,[[.72,2.91,1,2.75]]);
wall(shell,'z',-3.3,-2.9,2.9,0,3.25,.17,plaster);
wall(shell,'z',3.3,-2.9,2.9,0,3.25,.17,plaster,[[1.26,2.66,0,2.43]]);
wall(shell,'x',2.9,-3.3,3.3,0,3.25,.17,plaster);
box(shell,6.58,1.06,.034,0,.55,-2.791,teal);
box(shell,.034,1.06,5.72,-3.19,.55,0,teal);
box(shell,.034,1.06,3.98,3.19,.55,-.79,teal);
box(shell,6.55,.11,.047,0,.075,-2.76,trim);
box(shell,.047,.11,5.69,-3.16,.075,0,trim);
for(const x of [-1.25,1.25]){
  box(shell,1.66,.065,.49,x,3.19,-.1,trim);
  box(shell,1.48,.025,.37,x,3.148,-.1,diffuser);
}

// Window, sill, pane dividers and a partially drawn privacy curtain.
box(fixtures,2.19,1.75,.04,1.815,1.875,-2.96,sky);
for(const x of [.72,1.815,2.91])box(fixtures,.065,1.84,.21,x,1.875,-2.85,trim);
for(const y of [1,2.75])box(fixtures,2.29,.062,.22,1.815,y,-2.85,trim);
box(fixtures,2.38,.075,.32,1.815,.97,-2.77,oak);
const curtain = mat('Muted teal privacy curtain','#639088',{side:T.DoubleSide});
box(fixtures,.055,.075,3.15,1.24,3.05,.17,steel);
const curtainShape = new T.PlaneGeometry(.73,2.22,44,6);
const curtainPoints = curtainShape.attributes.position;
for(let i=0;i<curtainPoints.count;i++){
  curtainPoints.setZ(i,Math.sin(curtainPoints.getX(i)*59)*.04);
}
curtainShape.computeVertexNormals();
mesh(fixtures,curtainShape,curtain,[1.24,1.9,1.32],[0,Math.PI/2,0]);
for(const z of [1.26,2.66])box(fixtures,.18,2.49,.063,3.25,1.24,z,trim);
box(fixtures,.18,.072,1.48,3.25,2.45,1.96,trim);
soft(fixtures,.68,.82,.54,-2,.43,-2.22,oak,.025);
for(const y of [.36,.64]){
  box(fixtures,.60,.23,.035,-2,y,-1.93,trim);
  box(fixtures,.24,.029,.062,-2,y+.05,-1.89,steel);
}
soft(fixtures,.62,.11,.63,2.47,.5,-1.91,teal,.045);
soft(fixtures,.62,.62,.10,2.47,.83,-2.22,teal,.04);
for(const x of [2.22,2.72])for(const z of [-2.16,-1.67])box(fixtures,.041,.46,.044,x,.24,z,steel);

// The separate bed can be positioned for patient and visitor shots.
soft(bed,1.24,.12,2.55,0,.73,0,steel,.045);
soft(bed,1.18,.19,2.39,0,.89,0,fabric,.088);
soft(bed,1.11,.077,1.42,0,1.006,.43,green,.035);
soft(bed,1.12,.031,.21,0,1.048,-.17,greenHem,.013);
soft(bed,.77,.15,.43,0,1.016,-.79,fabric,.07,[-.13,0,0]);
for(const z of [-1.24,1.24]){
  soft(bed,1.28,.37,.105,0,z<0?.98:.91,z,trim,.047);
  box(bed,.95,.1,.032,0,z<0?1.02:.95,z+(z<0?-.059:.059),teal);
}
for(const x of [-.53,.53]){
  for(const z of [-.63,.23]){
    cyl(bed,.027,.027,.28,x,1.03,z,steel,12);
  }
  for(const y of [1.04,1.17])soft(bed,.068,.068,.97,x,y,-.20,trim,.033);
  for(const z of [-.85,.85]){
    box(bed,.085,.50,.085,x,.39,z,steel);
    cyl(bed,.093,.093,.063,x,.108,z,rubber,16,[0,0,Math.PI/2]);
  }
}
soft(bed,.58,.16,1.53,0,.4,0,trim,.045);

const rail = group('Medical headwall', equipment);
soft(rail,3.24,.37,.11,-.47,1.67,-2.75,trim,.041);
for(const x of [-1.86,-1.63,.38,.59,.81]){
  box(rail,.123,.144,.025,x,1.66,-2.68,teal);
  cyl(rail,.027,.027,.023,x,1.66,-2.66,rubber,12,[Math.PI/2,0,0]);
}
soft(equipment,.71,.44,.13,.65,1.98,-2.30,trim,.041);
box(equipment,.61,.33,.032,.65,1.99,-2.224,screen);
box(equipment,.16,.19,.29,.65,1.68,-2.48,steel);
const trace = [[.39,1.98],[.51,1.98],[.55,2.04],[.59,1.91],[.63,2.12],[.68,1.98],[.76,1.98],[.80,2.01],[.83,1.98],[.9,1.98]];
for(let i=1;i<trace.length;i++){
  const [a,b]=trace[i-1], [x,y]=trace[i];
  box(equipment,Math.hypot(x-a,y-b),.013,.009,(x+a)/2,(y+b)/2,-2.203,signal,[0,0,Math.atan2(y-b,x-a)]);
}
const pole = group('IV stand', equipment, [-1.54,0,-1.42]);
cyl(pole,.022,.033,2.13,0,1.09,0,steel,14);
for(let i=0;i<5;i++){
  const leg = group('Caster arm',pole,[0,0,0],i*Math.PI*2/5);
  box(leg,.059,.047,.34,0,.087,.15,steel);
  cyl(leg,.047,.047,.04,0,.049,.31,rubber,12,[0,0,Math.PI/2]);
}
box(pole,.39,.028,.031,0,2.16,0,steel);
soft(pole,.175,.30,.075,.14,1.94,0,glass,.035);
cyl(pole,.014,.014,.09,.14,2.10,0,steel,12);
const line = new T.CatmullRomCurve3([[.14,1.79,0],[.18,1.46,.03],[.15,1.25,.09],[.4,1.2,.10]].map(p=>new T.Vector3(...p)));
mesh(pole,new T.TubeGeometry(line,20,.009,8,false),glass);

projectSurfaceUVs(scene);
projectSurfaceUVs(bed);
bake(scene);
const output = await writeSet({
  dir:'hospital',Name:'Hospital',id:'hospital',scene,lighting:'Daylight',
  props:[{name:'Hospital bed',file:'HospitalBed.gltf',node:bed,notes:'Move independently for patient and visitor shots.'}],
  cameras:[
    ['Room wide',[-2.86,1.91,2.42],[-.2,1.23,-.9],22],
    ['Bedside',[1.13,1.45,.67],[-.54,1.04,-.75],28],
    ['Patient pillow',[.86,1.5,-1.42],[-.52,1.06,-.97],36],
    ['Bed foot',[-.4,1.42,2.4],[-.48,1.05,-1.09],32],
  ],
  lights:[
    ['Window fill',[1.8,2.3,-2.52],'#daefff',24],
    ['Ceiling fill',[-1.2,2.94,.18],'#f5fff8',22],
  ],
  spots:{patientPillow:[-.5,1.09,-1.15],visitor:[.56,0,.18],bedFoot:[-.47,0,1.54]},
  notes:'Single-patient room with a separately placeable hospital bed, an IV stand, a vital-sign monitor and a privacy curtain.',
});
await embedSurfaceTextures(output);
