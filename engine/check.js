// Shot checker: finds what a still review would catch, without rendering. Each shot is sampled at its start, middle and
// end. Returns [{ shot (1-based), index, t, level: 'problem' | 'note', text }].
//   blocked      scenery or another character between the camera and what it looks at
//   out of frame the followed character's head is outside the picture (or on its very edge)
//   back of head the camera sees the followed character from behind
//   tiny         the followed character is under 12% of the picture height
//   tight        the followed actor (or any actor, on a shot that follows none) is framed well inside the owner's
//                close-up limit -- about 2.0 m on a 44 lens, where the rule itself says 2.4 m
//   caption      the caption line sits on the followed character's face
//   long         the shot runs past the reference limit (2.05 s)
//   dark         the picture (under 30 of 255) or the followed head (under 40) is too dark to read
// A shot may follow a prop: then only blocked, out of frame and dark apply, and the creature's own parts do not block it.
import * as T from 'three';
import R from './reference-style.json';
import { CAP } from './kit/cam.js';

export function check({ engine, stage, camera, actors, pose }) {
  const out = [], ray = new T.Raycaster(), v = new T.Vector3(), head = new T.Vector3(), feet = new T.Vector3();
  const roots = Object.entries(actors).map(([role, a]) => [role, a.root]);
  const owner = o => { for (let n = o; n; n = n.parent) { const hit = roots.find(([, r]) => r === n); if (hit) return hit[0]; } return null; };
  const shown = o => { for (let n = o; n; n = n.parent) if (!n.visible) return false; return true; };
  const capY = 1 - 2 * CAP.base / 1920;   // caption line in NDC (landscape has no captions, so the check is skipped)
  // props: which prop a mesh belongs to, and the top of its `on` chain (a creature made of several props is one thing)
  const P = engine.props || {}, propOf = o => { for (let n = o; n; n = n.parent) { const hit = Object.values(P).find(p => p.node === n); if (hit) return hit; } return null; };
  const top = p => { for (let i = 0; p?.def?.on && P[p.def.on] && i < 9; i++) p = P[p.def.on]; return p; };
  engine.shots.forEach((sh, n) => {
    const add = (t, level, text, key = text) => { if (!out.some(o => o.shot === n + 1 && o.key === key)) out.push({ shot: n + 1, index: sh.index, t, level, text, key }); };
    const d = sh.t1 - sh.t0;
    if (d > R.pacing.split_above_s) add(sh.t0, 'note', `long shot (${d.toFixed(1)} s; references rarely pass ${R.pacing.split_above_s} s)`);
    for (const t of [sh.t0 + Math.min(0.05, d / 4), sh.t0 + d / 2, sh.t1 - Math.min(0.05, d / 4)]) {
      const { target } = pose(t); camera.updateMatrixWorld(); stage.scene.updateMatrixWorld(true);
      const isProp = !!sh.on?.isProp, subject = sh.on && (isProp ? sh.on.name : Object.entries(actors).find(([, a]) => a === sh.on)?.[0]);
      // blocked: first thing on the line from the target back to the camera (skip the subject itself and the last 5 cm)
      // for a followed character the line starts at their head, so an aim offset between two people is not a false alarm
      const from = sh.on ? sh.on.headPos(head).clone() : target, toCam = v.copy(camera.position).sub(from), dist = toCam.length();
      if (dist > 0.4) {
        ray.set(from, toCam.normalize()); ray.near = 0.3; ray.far = dist - 0.05;
        const hit = ray.intersectObjects(stage.scene.children, true).find(h => h.object.isMesh && shown(h.object) && h.object !== stage.sky && !propOf(h.object)?.members && (isProp ? top(propOf(h.object)) !== top(sh.on) && top(P[actors[owner(h.object)]?.T.ride?.at(t)?.on]) !== top(sh.on) : owner(h.object) !== subject));
        if (hit) { const who = owner(hit.object); const what = who ?? (hit.object.name || hit.object.parent?.name || 'scenery'); add(t, 'problem', `blocked by ${what} ${(dist - hit.distance).toFixed(1)} m from the camera`, 'blocked ' + what); }
      }
      if (isProp) { const h = sh.on.headPos(head).project(camera); if (h.z > 1 || Math.abs(h.x) > 0.97 || Math.abs(h.y) > 0.97) add(t, 'problem', `${subject} is out of frame`); }
      else if (sh.on) {
        sh.on.headPos(head); sh.on.root.getWorldPosition(feet);
        const h = head.clone().project(camera), top = head.clone().setY(head.y + 0.4).project(camera), f = feet.clone().project(camera);
        if (h.z > 1 || Math.abs(h.x) > 0.97 || Math.abs(h.y) > 0.97) add(t, 'problem', `${subject}'s head is out of frame`);
        else {
          if ((top.y - f.y) / 2 < 0.12) add(t, 'problem', `${subject} is tiny (${Math.round((top.y - f.y) * 50)}% of the picture height)`);
          if (engine.captions !== false && Math.abs(h.y - capY) < 0.07 && Math.abs(h.x) < 0.45) add(t, 'problem', `the caption sits on ${subject}'s face`);
        }
        const facing = sh.on.root.rotation.y, toCamYaw = Math.atan2(camera.position.x - feet.x, camera.position.z - feet.z);
        if (Math.cos(toCamYaw - facing) < -0.35) add(t, 'problem', `the camera sees the back of ${subject}'s head`);
      }
      // tight: nearer than the owner's close-up limit (owner-preferences section 16, "person close-ups no nearer than
      // 2.4 m with fov 44+"). `frac` is 0.4 m above the head as a fraction of the picture height, so it answers to
      // distance x tan(fov / 2) and catches a short lens as well as a near camera.
      // On a shot that follows an actor only that actor counts: a second figure near the lens is a deliberate foreground
      // layer (ep7 shot 61 carries one at 1.4 m while the subject sits at 2.42 m). On a shot that follows no actor --
      // Camera-tool saves and inserts, which carry no `on` -- every actor in frame counts, and those are the shots the
      // owner rejected.
      // Measured on ep7 (2026-12-15): approved subject framings reach 0.240 (shot 30, 2.11 m on a 44 lens), so the line
      // sits just above them. It then fires only on shots 23 and 24, which frame a person on a 40 and a 36 lens, under
      // the rule's "fov 44+". A note, not a problem: hand and object inserts are sanctioned exceptions, and `creep` and
      // `push` routinely end inside 2.4 m on shots the owner kept.
      // shortcut: 0.25 is calibrated on ep7 alone; recheck it on the next episode before treating it as a gate.
      const watch = sh.on && !isProp ? Object.entries(actors).filter(([, a]) => a === sh.on) : Object.entries(actors);
      for (const [who, a] of watch) {
        if (a.root.position.y < -10) continue;   // parked off-stage
        const hp = a.headPos(head), p = hp.clone().project(camera);
        if (p.z > 1 || Math.abs(p.x) > 0.97 || Math.abs(p.y) > 0.97) continue;
        const frac = (hp.clone().setY(hp.y + 0.4).project(camera).y - p.y) / 2;
        if (frac > 0.25) add(t, 'note', `${who} is tight (head about ${Math.round(frac * 175)}% of the picture height)`, 'tight ' + who);
      }
    }
  });
  // dark: one look at the middle of each shot
  for (const [n, sh] of engine.shots.entries()) { const t = (sh.t0 + sh.t1) / 2, l = engine.luma(t), who = sh.on?.name;
    if (l.subject !== null && l.subject < 40) out.push({ shot: n + 1, index: sh.index, t, level: 'problem', text: `${who} is too dark to read (${Math.round(l.subject)} of 255; add look.fx.fill or a shot exposure)`, key: 'dark' });
    else if (l.frame < 30) out.push({ shot: n + 1, index: sh.index, t, level: 'note', text: `dark picture (${Math.round(l.frame)} of 255)`, key: 'dark' }); }
  return out.sort((a, b) => a.shot - b.shot || (a.level === 'problem' ? -1 : 1));
}
