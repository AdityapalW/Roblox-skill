import * as T from 'three';
import { box, group, mat, mesh, mountLineup, sphere, type Point, type WardrobeParts } from '../npcs/lineup';
import { roster, type JobLook } from './roster';
import { apronHemMap, uniformMaps } from './uniform-textures';

const ivory=mat('#f0e9d9');
const ink=mat('#2c3037');
const gold=mat('#cbaa63');
const steel=mat('#b6b9b5');
const darkRubber=mat('#2d3134');

function cord(parent:T.Object3D,points:Point[],radius:number,material:T.Material){
  const path=new T.CatmullRomCurve3(points.map(point=>new T.Vector3(...point)));
  return mesh(parent,new T.TubeGeometry(path,28,radius,8),material,[0,0,0]);
}
function print(parent:T.Object3D,text:string,at:Point,width:number,height:number,color='#f4e9d4'){
  const canvas=document.createElement('canvas');
  canvas.width=512;
  canvas.height=144;
  const pen=canvas.getContext('2d');
  if(!pen) throw new Error('Wardrobe label canvas unavailable');
  pen.fillStyle=color;
  pen.font='bold 95px system-ui,sans-serif';
  pen.textAlign='center';
  pen.textBaseline='middle';
  pen.fillText(text,256,74,495);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  mesh(parent,new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({
    map,transparent:true,depthWrite:false,
  }),at);
}
function torus(parent:T.Object3D,radius:number,width:number,at:Point,material:T.Material){
  return mesh(parent,new T.TorusGeometry(radius,width,8,26),material,at);
}
function disc(parent:T.Object3D,radius:number,at:Point,material:T.Material){
  return mesh(parent,new T.CircleGeometry(radius,24),material,at);
}
function cap(head:T.Group,color:T.Material,label?:string){
  sphere(head,[.452,.136,.44],[0,.37,-.011],color);
  sphere(head,[.344,.030,.281],[0,.312,.309],color);
  if(label) print(head,label,[0,.395,.428],.212,.082);
}

function decorate({chest,head,sleeves}:WardrobeParts,look:JobLook){
  switch(look.job){
    case 'mayor': {
      disc(chest,.072,[.475,-.464,.366],gold);
      disc(chest,.045,[.475,-.464,.368],mat('#a82e42'));
      break;
    }
    case 'baker': {
      box(chest,[.957,.290,.037],[0,-.823,.365],apronHemMap('#e7e6de'),.019);
      const toque=mat('#f4f1e9');
      box(head,[.904,.176,.877],[0,.429,0],toque,.069);
      sphere(head,[.453,.181,.428],[0,.552,0],toque);
      for(let i=0;i<10;i++){
        const angle=i*Math.PI/5;
        sphere(head,[.144,.161,.135],[Math.sin(angle)*.345,.579,Math.cos(angle)*.305],toque);
      }
      break;
    }
    case 'teacher': {
      const lanyard=mat('#594868');
      cord(chest,[[-.217,.637,.369],[-.142,.337,.411],[0,.176,.416],[.139,.336,.416],[.217,.642,.371]],.011,lanyard);
      box(chest,[.155,.137,.027],[0,.124,.424],ivory,.012);
      print(chest,'STAFF',[0,.125,.44],.132,.052,'#4f3d56');
      const book=group(sleeves[0],'lesson-book',[-.041,-1.028,.412]);
      book.rotation.z=.13;
      box(book,[.33,.52,.113],[0,0,0],mat('#654a76'),.013);
      box(book,[.285,.477,.081],[.014,0,.009],ivory,.005);
      box(book,[.332,.510,.028],[0,0,.062],mat('#654a76'),.011);
      print(book,'NOTES',[0,.09,.078],.222,.071);
      break;
    }
    case 'custodian': {
      const keyring=group(chest,'utility-keys',[-.492,-.54,.392]);
      torus(keyring,.049,.008,[0,0,0],steel);
      for(const x of [-.022,.013,.045]){
        box(keyring,[.025,.103,.012],[x,-.079,.009],steel,.004).rotation.z=x*4;
      }
      box(chest,[.201,.266,.141],[.578,-.526,.366],ink,.025);
      break;
    }
    case 'doctor': {
      const coat=mat('#e9e9e3');
      for(const side of [-1,1]){
        box(chest,[.506,.328,.663],[side*.404,-.785,0],coat,.026);
      }
      const tube=mat('#273744');
      cord(chest,[[-.253,.633,.388],[-.186,.376,.418],[.013,.222,.429],[.185,.294,.428],
        [.254,.561,.402],[.233,.634,.383]],.014,tube);
      cord(chest,[[.016,.225,.429],[-.032,.056,.431],[-.116,-.062,.424]],.014,tube);
      disc(chest,.051,[-.116,-.062,.427],steel);
      break;
    }
    case 'construction': {
      const hardhat=mat('#e5b92e');
      sphere(head,[.475,.223,.432],[0,.399,-.015],hardhat);
      sphere(head,[.507,.040,.500],[0,.342,.026],hardhat);
      box(head,[.104,.086,.554],[0,.536,-.015],hardhat,.029);
      break;
    }
    case 'mail': {
      cap(head,mat('#345279'),'MAIL');
      const strap=group(chest,'satchel-strap',[.005,.119,.384]);
      strap.rotation.z=-.78;
      box(strap,[1.671,.108,.039],[0,0,0],ink,.016);
      const satchel=group(chest,'mail-satchel',[.774,-.525,.136]);
      box(satchel,[.383,.421,.433],[0,0,0],mat('#354968'),.056);
      box(satchel,[.370,.102,.448],[0,.12,0],ink,.018);
      box(satchel,[.087,.067,.024],[0,.094,.236],steel,.005);
      break;
    }
    case 'lifeguard': {
      cord(chest,[[-.165,.677,.373],[-.094,.423,.385],[0,.239,.389],[.100,.430,.384],[.159,.671,.373]],.008,ink);
      box(chest,[.068,.103,.032],[0,.208,.407],gold,.009);
      const float=group(chest,'rescue-float',[.655,-.251,.477]);
      float.rotation.z=-.34;
      const red=mat('#d34939');
      box(float,[.221,.752,.239],[0,0,0],red,.080);
      print(float,'RESCUE',[0,0,.123],.190,.088);
      break;
    }
    case 'ranger': {
      const felt=mat('#6e6049');
      sphere(head,[.602,.048,.567],[0,.343,.004],felt);
      sphere(head,[.389,.208,.394],[0,.428,-.008],felt);
      sphere(head,[.392,.043,.399],[0,.393,-.007],darkRubber);
      break;
    }
  }
}
mountLineup(roster,decorate,uniformMaps);
