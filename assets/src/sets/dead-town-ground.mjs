import { T, mat, block, box, mesh } from '../../../tools/asset-kit.mjs';

const smooth = (start,end,value) => T.MathUtils.smoothstep(value,start,end);
const routeMarks = [[-4.6,-30],[4.4,-35],[-3.6,-42]];

export function forestGrade(x,z) {
  const edge = smooth(1.25,6.4,Math.abs(x)) * smooth(5,11,-z) * (1-smooth(53,57,-z));
  const clearing = smooth(4,9,Math.hypot(x,z+24));
  const mark = Math.min(1,...routeMarks.map(([px,pz]) => smooth(1.4,3.8,Math.hypot(x-px,z-pz))));
  const waves = .59*Math.sin(x*.29+z*.124)+.39*Math.cos(z*.42-x*.31)+.13*Math.sin(x*.89+z*.76);
  const banks = .64*Math.exp(-(((x+5.7)/2.6)**2))*(.5+.5*Math.cos((z+17)*.29));
  return edge*clearing*mark*(waves+banks);
}

function ribbon(g, width, z0, z1, matl, y, center, slices) {
  const pos=[], uv=[], indices=[];
  for (let i=0;i<=slices;i++) {
    const t=i/slices,z=T.MathUtils.lerp(z0,z1,t);
    const x=center(t,z);
    pos.push(x-width/2,y,z,x+width/2,y,z);
    uv.push(0,1-t,1,1-t);
    if(i>0) {
      const k=(i-1)*2;
      indices.push(k,k+2,k+1,k+1,k+2,k+3);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  mesh(g,geo,matl);
}

export function buildGround(g, moss, rr, rnd) {
  const ground=new T.PlaneGeometry(160,128,160,128);
  ground.rotateX(-Math.PI/2); ground.translate(0,0,7);
  const p=ground.getAttribute('position'), uv=ground.getAttribute('uv');
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),z=p.getZ(i);
    p.setY(i,forestGrade(x,z));
    uv.setXY(i,x/5,z/5);
  }
  ground.computeVertexNormals();
  mesh(g,ground,moss);
  const tracks=mat('art:dead-town-tracks','#756444',{opacity:.99});
  const forestTrail=mat('art:dead-town-trail','#56493a',{opacity:.99});
  const center=t=>Math.sin(t*2.3)*1.25+t*t*.75;
  ribbon(g,3.8,41.3,68,tracks,.014,center,64);
  ribbon(g,2.75,-56.4,-5.4,forestTrail,.018,(_t,z)=>Math.sin(z*.24)*.11,88);

  // Fine tapered blades break up the track margins, verge, and distant ground sheet.
  const batches=[[],[],[]];
  for(let i=0;i<4590;i++) {
    const z=i<1250?rr(39,64):rr(-56,-5), within=z>38;
    const t=(z-41.3)/26.7;
    const side=rnd()<.5 ? -1 : 1;
    const x=within ? center(Math.max(0,t))+rr(-7.7,7.7) :
      side*(rnd()<.72 ? rr(1.64,4.7) : rr(4.7,18));
    if(within && z>41.4 && Math.abs(Math.abs(x-center(t))-1.02)<.19 && rnd()>.08) continue;
    if(!within && (Math.abs(x)<1.7 || Math.hypot(x,z+24)<3.5 ||
      routeMarks.some(([px,pz])=>Math.hypot(x-px,z-pz)<1.2))) continue;
    const color=batches[Math.floor(rr(0,3))];
    const y=within ? .008 : forestGrade(x,z)+.01;
    const h=within?rr(.08,.28):rr(.075,.37);
    for(let j=0;j<5;j++) {
      const a=rr(0,6.28),vx=Math.sin(a),vz=Math.cos(a),r=rr(.013,.12);
      const dx=x+vx*r,dz=z+vz*r,w=rr(.009,.032),top=rr(.46,1)*h,lean=rr(.05,.18);
      color.push(dx+vz*w,y,dz-vx*w,dx-vz*w,y,dz+vx*w,dx+vx*lean,y+top,dz+vz*lean);
    }
  }
  batches.forEach((vertices,i)=>{
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(vertices.length/3*2),2));
    geo.computeVertexNormals();
    mesh(g,geo,mat('dead-town-grass-'+i,['#354c26','#4b6430','#647640'][i],{side:T.DoubleSide}));
  });
}

