# Guardians props

Open `guardians-review.html` for the front, three-quarter and top views. The screenshot was captured from the reloaded GLBs. Flat overlays are edge-on in the true top view.

Import `Guardians-school.blockfilm` in Studio to open the episode's School copy. The assembled playground is a separate scene entity beside the front forecourt. The last timeline clip frames it. The individual equipment GLBs can be placed independently.

- GLBs face +Z. See `manifest.json` for authored heights in metres. Set Studio's model height to the listed height to retain the original size.
- At 5× scale, the golden dog's roughly 2.4 m nose-to-tail length becomes roughly 12 m. Studio's equivalent model height is about 9.83 m. The guardians use rigid named GLB transform nodes for body, head, four legs and tail. The cat's sit and stand are separate files with the same node names.
- Translate the desk's `drawer` node along local +Z by up to 0.33 m. At its authored 1:1 size it can hold the toy dinosaur sideways.
- Place `locker-graffiti.png` on a locker door or use the supplied decal GLB as a thin plane. The speech bubble also has a transparent PNG. Add dialogue as a separate text layer.
- Aim the dust and shimmer sprite planes toward the camera. Animate scale and opacity for the burst or reveal. The mirror uses a stylized baked reflection.

From `studio/`, run `node props/guardians/build.mjs` to regenerate the pack, school project and review. Set `GUARDIANS_CHROME` if Chrome is installed outside the default macOS path.
