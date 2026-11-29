# Summary
- What changed:
  - **Cube Runner 3D (`games.html`) — Easier & 100% possible:** Added a gentle capped speed ramp (`max 1.65x`), wider wave gaps, snappier lane glide, floatier jump/slide arcs, narrower obstacle crash hitboxes (`0.42` vs `0.70` generous coin pickup), Gun Monster HP `75` with slower fire/bullet speed, and a solvability guard that blocks back-to-back full-width waves and clears/avoids any bullet + overhead slide-gate conflicts.
  - **Cube Ninja (`rocket-vault.html`) — Easier, >4 dropped fruits = die, +200 💰 ultra-slow bonus & Big Screen:**
    - Made Cube Ninja easier & always sliceable (`HYPER_MAX_SPEED = 15.5`, gentler slowdown curve `0.82^slices`, `>= 145px` bomb-to-cube separation, generous cube slice radius, tighter bomb hitbox).
    - Added `MAX_ALLOWED_DROPS = 4`: letting 1–4 unsliced fruits/cubes hit the ground stays alive (`DROPPED: 0/4` HUD + bottom pips), and the 5th drop (`>4`) triggers Game Over; bombs falling off the bottom stay safe.
    - Added the **+200 💰 Almost-Not-Moving Jackpot**: slowing the Hyper-Cube to `<= 0.55` speed (`<= 3%`, `HYPER_MIN_SPEED = 0.12`) triggers an instant `+200 💰` coin reward (synced via `CubeAccounts`), `+500` score, icy diamond halo, and jackpot banner (once per Hyper-Cube round).
    - Added a YouTube-style **Big Screen (`Big` / `Small`)** toggle button (`#btn-ninja-fullscreen`) that hides `.vault-nav` and `.vault-hero` and scales `#cosmic-arena-canvas` cleanly at its exact `980/440` aspect ratio with safe-area padding and `Esc` exit.
  - **3 Brand-New Switch Games (`games.html` + `arcade-accounts.js`):** Added **🏓 Cube Pong**, **🧺 Cube Catcher**, and **🐸 Cube Hopper** (15 total arcade games) with Nintendo Switch shells, Big Screen toggle, direct hand/touch/mouse controls, Joy-Cons, keyboard shortcuts, Pause, coin rewards, and cross-device cloud best-score sync (`cube_pong_best`, `cube_catch_best`, `cube_hopper_best`).
- How verified: Passed `verify_static_all.mjs` (`arcade-accounts.js`, `games.html`, `rocket-vault.html` syntax & CSS braces OK, 21 media assets OK, 0 broken manifest tags). Verified live in Chrome DevTools MCP (`0` console errors/warnings on both pages): Cube Ninja Big Screen hide/aspect-ratio (`930×418`, exact `2.227`), 19-slice ultra-slow `+200 💰` jackpot with no double-award, safe bomb fall, 4 drops alive -> 5th drop (`>4`) Game Over, Cube Runner `1.65x` cap & bullet+gate conflict clearing, and live hand pointer controls for Cube Pong, Cube Catcher (`+5 💰` gold catch), and Cube Hopper. Checked live BC rankings across 18 events (`0` errors, `0` changes; `bc-rankings.html` untouched).
- What to review: `cube4fun/rocket-vault.html`, `cube4fun/games.html`, and `cube4fun/arcade-accounts.js`.
- Blockers: None.

Status: COMPLETE
Goal / Definition of done:
1. Make Cube Runner 3D (`games.html`) and Cube Ninja (`rocket-vault.html`) easier and 100% provably possible (capped gentle speed ramp, forgiving hitboxes, zero impossible bullet+gate or bomb+cube overlaps).
2. Upgrade Cube Ninja (`rocket-vault.html`): die if >4 unsliced fruits/cubes fall to the ground (5th drop = Game Over), add +200 💰 jackpot when Hyper-Cube is slowed until almost not moving (`<= 0.55` speed), and add YouTube-style Big Screen (`Big`/`Small`) toggle hiding top bars.
3. Add 3 brand-new hand/touch-friendly Nintendo Switch games to `games.html` (🏓 Cube Pong, 🧺 Cube Catcher, 🐸 Cube Hopper — 15 total arcade games) and sync their best scores in `arcade-accounts.js`.
4. Verify static checks, live Chrome DevTools MCP tests across both `rocket-vault.html` and `games.html` (`0` console errors), commit, and push to `origin/main`.

