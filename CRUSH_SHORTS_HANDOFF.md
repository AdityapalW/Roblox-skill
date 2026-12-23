# Crush shorts: handoff from the cloud chat (2026-12-23)

Read this first when continuing the crush videos on the Mac. The project folder there is `~/Claude Code/Roblox`.

## What was made
| What | Where | State |
| --- | --- | --- |
| Crush video skill: hooks, sound kit with ElevenLabs prompts, motion timings, story shape, measured from nine reference videos | `skill/crush-shorts/SKILL.md`, `breakdowns.md` | done |
| Zoom landing `"cut": "land"` and picture glitch `"cut": "tear"` | `engine/cutfx.js`, wired in `engine/index.js`; "Cut effect" menu in `src/editor-page.js` | built, tested only with a stand-in world |
| 20 crush scripts, 37 to 39 s each at 235 words a minute | `episodes/crush-scripts.md` to read; `episodes/crush-NN-*/` holds `script.txt`, `loops.md`, `scenes.md` | drafts, **the owner has not approved any yet** |

## Decisions so far
- Length is 30 to 40 s finished. The owner's pasted list said "under 30"; their own message said 30 to 40.
- Hooks may be reworded; the owner allowed it.
- Crush videos use ElevenLabs for sound effects. No Higgsfield credits.
- The old `"cut": "glitch"` stays as it was, because `lullaby` uses it three times.
- About nine scripts end on "she liked him all along" (4, 6, 9, 11, 13, 14, 16, 17, 18). Do not post those back to back.

## Next steps
1. Ask the owner which script numbers are a yes.
2. Suggested first build: 2, `crush-02-pens` ("Please Take Sumo"). It needs only `classroom` and `suburban`. 3 and 15 also need no new sets.
3. Check `land` and `tear` once on a real episode with real characters. The cloud machine had no cast, studio sets or Poppins font.
4. The effects in the sound kit (`hookhit`, `riser`, `glitch`, `drop` and the rest) are not generated yet, and `engine/audio.js` does not know their
   names. Prompts are in section 2 of the crush skill; one take of all 19 costs about 800 ElevenLabs credits. Ask before spending.
5. Props and poses each story still needs are listed under "Needs" in its `scenes.md`.
6. `node writer/check.mjs crush-02-pens` checks a script. Closeness to the reference notes could not be checked in the cloud; run it again on the Mac,
   where those notes are.

The usual gates hold: no final voice until the owner says "final", no MP4 until the owner says "render".
