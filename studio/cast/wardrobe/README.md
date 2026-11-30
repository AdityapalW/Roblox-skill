# Reusable outfit-only donors

Build from the repository root:

```sh
node studio/cast/wardrobe/build.mjs
```

Exports 16 donors to `studio/public/cast/outfits/` and writes `studio/public/cast/wardrobe.json`. Both-base looks receive `-men` and `-women` ids; explicitly single-base looks retain their unsuffixed ids. The reviewed front/back sheet is `wardrobe-review.png`; `verification.json` records each GLB's bytes and bone children.

The builder clones the same local rigged bases as `cast/npcs/lineup.ts`, with the same men scale 2.2 / Y offset 1.376 and women scale 0.23. Donors remain in cast authoring units so `src/wardrobe.ts` transfers clothes correctly; the Studio wearer supplies its metre height. Do not independently normalize a donor to 2 m. The first skinned mesh is a neutral `#d8a47f` head. No donor has hair or face children on its head bone. Covered body regions use outfit colours (women materials, men vertex colours), and five non-bone clothing groups are attached in character space to Torso and the two arm/leg bones.

Each GLB reload is checked for skin, skeleton and five clothed bones. Chrome renders 32 front/back views, all inspected. Same-base Studio transfers were also checked on Liam (blue star pyjamas) and Jessica (floral dress). Cross-base transfers, all actor combinations and continuous cloth animation have not been reviewed. The split-free skirt is rigid on the torso through the thigh; leg animation continues beneath it.

The system-Chrome build uses `studio/props/one-call/build-support.mjs` for serial rendering and thermal preflight. macmon is not installed, so chip temperature could not be read. The cast character manifest and character export pipeline are not written or invoked.
