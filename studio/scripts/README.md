# studio/scripts

Run from anywhere; the studio dev server must be up on 127.0.0.1:5210 (`cd studio && npm run dev`).

## render-safe.mjs (production entry point)
`node scripts/render-safe.mjs <project-url> <out.mp4> [--stills a,b] [--res 1080|720] [--start s --end s] [--stall s] [--hot]`
Takes the render lock, waits until the chip is under 80 C (skipped with `--hot`; if the temp cannot be read it warns loudly and continues), runs render.mjs, then checks the file with ffprobe (h264 + aac, 9:16 size for the res, duration within 0.1 s of end-start). Stills mode only checks the JPGs exist.
Exit: 0 ok, 1 render/verify failed, 4 lock held by a live render (stale locks are removed).
Env: `RENDER_LOCK` (default /tmp/roblox-render.lock), `RENDER_MJS` (render script override, tests only).

## render.mjs (low level, no lock or temp gate)
`node scripts/render.mjs <project-url> <out> [--stills a,b] [--res 1080|720] [--start s --end s] [--stall 120] [--syncprobe]`
Prints progress every ~5% (frames, fps, elapsed, ETA). Exit 1 on render error, page crash/close, no status change for `--stall` seconds (default 120), or dev server unreachable.

## chiptemp.py
`python3 scripts/chiptemp.py [--max 80] [--wait]`
Exit: 0 below limit, 2 at/above, 3 cannot read sensors. `--wait` re-checks every 120 s until below. `from chiptemp import read_max_c` returns `(max_c, sensors)` or `None`.

## contact-sheet.mjs
`node scripts/contact-sheet.mjs <project-url> <slug> [--res 720|1080] [--hot]`
Renders a still at the middle of every `shot` clip through render-safe, tiles them 7 across (42 per sheet) into `studio/renders/<slug>-sheet-N.jpg`, row-major in shot order. Replaces the per-episode sheet.sh / qa.sh. Exit 0 ok, otherwise render-safe's code or 1.
