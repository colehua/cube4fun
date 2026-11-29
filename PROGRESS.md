# Summary
- What changed:
  - **Root Causes Fixed for Non-Talking Video Playback (`cube-comedy.mp4`, `games.html`):**
    1. **Stale browser/CDN cache on `cube-comedy.mp4`:** GitHub Pages serves `Cache-Control: max-age=600` and browsers aggressively cache HTTP byte-range media for identical URLs, causing browsers that previously watched silent Episode 1 to keep playing the cached non-talking file. Added `?v=talk4` cache-busting query strings to ALL 4 episode `.mp4`, poster `.jpg`, and caption `.vtt` URLs AND set direct `vid.src = ep.src` alongside `<source>` so Safari/iOS/Chrome always fetch the fresh voiced file.
    2. **Animated Talking Mouths Added to Episode 1 (`cube-comedy.mp4`):** Re-rendered Episode 1 keeping 100% of its original scenes, studio, jokes, and Switch 1×1 finale while adding real audio-driven lip-sync talking mouths on Cubie, Devil Cube, and WCA Judge synced to every spoken syllable.
    3. **Unmuted Gesture Play Overlay & Safari Lazy-Load Guard (`games.html`):** Added a crisp center `#cinema-play-overlay` (`▶ 🎙️ Play with Talking Voices & SFX`) that hides on play and explicitly sets `vid.defaultMuted = false; vid.muted = false; vid.volume = 1.0;` inside the user click gesture; added `ensureCinemaReady()` on `switchGame('cinema')` so the `IntersectionObserver` fallback never interrupts active playback; upgraded `#btn-cinema-mute` to display `🔊 Voices ON (100%)` / red `🔇 TAP TO UNMUTE!`.
- How verified: Extracted and directly auditioned real audio streams from ALL 4 final `.mp4` files (`cube-comedy.mp4`, `cube-ep2-heist.mp4`, `cube-ep3-kitchen.mp4`, `cube-ep4-space.mp4`) — confirmed all 13 expressive character voices and SFX are present and loud. Visually inspected 3 newly rendered Episode 1 lip-sync frames (`Cubie`, `Devil Cube`, `WCA Judge` mouths open on speech) and 1 live Chrome screenshot of `#cinema-play-overlay`. Verified live in Chrome DevTools MCP across ALL 4 episodes: `src` contains `?v=talk4`, `paused: false`, `muted: false`, `volume: 1`, `currentTime > 0.68s`, `webkitAudioDecodedByteCount` `19,734–25,204` bytes decoded within 850ms, and `0` console errors. Passed `verify_static_all.mjs` (550 CSS braces balanced, all 12 media assets OK). Checked live Speedcubing Canada BC rankings across all 18 events (`0` errors): no changes (`bc-rankings.html` untouched).
- What to review: `cube-comedy.mp4`, `games.html`, and `PROGRESS.md`.
- Blockers: None.

Status: COMPLETE
Goal / Definition of done:
1. Diagnose why cubes appeared not to talk in the user's browser (cached old silent `cube-comedy.mp4`, static Episode 1 mouths, and Safari `<source>`/`IntersectionObserver` reload edge case).
2. Add real audio-driven lip-sync talking mouths to Episode 1 while keeping its original look & story intact.
3. Cache-bust all 4 episode URLs (`?v=talk4`), assign `vid.src` directly, guard `IntersectionObserver` hydration, and add an explicit unmuted center Play overlay.
4. Audition final `.mp4` audio, verify live Chrome audio decoding across all 4 episodes, verify BC rankings (`0` changes), update `PROGRESS.md`, commit, and push to `origin/main`.

Next step: Ready for future prompts.

Tasks:
- [x] Pre-sync (`git pull origin main`) and check live Cole Hua BC rankings across all 18 events (`0` errors, no changes; `bc-rankings.html` untouched)
- [x] Audit final `.mp4` audio streams across all 4 episodes + GitHub Pages cache headers (`max-age=600` stale cache root cause confirmed)
- [x] Re-render Episode 1 (`cube-comedy.mp4`) with real audio-driven lip-sync talking mouths on Cubie, Devil Cube, and WCA Judge
- [x] Add `?v=talk4` cache-busting, direct `vid.src` switching, `ensureCinemaReady()` hydration guard, and `#cinema-play-overlay` (`▶ 🎙️ Play with Talking Voices & SFX`) in `games.html`
- [x] Verify static checks, Episode 1 lip-sync frames, and live Chrome audio decoding (`webkitAudioDecodedByteCount > 19KB` across all 4 episodes, `0` console errors)
- [x] Update `PROGRESS.md`, commit, and push to `origin/main`

Assumptions:
- Used `?v=talk4` cache-busting query strings on all 4 episode media URLs so existing browsers bypass GitHub Pages' 10-minute `Cache-Control: max-age=600` and Safari/Chrome range caches immediately on reload.

Blockers (what I need to do): None.
Found, not done: None.

Log (newest first, one line each):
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
