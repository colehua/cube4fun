# Summary
- What changed:
  - **Prior shipped work (already in HEAD 4ec1d3c)**: CubeCraft 3D spider/chest/castle/bed/skeleton, Cut the Candy Rope 1000 stages, Face Scan focus grid + stricter threshold, 3 new games #198–#200 (Mint Detective, Untangle, Boomerang Blitz), CubeTube ep11–ep30 (30 total, 3:42–3:59), Visual Realism Polish, Make Your Game spawnCoin goal-overlap fix.
  - **This commit (working-tree polish, now being committed)**:
    - CubeCraft 3D horror animals: outbreak starts with EXACTLY ONE infected farm animal (`setHorrorAnimals` guards `if (mobs.some(m => m.horrorAnimal)) return 0`); newly spawned egg farm animals stay NORMAL until touched by a horror animal; `infectAnimal` gives every new infection a 3s grace so the initial seed does not instantly chain-spread (fixes smoke test expecting exactly 1 horror animal at Haunted Mode start); touch-spread still works (`syncHorrorInfection(forceGrace=true)`), Rainbow Apple cures, one boss per castle on bloody skull throne unchanged.
    - Visual Realism Polish v2 (`arcade-realism-fx.js` VERSION 2): stronger filmic tone `contrast(1.085) saturate(1.16) brightness(1.022) sepia(0.035)`, deeper shadows, brighter key-light/ambient gradients, lifted card finish; added `canvas.arcade-canvas` selector; bumped cache-busters to `?v=2` in `games.html`, `game-mode2.html`, `game-mode3.html`, `rocket-vault.html`; `arcade-extra-games-k.js` to `?v=48`; `sw.js` to `cube4fun-app-v123`; `verify-site.mjs` assertions updated to v2 / one-horror-animal / egg-normal rules.
- How verified:
  - `node --check` passed for `arcade-extra-games-k.js`, `arcade-realism-fx.js`, `verify-site.mjs`.
  - `node verify-site.mjs` passed **27/27** (0 failed) including the CubeCraft one-horror-animal Haunted Mode smoke test, egg-animal-normal-until-touched test, and Visual Realism v2 checks.
  - BC rankings live recheck for `2026HUAC01` across all 18 events × single/average (36 endpoints, batched ≤4, 0 errors): all 7 snapshot ranked rows match exactly (rank + time); **no ranking changed** → `bc-rankings.html` left untouched.
- What to review: `arcade-extra-games-k.js`, `arcade-realism-fx.js`, `sw.js`, `verify-site.mjs`, the four HTML cache-buster bumps.
- Blockers: None.

Status: COMPLETE (pending git add/commit/push of this round)
Goal / Definition of done: Verify the in-flight polish (horror one-seed rule + realism v2), confirm BC rankings unchanged, commit and push to `origin/main`.

Tasks:
- [x] Fix horror animal seeding to exactly ONE with 3s grace (no instant chain-spread from seed)
- [x] Egg-spawned farm animals stay normal until touched by horror; touch-spread + Rainbow Apple cure intact
- [x] Visual Realism v2 + cache-buster bumps across GM1/GM2/GM3/Vault/sw.js
- [x] verify-site.mjs assertions updated (v2, one-horror, egg-normal)
- [x] verify-site.mjs 27/27 pass
- [x] BC rankings rechecked: no changes; bc-rankings.html untouched
- [ ] git add . / commit / push origin/main

Log (newest first, one line each):
- 2026-12-18: Verified in-flight polish (horror exactly-one seed + 3s grace, egg animals normal-until-touched, Visual Realism v2) — verify-site.mjs 27/27 pass; BC rankings for 2026HUAC01 rechecked across 36 endpoints: all 7 ranked rows unchanged, bc-rankings.html untouched; committing and pushing this round to origin/main.
- 2026-12-18: BC rankings checked (36 endpoints, 7 ranked, 0 diffs, 0 errors): no changes; shipped CubeCraft/spider/castle/chest/bed/rope + Face Scan focus/stricter + 3 new games #198–#200 + CubeTube ep11–ep30 (30 total, 3:42–3:59 new episodes) + arcade-realism-fx.js visual realism polish across GM1/GM2/GM3/Vault + Make Your Game goal-overlap coin fix; sw.js v122; verified offline 27/27 and live HTTP 28/28 (200 OK); pushed to origin/main.
