# Summary
- What changed:
  - Replaced robotic, over-shifted voices (`-26Hz` to `+18Hz`, `flanger`, `aecho`) across all 4 CubeTube episodes with 10 warm human Microsoft Neural voices (`edge-tts`) using gentle per-line emotion prosody (`excited`, `happy`, `panic`, `angry`, `sly`, `whisper`, `sad`, `dizzy`, `deadpan`, `amazed`, `chill`).
  - Removed the confusing off-screen Announcer and redundant screen-reading lines from all 4 episodes (`cube-comedy.mp4`, `cube-ep2-heist.mp4`, `cube-ep3-kitchen.mp4`, `cube-ep4-space.mp4`) and updated all 4 `.vtt` caption files so only visible cubes speak.
  - Added a color-matched active-speaker glow ring behind the talking cube in Episodes 2, 3, and 4, and kept lip-sync talking mouths synced to every spoken line across all 4 episodes.
  - Updated `games.html` cache-busting query strings to `?v=feel5`, removed the Announcer chip from Episode 1, and updated episode durations (`0:40`, `1:11`, `0:58`, `1:05`) and scene descriptions.
- How verified: Extracted and listened directly to real audio clips from all 4 final `.mp4` files (zero robotic buzz, warm human feeling, zero clipped or truncated words, clear cartoon SFX). Inspected rendered PNG frames from all 4 episodes showing lip-sync mouths and active-speaker halos. Verified live in Chrome DevTools MCP across all 4 episodes (`?v=feel5`, `readyState: 4`, `muted: false`, `volume: 1`, `webkitAudioDecodedByteCount` 20,909–23,701 bytes in 900ms, `hasAnnouncer: false`, `0` console errors). Passed `verify_static_all.mjs` (550 CSS braces balanced, all 12 media assets OK). Checked live Speedcubing Canada BC rankings across all 18 events (`0` errors, `0` changes; `bc-rankings.html` untouched).
- What to review: Change review page at `C:\Users\S\ClaudeReports\cube4fun\2026-11-29_1001_cubetube-emotional-voices.html`, updated script text at `C:\Users\S\ClaudeReports\cube4fun\2026-11-29_cubetube-all-4-episodes-scripts.txt`, `games.html`, and the 4 re-rendered `.mp4`/`.vtt` pairs.
- Blockers: None.

Status: COMPLETE
Goal / Definition of done:
1. Replace robotic/metallic voices in all 4 CubeTube episodes with warm, expressive, non-robotic character voices with real feeling (zero paid APIs).
2. Remove the confusing disembodied Announcer and unnecessary screen-reading lines so only visible cubes speak, and add active-speaker glow halos on Episodes 2–4.
3. Update `games.html` (`?v=feel5`, durations, cast chips, descriptions), save script text and offline HTML review page outside the repo, verify audio/frames/Chrome playback and BC rankings, commit, and push to `origin/main`.

Next step: Ready for future prompts.

