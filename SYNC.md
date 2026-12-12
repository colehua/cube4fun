# Cross-Device Workflow and Auto-Sync Protocol

This document defines how to work on **Cube4Fun** across different environments (Google Cloud Console, Windows PC, or any secondary computer) without losing progress or causing Git conflicts.

---

## 1. Directory Locations

| Environment | Repository Path | How to Open Editor |
| :--- | :--- | :--- |
| **Google Cloud Shell** | `/home/huazicheng/repos/cube4fun` | `cloudshell workspace ~/repos/cube4fun` |
| **Windows PC** | `C:\Users\S\OneDrive\repos\how-to-solve-rubiks-cube\cube4fun` | Open folder in IDE |
| **Chromebook Linux (Crostini)** | `/home/cole/cube4fun` | `cd ~/cube4fun && agy` |

---

## 2. Zero-Friction Prompting (Default)

`CLAUDE.md`, `AGENTS.md`, `AGENT.md`, and `GEMINI.md` are stored directly in the repository root. Any AI assistant (Google Cloud Console Gemini, Antigravity, Claude Code, or local OpenCode) reads these files automatically upon startup and shares `PROGRESS.md` via `origin/main`.
On Windows PC, local OpenCode models also load global environment and small-step rules from `C:\Users\S\.config\opencode\AGENTS.md`.

You only need to state what you want done:

```text
<YOUR TASK HERE>
```

### Examples
- `Fix mobile modal scrolling on trainer.html`
- `Add 2x2 scramble display to practice-speed.html`
- `Update home page schedule for next week`

### What the AI Assistant Does Autonomously
1. **Pre-Sync**: Runs `git pull origin main` and reads `PROGRESS.md`.
2. **Execute**: Makes clean, verified changes to the codebase.
3. **Verify**: Runs syntax checks, local web preview, and validates files.
4. **Post-Sync**: Updates `PROGRESS.md`, commits with a descriptive message, and runs `git push origin main`.

### Explicit Fallback Prompt (For Basic AI Models)
If using an assistant that does not load repository instructions automatically, paste:
```text
Run `git pull origin main`, read CLAUDE.md and PROGRESS.md, then autonomously complete this task:
<YOUR TASK HERE>
When done, verify the work, update PROGRESS.md, and run `git add . && git commit -m "..." && git push origin main`.
```

---

## 3. Fast Commands

### Google Cloud Shell (Linux)
- `./sync.sh check` — Verifies Git identity, GitHub CLI, Python, Node, and Cloud Shell tools.
- `./sync.sh sync "message"` — Full auto-sync: pulls, stages, commits, and pushes in one step.
- `./sync.sh pull` — Pulls latest code from `origin main`.
- `./sync.sh push "commit message"` — Stages, commits, and pushes.
- `./sync.sh serve` — Starts web server on port 8080.
- `./sync.sh open` — Opens Cloud Shell Editor on this folder.

### Windows PC (PowerShell)
- `.\sync.ps1 check` — Verifies environment readiness.
- `.\sync.ps1 sync "message"` — Full auto-sync: pulls, stages, commits, and pushes in one step.
- `.\sync.ps1 pull` — Pulls latest code from `origin main`.
- `.\sync.ps1 push "commit message"` — Stages, commits, and pushes.
- `.\sync.ps1 serve` — Starts web server on port 8080.

### Chromebook Linux (Crostini)
- `./sync.sh check` — Verifies Git identity, GitHub CLI, Git LFS, Python, Node.js, and ChromeOS `garcon-url-handler`.
- `./sync.sh verify` — Runs `node verify-site.mjs` (zero-dependency full JS/HTML syntax, asset-link, mobile portability, PWA, and headless VM smoke tests — no Linux Chrome required).
- `./sync.sh preview [page] [port]` — Automatically starts/reuses the local HTTP server on `http://localhost:8080`, verifies HTTP `200 OK` + full `verify-site.mjs` suite, and opens `http://localhost:8080/<page>` (default `games.html`) in the Chromebook's built-in Chrome browser via `garcon-url-handler`.
- `./sync.sh stop-serve [port]` — Stops the background preview HTTP server.
- `./setup-chromebook.sh` — Full idempotent bootstrap/reinstall script (`gh`, `git`, `git-lfs`, `nodejs`, `agy`, `PATH`, repo clone/sync, ChromeOS built-in Terminal launcher shortcut, and Option-2 verification).
- Open `cd ~/cube4fun && agy` and state what changes or features you want; `GEMINI.md` and `AGENTS.md` automatically handle pull, `verify-site.mjs` + built-in Chromebook Chrome preview, `PROGRESS.md`, commit, and push.

