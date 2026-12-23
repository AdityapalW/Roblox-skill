// Painted on the same 512 square as the classic expressions. Transparent outside the features.
export const reactions = ['gasp','caught','smitten','tease','panic','bracing','beaming'];
export function paintReaction(g, name) {
  const ink='#1c101a', white='#fffcf4';
  function oval(x,y,w,h,c=ink){
    g.beginPath(); g.ellipse(x,y,w,h,0,0,2*Math.PI); g.fillStyle=c; g.fill();
  }
  function stroke(path,width=14,color=ink){
    g.lineCap='round'; g.lineJoin='round'; g.strokeStyle=color; g.lineWidth=width;
    g.stroke(new Path2D(path));
  }
  function fill(path,color){
    g.fillStyle=color; g.fill(new Path2D(path));
  }
  for(const sign of [-1,1]){
    g.save(); g.translate(256+sign*88,233); g.scale(sign,1);
    if(name==='tease'){
      fill('M-62 -20 Q0 -51 64 -22 L44 24 Q0 36 -53 17Z',white);
      oval(-9,0,30,31);
      stroke('M-56 -20 Q0 -47 68 -27 L80 -35',17);
      stroke('M-43 -76 Q0 -106 51 -85',11);
    } else if(name==='bracing'||name==='beaming'){
      stroke(name==='bracing'?'M-46 -4 Q0 48 49 -12':'M-47 13 Q0 -58 51 16',21);
    } else {
      const wide=name==='panic'||name==='gasp';
      if(wide) oval(0,0,58,67,white);
      oval(0,0,wide?19:37,wide?32:59);
      if(!wide){oval(9,-27,13,17,white);oval(-13,22,7,8,white);}
      stroke(name==='caught'||name==='panic'?'M-43 -107 Q3 -76 48 -81':'M-42 -83 Q0 -119 49 -89',12);
    }
    g.restore();
  }
  if(name==='beaming'||name==='tease'){
    const mouth='M166 342 Q256 356 346 330 Q330 433 250 423 Q188 414 166 342Z';
    fill(mouth,'#831935'); g.save(); g.clip(new Path2D(mouth));
    oval(259,426,70,34,'#ff8594'); oval(241,335,119,34,white); g.restore(); stroke(mouth,13);
  } else if(name==='panic'){
    const teeth='M175 388 Q198 304 326 361 L339 395 Q240 367 175 388Z';
    fill(teeth,white); stroke(teeth,13);
  } else if(name==='smitten') stroke('M193 351 Q251 418 322 341',15);
  else if(name==='caught') {oval(255,366,32,19);oval(255,369,20,7,white);}
  else {oval(256,373,48,63);oval(256,385,29,35,'#ed5462');}
}
