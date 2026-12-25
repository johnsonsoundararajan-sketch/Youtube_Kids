---
name: triple-circuit
description: Create, direct, review and package Triple Circuit Tamil and English comedy with the local JavaScript renderer and consent-based YouTube workflow.
---

# Triple Circuit V10

## One-click production

The default path is story selection or direct script entry, Generate Video, review, video approval, packaging, publishing review and separate explicit upload confirmation. Never require audio uploads, per-line voice buttons or plan approval. Keep advanced auditions and user-provided overrides optional and collapsed. Show only scene number, speaker, dialogue, action, expression and framing in the script. Default to conversational Tamil in Unicode. Allow exact custom dialogue and optional English.

Freeze the current story under a fresh job UUID. Resolve the cast and location, match locked reference audio only on exact speaker and text, and synthesize all other lines with the configured billing-disabled Gemini TTS project. Use the existing character mapping, including saved approved voice settings where available. Never silently substitute paid services, invented voices, robotic speech, silence or a different speaker. Give a clear failure and Retry on outages and quota errors. Aari has no approved automatic voice. Preserve explicit manual overrides only for their exact dialogue and speaker.

Automatically measure actual speech, align phonemes and visemes, animate the speaking face, listener reactions, hands and body, resolve setting and props, direct shots, stream scene frames, mix audio and verify the final MP4. Keep the animation engine local. Report preparation, voice generation, lip alignment, animation, rendering, merging, verification and readiness from real job events. Never announce readiness before verification. Discard stale preview and approvals on every change. Ignore late responses from superseded jobs. Keep scene-only corrections bound to their verified parent.

With a confirmed free project, run npm run test:auto for two different consecutive 10-second Tamil scripts through Chrome. Check actual playable MP4s, audio and frame changes, cue ownership, IDs, story hashes, seek, voice timing and visual consistency. Do not publish from tests. Keep longer render tests gated by user approval.


## Production contract

Keep a single vertical studio with channel controls, format and duration, cast, script, recordings, scene plan, screening, packaging and optional publishing. Defaults are Tamil and a ten-second test. Support horizontal 1920 × 1080 and vertical 1080 × 1920 at 30 fps, preset and custom durations and one or more cast members. Test 60 and 120 seconds only after the owner approves the ten-second prototype. Changing the duration is not approval to upload.

## Comedy and script review

Adapt J-JK comedyEngine, its Tamil dialogue, continuity, idea, story-development and script-review skills, and yt-script and yt-shorts. Pick an everyday friction point in the selected category. Avoid teaching and puzzles unless explicitly requested. Offer three different premises with a first-line hook, a believable response, escalation and a payoff connected to the opening. Never announce the punchline. For solo scripts use self-talk. Use natural Chennai Tamil or requested English. Read custom input as dialogue or expand the concept only when asked. Check voice, causality, joke quality, progression, surprise and visible action. Reject duplicates, unrelated actors and filler. Score specificity, direct address, stakes, curiosity and brevity using the adapted hook heuristic. Show scores as writing guidance only.

## Timeline and regeneration

Review exact dialogue and casting. Generate dialogue automatically, measure PCM samples, align phones and pass the timed plan directly to the renderer. Each scene identifies generation, scene ID, location, background, cast slots, speaker, text, emotion, face, action, gesture, listener response, shot, camera movement, props, effects and transition. Preserve continuity across conversations. Never truncate a line. Extend runtime or revise the recording with the owner. Make the plan inspectable in review. Only the current speaker mouths dialogue. Use the local renderer exclusively.

Create a UUID per build, immutable script snapshot, manifest, independent PCM, timeline, numbered scene clips, unique MP4 and verification report. Stream frames into FFmpeg under backpressure. Retain final outputs and editable scene masters. Clear transient mix files. Reject missing or stale speech, wrong cast, cue ownership errors, mismatched duration, format, hashes or embedded ID. Reset preview and approval on edits. Reuse only verified unaffected clips in an explicitly selected scene correction. Require full regeneration if timing or unrelated scenes change. Check actual playback, seeking and download. Run npm test, npm run test:ui and node offline-check.mjs. Never report fixture results as live Google tests.

