---
name: roblox-pipeline
description: Make a Roblox-style 9:16 short with the three.js pipeline in ~/Claude Code/Roblox, from an idea to an episode file, a browser preview and (only when asked) an MP4. Use when the user asks for a new Roblox short or episode with this pipeline, or wants to change one in progress.
---

# Roblox shorts pipeline

Project: the repository root. Read `PLAN.md` for the architecture, decisions and known issues.
This file is the working method. It is a draft: each section below is owned by one work stream and is filled in from
that stream's notes in `skill/notes/`. Keep it short; put detail in the notes file and link to it.

## Rules that never bend
- Three gates: the script is approved before staging counts as final; no ElevenLabs voice until the owner says "final";
  no MP4 until the owner says "render", and then only after the chip-temperature check (hold at 80 °C or above).
- Drafts are silent, timed at a fixed words-per-minute rate. Word timings for a final voice come from ElevenLabs only.
- One episode file (`episodes/<id>/episode.json`) is the only source of truth. Build and check in the editor
  (`npm run dev`, http://localhost:5230/?ep=<id>).
- Looking at stills or screenshots is a cheap model's job (Haiku); pause playback before capturing. The canvas is
  usually bigger than the browser viewport, so fit it first (`width:100vw;height:100vh;object-fit:contain`) and take a
  whole screenshot: a region capture silently gives you the top-left corner and hides half the frame.
- Every episode has two versions: the portrait master and a 16:9 landscape one (no captions, cinematic lighting, same
  camera). Landscape is a preview/render mode, never a change to an episode file: `skill/notes/landscape.md`.
- `~/Documents/Youtube-Roblox-Skill` and `~/Documents/Higgsfield/roblox-shorts` are read-only libraries.
- Copy formats, never another creator's story, names or lines.
- The owner's design rules (`skill/notes/owner-preferences.md`) apply to every episode: a world that feels big and
  aged, dark forests, glowing water, effects with weight that match the scene, consistent physics, words that match
  the picture, a full sound pass. Read it before the asset list, before staging and before the render.
- Realism (owner, 2026-12-15): although the characters are Roblox-style, everything is made to look as realistic as
  possible: sets, props, materials, light, weather, effects, movement, sound (owner-preferences section 20).
- Presets (owner, 2026-12-17): an episode is `house` (the default) or `cinematic` (`"preset": "cinematic"` in
  episode.json; ep9 onward when chosen): realistic movement, 1.0x, natural narration pace, no Reference style re-cut.
  Read `skill/notes/cinematic-preset.md` before scripting, staging or rendering a cinematic episode.
- No first draft goes to the owner before the pre-review checks in section 4 ("Before the owner sees a first draft") are run.

## 1. Script  (notes: `skill/notes/script.md`)
_To be written by the script stream._
- **Story arc (owner, 2026-12-13):** every script and its staging follow `writer/modern-story-arc.md`: start at 70 in
  the first 5 s, spike to 90 by 15 s, stack small peaks, no mid-video climax, end on a peak, twist or loop. Write the
  energy map `episodes/<id>/arc.md` and show it with the script (script notes, step 3c).
- **Cold read (owner, 2026-12-13):** before showing a script, a Fable subagent reads the narration with no context
  of the film and says what confused it, what was not explained, where it did not flow and what to fix. Save it as
  `episodes/<id>/story-critique-fable.md` and show the findings with the script (script notes, step 4b).

## 2. Assets  (notes: `skill/notes/assets.md`)
_To be written by the assets stream._

**Casting, every episode** (full lists: "Casting: hair and outfit" in `skill/notes/script.md`):
- The script gives each role a gender and a job or situation.
- Hair (`"hair": "hair-…"`): picked from the boys/men or girls/women list to match the role. No two roles in an
  episode share one, a recurring character keeps theirs, everyone else rotates away from the last episode's hair.
- Outfit (`"outfit": "look-…"`, ids in `CAST_WARDROBE_HANDOFF.md`): chosen from what the script needs (cop
  `look-police`, cafe `look-barista`, grandparent `look-senior`); no job means the actor's own clothes. Hats and helmets
  hide the actor's own hair.
- Write each role's hair and outfit into `assets-needed.md`.

## 3. Look: lighting, materials, rendering  (notes: `skill/notes/look.md`, not written yet)
_To be written by the look stream._

Look bundles live in `engine/looks.js` (`classic`, `plus`, `max`, the single-option ones, and `landscape`). The
`landscape` bundle is the owner's "cinematic lighting" for 16:9 films and goes on automatically whenever the picture is
wider than it is tall — see `skill/notes/landscape.md`.

## 4. Staging, camera, sound  (see `PLAN.md`)
Editor: shots, actions, graphics, props and sounds on the timeline; **Reference style** re-cuts to the measured pace;
**Check shots** finds blocked, out-of-frame, back-of-head and too-dark shots.

Engine features added after Lullaby (2026-12-11). All are opt-in; worked example: `episodes/engine-gaps/episode.json`.
- **Camera on a prop:** a shot's `on` may name a prop (a creature, a vehicle, a door). It aims 3/4 of the way up it
  (`aim` in metres to change), and `yaw` is relative to the prop's keyed facing. Use it instead of hand-aimed `point` shots
  for anything that moves.
- **Jointed creatures:** an arm is a prop `on` the body with `pivot` at its shoulder end and keys `rot: [x,y,z]`; a
  forearm is a prop `on` the arm. `sway` (keyed) gives a flail. No arm model: `{ "shape": "box", "size", "color" }`.
  A model whose arms are baked into the body cannot move them: ask for the arms as separate models.
- **Doors and hung things:** `{ "part": "<node name>", "set": "<set>", "hinge": "left" }` takes a node that is already in
  a set (or `of` a prop) and keys `rot` on it. A hung prop: `pivot` at its top and `sway: { angle, period, axis }`.
- **Crowds:** `{ "crowd": ["role", ...], "count", "area": [w, d], "at", "bob" }` copies cast members cheaply; keyed like a
  prop (`visible`, `place`, `to`). Keep them in wide shots: their faces copy the source character's.
- **Riding:** actor key `ride: "<prop>"` with no `offset` sits on the prop's back (`seat` on the prop to change). Give
  the rider a hug pose with bent elbows (raw channels `rEl`, `lEl`) and shoot `on` the creature at yaw about 2.4.
- **Light cues:** `"lights": [{ at, type }]` with `flash` (lightning, `dur`), `flicker` (`until`, `rate`, `low`),
  `exposure` (`to`, `dur`: dim or lift, holds until the next cue) and `lamps` (`to`: 0 off, 1 on). Per shot:
  `exposure` (a multiplier) and `tone`: `flashback`, `dream`, `cold`, `dread`, or grade values. Needs `look.grade` Reference.
- **Weather** (2026-12-16, ep9): `"weather": { "preset": "blizzard" | "snow" | "rain", "wind": { "dir", "speed" }, "gust",
  "haze", "clear", "glow", "smoke", "keys" }`. Snow in three layers round the camera, gusts that sweep through, a haze
  (0.04: three quarters gone at 30 m), smoke torn by the same wind; a box in `clear` stays snow-free (an interior seen from
  outside, or the room behind a window). Shot `"weather": false` or `{ intensity, haze, gust, wind }`. Use with `Blue Night`;
  the studio's own rain is off while weather is on. Rain only when the owner asks (untested). `engine.wind(t)` is the wind
  other movement should follow; nothing reads it yet, so key a prop's `sway` to match. Worked example:
  `episodes/weather-test/episode.json`; details at the top of `engine/weather.js`.
- **Night:** set `look.fx.fill: 1` in any night episode. It is a soft lamp behind the camera that keeps the subject
  readable; the sky stays dark, but walls near the subject brighten too, so indoors try 0.5 first. More exposure does
  not fix a dark night shot. The checker reports a followed face under 40 of 255 or a frame under 30.

**Before the owner sees a first draft** (owner, 2026-12-14, asked that what was sent back over and over on ep5, ep6 and ep7
be right from the start; the list is my reading of those corrections). Run all of it, fix what it finds, and say in the report which were run:
- `await window.check()`, then the clip audit (`episodes/ep5/qc-clip.js`: cast limbs inside furniture; prop-built bodies need the ep6 measuring in lessons.md) and the face audit
  (`episodes/ep7/qc-face.js`: arms or props over faces, shots too tight). Both run in the editor page on any episode.
- Read every line and Visual note against the shots: each action verb happens on screen, each worn or held thing is there.
- Every location dressed where the shots look; every opening a camera can see leads somewhere.
- Every effect starts at its source, has the real thing's shape, and is watched in motion (a still does not show a
  static lightning model or a blow that stops short).
