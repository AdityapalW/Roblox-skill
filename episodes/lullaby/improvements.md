# Lullaby: done, and what to improve next

Status 2026-12-11: finished. Final file `out/lullaby_final_3min.mp4` (1080×1920, 60 fps, 2:59, about 1.41x, −15.6 LUFS).
A 3:50 cut at 1.1x is `out/lullaby_final_1.1x.mp4`. Not uploaded: the owner will set up auto-upload later.
Voice: one paid ElevenLabs take, 3,840 characters (`voice/`). Draft staging kept as `episode.draft.json`.
One-line lessons are in `skill/lessons.md`; this file is the longer list of what would make the next episode better, most valuable first.

## Owner's verdict on pace (2026-12-11)

The owner likes the pace of the 3-minute cut and thinks it is better than the slower one: the flat take (about 168 words a
minute after pause trimming) played at 1.41x, which is **about 237 words a minute** (707 words in 2:59). Treat about 235–240
words a minute as the target delivery for these shorts: set the draft clock near it, size scripts to it (a 3-minute Short
holds about 700 words at this pace), and reach it with the speed-up at render (`--speed`, about 1.4x for this narrator) or a
faster read. It was 1.41x, not 1.5x.

## 1. Before staging

- **Length is decided by the voice, not the draft.** The flat house narrator reads about 165 words a minute; the draft clock assumes 200. 707 words became 253 s and needed 1.41x to fit 3:00. The owner then chose the faster result (see the verdict above), so plan for about 237 wpm delivered: draft clock at about 235 wpm, render speed about 1.4x for this narrator, and make the script check fail when the film would pass 3:00 at that pace.
- **Originality check.** This script matched a reference video's story, names and sign text; only the names were changed late. Compare a script against the reference study before staging, not after.
- **Cast by looking.** Ids say nothing (`helena` is the mayor). There is no grey-haired or older woman in the cast; mom is Jessica in an old-lady outfit. Needs: an older woman, a grandpa, and a cast sheet with one picture and one line per member.
- **Script text.** Dashes and hyphens glue words in the draft clock (`it—a`, `mid-twirl`); fix the tokeniser instead of editing scripts.

## 2. Engine gaps this episode hit

- **Camera cannot follow a prop.** Every Lullaby shot is a hand-aimed point; it broke whenever the creature moved or its head grew (veil, hair). Add `on: <prop>` for shots, with the prop's height.
- **A creature made of rigid props cannot act.** No arm swing, no flail (two bodies flicker instead), no walk. Next step: a simple jointed prop (shoulder and elbow pivots keyed like a character), or a real rig for recurring monsters.
- **Riding works but reads weakly.** `ride` attaches a character to a prop; from the side he looks beside it, and the crank is too small to see being turned. Wants a hug pose with bent arms, a larger crank, and a default three-quarter-behind camera.
- **No crowd.** "42 kids" is three kids and a number. Needs cheap extras (low-detail copies, no faces up close).
- **Set dressing cannot move.** Doors do not open, marionettes do not sway, the music-box lid is fixed. A `sway` / `swing` option on props would cover most of it.
- **Lights.** Bulbs glow but only Codex's factory has real practical lights. No per-shot exposure, no flashback grade; lightning is a duplicated 0.12 s shot. Wants: a light cue track (flash, flicker, lamp off) and a per-shot grade.
- **Night is very dark.** Mean frame brightness on the street was 14–25 of 255. A reviewer could not read mom at the window. Decide a floor (about 30) and have the checker measure it per shot.
- **Seconds-based times.** Sound hits, flickers, pops and the music-box spin are in seconds and had to be remapped twice (rename, voice). Allow `at: "phrase" + offset` so nothing is ever in raw seconds.
- **Women's rig and library hair.** `cast.hair` comes out a third of the size on the women's rig.
- **Rooms.** Following shots (`on`) push the camera through walls in small rooms, and the checker misses a camera that sits inside shelves. Give sets a camera volume and clamp to it.

## 3. Staging and review method

- **Stage in one pass that can be re-run.** I staged from a script, then the Reference style pass rewrote the shots, after which every fix was a patch on the file. Make the pass part of the generator, or make it non-destructive (stored as a layer).
- **Too many close-ups.** Reviews kept flagging cropped heads and "arm fills the frame". Default distances should be wider (medium 4–6 m, close 2.8 m minimum), with an automatic fit that keeps the subject's whole head in frame.
- **Review moving scenes from a clip, not single stills.** A 540-wide range render plus an ffmpeg contact sheet (2 frames a second) showed the jump scene's faults in one look; single mid-shot stills had missed them for four rounds.
- **Numbers before pictures.** Height maps of a set, projecting heads into the frame, and mean brightness caught most faults free. Build these into the checker.
- **The still reviewer is unreliable on some things** (a crank seen from behind "is in front", point shots "cut off"). Ask it where things are, never only OK / not OK.

## 4. Sound

- Nobody listened to the mix before render. Levels are fixed guesses (music 16 dB under, effects 4 dB down); the final was only loudness-normalised. Needs one listen and then real defaults.
- Only one music loop, and it is not a horror bed. The music-box notes are three synthesised tones, not a tune; a short lullaby melody that speeds, slows and reverses with the crank would carry the story.
- The owner likes the narrator at 1.41x (about 237 wpm). If a take can be read that fast natively, do that instead of stretching; otherwise keep the speed-up.

## 5. Pipeline housekeeping

- `tools/voice.py`, `tools/render.mjs`, `render.html`, `src/render-page.js` are first working versions of plan steps 9 and 10: no render lock (one render at a time is by hand), the render needs the dev server running and must run outside the sandbox, and the heat hold pauses one worker only.
- The episode file is 70 KB of one-key-per-line JSON after the editor saved it; hard to read. Keep the compact one-item-per-line format on save.
- Weak or unconfirmed in the final film: Liam on Lullaby's back and the crank turning, mom with the hammer at the window, the sleepwalk pose from the front, Noah's sheep in his hand, Lullaby's face reading dark rather than white porcelain at night, the "ten feet tall" low angle (re-aimed for the last render, not looked at since).
