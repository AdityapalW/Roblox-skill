# Script and sound

Owner: Claude (script chat). Codex implements the sound side (voice pipeline, mixing, timing in the editor) and Claude cross-reviews dialogue, timing, sound cues and final playback (see [For Codex](#for-codex)).
Status: **draft**. Points marked **Approved** were confirmed by the user on 2026-11-26. Everything marked **Proposal** still needs the user's yes.

Related docs:
- `docs/story-and-direction.md`: the story brief (`brief.json`) is this stage's input. Its beat IDs, characters and voice format are reused unchanged.
- `docs/continuity.md`: the script gate reads the script's beats and lines. It runs before any voice is generated.
- `docs/cast.md`: each character's voice ID, voice settings, allowed tags, pitch and caption colour. Scripts name speakers by their cast ID (`pip`, `jessica`, `dot`, `rex`, or a guest).

## What the user told us

| Point | Status |
| --- | --- |
| Videos use **a narrator and character dialogue**. Story-and-direction separately approved that the voice format follows the reference video (`dialogue`, `narrator-plus-acting` or `mixed`, never narration alone), so the script format must also work with no narrator. | Approved |
| **The narrator stays flat** (the old monotone read: stability about 0.9, no emotion tags). **Characters act**, with `[emotion]` tags. This replaces "monotone everywhere" for this skill only. The old roblox-shorts rule is unchanged. | Approved (the user picked "flat narrator, acted dialogue" in the script chat) |
| **Liam narrates every video, in the first person** (from Cast). `NARRATOR` lines use Liam's voice, read flat; `PIP` lines are Liam on screen, acted. | Approved (cast chat) |
| **Whispering is banned for every voice.** `[whispers]` is never used. | Approved (cast chat) |
| **Liam's voice is pitched up +4 after generation**, for narration and on-screen lines alike. | Approved (cast chat) |
| **Pace:** fast, about **190 wpm**, for **60–90 s** Shorts. | Approved for 9:16 Shorts. Long-form 16:9 pace is open. |
| **Captions:** **1–3 words** at a time, big and punchy, timed from ElevenLabs alignment. | Approved |
| **Captions are coloured per character**: narrator captions are white, and each character's captions use the colour that Cast gives them. | Approved |
| **`{written|spoken}`**: where a caption should differ from what is said, the voice reads the spoken half and the caption shows the written half. | Approved |
| **Overlap**: a line can start before the previous one ends, for interruptions. | Approved |
| **Music** comes from a local library of **royalty-free tracks**. The script names a mood and the skill picks a track. Music is ducked under speech. | Approved |
| **SFX and ambience** come from a local library first. A missing effect is generated **once** with ElevenLabs sound effects, then added to the library. | Approved |
| **SFX density: minimal.** Ambience under each scene and a few key hits only. | Approved |
| **Claude drafts the script and the user approves it.** Nothing is voiced before approval. | Approved |
| **One approval step**: the user approves the final script text together with its cost (character count) and the list of SFX to generate. One yes covers that batch. | Approved |
| The exact script syntax below (markers, cue syntax, gaps, file layout). A sample was shown in chat, but the full syntax has not been approved yet. | **Proposal** |

## Pipeline

**Proposal** for the order. The blocking continuity gate and the single approval step are **Approved**.

1. **Brief**: `brief.json` from story-and-direction.
2. **Draft**: Claude writes `script.md` (format below), beat by beat from the brief.
3. **Lint**: format checks, word budget per beat, tag rules (see [Checks](#checks-before-approval)).
4. **Continuity script gate**: blocking, from `docs/continuity.md`.
5. **User approval**: final text, character count and estimated credits, and any SFX that will be generated. One yes.
6. **Voice**: each line is generated once and cached, together with its alignment.
7. **Build**: lines, captions, cues, ambience and music become timeline clips in the `.blockfilm` project. Timing comes from the real audio.
8. **Review**: Claude checks dialogue, timing, cues and playback against the script, and Codex fixes the mix.

## Script format

**Proposal.** A script is one Markdown file, `productions/<id>/script.md`. It is readable and hand-editable, and the parser stays simple: only the line types below mean anything, and every other line is a comment for humans.

### Sample

```text
---
title: The Night Fixer
brief: brief.json
voiceFormat: narrator-plus-acting   # from the brief: dialogue | narrator-plus-acting | mixed
aspect: 9:16
wpm: 190
narrator: pip                       # cast id whose voice reads NARRATOR lines (Liam); omit for dialogue-only
music: warm-mysterious              # mood tag from audio-library/music/index.json
---

## S1 Main Street, night
@ambience street-night-crickets
@music warm-mysterious

### B1
NARRATOR: Every night at {2 AM|two A.M.}, I fixed this town. Nobody knew.
! sfx toolbox-clank @"fixed"

### B2
PIP [nervous]: Okay. One more bolt…
(pause 0.5)
REX [shouting]: Who's out there?
PIP [nervous] (overlap 0.3): N-nobody!
! sfx flashlight-click @start

## S2 Town hall, morning
@ambience indoor-room-tone
@music stop fade 1.5

### B3
NARRATOR: The next morning, Rex had a question.
```

### Line types

| Line | Meaning | Becomes |
| --- | --- | --- |
| `---` front matter `---` | Title, brief, voice format, aspect, target wpm, narrator voice, default music mood. | Project name, ratio and defaults |
| `## S1 Place, time of day` | **Scene**: one location and moment. IDs `S1`, `S2`… in order. Location and time of day should match the brief's `locations`. | Scene grouping and one ambience bed |
| `### B1` | **Beat**. Uses the brief's beat ID **unchanged**, because the continuity ledgers point at it. Every brief beat appears once, in order. | `beat` field on the clips inside it |
| `SPEAKER [tag]: text` | **Line**, voiced as **one ElevenLabs take**. `SPEAKER` is `NARRATOR` (voiced by the front matter's `narrator`, i.e. Liam) or a cast/brief character ID in capitals. The tag is optional. | One voice `audio` clip and its `caption` clips |
| `SPEAKER [tag] (overlap 0.3): text` | Line that starts 0.3 s before the previous line ends. | Same, with an earlier start |
| `(pause 0.5)` | Silence of 0.5 s before the next line, replacing the default gap. | A gap on the timeline |
| `! sfx name @anchor` | **Sound cue**, anchored to the line above. | One SFX `audio` clip |
| `@ambience name` | Ambience bed for this scene. It loops until the next `@ambience` or the end. `@ambience none` stops it. | One looping ambience `audio` clip |
| `@music mood` / `@music stop fade 1.5` | Start or change the music bed, or stop it with a fade. | Music `audio` clip(s) |
| anything else | A note for humans, ignored by the parser. Staging and camera notes live in the brief, not here. | Nothing |

### Line IDs

Each line gets a stable ID made from its beat and position: `B2.L1`, `B2.L2`… The parser writes the IDs into `lines.json` the first time it runs. After that, an ID stays attached to its text when lines are added or moved, so a cached take is not lost because of renumbering. Line IDs are used for cache keys, retakes, captions and continuity's references.

### Speakers and tags

- **Narrator lines never have tags.** They are read flat (Approved). The linter rejects a tag on a narrator line.
- **Narration is Liam, first person, past tense**, talking to the viewer. `PIP` lines are Liam on screen, present tense, acted (from Cast). Both use the same voice and the +4 pitch.
- **Character lines** get about one tag per sentence or change of feeling, never one per word. Each character may only use the tags in their sheet in `docs/cast.md` (e.g. Liam: `[excited]`, `[proud]`, `[nervous]`, `[shouting]`, `[sarcastic]`; Jessica: `[sighs]`, `[sarcastic]`, rarely `[shouting]`). Pick the one that fits the beat's `feel` from the brief. A tag can also appear mid-line, right before the words it colours.
- **`[whispers]` is banned for every voice** (Approved). Quiet or secret moments are written as short lines plus staging, not whispered.
- Tags are performance directions only. They are removed from captions, from the alignment used for timing, and from everything else except the text sent to ElevenLabs.

### `{written|spoken}`

`{2 AM|two A.M.}`: the voice says "two A.M." and the caption shows "2 AM". Use it only for numbers, symbols, names that need a phonetic spelling, and slang that reads differently from how it is said. Without braces, the caption shows exactly what is spoken (tags removed).

### Sound cue anchors

| Anchor | Meaning |
| --- | --- |
| `@start` / `@end` | Start or end of the line above. |
| `@"word"` | Start of that word in the line above (its first match). Use the written form for `{written|spoken}` words. |
| `+0.3s` / `-0.2s` | Offset added to any anchor, e.g. `@end +0.3s`. |

A cue before the first line of a beat anchors to that beat's first line.

### Timing rules

**Proposal** for the numbers.

- Default gaps: **0.15 s** between lines by the same speaker, **0.25 s** when the speaker changes, and **0.4 s** at a scene change. `(pause n)` replaces the default gap.
- `(overlap n)` starts the line `n` seconds before the previous line ends. Overlap is at most 1 s.
- **Before voicing**, durations are estimated from the word count at the target wpm. This is the word budget used in the checks.
- **After voicing, the audio is the truth.** Each take's real length sets the timeline, and shot and caption times follow the alignment. The brief's `startSec`/`endSec` are targets, not fixed times.

## Voice direction

| Rule | Status |
| --- | --- |
| Model `eleven_v4` by default. | Approved (standing rule) |
| Narrator: Liam's voice, flat, stability about 0.9, no tags, first person. | Approved |
| Liam's takes are pitched up +4 after generation (both narration and on-screen). Other voices are unshifted unless Cast says otherwise. | Approved (+4 for Liam); others open in Cast |
| No whispering, for any voice. | Approved |
| Characters: acted with tags from their own list; voice ID, stability and tags come from `docs/cast.md`. | Approved (acted); settings and tag lists belong to Cast |
| **Every line is generated once and cached.** No regeneration to test or check. | Approved (standing rule) |
| **A retake needs the user's yes first**, with its cost in characters. Changing the spoken text, tag, voice or settings of a line that has already been voiced counts as a retake. Changing only the written half of `{written|spoken}` does not. | Approved (standing rule); the definition of a retake is a Proposal |
| Lines stay short: one sentence or two short ones per line, so each caption and edit point stays easy to place. | Proposal |
| Write for the ear: contractions, short words, no lists, no parentheses inside lines. | Proposal |
| Characters speak at the hook, the turn and the payoff, even in a narrated video (from story-and-direction). | Approved there |

## Caption style

| Rule | Status |
| --- | --- |
| 1–3 words per caption, cut from the ElevenLabs alignment. | Approved |
| Narrator captions are white. Each character's captions use their colour from `docs/cast.md` (proposed there: Liam orange, Jessica yellow, Dot lilac, Rex red). | Approved (rule); colours are Cast's proposals |
| Captions show the written text: `{written|spoken}` uses the written half, and tags never appear. | Approved |
| Chunking: break at punctuation first, keep words that belong together ("the mayor", "right now"), and use at most about 14 characters per caption. A single heavy word ("NOBODY!") can stand alone. | Proposal |
| Each caption starts at its first word's start time and ends when the next caption starts. At a gap of more than 0.6 s, it ends 0.25 s after its last word. | Proposal |
| When lines overlap, the interrupting line's captions replace the earlier line's from the moment it starts. Only one caption is on screen at a time. | Proposal |
| The look builds on the studio's `Bold Mixed` style (big mixed-case words, white fill, heavy black outline, soft shadow), placed inside the caption safe area. | Proposal |
| Punctuation is dropped, except `?` and `!`. | Proposal |

## Sound plan

### Layers and levels

**Proposal** for the levels. These are starting points for Codex to tune by ear in review.

| Layer | Source | Level |
| --- | --- | --- |
| Voice | ElevenLabs takes | Reference level. The final mix is normalised to about −14 LUFS integrated, with peaks at or below −1 dBTP. |
| Music bed | `audio-library/music/` | About −18 dB under voice when nobody is speaking, ducked a further ~8 dB while a line plays (attack 80 ms, release 400 ms). |
| Ambience | `audio-library/sfx/` (ambience tag) | Low: about −28 dB under voice. It loops for each scene and crossfades 0.5 s at a scene change. |
| SFX | `audio-library/sfx/` | Key hits peak about −6 dB under voice. They never mask a word: a cue that lands on a word is pulled back to the word's start or moved to the nearest gap. |

### Music

- The library is `audio-library/music/` with an `index.json`: file, title, mood tags, bpm, length, licence and source URL. Only tracks with a licence recorded are used (Approved: royalty-free).
- The script names a mood (`@music warm-mysterious`). The skill picks the best-matching track and records the choice in the project so it is not picked again differently on rebuild.
- **If no track fits the mood, stop and ask the user.** Never generate music. (Proposal)
- One track per video by default. A change of track at the turn is allowed with `@music` in the script. The bed fades out with the payoff and ends with the video. (Proposal)

### SFX and ambience

- **Minimal** (Approved): one ambience bed per scene, plus about one key hit per 8–10 s, on the moments that matter (the hook, an impact, the turn, the payoff). No meme stings unless the genre is comedy/meme and the beat calls for one.
- The library is `audio-library/sfx/` with an `index.json`: file, name, tags, length, loopable or not, licence, and source (`library`, `elevenlabs`, or `builtin`). The studio's built-in synthesised sounds (`whip`, `steps`, `city-rain`, `ambience`…) count as a free tier.
- A cue name not in the library goes on the **to-generate list** shown at the approval step. After the yes, each missing effect is generated **once** with ElevenLabs sound effects, saved into the library with `source: elevenlabs` and its prompt, and reused from then on. (Approved: library first, generate once.)

## Checks before approval

**Proposal.** Claude runs these on the draft, before the continuity gate and before showing the user.

1. Every brief beat appears exactly once, in order, as `### B…`.
2. Every speaker is `NARRATOR` or a cast/brief character ID. `NARRATOR` only appears when the voice format has a narrator, and is written in Liam's first person. Dialogue-only scripts have no narrator lines.
3. No tags on narrator lines. On character lines, about one tag per sentence at most, and only tags from that character's list in `docs/cast.md`. `[whispers]` anywhere is an error.
4. **Word budget**: for each beat, the estimated speech (words ÷ wpm, plus gaps) fits the beat's planned length from the brief, ±20 %. The whole script fits the target length (story-and-direction: ±15 % of the reference).
5. Every `{written|spoken}` has both halves. Every cue anchor exists in its line. Every cue, ambience and music mood is in the library or on the to-generate list.
6. A character speaks at the hook, the turn and the payoff.
7. No line, name or catchphrase from the reference transcript (from story-and-direction).

**If the voiced video runs long** (Proposal): first trim gaps and pauses, then speed up a few lines with clip `speed` up to 1.08×. If it is still too long, show the user which lines to cut or shorten. **Never regenerate silently.** Shortening an already-voiced line is a retake and needs the user's yes.

## Approval sheet

**Approved** as one step; the layout is a **Proposal**. Shown to the user before any credit is spent:

- The full script with tags visible.
- Number of lines to voice, characters per voice, and the total character count (the credit cost), noting lines already cached.
- The SFX to generate, with their prompts.
- Estimated length against the target.
- Continuity gate result (must be clean or waived).

The user's yes, with its date, is written into `productions/<id>/approvals.json` (or the project's approval record if Codex prefers another place). Nothing is generated without it.

## For Codex

Implementation requirements. **Proposal** unless a point repeats a standing rule. Claude does not edit `studio/` and will review the result.

### 1. Script parsing → `lines.json`
- Parse `script.md` (line types above) into `productions/<id>/lines.json`: one entry per line with `id` (`B2.L1`), `beat`, `scene`, `speaker`, `voiceText` (with tags, spoken halves), `captionText` (no tags, written halves), a token map between them for `{written|spoken}`, `gapBefore`, `overlap`, and its cues.
- Keep line IDs stable across edits (match by text when lines move; only new lines get new IDs).

### 2. Voice generation and caching
- One request per line: `text_to_speech.convert_with_timestamps`, model `eleven_v4` by default. Save `voice/<lineId>.mp3` and `voice/<lineId>.alignment.json`.
- Cache key: hash of `voiceText` + voice ID + model + voice settings. **If a take with the same key exists, reuse it and make no request.** If the key changed, the line needs a retake: list it on the approval sheet. Never generate without the recorded approval, and never regenerate unless the user asked (`--regenerate <lineId>` style flag, as in the standing rules).
- Record per take: request time, character count, voice, model, settings, and any request ID, in `voice/takes.json`.
- Optional: pass the previous/next line's text as context for smoother prosody, but leave it out of the cache key.
- **Pitch shift** (Liam +4, from Cast): apply after generation as a separate processed file (`voice/<lineId>.pitched.mp3`); keep the raw take. Use a shift that keeps duration (time-preserving), so the alignment and word timings still match. Changing the pitch value is a reprocess, not a retake, and costs no credits. Confirm whether "+4" means semitones with Cast/the user.
- Never read, print or log `ELEVENLABS_API_KEY`; it is in `.env.local`.
- **Confirm from the ElevenLabs docs, not with a test call:** that `eleven_v4` honours bracket tags, and whether tags are spoken, silent, or present in the returned alignment characters.

### 3. Word timings
- Timings come **only** from the `convert_with_timestamps` character alignment. **Never Whisper.**
- Build word timings by grouping alignment characters between spaces. **Remove tag characters (`[...]`) from the alignment before grouping**, so tags never become words or shift captions.
- `{written|spoken}`: the written token takes the span from the first spoken word's start to the last spoken word's end.
- Save `voice/<lineId>.words.json` (`word`, `start`, `end`, in seconds relative to the take).

### 4. Timeline build (script → `.blockfilm` clips)
- Place lines in order: start = previous end + gap (or − overlap). Use real take lengths.
- Per line: an `audio` clip with `source` = the take, `entity` = the speaking actor (for lip sync later; none for the narrator).
- Captions: `caption` clips per the caption rules, with `text` from `captionText`.
- Cues: `audio` clips at their anchor times. Ambience: one looping `audio` clip per scene. Music: `audio` clip(s) with fades.
- **Gaps in `project.ts` today** (`Clip`):
  - Clips have no **beat or line ID**. Add `beat?` and `line?` to clips (Continuity asks for the same on shot clips).
  - Caption clips carry only `text`, and `captionStyle` is project-wide. Add a **speaker** or **colour** field so captions can be coloured per character.
  - There is one `audio` track with no role. Add a **role** (`voice` | `music` | `ambience` | `sfx`) so music can be ducked under voice and stems can be checked.
  - Fields that already map: `source`, `volume`, `fadeIn`/`fadeOut`, `offset`, `speed`, `loop`, `text`, `entity`. The timeline is 30 fps (`timecode`).
- Assets are embedded as data URLs in `project.assets`. For 30–60 takes per video, consider referencing files in the production folder instead. Codex decides.

### 5. Caption timing
- Implement the chunking and hold rules in [Caption style](#caption-style), including the overlap rule (the later line takes over).
- Render with a `Bold Mixed`-based style plus the per-speaker colour; respect the caption safe area.

### 6. Mixing
- Ducking: music drops while any `voice` clip plays (levels in [Layers and levels](#layers-and-levels)). Either add volume automation or sidechain in the audio engine. Static per-clip volume is not enough.
- Final loudness about −14 LUFS integrated, true peak ≤ −1 dBTP, for 9:16 and 16:9 alike.
- Keep SFX off words, as above.

### 7. Libraries
- Create `audio-library/music/index.json` and `audio-library/sfx/index.json` with the fields above. The studio's `builtin:` sounds are listed as entries with `source: builtin`.
- ElevenLabs SFX: generate only names on the approved to-generate list, once each; save into the library with their prompt. Same caching rule as voice. Record the cost if the API returns one.

### 8. Review hand-back
- When a build is ready, list in `COLLABORATION.md`: takes reused vs generated, total characters spent, the final length, and any line that overran its beat. Claude then reviews dialogue, timing, cues and playback.

## Open questions
- Approve the exact syntax above (line markers, cue anchors, `@music`/`@ambience`, gap values)?
- Pace for long-form 16:9 (3–10 min): keep 190 wpm, or slower (~160)?
- Caption hold and chunking numbers, and whether punctuation shows.
- Mix levels: a starting point to tune by ear on the first build.
- Where approvals live (`approvals.json` or somewhere else), shared with the continuity report.
- Pitch units: is Liam's +4 in semitones?
