# Summary
- What changed:
  - **Global Equipped Cube Skins across EVERY game (`arcade-3d-fx.js?v=9`, `games.html`, `game-mode2.html`, `game-mode3.html`, `game-mode2-engine.js?v=6`, `game-mode3-engine.js?v=3`, `arcade-extra-games-{a,b,c,d,e,f,g,i,l,m,n,o,s,t}.js`, `arcade-mega-200-engines-{a,b}.js`)**:
    - Built shared `window.CubeSkin` palette & 2D/3D renderer covering all 10 Upgrade Shop skins (`default`, `gold`, `rainbow`, `matrix`, `void`, `emerald`, `galaxy`, `diamond`, `lava` Molten Magma, `omega`) with live magma seam/glint FX.
    - Integrated `CubeSkin` into `Cube3D.drawRubikCube3D`, `drawMiniCubie`, every built-in game in `games.html`, all extra game packs, Mega 200 engines, Game Mode 2, and Game Mode 3 — equipped skins apply automatically in every game without requiring Chroma Skin upgrades, while enemy and tier puzzle colors stay distinct.
  - **Suika Cube Merge Free Turns Persistence (`arcade-extra-games-d.js?v=24`)**:
    - Persisted `shakeUses` (`cube_suika_shake_uses`) and `deleteUses` (`cube_suika_delete_uses`) in `localStorage` and removed the reset in `startSuikaGame()`, `stop()`, and `renderIdle()`.
    - Switching to another game and returning to Suika no longer restores already-used free Shake/Delete turns.
  - **Game Panel Tray Simplified to Skin Button Only (`games.html`)**:
    - Removed `💡 Hint`, `⏰ Rush`, and `🛒 Upgrades` buttons from `.upgrade-tray` inside `ensureUniversalUpgradeTray()`, keeping only the `🎨 Skin` cycle button in every game panel.
  - **CubeCraft Spider Potion No-Respawn, Spider Leg Climbing & Horror Potion (`arcade-extra-games-k.js?v=50`)**:
    - **No Horror Spider Respawn:** Drinking `spider_potion` near a giant `horror_spider` sets `horrorSpiderCured = true` so `syncHorrorSpider()` will not respawn another Horror Spider while Haunted Mode remains active.
    - **Climb Spider Legs onto Back & Control Him:** Added 3D leg-climbing physics (`getSpiderLegPoint`, `findClimbableSpiderLeg`, `climbingSpider`) for both normal `spider` and giant `horror_spider` mobs. Walking up a spider's legs climbs onto its back, automatically mounts (`mountSpider`), and lets the player steer and leap with `WASD`/D-Pad/`Space` and dismount safely with `Shift`/`X`. Added agile terrain/water climbing fallback so mounted normal spiders never get stuck.
    - **Horror Potion (`horror_potion`):** Added craftable (`1 Bone + 1 Gunpowder`), Creative-searchable, and castle-chest item `🧪 Horror Potion` that transforms nearby normal `spider` mobs into giant `horror_spider` mobs and turns nearby normal animals (`cow`, `pig`, `sheep`, `chicken`, `wolf`) into aggressive `horrorAnimal` monsters in any mode (with horror wolf rendering).
  - **CubeTube Overhaul — Deleted Old Ep 11–60 & Created 20 Fun 5-Minute Episodes (`games.html`, `theme.js`, `cube-ep11-*`..`cube-ep30-*`)**:
    - Deleted all 120 boring old Episode 11–60 files (`cube-ep11-museum-heist.*` through `cube-ep30-time-capsule.*` and `cube-ep41-desert-crossing.*` through `cube-ep60-rainbow-falls.*`). Kept original Episodes 1–10 untouched.
    - Generated 20 brand-new, high-energy 5-minute comedy cartoon episodes (`EP 11–30`, `5:22–6:23` each, H.264/AAC MP4s + illustrated 16:9 poster JPGs + timed WebVTT captions) with 12 distinct Edge-TTS voices, audio lip-sync, animated waving arms, cartoon SFX, upbeat procedural music, comic callouts, and unique trivia questions.
    - Updated `CUBETUBE_EPISODES`, `CUBETUBE_TRIVIA`, `CUBETUBE_CACHE_V = 'fun30'`, UI copy (`30` episodes), `theme.js`, and bumped `sw.js` to `cube4fun-app-v127`.
