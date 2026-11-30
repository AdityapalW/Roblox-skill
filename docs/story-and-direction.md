# Story and direction

Owner: Claude (story chat). Codex reviews whether every scene can be staged and produced reliably (see [For Codex](#for-codex)).
Status: **draft**. Points marked **Approved** were confirmed by the user on 2026-11-26. Everything marked **Proposal** still needs the user's yes.

Related docs:
- `docs/continuity.md`: setups/payoffs, knowledge and rules ledgers. They are checked against the beat sheet defined here.
- `docs/cast.md`: character personality, voice and acting intent (not written yet at the time of this draft).
- `docs/script-and-sound.md`: the script format, which takes the brief below as input (not written yet at the time of this draft).

## What the user told us

| Point | Status |
| --- | --- |
| **v1 is reference mode.** The user pastes a video link; Claude analyses it and writes our version. | Approved |
| **"Same plot, retold."** Keep the premise, beat order, twist and emotional arc. Replace the characters, names, setting, every line, the title and the staging. | Approved |
| **Voices match the reference.** If the reference uses dialogue, ours uses dialogue. If it is narrated, ours keeps a narrator **but every beat is also acted on screen**, and characters get short spoken lines at key moments. | Approved |
| **Transcript source:** the reference video's own YouTube captions via `yt-dlp` (free). If it has none, stop and ask the user. Never Whisper. | Approved |
| **Format follows the reference** (length and aspect). **9:16 Shorts ship first**, 16:9 next. Both aspects are in scope. | Approved |
| **All four tones are selectable:** Emotional twist, Comedy/meme, Mystery/horror-lite, Action/adventure. Audience is selectable too. | Approved |
| **Settings menu:** the user plans a future local website where they write the script and pick every setting, which then sends everything to Claude. **For now Claude picks the best value** for each setting (defaulting to what the reference does). | Approved |
| **What went wrong in the old shorts:** (1) narration only, no acting; (2) flat emotion and weak payoffs; (3) visuals and camera that didn't serve the story. | Approved |

## Format

| Setting | v1 rule | Status |
| --- | --- | --- |
| Aspect | Same as the reference. 9:16 is built and tested first; a 16:9 reference waits until 16:9 works, or the user picks 9:16. | Approved |
| Length | Same as the reference, within ±15 %. | Approved (follow reference); ±15 % is a Proposal |
| Genre / tone | One of `emotional-twist`, `comedy-meme`, `mystery-horror-lite`, `action-adventure`. Claude picks the closest match to the reference. | Approved |
| Audience | One of `kids-teens-roblox`, `broad-shorts`, `explainer`, `series-fans`. Claude picks from the reference's style and comments. | Approved (selectable); the values are a Proposal |
| Voice format | `dialogue`, `narrator-plus-acting`, or `mixed`, matched to the reference. Narration alone is never allowed. | Approved |

### Genres, in one line each (Proposal)
- **Emotional twist:** an underdog or misunderstood character; sympathy builds; a reveal reframes everything; ends warm or bittersweet.
- **Comedy / meme:** a relatable situation escalates in steps; each step tops the last; the punchline lands on a reaction shot.
- **Mystery / horror-lite:** a rule or oddity is established, broken, and then the consequence appears. Creepy but safe for kids. Ends on a sting or an unsettling final image.
- **Action / adventure:** a clear goal with a ticking clock; an obstacle grows; a clever or earned win; a short victory beat.

## Reference mode, step by step (Proposal)

1. **Get the words.** Pull the reference's captions with `yt-dlp --write-subs --write-auto-subs --skip-download`. No captions → stop and ask the user. Keep the transcript in the scratchpad only, never in the repo or the brief.
2. **Watch it.** Extract keyframes to see staging, scene changes, on-screen text and the final image.
3. **Write the beat sheet.** One row per beat: its timing, what it does in the story, what the viewer must understand, what they should feel, who is on screen, and whether it is narrated, spoken or shown. Note the hook, the twist and where the payoff was set up.
4. **Retell it.** Build our version beat by beat: same function, timing and feeling per beat, new characters, setting, lines and staging. No line from the reference is reused, and no name, catchphrase or distinctive image is copied.
5. **Fill the brief** (below) and show it to the user before the script chat starts.

What is kept and what is replaced:

| Keep | Replace |
| --- | --- |
| Premise / central situation | Characters, names, looks |
| Beat order and approximate timing | Setting and locations |
| The twist and where it lands | Every line of dialogue and narration |
| The emotional arc (where it rises and drops) | Title, thumbnail idea, catchphrases |
| Voice format (dialogue vs narrated) | Shot choices and staging |

## Story structure (Proposal)

Every video, at any length, has these four parts. Durations scale with length; the table gives the 9:16 Short (30–90 s) and the 16:9 long-form (3–10 min) values.

| Part | Job | Short | Long-form |
| --- | --- | --- | --- |
| **Hook** | Show the strangest, most emotional or most dangerous image or question first. The viewer must know *who* and *what's at stake* before it ends. | 0–3 s | 0–20 s |
| **Build** | Beats that each change the situation: raise the stakes, reveal something, or make it worse. No beat just repeats the last one. | to ~70 % | to ~70 % |
| **Turn** | The twist, reveal or biggest moment. It must have been set up earlier (a prop, a line, a look). | ~70–85 % | ~70–85 % |
| **Payoff** | Show the result on screen, in one clear final image, plus a short reaction. End quickly; no recap. | last 10–15 % | last 10–15 % |

Beat rules:
- A beat is one change in the story. Beats get IDs `B1`, `B2`… in order. The continuity ledgers point at these IDs; the script doc may extend the format.
- Shorts: about one beat every 4–8 s. Long-form: group beats into scenes, one location and moment each.
- Every beat answers: *what changed?*, *what must the viewer understand?*, *what should they feel?*
- The payoff names the beat that set it up (`setupBeat`). If there is none, the story is not finished.

## Direction principles (Proposal)

Each one answers a pain point from the old shorts.

**1. Show it, don't only say it** (narration-only, no acting)
- Every beat has an on-screen action that carries its meaning with the sound off. A narrator can add to that, never replace it.
- Characters react. Every important line gets a reaction shot or a visible reaction in the same shot.
- At key moments (the hook, the turn, the payoff) a character speaks, even in a narrated video.

**2. Every beat has a feeling** (flat emotion, weak payoff)
- Each beat names one target feeling: curiosity, worry, sympathy, surprise, dread, relief, laughter, triumph.
- The feelings form a curve: no three beats in a row at the same feeling level.
- The payoff is set up earlier and shown, not told. It ends on the image that sums up the story.
- Voice delivery follows the feeling (emotion tags in voice scripts). How this sits with the older "monotone narration" preference is an open question for the Script and sound chat.

**3. The camera serves the story** (visuals didn't serve the story)
- Each beat says what the viewer must see to understand it (the key image). Camera and staging exist to deliver that image.
- One idea per shot. If a shot needs words to explain what we're looking at, restage it.
- Closer for emotion, wider for place and danger, a cut on each beat change. Exact camera rules belong to Codex.
- Keep scene geography clear: who is where and which way they face stays readable across cuts (see `docs/continuity.md`).

## The story brief

The brief is what this stage hands to the script, cast and camera chats. It is **JSON**, so the user's future settings website can fill it in directly, with a readable Markdown copy next to it. The file goes in the project folder as `brief.json` and `brief.md`. **Proposal** for the schema; the fields and their values are open to change.

```json
{
  "version": 1,
  "mode": "reference",
  "reference": {
    "url": "https://www.youtube.com/shorts/...",
    "transcriptSource": "youtube-captions",
    "lengthSec": 62,
    "aspect": "9:16",
    "voiceFormat": "narrator-plus-acting"
  },
  "settings": {
    "audience": "kids-teens-roblox",
    "genre": "emotional-twist",
    "aspect": "9:16",
    "targetLengthSec": 60,
    "voiceFormat": "narrator-plus-acting",
    "chosenBy": {"audience": "claude", "genre": "claude", "aspect": "reference"}
  },
  "logline": "A kid everyone ignores keeps fixing the town's broken things at night, until the night the mayor catches him.",
  "world": null,
  "series": null,
  "characters": [
    {"id": "noah", "role": "lead", "want": "to be noticed", "fear": "being laughed at", "speaks": true}
  ],
  "locations": [
    {"id": "main-street-night", "what": "empty street, lamps, the broken fountain"}
  ],
  "beats": [
    {
      "id": "B1",
      "part": "hook",
      "startSec": 0, "endSec": 3,
      "refFunction": "the hero doing something secret, caught on a lie",
      "whatChanges": "we see Noah sneaking out with a toolbox",
      "mustUnderstand": "he's doing something in secret at night",
      "feel": "curiosity",
      "keyImage": "Noah's silhouette under a street lamp, toolbox in hand",
      "onScreen": ["noah"],
      "location": "main-street-night",
      "voice": "narrator + Noah whisper"
    }
  ],
  "turn": {"beat": "B8", "reveal": "..."},
  "payoff": {"beat": "B10", "setupBeat": "B3", "finalImage": "..."},
  "limits": {"maxCharactersOnScreen": 4, "maxLocations": 3, "maxSpeakingCharacters": 3},
  "notes": ""
}
```

Field notes:
- `settings.chosenBy` records who picked each value: `user`, `claude` or `reference`. When the settings website exists, the user's choices win.
- `refFunction` describes what the reference beat *did*, in our own words. Never paste reference lines here.
- `world` / `series` link `worlds/<id>/world.md` and `series/<id>/bible.md` from `docs/continuity.md`, or `null` for a one-off.
- `limits` are guesses for Codex to confirm or change (see below).
- `characters[].want/fear` are story-facing only. The cast chat owns voice and personality.

Brief checklist before it goes to the script chat:
- [ ] The hook shows who and what's at stake within the hook window.
- [ ] Every beat has `whatChanges`, `mustUnderstand`, `feel` and `keyImage`.
- [ ] The turn and payoff point at an earlier setup beat.
- [ ] No reference names, lines or catchphrases appear anywhere.
- [ ] Narrated video: every beat still has an on-screen action.
- [ ] Within `limits`.
- [ ] The user has seen the brief.

## For Codex

**Request for review (Proposal):**
1. Can the brief's `keyImage` per beat be turned into shots reliably? What extra fields would camera, movement and scenery need (shot size, entrances, props)?
2. `limits`: what is realistic per Short for characters on screen at once, speaking characters, locations/sets, and beats per minute?
3. Are any genre beats hard to stage with blocky rigs (crowds, chases, crying, fine hand actions)? Flag them so story avoids or simplifies them.
4. 16:9 after 9:16: does anything in the brief need to change per aspect?

## Open questions
- Exact menu values for `audience` and `genre` (the lists above are a first guess).
- The ±15 % length tolerance and the beat-rate guide (one beat per 4–8 s in Shorts).
- How narrator delivery fits the older "monotone narration" preference for Roblox shorts. For the Script and sound chat to settle with the user.
- Modes after v1 (original story from a prompt, series episode): not designed yet.
- Brief file names and whether the Markdown copy is needed once the settings website exists.
