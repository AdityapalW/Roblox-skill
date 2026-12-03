---
name: create-short
description: Make a finished 9:16 Roblox-style YouTube Short from a one-line idea in ~/Documents/Youtube-Roblox-Skill — story, voice, episode.json scene spec, preview, render, QC and fixes — stopping only at three approval gates and resuming from state.json in any later session. Use when the user runs /create-short (with or without an idea), says "resume" for a short, or asks for a change to a short in progress ("make the ending funnier").
---

# /create-short

The main session is the Director: it runs these steps, writes `episode.json`, and talks to the user. Only two subagents exist: `story-writer` (Sonnet) and `qc-reviewer` (Haiku, Sonnet for ambiguous frames). Light chores (titles, descriptions) go to Ollama `gemma4:e4b` or Haiku.

**Read before step 1, excerpts only:** `studio/ENGINE.md` sections 3–5 and 9, and the "Shared environment rules" in `COLLABORATION.md`. Never load other episodes' folders unless the user asks.

**House rules (non-negotiable):** ElevenLabs voice is paid: one take per line, only after gate 1, cached forever. Word timings come from ElevenLabs alignment, never Whisper. Emotion tags `[...]` go in voice scripts only. Renders go through `studio/scripts/render-safe.mjs` (80 °C heat gate, one shared lock). No git commits from this folder. Don't edit core engine files (`studio/src/*`) to make one video work.

## 0. Start or resume
- Idea given → new folder `episodes/<NN-slug>/` (NN = highest existing number + 1, slug = 2–4 kebab words), then `cd studio && python3 -m kit.state ../episodes/<NN-slug> init "<idea verbatim>"`.
- No idea, or "resume" → `cd studio && python3 -m kit.state find`. If it prints a folder, `python3 -m kit.state <folder> show` and offer to continue from `next:`. Read only that folder.
- After every step: `python3 -m kit.state <folder> set <step> done "<one-line note>"` and send the user one line (`✓ story — 82 s, 9 scenes, 1 missing asset`).

