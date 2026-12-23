// Put a garment on a cast member: a copy of the model with rigid pieces on its bones, used through a cast role's "glb".
//   node tools/draft-costume.mjs <episode id> <liam|mia|laura|library cast id> <costume name>
//        -> episodes/<id>/cast/<base>-<name>.glb and episodes/<id>/review/costume-<base>-<name>.jpg (8 stills of it in the engine's own poses)
//   node tools/draft-costume.mjs <episode id> <base> --list        the base model's part names and boxes, nothing written
// episodes/<id>/build/costume.js exports make(name, body) -> { torso, head, leftArm, rightArm, leftLeg, rightLeg } (three.js Groups, any may be missing).
// Body coordinates, for every group whatever its joint: metres on the finished 2 m character at rest, x = 0 and z = 0 under the hips,
// y = 0 the soles, +z the way the face looks, +x the character's own LEFT. The joint only says what a piece moves with.
// The base file is never edited: new pieces are spliced into a copy, so skin, face, shape keys and bones stay byte for byte.
// body and the shared garments are documented in episodes/crush-notes/costume.md. Outside the Bash sandbox, dev server on 5230.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { withPage, ROOT } from './draft-page.mjs';
const [id, base, name] = process.argv.slice(2), LEADS = { liam: 'episodes/ep18-claude/cast/liam.glb', laura: 'characters/laura/laura.glb' };
if (!id || !base || !name) { console.error('usage: node tools/draft-costume.mjs <episode id> <liam|mia|laura|cast id> <costume name | --list>'); process.exit(2); }
const src = LEADS[base] ? path.join(ROOT, LEADS[base]) : path.join(os.homedir(), 'Documents/Youtube-Roblox-Skill/studio/public/cast', (base === 'mia' ? 'jessica' : base) + '.glb');
if (!fs.existsSync(src)) { console.error('no model ' + src); process.exit(2); }
const file = `episodes/${id}/cast/${base}-${name}.glb`, V = Date.now();

