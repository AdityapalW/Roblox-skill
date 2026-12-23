# Landscape films (16:9)

The owner, 2026-12-17: *"I want this chat to be about making the landscape videos for all of the episodes we have. For
that, there's a couple things I like you to fix. First of all, remove the captions. Second of all, I want the lighting
to be cinematic. And also… leave the camera movement as is for now. I'll come back to this though."*

Every episode we have gets a **second, landscape version**. The portrait film stays the master: nothing in an
`episode.json` changes, and nothing in `out/` is overwritten. Landscape is a mode you ask for when you preview or
render, so the same episode file makes both films.

## The rules for a landscape film

1. **16:9 picture.** 1920x1080 at full size; the renderer makes the height from the width.
2. **No captions.** None at all, in any caption style. The narration carries the words.
3. **Cinematic lighting.** The `landscape` look bundle in `engine/looks.js` goes on every landscape picture. It is
   called `landscape`, not `cinematic`, because that word already means two other things here: the episode **preset**
   (`"preset": "cinematic"`, `skill/notes/cinematic-preset.md`) and the per-shot **`cinematic` block** (rigs, follow,
   recoil). Three different things; keep them apart when you read or write notes.
4. **Camera movement is unchanged** (owner, 2026-12-17: *"leave the camera movement as is for now… I'll circle back"*).
   Do not retime shots, change `dist`, `fov`, `move` or framing for landscape. Report what the wider frame exposes;
   do not fix it by moving the camera until the owner revisits this.

## How to use it

| What | Portrait (master) | Landscape |
|---|---|---|
| Editor preview | `http://localhost:5230/?ep=<id>` | `http://localhost:5230/?ep=<id>&ratio=16:9`, or the **Landscape 16:9 / Portrait 9:16** button in the editor header (2026-12-17; reloads with the param, saves nothing) |
| Headless frame | `/render.html?ep=<id>&w=1080` | `/render.html?ep=<id>&w=1920&h=1080` |
| Render (ask the owner first) | `node tools/render.mjs <id>` | `node tools/render.mjs <id> --ratio 16:9` |
| Default size | 1080x1920 | 1920x1080 (`--width` still overrides) |
| Output file | `episodes/<id>/out/<id>_1080.mp4` | `episodes/<id>/out/<id>_1920_16x9.mp4` |

The mode is **the shape of the picture**, not a field in a file: `createEngine(W, H)` with `W > H` turns on landscape,
and with it the captions go off and the cinematic look goes on. So any page that asks for a wide canvas gets a
landscape film, and no episode file ever has to be edited (which also keeps `stage.mjs` from wiping the setting, and
keeps `ep9-astra*` untouched).

## What changed in the code (2026-12-17)

- `engine/index.js` — `const LAND = W > H`. Sets `engine.landscape` / `engine.captions`, calls `setFrame(W, H)`, makes
  the stage's film camera from `W / H` instead of the set file's ratio, skips the caption draw, and merges
  `{ style: 'landscape' }` into the episode's own look. **It replaces the episode's `look.style`**; the episode's
  `lighting` (time of day), `grade`, `quality`, `captions` and its own `fx` overrides all survive, and so does every
  per-shot `cinematic` rig. `setLook()` still beats it. Plates (ep9-recut's forest stills) are cover-cropped, not
  stretched.
- `engine/kit/cam.js` — `FRAME` / `setFrame`. `setViewOffset` **also sets `camera.aspect`**, so composing a shot with
  the old hard-coded `1080, 1920` snapped every composed shot back to portrait and `clearViewOffset` did not put it
  back. It now uses the real picture size, and the uncomposed branch restores the aspect. Caption text is sized to the
  picture height.
- `engine/kit/overlay.js` — graphics and captions scale with the picture **height** (`VH / 1920`) instead of the width.
  In 9:16 this is the same number as before; in 16:9 a graphic keeps the same share of the frame height.
- `engine/looks.js` — new `landscape` bundle: `max` with a deeper grade and more depth of field.
- `engine/check.js` — the "caption sits on the face" check is skipped when captions are off.
- `src/render-page.js` — takes `&h=`; without it, portrait as before.
- `src/editor-page.js` — takes `&ratio=16:9`, and sets the canvas aspect so `index.html`'s 9:16 rule does not fight it.
- `tools/render.mjs` — `--ratio 9:16|16:9`, the `_16x9` filename suffix, and `&h=` on the page URL.

Portrait is unchanged **by construction**, not by a pixel comparison: every number above is proportional, and in a
9:16 frame `VH / 1920 === VW / 1080`. There was no portrait baseline image to diff against (the repository has no
commits), so this was checked by reading the arithmetic and by reloading an episode in portrait.

## These two engine files are copies — a re-sync would undo this work

`engine/SNAPSHOT.md` says `engine/kit/cam.js` came from `~/Documents/Higgsfield/roblox-shorts/kit/40_cam.js` and
`engine/kit/overlay.js` from `roblox-shorts/kit/52_overlay_v2.js`, copied unchanged on 2026-12-10. **The landscape
changes in both are ours and exist only here.** If anyone re-copies either file from upstream, re-apply: `FRAME` /
`setFrame` and the `setViewOffset` / `clearViewOffset` block in `cam.js`, `VW / 1080` → `VH / 1920` in the caption
painter of `cam.js` and in the two places in `overlay.js`, and `540 * S` → `VW / 2`. Upstream has no git history, so
there is nothing to merge with; diff by hand.

## Where the bundle actually changes the picture

A look is `LOOKS[style]` with the episode's own `fx` on top, so **an episode's `fx` beats the bundle key by key**.
Every episode uses `grade: 'Reference'`, which is what makes `fx.grade` apply at all (`engine/studio/stage.ts`:
`const tweak = ref ? f.grade : undefined`).

| Episodes | Their `look.style` | What `landscape` adds |
|---|---|---|
| ep3 | none, no `fx` at all | everything: follow shadows, env, rim, practicals, AA, contact, AO, DOF, the grade |
| ep8, ep9, ep9-recut | none, `fx` only sets `fill` and `dof` | follow shadows, env, rim, practicals, AA, contact, AO, the grade |
| lullaby | `plus` + its own `fx.grade` | AO, and a slightly different contact shadow; its own grade wins |
| ep4, ep5, ep6, ep7, echoes | `max` + their own `fx.grade` | **almost nothing** — they already run `max`, and their grade wins |

So the two comparisons in `reports/landscape/` tell different stories on purpose: `ep3-now.jpg` against
`ep3-landscape-look.jpg` is the real difference (soft background, smoother edges, a contact shadow under the
character, deeper sky), while `ep7-now.jpg` against `ep7-landscape-look.jpg` is nearly the same picture.

## Known limits

- **Graphics x positions.** The rule UI in `overlay.js` (head numbers, pills, banners, cards, journal pages) was laid
  out for a 1080-wide portrait frame. The sizes are right in 16:9; the ones placed by an x offset sit further in from
  the edges than they do in portrait. No episode's landscape pass has needed them yet. Fix with a landscape layout pass
  if one does.
- **Set edges.** 16:9 shows far more to the left and right than 9:16. Sets built for portrait can show their edge,
  unfinished geometry, or an actor parked out of portrait frame. The sweep in `reports/landscape-sweep.md` lists what
  each episode shows. Since the camera stays as it is, these are set-work items, not camera items.
- **Plates.** `ep9-recut`'s forest frames are 360x640 stills; in 16:9 they are centre-cropped, so the top and bottom of
  each plate is lost. For a real landscape cut of that opener, re-sample the full-quality originals at 16:9.
- The bundle switches on AO and AA **in the preview too**, so the editor and the still pages run the chip harder than
  a plain portrait preview. The 80 °C rule applies to previewing a long landscape film, not only to rendering.
- **The editor writes to the shared `episode.json`.** `?ratio=16:9` changes what you see, not what you save, so an
  edit made while in landscape also changes the portrait master. When the owner revisits the camera, 16:9 will need a
  per-ratio override in the episode file rather than plain edits; that design is not done.
- **The plate cover-crop is untested in practice.** ep9-recut's shot 0 (0–21 s) is marked `plate`, but at t=5 s the
  render page draws the 3D scene in *both* 9:16 and 16:9 — the plates do not come through on that path at all. That is
  pre-existing and nothing to do with landscape; the crop code is correct by reading, but no one has seen it draw.
- Not tried yet: a full landscape **render**. Stills only so far. The single-render and 80 °C rules still apply, and the
  owner says when to render.
- No episode sets `look.captions`, so every film uses the classic caption path and the landscape branch skips it. If an
  episode ever picks another caption preset, check that branch's draw order too (`engine/index.js`).

## Checked so far (2026-12-17, stills only)

Through the real render path (`/render.html`) on the dev server at 1280x720, and the editor at `?ratio=16:9`.

**How to capture a still of this engine, so the next session does not repeat my mistake:** the canvas is bigger than
the browser viewport, so a region capture silently returns the top-left corner and hides most of the frame. Fit the
canvas first (`canvas.style.cssText='position:absolute;left:0;top:0;width:100vw;height:100vh;object-fit:contain'`),
check `getBoundingClientRect()` against `innerWidth`/`innerHeight`, then take a whole screenshot. My first pass was
cropped and its findings were thrown away.

- **Landscape draws correctly.** ep7 at 1280x720: `landscape: true`, `captions: false`, the `landscape` look, a
  correctly proportioned 16:9 picture. The one composed (`on`) shot in ep8 is composed to the left third and not
  stretched, which is the fix for `setViewOffset` working.
- **Portrait is unchanged.** ep8 at 720x1280 reports `landscape: false`, `captions: true`, no forced style, and
  composes as before.
- **The editor opens in landscape.** `?ratio=16:9` on ep7: a 960x540 canvas with a 16/9 aspect, no console errors,
  timeline and panel intact, and **Check shots** runs and reports normally with no caption-on-face findings.
- **The renderer's flags** were checked offline: `--ratio 16:9 ep8 --width 1920` → ep8 at 1920x1080; `--ratio 16:9`
  alone → 1920x1080; a bare `ep8` → 1080x1920 as before. The landscape render itself has **not** been run.
- **Current look versus the landscape bundle**, same frame, in `reports/landscape/`: `ep3-now.jpg` /
  `ep3-landscape-look.jpg` (a real change: soft background, smoother edges, a contact shadow under the character,
  deeper sky) and `ep7-now.jpg` / `ep7-landscape-look.jpg` (nearly identical — ep7 already runs `max`). Which episodes
  fall where is the table further down. **The bundle only switches on options the engine already has; it does not
  move, recolour or re-aim a single light.**
- **Per-episode findings in the wider frame:** all ten real episodes (ep3–ep9, ep9-recut, echoes, lullaby) load at
  1280x720 with `captions: false`; four full-frame stills each, in `reports/landscape-sweep.md`. **No captions, no
  squashed picture and no empty void at a frame edge** anywhere in the sweep. What the wider frame does show is
  staging: ep5 (a blue shape cut at the lower left, ~69 s) and ep6 (an idle figure at the lower right ~85 s, a figure
  and chain cut at the far left ~32 s) want a look; ep8 (~18 s), echoes (~28 s, heavy fog) and ep9-recut (~101 s) have
  one flagged frame each; ep3, ep4, ep7, ep9 and lullaby are clean apart from an actor or prop cut at an edge. Six
  frames flagged by the first, cropped sweep were never re-sampled at those exact times and still want a direct look:
  ep3 81.3 s, ep5 38.4 s, ep6 106.0 s and 169.6 s, ep9-recut 31.2 s, lullaby 202.6 s. (`megaphone-mayor` has no
  `episode.json` — a folder, not a film yet, so it was not swept.)

## Rendered landscape films (2026-12-21)

Owner asked: "for all the episodes we have made in this repo with voices can you create a landscaoe video as well".
"With voices" = `episode.sound.voice` is set. One render at a time under `/tmp/roblox-render.lock`, each at the speed
of its portrait master, so both versions are the same length. All 1920x1080, 60 fps, with audio; each duration equals its
portrait master's to the millisecond (ffprobe).

| Episode | Landscape file (in `episodes/<id>/out/`) | Speed | Length |
|---|---|---|---|
| ep4 | `ep4_1920_16x9_x1.35.mp4` | 1.35 | 175.8 s |
| ep5 | `ep5_1920_16x9_x1.4.mp4` | 1.4 | 54.9 s |
| ep6 | `ep6_1920_16x9_x1.38.mp4` | 1.38 | 153.6 s |
| ep7 | `ep7_1920_16x9.mp4` | 1 | 117.2 s |
| ep11 | `ep11_1920_16x9.mp4` | 1 | 119.2 s |
| ep12-hg | `ep12-hg_1920_16x9.mp4` | 1 | 60.8 s |
| ep13-d | `ep13-d_1920_16x9.mp4` | 1 | 25.4 s |
| ep15 | `ep15_1920_16x9.mp4` | 1 | 93.7 s |
| echoes | `echoes_1920_16x9_x1.4.mp4` | 1.4 | 133.2 s |
| lullaby | `lullaby_1920_16x9_x1.1.mp4` | 1.1 | 230.0 s |

Visual check (Haiku, one 8-frame contact sheet per film): no captions and no black or blank frames in any of the ten.
The only text is set dressing: signs, a title card and a handwritten note. A tall, slim figure in ep7 and lullaby was flagged
as possibly stretched. Side-by-side landscape and portrait frames of ep7 at 36.6 s and 51.3 s show the same proportions, so it
is the character, not the render. Nobody has watched the films through.

Already had one before this batch (not re-rendered): ep14-dialogue, ep9-recut (24 fps), ep9-recut-hook-b.
Skipped: ep14 (has a voice but was never rendered in portrait; ep14-dialogue is its film). Voiceless episodes
(ep3, ep8, ep9 and others) were not rendered. The queue script was
`/private/tmp/claude-501/s/956140168609/scratchpad/landscape-queue.sh` (temporary).

## Open with the owner

- **What does "cinematic lighting" mean?** The `landscape` bundle only turns on the engine's existing options
  (shadows that follow, environment light, rim light, practicals, AA, contact shadows, ambient occlusion, depth of
  field) and applies a grade. It does **not** move, recolour or re-aim a single light, while §21 of
  `owner-preferences.md` defines cinematic as "light set per shot". If the owner means per-shot light rigs, that is a
  separate job (the `cinematic.rig` blocks), and it should not be started before the owner says so.
- **Camera for 16:9** — frozen; the owner will circle back.
- Whether the sets that show their edges in 16:9 get fixed now that the films exist.
- `~/Documents/Youtube-Roblox-Skill/COLLABORATION.md` is outside this workspace and was **not** updated.
