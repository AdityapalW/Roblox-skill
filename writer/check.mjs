#!/usr/bin/env node
// Script check: everything about a script that can be verified without a person reading it.
//   node writer/check.mjs <episode id>                      reads episodes/<id>/script.txt (and episode.json if staged)
//   node writer/check.mjs <file.txt | episode.json> [--seconds 60] [--wpm 200] [--narrator tagged|flat]
// script.txt: the narration, with [emotion] tags. Lines starting with "## " name a beat; a first line
// "# seconds: 60 · wpm: 200 · narrator: tagged · genre: comedy" sets the targets (flags win). Other "#" lines are comments.
// Timing comes from the engine's own draft clock (engine/kit/cam.js), so the numbers match the editor exactly.
// Exit code 1 when there is a problem; notes never fail the check. The rules and where they come from: skill/notes/script.md.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { fakeWords, makeW, norm, pauseMarks } from '../engine/kit/cam.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TAGS = ['excited', 'sighs', 'laughs', 'nervous', 'sarcastic', 'shouting', 'sad', 'curious', 'proud', 'mischievously', 'deadpan', 'whispers'];
const LIMITS = { secondsTolerance: 0.1, hookEndsBy: 4, wordsInFirst3s: 8, narratorBy: 25, shortShare: [0.35, 0.6], sentenceNote: 15, sentenceMax: 20, questions: 3, endLine: [4, 15] };
// places the earlier research lives; read in place at run time so no reference line is ever copied into this repo
const REFERENCES = ['Documents/Youtube-Roblox-Skill/style-research', 'Documents/Youtube-Roblox-Skill/reference/transcripts', 'Documents/Higgsfield/roblox-shorts/STYLE_BIBLE.md',
  'Documents/Higgsfield/roblox-shorts/reference/transcript.md', '.claude/skills/roblox-short/SKILL.md', '.claude/skills/roblox-short-v2/references/genres'].map(p => join(homedir(), p));
