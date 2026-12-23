# laura • Maya portrait
Use /characters/laura/laura.glb. Head carries a transparent face plane with an embedded smile. Engine Actor uses the Maya portrait and preserves the character's lash color. Use face keys like smile, beaming, gasp, worried, tease and talk. Optional face.speech takes [start,end] intervals in seconds. Standalone viewers display only the smile.
From the repository root run node characters/laura/build.mjs for the local Vite and Chromium export and faces.png, then node characters/laura/check.mjs to verify unchanged geometry against sculpted/. The shared source is characters/portrait-test.html with characters/portraits.mjs. The archived sculpted/ build contains the prior fitting source. Run preview.py from the character folder for review.png. Check heat and render lock first.
+Y up, +Z forward, sole -0.04, scale 0.388 for 2 m and lift 0.016 m. Torso parents Head, arms and legs. See manifest.json for pivots. Check hair, shoulder and skirt clearance beyond the shallow stride. No cloth simulation.

Owner approved the Maya portrait and current look. The approved-maya folder holds the reference export and stills.
