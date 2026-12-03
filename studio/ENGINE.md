# Engine guide: voice to MP4

For the AI assistant (and the owner) making about four 9:16 Roblox-style Shorts a day.
Everything here was checked against the code in `studio/`. Editor, asset library and how
sets, props and cast are added: see [README.md](README.md). Render scripts: [scripts/README.md](scripts/README.md).

All commands run from `studio/` unless a path says otherwise.

## 1. Overview

```
 voice        episodes/NN-slug/production/tts.py      ElevenLabs takes, cached (one paid call per line)
              episodes/NN-slug/production/assemble.py voice.wav + timeline.json (word times)
                 |
 authoring    episodes/NN-slug/episode.json  ->  python3 -m kit.spec        (data, no code)
              or a Python build.py that uses the kit (Timeline, Library, Film, camera helpers)
                 |
 project      studio/public/episodes/<slug>/<slug>.blockfilm      (JSON, see src/project.ts)
                 |
 engine       studio/src  (three.js: stage, rig, animation, export)   interprets the project
                 |
 render       scripts/render-safe.mjs -> studio/renders/<slug>.mp4   (lock, heat gate, ffprobe)
```

The engine only interprets the `.blockfilm` file. A new video is new data: a script, a spec and a
timeline. New videos should not need engine changes. If one seems to, read section 10 first.

## 2. Folder structure

| Path | What it is |
| --- | --- |
| `studio/src/` | Engine and editor (`stage.ts`, `rig.ts`, `animation.ts`, `export.ts`, `render.ts`, `project.ts`, ...). Core. |
| `studio/kit/` | Python authoring kit: `timeline.py`, `library.py`, `camera.py`, `film.py`, `spec.py`, `test_kit.py`. |
| `studio/kit/data/cameras.json` | Camera presets. |
| `studio/kit/data/characters.json` | Cast heights. |
| `studio/kit/data/spots/<set-dir>.json` | Named set-local positions (see `spots/README.md`). |
| `studio/scripts/` | `render-safe.mjs`, `render.mjs`, `contact-sheet.mjs`, `chiptemp.py`, `index-library.mjs`, `probe.mjs`. |
| `studio/public/cast/` | `manifest.json`, `<id>.glb`, `wardrobe.json`, `outfits/`, `faces.png`. |
| `studio/public/props/` | `index.json` and prop packs (`assets`, `cafeteria-chaos`, `fx`, `guardians`, `last-ten`, `one-call`, `soulmate-hand`). |
| `studio/public/environments/` | `index.json` and one folder per set (21 sets). |
| `studio/public/episodes/<slug>/` | Built output: `voice.wav`, `timeline.json`, `<slug>.blockfilm`. |
| `studio/renders/` | MP4s, stills and contact sheets (written by the dev server). |
| `studio/cast/`, `studio/props/`, `studio/environments/` | Sources for new cast, packs and sets (copied into `public/`). |
| `episodes/_example/episode.json` | Working example spec. |
| `episodes/NN-slug/production/` | Per-episode scripts: `tts.py`, `assemble.py`, `build.py`, `lines/`. |

New spec episodes go in `episodes/NN-slug/episode.json`. Paths inside a spec (`timeline`, `out`) are
relative to `studio/public/`.

## 3. Making a new video, step by step

**Step 0. Start the dev server** (render and stills need it on 127.0.0.1:5210).

```sh
cd studio && npm run dev
```

**Step 1. Story and script.** Write the narration as plain text. Keep each phrase you want to cut on
unique and in story order (see section 11).

**Step 2. Voice, generated once.** Copy the pattern from `episodes/05-soulmate-hand/production/`:

