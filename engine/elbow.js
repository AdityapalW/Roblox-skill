// Elbows for the rigid R6 cast arms, made at load time without re-exporting any GLB.
// Each arm is cut across at ELBOW_AT of its length (measured on the skinned skin-arm, which carries the hand):
// sleeve meshes that straddle the cut are clipped in two and both halves get a flat cap, pieces wholly below
// (cuffs, hands, bags) move to a new forearm bone, and the skinned body's arm triangles are clipped the same way
// and re-weighted to that bone. The forearm hinges on the arm's back edge, so a bend folds the front of the forearm
// into the upper arm and never opens a gap. At 0 the cut is invisible: every vertex stays where it was.
import * as T from 'three';

const ELBOW_AT = 0.53;          // fraction of the arm length, shoulder to fingertip
const HINGE_DEPTH = 0.5;        // hinge position front to back: 0 = back face, 1 = front face
const COPY = new Set(['skinIndex', 'skinWeight']);   // attributes copied, not interpolated, on new vertices

// Cuts the triangles of a non-indexed geometry by the plane y = Y in "root" space (M: geometry space → root).
// keep(tri) says which triangles may be cut (others stay whole on the upper side). Returns triangle vertex lists
// for both sides, each with caps (convex hull of the cut, facing away from the cut) when the cut closes a loop.
function cut(geo, M, Y, keep = () => true, bridgeBone = -1) {
  const names = Object.keys(geo.attributes), attrs = names.map(n => geo.attributes[n]);
  const vert = i => ({ a: attrs.map(at => { const o = []; for (let k = 0; k < at.itemSize; k++) o.push(at.getComponent(i, k)); return o; }),
    p: new T.Vector3().fromBufferAttribute(geo.attributes.position, i).applyMatrix4(M) });
  const mix = (u, w, s) => ({ a: u.a.map((x, j) => COPY.has(names[j]) ? x.slice() : x.map((c, k) => c + (w.a[j][k] - c) * s)), p: u.p.clone().lerp(w.p, s) });
  const up = [], down = [], ring = [];
  const n = geo.attributes.position.count;
  for (let t = 0; t < n; t += 3) {
    const v = [vert(t), vert(t + 1), vert(t + 2)], d = v.map(x => x.p.y - Y);
    if (!keep(t) || d.every(x => x >= 0)) { up.push(...v); continue; }
    if (d.every(x => x <= 0)) { down.push(...v); continue; }
    // Bridge the cut on skinned knees. With a straight leg these triangles
    // have zero area. With a bend they cover the gap using the seam UVs.
    if (bridgeBone >= 0) {
      const lower = v => {
        const a = v.a.map(row => row.slice());
        const w = a[names.indexOf('skinWeight')];
        a[names.indexOf('skinIndex')][w.indexOf(Math.max(...w))] = bridgeBone;
        return { a, p:v.p };
      };
      let A, B;
      for (let k=0;k<3;k++) {
        const next=(k+1)%3;
        if (d[k]>=0 && d[next]<0) A=mix(v[k],v[next],d[k]/(d[k]-d[next]));
        if (d[k]<0 && d[next]>=0) B=mix(v[k],v[next],d[k]/(d[k]-d[next]));
      }
      if(A && B) up.push(A,lower(A),B,B,lower(A),lower(B));
    }
    // Sutherland–Hodgman against both half-spaces, then fan-triangulate each piece
    for (const [side, out] of [[1, up], [-1, down]]) {
      const poly = [];
      for (let k = 0; k < 3; k++) {
        const a = v[k], b = v[(k + 1) % 3], da = d[k] * side, db = d[(k + 1) % 3] * side;
        if (da >= 0) poly.push(a);
        if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const m = mix(a, b, da / (da - db)); poly.push(m); if (side > 0) ring.push(m); }
      }
      for (let k = 1; k + 1 < poly.length; k++) out.push(poly[0], poly[k], poly[k + 1]);
    }
  }
  // caps: convex hull of the cut points in the plane (x, z), one fan per side
  if (bridgeBone < 0 && ring.length >= 3) {
    const pts = ring.slice().sort((a, b) => a.p.x - b.p.x || a.p.z - b.p.z), cross = (o, a, b) => (a.p.x - o.p.x) * (b.p.z - o.p.z) - (a.p.z - o.p.z) * (b.p.x - o.p.x);
    const half = list => { const h = []; for (const q of list) { while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], q) <= 1e-12) h.pop(); h.push(q); } h.pop(); return h; };
    const hull = [...half(pts), ...half(pts.slice().reverse())];
    if (hull.length >= 3) {
      const flip = new T.Matrix3().setFromMatrix4(M).determinant() < 0, ni = names.indexOf('normal');
      const nT = new T.Matrix3().setFromMatrix4(M).transpose();
      for (const [out, ny] of [[up, -1], [down, 1]]) {
        const nl = new T.Vector3(0, ny, 0).applyMatrix3(nT).normalize().toArray();
        const cap = hull.map(h => ({ a: h.a.map((x, j) => j === ni ? nl.slice() : x.slice()), p: h.p }));
        for (let k = 1; k + 1 < cap.length; k++) {
          let tri = [cap[0], cap[k], cap[k + 1]];
          const f = new T.Vector3().subVectors(tri[1].p, tri[0].p).cross(new T.Vector3().subVectors(tri[2].p, tri[0].p)).y * ny;
          if ((f < 0) !== flip) tri = [tri[0], tri[2], tri[1]];
          out.push(...tri);
        }
      }
    }
  }
  const build = list => { const g = new T.BufferGeometry();
    names.forEach((nm, j) => { const at = attrs[j], arr = new at.array.constructor(list.length * at.itemSize);
      list.forEach((x, i) => x.a[j].forEach((c, k) => { arr[i * at.itemSize + k] = c; })); g.setAttribute(nm, new T.BufferAttribute(arr, at.itemSize, at.normalized)); }); return g; };
  return { up: build(up), down: build(down), upCount: up.length, downCount: down.length };
}