// runs in the page; everything it needs comes in as arguments
const inPage = async ({ b64, base, name, src, V, list }) => {
  const T = await import('/node_modules/three/build/three.module.js'), { GLTFLoader } = await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js'), { GLTFExporter } = await import('/node_modules/three/examples/jsm/exporters/GLTFExporter.js');
  const gltf = await new GLTFLoader().parseAsync(Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer, ''), scene = gltf.scene, link = o => gltf.parser.associations.get(o) || {};
  scene.updateMatrixWorld(true);
  const J = { torso: /^Torso/i, head: /^Head/i, leftArm: /^Left_?Arm/i, rightArm: /^Right_?Arm/i, leftLeg: /^Left_?Leg/i, rightLeg: /^Right_?Leg/i }, JN = Object.keys(J), bone = {};
  scene.traverse(o => { if (o.isBone) for (const j of JN) if (!bone[j] && J[j].test(o.name)) { bone[j] = o; break; } });
  for (const j of JN) if (!bone[j]) throw new Error('the model has no bone for ' + j);
  const of = o => { for (let p = o; p; p = p.parent) for (const j of JN) if (bone[j] === p) return j; };
  // the engine's own sizing (engine/studio/assets.ts normalize): the model's box, 2 m tall, centred on x and z
  const box = new T.Box3().setFromObject(scene), size = box.getSize(new T.Vector3()), mid = box.getCenter(new T.Vector3()), k = 2 / size.y, hip = bone.torso.getWorldPosition(new T.Vector3());
  const toBody = new T.Matrix4().makeScale(k, k, k).multiply(new T.Matrix4().makeTranslation(-hip.x, -box.min.y, -hip.z)), fromBody = toBody.clone().invert();
  // every mesh as triangles in body coordinates
  const parts = []; scene.traverse(m => { if (!m.isMesh) return;
    const pos = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : pos.count, own = of(m), v = new T.Vector3(), P = new Float32Array(pos.count * 3), vj = new Array(pos.count), inv = [], stiff = [];
    if (m.isSkinnedMesh) m.skeleton.update();
    for (let i = 0; i < pos.count; i++) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(toBody); v.toArray(P, i * 3);
      if (m.isSkinnedMesh) { let q = 0, w = -1; for (let c = 0; c < 4; c++) { const x = m.geometry.attributes.skinWeight.getComponent(i, c); if (x > w) { w = x; q = m.geometry.attributes.skinIndex.getComponent(i, c); } } vj[i] = of(m.skeleton.bones[q]) || 'torso'; inv[i] = q; stiff[i] = w > 0.991; } else vj[i] = own || 'torso'; }
    const names = []; for (let p = m; p && p !== scene && !p.isBone; p = p.parent) names.push(p.name);
    const joints = [...new Set(vj)], count = {}; vj.forEach(j => count[j] = (count[j] || 0) + 1); const joint = joints.sort((a, b) => count[b] - count[a])[0];
    const b = new T.Box3(); for (let i = 0; i < pos.count; i++) b.expandByPoint(v.fromArray(P, i * 3));
    parts.push({ m, names, P, vj, inv, stiff, joint, box: b, idx: Array.from({ length: n }, (_, i) => ix ? ix.getX(i) : i), n, moved: false, gone: false, rigid: !m.isSkinnedMesh });
  });
  // what the usual words mean on this model
  const under = (p, re) => p.names.some(x => re.test(x)), torsoTop = Math.max(...parts.filter(p => p.vj.includes('torso')).map(p => p.box.max.y));
  const LAURA = { hair: /^Source_Object_2$|_wave$/, top: /_(Blouse|Placket|Collar|Sleeve|Sleeve_band)$|^Button_/, bottoms: /^Pencil_skirt$/, shoes: /_(Sock|Ribbing|Mary_Jane|Strap|Buckle|Sole)$/, bag: /(?!)/, glasses: /_(Round_frames|Temple)$|^Bridge$/ };
  const isSkin = p => base === 'laura' ? under(p, /^Source_Object_[3-7]$/) : !p.rigid, isFace = p => under(p, /^face$/i) || /^Laura_/.test(p.m.name);
  const WORD = { skin: isSkin, face: isFace };
  for (const w of ['hair', 'top', 'bottoms', 'shoes', 'bag', 'glasses']) WORD[w] = base === 'laura' ? p => under(p, LAURA[w]) : p => { if (!p.rigid || isFace(p)) return false; const bag = under(p, /handbag|^bag$/i), leg = /Leg/.test(p.joint);
    return w === 'bag' ? bag : bag ? false : w === 'hair' ? p.joint === 'head' : w === 'top' ? p.joint === 'torso' || /Arm/.test(p.joint) : w === 'shoes' ? leg && p.box.max.y < 0.2 : w === 'bottoms' ? leg && p.box.max.y >= 0.2 : false; };
  WORD.sleeves = p => WORD.top(p) && /Arm/.test(p.joint);
  const pick = key => { const m = /^skin:(\w+)$/.exec(key); if (m) return [p => isSkin(p), m[1]]; const re = key instanceof RegExp ? key : null; const f = WORD[key] || (p => p.names.some(x => re ? re.test(x) : x === key)); return [f]; };
  const chosen = key => { const [f, j] = pick(key), l = parts.filter(p => !p.gone && f(p)); return { l, j }; };
  const r = v => v.toArray().map(x => +x.toFixed(3));
  if (list) return { list: parts.map(p => `${p.joint.padEnd(8)} ${(p.rigid ? Object.keys(WORD).find(w => WORD[w](p)) : isSkin(p) ? 'skin' : Object.keys(WORD).find(w => WORD[w](p))) || '-'}  ${p.names.filter(Boolean).join(' < ')}   ${r(p.box.min)} .. ${r(p.box.max)}`).join('\n') };
  const each = (p, fn) => { const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(); for (let i = 0; i < p.idx.length; i += 3) fn(a.fromArray(p.P, p.idx[i] * 3), b.fromArray(p.P, p.idx[i + 1] * 3), c.fromArray(p.P, p.idx[i + 2] * 3), i); };
  const boxOf = (test, y0 = -9, y1 = 9) => { const b = new T.Box3(), v = new T.Vector3(); for (const p of parts) if (!p.gone) for (const i of new Set(p.idx)) { v.fromArray(p.P, i * 3); if (v.y >= y0 && v.y <= y1 && test(p, p.vj[i])) b.expandByPoint(v); } return b.isEmpty() ? null : { min: r(b.min), max: r(b.max), size: r(b.getSize(new T.Vector3())), center: r(b.getCenter(new T.Vector3())) }; };
  const limb = (p, i, j) => i === j && !isFace(p) && !WORD.hair(p) && !WORD.bag(p);
  const body = { base, T,
    pivot: Object.fromEntries(JN.map(j => [j, r(bone[j].getWorldPosition(new T.Vector3()).applyMatrix4(toBody))])),
    // boxes of what is left on show: skin only, and skin with clothes. y0..y1 limits the height looked at
    skin: (j, y0, y1) => boxOf((p, i) => limb(p, i, j) && isSkin(p), y0, y1), box: (j, y0, y1) => boxOf((p, i) => limb(p, i, j), y0, y1), part: (key, y0, y1) => { const s = new Set(chosen(key).l); return boxOf(p => s.has(p), y0, y1); }, face: boxOf(p => isFace(p)),
    // z of the frontmost (or rearmost) surface of the torso at x, y; hair is not counted
    front: (x, y) => { let z = -9; for (const p of parts) if (!p.gone && !WORD.hair(p) && !WORD.bag(p)) each(p, (a, b, c, i) => { if (p.vj[p.idx[i]] !== 'torso') return; z = Math.max(z, hitZ(a, b, c, x, y) ?? -9); }); return z > -9 ? z : null; },
    back: (x, y) => { let z = 9; for (const p of parts) if (!p.gone && !WORD.hair(p) && !WORD.bag(p)) each(p, (a, b, c, i) => { if (p.vj[p.idx[i]] !== 'torso') return; z = Math.min(z, hitZ(a, b, c, x, y) ?? 9); }); return z < 9 ? z : null; },
    // take parts off: 'hair' 'top' 'bottoms' 'shoes' 'bag' 'glasses', 'skin:leftArm', a part name from --list, or a RegExp over names
    hide: (...keys) => { for (const key of keys) { const { l, j } = chosen(key); if (!l.length) !['bag', 'glasses', 'Torso_00_Collar'].includes(key) && say.push(`hide(${key}) matched nothing`); for (const p of l) if (j) { p.idx = p.idx.filter((_, i) => p.vj[p.idx[i - i % 3]] !== j); p.cut = true; } else p.gone = true; } return body; },
    // drop the triangles that have a corner where fn({x,y,z}) is true
    trim: (key, fn) => { for (const p of chosen(key).l) { const v = new T.Vector3(), out = Array.from({ length: p.P.length / 3 }, (_, i) => !!fn(v.fromArray(p.P, i * 3))); p.idx = p.idx.filter((_, i) => { const t = i - i % 3; return !(out[p.idx[t]] || out[p.idx[t + 1]] || out[p.idx[t + 2]]); }); p.cut = true; } return body; },
    // move the corners of a part: fn(v) changes v in place (press hair flat under a hat)
    press: (key, fn) => { for (const p of chosen(key).l) { const v = new T.Vector3(); for (let i = 0; i < p.P.length / 3; i++) { v.fromArray(p.P, i * 3); fn(v); v.toArray(p.P, i * 3); } p.moved = true; } return body; },
    // The engine cuts every arm piece at the elbow and closes each cut, so skin inside a sleeve gives two lids in one plane, which flicker when
    // the elbow bends. tuck(arm, y) pushes the hidden skin down to height y, inside the cuff. One corner stays up: the elbow is measured from it.
    tuck: (arm, y) => { tucked.add(arm); for (const p of parts) if (!p.gone && isSkin(p) && p.vj.includes(arm)) { const mine = p.vj.map((j, i) => j === arm && p.stiff[i]), at = i => p.P[i * 3 + 1]; let hi = -9; mine.forEach((ok, i) => { if (ok) hi = Math.max(hi, at(i)); }); if (hi <= y) continue;
        const reach = new Map(); for (let i = 0; i < p.idx.length; i += 3) { const l = Math.min(at(p.idx[i]), at(p.idx[i + 1]), at(p.idx[i + 2])); for (let c = 0; c < 3; c++) reach.set(p.idx[i + c], Math.min(reach.get(p.idx[i + c]) ?? 9, l)); }
        let keep = -1, best = -9; mine.forEach((ok, i) => { if (ok && at(i) > hi - 1e-4 && (reach.get(i) ?? 9) > best) { best = reach.get(i) ?? 9; keep = i; } }); p.idx = p.idx.filter((_, i) => { const t = i - i % 3; return p.idx[t] !== keep && p.idx[t + 1] !== keep && p.idx[t + 2] !== keep; }); p.idx.push(keep, keep, keep);   // a zero-size triangle: the engine drops corners no triangle uses
        p.vj.forEach((j, i) => { if (j === arm && i !== keep) p.P[i * 3 + 1] = Math.min(at(i), y); }); p.cut = p.moved = true; } return body; },
    // darker or glossier: paint('top', { color: 0.55, rough: 0.3 }) multiplies the colour and sets the roughness (wet clothes)
    paint: (key, o) => { for (const p of chosen(key).l) p.paint = o; return body; } };
  const hitZ = (a, b, c, x, y) => { const d = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y); if (Math.abs(d) < 1e-9) return; const u = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / d, w = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / d; if (u < -1e-6 || w < -1e-6 || u + w > 1 + 1e-6) return; return u * a.z + w * b.z + (1 - u - w) * c.z; };
  const say = [], tucked = new Set(), M = await import(src + '?v=' + V), groups = await M.make(name, body); if (!groups) throw new Error(`make('${name}') returned nothing`);
  for (const a of ['leftArm', 'rightArm']) if (!tucked.has(a)) { const l = parts.filter(p => !p.gone && WORD.sleeves(p) && p.joint === a), low = Math.min(9, ...l.map(p => p.box.min.y)), arm = body.skin(a); if (arm && low < arm.min[1] + 0.35 * arm.size[1]) body.tuck(a, low + 0.03); }
  for (const j of Object.keys(groups)) if (!bone[j]) throw new Error(`make('${name}'): "${j}" is not a joint (${JN.join(', ')})`);
  // garment file: one node per joint, geometry in body coordinates
  const root = new T.Group(), mats = {}, gtris = []; let tri = 0;
  for (const j of JN) if (groups[j]) { const g = new T.Group(); g.name = 'costume-' + j; g.add(groups[j]); root.add(g); g.updateMatrixWorld(true);
    // flatten: every mesh baked into body coordinates under one node, so its declared box can be clamped below
    const flat = new T.Group(); flat.name = g.name; g.traverse(m => { if (!m.isMesh) return; const geo = (m.geometry.index ? m.geometry.clone() : m.geometry.clone()).applyMatrix4(m.matrixWorld); if (m.matrixWorld.determinant() < 0) { const a = geo.index ? geo.index.array : Array.from({ length: geo.attributes.position.count }, (_, i) => i), f = Array.from(a); for (let i = 0; i < f.length; i += 3) [f[i + 1], f[i + 2]] = [f[i + 2], f[i + 1]]; geo.setIndex(f); }
      const o = new T.Mesh(geo, m.material); o.name = m.name || g.name + '-piece'; o.renderOrder = m.renderOrder; flat.add(o); const q = geo.attributes.position, ix = geo.index, n = ix ? ix.count : q.count; tri += n / 3;
      for (let i = 0; i < n; i += 3) gtris.push({ v: [0, 1, 2].map(c => new T.Vector3().fromBufferAttribute(q, ix ? ix.getX(i + c) : i + c)), who: j + '/' + o.name, mesh: o, two: m.material.side === T.DoubleSide }); });
    root.remove(g); root.add(flat); mats[j] = bone[j].matrixWorld.clone().invert().multiply(fromBody).toArray(); }
  // shared planes: garment against what is left of the body, and garment pieces against each other
  const S = 0.03, grid = new Map(), cell = (a, b, c) => a + ',' + b + ',' + c, all = [...gtris];
  for (const p of parts) if (!p.gone && !isFace(p)) each(p, (a, b, c) => all.push({ v: [a.clone(), b.clone(), c.clone()], who: p.m.name || p.names.find(Boolean), mesh: p, two: p.m.material.side === T.DoubleSide }));
  const near = [], N = new T.Vector3(), E1 = new T.Vector3(), E2 = new T.Vector3();
  for (const t of all) { t.n = new T.Vector3().crossVectors(E1.subVectors(t.v[1], t.v[0]), E2.subVectors(t.v[2], t.v[0])); t.area = t.n.length() / 2; if (t.area < 1e-8) continue; t.n.normalize(); const b = new T.Box3().setFromPoints(t.v).expandByScalar(0.004), lo = b.min.clone().divideScalar(S).floor(), hi = b.max.clone().divideScalar(S).floor();
    for (let x = lo.x; x <= hi.x; x++) for (let y = lo.y; y <= hi.y; y++) for (let z = lo.z; z <= hi.z; z++) { const q = cell(x, y, z); if (!grid.has(q)) grid.set(q, []); grid.get(q).push(t); } }
  const bary = new T.Vector3(), clash = new Map(), tr = new T.Triangle(), p0 = new T.Vector3();
  for (const t of gtris) { if (!(t.area > 1e-7)) continue; const steps = Math.min(12, Math.max(1, Math.ceil(Math.sqrt(t.area * 2) / 0.02)));
    for (let i = 0; i < steps; i++) for (let j = 0; j < steps - i; j++) { const u = (i + 1 / 3) / steps, w = (j + 1 / 3) / steps; p0.set(0, 0, 0).addScaledVector(t.v[0], 1 - u - w).addScaledVector(t.v[1], u).addScaledVector(t.v[2], w);
      for (const o of grid.get(cell(...p0.toArray().map(x => Math.floor(x / S)))) || []) { if (o.mesh === t.mesh) continue; const d = o.n.dot(t.n); if (!(d > 0.985 || (d < -0.985 && o.two && t.two))) continue; const h = Math.abs(p0.clone().sub(o.v[0]).dot(o.n)); if (h >= 0.0039) continue; tr.set(...o.v); if (!tr.getBarycoord(p0, bary) || bary.x < 0 || bary.y < 0 || bary.z < 0) continue;
        const key = [t.who, o.who].sort().join(' and '), c = clash.get(key) || { n: 0, gap: 1, at: null }; c.n++; if (h < c.gap) { c.gap = h; c.at = r(p0); } clash.set(key, c); break; } } }
  // the pieces are declared inside the base's own box, so the engine sizes and centres the costumed model exactly like the base
  const lo = box.min.clone().applyMatrix4(toBody), hi = box.max.clone().applyMatrix4(toBody);
  const f32 = a => { const u = new Uint8Array(new Float32Array(a).buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }, u32 = a => { const u = new Uint8Array(new Uint32Array(a).buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
  const edits = []; for (const p of parts) { if (!p.gone && !p.cut && !p.moved && !p.paint) continue; let a = p.m, l = link(a); while (a && l.nodes === undefined) { a = a.parent; l = link(a); } const e = { node: l.nodes, prim: link(p.m).primitives || 0, ...(p.paint ? { paint: p.paint } : {}) };
    if (p.gone || !p.idx.length) e.gone = true; else { if (p.cut) e.idx = u32(p.idx); if (p.moved) { const out = new Float32Array(p.P.length), v = new T.Vector3(), I = p.m.matrixWorld.clone().invert(), full = toBody.clone().multiply(p.m.matrixWorld), rig = [];
        for (let i = 0; i < p.P.length / 3; i++) { v.fromArray(p.P, i * 3); if (p.rigid) v.applyMatrix4(rig[0] ??= full.clone().invert()); else { const q = p.inv[i]; v.applyMatrix4(rig[q] ??= full.clone().multiply(p.m.bindMatrixInverse).multiply(p.m.skeleton.bones[q].matrixWorld).multiply(p.m.skeleton.boneInverses[q]).multiply(p.m.bindMatrix).invert()); } v.toArray(out, i * 3); } e.pos = f32(out); } }
    edits.push(e); }
  const glb = new Uint8Array(await new GLTFExporter().parseAsync(root, { binary: true })); let bin = ''; for (let i = 0; i < glb.length; i += 32768) bin += String.fromCharCode(...glb.subarray(i, i + 32768));
  return { glb: btoa(bin), mats, edits, joints: Object.fromEntries(JN.map(j => [j, link(bone[j]).nodes])), lo: lo.toArray(), hi: hi.toArray(), raw: [box.min.toArray(), box.max.toArray()], tri: Math.round(tri), say, clash: [...clash].filter(([, c]) => c.n >= 12).map(([a, c]) => `${a}: ${c.n} points, nearest ${(c.gap * 1000).toFixed(1)} mm at ${c.at}`) };
};

// glTF splicing: the base's bytes, then the garment's
const open = b => { const n = b.readUInt32LE(12); return { g: JSON.parse(b.subarray(20, 20 + n)), bin: b.subarray(28 + n, 28 + n + b.readUInt32LE(20 + n)) }; };
function splice(baseGlb, R) {
  const { g, bin } = open(baseGlb), add = open(Buffer.from(R.glb, 'base64')), chunks = [bin]; let len = bin.length;
  const push = buf => { const pad = (4 - len % 4) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); len += pad; } const at = len; chunks.push(buf); len += buf.length; return at; };
  const acc = (buf, type, componentType, count, more = {}) => { g.bufferViews.push({ buffer: 0, byteOffset: push(buf), byteLength: buf.length }); g.accessors.push({ bufferView: g.bufferViews.length - 1, componentType, count, type, ...more }); return g.accessors.length - 1; };
  const bounds = a => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < a.length; i++) { lo[i % 3] = Math.min(lo[i % 3], a[i]); hi[i % 3] = Math.max(hi[i % 3], a[i]); } return { min: lo, max: hi }; }, own = new Map(), drop = new Set();
  for (const e of R.edits) { const node = g.nodes[e.node]; if (!own.has(e.node)) { const m = structuredClone(g.meshes[node.mesh]); g.meshes.push(m); node.mesh = g.meshes.length - 1; own.set(e.node, m); } const p = own.get(e.node).primitives[e.prim];
    if (e.gone) drop.add(p); if (e.paint) { const m = structuredClone(g.materials[p.material] || {}), q = m.pbrMetallicRoughness ??= {}, c = q.baseColorFactor || [1, 1, 1, 1], k = e.paint.color ?? 1; q.baseColorFactor = [c[0] * k, c[1] * k, c[2] * k, c[3]]; if (e.paint.rough !== undefined) { q.roughnessFactor = e.paint.rough; delete q.metallicRoughnessTexture; } g.materials.push(m); p.material = g.materials.length - 1; } if (e.idx) { const b = Buffer.from(e.idx, 'base64'); p.indices = acc(b, 'SCALAR', 5125, b.length / 4); }
    if (e.pos) { const b = Buffer.from(e.pos, 'base64'); p.attributes = { ...p.attributes, POSITION: acc(b, 'VEC3', 5126, b.length / 12, bounds(new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)))) }; } }
  for (const [n, m] of own) { m.primitives = m.primitives.filter(p => !drop.has(p)); if (!m.primitives.length) { delete g.nodes[n].mesh; delete g.nodes[n].skin; g.meshes.splice(g.meshes.indexOf(m), 1, { primitives: [{ attributes: { POSITION: 0 } }] }); } }
  const off = {}; for (const k of ['bufferViews', 'accessors', 'images', 'samplers', 'textures', 'materials', 'meshes', 'nodes']) { off[k] = (g[k] ??= []).length; }
  const at = push(add.bin), a = add.g, tex = o => { if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (/Texture$/.test(k) && v && v.index !== undefined) v.index += off.textures; else tex(v); } };
  for (const v of a.bufferViews || []) g.bufferViews.push({ ...v, buffer: 0, byteOffset: at + (v.byteOffset || 0) });
  for (const v of a.accessors || []) g.accessors.push({ ...v, bufferView: v.bufferView + off.bufferViews });
  for (const v of a.images || []) g.images.push({ ...v, bufferView: v.bufferView + off.bufferViews }); for (const v of a.samplers || []) g.samplers.push(v);
  for (const v of a.textures || []) g.textures.push({ ...v, ...(v.source !== undefined ? { source: v.source + off.images } : {}), ...(v.sampler !== undefined ? { sampler: v.sampler + off.samplers } : {}) });
  for (const v of a.materials || []) { tex(v); g.materials.push(v); }
  for (const v of a.meshes || []) { for (const p of v.primitives) { for (const k in p.attributes) p.attributes[k] += off.accessors; if (p.indices !== undefined) p.indices += off.accessors; if (p.material !== undefined) p.material += off.materials;
      const q = g.accessors[p.attributes.POSITION]; q.min = q.min.map((x, i) => Math.min(Math.max(x, R.lo[i]), R.hi[i])); q.max = q.max.map((x, i) => Math.min(Math.max(x, R.lo[i]), R.hi[i])); } g.meshes.push(v); }
  for (const v of a.nodes || []) g.nodes.push({ ...v, ...(v.mesh !== undefined ? { mesh: v.mesh + off.meshes } : {}), ...(v.children ? { children: v.children.map(c => c + off.nodes) } : {}) });
  a.nodes.forEach((v, i) => { const j = /^costume-(\w+)$/.exec(v.name || '')?.[1]; if (!R.mats[j] || !v.children) return; const n = g.nodes[off.nodes + i]; delete n.translation; delete n.rotation; delete n.scale; n.matrix = R.mats[j]; (g.nodes[R.joints[j]].children ??= []).push(off.nodes + i); });
  for (const e of a.extensionsUsed || []) if (!(g.extensionsUsed ??= []).includes(e)) g.extensionsUsed.push(e);
  // two zero-size triangles at the corners of the base's box: hiding a part (a handbag) must not re-centre the body either
  const [p, q] = R.raw, c = new Float32Array([...p, ...p, ...p, ...q, ...q, ...q]), pos = acc(Buffer.from(c.buffer), 'VEC3', 5126, 6, { min: p, max: q }); g.meshes.push({ name: 'costume-bounds', primitives: [{ attributes: { POSITION: pos } }] }); g.nodes.push({ name: 'costume-bounds', mesh: g.meshes.length - 1 }); g.scenes[g.scene || 0].nodes.push(g.nodes.length - 1);
  for (const k of ['images', 'samplers', 'textures', 'materials']) if (!g[k].length) delete g[k];
  push(Buffer.alloc(0)); const body = Buffer.concat(chunks), tail = Buffer.alloc((4 - body.length % 4) % 4); g.buffers[0].byteLength = body.length + tail.length;
  let j = Buffer.from(JSON.stringify(g)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]); const h = Buffer.alloc(20), h2 = Buffer.alloc(8);
  h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + body.length + tail.length, 8); h.writeUInt32LE(j.length, 12); h.writeUInt32LE(0x4E4F534A, 16); h2.writeUInt32LE(body.length + tail.length, 0); h2.writeUInt32LE(0x004E4942, 4);
  return Buffer.concat([h, j, h2, body, tail]);
}

