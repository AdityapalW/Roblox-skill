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
- Looking at stills or screenshots is a cheap model's job (Haiku); pause playback before capturing.
- `~/Documents/Youtube-Roblox-Skill` and `~/Documents/Higgsfield/roblox-shorts` are read-only libraries.
- Copy formats, never another creator's story, names or lines.
- The owner's design rules (`skill/notes/owner-preferences.md`) apply to every episode: a world that feels big and
  aged, dark forests, glowing water, effects with weight that match the scene, consistent physics, words that match
  the picture, a full sound pass. Read it before the asset list, before staging and before the render.

## 1. Script  (notes: `skill/notes/script.md`)
_To be written by the script stream._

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

## 3. Look: lighting, materials, rendering  (notes: `skill/notes/look.md`)
_To be written by the look stream._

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
- **Night:** set `look.fx.fill: 1` in any night episode. It is a soft lamp behind the camera that keeps the subject
  readable; the sky stays dark, but walls near the subject brighten too, so indoors try 0.5 first. More exposure does
  not fix a dark night shot. The checker reports a followed face under 40 of 255 or a frame under 30.

## 5. Crush and romance-comedy shorts  (`skill/crush-shorts/SKILL.md`)
For a girlfriend, boyfriend, date or fake-dating story, read this skill as well: the first three seconds frame by frame,
the ElevenLabs sound kit (prompts, levels, placement), a motion table, and nine reference videos scene by scene.

## 6. Learning from every episode
After each episode, add what worked and what broke to `skill/lessons.md` (one line each, dated, with the episode id).
When the same lesson shows up twice, move it into the section above that it belongs to as a rule, and add a check for
it where one is possible (the shot checker, an asset check, a script check). Remove rules that later episodes prove wrong.
