# Parity check and engine originals

- `orig_build.py` = episode 05's build.py with only its paths patched; `kit_build.py` = the same shots on the kit; `cmp.py` compares their JSON. Last run 2026-11-30: identical. Outputs go to the scratchpad paths inside the scripts; edit those paths before rerunning.
- `engine-originals/` = the files as they were before the 2026-11-30 engine-audit edits (stage.ts, export.ts, render.ts, render.mjs; rig.ts and animation.ts unchanged). To revert: copy them back over studio/src/ and studio/scripts/.