// loads base and copy the way the engine does, compares them, and draws the copy in eight poses
const review = async ({ was, now, base, V }) => {
  const T = await import('/node_modules/three/build/three.module.js'), { acquireModel } = await import('/engine/studio/assets.ts'), { Rig } = await import('/engine/studio/rig.ts'), { Actor, loadFaces } = await import('/engine/actor.js'), { Track } = await import('/engine/kit/pose.js'); await loadFaces();
  const fit = { liam: { scale: 1.12, portrait: 'liam', speech: [] }, mia: { scale: 1.12, portrait: 'maya', speech: [] } }[base];
  const load = async data => { const { scene } = await acquireModel({ data }, 2).result, body = new T.Group(), node = new T.Group(); body.add(scene); node.add(body); return new Actor('x', { node, rig: new Rig(scene, body) }, [0, 0, 0], 0, fit); };
  const url = b64 => URL.createObjectURL(new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))])), A = await load(url(was)), B = await load(url(now)), off = [];
  for (const t of [0, 1]) { for (const a of [A, B]) { a.seed = 1; a.T.pose = new Track(t ? { sit: 1, rLf: 1, rAf: 2, lAo: 1, rEl: 0.8, hY: 0.4 } : {}); a.update(t); a.root.updateMatrixWorld(true); }
    for (const [j, x] of A.rig.bones) { const d = x.bone.getWorldPosition(new T.Vector3()).distanceTo(B.rig.bones.get(j).bone.getWorldPosition(new T.Vector3())); if (d > 0.0005) off.push(`${j} ${(d * 1000).toFixed(1)} mm`); }
    for (const j of ['rightHand', 'leftHand', 'head']) { const p = a => new T.Vector3().setFromMatrixPosition(a.rig.anchor(j, true)), d = p(A).distanceTo(p(B)); if (d > 0.01) off.push(`${j} anchor ${(d * 1000).toFixed(0)} mm`); } }
  if (!!A.rig.face !== !!B.rig.face || !!A.animateLaura !== !!B.animateLaura) off.push('the face is not the same');
  const W = 260, H = 330, rd = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); rd.setSize(W, H); rd.shadowMap.enabled = true; const sc = new T.Scene(); sc.background = new T.Color('#9fb0bb'); sc.add(B.root, new T.HemisphereLight('#ffffff', '#8d8078', 2)); const sun = new T.DirectionalLight('#fff4e4', 2.4); sun.position.set(2.5, 4, 4); sun.castShadow = true; sun.shadow.bias = -0.0004; sc.add(sun);
  const cam = new T.PerspectiveCamera(30, W / H, 0.1, 50), out = Object.assign(document.createElement('canvas'), { width: W * 4, height: H * 2 }), g = out.getContext('2d'); B.root.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  const look = [[0, {}, 'smile'], [0.75, {}, 'smile'], [Math.PI / 2, {}, 'smile'], [Math.PI, {}, 'smile'], [0.5, { rAf: 2.9, lAf: 2.9, rAo: 0.2, lAo: 0.2 }, 'happy'], [0.8, { sit: 1, rLf: 1.5, lLf: 1.5, rAf: 0.6, lAf: 0.6 }, 'worried'], [0.9, 'walk', 'o'], [-0.5, { rAf: 0.9, rEl: 1.2, lAo: 1.4, hY: 0.5, hX: 0.2 }, 'talk']];
  look.forEach(([a, pose, face], i) => { B.set({ face, walk: pose === 'walk' }); B.T.pose = new Track(pose === 'walk' ? {} : pose); B.update(pose === 'walk' ? 0.45 : 1); const x = Math.sin(a) * 4.6, z = Math.cos(a) * 4.6; cam.position.set(x, 1.45, z); cam.lookAt(0, 0.98, 0); rd.render(sc, cam); rd.render(sc, cam); g.drawImage(rd.domElement, i % 4 * W, (i >> 2) * H); });
  return { off, jpg: out.toDataURL('image/jpeg', 0.86) };
};

