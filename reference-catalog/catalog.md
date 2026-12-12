# Reference catalogue: faces and assets in the 25 reference videos

Made 2026-12-10 from `~/Documents/Youtube-Roblox-Skill/New Roblox Reference/untitled folder 2` (R01 to R25, ids as in
`reference/local-videos/inventory.md`). One frame from the middle of each of the 3,115 shots was labelled by Haiku
readers: every readable face, prop, set, effect, graphic and outfit.

**Reference only.** The videos are another creator's work. Nothing here is a usable texture or model: the crops are
small, tinted and part-hidden. They show what to draw or build in our own style. Do not copy their hero (the blond
boy in the bee-striped shirt), their stories, names or sign texts.

**How far to trust the numbers.** The readers matched faces against one-line descriptions of the kit's faces, not
the drawings. Counts are "shots / videos" and are rough. A second reader checked about 150 example
crops: about 6 in 10 matched their label, 2 in 10 showed a different expression, 2 in 10 showed no readable face.
Use the counts to rank things, not as exact figures. Mouth-open "talk" frames are under-counted because only one
frame per shot was read.

Files: `faces/faces-verified-1..4.jpg` (crops that passed two checks, start here; a few still carry a caption
word or sit behind glasses), `faces/faces-have.jpg` and
`faces/faces-new.jpg` (unchecked first pass), `faces/picks.json` (shot, time and description for each crop),
`tally.json` (every label with its counts), `data/rows/R01..R25.jsonl` (the raw labels, one line per shot),
`data/frame-index/` (shot to time), `tools/` (the brief and scripts that made this).

Cast, hair, outfits and body movement are in `cast-and-movement.md`. Later studies: `outfits/outfits.md` (outfits against our wardrobe),
`lighting/lighting.md` (seven lighting families, measured against our looks), `camera/camera.md` (framing presets),
`sets/sets.md` (how the reference sets are built, against ours).

## 1. Faces

### Expressions the kit already has

| Kit face | Seen in | Note |
| --- | --- | --- |
| sad | 322 / 24 | most common emotion in the references |
| smile | 294 / 24 | some of these are really neutral (flat mouth) |
| grin | 200 / 18 | |
| worried | 195 / 25 | the least reliable label: often really sad, shock or cry |
| happy | 133 / 23 | closed arc eyes, open smile |
| determined | 128 / 21 | |
| o | 116 / 25 | |
| angry | 100 / 19 | |
| shock | 91 / 21 | |
| cry | 90 / 20 | |
| yell | 80 / 17 | |
| smug | 55 / 14 | |
| pain | 24 / 10 | |
| talk | 11 / 8 | under-counted (see above) |
| sneeze | 2 / 2 | barely used |

### Expressions the kit lacks

"Already drawn" was checked by a reader looking at the kit's 16 PNGs and at your own studio atlases
(`studio/public/cast/faces-v2.png`, cells 0 to 24, and `faces-v2-extra.png`, cells 0 to 9). The studio atlases are
your art in a different drawing style from the kit, so they are a starting point to redraw from, not a drop-in.