const vertsIn = (obj, rootInv, fn) => obj.traverse(m => {
  if (!m.isMesh || m.isSkinnedMesh) return; const M = rootInv.clone().multiply(m.matrixWorld), p = m.geometry.attributes.position, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) fn(v.fromBufferAttribute(p, i).applyMatrix4(M));
});
const yRange = (obj, rootInv) => { let lo = Infinity, hi = -Infinity; vertsIn(obj, rootInv, v => { lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); }); return [lo, hi]; };

// Adds a forearm bone to each arm of a rig in rest pose. root: the rig's model (character space, facing +z). Returns { [joint]: { bone, rest } }; bend with bendElbow().
export function addElbows(root, rig) {
  return addHinges(root, rig, false);
}

// Construct only on request. Knee height is a fraction of the hip-to-sole distance.
export function addKnees(root, rig) {
  return addHinges(root, rig, true);
}

function addHinges(root, rig, knee) {
  const out = {};
  for (const joint of knee ? ['leftLeg', 'rightLeg'] : ['leftArm', 'rightArm']) {
    root.updateWorldMatrix(true, true);   // parents too: attach() below refreshes them, so stale ones would skew the second arm
    root.updateMatrixWorld(true);  // Refresh SkinnedMesh.bindMatrixInverse after actor scaling.
    const rootInv = root.matrixWorld.clone().invert(), rootQ = root.getWorldQuaternion(new T.Quaternion());
    const arm = rig.bones.get(joint)?.bone; if (!arm) continue;
    // the skinned arm (rigidly weighted to this bone) in root space, and the matrix that takes it there
    const skins = [];
    root.traverse(s => { if (!s.isSkinnedMesh) return; const bi = s.skeleton.bones.indexOf(arm); if (bi < 0) return;
      const M = rootInv.clone().multiply(s.matrixWorld).multiply(s.bindMatrixInverse).multiply(arm.matrixWorld).multiply(s.skeleton.boneInverses[bi]).multiply(s.bindMatrix);
      const si = s.geometry.attributes.skinIndex, sw = s.geometry.attributes.skinWeight;
      const rigid = i => { for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === bi && sw.getComponent(i, k) > 0.99) return true; return false; };
      skins.push({ s, bi, M, rigid }); });
    let lo = Infinity, hi = -Infinity; const band = [];
    for (const { s, M, rigid } of skins) { const p = s.geometry.attributes.position, v = new T.Vector3();
      for (let i = 0; i < p.count; i++) if (rigid(i)) { v.fromBufferAttribute(p, i).applyMatrix4(M); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); } }
    if (lo === Infinity) [lo, hi] = yRange(arm, rootInv);
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) continue;
    const hip = arm.getWorldPosition(new T.Vector3()).applyMatrix4(rootInv);
    const Y = knee ? lo + .535 * (Math.min(hip.y, hi) - lo) : hi - ELBOW_AT * (hi - lo);
    // hinge: on the back face of what crosses the elbow (the skin arm and the sleeve meshes cut by it), centred across
    const box = new T.Box3();
    arm.traverse(m => { if (!m.isMesh || m.isSkinnedMesh) return; const [a, b] = yRange(m, rootInv); if (a < Y && b > Y) vertsIn(m, rootInv, v => box.expandByPoint(v)); });
    for (const { s, M, rigid } of skins) { const p = s.geometry.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) if (rigid(i)) box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(M)); }
    if (box.isEmpty()) continue;
    const pivot = new T.Vector3((box.min.x + box.max.x) / 2, Y, box.min.z + HINGE_DEPTH * (box.max.z - box.min.z));
    if (knee) pivot.z = hip.z;
    const bone = new T.Bone(); bone.name = joint + (knee ? '_knee' : '_elbow');
    bone.position.copy(arm.worldToLocal(root.localToWorld(pivot.clone())));
    bone.quaternion.copy(arm.getWorldQuaternion(new T.Quaternion()).invert().multiply(rootQ));   // rest frame = character frame
    arm.add(bone); bone.updateMatrixWorld(true);
    // rigid pieces: leave above, move below, clip across
    const visit = node => { for (const c of [...node.children]) {
      if (c.isBone || c === bone) continue;
      const [a, b] = yRange(c, rootInv); if (a === Infinity) continue;
      if (b <= Y + 1e-5) bone.attach(c);
      else if (a >= Y - 1e-5) continue;
      else if (c.isMesh && !c.isSkinnedMesh) {
        // Rigid trouser shells need a flexible strip across the front of
        // the knee. Give just the crossing shell two weights, then let the
        // same clipper bridge it like a skinned leg.
        if (knee && !c.children.length) {
          const g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
          const count = g.attributes.position.count, weights = new Float32Array(count*4);
          for (let i=0;i<count;i++) weights[i*4]=1;
          g.setAttribute('skinIndex',new T.Uint16BufferAttribute(new Uint16Array(count*4),4));
          g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
          const r=cut(g,rootInv.clone().multiply(c.matrixWorld),Y,()=>true,1);
          const merged=new T.BufferGeometry();
          for (const name of Object.keys(r.up.attributes)) {
            const u=r.up.attributes[name], d=r.down.attributes[name];
            if(name==='skinIndex') for(let i=0;i<d.count;i++) d.setX(i,1);
            const arr=new u.array.constructor(u.array.length+d.array.length);
            arr.set(u.array); arr.set(d.array,u.array.length);
            merged.setAttribute(name,new T.BufferAttribute(arr,u.itemSize,u.normalized));
          }
          const shell=new T.SkinnedMesh(merged,c.material);
          shell.name=c.name; shell.userData={...c.userData,localGeometry:true};
          shell.castShadow=c.castShadow; shell.receiveShadow=c.receiveShadow; shell.visible=c.visible;
          shell.renderOrder=c.renderOrder;
          shell.position.copy(c.position);shell.quaternion.copy(c.quaternion);shell.scale.copy(c.scale);
          c.parent.add(shell); shell.updateMatrixWorld(true);
          shell.bind(new T.Skeleton([arm,bone]),shell.matrixWorld);
          c.removeFromParent();
          continue;
        }
        const g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry;
        const r = cut(g, rootInv.clone().multiply(c.matrixWorld), Y);
        c.geometry = r.up; c.userData.localGeometry = true;
        const low = new T.Mesh(r.down, c.material); low.castShadow = c.castShadow; low.receiveShadow = c.receiveShadow; low.name = c.name + (knee ? '_shin' : '_forearm');
        low.position.copy(c.position); low.quaternion.copy(c.quaternion); low.scale.copy(c.scale); c.parent.add(low); bone.attach(low);
        visit(c);
      } else visit(c);
    } };
    visit(arm);
    // skinned skin-arm: clip its arm triangles, point the lower ones at the new bone
    for (const { s, bi, M, rigid } of skins) {
      const g = s.geometry.index ? s.geometry.toNonIndexed() : s.geometry.clone(), si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
      const ok = i => { for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === bi && sw.getComponent(i, k) > 0.99) return true; return false; };
      const r = cut(g, M, Y, t => ok(t) && ok(t + 1) && ok(t + 2), knee ? s.skeleton.bones.length : -1);
      if (!r.downCount) continue;
      const merged = new T.BufferGeometry(), nb = s.skeleton.bones.length;
      for (const nm of Object.keys(r.up.attributes)) { const u = r.up.attributes[nm], d = r.down.attributes[nm], arr = new u.array.constructor(u.array.length + d.array.length);
        arr.set(u.array); arr.set(d.array, u.array.length);
        if (nm === 'skinIndex') { const w = r.down.attributes.skinWeight; for (let i = 0; i < d.count; i++) for (let k = 0; k < 4; k++) if (d.getComponent(i, k) === bi && w.getComponent(i, k) > 0.99) arr[u.array.length + i * 4 + k] = nb; }
        merged.setAttribute(nm, new T.BufferAttribute(arr, u.itemSize, u.normalized)); }
      s.geometry = merged; s.userData.localGeometry = true;
      const inv = bone.matrixWorld.clone().invert().multiply(arm.matrixWorld).multiply(s.skeleton.boneInverses[bi]);
      s.skeleton = new T.Skeleton([...s.skeleton.bones, bone], [...s.skeleton.boneInverses, inv]);   // not bind(): it would reset the GLB's bindMatrixInverse
    }
    out[joint] = { bone, rest: bone.quaternion.clone() };
  }
  return out;
}

const _q = new T.Quaternion(), X = new T.Vector3(1, 0, 0);
// a = bend in radians, 0 = straight; the forearm swings forward (toward the character's face side)
export function bendElbow(e, a) { if (e) e.bone.quaternion.copy(e.rest).multiply(_q.setFromAxisAngle(X, -Math.min(2.6, Math.max(0, a)))); }

export function bendKnee(e, angle) {
  if (e) e.bone.quaternion.copy(e.rest).multiply(_q.setFromAxisAngle(X, Math.min(2.45, Math.max(0, angle))));
}