let code = 0;
await withPage('/set-review.html', async (p, errors) => {
  const baseGlb = fs.readFileSync(src), list = name === '--list', R = await p.evaluate(inPage, { b64: baseGlb.toString('base64'), base, name, src: `/episodes/${id}/build/costume.js`, V, list });
  if (list) return console.log(R.list);
  const out = splice(baseGlb, R), full = path.join(ROOT, file), Q = await p.evaluate(review, { was: baseGlb.toString('base64'), now: out.toString('base64'), base, V });
  fs.mkdirSync(path.dirname(full), { recursive: true }); fs.writeFileSync(full, out); const pic = path.join(ROOT, `episodes/${id}/review/costume-${base}-${name}.jpg`); fs.mkdirSync(path.dirname(pic), { recursive: true }); fs.writeFileSync(pic, Buffer.from(Q.jpg.split(',')[1], 'base64'));
  console.log(`${file}: ${R.tri} garment triangles, ${(out.length / 1e6).toFixed(2)} MB\npicture: ${path.relative(ROOT, pic)}`); for (const s of R.say) console.log('NOTE ' + s);
  console.log(Q.off.length ? 'PROBLEM body moved against the base: ' + Q.off.join(', ') : 'body, joints, hands and face stand exactly where the base model has them'); console.log(R.clash.length ? 'SHARED PLANES (under 4 mm apart, facing the same way; look there in a still):\n  ' + R.clash.join('\n  ') : 'no garment surface within 4 mm of another'); if (Q.off.length) code = 1;
  if (errors.length) console.log('page errors', errors.slice(0, 6));
}).catch(e => { console.error(String(e.message).slice(0, 900)); code = 1; });
process.exit(code);
