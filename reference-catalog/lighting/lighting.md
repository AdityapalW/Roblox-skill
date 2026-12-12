# Lighting in the 25 reference videos, and how close ours gets

Made 2026-12-10. Numbers, not opinions: every one of the 3,115 reference shots already had three measurements from
the earlier analysis (`reference/analysis/shots.jsonl`): **brightness** (0 to 100), **saturation** (0 to 1) and
**warmth** (plus = yellow, minus = blue). I grouped the shots by those three and measured our own looks the same way.

The look session owns `engine/studio/look.ts` and `skill/notes/look.md`; nothing there was changed.

## The seven lighting families

`reference-families.jpg` shows five example frames of each.

| Family | Shots / videos | Brightness | Saturation | Warmth | Where it is used |
| --- | --- | --- | --- | --- | --- |
| A dim neutral | 572 / 24 | 32.7 | 0.38 | +2.8 | streets and stone buildings in shade, overcast, grey night |
| B bright warm day | 537 / 24 | 54.8 | 0.49 | +21.3 | sunny streets, lit rooms: the "normal" day |
| C bright pale day | 529 / 23 | 54.5 | 0.30 | +3.4 | hazy or snowy day, washed-out streets |
| D dim warm glow | 521 / 25 | 33.7 | 0.68 | +21.9 | lantern-lit rooms and streets, dusk interiors |
| E dark blue night | 332 / 25 | 18.2 | 0.62 | −3.5 | night bedrooms, forest, rain |
| F blue tint | 326 / 19 | 40.5 | 0.68 | −12.8 | cold blue wash: snow nights, halls, flashbacks |
| G golden | 298 / 20 | 50.9 | 0.75 | +39.7 | heavy orange glow: sunset streets, firelit rooms |

Things worth knowing:

- **The references are dark.** Half of all shots are below brightness 42. Only B and C are "bright", and they are
  barely a third of the shots.
- **Their night is not black.** Family E sits at 18 and F at 40: the picture stays readable and is pushed blue.
- **Every video mixes families.** E and D appear in all 25 videos. A video is not one look; it changes by scene.
- **Colour does the mood work.** Warmth runs from −13 to +40 between families, a far wider swing than brightness.

## Where our looks land

Measured in the browser on the `two-sets-test` episode (one outdoor street frame, one classroom frame) for all 23
lighting presets in `look.ts` under three grades. Full table: `our-looks.json`.

| Our look (Reference grade) | Street frame | Classroom frame |
| --- | --- | --- |
| Blue Sky Day (today's default) | 26 / 0.82 / +1 | 62 / 0.45 / +18 |
| Daylight | 32 / 0.71 / +4 | 64 / 0.44 / +17 |
| Sunset | 31 / 0.75 / +12 | 62 / 0.47 / +20 |
| Riverside Sunset | 28 / 0.78 / +13 | 61 / 0.48 / +21 |
| Overcast Rain | 24 / 0.72 / +2 | 57 / 0.45 / +13 |
| Interior Warm | 17 / 0.89 / +12 | 50 / 0.57 / +22 |
| Night Storm | 14 / 0.77 / −2 | 55 / 0.44 / +9 |
| Night | 9 / 0.94 / −4 | 50 / 0.46 / +9 |
| Blue Night | 7 / 0.96 / −12 | 49 / 0.41 / +5 |

(brightness / saturation / warmth)

What that says:

- **Our classroom already matches family B** (62 / 0.45 / +18 against 55 / 0.49 / +21).
- **Our night is too dark outdoors and not night at all indoors.** Blue Night gives 7 on the street (references: 18
  to 40) while the classroom stays at 49 with warm light. Why the classroom stays bright is for the look session to
  say; I did not trace it.
- **Nothing of ours is as warm as G** (+40) or D outdoors (+22). Our warmest street is +13.
- **Our street is more saturated than any reference family** (0.7 to 0.96 against 0.30 to 0.75). The Hollywood grade
  brings it down to 0.35 to 0.5, close to A and C.
- **Caution on the street numbers:** that test frame is half black road, which pulls brightness down. They rank our
  looks against each other; they are not a fair absolute comparison with the reference families. A wide exterior
  without the road would be the fair test and has not been measured.

## A first trial at matching, and why it is not good enough

An episode can already carry a grade tweak: `"look": { "lighting": "...", "grade": "Reference", "fx": { "grade": {
"exposure", "saturation", "warm" } } }`. I searched those three numbers for each family on one outdoor frame.
`preset-trial.png` shows the result (top row street close-up, bottom row classroom).

| Family | Lighting | exposure | saturation | warm | Got (target) | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| A dim neutral | Overcast Rain | 1.8 | 0.5 | 0.10 | 36 / 0.41 / −1 (33 / 0.38 / +3) | closest on this one frame; untested elsewhere |
| C bright pale day | Winter Overcast | 5 | 0.5 | 0.10 | 52 / 0.32 / +2 (55 / 0.30 / +3) | close on the number, but exposure 5 washes the classroom white |
| E dark blue night | Night Storm | 1.3 | 0.5 | 0.10 | 17 / 0.65 / −6 (18 / 0.62 / −4) | closest on this one frame; untested elsewhere |
| B bright warm day | Blue Sky Day | 3.5 | 1.0 | 0.35 | 54 / 0.50 / +15 (55 / 0.49 / +21) | number is near; the picture is blown out yellow |
| D dim warm glow | Sunset | 1.3 | 0.75 | 0.35 | 40 / 0.67 / +14 (34 / 0.68 / +22) | not warm enough |
| F blue tint | Blue Night | 5 | 0.5 | 0.35 | 24 / 0.64 / −16 (41 / 0.68 / −13) | far too dark |
| G golden | Sunset | 3.5 | 1.5 | 0.35 | 60 / 0.68 / +22 (51 / 0.75 / +40) | not warm enough |

None of these is a finished preset. A and E came closest, but the search ran on one frame, a close-up half filled
by a blue hoodie, so even those two are untested as looks. A whole-picture exposure and tint cannot make B, C, D, F
or G at all: those need the light itself changed (sun colour and strength, fill, fog colour, lamp glow), which is
look-session work in `look.ts`.

## What to hand the look session

1. A brighter, bluer night for outdoors (target E: 18 / 0.62 / −4, and F: 41 / 0.68 / −13), and a way for a set's own
   lamps to dim at night.
2. A golden look (G: 51 / 0.75 / +40) and a lantern-glow look (D: 34 / 0.68 / +22). Glow around lights is seen in 22
   of 25 videos (`catalog.md`, section 4).
3. A pale, low-saturation day (C: 55 / 0.30 / +3) with haze, not by exposure.
4. Per-scene switching is already possible (`light` and `grade` on a set or a shot); the references change family by
   scene in every video, so episodes should too.

Files here: `clusters.json` (the seven families with example shots), `reference-families.jpg`, `our-looks.json`,
`preset-trial.png`.
