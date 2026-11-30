# Continuity

Owner: Claude (narrative continuity). Codex owns physical continuity (see [For Codex](#for-codex)).
Status: **draft**. Points marked **Approved** were confirmed by the user on 2026-11-26. Everything marked **Proposal** still needs the user's yes.

Related docs (not written yet at the time of this draft; they will define the inputs this doc checks against):
- `docs/story-and-direction.md`: story shape and beats
- `docs/cast.md`: character personality, voice and acting intent
- `docs/script-and-sound.md`: the script format, which the script gate reads

## What the user told us

| Point | Status |
| --- | --- |
| Videos are a **mix**: one-offs, shared-world anthology stories and running series with recurring characters. | Approved |
| All four kinds of mistake matter: **story logic breaks**, **character knowledge / motive**, **dropped setups or unearned payoffs**, **physical mismatches** between shots. | Approved |
| The continuity check on the **script is blocking**. Every failure is fixed, or the user waives it and the waiver is written down. | Approved |
| Storage: **Markdown bibles** (readable, hand-editable) plus **small JSON ledgers** next to the `.blockfilm` file so checks can be automated. | Approved |
| After an episode, **Claude drafts the bible update and the user approves it** before it counts as canon. | Approved |
| **Canon locks on publish.** Unpublished episodes can change freely; changing a published fact is a retcon and needs the user's sign-off, recorded in the bible. | Approved |
| **One-offs get a lighter episode sheet**: setups/payoffs and story rules in full; knowledge and state only for the main characters. | Approved |
| The **cut gate is blocking too**: the cut must pass narrative and physical checks (or the user waives them) before the bible is updated and the video ships. | Approved |
| **File layout** as shown under Three layers. | Approved |

## Three layers

Layout: **Approved**. Contents of each file: **Proposal**.

```
worlds/<world-id>/world.md           world bible: rules, places, how things work
series/<series-id>/bible.md          series bible: characters, running jokes, canon log
series/<series-id>/history.md        episode history, one entry per episode
<project folder>/continuity.json     episode sheet (ledgers), next to the .blockfilm file
<project folder>/continuity-report.md  gate results and waivers
```

A one-off in no world needs only the last two files. A shared-world one-off links a `world.md`. A series episode links both a `world.md` and a `bible.md`.

### World bible (`world.md`)
- **Rules**: each with an ID (`R1`, `R2`…), one sentence, and any known exceptions. Example: `R1: In this town, whoever walks fastest is mayor. Exception: none.`
- **Places**: name, what is there, who is usually there.
- **How things work**: money, school, powers, technology. Only what a story has used.
- **Canon log**: each locked fact with the episode that set it.

### Series bible (`bible.md`)
- **Characters**: for each one, a short entry that links `docs/cast.md` for voice and personality and keeps only story-facing facts: wants, fears, relationships, secrets, and what they would never do.
- **Running jokes and callbacks**: ID (`J1`…), the joke, the episode it started in, how it has escalated, and the last time it was used.
- **Open threads**: setups carried over from earlier episodes that are still waiting for a payoff.
- **Retcons**: what changed, why, and the user's sign-off date.

### Episode history (`history.md`)
One entry per episode: a two-line summary, what each main character learned, each character's end state, and the setups it opened or closed. Claude drafts it after the cut gate; the user approves; it locks on publish.

### Episode sheet (`continuity.json`)
**Proposal** for the schema. It holds three ledgers, one for each narrative mistake type:

```json
{
  "world": "worlds/maple-town/world.md",
  "series": "series/fast-walkers/bible.md",
  "episode": 4,
  "rulesUsed": ["R1"],
  "setups": [
    {"id": "S1", "what": "Max hides the key in the mailbox", "plantedAt": "B3",
     "payoff": "B9", "status": "paid"}
  ],
  "knowledge": [
    {"who": "Lily", "learns": "the key is in the mailbox", "at": "B7", "how": "sees Max hide it"}
  ],
  "state": {
    "Max": {"start": "mayor, confident", "end": "lost the race, humbled"}
  },
  "waivers": []
}
```

- `B…` are beat IDs from the script (format set by `docs/script-and-sound.md`).
- Setup `status` is one of `paid`, `carried` (to a later episode; it moves to the bible's open threads), or `dropped` (on purpose, with a reason).
- For one-offs: `setups` and `rulesUsed` are complete; `knowledge` and `state` cover main characters only.

## Checklists

### Script gate (before voice or any paid generation): **Approved as blocking**; items are a **Proposal**
1. **Rules**: every rule the script uses is in the world bible or the episode sheet. No beat breaks one unless the break is the point of the story and the script says so.
2. **Cause and effect**: each major beat follows from the one before; the ending is caused by something set up earlier, not by luck that appears from nowhere.
3. **Setups**: every setup has a payoff, is carried, or is dropped with a reason.
4. **Payoffs**: every payoff has a setup in this episode or a callback to the bible or history.
5. **Knowledge**: no character acts on information before the ledger says they learned it. This covers "how did they know that?" and also "why didn't they use what they knew?".
6. **Motive**: each character's choice fits their wants and fears from the bible or cast doc, or the script shows why they changed.
7. **State carry-over** (series): start states match the previous episode's end states in the history.
8. **Canon**: nothing contradicts a locked fact unless it is a signed-off retcon.
9. **Running jokes**: callbacks match how the joke was last used (escalation, not a reset), and no joke is overused.

Result: `continuity-report.md` lists each item as pass, fixed, or waived (by the user, with the reason). Production starts only when nothing is open.

### Cut gate (after the edit): **Approved as blocking**; items are a **Proposal**
1. Re-run items 3 to 5 on the cut: trimming can remove a setup while keeping its payoff, or remove the moment a character learns something.
2. Captions and voice still match the script beats that the ledgers point to.
3. Codex's physical continuity checks pass (see below).
4. Result goes into `continuity-report.md` the same way as the script gate; nothing ships while an item is open.
5. Claude drafts the history entry and the bible updates (new canon, joke usage, open threads) for the user to approve.

## For Codex

**Proposal.** The user flagged physical mismatches between shots as a real problem. These are the per-shot facts the editor or project files should record so that Codex can build automatic checks. Nothing here changes `studio/`; it is a request for Codex to design.

### Already in the `.blockfilm` format (`studio/src/project.ts`)
- Entity position, rotation and scale (`p`, `r`, `s`) and keyed changes (`Key.p/r/s`).
- Visibility over time (`Key.visible`) and `hidden`.
- Props attached to an actor (`attach` and `attachJoint`). This is fixed per entity and cannot be keyed.
- The costume as one fixed `Character` per actor (`outfit`, `shirt`, `pants`, `hair`, `accessory`…). This is not keyed either.
- Shots as `Clip` with `track:'shot'` (start and end); lighting as `track:'lighting'` clips and a project `lighting` preset.

### Missing: what continuity checks need
1. **Shot to beat link**: each shot clip carries the script beat ID (`B…`) so physical and narrative checks line up.
2. **Scene or location ID per shot**, plus **story time**: day/night or time of day, and the order of events in the story when it differs from the edit order (flashbacks).
3. **Costume state over time**: a way to change an outfit or accessory mid-video (for example, a keyed `character` change or a costume clip) with the beat that motivates it, so a change without a story reason can be flagged.
4. **Prop ownership over time**: who holds which prop, and where an unheld prop sits, in each shot. Keyed attachment, or a prop-state clip, so hand-offs are explicit.
5. **Damage and condition state** of characters and props (wet, torn, broken, injured) that should persist across shots. `wet` exists on entities but cannot be keyed.
6. **A per-shot snapshot** that can be exported (`shot id → beat, location, story time, lighting, each actor's position, facing, costume, held props, condition`), so a check can compare the last frame of shot N with the first frame of shot N+1 inside the same scene.
7. **Cross-episode carry-over** (series): the end-of-episode snapshot for recurring characters, which the next episode's opening is checked against (pairs with `state` in the episode sheet).

Checks this would enable: costume or prop changes with no beat reason; props jumping hands; position or facing jumps within a continuous scene; lighting or time of day changing inside one scene; a condition that disappears between shots.

## Open questions
- A concrete past example of each mistake type, so the checklist items can be sharpened against it (the user skipped this for now).
- Beat ID format, which depends on `docs/script-and-sound.md`.
