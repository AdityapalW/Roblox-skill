# Assets: check, decide, build once, reuse

For fitted cast outfits, see the [cast wardrobe handoff](../../CAST_WARDROBE_HANDOFF.md).

Two libraries, one list. The studio library (`~/Documents/Youtube-Roblox-Skill/studio/public/`, read-only, read in
place: 377 props, 27 sets) and ours (`assets/` in this repo). `GET /api/props`, `GET /api/sets` and
`GET /api/sets/<dir>` return both; ours carry `ours: true`. An episode names a prop by `id` and a set by `dir` and does
not care which library it came from.

```
assets/
  props/manifest.json      [{ id, label, file, height, size, tags, notes, grip?, triangles, bytes }]
  props/<id>.glb
  sets/<dir>/set.json      { dir, name, tags, notes, lighting, models: [{ file, bounds }], marks, cameras }
  sets/<dir>/<dir>.glb
  art/<name>.png           artwork the owner supplies (see "Artwork")
  src/props/<id>.mjs       the code that builds each one: the source of truth, rerun to change an asset
  src/sets/<dir>.mjs
tools/library.mjs          reads both libraries from disk (used by the dev server and the check)
tools/asset_check.mjs      the asset check
tools/asset-kit.mjs        the build kit
```

## The flow

1. **Needs.** The script stream writes `episodes/<id>/assets-needed.md` (one need per list line or table row; put the
   thing first, then a colon and where it stands or who holds it).
2. **Check.** `node tools/asset_check.mjs episodes/<id>/assets-needed.md` (or `node tools/asset_check.mjs "pizza box"
   "bus stop"`). It ranks the closest props and sets from both libraries by id, label, tags, notes, set name, mark names
   and notes, and saved camera names. `--top 8` shows more, `--json` is for tools.
