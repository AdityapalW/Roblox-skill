# Gag Rooms

Original reusable set for a 2 m R6. Build and validate from the repository root:

```sh
node studio/environments/gag-rooms/build.mjs
node studio/environments/gag-rooms/validate.mjs
```

`models.js` supplies geometry, film cameras, actor/prop spots and practical lights. The build uses the shared browser exporter in `studio/props/one-call/environment-build.mjs`, reloads the embedded glTF, saves camera PNGs and `review.png`, runs Studio's own `src/storage.ts` validator, and merges only this set's index entry. It emits `studio/public/environments/gag-rooms/GagRooms.gltf`, `GagRooms.blockfilm` and `manifest.json`. The manifest records exact bounds, cameras, spots, art placeholders, node names, bytes and SHA-256.

The `.blockfilm` contains 4 film cameras and one 4 s shot per camera, plus the lighting preset and practical Point Lights. Camera PNGs were inspected. The glTF is self-contained; no network assets or paid generation are used. Before each serial browser batch, the shared preflight checks macmon and render ownership; macmon is not installed, so chip temperature is unavailable.

Artwork planes read the exact PNG names in `studio/public/art/` at build time, otherwise show labelled placeholders. Re-run the build and validation after art arrives. Animated props can be placed separately from the One Call pack. No cast is baked into the set.

Four corners sit at X = -10.5, -3.5, 3.5 and 10.5 m. Each has its own film camera and actor spot: pink bedroom, orange bedroom, barred prison cell and luxury sundeck. The sundeck is open-sided with a rail and geometric sea/horizon backdrop. The generic moon discs are simple emissive circles, not copied reference artwork.
