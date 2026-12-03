// Refreshes the editor's library indexes (run from studio/: node scripts/index-library.mjs).
//  - public/environments/index.json: one entry per folder that has a <Name>.blockfilm. `files` maps each embedded
//    project asset to the file with identical bytes, so a set placed in the editor references a URL instead of
//    copying the model into the project.
//  - public/props/index.json: one entry per public/props/<pack>/manifest.json (labels kept from the old index).
import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import { join } from 'node:path';

const pub = new URL('../public/', import.meta.url).pathname;
const read = async p => { try { return JSON.parse(await readFile(p, 'utf8')); } catch { return undefined; } };

const envRoot = join(pub, 'environments'), oldEnv = await read(join(envRoot, 'index.json')) ?? [];
// Retired from the Sets library by the user (2026-12-02, "low quality"). Files stay: old episodes load them by URL.
const RETIRED = new Set(['apartment-block', 'barber-corner', 'corner-store', 'gag-rooms', 'school-shower']);
const sets = [];
for (const dir of (await readdir(envRoot)).sort()) {
  if (RETIRED.has(dir)) continue;
  const path = join(envRoot, dir);
  if (!(await stat(path)).isDirectory()) continue;
  const names = await readdir(path), project = names.find(n => n.endsWith('.blockfilm'));
  if (!project) continue;
  const doc = await read(join(path, project)); if (!doc) continue;
  const candidates = names.filter(n => /\.(gltf|glb)$/i.test(n));
  const bytes = new Map(await Promise.all(candidates.map(async n => [n, await readFile(join(path, n))])));
  const files = {};
  for (const [id, asset] of Object.entries(doc.assets ?? {})) {
    const m = /^data:[^;]*;base64,(.*)$/.exec(asset.data ?? ''); if (!m) continue;
    const data = Buffer.from(m[1], 'base64');
    for (const [n, b] of bytes) if (b.equals(data)) { files[id] = n; break; }
  }
  const old = oldEnv.find(e => e.dir === dir) ?? {};
  const model = candidates.find(n => n.replace(/\.(gltf|glb)$/i, '') === project.replace('.blockfilm', '')) ?? candidates[0] ?? '';
  sets.push({ name: old.name ?? doc.name ?? dir, dir, project: `${dir}/${project}`, model: `${dir}/${model}`, files });
  console.log(`set ${dir}: ${Object.keys(files).length}/${Object.keys(doc.assets ?? {}).length} assets mapped to files`);
}
await writeFile(join(envRoot, 'index.json'), JSON.stringify(sets, null, 1) + '\n');

const propRoot = join(pub, 'props'), oldProps = await read(join(propRoot, 'index.json')) ?? [];
const packs = [];
for (const pack of (await readdir(propRoot)).sort()) {
  const manifest = join(propRoot, pack, 'manifest.json');
  const items = await read(manifest); if (!Array.isArray(items)) continue;
  const old = oldProps.find(p => p.pack === pack) ?? {};
  packs.push({ pack, label: old.label ?? pack, manifest: `${pack}/manifest.json` });
  console.log(`props ${pack}: ${items.length} items`);
}
await writeFile(join(propRoot, 'index.json'), JSON.stringify(packs, null, 1) + '\n');
