# Barber Corner

Original reusable set for a 2 m R6. Build and validate from the repository root:

```sh
node studio/environments/barber-corner/build.mjs
node studio/environments/barber-corner/validate.mjs
```

`models.js` supplies geometry, film cameras, actor/prop spots and practical lights. The build uses the shared browser exporter in `studio/props/one-call/environment-build.mjs`, reloads the embedded glTF, saves camera PNGs and `review.png`, runs Studio's own `src/storage.ts` validator, and merges only this set's index entry. It emits `studio/public/environments/barber-corner/BarberCorner.gltf`, `BarberCorner.blockfilm` and `manifest.json`. The manifest records exact bounds, cameras, spots, art placeholders, node names, bytes and SHA-256.

The `.blockfilm` contains 3 film cameras and one 4 s shot per camera, plus the lighting preset and practical Point Lights. Camera PNGs were inspected. The glTF is self-contained; no network assets or paid generation are used. Before each serial browser batch, the shared preflight checks macmon and render ownership; macmon is not installed, so chip temperature is unavailable.

Artwork planes read the exact PNG names in `studio/public/art/` at build time, otherwise show labelled placeholders. Re-run the build and validation after art arrives. Animated props can be placed separately from the One Call pack. No cast is baked into the set.

The included barber chair has a named swivel `seat`. The silver mirror is a static reflective-looking material, not a rendered mirror; real-time mirror reflections are not implemented. The manifest records the chair and barber acting spots.