---

## 4. Chromebook Browser Testing & Recreating Crostini

When setting up a **new Chromebook** or **recreating Linux (Crostini)**, run:

```bash
curl -fsSL https://raw.githubusercontent.com/colehua/cube4fun/main/setup-chromebook.sh | bash
```

Then choose your preferred Chromebook testing mode and global `agy` permission setting:

### Option 2 (Default — Built-In Chromebook Chrome, Zero Linux Chrome)
- **Why this is the default:** In standard (Verified Mode) ChromeOS, Crostini cannot connect Chrome DevTools Protocol (CDP) to the Chromebook's built-in Chrome browser (`127.0.0.1:9222` stays isolated on the ChromeOS host, and `chunnel` only tunnels Host → Crostini).
- **What is automated automatically:** After every edit, `agy` runs `./sync.sh verify` (`node verify-site.mjs`), serves the site on `http://localhost:8080`, verifies HTTP `200 OK`, and opens `http://localhost:8080/<changed-page>` in the Chromebook's **built-in Chrome browser** via `/usr/bin/garcon-url-handler`.
- **Manual 1-command test:** `./sync.sh preview games.html`

### Option 1 (Optional — Full Chrome DevTools MCP via Headless Linux Chromium)
- If you want full `chrome-devtools-mcp` automation (live console logs, DOM clicks, screenshots) on a Chromebook, pass `--with-chrome-mcp`:

```bash
cd ~/cube4fun && ./setup-chromebook.sh --with-chrome-mcp
```

- Or configure it manually inside Crostini:

```bash
sudo apt-get update && sudo apt-get install -y npm chromium
agy mcp add chrome-devtools -- npx -y chrome-devtools-mcp@latest --headless --executablePath=/usr/bin/chromium --chromeArg=--no-sandbox
```

- Restart `agy` and confirm with `agy mcp list`. Headless Chromium runs invisibly in Crostini without opening a second Linux browser window.

### Global `agy` Tool Permission Setting
- Inside `agy`, run `/config` → **Tool Permission** → **Always Proceed** (saved globally in `~/.gemini/antigravity-cli/settings.json`).
- Or launch any single session with `agy --dangerously-skip-permissions`.

---

## 5. Agent Switching — `agy` Limit-Hit Fallback (OpenCode / Pi)

When the `agy` (Antigravity CLI) usage limit hits mid-project, switch agents without restarting the task. The repository is the handoff state — no conversion is needed:

