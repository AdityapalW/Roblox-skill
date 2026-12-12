# Hair specs: H01 other-colour variants and H02 wild spiky

Units: HEAD = head cube width 1.0. +up, +front (face side). Left/right = as seen from the FRONT of the character
(so a lock on the viewer's right side of a front-facing head is the character's LEFT; stated here as "viewer-right"
to avoid confusion). All numbers are estimates from small, soft crops. Text/captions in crops ignored.

## 0. Reference: the blond hair (H01-spiky-tufts-blond, sheet-1 only, for comparison)
"Messy swept shag": a thick cap with a ragged, layered fringe swept toward viewer-right, ONE tall thin cowlick spike
standing up at front-left of the crown (about 0.3 HEAD tall, tilted slightly forward/left), and 3 to 5 stacked,
overlapping jagged flaps on top (each a flat blade ~0.35 long). Cap rises ~0.3 above head top, overhangs sides ~0.1,
fringe ends at/just over the eyes (covers brow on viewer-right side), side hair reaches ear level, back hair to
about mid-back of head. Flat colour, visible flat facets, no outline. Shots: R03-C S075/S093, R04-A S075/S077.
I use this as "SHAPE-A" below.

---

## PART 1. H01-spiky-tufts-other-colours

### Verdict table (which share the blond SHAPE-A)
| Character | Shots | Colour (hex est.) | Same as blond SHAPE-A? |
|---|---|---|---|
| R01-B | S078 (side), S001 (tiny, white hair on other char in crop is a different person) | #F25A12 orange, shaded #D8480A | YES (side view; front-left cowlick clear) |
| R09-A | S001, S002 | #FFA526 golden-orange | YES (fringe over one eye, spiky top) |
| R09-G | S109, S098 | S109 #F24A1A red-orange (tinted), S098 #FFA040 | YES (swept fringe, cowlick top-left) |
| R09-E | S085, S073 | #E6A01E gold, in blue light (tinted cool) | YES (layered flaps, spike at top-front) |
| R10-G | S049, S048 | #F2501A orange-red | YES (S048 shows long swept flaps on viewer-left side) |
| R10-O | S100, S096 | #FFA830 golden-orange (orange room light) | YES (cowlick on top; small crop) |
| R16-A | S070, S020 | S070 #FF8A2A (red tint from horns), S020 #E8A540 | YES mostly; S070 fringe covers one eye completely |
| R20-D | S049 | #F0A828 | YES (tuft + swept flaps), small crop |
| R15-A | S004 | #7A4A28 brown | NO: SHAPE-B |
| R11-E | S123, S033 | #15151A black | NO: SHAPE-C |
| R18-D | S069, S070 | #101520 black with blue highlights | NO: SHAPE-C (same as R11-E, plus back flick) |

Count: 3 distinct shapes (A = blond shape recoloured, 8 characters; B = R15-A; C = R11-E and R18-D).
Differences inside A are only colour plus small variation in how far the fringe hangs (R16-A S070 and R09-A S001 have
the fringe longer, to mid-eye; R09-G S098 and R10-O have it shorter). Treat as one model with a fringe-length
parameter 0.15 to 0.30 HEAD above the eyes down to covering one eye.

### SHAPE-A (blond shape in other colours)
1. **Name/silhouette**: "Messy swept shag with cowlick". Best shots: R01-B S078, R09-E S073, R09-G S109, R09-A S001.
2. **Views**: front: R09-A S001/S002, R10-O S100, R16-A S020, R20-D S049. Three-quarter: R09-E S073/S085, R09-G S098,
   R10-G S049. Side: R01-B S078, R09-G S109 (profile-ish). Back: not seen (R10-G S048 shows back-left from behind a
   little: back hair falls to nape). Top: R09-E S085 looks down from above-front, shows overlapping flaps on top.
3. **Base mass**: top rises ~0.3 above head; overhangs sides ~0.1; back ~0.1 past back; sides down to ear (mid-head
   height); back hangs to ~0.2 above the bottom of head, with 2 to 3 pointed locks at nape (R10-G S048, R01-B S078).
4. **Fringe**: ragged, 4 to 6 pointed zig-zag tips, swept toward viewer-right (R09-A, R09-E) or viewer-left
   (R09-G S109, R10-G S048, mirrored by view; treat as mirror-able). Ends touching the brows on average, covering
   one eye in R16-A S070 and R09-A S001. Stands off forehead ~0.08.
