# Triple Circuit V10 motion report

[Open the 24 silent five-second studies](http://127.0.0.1:4183/motion/). Choose the character, then the action. Each MP4 is H.264 at 1280 × 720, 30 fps. Chrome played all 24 distinct URLs. To review offline, open rig-check/v10/index.html alongside the files.

## Diagnosis and scope

V9 used a textured body lattice with separate elbow, wrist and digit sprites. The body root changed scale and moved in depth during walking. Leg offsets were periodic and did not compensate for that root motion. Forearms already had two-link IK, but the projected elbow path assumed one reach distance across different forearm lengths. The tea grip hid fingers and painted substitute marks over the glass. The sit state blended over time, but entering a hand target could displace the elbow in one frame.

The six approved profiles now have individual leg pivots. The feet use a support schedule with a free-foot arc. The leg solver uses thigh and shin lengths and projects knee bend into the frontal lattice. Pelvis and shoulder counter-motion feed the same mesh. Arm chains retain parented sprites and overlap at the original artwork sockets. The projected cup elbow follows shorter wrists and the foreground fingers come from the character layer. The body uses weighted regions, not a separate rotatable cutout at every joint. The front projection limits realistic depth.

PixiJS and Anime.js were already available. Existing interpolation and small scalar solvers cover the two-link calculations without adding gl-matrix or a second timeline. No new dependencies, generation services or voice changes.

## Verification

Run npm run build, start the app, then run node v10-tests.mjs 0. Inspect John before running node v10-tests.mjs 2 3 4 5 1. Run node v10-verify.mjs and node v10-gallery-test.mjs. The test renderer uses the shared production stage. Study A supplies extra lateral travel so the gait can be examined separately. Study C has no speaking track. The debug tool node v10-debug.mjs 0 uses the separate capture query with bones enabled. Debug stills are under rig-check/v10. Standard renders do not request that flag.

The 24 final logs contain 3,600 samples. The largest recorded support-target change during consecutive contact frames was 0.000 units. The maximum wrist-to-target distance during grip was 2.32 units. Both measures use the 1920-wide scene coordinate system before camera projection. They do not certify subpixel placement in the compressed image. The verifier also checks frame count, knee limits, elbow and wrist discontinuities, intermediate sitting states and release. Review the independently decoded contact sheets for visual defects.

## Remaining limitations

Forward-facing source artwork produces a lateral step and a shallow weight turn, not a real profile walk or a turn revealing the character's back. The shorter projections under a sari and long dress approximate unseen knees. The eight hand configurations adjust the original palm, wrist and fingers. They cannot expose a hidden palm or supply a distinct pointing index or closed fist. A professional multi-angle pass needs approved matching side and three-quarter poses, seated clothing folds, concealed legs and separate hand drawings. No external character artwork has been added.
