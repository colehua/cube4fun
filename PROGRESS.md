# Summary
- What changed:
  - Replaced flat `edge-tts` newsreader voices across ALL 7 CubeTube episodes (`cube-comedy.mp4`, `cube-ep2-heist.mp4`, `cube-ep3-kitchen.mp4`, `cube-ep4-space.mp4`, `cube-ep5-school.mp4`, `cube-ep6-talent.mp4`, `cube-ep7-haunted.mp4` + all 7 `.vtt` caption files) with local open-weight **Kokoro-82M v1.0** (`kokoro-onnx`, 13 distinct pure human voices, zero paid APIs).
  - Removed all artificial pitch shifting and mid-sentence silence chopping so real human breaths, natural pitch curves, and comedic pauses stay intact, and rewrote stiff dialogue phrases across all 103 lines into natural human contractions and conversational reactions.
  - Updated `games.html` cache key to `?v=human7` and exact durations (`0:40`, `1:06`, `0:53`, `0:57`, `1:07`, `0:58`, `0:58`).
- How verified: Synthesized all 103 lines with Kokoro-82M v1.0 and directly listened to extracted WAV audio clips from ALL 7 final rendered `.mp4` files (confirmed genuine human voice acting, real breaths, warm emotion, zero robotic sound, crisp cartoon SFX). Verified ALL 7 episodes live in Chrome DevTools MCP (`?v=human7`, `readyState: 4`, `muted: false`, `volume: 1`, `webkitAudioDecodedByteCount` 18,212–22,301 bytes in 850ms, `0` console errors). Passed `verify_static_all.mjs` (all 21 media assets OK, 611 + 100 CSS braces balanced). Checked live Speedcubing Canada BC rankings across all 18 events (`0` errors, `0` changes; `bc-rankings.html` untouched).
- What to review: Change review page at `C:\Users\S\ClaudeReports\cube4fun\2026-11-29_1145_kokoro-human-voices-all-7-videos.html`, full 7-episode human scripts text at `C:\Users\S\ClaudeReports\cube4fun\2026-11-29_cubetube-all-7-episodes-human-scripts.txt`, `games.html`, and the 7 re-rendered `.mp4`/`.vtt` pairs.
- Blockers: None.

Status: COMPLETE
Goal / Definition of done:
1. Replace flat `edge-tts` voices across ALL 7 CubeTube episodes with genuinely human-acting Kokoro-82M v1.0 neural voices (13 distinct characters, zero pitch distortion, preserved natural human breaths, natural contractions & reactions, zero paid APIs).
2. Re-render all 7 HD episodes + `.vtt` captions and directly audition all 7 final `.mp4` audio tracks.
3. Update `games.html` (`?v=human7` + exact runtimes), verify live Chrome playback across all 7 episodes (`0` errors) + static checks + BC rankings (`0` changes), save 7-episode scripts text & offline HTML review page, commit, and push to `origin/main`.

Next step: Ready for future prompts.

Tasks:
- [x] Pre-sync (`git pull origin main`) & verify live Cole Hua BC rankings (`0` errors, `0` changes; `bc-rankings.html` untouched)
- [x] Set up isolated Python 3.13 scratch venv with `kokoro-onnx` 0.6.1 + `kokoro-v1.0.onnx` + `voices-v1.0.bin` (zero paid APIs) and audition 17 Kokoro voices directly
- [x] Upgrade `cubetube_studio.py` to 13 pure Kokoro-82M human character voices, zero pitch shift, preserved human breaths, and natural human phrasing across all 103 lines in Episodes 1–7
- [x] Re-render all 7 HD episodes + `.vtt` captions and directly audition extracted audio clips from all 7 final `.mp4` files
- [x] Update `games.html` (`?v=human7` + exact durations), pass `verify_static_all.mjs`, and verify live Chrome DevTools MCP audio decoding across all 7 episodes (`0` console errors)
- [x] Save 7-episode scripts text & offline HTML review page outside the repo, update `PROGRESS.md`, commit, and push to `origin/main`

Assumptions:
- Used local Apache-2.0 open-weight Kokoro-82M v1.0 (`kokoro-onnx`) on CPU — zero paid APIs.
- Kept all video visuals, speaker halos, lip-sync mouths, cartoon SFX, Likes/Hearts/Comments, and Password Accounts untouched.

Blockers (what I need to do): None.
Found, not done: None.

