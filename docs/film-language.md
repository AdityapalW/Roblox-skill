# Film language: what we learn from references

A running notebook of composition, cinematography, lighting, pacing and editing lessons taken from reference Shorts. Every episode adds a section with evidence (shot numbers from its frame sheet). The **Rules** at the top are the distilled, repeated lessons. Use them when staging any new episode, and update them when a new reference confirms or contradicts one.

How to study a reference (repeatable):
1. Download with yt-dlp into `episodes/<nn-slug>/reference/` (video + auto captions + info).
2. Cut list: ffmpeg `select='gt(scene,0.25)'`, merging cuts closer than 0.45 s, saved to `reference/shots.json`.
3. Sheets: `frame-sheet-shots.jpg` (one labelled frame per shot) and `frame-sheet-even.jpg` (48 evenly spaced). Script: `episodes/02-one-call/reference/make-sheets.py`.
4. Write `episodes/<nn-slug>/cinematography.md` (pace per act, shot vocabulary, lighting per act, composition), then add the general lessons here.

## Rules (distilled)

**Pace**
- Shorts cut about every **1.2–2 s**: ~1.2 s in action, ~1.8 s in emotional or reveal beats. Hold longer (3–6 s) only on the opening image and the one reveal insert. *(02)*
- Cut on the narrated key word; the caption word and the cut land together. *(02)*
- Counted beats (one, another, eleven) each get their own shot. *(02)*

**Shots**
- Emotion = **extreme close-up**, face filling the frame, top of head cropped. Every reaction gets one. *(02)*
- Place = one **wide establishing** shot before the action there, never after. *(02)*
- Lead walking or standing = **centred, frontal medium**, symmetric. *(02)*
- Danger from above = low angle up at the threat; falls and water = top-down. *(02)*
- Rejection = shoot over the lead's back, toward the person rejecting him. *(02)*
- Keep two-shots for the relationship that matters, so they mean something. *(02)*
- Phone calls = **split screen**, caller top and receiver bottom, each room lit differently. A black half means nobody is there. *(02)*
- Bookend: end in the opening's location and composition, re-lit to show what changed. *(02)*
- Inserts fill the frame (clock digits, headline, the key prop). Give recurring inserts a colour code (red digits young, amber old). *(02)*

**Light and colour**
- Colour temperature follows the feeling: warm = safe, loved, resolved; cool blue/lavender = alone, memory, danger. *(02)*
- The lead keeps one saturated signature colour that survives every grade. In a desaturated scene they are the only warm thing. *(02)*
- Night interiors: a big bright moon in the window as the key, a warm lamp practical as fill, deep vignette. *(02)*
- Escalate danger through the weather: sun → storm → rain at the climax. *(02)*
- Each location gets its own dominant wall colour, so cuts between rooms read instantly. *(02)*

**Composition (9:16)**
- Faces in the upper-middle third. *(02)*
- Foreground layers give depth: rain streaks, window frames, backs of heads, desk edges. *(02)*
- Crowds fill the bottom of the frame as a mass. *(02)*

**Captions**
- One word per cut, heavy rounded sans, white, thin dark outline plus soft shadow. Reference placement is about 18 % from the top, over the head. *(02)*

**Camera motion**
- Mostly static or slow push-in; the energy comes from cutting. Small handheld drift only in chaos such as water or storm. *(02)*

## Sources

| Episode | Reference | Study |
| --- | --- | --- |
| 01 Guardians | https://www.youtube.com/shorts/ZtVDggdng1E | `episodes/01-guardians/reference/` (contact sheet only, no study written) |
| 02 One Call | https://www.youtube.com/shorts/BqDfNVobg9g | `episodes/02-one-call/cinematography.md` |
