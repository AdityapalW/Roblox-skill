// Headless render entry (render.html). Driven by scripts/render.mjs:
//   ?project=<url>&out=<file>&res=1080[&start=&end=]   → streams an MP4 to renders/<file> through the dev server
//   ?project=<url>&stills=1.5,8,20&out=<prefix>         → writes PNG stills renders/<prefix>-<t>.png
import { renderMovie, paintCaption } from './export';
import { Sound } from './audio';
import { Stage } from './stage';
import { ratioNumber, type Project } from './project';
import { dimensions } from './film-format';

const q = new URLSearchParams(location.search);
const log = (s: string) => { document.getElementById('log')!.textContent = s; (window as any).__status = s; };
const put = async (file: string, position: number, data: BlobPart) => {
  const r = await fetch(`/__render-out?file=${encodeURIComponent(file)}&position=${position}`, { method: 'POST', body: new Blob([data]) });
  if (!r.ok) throw new Error('write failed ' + r.status);
};
async function main() {
  const project: Project = await (await fetch(q.get('project')!)).json();
  const out = q.get('out') || 'render';
  const res = Number(q.get('res') || 1080) as 720 | 1080;
  const stills = q.get('stills');
  if (q.has('probe')) {
    // Debug: window.__ground([[x,y,z],…]) → height of the first surface below each point.
    const { Raycaster, Vector3 } = await import('three');
    const stage = new Stage(document.getElementById('mount')!, project); await stage.ready(); stage.evaluate(0, false);
    (window as any).__ground = (pts: number[][]) => pts.map(([x, y, z, dx = 0, dy = -1, dz = 0]) => {
      const hit = new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz).normalize()).intersectObjects([...stage.parts.values()].map(p => p.node), true)[0];
      return hit ? (dy === -1 ? +hit.point.y.toFixed(3) : +hit.distance.toFixed(2)) : null;
    });
    log('done'); return;
  }
  if (stills) {
    const stage = new Stage(document.getElementById('mount')!, project); (window as any).__stage = stage;
    await document.fonts.ready; await stage.ready();
    const [width, height] = dimensions(project, res === 1080 ? 1080 : 720);
    const renderer = Stage.exportRenderer(); renderer.setSize(width, height, false); stage.quality(project.quality, true);
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    for (const t of stills.split(',').map(Number)) {
      stage.evaluate(t, false); stage.drawFilm(renderer, t, ratioNumber(project.ratio));
      // Let textures that finished loading this frame show up.
      await new Promise(r => setTimeout(r, 50)); stage.evaluate(t, false); stage.drawFilm(renderer, t, ratioNumber(project.ratio));
      ctx.drawImage(renderer.domElement, 0, 0, width, height);
      paintCaption(ctx, stage.evaluation.caption(t), width, height, project.captionStyle, project.captionY);
      const blob = await new Promise<Blob>(r => canvas.toBlob(b => r(b!), 'image/jpeg', .85));
      await put(`${out}-${t.toFixed(2)}.jpg`, 0, blob);
    }
    log('done'); return;
  }
  const writable = {
    write: async (c: { position: number; data: Uint8Array }) => put(out, c.position, c.data as BlobPart),
    close: async () => {}, abort: async () => {},
  } as unknown as FileSystemWritableFileStream;
  const start = Number(q.get('start') || 0), end = Number(q.get('end') || project.duration);
  await renderMovie(null as unknown as Stage, new Sound(), project, { start, end, resolution: res, captions: true, format: 'MP4', writable },
    new AbortController().signal, (n, total, stage) => log(`${stage} ${n}/${total}`));
  log('done');
}
main().catch(e => log('error: ' + (e?.stack || e)));
