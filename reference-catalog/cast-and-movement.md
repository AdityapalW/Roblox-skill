# Cast, hair, outfits and body movement in the 25 reference videos

Made 2026-12-10. Companion to `catalog.md` (faces, props, sets, effects). Same source, same caution:

**Reference only.** These are another creator's videos. The specs describe shapes so we can build our own library
pieces. The recurring blond boy in the yellow-and-black striped sweater is that creator's signature character: his
hair shape and a striped sweater are fine as separate library pieces, but putting them together as one character is
a one-for-one copy and is the owner's call before anything is built.

**What "exact" means here.** Heads are 80 to 170 px wide in the source. Silhouette, fringe line and the number of
clumps are readable. Depth, the back and the top come only from combining shots, and are marked "not seen" where no
shot shows them. Colours are readers' estimates from untinted daytime crops, except the H01 blond, which was sampled in code.
Sides: "char-R" and "char-L" in the specs are the character's own right and left; "viewer-left" is the same as
char-R in a front view. The H01 cowlick is on char-R (viewer-left) in both H01 files. All angles and timings were read by eye.

## How it was made

1. `cast/lineups/R01..R25.jpg`: the 20 largest clear character crops per video. A Haiku reader listed the distinct
   characters in each (`R01..R25.json`): 168 characters after dropping crowds and creatures.
2. I grouped those into 13 hair and headwear families by their descriptions. `cast/hair/<family>/sheet-N.jpg` holds
   the head crops (shown at 2x).
3. Sonnet readers wrote one build spec per family in `cast/specs/`, in HEAD units (head cube width = 1.0), with a
   table of clumps, the views seen, colours and a build order. They also corrected the grouping where it was wrong.
4. Movement: every frame of the 60 highest-movement shots, classified by Haiku (`movement/actions-*.jsonl`,
   `movement/strips/`), then nine walking or running shots measured frame by frame by a Sonnet reader
   (`movement/walk-frames/`, `movement/walk-measurements.md`).

## Hair: what the cast wears

