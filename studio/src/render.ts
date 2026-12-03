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
  if (q.has('syncprobe')) (window as any).__syncProbe = true; // timing experiment: force GPU sync after draw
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
    const checks: Record<string, unknown>[] = [];
    for (const t of stills.split(',').map(Number)) {
      stage.evaluate(t, false); stage.drawFilm(renderer, t, ratioNumber(project.ratio));
      checks.push({ t, ...await shotCheck(stage, project, t) });
      // Let textures that finished loading this frame show up.
      await new Promise(r => setTimeout(r, 50)); stage.evaluate(t, false); stage.drawFilm(renderer, t, ratioNumber(project.ratio));
      ctx.drawImage(renderer.domElement, 0, 0, width, height);
      paintCaption(ctx, stage.evaluation.caption(t), width, height, project.captionStyle, project.captionY);
      const blob = await new Promise<Blob>(r => canvas.toBlob(b => r(b!), 'image/jpeg', .85));
      await put(`${out}-${t.toFixed(2)}.jpg`, 0, blob);
    }
    await put(`${out}-checks.json`, 0, JSON.stringify(checks, null, 1));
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
/** Machine QC for one still (written to renders/<out>-checks.json in stills mode):
 *  - blocked: the first non-actor surface on the line from the shot camera's target back to the camera (camera inside or
 *    behind a wall/prop). Surfaces within .3 m of the target (the subject) and 5 cm of the camera are ignored.
 *  - actorsVisible / actorsInFrame: visible actors, and how many have their head inside the 9:16 frame. */
async function shotCheck(stage: Stage, project: Project, t: number) {
  const T = await import('three');
  const shot = stage.evaluation.shot(t), camE = project.entities.find(e => e.id === shot?.entity);
  const cam = stage.getCamera(t, ratioNumber(project.ratio)); cam.updateMatrixWorld();
  const out: Record<string, unknown> = { shot: shot?.name ?? null };
  const actors = [...stage.parts.entries()].filter(([id]) => project.entities.find(e => e.id === id)?.kind === 'actor');
  const isActor = (o: any) => actors.some(([, p]) => { let n = o; while (n) { if (n === p.node) return true; n = n.parent; } return false; });
  const shown = (o: any) => { for (let n = o; n; n = n.parent) if (!n.visible) return false; return true; };   // raycasts ignore visibility
  let inFrame = 0, visible = 0;
  for (const [id, p] of actors) {
    let v = true; for (let n: any = p.node; n; n = n.parent) if (!n.visible) v = false;
    if (!v) continue; visible++;
    const e = project.entities.find(x => x.id === id)!, head = p.node.getWorldPosition(new T.Vector3()); head.y += (e.modelHeight ?? 2) * .85;
    const ndc = head.clone().project(cam);
    if (Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1 && ndc.z < 1) inFrame++;
  }
  out.actorsVisible = visible; out.actorsInFrame = inFrame;
  if (camE?.target) {
    const target = new T.Vector3(...camE.target), node = stage.parts.get(camE.id)?.node;
    if (node?.parent) node.parent.localToWorld(target);
    const toCam = cam.position.clone().sub(target), dist = toCam.length();
    const hits = new T.Raycaster(target, toCam.normalize(), 0, dist - .05).intersectObjects(stage.scene.children, true)
      .filter(h => h.distance > .3 && (h.object as any).isMesh && shown(h.object) && !isActor(h.object));   // >.3 m: skip the subject at the target itself
    if (hits[0]) { let n: any = hits[0].object; while (n && !stage.parts.has(n.name) && ![...stage.parts.values()].some(p => p.node === n)) n = n.parent;
      const owner = [...stage.parts.entries()].find(([, p]) => p.node === n)?.[0];
      out.blocked = `${project.entities.find(e => e.id === owner)?.name ?? hits[0].object.name ?? 'mesh'} at ${(dist - hits[0].distance).toFixed(2)} m from camera`; }
  }
  return out;
}
main().catch(e => log('error: ' + (e?.stack || e)));
