---
name: dialogue
description: Use for expressive Roblox storytime dialogue, active listening and quick reactions in the style of the Disneyland Crush reference.
---

# Dialogue

When given only a line or situation, infer the speaker's intention, who hears it and which word changes the listener's understanding. Pick one main gesture per thought. Use the episode's timed words. With scratch timing label the result provisional.

[Reference](https://www.youtube.com/shorts/vDEnFaNSg_g) • In the queue, a sideways look and tilted shoulders lead into a reaction. In the frontal close-up the chin rises while both arms hang and the wide eyes hold. In the phone shot one arm moves while the other maintains the prop silhouette. Separate camera travel from joint motion. These are observations from sampled frames. The following timings and speaking gestures are original starting values.

## Stage a line

Use [body.mjs](body.mjs) from the episode stage script with its K helper. Example for “You kept the ticket?” followed by “Both of them.”

```js
import { dialogue } from '../../skill/presets/dialogue/body.mjs'
dialogue(K, 'a', 1.10, { move: 'question', face: 'worried' }) // kept
dialogue(K, 'b', 1.47, { move: 'listen', side: 'l', strength: .65 })
dialogue(K, 'b', 2.34, { move: 'explain', side: 'l', face: 'grin' }) // both
dialogue(K, 'a', 2.68, { move: 'notice', face: 'shock' })
K(3.35, 'b', { pose: {}, blend: .28 })
```

- Set facing and eyelines first. Use explain for a single open arm, question for an uneven shrug, insist for a forward thrust, listen for a small nod, notice for the dip and sudden lift. Choose the arm visible in silhouette. Keep elbows straight.
- Allow 220 ms before the accent and 330 ms after on that actor. Head leads, chest follows, arm peaks 40 ms after the accent. The smaller settled pose and face persist. Carry that pose into the reverse shot or deliberately release it. Skip closer accents. Let the listener react roughly a third of a second after the revealing word, occasionally freezing instead.
- Pass raw numeric pose channels in base, including sit, hY and any held arms. Each key replaces the pose. Use locked: ['rAf','rAo','tw','lean'] for a right-hand hold with side: 'l'. Check actual contact. Use existing attachment controls for world-fixed props. Strength ranges from 0 to 1.25. Side mirrors gesture and tilt, independent of gaze.
- Hold one expression across several words. For visible speech use existing mouth tracks where available. The standard actor's talk cycles to smile, so avoid that on distressed lines. Return to the listening expression at the end of speech. Narration alone never makes everyone mouth along.
- Review muted first. Check the speaker is obvious, the listener waits, the chin clears the chest and hands clear faces. Then check the accent against the recording and inspect both sides of cuts. Preserve existing cameras and episode approvals.