const OWN_EPISODES = join(ROOT, 'episodes');
// openers every script in the format shares; a match on these alone is not copying
const STOCK = /^(in this (town|world)|in my (town|world)|then there's me|you see)\b/;
const NOT_NAMES = new Set(['I', "I'm", "I'd", "I'll", "I've", 'In', 'The', 'Then', 'Day', 'Mr', 'Mrs', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Roblox', 'OK',
  ...'A An And But So Or Then This That These Those Today Tomorrow Yesterday Now Mine Me My We Our You Your He She It They His Her Its Their Nobody Everybody Everyone Someone Nothing Everything Every Most Some All One Two Three Not No Yes Even Just Still Until When Where What Why How Who If Because After Before Now Here There Except Turns Fine Okay Well Which Each Both Also Only Maybe Never Always Last Next First Second Third By At On For With From To Of As Is Was Are Were Do Did Does Have Had Has Get Got Can Could Would Should Will Let Look See Guess Apparently Honestly Suddenly Finally Instead Zero Best Worst'.split(' ')]);

const args = process.argv.slice(2), flag = n => { const i = args.indexOf('--' + n); return i < 0 ? undefined : args.splice(i, 2)[1]; };
const flags = { seconds: flag('seconds'), wpm: flag('wpm'), narrator: flag('narrator') };
const target = args[0]; if (!target) { console.error('usage: node writer/check.mjs <episode id | script.txt | episode.json> [--seconds N] [--wpm N] [--narrator tagged|flat]'); process.exit(2); }

// ── read the script (and the staged episode, when there is one)
let raw, episode, where;
const dir = join(OWN_EPISODES, target);
if (target.endsWith('.json')) { episode = JSON.parse(readFileSync(target, 'utf8')); raw = episode.script; where = target; }
else if (target.endsWith('.txt')) { raw = readFileSync(target, 'utf8'); where = target; }
else {
  if (existsSync(join(dir, 'episode.json'))) episode = JSON.parse(readFileSync(join(dir, 'episode.json'), 'utf8'));
  raw = existsSync(join(dir, 'script.txt')) ? readFileSync(join(dir, 'script.txt'), 'utf8') : episode?.script; where = `episodes/${target}`;
  if (raw === undefined) { console.error(`no script.txt or episode.json in ${dir}`); process.exit(2); }
}
const head = Object.fromEntries([...(raw.match(/^# .*$/m)?.[0] ?? '').matchAll(/(\w+):\s*([\w.-]+)/g)].map(m => [m[1], m[2]]));
const wpm = +(flags.wpm ?? head.wpm ?? episode?.timing?.wpm ?? 200), seconds = +(flags.seconds ?? head.seconds ?? 0) || null, narrator = flags.narrator ?? head.narrator ?? 'tagged';

// beats: "## name" headings; the text under each. No headings = one beat.
const beats = []; let cur = { name: '(script)', text: '' };
for (const line of raw.split('\n')) { if (line.startsWith('## ')) { if (cur.text.trim()) beats.push(cur); cur = { name: line.slice(3).trim(), text: '' }; } else if (!line.startsWith('#')) cur.text += ' ' + line; }
if (cur.text.trim()) beats.push(cur);
const spoken = beats.map(b => b.text).join(' ').replace(/\s+/g, ' ').trim();          // what the voice gets (tags in)
const plain = spoken.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();         // what the engine times and captions
const words = fakeWords(pauseMarks(spoken).replace(/\[[^\]]*\]/g, ' '), wpm), W = makeW(words), toks = words.map(w => norm(w.w).replace(/'/g, ''));
const duration = words.length ? words.at(-1).e + 0.5 : 0;
const sentences = plain.split(/(?<=[.!?…])\s+/).filter(s => /[a-z0-9]/i.test(s)), count = s => norm(s).split(' ').filter(Boolean).length;
const occurrences = phrase => { const q = norm(phrase).replace(/'/g, '').split(' ').filter(Boolean); let n = 0; for (let i = 0; i + q.length <= toks.length; i++) if (q.every((x, j) => toks[i + j] === x)) n++; return n; };

const out = [], problem = t => out.push(['PROBLEM', t]), note = t => out.push(['note', t]);

// 1. length against the target, at the draft pace
if (seconds) { const off = (duration - seconds) / seconds; if (Math.abs(off) > LIMITS.secondsTolerance) problem(`runs ${duration.toFixed(1)} s at ${wpm} wpm, target ${seconds} s (${off > 0 ? 'cut' : 'add'} about ${Math.abs(Math.round((duration - seconds) * wpm / 60))} words)`); }
else note('no target length given (--seconds or a "# seconds: N" first line), so length is not checked');

// 2. hook: the rule line is the first sentence, over inside the first seconds, and the voice starts dense
const first = sentences[0] ?? '', firstEnd = words[count(first) - 1]?.e ?? 0, in3 = words.filter(w => w.s < 3).length;
if (!/^in (this|my) (town|world|school|city|street)\b/i.test(first)) note(`the first line does not open "In this town/world…": "${first.slice(0, 60)}". Fine for a serial or a title-card open; otherwise it is the format's hook`);
if (firstEnd > LIMITS.hookEndsBy) problem(`the first line ends at ${firstEnd.toFixed(1)} s; the rule must be fully said by ${LIMITS.hookEndsBy} s (it is ${count(first)} words)`);
if (in3 < LIMITS.wordsInFirst3s) problem(`only ${in3} words in the first 3 s (want ${LIMITS.wordsInFirst3s} or more: the voice starts at 0.00 and does not pause)`);
const me = words.find((w, i) => ['i', 'my', 'me', 'im', 'mine'].includes(toks[i]));
if (!me) note('no "I / my / me" anywhere: the format is first person (drama may use third person)');
else if (me.s > LIMITS.narratorBy) note(`the narrator first says "I / my" at ${me.s.toFixed(1)} s; references do it by ${LIMITS.narratorBy} s`);

// 3. phrases as cut times: a cut is written as the first words of a sentence, and the engine lands on the FIRST match
let at = 0;
const firstAt = q => { for (let j = 0; j + q.length <= toks.length; j++) if (q.every((x, k) => toks[j + k] === x)) return j; return -1; };
sentences.forEach((s, i) => {
  const w = norm(s).replace(/'/g, '').split(' ').filter(Boolean), start = at; at += w.length;
  for (let n = Math.min(3, w.length); n <= Math.min(6, w.length); n++) if (firstAt(w.slice(0, n)) === start) { const hits = occurrences(w.slice(0, n).join(' ')); if (hits > 1) note(`"${w.slice(0, n).join(' ')}" (sentence ${i + 1}) is said ${hits} times; a cut on it lands on this first one only`); return; }
  problem(`sentence ${i + 1} cannot be a cut point by phrase: "${w.slice(0, 6).join(' ')}" is said earlier too. Reword one of them, or that cut must use seconds`);
});
if (episode) {
  const ats = [];
  for (const kind of ['shots', 'keys', 'graphics', 'sounds']) (episode[kind] || []).forEach((x, i) => { for (const f of ['at', 'until']) if (typeof x[f] === 'string') ats.push([`${kind} ${i + 1} ${f}`, x[f]]); });
  for (const [what, at] of ats) { const phrase = at.replace(/\s*[+-]\d*\.?\d+$/, ''); const n = occurrences(phrase); if (!n) problem(`${what}: "${phrase}" is not in the script`); else if (n > 1) note(`${what}: "${phrase}" is said ${n} times; it lands on the first`); }   // 'phrase+0.12' checks the phrase
  if (existsSync(join(dir, 'script.txt')) && norm(episode.script.replace(/\[[^\]]*\]/g, ' ')) !== norm(plain)) problem('episode.json "script" differs from script.txt: re-stage from the approved text');
}

// 4. sentences: rhythm, and lines too long to stage (one picture per ~1.2 s is ~4 words; 20 words is 5 pictures on one idea)
const lens = sentences.map(count), short = lens.filter(n => n <= 6).length / (lens.length || 1), avg = lens.reduce((a, b) => a + b, 0) / (lens.length || 1);
lens.forEach((n, i) => { if (n > LIMITS.sentenceMax) problem(`sentence ${i + 1} is ${n} words (max ${LIMITS.sentenceMax}): "${sentences[i].slice(0, 50)}…". Split it`); else if (n > LIMITS.sentenceNote) note(`sentence ${i + 1} is ${n} words; it needs ${Math.round(n / 4)} pictures: "${sentences[i].slice(0, 50)}…"`); });
if (short < LIMITS.shortShare[0] || short > LIMITS.shortShare[1]) note(`${Math.round(short * 100)}% of sentences are 6 words or fewer (references: 40–50%)`);
const questions = sentences.filter(s => s.endsWith('?')).length; if (questions > LIMITS.questions) note(`${questions} questions (references use 0–3, never as the hook)`);
if (first.endsWith('?')) problem('the hook is a question; the format opens on a flat statement');
const last = lens.at(-1) ?? 0; if (last < LIMITS.endLine[0] || last > LIMITS.endLine[1]) note(`the last line is ${last} words (references close on one plain line of up to 15)`);
if (!/\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|hundred|thousand|million)\b/i.test(plain)) note('no number anywhere; the references put an exact number in nearly every script');

// 5. emotion tags
const tags = [...spoken.matchAll(/\[([^\]]*)\]/g)].map(m => m[1].trim().toLowerCase());
// speaker marks (2026-12-18, ep11): [narrator] and every speaker in episodes/<id>/voice/cast.json "speakers" switch the voice, they are not moods
const SPK = new Set(['narrator', ...Object.keys((() => { try { return JSON.parse(readFileSync(join(dir, 'voice', 'cast.json'), 'utf8')).speakers || {}; } catch { return {}; } })())]);
if (narrator === 'flat') { const mood = tags.filter(x => !/^pause\b/.test(x) && !SPK.has(x)); if (mood.length) problem(`narrator is flat but the script has ${mood.length} tags (${[...new Set(mood)].join(', ')})`); }   // [pause] is timing, not a mood
else {
  for (const t of new Set(tags)) if (!TAGS.includes(t)) note(`tag [${t}] is not on the list (${TAGS.join(', ')})`);
  if (tags.includes('whispers')) note('[whispers]: the owner banned whispering in the earlier series; confirm before voicing');
  beats.forEach(b => { const n = (b.text.match(/\[[^\]]*\]/g) || []).length, s = b.text.replace(/\[[^\]]*\]/g, '').split(/(?<=[.!?…])\s+/).filter(x => /[a-z]/i.test(x)).length; if (beats.length > 1 && n === 0) note(`beat "${b.name}" has no emotion tag (about one per beat)`); if (n > Math.max(2, s)) note(`beat "${b.name}" has ${n} tags for ${s} sentences (about one per beat, never one per word)`); });
  if (beats.length === 1 && tags.length < sentences.length / 6) note(`${tags.length} emotion tags for ${sentences.length} sentences (about one per beat)`);
}

// 6. too close to the references: shared runs of 5+ words, and names. Reference text is read where it lives.
const refText = [], refFiles = [];
const take = p => { if (!existsSync(p)) return; if (/\.(md|txt|vtt|srt)$/.test(p)) { refText.push(readFileSync(p, 'utf8')); refFiles.push(p); } else if (!/\.\w+$/.test(p)) for (const f of readdirSync(p)) if (/\.(md|txt|vtt|srt)$/.test(f)) take(join(p, f)); };
REFERENCES.forEach(take);
for (const d of existsSync(OWN_EPISODES) ? readdirSync(OWN_EPISODES) : []) { const f = join(OWN_EPISODES, d, 'episode.json'); if (d !== target && existsSync(f)) refText.push(JSON.parse(readFileSync(f, 'utf8')).script || ''); }
const refToks = norm(refText.join('\n')).replace(/'/g, '').split(' '), grams = new Set(); for (let i = 0; i + 5 <= refToks.length; i++) grams.add(refToks.slice(i, i + 5).join(' '));
const shared = []; for (let i = 0; i + 5 <= toks.length; i++) { const g = toks.slice(i, i + 5).join(' '); if (grams.has(g) && !(STOCK.test(g) && !grams.has(toks.slice(i + 1, i + 6).join(' ')))) { if (shared.length && shared.at(-1).end === i + 4) { shared.at(-1).end = i + 5; shared.at(-1).text += ' ' + toks[i + 4]; } else shared.push({ end: i + 5, text: g }); } }
for (const s of shared) problem(`"${s.text}" also appears in the reference material or another episode: write a new line`);
const refNames = new Set((refText.join('\n').match(/(?<=[a-z,;:"“(] )[A-Z][a-z]{2,}\b/g) || []).filter(n => !NOT_NAMES.has(n)));
const lower = new Set(plain.match(/\b[a-z][a-z']+\b/g) || []), names = [...new Set(plain.match(/\b[A-Z][a-z]{2,}\b/g) || [])].filter(n => !NOT_NAMES.has(n) && !lower.has(n.toLowerCase()));
const taken = names.filter(n => refNames.has(n)); if (taken.length) note(`names that also appear in the reference notes (check they are not a reference creator's character): ${taken.join(', ')}`);
if (!refFiles.length) note('no reference files could be read, so closeness to the references was not checked');

// 7. open / close loops (writer/open-close-loops.md): episodes/<id>/loops.md has one row per sentence,
//    | line | closes | opens | note |   closes: loop letters ("A" or "A, B" or "—"); opens: "B: the question" (";" between two)
const loopsFile = join(dir, 'loops.md'), starts = []; { let n = 0; for (const s of sentences) { starts.push(words[n]?.s ?? 0); n += count(s); } }
if (!target.includes('.') && existsSync(loopsFile)) {
  const rows = readFileSync(loopsFile, 'utf8').split('\n').map(l => l.split('|').map(c => c.trim())).filter(c => /^\d+$/.test(c[1] ?? ''));
  const ids = c => [...(c || '').matchAll(/(?:^|[;,]\s*)([A-Z]\d?)\b/g)].map(m => m[1]);
  if (rows.length !== sentences.length) problem(`loops.md has ${rows.length} rows but the script has ${sentences.length} sentences (run with --lines to see them numbered)`);
  const live = new Set(), seen = new Set(); let lastOpen = 0;
  rows.forEach((r, i) => {
    const n = +r[1], closes = ids(r[2]), opens = ids(r[3]), t = starts[i] ?? 0, isLast = i === rows.length - 1;
    for (const c of closes) { if (!live.has(c)) problem(`loops: line ${n} closes ${c}, which is not open`); live.delete(c); }
    for (const o of opens) { if (seen.has(o)) problem(`loops: line ${n} opens ${o} a second time`); seen.add(o); live.add(o); }
    if (!closes.length && !opens.length && !/setup/i.test(r[4] || '')) problem(`loops: line ${n} is a dead line (opens nothing, closes nothing): cut it, merge it, or mark it "setup" with a reason`);
    if (i === 0 && !opens.length) problem('loops: line 1 opens no loop');
    if (opens.length) { if (t - lastOpen > 10) problem(`loops: no new question for ${(t - lastOpen).toFixed(1)} s before line ${n} (max 10 s)`); else if (t - lastOpen > 7) note(`loops: ${(t - lastOpen).toFixed(1)} s without a new question before line ${n} (aim for 3–7 s)`); lastOpen = t; }
    if (!isLast && live.size === 0) problem(`loops: nothing is left open after line ${n} (${t.toFixed(1)} s): the viewer can leave here`);
    if (live.size > 2) problem(`loops: ${live.size} questions open after line ${n} (${[...live].join(', ')}); close one before opening another`);
    if (isLast && opens.length) note(`loops: the last line opens ${opens.join(', ')}; only right if it points back at line 1`);
  });
  const end = rows.length ? starts[rows.length - 1] ?? duration : 0; if (duration - lastOpen > 10 && rows.length) note(`loops: the last new question is at ${lastOpen.toFixed(1)} s, ${(duration - lastOpen).toFixed(1)} s before the end`);
  const unpaid = [...live].filter(l => !ids(rows.at(-1)?.[3]).includes(l)); if (unpaid.length) problem(`loops: never closed: ${unpaid.join(', ')}`);
} else if (!target.includes('.')) note('no loops.md: the open/close loop map has not been written');
if (args.includes('--lines')) sentences.forEach((s, i) => console.log(`${String(i + 1).padStart(3)}  ${starts[i].toFixed(1).padStart(5)} s  ${s}`));

// ── report
console.log(`${where}: ${words.length} words, ${duration.toFixed(1)} s at ${wpm} wpm${seconds ? ` (target ${seconds} s)` : ''}, ${sentences.length} sentences, average ${avg.toFixed(1)} words, ${Math.round(short * 100)}% short, ${tags.length} tags, narrator ${narrator}`);
if (beats.length > 1) { let n = 0; console.log('beats (start, share of runtime):'); for (const b of beats) { const t = words[n]?.s ?? duration; console.log(`  ${t.toFixed(1).padStart(5)} s  ${String(Math.round(t / duration * 100)).padStart(3)}%  ${b.name}`); n += count(b.text.replace(/\[[^\]]*\]/g, ' ')); } }
console.log(`names: ${names.join(', ') || 'none'} · reference files read: ${refFiles.length}`);
for (const [level, text] of out.sort((a, b) => (a[0] === 'PROBLEM' ? 0 : 1) - (b[0] === 'PROBLEM' ? 0 : 1))) console.log(`${level.padEnd(7)} ${text}`);
const bad = out.filter(o => o[0] === 'PROBLEM').length; console.log(bad ? `${bad} problem(s)` : 'no problems'); process.exit(bad ? 1 : 0);
