# Episode 11 south woods
The owner approved the layout in approved-02. The older width proposal was rejected. Production is procedural and uses the loaded Fantasy Town GLTF meshes and original Wildflowers material. Open /sets/fountain-road/ through the project Vite server. The comparison button switches the added South woods group and restores the source geometries. Edit woods.js, with review cameras in review.js. The original draft.js is retained for recovery.

engine/index.js installs this once after the first stage evaluation only for ep11 with town set to fantasy-town. The stage must establish model transforms before terrain edits. Episode 6 and original town files remain unchanged. Reload existing editor tabs after saving edits.

World metres, Y up, +Z outbound. Fountain [0,0,36], Liam scale mark [0,.07,50], demon approach [0,.07,66] toward −Z. Walk x=0 to z112 then x=path(z) on rise(z)+.045 to z208. For outbound yaw use atan2(path(z+.1)-path(z),.1). Keep the 3 m lane and seed 611. South woods at origin contains Rolling woodland, Trail, Town daisies and meadow grass, instanced Trunks, Fir, Crowns, Understory, Limbs, Leaf sprays, Boughs and Trail gravel. Static scenery. Edit land for hill profile. No separate GLB captures the runtime terrain replacements.

Run node sets/fountain-road/check.mjs for source geometry and 160 centreline samples. Preview stills use camera names. shot*.jpg are zero-based Episode 11 editor samples. No clearance guarantee for off-path staging, aerial map edges or distant end beyond z208.