- Everyone on screen acts in every beat; no two people on screen look identical.
- Then the Haiku still review, and the checklist in `skill/notes/owner-preferences.md` section 9 (items 16 to 22 and
  section 19 are this list in full).

## 5. Crush and romance-comedy shorts  (`skill/crush-shorts/SKILL.md`)
For a girlfriend, boyfriend, date or fake-dating story, read this skill as well: the first three seconds frame by frame,
the ElevenLabs sound kit (prompts, levels, placement), a motion table, and nine reference videos scene by scene.

## 6. Learning from every episode
After each episode, add what worked and what broke to `skill/lessons.md` (one line each, dated, with the episode id).
When the same lesson shows up twice, move it into the section above that it belongs to as a rule, and add a check for
it where one is possible (the shot checker, an asset check, a script check). Remove rules that later episodes prove wrong.

## Local pickup after every change

Before resuming work, read the affected episode or skill’s `PICKUP.md`. After every change, update `PICKUP.md` in each affected episode and skill folder before ending the work. Write a detailed resume prompt with the change and reason, exact source and preview paths, owner approvals and constraints, checks run and results, open blockers, and the next concrete action. Separate prior verification from checks run on the current version. For an episode or skill without a pickup file, create it. Keep these notes local.

Every Episode 9 pickup prompt must include this exact sentence: Greywater stays blank until the user revisits it. The current Episode 9 work is the separate draft in `episodes/ep9-recut`. Read its pickup before resuming active staging.

