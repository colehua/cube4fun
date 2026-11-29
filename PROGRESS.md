# Summary
- What changed:
  - **Cross-Device Cloud Account Search (`arcade-accounts.js`, `games.html`, `rocket-vault.html`):** Added live cloud directory fetching (`listCloudAccounts`, `searchAccountsAsync`, `mergeAndFilterAccounts`, `getCachedCloudDirectory`) backed by Firebase Firestore `arcade_accounts`. Opening the Player Accounts modal on any device now automatically lists all cloud and local accounts with circular photo avatars, `☁️ Cloud` tags, and live partial search filtering while you type, plus a `🔄 Refresh Cloud` button and one-tap `🔑 Sign In` (or `✨ Make "<name>"` when not found).
  - **Flappy Cubie Hover-Start, Fixed Touch Controls & Floaty Physics (`games.html`):**
    - Fixed the two root causes of missed taps: excluded `<canvas>` and `#panel-flappy` from the global 300ms `touchend` double-tap suppressor, and switched Flappy canvas + all Flappy Joy-Con controls from laggy `click` to zero-latency `pointerdown` (`passive: false`) with a `45ms` double-flap dedupe guard, plus `Space` / `ArrowUp` / `W` keyboard flap support.
    - Added a calm `flappyReady` hover state when you press `▶ START` (or coin-revive): Cubie bobs gently in mid-air with zero falling and zero obstacles until your first tap or keypress (`🪂 GET READY! / 👆 TAP SCREEN OR PRESS SPACE TO FLY!`).
    - Added 60Hz `deltaTime` normalization (fixes 120Hz/144Hz screens), tuned floaty physics (`flappyGravity = 0.21`, `flappyJump = -5.5`, terminal fall speed cap `flappyMaxFall = 4.1` with soft air-glide damping above `2.8` so Cubie never drops straight to the ground), soft ceiling bounce, forgiving `4px` inner hitbox, wider `162px -> 134px` gaps, and `320ms` Game Over tap cooldown.
    - Upgraded visuals and rewards: twilight synthwave sky, twinkling parallax stars, neon clouds, distant skyline, scrolling neon floor grid, metallic-capped Rubik's Cube pillars, animated flapping wings, wing-sparkle bursts, collectible spinning golden bonus coins (`+5 💰`), and floating `+10` / `+5 💰` popups.
- How verified: Verified `node --check arcade-accounts.js`, inline `<script>` `new Function`, and CSS brace balance on `games.html` and `rocket-vault.html` (`0` errors). Verified live in Chrome DevTools MCP across isolated browser contexts: created temporary account `cole_search_e2e_test` (with JPEG avatar photo & `320` coins) on Device A, confirmed it appeared automatically on fresh empty Device B (`games.html` and `rocket-vault.html`), filtered via partial query `"search_e2e"`, and signed in with `320` coins and photo avatar; deleted temporary Firestore test docs (`Remaining docs: 0`). Verified Flappy Cubie live: hovered stably (`y: 181 -> 188.1`, `0` obstacles) for `650ms` after Start; first `pointerdown` launched immediately (`flappyReady: false`, `flappyVy: -5.5`, `7` sparkles); `4/4` rapid touch taps + Joy-Con `pointerdown` + `ArrowUp` registered with `0` dropped inputs; unassisted free-fall capped cleanly at `maxObservedVy: 4.1`; visually inspected 3 screenshots (Cross-Device Search modal, Flappy GET READY hover, Flappy mid-flight pillars & golden coin) with `0` unexpected JS console errors. Checked live Speedcubing Canada BC rankings API across all 18 events (`0` errors): no changes (`bc-rankings.html` untouched).
- What to review: `arcade-accounts.js`, `games.html`, and `rocket-vault.html`.
- Blockers: None.

Status: COMPLETE
Goal / Definition of done:
1. Make player accounts searchable across all devices via live cloud search in both `games.html` and `rocket-vault.html`.
2. Fix Flappy Cubie so it hovers calmly until the first screen touch/press, responds reliably to every tap/press, never plummets straight to the ground, and looks/plays upgraded.
3. Verify static checks, live cross-device cloud search, Flappy Cubie hover/tap/physics & screenshots in Chrome, verify BC rankings (`0` changes), update `PROGRESS.md`, commit, and push to `origin/main`.

Next step: Ready for future prompts.

Tasks:
- [x] Pre-sync (`git pull origin main`) and check live Cole Hua BC rankings across all 18 events (`0` errors, no changes; `bc-rankings.html` untouched)
- [x] Add Firestore cross-device cloud directory listing & live search (`listCloudAccounts`, `searchAccountsAsync`, `mergeAndFilterAccounts`) to `arcade-accounts.js`
- [x] Add live cross-device account search UI (`type="search"`, live filtering, `🔄 Refresh Cloud`, `☁️ Cloud` badges, one-tap Sign In & quick Make) to `games.html` and `rocket-vault.html`
- [x] Fix Flappy Cubie touch-swallowing bug (`touchend` exclusion + `pointerdown` with dedupe), add `flappyReady` hover-start, 60Hz `deltaTime`, floaty terminal-velocity air-glide physics, and upgraded synthwave visuals + golden bonus coins in `games.html`
- [x] Verify static checks, live Chrome E2E cross-device search on both pages, Flappy Cubie hover/tap/terminal-velocity physics & 3 screenshots; clean up temporary Firestore docs
- [x] Update `PROGRESS.md`, commit, and push to `origin/main`

Assumptions:
- Cached Firestore cloud directory results for 15 seconds (`CLOUD_DIRECTORY_TTL_MS = 15000`) with manual `🔄 Refresh Cloud` force-refresh so typing filters instantaneously without hammering Firestore on every keystroke.
- Preserved instant single-tap `pointerdown` responsiveness while adding a `45ms` dedupe guard (`flappyLastInputAt`) so synthetic click/touch double-events on mobile never double-flap Cubie.

Blockers (what I need to do): None.
Found, not done: None.

Log (newest first, one line each):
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
