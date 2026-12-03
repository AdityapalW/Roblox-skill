# Named spots

One file per set directory (`studio/public/environments/index.json` `dir`), e.g. `bedroom.json`.
Each spot is `name: {"p": [x, y, z], "source": "episode file:line", "note": "optional"}`.
Positions are SET-LOCAL (before the set's world x offset); `Film.W(set_key, p)` adds the offset.
Only record values that exist in an episode build.py; `source` says which line.
Load with `Library.spots("bedroom")` -> `{name: [x, y, z]}`.
