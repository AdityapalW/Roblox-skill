import {T,group,box,ball,rod,mat,glow,artSlot} from '../../props/one-call/kit.js';
const root=group(null,'Gag Rooms'),rooms=[],cameras=[],spots={};
function room(name,x,color){const g=group(root,name,x,0,0);box(g,'#c6a17b',5.6,.10,5,0,-.05,0);box(g,color,5.6,3.5,.14,0,1.75,-2.5);box(g,color,.14,3.5,5,-2.8,1.75,0);box(g,'#eee5d3',5.5,.12,.06,0,.06,-2.4);rooms.push(g);return g;}
function bed(g,color){box(g,'#e7d5b8',1.75,.47,2.9,-1.2,.235,-.4);box(g,'#f2eadc',1.73,.22,2.85,-1.2,.58,-.4);box(g,color,1.76,.12,2.05,-1.2,.74,0);box(g,'#f9f0df',1.35,.20,.60,-1.2,.78,-1.40);box(g,'#a67959',1.9,1.13,.12,-1.2,.565,-1.95);}
function windowUnit(g){box(g,'#f1ddbd',1.85,1.83,.12,.7,2.1,-2.38);box(g,'#203e65',1.65,1.63,.02,.7,2.1,-2.30);ball(g,glow('#e5eff1'),.40,.40,.025,1.12,2.50,-2.28);for(const x of [-.2,1.6])box(g,'#eee5d3',.10,1.85,.10,x,2.10,-2.25);box(g,'#eee5d3',1.85,.08,.1,.7,2.1,-2.24);}
const pink=room('Pink kid bedroom',-10.5,'#c78eae');bed(pink,'#9d6ca2');windowUnit(pink);artSlot(pink,'kid-poster-1.png',.72,1.05,-1.8,2.25,-2.40);artSlot(pink,'happy-10th-bunting.png',3.0,.48,-.2,3.15,-2.40);
const orange=room('Orange kid bedroom',-3.5,'#d5945b');bed(orange,'#4f9695');windowUnit(orange);artSlot(orange,'kid-poster-2.png',.72,1.05,-1.8,2.25,-2.40);
const prison=room('Prison cell corner',3.5,'#929ba1');box(prison,'#6d7a81',5.5,.014,5,0,.01,0);
for(let y=0;y<7;y++){box(prison,'#5f6b72',5.5,.025,.015,0,.25+y*.47,-2.418);for(let x=0;x<8;x++)box(prison,'#5f6b72',.018,.45,.015,-2.5+x*.72+(y%2)*.36,.48+y*.47,-2.414);}
box(prison,'#435461',1.7,.12,2.75,-1.1,.57,-.40);box(prison,'#a2b1b3',1.68,.14,2.70,-1.1,.71,-.40);box(prison,'#d6d9d0',1.2,.14,.55,-1.1,.86,-1.36);for(const x of [-1.76,-.44])for(const z of [-1.5,.6])box(prison,'#435461',.07,.51,.07,x,.255,z);
for(let x=0;x<7;x++)box(prison,'#495761',.065,3.1,.07,.2+x*.38,1.55,1.4);for(const y of [.1,2.8])box(prison,'#495761',2.55,.08,.08,1.35,y,1.4);
const deck=room('Sunny luxury sundeck',10.5,'#c9e7ed');deck.children[1].visible=false;deck.children[2].visible=false;box(deck,'#f6eedb',5.6,.06,5,0,.03,0);for(let x=0;x<12;x++)box(deck,'#c5c8bc',.015,.008,5,-2.6+x*.47,.065,0);
box(deck,'#4eabbc',7,.04,7,0,-.17,-5.7);box(deck,'#87cada',7,3.9,.04,0,1.7,-8.8);box(deck,'#3f9fb5',7,2.4,.035,0,.6,-5.0);for(let x=0;x<9;x++)box(deck,'#f1f2e3',.07,1.2,.07,-2.6+x*.65,.66,-2.12);box(deck,'#f1f2e3',5.5,.08,.10,0,1.26,-2.12);
const lounge=group(deck,'Lounge chair',-.85,0,-.1);box(lounge,'#f4ead6',1.65,.17,2.55,0,.51,0);box(lounge,'#e1cc7e',1.52,.10,1.52,0,.64,.3);box(lounge,'#f4ead6',1.65,1.04,.16,0,1.03,-1.05).rotation.x=-.30;for(const x of [-.65,.65])for(const z of [-.9,.9])box(lounge,'#819ca4',.07,.42,.07,x,.21,z);
box(deck,'#306d77',1.10,.64,.10,1.6,1.7,-2.02);artSlot(deck,'lemonade-empire-logo.png',.99,.53,1.6,1.7,-1.96);
for(const [i,g] of rooms.entries()){const x=g.position.x;const target=[x-.45,1.45,-.55];cameras.push([g.name,i===3?[x+1.5,2.2,4.3]:[x+1.8,2.2,4.5],i===3?[x+.3,1.4,-.55]:target,22]);spots[g.name]={actor:[x+.3,0,-.15],bedside:[x+.2,0,-1.2]};}
window.environment={root,cameras,spots,lighting:'Daylight',lights:[]};
