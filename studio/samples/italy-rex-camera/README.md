# Rex in Italy — camera sample

Open http://127.0.0.1:5210/samples/italy-rex-camera/ with the existing Studio dev server running.

24-second silent browser preview in the Shorts format (a 9:16 frame centred in the window). Six 4-second shots, each at a different Itlay set piece, with Rex walking a short path in every shot. Shots use hard cuts, with movement inside each shot.

1. Piazza crane reveal (fountain)
2. Alley creep up the steps (camera behind Rex)
3. Pier side track
4. Lighthouse snap close-up (lighthouse behind Rex)
5. Mural orbit
6. Café dolly zoom

Press Play, pick a shot, or scrub the timeline. Reuses the current Itlay glTF and bundled preview Rex without changing their source files. The camera math in `camera.mjs` is the local v2 reference: it composes for 1080 × 1920, and the viewer no longer overrides its lens shift. This is an isolated sample, not integration into the Studio camera timeline. No paid generation or video export.

History:
- Codex built the first version (6 shots, all aimed at one point, static Rex, full-window 16:10).
- Claude reworked it on 2026-11-27 after the review in `docs/reviews/itlay-review.md`: 9:16, per-shot set pieces, walking Rex, whip-ins.
- Stills at 8 times are in `docs/map-review/camera-sample/`, with `docs/map-review/camera-sample-sheet.jpg`.
- Rex walks by sliding with a step bob; there is no limb animation.

Before approving a camera sample, play all shots at delivery size and check for shimmering on adjacent surfaces, jumps at cuts, and erratic motion after pause or seek. Give overlapping scene surfaces distinct depths. Keep the camera near plane as far out as the closest framing allows.

Add `?cinematic` to open a 10-second lighthouse study. Rex walks toward the lighthouse while the camera glides forward and rises. Rex stops by 6 seconds, and the camera settles by 7 seconds for a 3-second hold.