Next step: Ready for future prompts.

Tasks:
- [x] Pre-sync (`git pull origin main`) & verify live Cole Hua BC rankings (`0` errors, `0` changes; `bc-rankings.html` untouched)
- [x] Consult `modern-web-guidance` (`form-factor-adaptation`) and inspect `rocket-vault.html`, `games.html`, and `arcade-accounts.js`
- [x] Add `cube_pong_best`, `cube_catch_best`, `cube_hopper_best` to `arcade-accounts.js`
- [x] Upgrade Cube Ninja in `rocket-vault.html` (easier & possible, >4 dropped fruits = die, almost-not-moving Hyper-Cube = +200 💰, YouTube-style Big Screen toggle)
- [x] Make Cube Runner easier & 100% possible and add 3 new Nintendo Switch games (Cube Pong, Cube Catcher, Cube Hopper) in `games.html`
- [x] Run static verification & live Chrome DevTools MCP tests on `rocket-vault.html` and `games.html` (`0` console errors)
- [x] Update `PROGRESS.md`, commit, and push to `origin/main`

Assumptions:
- Applied "make the game easier and make sure its possible" to both Cube Runner 3D (`games.html`) and Cube Ninja (`rocket-vault.html`).
- Implemented "if more than 4 fruits fall in the ground then you die" strictly as `> 4` (4 drops stay alive; 5th dropped unsliced fruit/cube ends the run; bombs falling stay safe).
- Awarded `+200 💰` once per Hyper-Cube round when slowed to `<= 0.55` speed (`<= 3%`, almost not moving) and synced coins via `CubeAccounts`.

Blockers (what I need to do): None.
Found, not done: None.

