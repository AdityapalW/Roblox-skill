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
- Final cut speed: 1.4x (house preset; a cinematic episode renders at 1.0x, section 21). Render with the fullest look (section 8).
- The owner may hand an asset to **Codex** to improve (ep4: the graveyard "lantern garden"). When they say import it, take
  Codex's version as it is and fit the episode round it: clear collisions with what is already placed, check flicker and load
  time. Do not rebuild it.
- ep11 (owner, 2026-12-18): "you just write a first skeleton draft of the script, dw ill edit the parts the fight and scenes". When asked for a skeleton, write a short one and mark the fight and scene beats for the owner to edit. My reading, not the owner's words: the loop map and Fable cold read were left for the full draft, and this applies to ep11 only; ask before assuming either elsewhere.
- **Last check before voice and render: flicker** (owner, ep4: "one last check for flickering then voice it and render it").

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
- **Every location gets lived-in detail** (owner, ep4): grass on the ground, flowers, green bushes, a post box outside a shop,
  posters in shop windows, planters, an A-board, fallen leaves in autumn. Put it where the shots actually look. Asked twice for
  "a lot more grass and bushes" in the graveyard: dense and overgrown, not a few tufts.
- **Graveyards** (owner, ep4, from two reference photos): weathered stones (lichen, rain streaks, worn carving), ivy climbing
  them, white roses in grave vases and pink flowers at their feet, fallen leaves, long uncut grass and bushes between the rows,
  tall dark cypress trees and an obelisk behind, and **a lot of fog** (thick, but the subject stays readable).
