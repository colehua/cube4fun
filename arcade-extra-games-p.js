// =============================================================================
// 🧩 STUFF (GAME #189) — GIANT COLOR-SWITCH SURVIVAL ARENA!
// One GIANT patchwork place (2400x1600) full of colored zones. Every minute
// a different color becomes forbidden: touch that color and you DIE and
// respawn at the safe middle pad. Grab stars, survive the full minute for
// a bonus, and never step on the wrong color!
// v2: 🧊 3D Mode toggle (tilted perspective), a 🤖 Money Robot NPC that
// drops a 💰 coin trail and lures you onto the forbidden color (catch it
// for +100 coins), and ⚪ white discs you touch ONCE for +25 (no teleport!).
// =============================================================================
(function (global) {
    'use strict';

    function initStuffGame() {
        const Extra = global.ExtraArcadeGames;
        const H_API = Extra && Extra.helpers;
        const canvas = document.getElementById('canvas-stuff');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx || !H_API) return;
        canvas.style.touchAction = 'none';

        const {
            safeAudio, safeSfx, safeCoins, safeConfetti,
            readBestScore, saveBestScore, setElText, isPanelActive,
            isTypingTarget, getCanvasPoint, drawOverlay, drawMiniCubie, registerGame
        } = H_API;

        const W = canvas.width;
        const H = canvas.height;
        const BEST_KEY = 'cube_stuff_best';
        const WORLD_W = 2400, WORLD_H = 1600;
        const CELL = 80;
        const COLS = WORLD_W / CELL, ROWS = WORLD_H / CELL;
        const SPAWN = { x: WORLD_W * 0.5, y: WORLD_H * 0.5 };
        const SPAWN_R = 96;
        const COLOR_CYCLE_SEC = 60; // a different forbidden color every minute!
        const ROBOT_COINS = 100, ROBOT_SCORE = 300, ROBOT_SPEED = 180, ROBOT_ESCAPE_SPEED = 195; // slowed chase (was 215/232): escape is now below walk speed 230
        const TRAIL_COINS = 5, TRAIL_SCORE = 25, TRAIL_DROP_SEC = 0.7, TRAIL_LIFE_SEC = 10;
        const PORTAL_COINS = 25, PORTAL_SCORE = 100, PORTAL_R = 34, PORTAL_PAIRS = 3;

        const PALETTE = [
            { id: 'red',    name: 'RED',    fill: '#ef4444', dark: '#991b1b' },
            { id: 'blue',   name: 'BLUE',   fill: '#3b82f6', dark: '#1e3a8a' },
            { id: 'green',  name: 'GREEN',  fill: '#22c55e', dark: '#14532d' },
            { id: 'yellow', name: 'YELLOW', fill: '#facc15', dark: '#854d0e' },
            { id: 'purple', name: 'PURPLE', fill: '#a855f7', dark: '#581c87' },
            { id: 'orange', name: 'ORANGE', fill: '#fb9234', dark: '#9a3412' },
            { id: 'pink',   name: 'PINK',   fill: '#ec4899', dark: '#831843' },
            { id: 'cyan',   name: 'CYAN',   fill: '#22d3ee', dark: '#155e75' }
        ];
        const DPAD_CX = 82, DPAD_CY = H - 82, DPAD_R = 54;
        const DASH_BTN = { x: W - 74, y: H - 64, r: 44 };

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), streak = 0, starsGot = 0, deaths = 0;
        let player = { x: SPAWN.x, y: SPAWN.y, vx: 0, vy: 0, r: 16, invuln: 0, dashCd: 0, dashTimer: 0 };
        let zoneGrid = new Uint8Array(COLS * ROWS);
        let forbiddenIdx = 0, colorTimer = COLOR_CYCLE_SEC, warnedLast10 = false;
        let stars = [], sparks = [], popups = [];
        let animT = 0, playSecs = 0;
        let bannerText = '', bannerSub = '', bannerUntil = 0;
        let lastForbiddenName = '';
        // 🤖 Money Robot NPC + 💰 trail + ⚪ white portals + 🧊 3D mode
        let robot = { x: SPAWN.x + 500, y: SPAWN.y, vx: 0, vy: 0, r: 20, active: false, respawn: 0, dropT: 0 };
        let robotLure = null; // nearest forbidden-color cell centre (the robot's bait spot)
        let robotCaught = 0, robotCoinsEarned = 0;
        let trailCoins = [], trailCoinsGot = 0, trailCoinsEarned = 0;
        let portals = [], portalsUsed = 0, portalCoinsEarned = 0, lastPortalIdx = -1;
        let mode3d = false;
        function is3D() {
            try { return !!(global.Cube3D && global.Cube3D.isEnabled && global.Cube3D.isEnabled('stuff')); } catch (_) { return false; }
        }
        const keys = Object.create(null);
        let dpadPtr = { id: null, dx: 0, dy: 0 };
        let dragPtr = { id: null, sx: 0, sy: 0, dx: 0, dy: 0 };

        function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
        function pauseOthers(myId) {
            try { if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames(myId); } catch (_) {}
            Extra.pauseAll(myId);
        }
        function setPauseBtn(id, isPaused) {
            const pBtn = document.getElementById('btn-' + id + '-pause');
            if (!pBtn) return;
            if (isPaused) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
            else { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
        }
        function playTone(freq, dur = 0.12, type = 'triangle', gain = 0.14) {
            try {
                const ac = typeof global.getAudioContext === 'function' ? global.getAudioContext() : null;
                if (!ac) return;
                const osc = ac.createOscillator();
                const g = ac.createGain();
                osc.type = type;
                osc.frequency.setValueAtTime(freq, ac.currentTime);
                g.gain.setValueAtTime(Math.max(0.001, gain), ac.currentTime);
                g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
                osc.connect(g); g.connect(ac.destination);
                osc.start(); osc.stop(ac.currentTime + dur);
            } catch (_) {}
        }
        function rRect(c, x, y, w, h, r) {
            c.beginPath();
            if (c.roundRect) c.roundRect(x, y, w, h, r);
            else c.rect(x, y, w, h);
        }
        function fmtClock(sec) {
            const s = Math.max(0, Math.ceil(sec));
            return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
        }

        function buildWorld(seed) {
            const rng = mulberry32(seed);
            const seeds = [];
            for (let i = 0; i < 90; i++) {
                seeds.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, c: Math.floor(rng() * PALETTE.length) });
            }
            zoneGrid = new Uint8Array(COLS * ROWS);
            for (let gy = 0; gy < ROWS; gy++) {
                for (let gx = 0; gx < COLS; gx++) {
                    const cx = gx * CELL + CELL * 0.5, cy = gy * CELL + CELL * 0.5;
                    let bestD = Infinity, bestC = 0;
                    for (const sd of seeds) {
                        const d = (sd.x - cx) * (sd.x - cx) + (sd.y - cy) * (sd.y - cy);
                        if (d < bestD) { bestD = d; bestC = sd.c; }
                    }
                    zoneGrid[gy * COLS + gx] = bestC;
                }
            }
        }
        function mulberry32(a) {
            return function () {
                a |= 0; a = (a + 0x6D2B79F5) | 0;
                let t = Math.imul(a ^ (a >>> 15), 1 | a);
                t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
                return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
            };
        }
        function zoneColorAt(x, y) {
            const dx = x - SPAWN.x, dy = y - SPAWN.y;
            if (dx * dx + dy * dy <= SPAWN_R * SPAWN_R) return 'safe';
            const gx = clamp(Math.floor(x / CELL), 0, COLS - 1);
            const gy = clamp(Math.floor(y / CELL), 0, ROWS - 1);
            return PALETTE[zoneGrid[gy * COLS + gx]].id;
        }
        function forbidden() { return PALETTE[forbiddenIdx]; }

        // ---- ⚪ White discs ("portals"): touch ONCE to collect PORTAL_COINS
        // moolah. NO teleporting. After collecting, that same disc is spent
        // forever (grey USED disc — you cannot go in / collect it again this
        // match). An unused disc is a safe island; collecting grants a brief
        // shield so you can walk off forbidden ground safely. ----
        function buildPortals() {
            portals = [];
            const spots = [
                { x: 380, y: 360 }, { x: WORLD_W - 380, y: 360 },
                { x: 380, y: WORLD_H - 360 }, { x: WORLD_W - 380, y: WORLD_H - 360 },
                { x: WORLD_W * 0.5, y: 300 }, { x: WORLD_W * 0.5, y: WORLD_H - 300 }
            ];
            for (let p = 0; p < PORTAL_PAIRS; p++) {
                for (let k = 0; k < 2; k++) {
                    let placed = null;
                    for (let tries = 0; tries < 40 && !placed; tries++) {
                        const cand = { x: 110 + Math.random() * (WORLD_W - 220), y: 110 + Math.random() * (WORLD_H - 220) };
                        const dSpawn = Math.hypot(cand.x - SPAWN.x, cand.y - SPAWN.y);
                        let ok = dSpawn > 340;
                        for (const q of portals) if (Math.hypot(cand.x - q.x, cand.y - q.y) < 420) ok = false;
                        if (ok) placed = cand;
                    }
                    if (!placed) placed = spots[portals.length % spots.length];
                    portals.push({ x: placed.x, y: placed.y, pair: p, r: PORTAL_R, used: false });
                }
            }
            portalsUsed = 0; portalCoinsEarned = 0; lastPortalIdx = -1;
        }
        function portalAt(x, y) {
            // Only UNUSED discs count (collectible + safe island). Spent discs are dead.
            for (const p of portals) if (!p.used && Math.hypot(x - p.x, y - p.y) <= p.r + 6) return p;
            return null;
        }
        function collectPortal(p) {
            if (!p || p.used) return;
            p.used = true; // one-time only: this same disc can never be used again
            lastPortalIdx = portals.indexOf(p);
            player.invuln = Math.max(player.invuln, 1.5); // shield to walk off safely
            portalsUsed++;
            portalCoinsEarned += PORTAL_COINS;
            score += PORTAL_SCORE;
            safeCoins(PORTAL_COINS, 'Stuff: White disc collected!', 'stuff', false);
            safeSfx('coin');
            playTone(880, 0.14, 'sine', 0.16);
            setTimeout(() => playTone(1320, 0.18, 'sine', 0.16), 90);
            spawnSparks(p.x, p.y, '#ffffff', 14);
            spawnSparks(p.x, p.y, '#fde047', 8);
            popups.push({ x: p.x, y: p.y - 34, text: `🌀 +${PORTAL_COINS}💰`, col: '#ffffff', life: 0.9 });
            if (score > best) best = saveBestScore(BEST_KEY, score, 'stuff-best');
            updateHud(`🌀 White disc collected! +${PORTAL_COINS}💰 moolah! That one is spent — grab a different white disc!`);
        }

        // ---- 🤖 Money Robot NPC: flees from you, but always drifts toward
        // the nearest forbidden-color ground and drops a 💰 trail — chasing
        // it (and its money) lures you straight onto the color you can't
        // touch. Catch it for ROBOT_COINS. The robot itself flies, so the
        // forbidden ground never hurts it. ----
        function findLurePoint() {
            let bestD = Infinity, best = null;
            for (let gy = 0; gy < ROWS; gy++) {
                for (let gx = 0; gx < COLS; gx++) {
                    if (zoneGrid[gy * COLS + gx] !== forbiddenIdx) continue;
                    const cx = gx * CELL + CELL * 0.5, cy = gy * CELL + CELL * 0.5;
                    if (zoneColorAt(cx, cy) !== forbidden().id) continue; // skip safe pad
                    const d = (cx - robot.x) * (cx - robot.x) + (cy - robot.y) * (cy - robot.y);
                    if (d < bestD) { bestD = d; best = { x: cx, y: cy }; }
                }
            }
            return best;
        }
        function spawnRobot() {
            for (let tries = 0; tries < 40; tries++) {
                const x = 120 + Math.random() * (WORLD_W - 240);
                const y = 120 + Math.random() * (WORLD_H - 240);
                if (Math.hypot(x - player.x, y - player.y) > 520) {
                    robot.x = x; robot.y = y; robot.vx = 0; robot.vy = 0;
                    robot.active = true; robot.respawn = 0; robot.dropT = 0;
                    robotLure = findLurePoint();
                    updateHud(`🤖 Money Robot spotted! Chase it for +${ROBOT_COINS}💰 — but it's leading you to ${forbidden().name}!`);
                    return;
                }
            }
            robot.x = clamp(player.x + 600, 120, WORLD_W - 120); robot.y = SPAWN.y;
            robot.active = true; robot.respawn = 0; robot.dropT = 0;
            robotLure = findLurePoint();
        }
        function catchRobot() {
            robot.active = false;
            robot.respawn = 6;
            player.invuln = Math.max(player.invuln, 1.2); // escape shield after the snatch
            robotCaught++;
            robotCoinsEarned += ROBOT_COINS;
            score += ROBOT_SCORE;
            trailCoins = [];
            spawnSparks(robot.x, robot.y, '#facc15', 22);
            popups.push({ x: robot.x, y: robot.y - 36, text: `🤖 +${ROBOT_COINS}💰`, col: '#fde047', life: 1 });
            safeCoins(ROBOT_COINS, 'Stuff: Caught the Money Robot!', 'stuff', false);
            safeConfetti(30);
            safeSfx('fanfare');
            playTone(660, 0.14, 'triangle', 0.16);
            setTimeout(() => playTone(990, 0.2, 'triangle', 0.16), 110);
            if (score > best) best = saveBestScore(BEST_KEY, score, 'stuff-best');
            showBanner(`🤖 YOU CAUGHT THE MONEY ROBOT!`, `+${ROBOT_COINS}💰 moolah! It will be back in 6s...`, 2400);
            updateHud(`🤖 Caught the Money Robot! +${ROBOT_COINS}💰 moolah! Watch out — ${forbidden().name} is still forbidden!`);
        }
        function robotStep(dt) {
            if (!robot.active) {
                robot.respawn -= dt;
                if (robot.respawn <= 0) spawnRobot();
                return;
            }
            robotLure = findLurePoint();
            const dxp = robot.x - player.x, dyp = robot.y - player.y;
            const distP = Math.hypot(dxp, dyp) || 1;
            let sx = 0, sy = 0;
            // Flee the player (stronger when close)
            if (distP < 380) {
                const wgt = (1 - distP / 380) * 1.7 + 0.25;
                sx += (dxp / distP) * wgt; sy += (dyp / distP) * wgt;
            }
            // Lure: drift toward the nearest forbidden ground; stay biased
            // toward it even while fleeing so the chase leads you there.
            if (robotLure) {
                const dxl = robotLure.x - robot.x, dyl = robotLure.y - robot.y;
                const distL = Math.hypot(dxl, dyl) || 1;
                const seekW = distP > 260 ? 0.95 : 0.3;
                if (distL > 26) { sx += (dxl / distL) * seekW; sy += (dyl / distL) * seekW; }
                else if (distP > 200) {
                    // Hovering on the bait spot, taunting with a little dance
                    sx += Math.cos(animT * 3) * 0.22; sy += Math.sin(animT * 3) * 0.22;
                }
            }
            // Stay inside the arena
            if (robot.x < 150) sx += 0.8; if (robot.x > WORLD_W - 150) sx -= 0.8;
            if (robot.y < 150) sy += 0.8; if (robot.y > WORLD_H - 150) sy -= 0.8;
            const len = Math.hypot(sx, sy);
            const spd = distP < 180 ? ROBOT_ESCAPE_SPEED : ROBOT_SPEED;
            const tvx = len > 0.05 ? (sx / len) * spd * Math.min(1, len) : 0;
            const tvy = len > 0.05 ? (sy / len) * spd * Math.min(1, len) : 0;
            const k = Math.min(1, dt * 6);
            robot.vx += (tvx - robot.vx) * k;
            robot.vy += (tvy - robot.vy) * k;
            robot.x = clamp(robot.x + robot.vx * dt, 36, WORLD_W - 36);
            robot.y = clamp(robot.y + robot.vy * dt, 36, WORLD_H - 36);
            // 💰 money trail breadcrumbs (the bait trail to follow)
            robot.dropT -= dt;
            if (robot.dropT <= 0 && (Math.abs(robot.vx) + Math.abs(robot.vy)) > 25) {
                robot.dropT = TRAIL_DROP_SEC;
                trailCoins.push({ x: robot.x, y: robot.y + 14, life: TRAIL_LIFE_SEC, phase: Math.random() * Math.PI * 2 });
                if (trailCoins.length > 40) trailCoins.shift();
            }
            // Caught?
            if (distP < robot.r + player.r + 20) catchRobot();
        }

        function showBanner(text, sub, ms) {
            bannerText = text;
            bannerSub = sub || '';
            bannerUntil = Date.now() + (ms || 2500);
        }

        function spawnStar() {
            for (let tries = 0; tries < 24; tries++) {
                const x = 80 + Math.random() * (WORLD_W - 160);
                const y = 80 + Math.random() * (WORLD_H - 160);
                if (zoneColorAt(x, y) !== forbidden().id) {
                    stars.push({ x, y, phase: Math.random() * Math.PI * 2 });
                    return;
                }
            }
            stars.push({ x: SPAWN.x + 140, y: SPAWN.y, phase: 0 });
        }

        function cycleForbiddenColor(awardBonus) {
            const prevName = forbidden().name;
            let next = forbiddenIdx;
            while (next === forbiddenIdx) next = Math.floor(Math.random() * PALETTE.length);
            forbiddenIdx = next;
            colorTimer = COLOR_CYCLE_SEC;
            warnedLast10 = false;
            lastForbiddenName = prevName;
            if (awardBonus) {
                score += 250;
                safeCoins(15, 'Stuff: Survived a full color round!', 'stuff', false);
                safeSfx('fanfare');
                safeConfetti(24);
            } else {
                safeSfx('warning');
            }
            playTone(520, 0.18, 'triangle', 0.16);
            setTimeout(() => playTone(780, 0.22, 'triangle', 0.16), 160);
            showBanner(`🚫 DON'T TOUCH ${forbidden().name}!`, awardBonus ? `You survived ${prevName}! Touch ${forbidden().name} = respawn!` : `Touch ${forbidden().name} and you respawn!`, 2600);
            updateHud(`🚫 New forbidden color: ${forbidden().name}! Don't touch ${forbidden().name} for 1 minute!`);
        }

        function die() {
            const touchedName = forbidden().name;
            deaths++;
            streak = 0;
            score = Math.max(0, score - 100);
            player.x = SPAWN.x; player.y = SPAWN.y;
            player.vx = 0; player.vy = 0;
            player.invuln = 1.5;
            player.dashCd = 0; player.dashTimer = 0;
            if (score > best) best = saveBestScore(BEST_KEY, score, 'stuff-best');
            safeSfx('crash');
            playTone(160, 0.35, 'sawtooth', 0.16);
            spawnSparks(SPAWN.x, SPAWN.y, '#f87171', 16);
            showBanner(`💀 You touched ${touchedName}!`, 'Respawned at the safe middle — keep going!', 2200);
            updateHud(`💀 ${touchedName} got you! Respawned at the middle. Avoid ${touchedName} for ${fmtClock(colorTimer)}!${robot.active ? ` 🤖 The Money Robot is still luring you to ${touchedName} — careful!` : ''}`);
        }

        function spawnSparks(wx, wy, col, count = 10) {
            for (let i = 0; i < count; i++) {
                const a = Math.random() * Math.PI * 2;
                const sp = 50 + Math.random() * 130;
                sparks.push({ x: wx, y: wy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, col, life: 0.4 });
            }
        }

        function updateHud(msg) {
            setElText('stuff-score', score);
            setElText('stuff-level', `🚫 ${forbidden().name} • ${fmtClock(colorTimer)}`);
            setElText('stuff-hp', `💀×${deaths}`);
            setElText('stuff-robot', `🤖×${robotCaught}`);
            setElText('stuff-portal', `🌀×${portalsUsed}`);
            setElText('stuff-best', best);
            if (msg !== undefined) setElText('stuff-status', msg);
        }

        function triggerDash() {
            if (!active || paused || player.dashCd > 0) return;
            player.dashTimer = 0.22;
            player.dashCd = 1.2;
            safeSfx('jump');
            popups.push({ x: player.x, y: player.y - 26, text: '⚡ DASH!', col: '#38bdf8', life: 0.5 });
        }

        function update(dt) {
            animT += dt;
            playSecs += dt;
            if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
            if (player.dashCd > 0) player.dashCd = Math.max(0, player.dashCd - dt);
            if (player.dashTimer > 0) player.dashTimer = Math.max(0, player.dashTimer - dt);
            // 1-minute forbidden-color rotation
            colorTimer -= dt;
            if (colorTimer <= 10 && !warnedLast10 && colorTimer > 0) {
                warnedLast10 = true;
                playTone(880, 0.12, 'square', 0.12);
                updateHud(`⚠️ 10 seconds! ${forbidden().name} changes soon — get off ${forbidden().name}!`);
            }
            if (colorTimer <= 0) cycleForbiddenColor(true);

            // Movement: WASD / Arrows + D-pad + drag steer
            let mx = 0, my = 0;
            if (keys.KeyW || keys.ArrowUp) my -= 1;
            if (keys.KeyS || keys.ArrowDown) my += 1;
            if (keys.KeyA || keys.ArrowLeft) mx -= 1;
            if (keys.KeyD || keys.ArrowRight) mx += 1;
            if (dpadPtr.id !== null) { mx += dpadPtr.dx; my += dpadPtr.dy; }
            if (dragPtr.id !== null) { mx += dragPtr.dx; my += dragPtr.dy; }
            const mLen = Math.hypot(mx, my);
            const spd = player.dashTimer > 0 ? 400 : 230;
            if (mLen > 0.05) {
                mx = (mx / Math.max(1, mLen)) * spd;
                my = (my / Math.max(1, mLen)) * spd;
            } else { mx = 0; my = 0; }
            player.vx = mx; player.vy = my;
            player.x = clamp(player.x + mx * dt, player.r, WORLD_W - player.r);
            player.y = clamp(player.y + my * dt, player.r, WORLD_H - player.r);

            // ⚪ White disc: touch an UNUSED disc BEFORE the forbidden check
            // (you stay exactly where you are — NO teleport) to collect its
            // one-time moolah. Spent discs do nothing on re-entry.
            const wp = portalAt(player.x, player.y);
            if (wp) collectPortal(wp);

            // 🤖 Money Robot NPC (flees + lures you to the forbidden color).
            // Runs BEFORE the death check so you can snatch it on the edge
            // of the forbidden zone — catching it grants a brief shield.
            robotStep(dt);

            // Touching the forbidden color = die & respawn (unused white discs exempt; collecting grants a shield)
            if (player.invuln <= 0 && !portalAt(player.x, player.y) && zoneColorAt(player.x, player.y) === forbidden().id) {
                die();
                return;
            }

            // 💰 Robot money-trail pickups
            for (let i = trailCoins.length - 1; i >= 0; i--) {
                const tc = trailCoins[i];
                tc.life -= dt;
                if (tc.life <= 0) { trailCoins.splice(i, 1); continue; }
                if (Math.hypot(player.x - tc.x, player.y - tc.y) < 34) {
                    trailCoins.splice(i, 1);
                    trailCoinsGot++;
                    trailCoinsEarned += TRAIL_COINS;
                    score += TRAIL_SCORE;
                    spawnSparks(tc.x, tc.y, '#facc15', 8);
                    popups.push({ x: tc.x, y: tc.y - 22, text: `💰 +${TRAIL_COINS}`, col: '#fde047', life: 0.6 });
                    safeCoins(TRAIL_COINS, 'Stuff: Robot money trail!', 'stuff', true);
                    safeSfx('coin');
                    playTone(980, 0.08, 'triangle', 0.1);
                    if (score > best) best = saveBestScore(BEST_KEY, score, 'stuff-best');
                }
            }

            // Survival score trickle
            score += dt * 2;

            // Star pickups
            for (let i = stars.length - 1; i >= 0; i--) {
                const st = stars[i];
                if (Math.hypot(player.x - st.x, player.y - st.y) < 36) {
                    stars.splice(i, 1);
                    starsGot++;
                    streak++;
                    score += 10;
                    spawnSparks(st.x, st.y, '#fde047', 10);
                    popups.push({ x: st.x, y: st.y - 24, text: '⭐ +10', col: '#fde047', life: 0.7 });
                    safeSfx('coin');
                    playTone(740, 0.1, 'triangle', 0.12);
                    if (score > best) best = saveBestScore(BEST_KEY, score, 'stuff-best');
                    spawnStar();
                }
            }

            for (let i = sparks.length - 1; i >= 0; i--) {
                const s = sparks[i];
                s.life -= dt;
                s.x += s.vx * dt; s.y += s.vy * dt;
                if (s.life <= 0) sparks.splice(i, 1);
            }
            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].life -= dt;
                popups[i].y -= 26 * dt;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'stuff-best');
            updateHud();
        }

        // ---- Entity drawing helpers (2D screen-space, cam already subtracted) ----
        function drawPortal2D(p, sx, sy) {
            ctx.save();
            if (p.used) {
                // Spent disc: grey + USED — touching it again does nothing.
                ctx.fillStyle = 'rgba(100,116,139,0.6)';
                ctx.beginPath(); ctx.arc(sx, sy, p.r, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#475569'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(sx, sy, p.r, 0, Math.PI * 2); ctx.stroke();
                ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('✕', sx, sy + 1);
                ctx.font = '900 10px Outfit, sans-serif';
                ctx.fillStyle = '#cbd5e1';
                ctx.fillText('USED', sx, sy + p.r + 12);
                ctx.restore();
                return;
            }
            const pulse = 1 + Math.sin(animT * 4 + p.pair) * 0.06;
            ctx.fillStyle = 'rgba(255,255,255,0.92)';
            ctx.beginPath(); ctx.arc(sx, sy, p.r * pulse, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3;
            ctx.setLineDash([10, 6]); ctx.lineDashOffset = -animT * 40;
            ctx.beginPath(); ctx.arc(sx, sy, p.r * pulse, 0, Math.PI * 2); ctx.stroke();
            ctx.setLineDash([]);
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
            for (let i = 0; i < 3; i++) {
                const a0 = animT * 3 + i * (Math.PI * 2 / 3);
                ctx.beginPath(); ctx.arc(sx, sy, p.r * 0.62, a0, a0 + 1.1); ctx.stroke();
            }
            ctx.font = '20px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('🌀', sx, sy + 1);
            ctx.font = '900 11px Outfit, sans-serif';
            ctx.fillStyle = '#0f172a';
            ctx.fillText('WHITE DISC', sx, sy - p.r - 10);
            ctx.fillStyle = '#854d0e';
            ctx.fillText(`+${PORTAL_COINS}💰 ONCE!`, sx, sy + p.r + 12);
            ctx.restore();
        }
        function drawTrail2D(tc, sx, sy) {
            const bob = Math.sin(animT * 5 + tc.phase) * 3;
            ctx.save();
            ctx.font = '20px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('💰', sx, sy + bob);
            ctx.restore();
        }
        function drawRobot2D(sx, sy) {
            if (!robot.active) return;
            const bob = Math.sin(animT * 4) * 4;
            const cy = sy + bob;
            ctx.save();
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            ctx.beginPath(); ctx.ellipse(sx, sy + 18, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
            // legs / hover glow
            ctx.fillStyle = 'rgba(56,189,248,0.55)';
            ctx.beginPath(); ctx.ellipse(sx, cy + 16, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
            // body
            ctx.fillStyle = '#cbd5e1'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
            rRect(ctx, sx - 18, cy - 12, 36, 28, 8); ctx.fill(); ctx.stroke();
            // head
            ctx.fillStyle = '#e2e8f0';
            rRect(ctx, sx - 13, cy - 32, 26, 22, 7); ctx.fill(); ctx.stroke();
            // eyes + antenna
            ctx.fillStyle = '#0284c7';
            ctx.beginPath(); ctx.arc(sx - 6, cy - 21, 3.5, 0, Math.PI * 2); ctx.arc(sx + 6, cy - 21, 3.5, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(sx, cy - 32); ctx.lineTo(sx, cy - 42); ctx.stroke();
            ctx.fillStyle = '#facc15';
            ctx.beginPath(); ctx.arc(sx, cy - 45, 4 + Math.sin(animT * 6) * 1.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // money bag + label
            ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('💰', sx + 24, cy + 4);
            const label = `🤖 CATCH ME +${ROBOT_COINS}💰`;
            ctx.font = '900 11px Outfit, sans-serif';
            const tw = (ctx.measureText ? ctx.measureText(label).width : 120) + 16;
            ctx.fillStyle = 'rgba(15,23,42,0.88)';
            rRect(ctx, sx - tw / 2, cy - 72, tw, 20, 10); ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.fillText(label, sx, cy - 61);
            ctx.restore();
        }
        function drawRobotArrow(sx, sy) {
            if (!robot.active) return;
            if (sx > -20 && sx < W + 20 && sy > 40 && sy < H + 20) return; // on screen
            const ang = Math.atan2(sy - H * 0.5, sx - W * 0.5);
            const ax = clamp(sx, 52, W - 52), ay = clamp(sy, 84, H - 70);
            ctx.save();
            ctx.fillStyle = 'rgba(15,23,42,0.92)'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(ax, ay, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.translate(ax, ay); ctx.rotate(ang);
            ctx.fillStyle = '#fde047';
            ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(8, -8); ctx.lineTo(8, 8); ctx.closePath(); ctx.fill();
            ctx.rotate(-ang);
            ctx.font = '20px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('🤖', -2, 0);
            ctx.restore();
        }

        // ---- 🧊 3D world: GPU-batched tilted-perspective ground quads + 3D entities ----
        function drawWorld3D(C3) {
            const GPU = global.CubeGPU;
            const halfW = 470, halfH = 340;
            const ccx = clamp(player.x, halfW, WORLD_W - halfW);
            const ccy = clamp(player.y, halfH, WORLD_H - halfH);
            const cam = C3.makeTiltedCam(W, H, {
                cx: ccx, cy: ccy, halfW, halfH,
                screenCx: W * 0.5, screenCy: H * 0.52,
                depthBase: 2.9, tiltStrength: 0.64, scaleX: 0.88, tiltY: 0.72, heightScale: 1.0
            });
            const pulse = 0.22 + 0.13 * Math.sin(animT * 5);
            const forbOverlay = `rgba(2,6,23,${pulse.toFixed(2)})`;
            const gx0 = clamp(Math.floor((ccx - halfW - 180) / CELL), 0, COLS - 1);
            const gx1 = clamp(Math.ceil((ccx + halfW + 180) / CELL), 0, COLS - 1);
            const gy0 = clamp(Math.floor((ccy - halfH - 180) / CELL), 0, ROWS - 1);
            const gy1 = clamp(Math.ceil((ccy + halfH + 180) / CELL), 0, ROWS - 1);

            // ⚡ GPU Pass 1: all 450+ Voronoi ground quads, Safe Pad, White Discs, swirls & shadows in 1 GPU draw call!
            if (GPU && GPU.beginScene) GPU.beginScene(ctx, W, H);
            for (let gy = gy0; gy <= gy1; gy++) {
                const y0 = gy * CELL;
                for (let gx = gx0; gx <= gx1; gx++) {
                    const ci = zoneGrid[gy * COLS + gx];
                    const col = PALETTE[ci];
                    const x0 = gx * CELL;
                    const p0 = cam.project(x0, y0, 0), p1 = cam.project(x0 + CELL, y0, 0);
                    const p2 = cam.project(x0 + CELL, y0 + CELL, 0), p3 = cam.project(x0, y0 + CELL, 0);
                    const pts = [p0, p1, p2, p3];
                    C3.drawQuad(ctx, pts, col.fill, null);
                    if (ci === forbiddenIdx) {
                        C3.drawQuad(ctx, pts, forbOverlay, col.dark, 2.5);
                    }
                }
            }
            const onScr = (p) => p.x > -110 && p.x < W + 110 && p.y > -110 && p.y < H + 110;
            // Safe spawn pad (raised white 3D disk)
            C3.drawCylinder3D(ctx, cam, SPAWN.x, SPAWN.y, SPAWN_R, 0, 10, '#f8fafc', '#94a3b8', '#0f172a');
            // ⚪ White discs (raised disks + swirl; spent ones turn grey USED)
            const portalTips = [];
            for (const p of portals) {
                const gp = cam.project(p.x, p.y, 0);
                if (!onScr(gp)) continue;
                if (p.used) {
                    C3.drawCylinder3D(ctx, cam, p.x, p.y, p.r, 0, 6, '#64748b', '#475569', '#334155');
                    portalTips.push({ used: true, tp: cam.project(p.x, p.y, 6) });
                } else {
                    C3.drawCylinder3D(ctx, cam, p.x, p.y, p.r, 0, 10, '#ffffff', '#cbd5e1', '#facc15');
                    const tp = cam.project(p.x, p.y, 10);
                    const erx = Math.max(3, p.r * 0.62 * tp.sx), ery = Math.max(2, p.r * 0.62 * tp.sy);
                    for (let i = 0; i < 3; i++) {
                        const a0 = animT * 3 + i * (Math.PI * 2 / 3);
                        C3.drawEllipse(ctx, tp.x, tp.y, erx, ery, null, '#38bdf8', 2.5, 0, a0, a0 + 1.1);
                    }
                    portalTips.push({ used: false, tp });
                }
            }
            // Shadows for trail coins, stars & sparks (batched on GPU!)
            for (const tc of trailCoins) {
                const gp = cam.project(tc.x, tc.y, 0);
                if (onScr(gp)) C3.drawShadow(ctx, cam, tc.x, tc.y, 10, 7, 0.3);
            }
            for (const st of stars) {
                const gp = cam.project(st.x, st.y, 0);
                if (onScr(gp)) C3.drawShadow(ctx, cam, st.x, st.y, 9, 6, 0.3);
            }
            for (const s of sparks) {
                const sp = cam.project(s.x, s.y, 26);
                if (onScr(sp)) C3.drawRect(ctx, sp.x - 2, sp.y - 2, 4, 4, s.col, null);
            }
            if (GPU && GPU.flush) GPU.flush(ctx);

            // Crisp 2D labels & emojis over the GPU floor/discs
            const spTop = cam.project(SPAWN.x, SPAWN.y, 10);
            if (onScr(spTop)) {
                ctx.save();
                ctx.fillStyle = '#0f172a'; ctx.font = '900 13px Outfit, sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('🏠 SAFE PAD', spTop.x, spTop.y - SPAWN_R * 0.55 - 14);
                ctx.restore();
            }
            ctx.save();
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            for (const pt of portalTips) {
                if (pt.used) {
                    ctx.font = '900 11px Outfit, sans-serif'; ctx.fillStyle = '#e2e8f0';
                    ctx.fillText('✕ USED', pt.tp.x, pt.tp.y - 14 * pt.tp.s);
                } else {
                    ctx.font = `${Math.round(20 * pt.tp.s)}px sans-serif`;
                    ctx.fillText('🌀', pt.tp.x, pt.tp.y - 16 * pt.tp.s);
                    ctx.font = '900 11px Outfit, sans-serif'; ctx.fillStyle = '#ffffff';
                    ctx.fillText(`WHITE +${PORTAL_COINS}💰 ONCE!`, pt.tp.x, pt.tp.y - 34 * pt.tp.s);
                }
            }
            for (const tc of trailCoins) {
                const gp = cam.project(tc.x, tc.y, 0);
                if (!onScr(gp)) continue;
                const cp = cam.project(tc.x, tc.y, 12 + Math.sin(animT * 5 + tc.phase) * 4);
                ctx.font = `${Math.round(20 * cp.s)}px sans-serif`;
                ctx.fillText('💰', cp.x, cp.y);
            }
            for (const st of stars) {
                const gp = cam.project(st.x, st.y, 0);
                if (!onScr(gp)) continue;
                const sp = cam.project(st.x, st.y, 24 + Math.sin(animT * 3 + st.phase) * 5);
                ctx.font = `${Math.round(22 * sp.s)}px sans-serif`;
                ctx.fillText('⭐', sp.x, sp.y);
            }
            ctx.font = '900 14px Outfit, sans-serif';
            for (const p of popups) {
                const pp = cam.project(p.x, p.y, 34);
                if (!onScr(pp)) continue;
                ctx.fillStyle = p.col;
                ctx.fillText(p.text, pp.x, pp.y);
            }
            ctx.restore();

            // ⚡ GPU Pass 2: 🤖 Money Robot + 🧊 Player 3D Rubik's Cube batched on GPU!
            let robotScreen = null;
            let robotBag = null;
            if (robot.active) {
                const bob = 20 + Math.sin(animT * 4) * 5;
                C3.drawShadow(ctx, cam, robot.x, robot.y, 20, 13, 0.36);
                C3.drawBox(ctx, cam, robot.x - 18, robot.y - 14, robot.x + 18, robot.y + 14, bob, bob + 26, '#cbd5e1', {
                    top: '#f1f5f9', front: '#94a3b8', side: '#64748b', stroke: '#0f172a', lw: 1.6
                });
                C3.drawBox(ctx, cam, robot.x - 12, robot.y - 10, robot.x + 12, robot.y + 10, bob + 26, bob + 46, '#e2e8f0', {
                    top: '#f8fafc', front: '#cbd5e1', side: '#94a3b8', stroke: '#0f172a', lw: 1.4
                });
                const eyeL = cam.project(robot.x - 6, robot.y + 10, bob + 37);
                const eyeR = cam.project(robot.x + 6, robot.y + 10, bob + 37);
                C3.drawEllipse(ctx, eyeL.x, eyeL.y, Math.max(1.6, 3.4 * eyeL.s), Math.max(1.6, 3.4 * eyeL.s), '#0284c7', null);
                C3.drawEllipse(ctx, eyeR.x, eyeR.y, Math.max(1.6, 3.4 * eyeR.s), Math.max(1.6, 3.4 * eyeR.s), '#0284c7', null);
                const antBase = cam.project(robot.x, robot.y, bob + 46);
                const antTip = cam.project(robot.x, robot.y, bob + 60);
                C3.drawLine(ctx, antBase.x, antBase.y, antTip.x, antTip.y, '#0f172a', 2);
                C3.drawEllipse(ctx, antTip.x, antTip.y, Math.max(2, 4.5 * antTip.s), Math.max(2, 4.5 * antTip.s), '#facc15', null);
                robotBag = cam.project(robot.x + 26, robot.y, bob + 18);
                robotScreen = { x: antTip.x, y: antTip.y };
            }
            // Player (3D Rubik's Cube)
            C3.drawRubikCube3D(ctx, cam, player.x, player.y, 0, 34, {
                height: 26, stroke: player.invuln > 0 ? '#facc15' : '#0f172a'
            });
            if (GPU && GPU.endScene) GPU.endScene(ctx);

            if (robotScreen && robotBag) {
                ctx.save();
                ctx.font = `${Math.round(20 * robotBag.s)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('💰', robotBag.x, robotBag.y);
                const label = `🤖 CATCH ME +${ROBOT_COINS}💰`;
                ctx.font = '900 11px Outfit, sans-serif';
                const tw = (ctx.measureText ? ctx.measureText(label).width : 130) + 16;
                ctx.fillStyle = 'rgba(15,23,42,0.88)';
                rRect(ctx, robotScreen.x - tw / 2, robotScreen.y - 30, tw, 20, 10); ctx.fill();
                ctx.fillStyle = '#fde047';
                ctx.fillText(label, robotScreen.x, robotScreen.y - 19);
                ctx.restore();
                drawRobotArrow(robotScreen.x, robotScreen.y);
            }
        }

        function draw(overlayTitle, overlaySub, accent) {
            ctx.save();
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#0b1120');
            bg.addColorStop(1, '#111827');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);

            if (is3D() && global.Cube3D) {
                drawWorld3D(global.Cube3D);
            } else {
            const camX = clamp(player.x - W * 0.5, 0, Math.max(0, WORLD_W - W));
            const camY = clamp(player.y - H * 0.5, 0, Math.max(0, WORLD_H - H));
            const gx0 = Math.max(0, Math.floor(camX / CELL));
            const gy0 = Math.max(0, Math.floor(camY / CELL));
            const gx1 = Math.min(COLS - 1, Math.ceil((camX + W) / CELL));
            const gy1 = Math.min(ROWS - 1, Math.ceil((camY + H) / CELL));
            const pulse = 0.22 + 0.13 * Math.sin(animT * 5);
            for (let gy = gy0; gy <= gy1; gy++) {
                for (let gx = gx0; gx <= gx1; gx++) {
                    const ci = zoneGrid[gy * COLS + gx];
                    const col = PALETTE[ci];
                    const sx = gx * CELL - camX, sy = gy * CELL - camY;
                    ctx.fillStyle = col.fill;
                    ctx.fillRect(sx, sy, CELL, CELL);
                    // subtle dot texture
                    ctx.fillStyle = 'rgba(255,255,255,0.16)';
                    ctx.fillRect(sx + CELL * 0.5 - 2, sy + CELL * 0.5 - 2, 4, 4);
                    if (ci === forbiddenIdx) {
                        ctx.fillStyle = `rgba(2,6,23,${pulse.toFixed(2)})`;
                        ctx.fillRect(sx, sy, CELL, CELL);
                        ctx.strokeStyle = col.dark;
                        ctx.lineWidth = 3;
                        ctx.strokeRect(sx + 1.5, sy + 1.5, CELL - 3, CELL - 3);
                    }
                }
            }

            // Safe spawn pad (always safe)
            const spx = SPAWN.x - camX, spy = SPAWN.y - camY;
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath(); ctx.arc(spx, spy, SPAWN_R, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 3;
            ctx.setLineDash([10, 7]);
            ctx.beginPath(); ctx.arc(spx, spy, SPAWN_R, 0, Math.PI * 2); ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = '#0f172a';
            ctx.font = '900 13px Outfit, sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('🏠 SAFE PAD', spx, spy - SPAWN_R - 12);

            // ⚪ White portals
            for (const p of portals) drawPortal2D(p, p.x - camX, p.y - camY);

            // 💰 Robot money trail
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            for (const tc of trailCoins) drawTrail2D(tc, tc.x - camX, tc.y - camY);

            // Stars
            ctx.font = '22px sans-serif';
            for (const st of stars) {
                const bob = Math.sin(animT * 3 + st.phase) * 4;
                ctx.fillText('⭐', st.x - camX, st.y - camY + bob);
            }

            // 🤖 Money Robot
            if (robot.active) drawRobot2D(robot.x - camX, robot.y - camY);

            // Sparks & popups
            for (const s of sparks) {
                ctx.fillStyle = s.col;
                ctx.fillRect(s.x - camX - 2, s.y - camY - 2, 4, 4);
            }
            ctx.font = '900 14px Outfit, sans-serif';
            for (const p of popups) {
                ctx.fillStyle = p.col;
                ctx.fillText(p.text, p.x - camX, p.y - camY);
            }

            // Player
            const px = player.x - camX, py = player.y - camY;
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.beginPath(); ctx.ellipse(px, py + 14, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
            drawMiniCubie(ctx, px, py, 30, { stroke: player.invuln > 0 ? '#facc15' : '#0f172a' });

            // Off-screen Money Robot arrow (the chase beacon)
            if (robot.active) drawRobotArrow(robot.x - camX, robot.y - camY);
            } // end 2D world (3D branch above draws its own world)

            // Top HUD strip: forbidden color + countdown
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
            ctx.fillRect(0, 0, W, 52);
            ctx.fillStyle = forbidden().dark;
            rRect(ctx, 12, 8, 330, 34, 10); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 13px DynaPuff, Outfit, sans-serif';
            ctx.fillText(`🚫 DON'T TOUCH ${forbidden().name}!`, 177, 30);
            const urgent = colorTimer <= 10;
            ctx.fillStyle = urgent ? (Math.sin(animT * 10) > 0 ? '#f87171' : '#fecaca') : '#fde047';
            ctx.font = '900 15px Outfit, sans-serif';
            ctx.fillText(`⏱ ${fmtClock(colorTimer)}`, 386, 30);
            ctx.fillStyle = '#e2e8f0';
            ctx.font = '800 12px Outfit, sans-serif';
            ctx.fillText(`⭐ ${starsGot}   💀 ${deaths}   🤖 ${robotCaught}   🌀 ${portalsUsed}`, W - 110, 30);

            // Announcement banner (color changes / deaths), fades after ~2.5s
            if (bannerText && Date.now() < bannerUntil) {
                const remain = bannerUntil - Date.now();
                ctx.save();
                ctx.globalAlpha = Math.max(0, Math.min(1, remain / 500));
                ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
                ctx.strokeStyle = forbidden().fill;
                ctx.lineWidth = 3;
                rRect(ctx, W * 0.5 - 270, 108, 540, 64, 14); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.font = '900 24px DynaPuff, sans-serif';
                ctx.fillText(bannerText, W * 0.5, 134);
                if (bannerSub) {
                    ctx.fillStyle = '#bae6fd';
                    ctx.font = '800 13px Outfit, sans-serif';
                    ctx.fillText(bannerSub, W * 0.5, 158);
                }
                ctx.restore();
            }

            // D-pad + Dash button (always visible while playing)
            if (active) {
                ctx.save();
                ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
                ctx.strokeStyle = 'rgba(148, 163, 184, 0.78)';
                ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(DPAD_CX, DPAD_CY, DPAD_R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#e2e8f0';
                ctx.font = '900 14px Outfit, sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('▲', DPAD_CX, DPAD_CY - 34);
                ctx.fillText('▼', DPAD_CX, DPAD_CY + 34);
                ctx.fillText('◀', DPAD_CX - 34, DPAD_CY);
                ctx.fillText('▶', DPAD_CX + 34, DPAD_CY);
                const knobX = DPAD_CX + dpadPtr.dx * 22;
                const knobY = DPAD_CY - dpadPtr.dy * 22;
                ctx.fillStyle = dpadPtr.id !== null ? '#38bdf8' : 'rgba(56, 189, 248, 0.72)';
                ctx.beginPath(); ctx.arc(knobX, knobY, 16, 0, Math.PI * 2); ctx.fill();

                const dashReady = player.dashCd <= 0;
                ctx.fillStyle = dashReady ? 'rgba(2, 132, 199, 0.88)' : 'rgba(30, 41, 59, 0.76)';
                ctx.strokeStyle = dashReady ? '#7dd3fc' : '#64748b';
                ctx.beginPath(); ctx.arc(DASH_BTN.x, DASH_BTN.y, DASH_BTN.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.font = '900 13px DynaPuff, sans-serif';
                ctx.fillText(dashReady ? '⚡ DASH' : `${player.dashCd.toFixed(1)}s`, DASH_BTN.x, DASH_BTN.y);
                ctx.restore();
            }
            ctx.restore();
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent || '#f43f5e');
        }

        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
            lastTs = ts;
            update(dt);
            if (!active) return;
            draw();
            raf = requestAnimationFrame(loop);
        }

        function renderIdle() {
            buildWorld(20261210);
            draw('🧩 STUFF!', `Giant color arena! Every minute a color dies — don't touch it! Chase 🤖 (+${ROBOT_COINS}💰), grab 🌀 white discs once (+${PORTAL_COINS}💰)!`, '#f43f5e');
        }

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('stuff');
            active = true; paused = false;
            score = 0; streak = 0; starsGot = 0; deaths = 0; playSecs = 0;
            buildWorld(Math.floor(Math.random() * 4294967296) >>> 0);
            forbiddenIdx = Math.floor(Math.random() * PALETTE.length);
            colorTimer = COLOR_CYCLE_SEC;
            warnedLast10 = false;
            lastForbiddenName = '';
            player = { x: SPAWN.x, y: SPAWN.y, vx: 0, vy: 0, r: 16, invuln: 1.0, dashCd: 0, dashTimer: 0 };
            stars = []; sparks = []; popups = [];
            robot = { x: SPAWN.x + 500, y: SPAWN.y, vx: 0, vy: 0, r: 20, active: false, respawn: 0, dropT: 0 };
            robotLure = null; robotCaught = 0; robotCoinsEarned = 0;
            trailCoins = []; trailCoinsGot = 0; trailCoinsEarned = 0;
            buildPortals();
            spawnRobot();
            mode3d = is3D();
            for (let i = 0; i < 14; i++) spawnStar();
            setPauseBtn('stuff', false);
            showBanner(`🚫 DON'T TOUCH ${forbidden().name}!`, 'Touch it and you respawn at the middle!', 2600);
            updateHud(`🧩 STUFF! 🚫 Don't touch ${forbidden().name}! Grab ⭐ stars, chase 🤖 the Money Robot (+${ROBOT_COINS}💰), touch 🌀 white discs once for +${PORTAL_COINS}💰 (no teleport!) — color changes in ${fmtClock(colorTimer)}!`);
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            setPauseBtn('stuff', paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                safeSfx('pause');
                draw('⏸️ STUFF PAUSED', 'Press Resume or Tap to keep dodging colors!');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (Math.hypot(pt.x - DASH_BTN.x, pt.y - DASH_BTN.y) <= DASH_BTN.r + 12) {
                triggerDash();
                return;
            }
            if (Math.hypot(pt.x - DPAD_CX, pt.y - DPAD_CY) <= DPAD_R + 22 && dpadPtr.id === null) {
                const dx = pt.x - DPAD_CX, dy = pt.y - DPAD_CY, d = Math.hypot(dx, dy);
                dpadPtr = { id: e.pointerId, dx: d > 8 ? dx / Math.max(d, 26) : 0, dy: d > 8 ? -dy / Math.max(d, 26) : 0 };
                try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
                return;
            }
            if (dragPtr.id === null) {
                dragPtr = { id: e.pointerId, sx: pt.x, sy: pt.y, dx: 0, dy: 0 };
                try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
            }
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            const pt = getCanvasPoint(canvas, e);
            if (dpadPtr.id === e.pointerId) {
                const dx = pt.x - DPAD_CX, dy = pt.y - DPAD_CY, d = Math.hypot(dx, dy);
                dpadPtr.dx = d > 6 ? Math.max(-1, Math.min(1, dx / 36)) : 0;
                dpadPtr.dy = d > 6 ? Math.max(-1, Math.min(1, dy / 36)) : 0;
            } else if (dragPtr.id === e.pointerId) {
                const dx = pt.x - dragPtr.sx, dy = pt.y - dragPtr.sy;
                dragPtr.dx = Math.max(-1, Math.min(1, dx / 48));
                dragPtr.dy = Math.max(-1, Math.min(1, dy / 48));
            }
        });
        const endPtr = (e) => {
            if (dpadPtr.id === e.pointerId) dpadPtr = { id: null, dx: 0, dy: 0 };
            if (dragPtr.id === e.pointerId) dragPtr = { id: null, sx: 0, sy: 0, dx: 0, dy: 0 };
        };
        canvas.addEventListener('pointerup', endPtr);
        canvas.addEventListener('pointercancel', endPtr);

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('stuff') || isTypingTarget(e)) return;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
            if (e.code === 'KeyP') { togglePause(); return; }
            if (!active && (e.code === 'Space' || e.code === 'Enter')) { start(); return; }
            if ((e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat) triggerDash();
            keys[e.code] = true;
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });

        global.__getStuffState = () => ({
            active, paused, score: Math.floor(score), best, streak, starsGot, deaths,
            forbiddenColor: forbidden().id, forbiddenName: forbidden().name,
            colorTimer: Math.round(colorTimer * 10) / 10, cycleSec: COLOR_CYCLE_SEC,
            mode3d: is3D(),
            robot: {
                x: Math.round(robot.x), y: Math.round(robot.y), active: robot.active,
                speed: ROBOT_SPEED, escapeSpeed: ROBOT_ESCAPE_SPEED,
                coins: ROBOT_COINS, lure: robotLure ? { x: Math.round(robotLure.x), y: Math.round(robotLure.y) } : null,
                lureIsForbidden: robotLure ? zoneColorAt(robotLure.x, robotLure.y) === forbidden().id : false
            },
            robotCaught, robotCoinsEarned, robotCoins: ROBOT_COINS,
            trailCoinsGot, trailCoinsEarned, trailCoinCount: trailCoins.length, trailCoinsValue: TRAIL_COINS,
            portals: portals.map(p => ({ x: Math.round(p.x), y: Math.round(p.y), pair: p.pair, used: !!p.used })),
            portalCount: portals.length, portalsUsed, portalCoinsEarned, portalCoins: PORTAL_COINS, lastPortalIdx,
            player: { x: Math.round(player.x), y: Math.round(player.y), invuln: Number(player.invuln.toFixed(2)) },
            spawn: { x: SPAWN.x, y: SPAWN.y },
            palette: PALETTE.map(c => c.id),
            zoneColorAt(x, y) { return zoneColorAt(x, y); },
            _testStep(dt) { update(dt); draw(); },
            _testTeleport(x, y) { player.x = x; player.y = y; player.invuln = 0; },
            _testTeleportRobot(x, y) { robot.x = x; robot.y = y; robot.vx = 0; robot.vy = 0; robot.active = true; robot.respawn = 0; },
            _testSet3D(on) {
                if (global.Cube3D && global.Cube3D.setEnabled) global.Cube3D.setEnabled('stuff', !!on);
                mode3d = is3D();
                return mode3d;
            },
            _testForceColorChange() { cycleForbiddenColor(false); },
            _testFindColor(colorId) {
                for (let gy = 0; gy < ROWS; gy++) {
                    for (let gx = 0; gx < COLS; gx++) {
                        if (PALETTE[zoneGrid[gy * COLS + gx]].id === colorId) {
                            const x = gx * CELL + CELL * 0.5, y = gy * CELL + CELL * 0.5;
                            if (zoneColorAt(x, y) === colorId) return { x, y };
                        }
                    }
                }
                return null;
            }
        });

        mode3d = is3D();
        if (global.Cube3D) global.Cube3D.mountToggle('stuff', () => { mode3d = is3D(); if (!active) renderIdle(); else draw(); });

        registerGame('stuff', {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); setPauseBtn('stuff', false); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initStuffGame);
        else initStuffGame();
    }
})(typeof window !== 'undefined' ? window : globalThis);
