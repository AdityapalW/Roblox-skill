// Both asset libraries read from disk: the studio's (read-only, in place) and ours (assets/). Used by the dev server
// (vite.config.js: /api/props, /api/sets, /api/sets/<dir>) and by tools/asset_check.mjs, so they always agree.
//   ours:  assets/props/manifest.json  [{ id, label, file, height, tags, notes, grip, bounds }]  + assets/props/<file>
//          assets/sets/<dir>/set.json  { dir, name, tags, notes, lighting, models: [{ file, bounds }], marks, cameras }
// An id of ours that also exists in the studio library replaces the studio one (tools/asset-kit.mjs refuses to make one).
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const STUDIO = join(homedir(), 'Documents/Youtube-Roblox-Skill/studio');
export const OURS = process.env.ASSETS_DIR || join(ROOT, 'assets');   // ASSETS_DIR: a throwaway library for trying things out
const read = f => JSON.parse(readFileSync(f, 'utf8'));

export const ourProps = () => existsSync(join(OURS, 'props/manifest.json')) ? read(join(OURS, 'props/manifest.json')) : [];
export const ourSets = () => existsSync(join(OURS, 'sets')) ? readdirSync(join(OURS, 'sets')).filter(d => existsSync(join(OURS, 'sets', d, 'set.json'))).sort().map(d => read(join(OURS, 'sets', d, 'set.json'))) : [];
export const ourSet = dir => /^[a-z0-9-]{1,60}$/.test(dir) && existsSync(join(OURS, 'sets', dir, 'set.json')) ? read(join(OURS, 'sets', dir, 'set.json')) : null;

// Project-local rooms can be authored alone and placed into an existing Studio set.
export const placedSets = dir => ourSets().filter(set => set.placement?.dir === dir);

// every prop: { id, pack, label, url, height, tags, notes, ours?, grip? }
export function props() {
  const all = ourProps().map(p => ({ id: p.id, pack: 'ours', label: p.label || p.id, url: `/assets/props/${p.file}`, height: p.height, tags: p.tags || [], notes: p.notes || '', grip: p.grip, ours: true }));
  const seen = new Set(all.map(p => p.id)), root = join(STUDIO, 'public/props');
  for (const p of read(join(root, 'index.json'))) {
    const m = read(join(root, p.manifest));
    for (const it of Array.isArray(m) ? m : m.props || []) if (it.file && !seen.has(it.id)) { seen.add(it.id); all.push({ id: it.id, pack: p.pack, label: it.label || it.id, url: `/props/${p.pack}/${it.file}`, height: it.height, tags: it.tags || [], notes: it.notes || '' }); }
  }
  return all;
}

const studioSets = () => read(join(STUDIO, 'public/environments/index.json'));
// every set: { dir, name, ours? }
export function sets() {
  const mine = ourSets().map(s => ({ dir: s.dir, name: s.name, ours: true, tags: s.tags || [] })), seen = new Set(mine.map(s => s.dir));
  return [...studioSets().filter(s => !seen.has(s.dir)).map(s => ({ dir: s.dir, name: s.name })), ...mine];
}
// one set: { dir, name, lighting, cameras: { name: { p, target, focal } }, marks: { name: { p, note, from } }, ours? }
// marks: the set's own, then the ones saved from the set page (sets/<dir>.json)
export function setInfo(dir) {
  const marks = {}, cameras = {}, saved = join(ROOT, 'sets', dir + '.json'), mine = ourSet(dir);
  let name, lighting;
  if (mine) {
    ({ name, lighting } = mine); Object.assign(cameras, mine.cameras);
    for (const [k, v] of Object.entries(mine.marks || {})) marks[k] = { ...v, from: 'set' };
  } else {
    const entry = studioSets().find(s => s.dir === dir); if (!entry) return null;
    const doc = read(join(STUDIO, 'public/environments', entry.project)); name = entry.name; lighting = doc.lighting;
    for (const e of doc.entities) if (e.kind === 'camera' && e.target) cameras[e.name] = { p: e.p, target: e.target, focal: e.focal };
    const spots = join(STUDIO, 'kit/data/spots', dir + '.json');
    if (existsSync(spots)) for (const [k, v] of Object.entries(read(spots))) marks[k] = { p: v.p, note: v.note, from: 'studio' };
  }
  for (const addon of placedSets(dir)) {
    const { origin, scale, cameraPrefix, markPrefix } = addon.placement;
    const place = p => p.map((value, i) => +(origin[i] + value * scale[i]).toFixed(4));
    for (const [k, v] of Object.entries(addon.cameras || {}))
      cameras[cameraPrefix + k] = { ...v, p: place(v.p), target: place(v.target) };
    for (const [k, v] of Object.entries(addon.marks || {}))
      marks[markPrefix + k] = { ...v, p: place(v.p), from: 'addition' };
  }
  if (existsSync(saved)) for (const [k, v] of Object.entries(read(saved))) marks[k] = { ...v, from: 'ours' };
  return { dir, name, lighting, cameras, marks, ...(mine ? { ours: true } : {}) };
}
