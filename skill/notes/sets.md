# Sets: what we have, who uses it, what is weak

Owned by the sets session. Updated 2026-12-12. Add a line whenever an episode finds a set problem or a set changes.

## Where sets live
- **Ours**: `assets/sets/<dir>/set.json` + GLB, built by `assets/src/sets/<dir>.mjs` (rerun to change). 6 sets: 3 built
  here, 3 imported from Lush Studio (below).
- **From Lush Studio**: `lush-living-room`, `lush-classroom`, `lush-school-exterior`, built by
  `node tools/import_lush_sets.mjs` (outside the sandbox) from copied builders in `assets/src/sets/lush/` (README there
  says what was copied and what changes on the way in: Lush lamps removed, scale 1.1, day version, cameras from Lush's
  films, trees kept as GPU instances). Lush's archived older sets were not imported.
- **Studio library** (read-only): `~/Documents/Youtube-Roblox-Skill/studio/public/environments/<dir>/`. 32 folders, 27 listed
  in its `index.json` (the editor shows those). Not listed, so not usable without work: `apartment-block`, `barber-corner`,
  `corner-store`, `gag-rooms`, `school-shower`.
- **Placed sets**: an own set with a `placement` in its `set.json` is put inside a studio set by `tools/build_world.py`.
  The cottage bedroom is placed upstairs in the home house of `suburban-autumn` (see `SUBURBAN_AUTUMN_BEDROOM_HANDOFF.md`);
  an episode that uses `suburban-autumn` gets it, and its marks and cameras, automatically.
- Episode-only dressing (ep4's landing and door, shop and yard props; ep5's card table) lives in that episode's `stage.mjs`
  as props, not in the set. It moves into a set only when the owner asks.
- Look at any set in `/sets.html?set=<dir>`; read marks and cameras with `node -e "import('./tools/library.mjs')..."`
  (`setInfo(dir)`).

## 1. Sets real episodes use

| Set | Kind | Places | Light | Marks / cams | Used by |
|---|---|---|---|---|---|
| `suburban-autumn` (studio) + `suburban-autumn-cottage-bedroom` (ours, placed) | town, day or night | street, home house + porch, number 9, Okafor house, cemetery with gate, corner market + counter, playground (swings, slide), Lantern Green pavilion bench, three studio bedrooms, upstairs landing, cottage bedroom (light-baked) | `Autumn Sunrise` (owner's choice for day; faces 18–35 of 255, so ep3/ep5 used `Blue Sky Day`); `Blue Night` in lullaby. Cottage: baked day + night (`look.fx.bake: 1`, `tone: 'agx'`) | 5+5 marks, 42+5 cams | lullaby, ep3, ep4, ep5 |
| `bedroom` (studio) | room, night | one kid's bedroom; small (x ±3.6, z ±3.2, ceiling 3.4) | `Night` | 5 / 8 | lullaby (hides "Old decor") |
| `home-dining` (studio) | room | dining table (top y 1.16); floor does not answer rays | `Sunset` | 0 / 2 | ep3 |
| `classroom` (studio) | school room | desks, teacher desk, fish tank, art corner | `Daylight` | 30 / 10 | ep3 (and two-sets-test) |
| `toy-factory` (ours) | interior, night horror | conveyors with bears (x ±6.6), music-box shelves on three walls, marionettes, door on +Z, empty centre for a giant prop | `Blue Night` | 8 / 6 | lullaby, engine-gaps |
| `dead-town` (ours) | abandoned world | fence (z 40), overgrown street + apartments, flooded lane, rooftops, buried car, forest path, crater with wish hut and glowing pool at (0, -75) | `Autumn Sunrise` in file; echoes uses per-shot light (day, dusk, night, dawn) | 20 / 19 | echoes |

### Has / weak / missing

**suburban-autumn (+ cottage bedroom)**: the workhorse, four of five real episodes.
- Has: a whole town in one set (ep4 needed no second set), 47 saved cameras, a light-baked cottage bedroom.
- Weak: merged by material, so no separate doors, gates or swings (`part` doors cannot work); white porch railings hide
  people below the waist (only steps at x 12, y 0.5); lawn is a thin strip (x 10–12), the rest is pavement; swing legs
  splay into the kids; the slide is oversized; the cemetery is 13 plain stones on flat turf; bare flat ground and blank
  walls; the cottage bed's door side is 1.6 m from the wall.
- Missing: backyards (no rear of any house to stage in); a room behind the cottage doorway (ep4 built a landing as its own
  props); doors that open.

**bedroom**: Has a full kid's room with 8 cameras. Weak: too small for the camera (`on` shots go through walls; saved
cameras ignore `focal`; a studio poster renders upside down). Missing: nothing beyond size.

**home-dining**: Has a table scene. Weak: only 2 cameras, no marks, floor is invisible to raycasts, a small child is shorter
than the table top. Missing: the rest of the house.

