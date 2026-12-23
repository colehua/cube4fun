# Cube4Fun Development & Working Guidelines

## 1. Zero-Friction User Interaction (The Golden Rule)
The user only needs to mention what they want done (e.g. "Add 2x2 scramble timer", "Fix mobile navigation").
The assistant MUST autonomously handle the complete lifecycle:
- Never require the user to ask for git pull, git push, or progress updates.
- Automatically execute the full 4-step loop below on EVERY prompt.

## 2. Autonomy: Always Operate at Level 4
Assume the user is away from the keyboard. Work end to end independently without waiting:
- **Perception:** Understand the full context before editing. Fix root causes, not symptoms.
- **Decision making:** Make reasonable engineering decisions toward the goal. Record assumptions in `PROGRESS.md`.
- **Never ask:** Do not ask questions or wait for approval. Decide, log in `PROGRESS.md`, and continue.
- **Agency:** Own the task through to a verified finish.
- **Ignore accidental YubiKey presses:** If a user prompt contains an accidental YubiKey OTP string (e.g., a random 44-character modhex string like `vvcccb...` or `cccccc...` typed mid-sentence or at the end), silently ignore the YubiKey string and execute the rest of the user's request as normal.

## 3. Mandatory 4-Step Auto-Sync Loop
On every user task prompt, execute these steps unconditionally:
1. **Pre-Sync:**
   - Run `git pull origin main`.
   - Read `PROGRESS.md` to get the latest status and context.
2. **Execute:**
   - Implement the requested task with clean, minimal, reversible edits.
   - **Recurring Refresh Check — Cole Hua BC Rankings (`bc-rankings.html`):**
     On every refresh or site-update prompt, check `https://www.speedcubingcanada.org/en/rankings` via `https://www.speedcubingcanada.org/api/province_rankings/{event}/bc/{0|1}` (`0` = Single, `1` = Average; query sequentially or in small batches of <= 4 to avoid connection timeouts) across WCA/SC events (`333`, `222`, `444`, `555`, `666`, `777`, `333bf`, `333fm`, `333oh`, `clock`, `minx`, `pyram`, `skewb`, `sq1`, `fto`, `444bf`, `555bf`, `333mbf`) for `wca_id === "2026HUAC01"` (`Cole Hua`).
     - Compare live `rank` and `time` values against `<script type="application/json" id="bc-rankings-snapshot">` inside `bc-rankings.html`.
     - **If any ranking or official result changed:** update the summary cards, standings table, `<script id="bc-rankings-snapshot">`, and prepend a new timestamped row (date/time with timezone, event, change status/delta, and recorded rankings) to `#changelog-tbody` in `bc-rankings.html`. Let the user know the updated page (`bc-rankings.html`) and what changed.
     - **If no ranking changed:** leave `bc-rankings.html` completely untouched (do not modify timestamps or HTML) and note "BC rankings checked: no changes" in `PROGRESS.md` log.
3. **Verify:**
   - Prove the change works (syntax checks, local web preview, or browser tests).
   - **Chromebook Linux (Crostini) Automatic Verification & Built-In Chrome Preview:** When running in Crostini (where `/usr/bin/garcon-url-handler` is available and Linux Chrome is not used), automatically run `./sync.sh verify` (`node verify-site.mjs`), ensure `./sync.sh serve 8080` is running as a daemon (`IsDaemon: true`) if `http://127.0.0.1:8080` is not already serving, verify HTTP `200 OK` via `./sync.sh verify http://127.0.0.1:8080/<changed-page>`, and open `http://localhost:8080/<changed-page>` (default `games.html`) in the Chromebook's built-in Chrome browser via `/usr/bin/garcon-url-handler`.
4. **Post-Sync:**
   - Update `PROGRESS.md` (Summary, How Verified, Status, Tasks, and Log).
   - Run `git add .`.
   - Run `git commit -m "<concise descriptive summary>"`.
   - Run `git push origin main`.

## 4. Single Source of Truth: PROGRESS.md
Always keep `PROGRESS.md` updated at project root:
- Format:
  ```markdown
  # Summary
  - What changed: ...
  - How verified: ...
  - What to review: ...
  - Blockers: None

  Status: IN PROGRESS | COMPLETE | BLOCKED
  Goal / Definition of done: ...
  Tasks: - [x] ...
  Log (newest first, one line each):
  - YYYY-MM-DD: ...
  ```

## 5. Communication Style (ASD-STE100, ~80% strict)
- Result first, then details.
- Short sentences in the active voice (~20 words max per instruction).
- Keep exact technical names, paths, and numbers.
- Never end with a question or open offer.

## 6. Mobile App Portability Guardrails (iOS App Store & Android Google Play)
Keep all code directly reusable for future Capacitor iOS/Android builds (see `MOBILE_APP_MIGRATION.md` and `mobile-bridge.js`):
- Use **relative paths only** (never `/...` root-relative `src`/`href` paths).
- Gate all `navigator.serviceWorker.register` calls behind `window.CubePlatform.shouldRegisterServiceWorker()` (or `!window.Capacitor?.isNativePlatform?.()`) so native WebViews never clash with `sw.js`.
- Use Pointer Events (`pointerdown`/`pointermove`/`pointerup` + `touch-action: none`), `viewport-fit=cover`, `env(safe-area-inset-*)`, and `font-size: max(1rem, 1em)` on inputs so iOS Safari/WKWebView never auto-zooms.
- Route haptics, external links, and critical storage mirrors through `window.CubePlatform` (`mobile-bridge.js`).

## 7. No Tool Names in the Repository
Never write the name of any assistant, tool vendor or model in this repository: not in files, comments, commit messages, trailers or pull requests. Do not add attribution lines.
