# Echoes: where it stands, and what to improve

Status 2026-12-11: silent draft, staged start to finish on a blockout set with first-draft props. 146 shots after the Reference style pass, 191.9 s on the draft clock at 165 wpm (about 2:55 at 1.1x). No voice, no render. Lessons in one line each are in `skill/lessons.md`.

## What Lullaby's list changed here
- Length: budgeted at 165 wpm from the first line of the script; no speed-up beyond 1.1x planned.
- Originality: names and details changed before staging, checked against the reference's captions (no shared 5-word run).
- Cast: picked from a cast sheet made by looking, not from ids.
- One set, per-shot light: no second world to build for night.
- Staging is one re-runnable script (`stage.mjs`), fixes went into it, the Reference style pass came last.
- Numbers first: checker plus a head-projection audit before each still review; three Haiku review rounds on contact sheets.
- Wider framing: default lens 50°, two-shots at 54 to 58°, nothing closer than 3 m except objects.
- New engine features used: per-shot `light`, `exposure` and `tone`, `look.fx.fill`, light `flash`, prop `rot` (the door), `sway` (Echoes), `visible` keys.

## Weak, substituted or unverified
- **Everything built is a draft**: the set is plain boxes; the Echo is stacked soft boxes; the hut, cans, shimmer, wheel, gear ring, pack and sign are first passes (`assets-needed.md`).
- **Dad** is `gus` with white hair and a quilted jacket: older, not thin. **The boy** is a teen scaled to 0.68. **The guide** came out blond (the `winter-owen` outfit seems to bring its own hair over `hair-shag-swept`; not checked on the character page).
- **Whistle** is the music-box `tink`; **crickets stopping** is a `lampoff` click; the Echo's "Mom?" is a title card.
- **Thrown cans** glide in a straight line for 0.45 s; a reviewer could not see the throw in stills. Needs a clip review.
- **The sideways drag**: she slides to the wall with a tilted camera; in stills it reads as a tilt more than a pull.
- **Night**: readable by the checker's numbers (one close-up lifted with exposure 2.6), but reviewers still called several night frames dark.
- **The stranger folding flat** (line 12) is a scale to 0.04: a pop, not a fold.
- **Nobody has watched it play.** Reviews were stills at 60% of each shot; motion, walks, door swing, cut rhythm and sound are unverified.

## Pipeline gaps this episode hit
- Shots cannot set `aim` for a prop; tall props need hand-aimed point shots.
- The checker counts see-through materials as blocking and cannot tell an intended target (the hut, the wheel) from an obstruction.
- No arc for thrown props, no text over a prop, no whistle or ambience sounds.
- The loop map's id format (`A`, `Q7`) is undocumented and fails silently.
- `fakeWords` still glues words across dashes and hyphens (scripts avoid them).
- The audit below should live in the checker.

## The head-projection audit (paste in the editor's console)
```js
window.audit = async () => { const E = window.engine, cam = E.stage.getCamera(), v = cam.position.clone(), out = [];
  for (const s of E.shots) { const t = s.t0 + (s.t1 - s.t0) * 0.6; E.pose(t); cam.updateMatrixWorld(true); const row = [];
    for (const [n, a] of Object.entries(E.actors)) { a.headPos(v); const d = v.distanceTo(cam.position); if (d > 40) continue; v.project(cam);
      if (v.z < 1 && Math.abs(v.x) < 1.4 && Math.abs(v.y) < 1.4) row.push(`${n}:${v.x.toFixed(2)},${v.y.toFixed(2)}@${d.toFixed(1)}`); }
    out.push(`${s.index + 1} ${String(s.at).slice(0, 20)} | ${row.join(' ')}`); } return out.join('\n'); };
```
Head x and y are −1 … 1 across the frame: |x| over 0.7 or y over 0.6 is at the edge; a missing name is out of frame.

## Last review (qc-pass-3.md, after the Reference style pass): 47 ok, 92 weak, 7 bad of 146 stills
The 7 bad shots were re-aimed in `episode.json` afterwards and not looked at again (shots 33, 63, 123, 129, 132, 133, 141). The 61 checker "problems" left are see-through materials and intended targets, plus over-the-shoulder shots.
Scenes a reviewer said do not read with the sound off: the client at the fence (she is small or cut), the night journey (crawl dark and small, can throw invisible, drag reads as a tilt), she goes in (back to camera, then a black doorway). Partly: the place, the traps, dad's flashback, red can and camp, the ending (gear ring small, guide leaves with his back to camera).
Note: fixes after the pass are in `episode.json` only; re-running `stage.mjs` needs `--keep-shots` or they are lost.

## Motion review (qc-pass-4-motion.md: frames every 0.5 s over the seven action scenes)
Found: no thrown can visible in flight, the dragged woman left the frame, she was only seen from behind going into the hut, and the client scene rarely holds both people. Changed afterwards in `episode.json` only, and NOT reviewed again: throws shot from a three-quarter side with a 0.5 m can flying for 0.9 s; one wider frame for a slower drag; the walk down and the kneel shot from the hut side. The client-at-the-fence scene was left as it is. `stage.mjs` does not have these last changes (keys and prop sizes): bring them across before re-running it.

