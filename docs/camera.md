# Shorts movement

The user requested copying camera movement from `roblox-short-v2` for now. This is a scoped exception to the earlier no-import rule; it authorizes camera movement only.

## Copied material

- `references/camera-v2.md`: unchanged copy of `/Users/waraichmac/.claude/skills/roblox-short-v2/references/camera.md`.
- `references/shorts-movement.mjs`: camera section only from `/Users/waraichmac/Documents/Higgsfield/roblox-shorts/kit/40_cam.js`, including movement names, target calculation, placement and composition. The identical scalar `ease` function was inlined from `kit/20_r6.js` to avoid importing the rig. No rig code, assets, captions, word-timing helpers, sets or productions were copied.

The user approved this movement as the Shorts baseline on 2026-11-28. Keep its current behavior until it needs revision. The studio runtime is unchanged. This module is not yet wired into its camera inspector or timeline.

## Movement vocabulary

`push`, `pull`, `orbitL`, `orbitR`, `slideL`, `slideR`, `craneUp`, `craneDown`, `rise`, `fall`, `zoomIn`, `zoomOut`, `shake`, `snap`, `snapOut`, `crash`, `whipIn`, `whipOut`, `arcL`, `arcR`, `dollyZoom`, `dollyZoomOut`, `handheld`, `impact`, `reveal`, `trackL`, `trackR`, `creep`.

Keep the source movement timing and strength as the initial baseline. Genre pacing in the copied reference is inherited guidance, not a newly approved hard requirement.

## Integration boundary

The source module uses Three.js and accepts a camera, a shot, and absolute time. Shots use `t0`/`t1`, distance, yaw, pitch, roll, vertical FOV, movement and strength (`K`). Fixed targets use `at`; actor targets expect `headPos`, `height`, `root.rotation.y`, and `T.ry.at`. The studio has a different entity/evaluation interface, so it needs an adapter before actor tracking works.

The copied composition uses a fixed 1080×1920 view offset and caches lead room per shot. Adapt aspect handling and verify deterministic seeking before runtime integration. Most moves also include subtle ambient drift. Whip streaks and flash/black/dip/glitch cuts are described in the reference but their overlay implementations were not copied. Paths to old tests and checks in that reference do not refer to tools installed here.

## Verification

The reference was checked byte-for-byte against its source. The movement section was checked for exact equality with its source, and the extracted module passed JavaScript syntax checking. No playback, render or visual parity verification was performed.
