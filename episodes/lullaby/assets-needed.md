# Assets needed: lullaby
Script status: the owner's script, 2026-12-10.  Staged with stand-ins: yes.

The owner OK'd this list on 2026-12-10 and then gave a reference video (`reference-study.md`). What was built is at the bottom. Nothing here cost credits: every "build" is code-built blocks.
"unseen" = the library or engine has it, but nobody has looked at it in this pipeline yet.
V-numbers are the rows of `visuals.md`.

## Characters

| # | Kind | Need | For | Call | Proposal | Owner |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | cast | Max, a boy, in pyjamas | all | have, outfit unseen | `hero` preset (liam) in `pyjamas-blue-stars-men` | — |
| 2 | cast | Dex in a green dinosaur onesie | V4 V7 V9 | substitute + build | a second boy (`noah`) in `pyjamas-striped-green-men`, plus a code-built green dino hood with spikes on his head (headwear, not hair). Differs: striped pyjamas, not a one-piece onesie | assets |
| 3 | cast | Max's mom | V3 | have, unseen | `helena` in her own clothes | — |
| 4 | creature | Lullaby: 10 ft, thin as a lamppost, long white nightgown dragging, cracked porcelain doll head tilted, long jointed fingers, rusty crank on its back | V1 V5 V6 V8 V9 | build | Not a cast member (a scaled-up character is a chunky giant, not thin). Three rigid code-built props that move together: **body** (3.8 m, thin column gown flaring to the road, thin arms hanging, four long jointed fingers per hand), **head** (porcelain cube, black block eyes, small mouth, cracks as thin dark blocks, no hair: bare porcelain) and **crank** (rusty arm and handle). A second body with one arm reaching out, swapped in for the pointing and grabbing beats. It glides (the gown hides the feet), the head turns on its own, the crank spins: needs row 21 | assets |
| 5 | cast | 42 kids freed | V9 "one by one kids popped" | substitute | Dex plus 2 extras in pyjamas (`dot`, `owen`) appear with a pop; "42" shown as a number graphic. No crowd exists | — |
| 6 | cast | Grandpa | V8 flashback | substitute | not shown: the flashback is a close shot of his music box only (keeps the cast small) | — |
| 7 | cast | families boarding windows | V2 | substitute | Mom with `claw-hammer` at a boarded window; no extra families | — |

## Sets

| # | Kind | Need | For | Call | Proposal | Owner |
| --- | --- | --- | --- | --- | --- | --- |
| 8 | set | suburban street at night, house windows, front door | V1 V2 V5 V6 | have, night unseen | `suburban` with `Blue Night` lighting per shot. The front door does not open: Max starts on the porch | — |
| 9 | set | Max's bedroom (bed, window, shelf); Dex's empty bed in the morning | V3 V4 V10 | have + substitute | `bedroom` set (has a bed, bed cameras, a window camera, night lighting). Dex's room is the same room in day light with the bed empty | — |
| 10 | set | Tick and Tune toy factory interior | V6 to V9 | build, path unverified | our first own set `toy-factory`: a dark brick hall about 22 × 8 × 28 m, open double doors, 2 conveyor belts with seated blocky teddy bears facing the door, wall shelves packed with small music boxes (rows of little coloured boxes), marionettes hanging from ceiling beams, a few glowing bulbs. All one static piece. If the own-set path fails, the same pieces go in as props inside `sound-stage` in the dark | assets |
| 11 | set | factory outside, doors creaking open | V6 | substitute | no exterior: cut to black with a `scrape` sound, then inside looking at the open doors | — |

## Props

