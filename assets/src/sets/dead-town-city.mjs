import { T, mat, group, block, box, cyl, mesh } from '../../../tools/asset-kit.mjs';

const concrete = mat('art:dead-town-concrete', '#86887e');
const asphalt = mat('art:dead-town-asphalt', '#383d3a');
const water = mat('art:dead-town-city-water', '#213e3e', { rough: .13, metal: .14 });
const canopyMat = mat('art:dead-town-canopy','#52643c',{side:T.DoubleSide,opacity:.99});
canopyMat.alphaTest=.46;
canopyMat.transparent=false;
const card = new T.PlaneGeometry(1,1);
const distantCrown = new T.IcosahedronGeometry(1,0);
const distantGreen = ['#233e29','#2e4732','#394d35','#465b43'].map((color,i)=>mat('distance-canopy-'+i,color));
const dark = mat('unlit-interiors', '#252a26');
const iron = mat('oxidized-iron', '#49493c', { metal: .25 });
const brokenGlass = mat('remaining-glass', '#566963', { rough: .22, metal: .25, side: T.DoubleSide });
const groundCover = mat('art:dead-town-moss', '#515f30');
const soil = mat('art:dead-town-soil', '#7d5c43');
const paint = mat('faded-lane-paint', '#967336');
const bark = mat('weathered-bark', '#443e2e');
const leaves = ['#2c4426', '#426039', '#587644', '#75894e'].map((color, i) =>
  mat('dead-town-leaf-' + i, color, { side: T.DoubleSide }));
const stoneShape = new T.IcosahedronGeometry(1, 0);

export function makeDressing(g, rr, rnd) {
  // Batch leaves into a few materials and give them varied tilt and size.
  const blades = leaves.map(() => []);
  function leaf(x, y, z, size, color, azimuth, lift) {
    const ux = Math.cos(azimuth) * size * .63, uz = Math.sin(azimuth) * size * .63;
    const vx = -Math.sin(azimuth) * size * lift, vz = Math.cos(azimuth) * size * lift;
    blades[color].push(x-ux, y, z-uz, x+vx+ux*.26, y+size*.89, z+vz+uz*.26, x+ux, y, z+uz,
      x-ux, y, z-uz, x+ux, y, z+uz, x-vx-ux*.32, y-size*.54, z-vz-uz*.32);
  }
  function stem(from, to, base, tip, material = bark) {
    const direction = new T.Vector3(...to).sub(new T.Vector3(...from));
    const center = new T.Vector3(...from).addScaledVector(direction, .5);
    const segment = cyl(g, tip, base, direction.length(), ...center, material, 5);
    segment.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), direction.normalize());
  }
  function shrub(x, y, z, size, count = 24) {
    for (let i = 0; i < count; i++) {
      const angle = rr(0, Math.PI * 2), r = size * Math.sqrt(rnd());
      leaf(x + Math.cos(angle)*r, y + rr(.05, .62)*size, z + Math.sin(angle)*r,
        size * rr(.12, .38), Math.floor(rr(0, 4)), rr(0, 6.28), rr(.25, 1));
    }
  }
  function bough(x,y,z,width,height) {
    const patch=mesh(g,card,canopyMat,[x,y,z],[rr(-1.14,-.18),rr(-.92,.92),rr(-.55,.55)]);
    patch.scale.set(width,height,1);
  }
  function distantTree(x,z,h,y=0) {
    const tipX=x+rr(-.9,.9),tipZ=z+rr(-1,1);
    stem([x,y,z],[tipX,y+h*.74,tipZ],h*.038,h*.012);
    for(let j=0;j<3;j++) {
      const crown=mesh(g,distantCrown,distantGreen[Math.floor(rr(0,4))],
        [tipX+rr(-.16,.16)*h,y+h*(.76+j*.10),tipZ+rr(-.14,.14)*h],[0,rr(0,6.28),rr(-.25,.25)]);
      crown.scale.set(h*rr(.18,.28),h*rr(.13,.22),h*rr(.17,.25));
    }
  }
  function tree(x, z, h, y = 0, detail = true) {
    const lean = rr(-.27, .27) * h, bend = rr(-.23, .23) * h;
    const fork = [x+lean*.82, y+h*.5, z+bend*.55];
    const top = [x+lean, y+h*.9, z+bend];
    const knee = [x+lean*.14, y+h*.24, z-bend*.18];
    stem([x, y, z], knee, h*.051, h*.035);
    stem(knee, fork, h*.035, h*.023);
    stem(fork, top, h*.023, h*.009);
    for (let i = 0; i < (detail ? 8 : 5); i++) {
      const a = i*2.4 + rr(-.4, .4), spread = h*rr(.12, .31);
      const end = [top[0]+Math.sin(a)*spread, y+h*rr(.72, 1.05), top[2]+Math.cos(a)*spread];
      const elbow = [fork[0]+(end[0]-fork[0])*.54, end[1]-h*.10, fork[2]+(end[2]-fork[2])*.62];
      stem(fork, elbow, h*.013, h*.008);
      stem(elbow, end, h*.008, h*.003);
      bough(end[0],end[1],end[2],h*rr(.45,.61),h*rr(.28,.42));
      bough(end[0]+rr(-.1,.1)*h,end[1]-.03*h,end[2],h*rr(.37,.51),h*rr(.28,.38));
      if(detail) bough(elbow[0],elbow[1],elbow[2],h*.37,h*.27);
    }
  }
  function rubble(x, y, z, size, material = concrete) {
    const rock = mesh(g, stoneShape, material, [x, y + size*.23, z],
      [rr(-1, 1), rr(0, 6.28), rr(-.5, .5)]);
    rock.scale.set(size * rr(.8, 1.5), size * rr(.37, .68), size * rr(.64, 1.15));
  }
  function finish() {
    blades.forEach((vertices, i) => {
      if (!vertices.length) return;
      const geometry = new T.BufferGeometry();
      const uv = new Float32Array(vertices.length / 3 * 2);
      geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
      geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
      geometry.computeVertexNormals();
      mesh(g, geometry, leaves[i]);
    });
  }
  return { leaf, stem, shrub, tree, distantTree, rubble, finish };
}