Log (newest first, one line each):
- 2026-11-29: BC rankings checked: no changes; made Cube Runner 3D & Cube Ninja easier and 100% possible (capped speed, forgiving hitboxes, zero impossible traps), upgraded Cube Ninja (`rocket-vault.html`) with >4 dropped fruits = Game Over, +200 💰 almost-not-moving Hyper-Cube jackpot, and YouTube-style Big Screen toggle, and added 3 new hand-controlled Switch games (Cube Pong, Cube Catcher, Cube Hopper -> 15 games in `games.html`, cloud-synced in `arcade-accounts.js`), verified live in Chrome (`0` errors) and pushed to `origin/main`.
- 2026-11-29: BC rankings checked: no changes; added direct hand/touch/mouse swipe, continuous lane drag, and center-tap shoot controls (plus neon swipe trail, directional badge with reduced-motion guard, and updated hints) to Cube Runner 3D in `games.html`, verified static + 14 live Chrome pointer-gesture tests + Big Screen mode (`0` errors), and pushed to `origin/main`.
- 2026-11-29: BC rankings checked: no changes; upgraded ALL 7 CubeTube episodes (`cube-comedy.mp4`, `cube-ep2-heist.mp4`, `cube-ep3-kitchen.mp4`, `cube-ep4-space.mp4`, `cube-ep5-school.mp4`, `cube-ep6-talent.mp4`, `cube-ep7-haunted.mp4`, `.vtt`) to local Kokoro-82M v1.0 pure human voice acting (13 characters, zero pitch distortion, preserved natural human breaths & natural contractions), bumped `games.html` to `?v=human7` + exact runtimes, verified by direct audio listening + live Chrome playback across all 7 episodes (`0` errors), and pushed to `origin/main`.
- 2026-11-29: BC rankings checked: no changes; added salted SHA-256 passwords, legacy password upgrade & retry-hardened cross-device Firestore account search (`arcade-accounts.js`, `games.html`, `rocket-vault.html`), added 3 new hilarious voiced episodes (Ep 5 Substitute Teacher 5x5, Ep 6 Cube's Got Talent, Ep 7 Haunted Cube Mansion), renamed "Funny Videos" to "Videos", removed duplicate top-right video fullscreen button, and added cross-device Firestore 👍 Likes, ❤️ Hearts (starting at 0) & expandable better-than-YouTube 💬 Comments drawer; verified multi-device in Chrome and pushed to `origin/main`.
- 2026-11-29: BC rankings checked: no changes; upgraded all 4 CubeTube episodes (`cube-comedy.mp4`, `cube-ep2-heist.mp4`, `cube-ep3-kitchen.mp4`, `cube-ep4-space.mp4`, `.vtt`) to warm expressive neural voices with per-line emotion, removed the confusing off-screen Announcer and metallic DSP, added active-speaker glow halos (Ep 2–4), updated `games.html` (`?v=feel5`, durations, cast), verified via direct audio listening + Chrome DevTools MCP, and pushed to `origin/main`.
- 2026-11-28: BC rankings checked: no changes; fixed video talking reliability by adding `?v=talk4` cache-busting & direct `vid.src` loading to bypass stale cached silent `cube-comedy.mp4`, adding animated lip-sync talking mouths to Episode 1 (`cube-comedy.mp4`), adding `#cinema-play-overlay` (`▶ 🎙️ Play with Talking Voices & SFX`) and Safari `ensureCinemaReady()` guard in `games.html`; verified live Chrome audio decoding across all 4 episodes and pushed to `origin/main`.
- 2026-11-28: BC rankings checked: no changes; upgraded 2048 Cubes in `games.html` with fluid `cqi` Big Screen full-scale board (`#2048-bezel-hud`), direct hand/finger swipe & drag-to-add controls, merge `+val` pop animations, and `has2048MovesLeft()` Game Over detection; verified live in Chrome and pushed to `origin/main`.
- 2026-11-28: BC rankings checked: no changes; upgraded Episode 1 (`cube-comedy.mp4`) with 4 distinct neural character voices & SFX (keeping video visuals identical), added 3 brand-new longer HD voiced cartoon episodes (`cube-ep2-heist.mp4` 1:40, `cube-ep3-kitchen.mp4` 1:23, `cube-ep4-space.mp4` 1:30) with 13 distinct character voices, lip sync & SFX, and replaced the Switch video wrapper in `games.html` with a dedicated widescreen CubeTube Theater & 2×2 playlist; verified live and pushed to `origin/main`.
- 2026-11-28: BC rankings checked: no changes; added cross-device cloud account search (`arcade-accounts.js`, `games.html`, `rocket-vault.html`) and overhauled Flappy Cubie with hover-start, fixed `pointerdown` touch controls, 60Hz `deltaTime` floaty terminal-velocity physics, and upgraded synthwave visuals + bonus coins (`games.html`); verified live in Chrome and pushed to `origin/main`.
- 2026-11-28: BC rankings checked: no changes; added Photo Picker & live Website Camera avatars (`arcade-accounts.js`, `games.html`, `rocket-vault.html`), compact Start button + YouTube-style Fullscreen toggle ON every Nintendo Switch, 40s HD funny speedcubing cartoon (`cube-comedy.mp4`) in Switch Cinema, and fixed broken manifest tags on 14 sub-pages; verified live and pushed to `origin/main`.
- 2026-11-28: BC rankings checked: no changes; fixed Game Mode Sign In by adding Firebase Firestore cloud sync (`arcade-accounts.js`) with legacy local-account auto-upload, fixing WebKit `-webkit-user-select: none` on inputs, disabling mobile autocorrect, guarding touch/dblclick inside modals, and syncing high scores across `games.html` and `rocket-vault.html`, verified cross-device and pushed to `origin/main`.
