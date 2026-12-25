# Triple Circuit · V4 facial animation

Run npm ci, npm run build and npm start. With the server running, npm test exercises the recorded room scene, while node study.mjs creates six isolated 480×480, 15 fps diagnostic MP4s using shared test recordings. Run node verify-sync.mjs followed by the study directory to measure decoded audio lag. Each normal render writes its own film.mp4.qa.json and manifest. The main output is 1080p at 30 fps. The camera and face cues are evaluated at absolute frame times.

alignment.mjs uses the GPL-3.0 eSpeak NG Emscripten package strictly for phonetic transcription. See node_modules/@echogarden/espeak-ng-emscripten/COPYING and https://github.com/echogarden-project/espeak-ng-emscripten for licensing and sources before redistribution. No speech is synthesized by this package. Timings are acoustic estimates. Do not treat them as validated phoneme boundaries. See SKILL.md for V4 QA and asset requirements.

## Run
Use Node 22.12+, npm, Chrome stable, FFmpeg and ffprobe on PATH. Run `npm ci`, `npm run build`, then `npm start`. Open http://127.0.0.1:4183 using that exact origin. Run `npm test` in a second terminal. Use `node_modules/.bin/tsc --noEmit --skipLibCheck --target esnext --moduleResolution bundler --module esnext --jsx react-jsx main.tsx stage.ts` for types.

## Voice workflow
The initial scene is a recorded variation. Generate Story keeps the recorded John and Senior Crush room dialogue unless a custom script is provided. Use original script opens the alternate wording and requires matching audio. After editing, preview each recording before rendering. Upload one clip per turn (up to 3.28, 2.18 and 4.18 seconds). Take A, B and C are audition slots in browser memory. Download the MP4 before restarting. The reference preset reloads the demo. A changed speaker or text invalidates the matching take. Failed requests never invoke the old synthesizer.

For optional neural previews use only a billing-disabled Gemini project. In the local ignored .env file put GEMINI_API_KEY and set GEMINI_FREE_ONLY=true only after verifying no paid access. The flag records your confirmation and cannot query billing. Each Preview Gemini action sends that line and direction to Google. Free usage is subject to project quota and data terms. Do not send private dialogue without consent. No credentials are bundled. A quota failure stops the request. Check [pricing](https://ai.google.dev/gemini-api/docs/pricing), [Tamil TTS](https://ai.google.dev/gemini-api/docs/speech-generation) and [current limits](https://ai.google.dev/gemini-api/docs/rate-limits). Azure lists [0.5 million free neural characters per month](https://azure.microsoft.com/en-us/pricing/details/speech/) and [Tamil voices](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support). No Azure integration or billing account was used.

Run node sample-cast.mjs only with confirmed free access. It requests three direction variants per character and stops at the first error. Review auditions before choosing voices. The six suggested voices are provisional. Use the uploads for locally saved takes. The provider connection requires a live test.

## QA and scope
npm test uses the recorded variation and checks cancellation, playback, seek, download, upload and missing-take handling. node rig-test.mjs checks the six meshes with a fixed local manifest for deterministic frame rendering. It reuses motion cues only for still-frame QA. Portrait framing and alternate casts need further review. The longer durations remain locked. Test assets are private. Do not expose this development server or the recordings publicly.

The current voice excerpts in takes/ are edits of local Gemini clips. Opening from 5b507c03 Trim, reply from c501cdbf, punchline from b27e0916, laugh from e31deb60. These sources differ in performance, background and wording. Neither the original script nor a new neural cast has been approved. There is no cloning or video generation service. The rig uses continuous sheet texture deformation with weighted neck, arm, wrist and face controls. Audio energy and frequency estimates drive viseme approximations. Clean alternative poses, independent lids and brows, hand views and artist-drawn visemes are needed for full acting range.

## Sources
The attachment included the brief only. The provisional local Downloads sheets are J_Character, Senior_Crush_Character, Ram Character Model Sheet, Siva_Characters, Priyanka_Character and Meera_Characters, respectively public/0–5.png normalized to width 1800. The orange shirt matches the adjacent project's John reference. ref.jpg samples Animated_character_speaking_in_room_36eeacb6.mp4. Confirm identity and rights before distribution. Keep artwork private. Flat talking poses have limited face detail. The left actor is mirrored. The talking pose is provisional. Keep all artwork private.

## Deployment and costs
Local development and QA use existing Chrome and FFmpeg. No paid requests, cloud deployment or model downloads. Check GSAP and FFmpeg build licensing before hosting. No external skill code was imported.

[Spaces](https://huggingface.co/docs/hub/spaces-overview) lists 2 vCPU, 16 GB RAM and 50 GB ephemeral disk for Basic CPU but requires a paid plan to create compute Spaces. Static hosting cannot run this encoder. [Gemini quotas](https://ai.google.dev/gemini-api/docs/rate-limits) depend on the project. No free account entitlement was established. Keep providers disabled.

For private staging on an existing verified no-cost host with Chrome and FFmpeg, copy the source and public directory privately, run the same install/build/start commands and forward the loopback port with SSH (ssh -L 4183:127.0.0.1:4183 user@host). No public endpoint is configured. Before public deployment add authentication, per-user job ownership, storage expiry, concurrency limits and quota enforcement. Do not expose the current development service directly.