| # | Kind | Need | For | Call | Proposal | Owner |
| --- | --- | --- | --- | --- | --- | --- |
| 12 | prop | carousel-sized music box, lid open, spinning top, tiny pyjama kids on brass pegs, tiny Dex in green in front | V7 V8 V9 | build | `music-box-giant` in two parts: a fixed base with the open lid (about 5 m wide, 1.6 m high) and a spinning top disc with brass pegs and 8 thumb-sized blocky pyjama kids (bare heads, one green with a dino hood), one peg empty. Spin needs row 21 | assets |
| 13 | prop | town-law signs with exact lettering | V2 | build + art | two sign boards on posts. The kit cannot draw text, so I make the two sign faces as plain-lettered PNGs in code (free) and put them on the boards. Fallback: the text as on-screen `card` graphics | assets |
| 14 | prop | boarded-up window | V2 | build | `window-boards`: three crossed planks, set against a house window | assets |
| 15 | prop | hammer | V2 | have | `claw-hammer` | — |
| 16 | prop | drool bubble by Max's mouth | V3 | build | tiny pale-blue glossy ball placed at his mouth | assets |
| 17 | prop | clock showing 12:00 | V5 | have, unseen | `digital-alarm-clock` + `clock-digits-1200-red` on the nightstand | — |
| 18 | prop | grandpa's wooden music box; later the small box on Max's shelf with tiny Lullaby inside | V8 V10 | build | `music-box-small`: wooden box, lid open, one brass peg, a small winding key. Tiny Lullaby is the row-4 props at thumb size | assets |
| 19 | prop | a shelf in Max's room | V10 | build | `wall-shelf`: a plain wooden plank with two brackets | assets |
| 20 | prop | sheep ("counts sheep until the sheep get bored") | beat 4 | substitute | no sheep: a pill over Dex, "sheep #4,812" | — |

## Engine, poses, light, sound