- `PROGRESS.md` (repo root) is the single source of truth. Read its Summary, Status, Tasks, and newest Log lines first. Read this `SYNC.md` with it before resuming on a new device or agent.
- `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, and `AGENT.md` (repo root) all carry the same 4-step auto-sync loop: `git pull origin main` → execute → verify (`./sync.sh verify` + Chromebook Chrome preview) → update `PROGRESS.md`, commit, push.
- Returning to `agy` later: `cd ~/cube4fun && agy`, then state the next task. `agy` picks up exactly where the fallback agent stopped via `PROGRESS.md` and `git log`.

### Fallback agent: OpenCode

- Start from the repo root (`/home/cole/cube4fun` on Chromebook Linux): `cd ~/cube4fun && opencode`.
- OpenCode loads repo `AGENTS.md` automatically and follows the identical 4-step loop, including the Cole Hua BC rankings check on refresh/site-update prompts and the `./sync.sh verify` + built-in Chrome preview on Crostini.

### Fallback agent: Pi (attempted 2026-12-10, not ready yet)

- Pi v1.9.0 startup banner pasted by the user on 2026-12-10:
  `Warning: No models available. Use /login to log into a provider via OAuth or API key.`
- Root cause: Pi is installed (`/home/cole/.pi/agent/install/releases/1.9.0/`) but no provider login exists yet, so Pi has zero models to offer. This diagnosis is from the banner text itself; Pi (`~/.pi/`) is not present in every environment (for example it is absent from the OpenCode sandbox used for this handoff).
- Fix, done interactively by the user inside Pi before Pi can work on this repo:
  1. Run `pi` in the repo root on the Chromebook (`cd ~/cube4fun && pi`).
  2. Run `/login` and complete the provider OAuth flow or enter a provider API key.
  3. Provider/model reference from the banner: `/home/cole/.pi/agent/install/releases/1.9.0/node_modules/@earendil-works/pi-coding-agent/docs/providers.md` and `.../docs/models.md`.
  4. Restart Pi, confirm a model is selectable, then paste the Section 2 fallback prompt if repo instructions did not load automatically.
- Agents must never create OAuth tokens or store provider API keys in this repository. Credential login stays a user-only step; everything after login follows the same 4-step loop.

### Missing task text in a pasted prompt

- If a pasted prompt contains only an agent startup banner (for example the Pi v1.9.0 banner above) and no feature/fix request after it, the receiving agent logs that assumption in `PROGRESS.md`, completes the handoff/verification work that is possible, and records the missing task text as the next step. Do not invent a random game feature.

### Latest handoff note (2026-12-10, OpenCode while `agy` limit was hit)

- Task: user reported face scanning did not work. Root cause proven with synthetic faces in Node: v1 face signatures sampled the room background outside the face oval, so the same face in a different room scored 48% (threshold 62%) and never signed in; anyone in the enrollment room scored up to 92%.
- Fix in `arcade-accounts.js?v=sync8`: v2 signatures ignore pixels outside the face oval, live/photo verification retries 9 small crop offsets/zooms and keeps the best score, legacy v1 enrollments auto-upgrade by re-deriving from the saved face photo (legacy extraction kept only when no photo exists), and camera errors now name the cause (permission blocked, no camera, camera busy, or insecure page). Matching UI copies live in `games.html` and `rocket-vault.html`; `sw.js` is `cube4fun-app-v55`.
- Camera rule for every agent: live camera/`getUserMedia` needs `https://` or `http://localhost` — never debug face scan over `file://` or a LAN `http://` address; use `./sync.sh preview games.html` (localhost) or the "Verify with Photo" fallback.
- Verify with `./sync.sh verify` (see `verify-site.mjs` CubeAccounts smoke test: background-change regression + legacy v1 checks) and `./sync.sh preview games.html`. Full details are in the newest `PROGRESS.md` Log line. When `agy` returns, start from `PROGRESS.md` + `git log` — no face-scan work is outstanding.
- Later on 2026-12-10 (OpenCode again): fixed Battle... friend-join requests not reaching the Host (`arcade-extra-games-n.js?v=9`, `sw.js` `cube4fun-app-v56`). Guests now heartbeat their slot every 4s while waiting (Host expiry 2min → 10min), cross-device clock skew can no longer let the Host's empty slot-clear hide a cloud join, cloud writes retry once, and a guest join must confirm in the cloud room doc before it says "joined". The regression test in `verify-site.mjs` uses separate localStorage per client plus a shared mock Firestore — the older shared-localStorage test could not catch this class of bug. Details in the newest `PROGRESS.md` Log line.
- Same day (OpenCode): Face Scan accounts now require BOTH password and face scan (`arcade-accounts.js?v=sync9`, `games.html`, `rocket-vault.html`, `sw.js` `cube4fun-app-v57`). The old passwordless direct face sign-in bypass was removed from both core sign-in functions. Either order works in the UI: password first routes to the verify scanner; face first (`identify` mode) now stops at an in-scanner password step (`submitFaceScanPassword` / `submitVaultFaceScanPassword`, ids `account-face-pw-*` / `vault-face-pw-*`) and only then calls core with `{ faceVerified: true }`. Legacy accounts with no password still use the set-password flow first, then the face scan. Accounts without Face Scan stay password-only. Details in the newest `PROGRESS.md` Log line.
- Same day (OpenCode): Cover Run has fewer covers and invited-friend random roles (`arcade-extra-games-l.js?v=4`, `games.html`, `sw.js` `cube4fun-app-v58`). Cover rows are now sparse (step `215–255px`, no flanking extras; Hard level 1 ≈20 covers, was ≈33). Inviting a friend (`🏠 Host / Join`) now registers a CubeJoin `online2p` adapter: the Host flips a coin — 🎯 Shooter (mouse/touch aim, click/🎯 FIRE button or Space to fire, A/D/arrows reposition the sniper) vs 🏃 Runner (normal WASD/D-pad/dash controls) — host-authoritative simulation with seeded identical covers on both clients, runner movement + shooter fire synced at CubeJoin's ~95ms cadence, coins/best only to the Runner. Solo NPC mode is unchanged. Details in the newest `PROGRESS.md` Log line.
- Same day (OpenCode): Cover Run human Shooter now fires ONE bullet per shot with a 5-round magazine and MANUAL reload (`arcade-extra-games-l.js?v=5`, `sw.js` `cube4fun-app-v59`). Clicks queue as pending shots (fired at shot pace, no fan spread, no NPC lead), ammo/reloading sync host→guest, empty magazine blocks fire until the shooter presses the on-canvas 🔄 RELOAD button (above 🎯 FIRE) or `R`; reload takes `reloadBase` seconds and refills to 5. Solo NPC bursts unchanged. Test 4g proves 6 clicks = exactly 5 bullets, empty-click denial, manual reload refill, then 1 bullet depletes ammo by 1. Details in the newest `PROGRESS.md` Log line.
- Same day (OpenCode): Face Scan now works in dimmer light (`arcade-accounts.js?v=sync10`, `sw.js` `cube4fun-app-v60`). Root cause: absolute brightness gates in `extractFaceSignatureFromRGBA` (std < 10, gradient < 2.2) rejected dim frames outright before matching ever ran. Fix: std gate lowered to 4 (near-black blanks still reject) and a low-light contrast lift (gain up to 4× toward mean 110 / std 45, chroma scaled proportionally) runs before the blur/HOG features, so dim and bright enrollments produce the same signature. Proven headlessly: 0.18× brightness went from hard-fail to 99% match, 0.12× = 98%. Details in the newest `PROGRESS.md` Log line.
- Same day (OpenCode): Cover Run invite made explicit (`games.html`, `arcade-extra-games-l.js?v=6`, `sw.js` `cube4fun-app-v61`). The random Shooter/Runner mode already existed via CubeJoin, but its button was auto-mounted and easy to miss. The panel now has a permanent `👥 Invite Friend` button (`btn-cj-coverrun`, which also stops auto-mount duplicating it), a footer hint naming the random roles, and the Runner's in-game HUD now reads `🏃 RUNNER — cross the line! 🎯 Shooter: <friend>` (Shooter HUD already showed ammo/role). Live-probed `arcade_rooms` Firestore REST for `room_coverrun_<CODE>` (write/read/delete `200`, test doc removed). Details in the newest `PROGRESS.md` Log line.
- Same day (OpenCode): see-each-other presence in ANY invited 2P game (`arcade-multiplayer.js?v=4`, `arcade-extra-games-n.js?v=10`, `sw.js` `cube4fun-app-v62`). Audit: all 11 native CubeJoin adapters + Battle + Cover Run already draw both players from synced state. Gaps fixed in the shared CubeJoin layer: guests now heartbeat their waiting slot every 4s (Host expiry 2min → 10min, same defect class as the earlier Battle fix), empty local slot-clear can no longer hide a cloud join under clock skew, and every roster/live-bar chip now carries the player's account avatar emoji (🎮 default) + name + score in both lobby and the in-game live bar — so in score-room games too, each player sees who the other is while playing. Battle lobby rosters carry avatars the same way. Details in the newest `PROGRESS.md` Log line.
- Same day (OpenCode): Cover Run bot (solo NPC sniper) now shoots ONE bullet at a time (`arcade-extra-games-l.js?v=7`, `sw.js` `cube4fun-app-v63`). The Normal/Hard 3-way fan spread was removed — every shot event spawns exactly one bullet (burst cadence, lead aim and reloads unchanged; solo is a bit easier, Hard test burst now blocks 5/5 behind the starter car). Human Shooter was already single-shot. Details in the newest `PROGRESS.md` Log line.
- Same day (OpenCode): Cover Run invited matches show a 2-second role splash at match start (`arcade-extra-games-l.js?v=8`, `sw.js` `cube4fun-app-v64`): big centre banner `🎯 YOU ARE THE SHOOTER!` / `🏃 YOU ARE THE RUNNER!` with a control hint, fading out after ~2s (re-shows on rematch role flips). Solo mode unaffected. Details in the newest `PROGRESS.md` Log line.
- Same day (OpenCode): CubeCraft clouds raised (`arcade-extra-games-k.js?v=12`, `sw.js` `cube4fun-app-v65`): decorative cloud layer moved from y=58–62 (just under the 64-block world top) to `CLOUD_Y = 86` (86–90 with per-cloud offsets), exposed as `cloudY` in CubeCraft debug state and asserted ≥80 in `verify-site.mjs` 4e. Cloud drift/shape/colors unchanged. Details in the newest `PROGRESS.md` Log line.
- Same day (OpenCode): Creative mode can now mine Bedrock at any depth, including the y=0 bottom layer (`arcade-extra-games-k.js?v=13`, `sw.js` `cube4fun-app-v66`). Survival still cannot break Bedrock anywhere; creative mining duration stays time-based (0.75s clamp for bedrock, never instant), HUD prompt in creative reads `Bedrock • Creative: Hold / Tap Mine`, and TNT still cannot blast bedrock. Player physics already clamps falls at y≈1, so mining the bottom layer cannot void-softlock anyone. Details in the newest `PROGRESS.md` Log line.
- Same day (OpenCode): multiplayer only where it fits (`arcade-multiplayer.js?v=5`, `games.html`, `sw.js` `cube4fun-app-v67`). CubeJoin buttons now mount ONLY on games with a native `online2p` adapter (Log Balance, Pong, Soccer, Hockey, Tug of War, Volleyball, Sumo, Tennis, Dodgeball, Connect 4, Checkers, Cover Run) — solo/score-race games had their auto-mounted Host/Join buttons removed and `openLobby` refuses them with a solo-only notice. Battle and Red Light keep their bespoke lobbies. The old universal score-room mode is unreachable from the UI (code remains dormant). Details in the newest `PROGRESS.md` Log line.
- Same day (OpenCode): Cube Word Dash got Easy/Medium/Hard word tiers (`arcade-extra-games-h.js?v=17`, `games.html` panel pills, `sw.js` `cube4fun-app-v68`). Secrets now draw from curated disjoint pools (Easy = everyday/kid words default, Medium = tricky spellings/unusual letters 1.5x points+coins, Hard = rare words 2.5x), difficulty persists (`cube_wordle_diff`, `setWordleDifficulty`), switching mid-game deals a fresh word at the new tier keeping score/streak. Guesses still free-form (any 5 letters with a vowel). Details in the newest `PROGRESS.md` Log line.
- Same day (OpenCode): new game 🧩 Stuff (#189) (`arcade-extra-games-p.js?v=1`, `games.html` panel/tab/picker, `sw.js` `cube4fun-app-v69`, arcade counts 188 → 189 in `games.html`/`theme.js`/`manifest.webmanifest`, `cube_stuff_best` in `arcade-accounts.js`). Giant 2400×1600 Voronoi color-zone arena (8 colors, camera follows, WASD/D-pad/drag + dash): every 5 minutes (300s) a different random color becomes forbidden (never the same twice, 10s warning, banner + HUD countdown); touching it = death (-100 score, streak reset) and respawn at the always-safe middle pad. Stars score, surviving a full color round pays +250/+15 coins. Details in the newest `PROGRESS.md` Log line.
- 2026-12-12 (OpenCode, Cloud Shell): Stuff v2 (`arcade-extra-games-p.js?v=2`, `games.html` panel stats/help, `sw.js` `cube4fun-app-v70`, `verify-site.mjs` 4i). Added shared 🧊 3D Mode toggle (`Cube3D.mountToggle('stuff')`, tilted-perspective world in both views), 🤖 Money Robot NPC (flees you, drifts to/hovers on the nearest forbidden-color cell, drops a 💰 trail worth +5 coins each, catch it for +100 coins +300 score and a 1.2s escape shield, respawns after 6s, off-screen arrow beacon), and ⚪ white portals (3 pairs / 6 discs; step in to warp to the mate for +25 coins +100 score, discs are safe islands, 0.9s warp cooldown). Verify 4i now loads `arcade-3d-fx.js` and asserts the toggle, lure-on-forbidden, trail drop, portal pair warp + cooldown, robot catch/respawn. Details in the newest `PROGRESS.md` Log line.
- 2026-12-12 (OpenCode, Cloud Shell): Stuff forbidden color now rotates every minute (`COLOR_CYCLE_SEC` 300 → 60 in `arcade-extra-games-p.js?v=3`, `games.html` status/help/picker text, `sw.js` `cube4fun-app-v71`, `verify-site.mjs` 4i asserts `cycleSec === 60`). The 10-second warning, never-repeat rule, and full-round survival bonus (+250/+15 coins) are unchanged — the bonus now triggers per survived minute. Details in the newest `PROGRESS.md` Log line.
- 2026-12-12 (OpenCode, Cloud Shell): Stuff Money Robot chase slowed (`ROBOT_SPEED` 215 → 180, `ROBOT_ESCAPE_SPEED` 232 → 195 in `arcade-extra-games-p.js?v=4`, `sw.js` `cube4fun-app-v72`, `verify-site.mjs` 4i asserts both speeds and escape < walk 230). The robot still lures you to the forbidden color and drops its 💰 trail; it is now slower than your walk speed, so a clean chase catches it without needing dash timing. Note: Best Drawing (#190) work was interrupted by this request — its unfinished draft is parked outside the repo at `/tmp/opencode/bestdrawing-wip/arcade-extra-games-q.js` in this Cloud Shell and is not on `origin/main`. Resume it from there or from the next `PROGRESS.md` Log line.
- 2026-12-12 (OpenCode, Cloud Shell): Stuff white portals are now one-time white discs — NO teleport (`arcade-extra-games-p.js?v=5`, `games.html` panel text, `sw.js` `cube4fun-app-v73`, `verify-site.mjs` 4i). Touching an unused disc collects +25 coins / +100 score and you stay exactly where you are (`collectPortal`, grants a 1.5s shield to walk off); that disc is then spent forever (`used` flag, drawn grey `✕ USED` in 2D and 3D) — re-entering the same disc pays nothing, while other unused discs still work once each. The old pair-warp + cooldown logic is gone. Details in the newest `PROGRESS.md` Log line.
- 2026-12-12 (OpenCode, Cloud Shell): new game 🎨 Best Drawing (#190) SHIPPED (`arcade-extra-games-q.js?v=1`, `games.html` tab + picker item + panel + counts 189 → 190 + coin ledger + script tag, `theme.js`/`manifest.webmanifest` 190 counts, `arcade-accounts.js` `cube_bestdrawing_best`, `sw.js` `cube4fun-app-v74` + precache, `verify-site.mjs` 4j). The draft was parked during the Stuff pivots, which is why searching for it found nothing — it is now fully wired (tab `switchGame('bestdrawing')`, picker search keywords, panel, counts) and searchable. Modes: 🤖 Bot Match and 👥 Local pass-and-play at 2P/3P/5P, 🌐 Online 2P via CubeJoin (shared lobby is 2P-only), 🧊 3D Mode toggle. Rules: draw the prompt on paper (40s, 30s local turns) → gallery + 1–5⭐ voting → stars received become layers (start 5, e.g. 15 points = +15 layers) → lava sinks `level` layers per level (L1=1, L2=2, ...) → last alive wins. Bots draw procedural themed doodles and vote by perceived quality. Details in the newest `PROGRESS.md` Log line.
- 2026-12-12 (OpenCode, Cloud Shell): new game 🛠️ Make Your Game (#191) (`arcade-extra-games-r.js?v=1`, `games.html` tab + picker + panel with Maker Controls + counts 190 → 191 + coin ledger + script tag, `theme.js`/`manifest.webmanifest` 191 counts, `arcade-accounts.js` `cube_mygame_best`, `sw.js` `cube4fun-app-v75` + precache, `verify-site.mjs` 4k). Press the bezel **MAKE GAME ▶ PLAY!** button (or tap the stage) to play YOUR game: design your character (name, color, shape cube/circle/cat/robot/star/rocket, accessory crown/hat/antenna/bow, face) and your game (name, template 🪙 Coin Catcher / 💣 Hazard Dodger / ⭐ Star Runner, theme, speed, timer, hazards, win target) with the DOM Maker Controls under the canvas; the design preview shows your hero live and auto-saves to `cube_maker_config_v1` on this device (Save/Reset buttons too). Safety rule: the maker can ONLY change your own saved design — configs are whitelist-sanitized (`sanitizeCfg`), there is no code editing/eval, and it can never change the website or any other game. Win pays +30 coins. Details in the newest `PROGRESS.md` Log line.
- 2026-12-12 (OpenCode, Cloud Shell): Make Your Game is now a BLANK-SLATE COMMAND maker + unmissable Make Game button (`arcade-extra-games-r.js?v=2`, `games.html` tabs-bar `🛠️ MAKE GAME` quick button next to ☰ All + Command Controls panel, `sw.js` `cube4fun-app-v78`, `verify-site.mjs` 4l replaces 4k). The world starts with NOTHING (blank grid, no hero/coins/enemies); you build it by typing commands (`add hero cat`, `hero color red`, `give hero a crown`, `hero name Rex`, `add coin(s) N`, `add star`, `add enemy`, `theme space|sky|candy|lava|forest|blank`, `speed fast|slow|normal`, `timer 90`, `move hero left`, `remove coin`, `clear coins/enemies`, `save`, `play`, `reset`, `help`) in the command bar or via preset chips — a whitelist parser logs every result and rejects unknown/dangerous commands kindly. Type `play` (or the big in-canvas ▶ PLAY MY GAME! button / bezel button) to play your built world: collect everything you placed (+10 coin/+15 star) to win +30 coins while dodging your enemies (3 hearts); the design world survives play sessions (play uses copies) and auto-saves with the hero to `cube_maker_config_v1`. Also fixed: stale “All 189” picker title → 191, and de-flaked Stuff 4i robot catch (deterministic `_testTeleportRobot`). Details in the newest `PROGRESS.md` Log line.
- 2026-12-12 (OpenCode, Cloud Shell): Best Drawing topics are EASY now + drawing can never be deleted mid-draw + 2-minute countdown (`arcade-extra-games-q.js?v=3`, `games.html` script bump, `sw.js` `cube4fun-app-v77`, `verify-site.mjs` 4j, plus a MyGame 4k flake fix `_testClearHazards`). Topics: the 24 combo prompts (Cat astronaut, Pizza volcano, …) are replaced by 24 single easy things (Cat, Dog, Fish, Bird, Butterfly, Apple, Flower, Rainbow, Elephant, Banana, Ice cream, Heart, Star, Sun, Tree, House, Pizza, Cake, Robot, Rocket, Car, Ghost, Penguin, Frog) with matching simple bot doodle branches. Deletion fix: strokes now commit LIVE at stroke start (`beginStroke` pushes into the drawing immediately — timer end, pointercancel, or window blur can never lose an in-progress stroke), a second touch can no longer hit Clear/Done or overwrite the stroke, keyboard `C`-clear shortcut and `Space`-ends-drawing are removed, online guests only clear drawings on a genuine level change, and gallery tiles now reveal from 35% so no drawing ever looks blank. Lava/layers are now unmissable: phase banners (⏰ TIME'S UP! / 🌋 LAVA TIME! / 🏁 LEVEL X!), live vote-star totals on gallery tiles, `Lv 🌋-sink 🧱layers` in the top strip, and the lava SINK NOW button is drawn in BOTH 2D and 3D (bottom-right, never an invisible tap zone). Countdown: `DRAW_SECS`/`DRAW_LOCAL_SECS` 40/30 → 120 (2 minutes). Details in the newest `PROGRESS.md` Log line.
- 2026-12-12 (OpenCode, Cloud Shell): Make Your Game commands now understand natural phrasing (`arcade-extra-games-r.js?v=3`, `games.html` script bump, `sw.js` `cube4fun-app-v79`, `verify-site.mjs` 4l). Fix for “when i added stuff it did not work”: the parser was too literal — `remove coins`/`remove stars` (plurals) failed, `add a cat`/`make a robot` (no word “hero”), `make hero purple` (no word “color”), `start the game`, `add 2 coins`, `speed faster`, and `set timer to 2 minutes` were all rejected. All now work, plus `;`-separated multi-commands (`add hero cat; add coin`) run in sequence. Also: tapping the design canvas no longer instantly starts play (only the ▶ PLAY MY GAME! button does), play no longer spawns a hazard on top of the hero, placed coins no longer stack on each other, and the command input refocuses after RUN for chained commands. Details in the newest `PROGRESS.md` Log line.
- 2026-12-12 (Antigravity, Cloud Shell): Best Drawing 5-Star Ranking UI rebuilt & voting bugs fixed (`arcade-extra-games-q.js?v=4`, `games.html` `#bestdrawing-star-ranker` DOM bar + script bump, `sw.js` `cube4fun-app-v80`, `verify-site.mjs` 4j). Fix for “for the best drawing game there is not the 5 star ranking thing”: replaced faint monochrome `☆` glyphs with crisp vector 5-point golden stars inside framed non-overlapping 2D/3D gallery cards (fixing unreadable white-on-white 3D names, dead clickable stars on your own drawing in 3D, and 4P/5P row collisions), added a BIG bottom on-canvas ⭐ 5-STAR RANKING dock (`1★ Meh`..`5★ AMAZING!`, hover preview, rival `◀`/`▶` switcher, keyboard `1`–`5`, working Bot `DONE VOTING` + `1.1s` reveal beat) plus a synced DOM 5-star bar below the canvas during voting, and fixed Online 2P stale-poll guest vote wipes and 5P Game Over standings overlap. Details in the newest `PROGRESS.md` Log line.
- 2026-12-12 (Antigravity, Cloud Shell): Mega Arcade Upgrade (`arcade-extra-games-r.js?v=4`, `arcade-accounts.js?v=sync11`, `arcade-extra-games-k.js?v=15`, `arcade-extra-games-s.js?v=1`, `arcade-mega-200-catalog.js?v=3`, `arcade-mega-200-engines-b.js?v=4`, `games.html`, `rocket-vault.html`, `game-mode2.html`, `theme.js`, `manifest.webmanifest`, `index.html`, `arcade-admin.js`, `sw.js` `cube4fun-app-v83`, `verify-site.mjs`): (1) Make Your Game accepts natural conversational multi-clause sentences with Damerau-Levenshtein typo forgiveness, weapons, platformer gravity/platforms, portals, bosses, magnet, invincible & undo; (2) Face Scan v3 masks strictly to immutable mid-face core + iris eye color (`eye[12]`) + cheek mole map (`moles[32]`), ignoring room background, haircuts & mustache/beard; (3) CubeCraft 3D expanded to 152 Minecraft blocks / 171 unique 16×16 textures on a 16×16 atlas, unlimited Creative sky flight, Wool as placeable block (`ID 33`), Cow/Pig/Sheep/Chicken food drops, eat-on-press food (blocks mining), and angry wolf pack retaliation with glowing red eyes when hit; (4) added 6 brand-new distinct games (#192–#197: Magnet Flip, Shadow Heist, Beat Maker DJ, Gravity Slingshot, Rail Switcher, Alchemy Lab) and replaced 10 overlapping Mega 200 entries with 10 unique engines (35 Mega engines, 197 total games); (5) searching `"newest"` in the picker displays the top 3 newest games in `1st → 3rd → 2nd` order (`alchemylab`, `orbitsling`, `railswitch`), and tapping the secret `💰` money bag next to the coin count opens `#secret-coin-dialog` to set/add/take any custom coin amount. Verified `./sync.sh verify` ×2 (`16 passed, 0 failed`) + live HTTP `200 OK` preview (`17 passed, 0 failed`). Details in the newest `PROGRESS.md` Log line.
