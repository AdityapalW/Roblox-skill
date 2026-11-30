# Studio (browser editor)

Local Three.js film editor with a reusable library of rigged characters, outfits, sets, props and cameras. The editor is based on BlockFilm Studio (commit `53c9dc1`).

## Run

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5210/.

## What's here

- Editor UI: Preview / Build / Animate / Camera modes, scene list, inspector, timeline (shots, keys, clips, captions, lighting, audio), undo, autosave in the browser.
- Project format: `.blockfilm` JSON (`src/project.ts`, `src/storage.ts`). Time is absolute; frame n = n / 30.
- Browser export to MP4/WebM (`src/export.ts`, uses mediabunny).
- Timeline "Notes for Claude": the dev server writes them to `edit-notes/<project-id>.json` (see `vite.config.ts`).
- Caption font: Poppins Bold (`public/fonts`, OFL licence).

The editor can play imported audio and includes procedural ambience and sound effects. Projects autosave locally in IndexedDB (`studio-projects-v1`). The headless renderer is in `scripts/render.mjs` and writes to `renders/`.

## Shared asset library (build every episode from it)

Everything an episode makes is saved here and shows up in the editor for the next one.

| Editor | Lists | Source of truth | Add new |
| --- | --- | --- | --- |
| Characters tab | cast members | `public/cast/manifest.json` (+ `<id>.glb`) | `node cast/export/build.mjs` |
| Inspector → Outfit | any cast member's clothes + outfit-only donors | `public/cast/wardrobe.json` (+ `outfits/<id>.glb`) | `studio/cast/wardrobe/build.mjs` |
| Inspector → Hair colour / Hide hair | tint (e.g. grey for an old self) or hide for hats/wigs | per actor (`entity.hair`) | — |
| Props tab | prop packs | `public/props/index.json` → `public/props/<pack>/manifest.json` | a pack under `studio/props/<pack>/`, copied to `public/props/<pack>/` |
| Sets tab | environments (placed as one group with its framing cameras) | `public/environments/index.json` → `<dir>/<Name>.blockfilm` | a set under `studio/environments/<dir>/` (`set-kit.mjs` helps) |

After adding a pack or a set, run `node scripts/index-library.mjs` (from `studio/`). It also maps each set's embedded models to their files, so placed sets reference URLs and projects stay small. Projects may reference same-origin files (`/cast/…`, `/props/…`, `/environments/…`, `/episodes/…`); external hosts are rejected.

Film tools: **split-screen shots** (Shot clip → Split screen: a second camera or black for the bottom half), **rain** (lighting presets `Overcast Rain`, `Roblox Storm`, `Lightning Flash`; it stops under a roof), `Underwater` and `Moonlit Memory` presets, **caption height** (Project tab), and props **attached to a library actor's** hand, foot or head (Attach to character). Composition and lighting lessons from references: `../docs/film-language.md`.