- How verified:
  - `node --check` passed with 0 errors across all 23 modified/verified JS files.
  - `node verify-site.mjs` passed **29/29** (`0 failed`), including new regression tests for global equipped Cube Skins (`lava` + all 10 skins across 2D, 3D, Extra Packs, Mega 200, GM2 & GM3), Suika free-turn persistence across game switches, Skin-only panel trays, CubeCraft spider potion no-respawn + normal & giant Horror Spider leg climbing + Horror Potion, and all 30 CubeTube episodes (with old Ep 11–60 deletion checks).
  - Live ephemeral HTTP server check returned `200 OK` across `games.html`, `game-mode2.html`, `game-mode3.html`, `arcade-3d-fx.js`, `arcade-extra-games-d.js`, `arcade-extra-games-k.js`, `theme.js`, `sw.js`, and new MP4/poster/VTT assets.
  - Visual inspection confirmed crisp cartoon rendering and thumbnails on `cube-ep11-prank-war-poster.jpg`, `cube-ep19-turbo-derby-poster.jpg`, `cube-ep30-comedy-awards-poster.jpg`, and rendered frames.
  - BC rankings live check for `2026HUAC01` across all 18 events × single/average (36 endpoints, batched ≤4, 0 errors): all 7 ranked entries match `bc-rankings.html` identically; **no ranking changed** → `bc-rankings.html` left untouched.
- What to review: Equipped Lava/shop skins across games, Suika free turns after switching games, Skin-only button per game panel, CubeCraft spider leg climbing + no Horror Spider respawn + Horror Potion, and the 20 new 5-minute CubeTube episodes (EP 11–30).
- Blockers: None

Status: COMPLETE
Goal / Definition of done: Make equipped Cube Skins apply in every game, persist Suika free turns across game switches, keep only the Skin button in game trays, fix CubeCraft Spider Potion no-respawn + add spider leg climbing + add Horror Potion, delete old Episodes 11–60 and create 20 fun 5-minute CubeTube episodes (EP 11–30), verify 29/29 passing tests, check BC rankings, and push to `origin/main`.

Tasks:
- [x] Build global `window.CubeSkin` engine and wire equipped skins across all built-in games, Extra Packs, Mega 200, Game Mode 2, and Game Mode 3
- [x] Persist Suika Cube Merge free Shake/Delete uses across game switches and restarts (`arcade-extra-games-d.js?v=24`)
- [x] Keep only the Skin button in every game panel `.upgrade-tray` (`games.html`)
- [x] Fix CubeCraft Spider Potion so no new Horror Spider respawns (`horrorSpiderCured`)
- [x] Add CubeCraft spider leg climbing onto back & control for both normal and giant Horror Spiders
- [x] Add CubeCraft `horror_potion` turning normal spiders into giant Horror Spiders and normal animals into Horror Animals
- [x] Delete old boring CubeTube Episodes 11–60 (120 files) and generate 20 new fun 5-minute comedy episodes (`EP 11–30`, 60 files)
- [x] Update `games.html` (`fun30`), `theme.js`, `sw.js` (`cube4fun-app-v127`), and `verify-site.mjs`
- [x] Check Cole Hua BC rankings (`2026HUAC01` across 36 endpoints — no changes)
- [x] Verify `node verify-site.mjs` (29/29 pass, 0 failed) + live HTTP 200 check, commit, and push to `origin/main`

Log (newest first, one line each):
- 2026-12-20: Implemented global equipped Cube Skins across all games (GM1/GM2/GM3/Mega200/3D/2D), persisted Suika free Shake/Delete turns across game switches, kept only Skin button in per-game trays, added CubeCraft Spider Potion no-respawn + spider leg climbing/control (normal & giant) + Horror Potion, deleted old Ep 11–60 (120 files) and generated 20 new fun 5-min comedy episodes (Ep 11–30, fun30, sw.js v127); BC rankings checked: no changes (0 diffs/36 endpoints); verify-site.mjs 29/29 pass + HTTP 200 OK; pushed to origin/main.
- 2026-12-20: Audited commits 449e32f..9261dd5; fixed CubeCraft blue-screen syntax error and Dell Precision 3590 laptop blinking (desynchronized:false, shader realism grade + CSS filter exemption, RAF-only viewport sync, webglcontextrestored rebuild); fixed Haunted Castles normal/god isolation + spire geometry, inside-house Haunted Door Knocking (Survival+Creative), Oak Door/Torch visuals, Spider Potion + Normal Spiders + Spider Riding; cleaned CubeTube to 50 real episodes (removed deleted ep31-40 refs, boys50); bumped k.js?v=49, realism?v=3, sw.js v125; BC rankings checked: no changes (0 diffs/36 endpoints); verify-site.mjs 29/29 pass + HTTP 200 OK; pushed to origin/main.
- 2026-12-19: All requested features implemented and verified — Suika Cube Merge 12×12×12 max with side Shake/Delete (3 free then 300 coins), universal upgrades (Hint/Rush/XP/Chroma) across all games, Tower Stacker & Squid Tug of War fully deleted, haunted mode doors with knock→open→scary dude→chase sequence, boss-bar HUD+toolbar toggle synced, CubeTube 60 episodes verified, BC rankings unchanged (0 diffs across 36 endpoints). verify-site.mjs 29/29 pass. Pushing to origin/main.
