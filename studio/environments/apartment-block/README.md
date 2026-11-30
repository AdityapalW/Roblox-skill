# Apartment Block

Original reusable set for a 2 m R6. Build and validate from the repository root:

```sh
node studio/environments/apartment-block/build.mjs
node studio/environments/apartment-block/validate.mjs
```

`models.js` supplies geometry, film cameras, actor/prop spots and practical lights. The build uses the shared browser exporter in `studio/props/one-call/environment-build.mjs`, reloads the embedded glTF, saves camera PNGs and `review.png`, runs Studio's own `src/storage.ts` validator, and merges only this set's index entry. It emits `studio/public/environments/apartment-block/ApartmentBlock.gltf`, `ApartmentBlock.blockfilm` and `manifest.json`. The manifest records exact bounds, cameras, spots, art placeholders, node names, bytes and SHA-256.

The `.blockfilm` contains 4 film cameras and one 4 s shot per camera, plus the lighting preset and practical Point Lights. Camera PNGs were inspected. The glTF is self-contained; no network assets or paid generation are used. Before each serial browser batch, the shared preflight checks macmon and render ownership; macmon is not installed, so chip temperature is unavailable.

Artwork planes read the exact PNG names in `studio/public/art/` at build time, otherwise show labelled placeholders. Re-run the build and validation after art arrives. Animated props can be placed separately from the One Call pack. No cast is baked into the set.

The third-floor left window has an actually swung-open pane (`window.hero.open`) and a deep ledge. Place the AC at the `acLedge` spot from the manifest: `[-4.8, 7.39, 0.29]` m. The set is exterior only; dark backing planes represent unmodelled interiors. The entrance door is a foreground facade insert. Its scene is not a walk-through apartment.
