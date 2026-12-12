# Assets needed: echoes
Script status: approved 2026-12-11.  Staged with stand-ins: yes (every "build" below is a lightweight first draft, made in code, free).
The owner improves drafts under the same ids, as with the toy factory. Sources: `assets/src/sets/dead-town.mjs`, `assets/src/props/echoes-props.mjs`, `assets/src/art/echoes_signs.py`.

## Set
| # | Kind | Need | For (beat · line) | Stand-in used now | Priority | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | set | `dead-town`: overgrown fenced town, four zones on one path (fence, dead street with two apartment blocks, forest path, crater). Brief: `DEAD_TOWN_HANDOFF.md` | all | blockout `dead-town` (plain boxes, 18k triangles, 21 marks, 9 cameras) | must | owner | draft: dead-town |

Not used: `forest-land` (alpine, snow), `apartment-block` (one clean building), `downtown` (tidy city).

## Props
| # | Kind | Need | For (beat · line) | Stand-in used now | Priority | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2 | prop | Echo: 3.3 m hunched creature, long fingers, weathered skin and torn grey linen | 1, 3, 7, 8, 10 | `echo-figure` | must | Codex | built, uses staged prop sway |
| 3 | prop | wish hut: one small room, open doorway, lamp in the window, 4.4 m wide | 1, 9–12 | `hut` draft: plank box, glowing window pane, dark doorway | must | owner | draft |
| 4 | prop | hut door that swings | 11 · "and the door shut", 12 · "the door creaked" | `hut-door` draft, keyed by `rot` | must | owner | draft |
| 5 | prop | tin can, 0.26 m (oversized to read): plain, red, and each crushed flat | 4, 6, 7, 8, 12 | `tin-can`, `tin-can-red`, `tin-can-flat`, `tin-can-flat-red` drafts | must | owner | draft |
| 6 | effect | wind trap that folds things flat: a faint mini tornado (owner: more see-through, must read as wind) | 3, 6, 7 | `shimmer` v2: leaning funnel, wind ribbons, dust skirt, caught leaves; spun at 0.9 turns/s. Source `assets/src/props/echoes-fx.mjs` | must | owner | draft 2 |
| 7 | prop | ~~rusty Ferris wheel~~ | — | removed 2026-12-11 on the owner's word: prop out of the episode, stand out of the set, two script lines reworded (cars rust; a low wall). `rusty-wheel.glb` stays in the library, unused | — | — | removed |
| 8 | prop | ring of left-behind gear round the crater: packs, boots, lanterns | 12 · "around the crater" | `gear-ring` draft: 54 items in one prop, radius 16.5 m | must | owner | draft |
| 9 | prop | dad's pack, open, full of red cans | 12 · "by the door sat" | `pack-red-cans` draft | must | owner | draft |
| 10 | prop | fence warning sign, rusted, old, overgrown | 2 · "named it the quiet" | `sign-quiet` v2: rusted face art (drips, scratches, moss), crooked board, ivy up the post and over a corner. Sources `assets/src/art/echoes_signs.py`, `assets/src/props/echoes-fx.mjs` | better | owner | draft 2 |
| 11 | prop | a thing the sideways ground pulls | 3 · "some ground pulls" | have: `backpack-red` (studio) | nice | — | used |
| 12 | prop | whistled notes over a head | 4, 12 | have: `music-notes` (ours, from Lullaby) | nice | — | used |
| 22 | effect | the night the star fell: lightning, falling star, blast with cloud rings (owner's references) | 2 · "the night the star fell" | `storm-bolt`, `falling-star`, `star-blast` drafts in `assets/src/props/echoes-fx.mjs`; flash cues, impact shake; thunder is the `boom` effect | must | owner | draft |
| 23 | set | glowing blue pool by the hut; bushes, grass, flowers, glowing mushrooms, reeds, fireflies round the hut | 1, 9–12 | in the set: `dressHut` and the water material in `assets/src/sets/dead-town-crater.mjs` | must | owner | draft |

## Cast (chosen from `reference-catalog/cast/cast-sheet.md`, made by looking at the character page)
| # | Role | Gender, age, job | Base | Hair | Outfit | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 13 | guide (narrator) | boy, about 15, guide | `kai` | `hair-navy-short-anime-tousled` (owner 2026-12-11: not `hair-shag-swept`) | `winter-owen` (canvas field jacket) | staged; not the reference hero's orange hair on purpose |
| 14 | mom (client) | woman, about 35 | `maya` | her own (dark bun): library hair is a third of the size on the women's rig | her own (lilac cardigan) | staged |
| 15 | dad | man, about 55, guide | `gus` | `hair-white-short-spiky-fringe` (white reads as older) | `winter-kai` (quilted jacket) | staged; no thin older man exists in the cast. Fallback: `dot` (grey hair, glasses, reads 60+) |
| 16 | boy (what mom sees) | boy, about 6 | `noah` at scale 0.68 | his own | `pyjamas-striped-green-men` | staged; a scaled teen, not a real child build |
| 17 | walker (one line) | man, a stranger | `brock` | his own | his own | staged |

## Engine and sound gaps (stand-ins in the staging)
| # | Kind | Need | For | Stand-in used now | Priority | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 18 | sfx | a whistle (three notes) | 4, 8, 12 | the music-box `tink` notes | better | main | open |
| 19 | sfx | crickets that stop; a child's one-word voice | 7 | `lampoff` click; the narrator says the word, a title card shows it | better | main | open |
| 20 | engine | a bubble or text over a prop (the Echo speaks) | 7 · "mom it said" | `title` card | nice | main | open |
| 21 | engine | thrown props follow an arc | 4, 6, 7 | straight glide over 0.45 s | nice | main | open |
