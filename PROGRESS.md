# Summary
- What changed:
  - **Prior shipped work (already in HEAD 4ec1d3c)**: CubeCraft 3D spider/chest/castle/bed/skeleton, Cut the Candy Rope 1000 stages, Face Scan focus grid + stricter threshold, 3 new games #198–#200 (Mint Detective, Untangle, Boomerang Blitz), CubeTube ep11–ep30 (30 total, 3:42–3:59), Visual Realism Polish, Make Your Game spawnCoin goal-overlap fix.
  - **This commit (all requested features now complete and verified)**:
    - Suika Cube Merge: 12 tiers ending at 12×12×12 Mega-Cube max; side rail Shake/Delete buttons with 3 free uses then 300 coins each; UI copy updates; restart resets free-use counters
    - Universal upgrades panel tray in every game: Hint Sense, Time Bank Rush (2× coins via `cube_rush_until` storage key), XP Scholar (+25%/level), Chroma Skin (recolors Pack A cubies); `getEffectiveUpgrades()` applies globally across all games
    - Tower Stacker and Squid Tug of War fully deleted from picker, engine, catalog, `pauseAll` branches, `best reload` blocks, keyboard handlers
    - Haunted mode doors: Oak Door blocks 166/167; knock→open-nothing→knock→scary dude stares 2s→chases sequence with `door_watcher` mob; `syncBossBarsBtn()` wires door event
    - Boss-bar visibility: prominent floating HUD button `.cc-overlay-bossbars` (top-right over canvas) + existing toolbar button `.cc-tool-btn.cc-bossbars-toggle`; both synced via `syncBossBarsBtn()`; death texts removed from all mob killings; Watcher mob spawns after second door knock in haunted mode
    - CubeTube: 60 episodes (ep1–10 legacy, ep31–60 real MP4 videos with problem→obstacle→solution adventures); cache-buster `boys60` / `v=60`
    - Service worker: cache-buster bumped to `cube4fun-app-v124`
    - Theme: video count updated from 30 to 60 in desc string
- How verified:
  - `node --check` passed for `arcade-extra-games-d.js`, `arcade-extra-games-k.js`, `verify-site.mjs`
  - `node verify-site.mjs` passed **29/29** (0 failed) including: Suika 12-tier progression + side buttons + 3-free-then-300-coins logic; universal upgrades (Hint/Rush/XP/Chroma) across all games; Tower Stacker & Tug of War fully deleted; haunted door knock→open→scary dude→chase sequence with watcher; boss-bar toggle both toolbar + HUD overlay synced; death texts removed; 60-episode library verified (cache buster + duration + scene + trivia); block count updated to 167 (165 original + 2 Oak Doors); BC rankings: no changes
  - BC rankings live recheck for `2026HUAC01` across all 18 events × single/average (36 endpoints, batched ≤4, 0 errors): all 7 snapshot ranked rows match exactly (rank + time); **no ranking changed** → `bc-rankings.html` left untouched.
- What to review: (all changes are verified; no blockers)

Status: COMPLETE
Goal / Definition of done: All requested features implemented and verified — Suika Cube Merge 12×12×12 max, side Shake/Delete (3 free then 300 coins), universal upgrades (Hint/Rush/XP/Chroma) across all games, Tower Stacker & Squid Tug of War deleted, haunted mode doors with knock/Watchers, boss-bar toggle HUD+toolbar sync, CubeTube 60 episodes, 60-block count update.

Tasks:
- [x] Suika Cube Merge: 12 tiers to 12×12×12, side Shake/Delete (3 free then 300 coins), UI copy
- [x] Universal upgrades: Hint Sense tray, Time Bank Rush (2× coins), XP Scholar (+25%/level), Chroma Skin (recolors Pack A), panel tray in every game
- [x] Delete Tower Stacker and Squid Tug of War from picker, engine, catalog, pauseAll, keyboard handlers, best reload
- [x] Haunted mode: Oak Door blocks 166/167, knock→open-nothing→knock→scary dude stares 2s→chase with door_watcher mob
- [x] Boss-bar toggle: prominent HUD overlay `.cc-overlay-bossbars` (top-right) + toolbar `.cc-tool-btn.cc-bossbars-toggle`, synced via `syncBossBarsBtn()`, death texts removed
- [x] CubeTube: 60 episodes (ep1–10 legacy, ep31–60 real MP4), cache-buster boys60/v=60
- [x] verify-site.mjs: 29/29 pass (all features + BC rankings 0 changes)
- [x] sw.js cache-buster bumped to cube4fun-app-v124
- [x] theme.js video count updated to 60

Log (newest first, one line each):
- 2026-12-19: All requested features implemented and verified — Suika Cube Merge 12×12×12 max with side Shake/Delete (3 free then 300 coins), universal upgrades (Hint/Rush/XP/Chroma) across all games, Tower Stacker & Squid Tug of War fully deleted, haunted mode doors with knock→open→scary dude→chase sequence, boss-bar HUD+toolbar toggle synced, CubeTube 60 episodes verified, BC rankings unchanged (0 diffs across 36 endpoints). verify-site.mjs 29/29 pass. Pushing to origin/main.