## Packaging and YouTube consent

Apply yt-package, yt-seo and yt-chapters after the owner reviews and approves the actual MP4. Produce five truthful alternatives, a recommended title, concise description, keywords, tags, three to five hashtags, thumbnail concept and text, search queries and a pinned comment in the requested language. Avoid invented popularity data. Keep suggestions editable. Chapters must start at zero, have at least three entries and leave at least ten seconds per chapter. Use verified timeline boundaries. Keep the title promise and thumbnail complementary.

Use dedicated server-side TC credentials, signed single-use OAuth state, consent, encrypted refresh storage and the official YouTube Data API v3. Do not import old credentials. Recheck connected channel, approved generation digest, editable metadata, audience, disclosure, visibility and category. Require a separate explicit confirmation before any transfer. Display real resumable progress and only returned YouTube IDs. Scheduling uses Asia/Kolkata by default, converted to UTC and private until the future release time. Respect quota errors, audit restrictions, revoked tokens and duplicate locks. Reconcile ambiguous results in YouTube Studio before retrying. Do not auto-publish.

## Permanent full-body animation requirements

Keep the application layout, story generator, approved Tamil recordings and profiles, viseme timing and local MP4 export. Never redesign the cast or change proportions, hair, clothes, colors or facial identity. Use local JavaScript, Pixi, Anime.js, GSAP and FFmpeg. Use no paid APIs, AI video services or large local model downloads. Preserve approved audio and silence.

Use the named full-body masters in public/rigs. Register head, neck, shoulders, torso, upper arms, forearms, wrists, hands, fingers, thighs, lower legs, ankles, feet, eyes, brows, mouth and jaw. Keep separate source masks with native offsets. Use joint pivots, IK, smooth skin weights, ordered overlaps and foot contacts. Never shake or rotate a single flattened character to imitate movement. Report hidden joints, missing finger poses and unavailable views. Request alternate artwork before claiming fully articulated motions that depend on them.

Use motion.mjs for reusable breathing, stance, walking, running, sitting, rising, speaking gestures, pointing, waving, crossed arms, nods, laughter, surprise, confusion and listener responses. Use dialogue, emotion and setting to select actions automatically. Preserve manual overrides. Time accents to local speech, vary hand choice and leave rests. Keep listener reactions continuous across cue gaps. Maintain floor contact, lighting, shadows and camera continuity. Inspect for detached pixels, broken cuffs, implausible rotations, seams and fabric pulled by unrelated bones.

For every ten-second prototype, rebuild with npm run build and run node check-rigs.mjs and npm test against the running local server. Inspect each character individually, both movement extremes and transitions, and actual decoded MP4 frames with synchronized dialogue. Check all 300 frames are present, compare approved audio, inspect alignment diagnostics, fix defects and repeat. Separate automated sample checks from visual judgments. Record limitations honestly. Keep output at ten seconds until the user explicitly approves a longer prototype.

Current front-view limitations include grouped fingers, directional pointing, approximate crossing and seated poses, and short forward step cycles. Senior Akka and Meera have covered legs. Use visible fabric for the covered regions. Supply alternate palms, pointing fingers, crossed arms, seated poses and side views for accurate silhouettes.


## Universal facial animation
Use one generation UUID for the final approved PCM, exact spoken transcript, estimated IPA segments, per-frame cues, face rig, manifest and MP4. Never use an audition as a production take. Reject missing speech and mismatched IDs. Reuse locked recordings and verify source hashes. Record any differences between written and spoken Tamil. Do not change speed or pitch to fit.

For each recording, use the appropriate Tamil or English pronunciation dictionary per word. The local eSpeak NG dependency is used for text-to-IPA only. Score ordered phonetic candidates against 10 ms acoustic features. Keep silence at rest, blend adjacent shapes and prioritize bilabial closure. This is heuristic alignment. Prefer independently verified phone timestamps when available. Keep per-character widths, lip contours, jaw and cheek weights, teeth and tongue calibrated in the native mesh. Respect the speaker and audio reaction tracks. Test neutral, smile, laughter, surprise, blinks and listener gaze. Extend compatible characters with measured landmarks and their own face calibration.