3. **Decide**, per item, by reading the candidates (the tool's "first guess" is only a word match):
   - **have**: the library id. Check its `height` and `notes` (which way it faces, moving parts).
   - **substitute**: the id, and what differs (colour, size, era, a label on it). Say it to the owner; do not swap silently.
   - **build**: a one-line spec: size in metres (w × h × d), look (colours, 3 to 6 parts), states or variants, and where
     it stands or who holds it and in which hand.
   Sets: a studio set with the right room and a mark near the action beats a new set. Look at its marks and cameras in
   `/sets.html?set=<dir>` before deciding.
4. **Ask.** Show the owner the whole list (have / substitute / build) and wait for an OK before building anything.
   Code-built geometry is free. Anything from a paid service (image, 3D, texture generation) needs its own explicit
   yes with the cost stated.
5. **Build** each "build" item once as a library asset (below). Never as one-off code inside an episode.
6. **Use** it in the episode by id, then **review stills** (a Haiku subagent, playback paused, failures only): scale
   against a character, floating or sunk, inside-out or missing faces, held prop in the hand and the right way round.

## Building

A source file builds a three.js group and ends with one call. Run it with node; no browser, no server.

```js
// assets/src/props/<id>.mjs      run: node assets/src/props/<id>.mjs
import { mat, group, block, box, soft, cyl, plane, writeProp } from '../../../tools/asset-kit.mjs';
const g = group('<id>');
block(g, 0.5, 0.5, 0.5, 0, 0, 0, mat('wood', '#9a6a3a'));          // w, h, d, x, y of the bottom face, z, material
await writeProp({ id: '<id>', label: '…', tags: ['…'], notes: 'Front faces +Z.', grip: { at: [0, 0.1, 0], r: [0, 0, 0] }, root: g });
```

- **Scale and axes**: metres. A character is 2 m tall, its hand block is about 0.25 m wide, a door is 2.4 m, a seat is
  0.55 m high. +Y is up, the front of a thing faces +Z, the base sits on y = 0 and is centred on x and z.
- **Style**: boxes, soft-edged boxes and low-sided cylinders in flat colours, slightly chunky (nothing thinner than
  about 2 cm). Plain standard materials: `mat(name, colour, { rough, metal, glow, opacity })`, roughness 0.85 unless it
  is metal or glass. One name per role; meshes sharing a material are merged, so an asset is a few draw calls.
- **Ids**: a-z, 0-9 and `-`. The kit refuses an id the studio library already has.
- **Rebuild** by rerunning the source file. The dev server reads `assets/` fresh on every request; reload the page.
- **Limits of the kit**: an asset is one rigid piece (no doors that open, no wheels that turn). Make states as separate
  props (`mailbox`, `mailbox-open`) and swap them with `visible` keys.

### Held props

The engine recentres every prop to its bottom centre, scales it to `h` (or the manifest height), and then:
- with no `grip`, the prop's bottom centre sits on the hand point (the end of the arm);
- with `grip: { at, r }`, the point `at` of the model (its own metres, counted from the bottom centre) sits on the hand
  point, and `r` (radians, XYZ) turns the prop in the hand's frame.

The hand frame, with the arm hanging at the side: +Y points up the arm to the shoulder, +Z the way the character faces,
+X to the character's left. The frame swings with the arm: when the arm is raised straight ahead, the frame's +Z points
up and its −Y points ahead. So decide which pose the prop is for, and write the grip for that pose:
- carried at the side (bag, bucket, lantern): handle at the top, `at` = the handle, `r` = [0, 0, 0];
- held out in front or up (torch, trophy, sign, phone): author it upright with its front to +Z and set `r` so it stands
  right when the arm is in the pose the episode uses. Check it with a still in that pose.
An episode can still override with its own `offset` and `r` on the prop.

### Sets

`writeSet({ dir, name, tags, notes, lighting, marks, cameras, root })`. Build around the origin with the top of the
floor at y = 0, and include the ground (a slab well past the camera's view): an empty world has no ground.
`marks` are `{ name: { p: [x, y, z], note } }`, `cameras` are `{ name: { p, target, focal } }`, both local to the set.
More marks can be saved from `/sets.html?set=<dir>` (they go to `sets/<dir>.json`, as for studio sets).

How an episode gets one of our sets (the choice, and why): the engine builds its world through the studio's Python
builder (`tools/build_world.py`), which only knows the studio folder. For a `dir` found in `assets/sets/`, the builder
is given an empty set in that slot and `build_world.py` then adds our model to the finished world file as an ordinary
model entity, placed at authored size (`modelHeight` and position computed from the bounds in `set.json`, because the
stage rescales every model it loads). Nothing in `engine/index.js` or `engine/studio/` changed: marks and cameras come
through `/api/sets/<dir>` like any other set, and lighting, shadows and the grade treat the set as the studio's own.
The world cache key includes our `set.json`, so a rebuilt set is picked up without deleting `.cache/`.

### Artwork

Text, logos, posters, labels and faces cannot be drawn in the kit (node has no canvas, and hand-drawn code art looks
poor). Give the owner a ready-to-paste image prompt with the exact pixel size, transparency, file name and folder
(`assets/art/<name>.png`), and build the asset with a flat panel whose material is named `art:<name>`: it shows a
plain colour until the file exists and the texture after the source is rerun.

## What this approach cannot make well

- **Organic shapes** (animals, plants with real leaves, food that is not blocky, cloth, hair): a blocky stand-in is
  possible (a box tree, a box dog), anything smoother is not. Suggest: search the studio library first, then a
  downloaded or generated GLB added as a prop (a paid 3D service needs an explicit yes with the cost).
- **Detailed artwork** (signs with lettering, screens, posters, product labels): use an art slot and an image prompt.
- **Rigged or animated things** (characters, pets that walk, doors that swing, vehicles with turning wheels): the kit
  exports one rigid piece. New cast and outfits belong to the character stream. Moving parts need separate props swapped
  or moved by keys.
- **Large or dense sets** (a whole street, a school): reuse a studio set. Our sets suit one small place: a yard, a
  stall, a room corner, a stage.