## Draft 2 (2026-12-11, after the owner's new set, hut and Echo)
- Old staging survived the new set: marks were kept, so ground heights matched within 0.3 m and no actor was hidden by new geometry. One camera sat inside a new parked car (shot 14).
- Owner changes: Ferris wheel removed (prop, stand in the set, two script lines); sign rusted and overgrown; shimmer rebuilt as a faint mini tornado; shots spread over more of the set (flooded lane, rooftops, buried car, crater pool, eroded rim, tire tracks); dad's flashback moved to the flooded lane and to the foggy forest entrance; thin city haze so the forest fades from the street.
- Engine file touched: `engine/atmosphere.js` (added `cityHazeWeight`, about 10 lines).
- `stage.mjs` is stale; `episode.json` is the source.

## Draft 3 (2026-12-11)
- Star-fall night as a four-shot effects run (lightning + flash, falling star, blast at the crater, blast seen from the street), no rain. Props `storm-bolt`, `falling-star`, `star-blast`. The hut is hidden during it.
- Crater: pool glows blue (material + specks + stronger pool lights); `dressHut` adds bushes, grass, pebbles, flowers, glowing mushrooms, reeds and fireflies, built last so the rest of the set's random placement did not move.
- Parked cars shake near the wind traps and during the blast (`part` props `carA`, `carB` with keyed `sway`).
- Forest day shots run at exposure 0.62 so the forest never looks sunlit.
- Guide's hair is `hair-navy-short-anime-tousled`.
- Gaps: no thunder sound (uses `boom`), no key delay inside a shot (the star cannot land and the blast start in the same shot without numeric times), base night fog hides anything glowing past about 50 m.

## Draft 4 (2026-12-11)
- Opening (shots 0 to 6) is night (`Blue Night`), so the pool and mushrooms glow.
- Star and blast rebuilt as cold, layered see-through light (the first versions were orange solid shapes and read as cartoon). One blast shot, opened with `cut: flash`: a `flash` light cue switches to a daylight-looking palette for its length, which broke the night.
- Grass: the set's grass is baked into one mesh and cannot move, so thrashing grass is `grass-tuft` props with a fast keyed `sway` round each wind trap.
- "Pulls you sideways" is now a wind trap by the low wall (`shimP`) that a backpack and three cans slide into; the same trap drags the mother at night.
- Guide's hair: same model, `hairColor` black. A yellow tint over the navy texture came out dark brown, so blond is not reachable by tint on this model.

## Draft voice (2026-12-11)
- `episodes/echoes/voice-draft/voice.wav` is a free local read (macOS `say`, voice Daniel), each sentence stretched to its draft-clock slot, so the owner can review with sound. `sound.voice` in `episode.json` points at it. It is not the final narrator.
- When the owner says final: `python3 tools/voice.py echoes` (outside the sandbox), 2,691 characters, one take; then point `sound.voice` and `timing` at `voice/`.
- `say` writes empty files inside the Bash sandbox; it has to run outside it.

## Final voice (2026-12-11)
- Owner said yes. One ElevenLabs take, 12 chunks, 2,691 characters, Liam flat: `episodes/echoes/voice/` (185.15 s, 171 wpm). `timing.mode` is `voice`; `sound.voice` points at `voice/voice.wav`. Do not re-voice without asking: any script change now costs credits.
- After the switch one shot fell to 0.24 s ("where they") and was removed; the star's travel was lengthened to fill its longer shot. The lightning shot is 0.56 s.
- 185 s is over 3 minutes at 1.0x: render at 1.1x or faster (168 s), as with Lullaby.

## Draft 5 (2026-12-11, after the owner watched with the real voice)
- Owner: "I'd rather you change script than scene". Three lines reworded to match the picture and re-voiced (chunks 3 and 7, 579 characters; old takes kept in `voice/superseded/`):
  "Tall grey shapes, thin as dead branches, waiting among the trees." / "…stood an Echo, grey and still as a dead tree." / "I shoved her down on the road and held on…"
- Parked cars rusted in `assets/src/sets/dead-town-vehicles.mjs` (paint, chrome, wheels, lamps, glass all dulled to rust; a different rust per car).
- Cans flickered: rim and body caps shared a plane. Rebuilt in `echoes-fx.mjs` with no coplanar faces.
- Grass tufts thrash only while their wind trap is on screen.
- "That night someone whistled" is two empty night-forest shots; nobody lies down on camera.
- The sunrise run through the forest stays dim, cold and misty; the light arrives at the crater.

## Sound pass (2026-12-11)
- 13 new effects synthesised in code (`tools/make_sfx_echoes.py`, free): thunder, starfall, blast, wind, rustle, rattle, crickets, creak, eerie, whistle1 to 3, steps. Names added to `SFX` in `engine/audio.js` (shared engine file, one line).
- 65 cues. The whistles are real whistle notes now, not the music-box tink. Crickets start on "dragged her sideways" so the 2.6 s bed cuts dead on "Then the crickets stopped".
- Not heard by anyone: levels are first guesses. `tools/render.mjs` must be checked for the new names before a render.

## Render (2026-12-11)
- Owner asked for 1.4x with better lighting and glow: look `max` (ambient occlusion), quality `Cinematic`, rim 0.8, env 0.7, bloom 0.22 by day. A 15 s test at 540 wide showed night haze and a clipped pool, so night opening exposure, pool glow and blast exposure were lowered before the full render.
- `out/echoes_1080_x1.4.mp4`: 1080×1920, 60 fps, 133.2 s, 262 MB, rendered in 776 s with two heat holds (chip reached 83 °C mid-render).
