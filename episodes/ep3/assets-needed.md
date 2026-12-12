# Assets needed: ep3 (provisional id)
Script status: approved 2026-12-11.  Staged with stand-ins: yes (owner OK to build 2026-12-11; every build below is a lightweight first draft, made in code, free).
Decisions come from `node tools/asset_check.mjs` over both libraries (435 props, 30 sets) and the cast sheet. Every "have" is by name only: no set, prop (the 1.97 m "guardian" dog, the desk drawer) or outfit has been looked at yet. A Haiku look at each is the first step after the OK.
Where builds land: outside this folder, in the shared library (`assets/src/props/`, `assets/props/manifest.json`, `assets/src/art/`), and for sounds a `tools/make_sfx_*.py` script plus names in `engine/audio.js`. The OK should cover that, or the `assets` and `main` rows go to those sessions. Every "build" is a lightweight first draft made in code, free; nothing paid.

## Sets (all have)
| # | Kind | Need | For (beat · line) | Stand-in used now | Priority | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | set | street, porch and driveway, corner market with a counter | 1, 2, 3, 6, 7, 8, 9, 10, 11 | have: `suburban-autumn` (cameras: Corner market exterior, Corner market counter, Driveway and porch, morning walk) | must | — | used |
| 2 | set | Nana's room: table, her chair, her desk | 4, 5, 7, 8, 9, 10, 11 | have: `home-dining` (2 cameras, no marks; marks to be added at staging). Its light is `Sunset`, which suits a warm room | must | — | used |
| 3 | set | classroom, one teacher desk | 2 · "my teacher signed", 6 · "my teacher gave" | have: `classroom` | better | — | used |

## Props
| # | Kind | Need | For (beat · line) | Stand-in used now | Priority | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 4 | prop | get well card, 0.5 m (oversized to read), four states: folded shut and blank; open front with a teddy bear wearing a bandage; inside with "For Nana" in handwriting; inside signed in crayon | 1, 4, 5, 8, 10, 11 | build: `card-folded`, `card-front`, `card-inside`, `card-crayon`. Art drawn in code with Pillow (teddy from simple shapes, two handwritten words) | must | assets | draft, built and staged |
| 5 | prop | piles of folded cards: 3, 12 and a drawer-full | 4 · "her friends had", 5 · "her desk drawer", 11 | build: `card-pile-small`, `card-pile`, `card-drawer-fill` (sits in the open drawer of item 9) | must | assets | draft, built and staged |
| 6 | prop | rubber stamp, 0.35 m, wooden handle, and its red ink mark as a flat decal | 4 · "she owned a", 8 · "thunk" | build: `name-stamp`, `stamp-mark`. Not `stamp-age-6` (a 1.25 m carnival stamp prop with a number on it) | must | assets | draft, built and staged |
| 7 | prop | pen, 0.3 m, held in the right hand | 1, 4, 6, 8, 11 | build: `pen-blue` | must | assets | draft, built and staged |
| 8 | prop | crayon, single, 0.25 m, held | 10 · "theo waved at" | substitute: `crayon-box` (a box with loose crayons, on the table); build `crayon-red` for the hand | must | assets | draft, built and staged |
| 9 | prop | desk with a drawer that opens | 5 · "her desk drawer", 8 · "nana smiled and" | have: `wooden-desk` ("working drawer"; how the drawer is keyed is not checked yet) | must | — | used |
| 10 | prop | Nana's armchair, worn and floral | 7 · "the porch became", 8, 9, 10 | substitute: `armchair-swivel` (black leather wingback: wrong mood). Build `nana-armchair` if the owner wants it | better | assets | draft, built and staged |
| 11 | prop | delivery slip, front and a back with the same teddy; a parcel | 6 · "then a delivery" | build: `slip-front`, `slip-back` (reuses the card art); have: `present-gold-wide` as the parcel | must | assets | draft, built and staged |
| 12 | prop | oven mitts, a pair, worn on the hands | 6 · "after that i" | build: `oven-mitt` (held in each hand, covers the hand block) | must | assets | draft, built and staged |
| 13 | prop | reading glasses on the boy | 3 · "i was twelve", 9 | have: `glasses-black-round` (worn on the head) | better | — | used |
| 14 | prop | walking cane for Nana | 7 · "without her sunday" | build: `cane-wood` | better | assets | draft, built and staged |
| 15 | prop | dog, knee height, lively | 2 · "a boy in my" | substitute: `golden-dog-guardian` scaled from 1.97 m to about 0.8 m. It is a rigid statue-like dog: it can bounce and turn, not run | better | — | used |
| 16 | prop | crutch and a leg cast for the teacher | 2 · "my teacher signed" | build: `crutch`, `leg-cast` (a white sleeve that rides on the lower leg; whether a prop can ride a leg is not checked, fallback is the crutch alone) | better | assets | draft, built and staged |
| 17 | prop | fireworks box under the counter, beside a few cards | 2 · "shops hide the" | build: `fireworks-box` (the cards are item 5) | better | assets | draft, built and staged |
| 18 | prop | test paper with a big zero | 6 · "my teacher gave" | substitute: `test-paper-100` says 100; build `test-paper-zero` (art in code) | better | assets | draft, built and staged |
| 19 | prop | taxi parked at the kerb | 10 · "on monday a" | build: `taxi-yellow` (one rigid piece, parked; it does not drive in or out). Not `sports-car-red` | must | assets | draft, built and staged |
| 20 | prop | small suitcase | 10 · "on monday a" | build: `suitcase-small` | must | assets | draft, built and staged |