5. **Spikes (guess from 3+ crops)**:
   | # | start | direction | length | base w | shape | tip | seen |
   |---|---|---|---|---|---|---|---|
   | 1 | front-centre/left of crown | up 75 deg, slightly forward | 0.30 | 0.10 | thin cone/blade | sharp | R01-B S078, R10-G S049, R09-G S098 |
   | 2 | front-right fringe | down-right 30 deg | 0.35 | 0.25 | flat blade | sharp | R09-A S001, R09-E S073 |
   | 3 | right side | out-right, down | 0.30 | 0.20 | flat blade | sharp | R09-E S073, R20-D S049 |
   | 4 | back-right | back, down | 0.30 | 0.20 | flat blade | sharp | R10-G S048 (guess) |
   | 5 | back-left | back, down | 0.30 | 0.20 | flat blade | sharp | R01-B S078 (guess) |
   | 6 | left side | out-left, down | 0.30 | 0.20 | flat blade | sharp | R09-G S109 |
   | 7 | front-left fringe | down-left 20 deg | 0.30 | 0.20 | flat blade | sharp | R09-A S002 |
   Visible count 5 to 7 outer blades plus the cowlick; exact numbers are guesses.
6. **Asymmetry**: side-swept fringe; cowlick left of centre; one eye partly hidden in some shots.
7. **Shading**: flat colour per flap with darker crease lines between flaps (R01-B S078 shows dark triangle
   crease on the top); chunky low-poly facets; no outline.
8. **Colour**: see table above. Night/blue tint in R09-E, red tint on R16-A S070, orange room on R10-O.
9. **Confidence**: solid (3+ crops): overall cap, swept fringe, top cowlick. Seen once: back locks. Unknown: true
   back view and top view.

### SHAPE-B R15-A (brown, S004 only)
1. **Name**: "Upright spiky crown". One crop (R15-A S004), frontal 3/4. Different from A.
2. **Views**: front/3-quarter S004; all others not seen.
3. **Base mass**: cap ~0.25 above top, side hair to the ear (viewer-left spikes flick out ~0.3 past head side), no
   long back data (unknown).
4. **Fringe**: spiky, 5 pointed tips over the forehead, ends above the brows (~0.2 above eyes), pointing down-forward.
5. **Spikes** (visible ~8): thin cones 0.3 to 0.45 long pointing up/outward radially (3 tall ones at crown front-left
   tilting up-left ~70 deg, 0.45; 2 at crown-right 0.35; 2 on viewer-left side pointing out-left 0.35; 1 on right
   side pointing out-right 0.3). Tip sharp. Base width 0.10 to 0.15.
6. **Asymmetry**: unknown (single crop).
7. **Shading**: light-brown highlight top, darker brown creases; low-poly, no outline.
8. **Colour**: #7A4A28 (dusk-tinted crop).
9. **Confidence**: single crop. Everything beyond front is unknown.

### SHAPE-C R11-E and R18-D (black)
1. **Name**: "Sleek black strand fringe". Best: R11-E S123/S033, R18-D S069/S070.
2. **Views**: front/3-quarter: R11-E S123, S033, R18-D S069, S070. Side/back/top: not seen except R18-D hair flicks
   out to the viewer-left/back (wind flick) in S069/S070.
3. **Base mass**: cap ~0.2 above head, over the sides ~0.08 and down to ear (side strands reach cheek bone in S033);
   back unknown.
4. **Fringe**: 5 to 7 separate hanging pointed strands, each ~0.35 long and 0.1 wide, parted slightly right of centre;
   ends at eye level, touching brows or covering the upper edge of the eyes (not hiding them). Standing off ~0.05.
5. **Spikes/strands**: 2 to 3 longer side locks reaching cheekbones (0.5 long) both sides; 1 to 2 up-pointing tufts
   at crown (R18-D, ~0.2); R18-D also has a flick of 3 thin strands out back-left (0.4, wind). Tips sharp, thin.
6. **Asymmetry**: part is off-centre; R18-D flick back-left.
7. **Shading**: glossy, blue-white highlights on top (R11-E S123 highlight, R18-D blue spots); smooth shading, tapered
   strands.
8. **Colour**: #14141A base, highlight #5A6A90. R18-D crops are tinted cyan.
9. **Confidence**: 2 characters x 2 crops, so front is solid; back/top unknown. R11-E and R18-D are probably the same
   shape (strand fringe), treat as one with the R18-D flick optional.