| # | Kind | Need | For | Call | Proposal | Owner |
| --- | --- | --- | --- | --- | --- | --- |
| 21 | engine | props that glide, turn, spin, grow and shrink, and ride on another prop | Lullaby walking, head turning round, crank, carousel, shrinking | missing | props only jump today. A small addition to `engine/props.js` (assets stream's file, that session is stopped): keys `to` (glide), `ry` (turn), `spin` (turns per second), `scale`, and `on` (ride another prop). About 20 lines; old episodes unaffected | assets (I would make it) |
| 22 | engine | poses that are not in the pose table: lying in bed with one arm hanging, sleepwalk (arms out, head drooped), riding Lullaby's back, sitting up | V3 V4 V5 V9 | missing | `engine/actor.js` ignores the lying, sitting and flail channels (`rx`, `sit`, `flail`), so `faint`, `sit`, `crawl` and `flail` do not work, and keys accept named poses only. Needs: apply `rx`/`sit`, and let a key give raw pose channels. That file belongs to the elbow session: I ask them, or make the two-line change with your OK. Without it Max stands by the bed instead of lying in it | actor |
| 23 | light | night street, dark bedroom, horror factory, warm flashback | all | have, unseen | per-shot `light`: `Blue Night` (street), `Night` (bedroom), `Blue Night Storm Horror` without rain or `Moonlit Memory` (factory), `Interior Warm` (flashback, morning) | look |
| 24 | effect | Lullaby's fingers snapping shut | V8 | substitute | swap between the reaching body and the normal one on the word, with a `clink` | — |
| 25 | effect | kids growing back to full size | V9 | substitute | the top disc's tiny kids vanish, the cast kids appear on the floor with a `pop` and a flash cut. No smooth growing | — |
| 26 | effect | marionettes swaying | V6 | gap | static in the set (one rigid piece). Moving ones would be separate props: later | — |
| 27 | sfx | music-box "tink" note, and a reversed one | every "tink", the reversal | build | two short synthesised notes written as wav files (free), added to the effect list in `engine/audio.js` (one line). Until then `ding` | main |
| 28 | graphic | "12:00", "42" | V5, beat 10 | have, `clock` unseen | `clock` or `title` graphic for 12:00, `number` for 42 | — |

## Found while preparing (not assets)

- The draft clock treats `it—a` and `a-knit` as one word, which breaks captions and phrase times. The script file has spaces round every dash for that reason. `writer/check.mjs` still miscounts after `mid-twirl` (its last 7 "said earlier" problems are false).
- The script check's real findings, left alone because the script is the owner's: first line ends at 5.7 s (rule: 4 s), 8 sentences over 20 words, runs 217 s (about 3.6 minutes) at the draft pace.

## Built (2026-12-10)

| Asset | Id(s) | Source |
| --- | --- | --- |
| Lullaby | `lullaby-body`, `lullaby-body-reach`, `lullaby-head`, `lullaby-crank` (ride on one invisible root prop) | `assets/src/props/lullaby.mjs` |
| Notes, sheep, dino hood | `music-notes`, `plush-sheep`, `dino-hood` (the notes, sheep and toothy hood come from the reference) | `assets/src/props/lullaby-extras.mjs` |
| Giant music box | `music-box-giant`, `music-box-giant-top`, `music-box-giant-top-empty` (navy and gold, as in the reference) | `assets/src/props/music-box-giant.mjs` |
| Small things | `sign-town-law`, `sign-sleepovers`, `window-boards`, `wall-shelf`, `drool-bubble`, `music-box-small` | `assets/src/props/*.mjs` |
| Sign faces | `assets/art/sign-town-law.png`, `sign-sleepovers.png`, `sign-tick-and-tune.png` | `assets/src/art/lullaby_signs.py` (kit Python, Pillow) |
| Factory | set `toy-factory` (inside, plus its street front with the name board) | `assets/src/sets/toy-factory.mjs` |
| Sound | `tink`, `tink2`, `tinkrev` | `tools/make_tink.py` |
| Engine | moving props (glide, turn, spin, scale, ride, pivot) in `engine/props.js`; lying, sitting, flail, raw pose channels and character scale in `engine/actor.js`; three effect names in `engine/audio.js` | |

Changed from the list above: row 5 uses `maya` and `owen` as the two extra kids; row 6 (grandpa) stays unseen; row 11 got a real factory front, so the cut to black was not needed; row 20 has a real plush sheep as well as the pill.

## State at hand-over (2026-12-10)

166 shots after the Reference style pass (median 1.2 s, 45.7 cuts/min), 216.5 s at the draft pace. Four still reviews by a cheap model: `qc-pass-1.md` to `qc-pass-4.md`.

Accepted checker flags (19 "blocked", all point shots whose aim point lies behind or inside the thing named): mom at the window (2), Max sleepwalking and at the crank (5), Lullaby's own head, gown, crank and notes (9), a teddy bear, a tiny dancer and a kid in wide factory shots (3). One unexplained: shot 61 at 77.8 s ("and there it was") reports the road surface 1.3 m from the camera.

Never confirmed by a still after the last change: mom with the hammer at the boarded window, Max on Lullaby's back at the crank, the 12:00 clock close-up, the flashback music box close-ups (all four checked by projection only). Read weakly in the stills: the sleepwalk pose from some angles, Dex's sheep in his hand, the body-swap "flail", Max's face in the dark factory chase.

Times written in seconds, which will NOT move when the final voice replaces the draft: every "tink" sound, the screech flicker, the kids popping off, the crank slowing, the wind-up, and the music box spin rate that brings the green dancer to the front at 149 s.

## Revision 2 (2026-12-11, owner's notes)

- Names: Max is Liam, Dex is Noah, in the script, captions and file roles. No other wording changed.
- Street: `suburban-autumn`. Noah's scenes and the empty-bed morning are in the cottage bedroom Codex placed upstairs in that set (`cottage_*` marks, `Cottage Bedroom · …` cameras). Liam's own room is still the `bedroom` set.
- Mom: `mia` (jessica) in `old-woman-floral`. She does not read as old: no grey-haired woman exists in the cast, and library hair does not fit the women's rig (lessons). Open: which cast member the owner meant.
- Codex's rebuilt Lullaby (sculpted head, linen gown, veil, hair), music boxes and textured factory are used through the same ids. The factory now runs on its own lighting (`Blue Night` plus its seven practical lights) instead of `Roblox Storm`.
- Scare pass: `plus` look with a cooler grade (exposure 1.6 to keep the street readable), lightning flashes with thunder on four scare cuts, the bedroom drops to `Moonlit Memory` from "I heard it" to morning with a lamp-off sound, a blackout into the factory, glitch cuts on the stare, slow creeps on Lullaby's face, camera shake on the walks, heartbeats under five beats, sunrise light for the walk home.
- Stills: `qc-pass-5.md` and `qc-pass-6.md`. Changed after the last still review and checked by numbers only: the side-on shots of Liam on Lullaby's back, the four kids walking home, the brightness, the factory under its own lights.
