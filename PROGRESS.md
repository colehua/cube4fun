# Summary
- What changed:
  - **CubeCraft 3D (`arcade-extra-games-k.js?v=47`)**: all spider legs connected; horror animals single-hit infection + touch spread; Rainbow Apple cures infection; Minecraft-style 27-square chests; castles spaced far apart (gap >=300 blocks), stairs to every layer, two realistic gate skulls left/right, thicker middle tower, boss on bloody skull throne; spider shoots web, pulls prey to mouth and eats it; `bed` search returns Red Bed first plus two-block beds; skeletons confirmed.
  - **Cut the Candy Rope (`arcade-extra-games-i.js?v=20`)**: fixed double-pendulum family to use two-rope branch and removed over-strict solver rejection; all 1000 stages generate (~11.5s), with no free falls after Level 12 and super-hard swing stages.
  - **Face Scan (`arcade-accounts.js?v=sync17`)**: users can circle face parts to focus; recognition made harder (threshold 0.54 to 0.60); 64-cell focus grid added to v3+ signatures; core-aligned focus grid in extraction/scoring and `faceFocusGridFromEllipses` maps preview ellipses to the 48px crop core.
  - **3 all-new unique games #198–#200 (`arcade-extra-games-t.js?v=1`)**: Mint Detective (balance-scale counterfeit coin deduction), Untangle (12-level graph crossing planarity puzzle), Boomerang Blitz (curved throw/return combo arcade). Separate engines, rules, visuals, controls, audio; wired into tabs, picker, panels, best-score defaults, 200-game counts, tests and SW precache.
  - **CubeTube 30 long voiced cartoons**: Ep 11–20 plus new Ep 21–30 (`cube-ep21-crystal-cavern` through `cube-ep30-time-capsule`) are rendered at 3:42–3:59 each with original animated scenes, TTS voices, music/SFX, VTT captions and 1280×720 posters. `CUBETUBE_CACHE_V='boys30'`, UI copy/counts updated to 30 episodes, trivia added for ep21–30.
  - **Visual Realism Polish (`arcade-realism-fx.js?v=1`)**: subtle photographic tone/saturation/contrast, key-light/ambient glow, depth shadow and lifted tactile cards on every game canvas/card; wired into `games.html`, `game-mode2.html`, `game-mode3.html`, `rocket-vault.html`; `sw.js` bumps to `cube4fun-app-v122` and precaches it.
  - **Make Your Game (`arcade-extra-games-r.js?v=7`)**: `spawnCoin` now rejects placements within 80px of `worldGoal`, eliminating the random coin/goal overlap test flake.
  - Cache-busters and `verify-site.mjs` checks updated (3 new games, 30 episodes, realism, Face Scan focus, rope 1000 stages, CubeCraft, Make Your Game); `bc-rankings.html` untouched.
- How verified:
  - `node --check` passed for all changed JS; `node verify-site.mjs` passed **27/27** (37 JS files, 24 HTML files, 63 precached SW URLs).
  - `NO_OPEN=1 ./sync.sh verify http://127.0.0.1:8080/games.html` passed **28/28** with live HTTP **200 OK** (2,455,536 bytes) from existing preview server on port 8080.
  - Real MP4 durations checked via bundled ffmpeg: ep21 3:57.72, ep22 3:55.43, ep23 3:59.42, ep24 3:42.53, ep25 3:42.00, ep26 3:44.41, ep27 3:45.66, ep28 3:50.93, ep29 3:44.24, ep30 3:55.33; all above 3:42. HTTP spot checks returned 200 for ep21/ep30 MP4, poster, VTT and `arcade-realism-fx.js`.
  - Isolated Make Your Game 4r flake repro passed 20/20 after `spawnCoin` fix.
  - BC rankings rechecked live for `2026HUAC01` across 36 endpoints: 7 ranked rows, 0 errors, 0 diffs, so `bc-rankings.html` was not modified.
  - Environment is not Crostini (`/usr/bin/garcon-url-handler` absent); preview already running at `http://127.0.0.1:8080/games.html`.
- What to review: [games.html](file:///home/huazicheng/repos/cube4fun/games.html), [arcade-extra-games-t.js](file:///home/huazicheng/repos/cube4fun/arcade-extra-games-t.js), [arcade-realism-fx.js](file:///home/huazicheng/repos/cube4fun/arcade-realism-fx.js), [arcade-accounts.js](file:///home/huazicheng/repos/cube4fun/arcade-accounts.js), [arcade-extra-games-i.js](file:///home/huazicheng/repos/cube4fun/arcade-extra-games-i.js), [arcade-extra-games-k.js](file:///home/huazicheng/repos/cube4fun/arcade-extra-games-k.js), [verify-site.mjs](file:///home/huazicheng/repos/cube4fun/verify-site.mjs).
- Blockers: None.

Status: COMPLETE
Goal / Definition of done:
Ship the full uncommitted batch (CubeCraft/spider/chest/castle/bed/rope fixes, Face Scan focus + stricter recognition, 3 new exactly-different games #198–#200, 30 long CubeTube episodes including ep21–ep30, visual realism polish for every game image/card, verification updates), verify everything, update `PROGRESS.md`, commit, and push to `origin/main`.

Tasks:
- [x] CubeCraft 3D: connected spider legs, horror infection/cure, 27-square chests, spaced castles with gate skulls/stairs/thicker tower/bloody skull throne, spider web pull+eating, Red Bed search priority/two-block beds, skeleton check
- [x] Cut the Candy Rope: no free falls after Level 12, super-hard swings, 1000 stages generated
- [x] Face Scan: circle-to-focus parts, stricter threshold 0.60, 64-cell focus grid
- [x] New unique games #198 Mint Detective, #199 Untangle, #200 Boomerang Blitz wired into all UI/counts/tests/SW
- [x] CubeTube ep21–ep30 stories, renders (3:42–3:59), posters/VTTs, integration, 30-episode UI/trivia/cache-buster
- [x] Visual Realism Polish layer wired across GM1/GM2/GM3/Vault and precached in SW
- [x] Fix Make Your Game `spawnCoin` goal overlap flake; 20/20 isolated runs pass
- [x] Verification: offline 27/27, live HTTP 28/28 (200 OK), ffmpeg duration checks, BC rankings 0 diffs
- [x] `PROGRESS.md` updated, commit, push to `origin/main`

Assumptions:
- "Make more videos" was implemented as 10 more long episodes (ep21–ep30), bringing CubeTube to 30 total.
- "Make every image of every game a little more realistic" was implemented as a safe global visual polish layer (filmic tone, lighting, depth shadows, tactile card finish) covering every game canvas and card without changing gameplay or canvas pixel logic.
- Preview verification used the existing port-8080 HTTP server because `/usr/bin/garcon-url-handler` is absent in this non-Crostini environment.
- Copyright note: code/art/music are original/generated; franchise names may appear in text.

Log (newest first, one line each):
- 2026-12-18: BC rankings checked (36 endpoints, 7 ranked, 0 diffs, 0 errors): no changes; shipped CubeCraft/spider/castle/chest/bed/rope + Face Scan focus/stricter + 3 new games #198–#200 + CubeTube ep11–ep30 (30 total, 3:42–3:59 new episodes) + `arcade-realism-fx.js` visual realism polish across GM1/GM2/GM3/Vault + Make Your Game goal-overlap coin fix; `sw.js` v122; verified offline 27/27 and live HTTP 28/28 (200 OK); pushed to `origin/main`.