Log (newest first, one line each):
- 2026-11-29: BC rankings checked: no changes; upgraded ALL 7 CubeTube episodes (`cube-comedy.mp4`, `cube-ep2-heist.mp4`, `cube-ep3-kitchen.mp4`, `cube-ep4-space.mp4`, `cube-ep5-school.mp4`, `cube-ep6-talent.mp4`, `cube-ep7-haunted.mp4`, `.vtt`) to local Kokoro-82M v1.0 pure human voice acting (13 characters, zero pitch distortion, preserved natural human breaths & natural contractions), bumped `games.html` to `?v=human7` + exact runtimes, verified by direct audio listening + live Chrome playback across all 7 episodes (`0` errors), and pushed to `origin/main`.
- 2026-11-29: BC rankings checked: no changes; added salted SHA-256 passwords, legacy password upgrade & retry-hardened cross-device Firestore account search (`arcade-accounts.js`, `games.html`, `rocket-vault.html`), added 3 new hilarious voiced episodes (Ep 5 Substitute Teacher 5x5, Ep 6 Cube's Got Talent, Ep 7 Haunted Cube Mansion), renamed "Funny Videos" to "Videos", removed duplicate top-right video fullscreen button, and added cross-device Firestore 👍 Likes, ❤️ Hearts (starting at 0) & expandable better-than-YouTube 💬 Comments drawer; verified multi-device in Chrome and pushed to `origin/main`.
- 2026-11-29: BC rankings checked: no changes; upgraded all 4 CubeTube episodes (`cube-comedy.mp4`, `cube-ep2-heist.mp4`, `cube-ep3-kitchen.mp4`, `cube-ep4-space.mp4`, `.vtt`) to warm expressive neural voices with per-line emotion, removed the confusing off-screen Announcer and metallic DSP, added active-speaker glow halos (Ep 2–4), updated `games.html` (`?v=feel5`, durations, cast), verified via direct audio listening + Chrome DevTools MCP, and pushed to `origin/main`.
- 2026-11-28: BC rankings checked: no changes; fixed video talking reliability by adding `?v=talk4` cache-busting & direct `vid.src` loading to bypass stale cached silent `cube-comedy.mp4`, adding animated lip-sync talking mouths to Episode 1 (`cube-comedy.mp4`), adding `#cinema-play-overlay` (`▶ 🎙️ Play with Talking Voices & SFX`) and Safari `ensureCinemaReady()` guard in `games.html`; verified live Chrome audio decoding across all 4 episodes and pushed to `origin/main`.
- 2026-11-28: BC rankings checked: no changes; upgraded 2048 Cubes in `games.html` with fluid `cqi` Big Screen full-scale board (`#2048-bezel-hud`), direct hand/finger swipe & drag-to-add controls, merge `+val` pop animations, and `has2048MovesLeft()` Game Over detection; verified live in Chrome and pushed to `origin/main`.
- 2026-11-28: BC rankings checked: no changes; upgraded Episode 1 (`cube-comedy.mp4`) with 4 distinct neural character voices & SFX (keeping video visuals identical), added 3 brand-new longer HD voiced cartoon episodes (`cube-ep2-heist.mp4` 1:40, `cube-ep3-kitchen.mp4` 1:23, `cube-ep4-space.mp4` 1:30) with 13 distinct character voices, lip sync & SFX, and replaced the Switch video wrapper in `games.html` with a dedicated widescreen CubeTube Theater & 2×2 playlist; verified live and pushed to `origin/main`.
- 2026-11-28: BC rankings checked: no changes; added cross-device cloud account search (`arcade-accounts.js`, `games.html`, `rocket-vault.html`) and overhauled Flappy Cubie with hover-start, fixed `pointerdown` touch controls, 60Hz `deltaTime` floaty terminal-velocity physics, and upgraded synthwave visuals + bonus coins (`games.html`); verified live in Chrome and pushed to `origin/main`.
- 2026-11-28: BC rankings checked: no changes; added Photo Picker & live Website Camera avatars (`arcade-accounts.js`, `games.html`, `rocket-vault.html`), compact Start button + YouTube-style Fullscreen toggle ON every Nintendo Switch, 40s HD funny speedcubing cartoon (`cube-comedy.mp4`) in Switch Cinema, and fixed broken manifest tags on 14 sub-pages; verified live and pushed to `origin/main`.
- 2026-11-28: BC rankings checked: no changes; fixed Game Mode Sign In by adding Firebase Firestore cloud sync (`arcade-accounts.js`) with legacy local-account auto-upload, fixing WebKit `-webkit-user-select: none` on inputs, disabling mobile autocorrect, guarding touch/dblclick inside modals, and syncing high scores across `games.html` and `rocket-vault.html`, verified cross-device and pushed to `origin/main`.
