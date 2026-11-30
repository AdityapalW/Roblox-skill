# One Call reusable props

42 original procedural props for the 2 m R6 studio. Front is +Z; every prop is grounded at y=0. The GLBs contain their own geometry/textures, have no Draco/meshopt, and are each below 1 MB. `manifest.json` records metre height, exact bytes, tags, named nodes and placement notes. The same GLBs and manifest are served under `studio/public/props/one-call/`.

From the repository root:

```sh
node studio/props/one-call/build.mjs
node studio/props/one-call/verify-fit.mjs
node studio/props/one-call/verify-studio.mjs
```

The build follows the Guardians pattern: bundle `models.js` and `review.js` into a standalone HTML page, launch system Google Chrome with Playwright, export each GLB, reload it, check headers/size/resources/nodes, render front/three-quarter/top views, then write the manifest and merge only this pack's index entry. `one-call-review.html` opens offline. `one-call-review.png` is the full inspected contact sheet. Focused vehicle, clock and hair cards are saved separately.

The shared `build-support.mjs` checks `macmon pipe -s 1 -i 500` before every browser batch, refuses a measured temperature >=80 C, and refuses an existing active `Rendering` owner. It temporarily records its own render row and removes it in `finally`. macmon is not installed on this machine, so temperature is reported as unavailable; this is not a thermal guarantee. Batches run serially. No video encoding, paid generation or asset downloads are involved.

## Assembly and animation

- Clock digit panel origin: `[0, 0.11, 0.176]` relative to the alarm clock. The clock's `digit.mount` node is at the display centre; each panel is grounded independently, so its origin sits 0.18 m below its digit centre. Red and amber panels are separate GLBs. Screen on/off are paired GLBs with `screen.on` / `screen.off` materials, both under the `screen` node.
- Wheels: rotate the wheel group about local X. Truck `door.side` hinges about Y at its front edge; `hatch.serving` hinges about Z at its upper edge. Bus `door.front` hinges about Y. Bus front is +Z.
- Bus panes: `window.1.left` through `window.10.left`, and the corresponding `.right` nodes, are separate top-level groups. `shell` and `interior` are independent; the floor and six rows of paired seats belong to `interior`. The 12 passenger seats are 1.66 m wide for a 1.57 m R6; stage sitting poses. Driver station is at the front. The aisle is intentionally narrow; this is a stylized rescue vehicle.
- Grill: `rollers` is the assembly; `roller.0` … `roller.6` are the individual spin pivots (local X). Chair `seat` swivels around Y. Trash-can `lid` hinges about X at the rear rim. Clear bin interior is approximately 1.73 × 1.0 × 2.0 m.
- Hair: hide the actor's own hair and attach to the Studio head anchor, with `modelHeight: 0.225` and local Y offset `+0.035 m` for a 2 m actor. Other actor heights need proportional scaling. The 0.47 m inner width and 0.46 m inner depth were checked against Liam's head using Studio's actual `Rig.anchor('head')`. See `hair-fit.png` / `hair-fit.json`. The mesh is grounded for library import rather than authored with its origin inside the skull.
- FX face local +Z and are unlit/emissive or alpha geometry planes. Shot code must orient them toward its camera; glTF has no automatic billboard behavior. Rotate `ripple-ring` about X by `-PI/2` for a water surface; position its origin to account for its grounded plane centre. Animate scale/opacity for rings and splashes, downward translation for rain. The debris sprite is also planar.
- Emissive candle/lamp meshes do not cast practical light by themselves. Add editor Point Lights where needed. `flame`, `bend`, `trunk.left` and `trunk.right` are independent FX/acting nodes.

Three.js GLTFLoader sanitizes punctuation in imported node names. Match exported names with `THREE.PropertyBinding.sanitizeNodeName(name)` when locating nodes at runtime. The manifest lists the exact names stored in the GLB.

## Artwork

`kit.js` provides `artSlot()`: every slot names its intended `studio/public/art/<file>.png`, uses that PNG if present at build time, or exports a plain text placeholder. `build-support.mjs` embeds local PNGs into the browser bundle. Rebuild the affected props and sets after artwork arrives; existing GLBs never need an external image URI. No artwork is synthesized by these builders.

Used by this pack: `newspaper-front-page.png`, `kid-poster-1.png`, `kid-poster-2.png`. Used by the four associated sets: `corner-store-sign.png`, `apartment-plaque.png`, `happy-10th-bunting.png`, `lemonade-empire-logo.png`, plus the kid posters. Export limits cap textures at 512 px for props and wardrobe and 2048 px for sets.

## Verification and integration

All 42 final GLBs reloaded in Chrome, their 126 stills were inspected, the served copies match byte for byte, and the haircut has a separate real-rig fit check. `verify-studio.mjs` uses the existing localhost:5210 server in an isolated Chrome context: it places Corner Store through the Sets tab, adds Liam and Jessica through Characters, and selects blue star pyjamas and the floral dress through Outfit. It checks readiness, errors, failed requests and Studio project validation, then saves a screenshot and small review project. It does not restart the server or access Claude's browser profile.

Not verified: continuous vehicle/hinge animation, final episode shots, every wardrobe combination or cross-base clothes transfer, user creative approval of the supplied art. Node-level animation/hiding and automatic FX billboarding still need shot code or editor support from Claude. All assets remain subject to the user's creative review.

See `HANDOFF.md` for exact model sizes, every node name and the complete created-file inventory.

The seven art PNGs arrived during delivery and were embedded in the final affected props and sets. Bunting and lemonade logo materials preserve transparency. The final newspaper GLB is 572,648 bytes; all props remain below 1 MB. The alpha modes and PNG dimensions were checked directly in the exported glTFs.