**classroom**: Has 30 marks and 10 cameras, the best-marked set. Weak: cameras are named "16:9" (authored for landscape).

**toy-factory**: Has a complete night interior built for lullaby. Weak: 133k triangles (heavy); shelves swallow cameras
6 m or more from the back wall; dark colours go black under `Blue Night`. Missing: moving dressing in the set itself
(marionettes sway only as props).

**dead-town**: Has four zones on one path, per-shot light, aged cars and signs, dressed hut. Weak: plain-box blockout
(the owner replaces models under the same id from `DEAD_TOWN_HANDOFF.md`); baked grass cannot move. Missing: nothing
the story needed.

## 2. Test-only sets and test episodes (not for stories)
These episodes are engine checks, not films. Keep them out of set counts; they are reloaded after engine changes to see
nothing broke.

| Test episode | Set | What it checks |
|---|---|---|
| `look-test` | `suburban` | lighting / look presets |
| `props-test` | `suburban` | props loading and keys |
| `two-sets-test` | `suburban` + `classroom` | two sets in one episode |
| `bake-test` | `suburban-autumn-cottage-bedroom` (standalone) | the Blender light bake |
| `engine-gaps` | `toy-factory` | worked example of the post-lullaby engine features (SKILL.md section 4) |

`suburban` (the night version of the town) is used only by tests. `megaphone-mayor` is a script with no episode file.

## 3. Shelf: sets no episode has used yet
- **Lush imports (ours)**: `lush-living-room` (8 cameras: sectional sofa, TV wall, open kitchen + dining table, front
  door and porch; open front, so cameras can stand outside the room), `lush-classroom` (3: closed 8.1 x 8.9 m room,
  4 x 4 desks, lockers), `lush-school-exterior` (4: brick front, entrance steps, forecourt, path, trees).
  Measured in the engine (2026-12-12): floor under every mark within 1 cm, Liam 2.0 m against Lush doors of 2.31 m,
  classroom ceiling 3.41 m and 8.3 m wall to wall, living-room ceiling 3.56 m; first-camera brightness 48 (living room),
  55 (classroom) under `Daylight`, 102 (school) under `Blue Sky Day`.

Studio sets below are read-only and load as they are. Saved camera count in brackets.
- **Town and city**: `downtown` (33: cafe, restaurant, bakery, bookshop, market, skyline flat), `suburban` (33, night town,
  tests only), `winter-square` (5), `itlay` (6: harbour, alley, beach), `waterfront-balcony` (3).
- **School**: `school` (29: whole building, hallway, lockers, gym, lab, theatre, gate), `cafeteria` (8),
  `school-restroom` (6).
- **Rooms and shops**: `barbershop` (5), `glam-nails` (4), `home-bathroom` (4), `hospital` (4), `jail` (6),
  `sound-stage` (8).
- **Nature**: `mountain` (17: lake, waterfall, summit, campsite), `forest-land` (8, snowy), `beach` (14), `river-bridge`
  (8, storm), `river-dam` (7).
- **Transport**: `plane-cabin` (6), `subway-carriage` (5), `subway-carriage-dark` (5), `subway-exterior` (2).
- **Not in the studio index** (needs a manifest entry before the editor shows it): `apartment-block`, `barber-corner`,
  `corner-store`, `gag-rooms`, `school-shower`.

## Reviewing and retiring sets
- `http://localhost:5230/set-review.html`: every set with a thumbnail, source (ours / lush / studio), the episodes that
  load it, and a Retire box. Ticks save to `assets/sets/retired.json` (`/api/retired-sets` in `vite.config.js`).
  Sets a real episode uses cannot be ticked; test episodes do not count. Retiring deletes nothing and does not yet hide
  a set from the editor or the asset check. The owner can still retire an in-use set by asking (done for `home-dining`
  and `classroom`, both used by ep3, on 2026-12-13); a retired set can always be unticked on the page.
- Thumbnails: `node tools/set_thumbs.mjs [dir ...] [--missing]` (outside the sandbox, dev server running) opens each set
  alone in `sets.html` at its first saved camera and saves `public/set-thumbs/<dir>.jpg`; it holds while the chip is at
  80 °C or more (`--max-temp 90` only when the owner says so for that run). About a minute a set; rerun for a set after
  changing it.

## Rules for changing a set
- A change to a shared set reaches every episode that uses it (table 1). Name them first, then reload each in the editor
  (`http://localhost:5230/?ep=<id>`) and check ground height under every actor and a ray from each camera to each head.
- Keep set ids, marks and positions stable; rebuild under the same id.
- Add new dressing in a builder as a function called last (it shares a random sequence with what comes before).
- Ask before changing any set's lighting; the cottage bake is approved, `Autumn Sunrise` day light stays.
