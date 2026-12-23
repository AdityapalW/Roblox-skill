// Separate portraits on the rig's existing face plane. Mouth frames never repaint the expression differently.
import * as T from 'three';
const textures = new Map();
export function portraitFace(fit, mood, t, blush, blink, flush=0) {
  const lash = fit.whiteLashes ? '#fafaff' : '#34172c';
  const cashier = fit.portrait === 'cashier';
  const maya = cashier || fit.portrait === 'maya';
  const word = fit.speech.find(([a,b]) => t >= a && t < b);
  const phase = word ? (t-word[0])/(word[1]-word[0]) : 0;
  const mouth = phase > 0.07 && phase < 0.87 ? (phase < 0.48 ? 2 : 1) : 0;
  flush = Math.round(Math.min(1,Math.max(0,flush||0))*10)/10;   // ep14 (opt-in): rising flush, 0..1 in tenths
  const key = [fit.portrait,lash,mood,!!blush,blink,mouth].join('/') + (flush ? '/f'+flush : '');
  if (textures.has(key)) return textures.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const g = canvas.getContext('2d');
  const ink = maya ? '#34172c' : '#201521';
  const white = '#fffdfa';
  function fill(path, color) {
    g.fillStyle = color;
    g.fill(new Path2D(path));
  }
  function line(path, width, color=ink) {
    g.lineCap='round'; g.lineJoin='round'; g.lineWidth=width;
    g.strokeStyle=color; g.stroke(new Path2D(path));
  }
  function oval(x,y,w,h,color=ink) {
    g.beginPath(); g.ellipse(x,y,w,h,0,0,Math.PI*2);
    g.fillStyle=color; g.fill();
  }
  function star(x,y,r) {
    g.save(); g.translate(x,y); g.scale(r,r);
    fill('M0 -1 Q.1 -.1 1 0 Q.1 .1 0 1 Q-.1 .1 -1 0 Q-.1 -.1 0 -1',white);
    g.restore();
  }
  const alarm = ['gasp','panic','o'].includes(mood);
  const shy = ['worried','caught'].includes(mood);
  const sweet = mood==='smitten';
  const joy = ['happy','beaming'].includes(mood);
  const tease = mood==='tease';
  const closed = blink || joy || mood==='bracing';
  if(flush) {   // the face reddens as the tension rises: a warm wash over the face, cheeks that grow, and blush lines near the top
    const wash = g.createRadialGradient(256,330,30,256,330,250);
    wash.addColorStop(0,`rgba(255,72,98,${(0.34*flush).toFixed(3)})`); wash.addColorStop(1,'rgba(255,72,98,0)');
    g.fillStyle = wash; g.fillRect(0,0,512,512);
    for(const side of [-1,1]) {
      g.save(); g.translate(256+side*(maya?125:118),316); g.scale(1,0.55);
      const r = 62+44*flush, rose = g.createRadialGradient(0,0,8,0,0,r);
      rose.addColorStop(0,`rgba(252,62,96,${(0.3+0.55*flush).toFixed(3)})`); rose.addColorStop(1,'rgba(252,62,96,0)');
      g.fillStyle = rose; g.fillRect(-r,-r,2*r,2*r); g.restore();
    }
  }
  for(const side of [-1,1]) {
    g.save();
    g.translate(256+side*(maya?101:94),225);
    g.scale(side,1);
    if(blush || maya || flush>=0.7) {
      g.save(); g.translate(24,91); g.scale(1,0.51);
      const rose = g.createRadialGradient(0,0,10,0,0,76);
      rose.addColorStop(0,blush?'#fc4968e8':'#ff7a8955');
      rose.addColorStop(1,'#ff697b00');
      oval(0,0,76,76,rose); g.restore();
      if(blush || flush>=0.7) for(let i=0;i<3;i++) line('M'+(3+i*18)+' 103 l10 -21',5,'#c52f54');
    }
    if(maya) {
      // Plum lashes, pale sclera, violet irises and a luminous lower crescent.
      if(cashier && sweet && !blink) {
        const lid='M-69 17 Q-13 -38 65 0 Q26 37 -69 17Z';
        fill(lid,'#fff1ed');
        g.save(); g.clip(new Path2D(lid));
        oval(-8,-3,36,34,'#844153'); oval(-9,-5,19,23,ink);
        oval(-10,18,21,6,'#e9989a'); oval(-side*19,4,7,6,white);
        g.restore();
        line('M-69 17 Q-20 -33 65 0 L83 -11',12);
        line('M36 17 L58 11 M57 6 L76 3',4);
        if(side===1) oval(59,40,4,4,ink);
      } else if(closed || (tease && side===1)) {
        line(joy||tease?'M-58 18 Q-3 -65 59 8 L78 0':'M-55 2 Q0 50 63 0 L76 -12',17,lash);
      } else {
        g.save();
        if(tease) g.scale(1,0.77);
        if(alarm) g.scale(1.04,1.09);
        const contour='M-69 14 C-74 -95 59 -109 69 -21 C85 83 -54 99 -69 14Z';
        fill(contour,white);
        g.save(); g.clip(new Path2D(contour));
        g.translate(-side*(shy?14:6),shy?9:0);
        if(alarm) g.scale(0.74,0.8);
        const iris = g.createLinearGradient(0,-60,0,66);
        iris.addColorStop(0,'#160e32'); iris.addColorStop(0.52,'#542785');
        iris.addColorStop(1,'#f39be3');
        oval(0,0,57,75,ink); oval(0,0,51,69,iris);
        oval(0,-9,30,52,'#190f31');
        line('M-30 43 Q-6 67 28 43',7,'#ffc3ee');
        oval(-side*22,-31,17,21,white);
        oval(side*23,18,9,9,white);
        if(sweet) star(0,15,23);
        g.restore();
        line('M-69 12 C-75 -87 35 -96 68 -31 L81 -52',16,lash);
        fill('M48 -55 Q76 -40 95 -54 L67 -13Z',lash);
        line('M47 49 Q59 41 64 29',6,lash);
        g.restore();
      }
      line(shy?'M-48 -115 Q0 -84 49 -94':alarm?'M-46 -103 Q-10 -143 54 -113':tease?'M-40 -82 Q0 -112 52 -98':'M-43 -91 Q4 -118 47 -94',10,'#69333d');
    } else {
      if(closed) {
        line(joy?'M-49 14 Q-2 -62 53 12':'M-51 -4 Q0 43 54 -6',19);
      } else if(alarm) {
        oval(0,0,64,73,ink); oval(0,0,56,65,white);
        oval(-side*7,0,17,27); oval(-side*12,-11,6,7,white);
      } else {
        oval(0,2,shy?35:31,shy?54:48);
        oval(-side*10,-17,11,14,white);
        if(sweet) star(7,20,12);
      }
      line(alarm?'M-50 -101 Q0 -143 53 -91':shy?'M-46 -113 Q-12 -72 54 -79':sweet?'M-41 -80 Q0 -107 48 -75':'M-42 -77 Q2 -91 48 -74',18);
      if((mood==='panic'||mood==='caught') && side===1) {
        fill('M76 23 Q30 96 76 98 Q119 95 76 23','#72d8ff');
        line('M65 67 l-1 10',6,white);
      }
    }
    g.restore();
  }
  // Hold the same eyes and brows across all three articulation shapes.
  g.translate(256,maya?366:371);
  g.scale(maya?0.78:1,1);
  if(cashier && sweet && !mouth) {
    const grin='M-78 -5 Q0 -4 74 -24 C68 19 -38 45 -78 -5Z';
    fill(grin,white); line(grin,7,'#753444');
  } else if(mouth || mood==='gasp' || mood==='beaming' || mood==='bracing') {
    const broad = joy || sweet || tease || mood==='smile';
    g.scale(broad?1.14:0.78,mouth===1?0.49:1);
    const shape = broad?'M-66 -24 Q0 -9 66 -24 C48 63 -48 63 -66 -24Z':'M-45 1 C-45 -62 46 -62 46 1 C46 65 -45 65 -45 1Z';
    fill(shape,'#6e1634'); g.save(); g.clip(new Path2D(shape));
    oval(0,43,47,29,'#ff8093');
    if(broad) oval(0,-24,80,20,white);
    g.restore(); line(shape,11);
  } else if(mood==='panic') {
    const teeth='M-80 15 Q-24 -50 72 -9 L79 22 Q-8 4 -80 24Z';
    fill(teeth,white); line(teeth,12);
  } else if(shy) line('M-55 7 Q-40 -10 -22 2 Q-8 14 9 0 Q26 -15 50 4',12);
  else if(mood==='o') oval(0,0,16,15);
  else if(mood==='neutral'||mood==='determined') line('M-35 0 L35 0',12);
  else line(tease?'M-61 -8 Q15 43 69 -21':'M-55 -9 Q0 42 55 -9',maya?11:15);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;
  textures.set(key,tex);
  return tex;
}
