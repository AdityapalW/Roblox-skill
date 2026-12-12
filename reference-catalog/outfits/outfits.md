# Outfits in the 25 reference videos, against the wardrobe we have

Made 2026-12-10. Outfits stay interchangeable (the owner's decision): each one below is a costume any cast member
can wear, separate from hair and headwear.

Sources in this folder:
- `outfits-R01-R08.md`, `outfits-R09-R16.md`, `outfits-R17-R25.md`: one block per character, 63 characters in all
  (every main character plus side characters seen full figure twice). Each block gives garment type, torso, arms,
  collar, hem, legs, shoes, back, accessories, the lighting of the crops used and a confidence note.
- `full-figure/R01..R25.jpg`: whole-figure crops at native size, the pictures those specs were read from.
- `ours/sheet-01..10.jpg`: every outfit we already have, rendered today: the 21 cast members in their own clothes
  and all 56 wardrobe outfits.

Limits. Trousers were read for at least 44 of 63 characters and shoes for only 9: the reference videos frame characters
from the waist up, and legs are usually plain black or dark. Backs were seen for 4. Colours are readers' estimates
(hex), trusted only where the block says "daylight". The earlier waist-up file (`../cast/specs/
outfits-main-characters.md`) is superseded by these three.

## What they wear

Counted by distinct character. The recurring boy in the yellow-and-black striped sweater was logged as a separate
entry in 13 videos; he is one character and counts once here.

| Garment | Distinct characters | Notes |
| --- | --- | --- |
| Knit sweater (cable or ribbed crewneck) | 7 | white, cream, grey, peach; no print |
| Blazer or suit with shirt and tie | 7 | tan, grey-brown, dark; one ornate ringmaster coat (R14-B) |
| Cardigan or vest over a shirt | 5 | brown vest over a cream knit; argyle vest; green jacket |
| Button coat | 5 | black, brown plaid, tan, red |
| Plain long-sleeve top | 4 | |
| Robe or tunic | 3 | olive laced tunic with hood; red tunic with a sun emblem; two-tone tunic |
| Striped long-sleeve sweater | 2 | the recurring boy (yellow and black, in 13 videos, so by far the most screen time) and R02-A (red and black) |
| Hoodie | 2, plus 2 second outfits | royal blue with yellow cuffs; white |
| Puffer jacket | 2 | orange quilted |
| Uniform | 2 | chef whites; sailor school uniform |
| Other | about 12 | scrubs, armour, fur-collar coat, zip jacket, tube top and shorts, body painted one colour |

Legs: almost always plain black or dark trousers; jeans a few times; one pleated skirt; brown corduroy once.

Five characters change outfit within one video (R02-A, R06-A, R10-C, R16-B, R18-E), so outfit changes are part of
the storytelling, not an exception.

## Have, recolour, build

Judged by me from the ten sheets in `ours/` and from the studio's wardrobe definitions. Not verified by a second
reader. "Recolour" means a new line in a studio definitions table that already takes colours, not new modelling.

| Reference garment | We have | Verdict |
| --- | --- | --- |
| Knit crewneck sweater | `secret-admirer-strawberry-knit` (red, women, with a bubble skirt): the `knit` top type takes two colours | **recolour**: cream or white knit with jeans. A men's-rig version needs checking. |
| Blazer or suit with tie | Rex (black suit), `white-suit`, `secret-admirer-black-tailored`, `secret-admirer-washed-denim` (with tie), Priya (burgundy blazer), Helena (navy) | **have**; tan and grey-brown are recolours |
| Cardigan or vest over shirt | `old-man-cardigan`, `teacher-cardigan-women`, Mateo (open rust jacket over cream), `secret-admirer-black-vest` | **have** (`old-man-cardigan` is close to the brown vest); an argyle vest would be a build |
| Button coat | `winter-owen` (brown), `winter-helena` (red), `winter-priya` (plum), `yellow-raincoat` | **have** |
| Plain long-sleeve top | Noah (navy), Kai (green), `kai-school-clean-men` | **have** |
| Robe or tunic (medieval, hooded) | none | **build**: one laced tunic covers three characters |
| Striped long-sleeve sweater | `secret-admirer-contrast-jersey` (green and red, women): the `rugby` top type is a striped long-sleeve and takes two colours. `pyjamas-striped-green`: the `stripes` style has 8 torso and 7 sleeve stripes but a fixed stripe colour and striped legs. | **recolour** `rugby` with a new colour pair. Its stripes are wider and fewer than the reference's 8, so an exact match is a small build. |
| Hoodie | Liam (blue), `secret-admirer-liam-green-hoodie` | **have**; royal blue with yellow cuffs is a recolour |
| Puffer jacket | `winter-liam` (navy), `winter-kai` (green) | **have**; orange is a recolour |
| Chef whites | Theo | **have** |
| Sailor school uniform | `sweater-pleated-skirt-women` is the nearest | **build** |
| Police or guard uniform | `winter-brock` | **have** |
| Scrubs | `hospital-gown-seagreen`, Mina (lab coat) | **substitute** |
| Ornate ringmaster coat, armour | none | **build** only if a story needs them |
| Plain dark trousers, jeans | most outfits | **have** |

There is no recolour option at episode level: an outfit id is one fixed look. The colours live in the studio's
definition tables (`[id, label, top colour, trouser colour, rigs, style]` in `wardrobe/models.js`; id, top type and
two top colours plus bottom type and colours in `wardrobe/secret-admirer/models.js`), so a colour variant is one new
line there and a wardrobe rebuild.

## How outfits get made here

Wardrobe outfits are built in code in the studio project, not in this repo: `~/Documents/Youtube-Roblox-Skill/studio/
cast/wardrobe/models.js` defines each as `[id, label, top colour, trouser colour, rigs, style]` plus raised pieces
per style, and `studio/cast/wardrobe/build.mjs` exports the GLBs listed in `studio/public/cast/wardrobe.json`. This
pipeline reads that library and treats it as read-only, so new outfits are a studio job. I built nothing.

The brief for the studio is its own file: `studio-brief.md`.