- `lines/plan.json` is a list of `{"dir": "lines/01-narrator", "speaker": "NARRATOR", "text": "..."}`.
  (`tts.py`'s docstring mentions a `make_plan.py`; it is not in the folder, so write `plan.json` by hand.)
- `tts.py` calls ElevenLabs `with-timestamps` (model `eleven_v4`) for each line that has no `take.mp3`.
  It saves `take.mp3`, `alignment.json`, `words.json`, `take.json`, and prints characters billed.
  A line with an existing `take.mp3` is skipped, so a re-run costs nothing. Delete a take only
  after asking the owner.
- Word timings come from ElevenLabs' own alignment. Never use Whisper.
- Emotion tags like `[cheerful]` go only in the voice text sent to ElevenLabs. `words_from_alignment`
  drops bracketed text, so tags never reach captions or timings. The ep05 narrator is flat (stability 0.9, no tags).
- The key is read from `ELEVENLABS_API_KEY` in an `.env.local` above the folder. Never print it.

```sh
cd episodes/06-slug/production
python3 tts.py        # paid, once per line
python3 assemble.py   # free: ffmpeg pace/pitch, voice.wav, timeline.json
```

`assemble.py` writes `studio/public/episodes/<slug>/voice.wav` and `timeline.json`:
`{"duration": s, "lines": [...], "words": [{"w","s","e","sp","line"}, ...]}`. The kit reads `words` and `duration`.
Edit the `OUT` path, `TEMPO` and `PITCH` for the new episode.

**Step 3. Pick cast and sets.** List what exists:

```sh
python3 - <<'E'
import sys; sys.path.insert(0,'.')
from kit import Library
l = Library('public')
print(sorted(l.cast)); print(sorted(l.sets)); print(sorted(l.outfits)); print(sorted(l.props))
for d in ['barbershop']: print(list(l.set_cameras(d)), list(l.spots(d)))
E
```

**Step 4. Write `episodes/06-slug/episode.json`** (section 4). Start from `episodes/_example/episode.json`.

**Step 5. Build the project.**

```sh
python3 -m kit.spec ../episodes/06-slug/episode.json
```

It prints shots, average length, entity count, the cut times, and any placeholder props. No server needed.

**Step 6. Contact sheet preview** (one still per shot, 720p, tiled 7 across):

```sh
node scripts/contact-sheet.mjs /episodes/slug/slug.blockfilm slug
```

Look at `studio/renders/slug-sheet-1.jpg`. Fix the spec and repeat steps 5-6. Add `--hot` only if the owner allows rendering hot.

**Step 7. Full render** (waits for the lock and for the chip to be under 80 C):

```sh
node scripts/render-safe.mjs /episodes/slug/slug.blockfilm slug.mp4 --res 1080
```

**Step 8. Output.** `studio/renders/slug.mp4` (h264 + aac, 1080x1920). A clip of the video:
add `--start 0 --end 20`. Render one video at a time.

## 4. Scene spec reference

Run: `python3 -m kit.spec <spec.json>` from `studio/`. Source: `kit/spec.py`.

### Top level

| Field | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | required | Project id; also the default voice folder. |
| `name` | string | required | Project name. |
| `timeline` | string | required | Path under `studio/public/` to `timeline.json`. |
| `voice` | string | `/episodes/<id>/voice.wav` | Same-origin URL of the voice track. |
| `out` | string | required | Output path under `studio/public/` (must be inside `studio/`). |
| `project` | object | `{}` | Extra project fields, see below. |
| `sets` | object | required | `{key: {dir, x, hide}}`. |
| `cast` | object | `{}` | `{role: {id, outfit, h}}`. |
| `shots` | array | required | In story order. |

`project` fields override the defaults written by `Film.emit`: `lighting` `Clear Day`, `grade` `Story`,
`ratio` `9:16`, `quality` `Cinematic`, `captionStyle` `Bold Mixed`, `captionY` `0.19`, `guides` false.
Allowed values are in `src/project.ts` (grades `Story`, `Film`, `Hollywood`; quality `Eco`, `Balanced`, `Cinematic`).
The spec's per-shot default light is `project.lighting`, else `Daylight`.

### `sets`

| Field | Type | Default | Meaning |
| --- | --- | --- | --- |
| `dir` | string or null | none | Set folder in `public/environments/index.json`. `null` is an empty void (cards). |
| `x` | number | 0 | World x offset. Keep sets 600 m or more apart. |
| `hide` | string[] | `[]` | Names of set entities to hide. |

A set no shot uses is not written.

### `cast`

| Field | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | role name | Cast id. |
| `outfit` | string | none | Id from `public/cast/wardrobe.json`. |
| `h` | number | `characters.json` height, else 2.0 | Model height in metres. |

A role not listed in `cast` is used as the cast id directly.

### `shots[]`

| Field | Type | Default | Meaning |
| --- | --- | --- | --- |
| `at` | string or number | required | Phrase the cut lands on (found by scanning forward), or seconds. |
| `set` | string | required | Key from `sets`. |
| `light` | string | `project.lighting` or `Daylight` | Lighting preset (list in section 6). |
| `key` | number | 0 | Adds a warm point light near the subject; value is its power (examples use 20 to 30). |
| `camera` | object | required | See below. |
| `actors` | array | `[]` | See below. |
| `props` | array | `[]` | `{id, at, h, r}`: `h` height in metres (default the pack height), `r` rotation `[x,y,z]` (default 0). |

Positions (`at`, `toward`, `look`, `path` points) are `[x,y,z]` or a spot name from `kit/data/spots/<set-dir>.json`.
All are set-local; the kit adds the set's `x`. An unknown spot name stops the build and lists the valid ones.

### `camera` (exactly one form)

| Form | Fields |
| --- | --- |
| `{"set_camera": "name"}` | Named camera saved in the set; plus `focal`, `move`, `strength`. |
| `{"preset": "close", "subject": role-or-position, "toward": pos, ...overrides}` | Overrides: `distance`, `height`, `cam_height`, `side`, `up`, `focal`, `move`, `strength`. |
| `{"two_shot": [roleA, roleB], "toward": pos, ...overrides}` | Uses preset `two_shot`. |
| `{"over_shoulder": [over, at], ...overrides}` | Camera behind `over`, looking at `at`. |
| `{"cam": [x,y,z], "target": [x,y,z], "focal": 28, "move": "Static", "strength": 0.4}` | Manual. These defaults apply. |

Any form also takes `"follow": role` (section 5). `subject` and the two-shot and over-shoulder entries
may be an actor role in the same shot (the kit uses that actor's height) or a position (height 2.0).

### `actors[]`

| Field | Type | Default | Meaning |
| --- | --- | --- | --- |
| `role` | string | required | Role name; resolved through `cast`. |
| `at` | pos | required | Feet position. |
| `look` | pos, spot, or another role | none | Actor turns to face it. |
| `ry` | radians | 0 | Facing, used when `look` is unset. |
| `act` | action | none | Action clip for the whole shot (section 8). |
| `face` | face | none | Face clip for the whole shot. |
| `path` | `[[pos, fraction], ...]` | none | Position keys; fraction 0 to 1 of the shot. |
| `outfit` | wardrobe id | role's outfit | Override. |
| `h` | number | role's height | Model height. |
| `pose` | `{joint: [x,y,z]}` | none | Static joint pose (joints in `src/project.ts`). |
| `hold` | prop id | none | Prop attached to a hand. Extras: `hold_p`, `hold_r`, `hold_h` (default 0.3), `hold_joint` (default `rightHand`). |
| `hat` | prop id | none | Prop attached to the head. |

Not reachable from a spec (use a Python `build.py`): prop `path`, `pulse`, `swap`, `box` cards, `poses`.

### Complete example: a new short

This builds with the real library (checked with a stand-in timeline). Narration it expects, in order:
"In this town every haircut is free. But the barber never says why. Maya sat down and closed her eyes. ...
Then she saw the mirror. ... She ran out the door ... Noah waved from the bus stop."

```json
{
  "id": "free-haircut",
  "name": "Free haircut",
  "timeline": "episodes/free-haircut/timeline.json",
  "out": "episodes/free-haircut/free-haircut.blockfilm",
  "project": {"lighting": "Clear Day", "grade": "Story", "quality": "Balanced"},
  "sets": {
    "shop":   {"dir": "barbershop", "x": 0},
    "street": {"dir": "suburban",   "x": 600}
  },
  "cast": {"maya": {"id": "maya"}, "noah": {"id": "noah"}},
  "shots": [
    {"at": "In this town", "set": "shop", "light": "Daylight",
     "camera": {"set_camera": "Shop wide"}},
    {"at": "But the barber", "set": "shop", "light": "Daylight",
     "camera": {"set_camera": "Clippers insert", "move": "Dolly in", "strength": 0.5}},
    {"at": "Maya sat down", "set": "shop", "light": "Daylight", "key": 20,
     "camera": {"preset": "medium_close", "subject": "maya", "toward": [0, 0, 6]},
     "actors": [{"role": "maya", "at": "maya_chair", "ry": 1.5708, "act": "Sit", "face": "Worried"}]},
    {"at": "Then she saw", "set": "shop", "light": "Daylight",
     "camera": {"preset": "extreme_close", "subject": "maya", "toward": [0, 0, 6]},
     "actors": [{"role": "maya", "at": "maya_chair", "ry": 1.5708, "act": "Sit", "face": "Shocked"}]},
    {"at": "She ran", "set": "street", "light": "Riverside Sunset",
     "camera": {"preset": "wide", "subject": "maya", "toward": [-6, 0, 12], "follow": "maya"},
     "actors": [{"role": "maya", "at": [2, 0.02, 14], "path": [[[2, 0.02, 14], 0], [[2, 0.02, 2], 1]], "face": "Scared"}]},
    {"at": "Noah waved", "set": "street", "light": "Riverside Sunset",
     "camera": {"two_shot": ["maya", "noah"]},
     "actors": [{"role": "maya", "at": [1.2, 0.02, 4], "look": "noah", "face": "Confused"},
                {"role": "noah", "at": [2.8, 0.02, 4], "look": "maya", "face": "Grin", "act": "Wave"}]}
  ]
}
```

The `at` phrases must exist in the voice `timeline.json`, in this order. Keep the sets 600 m apart.

## 5. Camera system

### Presets (`kit/data/cameras.json`)

`distance` is metres from the subject, in subject heights. `height` is the aim point as a fraction of
subject height. `cam_height` is the camera height fraction (defaults to `height`, so level).
`side` slides the camera sideways, in subject heights.

| Preset | distance | height | cam_height | side | focal | move | strength |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `extreme_close` | 0.85 | 0.86 | level | 0 | 38 | Dolly in | 0.3 |
| `close` | 1.0 | 0.86 | level | 0 | 32 | Dolly in | 0.4 |
| `medium_close` | 1.4 | 0.80 | level | 0 | 30 | Dolly in | 0.4 |
| `medium` | 1.9 | 0.65 | level | 0 | 28 | Dolly in | 0.4 |
| `cowboy` | 2.2 | 0.55 | level | 0 | 26 | Dolly in | 0.4 |
| `wide` | 3.5 | 0.50 | 0.65 | 0 | 22 | Dolly in | 0.4 |
| `extreme_wide` | 7.0 | 0.40 | 0.9 | 0 | 18 | Crane fall | 0.4 |
| `overhead` | 0.02 | 0.50 | 3.5 | 0 | 20 | Static | 0 |
| `low_angle` | 1.6 | 0.75 | 0.15 | 0 | 24 | Crane rise | 0.4 |
| `high_angle` | 1.6 | 0.60 | 1.3 | 0 | 26 | Dolly in | 0.3 |
| `over_shoulder` | 1.2 | 0.85 | 0.95 | 0.35 | 30 | Over-the-shoulder | 0.3 |
| `two_shot` | 2.0 | 0.60 | level | 0 | 26 | Dolly in | 0.3 |
| `insert` | 0.5 | 0.50 | level | 0 | 40 | Dolly in | 0.5 |

Overrides (all optional, in the spec `camera` object or as Python keyword arguments):

| Override | Meaning |
| --- | --- |
| `distance`, `height`, `cam_height`, `side` | Replace the preset's number. |
| `up` | Extra metres added to the camera height. |
| `focal` | Lens in mm (lower is wider). |
| `move` | Engine movement name (list below). `movement` also works in Python only. |
| `strength` | 0 to 1; movement amount. |
| `subject_h` | Python only: the subject's height in metres. In a spec the height comes from the role. |

The `frame()` camera sits on the side of `toward` (default +z of the subject). The subject is the feet position.

### Named set cameras

`set_camera` takes a camera saved in the set. The name is exact, or a unique case-insensitive substring.
No match or several matches stops the build and lists the names. Real examples:

| Set | Cameras |
| --- | --- |
| `barbershop` | Barbershop Shop wide, Chair detail, Clippers insert, Left stations, Right stations |
| `bedroom` | Bedroom Wide from the door, Bed close, Nightstand insert, Window and moon, Crowd round the bed |
| `hospital` | Hospital Room wide, Bedside, Patient pillow, Bed foot |
| `jail` | Jail Through the bars, Cell interior, Cot and barred window, Phone room, Call angle |
| `school` (20) | School Hallway, Front doors, Hero locker, Classroom, Security room, ... |
| `suburban` (32) | Suburban Street night, Lamp row, Neighborhood aerial, Driveway and porch, Cemetery gate, ... |
| `home-dining` | Front of birthday table, Dining wide |
| `cafeteria` | Door wide, Hero table OTS Liam, Serving line, Hero table overhead, ... |

Set cameras are in set-local coordinates. They return `strength` 0 unless you pass `strength`.

### `two_shot`, `over_shoulder`, `follow`

- `two_shot`: camera on the normal of the line between A and B, centred on the midpoint. Distance grows with their spacing.
- `over_shoulder`: camera behind the first subject, aimed at the second.
- `follow: "role"`: that actor must be in the shot. The camera aims at the actor (1.38 m above the feet) and
  travels with them under the `Follow` movement. In `stage.ts` the engine adds the actor's offset to the camera position.

### Engine camera movements (`cameraMoves` in `src/project.ts`)

Static, Establishing, Close-up, Medium, Over-the-shoulder, Dolly in, Dolly out, Side tracking, Follow,
Orbit, Crane rise, Crane fall, Pan, Tilt, Handheld, Whip Pan, Dolly Zoom, Dutch Orbit, FPV Dive.

### Adding a preset

Edit `kit/data/cameras.json` only. Add `"name": {"distance":..., "height":..., "focal":..., "move":..., "strength":...}`
(`cam_height` and `side` optional; the other five are required). Keys starting with `_` are ignored.
Use it as `{"preset": "name", ...}`. Then run `python3 -m unittest kit.test_kit`.

## 6. Characters

### Cast ids (`public/cast/manifest.json`)

avery, brock, bruno, dot, gus, helena, jessica, kai, liam, lina, mateo, maya, mina, noah, owen, parker, priya, rex, theo.

`kit/data/characters.json` holds the default height per id (`Library.height`; unknown id gives 2.0):

| Height | Ids |
| --- | --- |
| 1.9 | kai |
| 1.95 | jessica, dot, noah, maya, avery, lina |
| 2.0 | liam, mateo, owen, priya, gus, theo, helena, mina, parker |
| 2.05 | rex |
| 2.1 | brock |
| 2.7 | bruno (a giant on purpose) |

`test_kit.py` fails if a cast id has no entry here, so add the entry when you add a character.

### Consistency across shots

Actors exist per shot (section 11). Use the spec `cast` block so a role keeps the same `id`, `outfit` and `h`
in every shot, and name roles, not ids, in the shots.

### Outfits (`public/cast/wardrobe.json`)

pyjamas-blue-stars-men / -women, pyjamas-striped-green-men / -women, pyjamas-pink-hearts,
prison-jumpsuit-orange-men / -women, white-suit, old-man-cardigan, old-woman-floral,
bus-driver-uniform-men / -women, barber-smock-men / -women, yellow-raincoat-men / -women,
hospital-gown-seagreen-women / -men, leather-biker-jacket-men / -women.

### Faces (25, `src/project.ts`)

Neutral, Happy, Angry, Worried, Surprised, Sad, Confused, Scared, Serious, Laughing, Crying, Confident,
Eyes Closed, Undead, Nerd Smile, Smirk, Grin, Annoyed, Rage, Yell, Shocked, Flat, Smug Glasses, Glasses Smile, Soft Smile.

### Actions (18)

Idle, Dance, Walk, Run, Stop, Sit, Stand Up, Point, Wave, Turn, Surprised, Stumble, Fall, Punch, Lift, Cry, Lie, Cheer.

### Lighting presets (13)

Daylight, Roblox Day, Roblox Storm, Clear Day, Mountain Day, Riverside Sunset, Sunset, Night, City Neon,
Overcast Rain, Underwater, Lightning Flash, Moonlit Memory.

### Adding a character

Build the model with the cast builder (`node cast/export/build.mjs`, see the README table), then
`node scripts/index-library.mjs`, then add the id and height to `kit/data/characters.json`.

## 7. Props and sets

**Props in a spec:** `"props": [{"id": "bus", "at": [4, 0, 8], "h": 3.4, "r": [0, 1.57, 0]}]`.
Ids come from the prop packs (`Library.props`, 165 ids; list them with the snippet in step 3). Each prop
is visible only during its shot. An id that is not in any pack becomes a plain placeholder box and the build
prints `placeholders for N missing props`. When two packs share an id, the `assets` pack copy is renamed `user-<id>`; the first pack in the list wins otherwise.

**Held and worn props:** use `hold` / `hat` on an actor (section 4).

**Spots** (`kit/data/spots/<set-dir>.json`): named set-local positions. Existing files: barbershop, bedroom,
gag-rooms, hospital, jail, school, suburban, waterfront-balcony. Examples: `bedroom` has `bed_sit`, `liam_front`,
`old_chair`; `barbershop` has `maya_chair`; `hospital` has `avery_bed`, `lie`, `pillow_head`; `suburban` has `bus_at`.

To add a spot, add an entry to that set's file (create it if missing):

```json
"counter_left": {"p": [1.2, 0, -0.5], "source": "episodes/06-slug/episode.json shot 3", "note": "faces +z"}
```

Only `p` is read by the code. The folder README asks that values come from a real build, with `source` naming it.
Spot positions do not include the set's world offset.

**Sets and packs:** adding a set, a prop pack or a cast member is covered in [README.md](README.md)
("Shared asset library"). After any addition run `node scripts/index-library.mjs`. Entities inside a set (for example
`Old decor (armchair, photos)` in `bedroom`) can be hidden per episode with `hide`.

## 8. Animation

- Actions are procedural. The rig builds the pose from the action name and time; there are no animation files.
- Walking is the actor `path`. Position keys move the actor, and the rig picks `Walk` below 3.2 m/s and
  `Run` above it when no `act` is set. A path needs two or more points, e.g. `[[[2,0.02,14],0],[[2,0.02,2],1]]`.
- Face clips: `face` holds one expression for the whole shot. Several faces in one shot need a Python `build.py`.
- `act` loops for `Idle`, `Wave`, `Cheer`. Other actions play once. `Sit` starts 1.5 s before the cut.
- Per-shot actors: every shot creates its own actor, so each shot restarts the pose.
- Joint poses: `pose` takes joint names from `src/project.ts` (head, leftArm, rightArm, leftElbow, rightElbow, leftHand,
  rightHand, leftLeg, rightLeg, leftKnee, rightKnee, leftFoot, rightFoot).

**Adding a new action is an engine change (core).** Add the name to `actions` in `src/project.ts` and a `case`
in `actionPose()` in `src/rig.ts`. This changes the engine every episode uses. Follow section 10.

## 9. Rendering and export

### Commands

```sh
node scripts/render-safe.mjs <project-url> <out.mp4> [--stills a,b] [--res 1080|720] [--start s --end s] [--stall s] [--hot]
node scripts/contact-sheet.mjs <project-url> <slug> [--res 720|1080] [--hot]
python3 scripts/chiptemp.py [--max 80] [--wait]
```

`<project-url>` is a path the dev server serves, e.g. `/episodes/example/example.blockfilm`. `<out>` is a file name;
only its basename is used, and the file lands in `studio/renders/`.

### What render-safe does

1. **Lock.** `/tmp/roblox-render.lock` (override with `RENDER_LOCK`). A live holder gives exit 4. A stale lock is removed.
2. **Heat gate.** `chiptemp.py --max 80 --wait` re-checks every 120 s until under 80 C. `--hot` skips it. If the sensor
   cannot be read it prints a loud warning and goes on.
3. **Render.** Runs `render.mjs` (headless Chrome on the dev server).
4. **Verify.** `ffprobe` checks h264 video, aac audio, size 1080x1920 (or 720x1280), and the duration within 0.1 s when
   `--start` and `--end` are given. Stills mode only checks the JPGs exist (`<out>-<t>.jpg`, t with 2 decimals).

| Exit | Meaning |
| --- | --- |
| 0 | OK |
| 1 | Render or verification failed (also: temperature gate failed, render.mjs non-zero, missing output). |
| 4 | Another render holds the lock. |

`chiptemp.py` exits 0 below the limit, 2 at or above, 3 if unreadable. `render.mjs` exits 1 on a render error,
page crash or close, no status change for `--stall` seconds (default 120), or dev server unreachable.

### Contact sheets and stills

`contact-sheet.mjs` renders one still at the middle of each `shot` clip, tiles them 7 across (42 per sheet) as
`studio/renders/<slug>-sheet-N.jpg`, in shot order. It deletes that slug's older stills first.
For one still: `--stills 12.5 --res 720`.

### Timing log lines

At the end of a movie render, `render.mjs` prints:

```
gpu: <renderer name>
js heap: 310 MB at first frame, 340 MB at last
frames 1800 in 12.0 s = 150.0 fps | ms/frame evaluate 0.4 draw 5.1 copy+caption 0.6 encode 0.3 audio 0.1
```

(Numbers are illustrative.) Progress lines print about every 5%: frames, fps, elapsed, ETA.
How to read them:

- `draw` is the three.js draw. If it dominates, the scene is GPU-bound (lights, grade, quality).
- `evaluate` is project evaluation (poses, keys). `copy+caption` is the canvas copy and caption paint. `encode` is the wait inside `video.add`. WebGL draws are asynchronous, so GPU render time also lands in `encode` (and `draw` looks tiny). Add `--syncprobe` to `render.mjs` to force a GPU sync after each draw: GPU time then shows under `draw`. This is how the 2026-11-30 light-culling bottleneck was found (77 ms "encode" was really GPU shading).
- `js heap` growing a lot between first and last frame points to a leak.
- Final line of render-safe: `ok: <file> <MB>, <dur> s, wall <s> s, <x>x realtime`.

### Measured numbers (2026-11-30, M5 Pro)

| Render | Result |
| --- | --- |
| Soulmate Hand, 0 to 20 s, 1080p | 12.6 fps before, 236 fps after point-light frustum culling. Output MP4 identical to baseline (PSNR inf). |
| One Call, full 148.9 s (4468 frames), 1080p | 37 s wall, 130.9 fps. |
| Example, 61 s | 10 s wall. |

Cause: every set lives in one scene, 600 m apart. Each point light (15 m range) adds a lighting loop on every
pixel, and a film carries 100+ of them. `cullLights()` in `src/stage.ts` now hides, for each draw only, any point light
whose 15 m sphere is outside every film camera's frustum. The frame does not change.

## 10. What AI should edit and what to leave alone

| Area | Rule | Why / check |
| --- | --- | --- |
| `episodes/<NN>/episode.json`, `production/` scripts of the new episode | Edit freely | Only affects that episode. |
| `kit/data/*.json` (cameras, characters), spots files | Edit freely | Data. Additive changes are safe; changing an existing number changes every episode that uses it. Run `python3 -m unittest kit.test_kit`. |
| New kit helpers (new functions or files) | Edit freely | Do not change existing signatures. |
| `kit/*.py` existing code | Edit with care | Other episodes depend on it. Run `python3 -m unittest kit.test_kit`. Parity idea (not a script today): rebuild ep05 through the kit and diff the `.blockfilm` against the committed one. |
| `scripts/*` | Edit with care | The render pipeline and its safety gates (lock, heat, ffprobe). Test with a short `--start/--end` render or stills. |
| `src/*` (stage, rig, animation, export, render) | Core, avoid | A change alters every episode. Require before/after stills of at least two older episodes at the same times, and compare. |

## 11. Known limits and gotchas

- **Phrase lookup scans forward.** `Timeline.at()` starts at a cursor that moves past each match. Shots must be listed
  in story order, and each phrase must appear after the previous one. A phrase that is not found stops the build:
  `phrase not found after word N`. Use enough words to be unique. `lead` is 0.08 s before the word.
- **Coordinates are set-local.** Do not add the set's `x` yourself.
- **Sets 600 m or more apart.** All sets share one scene and the camera far plane is 240 m. Closer sets show through.
- **`height` override versus `subject_h`.** In a camera, `height` is the aim point as a fraction of the subject
  (0.86 is head height). `subject_h` is the subject's size in metres, a Python argument; in a spec it comes from the role's `h` or `characters.json`.
- **Actors exist per shot.** There is no actor that persists across shots. Each shot repeats the actor with its position, outfit and face.
- **Presets other than `close` are starting values.** Only `close` is tested in `test_kit.py`. Check the contact sheet and adjust
  `distance`, `height`, `cam_height`, `focal`.
- **A shot shorter than 0.3 s** prints `warning: short shot`. The first shot always starts at 0.
- **Hollywood grade and bokeh cost more GPU.** `grade: "Hollywood"` adds bloom and a grade pass; bokeh runs when a camera has aperture above 0. Render speed drops; use `Story` for previews.
- **Spec limits.** Spec cameras cannot use a per-shot camera path, and props cannot move. Use a Python build for those.
- **One render at a time.** The lock enforces it, and the heat gate is 80 C. Do not start renders in parallel or bypass the lock.
- **Voice is paid.** Never re-run TTS to test. Ask the owner before regenerating a take.
- Walking `path` keys ease in and out, so an actor slows near the end of a path; below 0.25 m/s the rig switches to Idle. End the path slightly after the cut, or add a final key past the shot, if the walk must run to the last frame.
