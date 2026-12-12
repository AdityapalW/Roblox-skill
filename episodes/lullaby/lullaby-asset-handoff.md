# Lullaby doll and music boxes

The Lullaby episode uses the revised components through its existing prop IDs.

| Asset | Details |
| --- | --- |
| `lullaby-head` | Sculpted porcelain, amber glass eyes, fine cracks and aged face paint. Preserves the original 0.5877 m head height and independent turns. |
| `lullaby-body`, `lullaby-body-reach` | Aged linen, continuous pleats, apron trim, collar, ruffled cuffs and a worn underskirt. Both retain the 3.24 m neck height and the existing hands. |
| `lullaby-veil` | Draped tulle with an aged floral crown, fitted to the existing dark library hair. The veil remains above the back crank. |
| `music-box-giant`, `music-box-giant-top`, `music-box-giant-top-empty` | Textured indigo lacquer, pressed brass panels, patinated hardware, layered lid rim and reinforced peg fittings. Existing spin center and dancer positions are preserved. |
| `music-box-small` | Grandpa’s walnut box has a velvet-lined lid, brass hinges, a pinned cylinder, a steel comb and a butterfly winding key. The same model is used on Max’s shelf. |

The crank is byte-identical to the prior GLB. The episode JSON retains its existing shots and timings.

## Rebuild

```sh
python3 assets/src/art/lullaby_surfaces.py
node assets/src/props/lullaby.mjs
node assets/src/props/music-box-giant.mjs
node assets/src/props/music-box-small.mjs
```

## Review

[Street reveal](review/street.png), [porcelain close-up](review/porcelain.png), [reach pose](review/reach.png), [factory box](review/factory.png), [spinning dancers](review/dancers.png), [Grandpa’s box](review/grandpa.png) and [Max’s shelf](review/shelf.png).
