# Camera framing in the 25 reference videos

Made 2026-12-10. I read "camera preset composition" as framing presets (how big the character is in frame and
where they sit), not the saved camera positions each set carries. Pace and the mix of camera moves were measured
earlier and are already applied by the editor's Reference style button; `PLAN.md` lists framing as the part not
applied. Nothing in `engine/` was changed.

## What the numbers rest on

Two sources, and they do not fully agree:

- **Hand labels on 300 shots** from the earlier analysis (`reference/analysis/framing`): shot size, angle, number of
  characters, subject side, head height. A reader judged each frame by what is visible. This is the source for the
  size mix.
- **Head boxes on all 3,115 shots** from this scrape. They are rough boxes drawn by a cheap reader. Their centres
  agree with the hand labels (head 40% down the frame in both; subject mostly centred in both), so I use them for
  placement. Their widths do not agree with the hand labels (they imply far fewer close shots), so I do not use them
  for size, and I dropped an earlier table and a "how sizes change at cuts" figure that were built on them.

A first version of this file also named the sizes wrongly. In a tall 9:16 frame a head a quarter of the frame wide
is already a head-to-feet shot, not a waist-up one. The table below is corrected, and the distances were checked by
rendering (`preset-check.png`: at 4.6 m the feet sit at the bottom edge).

## Size mix (hand labels) and our distances

| Size | What you see | Share of shots | Our `dist` (m, 40° lens, head 40% down) |
| --- | --- | --- | --- |
| close | the head fills the width | 9% | 1.2 |
| medium close | head and chest | 10% | 1.6 |
| medium | head to waist | 16% | 2.3 |
| medium full | head to knees | 23% | 3.3 |
| full | head to feet | 6% | 4.6 |
| wide | the place, small figures | 21% | 7 to 16 |
| insert | an object, no character | 15% | depends on the object; not measured |

`dist` is geometry, not a measurement of the references: our cast head is 0.45 m wide, so its share of the frame
width is 1.10 / dist. Rendered check: 4.6 m, 6.9 m and 9.2 m gave head shares near 0.25, 0.17 and 0.12.

## Rules

- **Knees-up is the workhorse** (23%), and three shots in five show the character at waist-up or wider. True close-ups
  are under one shot in ten.
- **Centre the subject.** About half of all shots have the subject in the middle, a fifth to the left, under a tenth
  to the right, the rest have none. Our camera's default (`frame: "auto"`) pushes the subject onto a third with lead
  room; `frame: "center"` matches the references.
- **Head 40% down the frame.** `frame: "center"` already puts it there.
- **Characters per shot:** one 43%, two 25%, none 22%, three or more 10%. In two-shots the heads sit near 27% and
  72% across (from the head boxes, 353 shots).
- **Angle:** eye level 74%, low 14%, high 11%.
- **Background blur** in about 4 shots of 10, and something in the foreground partly covering the frame in 1 of 4.

## Presets

`shot-presets.json`: one entry per size with the fields an episode shot already accepts (`dist`, `frame`), what the
size shows, the share to aim for (they sum to 1) and the moves to pair with it, plus the rules above. It is data
only: nothing reads it yet. Wiring it into the Reference style button (`engine/style.js`, the main session's file)
would mean choosing each shot's `dist` to hit the size mix and switching `frame` to `"center"`.

Not done: checking the presets on a real set with the shot checker, and a measured distance for inserts.
