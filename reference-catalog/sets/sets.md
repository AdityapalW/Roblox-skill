# How the reference sets are made, and how ours compare

Made 2026-12-10. A study only: nothing was built or changed. Three readers went through 12 wide or empty frames from
each of the 25 videos (`sets/wides/R01..R25.jpg`, with each video's location labels in the matching `.json`) and
wrote one section per video: `sets-R01-R08.md`, `sets-R09-R16.md`, `sets-R17-R25.md`. The three wrote independently
and agree on almost everything below. Scale numbers are by eye against a character in frame.

## The recipe the references follow

1. **Few real places.** A video has 4 to 9 real locations, although shots were labelled with 20 to 40 different
   names. One main location carries 35 to 65% of the shots.
2. **One place, many looks.** The same street or room comes back in day, dusk, night, rain, fog and snow by changing
   sky, light and colour, not by building again. Rooms are recoloured or redressed (wallpaper, rug, table) to pass
   as other rooms.
3. **Tight shots hide how little is built.** A close-up of a door, a wall, a floor or a prop stands in for a whole
   place. Background blur, shooting through a fence or doorway, and rooftop-only aerials do the same job.
4. **Exteriors are a street, a square or a forest floor built along one axis:** a corridor or ring of facades. A few
   videos (R02 to R05, R14 to R16) show a full town from above. Whether the unseen sides exist could not be told.
5. **Interiors are three-walled corners** (a bed corner, a table corner, a door) shot from one side. The fourth wall
   and the ceiling are almost never seen. No video has a walkable house.
6. **Depth is three layers, every time:** a foreground object (step, barrel, bench, pole), characters and one or two
   buildings in the middle, then a row of repeated houses or trees fading into haze, dark blue, black or an orange
   tint. Real fog is rare; the fade is mostly colour.
7. **Repetition:** a town is 3 to 6 building designs recoloured and repeated, plus one lamp post, one tree, one
   fence section, one barrel and one string of bunting or lanterns copied along the street.
8. **Surfaces:** building walls are flat colour with a few lines (clapboard, timber). The ground carries the one
   strong texture (cobbles, flagstones, planks, brick). The newest-looking videos (R15, R16, R23 to R25) use more
   realistic materials and visible shadows.
9. **Dressing is light:** 2 to 4 small things in a room, 3 to 8 in a street. Only festival and market scenes reach
   10 to 25.
10. **Light comes from inside the set at night:** lit windows, lanterns, lamp rows, string bulbs, fire, with glow,
    often plus one coloured "hero" light. By day it is just sun and sky with soft shadows.
11. **Sky:** a plain gradient with a few clouds; stars or a moon at night. The distance is closed by a treeline,
    low hills, a wall of buildings, fog or black.

Scale, in character heights (a character = 1):

| Thing | Size |
| --- | --- |
| Door | 2 (houses), up to 3 or 4 for gates |
| Interior ceiling | about 3 |
| House, 2 to 3 storeys | 3 to 6 (up to 8) |
| Lamp post | about 3 |
| Street or square width | 4 to 6, up to 14 for a main square |
| Table, sofa, counter | about 0.8 |
| Picket fence | 0.6 to 0.8 |

## How ours are made

- **Where they come from:** 27 sets in the studio library (`studio/public/environments/`, about 1 GB), read in
  place. They are detailed imported or studio-built models, each with saved cameras (2 to 37 per set) and, for some,
  named marks to stand on. Six rendered today are in `sets/ours/`.
- **Our own, code-built sets** go through `writeSet` in `tools/asset-kit.mjs` into `assets/sets/<dir>/` (one merged
  model, marks, cameras, a default lighting name). None exists yet.
- **An episode** names one or more sets; a set or a shot can carry its own lighting and grade.

| | References | Ours |
| --- | --- | --- |
| How much is built | facades along one axis, three-walled rooms | full places: Suburban, Downtown, Itlay and Winter Square are whole streets or squares you can turn around in |
| Detail | flat walls, one ground texture, 3 to 6 repeated buildings | more detailed than most references (Itlay has shutters, balconies, a working fountain) |
| Places per episode | 4 to 9, one dominant | test episodes use 1 or 2 |
| One place under many lights | the main trick | possible (per-set and per-shot lighting) but our night and golden looks do not match theirs yet (`lighting/lighting.md`) |
| Dressing | 3 to 8 small props per street frame | sets come dressed; adding more means placing props per episode |
| Light from the set at night | lanterns, lit windows, glow | sets have lamps (Suburban street lamps); glow strength is a look-session question |
| Old-town street, the references' most used place | in every video | `itlay` is the closest we have: a cobbled square with a fountain and a stepped alley with bunting, but its houses are pastel with shutters, where the references are timber-and-plaster market streets with lanterns |
| Marks to stand on | not applicable | missing on half the sets: 14 of 27 have none, including Itlay, Downtown and Winter Square |
| Scale | door about 2 characters | not measured here |

## What this means for making sets

- We are not short of built places. The references get by with far less geometry than we already have; what they
  have and we lack is the same place at night, at dusk and in golden light, and that is lighting work.
- A new location does not need a new set first. The cheapest reference tricks are a tight insert (door, sign, floor)
  and a redressed corner of an existing room.
- If a set is ever built in code here, the reference recipe is small: a ground plane with one texture, 3 to 6
  building fronts repeated along one side or both, one lamp post and one tree repeated, 3 to 8 props, and a far row
  that fades to the sky colour. Given how the code-built hair turned out, a look test of one such street should
  come before any batch.
- The practical gap on our side is marks: Itlay, Downtown and Winter Square have saved cameras but nowhere named to
  put a character.