| # | Expression | What it looks like | Seen in | Confirmed example shots | Already drawn |
| --- | --- | --- | --- | --- | --- |
| 1 | neutral | dot eyes, short flat mouth, no emotion | 74 / 21, plus part of "smile" | R06-S105, R06-S103, R08-S026, R24-S111 | **done 2026-12-10**: `neutral` (`public/faces/classic/neutral.png`, the `smile` eyes with a shortened `determined` mouth) |
| 2 | eyes closed, calm (asleep) | two closed arcs, small or no mouth | 29 / 16 | R10-S048, R02-S070, R05-S058, R09-S103 | **done 2026-12-10**: `asleep` (a copy of the kit's `blink_closed.png`) |
| 3 | half-lid, bored | half-closed eyes, flat short mouth | 23 / 11, few confirmed | R23-S005, R23-S020 | kit: `smug` and `determined` have half lids, neither is bored. Studio: v2 cell 11, extra cell 5 (tired) |
| 4 | side-eye | pupils pushed to one side, flat mouth | 14 / 8, few confirmed | R23-S062, R23-S022, R16-S124 | kit: no (every face looks forward). Studio: v2 cells 0 and 24, extra cells 2 and 8 |
| 5 | wide stare | big round eyes with small pupils, tiny flat mouth | 12 / 3 | R11-S079, R11-S095 | kit: `shock` has the eyes but a gasping mouth. Studio: extra cells 6 and 1 |
| 6 | wink | one eye shut, wavy or smirking mouth | 1 confirmed | R16-S033 | no |
| 7 | tongue out | open mouth with tongue | 1 confirmed | R13-S036 | no |
| 8 | closed-eye frown | closed arcs with a small frown | 1 confirmed | R24-S052 | kit: `blink_closed.png` is close (mouth nearly flat) |
| 9 | clenched teeth, eyes open | wide or narrowed eyes, teeth showing (cold, strain, anger) | few, no confirmed crop | none | kit: no (`pain` has shut eyes). Studio: v2 cell 9 |

So only wink and tongue-out have no drawing anywhere. Number 2 may need no new art at all, only a face name.

Not ordinary faces: masks (pale oval or blocky, about 14 / 2) and creatures (glowing or yellow eyes, big teeth,
about 21 / 4). These are whole heads, not expressions.

### Things drawn on top of a face

| Overlay | Seen in (shots) | Already drawn |
| --- | --- | --- |
| glasses (round, square, red-rimmed) | 136 | studio v2 cells 5 (round) and 6 (square), baked into those faces |
| beard | 93 | no |
| single tear | 60 | kit: only inside `cry` |
| moustache | 52 | no |
| tear streams | 35 | kit: `cry`. Studio: v2 cells 2 and 14, extra cells 0 and 9 |
| sunglasses | 17 | studio v2 cell 18 |
| sweat drop | 9 | a `sweat-drop` prop exists in the studio library |
| eyelashes | 9 | no |
| scar | 5 | no |
| blush | 2 | kit: on `o`. Studio: v2 cell 8 |

Tears appear on worried, sad and yelling faces too, and glasses and beards stay on while the expression changes. So
overlays that sit on top of any face are worth more than more baked-in variants.

## 2. Props

Counted by the object word across all shots. "Library" is from a text search of every prop id, label and tag in both
libraries (377 studio props plus ours). It is a name match only: open the prop before trusting it. "none" means no
prop with that word; doors, benches, fences, street lamps and furniture are often part of a set model instead, which
this search does not see.

| Object | Seen in | Library |
| --- | --- | --- |
| lantern (hanging, paper, gold) | 147 / 14 | none |
| table | 136 / 22 | `coffee-table-glass`, `tablecloth`: no plain wooden table |
| door (wooden, with padlock or keyhole) | 102 / 16 | none as a prop |
| sign with text (wooden, shop, rules) | 99 / 17 | `sign-carnival`, `pine-hollow-entrance-sign`: a blank sign that takes text is missing |
| lamp post / street lamp | 97 / 18 | none as a prop (`bedside-lamp` only) |
| box, crate | 93 / 21, 61 / 17 | `apple-box`; plain crate and cardboard box missing |
| candle | 81 / 11 | `candle-lit` |
| book (open, closed) | 72 / 16 | yearbooks only (`yearbook-closed`, `yearbook-open-held` …): no plain book |
| bag, backpack | 67 / 14 | `backpack-navy`, `backpack-swing` |
| tree (also dead, snowy) | 65 / 14 | `street-tree` |
| chair | 64 / 18 | `classroom-chair`, cafeteria chairs, `director-chair`, `barber-chair`: no wooden chair |
| fence (picket) | 57 / 12 | `chain-link-fence` only |
| ball | 54 / 16 | `red-dodgeball` |
| picture frame | 51 / 16 | `framed-newspaper`, `photo-print` |
| chain, ring, collar | 50 / 4 | none |
| clock (wall, grandfather, alarm) | 48 / 11 | `digital-alarm-clock`, `ep18-clock-1159` |
| plate, bowl, cup | 47 / 14, 31 / 9, 24 / 11 | `spaghetti-plate`, `coffee-cup-jake`; empty plate and bowl missing |
| bed, crib | 46 / 13, 21 / 4 | `single-bed`; crib missing |
| desk | 45 / 5 | `wooden-desk`, `classroom-desk` |
| flag, bunting, banner | 44 / 7 | `birthday-bunting`, `birthday-banner-liam`; plain flag on a pole missing |
| rope | 43 / 9 | none |
| plank | 38 / 10 | none |
| bench | 36 / 17 | none as a prop |
| note, card, paper | 33 / 5 | `sticky-note` |
| jar | 33 / 5 | `pickle-jar` |
| rug | 31 / 10 | none |
| blanket, pillow, quilt | 30 / 12, 27 / 9 | none |
| stool | 27 / 13 | none |
| barrel | 27 / 9 | none |
| bucket | 27 / 3 | none |
| car | 26 / 8 | `sports-car-red` |
| chest (with lock) | 26 / 7 | none |
| phone | 26 / 5 | `phone-portfolio-1` and others |
| cart, wagon | 24 / 6, 20 / 4 | none |
| market stall | 23 / 12 | none |
| fountain | 21 / 6 | none (only `chocolate-fountain`) |
| shelf | 20 / 11 | `ep18-shelf-scripts` |
| flowers | 20 / 8 | `flowers-vase-fresh` |
| bell | 18 / 6 | none |
| gate | 18 / 7 | none |
| gift | 12 / 5 | `present-opened-small` |
| sofa, armchair | 11 / 7, 9 / 6 | `armchair-swivel`; no sofa |
| cake | 11 / 6 | `birthday-cake` |
| hay bale | 11 / 4 | none |
| suitcase | 10 / 8 | none |
| ladder | 10 / 4 | none |
| snowball, pumpkin | 10 / 3, 9 / 3 | none |
| bottle | 9 / 7 | ketchup and mustard only |
| key | 45 / 5 | `house-keys-held`; no padlock prop |
| flashlight | 17 / 2 | none |
| mirror | 12 / 2 | `bathroom-mirror` |
| crown, top hat (as objects) | 11 / 3 each | none (`party-hat`, `bear-ear-hat` only) |
| broom, mailbox, sword | 5 or 6 each / 4 or 5 | none |

Story-specific one-offs (a giant statue, a stork creature, glowing footprints, ice shards, a factory machine) are in
`tally.json`. They belong to those stories and are not a list to copy.

## 3. Sets

| Kind of place | Seen in | Library |
| --- | --- | --- |
| town street, square, market (often old-town: cobbles, lanterns, stalls, bunting) | 1,082 / 25 | `downtown`, `suburban`, `winter-square`; `itlay` has saved Town, Alley and Harbor cameras and may cover old-town (not opened) |
| stone or medieval buildings (tower, tavern, castle hall) | 483 / 17 | none |
| snow (village, forest) | 244 / 10 | `winter-square`, `mountain` |
| house outside (porch, lawn, yard) | 225 / 16 | `suburban`, `suburban-autumn` |
| hallway, corridor | 216 / 17 | `school` only: a house hallway is missing |
| bedroom, nursery | 159 / 14 | `bedroom` |
| forest | 135 / 6 | `forest-land` |
| living room, dining room, kitchen | 117 / 14 | `home-dining`; living room and kitchen missing |
| sky, clouds | 115 / 17 | none (mostly cutaways) |
| cabin, barn, farm | 80 / 14 | none |
| classroom, school | 76 / 4 | `classroom`, `school`, `cafeteria` |
| shop, bakery, restaurant | 68 / 11 | `barbershop`, `glam-nails` only |
| desert | 55 / 5 | none |
| plain backdrop, hand-drawn page | 46 / 12 | `sound-stage` |
| water (beach, lake, dock) | 35 / 8 | `beach`, `river-bridge`, `waterfront-balcony` |
| one-video places: white futuristic hall (101), rusty factory (62), attic (21) | 1 each | none |

Time of day: day in about 1,720 shots, night in 840, dusk in 350. All 25 videos use night; 22 use dusk. The
studio look file (`engine/studio/look.ts`) already has `Night`, `Blue Night`, `Night Storm`, `Overcast Rain` and storm
looks, and a set or shot can carry its own light and grade. Episodes so far use `Blue Sky Day`; whether the night
looks hold up in this pipeline has not been checked here (look session).

## 4. Effects and weather

"Exists" was found by searching the code and the prop library, not by running anything. The look session owns this.

| Effect | Seen in | Exists already (unverified) |
| --- | --- | --- |
| glow or bloom around lights | 558 / 22 | a `Night Glow` grade is named in `look.ts`; practical lights option in `engine/looks.js` |
| colour tint (blue night, warm orange, dark) | 325 / 14 | night and storm looks in `look.ts`; per-shot grade |
| darkness, vignette | 221 / 16 | nothing found |
| fog, mist, haze | 125 / 14 | fog value in every studio look |
| snow falling | 89 / 5 | props: `snow-machine`, `snowcloud-*`, `snow-pile-*`; no falling snow found |
| background blur | 73 / 15 | `dof` option in `engine/looks.js` |
| sparkles, stars | 66 / 15 | props: `sparkle-burst`, `palm-tingle-sparkle` |
| fire, sparks | 63 / 15 | prop: `fire-breath` only |
| rain | 36 / 6 | rain looks in `look.ts`; props `rain-streaks-panel`, `window-glass-rain` |
| dust, debris | 33 / 8 | prop: `sandbox-dust-burst` only |
| speed lines, motion blur | 26 / 11 | nothing found |
| light rays | 26 / 4 | nothing found |
| flash, lightning | 21 / 6 | `flash` cut; a lightning lighting cue in `look.ts` |
| smoke, steam | 20 / 5 | prop: `crash-smoke` only |

## 5. On-screen graphics

Overlays are rare in these videos. Text mostly lives in the world, on signs.

| Graphic | Seen in | Pipeline today |
| --- | --- | --- |
| in-world sign, poster, chalkboard or label with words | 152 / 13 | banner and title graphics; no sign prop that takes text |
| bunting, string lights | 51 / 6 | `birthday-bunting` |
| hand-drawn storyboard pages | 21 / 3 | none |
| speech bubble (three dots) | 20 / 1 | none |
| numbers, counters, tally marks | 18 / 9 | number graphic |
| phone or screen picture | 18 / 5 | phone props |
| arrows, circles, highlights | 13 / 6 | none |
| emoji, hearts, question marks | 2 / 2 | not needed |
| caption | every shot | one word, lower third: already matched |

## 6. Hair, outfits, headwear

| Item | Seen in |
| --- | --- |
| hats and caps (all kinds) | 215 / 19 |
| hood, cloak, cape, robe | 135 / 16 |
| glasses | 124 / 15 |
| suit, tie, blazer | 114 / 14 |
| top hat | 102 / 6 |
| crown, tiara | 84 / 4 |
| halo, wings | 76 / 3 |
| hair bow, ribbon | 73 / 8 |
| armour | 66 / 3 |
| dress, gown | 40 / 11 |
| uniform (sailor, guard) | 40 / 5 |
| Santa hat, chef hat and jacket | 34 / 2, 33 / 4 |
| scarf | 21 / 7 |
| apron | 9 / 5 |

Hair seen most: spiky blond, brown, orange or ginger, black, white or grey, long brown. Not checked against the
studio wardrobe (21 cast, outfits): that is the cast session's file.

## 7. Short list, most useful first

1. **Faces:** neutral and asleep are done. Next half-lid bored and side-eye (few confirmed examples). Wink, wide stare and tongue-out are rare.
2. **Face overlays:** tear (single and stream), glasses, beard, moustache, sweat drop.
3. **Look:** prove the existing night looks in this pipeline and add a dusk look, with glow around lights. Then
   vignette, falling snow, speed lines.
4. **Props:** lantern, wooden table and chair, blank sign that takes text, lamp post, crate and cardboard box, book,
   ball, barrel, bucket, rope, bench, stool, rug, blanket and pillow, chest, market stall, door with padlock.
5. **Sets:** an old-town market street (check `itlay` first), a house hallway, a living room and kitchen, a cabin
   or barn.

Owners, per `PLAN.md`: faces go to the cast session (`engine/actor.js`), props and sets to the assets session
(`skill/notes/assets.md` flow: list, owner's OK, then build), night and weather to the look session.