## Steps (state.json keys)
1. **idea** — done by `init`.
2. **story** — spawn `story-writer` with the folder path (and, if the user wants to reuse an existing voice take, that episode's script to stage unchanged). It writes `story.md`.
   - If `story.md` has **Missing** items → **Gate 2** (below) before continuing.
3. **story_approved** — **Gate 1.** Show the script (speaker + lines) and the character count of the voice text (`python3 -c` count, tags stripped). Set status `waiting`. Continue only on the user's explicit approval. Change requests here → re-run `story-writer` with the request.
4. **voice** — either
   - *reuse*: point `episode.json` `timeline`/`voice` at an existing episode's `timeline.json`/`voice.wav` (no credits), or
   - *new*: `mkdir -p <folder>/production/lines`, copy `episodes/05-soulmate-hand/production/{tts.py,assemble.py}` there, set `VOICES` (cast the narrator with the `voiceover` skill if no voice is set), set `OUT` in assemble.py to `studio/public/episodes/<slug>`, write `lines/plan.json` (`[{dir, speaker, text}]`, one entry per script line, tags kept), then `python3 tts.py && python3 assemble.py`. `tts.py` never re-pays for a line that has `take.mp3`. Check `timeline.json` exists and its duration is sane.
5. **spec** — write `<folder>/episode.json` from the scenes table (format: `episodes/_example/episode.json`, field reference: ENGINE.md §4). Use `cast` roles so each character looks the same in every shot; use set cameras or presets, never hand-typed xyz unless nothing else fits. `out` = `episodes/<slug>/<slug>.blockfilm`. Build: `cd studio && python3 -m kit.spec ../episodes/<NN-slug>/episode.json`. Phrase-not-found errors mean a scene's "starts on words" don't match the timeline — fix the phrase, not the voice.
6. **preview** — `cd studio && node scripts/contact-sheet.mjs /episodes/<slug>/<slug>.blockfilm <slug> 720` (one still per shot + `renders/<slug>-checks.json`). Fix obvious problems in `episode.json` yourself (blocked cameras, empty frames) and rebuild; re-run only if you changed something.
7. **render** — `cd studio && node scripts/render-safe.mjs /episodes/<slug>/<slug>.blockfilm <slug>.mp4 --res 1080`. It waits if the chip is ≥80 °C (tell the user it's paused for heat) and exits 4 if another render holds the lock (wait, don't remove it). Copy the result to `<folder>/final.mp4`.
8. **qc** — re-run the contact sheet at 720 only if the spec changed since the preview, then spawn `qc-reviewer` (model haiku) with folder, slug and the timeline duration. It writes `qc.json`. Re-run it on Sonnet only for issues marked `ambiguous`.
9. **fixes** — apply every high/medium `fix` from `qc.json` to `episode.json`, rebuild, re-render only if something changed, then QC once more. Stop after 2 fix rounds and report what's left.
10. **delivered** — write `<folder>/lessons.md` (what worked, what broke, each as one line), ask Ollama/Haiku for 3 titles + a description, and report: final.mp4 path, duration, QC result, credits used (voice characters), anything untested.

## House style (approved by the user on 47 Ghosts, 2026-12-02)
Reference build: `episodes/08-haunt-people/production/build.py`. Its notes are in `episodes/08-haunt-people/lessons.md`. Copy its helpers (`stroll`, `strike`, `TT`, `sfx`) rather than reinventing them.
- **Look:**
  - Night and storm shots: `Blue Night` / `Blue Night Storm` with the `Night Glow` grade (vivid pass on).
  - Day shots: `Blue Sky Day`.
  - Storm close-ups: `Blue Night Storm Horror`, with one cool key on the side the actor faces.
  - Keep bloom low: never "all white".
- **Staging:**
  - Every actor with a path but no action gets an `Idle` clip; otherwise they auto-walk or dance.
  - Background people walk along sidewalks (`stroll`), never in place.
  - Physical beats (falls, grabs, dives) are timed in seconds (`'s0.4'`), not as shot fractions.
  - Route walk paths around furniture.
- **Sound:**
  - Cast and cache Epidemic Sound effects: one download per track per video, preview first, ids kept in the build.
  - Ambience beds sit at about .3 and one-shots at .8–2.
  - Add a low music drone (about −18 dB) under the emotional beat.
- **Length:** if the take runs over 3 min, speed the existing take with pitch kept (`asetrate`+`atempo`) and scale the word times, instead of paying for a new take.
- **Delivery:** after the 1080p render, also make a 720p phone copy under 30 MB and send both with the contact sheets.

## Approval gates (stop, set status `waiting`, ask)
1. **After the story, before any voice:** script + character count (≈ credits).
2. **Missing asset:** list each with its closest substitute; ask "build a new reusable one, or use <substitute>?". New assets are reusable library entries (see `studio/README.md` asset table), never one-off code in the episode.
3. **Before re-voicing:** only when a line changes after the voice exists; name the lines and their character count.
Nothing else stops the run.

## Change requests ("make the ending funnier", "swap Liam for Maya")
Edit only the affected scenes in `story.md` and `episode.json`. Re-voice only changed lines, after gate 3 (delete only those lines' `take.mp3`, then `tts.py && assemble.py`). Preview only the affected shots (`node scripts/render-safe.mjs … --stills t1,t2 --res 720`), then one final render. Mark the steps you re-ran as `doing` → `done` in state.json.

## Memory
- Library knowledge lives in the libraries and `studio/ENGINE.md`; don't copy it.
- Each video writes `lessons.md`. Promote a lesson into `studio/LESSONS.md` only after it has worked in 2 videos, tagged with those episode ids.

## Keep it cheap
Excerpts, not whole files. No parallel fan-outs. No renders or screenshots a step doesn't need. One-line updates.
