# Cast wardrobe handoff

**December 11, 2026 · Codex**

The Character Library in this Roblox project now has 24 fitted wardrobe options based on the owner's front and back reference sheets. Start the app with `npm run dev` and open `/characters.html`. Choose a base actor and select a look under **Outfit**. Use the close view and turn control to inspect cap fit and rear hardware. Existing Studio wardrobe choices are under **Studio wardrobe**.

## Use in an episode

Set the outfit ID on an existing cast member. The same field is supported in a saved `characters/<name>.json` preset. An episode can override the saved outfit.

```json
{
  "cast": {
    "courier": { "id": "noah", "outfit": "look-courier", "at": [0, 0, 0] },
    "artist": { "id": "maya", "outfit": "look-artist", "at": [2, 0, 0] }
  }
}
```

| Group | Outfit IDs |
| --- | --- |
| Everyday | `look-streetwear`, `look-smart-casual`, `look-loungewear`, `look-athleisure`, `look-preppy`, `look-senior` |
| Corporate and service | `look-executive`, `look-developer`, `look-barista`, `look-cashier`, `look-courier` |
| Emergency and medical | `look-police`, `look-firefighter`, `look-doctor`, `look-nurse`, `look-security` |
| Trades and outdoors | `look-construction`, `look-mechanic`, `look-chef`, `look-farmer` |
| Academic, legal and creative | `look-teacher`, `look-judge`, `look-scientist`, `look-artist` |

The reference sheets guided the nurse and judge variants. The beanie, visor, peaked cap, helmets, toque, straw hat, beret and eyewear use fitted geometry with their own trims, seams, mounts and hardware. Specify an explicit library hair only after checking clearance on the exact actor and profile. Fitted caps suppress the base actor's default hair when no explicit hair is specified. Bags, books, scanner, gavel, clipboard and palette that ship with a look follow the arm as wardrobe accessories. Use episode props for objects that need to pass between actors.

## Implementation and checks

- `engine/wardrobe-catalog.js` defines the roster and palettes. `engine/cast-outfit.js` defines garment construction, fabric maps, and headwear and accessory geometry. The app attaches the pieces to the existing R6 joints before setting up elbows. These are runtime wardrobe options, with no standalone GLB exports.
- `engine/index.js` handles the `look-*` options in the renderer. The world builder receives the base cast ID for these looks, while legacy donor outfits keep their existing build path. Multiple roles can wear different looks on the same base. `engine/hair.js` preserves fitted headwear when swapping library hair.
- All 24 loaded in the Character Library. Browser checks also exercised preset save and episode load, a bent-elbow pose, two roles sharing one base and an existing Studio donor outfit. Syntax passed. Vite bundled with `--target esnext`; the default target still fails on the app's existing top-level await.
- Review sheets: [front and back outfits](reference-catalog/cast/review/wardrobe-front-back.png) and [headwear close-ups](reference-catalog/cast/review/wardrobe-headwear.png). Posed production close-ups still need a shot-specific fit check if an episode selects substitute hair, an extreme bend, or a different base than the sample.