## Cast (from `reference-catalog/cast/cast-sheet.md`; none looked at on the character page yet)
| # | Role | Gender, age | Base | Hair | Outfit | Note |
| --- | --- | --- | --- | --- | --- | --- |
| 21 | me (narrator) | boy, 12 | `liam` at scale 0.85 | `hair-blond-short-spiky` (owner rule: black or blonde on a lead, not the shag; echoes used the navy tousled one) | `look-preppy` | not orange-haired, on purpose (the reference's boy is) |
| 22 | nana | woman, 104 | `priya` | **gap, must**: a grey or white bun, mounted as a head prop (library hair does not fit the women's rig; the two white hairs we have are boys' short styles; hair models come from the owner, not from code) | `look-senior` | The cast has no older woman, and she is called 104 in the words and by the number over her head, so the picture has to agree. Default: the owner supplies one grey-bun hair GLB; until then the draft is staged with `priya`'s dark bun, a cane and glasses. Alternative: a grandfather on `dot` (the one grey older figure) and "Nana" reworded in the script |
| 23 | theo | boy, 6 | `noah` at scale 0.7 | his own | `look-streetwear` | a scaled teen, not a child build (same as the boy in echoes) |
| 24 | teacher | woman, adult | `maya` (was `avery`, who reads as a man in a still) | her own | her own cardigan | one line twice |
| 25 | kid (classmate) | boy, 12 | `brock` at scale 0.85 | his own | his own | two lines |
| 26 | courier | man, adult | `ellis` | his own | his own clothes (no courier outfit applied: he is also the healed passer-by in beat 1) | two lines |

## Effects, graphics, sound, engine
| # | Kind | Need | For | Stand-in used now | Priority | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 27 | effect | the transfer made visible: something leaves the card and settles on the signer's joint | 1, 6 · "my left knee" | build: `ache-glow` (nested see-through shells, dull amber, 0.4 m, pulsed with scale keys) with a light burst (`cut: flash`) and a small shake, per the owner's effect rules. Needs the owner's eye | must | assets | draft, built and staged |
| 28 | graphic | Nana's age over her head, 104 then 109 | 3, 5, 7, 9, 11 | have: `number` over a cast member (seen working) | must | — | used |
| 29 | graphic | "6 WEEKS", "611", "×11" | 2, 5, 6 | have: `pill` over a cast member | nice | — | used |
| 30 | sfx | pen scratch, stamp thunk, joint click, paper peel, car door | 1, 3, 4, 5, 6, 8, 10, 11 | build in code (`tools/make_sfx_*.py` pattern), free. Stand-ins until then: `scrape`, `thud`, `clink`, `squeak`, `thud` | must (owner rule: real sounds) | main | draft, built and staged |
| 31 | engine | sitting in a chair and at a table | 4, 7, 8, 9, 10, 11 | `sit` is applied since Lullaby but untested at a chair; fallback is standing at the table | must | main | staged, not yet confirmed by a still |
| 32 | engine | an old, bent walk | 7 · "without her sunday" | raw pose channels (`lean`, `stiff`) and a slow `to`; untested | better | main | staged, not yet confirmed by a still |
| 33 | light | cold last beat | 11 | have: per-shot `tone: cold` | nice | — | used |

## Counts
Have: 3 sets, 4 props, all cast bases, 2 graphics, the cold tone. Substitute: 5 (dog, armchair, crayon box, test paper, Nana). Build: about 19 small props in 12 groups, 1 effect, 5 sounds. From the owner: one grey-bun hair model.

## Built 2026-12-11 (sources)
- Props: `assets/src/props/ep3-props.mjs` (24 ids: `card-folded`, `card-front`, `card-inside`, `card-crayon`, `card-stamped`, `slip-front`, `slip-signed`, `slip-back`, `card-pile-small`, `card-pile`, `card-drawer-fill`, `name-stamp`, `pen-blue`, `crayon-red`, `nana-armchair`, `oven-mitt`, `cane-wood`, `crutch`, `leg-cast`, `fireworks-box`, `test-paper-zero`, `suitcase-small`, `taxi-yellow`, `ache-glow`).
- Art: `assets/src/art/ep3_cards.py` (card front with the teddy, two insides, the stamped card, slip front, signed and back, the zero test paper).
- Sounds: `tools/make_sfx_ep3.py` (`penscratch`, `stamp`, `jointclick`, `paperpeel`, `cardoor`), named in `engine/audio.js`.
- Staging: `episodes/ep3/stage.mjs` writes `episode.json` (re-runnable).
- Changed from the plan: the desk drawer cannot slide (the `drawer` node only turns), so the row of cards stands on the desk top; the stamp mark is a card state (`card-stamped`), not a decal; `card-rack` dropped.

## Review state (2026-12-11)
Two Haiku still passes (`qc-pass-1.md`: 21 ok, 30 weak, 12 bad of 63; `qc-pass-2.md` on the 52 changed frames: 6 ok, 36 weak, 10 bad, many of them object inserts marked down for having no person). Fixed after pass 2 and NOT looked at again: the teacher shot (moved to the sidewalk: the classroom is too full of desks for a full-length shot, so the classroom now serves only the zeros), the market shot, the knee crouch, the stamp in Nana's hand, the taxi and suitcase, the last shot, a thicker cane.
Confirmed by a still: card art upright and readable (teddy, handwriting, NANA stamp), Nana sitting in the armchair, oven mitts on both hands, the glow moving from the man to the boy in beat 1, the stamp coming down on the desk, the dog, the number over Nana.
Known weak: Nana does not look old (dark bun; the `look-senior` outfit's own glasses sit on her chest); crutch and leg cast never confirmed; the card drawer is a row on the desk top; many close shots have a lot of table in the lower half; nobody has watched it play; the Reference style pass has not been run (shots average about 2.6 s).
Checker lines accepted (the aim point is the subject itself): shot 2 (the glow), 23 and 50 (the boy in the foreground), 26 (his glasses), 54 (Theo).
Words against picture, for the owner to pick words or scene: the shop's cards sit on the counter top, not hidden behind it; the "drawer" is a row of cards on the desk top; the stamp lands on a card at the table while Nana sits in her chair across the room; Nana does not look 104.
Third still pass (`qc-pass-3.md`, 16 frames): confirmed the taxi, boy and suitcase, no leftovers in later shots, both boys in the last shot, the stamp down on the card, Nana's walks with the number. Still not right or not confirmed: the knee crouch does not read as a crouch (he stays upright), the cane is not visible at walking distance, the crutch and cast are not confirmed (the caption covers the legs), the market shot is too close to show the card (he was moved back afterwards, not looked at again), the teacher was recast to `maya` afterwards (not looked at).
