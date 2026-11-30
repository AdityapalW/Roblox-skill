// node scripts/probe.mjs <project-url> '[[x,y,z],...]'  → ground heights below each point
import { chromium } from 'playwright-core';
const [project, pts] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const p = await b.newPage();
await p.goto('http://127.0.0.1:5210/render.html?probe=1&project=' + encodeURIComponent(project));
await p.waitForFunction(() => window.__status === 'done', null, { timeout: 180000 });
console.log(JSON.stringify(await p.evaluate(x => window.__ground(JSON.parse(x)), pts)));
await b.close();