| Spec file | Shapes | Notes |
| --- | --- | --- |
| `H01-spiky-tufts-blond.md` | 1 | The most used hair: 15 character entries in 14 videos, plus 8 more in other colours (next row). Not separate spikes: a shaggy cap with a swept zig-zag fringe and one cowlick. 14 pieces: 12 fringe, side and back blades, the cowlick, one tiny optional tuft. Front, three-quarter, side and back seen; top not seen. Colour, sampled in code from yellow pixels above the face in 28 untinted daytime shots: mid `#E0CA20`, lit `#F4E346`, shaded `#D7BB12` (the reader's by-eye `#FFEE1E` is too bright). |
| `H01-variants-and-H02-wild-spiky.md` | 3 + 6 | Shape A is the blond hair recoloured orange, gold or ginger (R01-B, R09-A, R09-E, R09-G, R10-G, R10-O, R16-A, R20-D). Shape B: upright brown crown of about 8 cones (one crop). Shape C: black, 5 to 7 hanging strands. Wild spiky is four separate hairs: red mop of about 16 blades (R02-A), blue with 3 or 4 tall spikes and a side lock past the chin (R22-A), white with about 12 tall swept-up spikes (R22-C), silver shaggy mop of about 15 (R20-B). Two more were mis-grouped and are specced on their own. No back or top view for any. |
| `H03-H04-H11-fluffy-curly-swept.md` | 6 + 2 + 3 | Fluffy white (old men): six shapes, none shared, several with a beard or handlebar moustache (specced). Curly: a wavy curl mass and a tight round afro. Swept-back: a side-swept block quiff, a black swept-back with trailing strands, and a pink three-tier pompadour that is closer to a hat. |
| `H05-H10-long-short-bob-bun.md` | 24 | Long straight 3, long wavy 4, short flat cap 4, bowl and bob 2, messy short fringe 5, bun and ponytail 6. No braid appears anywhere. Eight of these rest on one or two crops. |
| `W01-headwear.md` | 15 | Top hat, wide-brim hat, speckled fedora, three crowns, chef hat, two hoods, three beanies, police cap, flat cap, hair bow, party hat. Not specced: the halo, the red devil horns and the Santa hat (R16-A, R16-B, R16-D, R16-E), because I left those characters out of the headwear sheets. |

Shared gaps: the back and top of almost every style except H01, and the side for about half. The specs assume a
symmetric shell behind the head where nothing was seen, and say so.

Checked against the studio cast (close-ups of Liam from three sides and of ten other male cast in the character
page, 2026-12-10; looked at by me, not by a second reader):

| Studio hair | Closest reference shape |
| --- | --- |
| Liam (`boy_hair_2`, from `Assets/Cast/roblox_girl_hair_and_boy_hair_yellow_and_blue.glb`) | Shape C in the variants file: centre-parted curtain of hanging strands. Not H01: no swept fringe, no cowlick. |
| Rex (`hair_rex.glb`, slicked back) | H11 swept-back |
| Noah, Kai, Brock, Gus, Mateo, Owen | H07 short flat caps |
| Theo (chef hat), Ellis (flat cap) | W01 headwear |

So no studio hair is the H01 shape: it has to be built. Shape C needs no build, only Liam's hair recoloured
(`restyle()` in `engine/studio/wardrobe.ts` takes a hair colour). The women's cast and the girl hair in that GLB were
not compared.

## Outfits

`cast/specs/outfits-main-characters.md`: 36 main characters, each with skin colour, top (garment, colours, pattern
with counts, collar, buttons, emblem position), bottom, shoes and accessories where visible. The other 10 "main"
entries are the striped-sweater boy, whose outfit is in the H01 file (about 8 black stripes on the torso and on each
arm, yellow about 1.3 times as wide as black, no collar, thin cream hem, plain black trousers).

Most common garments: horizontal-striped long sleeves, cable-knit crewnecks, blazers or jackets with a tie, hoodies,
puffer jackets, button coats. Four characters change outfit inside one video.

Unreadable: trousers and shoes in most shots (framing is waist-up), the two leads of R21 (blown-out lighting), and
side characters (not specced, only listed in the line-up JSON files).

## Body movement

The sample: the 60 shots of at least 1 s with the most subject motion and little camera shake, at most 5 per video
(18 of the 25 videos). The shake filter also removes impacts, so jumps, falls and hits are under-represented and
nothing below says they do not happen. What the sample shows: 13 walks, 3 runs, 11 idle, 10 camera-only, and 23 one-off actions (turns,
a hug, sitting down, pushing a stroller, climbing, being pulled). So even in the busiest shots, about a third of
the "movement" is the camera. Pose changes were smooth in 51 of 60; one snapped, and that was a falling sign, not a
character.

Walk and run, reference against ours (`engine/actor.js` `update()`):

| Channel | Reference | Ours today |
| --- | --- | --- |
| Walk cycle (two steps) | about 0.85 s; range 0.4 to 1.1 s by character and speed | 0.9 s in place; by distance and stride when walking to a point |
| Leg swing | ±35° (30 to 45), straight legs | ±43°, straight |
| Arm swing | ±35 to 40°, opposite the legs | ±34°, opposite |
| Arms at rest | held 10 to 20° out from the body | about 2° out |
| Torso lean | 5 to 10° forward when walking | only what the pose sets; none from walking |
| Shoulder twist | 10 to 15° against the hips, each step | none from walking |
| Side roll | about 5° | none |
| Head | stays level | follows the pose |
| Bob | 3 to 5% of body height; timing not readable | 0.12 stud = 0.046 m on a 2 m figure, about 2.3% of body height, at each swing extreme (so ours is a little smaller, not larger) |
| Run | its own motion: cycle 0.45 to 0.6 s, arms 70 to 90° forward with elbows bent 30 to 60°, knees bend, lean 10 to 15°, twist 15 to 25° | no run; a faster walk |
| Easing | continuous, sine-like; slow walks linger at the extremes | sine swing; pose blends ease over 0.25 s |
| Idle | still, or small holds; no reader saw an idle sway | slow breathing sway |

Weak points: two of the nine measured shots could not tell one leg from the other, so their cycle is either about
0.85 s or half that. The run numbers come from two shots. Foot slide, bob timing and elbow angles in front views
could not be read. An earlier body-motion reference already exists at
`~/Documents/Youtube-Roblox-Skill/references/robloxshorts-body-motion/` (walk, sprint, jump, sit and more, as
Blender-side source); it was not compared here.

## If these are built, in this order

1. Hair: the owner supplies premade GLBs (see the hair decision below); H01 first, since one shape covers 23
   character entries. Shape C comes free from Liam's hair.
2. Walk upgrade: arms held out, torso lean, shoulder twist. Three channels the pose table already has (`rAo`/`lAo`,
   `lean`, `tw`), driven by the walk phase. A separate run cycle after that; it needs the elbow bend (the standing
   rule is straight elbows unless asked).
3. The four wild spiky hairs and the two curly ones.
4. Headwear: top hat and crowns first (most shots).
5. Outfits as textures, from the outfit spec.

`engine/actor.js` and the cast belong to the cast session in `PLAN.md`; nothing there was changed for this guide.

## Hair decision (2026-12-10)

The owner rejected the code-built H01 hair and will supply premade hair GLBs instead. Do not model hair in code.
The hair specs and crop sheets above remain as a guide for choosing GLBs. `engine/hair.js` still seats a hair model
on a cast head (`"hair": "<prop id>"`, model in HEAD units with `grip.at` = head centre; the cast head is 1.2 bone
units wide, centre 0.50 above the neck pivot). The rejected model (`hair-shag-swept`) and the `sunny` preset are
still in the library; the owner said to leave them.
