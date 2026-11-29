# Summary
- What changed:
  - Fixed Game Mode Sign In across devices and browsers by adding Firebase Firestore cloud sync (`arcade_accounts` collection on `cube4fun-eefe2`) to `arcade-accounts.js` (`window.CubeAccounts`), wired into `games.html` and `rocket-vault.html` alongside `db-config.js`:
    - **Cloud + Local Sign In (`signInByNameAsync`) & Make Account (`createAccountAsync`):** Typing an account name (such as `"cole"`, case-insensitive) checks both local `localStorage` and Firebase Firestore, loads cloud progress on any new device/browser, prevents overwriting an existing cloud account when creating a duplicate (offering a one-click `🔑 Sign In` button), and automatically uploads any pre-existing local-only accounts to Firebase Firestore on page load (`syncAllWithCloud`).
    - **Timestamp-Safe Sync & High-Score Persistence:** Stopped bumping `lastPlayedAt` on page load when nothing changed so stale devices cannot overwrite newer cloud progress; added `keepalive: true` cloud flushes on `pagehide`/`beforeunload`/`visibilitychange`, cross-tab `storage` sync, safe `localStorage` try/catch with in-memory fallback, and `CubeAccounts.saveActiveProgress()` calls on all 14 high-score saves in `games.html`.
    - **Safari / iPad / Touch Input Fixes:** Added `input, textarea, select { user-select: text; -webkit-user-select: text; }` in `games.html` and `rocket-vault.html` (fixing WebKit blocking text input under `* { -webkit-user-select: none; }`), disabled mobile autocorrect (`autocorrect="off" autocapitalize="none" spellcheck="false" autocomplete="username"`), excluded `#account-modal`/`#upgrade-shop-modal` from `dblclick` and `touchend` `preventDefault()` handlers in `games.html`, and fixed `showArcadeToast` -> `showToast` on Freeze Page.
- How verified: Verified `node --check arcade-accounts.js`, inline `<script>` `new Function`, and CSS brace balance on `games.html` and `rocket-vault.html`. Verified live in Chrome DevTools MCP across 4 isolated browser contexts (`device-a`, `device-b`, `device-c`, `device-d`): creating an account on Device A synced to Firestore (`cloudSynced: true`), signing into it case-insensitively on an empty Device B (`games.html`) and empty Device C (`rocket-vault.html`) loaded all coins/XP/runner best, duplicate cloud creation showed the one-click Sign In shortcut, and an old pre-cloud local account on Device D auto-migrated to Firestore and loaded on Device C (`777` coins). Cleaned up temporary Firestore test documents (`GET arcade_accounts` returned `200 {}`). Checked live Speedcubing Canada BC rankings API across all 18 events (`0` errors): no changes (`bc-rankings.html` untouched).
- What to review: `arcade-accounts.js`, `games.html` (CSS input override, `#account-modal`, `submitAccountSignIn`, `submitAccountCreate`, high-score `saveActiveProgress` hooks, `dblclick`/`touchend` modal guards), and `rocket-vault.html`.
- Blockers: None.

Status: COMPLETE
Goal / Definition of done:
1. Diagnose and fix why creating an account called `"cole"` in Game Mode could fail on Sign In (cross-device local-only storage, WebKit `user-select: none` on inputs, touch/autocorrect interference, and unsafe `localStorage` writes).
2. Add automatic Firebase Firestore cloud sync and legacy local-account migration across `games.html` and `rocket-vault.html`.
3. Verify end-to-end across isolated browser contexts, verify BC rankings, update `PROGRESS.md`, commit, and push to `origin/main`.

Next step: Ready for future prompts.

Tasks:
- [x] Pre-sync (`git pull origin main`), read `PROGRESS.md`, check live Cole Hua BC rankings across all 18 events (`0` errors, no changes; `bc-rankings.html` untouched)
- [x] Audit `arcade-accounts.js`, `games.html`, `rocket-vault.html`, and live Firebase Firestore (`cube4fun-eefe2`) permissions
- [x] Upgrade `arcade-accounts.js` with Firebase Firestore REST cloud sync, safe `localStorage` fallback, timestamp-safe merge, legacy auto-upload, and cross-tab `storage` sync
- [x] Upgrade `games.html` and `rocket-vault.html` with `db-config.js`, WebKit `user-select: text` input fix, `autocorrect="off"`, touch/dblclick modal guards, async cloud Sign In / Make Account UI, and 14 high-score save hooks
- [x] Verify syntax, CSS balance, and live cross-device E2E sign-in + legacy migration in Chrome DevTools MCP, then clean up temporary Firestore test docs
- [x] Update `PROGRESS.md`, commit, and push to `origin/main`

Assumptions:
- Used Firebase Firestore REST API (`https://firestore.googleapis.com/v1/projects/cube4fun-eefe2/databases/(default)/documents/arcade_accounts/...`) directly from `arcade-accounts.js` using `db-config.js` so Game Mode stays fast (0 KB extra SDK) and supports `keepalive: true` saves on tab close.
- Kept "Remove from this device" (`🗑️`) local-only so removing a profile from a shared device never deletes the player's cloud backup.
- Did not pre-create a fake `"cole"` document in Firestore so Cole's real existing local `"cole"` profile auto-uploads without conflict the next time he opens Game Mode on the original device.

Blockers (what I need to do): None.
Found, not done:
- Unrelated to this task: 14 sub-pages have leftover `<text y='.9em' font-size='90'>...</text></svg>">` markup trailing `<link rel="manifest" href="manifest.webmanifest">` from commit `4c1a4c0`. Left untouched to keep this diff focused.

Log (newest first, one line each):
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
