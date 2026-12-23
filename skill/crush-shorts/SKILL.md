---
name: crush-shorts
description: Sound effects, hook effects, camera and body motion for Roblox "crush" shorts (girlfriend, boyfriend, first date, fake dating, classroom romance comedy). Holds a frame-by-frame recipe for the first three seconds, ElevenLabs prompts for every sound with length, level and placement, a motion table and a scene-by-scene breakdown of nine reference videos. Use when writing, staging, adding sound to or checking a crush or romance-comedy Roblox short, or when a hook feels flat.
---

# Crush shorts: hooks, sound and motion

This sits on top of the main method in `skill/SKILL.md` (its gates and the owner's design rules still apply) and covers
only what is special about crush videos.

- `breakdowns.md` (same folder): the nine reference videos, scene by scene, with camera and sound on each beat.
- The references are other creators' videos. Copy the timing and the grammar, never a story, line, name or sound file.

**How these numbers were made.** Measured on 2026-12-22 from nine TikTok videos the owner supplied: every frame for
motion, and the sound with the voice removed. Claude cannot hear. Times and levels are measured; what a sound *is*
comes from its shape, a sound labeller and the picture, so names marked (?) are a best guess. The ElevenLabs prompts are
written to match those shapes and **have not been generated or listened to yet**: the owner's ear decides.

## 0. The 1.4x rule: read this first
The final film is rendered at 1.4x (`tools/render.mjs --speed 1.4`), and the sound is sped up with it (same pitch).
Every time in this file is given for the **finished film**. On the episode timeline multiply it:

| In the finished film | 0.03 s | 0.1 s | 0.23 s | 0.35 s | 0.5 s | 1 s | 2 s | 3 s |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **On the episode timeline (×1.4)** | 0.05 | 0.14 | 0.32 | 0.49 | 0.7 | 1.4 | 2.8 | 4.2 |

If the render speed changes, use that number instead. Zoom amounts per shot (section 4) do not change.

## 1. The hook: the first three seconds
All nine videos do the first row. Seven of nine come from one creator, so treat the exact sounds as that channel's style and
the *shape* as the format.

| Finished film | Picture | Sound |
| --- | --- | --- |
| **0.00** | Already mid-move: heavy blur, camera flying in. Never a still, a fade or a title. First word and first caption are on frame 0 (the eerie video has no captions) | `hookhit` starts on frame 0, loudest at 0.07–0.10 s, gone by 0.4 s. The loudest thing in the hook: 4 to 10 dB over the voice in eight videos, level with it in the fake-dating one. Music bed starts here too |
| **0.00–0.23** | The snap: the picture grows from about half size to full in 7 frames and stops dead (curve below) | the tail of `hookhit` |
| **0.23–0.7** | Sharp and readable at once: the strangest picture of the whole story, one or two faces, eyes large | voice only |
| **0.7–2.0** | **One change inside the same shot**: someone leans out from behind the lead, the camera pulls back to show the crowd, a puff of smoke turns a daydream into a person, a flash swaps the girl | the sound of that change (`poof`, `flashchime`, `swish`, `scream`) |
| **last 0.4–1.0 before the glitch** | hold, or a slow push | `riser`, which **stops dead on the cut** |
| **1.4–2.8** | Glitch transition, 0.3–0.4 s: the picture tears into blocks and slices, colours split | `glitch`, about 0.25 s |
| **right after** | A calm, plain shot. The voice rewinds to how it all started | bed only: the drop in energy is the point |
| **2 to 12 s** | First big joke or shock | the first `drop` |

**Snap curve**, frame by frame at 30 fps. Six videos use it; these are the middle values of the four where it could be
measured cleanly (frame 0 in one only; frame 4 is too blurred in all, so it is filled in). Vertical is a share of the frame height, + is lower:

| Frame | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Size | 0.53 | 0.57 | 0.69 | 0.79 | (0.85) | 0.90 | 0.94 | **1.00** |
| Tilt | 7° | 3° | 2° | 1° | (1°) | 1° | 1° | 0 |
| Vertical | −2% | −1% | +4% | +7% | (+1%) | −4% | −4% | 0 |

As a formula, within 0.05: `size = 0.53 + 0.47 × (1 − (1 − t/0.25)^1.5)`. It does not overshoot in size; the life comes
from the dip and bounce (down 7%, up 4%, rest) and the tilt. Blur points outward from the centre and fades out by frame 7.
Two other openers work: a **whip-pan** that lands by frame 3–9 with a small sideways drift (classroom and fake-dating
videos), and a **vertical whip** that lands by frame 6 into a slow push (the eerie video).

**Hook line.** First sentence is 6–16 words and is over by 1.7–4.8 s (most by 3 s); 7–17 words are spoken in the first
three seconds. It names the person and the impossible thing ("my X did / is Y"), and the picture already shows Y. The project's script checker
will add a note that the line does not start with "In this town": ignore that note for crush videos.

**Hook test.** Cover the caption and mute the sound: is something wrong, dangerous or embarrassing on screen by 0.25 s?
Then listen without the picture: hit, voice, rise, tear, quiet? If either fails, fix the hook before anything else.

## 2. The sound kit (ElevenLabs)
The owner makes these sounds with ElevenLabs. **Generate each one once, pick the best take, then reuse the same file in
every episode.** The references do this: the same opening hit was found in all seven videos from one channel, and the same
`drop` in seven of nine. The repeat becomes the channel's signature.

**Request:** `POST https://api.elevenlabs.io/v1/sound-generation`, header `xi-api-key` (`ELEVENLABS_API_KEY` in
`.env.local`, as in `tools/voice.py`), body `{ "text", "duration_seconds", "prompt_influence", "model_id" }`.
From ElevenLabs' docs (read through search on 2026-12-22, not tested): length 0.5–30 s; influence 0–1, default 0.3, higher
follows the prompt more closely with less variety; `eleven_text_to_sound_v3` is the newer model and v2 is due to be removed on 1 March
2027; about 40 credits per second when a length is given; 48 kHz WAV is available for sounds that do not loop; keep a prompt under 450
characters. Check the current docs if a call fails.

**Lengths below are what to generate, already multiplied by 1.4.** "Over voice" is the level to aim for against the
voice; `db` is explained under the table.

### Hook sounds
| Name | Prompt | Length | Influence | Over voice | `db` | Where |
| --- | --- | --- | --- | --- | --- | --- |
| `hookhit` | Very short cinematic transition hit: a fast air whoosh that slams straight into a deep, tight sub-bass thump. Punchy, dry, instant start, quick decay, no reverb tail, no music, no voice | 0.8 | 0.7 | +5 | −7 | frame 0 |
| `riser` | Short bright rising tension sound: a stack of high glassy synth tones climbing quickly in pitch and volume, thin and shimmering, no bass, no drums, ends abruptly at its loudest point | 1.0 | 0.6 | −9 | −21 | its **end** on the glitch cut |
| `glitch` | Digital glitch burst: harsh TV static, corrupted data stutter and a quick tape-tear, very short, dry, no music, no voice | 0.5 | 0.7 | −3 | −15 | first frame of the glitch |
| `flashchime` | Bright magical flash: a quick sparkling high chime with a soft airy burst, glittery, fairy-tale wish coming true, fades fast | 1.0 | 0.5 | +1 | −11 | white flash that swaps a person |
| `poof` | Cartoon magic smoke puff: a soft, airy poof with a tiny sparkle at the end, someone appearing out of a cloud | 0.7 | 0.6 | −8 | −20 | first frame of the cloud |
| `scream` | Large crowd of excited teenage girls screaming and running closer in a street, chaotic, comedic, rising | 1.5 | 0.4 | −4 | −16 | chase or crowd reveal |

### Joke and shock sounds
| Name | Prompt | Length | Influence | Over voice | `db` | Where |
| --- | --- | --- | --- | --- | --- | --- |
| `drop` | Single huge comedic sub-bass boom: one deep low impact with a long smooth rumbling tail, dramatic meme-style punchline hit, dry start, no melody, no drums after it | 2.0 | 0.7 | +3 | −9 | the frame a face changes to shock |
| `bassslide` | One deep 808 bass note that slides down in pitch, smooth, cocky and heavy, like a hip-hop flex, no drums, no melody | 1.5 | 0.6 | +5 | −7 | smug or "I'm winning" pose |
| `ding` (have it) | — | — | — | −6 | −18 | big grin, good idea, lucky break |
| `listpop` | Tiny cute cartoon pop with a playful rubbery squeak, one single short sound, bright and clean | 0.5 | 0.6 | −7 | −19 | each thing in a spoken list as it appears |
| `eyeclick` | Two quick crisp mechanical clicks in a row, small and dry, like a light switch flicked twice | 0.5 | 0.7 | −4 | −16 | a character stops and locks eyes, just before a `drop` |
| `swish` | Quick light hand swish through the air with a bit of paper rustle, close, dry, short | 0.5 | 0.5 | −8 | −20 | an object handed over or snatched |

### Story sounds
| Name | Prompt | Length | Influence | Over voice | `db` | Where |
| --- | --- | --- | --- | --- | --- | --- |
| `propin` | Soft fast whoosh with a low padded thump at the end, an object sliding in and stopping, short, dry | 0.6 | 0.6 | −5 | −17 | phone, paper or bag sliding into frame |
| `dooropen` | Wooden house door handle clicks and the door swings open quickly, close, dry, no footsteps | 0.7 | 0.6 | −6 | −18 | the frame a door starts to open, best before a crowd reveal |
| `doorbang` | Several angry fists pounding hard on a heavy door, heard from inside the room, fast and frantic | 1.6 | 0.5 | +1 | −11 | someone breaking in |
| `elevatording` | Clean two-tone elevator arrival bell, bright, single ding-dong, indoor | 1.2 | 0.6 | +3 | −9 | elevator arrives |
| `elevatordoor` | Metal elevator doors sliding open smoothly with a soft mechanical hum and a small stop | 1.2 | 0.5 | −10 | −22 | right after the ding |
| `smash` | Big window smashing: a sharp glass crash followed by shards falling and scattering, cartoon-sized, bright | 2.0 | 0.6 | −8 | −20 | someone thrown through a window |
| `slam` | One hard hand slam on a big plastic arcade button: loud smack with a chunky click and a short low thump | 0.6 | 0.7 | +7 | −5 | the hand touching the button |
| `whiteout` | Airy whoosh swelling into bright white noise that fades to silence, like the whole world turning white | 1.5 | 0.5 | −3 | −15 | picture blooms to white |

Already in `public/audio/sfx`, use as they are: `knock`, `heartbeat`, `ding`, `pop`, `steps`, `creak`, `rustle`.
The references leave hearts, sweat drops, "?" marks, chat bubbles and tears silent, but the owner's rule is that every effect on screen
has a sound: use `pop` or `listpop` at −10 over the voice (`db` −22) so they stay under the jokes.

**Prepare each clip once:** cut the silence off its start (a late start ruins the hook), fade the last 0.02 s, make it 48 kHz mono, and set
its loudest 0.1 s to −12 dB with the peak no higher than −1 dB. Save it as `public/audio/sfx/<name>.wav`, then add the
name to the `SFX` list in `engine/audio.js` (an episode with an unknown name will not load; a listed name with no file breaks the preview).

**`db`:** with clips prepared that way and our voice as recorded (its typical level measured −28 dB in `echoes` and
`lullaby`), `db = over voice − 12`. If a voice is louder or quieter than −28, move every `db` by the same difference.
The older clips are not at −12 (`boom` and `ding` are 6 dB louder), so give `ding` −24, not −18.

**Cost:** one take of every new sound is about 20 seconds, roughly 800 credits; three takes of each about 2,400. Make `hookhit`
and `drop` first, three or four takes each, and let the owner choose: those two carry the format.

## 3. Placing sound through the story
- **Few sounds, each with a job.** The seven videos with a quiet bed have one clear hit every 2.5–9 s. Most lines have
  none. If everything booms, nothing does.
- **The `drop`:** start it on the frame the face changes or the cut lands, on or just after the punch word. **Do not stop the
  voice for it:** in 22 of 24 uses the next word begins within a third of a second, over the tail.
- **How often:** 1–3 per video in the story-comedy style, 0 to +5 dB over the voice. The classroom video uses it as a
  running gag, about 15 times in 129 s and 14 dB over the voice: only do that when the story repeats one slip-up.
- **Stack only big moments:** face swap + punch-in + `drop` on one frame. Everything else gets one sound at most.
- **Lists get a rhythm:** one pose or prop and one `listpop` per item, 0.4–0.8 s apart.
- **Doors:** `knock`, a beat of the lead's face, `dooropen`, then the crowd.
- **Music:** one track from frame 0 to the end, muffled so that little is left above 2.5 kHz, about 16 dB under the
  voice (10–12 dB under also appears). For `background_loop` that is `"under": 18`. Heartfelt scenes keep the same bed and lose the effects.
- **The loop:** two videos put the `riser` in the last half second, so the replay's `hookhit` feels like its landing. Do this
  whenever the last line leads back to the first.

## 4. Motion
### Camera
Of 325 measured shots 77% push in, 11% hold still, 8% pull out, 4% pan. A shot lasts 1–2.4 s (22–54 cuts a minute). Use the growth
over the whole shot, which the 1.4x speed does not change:

| Shot | Growth of the subject | `push` with `K` |
| --- | --- | --- |
| Calm talking, wide, establishing | 5–10% | 1–2 |
| Normal talking close-up | 15–25% | 3–5 |
| Reaction, suspicion, flirting | 35–50% | 7–9.5 |
| Punchline to camera (0.5–1 s) | 60–100% | 11–16 |

- Half of the pushes run at steady speed and a third start fast and slow down. Ours ease in and out, which reads softer: for
  a punch use `snap` or `crash`.
- **Punch-in inside a shot:** the face doubles in size in 4–5 frames (0.15 s), then creeps. `drop` on the same frame.
- **Pull out** only to reveal: a crowd, who else is in the bed, a room full of screens.
- **Same person, closer:** cutting from medium to close on one face is a joke in itself.
- Close-ups keep both eyes in the upper half, with the captions clear of the mouth.

### Bodies and faces
Roblox bodies move in snaps: a fast change, a hard stop, then almost nothing until the next one.

| Action | Timing in the finished film | Goes with |
| --- | --- | --- |
| Smile to shock | the face changes in **one frame**; head turn and small recoil 0.07 s; hand up beside the head by 0.13 s; still by 0.2 s, then hold | `drop` on the face frame |
| Cheer | arms up in 0.15–0.2 s, held 0.4 s, down in 0.2 s | rising word in the voice |
| Jump onto a bed | in from off screen in 0.15–0.2 s, dips on landing, settled by 0.4 s; the other person bounces 2–4 frames later | `thud` on landing |
| Hand slam | raised on the first frame of the shot, down in 0.13 s, stays down; red glow spreads from the next frame | `slam` on contact |
| Walk in and stop | crosses to the centre in 0.4 s and stops dead, facing camera | `eyeclick`, then `drop` |
| Smoke puff swap | sparkles 2 frames before, cloud full in 0.1–0.15 s, clears in 0.2 s; new person already posed inside it; lead's face changes as it clears | `poof` |
| Thrown out of a window | push on her sweet face 0.3 s, wide 0.3 s, victim gone in 0.2 s, body-shaped hole with speed lines, back to the same sweet face | `smash` |
| Big word on screen | slides in 1.3x too big and see-through, at rest in 0.07–0.1 s | the word itself |
| Caption change | smears in over 0.1 s, then sharp | none |
| White-out | bloom grows for 0.4 s, full white 0.8 s, fades up on the new place | `slam`, then `whiteout` |
| Nearly kissing | heads close slowly over 2–8 s in smaller and smaller shots; nothing else moves | bed only, then `riser`, cut, `drop` |

**Weight rule:** everything that hits something needs the thing to answer: the bed dips, the button glows, the door shakes,
the friend turns. Let the answer come 1–4 frames after the hit, so the eye reads cause, then effect.

**Comic marks** pop in beside the head in 2–4 frames and stay for the line: hearts (float up), sweat drop, "?", "…",
anger mark, tear, red cheeks or a fully red face, glowing red eyes for the jealous girlfriend.

### Captions
White, bold, dark outline. Two-line phrases about 65% down with ONE word in capitals, or one word at a time about 73% down.
The word on screen matches the voice exactly. `look.captions: "comedy"` is the closest preset; it capitalises every word.

## 5. Shape of the story
| Part | Finished film | What it does |
| --- | --- | --- |
| Teaser | 0–2.5 s | the wildest image, out of order |
| Rewind | 2.5–6 s | how it started, one plain fact |
| Rule or deal | 6–15 s | what the lead wants, what goes wrong |
| Three examples | middle | a list that gets worse, one picture each |
| "But then" | about 60% | quiet shot, effects stop |
| Reveal | 75–90% | the crowd, the dog in the bed, the reflection, the rival who never existed |
| Last line | final 1–3 s | a reversal of the hook, or the same opening line with one thing swapped |

Length 33–80 s (one ran 129 s); 165–215 words a minute with quiet beats, or 275–330 with none.
Keep it sweet: crushes, embarrassment and jealousy played for laughs, everyone dressed for school or a date.

## 6. In our engine
```jsonc
// hook, episode timeline (already ×1.4); swap the phrases for the script's own
"shots":  [{ "at": 0,    "on": "girl", "dist": 4, "fov": 40, "move": "push", "K": 2, "cut": "land" },
           { "at": 2.94, "on": "lead", "dist": 6, "move": "push", "K": 2, "cut": "tear" }],
"sounds": [{ "at": 0,    "sfx": "hookhit", "db": -7 },
           { "at": 1.70, "sfx": "riser",   "db": -21 },
           { "at": 2.70, "sfx": "glitch",  "db": -15 }],
"sound":  { "under": 18 }
```
The `riser` starts at the tear's start (cut minus 0.24) minus its own length. `exposure`, `lights: flash` and `cut: flash` make the white hits.

**The two crush cuts** (`engine/cutfx.js`, built 2026-12-22 from the measured frames). Both bend the finished picture and leave
the captions sharp; the camera move carries on underneath, so pair them with `push`, not with `snap` or `crash`.
- `"cut": "land"`: the hook snap. Starts at 0.53 size, tilted and blurred, and stops dead on the shot. 0.35 s on the episode
  timeline (0.25 s finished). Works on any shot, not only the first. Rule graphics over heads fly in with the picture.
- `"cut": "tear"`: the glitch. Seven held states of mirrored slabs, torn rows and split colours, 0.56 s on the timeline (0.4 s
  finished). It **starts 0.24 s before the cut** and ends 0.32 s after it, as in the references: put the `glitch` sound at the cut
  minus 0.24 and end the `riser` there too.
- Change them with `cutDur` (seconds) and, for `tear`, `cutLead` (seconds before the cut). In the editor, pick the cut under "Cut effect"; `cutDur` and `cutLead` are typed in the episode file.
- The old `"cut": "glitch"` (coloured bars) is unchanged, because `lullaby` uses it.

**What the engine cannot do yet** (checked 2026-12-22; say so instead of faking it):
1. Comic marks (hearts, sweat drops, "?", tears), smoke puffs, chat bubbles that stack up, an incoming-call screen.
2. Red cheeks, a red face and glowing red eyes are not in the face list.
3. Captions with one capital word that smear in.

## 7. Check before showing the owner
1. Frame 0 is blurred and moving, and the first word is already being said?
2. By 0.25 s (finished film) is the strangest image of the story sharp and readable?
3. Does one thing change inside the first shot, with its own sound?
4. Does the `riser` stop exactly where the glitch starts, and is the next shot calm?
5. Is every time multiplied by 1.4 on the episode timeline?
6. Does each `drop` start on a face-change frame, with the voice carrying on over it?
7. Does every hit have something reacting 1–4 frames later?
8. Do most shots push in, and does every pull-out reveal something?
9. Is there one clear sound every few seconds, not every line?
10. Does the last second lead back into the first?