Tasks:
- [x] Pre-sync (`git pull origin main`) and verify live Cole Hua BC rankings across all 18 events (`0` errors, no changes; `bc-rankings.html` untouched)
- [x] Audition warm Gen-2/expressive Microsoft Neural voices (`edge-tts`) and remove metallic DSP (`flanger`, `aecho`, `-26Hz`/`+18Hz`)
- [x] Rewrite all 4 episode scripts to remove the off-screen Announcer and add active-speaker glow halos (`draw_speaker_halo`) + truncation-retry guard
- [x] Re-render all 4 HD episodes (`cube-comedy.mp4`, `cube-ep2-heist.mp4`, `cube-ep3-kitchen.mp4`, `cube-ep4-space.mp4`) and `.vtt` captions
- [x] Audition extracted WAV audio from all 4 final `.mp4` files and inspect rendered speaker-halo / lip-sync frames
- [x] Update `games.html` (`?v=feel5`, durations `0:40` / `1:11` / `0:58` / `1:05`, Ep 1 cast chip), pass `verify_static_all.mjs`, and verify live Chrome DevTools MCP audio decoding (`0` errors)
- [x] Save updated script text and offline HTML review page in `C:\Users\S\ClaudeReports\cube4fun\`, update `PROGRESS.md`, commit, and push to `origin/main`

Assumptions:
- Used free Microsoft Edge Neural voices (`edge-tts`) with gentle per-line rate/pitch emotion offsets because paid TTS APIs (such as ElevenLabs) are excluded.
- Removed the off-screen Announcer completely across all 4 episodes so every spoken voice belongs to a visible cube on screen.

Blockers (what I need to do): None.
Found, not done: None.

Log (newest first, one line each):
- 2026-11-29: BC rankings checked: no changes; upgraded all 4 CubeTube episodes (`cube-comedy.mp4`, `cube-ep2-heist.mp4`, `cube-ep3-kitchen.mp4`, `cube-ep4-space.mp4`, `.vtt`) to warm expressive neural voices with per-line emotion, removed the confusing off-screen Announcer and metallic DSP, added active-speaker glow halos (Ep 2–4), updated `games.html` (`?v=feel5`, durations, cast), verified via direct audio listening + Chrome DevTools MCP, and pushed to `origin/main`.
- 2026-11-28: BC rankings checked: no changes; fixed video talking reliability by adding `?v=talk4` cache-busting & direct `vid.src` loading to bypass stale cached silent `cube-comedy.mp4`, adding animated lip-sync talking mouths to Episode 1 (`cube-comedy.mp4`), adding `#cinema-play-overlay` (`▶ 🎙️ Play with Talking Voices & SFX`) and Safari `ensureCinemaReady()` guard in `games.html`; verified live Chrome audio decoding across all 4 episodes and pushed to `origin/main`.
- 2026-11-28: BC rankings checked: no changes; upgraded 2048 Cubes in `games.html` with fluid `cqi` Big Screen full-scale board (`#2048-bezel-hud`), direct hand/finger swipe & drag-to-add controls, merge `+val` pop animations, and `has2048MovesLeft()` Game Over detection; verified live in Chrome and pushed to `origin/main`.
- 2026-11-28: BC rankings checked: no changes; upgraded Episode 1 (`cube-comedy.mp4`) with 4 distinct neural character voices & SFX (keeping video visuals identical), added 3 brand-new longer HD voiced cartoon episodes (`cube-ep2-heist.mp4` 1:40, `cube-ep3-kitchen.mp4` 1:23, `cube-ep4-space.mp4` 1:30) with 13 distinct character voices, lip sync & SFX, and replaced the Switch video wrapper in `games.html` with a dedicated widescreen CubeTube Theater & 2×2 playlist; verified live and pushed to `origin/main`.
- 2026-11-28: BC rankings checked: no changes; added cross-device cloud account search (`arcade-accounts.js`, `games.html`, `rocket-vault.html`) and overhauled Flappy Cubie with hover-start, fixed `pointerdown` touch controls, 60Hz `deltaTime` floaty terminal-velocity physics, and upgraded synthwave visuals + bonus coins (`games.html`); verified live in Chrome and pushed to `origin/main`.
- 2026-11-28: BC rankings checked: no changes; added Photo Picker & live Website Camera avatars (`arcade-accounts.js`, `games.html`, `rocket-vault.html`), compact Start button + YouTube-style Fullscreen toggle ON every Nintendo Switch, 40s HD funny speedcubing cartoon (`cube-comedy.mp4`) in Switch Cinema, and fixed broken manifest tags on 14 sub-pages; verified live and pushed to `origin/main`.
- 2026-11-28: BC rankings checked: no changes; fixed Game Mode Sign In by adding Firebase Firestore cloud sync (`arcade-accounts.js`) with legacy local-account auto-upload, fixing WebKit `-webkit-user-select: none` on inputs, disabling mobile autocorrect, guarding touch/dblclick inside modals, and syncing high scores across `games.html` and `rocket-vault.html`, verified cross-device and pushed to `origin/main`.
- 2026-11-27: BC rankings checked: no changes; added multi-player Sign In & Make Account system (`arcade-accounts.js`) with typed account Sign In, avatar picker, saved-account switcher, and full 19-key progress isolation across `games.html` and `rocket-vault.html`, verified and pushed to `origin/main`.
- 2026-11-27: BC rankings checked: no changes; raised all paid Power-Up Upgrades, Cube Skins, and Nintendo Switch Theme prices by ~3x in `games.html`, verified and pushed to `origin/main`.
- 2026-11-27: BC rankings checked: no changes; added Cube Ninja Pause/Resume button (`#btn-pause-rush`) with frozen overlay/anti-cheat guard and made popping cubes slower (`LAUNCH_GRAVITY = 0.095`, `vy = -7.0..-8.8`) and fewer (`1–2`/wave, `125–174` frame interval, cap `4`) in `rocket-vault.html`, verified and pushed to `origin/main`.
- 2026-11-27: BC rankings checked: no changes; added dedicated Restart buttons directly next to Start buttons in `games.html` (`#btn-runner-restart`) and `rocket-vault.html` (`#btn-restart-rush`), verified and pushed to `origin/main`.
- 2026-11-27: BC rankings checked: no changes; turned `rocket-vault.html` secret game into Fruit-Ninja-style Cube Ninja with launching cubes, bombs, and a fast zero-gravity bouncing Hyper-Cube that slows down as you slice cubes until you can press it, verified and pushed to `origin/main`.
- 2026-11-27: BC rankings checked: no changes; placed Cube Runner Slide under Left, Jump under Right (same size as Left/Right), bigger Shoot above Right, and moved Start (`▶ START`) on top of the Nintendo Switch in `games.html`, verified and pushed to `origin/main`.
- 2026-11-27: BC rankings checked: no changes; linked the rocket emoji under the Nintendo Switch in `games.html` to new Level 2 secret page `rocket-vault.html` (Zero-G Meteor Rush mini-game, Arcade Coin supply drops, Space Terminal codes, Blueprint Bay), verified and pushed to `origin/main`.
- 2026-11-27: BC rankings checked: no changes; set Cube Runner Dash reload to exact 40 seconds with live countdown/progress bar and tuned speed to start super slow (`0.25x`), accelerate progressively faster, and reset to `0.25x` on restart in `games.html`, verified and pushed to `origin/main`.
- 2026-11-27: BC rankings checked: no changes; fixed Joy-Con button overflow off the Nintendo Switch across all 12 games and added bottom-right `❄️ Freeze Page` lock button (`#btn-freeze-switch-page`) in `games.html`, verified and pushed to `origin/main`.