- **A space seen through a doorway must read** (owner, ep4 landing: "looks flat", then "widen them"): dress it (picture, rail,
  lamp, furniture) and move the person in the doorway to one side; a wider lens alone shows no more of it.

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
- ep9 (owner, 2026-12-15): "i want to see the body in snow". When a story's twist is a body, show it: build it as a posed static model (half buried, frozen), not the actor rig lying down.
- ep9 (owner, 2026-12-15): "lets skip fable for this run": the Fable cold read was skipped on the owner's small script changes (draft 3b). Ask per run; it is not dropped for good.
- A character named in a line should be the one on screen, or nobody should be.
- **Children are visibly smaller** (owner, ep4 "yes, shrink them"): a 13-year-old at 0.9, an 8-year-old at 0.8, set with a
  `scale` key at time 0 (the cast entry's `scale` does nothing).
- **No beard on a minor role** unless the script needs one (owner, ep4, the shopkeeper: "I don't like his beard"; bruno was
  recast as ellis).
- **Movement is checked frame by frame before showing** (owner, ep4: "I don't like the characters' physical movement"): no
  walking on the spot, sliding, pose pops, crab-walking, floating or sunk feet. Two people walking together are never in step
  ("should be random like real life"). Shoe soles a shade darker than the shoe.
- **Nothing in the set may pass through a character in frame** (owner, ep4: the swing's legs crossed the kids). Restage or
  move the camera.

## 6. Words and pictures must agree
- Before the voice is made, read every descriptive line against what is actually on screen. In echoes three lines were
  wrong: the Echo was never under a bedsheet, the road was never mud, and "waving with no wind" played over moving grass.
- Describe things as they look. The Echoes are "tall grey shapes, thin as dead branches", because that is the model.
- When they disagree after the voice exists, change the words (section 1).

## 7. Sound
- Every effect on screen has a sound: lightning, a falling star, an impact, wind, grass, a rattling car, a door, steps.
  Do a full sound pass on every episode without being asked, then let the owner tune levels.
- **Every visible action gets its own real sound, on the exact frame of contact** (owner, 2026-12-21, approved from the study in
  `skill/notes/god-built-that-study.md`). Before placing sound, list the visible actions from the script's verbs and the staged
  shots; each one gets a sound.
  - **No whooshes on camera moves.** My reading: a thing that really moves air (a cape, a thrown object, a wing) may keep its sound.
  - **Ambience only when the scene has a visible source for it** (rain, a crowd, a fire), at the levels below.
  - No music unless the owner places it, and every sound under the narration (both below).
  - Before showing a draft, play it muted and then with sound; any action that feels weightless gets a sound or a better one.
- Sounds must be the real thing, not a stand-in: a whistle is a whistle (not a music-box note), crickets are crickets
  and they stop on the line that says they stop.
- New effects are made in code (`tools/make_sfx_echoes.py`), free, and named in `engine/audio.js`. For crush videos the
  owner makes them with ElevenLabs instead (2026-12-22): prompts and levels are in `skill/crush-shorts/SKILL.md`.
- **No background music loop unless the owner places one** (owner, 2026-12-16, ep9: "remove the background sound first of all"). An episode
  with no `sound` entry gets the engine's default `background_loop`; every episode file sets `"sound": { "music": null }` until the owner
  chooses music. Sound effects tied to events stay.
- **The narration stays on top** (owner, ep7: "too loud on some parts where it's disrupting the narration, especially crowd
  sounds, those are annoying"). While a word plays, judged in the speech band (300–3400 Hz) of the editor's mix: crowds
  15 dB under the voice, other beds (drones, wind, steps, bells, fire) 10–12 dB under, short sounds 3 dB under. Thunder and
  impacts keep their weight: they may reach the voice for up to 0.3 s, so cut them 8 dB at most. Keep a file's own rise
  between its cues (the aura drone louder than the ambient ones, the crowd's roar over its murmur). Music I place sits 10 dB or more
  under the voice; music the owner placed is his call: report where it covers words, then leave it if he says so (ep7:
  he kept his uploaded song at −12). Effect files peak
  near 0 dB while the voice sits about −25 LUFS, so starting levels are low: crowds about −32, beds −26 to −28, a drone
  under a whole line −13, a whoosh or cloth −18 to −24, thunder −10. Measure before showing:
  `python3 episodes/ep7/qc-mix.py <id>` (add `--render` for the render's mix).

## 8. The render
- 1.4x (house preset only; cinematic is 1.0x, section 21), 1080 wide, "better lighting and glow": look `max`, quality `Cinematic`, rim 0.8, env 0.7, daytime bloom 0.22.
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
8. Lead is Liam, in his own hair and clothes (section 10).
9. Sound pass done: every visible action has its own real sound on the frame of contact, no whooshes on camera moves, ambience only with a visible source, muted-then-sound check done, and every effect under the narration while words play (section 7: crowds 15 dB under the voice)?
10. Test render checked before the full one?
11. Frame-by-frame movement audit done (walks, seats, slides, nothing passing through anyone)?
12. Every location dressed where the shots look (grass, flowers, bushes, signs, posters)?
13. Flicker check done (no surface sharing a plane with another; rendered test clip clean) before the voice and the render?
14. Does the script follow the modern story arc (section 13): 70 in the first 5 s, a 90 spike by 15 s, stacked peaks, no mid-video climax, an ending that peaks, twists or loops? Is the arc map shown with the script?
15. Has a Fable subagent cold-read the narration with no context of the film (section 14), and are its findings shown with the script?
16. Camera (sections 15, 17, 18): house moves only, person close-ups no nearer than 2.4 m with fov 44+ (framing defaults: script notes, "Frame wide by default"), hands and props inside a medium shot, `qc-face.js` run with no face covered, no owner-edited shot overwritten, Camera tool offered at the first review?
17. Does everyone on screen show a feeling in pose and face in every beat, at full strength (section 17)?
18. Dark transformation (section 16): unlit black, glowing eyes from the first black frame, replacing the face?
19. Does everything a line or Visual note names happen or show on screen (section 19): every action verb, every worn or held thing?
20. Clip audit run (`qc-clip.js`, cast limbs only): nobody through furniture? Big bodies and blows measured the ep6 way (lessons.md, "ep6 rampage": point hash against the set, blow measured to touch, then a recoil)?
21. Every opening a camera can see leading somewhere, added ground matching the set, no two named people on screen looking identical (crowds in wide shots excepted)?
22. Every effect starting at its source, shaped like the real thing, and checked in motion?

## 10. The recurring lead (owner, 2026-12-12)
- **Liam is the channel's recurring character**, so viewers recognise the videos. The narrator-lead of every episode is Liam: cast id `liam`, his **own** hair and clothes (no library `hair`, no `outfit`), named Liam in the script. Other roles rotate as before.
- ep4 was changed from "Cal" to Liam for this. When a reference's lead has another name, rename them Liam.
- ep9 (owner, 2026-12-15): when the story makes Liam a knight, he wears Codex's **knight leader** (`episodes/ep7/knight-leader.md`: look-ep7-commander plus the plume helmet, wolf mantle and cape) instead of his own clothes. The helmet covers his hair. Asked: "well use knight leader from codex". Narration stays first person (owner took my recommendation).
- ep11 (owner, 2026-12-18): "Liam from Ep:8": the lead wears ep8's Liam model (cast glb /episodes/ep8/cast/liam/liam.glb). "Dax from ep: 7" and "knight from ep 8" named things those episodes do not have (ep7's bully is Bran; ep8 has no knight): when the owner names an asset by episode, check it is there and say what was used (same lesson as section 23).
- ep11 (owner, 2026-12-18): "why arent u using the old man strong and angry": when a character has an approved strong or transformed model, use it where the script wants power or anger (the hook here), instead of acting it on the weak model. My reading: ask before assuming it for the story's own transformation beat.
- ep11 (owner, 2026-12-18, storyboard notes): a demon or monster is at least 1.5x a person; a big arrival is shown (it falls from the sky, crashes, the ground shakes, trees are pushed back), not narrated; a punch has anticipation (draw back, then throw) and real contact; a heavy creature walks with weight in every step; a threat darkens the world like a storm and its defeat clears it; the owner asked for ground shake on impacts (overrides section 15 for those beats); a knocked-out body does not move.
- ep9 (owner, 2026-12-15): Liam keeps the knight leader helmet on all episode ("liam dont take helmet off"). Stand-ins are not used: every placeholder in the asset list is built new ("the stand in will be build new too").

## 11. Light on the suburban autumn set (owner, 2026-12-12)
- Keep `Autumn Sunrise` as it is for day on `suburban-autumn`. A warmer, more orange version (`Sunset` light plus a warm grade) was tried on ep4 and rejected: "old lighting was better". Ask before changing an episode's light, and show a before/after first.
- 2026-12-12, later: the owner accepted **baked light** for the cottage bedroom on ep4 (`look.fx.bake: 1`, `look.fx.tone: 'agx'`) after seeing a before/after of the bedroom by day and night and one street shot. The day light on the street stays `Autumn Sunrise`.

## 12. Horror references keep their horror (owner, 2026-12-13, ep6)
- A first ep6 draft swapped the reference's sickness for cold and softened the ending (the creature warmed the mother). The owner: "make it more horror like the reference", keep the sickness, "maybe do like plague".
- When a reference is horror, keep its premise and its level of dread unless the owner asks otherwise; change the creature, names, props, places and wording, not the fear. Still no blood or blades on screen, and nobody lying down (section 5).
- **Exception, ep9 (owner, 2026-12-15):** "no i want this to be gore, for adults". ep9 is an adult episode: the knight's wound bleeds on screen and the snow round his body is red. The no-blood rule still holds for every other episode unless the owner says so; ask per episode, never assume.

## 13. Scripts and story timing follow the modern story arc (owner, 2026-12-13)
- The owner gave `writer/modern-story-arc.md` for every video's script and story timing: start at 70 (no setup in the first 5 s), spike to 90 by 15 s, stack small peaks to the end, no climax in the middle, never end on a summary or a calm restatement of the rule.
- Each script comes with an energy map `episodes/<id>/arc.md` (script notes, section 3c), and staging follows it: the most striking frame first, a reveal on each peak, no 5 s flat stretch.
- No invented numbers for a spike. Keep the narrator's voice; cut and reorder rather than adding filler.
- (2026-12-15, ep9) The owner re-sent the arc method with the ep9 story: "write the script like this". Every script is given an explicit arc-edit pass before it is shown: the edited script with beats timestamped, a before -> after energy map, then cuts and risks.

## 14. Fable cold-reads every script (owner, 2026-12-13)
- The owner: "ask fable to critique the storytelling without any context of the film and ask which parts confused it and werent explained properly or it felt not flowing and should be fixed".
- Give a Fable subagent the narration only: no premise, visuals, staging or reference. Save its answer as `episodes/<id>/story-critique-fable.md` (script notes, step 4b) and show the findings with the script. The owner decides which fixes go in.

## 15. Normal camera movement only (owner, 2026-12-14, ep7)
- The owner, on ep7's anime-style camera (whips, crash zooms, shakes, orbits, vertigo zoom, handheld, Dutch roll, long-lens close-ups, worm's-eye angles): "the camera work is so bad, just use the normal camera movement".
- Use the house moves only: `push`, `pull`, `creep` (K 1), horizon level, fov 34 or wider, camera no lower than a slight look up. A genre's camera grammar (anime and the rest) does not override this; the white `cut: 'flash'` on a hit is an edit and may stay.
- (ep7, same day) "too many close ups of wrist, it's hard to tell what's happening with the scene, try zooming out the camera more for better context": a hand, wrist or prop on a hand is shown in a medium shot of the person (waist up, ~3 m, fov 46) or a two-shot, not an extreme close-up. Keep tight inserts rare.
- (ep8, 2026-12-15) "i want cinematic camerawork". Asked on 2026-12-17 whether the staged draft is how he wants "cinematic" to look, the owner answered "Yes, keep going" (approves this camera reading for ep8; it is not an approval of the stand-in props, Luna's model, a voice or a render). The reading: the Red Dragon grammar by purpose (studio kit/cinematic.py) inside this section's limits. Establishing shots wide (fov 52-56) with a slow lateral slide or a crane only on the two big reveals; story beats near-locked at eye level (push K 1); emotional beats at fov 44, 2.4 m or more, `creep`; walks tracked from the side; one 180° line per scene; foreground layers (door frame, shoulders, stools); `look.fx.dof: 1`; visual rhymes (the opening and closing share a frame). Still no whips, crash zooms, shake, orbits, Dutch, vertigo or handheld. Inserts: one per episode where the words must be read.

## 16. A dark transformation is a true silhouette (owner, 2026-12-14, ep7)
- "I want his character to go pitch black (like not even the light reflect) and have the purple aura and glowing white eyes", with a fixed camera on his full front for the beat.
- Use a cast double with `"silhouette": "#000000"` (engine, opt-in: drawn unlit, so exposure can lift the background while he stays black); effects and eyes are separate glowing props. Hold one fixed shot (`K: 0`) on the full body when the owner asks for it.

## 17. Direct the feelings, not just the narration (owner, 2026-12-14, ep7)
- "I'd like to see much more arm and body gestures and facial expressions explaining things (not just the narration) ... there's almost no premise of how the town people, priest and Bran feel."
- Every beat: each person on screen shows a feeling with a pose and a face. Fear climbs in steps (look up / worried → step back → recoil → duck → kneel), staggered 0.1–0.2 s, each person their own way. The hero stays calm until the line that names his anger.
- No arms over faces (avoid cover, facepalm, think, reach, lift, pointUp on faces we need); person close-ups at 2.4 m or more, fov 44+ (`qc-face.js` audits it).
- When a character flies or towers, a camera just under him looking up (owner-asked exception to section 15).
- Power-ups (owner's reference: anime "old man" power showcases, study in episodes/ep7/ref-anime/powerup-study.md): stillness first; then a flash; power shown through the world (cracks, rising stones, flickering lamps, colour arriving at the impact); one reaction cut; the eyes; the anger on his face; end on the aftermath. Few, longer shots.

## 18. The owner places cameras himself (2026-12-14, ep7)
- The editor's Camera tool (button "Camera" / C) lets the owner move and turn any shot camera with a Blender-style gizmo. A shot marked `"edited": true` is the owner's: never overwrite it. Every stage script keeps edited shots when it regenerates episode.json (ep7/stage.mjs shows how). Ask before changing an edited shot's camera.

## 19. What the owner had to send back in ep5, ep6 and ep7 (merged 2026-12-14)
Collected from the owner's own messages in those three sessions. Each rule is here so it is right in the first draft.
Detail and numbers are in `skill/lessons.md` under the same episode.

**What a line names must happen on screen**
- Every verb in an action line is shown literally, my reading of (ep6: "show the giant actually picking up the person, ripping the house roof"). A grab shows the pick-up; a torn roof shows the roof coming off. Check this at staging, not only before the voice (section 6).
- Anything a line or a Visual note names is built and visible from the camera's side in the first draft (ep5: the pink slipper, the water that misses).
- A worn thing is coloured into the outfit, and taking it off shows the new state (ep5: "her shoes should go skin color for the feet she took the sliper of from no?"). Script notes, "Casting".
- Two named people on screen together never look identical (ep5: "Is both the grandmas wearing the same dress"); crowds in wide shots are the exception. A role with no job wears the actor's own clothes.
- A worn object reads from the front too: backpack straps start beside the neck and angle out to the sides (ep5: "the strap going straight whereas it should be angled to the sides").

**Big bodies, blows and action**
- A rampage or chase is one readable route, one act per beat, agreed with the owner before staging (ep6: "messy and all over the place, orchestrate it better").
- A big body never passes through set objects: route it round them, or they bend, shake or break with a sound (ep6: "why is it going through the trees, the tree should bend and shake").
- A blow is measured to touch, then recoils to suit the material, with a sound (ep6: "it need to hit and have recoil like hitting a stone").
- After bringing a standing figure's arms in, check a front view: hands must not meet in front of the hips (ep6: "why is the giant standing up like he's holding his crotch"; ±0.3 on the giant, not ±0.6).

**Effects look and move like the real thing** (adds to section 4)
- An effect from a held tool starts at the tool's tip and follows its angle (ep5: "the hose isnt spraying water").
- A liquid is one continuous body first, drops only as extras (ep5: "the water still looks like sparkles, build the stream").
- A hit or a miss is shown across the frame, never along the camera's line (ep5: "remove it hitting nana").
- An animated effect model plays its own animation; check effects in motion, not in stills (ep7: "why isnt his lightning moving… it shouldnt be static"). Prop key `clip`.
- ep7's lightning: "more glowing and blue illuminated" (prop `tint` plus `flash` light cues). My reading: lightning is bright blue-white by default.

**Acting and the dark transformation** (adds to sections 16 and 17)
- Feelings are played at full strength (ep7: "the all army knights should kneel down harder"); a kneel stays at lean 0.65 or less so it does not read as lying down.
- The glowing eyes are there from the first black frame and they replace the face: normal eyes, brows and whiskers hidden (ep7: "as soon as the grandpa's black his eyes should be glowing white not later"; "glowing eyes should be a separate facial expression… on top is kind of messy").

**Camera**
- Describing camera fixes in words failed on ep7 ("I'm describing the changes to you and you're not picking it up properly"; "you are not able to direct this properly"). Offer the Camera tool at the first review (section 18), and get sections 15 and 17 right before it.

**Sets**
- Every opening a camera can see leads somewhere (ep5: "room door is not leading to hallway??"); section 2 covers dressing what is seen through it.
- Added ground matches the set ground beside it: sample the texture's average colour (ep5: "too lime green make it the rest of the yard color").
- My reading: an episode on a set that has an approved look starts from that look (ep5: "improve lighting like ep 4 did").

**Sound**
- A song or humming that the script mentions is heard, as an eerie motif in a horror episode (ep6: "add sound effect especially scary eerie song the mom sings").
- The owner edits music himself in the editor: several audio clips, uploads and crossfades are there (ep7: "theres no way to add another audio"). My reading: never delete files he uploaded.
- My reading: when a new sound takes over a role, remove the placeholder that played it (ep6, the horn; the session was unsure what the owner meant).

**Working with the owner**
- When the owner says "that's it", make only the change asked and touch nothing else (ep7: "just make the lightning more glowing and blue illuminated thats it"). My reading as a general rule.
- My reading: before each staging pass, look for sets, props and faces added since the brief and use the ones that fit (ep6: the owner pointed at new Codex assets three times).
- My reading: pop-up pills take a colour that fits the episode (ep5: the owner asked to change the green boxes; pink was used).

**Left open, not decided here:** the house preset's render speed (1.4x in sections 1 and 8, against 237 ÷ the take's wpm in lessons.md; the owner said 1.4x for ep5), and whether the Fable review is skipped on fix passes the owner directs (said for single passes on ep6 and ep7). Ask.

## 20. Everything looks as realistic as possible (owner, 2026-12-15)
- The owner: "even though i know this is roblox skill, i want everything to look as realistic as possible".
- Applies to every episode and every asset: sets, props, materials, light, weather, effects, movement and sound aim for the real thing, not a cartoon or toy version. When choosing between a simple stand-in and a realistic build, propose the realistic one.
- My reading: the characters stay Roblox-style blocky figures (that is the format); everything around them, and how they move and react, is what gets real.

## 21. The cinematic preset (owner, 2026-12-17, ep9)
- The owner: "let's save this video and a new preset of videos, name it cinematic preset, because I feel like the other ones were like a bit cartoonish, but this one I need the movement to be as realistic and cinematic as possible, and no need for this one to be 1.3x the other, especially the narration too. It doesn't need to be as fast as the other ones were."
- ep9 is the first cinematic episode (`"preset": "cinematic"` in its episode.json). Full rules: `skill/notes/cinematic-preset.md`.
- A cinematic episode renders at 1.0x, with the narration at the narrator's natural pace (budget `wpm: 165`), and is never re-cut with Reference style. The 1.4x speed and 237 wpm pace in sections 1 and 8 and in lessons.md are the house preset's.
- Movement as realistic and cinematic as possible: steady walks, a camera that follows the path, weight on every action, and light set per shot. Review it in motion before showing.
- (2026-12-17) "Yes, restage Episode 9 using Codex's cinematic kit... Every camera movement should have an emotional purpose. Keep the 2:20 runtime for now. Render a short preview reel of these four sequences before rendering the full episode. Review the actual motion, not just still frames. If the engine cannot achieve a particular shot, document the specific limitation for Codex instead of settling for a weaker alternative."
- My reading: in a cinematic episode, Codex's approved low tracking camera (about 0.9–1 m high, 54–58°) and his recipe cameras override section 15's "no lower than a slight look-up" limit; the owner asked for them by name. Section 15's ban on whips, crash zooms, shake and handheld still holds.
- A preview reel of the hard sequences (720 wide, 24 fps, one render at a time) comes before any full cinematic render.

## 22. Landscape films for every episode (owner, 2026-12-17)
- The owner: "I want this chat to be about making the landscape videos for all of the episodes we have. For that,
  there's a couple things I like you to fix. First of all, remove the captions. Second of all, I want the lighting to
  be cinematic. And also… I guess, leave the camera movement as is for now. I'll come back to this though. I'll
  circle back."
- Every episode gets a second, **16:9** version beside the portrait one. The portrait film stays the master: no
  episode file changes and no portrait export is overwritten.
- **No captions at all** in a landscape film. **Cinematic lighting** on every landscape picture (the `landscape`
  bundle in `engine/looks.js`, named that way because "cinematic" already means the episode preset and the per-shot
  block). On-screen graphics (head numbers, pills, banners, titles) stay; only the caption words go.
- **Camera movement stays exactly as it is.** The owner will revisit it. Do not retime, reframe or re-block a shot for
  landscape; report what the wider frame exposes and leave it.
- How to preview and render one, what changed in the code, and the known limits: `skill/notes/landscape.md`.
- The owner, same day, on the repo as a whole: "this is a collaborative effort. There's 3 AI agents working in this
  repo, so I want everything to be clearly defined so anybody can pick up whenever they want. It's not only for this
  chat. I like that to be for all of the chats." So every change gets its notes and pickups written for whoever opens
  the repo next, Claude, Codex or anyone else, without being asked.

## 23. The ep9 village memory and Greywater (owner, 2026-12-17)

- **The first memory moves to the fantasy village set, out in the open fields.** The owner: "for the village scene,
  let's use the fantasy village set we have, the one we used in episode 7. They shoot it out in open fields where
  there's like flowers and stuff." Episode 7 is `star-square-town`, a night square; the fantasy village with open
  country is `fantasy-town`, which episode 6 used. Asked which he meant, he chose `fantasy-town`. **When the owner
  names a set by the episode it appeared in, check the episode actually used it before restaging on it.**
- **Liam wears the knight armour in the memory, not the farmer outfit.** This follows section 10: when the story makes
  Liam a knight he wears Codex's knight leader. My reading, not yet confirmed by the owner: the armour is fitted to the
  adult rig at x1.08, so the memory's apprentice is staged at adult height and `h` dropped. A short `h` inside that
  armour reads as a child in armour.
- **A costume change can invalidate approved blocking, and the blocking must then be re-measured, not eyeballed.**
  Swapping the 1.54 m apprentice for the 2.07 m knight left his left hand at y 1.267 against the sister's 0.733 — a
  0.70 m gap, so the ribbon she "ties" was never touching him. Three still-review passes called it wrong without
  finding the cause. Measure the rig (hand anchors, mesh centres, the part being touched) whenever a character's size,
  costume or set changes under an approved pose.
- **A held prop rides the hand anchor, which is not the hand you can see.** On the knight leader the left-hand anchor
  sits 0.15 m from the visible hand, so a band offset only along the arm lands beside the arm. Solve the offset against
  the armour's own measured axis; and size a wrap larger than the plate it wraps (the vambrace is 0.401 x 0.409 across)
  or it disappears inside it.
- **The sister wears villager clothes; her hair stays.** "Make her wear something a villager would wear. Hair is fine,
  that's okay for the girl." Note for future casting: the library has **no medieval villager look**. The ep7 "sweeper"
  cuts (`look-ep7-liam`, `look-ep7-grandpa`) are a municipal uniform with a service badge, snapped pockets, laced boots
  and a carried gather; everything else in `engine/wardrobe-catalog.js` is modern dress. `look-judge` recoloured, with
  `accessory: ''`, is the only plain long robe. A proper villager look is worth building.
- **Greywater is revisited.** The owner asked for "a war like knight fight, like a war scene where knights are charging
  at each other", and confirmed it fills the reserved second memory. The long-standing "Greywater stays blank until the
  user revisits it" line stays in the pickups until the scene is actually staged.

## 24. Greywater became an ambush, from a reference video (owner, 2026-12-17)

Within hours of approving the knight charge the owner replaced it: "instead of this being like it currently is, how
about we make it an ambush scene? I'll provide you a video, just follow their choreography and scene." The reference
was a 12 s YouTube short (LmxL5xJcpt4). Lessons worth keeping:

- **When the owner sends a reference, watch it frame by frame before designing.** `yt-dlp` + `ffmpeg -vf fps=3,tile`
  gives contact sheets that can be read in three images. The Python `yt_dlp` module is not installed but the binary is,
  at `~/.local/bin/yt-dlp`, so the watch-video skill's URL mode fails and the binary has to be called directly.
- **What the owner wanted from the reference was its restraint, not its content.** Eight of its twelve seconds are
  stillness; the violence never arrives on screen. That is the note to carry into any future action scene here.
- **The owner then inverted it**, and the inversion is the real story decision: "I want to show the knight's point of
  view too, them getting shot, and then Liam's point of view too, seeing his friends getting shot. But if possible,
  show him dodging the arrows with his sword too... that would give him more like a strong character and build up to
  the scene where he fights the dragon." So **Liam is the ambushed, not the ambusher**, the memory is the men he loses,
  and he gets a competence beat. It pays off the next narration line, "I'd counted their faces", which was already in
  the script.
- **The owner accepted a longer runtime for it**: "I know this means that this would take longer than the time
  allotted, but I feel like we should." The slot went 12.5 s -> 20 s and the film 163 s -> 171 s. Do not trim this
  scene back to fit the old 2:20 target without asking.
- **Ask for a changed script when the scene changes.** The owner offered it unprompted ("You can edit the script likely
  to match this too"). Here the existing lines already paid it off, so only the pause length changed.

## 25. Episode 12 (owner, 2026-12-18)
- **"no pitch"**: asked to pitch story directions for "an extension of ep 7", the owner stopped it and gave his own story. My reading: for a sequel the owner has in mind, ask for his story first rather than pitching; this run only, ask elsewhere.
- **Episode numbers can be loose**: "the knight from episode 8" meant Episode 9's knight leader (ep8 has no knight). Asked, he confirmed "ep 9 knight leader". Same lesson as section 23: check the named episode actually has the thing before building on it.
- **Physical power, not magic weather**: "no frezing, his one stomp could shake houses etc, the lamp went out, but garndpa is unimpressed". A show of strength reads through the world (houses, windows, lamps), and the hero's power is shown by how little he reacts.
- **Hook rewrite**: "In this town everyone is scared of my grandpa, even the ring knights knelt". The sequel opens on the reputation, not on the old rule line.
- **"skip the cold red build me first draft"**: the Fable cold read was skipped for draft 3 (as on ep9 3b). Per run, not dropped for good.
- **A big creature on a landmark** (owner, ep12, with a reference image of a dragon gripping a tower top): "can the dragon sit on top of a tower like this, then the knight jumps off him". Use the set's tallest structure as a perch for the reveal, and let the rider's exit be a long drop into the square (it sells his size and the stomp).
- **A villain bigger than the cast** (owner, ep12): "make the knight visually larger than the normal robox cast like 1.3X". Actor `scale` key at time 0 (the knight leader is already 1.08, so 1.2 gives 1.3x); scale his held props with him and re-solve every hand contact.

## 26. Episode 11 (owner, 2026-12-18): everything asked for in the script/staging chat
Owner's words in quotes; "my reading" marks an interpretation. Detail and the measured fixes are in `episodes/ep11/PICKUP.md` and lessons.md (2026-12-18 · ep11).
- **Skeleton first, owner edits the action**: "you just write a first skeleton draft of the script, dw ill edit the parts the fight and scenes". Mark fight and scene beats for the owner; the loop map and cold read wait for the full draft (my reading).
- **Assets named by episode**: "Liam from Ep:8, Dax from ep: 7 ... the knight statue is knight from ep 8 posed in cement color". Check the asset exists in that episode before using it; say what was used when it does not (ep7 has no Dax: Bran was used; ep8 has no knight: the ep7 knight leader was used).
- **Hook**: "In this world, everybody laughed at the old man until the demon came." plus "a shot of him angry in the beginning to get the viewers hooked".
- **Use the strong form for power**: "why arent u using the old man strong and angry". A character with an approved strong or transformed model shows it where the script wants power (the hook), and the story pays it off ("yes transform": he transforms at the catch). At the end he "Stays strong".
- **Statue details**: the sword in cement too; the statue replaces the fountain for this episode only (hide the set node per episode, never edit the set).
- **Props sit where the action needs them**: the cane on the bottom step at his right; the bully picks it up and throws it ("show him picking up the cane and throwing it away"), and the words follow the picture ("grabs ... and throws it").
- **Held props**: "the cane should be held from the end out, not toward the arm like, perpendicular sword": give long held props a grip at the handle. A thrown prop must never pass through the ground.
- **Clothes must not break when sitting**: "fix the old man's robe while hes sitting". A sitting character's legs bend at the knee and the clothes drape over them.
- **How the owner directs**: a storyboard page with stills per shot and a notes box (episodes/ep11/storyboard/) worked; the owner wrote shot-by-shot notes there and gathers reference clips for fights.
- **Shot-level notes (sequences 4-7)**: no birds, a drone shot of the town and its nature; the demon arrives like a fiery missile, crashes, the ground shakes, trees are pushed back, he walks out of the dust with menace in every step; storm clouds that the owner can actually see darken the world and the last punch clears them; the demon is at least 1.5x a person; from below for "high and mighty"; the camera just behind his horns; Dax in a junior guard outfit with NO helmet; the punch has anticipation (recoil, then throw) and real contact, the face turns, the body lodges in the ground, the ground shakes, the knocked-out body does not move; the old man stops the punch with his arm, keeps the grip while the demon struggles, Liam steps back, he tears the robe and grows; the demon gets scared and gathers all his strength; his hit sends a shockwave that shakes trees and pushes everyone back but not the old man; the demon tries to run; one punch clears the storm, the demon disintegrates, a crater.
- **Voice**: narration in the house Liam voice; the grandpa speaks his own lines in a "deep male mascular" voice (Flint). "no more edits in the videos needed" closed the picture.
- **Never undo another agent's cuts**: "you edited codex's cuts 😠". After voicing (or any timing change) check that every shot still plays as the other agent built it; fix only the one thing asked ("for just that scene dont edit anything else").
- **Restore a camera when asked**: "restore" brought back Codex's shot 42 camera over the owner's earlier Camera-tool edit.
- **Effects must look right under the scene's light**: "the lighting is hitting the aura waves wrong", "theres shadows on some auras ... from 46 scene to 49" (cause not found in this chat; the owner was asked to point at it).
- **Presets**: the owner had Codex save `skill/presets/ep11-v1/` (Beat Edit, Anime Fight). Anime Fight is the default for every fight (project CLAUDE.md).
- **An ending with a consequence you can see** (owner, ep12 storyboard notes): the bow and the coin hand-back were cut for "grandpa punches the stomach of the knight and send him flying though the houses and town breaking everything and breaking the ground beneath them (like the image)". The reference: a gouged trench of broken rock. My reading: the final blow's damage is shown in the world (trench, smashed walls, dust far off), not narrated.
- **Storyboard notes, ep12 (owner, 2026-12-18)**: the hook shows the hero's power at once ("show him in his aura angry mode"), not his humble side; cut a beat that only explains ("remove" the "just a sweeper" shot); a feat is shown in the world, not told ("instead make the ground shake"; the coin flicked "at hyper speed toward the tower which eradicated the tower and dragon, make this shot longer"); and a weapon fight gets its full ritual: the sword drawn, raised, struck by lightning, then caught bare-handed and crushed. He lifted the no-blades rule for this episode.
- **He sends storyboard notes in parts**: the first paste had only the last sequence ("i forgot to copy all"). My reading: after applying a paste, list which sequences had notes and ask whether the others are coming.
- **Ep12-HG and the ZeroForge camera skill** (owner, 2026-12-18): "create me a new film Ep12-HG using this camera movement skill". The owner's skill (episodes/ep12-hg/Camera-SKILL-HG.md): see what you hear (the named subject on screen by the word), and move, don't cut (one travelling camera; cut only for a jump in time or place, a gag, or a move too fast to follow). My reading: this replaces the house camera for that film only; ask before using it on another episode.

## 27. Episode 13 (owner, 2026-12-20): the crush short from a pasted outline
Owner's words in quotes; "my reading" marks an interpretation. The outline, the drafts and the cold reads are in `episodes/ep13/`.
- **"keep draft A"**: shown a tightened draft of his outline (A), an offered fix (B) and three cold reads that all found the hook contradicting itself, he kept A as written. The cold read informs; the owner decides, and a kept script is not reopened.
- **"Liam from Ep 8"**: the lead wears ep8's Liam model (`/episodes/ep8/cast/liam/liam.glb`), as on ep11 (section 10).
- **"Outlines"** (answer to "house captions, or the outline's 5 to 9 words per beat with a bold top third hook line?"): this film uses the outline's on-screen text, not the house one-word caption. My reading: for this film only; ask elsewhere.
- **"No music for now"**: `sound.music: null` (section 7 unchanged).
- **"long for the script to complete not necesserality 34s (house pace)"**: the length is whatever the approved script takes at the house pace; do not pad a script to hit an outline's stated length.
- **"yes, and use Camera-skill-HG from last ep"**: (yes = the answer to my question 5 as a whole: the outline's whip pan and tight sleeve close up are allowed, and so are bent arms and hand contact for the sleeve grab, the pocket slip and the pull closer) and the camera follows `episodes/ep12-hg/Camera-SKILL-HG.md` (see what you hear; move, don't cut). Second film the owner has asked for it on; still ask before using it unasked.
- **"No original script"**: the outline is not taken from an existing video, so no source comparison is owed.
- **"your choices"** on the smaller calls (whiteboard shown or not, the "sudden silence", genre). My reading: it covers those calls and casting from the library; it is not an OK to build, generate or download assets.

- (ep13-d, 2026-12-20) A character can have her own voice next to the narrator: "use jessica but make her sound younger" (ElevenLabs Jessica, pitched +3 semitones, my reading of younger). A request for a "sexy" voice for a school-age character was declined and a playful one offered instead; he accepted. Splice a second voice into the paid narrator takes instead of re-voicing the narrator (episodes/ep13-d/voice-maya.py).
- **ep13-d captions (owner, 2026-12-20, "one word at a time then render"):** after seeing the phrase captions ("Outlines") on the voiced film he asked for one word at a time. `look.captions` went from `outline` to `classic` (the house one-word caption). My reading: with a voice, he wants the house one-word caption; the `outline` preset stays in the engine, unused.
- **ep16 captions (owner, 2026-12-21, "and one word on the screen at a time"):** asked again, this time on a silent draft that copied its source's phrase captions. My reading: use the house one-word caption from the first draft, even when the source or outline shows phrases, unless he names another style.

## 28. Episode 18, Claude's version (owner, 2026-12-21)
- **"yes camera HG is good"**: HG camera confirmed for this episode. Still ask on others.
- **"can you make the eight packs scene shirtless so its better"**: a muscle gag is played shirtless on the model itself, not as blocks over a shirt.
- **"add slightly ambaiance as well"**: this episode has a quiet place sound per scene. My reading: this episode only; section 7 stands elsewhere.
- **"imporve the lighting for all the scenes to make it more realistic, add manicured grass for garden scene"**: gardens get a mown, edged lawn and clipped hedges, not wild tufts.
- **"make mia's dialogues baby pink"**: Mia's spoken words are captioned baby pink (`#ffb6d3`), the narration stays white. My reading: captions, this episode only until he says otherwise.
- **"remove all these shoe's bottom is flickering for liam"**: no two surfaces may share a plane. Cause: Liam's hidden body mesh ends level with his red soles. **Rule (owner, 2026-12-21: "dont fix the everywhere, but add it to rules for future episodes"):** every new episode casts Liam from `episodes/ep18-claude/cast/liam.glb`. Existing episodes that load `episodes/ep8/cast/liam/liam.glb` still flicker and stay as they are unless he asks. Before a render, scan for it with `episodes/ep18-claude/build/flicker.js` (run in the headless page). After a render, run `episodes/ep18-claude/build/video-flicker.py` on the file: it caught grass blades twinkling (a double-sided thin blade shades black on its back; give both sides the same upward normal).
- **"fix the weak spots you listed"** became these staging rules: a door kick is seen side-on with the leg held in the open doorway, never hidden by desks or a closed door; a walk or march is about 2 m/s; a rescue is seen from the side with the rescuer backing toward safety and both holding on; in a grab the far hand reaches, so neither face is covered; seated pairs get a bench without armrests between them; night scenes keep faces readable.
- **His environment prompt**: each effect must have a job in the scene, or say so and skip it; code-made, no downloads; same camera before and after; at least 40 fps; list what was applied, what was skipped and why.
- **"start from scartch dont use codex's stuff"**: when he asks for Claude's own version, use nothing from another agent's draft except the approved script.

## 29. Episode 19 (owner, 2026-12-21): the "weirdest questions" remake
- **"i dont like the first scene of her flying"**: the hook had the girlfriend leaping through the air into a hug. My reading: in an everyday story the opening stays grounded; no airborne entrances.
- **"Use script A"**: shown his own script lightly trimmed (A) and a rewrite (B), he kept his own.
- **"make maya, mia from ep 18"**: the girlfriend is Mia (cast `jessica`, `maya` portrait, her own ep18 clothes).
- Bent arms for the hug, the hand-hold and setting something down: "make them and better". Morning mist in the cemetery: yes. My reading: this episode only.

## 30. "One Hundred", long form (owner, 2026-12-21)
- **"couple things change the mom to some other cast memeber"**: Mom went from `jessica` to `helena`. He gave no reason, and has not yet said whether Helena is right.
- **"ude the HG camera skill and dialogue animation skill"**: both confirmed for this film. Still ask on others.
- **His environment prompt, second time** (first: section 28). It now comes with a fixed method: lock one camera, plain version first, ten keywords in order, a before/after picture after each, 40 fps or better, then plain against final with what was applied, skipped and the frame rate.

## 31. "One Hundred", level 100 (owner, 2026-12-22): what professional means to him
- **"use white haired laura instead"** (for Mom): read as the approved white-haired model with Laura's face, `characters/semi-professional-fit`. Not confirmed by him yet.
- **"the cinematicism and the coloring is still way off... professional quality"**, said of a draft with every check green. Judge full-size pictures and movement, never the check list.
- **"a lot of the times in this film the crowd moved together, which looks very AI slopish. Each person should get their own individual movement"**: never use the engine's `crowd` props as they are (copies in one pose). Everybody in a crowd has their own place, clothes, size, mood, gaze and timing; news travels through them; `episodes/one-hundred/crowd.js` and `crowd-plan.mjs` do this.
- **"run multiple sub-agents... search online for references... what looks mediocre and AI slop"** and **"elaborate my prompt into a detailed prompt"**: when he gives a feeling instead of the jargon, write it out as a brief first (`episodes/one-hundred/LEVEL-100.md` is the model), research, build, then have fresh eyes judge.
- What made the difference, for every next film: turn the camera fill light off (`fx.fill` flattens every face); light from lamps, windows, moon and sun that are really there; painted faces must take light (a lit material), or eyes glow in the dark; focus on the person the shot is about; true blacks; wet ground that mirrors lamps; rooms behind windows; one palette per story beat.
- **"the hat sitting too high"** (2026-12-23, the mayor's top hat): it was perched on the hair with a hand's width of hair under the brim. A hat is worn: the brim sits at the hairline, a little hair shows under it, the crown covers the top of the head. Look at a new hat from four sides and from above, on the wearer's own hair. Here that is 0.14 above the head joint.
- Offsets written on a prop's `hold` key do nothing in the engine (only the prop's own `offset` counts), so things sit inside the palm unnoticed. Look at every held thing close up; `episodes/one-hundred/hands.js` makes the keyed offsets work.
