# Episode 11 editing presets • v1

Use **Beat Edit** for a music montage and **Anime Fight** for a narrative fight. These are local source presets layered over the cinematic engine. Keep the film's own cast, story, music and setting. The saved templates capture the original staging for comparison. Copy into a new project before adapting. Preserve owner camera overrides.

## Beat Edit

[Exact timing](beat-edit/timing.json) · [Camera and pose code](beat-edit/perform.js) · [Glow](beat-edit/glow.js) · [Film template](beat-edit/template.json)

- Open on the powered-up portrait after the sky clears. Lock focus on the eyes, then alternate tight face, shoulder, guard, low heroic view, wide stance and side profile. Return to recognisable angles with a slightly tighter radius and new azimuth. Finish back on the eyes.
- 30 fps, 541 frames, 27 shots. Most cuts land every 21–22 frames (about 0.71 seconds). Preserve the five-frame insert at frames 363–367 and the final five-frame accent at 536–540 for the source rhythm. For new music use actual transients, including deliberate short accents.
- Each of the 12 view rows sets target height, radius, azimuth start and end, camera lift, roll and torso turn. Distances use metres and angles use radians. On each beat, travel quickly then glide. With normalized shot time u, use beat = exp(−9u) and move = 0.47 × (1 − beat) + 0.53u. Ease the lens from 48° to 46°, push in, arc, settle the roll and pulse the gold light. Keep breathing, gaze, shoulder and hand motion alive between cuts.
- Call beatShots(template) for the recorded cut sequence or beatShots(template, seconds) for another track starting at zero. Set duration and music separately. The example references the local bed, which is not bundled here. No narration or captions in the montage.

## Anime Fight

[Director](anime-fight/direct.js) · [Rig and walk](anime-fight/body.js) · [Catch and tear](anime-fight/catch.js) · [Film template](anime-fight/template.json)

- Build suspense with slow weight transfer, planted feet, bent knees, raised toe, delayed contact, hip drop and small opposite shoulder motion. Reference approach uses 1.34 seconds per step. Each landing sends out pressure and drains nearby foliage. The escape uses a faster stride.
- Show the threat, target and reaction. Load the upper body over the rear hip, rotate shoulders, keep the other hand guarding and counterturn the head. The torso drives about 0.29 seconds before contact, fist about 0.21 seconds before. Let the extension read, then recover from +0.085 to +0.62 seconds. Re-solve reach for each rig. Use the arm insert, tilted face and fist angle, side contact and wide consequence shots.
- For the intercept, cut instantly to the defender, show fingers compressing around the wrist, maintain contact during the free-hand tear, and allow only one form of the character to appear at once.
- [Radiance](anime-fight/radiance.js) drives darkened face, luminous eyes, scar textures, lights, embers and outward streaks. [Mantle](anime-fight/mantle.js) wraps red or gold energy around the body in 3D. Fade the front to keep faces readable. [Ink](anime-fight/ink.js) adds directional speed lines, flashes and pressure strokes at contact.
- [Weather](anime-fight/weather.js) handles vertical meteor, lightning, debris and plant response. [Horizons](anime-fight/horizons.js) begins with intact clouds, compresses them into a circular drone-shot opening, then separates the orbital cloud banks along a travelling front for the stronger counter. Stagger whoosh, contact, boom and wind. Leave room for the reaction.
- Keep scene-specific effects optional. Remap original shot numbers, actor and prop roles, rig names, grip points and world coordinates before using the full director in another story.

## Integration

[index.js](index.js) exports the two director factories and individual helpers. Use the engine's existing reset, pose, camera and ink hooks. Both templates reference local project assets. The live films remain independent. Check framing, foot plants, wrist contact, cut timing and backwards seeks after adaptation.
