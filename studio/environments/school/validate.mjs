// Checks the built School outputs: structure, props, size, determinism hash and the studio's own project validator.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
const base = new URL('../../public/environments/school/', import.meta.url);
const text = await readFile(new URL('School.gltf', base), 'utf8'), gltf = JSON.parse(text);
const manifest = JSON.parse(await readFile(new URL('manifest.json', base), 'utf8'));
assert.equal(gltf.asset.version, '2.0');
for (const name of ['Hallway', 'Front entrance', 'Classroom', 'Security room', 'Exterior', 'Grounds', 'Entrance lobby', 'West corridor and stairs', 'Rear connector', 'Gymnasium', 'Science lab', 'Cafeteria', 'Theater', 'Rear parking lot']) assert(gltf.nodes.some(n => n.name === name), `Missing ${name}`);
assert(!gltf.nodes.some(n => /actor|character|cast/i.test(n.name ?? '')), 'No cast in the set');
for (const uri of [...gltf.buffers, ...(gltf.images ?? [])].map(x => x.uri)) assert(uri.startsWith('data:'), 'Must be self-contained');
for (const a of gltf.accessors) for (const v of [...a.min ?? [], ...a.max ?? []]) assert(Number.isFinite(v));
assert(Buffer.byteLength(text) < 23_000_000, 'Model must fit the studio import limit');
assert.equal(createHash('sha256').update(text).digest('hex'), manifest.sha256, 'Model differs from the manifest');
assert(manifest.lockerCount >= 30, 'Hallway needs its lockers');
const {innerWidth, innerDepth, innerHeight} = manifest.heroLocker, ch = manifest.characterHeight;
// An R6 at height ch is 0.785 ch wide and 0.235 ch deep; the hero locker must hold one standing.
assert(innerWidth > .785 * ch && innerDepth > .235 * ch && innerHeight > ch, 'Hero locker too small for a character');
const project = JSON.parse(await readFile(new URL('School.blockfilm', base), 'utf8'));
assert.equal(project.name, 'School'); assert.equal(project.lighting, 'Night');
assert(!project.entities.some(e => e.kind === 'actor'));
assert.equal(project.entities.filter(e => e.kind === 'camera').length, 20);
const models = project.entities.filter(e => e.kind === 'model');
assert.equal(models.length, 1 + manifest.props.length, 'Set plus one entity per prop');
for (const e of models) assert(e.modelHeight > .05 && e.modelHeight <= 25);
assert.equal(Buffer.from(project.assets['school-model'].data.split(',')[1], 'base64').toString(), text);
for (const [i, prop] of manifest.props.entries()) {
  const file = await readFile(new URL(prop.file, base), 'utf8');
  assert.equal(Buffer.from(project.assets[`school-prop-${i}`].data.split(',')[1], 'base64').toString(), file, `${prop.name} asset mismatch`);
}
const bundled = await build({entryPoints: [new URL('../../src/storage.ts', import.meta.url).pathname], bundle: true, platform: 'node', format: 'esm', write: false});
const {validate} = await import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString('base64')}`);
validate(project);
console.log(`School validated: ${gltf.meshes.length} meshes, ${manifest.lockerCount} lockers, ${manifest.props.length} door props, 20 cameras, ${(text.length / 1e6).toFixed(2)} MB.`);