---

## PART 2. H02-wild-spiky (each character separately)

The folder lumps 6+ different hairstyles; they are NOT one shape. Below is the split.

### H02-a R02-A: red messy shard mop
1. **Silhouette**: round puffy mop of many thin radiating blades. Shots R02-A S043 (best), S085, S105, S106.
2. **Views**: front S043, S085, S105; 3-quarter S106 (from above-left); side/back/top: not seen.
3. **Base mass**: rises ~0.35 above top, past sides ~0.2 (blades flare out), reaches the ears, down side to about
   mid-ear; back unknown (assume it matches sides, ~0.15 behind).
4. **Fringe**: layered row of 7 to 9 sharp blades, ends around the brows, centre slightly above, pointing down and
   out; stands off forehead ~0.1.
5. **Blades**: 14 to 20 visible; each ~0.25 to 0.4 long, 0.08 to 0.12 base, thin flat blades radiating from crown;
   top blades pointing up-out 45 deg, side blades flaring out 20 deg and down. Counts are approximate; I cannot
   number them individually.
6. **Asymmetry**: slight sweep to viewer-left on top in S043; otherwise ~symmetric.
7. **Shading**: bright red with dark red creases; flat facets; strands overlapped in rows.
8. **Colour**: #E8241A (bright crops S043/S105).
9. **Confidence**: solid for front; back/top unknown.

### H02-b R22-A: blue spiky with long side lock
1. **Silhouette**: 3 to 4 tall triangle spikes up top; one very long smooth lock down one side past the chin. Shots
   R22-A S037 (best), S017, S021, S053.
2. **Views**: three-quarter S037, S017, S021, S053. Front true: nearly S021. Back/top: not seen.
3. **Base mass**: flat-ish cap close to head; spikes extend 0.4 to 0.55 above; sides ~0.1 past; long lock hangs to
   chin or lower (0.9 to 1.0 HEAD from the top) on viewer-left side in S037 & S017.
4. **Fringe**: 2 to 3 pointed angled strands crossing the forehead from the part, ending above the eyes (~0.1 above
   brows); one longer strand (0.5) over forehead edge toward the lock side.
5. **Spikes**: top, 3 to 4 large cones (0.45 to 0.55 long, 0.2 to 0.25 base), pointing up-and-forward and up-and-back
   (two near vertical, one up-back 60 deg, one forward 50 deg, in S037); side: 2 jagged blades (0.3) flaring out-left
   (S017, S021); long lock: flat curved blade 0.9 long x 0.35 wide hanging at viewer-left in S037 / S053.
6. **Asymmetry**: strongest feature: the long lock down one side; other side is short (~0.4 down, ear height).
7. **Shading**: flat solid blue, sharp triangular facets, no gradient.
8. **Colour**: #2A6BD0 (bright crops).
9. **Confidence**: lock seen in 2 crops (S037, S017); spike count guessed (3 to 4).

### H02-c R22-C: white tall swept-up spikes
1. **Silhouette**: dense cluster of 20 plus narrow spikes swept up and back; no fringe. Shots R22-C S007 (close-up), S005.
2. **Views**: three-quarter: S007 (cropped, very close, from above); front: S005 (low-ish, head turned). Back/side/top:
   not seen.
3. **Base mass**: tall: ~0.5 above head, ~0.15 past sides, sides to the ear top.
4. **Fringe**: small spikes pointing up/forward at hairline, not over the face; hairline at forehead top (above brows
   by ~0.4).
5. **Spikes**: S005 shows approx 12 visible spikes: crown 5 long (0.45 to 0.55, up and back 70 deg), front 4 shorter
   (0.3, up and forward 60 deg), sides 3 (0.35 out-sideways 30 deg). Thin, curved slightly, tips sharp. Base 0.08.
6. **Asymmetry**: none evident.
7. **Shading**: white with pale grey-beige creases, flat blades layered; low-poly.
8. **Colour**: #F4F0E6.
9. **Confidence**: two crops; counts approximate.

### H02-d R18-C: white hair with long hanging bangs (different shape; possibly mis-grouped)
1. **Silhouette**: long straight bangs falling over the forehead and eye line plus spiky/stray top. Shots R18-C
   S030 (best, close), S028, S029 (tiny).
