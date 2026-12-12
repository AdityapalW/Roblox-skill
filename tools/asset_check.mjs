// Asset check: for each thing an episode needs, the closest props and sets in both libraries (the studio's 377 props
// and 27 sets with their marks and saved cameras, plus ours in assets/). Reads the manifests from disk; no server.
//   node tools/asset_check.mjs episodes/<id>/assets-needed.md      one need per list line or table row
//   node tools/asset_check.mjs "pizza box" "bus stop" "school hallway"
//   add --json for machine output, --top 8 for more candidates
// It ranks; it does not decide. The have / substitute / build call is made by reading the candidates
// (skill/notes/assets.md, "Asset check").
import { existsSync, readFileSync } from 'node:fs';
import { props, sets, setInfo } from './library.mjs';

const args = process.argv.slice(2), json = args.includes('--json'), top = +(args[args.indexOf('--top') + 1] || 5) || 5;
const inputs = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--top');
if (!inputs.length) { console.error('usage: node tools/asset_check.mjs <assets-needed.md | "need" "need" ...> [--json] [--top n]'); process.exit(1); }
// needs: list lines ("- pizza box: held by Mia") and table rows of a file, or the arguments themselves
const needs = inputs.flatMap(a => !existsSync(a) ? [a] : readFileSync(a, 'utf8').split('\n').map(l => /^\s*(?:[-*+]|\d+[.)])\s+(?:\[.\]\s*)?(.+)$/.exec(l)?.[1] ?? (/^\s*\|(?!\s*:?-)(.+)\|\s*$/.exec(l)?.[1].replace(/\|/g, ' ')))
  .filter(Boolean).map(l => l.replace(/[*_`]/g, '').trim()).filter(l => l && !/^(item|need|asset|prop|set)\s+(what|notes?|description|where|status)/i.test(l)));

const SAME = [['phone', 'smartphone', 'cellphone', 'mobile'], ['car', 'vehicle', 'sedan', 'suv', 'coupe'], ['sofa', 'couch'], ['tv', 'television'], ['money', 'cash', 'dollar', 'bill', 'banknote'],
  ['bag', 'backpack', 'rucksack'], ['trash', 'garbage', 'bin', 'dumpster'], ['street', 'road', 'suburban', 'downtown', 'neighbourhood', 'neighborhood'], ['shop', 'store'], ['bathroom', 'restroom', 'toilet'],
  ['lunchroom', 'cafeteria', 'canteen'], ['prison', 'jail', 'cell'], ['present', 'gift'], ['lamp', 'light', 'streetlight', 'lamppost'], ['photo', 'picture', 'frame'], ['paper', 'note', 'letter', 'page', 'card'],
  ['cup', 'mug', 'glass'], ['chair', 'seat', 'stool'], ['table', 'desk', 'counter'], ['bike', 'bicycle'], ['kitchen', 'dining'], ['woods', 'forest', 'tree'], ['house', 'home'], ['train', 'subway', 'metro']];
const STOP = new Set('a an the of on in at for to with and or by from her his their my is that this held holds holding small big large old new red blue green one two set prop needs need it its as who where'.split(' '));
const stem = w => w.length > 3 ? w.replace(/(ies)$/, 'y').replace(/(es|s)$/, '') : w;
const words = s => (s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter(w => w && !STOP.has(w)).map(stem);
const widen = w => [w, ...SAME.filter(g => g.map(stem).includes(w)).flat().map(stem)];
// score: a need word found in the name counts most, then tags, then notes; a synonym counts half
function score(need, fields) {   // fields: [[text, weight]]
  let total = 0; const hit = [];
  for (const w of need) {
    let best = 0;
    for (const [text, weight] of fields) { const have = new Set(words(text)); for (const [i, v] of widen(w).entries()) if (have.has(v)) best = Math.max(best, weight * (i ? 0.5 : 1)); }
    if (best) hit.push(w); total += best;
  }
  return { score: need.length ? total / need.length : 0, hit };
}
const P = props(), S = sets().map(s => ({ ...s, ...setInfo(s.dir) }));
const report = needs.map(text => {
  const head = words(text.split(/[:(—–]| - /)[0]), need = head.length ? head : words(text);   // the thing itself is before the colon; the rest is where and how
  const found = [
    ...P.map(p => ({ kind: 'prop', id: p.id, label: p.label, where: p.ours ? 'ours' : p.pack, height: p.height, ...score(need, [[p.id + ' ' + p.label, 3], [(p.tags || []).join(' '), 2], [p.notes, 1]]) })),
    ...S.map(s => ({ kind: 'set', id: s.dir, label: s.name, where: s.ours ? 'ours' : 'studio', marks: Object.keys(s.marks), cameras: Object.keys(s.cameras),
      ...score(need, [[s.dir + ' ' + s.name, 3], [(s.tags || []).join(' '), 2], [Object.entries(s.marks).map(([k, v]) => k + ' ' + (v.note || '')).join(' ') + ' ' + Object.keys(s.cameras).join(' '), 1.5]]) })),
  ].filter(c => c.score > 0).sort((a, b) => b.score - a.score).slice(0, top);
  // a first guess only: every word of the need in a name → probably have it; some → look at these; none → build
  const guess = !found.length ? 'build' : found[0].score >= 2.5 ? 'have?' : 'substitute?';
  return { need: text, guess, found };
});
if (json) console.log(JSON.stringify(report, null, 1));
else for (const r of report) {
  console.log(`\n${r.need}\n  first guess: ${r.guess}`);
  for (const c of r.found) console.log(`  ${c.score.toFixed(1)}  ${c.kind} ${c.id}  "${c.label}"  [${c.where}]${c.height ? `  ${(+c.height).toFixed(2)} m` : ''}${c.kind === 'set' ? `  ${c.marks.length} marks, ${c.cameras.length} cameras` : ''}  (matched: ${c.hit.join(', ')})`);
  if (!r.found.length) console.log('  nothing close in either library');
}
if (!json) console.log(`\n${P.length} props, ${S.length} sets searched. Decide per item: have (id) · substitute (id + what differs) · build (one-line spec). See skill/notes/assets.md.`);
