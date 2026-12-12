# Dead Town set handoff

The project-local set ID is `dead-town` and the existing episode that uses it is `echoes`. The city and crater rebuild uses the same continuous map and ground coordinates. The exported manifest carries all 21 original marks and nine original cameras. Eleven review cameras were added.

## City

The original fence and central route lead between two damaged apartment blocks. Recessed window openings, pane fragments, concrete staining, ivy cascades, roof growth, curb weeds, layered rubble and overgrown vehicles provide detail near the street. Additional blocks behind them supply a skyline. The new flooded service lane east of the main street is a separate shooting angle within the same city.

- **City · Overgrown avenue** for street-level scale.
- **City · Flooded service lane** for standing water and vegetation.
- **City · Rooftops** for the larger district.

## Fence, approach and forest

The breach at x = 0 is a jagged hole with clipped and curled wire ends. Twin tire ruts and scattered grass replace the rectangular dirt apron. The forest track also fades into the ground. Relief, grass and rock sit beside the existing staging route. Additional textured foliage, five tiers of low-poly distant trees and layered mist fill the horizon. The flooded city lane has its own glossy ripple texture.

Three parked vehicles use the user's existing Range Rover Sport and Cadillac Escalade GLBs from Studio's Red Dragon prop library. The set generator preserves their geometry and retains their existing textures in separate placed GLBs with dulled paint and dormant lights. Saplings and overgrowth are part of the Dead Town scenery layer. No episode or shared vehicle asset was edited.

- **Fence · Cut wires** for the crawl-through opening.
- **Fence · Tire tracks** to check grass and worn ruts.
- **Forest · Into the mist** for the wooded depth.
- **City · Buried car** for a close review of the rooftop sapling and reused Range Rover.

## Crater

The rim and bowl now have an irregular rocky profile, warm eroded soil, grey strata, moss and scree. The far-side water sits lower than the original staging floor. At the north approach, the `rim` and `slope` marks have their original grades. The floor centre at `[0, -2.5, -75]` stays dry for the separate hut prop with its door facing +Z. The shorter forest continuity pass keeps the path, clearing, character gaps and tree-free space at the rim.

- **Crater · Eroded rim** for a low approach across the bowl.
- **Crater · Bowl overview** to show the pool and dry staging area together.

## Atmosphere

The gallery opens under the existing Autumn Sunrise preset for low backlight. Local transparent mist collects at street level, over the flooded lane, between the forest trees and below the far rim. Echoes keeps its own episode lighting and shot timings.

## Echoes atmosphere and Wish Hut

The saved **Dense forest** preset uses distance fog in the wooded zone. Near figures stay visible and far figures dissolve into the fog. In the set viewer, **Forest fog → Off** removes the dense layer and restores ordinary lighting haze. In Echoes the town set opts in with `"fog": "dense-forest"`, and a shot can override it with `"fog": "off"`. The crater reveal shot explicitly turns the dense layer off. Baseline wisps remain part of the set dressing. The preset feathers out at the forest boundaries so the city and crater retain their visibility.

Bracken, grass and shrubs hug the forest path and tree roots. The crater's shaded pool wraps across the far side and both flanks, leaving the centre and entrance approach dry. The turquoise surface is emissive and three small practicals light the banks.

The fieldstone hut with wet slate, chimney, warm leaded glass and lanterns replaces the draft `hut` prop under the same ID. `hut-door` is still a separate prop and the pre-existing 1.10 × 2.20 m swing and story action keys are retained. The set gallery stages both props for review. **Crater · Wish hut and pool** is the combined angle. **Crater · Glowing bank** is a closer view across the water.

## Hut material revision

The hut now uses irregular split-face masonry, shallow lime mortar, localized moss, and finer mineral grain. Roof slates are thin, staggered and chipped, with three muted textures. The existing timber door retains its dimensions and hinge location. A read-only second opinion was followed by same-angle Clear Day and Blue Night checks. All material maps are procedural and embedded in the prop GLBs.

## Regenerate

From the Roblox project root, run `python3 assets/src/sets/dead-town-textures.py`, then `node assets/src/sets/dead-town.mjs`. City geometry and shared foliage helpers live in `dead-town-city.mjs`. Crater geometry lives in `dead-town-crater.mjs`. All twelve procedural textures are embedded in the environment GLB. The separate hut and door have their own embedded materials. Vehicle model copies are written alongside it. For the revised hut and door alone, then run `node assets/src/props/echoes-hut.mjs`. Echoes keeps all existing shots, prop placements and animation keys.

Draft story props are tracked in `episodes/echoes/assets-needed.md`. The Ferris wheel axle remains at `[10, 7.6, 0]` for the separate turning wheel prop.

## 2026-12-11: no Ferris wheel
The owner removed the Ferris wheel. The wheel stand, the `wheel` mark and the "Wheel from the street" camera are out of `assets/src/sets/dead-town.mjs`. Do not add them back; keep the low wall at x -7.2.
