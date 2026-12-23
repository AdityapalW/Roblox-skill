# Lush Studio set builders (copied)

Copied on 2026-12-12 from `~/Claude Code/Lush/studio` (Lush's rule: copy in, say where it came from; nothing here is
imported from that folder at run time). Only the files the three live Lush sets need:

| Here | Lush original |
|---|---|
| `src/scene/kit.js` | `studio/src/scene/kit.js` |
| `src/core/math.js` | `studio/src/core/math.js` |
| `src/scene/assets/living-room.js`, `living-room-kitchen.js` | same path: `living-room-scene` |
| `src/scene/assets/school.js`, `classroom-scene.js`, `home.js` | same path: `classroom-scene` (`home.js` gives the window view) |
| `src/scene/assets/school-exterior.js` | same path: `school-exterior` |
| `public/living-room/landscape.png` | `studio/public/living-room/landscape.png` (the painting over the sofa) |

Build: `node tools/import_lush_sets.mjs` (outside the sandbox; Chrome) writes `assets/sets/lush-living-room`,
`lush-classroom` and `lush-school-exterior`. `--only <id>` for one, `--probe` for a floor map instead of writing.
What changes on the way in: Lush's lamps are removed (our lighting presets light the sets), instanced meshes become plain
meshes, everything is scaled by 1.1 (Lush doors 2.1 m → 2.3 m for our 2 m cast), a ground slab goes under each set, and
the day version is exported (living room: TV off, front door shut). Cameras are the named views from Lush's films.
Lush's older sets (fable, golf, harbour, rail, space, town and others) are in `studio/archive/` and were not imported.
To refresh from Lush, copy the files again and rerun the tool.
