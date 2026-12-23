# Script stream notes

How a one-line idea becomes (1) a script the owner approves and (2) a first staged `episodes/<id>/episode.json`.
Status and owner decisions are at the bottom. Sources are named in brackets after each rule:

- **[bible]** `~/Documents/Higgsfield/roblox-shorts/STYLE_BIBLE.md` (15 reference videos, the 9-beat fable)
- **[style]** `~/Documents/Youtube-Roblox-Skill/style-research/scripting-style.md` and `SUMMARY.md` (10 videos, measured)
- **[v1]** `~/.claude/skills/roblox-short/SKILL.md` · **[v2]** `~/.claude/skills/roblox-short-v2/` and its five genre files
- **[direction]** `~/Documents/Youtube-Roblox-Skill/docs/story-and-direction.md` · **[sound]** `.../docs/script-and-sound.md`
- **[corpus]** `~/Documents/Youtube-Roblox-Skill/reference/analysis/corpus-stats.json` (25 videos, 3,115 shots)
- **[engine]** what this repo's engine does today

## The steps

1. **Premise.** One line: `rule · hero and flaw · the turn · the ending`. If the owner gave no idea, pitch three (say the
   genre of each) and ask. Pitch only what can be staged with the sets, cast, props and graphics that exist (section 5),
   and check each rule against "Premises already used" below. [v1, v2]
