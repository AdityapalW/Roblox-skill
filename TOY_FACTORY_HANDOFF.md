# Tick and Tune toy factory

The existing set ID is `toy-factory`. Use it as before in Lullaby or other factory scenes. The six camera names, eight staging marks, and central footprint for the giant music box are preserved.

- The hall has an aged roof, caged pendant bulbs, dark gaps between working fixtures, and warm light over the conveyors against cooler light at the doorway.
- Worn concrete, painted brick, rubber, metal and plush textures are embedded in the GLB. The existing Tick and Tune sign is still embedded.
- New details include bolt heads, roller drives, cable runs, a red status light, scuffed safety markers, and teddy stitching.
- The set manifest supplies seven practical point lights to the episode builder. The set viewer defaults to the local set's authored lighting preset until a preview preset is explicitly chosen.

To rebuild from the Roblox skill folder:

```sh
python3 assets/src/sets/toy-factory-textures.py
node assets/src/sets/toy-factory.mjs
```

The artwork and light fixtures are static. Script any flicker as an episode lighting cue.
