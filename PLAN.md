# Roblox shorts pipeline: long-term plan

Written 2026-12-10. Update it when a decision changes.

## Goal

Give it a script or an idea and get back a finished 9:16, 60 fps MP4: characters, sets, camera, captions, voice and music.
The owner approves at three gates and nothing paid or slow happens before them:

1. **Script approved** before any staging work is treated as final.
2. **"Final"** before any ElevenLabs voice is generated. Drafts are silent, timed at a fixed words-per-minute rate.
3. **"Render"** before any MP4 is made, and only after a chip-temperature check (hold at 80 °C or above).

## The look (decided on the A/B/C look test)

| Part | Decision | Comes from |
| --- | --- | --- |
| Characters | GLB cast and outfits | Youtube-Roblox-Skill studio library |
| Sets, lighting, colour grade | GLB sets, `Blue Sky Day`, `Reference` grade | studio |
| Faces | painted faces with blink and talk | roblox-shorts kit |
| Movement | pose table, walk cycle, breathing | kit |
| Shoulders | arm swings from the kit's shoulder point | kit |
| Camera | shot grammar and moves (`push`, `orbit`, `snap`…) | kit |
| Captions | one lowercase word, low on the frame | kit |

| Music | the background loop from the roblox-shorts skill (`assets/background_sound_loop_20s.mp3`), under the voice | kit |

Still provisional: the timeline and editor layout, the measured reference style (cut pace, move mix, loudness from the
25 reference videos), sound effects.

## How it is built

- **One episode file** (`episodes/<id>/episode.json`) is the only source of truth: script, timing, cast, set, actor keys
  and shots. Every time is either seconds or a phrase from the script, so cuts and captions reflow when the final voice
  replaces the draft timing.
- **One engine** (`engine/`) plays an episode file: `load(episode)`, `render(t)`, `duration`. The stage page, the editor,
  still checks and the headless render all talk only to that.
  - `engine/studio/` is a snapshot of the studio engine files that draw the world. Copied, not edited.
  - `engine/kit/` is a snapshot of the kit's camera, captions and pose table.
  - `engine/actor.js` joins them: a studio GLB character moved the kit's way.
- **Asset libraries stay where they are.** The 1 GB of studio GLB sets and cast is read in place, not copied.
- **World cache.** The sets, cast and look still go through the studio's Python builder (`tools/build_world.py`) into
  `.cache/adhoc/<hash>/`, keyed by their content. The engine asks for it only when those change. Nobody edits it. If a
  set or cast GLB changes in the studio library, delete `.cache/` to rebuild.

## What is not reused after choosing the mix

Camera, movement, faces and captions now live outside the studio's project format, so tools that read a `.blockfilm`
no longer see the film:

- The studio editor UI: the layout is a reference only. The timeline and editor here are our own.
- `render-safe.mjs` and `contact-sheet.mjs`: replaced by our own frame-stepped loop over `render(t)`. The heat check
  (`chiptemp.py`) and the one-render-at-a-time lock are reused.
- `reference_style.py`: its measured numbers carry over as rules in the kit's camera terms; the script does not.

## Build order

Each step ends in something visible in the browser. Only step 9 makes an MP4.

| # | Step | You see | Status |
| --- | --- | --- | --- |
| 1 | Look test | A, B and the mix side by side | done |
| 2 | Stage + timeline | one episode file playing, shot and word timeline, scrub | done |
| 3 | Character library | every cast member with fitted face and shoulders, outfits, saved presets | done |
| 3b | Elbow test (low priority) | one character whose arm bends at the elbow when a pose needs it | next, or after step 4 |
| 4 | Set library | pick a set, see its marks and saved camera spots; several sets per episode | done |
| 5 | Editor | change a shot or action in the browser and the episode file changes on disk | done |
| 6 | Camera rules | reference pacing and move mix applied on request; a checker for blocked or bad framing | done |
| 7 | Props, effects, on-screen graphics | props in hands, rule graphics (numbers, pills, banners) | done |
| 8 | Sound | music bed and sound effects in the preview | done |
| 9 | Render | a 5-second 60 fps clip, then full episodes (ask first, heat check, lock) | |
| 10 | Final voice | ElevenLabs take + its own word timings replace the draft; cuts and captions reflow | |
| 11 | First full episode | one real short, start to finish | |
| 12 | Skill | one command: idea → script → episode file → preview → gates → MP4, with stills QC by a cheap model | |

## Paused, and what is running instead (2026-12-10)

Steps 9 to 12 are paused by the owner to improve assets and visuals first. Three sessions work in this folder, each
with its own files and a notes file that later becomes a section of `skill/SKILL.md`:

| Session | Owns | Notes |
| --- | --- | --- |
| Script generation | `writer/`, new `episodes/` folders | `skill/notes/script.md` |
| Assets on demand | `assets/`, `vite.config.js`, `tools/build_world.py`, `engine/props.js`, set page | `skill/notes/assets.md` |
| Lighting, shading, materials | `engine/studio/`, the render path in `engine/index.js` | `skill/notes/look.md` |
| Elbows, cast and outfits (older) | `engine/actor.js`, `engine/elbow.js`, character page | |

The main session owns the editor, `engine/style.js`, `engine/check.js` and the staging parts of `engine/index.js`.
When the owner says they are done, every session reports back and writes its section of the skill file. After that,
each new episode adds to `skill/lessons.md`, and repeated lessons become rules (see the skill file's last section).

## Known issues

- All 21 cast members load with the kit's faces and a wave pose (one automated pass, own clothes only). Wardrobe outfits
  and the other poses are untested across the cast. Small-eyed faces (`worried`, `sad`) read weakly under long bangs.
- Outfits are not filtered by body type in the character page, so a men's outfit can be put on a women's rig.
- Sets: only Suburban, Classroom and (by the owner, by hand) a few others have been opened in the set page; the other
  sets are unchecked. Marks made for sitting (classroom desks) put a standing figure in the chair: sitting needs a pose.
- The world still depends on the studio folder's Python builder and its library layout.
- The studio's original face atlas and action clips are unused; only the kit's faces and poses drive characters.

- Editor gaps: no cast or set editing in the page (edit the file), no sitting pose tied to a mark, no multi-select,
  and the phrase box does not autocomplete.

- Reference style: the references move at constant speed and the kit's moves ease in and out (kept, because the kit's
  camera was chosen). Framing-size mix and handheld shake from the references are not applied. Long saved-camera shots
  are not split.
- Shot checker: geometry only (blocked, out of frame, back of head, tiny, caption on face). It cannot judge whether a
  picture reads well; that still needs a still review.

- Props and graphics: seen working are a held megaphone, placed balloons, banner, number, pill and title. The other
  graphic types, the caption presets, the cut effects, props on the head and the other 375 library props are wired
  but unseen. Props are defined in the episode file (the editor edits prop actions, not the prop list). No weather,
  flashback grade or particle effects yet.

- Sound: preview levels are fixed (there is no voice to level against yet); the real mix happens at render. Only the
  kit's 14 synthesised effects and its one music loop exist; nobody has listened to the preview but the owner.

## Open decisions

- Sound effects beyond the kit's 14: add Epidemic Sound downloads as files, or stay with the kit set. (Music is decided.)
- This folder has no git repo of its own (it sits inside a home-folder repo).