2. **Settings.** Genre, target length and narrator style. Ask the owner when one is not already decided (section 7).
3. **Draft** `episodes/<id>/script.txt` from the genre's beat sheet (section 2), in the format of section 3.
3b. **Loop edit** (owner's rule, 2026-12-10): edit the draft with `writer/open-close-loops.md` and write the loop map
   `episodes/<id>/loops.md` (section 3b). Every sentence closes a question and/or opens the next one.
3c. **Arc edit** (owner's rule, 2026-12-13): edit with `writer/modern-story-arc.md` and write the energy map
   `episodes/<id>/arc.md` (section 3c). Start at 70, spike to 90 by 15 s, stack small peaks, no mid-video climax.
4. **Check** `node writer/check.mjs <id>`. Fix every PROBLEM; read every note and either fix it or say why not.
4b. **Cold read** (owner's rule, 2026-12-13): give the narration alone (tags stripped) to a Fable subagent
   (Agent tool, model `fable`) with **no context of the film**: no premise, visuals, staging, reference or notes.
   Ask it to critique the storytelling: which parts confused it, what was never explained or set up properly,
   where it did not flow, and what should be fixed (ranked rewrites). Save its answer as
   `episodes/<id>/story-critique-fable.md`. Do not change the script yourself: the fixes go to the owner in step 5.
   Run it again after any script rewrite. (First used on ep6: it found an ending that paid off things never planted.)
5. **Show the owner** the script with tags visible, the arc map (before/after), the check's one-line summary, the
   cold read's findings and proposed fixes, and anything accepted. Wait for a yes.
   Nothing after this step is final until then (gate 1).
6. **Scene table** `episodes/<id>/scenes.md` (section 4): one row per beat, in the engine's own words.
7. **Stage** `episodes/<id>/episode.json` from the scene table: one shot per row first, then the editor's
   **Reference style** button re-cuts to the measured pace. Re-run the check (it now also tests every phrase time).
   Pictures follow the arc map: the most striking frame first, a staged reveal on each peak, no flat stretch of 5 s.
8. **Hand-off** `episodes/<id>/assets-needed.md` (section 6) for whatever the script wanted and the pipeline lacks.
9. **Verify** in the editor: loads with no error, `await window.check()` lists nothing that is not written down as accepted.

## 1. Format rules that hold for every genre

| Rule | Value | From |
| --- | --- | --- |
| First words | The rule, as a flat statement: "In this town / world, [ordinary thing] does [impossible thing]." First word at 0.00 s, the whole line said by 4 s, 8 or more words in the first 3 s. Never a question. **When the episode is made from a reference that opens on its own hook, keep that hook's shape instead, and ask the owner which hook at the pitch** (owner, ep5: "dont make this video "in this world" just do the same hook"); the check's "first line is not In this town…" note is then expected. | bible, style, v2, owner ep5 |
| Stakes | A cost or consequence in sentence 2, before 10 s. | style |
| The rule is visible | It must read with the sound off: a number over a head, a pill, a banner, a prop everyone carries. Decide the visible form before writing line 2; if the engine cannot draw it, change the rule. | bible "Tip #1", v2 |
| Person | First person, past tense for the story; present tense for the rule and the last line. "I / my" by 25 s. (Drama may be warm third person.) | style, v2 drama |
| The voice never stops | No pause over 0.25 s; so no "beat of silence" is written into a script. | bible, v2 |
| Sentences | Average 7–9 words; 40–50% are 6 words or fewer; a 1–5 word fragment lands after a long line. Nothing over 20 words. | style |
| Words | Grade 4–6, concrete nouns, exact odd numbers ("11 cakes"), lists of three, "Day one… Day two…" for a montage. | style |
| Questions | 0–3 in the whole script. | style |
| Speech | Rarely quoted; short, in-line, tagged "he said". | style |
| Planted line or loophole | Something in the rule's wording, or a line an ally says early, is what the ending uses. No new power at the end. | bible, style |
| Ending | The rule flipped, a callback of an early line or prop, or a "PART N?" card for a serial. One plain last line of 8–15 words. Never a spoken moral, never a spoken subscribe call. | style, v2 |
| Every beat is seen | Each beat has an action on screen that carries it with the sound off; important lines get a visible reaction. | direction |
| Feeling curve | Each beat has one target feeling; no three beats in a row at the same level. | direction |
| Limits per short | At most 4 characters on screen, 3 sets. | direction (a proposal there; kept because every extra set is a world rebuild here) |
| Originality | Copy the format only. Every premise, name, rule and line is new. | bible rule zero, v2 |

**Length and words.** Length is a setting, not a constant: the sources run from 50 s (v2 comedy) through ~95 s (bible)
to 118–170 s (style). Words follow from it: the draft clock is `fakeWords` at the episode's `timing.wpm` (200 by
default) [engine], which with its sentence gaps gives about **3.1 words per second**: 60 s ≈ 185 words, 90 s ≈ 280,
135 s ≈ 420. Do not count by hand; the check prints the real figure and fails outside ±10% of the target.
The references speak faster (212–238 wpm [bible], ~5.3 words/s [style]); when the final voice replaces the draft
(gate 2) the episode gets shorter by that ratio, and all phrase-timed cuts follow.

**Cut pace** is not the script's job: one scene-table row per idea, then the Reference style pass cuts to ~1.2 s [corpus].
What the script owes the cut is short clauses: one picture is about 4 words, so a 16-word sentence needs 4 pictures.

## 2. Beat sheets

Positions are a share of the runtime so they scale with length. The check prints each beat's start and share.

**The modern arc overrides these sheets where they clash** (section 3c): beats 1–2 must reach 70 by 5 s and a 90
spike (the rule's worst consequence or its exception) by 15 s, however long the video; no beat is pure explanation;
the biggest moment goes at the end, not the middle; the last 20% is at least as tense as the middle.

### Default: the one-rule fable [bible §2, v1; the long form adds style §9]
| # | Beat | At | What it does |
| --- | --- | --- | --- |
| 1 | Rule | 0% | One sentence. |
| 2 | How it works | to ~8% | Why or how, with the visible signal and a number. Long form: opens with "You see,". Lands the 90 spike by 15 s (worst consequence or exception); explanation rides on it. |
| 3 | Town examples | to ~20% | 2–3 one-line examples (3–5 in long form), each a picture, each with a number or a joke. |
| 4 | Then there's me | ~22% | The hero, worst at the rule (or outside it). A nickname. A want. |
| 5 | Ally + planted line | ~30% | A friend or elder says a short line the ending needs. |
| 6 | Trigger | ~38% | An accident makes the problem. Long form: a deadline said aloud. |
| 7 | Tries fail | 45–65% | Three attempts, each a quick physical gag, each worse. |
| 8 | Low point | ~70% | Long form only (over ~100 s): alone, one quiet sentence of realisation. A breathe, not a flat: one line, then climb. |
| 9 | The flaw saves | 70–90% | The planted line returns; the hero's flaw or the rule's loophole is exactly what is needed. The town reacts. |
| 10 | Callback | last line | A punchline that flips the rule. Long form: a 25 s coda (cost or twist) before it. |

### How genre changes it [v2 genre files; direction for the one-line definitions]
| Genre | Length there | Changes to the default | Voice of the lines | Ending |
| --- | --- | --- | --- | --- |
| **comedy** | 50–65 s | Examples become a roll-call: three townsfolk, each a number and a one-line roast. An "exception" is planted at ~35%. "Me?" plus three rapid rejections replaces the failed tries; a DAY 1 / DAY 14 / DAY 30 montage. | Deadpan. Tags only `[deadpan] [sarcastic] [nervous] [laughs]`. | The twist in two short sentences, the second an escalation; hard cut. |
| **horror** (kid-safe) | 60–75 s | The rule is a visible safety marker. "You see, after ___ …" names the threat with a bland job title. Examples are calm and mundane and end on a mantra. A parent ritual and a small object "just in case". The protection breaks; the kid uses the object the non-obvious way. | Flat, factual, fast; no spooky adjectives; the kid never says they were scared. | The mantra word for word, then one still final image. |
| **drama** | 120–180 s | An "everyone except ___" villain, a mysterious habit, a loss, the world breaks, a written reveal (journal), a deliberate hard choice. | Warm; may be third person; sentences shrink to 2–3 words at emotional beats; the rule's sound word recurs. | The rule's line returns as the last line with new meaning (a loop back), never a calm restatement or a lesson. |
| **mystery** | 60–100 s | Three funny adaptations, then "the worst part is…". An exception run by a named adult; a friend lost; "but that didn't make sense"; a close-up object with text; caught; the rule turned into the escape. | Short declaratives, kid logic, exact numbers. | The villain beaten by the rule itself; a comic last line. |
| **anime serial** | 80–110 s per part | A "PART N" title card at 0–2 s and the rule as recap; threat, exchange (4–8 word lines), fight in three-beat rhythm, awakening, mercy, alliance. | Short, quiet, cool; fragments for action. | Names the next obstacle; "PART N+1?" card. |

Staging cost matters as much as taste: comedy and the plain fable need two or three standing characters and number or
pill graphics, all of which work today. Horror wants night light and a creature; drama wants rain, a journal insert and
sitting; anime wants weapons, glows and fights. Those are asset and engine work first (section 5).

## 3. Script file

`episodes/<id>/script.txt` is the draft and the approval copy; once staged, `episode.json` `"script"` holds the same
text on one line and is the source of truth (the check fails if the two differ).

```
# seconds: 60 · wpm: 200 · narrator: tagged · genre: comedy
## 1 Rule
[excited] In this town, …
## 2 How it works
…
```

- First line: the settings the check reads. `## ` lines name beats (numbered as in the beat sheet). Other `#` lines are comments.
- Emotion tags in square brackets right before the words they colour, about one per beat, from
  `excited sighs laughs nervous sarcastic shouting sad curious proud mischievously deadpan` [v1, owner's global rule].
  The engine strips `[...]` from captions and timing. With `narrator: flat` there are no tags at all [sound].
- Write every cut point so its first three words are not said earlier in the script (see the check).

## 3b. Open / close loops [loops: `writer/open-close-loops.md`, given by the owner 2026-12-10]

The beat sheet says *what* happens where; the loop edit decides *how each line is worded*. Rules, in short:
- Line 1 opens the biggest question (for a rule story, the rule itself); line 2 shows whom it hurts or what it costs.
- Every sentence answers a question the viewer has and raises the next one. A sentence that does neither is cut or
  merged; the only exception is a row marked `setup` with its reason (a plant, a three-word held breath).
- One or two questions open at any time: never zero before the last line, never three.
- A new question every 3–7 s; 10 s without one is a fault.
- Every opened question is answered in this video; at least one answer is unexpected; the last line pays off and opens
  nothing (unless it points back at line 1).
- Ways to open the next question inside an answer: partial answer, escalation, a new actor, a cost, a contradiction of
  the rule, one odd specific detail.

`episodes/<id>/loops.md` is the map, one row per sentence, numbered as `node writer/check.mjs <id> --lines` prints them:

```
| line | closes | opens | note |
| 1 | — | A: what does a rule like that do to a town? | hook loop |
| 2 | A | B: so what happens when everyone wants it? | the cost |
| 7 | — | — | setup: plants the statue |
```
Loops are letters (`A`, `B`, `P2`); `closes` lists letters, `opens` is `letter: the question`. The check does the counting.
When showing a script to the owner, give the three parts the method asks for: the script, the loop map, cuts and risks.

## 3c. Modern story arc [arc: `writer/modern-story-arc.md`, given by the owner 2026-12-13]

The beat sheet says what happens; the loop edit words each line; the arc edit decides where the energy sits. In short:
- **0–5 s, start at 70:** the rule as a lived fact, mid-scene, the hero already reacting; or open mid-action, or on
  the most striking frame of the film, or spoil the ending and make them watch how. No greeting, no town tour.
  Test: if line 1 can be deleted and nothing is lost, delete it.
- **5–15 s, spike to 90:** the rule's worst consequence, its exception, or a true contrast. Then one short breathe.
- **After that, stack small peaks** every few seconds, each case testing the rule harder (small, personal, the one
  that breaks someone). Falling action is banned; a true climax goes at the very end.
- **Flats:** 5+ s under ~60 with no new question, reveal or visual change. Fix by cutting, compressing or moving a
  later peak earlier, never with filler.
- **Ending:** the hardest consequence, a twist, or a loop back to line 1 with new meaning. Never a summary.
- **Truth:** no invented numbers or quotes for a spike; the 1.7 s dwell figure is 2016 Facebook feed data, never a
  platform rule. Keep the narrator's voice; cut and reorder rather than adding retention-speak.

`episodes/<id>/arc.md` is the energy map, one row per beat, with the timestamps the check prints:

```
| time | beat | energy before -> after | move |
| 0:00 | rule as lived fact, hero mid-reaction | 40 -> 75 | 70 |
| 0:06 | the worst consequence | 55 -> 90 | 90 |
| 0:12 | one quiet line | 50 -> 50 | breathe |
| 0:20 | town examples, merged into one case | 45 -> 70 | flat-cut |
```
When showing a script, give its three parts: the edited script with beats timestamped, the arc map, and cuts and
risks (what moved and why, any spike needing a source, anything a first-time viewer may not follow).
The check does not score energy yet; the 70 / 90 / flats / ending checks are read by a person against the map.

## 4. The check (`writer/check.mjs`)

`node writer/check.mjs <episode id>` (or a `.txt` / `episode.json` path; `--seconds --wpm --narrator` override the first line).
It times the script with the engine's own `fakeWords` and resolves phrases with the engine's own `makeW`, so its numbers
are the editor's numbers. Exit code 1 on any PROBLEM.

| Check | PROBLEM when | note when |
| --- | --- | --- |
| Length | more than ±10% off the target at the draft pace (it says how many words to cut or add) | no target given |
| Hook | first line ends after 4 s; under 8 words in the first 3 s; the first line is a question | first line is not "In this/my town/world…"; no "I / my" by 25 s |
| Cut phrases | a sentence's opening words (up to 6) were all said earlier, so a phrase cut there would land in the wrong place; staged: an `at`/`until` phrase is not in the script | an opening is repeated later (the cut lands on the first); staged: a phrase occurs more than once |
| Stageable lines | a sentence over 20 words | over 15 words (says how many pictures it needs); short-sentence share outside 35–60%; more than 3 questions; last line outside 4–15 words; no number anywhere |
| Tags | any tag when `narrator: flat` | unknown tag; `[whispers]` (banned in the earlier series); a beat with no tag or with more tags than sentences |
| Closeness | a run of 5 or more words also found in the reference notes, older skills or another episode here (stock openers alone do not count) | a name that also appears in the reference notes |
| Loops (`loops.md`) | rows ≠ sentences; a dead line not marked `setup`; line 1 opens nothing; nothing open before the last line; more than 2 open; a loop never closed or closed before it opened; over 10 s with no new question | 7–10 s with no new question; the last line opens a loop; no `loops.md` |
| Stale staging | `episode.json` script differs from `script.txt` | |

The reference text is read where it lives at run time (the read-only folders); no reference line is stored in this repo.
The closeness check only sees what those notes quote (the owner has not asked for transcripts, and none are made), so
it catches a borrowed rule line or name, not a borrowed plot. Plot originality is checked by a person against
"Premises already used".

Not mechanical, checked by reading: the rule is visible; every beat changes something; the ending uses a planted line
or the loophole; the feeling curve; nothing a kid audience should not see.

## 5. From script to episode file

### The scene table: `episodes/<id>/scenes.md`
One row per idea (a beat usually takes 1–4 rows). Every cell uses the engine's vocabulary, so a row copies straight
into the file. `—` means nothing; **bold** marks something the pipeline cannot do yet (it must also appear in `assets-needed.md`, with the stand-in used).

| Column | Holds | Becomes |
| --- | --- | --- |
| `#` | beat number . row | |
| `at` | the first 3–5 words of the line (unique, see the check) or seconds | every `at` |
| `set` | set key | `shots[].set` |
| `who / where` | role @ mark or [x,y,z], facing | `cast[].at`, or `keys` with `place` / `to` / `ry` |
| `action` | role: pose, face; walks (`to`), prop hand-overs | `keys` |
| `camera` | subject, size (wide / medium / close / saved camera name), move | `shots` |
| `graphic` | type "text" over role, until phrase | `graphics` |
| `sound` | effect name | `sounds` |
| `feel` | the beat's one feeling | (not staged; for the curve) |

Sizes as `dist` for a followed character [engine examples]: wide 7–11.5 with `off: [±0.85, -0.7, 0]`, medium 3.2–5.75
with `off: [0, -0.4, 0]`, close 1.5–2.8. Keep `yaw` within ±0.3 of the character's front or the checker reports the
back of the head.

### Casting: hair and outfit
Every role in the script states its gender and its job or situation. Pick from those, never by default:
- **The lead is always Liam** (owner, 2026-12-12): cast id `liam` with his own hair and clothes, named Liam in the script, in every episode (see `owner-preferences.md` section 10).
- **Hair by gender, and rotate it.** The library hairs (`hair-*` in `assets/props/manifest.json`) are worn with
  `{ "id": "noah", "hair": "hair-blue-short-spiky" }`. Pick from the list that matches the role's gender. No two roles
  in one episode share a hair, and a recurring character keeps the same hair in every episode. Everyone else rotates:
  don't reuse a hair from the last episode. `hairColor` recolours a hair when the list runs short.
  - Boys and men: `hair-auburn-short-messy-fringe`, `hair-blond-short-spiky`, `hair-blue-short-spiky`,
    `hair-magenta-teal-short-tousled`, `hair-navy-short-anime-tousled`, `hair-purple-striped-short-tousled`,
    `hair-white-short-anime-spikes`, `hair-white-short-spiky-fringe`, `hair-black-orange-messy-ahoge`, `hair-shag-swept`.
  - Girls and women: `hair-brown-long-braided-crown`, `hair-black-long-braided-crown`, `hair-red-long-braided-crown`,
    `hair-blond-long-layered-sides`, `hair-purple-striped-long-braid`, `hair-red-high-ponytail`,
    `hair-blond-brown-ribbon-bow`, `hair-pink-blue-wavy-long`, `hair-pink-white-wavy-ponytail`,
    `hair-pink-black-short-pigtails`, `hair-pink-black-shoulder-bangs`, `hair-pink-black-shoulder-full`.
    Close-ups only: `hair-black-blue-pigtails-fringe` (its front tails pass through the chest) and
    `hair-black-red-twin-pigtails` (its tails spread very wide).
  - White hair reads as old: use it for grandparents and seniors.
- **Outfit by what the script needs.** A role's outfit comes from its job or the scene, worn with
  `"outfit": "look-…"`. Ids and groups are in [CAST_WARDROBE_HANDOFF.md](../../CAST_WARDROBE_HANDOFF.md). Examples:
  a cop is `look-police`, a cafe worker `look-barista`, a delivery driver `look-courier` and a grandparent
  `look-senior`. Kids and people at home wear `look-streetwear`, `look-loungewear`, `look-athleisure` or
  `look-preppy`. A role the script gives no job wears its own clothes (no `outfit`). Two roles in the same job
  may wear the same look, but **two named people on screen together never look identical** (crowds in wide shots excepted): change one's colours with
  `outfitColors` (owner, ep5: both grandmas in `look-senior` had the same cardigan; one was made pink). A role with
  no job never gets a job look (ep5: Wren wore a library outfit and was put back in her own clothes).
- **Worn things named in the script are part of the outfit.** If a line or Visual note says a character wears
  something (owner, ep5: "the slipers are not in her model, just colder her shoes pink"), colour it into the outfit from the first shot (`outfitColors`), not as a prop
  stuck on, and show the new state when it comes off (the bare foot).
- **Hats.** Looks with fitted headwear (police, firefighter, construction, chef, farmer and the other caps and helmets)
  hide the actor's own hair. Add a library `hair` under a hat only after checking it on that actor in
  `/characters.html`.
- **The asset list.** List each role's hair and outfit in `assets-needed.md` (kind `cast` / `outfit`), so the check
  shows when a look is missing.

### What the engine can express today
- **Sets** (`"sets": { key: { dir, light } }`): the 27 studio sets (`GET /api/sets`). Opened and known good: `suburban`,
  `classroom`. Marks and saved cameras per set: `GET /api/sets/<dir>`; only 14 sets have marks, and `suburban` has one
  (`bus_at`), so street positions are coordinates copied from the example episodes (street runs along z; x −0.8 and 0.9
  are the two sidewalk-side standing spots at z 7–10).
- **Cast**: a preset (`{"character": "hero"}`; presets: `hero` = liam, `mia` = jessica) or a library id inline
  (`{"id": "gus"}`); 21 ids in the studio cast folder. Each role can also take a library `hair` and an `outfit`: see
  **Casting: hair and outfit** above.
- **Poses** (`engine/kit/pose.js` + bent-arm variants in `engine/actor.js`): idle talk point pointUp wave armsUp fwd lift
  cheer kick hopToe sneezeIn sneezeOut shrug cover hug pull push climb sit sad lookUp lookDown duck facepalm think stop
  scared flail bow crouch reach hold fall crawl faint faceplant tiptoe jog listen holdBreath sneak. Arms stay straight
  unless the owner asks for a bent pose.
- **Faces**: smile talk grin happy o shock sad worried angry yell pain sneeze smug determined cry neutral (flat mouth, no emotion) asleep (eyes closed, calm).
- **Movement**: `to` (walks there), `place` (appears there), `ry` (turns).
- **Camera moves** (`engine/kit/cam.js`): push pull orbitL orbitR slideL slideR craneUp craneDown rise fall zoomIn zoomOut
  shake snap snapOut crash whipIn whipOut arcL arcR dollyZoom dollyZoomOut handheld impact reveal trackL trackR creep.
  Cut effects: flash, black, dip, glitch, land (blurred zoom landing), tear (the picture breaks across the cut).
- **Graphics** (`engine/kit/overlay.js`): seen working: `number` (held over a head), `pill` (pops over a head), `banner`,
  `title`. Wired but unseen: bubble, textfx, mascot, card, clock, page, note, photo, peephole.
- **Props** (`engine/props.js`, 378 library ids at `GET /api/props`): placed in a set or held in a hand or on the head;
  keys hand over, place, hide and show. Seen working: held megaphone, placed balloons.
- **Sound**: effects boom clink plop pop whoosh thud ding squeak splash heartbeat knock lampoff chain scrape; one music loop.

### What it cannot express yet (found so far)
- No night, weather, flashback grade or particles; lighting is per set, not per shot or per time.
- A prop moves by jumping (`place`), it cannot glide, fall, float or be thrown.
- No crowd: every extra is a full cast member. No vehicles that drive.
- Sitting at a mark is untested; marks made for chairs put a standing figure in the chair.
- Characters do not speak: there is one narrator track and no per-character voice or caption colour.
- No handwritten page or object-with-text close-up that has been seen working (`page`, `note`, `photo` are unseen).
- Nothing appears above a house or an object: `number`, `pill`, `bubble` and `mascot` attach to cast members only.

## 6. The hand-off: `episodes/<id>/assets-needed.md`

Fixed format, one table, one row per missing thing, so the asset session can work down it:

```
# Assets needed: <episode id>
Script status: draft | approved <date>.  Staged with stand-ins: yes | no.

| # | Kind | Need | For (beat · line) | Stand-in used now | Priority | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | prop | a mailbox, kid chest height, red | 9 · "our mayor is" | street-tree | must | assets | open |
```

- **Kind**: `set` · `mark` · `camera` (saved set camera) · `cast` · `outfit` · `prop` · `pose` · `face` · `graphic` · `sfx` · `music` · `light` · `effect` · `engine` (a capability, not a file).
- **Need**: what it is, size, colour, and the one thing it must do on screen.
- **For**: beat number and the first words of the line, so the asset can be checked in the editor at that phrase.
- **Stand-in**: what the staged file uses today (`—` if the beat is simply not shown).
- **Priority**: `must` (the beat does not read without it) · `better` (reads, looks wrong) · `nice`.
- **Owner**: `assets` (asset session) · `look` (lighting session) · `actor` (elbow/actor session) · `main` (engine, editor).
- **Status**: `open` → `ready: <id or path>` (set by whoever makes it) → `used` (set by the script stream after re-staging).

## 6b. Rules promoted from lessons (seen in two episodes: lullaby, echoes)
- **Budget words from the narrator, not the reference.** Put `wpm: 165` in the script's first line (the flat house narrator) and set `seconds` to the length at 1.0x speed; a 3-minute Short at 1.1x is about 500 to 530 words. References speak about 190 wpm, so keep their beats and thin their lists.
- **Originality before staging.** When a script follows a reference, list the reference's names and coined details in `reference.md` under "Do not reuse", rename every one, and run a 5-word-run comparison against the reference's captions before showing the script.
- **Cast from the cast sheet** (`reference-catalog/cast/cast-sheet.md`), never from ids.
- **Stage with a generator script** (`episodes/<id>/stage.mjs`, copy the one in `episodes/echoes/`): hand staging first, reviews and fixes in the script, the Reference style pass last, `--keep-shots` after it.
- **Frame wide by default.** The frame is 0.41 × distance wide at the 40° lens. One person: 3.4 m or more. Two people: fov 54 to 58 at 6 m or more, both and the key prop in frame. A figure over 3 m: 8 m. Close-ups under 3 m only for a hand or an object.
- **Numbers before pictures.** Run the head-projection audit and the checker and fix what they show before the first still review; then contact sheets (8 to 10 shots a screenshot) to a Haiku reviewer that says where things are.

## 7. Decisions and log

Premises already used (never pitch these again): friends make you taller; the faster you walk; nobody waves first;
a number over every head (rating, luck, money); bottles of time; a wish statue; luck as money; every sound costs a coin;
shadows work at night; your heart is an animal; a robot that needs jobs; bottles that erase sadness; a sheriff's star
that gives orders; a soulmate alarm; kindness pays cash; chalk circles; 47 ghosts.

- 2026-12-13 · **Owner: every script gets a Fable cold read** with no context of the film (step 4b): what confused
  it, what was not explained, where it did not flow, what to fix. Saved as `story-critique-fable.md`, shown at step 5.
- 2026-12-13 · **Owner: scripts and story timing follow the modern story arc** (`writer/modern-story-arc.md`).
  Added as step 3c, section 3c and the `arc.md` map; the beat sheets now land a 90 spike by 15 s, keep the long-form
  low point to a one-line breathe, and the drama ending loops back instead of restating the rule.
- 2026-12-10 · **Owner: scripts are edited with the open/close loops method** (`writer/open-close-loops.md`). Added as
  step 3b, the `loops.md` map and its checks. Whether a predicted answer is "unexpected" and a payoff "worth the wait"
  stay a reader's call.
- 2026-12-10 · The owner dismissed the three-way question (premise, length, narrator) and gave the loops method instead,
  so the first draft uses the stream's recommendations and they are still open: premise "megaphone mayor" (comedy),
  60 s, narrator with emotion tags. The other two pitches: "the empty desk" (kid-safe horror, classroom; needs sitting
  and a moving desk) and "one balloon each" (drama; needs a balloon that floats away).

- 2026-12-10 · method, check and formats written. The check was run on the three example episodes (no problems; notes
  only, as expected for test scripts) and on a deliberately bad script (caught length, late hook, repeated cut phrase,
  27-word sentence, a copied rule line, a reference name).