2. **Views**: front S030, S028. Others: not seen.
3. **Base mass**: cap ~0.25 above top; side hair hangs to the cheek (0.4 below eyes), back unknown.
4. **Fringe**: 8 to 10 straight strands about 0.5 long, ends at the eye line (sunglasses on top); separated and
   pointed; side strands flick out on both sides ~0.25.
5. **Spikes**: 2 to 4 short stray tufts up on top (0.2, S028), side flicks 0.3 (3 per side). Mostly strands.
6. **Asymmetry**: slight; side part right of centre.
7. **Shading**: white, light grey creases; strands tapered.
8. **Colour**: #F7F7F5.
9. **Confidence**: front only. This is a different shape than H02-c (spiky up).

### H02-e R20-B: silver, messy spiky mop
1. **Silhouette**: rounded bundle of ~14 to 18 short spikes all around; flared and shaggy. Shots R20-B S025 (best),
   S015, S026, S027.
2. **Views**: three-quarter: S025, S026; front: S015, S027 (dark, low light). Back/top: not seen.
3. **Base mass**: ~0.35 above top, ~0.25 past sides (flares), down to the ear tops, 0.1 to 0.2 past back (guess).
4. **Fringe**: 5 to 7 ragged spikes at the forehead, ending above the eyes, pointing down/out; S025 shows a strand
   crossing over one eye.
5. **Spikes**: ~15 visible outer blades 0.3 to 0.4, base 0.12, sharp; 3 larger ones at top-left (0.5).
6. **Asymmetry**: a few longer spikes to viewer-left in S025.
7. **Shading**: silver-white with grey creases; in S015/S026/S027 dimmed to grey by lighting.
8. **Colour**: #EDEAE0 (S025 brightest); not #9A9590 (dim crops).
9. **Confidence**: seen in 4 crops, but 3 are dim, so spike details are guessed.

### H02-f R16-D: blond wavy swept-back (not spiky; mis-grouped)
1. **Silhouette**: smooth, tall, wavy swept-back mass with scalloped ends; spikes absent. Shots R16-D S139, S130.
2. **Views**: front S130; three-quarter S139. Back/top: not seen.
3. **Base mass**: ~0.4 above top, 0.1 past sides, ends at the ears (wavy lobes).
4. **Fringe**: sweeps up and back from the forehead in 3 to 4 big wave lobes; hairline ~0.35 above brows.
5. **Lobes**: 4 to 5 rounded lobes (0.3 wide) at the sides, rounded tips; 2 flick out-down at both temples (0.25).
6. **Asymmetry**: slight sweep to viewer-right (S139).
7. **Shading**: smooth with golden highlight bands; not faceted.
8. **Colour**: #F2C94A.
9. **Confidence**: two crops; this does not match "tall swept-back spikes", so the folder's labelling is loose.

### Other crops in the sheets (not matched to the six above)
- **R18-C S136**: brown (#8A5230) smooth bowl cut with a centre-part curtain fringe, ends at the eye line, ~0.15 above
  the top, ears covered. One crop, front. The white R18-C head is only at the edge in this shot, so this is probably
  a different character wrongly tagged R18-C. Different shape (not spiky).
- **R16-D S142**: a top-back/front-down view of a grey striped, combed-back head (not blond); different person and
  different hairstyle; one crop; no spec.

---

## Build order (cheapest)
**SHAPE-A (8 characters)**: 1) cap = rounded box 1.1 x 0.45 x 1.15 on top and back, 2) side/back skirt = box to mid-ear,
3) 5 to 7 flat wedge blades along the fringe and 5 on the sides/back, 4) one cone cowlick (0.3 tall) at front-left,
5) per-character colour. **SHAPE-B**: cap + 8 cones radiating. **SHAPE-C**: cap + 6 hanging tapered boxes for the
fringe + 2 side locks + optional 3 flick wedges. **H02-a**: cap + 16 thin wedges in rows. **H02-b**: cap + 4 big cones
+ one long hanging flat box on one side. **H02-c**: cap + 12 tall thin cones swept up/back. **H02-d**: cap + 9 hanging
thin boxes. **H02-e**: cap + 15 wedges. **H02-f**: cap + 4 rounded half-cylinder lobes.

## Remaining unknowns
No true back or top views for any style; exact spike counts are estimates; R15-A and H02-f are single-style
variants seen in 1 to 2 crops; R18-D wind flick may be temporary; hex values come from tinted crops in several cases.
