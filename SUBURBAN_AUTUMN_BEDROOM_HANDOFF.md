# Suburban Autumn cottage bedroom

The cottage bedroom is physically staged on the second floor of the east-side Suburban Autumn house at street coordinate Z = 9. The original Suburban Autumn exterior and its other bedrooms come from the Studio library. The sash looks directly onto the neighborhood through a cut in the matching upstairs window. The right casement is staged open.

## Stage it in an episode

Use the existing `suburban-autumn` set ID for the street and cottage bedroom. The world builder automatically places the bedroom model upstairs in that house. The alternate room also remains available at its original standalone ID `suburban-autumn-cottage-bedroom`.

- **Integrated cameras** — `Cottage Bedroom · Doorway wide`, `Cottage Bedroom · Window and bed`, `Cottage Bedroom · Open window`, `Cottage Bedroom · Bedside dialogue`, `Cottage Bedroom · Quilt insert`.
- **Integrated marks** — `cottage_doorway`, `cottage_bedside`, `cottage_window`, `cottage_bed_edge` and `cottage_pillow`. The latter two are for seated and lying poses.
- **Placement** — The room is roughly 6 m by 5.7 m with about 2.25 m at the sloped edges and 3.3 m in the center, sized for the standard 2 m cast. Staging coordinates and camera targets in Suburban Autumn are transformed automatically. Cut from an exterior to the room; use the doorway for interior blocking. The exterior stair route is not staged.
- **Textures** — Original procedural oak grain, wallpaper paper grain, blue curtain weave, bedding and quilt fabric. The artwork slot textures are embedded in the room model. The reference photos are not embedded.

## Rebuild

From the new Roblox skill folder:

```sh
python3 assets/src/sets/cottage-surface-textures.py
python3 assets/src/sets/cottage-window-cut.py
node assets/src/sets/suburban-autumn-cottage-bedroom.mjs
```

The generated set manifest contains the placement transform. `tools/library.mjs` supplies placed cameras and marks, `tools/build_world.py` stages the room, and `vite.config.js` includes the room metadata in the world cache key.

The window cut is derived locally from the original Studio model. The new skill loads this variant when it places the bedroom; the upstream map files stay untouched. The sash is fixed in its open position.