Run validation before publishing a preview. Check estimated speech bounds, identity, frame count, cue variation, listener isolation, reverse seek and decoded audio lag. Keep the report beside the encoded video. Inspect actual MP4 frames at onset, closures, vowels, pauses and transitions for seams, floating features, distortion, frozen poses and unwanted motion. Listen to every turn. Only report phoneme accuracy against independent timed annotations. A 30 fps timeline or an audio lag measurement does not establish a sub-50 ms viseme error. Hold 60 and 120 second tests pending prototype approval.

Use public/rigs/0 through 6 in order John (white shirt), Senior Akka (maroon), Ram (orange), Siva (red plaid), Priyanka (floral), Meera (black sari) and Aari (blue striped sweatshirt). Each rig.json identifies its full-body master and native layer offsets. L and R are viewer-relative. Rebuild with node prepare-rigs.mjs from the seven named Downloads originals. Preserve locked voices. Aari uses uploaded speech only. Never repaint or invent missing hands. Ask for alternate hand positions, open mouths, closed eyelids and side views when those poses are needed.

Lock John's approved prototype WAVs 0 and 2 and verify their hashes. His Gemini setting remains Puck, but the WAVs came from source videos and have no known matching synthesis identity. Never substitute a new take for them. Verify new dialogue separately before claiming identity continuity.

Audition Senior Akka with “ஆமாங்க, நான் சிங்கிள்தான். ஏன் கேக்குறீங்க?” Use the three directions in akka.json. Never save a permanent choice without explicit approval. Read auditions/akka/approved.json only when present. An uploaded audition does not confer a synthetic voice ID. Request a matching spoken take for different text. After approval, refresh only her prototype line and timings, retain the original story and verify John’s isolated PCM, speaker isolation and reaction timing in the actual export. 

## Voice profile maintenance
Keep a distinct profile per actor. For a Gemini project confirm billing is disabled and check its current free allowance. The local flag is an operator assertion and cannot inspect the billing account. Use only enabled free access, stop on quota errors and never retry through a paid route. Without a qualifying service use actor-approved recordings. No robotic fallback or silent substitution of different dialogue.

For optional voice profile changes, audition candidates before locking a new voice. Compare intelligibility, mic distance, breath, casual Chennai phrasing, Tamil-English switches, emotional response and joke timing. Reject newsreader delivery and artificial pitch. Preview each line against its exact speaker and text. Recheck continuity across the assembled exchange. Treat reference excerpts as comparison material and identify wording differences.

## Motion and character lock
Use the original face texture and a continuous joint-weighted mesh. Inspect shoulder, elbow, wrist and neck bends, breathing, head turns, gaze, eyelids, brows, jaw and listening reactions. Check silhouettes against light and dark surfaces. Avoid seams, white outlines, mouth overlays and static image shaking. Drive mouth shape from the exact PCM used in the mix. Inspect closures and vowel rounding against audio and check silence frame by frame. Never describe amplitude-based estimates as measured phonemes. Keep room lighting, depth, shadows, eyelines and positions consistent. Ease the camera toward the response and back to the pair.

Collect V1, V2 and reference frames, measure the encoded soundtrack and inspect the actual MP4. Log residual defects and missing layers for each actor. Hold 60 and 120 second tests until the owner explicitly approves the improved prototype.

## Audit
Check Node, npm, FFmpeg with libx264 and AAC, ffprobe and installed Chrome. Verify the sheet-to-name mapping against the owner's references. Inspect a contact sheet of the source clip. Record pose gaps, source resolution and identity uncertainties. Never substitute a redesigned character. Confirm billing status, quota, usage rights and license before adding any remote service.

