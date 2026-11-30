// Checks a built outdoor set (Beach or Mountain): self-contained glTF under the Studio import limit, hash matches
// the manifest, textures within Studio's 4096 px cap, cameras and spots sane, and Studio's own project validator passes.
// Usage: node environments/validate-outdoor.mjs beach|mountain
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
const id = process.argv[2], Name = id[0].toUpperCase() + id.slice(1);
const base = new URL(`../public/environments/${id}/`, import.meta.url);
const text = await readFile(new URL(`${Name}.gltf`, base), 'utf8'), gltf = JSON.parse(text);
const manifest = JSON.parse(await readFile(new URL('manifest.json', base), 'utf8'));
const project = JSON.parse(await readFile(new URL(`${Name}.blockfilm`, base), 'utf8'));
assert.equal(gltf.asset.version, '2.0');
for (const uri of [...gltf.buffers, ...(gltf.images ?? [])].map(x => x.uri)) assert(uri.startsWith('data:'), 'Must be self-contained');
for (const a of gltf.accessors) for (const v of [...a.min ?? [], ...a.max ?? []]) assert(Number.isFinite(v), 'Non-finite accessor bound');
assert(Buffer.byteLength(text) < 23_000_000, `Model is ${(text.length / 1e6).toFixed(2)} MB; Studio's import limit is 23 MB`);
assert.equal(createHash('sha256').update(text).digest('hex'), manifest.sha256, 'Model differs from the manifest');
assert(!gltf.nodes.some(n => /actor|character|cast/i.test(n.name ?? '')), 'No cast in the set');
for (const g of manifest.groups) assert(gltf.nodes.some(n => n.name === g), `Missing group ${g}`);
// PNG/JPEG headers give the pixel size without decoding.
for (const image of gltf.images ?? []) {
  const b = Buffer.from(image.uri.split(',')[1], 'base64');
  let w, h;
  if (b[0] === 0x89) {w = b.readUInt32BE(16); h = b.readUInt32BE(20);}
  else for (let i = 2; i < b.length;) {const m = b[i + 1], len = b.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xc3) {h = b.readUInt16BE(i + 5); w = b.readUInt16BE(i + 7); break;} i += 2 + len;}
  assert(w <= 4096 && h <= 4096 && w > 0, 'Texture over 4096 px');
}
for (const [name, [x, y, z]] of Object.entries(manifest.spots)) assert([x, y, z].every(Number.isFinite), `Spot ${name}`);
for (const [name, check] of Object.entries(manifest.spotChecks)) assert.equal(check, 'ok', `Spot ${name}: ${check}`);
const model = project.entities.find(e => e.kind === 'model');
assert(model.modelHeight <= 25 && Math.abs(model.s[1] * model.modelHeight - (manifest.bounds.max[1] - manifest.bounds.min[1])) < .01, 'Model height / scale must restore true size');
assert.equal(Buffer.from(project.assets[model.asset].data.split(',')[1], 'base64').toString(), text, 'Embedded model differs');
const cams = project.entities.filter(e => e.kind === 'camera');
assert(cams.length >= 10 && cams.length === manifest.cameras.length);
for (const c of cams) assert(Math.hypot(...c.p.map((v, i) => v - c.target[i])) > .5, `${c.name} has no direction`);
const bundled = await build({entryPoints: [new URL('../src/storage.ts', import.meta.url).pathname], bundle: true, platform: 'node', format: 'esm', write: false});
const {validate} = await import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString('base64')}`);
validate(project);
console.log(`${Name} validated: ${gltf.meshes.length} meshes, ${gltf.images?.length ?? 0} textures, ${cams.length} cameras, ${Object.keys(manifest.spots).length} spots, ${(text.length / 1e6).toFixed(2)} MB.`);
