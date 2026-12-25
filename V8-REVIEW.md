# Triple Circuit V8 prototype review

The previous timeline could distribute unused time over too few lines. Short audio plus repeated front-facing poses made that slack visible. The scheduler now measures 20 ms audio windows, rejects insufficient material and limits the reaction time available to each shot. Coverage counts the span between the first and last active window in each line, including internal pauses. The free story editor has two revision attempts for generated material. Local custom scripts that miss the target get a measured error. Live Gemini rewriting remains unverified.

## Actual consecutive runs

| Script | Generation | Frames | Dialogue spans | Longest decoded quiet interval |
| --- | --- | ---: | ---: | ---: |
| Tea shop, 9 lines | e3a3b199-0b52-4e6e-a1f7-33b3eef02122 | 900 | 23.24 s of 30 | 0.82 s |
| Coffee shop, 36 lines | 1dcf3413-2098-4f25-a455-4a080c92ccd6 | 3600 | 96.84 s of 120 | 0.82 s |

The test harness submitted two authored Tamil scripts through automatic production using cached Piper takes. Chrome played and sought through both 1080p files. Decoded PCM correlation measured 0 ms lag in 45 windows. This checks mux timing. It cannot establish phoneme accuracy or natural acting. Sampled frames at one and four second intervals respectively and listened to excerpts across each cut. Fixed headroom after the first pass and rendered both again. Story, direction, audio, output digests and sampled scene signatures differed across runs.

## Reproduction

Run node direction-check.mjs, node v8-test.mjs and then node v8-test.mjs long with the application running. Pass the two output IDs in order to node v8-compare.mjs and node v8-playback.mjs. Pass the long ID to node v8-pacing-check.mjs for scheduling checks on real excerpts at 10, 15, 30, 37, 45, 60, 90 and 120 seconds. Only 30 and 120 were exported in these tests.

## Art and limitations

Kenney and itch.io access was limited. No matching pack with confirmed usable files was integrated from those sites, OpenGameArt, CraftPix or Tiddybub. Original SVG shop layers and props plus individually credited Twemoji illustrations are listed in public/art/manifest.json and public/art/CREDITS.txt. Keep the attribution with distributed work. The existing PixiJS and JS animation stack serves the shots. Anime.js would duplicate interpolation, Phaser and Three.js introduce other scene systems, Rive requires authored rigs and Remotion would duplicate the export pipeline.

The two shops share a layout. Other environments and props still include simplified procedural art. Rule-based direction can misread implied locations. Front-facing rigs give limited eye contact and repeated blocking, especially in the long cut. Additional three-quarter, side, rear, seated and vehicle poses, grip hands and hidden limb artwork are needed for convincing turns, over-the-shoulder coverage, eating and riding. The other three cast members and remaining locations need separate visual review. Piper uses one male voice across this cast. No ambient effects were mixed. These are review cuts only.
