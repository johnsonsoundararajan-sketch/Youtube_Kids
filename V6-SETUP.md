# Triple Circuit V6

Run `npm run build` and `npm start` from this project. Open http://127.0.0.1:4183/ in Chrome. This is a single-owner loopback application. Do not expose it through a tunnel or shared web host. It uses installed Chrome, Node 22, FFmpeg and ffprobe.

## Live service setup

Edit the existing local .env without sharing its contents. Keep this file and .tc-private out of Git, shared backups and public hosting. The project is in OneDrive, so consider moving the working directory outside synced storage or supplying the TC values through the server environment instead. A local .env entry takes priority over the corresponding environment variable.

* Set GEMINI_API_KEY for the confirmed billing-disabled project and set GEMINI_FREE_ONLY=true. The flag is an operator assertion. Verify the project is still free-only in the provider console. Requests stop on model access and quota errors. Remote story generation sends the entered concept and cast instructions. Voice generation sends the selected dialogue and voice direction. Uploaded recordings and the recorded demo use the local pipeline. No alternate provider is tried.
* For a new Google web client, enable YouTube Data API v3, configure the consent screen and authorized test account, and register exactly `http://127.0.0.1:4183/auth/youtube/callback`. Set TC_GOOGLE_CLIENT_ID and TC_GOOGLE_CLIENT_SECRET. Set TC_TOKEN_KEY to a new random 32-byte value represented by 64 hex characters, kept separate from the token vault. Preserve the key across restarts. Use a new client and key dedicated to this installation. No old token files are imported.
* Click Connect YouTube. Verify the returned channel name and picture. Disconnect revokes access when Google is reachable and removes the local record. The app requests upload and channel read access. The backend handles state, consent, encrypted tokens and refresh. Never send a key through chat or put it in browser code.

## Workflow

Load the recorded 10-second demo or select characters and a story mode. For a custom idea choose AI story and enter the premise. For verbatim dialogue choose Custom story, one line per scene, optionally prefixed with a selected character name and a colon. Match each recording to the exact line. Use manual uploads for Aari and any voice without approval. The available sets are Room, College and Bus stop. The selected set is held through the conversation. Review the framing and automatic actions or override them.

Approve the story to calculate the plan. Inspect each timed scene before rendering. The duration includes pauses and reactions. Speech that exceeds the chosen runtime is rejected. Up to 600 whole seconds are accepted by the duration input, with 30 seconds per uploaded line, 180 lines and a 40 MB JSON request cap. The verified runtime in this release is 10 seconds. Wait for prototype approval before testing 60 or 120 seconds.

Review a saved video with `/?review=GENERATION_UUID`. Source uploads are kept in the browser during editing. After reload, reattach custom takes before re-rendering. A scene-only revision keeps its original slot and copies unchanged encoded scenes. Use full regeneration to change total timing, cast, location, format or several scenes. Each generation directory holds the exact story, plan, mixed PCM, editable scene clips, unique final MP4, QA and hash receipt. The app never deletes a final video. Keep the clips for scene corrections.

Approve the actual video before editing packaging. Only title, description and tags are sent as text metadata. Include wanted hashtags and chapter text in the description. Thumbnail and pinned comment are suggestions. Select the audience, disclosure, visibility and category. Verify the channel again. Scheduling interprets the local input in Asia/Kolkata and sends a private upload with a future UTC release time. The final confirmation starts transfer. Check returned status in Studio, especially for unaudited projects. A persisted upload.json lock prevents a second attempt for the same generation. If interrupted, reconcile the account's uploads before any manual retry.

## Reference map

The source inventory and static dependency scan are in repository-audit.json. J-JK commit 039fb93 supplied server/youtube.ts and server/config.ts for youtube.mjs and vault.mjs, and server/comedyEngine.ts for story-rules.mjs. Its Firebase account layer, legacy artwork, Flow prompt schema and media providers are excluded. The local plan replaces the clip rules and uses the existing Triple Circuit stage, skin, motion, face and audio alignment. The metadata fields adapt the J-JK metadata contract. The hook heuristic adapts the weakest-score weighting in yt-script. The Shorts, packaging, SEO and chapter guidance is adapted from YouTube Agent Skill a2feb21 under YouTube-Agent-LICENSE.txt.

## Checks

* `npm test` renders two 10-second cuts consecutively. With only the approved demo, the second cut changes line order, setting, aspect and timing. Its purpose is stale-output detection. To run with different dialogue use a private test-story.json containing a valid 10-second portrait /plan body and its exact matched recordings.
* `npm run test:ui` uses the first regression receipt, verifies native playback, seeking, byte-matched download, approval invalidation, scene replacement and mobile overflow. It clicks local approval controls in a test browser. It never uploads.
* `node offline-check.mjs` replaces network access with fixture responses. It exercises OAuth, refresh, revoked state handling via disconnect, audience and scheduling checks, a transient failure, resumed transfer, duplicate suppression and quota errors. These tests do not establish live provider access.
* `node verify-layers.mjs` compares the separated character art against the original subject bounds. `node check-rigs.mjs` renders individual poses on the local server.