## Presets (owner, 2026-12-18)

For expressive speaking and listening on request, see [Dialogue](presets/dialogue/SKILL.md) and its reusable pose helper.
Codex saved two reusable presets from Episode 11 in [`skill/presets/ep11-v1/`](presets/ep11-v1/README.md), at the owner's request:
- **Anime Fight** (`anime-fight/`): the default for every new or revised fight (project CLAUDE.md). Suspense steps, loaded punches with
  contact and recoil, the wrist catch and robe tear, red and gold aura shells, speed lines, meteor and plant reactions, the cloud break.
  Remap shot numbers, roles, rig names, grips and coordinates for a new story; re-solve reach for each rig.
- **Beat Edit** (`beat-edit/`): a music montage cut to the beat (27 shots, ~0.71 s per cut at 30 fps in the source), camera rows that travel fast
  then glide on each beat, eyes first and last; `beatShots(template, seconds)` retimes it to another track. No narration or captions.
Both are local source presets over the cinematic engine; their templates reference ep11 assets. The live ep11 films stay independent.

## Fight scenes
Before staging or revising any duel, melee, pursuit with attacks or creature fight, read [the owner-approved fight direction guide](notes/fight-choreography.md). Apply its blocking, camera, contact and review checks and leave a timed beat sheet with the episode.

## Local casting defaults for Codex
**All new female leads** use the owner-approved painted Maya anime expressions from `engine/portrait-faces.js` unless the owner requests a different style. Use a transparent mesh named `face` parented to Head with `userData.animePortrait = true` and an embedded Maya smile. Fit the plane to the character. Use standard Actor cues for reactions, blink, blush and dialogue. Keep lashes dark by default and set `whiteLashes: true` for Semi-Professional Fit or when requested. Avoid sculpted facial features. Check the exported lead in the engine against the approved Maya examples below.

Use **Semi-Professional Fit** for female teacher, office staff, older woman and similar roles unless a character is already established or the owner specifies otherwise. Assign a distinct library cast ID and set the role's `glb` to `/characters/semi-professional-fit/semi-professional-fit.glb`. Keep the white hair, white eyelashes, shared Laura anime expressions, fitted blouse, charcoal skirt and burgundy boots. Skip additional wardrobe and hair overrides. See characters/semi-professional-fit/README.md for movement limits. 

**Laura** is an owner-approved recurring female lead. For Laura use a distinct library cast ID with role name Laura and `glb` set to `/characters/laura/laura.glb`. Keep her existing black hair, glasses and outfit. Use standard face keys including talk, happy, worried and shock. Both leads now use the built-in Maya portrait in engine/portrait-faces.js automatically. Preserve Laura’s dark lashes and Semi-Professional Fit’s white lashes. The earlier sculpted face is archived. The approved Maya references are in `characters/laura/approved-maya/` and `characters/semi-professional-fit/approved-maya/`.
