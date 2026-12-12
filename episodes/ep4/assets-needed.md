# Assets needed: ep4
Script status: draft, waiting for the owner's OK.  Staged with stand-ins: no (nothing staged, nothing built; this list waits for the owner's OK).
Every "have" is by name only, from the two libraries (459 props, 30 sets) and the cast sheet: nothing has been looked at yet. A Haiku look at each is the first step after the OK.
Builds would be lightweight first drafts made in code, free, landing in the shared library (`assets/src/props/ep4-props.mjs`, `assets/props/manifest.json`, `assets/src/art/`) and, for sounds, `tools/make_sfx_ep4.py` plus names appended to `engine/audio.js`. Nothing paid, nothing downloaded.

## Sets
| # | Kind | Need | For (beat) | Have / substitute / build | Priority | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | set | the whole town: street, cemetery with a gate, corner market with a counter, playground, a green with a bench, porch and driveway, a kid's bedroom | all | **have:** `suburban-autumn` (42 saved cameras, cottage bedroom placed upstairs with 5 marks). The only set loaded | must | open |
| 2 | mark | standing spots at the cemetery, gate, market counter, playground, bench, porch | all | none added: positions stay as coordinates in `episode.json` (ep3 uses the same set, so its marks file is left alone) | must | open |

## Props
| # | Kind | Need | For (beat · line) | Have / substitute / build | Priority | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 3 | prop | the lantern, lit: brass, glass sides, a candle with a warm glow; oversized (0.6 m) so it reads in 9:16 and in a hand | 1, 2, 4, 6, 7, 8, 9, 10 | **build** `lantern-lit` (glow as nested see-through shells in warm gold; the hero prop). Substitute until then: `candle-lit` (0.54 m) | must | open |
| 4 | prop | the same lantern, dark, with a black wick | 1, 2, 3, 4, 11 | **build** `lantern-dark` (same model, no glow). Used about 14 times on the graves | must | open |
| 5 | prop | the lantern with one inch of candle | 8 · "it was 11" | **build** `lantern-low` (same model, short candle). Substitute: `lantern-lit` | better | open |
| 6 | prop | lantern underside insert: brass plate with a scratched name, two versions (a neutral name for beat 2, CAL for beat 8) | 2 · "a name is", 8 · "so i turned" | **build** `lantern-base-name`, `lantern-base-cal` (art drawn in code with Pillow, as the Lullaby signs were). No substitute: the twist needs it | must | open |
| 7 | prop | the dog | 5, 7 | **have:** `dog-barnaby` (0.93 m). One rigid piece: it slides, it does not walk | must | open |
| 8 | prop | bag of sour worms, oversized (0.4 m) | 5, 7 | **substitute:** `paper-lunch-bag` (0.3 m) or `wrapped-gummy-bear`. Build `sour-worms-bag` only if the stand-in reads badly | better | open |
| 9 | prop | plate of toast | 6 · "dad was behind" | **substitute:** `spaghetti-plate` (wrong food). **Build** `toast-plate` (small) | better | open |
| 10 | prop | playground swing and slide | 5, 7, 9 | **have:** `swings` (2.9 m), `slide` (2.4 m), unless the set's playground already has them (to be looked at) | must | open |
| 11 | prop | playing cards on the bench | 4 · "she called his" | **substitute:** `card-pile-small` (ep3's get well cards, seen from far). Build nothing | nice | open |
| 12 | prop | mail lady's cap, taken off | 7 · "the mail lady" | **have:** `cap-green` as a held prop, if `look-courier` has no cap of its own (to be looked at) | better | open |
| 13 | prop | graves to put lanterns on | 1, 2, 11 | **have:** the set's cemetery (to be looked at: how many stones, how high) | must | open |
| 14 | part | a porch door that swings, a swing seat that sways | 4, 8, 9 | **have:** engine `part` props with `hinge` / `sway`, if those nodes exist in the set by name (to be checked); otherwise the door stays shut and the swing is the `swings` prop with `sway` | better | open |

## Cast (from `reference-catalog/cast/cast-sheet.md`; none looked at on the character page yet)
| # | Role | Gender, age | Base | Hair | Outfit | Note |
| --- | --- | --- | --- | --- | --- | --- |
| 15 | cal (narrator) | boy, 13 | `liam` at scale 0.9 | `hair-auburn-short-messy-fringe` with `hairColor` black (owner rule: black or blonde lead, not the shag; ep3 has the blond spiky one, echoes the navy one) | `look-streetwear` | |
| 16 | junie | girl, 8 | `jessica` at scale 0.8 | **her own blonde ponytails for now.** Wanted: `hair-blond-brown-ribbon-bow`, but library hair comes out a third of the size on the women's rig (lesson 2026-12-11, not fixed) | `look-preppy` (not her #98 jersey) | a scaled teen, not a child build |
| 17 | mom | woman, 40 | `maya` | her own bun (same rig problem). Wanted: `hair-brown-long-braided-crown` | her own cardigan | |
| 18 | dad | man, 40 | `gus` | `hair-magenta-teal-short-tousled` with `hairColor` dark brown | `look-loungewear` (home on a work day) | |
| 19 | bell (counter man) | man, 50 | `bruno` | none (bald, beard): no rule broken, he has no hair to replace | `look-barista` (apron) | one line |
| 20 | mail lady | woman, 30 | `priya` | hidden by the cap, or her own bun | `look-courier` | one line |
| 21 | okafor | man, 60 | `rex` (suit and tie: the tie joke) | `hair-white-short-anime-spikes` (white reads old) | his own suit | three lines |
| 22 | wife | woman, 60 | `avery` | her own (same rig problem) | `look-senior` | |
| 23 | nine | man, 30 | `mateo` | `hair-purple-striped-short-tousled` with `hairColor` dark | his own | two lines |
| 24 | brother | man, 30 | `noah` | `hair-blue-short-spiky` with `hairColor` dark | his own | two lines |

## Effects, graphics, sound, engine
| # | Kind | Need | For | Have / substitute / build | Priority | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 25 | effect | the flame going out: a thin dark smoke curl | 1, 3, 4, 11 | **build** `smoke-curl` (see-through, dark, soft; scaled up and faded with keys). Substitute: swap lit for dark with `cut: dip` | better | open |
| 26 | effect | a vanish that is not a cartoon pop | 1, 4, 11 | **have:** `visible` off on a `cut: flash` (beats 1, 4) and `cut: dip` (beat 11) | must | open |
| 27 | light | lantern as the only warm light at night | 1, 6, 8 to 11 | **have:** night `light` per shot, `look.fx.fill`, glow on the prop. The lantern lights nothing itself (set lamps and props glow but do not light): the fill lamp stands in | must | open |
| 28 | graphic | "13", "8", slide count 1 to 6 | 5, 7 | **have:** `number` over a cast member | must | open |
| 29 | graphic | "2 PROBLEMS", "11 WINS", "3 STEPS" | 3, 4, 7 | **have:** `pill` | nice | open |
| 30 | graphic | clock 11:00, 11:59, 12:00 | 8, 10, 11 | **substitute:** `clock` overlay is wired but never seen working; fallback `banner` text or the `clock-digits-1200-amber` / `ep18-clock-1159` props on the bedroom wall | must | open |
| 31 | sfx | match strike, flame puff, bark, crickets, door creak, low hit | 1, 3, 4, 5, 8, 11 | **build** in code (`tools/make_sfx_*.py` pattern), free. Echoes already added wind, crickets and a door if their names fit; stand-ins `pop`, `whoosh`, `thud`, `knock` | must (owner rule: real sounds) | open |
| 32 | engine | sitting on a bed edge, a floor, a step, a bench and a swing | 6, 7, 8, 10 | `sit` pose is applied since Lullaby; untested at these heights. Fallback: standing | must | open |
| 33 | engine | library hair on the women's rig | 16, 17, 22 | not this episode's job; flagged for the engine owner. No engine change planned for ep4 | better | open |

## Counts
- **Have (by name):** 1 set, dog, swing, slide, cap, all 10 cast bases, 6 men's hairs, outfits, number and pill graphics, night light, vanish cuts.
- **Substitute:** sour worms bag, toast plate, playing cards, clock graphic, women's own hair (4 roles).
- **Must build (free, in code):** the lantern in 3 states, 2 name plates, a smoke curl, about 6 sounds. Optional small props: toast plate, worms bag.
- **From the owner:** nothing required. Nicer later: a proper lantern model under the same ids.