export function addForestUnderstory(dressing,trees,rr,rnd) {
  for (const [x,z] of trees) {
    if(Math.abs(x)>23) continue;
    for(let j=0;j<4;j++) {
      const a=rr(0,6.28),r=rr(.24,1.17),px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r;
      if(Math.abs(px)<1.72 || Math.hypot(px,pz+24)<3.55 ||
        routeMarks.some(([mx,mz])=>Math.hypot(px-mx,pz-mz)<1.35)) continue;
      const y=forestGrade(px,pz);
      if(j===0) dressing.rubble(px,y,pz,rr(.24,.53),mat('art:dead-town-moss','#4c6132'));
      else dressing.shrub(px,y,pz,rr(.44,.81),34);
    }
  }
  for(let i=0;i<176;i++) {
    const z=rr(-55,-7),x=(rnd()>.5 ? 1 : -1)*rr(1.85,8.7);
    if(Math.hypot(x,z+24)<3.55 ||
      routeMarks.some(([mx,mz])=>Math.hypot(x-mx,z-mz)<1.35)) continue;
    const y=forestGrade(x,z), spread=rr(.2,.5);
    for(let j=0;j<7;j++) {
      const yaw=j*2.4+rr(-.3,.3),h=rr(.18,.39);
      for(let k=1;k<=5;k++) {
        const t=k/5,px=x+Math.cos(yaw)*spread*t,pz=z+Math.sin(yaw)*spread*t;
        const lift=.066+Math.sin(t*2.5)*h;
        dressing.leaf(px,y+lift,pz,rr(.053,.093)*(1.34-t*.63),j%4,yaw+Math.PI/2,.52);
      }
    }
  }
}

export function buildFence(g,dressing) {
  const steel=mat('fence-steel','#676d61',{rough:.68,metal:.32});
  const cutSteel=mat('fence-cut-steel','#8b8774',{rough:.63,metal:.51});
  for(let x=-45;x<=45;x+=3) if(x!==0) block(g,.087,2.6,.087,x,0,40,steel);
  const opening=(x,y)=> {
    const center=.08+y*.14, edge=.83-y*.27+Math.sin(y*33)*.045+Math.sin(y*56+1)*.04;
    return y<1.13+Math.sin(x*24)*.065 && Math.abs(x-center)<edge;
  };
  const wires=[];
  function wire(ax,ay,az,bx,by,bz,w) {
    const dx=bx-ax,dy=by-ay,length=Math.hypot(dx,dy)||1;
    const ux=-dy/length*w,uy=dx/length*w;
    wires.push(ax+ux,ay+uy,az,bx+ux,by+uy,bz,ax-ux,ay-uy,az,
      ax-ux,ay-uy,az,bx+ux,by+uy,bz,bx-ux,by-uy,bz);
  }
  for(let x=-43.5;x<=43.5;x+=3) {
    box(g,2.98,.055,.055,x,2.56,40,steel);
    if(Math.abs(x)>2) box(g,2.98,.044,.044,x,.078,40,steel);
    else box(g,2.04,.044,.044,Math.sign(x)*1.98,.078,40,steel);
    for(const sign of [-1,1]) for(let i=-29;i<=64;i++) {
      const start=i*.141,dy=2.445;
      const low=Math.max(0,sign===1?-start/dy:(start-2.99)/dy);
      const high=Math.min(1,sign===1?(2.99-start)/dy:start/dy);
      if(low>=high) continue;
      const sx=x-1.495+start+sign*dy*low,ex=x-1.495+start+sign*dy*high;
      const sy=.085+dy*low,ey=.085+dy*high;
      if(Math.abs(x)>2 || Math.min(Math.abs(sx),Math.abs(ex))>1.2 && sx*ex>0) {
        wire(sx,sy,40,ex,ey,40,.0062);
        continue;
      }
      const steps=Math.ceil((ey-sy)/.044);
      let segment=null, previous=null;
      for(let j=0;j<=steps;j++) {
        const t=j/steps, px=T.MathUtils.lerp(sx,ex,t),py=T.MathUtils.lerp(sy,ey,t);
        const point=[px,py,40];
        if(!opening(px,py)) {
          if(!segment && previous) {
            const hook=[px+sign*.031,py-.038,40.071];
            dressing.stem(point,hook,.009,.006,cutSteel);
          }
          segment ??= point;
        } else if(segment) {
          if(Math.hypot(previous[0]-segment[0],previous[1]-segment[1])>.001) wire(...segment,...previous,.0062);
          dressing.stem(previous,[previous[0]+sign*.035,previous[1]+.017,39.933],.009,.006,cutSteel);
          segment=null;
        }
        previous=point;
      }
      if(segment && Math.hypot(ex-segment[0],ey-segment[1])>.001) wire(...segment,ex,ey,40,.0062);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(wires,3));
  geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(wires.length/3*2),2));
  geo.computeVertexNormals();
  mesh(g,geo,mat('fence-chain-link','#666a60',{side:T.DoubleSide,metal:.28}));
}
