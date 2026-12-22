# The owner's design rules

Everything the owner decided or asked for while making `echoes` (2026-12-11), written as rules for every later episode.
Read this before writing an asset list, before staging, and again before the sound pass and the render.
Each rule is the owner's own call unless it says "my reading". Where a rule was learned the hard way, the fix is given.
Add to this file whenever the owner corrects a draft; do not wait for the end of the episode.

## 1. How we work together
- I make the first draft of everything, fast. "If you can't get the asset right, just put something lightweight." The
  owner then improves assets under the same ids, so keep ids, marks and positions stable.
- One reusable set per world, built to be used again in later episodes (echoes: an abandoned, overgrown city with a
  forest and a crater). Offer a new set when the library has nothing with the right mood.
- The owner reviews in the browser editor, with sound. Give a free local draft voice first; the paid voice comes on a yes.
- The owner prefers changing the **script** over changing the **scene** when the two disagree. Re-voicing only the
  changed chunks is fine once the owner has said so; say the character cost.
- If the owner dislikes a piece, remove it completely (prop, its stand in the set, its marks, cameras, sounds and lines).
  The Ferris wheel went this way.
- Final cut speed: 1.4x. Render with the fullest look (section 8).

## 2. The world must feel big, old and lived-through
- **Never shoot a whole film in one spot.** Move round the set so the viewer believes it is large, even when it is not.
  Give general narration lines to other corners (the set's named cameras are ready-made), put flashbacks somewhere the
  main action never goes, and vary height: street level, rooftops, water level, a rim looking down.
- **Hide the edges with fog.** From the town, the way into the forest should be barely visible. Distance fades out.
- **Everything in a ruined place is aged.** Signs are rusted, streaked, crooked and overgrown. Cars are rusted and dull,
  with dead glass and lamps. Clean paint, clean metal or a tidy board is a mistake. If a line says a thing is rusty,
  broken or overgrown, the thing on screen must be.
- **Abandoned things stay still.** A dead Ferris wheel does not turn. Do not animate a big set piece to add interest.
- **Small details are what sells a place.** Round any hero building: bushes against the walls (some climbing), grass
  tufts, pebbles, small flowers, something that glows, reeds at a waterline, fireflies. A bare floor reads as unfinished.
  Keep the actors' path clear.

## 3. Light and mood
- **Forests are dark.** No sunlight reaches the forest floor, at any time of day. Even at sunrise the forest stays dim,
  cold and misty; the light arrives only when the trees open onto somewhere else. Use that contrast.
- **Hero locations at night.** The opening in echoes was too bright by day; at night the pool and mushrooms glow and the
  windows are lit. Prefer night or dusk for the first image when the place has something that can glow.
- **Water glows.** Still water near a magic place is bioluminescent blue: self-lit, with brighter specks on it and light
  spilling onto the banks (owner's cave reference). It must read as glowing, so it needs a dark frame round it.
- Glow comes from things (windows, water, fungus, a star), not from a washed-out frame. Night shots stay dark and
  readable: lift the subject, not the haze.
- Compose like a film: low angles, foreground silhouettes framing the subject, depth down a street, one clear subject.

## 4. Effects: weight, and the same world as the scene
- **Oomph.** A big moment is several things at once: the effect itself, a burst of light, a camera shake, a sound with
  weight, and things nearby reacting. Lightning is bolt + flash + thunder. An impact is blast + white-out + shake + boom.
- **One strong shot, not two.** One explosion shot was better than two.
- **No rain unless asked.** Thunder and lightning without rain was the choice.
- **Effects must match the scene's light and realism.** Orange solid rings and a fire-tailed rock read as cartoon in a
  blue night and were rejected. Build glow from layered see-through shells in the scene's own colours (cold white, pale
  blue at night), with soft edges, dark dust and thin trails. No hard outlines, no plastic shapes.
- **Invisible forces need a visible form that looks like the real thing.** Wind is a small tornado: a leaning funnel,
  spiral ribbons, dust at the foot, leaves caught in it. See-through, but clearly there in every shot that names it.
  Rings and a column did not read as wind.
- **Physics must be consistent.**
  - If wind shakes a car, it thrashes the grass too: the lighter thing moves more.
  - When there is no wind on screen, nothing blows. Grass moves only while its source is in the shot.
  - A pull has a source you can see, and loose things travel toward it.
  - A line that says "no wind" cannot play over moving grass.
- No flicker. Two faces on one plane shimmer in motion (can rims against can caps). No coplanar faces in any prop.

## 5. Characters
- Do not use `hair-shag-swept` on a lead. The owner liked the short tousled style (`hair-navy-short-anime-tousled`) and
  wants natural colours on a lead: **black or blonde**. Note: `hairColor` only darkens a hair model, so blonde needs a
  light model.
- Characters lying down or asleep look bad on this rig. Show the empty place instead and let the narration carry it.
- A character named in a line should be the one on screen, or nobody should be.

## 6. Words and pictures must agree
- Before the voice is made, read every descriptive line against what is actually on screen. In echoes three lines were
  wrong: the Echo was never under a bedsheet, the road was never mud, and "waving with no wind" played over moving grass.
- Describe things as they look. The Echoes are "tall grey shapes, thin as dead branches", because that is the model.
- When they disagree after the voice exists, change the words (section 1).

## 7. Sound
- Every effect on screen has a sound: lightning, a falling star, an impact, wind, grass, a rattling car, a door, steps.
  Do a full sound pass on every episode without being asked, then let the owner tune levels.
- Sounds must be the real thing, not a stand-in: a whistle is a whistle (not a music-box note), crickets are crickets
  and they stop on the line that says they stop.
- New effects are made in code (`tools/make_sfx_echoes.py`), free, and named in `engine/audio.js`. For crush videos the
  owner makes them with ElevenLabs instead (2026-12-22): prompts and levels are in `skill/crush-shorts/SKILL.md`.

## 8. The render
- 1.4x, 1080 wide, "better lighting and glow": look `max`, quality `Cinematic`, rim 0.8, env 0.7, daytime bloom 0.22.
- Render 15 seconds at 540 wide first and have the frames checked. In echoes that caught a hazy night opening and a pool
  and blast clipping to white before the long render.
- The chip ran hot (88 °C before, 83 °C during). The tool holds at 80 °C; expect pauses.

## 9. Checklist for the next episode
1. Is there a reusable set with the right mood, or should one be offered?
2. Does the shot list visit at least five different parts of the set?
3. Is the forest dark, the hero place at night or dusk, the water glowing, the far end fogged?
4. Is every object in a ruin aged, and every hero building dressed with small things?
5. Does every effect have a burst of light, a shake, a sound and something reacting, in the scene's own colours?
6. Does anything move without a visible cause, or stay still next to one?
7. Does every descriptive line match the model on screen?
8. Lead's hair: black or blonde, not the shag.
9. Sound pass done, with real sounds?
10. Test render checked before the full one?