export function buildCity(g, rr, rnd, dressing) {
  const { shrub, tree, rubble, stem, leaf } = dressing;

  function apartment({x, z, width, depth, floors, broken = false, detail = true}) {
    const building = group('apartment', g, [x, 0, z]);
    const story = 2.77, height = floors * story;
    block(building, width-1, .55, depth-1, 0, -.02, 0, concrete);
    // Slim inset core provides depth behind the openings on every elevation.
    block(building, width-3.5, height-.8, depth-3.5, .15, 0, 0, dark);
    const sides = [
      [0, depth/2, 0, width], [width/2, 0, Math.PI/2, depth],
      [0, -depth/2, Math.PI, width], [-width/2, 0, -Math.PI/2, depth],
    ];
    for (const [u, v, yaw, span] of sides) {
      const facade = group('elevation', building, [u, 0, v], [0, yaw, 0]);
      const bays = Math.max(3, Math.round(span / 2.55));
      const bay = span / bays;
      for (let floor = 0; floor < floors; floor++) {
        const y = floor * story;
        for (let i = 0; i < bays; i++) {
          const px = (i-(bays-1)/2)*bay;
          const collapse = broken && floor >= floors-3 && i === (yaw === 0 ? bays-1 : 0);
          if (collapse) {
            box(facade, bay*.66, .23, .72, px, y+.08, -.24, concrete, [.12, .06, -.18]);
            if (detail) box(facade, .04, .78, .03, px+.4, y+.24, .28, iron, [.4, 0, .24]);
            continue;
          }
          const open = floor === 0 && i % 3 === 1;
          box(facade, bay+.015, open ? .27 : .78, .56, px, y+(open ? .135 : .39), 0, concrete);
          box(facade, bay+.015, .4, .62, px, y+story-.18, .015, concrete);
          box(facade, bay*.23, story-.73, .52, px-bay*.385, y+story*.54, -.01, concrete);
          if (!detail) continue;
          const pane = rnd();
          if (pane < .77) {
            box(facade, .047, story-1.06, .04, px+.14, y+1.53, -.15, iron, [0,0,pane<.24 ? .11 : 0]);
            box(facade, bay*.75, .045, .04, px+.22, y+1.72, -.15, iron);
          }
          if (pane < .57 && floor !== 0) {
            const shard = new T.BufferGeometry();
            shard.setAttribute('position', new T.Float32BufferAttribute([
              px-bay*.25,y+.82,-.14, px+bay*.04,y+.82,-.14, px-bay*.23,y+rr(1.08,2.36),-.14,
            ], 3));
            shard.setAttribute('uv', new T.Float32BufferAttribute([0,0, 1,0, 0,1], 2));
            shard.computeVertexNormals();
            mesh(facade, shard, brokenGlass);
          }
          if (floor > 0 && i % 2 === 0 && pane > .32) {
            box(facade, bay*.95, .14, .72, px+.14, y+.72, .08, concrete);
          }
        }
      }
      if (!broken) box(facade, span+.08, .48, .5, 0, height+.15, 0, concrete);

      const runs = detail ? Math.round(span * 1.35) : Math.round(span * .72);
      for (let i = 0; i < runs; i++) {
        // Two broad curtains at the ends, plus isolated cascades off the ledges.
        const local = i % 6 < 4 ? (i%2 ? -.37 : .36)*span + rr(-1.6,1.6) : rr(-span*.45,span*.45);
        const start = i%3 ? height+rr(-1.4,.3) : rr(height*.35,height*.88);
        const length = rr(height*.21,height*.78), phase = rr(0,6.28);
        for (let step = 0; step < length; step += detail ? .19 : .37) {
          const wx = local+Math.sin(phase+step*.56)*.42+rr(-.37,.37);
          const wy = start-step;
          if (wy < .14) break;
          const surface = new T.Vector3(wx, wy, rr(.27,.54)).applyAxisAngle(T.Object3D.DEFAULT_UP, yaw);
          leaf(x+u+surface.x, wy, z+v+surface.z,
            rr(.13,.37), Math.floor(rr(0,4)), yaw+rr(-.8,.8), rr(.23,.74));
        }
      }
    }
    box(building, width-.22, .24, depth-.22, 0, height-.09, 0, concrete);
    if (detail) {
      for (let i = 0; i < 12; i++) shrub(x+rr(-width*.48,width*.48), height+.22, z+rr(-depth*.48,depth*.48), rr(.45,1.24));
      tree(x+width*.23, z-depth*.24, rr(2.2,3.5), height);
    }
  }

  apartment({x:-14, z:18, width:14, depth:22, floors:6});
  apartment({x:14, z:19, width:14, depth:22, floors:7, broken:true});
  apartment({x:-23, z:-2, width:14, depth:14, floors:8, broken:true});
  apartment({x:24, z:-6, width:15, depth:17, floors:9, broken:true});
  const outskirts = [
    [-35,23,7], [-47,20,9], [33,22,8], [46,20,10],
    [-38,3,8], [-45,-10,6], [36,-8,7], [51,-4,6],
    [-32,-20,5], [30,-23,6], [-24,-27,5], [22,-33,5],
  ];
  for (const [x,z,floors] of outskirts) apartment({ x,z,floors, width:rr(9,14), depth:rr(10,15), broken:rnd()<.5, detail:false });

  for (let i = 0; i < 10; i++) {
    box(g, 8, .03, 4.23, 0, .015, -2.9+i*4.23, asphalt);
    if (i % 2) box(g, .095, .005, rr(1.5, 2.8), rr(-.05,.05), .034, -2.6+i*4.23, paint);
  }
  for (const side of [-1,1]) {
    for (let i = 0; i < 28; i++) {
      const z = -1+i*1.5;
      box(g, 2.38, .095, rr(1.37,1.5), side*5.2, .05, z, concrete, [rr(-.016,.016),0,rr(-.016,.016)]);
    }
    for (const x of [side*25,side*39]) block(g, 4.5, .019, 52, x, .008, 9, asphalt);
    for (const z of [2,34]) block(g, 41, .018, 3, side*25, .006, z, asphalt);
  }
  const crack = mat('fractured-asphalt', '#252b23');
  for (let i = 0; i < 74; i++) {
    let x = rr(-3.91,3.91), z = rr(-4,37);
    const turn = rr(0,6.28);
    for (let j = 0; j < 4; j++) {
      const heading = turn+rr(-.75,.75), span = rr(.14,.51);
      const endX = x+Math.sin(heading)*span, endZ = z+Math.cos(heading)*span;
      box(g, rr(.018,.049), .004, span, (x+endX)*.5, .034, (z+endZ)*.5, crack, [0,heading,0]);
      x = endX; z = endZ;
    }
    if (Math.abs(x) > 1.8 && rnd() > .4) shrub(x,.048,z,rr(.11,.43),13);
  }
  for (let i = 0; i < 152; i++) {
    const z = rr(-2,38), x = (rnd() < .5 ? -1 : 1)*rr(3,7.2);
    if (i%3) shrub(x,.11,z,rr(.12,.58),16);
    else rubble(x,.085,z,rr(.09,.38));
  }
  for (const [x,z] of [[-6.45,32.9],[6.45,34.8],[-6.4,5.2],[6.5,6.8],[-8,34],[-12,3],[8.1,33],[18,3],[49,35],[-39,-9]]) {
    tree(x,z,rr(3.6,6.9));
    shrub(x,.15,z,.85);
  }

  for (const [x,z,r] of [[-5.85,33,.2],[6,24,.07],[-5.9,10,-.19],[6.1,3,.12]]) {
    const top = [x+r,6.2,z], arm = [x-Math.sign(x)*.55+r,6.5,z];
    stem([x,.1,z],top,.067,.045,iron);
    stem(top,arm,.043,.033,iron);
    box(g,.59,.12,.24,arm[0],arm[1]-.007,z,iron);
  }

  // Flooded service lane east of the main route. The narrative avenue stays walkable.
  const laneX = 23, laneZ = 17;
  const pool = new T.Shape();
  pool.moveTo(-1.65, -11); pool.bezierCurveTo(-2.4,-8,-1.6,-3,-2,2);
  pool.bezierCurveTo(-2.1,6,-1.7,9,-.54,11.9); pool.bezierCurveTo(.7,12.2,2.15,9,1.98,5);
  pool.bezierCurveTo(1.65,1,2.6,-3,2.3,-7); pool.bezierCurveTo(2.15,-10,1,-11.6,-1.65,-11);
  const surface = new T.ShapeGeometry(pool, 18);
  const uv = surface.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i)/2.9, uv.getY(i)/4.1);
  mesh(g,surface,water,[laneX,.043,laneZ],[-Math.PI/2,0,0]);
  for (let i = 0; i < 81; i++) {
    const x = laneX+(i%2 ? -1 : 1)*rr(1.8,3.5), z = laneZ+rr(-11,11);
    if (i%5) shrub(x,.025,z,rr(.21,.65),17);
    else rubble(x,0,z,rr(.15,.5));
  }
  for (const [x,z] of [[21,30],[26,15],[21,6],[26.3,25]]) tree(x,z,rr(3.6,5.7));
  for (let i=0; i<17; i++) {
    rubble(rr(21.3,24.4),.005,rr(8,27),rr(.09,.2),i%3 ? groundCover : soil);
  }
}
