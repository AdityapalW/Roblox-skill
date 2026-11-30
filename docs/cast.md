# Cast

Owner: Claude (cast chat) for personality, voice, way of speaking and acting intent. Codex owns rigs, expressions and animation controls (see [For Codex](#for-codex)).
Status: **draft**. **Approved** means the user confirmed it on 2026-11-26. **Proposal** still needs the user's yes. **Kept for now** is the user's own wording for the starter cast: kept, but the looks will be edited.

Related docs: `docs/story-and-direction.md` (brief, tones, retold stories), `docs/script-and-sound.md` (script format; narrator flat, characters acted; caption colours come from here), `docs/continuity.md` (series bible links here for voice and personality).

## What the user decided

| Point | Status |
| --- | --- |
| A **recurring core cast plus guests**: a few fixed characters, and side characters made for each story. | Approved |
| A typical video has **one lead on screen plus a narrator**. | Approved |
| **Liam leads every video and narrates it in the first person.** No separate narrator. | Approved |
| The other core characters (Jessica, Grandma Dot, Rex) **speak short lines on screen in their own voices**. | Approved |
| Look: **classic R6 blocky** (cube head, block torso and limbs, flat face decal; outfits, hair and accessories tell characters apart). | Approved |
| Acting: **big cartoon acting**: exaggerated reactions and comic timing that read at phone size. | Approved |
| Expressions: **face decal swaps plus body acting** (poses, squash and stretch, overlays such as sweat drops). No separately moving eyes or mouth parts. | Approved |
| Starter core: **Liam, Jessica, Grandma Dot, Rex**. | Kept for now ("I'd like to edit their visuals a bit; that will be handled by the cast editor") |
| Liam is a boy, Jessica is a girl. | Approved |
| **"Monotone 0.9"**: a flat read at ElevenLabs stability 0.9 (which lines it covers is the next row). **Whispering is banned** for every voice. | Approved |
| **Liam's voice is high pitched: +4** pitch shift after generation. | Approved |
| Monotone 0.9 applies to **Liam's narration** (`NARRATOR` lines: no tags). **On-screen lines by every character, Liam included, are acted** with emotion tags, but never `[whispers]`. This matches the Script and sound chat's approved rule (narrator flat, characters act). | Approved (the user picked "flat narrator, acted dialogue" in the Script and sound chat) |
| Everything else below: looks, personality details, voice picks, gestures. | Proposal |

## Character sheet format

**Proposal.** Every character, core or guest, gets one sheet with these fields. Keep each field short; the sheet is a quick reference for whoever writes, voices or animates a scene.

| Field | What goes in it |
| --- | --- |
| **ID** | Lowercase id used in scripts and project files (`pip`, `jessica`). |
| **Name and role** | Name, and their job in the story (lead, foil, wild card, rival, guest). |
| **Look** | Skin, hair, outfit, accessories, props they usually carry. Starting values only; the cast editor holds the real values. |
| **Personality** | Three to five words, then one line on what they want and how they get in their own way. Story-facing facts (fears, secrets, relationships) live in the series bible (`docs/continuity.md`). |
| **Voice** | Traits first (age, energy, pitch, accent, texture), then example ElevenLabs voices, ElevenLabs settings, and which emotion tags suit them. |
| **Caption colour** | Colour of their on-screen line captions (narration is always white). Distinct from every other character in the video. |
| **Way of speaking** | Sentence length, pet phrases, what they never say, how they react in a line. |
| **Acting intent** | How big they play, their idle, how they move, how they react when something goes wrong. |
| **Signature expressions** | Face decals this character uses most, including any made only for them. |
| **Signature gestures** | Poses and actions, written so a classic R6 rig can do them (see For Codex). |

## Liam and the narration

**Proposal**, built on the approved decision that Liam narrates.

- Liam's voiceover is the spine of every video: first person, talking to the viewer like a friend ("So that's when I had a plan.").
- In the script format, narration is `NARRATOR` lines voiced with Liam's voice id, read flat (stability 0.9, no tags). Liam's on-screen lines are `PIP` lines in the same voice, acted with tags. Both get the +4 pitch.
- The flat narration against acted on-screen lines is the joke engine: deadpan Liam telling the story, panicking Liam living it. Narration is past tense with asides to the viewer; on-screen lines are present tense, said to other characters.
- The others speak short lines only (one or two sentences) at the hook, the turn and the payoff. Their lines are reactions and punchlines.
- Captions: narration is white (Script and sound, Approved). On-screen lines use each character's caption colour below.

## Starter characters

All four are **Kept for now**. Every look is a starting value for the cast editor, not a final design. Voice picks are **unverified proposals**: the ElevenLabs voice list could not be read from this folder (no API key set up here), so the named voices come from the voiceover skill's notes and must be checked before casting. No audio has been generated.

### Liam (`pip`): lead and narrator

The display name is Liam. The cast ID stays `pip` and the on-screen script label stays `PIP`.

- **Look:** tan skin, short messy brown hair, orange cap on backwards, teal hoodie, grey pants, white sneakers.
- **Personality:** overconfident, scheming, means well, never learns. Wants to be a legend in town; every plan goes one step too far.
- **Voice:** young male, bright, American, read flat. **Pitch +4 after generation (Approved)** so he sounds about 12. Narration: stability 0.9, no tags (Approved). On-screen lines: acted, stability about 0.4, tags `[excited]`, `[proud]`, `[nervous]`, `[shouting]`, `[sarcastic]` (Proposal). Never `[whispers]` (Approved). Example to check: Liam (young, social media).
- **Caption colour:** orange, matching his cap (Proposal).
- **Way of speaking:** short punchy sentences, talks to the camera, overstates everything ("the greatest plan in the history of this town"). Pet line: "Okay. New plan." Never admits a plan failed until the last second.
- **Acting intent:** the biggest actor in the cast. Bouncy idle, leans forward, always moving. When it goes wrong: freeze, slow turn to camera, sweat drop, then a panic sprint.
- **Signature expressions:** smug grin, confident, shocked, panicked (scared with sweat drop), guilty grin.
- **Signature gestures:** "big plan" (one arm shoots straight up, head tilts, lightbulb overlay); hands on hips hero pose; panic sprint (arms flailing straight out, legs fast); slow guilty look to camera.

### Jessica (`jessica`): best friend and foil

- **Look:** light brown skin, the supplied blonde ponytail, blue cropped 98 jersey with one shoulder exposed, baggy black jeans, silver belt, tan shoes, and a studded black bag. Her look review uses the supplied women’s rig.
- **Personality:** cautious, smart, loyal, dry. Sees the disaster coming, warns Liam, gets dragged along anyway.
- **Voice:** young female, low, dry, slightly nasal; the monotone read suits her best. Must sound clearly different from Liam after his +4 shift. Examples to check: a calm conversational female voice (the skill lists Sarah and Matilda as calm). Stability about 0.6 (she is dry even when acting), tags `[sighs]`, `[sarcastic]`, rarely `[shouting]` so it lands when she does. No whispering.
- **Caption colour:** yellow (Proposal).
- **Way of speaking:** very short lines. Pet lines: "No." "Liam." "I told you." Says the obvious thing nobody wants to hear.
- **Acting intent:** small and still, so her reactions read against Liam's chaos. One big reaction per video at most, and it is the punchline.
- **Signature expressions:** flat, annoyed, worried, rare shocked.
- **Signature gestures:** facepalm (head drops, one arm swings up so the hand block covers the face); "I told you" stare (slow head turn to Liam, flat face, arms folded in front); nervous fidget (both arms forward, small fast jitter).

### Grandma Dot (`dot`): wild card

- **Look:** pale skin, grey hair in a bun, purple cardigan, long dark skirt, small round glasses optional, cane.
- **Personality:** sweet, unbothered, secretly legendary. Knows more than anyone and solves in one move what Liam failed at all video.
- **Voice:** older female, warm, slow, soft; never raises her voice. Examples to check: a warm, older narrative female voice (the skill lists Katie as warm). Stability about 0.5, tags `[laughs]` (a small chuckle), `[curious]`. No whispering.
- **Caption colour:** lilac (Proposal).
- **Way of speaking:** calls Liam "sweetie", answers chaos with something mild ("More tea?"). Her calm lines are the joke.
- **Acting intent:** the least movement of anyone. Slow, small, unbothered while the world explodes behind her. Her one fast move per video is the twist.
- **Signature expressions:** soft smile, eyes closed (content), knowing smirk, rare serious.
- **Signature gestures:** slow tea sip (cup raised to the face); cane tap (small downward tap with a sound cue); slow hunched walk.

### Rex (`rex`): rival

- **Look:** light skin, spiky black hair, sunglasses, red jacket, gold chain, white pants.
- **Personality:** show-off, smug, loud, secretly insecure. Always has the better gear; gets humbled.
- **Voice:** young male, lower and husky with a drawl, so he stays distinct from Liam even read flat. Examples to check: Callum (husky, characters and animation) or Harry (rough, young). Stability about 0.35, tags `[sarcastic]`, `[laughs]`, `[shouting]`, `[sad]` for the humbling. No whispering.
- **Caption colour:** red, matching his jacket (Proposal).
- **Way of speaking:** brags in the third person sometimes ("Rex doesn't lose."), drawn-out words ("Niiice try."). Never says sorry.
- **Acting intent:** poses more than he moves. Struts, stops, poses. When humbled, the collapse is total (ugly cry).
- **Signature expressions:** smug glasses grin, confident, then crying and rage when it falls apart.
- **Signature gestures:** sunglasses tilt (glasses slide down, eyes peek over); slow clap; flex pose (both arms up and bent out); strut.

### Casting a retold story

**Proposal.** The Story chat retells a reference video's plot with new characters. The core cast fills the reference's roles by what they do in the story:

- The lead or the person the story follows → **Liam** (always; Approved that Liam leads).
- The sensible friend, the one who warns → **Jessica**.
- The mentor, the surprise expert, the one who fixes it in one move → **Grandma Dot**.
- The bully, rival or show-off who gets what's coming → **Rex**.
- Any role that fits none of them → a **guest**, on a guest sheet.

A core character is never bent out of personality to fit a role. If the reference needs Rex to be kind, make a guest instead, or make it his twist on purpose.

### Guest sheet template

Guests are made per story with the same sheet. Keep them simple: one look, three personality words, one voice line, two signature reactions. A guest who comes back in a later video moves to the core list after the user approves.

```
ID:
Name and role:
Look:
Personality:
Voice (traits, example voice, settings, tags):
Caption colour:
Way of speaking:
Acting intent:
Signature expressions:
Signature gestures:
```

## For Codex

**Proposal.** What each character needs to be able to do on screen, as rig and animation requirements. Nothing here changes `studio/`; it is a request for Codex to design and build. Names in quotes match the current `studio/src/project.ts` lists where one exists.

### Constraints from the user's decisions

- Classic R6 body: head, torso, two arms, two legs. Face is a flat decal that swaps; no separate eye or mouth parts.
- Classic R6 has no elbows, knees or fingers. Every gesture below is written as shoulder, hip, head and whole-body rotation plus props and overlays. The editor's joint list already has elbows and knees; whether the R6 rig uses them is Codex's call. If you add them, gestures marked *(bend)* can use them; without them the fallback listed still has to work.
- Looks must be data-driven: the user will edit every character's look in the cast editor, so skin, hair, outfit, accessories and props come from character data, not hard-coded per character.

### Baseline: every character, core and guest

**Face decals** (one set shared by all; character-specific ones listed further down):
- Neutral, Happy, Smug grin ("Grin" / "Smirk"), Confident, Laughing, Surprised, Shocked, Scared, Worried, Sad, Crying, Angry, Rage, Annoyed, Flat (deadpan), Confused, Eyes Closed, Soft Smile.
- **Talking frames:** each decal a speaking character uses needs a mouth-closed and a mouth-open variant (a wide-open one for shouting is a bonus), switched in time with the voice word timings (`words.json` from ElevenLabs). This is the lip sync for a decal-swap face.
- **Blink:** an eyes-closed frame for each decal, or one shared blink, on a timer.

**Overlays** (2D or simple 3D shapes attached to the head, shown on cue): sweat drop, anger vein, tear streams, blush, sparkle, lightbulb, question mark, exclamation mark, steam from ears, glasses glint.

**Poses and actions** (existing names in quotes):
- Idle ("Idle"), with a per-character flavour (bouncy, still, hunched, posing) set from data.
- Walk, Run, Stop, Turn, Sit, Stand Up, Point, Wave, Surprised, Stumble, Fall.
- Talk beat: small arm and head emphasis on stressed words while speaking.
- Look to camera (head and body turn to the lens), double-take (head snaps away and back).
- Hands on hips (arms angled out and down), arms folded (both arms rotated forward and across the front).
- Celebrate (both arms up, hop), shrug (arms out, shoulders up via a small body lift), cower (body squashes down, arms up over the head).
- Panic run (arms straight out flailing, faster legs).
- Squash and stretch on the whole body for jumps, landings, shocks and hits.
- Hold a prop in either hand ("attach" to "leftHand" / "rightHand"), and keyed hand-offs (pairs with the continuity doc's prop ownership request).

### Per-character additions

**Liam**
- "Big plan": one arm straight up, head tilt, lightbulb overlay. *(bend: finger pose not possible; arm up is enough.)*
- Slow guilty turn to camera with sweat drop and guilty-grin decal.
- Backwards cap as a separate part that can fly off on a big shock.
- Extra decal: guilty grin.

**Jessica**
- Cropped jersey and baggy jeans. Keep the studded handbag as a separate prop.
- Facepalm: head drops, one arm swings up so the hand block covers the face.
- "I told you" stare: slow head turn to Liam, flat face, arms folded in front.
- Nervous fidget: small fast jitter of both arms held forward.

**Grandma Dot**
- Cane as a prop that lives in one hand; cane tap action (small downward arm move, sound cue).
- Tea sip: cup prop raised to the face, head tips back slightly. *(bend: elbow makes this nicer; arm raised forward works without.)*
- Hunched walk and idle (torso lean forward, slower timing).
- Hair bun (not in the current hair shape list), cardigan and long skirt (not in the current outfit list).

**Rex**
- Sunglasses as a separate animated part: slide down the face so the eyes decal shows above them; fall off when he breaks down.
- Faces through sunglasses: smug and confident read with glasses on; crying needs the glasses off or tears visible below the lenses.
- Slow clap: both arms swing forward and meet in front, repeated. *(bend: forearms; shoulders only works.)*
- Flex: both arms up and out.
- Strut walk (wider sway, head bob) and a pose-and-hold stop.
- Gold chain and red jacket (not in the current accessory and outfit lists).

### Not in the studio's lists yet

Outfits: cropped jersey, baggy jeans, cardigan, jacket. Hair: bun. Accessories: glasses, sunglasses, chain, backwards cap. Props: cane, teacup. Decals: guilty grin (plus the talking and blink variants above).

## Open questions

- **Pitch unit:** is Liam's +4 in semitones? (The old roblox-shorts kit doesn't record a unit.)
- **Pitch for the others:** only Liam gets +4 so far. Leave Jessica, Dot and Rex unshifted?
- **Voices:** pick each character's voice from the real ElevenLabs list once a key is available in this folder. Listing voices costs nothing; generating samples to compare does, so picks are made from descriptions, then voiced once.
- **Looks:** which visual changes you want for each of the four, in the cast editor or here.