## Story and framing
Choose the format and one or more actors. Use one concrete question in the first second, a believable short reply, a reversal and a silent reaction. Read the Tamil aloud. Reject dialogue that needs excessive time compression. Keep the hook intelligible on mobile. For Shorts keep eyes in the central safe area and leave room for the platform controls. Avoid recaps. Record the two-shot, reply cut and return shot in the manifest, with fixed screen direction, props and lighting.

## Rig and sound
Extract the connected silhouette from the talking pose. Register joints in sheet coordinates. Rotate the head at the neck and the forearm relative to the upper arm. Check overlap around hair, cuffs and fingers at both gesture extremes. Use phoneme timings where available and verify speech against PCM energy. Clear mouth motion during pauses. Give the listener a reaction. Allow a short beat before the payoff. Keep the approved track and measure the encoded program near -14 LUFS.

## Capture
Use one UUID, a new browser context and fresh PCM for each take. Render by absolute time. Verify a frame after a reverse seek before streaming the planned frames with the mastered track. Check the embedded ID against the manifest, confirm two streams and reject partial renders. Never recover by showing another take.

## Review
Run npm test with the production server running. Inspect every beat from the encoded MP4 and listen through the final pause. Verify mouth closure, identity, framing, joints, clarity, continuity and the payoff. Reject failures even when file checks pass. Compare the room, college and bus scenes. Hold longer formats until all three meet visual and audio requirements.

## Publication gate
After approval, pair a short title with a distinct thumbnail reaction that raises the same question without revealing the punchline. Draft one accurate description and relevant Tamil comedy tags. Review retention at the reply cut and final pause before revising future edits. Never publish automatically.

