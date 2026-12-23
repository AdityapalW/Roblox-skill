// Build an episode's own props and add their rows to the shared library, safely while other chats do the same.
//   node tools/draft-props.mjs <episode id> [name ...]
// episodes/<id>/build/props.js runs in a browser page (canvas textures work) and exports
//   export const LABEL = { peacock: 'Peacock with an open tail, 1.4 m', ... };      one entry per prop
//   export function make(name) { ...; return group; }                               a three.js Group: metres, base at y 0, front +z
// Each becomes assets/props/<prefix>-<name>.glb and the library id <prefix>-<name>, where prefix is crush-NN (or the episode id).
import fs from 'node:fs'; import path from 'node:path'; import { withPage, lock, ROOT } from './draft-page.mjs';
const [id, ...want] = process.argv.slice(2); if (!id) { console.error('usage: node tools/draft-props.mjs <episode id> [name ...]'); process.exit(2); }
const pre = id.match(/^crush-\d\d/)?.[0] ?? id, rows = []; let failed = 0;
await withPage('/set-review.html', async (p, errors) => {
  const src = `/episodes/${id}/build/props.js?v=${Date.now()}`, names = want.length ? want : await p.evaluate(async s => Object.keys((await import(s)).LABEL), src);
  for (const name of names) {
    const r = await p.evaluate(async ([s, n]) => { const T = await import('/node_modules/three/build/three.module.js'), { GLTFExporter } = await import('/node_modules/three/examples/jsm/exporters/GLTFExporter.js'), M = await import(s);
      if (!M.LABEL[n]) return { error: 'no LABEL for ' + n }; const o = await M.make(n); o.updateMatrixWorld(true); let tri = 0; o.traverse(m => { if (m.isMesh) tri += (m.geometry.index ?? m.geometry.attributes.position).count / 3; });
      const b = new T.Box3().setFromObject(o), buf = new Uint8Array(await new GLTFExporter().parseAsync(o, { binary: true })); let bin = ''; for (let i = 0; i < buf.length; i += 32768) bin += String.fromCharCode(...buf.subarray(i, i + 32768));
      return { data: btoa(bin), label: M.LABEL[n], size: b.getSize(new T.Vector3()).toArray(), min: b.min.toArray(), tri: Math.round(tri) }; }, [src, name]).catch(e => ({ error: e.message.slice(0, 400) }));
    if (r.error) { failed++; console.log(name, 'FAILED', r.error); continue; }
    const data = Buffer.from(r.data, 'base64'), full = `${pre}-${name}`; fs.writeFileSync(path.join(ROOT, 'assets/props', full + '.glb'), data);
    rows.push({ id: full, label: r.label, file: full + '.glb', height: +r.size[1].toFixed(4), size: r.size.map(v => +v.toFixed(4)), tags: [pre, 'crush'], notes: `Made in code by episodes/${id}/build/props.js.`, triangles: r.tri, bytes: data.length });
    console.log(full, r.size.map(v => v.toFixed(3)).join(' x '), 'm, lowest y', r.min[1].toFixed(3), r.tri, 'tris', (data.length / 1e6).toFixed(2), 'MB');
  }
  if (errors.length) console.log('page errors', errors.slice(0, 6));
});
if (rows.length) await lock('manifest', () => { const f = path.join(ROOT, 'assets/props/manifest.json'), list = JSON.parse(fs.readFileSync(f, 'utf8')).filter(x => !rows.some(r => r.id === x.id)), tmp = f + '.' + process.pid; fs.writeFileSync(tmp, JSON.stringify([...list, ...rows], null, 1) + '\n'); fs.renameSync(tmp, f); console.log('library rows', list.length + rows.length); });
process.exit(failed ? 1 : 0);
