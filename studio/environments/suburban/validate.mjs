// Checks the Suburban outputs: self-contained, cast-free, real scale, under the import cap, and accepted by the Studio validator.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const base = new URL('../../public/environments/suburban/', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('manifest.json', base), 'utf8'));
for (const [file, info] of Object.entries(manifest.files)) {
  const text = await readFile(new URL(file, base), 'utf8'), gltf = JSON.parse(text);
  assert.equal(createHash('sha256').update(text).digest('hex'), info.sha256, `${file} differs from the manifest`);
  assert(text.length < 23_000_000, `${file} exceeds the 23 MB import cap`);
  assert(info.size[1] >= .05 && info.size[1] <= 25, `${file} height must fit Studio modelHeight 0.05-25 m`);
  for (const b of gltf.buffers) assert(b.uri.startsWith('data:'), `${file} must be self-contained`);
  for (const i of gltf.images ?? []) assert(i.uri.startsWith('data:'), `${file} textures must be embedded`);
  assert(!gltf.nodes.some(n => /actor|character|cast/i.test(n.name ?? '')), `${file} contains cast`);
  for (const a of gltf.accessors) for (const v of [...a.min ?? [], ...a.max ?? []]) assert(Number.isFinite(v));
}
const map = JSON.parse(await readFile(new URL('Suburban.gltf', base), 'utf8'));
for (const name of ['Street', 'Houses', 'Yards', 'Streetlights', 'Park', 'Cemetery', 'Bedrooms', 'Backdrop', 'Upstairs landing', 'Corner market', 'Rear lane', 'Lantern Green', 'Distant neighborhood']) assert(map.nodes.some(n => n.name === name), `Missing ${name}`);
const hero = JSON.parse(await readFile(new URL('Streetlight-hero.gltf', base), 'utf8'));
for (const name of ['Streetlight hero', 'Base', 'Bend', 'Head', 'Glow pool']) assert(hero.nodes.some(n => n.name === name), `Hero lamp missing ${name}`);
const bend = hero.nodes.find(n => n.name === 'Bend');
assert.equal(bend.matrix?.[13] ?? bend.translation?.[1], manifest.heroLamp.bendPivotHeight, 'Bend pivot must sit at the manifest height');
const project = JSON.parse(await readFile(new URL('Suburban.blockfilm', base), 'utf8'));
assert(!project.entities.some(e => e.kind === 'actor'));
for (const name of ['Cemetery gate', 'Cemetery garden path', 'Cemetery overview'])
  assert(project.entities.some(e => e.kind === 'camera' && e.name === `Suburban ${name}`), `Missing cemetery camera ${name}`);
const cemetery = map.nodes.find(n => n.name === 'Cemetery');
assert(cemetery.children.some(index => map.nodes[index].name.startsWith('Cemetery soil-')), 'Missing textured grave mound');
for (const e of project.entities.filter(e => e.kind === 'model')) {
  assert.deepEqual(e.s, [1, 1, 1], `${e.name} must import at real scale`);
  const file = {'suburban-model': 'Suburban.gltf', 'suburban-lamplight': 'Suburban-lamplight.gltf', 'suburban-hero-lamp': 'Streetlight-hero.gltf'}[e.asset];
  assert.equal(Buffer.from(project.assets[e.asset].data.split(',')[1], 'base64').toString(), await readFile(new URL(file, base), 'utf8'));
}
const bundled = await build({entryPoints: [new URL('../../src/storage.ts', import.meta.url).pathname], bundle: true, platform: 'node', format: 'esm', write: false});
const {validate} = await import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString('base64')}`);
validate(project);
console.log(`Suburban validated: ${Object.keys(manifest.files).length} models, ${map.meshes.length} map meshes, ${project.entities.filter(e => e.kind === 'camera').length} cameras, real scale, no cast.`);