Editorial ideas adapted from the MIT-licensed [YouTube Agent Skill](https://github.com/jakeschincariol/youtube-agent-skill). No upstream code or skill text is bundled.

## Offline Tamil dialogue
Keep Gemini and saved profiles as the default. When the user selects Offline Tamil (Piper), use local synthesis for every line, bypass saved takes and Gemini, and never fall back to cloud services on failure. Use Custom story to avoid online story generation. Explain that ValluvarNeural and HemaLatha are shared voices. Keep approval mandatory before publishing.
The local Windows runtime uses Python 3.11, piper-tts 1.9.2 and onnxruntime 1.22.0 under .tc-private/piper/env. Load the two ONNX models and their corresponding .onnx.json configs from https://huggingface.co/Jeyaram-K/piper-tamil-voices as ValluvarNeural and HemaLatha under .tc-private/piper. Skip training checkpoints. Verify hashes in offline.py. Run node automatic-check.mjs --offline for the ten-second browser test.


## V7 cinematic production and review

Read the complete Tamil or English story before allocating voices. Distinguish a mentioned place, a destination, active travel, physical arrival and interaction. Keep a beat sheet with speaker, timing, intention, travel direction, transport, entry and exit poses, blocking, light, weather, held objects, ownership and camera. Keep directions outside spoken text. Carry the same geography, cast identities, seat assignments, handedness, lighting and props across cuts. Never assume a location changed just because it was mentioned.

Build layered 2D sets from the existing art, reusable components, parallax and contact shadows. Establish geography before moving closer. Prefer one motivated camera move per beat, keep the speaking face clear, and leave a reaction hold on a punchline. Use the original layered skeletal rigs, mesh deformation, IK, eye contact, breath and anticipation. Bind props to the active hand, blend pickup, transfer and release, and plant feet during strides. Never substitute global PNG movement for a physical action. Seat passengers behind vehicle geometry, connect driver hands to controls, animate the scenery, and require safe rider capacity, helmets and footrests. Reject unsupported poses instead of claiming a pass.

Keep the existing free-only and explicitly selected offline voice paths. Synchronize speech to its own measured waveform and animate only that speaker's visemes. Preserve the separate publishing approval. Validate continuity and rig availability before export, then verify unique generation, plan, audio and film identity. Run node direction-check.mjs and node cinematic-check.mjs for the approved 20–30 second John, Ram and Siva travel regression, then node scene-qa.mjs with its job ID. Inspect decoded frames throughout the MP4, including vehicle contacts, gait, handoff, facial performance, speaker alignment, scale and cuts. Pixel changes alone cannot verify poses. Record missing art, sound or unverified behavior explicitly. Keep other long productions gated on approval.

## V8 production and review

For every requested length, write a hook, setup, development, conflict, twist and payoff in distinct conversational Tamil Unicode lines. Measure actual clip bounds and allocate only motivated reaction beats. Target 75–90% dialogue spans and duration within 3%. Reject unintended silence over two seconds, duplicates, retiming, frozen holds and idle padding. Revise generated scripts against measured audio and remeasure. Keep offline custom scripts private. Report unresolved timing conflicts.

Lock each generation to its story, direction, cast, voices, PCM and output. Track location, destination, weather, poses, eye lines, prop ownership and hand contacts across cuts. Validate scene requirements before encoding. Reject unsupported locations, angles and poses. Require licensed illustrated layers and manifest entries with attribution, paths, dimensions, style, camera angles and anchors. Retain credits in distribution. Match lighting, foot shadows, seat height and occlusion. Animate reach, grip, lift, use and release with constrained joints. Vary listener beats and use motivated establishing, medium, reaction and detail shots with headroom. Require additional artwork for unsupported anatomy.

Use existing JS rigs and approved voices, automatic audio and lip sync. Never silently change providers. Load only scene assets, reuse textures, stream encoding and clean intermediates after verification. Keep final MP4s. Verify decoded audio alignment, duration, gaps, movement, resolution and generation identity. Inspect actual frames and listen across the entire cut for expression, anatomy, contact, continuity and lip sync before approval. Run consecutive distinct stories including the authorized 30s tea and 120s episode regression tests. Record limitations and reject visual failures. Require explicit approval before publishing.

## V9 character performance

Preserve the approved character masters and their original proportions, complexion, clothing, hair and faces. Verify each rig and every layer against identity.json. Only change the lock after artwork approval and pixel checks. No third-party characters. Reuse licensed, credited scenery and props including the existing tea shop. Keep real audio pacing and one-click production, without filler, paid services or manual uploads.

Direct each speaker and listener independently from intent, addressee, measured speech, pauses and context. Blend gaze, blinking, head tilt, brow, shoulders, balance and varying hand gestures. Keep feet planted and animate entry into and exit from seats with staggered timing, continuous joints and furniture occlusion. Constrain elbow and wrist projections, attach the glass during the grip and check the rim, release and table contact. Drinking is a listener action only. Schedule a separate suitable beat or reject the conflict. Preserve dialogue. Prefer composed cuts for establishing, pairs, speaker details, reactions, objects and the payoff. Never shake an entire character.

Run node v9-check.mjs, node direction-check.mjs and the TypeScript check. Render the unchanged tea story using node v8-test.mjs. Inspect the encoded MP4 at intervals throughout and densely at seat, reach, grip, lift, lip contact, return, release and reaction. Verify speaker cues against audible dialogue and decoded video. Run node v9-rise.mjs with the tea generation ID for the separate rise study. Distinguish planning tests from rendered footage. Report unsupported poses and remaining defects. Require explicit publishing approval.

## V10 skeletal motion and release gate

The approved cast is John, Ram, Siva, Priyanka, Meera and Senior Akka only. Retain the identity lock and existing set engine. Use measured pivots and continuous skinning across the neck, torso, pelvis and shoulder sockets. Drive connected upper arms, forearms, wrists, fingers, thighs, shins and feet with constrained inverse kinematics. Derive travel from the alternating contact, down, passing and up phases. Lock each support foot in world space through contact and settling. Transfer weight, counter-rotate shoulders and pelvis, swing opposing arms and roll the free foot. Test the final step into and out of seating. Maintain chair, table and ground alignment.

Choose expressive hand shapes from the character's own artwork, with anticipation, stroke and recovery. Verify actual hand contact before grip, wrist tracking through the lift, lip alignment during the listener sip, tabletop return and release. Never invent hidden anatomy with basic shapes. Record missing grip, turn, foot and side-view artwork. Treat covered knees and frontal projection as limitations.

After building, run node v10-tests.mjs 0 for John first. Review each five-second encoded walk, gesture, sip and sit test. Use node v10-debug.mjs 0 for separate joint overlays only. Correct failures before rendering the remaining IDs 2 3 4 5 1. Run node v10-verify.mjs and inspect each encoded performance. Check frame continuity, real shoe positions, joint connections, silhouette, drink alignment and release. Instrumentation cannot establish anatomical realism. Do not regenerate the complete episode until the isolated tests pass. Preserve approved voice, timing and lip tracks. Keep debug output out of production and require approval before publishing.

## Automatic timing recovery

For full generations, aim for the selected duration first. Compress overlong AI dialogue or develop a short middle, then measure the actual new takes. Keep offline custom words local. When rewriting is unavailable or does not fit, automatically select a feasible whole-second duration from the measured speech, frame bounds and pause limits. Show the original and adjusted lengths in review. Never pad, truncate audio or change speed. Run node overlength-check.mjs and its ai variant for a 13.4 second sample targeting 10 seconds.


## V12 illustrated artwork
Resolve settings and props across the full story before voice generation. Use the shared library.mjs registry, approved commercial artwork and project originals only. Record provenance, license, dimensions, style, anchors, adaptations, scene usage and hashes. Never import external characters. Keep approved rigs, lip sync and voices unchanged. Recover missing files only from verified compatible sources. Report gaps without substituting procedural props, emoji or unrelated sets. Use the same locked manifest for preview, interaction, render and credits. Check grip, placement, occlusion, moving parts and continuity. Verify five-second tea shop, street and florist MP4s by decoding and inspecting frames. Developer inspection is optional. No paid APIs or manual uploads.

## Triple Circuit Explains V2

Apply these requirements only to Whiteboard Explanation. Preserve Animated Comedy, existing original character identities including J, selected voice profiles, acoustic lip cues, review and explicit YouTube approval.

* Use the classroom.ts illustrated room, framed writing surface, window light, stacked books, plant, contact shadows and perspective floor. Cache it once per render. Landscape places a fixed medium presenter on the left and approximately 70% framed board on the right. In portrait keep the board above the presenter. Respect the arm and Shorts safe areas. Suppress body translation, walking, running, head tilt and torso animation. Use the existing rig with blink, mouth, hand poses, and shoulder, elbow and wrist constraints. Aim from the elbow toward the active diagram in board coordinates and check the entire sweep for text occlusion.
* Build visual beats by meaning in explain.mjs and concepts.ts, independent of sample filenames, topic strings and absolute times. Carry relevant diagrams across related beats, add new evidence incrementally, and hold the completed conclusion. Never wipe between every line. Show physical effects through movement, such as travel along arrows, differing wavelengths and scattering paths reaching an observer. Mark schematic scale where needed. Keep the geometry proof, equation, process, comparison, history, map, chart, puzzle and object modules reusable.
* Render complete Unicode labels in Nirmala UI or an equivalent Tamil-capable font. Fade whole words instead of clipping through letters. Keep labels short and high contrast. Keep SVG dash drawing, seeded Rough.js, KaTeX and D3 shapes deterministic with DirectorTimeline.setTime. No wall-clock randomness. Verify source metadata, commercial permissions, attribution, dimensions and hashes before adding classroom or diagram illustrations. Exclude unverified assets and third-party characters. Check declared credits in each generation.
* For visual-only revisions preserve the original audio and mouth timeline. Build and test the 30-second sky explanation and an unrelated subject in another aspect ratio. Decode the actual H.264/AAC videos, sample every beat and inspect consecutive frames across concept boundaries and during pointing. Verify digest, duration, frame count, measured loudness, decoded audio lag and deterministic reverse seeks. Use node board-v2-verify.mjs sky triangle for comparison with the original fixtures after rendering. Report limitations honestly.

## Triple Circuit Explains V3

Keep the selected original presenter at a fixed position. Retain the existing classroom, board theme, voice, blink and audio-driven lip cues. Use board.gesture to alternate relaxed rest, open palm, index pointing, counting, questioning and conclusion by narration meaning. Check shoulder, elbow, wrist and folded finger textures at full resolution. Keep text, moving marker and illustrations clear of the hand.

Use measured speech intervals for deterministic diagram progress and estimated word accents for reach. Preserve related visual state. Use demonstrate.ts for the wing and pressure demonstration, bridge crossings and browser-to-server network. Use bridge-steps.mjs to validate the torch side, passenger limit and cumulative minutes. Keep the DNS lookup separate from the website request. Show relative airflow, downward deflection and opposing force pairs in steady level flight. In concepts.ts send white light into the prism, disperse red through violet, compare wavelengths on equal horizontal scales, keep scattering molecules within the atmosphere and aim scattered light at the surface observer. These are qualitative illustrations.

Match sources to both narration and diagrams. Record references in plan.evidence for reviewed lessons. Mark other scripts as unreviewed and check facts before publication. Never infer factual approval from successful rendering. Use only licensed project artwork. Keep asset hashes and credits. No external presenters, paid video services or mandatory uploads.

Build with npm run build and use the local server. For the 30-second Tamil regression set, set PRESENTER to 7 for J and run node board-test.mjs flight bridge web optics. Run node board-v3-verify.mjs flight bridge web optics. Check the decoded beat sheets, consecutive frames and hand crops in rig-check. Confirm 900 frames, H.264 and AAC, voice identity, decoded lag and visemes per line, loudness and silence. The optics test compares the source narration hash and mouth timeline with the approved J sky lesson. Sample lag does not establish phoneme accuracy. Test reverse seeks with node v3-preview.mjs flight bridge web optics on the QA server at port 4184. Preserve explicit YouTube approval.

## Triple Circuit Explains V4

These instructions supersede earlier presenter gesture and single-language defaults for Explains. Keep the original rig standing at rest. Only blink, subtle facial cues and speech-driven lips should move. Leave TC_EXPERIMENTAL_HANDS off in production. Test joint continuity, finger shape and label clearance in development before considering any gesture. Preserve comedy, classroom composition, aspect ratio and character assets.

Generate Story uses episodes.mjs and a private local episode history. Keep one topic ID, date, normalized title, semantic comparison, summary, facts, sources, script fingerprint, variants and publishing records. Check the history after restarting the server. Reject near-duplicates unless intentionally requested. Use Interesting Facts, Science, Technology or What If? and retain custom input. Build a specific question, explanation, steps, example and conclusion. Verify bilingual equivalence and numerical evidence. Preserve alternatives and uncertainty, mark hypotheses, reject unsupported claims. Source checks are not infallible. Never publish a failed review.

One Generate Video action reserves a generation ID and two output IDs. Deduplicate repeated requests at both the React event and server boundaries. Render Tamil then English using separate text, Unicode headings, labels, measured takes, mouth cues, board timings and MP4s. Use the same validated concept and licensed assets. Keep visual progress tied to actual speech and avoid filler. Default to calm conversational Piper voices with a consistent gender profile, or explicitly selected free Gemini voices. Target about 110–135 English words per minute, let Tamil phrasing guide its pace, measure the resulting audio and revise meaningful content to fit. Never stretch takes, pad scenes or switch voice providers silently.

The Screening Room renders one keyed result per language. Verify episode, output ID, language and digest before playback. Regeneration replaces only its language. Preserve successful outputs on failure, retry the affected language, and never approve or upload the other language implicitly. Verify local SEO, video language, Education category and separate upload confirmation.

QA uses v4-test.mjs on a fresh test history, v4-check.mjs for decoded MP4 measurements and browser playback, and v4-ui.mjs for rapid clicks. Check all four categories, both orientations, timing drift, independent timelines, full narration, finger stability, no duplicated cards, restart persistence and intentional regeneration. Retain source evidence and private audio caches locally. Distinguish measured synchronization from exact phoneme accuracy.
