# Brief: reference outfits for the studio wardrobe

For whoever runs the studio wardrobe build (Codex or by hand). Self-contained: it does not need the rest of this
folder, but the full specs are in `outfits-R01-R08.md`, `outfits-R09-R16.md` and `outfits-R17-R25.md` beside it, and
the reference pictures in `full-figure/`.

## Where

`~/Documents/Youtube-Roblox-Skill/studio/cast/wardrobe/`: definitions in `models.js` and `secret-admirer/models.js`,
exported by `build.mjs` into `studio/public/cast/outfits/` and listed in `studio/public/cast/wardrobe.json`. Follow
the existing outfits' structure, naming (`-men` / `-women` where both rigs exist) and level of detail. Outfits must
stay body-only (torso, arms, legs): hair, hats and hoods are not part of an outfit. No logos or text.

## What to add, most useful first

Recolours of existing top types (one definition line each, then check the review sheet):

1. **Cream cable-knit crewneck** using the `knit` top type: top `#F2E6C8` (or white `#EEF0F6`), ribbed neck, cuffs
   and hem in the same colour, with dark jeans instead of the bubble skirt. Both rigs if the type supports men.
   Reference R09-E: about 4 cable columns across the torso and 2 per arm.
2. **Two-colour striped long-sleeve** using the `rugby` top type, first pair red `#E01A20` and black `#121212`
   (reference R02-A), plain black trousers. The reference has about 8 dark stripes on the torso and 8 per arm, the
   lighter stripe about 1.3 times as wide as the darker, stripes to the hem, plain crew neck, and a cream wrist band
   `#EEEBE0`. If `rugby` cannot reach that stripe count, add a stripe-count option rather than a new type.
3. **Tan blazer with white shirt and red tie**: blazer `#D0AE7C`, shirt `#F0F0F0`, tie `#A81C1C`, as a recolour of
   the tailored set (reference R11-A). A grey-brown blazer the same way (references R18-A, R18-B; take the colour
   from their blocks in `outfits-R17-R25.md`).
4. **Royal blue hoodie**: `#1F4FD8` with thin dark-navy drawstrings, a front pocket and yellow `#F2C21A` ribbed
   cuffs, over faded blue-grey jeans `#6A7A98` (reference R15-F), as a recolour of the existing hoodie.
   **Orange puffer**: `#D98B2B`, about 6 horizontal quilted rows, ribbed cuffs (reference R25-C), as a recolour of
   the winter puffer.

New builds:

5. **`vest-over-knit-brown`** (men): brown `#6E4A32` open vest with a long V front and two wide flaps over a
   grey-beige `#B9B2A4` V-neck knit; long brown sleeves; brown corduroy trousers `#6B4A30` with fine vertical ribs.
   Reference R01-A. Check `old-man-cardigan` first: it may already be close enough.
6. **`laced-tunic-olive`**: olive-grey `#5A5A48` tunic to below the hip, five small dark X-lacings in a line down
   the chest, a dark belt or hem band. Reference R12-A, one crop only: sleeves and legs were not visible, so those
   are the builder's choice (plain long sleeves and dark trousers suggested).
7. **`sailor-uniform-women`**: white short-sleeve blouse, square navy `#1E2E5A` collar flap with two thin white edge
   stripes, red `#C8201E` triangular neckerchief, navy double-stripe sleeve cuffs, dark navy pleated skirt, white
   knee socks. Reference R22-B.

## Done when

Each new id appears in `wardrobe.json`, loads on Liam (men) or Jessica (women) in this repo's character page
(`http://localhost:5230/characters.html`, outfit menu) with no console error, and a still of each sits next to its
reference crop for the owner to approve. Colours above are readers' estimates from video frames; adjust by eye
against the reference pictures.
