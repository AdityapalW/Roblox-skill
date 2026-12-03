# /create-short — how to use it

## Start a video
Type `/create-short` and your idea in one line:

- `/create-short A noob escapes a prison`
- `/create-short In this world, your shadow tells everyone your secrets`
- `/create-short A kid finds out the school bus driver is his future self`

## What happens next
| Step | What it does | Stops for you? |
| --- | --- | --- |
| 1 idea | makes `episodes/<NN-slug>/`, saves your words | no |
| 2 story | `story-writer` writes the script and the scene list from existing characters and sets | only if an asset is missing (gate 2) |
| 3 story approved | shows you the script and its length in characters | **yes — gate 1** |
| 4 voice | one ElevenLabs take per line, cached; or reuses an existing take | no |
| 5 spec | writes `episode.json` and builds the project | no |
| 6 preview | one still per shot on a contact sheet, plus machine checks | no |
| 7 render | the 1080×1920 MP4 (waits if the chip is hot) | no |
| 8 qc | `qc-reviewer` checks framing, characters, captions, duration | no |
| 9 fixes | applies the QC fixes, at most 2 rounds | no |
| 10 delivered | `final.mp4`, titles, description, lessons | no |

You get one line per finished step.

## Approving the script or asking for changes
At gate 1, reply in plain words:
- `approved`
- `make the ending funnier`
- `swap Liam for Maya`
- `shorter, about 70 seconds`

After the voice exists, changing a line needs gate 3: it tells you which lines and how many characters it will cost before paying.

## Resuming after a crash or in a new session
Run `/create-short` with no idea, or say `resume`. It finds the newest unfinished `state.json` and continues from the next step.

## Where the files are
```
episodes/<NN-slug>/
  idea.md         your words, verbatim
  story.md        script + scene list
  episode.json    the scene spec
  state.json      step status + notes
  qc.json         latest QC report
  lessons.md      what worked / what broke
  final.mp4       the finished Short
  production/     voice scripts and takes (only if a new voice was made)
```
Built project: `studio/public/episodes/<slug>/`. Renders and contact sheets: `studio/renders/<slug>*`.

## Credit and heat rules
- Voice is generated once per line and never regenerated without asking you (gate 3).
- Renders wait while the chip is at or above 80 °C; it tells you when it's paused.
- One render at a time on this Mac (shared lock with other agents).

## When something is missing (gate 2)
It lists each missing asset with the closest existing one. Reply:
- `use the substitute`, or
- `build it` — it becomes a reusable library asset for future videos too.

## What not to edit by hand
The engine (`studio/src/*`) and the shared kit code (`studio/kit/*.py`). See the table in `studio/ENGINE.md` §10. Safe to edit: your episode's `story.md` and `episode.json`, and `studio/kit/data/*.json` (camera presets, heights, spots).
