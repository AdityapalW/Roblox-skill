// Mid-shot stills tiled into contact sheets (7 across, 42 per sheet). Works from any cwd.
//   node scripts/contact-sheet.mjs <project-url> <slug> [--res 720|1080] [--hot]
// Writes studio/renders/<slug>-sheet-N.jpg. Exit: 0 ok | nonzero = render-safe or ffmpeg failed.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, unlinkSync, mkdtempSync, copyFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';

const here = dirname(fileURLToPath(import.meta.url));
const studio = join(here, '..'), renders = join(studio, 'renders');
const [project, slug, ...rest] = process.argv.slice(2);
if (!project || !/^[a-z0-9_.-]{1,60}$/i.test(slug || '')) { console.error('usage: contact-sheet.mjs <project-url> <slug> [--res 720|1080] [--hot]'); process.exit(1); }
const res = rest.includes('--res') ? rest[rest.indexOf('--res') + 1] : '720';
const PER_ROW = 7, PER_SHEET = 42;
const fail = m => { console.error('contact-sheet: ' + m); process.exit(1); };

// Project JSON: public/ on disk first, else the dev server.
const disk = join(studio, 'public', project);
const json = existsSync(disk) ? JSON.parse(readFileSync(disk, 'utf8'))
  : await fetch('http://127.0.0.1:5210' + project).then(r => r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))).catch(e => fail(`cannot load ${project}: ${e.message}`));
const mids = json.clips.filter(c => c.track === 'shot').sort((a, b) => a.start - b.start).map(c => ((c.start + c.end) / 2).toFixed(2));
if (!mids.length) fail('project has no shot clips');

// Clear this slug's old stills and sheets only.
const stillRe = new RegExp(`^${slug.replace(/\./g, '\\.')}-(\\d+(\\.\\d+)?|sheet-\\d+)\\.jpg$`);
for (const f of readdirSync(renders)) if (stillRe.test(f)) unlinkSync(join(renders, f));

const r = spawnSync('node', [join(here, 'render-safe.mjs'), project, slug, '--stills', mids.join(','), '--res', res, ...rest.filter(a => a === '--hot')], { stdio: 'inherit' });
if (r.status !== 0) process.exit(r.status || 1);

// Tile in shot order, one ffmpeg call per sheet.
const tmp = mkdtempSync(join(tmpdir(), 'sheet-'));
try {
  for (let s = 0; s * PER_SHEET < mids.length; s++) {
    const chunk = mids.slice(s * PER_SHEET, (s + 1) * PER_SHEET);
    chunk.forEach((t, i) => copyFileSync(join(renders, `${slug}-${t}.jpg`), join(tmp, `${String(i).padStart(3, '0')}.jpg`)));
    const dest = join(renders, `${slug}-sheet-${s + 1}.jpg`);
    const f = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', join(tmp, '%03d.jpg'), '-vf', `scale=${json.ratio === '16:9' ? '384:216' : json.ratio === '1:1' ? '300:300' : '216:384'},tile=${PER_ROW}x${Math.ceil(chunk.length / PER_ROW)}`, '-frames:v', '1', '-update', '1', dest], { stdio: 'inherit' });
    if (f.status !== 0) fail('ffmpeg failed');
    console.log(`${dest} (${chunk.length} shots, row-major)`);
    chunk.forEach((_, i) => rmSync(join(tmp, `${String(i).padStart(3, '0')}.jpg`)));
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }
