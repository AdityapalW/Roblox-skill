# Cinematic preset

**"Cinematic" means three different things in this repo.** This file is the first one. (1) The episode **preset**
below. (2) The per-shot **`cinematic` block** in a shot (`rig`, `follow`, `recoil`, `trail`). (3) The **`landscape`
look bundle** in `engine/looks.js`, which is the owner's "cinematic lighting" for 16:9 films
(`skill/notes/landscape.md`) — named `landscape` precisely to keep it out of the way of the other two.

The owner, 2026-12-17, on ep9: "let's save this video and a new preset of videos, name it cinematic preset, because I
feel like the other ones were like a bit cartoonish, but this one I need the movement to be as realistic and cinematic
as possible, and no need for this one to be 1.3x the other, especially the narration too. It doesn't need to be as fast
as the other ones were."

There are two presets. An episode says which one it uses with a top-level `"preset"` in its episode.json (`stage.mjs`
writes it). The engine ignores the field; it is there for people and sessions to read.

- **house** (no field, every episode up to ep8): the rules in `owner-preferences.md` as written. Render about 1.4x
  (237 ÷ the take's wpm), narration delivered at about 237 wpm, cut to the Reference style pace (about 1.2 s a shot).
- **cinematic** (`"preset": "cinematic"`, first episode: ep9 "The Last Tavern"): the rules below. Everything in
  `owner-preferences.md` still applies except where this file overrides it.

## Speed and narration
- **Render at 1.0x.** `tools/render.mjs` with no `--speed`. Never speed the film or the voice up.
- **Narration at the narrator's natural pace, not sped up.** The flat Liam take reads at about 165–184 wpm at 1.0x
  (lessons.md: lullaby 165, ep4 176, ep5 184). Budget scripts at `wpm: 165` in the script's first line and size the
  length from that: about 2.7 words a second, so 105 s is about 290 words and 140 s is about 385. My reading of
  "doesn't need to be as fast": the natural read, to be confirmed at the first voiced cut.
- Draft clock: `timing: { mode: 'draft', wpm: 165 }`, so the silent draft plays at the finished length.

## Cutting
- **Do not press Reference style.** It re-cuts to about 1.2 s a shot, the house pace. My reading: that pace is a large
  part of what read as cartoonish. A cinematic shot holds as long as its action needs: walks, reveals and the focus pull
  play out in full.
- A cut is motivated by an action finishing, a look, or a sound (`.claude/skills/cinematic-direction/SKILL.md`).

## Codex's reusable kit (2026-12-17): use this first
Codex built the cinematic controls into our engine. They are opt-in per shot, with a `cinematic` block:
- **Read first:** `episodes/cinematic-lab/README.md` and its `episode.json` (12 s: the approved walk, then an injured
  take). The code is `engine/cinematic/` (`index.js` rigs and wiring, `walk.js`, `recoil.js`, `trail.js`). Shot guide:
  `.claude/skills/cinematic-direction/` and `~/Documents/Youtube-Roblox-Skill/.claude/skills/winter-walk/SKILL.md`.
- **`cinematic.follow`:** `{ actor, start, heading, pace, curve, size: 1.08, injured, offset, camera, lowInsert }`.
  The path drives the actor and the camera from shot-local seconds. The camera tracks the path centre, so the sway
  stays visible. It moves at a steady 0.49 m per 0.64 s, or a limp of 0.39 m over 1.10/0.62 s. Leave out competing
  actor keys in that shot. Use `follow.camera: false` to frame it yourself, and `offset` to continue a walk across a cut.
- **`cinematic.trail: true`:** snow-trail ground with height, footprints, snow and contact shadows (winter sets).
- **`cinematic.rig`:** `walk`, `injured`, `recoil`, `transfer` or `window`. Each replaces the stage lights, fog and
  tone mapping for that shot with Codex's hand-set rig. The tavern rigs assume the reference set coordinates; ours come
  from his draft.glb. `window` keeps our depth of field, so use shot `focus` keys with `focusDur`.
- **`cinematic.recoil`:** `{ prop: 'dragon', target, duration: 6, scale, yaw, center }` on the idle `ep9-snow-dragon`.
  It gives the draw back, hold, snap and kick on the neck, and the fire lights follow the mouth.
- **Verify:** `node episodes/cinematic-lab/render.mjs`, then compare with
  `~/Documents/Youtube-Roblox-Skill/docs/ep9-approved-walk/comparison/side-by-side.mp4` (left approved, right our
  engine) at frames 0/36/72/108/143. Follow the temperature and single-render rules.
  Checked 2026-12-17 (Haiku, stills): the two halves match in size, position, horizon, fog, plume, cape and trees at all
  five frames. The only visible difference is the cape tone (ours darker, more purple-black at frames 108 and 143).
- The "engine gap" notes below describe the editor's own controls. The `cinematic` block is the way round them.

## Movement: as realistic as possible
The shared shot guide is `.claude/skills/cinematic-direction/SKILL.md` and its `shots.md`. Measured gaps against
Codex's approved shots are in `episodes/ep9/diagnosis.md`. The rules:
- **Walks at a steady pace.** Codex's approved walk is 0.49 m per 0.64 s (about 0.77 m/s), legs ±0.31 rad, arms at 0.68
  of the legs, sway 0.047 m, bob 0.024 m. Use cast `gait: 'codex', cloth: true`. *Engine gap:* `engine/actor.js:110` eases
  the walked distance (slow start and stop), so the cadence is not steady yet.
- **There is no run.** *Engine gap, found 2026-12-17 staging the ep9 Greywater charge.* Stride length is hard-coded and
  an episode cannot reach it: `engine/actor.js:89` stamps every walk with `stride: 2.4 * STUD`, and the codex gait at
  `engine/actor.js:119` fixes the step at 0.49 m (`pc = PI * walked / 0.49`). Both drive the leg phase from distance
  walked, so feet never slip at any speed — but they also never lengthen. Move an actor at a charge (4 m/s or more) and
  that is about eight steps a second, four full leg cycles, at a 0.49 m step: a scramble, not a run. `cinematic.follow`
  takes a `pace`, but it is no way round this: `engine/cinematic/walk.js:20` applies it as `t * pace`, scaling distance
  and leg phase together, so a faster pace is the same walk played faster. **For Codex:** an episode-settable
  stride, or a second gait that scales stride with speed and plays a run cycle (longer airborne phase, deeper torso
  lean, arms driving), is needed before any charging, fleeing or chasing shot. Until then an advance is staged at walk
  pace and the speed carried by the camera, the impact and the sound.
- **The camera follows the path, not the head.** A tracking shot keeps pace with the smooth centre of the walk and
  lets the body sway inside the frame. *Engine gap:* `on` aims at the actor, so the head stays dead centre.
- **Camera moves at a constant speed** where they keep pace with an actor. *Engine gap:* every move is smoothstep-eased
  (`engine/kit/pose.js:3`).
- **Weight on every action:** draw back, hold, release fast, kick back, settle. Cloth, dust and light finish the motion.
  *Engine gap:* the dragon can only loop its own clips; Codex's neck recoil (`hook.js`) is not ported.
- **Light and fog are set per shot.** Overcast or night with warm practical accents, haze for depth; the effect lights
  its surroundings. *Engine gap:* the editor has look presets and exposure per shot, not a light rig per shot.
- Camera grammar stays within `owner-preferences.md` section 15 (no whips, crash zooms, shake, orbits, Dutch or handheld).

## Review
- **Review in motion before showing.** Stills miss the cadence, the camera cancelling the sway, the focus pull, cloth
  snapping and an idle creature (ep9). Watch the hardest shots at speed in the editor, and compare against the matching
  Codex clip at the same beat when one exists.
- Still checks (Haiku, `check()`, projection) are still run, after the motion review, not instead of it.

- **(WITHDRAWN 2026-12-17 — this was my error, not the engine's.** I claimed no ep7 soldier look could show a face.
  The real fault was that I had turned the men away from the camera and then "confirmed" the turn with a check that
  assumed the camera was on the opposite side. (That withdrawal was right about the helmet, but the rule it offered in
  place of the bad one was ALSO wrong. The measured rule, taken from `engine/stage.film`'s world position at eight shot
  times on 2026-12-17, is below. The
  guard look does carry the visor up and the face is there. Left here as a warning: when five still passes agree and
  the measurements say otherwise, the measurement is the thing to doubt.)
  ~~No ep7 soldier look can show a face.~~ `engine/ep7-outfit.js:63` draws the helm for every soldier role
  (`commander`, `guard`, `knight`, `priest`); `guard` and `visorUp` only swap the closed visor for a neck guard and a
  fringe, and the helm still covers the skull down to the brow. In practice a chin and lower face read and the eyes
  never do — confirmed across four still passes on the ep9 Greywater charge, after framing, facing and exposure had all
  been ruled out by measuring the rig. Only the sweeper looks (`look-ep7-liam`, `look-ep7-grandpa`) return before the
  helm is drawn, and those are civilian clothes. **For Codex:** a bareheaded or helmet-removed soldier variant. Any
  beat that needs a soldier's expression — grief, fear, recognition — cannot be written against this wardrobe today.

## Where the camera actually stands (measured 2026-12-17, not derived)

Two different conventions, and mixing them up has now cost two debugging sessions:

- **A `point:` shot's `yaw` is absolute.** `yaw` is the compass direction FROM the aim point TO the camera, so
  `yaw: Math.PI` puts the camera on the -Z side of the point.
- **An `on:` shot's `yaw` is RELATIVE to the actor it follows.** The camera sits in the direction `actor.ry + yaw`.
  So on an `on:` shot:
  - `yaw: 0` -> the camera stands in front of the actor's face. **You see his face.**
  - `yaw: Math.PI` -> the camera stands behind him. **You see the back of his head.**
  - `yaw: ±Math.PI/2` -> profile.

Do not reason about this from a formula again. Measure it: render the shot's time, take
`engine.stage.film.getWorldPosition()` and the actor's root position and `rotation.y`, build the actor's forward
vector `(sin ry, 0, cos ry)`, and dot it with the normalised camera-minus-actor vector. Positive means the lens is in
front of him. `engine.stage` has no `camera` key -- the film camera is `engine.stage.film`.



## Narration pace for the cinematic preset (owner, 2026-12-17)

> "the narration shouldn't be fast paced. This is more of a cinematic scene, so just give it a proper
> cinematic narration."

Episode 9 recut runs at **140 wpm**. For reference the house shorts preset is ~223-237 wpm and this
episode was previously 165. Set it in BOTH places in the episode's `stage.mjs` — `timing.wpm` and the
`fakeWords(pauseMarks(e.script), N)` call — they must match or the shot clock and the caption clock
disagree.

Changing the pace is never just that one number. Spoken words scale with wpm; `[pause n]` marks do not.
So every anchor derived from a word position moves, and any check that compares a word position against
a fixed pause has to be re-solved. In ep9-recut that was `[pause 5.571]` -> `[pause 5.159]`, solved so
that `W('then the bartender poured') - W('it put its claw')` equals `duel.duration - 20` exactly. Solve
these with the engine's own `fakeWords`/`makeW` rather than estimating from a words-per-minute sum.
