// =============================================================================
// 🎯 COVER RUN (GAME #180) — SNIPER ALLEY TACTICAL COVER DASH (3D + 2D!)
// Dodge a Sniper NPC firing from the very back — ONE bullet at a time, no
// fan spreads! Hide behind 3D Cars & Walls that physically block every
// bullet, sprint during reloads, and cross the far Finish Line to WIN!
// Online 2P (invited friend via Host / Join): roles are RANDOM — one player
// is 🎯 SHOOTER (aims & fires the sniper), the other is 🏃 RUNNER (crosses
// the line). Host simulates authoritatively; inputs/state sync via CubeJoin.
// =============================================================================
(function (global) {
    'use strict';

    function initCoverRunGame() {
        const Extra = global.ExtraArcadeGames;
        const H_API = Extra && Extra.helpers;
        const canvas = document.getElementById('canvas-coverrun');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx || !H_API) return;

        const {
            safeAudio, safeSfx, safeCoins, safeConfetti,
            readBestScore, saveBestScore, setElText, isPanelActive,
            isTypingTarget, getCanvasPoint, drawOverlay, drawMiniCubie,
            registerGame, playAgain = () => false, againText = () => 'Tap or press START to play again!'
        } = H_API;

        const W = canvas.width;
        const H = canvas.height;
        const BEST_KEY = 'cube_coverrun_best';
        const DIFF_KEY = 'cube_coverrun_diff';
        const ROAD_HALF = 250; // Playable street width = 500 (-250 .. +250)

        const COVER_DIFFS = {
            easy:   { id: 'easy',   label: 'Easy',   icon: '🐢', finishBase: 680,  finishStep: 140, sniperSpd: 64,  reloadBase: 1.48, aimBase: 0.62, burstBase: 3, shotCd: 0.16,  bulletSpd: 880,  leadFactor: 0.45, spreadCount: 1, spreadRad: 0,     jitter: 4, coinMult: 1.0 },
            normal: { id: 'normal', label: 'Normal', icon: '🏃', finishBase: 1650, finishStep: 300, sniperSpd: 92,  reloadBase: 1.15, aimBase: 0.46, burstBase: 5, shotCd: 0.12,  bulletSpd: 1140, leadFactor: 0.76, spreadCount: 3, spreadRad: 0.062, jitter: 2, coinMult: 1.5 },
            hard:   { id: 'hard',   label: 'Hard',   icon: '🔥', finishBase: 3200, finishStep: 520, sniperSpd: 126, reloadBase: 0.84, aimBase: 0.34, burstBase: 7, shotCd: 0.095, bulletSpd: 1380, leadFactor: 0.94, spreadCount: 3, spreadRad: 0.052, jitter: 1, coinMult: 2.5 }
        };
        let difficulty = 'normal';
        try {
            const saved = localStorage.getItem(DIFF_KEY);
            if (saved && COVER_DIFFS[saved]) difficulty = saved;
        } catch (_) {}

        const CAR_STYLES = [
            { name: 'Red Sedan',   body: '#ef4444', roof: '#fca5a5', stripe: '#991b1b' },
            { name: 'Yellow Taxi', body: '#facc15', roof: '#fef08a', stripe: '#1e293b' },
            { name: 'Blue SUV',    body: '#3b82f6', roof: '#93c5fd', stripe: '#1d4ed8' },
            { name: 'Police Car',  body: '#f8fafc', roof: '#0f172a', stripe: '#2563eb' },
            { name: 'Mint Van',    body: '#10b981', roof: '#6ee7b7', stripe: '#065f46' }
        ];

        // Permanent always-visible on-canvas D-Pad & Dash button coordinates
        const DPAD_CX = 82, DPAD_CY = H - 82, DPAD_R = 54;
        const DASH_BTN = { x: W - 74, y: H - 64, r: 44 };
        const RELOAD_BTN = { x: W - 74, y: H - 158, r: 34 };
        const SHOOTER_MAG = 5; // human Shooter: one bullet per shot, reload after 5

        let active = false, paused = false, raf = null, lastTs = 0;
        let level = 1, score = 0, best = readBestScore(BEST_KEY);
        let finishZ = 1650, sniperZ = 1735;
        let levelWon = false, animT = 0, roundTime = 0, shotsBlocked = 0;
        let player = { x: 0, z: 26, vx: 0, vz: 0, r: 16, hp: 3, maxHp: 3, invuln: 0, dashCd: 0, dashTimer: 0 };
        let sniper = { x: 0, vx: 92, state: 'AIM', timer: 1.0, burstLeft: 0, burstFired: 0, shotCd: 0, aimX: 0, aimZ: 26, muzzleFlash: 0 };
        let covers = []; // { kind: 'car'|'wall', x, z, w, d, h, style, hitFlash, hitsBlocked }
        let bullets = []; // { x, z, vx, vz, life }
        let sparks = []; // { x, y3, z, vx, vy, vz, col, life, s }
        let popups = []; // { x, z, text, col, life }
        let inCoverNow = false;
        let laserHit = { x: 0, z: 26, blocked: false, cover: null };

        // Seeded level generation (same covers on Host & Guest online)
        let levelSeed = 0;
        let levelRng = null;
        function levelRandom() { return levelRng ? levelRng() : Math.random(); }
        function mulberry32(a) {
            return function () {
                a |= 0; a = (a + 0x6D2B79F5) | 0;
                let t = Math.imul(a ^ (a >>> 15), 1 | a);
                t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
                return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
            };
        }

        // Online 2P state (random Shooter / Runner roles, host-authoritative)
        let online = { active: false, role: 'none', mySlot: 0, shooterSlot: -1, peerName: '', matchId: '', code: '' };
        let remoteRunnerInput = { mx: 0, mz: 0, dashSeq: 0 };
        let remoteShooterInput = { aimX: 0, aimZ: 24, fireSeq: 0, moveX: 0, reloadSeq: 0 };
        let hostSeenDashSeq = 0, hostSeenFireSeq = 0, hostSeenReloadSeq = 0;
        let localDashSeq = 0, localFireSeq = 0, localReloadSeq = 0;
        let shooterAmmo = SHOOTER_MAG, shooterReloading = false, pendingShots = 0, shotsFiredTotal = 0;
        let lastShotBulletCount = 0, maxShotBulletCount = 0; // bot + human: one bullet per shot
        let shooterAim = { x: 0, z: 24 };
        let onlineGameOver = false, lastClearedLevel = 0;
        let guestLevelSeedSeen = 0, guestLevelSeen = 0, guestDifficultySeen = '', guestAwardedLevel = 0, guestEndShownLevel = 0, guestDeathShownLevel = 0;
        let roleSplashText = '', roleSplashSub = '', roleSplashUntil = 0;

        function amITheShooter() { return online.active && online.mySlot === online.shooterSlot; }
        // Big role banner at match start — shows for ~2s, then disappears
        function showRoleSplash() {
            if (!online.active || online.shooterSlot < 0) return;
            if (amITheShooter()) {
                roleSplashText = '🎯 YOU ARE THE SHOOTER!';
                roleSplashSub = 'Aim + click FIRE • 5 shots, then 🔄 RELOAD';
            } else {
                roleSplashText = '🏃 YOU ARE THE RUNNER!';
                roleSplashSub = `Cross the finish line! Dodge ${online.peerName || 'the Shooter'}!`;
            }
            roleSplashUntil = Date.now() + 2000;
        }
        function amITheRunner() { return !online.active || online.mySlot !== online.shooterSlot; }
        function roleNameForSlot(slot) {
            if (online.active && slot === online.shooterSlot) return '🎯 SHOOTER';
            if (online.active) return '🏃 RUNNER';
            return '🏃 RUNNER';
        }

        const keys = Object.create(null);
        let dpadPtr = { id: null, dx: 0, dz: 0 };
        let dragPtr = { id: null, sx: 0, sy: 0, dx: 0, dz: 0 };

        function updateHud() {
            const dCfg = COVER_DIFFS[difficulty] || COVER_DIFFS.normal;
            const distM = Math.max(0, Math.ceil((finishZ - player.z) / 16.5));
            setElText('coverrun-score', score);
            setElText('coverrun-level', `${dCfg.icon} ${dCfg.label.toUpperCase()} • LV ${level} • ${distM}m`);
            setElText('coverrun-hp', player.hp > 0 ? '❤️'.repeat(player.hp) : '💀');
            setElText('coverrun-best', best);
        }

        // Exact slab intersection between segment (x0,z0)->(x1,z1) and cover AABBs
        function raycastCovers(x0, z0, x1, z1) {
            const dx = x1 - x0, dz = z1 - z0;
            let bestT = 1.0, hitCover = null;
            for (const c of covers) {
                const minX = c.x - c.w * 0.5, maxX = c.x + c.w * 0.5;
                const minZ = c.z - c.d * 0.5, maxZ = c.z + c.d * 0.5;
                let tmin = 0, tmax = bestT;
                if (Math.abs(dx) < 1e-6) {
                    if (x0 < minX || x0 > maxX) continue;
                } else {
                    let tx1 = (minX - x0) / dx, tx2 = (maxX - x0) / dx;
                    if (tx1 > tx2) { const tmp = tx1; tx1 = tx2; tx2 = tmp; }
                    tmin = Math.max(tmin, tx1);
                    tmax = Math.min(tmax, tx2);
                    if (tmin > tmax) continue;
                }
                if (Math.abs(dz) < 1e-6) {
                    if (z0 < minZ || z0 > maxZ) continue;
                } else {
                    let tz1 = (minZ - z0) / dz, tz2 = (maxZ - z0) / dz;
                    if (tz1 > tz2) { const tmp = tz1; tz1 = tz2; tz2 = tmp; }
                    tmin = Math.max(tmin, tz1);
                    tmax = Math.min(tmax, tz2);
                    if (tmin > tmax) continue;
                }
                if (tmin >= 0 && tmin < bestT) {
                    bestT = tmin;
                    hitCover = c;
                }
            }
            return {
                blocked: Boolean(hitCover),
                t: bestT,
                x: x0 + dx * bestT,
                z: z0 + dz * bestT,
                cover: hitCover
            };
        }

        // Closest point parameter & distance from point (px,pz) to segment (x0,z0)->(x1,z1)
        function closestPointOnSegment(px, pz, x0, z0, x1, z1) {
            const dx = x1 - x0, dz = z1 - z0;
            const lenSq = dx * dx + dz * dz;
            const t = lenSq > 1e-8 ? Math.max(0, Math.min(1, ((px - x0) * dx + (pz - z0) * dz) / lenSq)) : 0;
            const cx = x0 + dx * t, cz = z0 + dz * t;
            return { t, dist: Math.hypot(px - cx, pz - cz) };
        }

        function spawnSparks(wx, wy, wz, col, count = 8) {
            for (let i = 0; i < count; i++) {
                const a = Math.random() * Math.PI * 2;
                const sp = 55 + Math.random() * 140;
                sparks.push({
                    x: wx, y3: wy, z: wz,
                    vx: Math.cos(a) * sp,
                    vy: 50 + Math.random() * 110,
                    vz: Math.sin(a) * sp,
                    col, life: 0.38, s: 3 + Math.random() * 4
                });
            }
        }

        function buildLevel(lv, seedOverride) {
            const dCfg = COVER_DIFFS[difficulty] || COVER_DIFFS.normal;
            level = lv;
            levelSeed = (seedOverride !== undefined && seedOverride !== null) ? (seedOverride >>> 0) : Math.floor(Math.random() * 4294967296) >>> 0;
            levelRng = mulberry32(levelSeed);
            levelWon = false;
            roundTime = 0;
            shotsBlocked = 0;
            finishZ = dCfg.finishBase + (lv - 1) * dCfg.finishStep;
            sniperZ = finishZ + 84;
            player = { x: 0, z: 24, vx: 0, vz: 0, r: 16, hp: 3, maxHp: 3, invuln: 0.6, dashCd: 0, dashTimer: 0 };
            sniper = {
                x: 0,
                vx: dCfg.sniperSpd + Math.min(70, (lv - 1) * 14),
                state: 'RELOAD', // Brief safe opening to reach the starter car/wall!
                timer: difficulty === 'easy' ? 1.25 : (difficulty === 'hard' ? 0.80 : 1.00),
                burstLeft: 0,
                burstFired: 0,
                shotCd: 0,
                aimX: 0,
                aimZ: 24,
                muzzleFlash: 0
            };
            bullets = [];
            sparks = [];
            popups = [];
            covers = [];
            shooterAmmo = SHOOTER_MAG;
            shooterReloading = false;
            pendingShots = 0;
            shotsFiredTotal = 0;
            lastShotBulletCount = 0;
            maxShotBulletCount = 0;
            hostSeenFireSeq = 0;
            hostSeenReloadSeq = 0;

            // Guaranteed starter cover right ahead so the player immediately sees Cars & Walls blocking bullets!
            covers.push({
                kind: 'car', x: -12, z: 130, w: 112, d: 52, h: 46,
                style: CAR_STYLES[0], hitFlash: 0, hitsBlocked: 0
            });

            // Sparse stepping-stone rows of Cars & Walls to the far Finish Line
            // (fewer places to hide = longer exposed sprints between cover).
            // Guaranteed open corridors so every level stays fair and winnable.
            let zCursor = 275;
            let rowIdx = 0;
            while (zCursor < finishZ - 115) {
                const twoItems = (rowIdx % 2 === 0);
                if (twoItems) {
                    const leftKind = (rowIdx % 4 === 0) ? 'wall' : 'car';
                    const rightKind = (rowIdx % 4 === 0) ? 'car' : 'wall';
                    const lx = -148 + (levelRandom() - 0.5) * 40;
                    const rx = 148 + (levelRandom() - 0.5) * 40;
                    covers.push(makeCover(leftKind, lx, zCursor + (levelRandom() - 0.5) * 26, rowIdx));
                    covers.push(makeCover(rightKind, rx, zCursor + (levelRandom() - 0.5) * 26, rowIdx + 1));
                } else {
                    const kind = (rowIdx % 3 === 0) ? 'wall' : 'car';
                    const cx = (levelRandom() - 0.5) * 140;
                    covers.push(makeCover(kind, cx, zCursor, rowIdx));
                }
                zCursor += 215 + levelRandom() * 40;
                rowIdx++;
            }
            // Final heroic cover barrier just before the far Finish Line!
            covers.push(makeCover('wall', (lv % 2 === 0 ? -72 : 72), finishZ - 95, rowIdx + 3));
            updateHud();
        }

        function makeCover(kind, x, z, seedIdx) {
            if (kind === 'car') {
                const style = CAR_STYLES[(seedIdx + Math.floor(levelRandom() * CAR_STYLES.length)) % CAR_STYLES.length];
                return { kind: 'car', x, z, w: 108, d: 52, h: 46, style, hitFlash: 0, hitsBlocked: 0 };
            }
            const isBrick = (seedIdx % 2 === 0);
            return {
                kind: 'wall', x, z, w: 118, d: 30, h: 56,
                style: isBrick
                    ? { name: 'Brick Wall', body: '#b91c1c', roof: '#94a3b8', stripe: '#facc15', brick: true }
                    : { name: 'Concrete Wall', body: '#64748b', roof: '#cbd5e1', stripe: '#f59e0b', brick: false },
                hitFlash: 0, hitsBlocked: 0
            };
        }

        function doDash() {
            if (!active || paused || levelWon || player.dashCd > 0) return;
            player.dashTimer = 0.22;
            player.dashCd = 1.35;
            safeSfx('jump');
            popups.push({ x: player.x, z: player.z, text: '⚡ DASH!', col: '#38bdf8', life: 0.55 });
        }

        function triggerDash() {
            if (!active || paused || levelWon) return;
            if (online.active && online.role === 'guest' && amITheRunner()) { localDashSeq++; return; }
            if (amITheShooter() || player.dashCd > 0) return;
            doDash();
        }

        function gatherRunnerAxes() {
            let mx = 0, mz = 0;
            if (keys.KeyW || keys.ArrowUp) mz += 1;
            if (keys.KeyS || keys.ArrowDown) mz -= 1;
            if (keys.KeyD || keys.ArrowRight) mx += 1;
            if (keys.KeyA || keys.ArrowLeft) mx -= 1;
            if (dpadPtr.id !== null) { mx += dpadPtr.dx; mz += dpadPtr.dz; }
            if (dragPtr.id !== null) { mx += dragPtr.dx; mz += dragPtr.dz; }
            return { mx, mz };
        }

        function localShooterInput() {
            let moveX = 0;
            if (keys.KeyD || keys.ArrowRight) moveX += 1;
            if (keys.KeyA || keys.ArrowLeft) moveX -= 1;
            if (dpadPtr.id !== null) moveX += dpadPtr.dx;
            return { aimX: shooterAim.x, aimZ: shooterAim.z, fireSeq: localFireSeq, moveX, reloadSeq: localReloadSeq };
        }

        let endedAt = 0;
        const nextLevel = (n) => { endedAt = Date.now(); againText('coverrun'); return `Tap or press START for ${n ? 'Level ' + n : 'a new round'}!`; };
        function startCoverRun(keepLevel = false) {
            if (online.active && online.role === 'guest') { playAgain('coverrun'); return; }
            if (online.active && !active && Date.now() - endedAt < 1200) return; // this tap still belongs to the old level
            safeAudio();
            onlineGameOver = false;
            lastClearedLevel = 0;
            guestLevelSeedSeen = 0; guestLevelSeen = 0; guestDifficultySeen = ''; guestAwardedLevel = 0; guestEndShownLevel = 0;
            hostSeenDashSeq = 0; hostSeenFireSeq = 0;
            if (raf) cancelAnimationFrame(raf);
            if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames('coverrun');
            if (Extra && typeof Extra.pauseAll === 'function') Extra.pauseAll('coverrun');
            active = true; paused = false;
            if (!keepLevel) { score = 0; level = 1; }
            buildLevel(level);
            const pBtn = document.getElementById('btn-coverrun-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            setElText('coverrun-status', `🎯 Level ${level}: Hide behind Cars & Walls when the Sniper aims, sprint during Reloads & cross the far Finish Line!`);
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseCoverRun() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-coverrun-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ COVER RUN PAUSED', 'Press P or Resume to keep dodging sniper fire!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function resolvePlayerCoverCollisions(nx, nz) {
            let rx = Math.max(-ROAD_HALF + player.r, Math.min(ROAD_HALF - player.r, nx));
            let rz = Math.max(12, Math.min(finishZ + 45, nz));
            for (const c of covers) {
                const hw = c.w * 0.5 + player.r;
                const hd = c.d * 0.5 + player.r;
                const dx = rx - c.x;
                const dz = rz - c.z;
                if (Math.abs(dx) < hw && Math.abs(dz) < hd) {
                    const ox = hw - Math.abs(dx);
                    const oz = hd - Math.abs(dz);
                    if (ox < oz) rx += dx < 0 ? -ox : ox;
                    else rz += dz < 0 ? -oz : oz;
                }
            }
            return { x: rx, z: rz };
        }

        function update(dt) {
            animT += dt;
            roundTime += dt;
            if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
            if (player.dashCd > 0) player.dashCd = Math.max(0, player.dashCd - dt);
            if (player.dashTimer > 0) player.dashTimer = Math.max(0, player.dashTimer - dt);
            if (sniper.muzzleFlash > 0) sniper.muzzleFlash = Math.max(0, sniper.muzzleFlash - dt);
            for (const c of covers) if (c.hitFlash > 0) c.hitFlash = Math.max(0, c.hitFlash - dt);

            // Online Guest never simulates — the Host is authoritative and
            // pushes state via applyHostState (CubeJoin sync ~95ms).
            if (online.active && online.role === 'guest') {
                for (let i = sparks.length - 1; i >= 0; i--) {
                    const s = sparks[i];
                    s.life -= dt;
                    s.x += s.vx * dt; s.y3 = Math.max(2, s.y3 + s.vy * dt); s.z += s.vz * dt;
                    s.vy -= 360 * dt;
                    if (s.life <= 0) sparks.splice(i, 1);
                }
                for (let i = popups.length - 1; i >= 0; i--) {
                    popups[i].life -= dt;
                    if (popups[i].life <= 0) popups.splice(i, 1);
                }
                laserHit = raycastCovers(sniper.x, sniperZ, online.active ? sniper.aimX : player.x, online.active ? sniper.aimZ : player.z);
                updateHud();
                return;
            }

            // Gather movement input (WASD / Arrows + always-visible D-pad + drag).
            // Online Host + guest runner: movement comes from the guest client.
            let axes = gatherRunnerAxes();
            if (online.active && online.role === 'host' && !amITheRunner()) {
                axes = {
                    mx: Math.max(-1, Math.min(1, Number(remoteRunnerInput.mx) || 0)),
                    mz: Math.max(-1, Math.min(1, Number(remoteRunnerInput.mz) || 0))
                };
                if (remoteRunnerInput.dashSeq !== hostSeenDashSeq) {
                    hostSeenDashSeq = remoteRunnerInput.dashSeq;
                    doDash();
                }
            }
            let mx = axes.mx, mz = axes.mz;
            const mLen = Math.hypot(mx, mz);
            const spd = player.dashTimer > 0 ? 410 : 210;
            if (mLen > 0.05) {
                mx = (mx / Math.max(1, mLen)) * spd;
                mz = (mz / Math.max(1, mLen)) * spd;
            } else {
                mx = 0; mz = 0;
            }

            const moved = resolvePlayerCoverCollisions(player.x + mx * dt, player.z + mz * dt);
            player.vx = (moved.x - player.x) / dt;
            player.vz = (moved.z - player.z) / dt;
            player.x = moved.x;
            player.z = moved.z;

            // Check live cover line-of-sight from the Sniper NPC in the very back!
            laserHit = raycastCovers(sniper.x, sniperZ, player.x, player.z);
            inCoverNow = laserHit.blocked;

            const dCfg = COVER_DIFFS[difficulty] || COVER_DIFFS.normal;
            const curBulletSpd = dCfg.bulletSpd + Math.min(340, (level - 1) * 55);
            let fireAimX = player.x, fireAimZ = player.z;
            if (online.active) {
                // Human Shooter (local host or remote guest) drives the sniper:
                // A/D or arrows reposition, mouse/touch sets the aim point.
                const sIn = amITheShooter() ? localShooterInput() : remoteShooterInput;
                const sMove = Math.max(-1, Math.min(1, Number(sIn.moveX) || 0));
                sniper.x += sMove * (dCfg.sniperSpd * 2.2) * dt;
                if (sniper.x > ROAD_HALF - 55) sniper.x = ROAD_HALF - 55;
                if (sniper.x < -ROAD_HALF + 55) sniper.x = -ROAD_HALF + 55;
                sniper.aimX = Math.max(-ROAD_HALF + 16, Math.min(ROAD_HALF - 16, Number(sIn.aimX) || 0));
                sniper.aimZ = Math.max(12, Math.min(finishZ, Number(sIn.aimZ) || 24));
                fireAimX = sniper.aimX;
                fireAimZ = sniper.aimZ;
            } else {
                // Sniper NPC patrols slightly at the back barricade & cycles AIM -> FIRE -> RELOAD!
                sniper.x += sniper.vx * dt;
                if (sniper.x > ROAD_HALF - 55) { sniper.x = ROAD_HALF - 55; sniper.vx = -Math.abs(sniper.vx); }
                if (sniper.x < -ROAD_HALF + 55) { sniper.x = -ROAD_HALF + 55; sniper.vx = Math.abs(sniper.vx); }

                // Fast NPC aim tracking (leads moving players!)
                const approxDist = Math.hypot(player.x - sniper.x, player.z - sniperZ);
                const tLead = Math.min(1.5, approxDist / Math.max(300, curBulletSpd));
                const targetLeadX = Math.max(-ROAD_HALF + 16, Math.min(ROAD_HALF - 16, player.x + player.vx * tLead * dCfg.leadFactor));
                const targetLeadZ = Math.max(12, Math.min(finishZ, player.z + player.vz * tLead * dCfg.leadFactor * 0.55));
                sniper.aimX += (targetLeadX - sniper.aimX) * Math.min(1, dt * 12.5);
                sniper.aimZ += (targetLeadZ - sniper.aimZ) * Math.min(1, dt * 12.5);
                fireAimX = targetLeadX;
                fireAimZ = targetLeadZ;
            }

            sniper.timer -= dt;
            if (sniper.state === 'RELOAD') {
                if (online.active) {
                    // Consume clicks during a MANUAL reload so they cannot
                    // buffer-fire afterwards (intro RELOAD keeps them queued)
                    if (shooterReloading) {
                        const sInR = amITheShooter() ? localShooterInput() : remoteShooterInput;
                        hostSeenFireSeq = Number(sInR.fireSeq) || 0;
                        hostSeenReloadSeq = Number(sInR.reloadSeq) || 0;
                    }
                    if (sniper.timer <= 0) {
                        if (shooterReloading) { shooterAmmo = SHOOTER_MAG; shooterReloading = false; }
                        sniper.state = 'AIM';
                        sniper.timer = Math.max(0.24, dCfg.aimBase - (level - 1) * 0.035);
                        safeSfx('warning');
                    }
                } else if (sniper.timer <= 0) {
                    sniper.state = 'AIM';
                    sniper.timer = Math.max(0.24, dCfg.aimBase - (level - 1) * 0.035);
                    safeSfx('warning');
                }
            } else if (sniper.state === 'AIM') {
                if (online.active) {
                    // Human Shooter: ONE bullet per shot, SHOOTER_MAG per magazine.
                    // Rapid clicks queue as pending shots (fired at shotCd pace);
                    // at 0 ammo the Shooter must press RELOAD (button or R key).
                    const sIn = amITheShooter() ? localShooterInput() : remoteShooterInput;
                    const fs = Number(sIn.fireSeq) || 0;
                    if (fs !== hostSeenFireSeq) {
                        pendingShots += Math.max(0, fs - hostSeenFireSeq);
                        hostSeenFireSeq = fs;
                    }
                    const rs = Number(sIn.reloadSeq) || 0;
                    if (rs !== hostSeenReloadSeq) {
                        hostSeenReloadSeq = rs;
                        if (shooterAmmo < SHOOTER_MAG && !shooterReloading) {
                            shooterReloading = true;
                            pendingShots = 0;
                            sniper.state = 'RELOAD';
                            sniper.timer = Math.max(0.7, dCfg.reloadBase - (level - 1) * 0.06);
                        }
                    }
                    if (sniper.state === 'AIM' && pendingShots > 0 && shooterAmmo > 0 && !shooterReloading) {
                        sniper.state = 'FIRE';
                        sniper.burstLeft = Math.min(9, pendingShots);
                        sniper.burstFired = 0;
                        sniper.shotCd = 0;
                    }
                } else if (sniper.timer <= 0) {
                    sniper.state = 'FIRE';
                    sniper.burstLeft = Math.min(9, dCfg.burstBase + Math.floor((level - 1) / 2));
                    sniper.burstFired = 0;
                    sniper.shotCd = 0;
                }
            } else if (sniper.state === 'FIRE') {
                sniper.shotCd -= dt;
                if (sniper.shotCd <= 0 && sniper.burstLeft > 0) {
                    if (online.active) {
                        if (shooterAmmo <= 0) {
                            // Magazine empty mid-queue: stop firing until manual reload
                            sniper.burstLeft = 0;
                            pendingShots = 0;
                        } else {
                            shooterAmmo--;
                            pendingShots = Math.max(0, pendingShots - 1);
                        }
                    }
                    if (sniper.burstLeft > 0 && (!online.active || shooterAmmo >= 0)) {
                    sniper.burstLeft--;
                    sniper.burstFired++;
                    shotsFiredTotal++;
                    sniper.shotCd = Math.max(0.08, dCfg.shotCd - (level - 1) * 0.008);
                    sniper.muzzleFlash = 0.11;
                    // Predictive lead-aimed high-velocity sniper shot (hard to dodge outside cover!)
                    const jitter = (Math.random() - 0.5) * 2 * (dCfg.jitter || 2);
                    const bdx = fireAimX - sniper.x + jitter;
                    const bdz = fireAimZ - sniperZ;
                    const baseAngle = Math.atan2(bdz, bdx);
                    // One bullet at a time — bot and human Shooter alike (no fan spread)
                    const offsets = [0];
                    lastShotBulletCount = offsets.length;
                    if (offsets.length > maxShotBulletCount) maxShotBulletCount = offsets.length;
                    for (const off of offsets) {
                        const ang = baseAngle + off;
                        bullets.push({
                            x: sniper.x,
                            z: sniperZ - 14,
                            vx: Math.cos(ang) * curBulletSpd,
                            vz: Math.sin(ang) * curBulletSpd,
                            life: 5.5
                        });
                    }
                    safeSfx('laser');
                    }
                }
                if (sniper.burstLeft <= 0 && sniper.shotCd <= -0.06) {
                    if (online.active) {
                        // Human Shooter returns to AIM; refilling is manual (RELOAD button / R)
                        sniper.state = 'AIM';
                        sniper.timer = 0.24;
                    } else {
                        sniper.state = 'RELOAD';
                        sniper.timer = Math.max(0.62, dCfg.reloadBase - (level - 1) * 0.06);
                    }
                }
            }

            // Swept bullet physics: Cars & Walls PHYSICALLY BLOCK 100% of bullets & fast rounds never tunnel through the player!
            for (let i = bullets.length - 1; i >= 0; i--) {
                const b = bullets[i];
                b.life -= dt;
                if (b.life <= 0 || b.z < -60 || Math.abs(b.x) > ROAD_HALF + 80) {
                    bullets.splice(i, 1);
                    continue;
                }
                const prevX = b.x, prevZ = b.z;
                const nextX = b.x + b.vx * dt, nextZ = b.z + b.vz * dt;
                const hitCov = raycastCovers(prevX, prevZ, nextX, nextZ);
                const segHit = closestPointOnSegment(player.x, player.z, prevX, prevZ, nextX, nextZ);
                const hitRadius = player.r + 9;
                const playerHitBeforeCover = (player.invuln <= 0 && segHit.dist < hitRadius && (!hitCov.blocked || segHit.t < hitCov.t));

                if (hitCov.blocked && !playerHitBeforeCover) {
                    const cov = hitCov.cover;
                    cov.hitFlash = 0.22;
                    cov.hitsBlocked++;
                    shotsBlocked++;
                    score += 5;
                    spawnSparks(hitCov.x, cov.h * 0.62, hitCov.z, cov.kind === 'car' ? '#fde047' : '#cbd5e1', 9);
                    if (Math.random() < 0.45) {
                        popups.push({ x: hitCov.x, z: hitCov.z, text: cov.kind === 'car' ? '🚗 BLOCKED!' : '🧱 BLOCKED!', col: '#7dd3fc', life: 0.55 });
                    }
                    safeSfx('hit');
                    bullets.splice(i, 1);
                    continue;
                }
                b.x = nextX;
                b.z = nextZ;

                // Player hit check (swept segment so fast bullets never skip past!)
                if (playerHitBeforeCover) {
                    bullets.splice(i, 1);
                    player.hp--;
                    player.invuln = 0.85;
                    const pushed = resolvePlayerCoverCollisions(player.x, player.z - 28);
                    player.x = pushed.x; player.z = pushed.z;
                    spawnSparks(player.x, 26, player.z, '#ef4444', 12);
                    popups.push({ x: player.x, z: player.z, text: '💥 HIT! -1 ❤️', col: '#f87171', life: 0.85 });
                    safeSfx('explosion');
                    updateHud();
                    if (player.hp <= 0) {
                        active = false;
                        onlineGameOver = true;
                        if (raf) cancelAnimationFrame(raf);
                        if (amITheRunner()) {
                            best = saveBestScore(BEST_KEY, score, 'coverrun-best');
                            const c = Math.floor(score / 40);
                            if (c > 0) safeCoins(c, 'Cover Run Effort!', 'coverrun', false);
                        }
                        safeSfx('crash');
                        draw(online.active && amITheShooter() ? '🎯 YOU SNIPED THE RUNNER — YOU WIN!' : '💀 SNIPER GOT YOU!', `Level ${level} • Blocked ${shotsBlocked} shots • Score: ${score} • ${nextLevel(0)}`, '#f87171');
                        return;
                    }
                }
            }

            // Update sparks & popups
            for (let i = sparks.length - 1; i >= 0; i--) {
                const s = sparks[i];
                s.life -= dt;
                s.x += s.vx * dt; s.y3 = Math.max(2, s.y3 + s.vy * dt); s.z += s.vz * dt;
                s.vy -= 360 * dt;
                if (s.life <= 0) sparks.splice(i, 1);
            }
            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].life -= dt;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }

            // Progress score
            const progScore = Math.floor((player.z / finishZ) * 120) + (level - 1) * 200;
            if (progScore > score) score = progScore;

            // CROSSED THE FAR-AWAY FINISH LINE -> RUNNER WINS!!
            if (player.z >= finishZ) {
                levelWon = true;
                active = false;
                if (raf) cancelAnimationFrame(raf);
                const noHitBonus = player.hp === player.maxHp ? 5 : 0;
                const dMult = (COVER_DIFFS[difficulty] || COVER_DIFFS.normal).coinMult;
                const rewardCoins = Math.round((15 + noHitBonus) * dMult);
                const clearPts = Math.round((200 + shotsBlocked * 5 + noHitBonus * 10) * dMult);
                score += clearPts;
                const clearedLv = level;
                lastClearedLevel = clearedLv;
                let g = 0;
                if (amITheRunner()) {
                    best = saveBestScore(BEST_KEY, score, 'coverrun-best');
                    g = safeCoins(rewardCoins, `Cover Run (${difficulty.toUpperCase()}) Level ${level} Win!`, 'coverrun', false);
                }
                safeSfx('fanfare');
                safeConfetti(32);
                level++;
                setElText('coverrun-status', `🏆 ${difficulty.toUpperCase()} LEVEL ${clearedLv} WIN! Crossed the Finish Line (${shotsBlocked} shots blocked) +${g || rewardCoins}💰! Press START for Level ${level}!`);
                updateHud();
                draw(online.active && amITheShooter() ? '🏁 RUNNER CROSSED THE LINE — YOU LOSE!' : '🏆 YOU CROSSED THE LINE — YOU WIN!', `${difficulty.toUpperCase()} Level ${clearedLv} Clear (${roundTime.toFixed(1)}s • ${shotsBlocked} blocked) +${g || rewardCoins}💰 • ${nextLevel(level)}`, '#4ade80');
                return;
            }

            if (amITheRunner() && score > best) best = saveBestScore(BEST_KEY, score, 'coverrun-best');
            updateHud();
        }

        // Inverse of both render views: shooter mouse/touch point -> world aim
        function screenToWorldAim(pt) {
            const C3 = global.Cube3D;
            const use3D = Boolean(C3 && C3.isEnabled('coverrun'));
            let ax = 0, az = player.z;
            if (use3D) {
                const focal = 440, horizonY = 148, camH = 124, camX = player.x * 0.65, centerX = W * 0.5;
                const s = Math.max(0.05, (pt.y - horizonY) / camH);
                const wz = focal / s;
                ax = camX + (pt.x - centerX) / s;
                az = player.z + (wz - 160) / 0.95;
            } else {
                const camZ = Math.max(0, Math.min(sniperZ - H + 110, player.z - 120));
                ax = pt.x - W * 0.5;
                az = camZ + (H - 70 - pt.y) / 0.65;
            }
            return {
                x: Math.max(-ROAD_HALF + 16, Math.min(ROAD_HALF - 16, ax)),
                z: Math.max(12, Math.min(finishZ, az))
            };
        }

        const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: 0, x: 0, y: -160, z: 124, dist: 160, F: 440, cy: 148 }) : null;
        const clamp3 = (v, a, b) => Math.round(Math.max(a, Math.min(b, v)));
        // Evening over the city, far away
        function skyline() {
            S.sky('#16275c', '#ffb067', 150); const r = S.dice(4), g = S.ctx.createRadialGradient(560, 138, 6, 560, 138, 120); if (g && g.addColorStop) { g.addColorStop(0, '#fff3c4'); g.addColorStop(0.18, '#ffd98a'); g.addColorStop(0.24, 'rgba(255,190,110,0.5)'); g.addColorStop(1, 'rgba(255,170,100,0)'); } S.ctx.fillStyle = g; S.ctx.fillRect(0, 0, W, 150);
            for (const [n, h, c] of [[30, 44, '#7d5a80'], [22, 74, '#46406e']]) for (let i = 0; i < n; i++) { const w = W / n, a = h * (0.5 + r() * 0.6), x = i * w; S.ctx.fillStyle = c; S.ctx.fillRect(x, 150 - a, w * 0.94, a); if (h > 60) { S.ctx.fillStyle = 'rgba(255,224,140,0.85)'; for (let k = 0; k < 9; k++) if (r() < 0.5) S.ctx.fillRect(x + 4 + (k % 3) * w * 0.28, 156 - a + Math.floor(k / 3) * 13, w * 0.14, 6); } }
        }
        function street(toZ) {
            const RH = ROAD_HALF, near = 90, far = -2300, first = Math.floor((player.z - 260) / 230);
            S.face(S.flat(-4000, far, 4000, near, -1), '#6d7a55'); S.face(S.flat(-RH - 150, far, RH + 150, near, 0), '#8c919d'); S.face(S.flat(-RH, far, RH, near, 0.2), '#3a3f4b'); S.many([S.flat(-RH - 9, far, -RH, near, 0.4), S.flat(RH, far, RH + 9, near, 0.4)], '#d7dbe3');
            const slab = [], dash = [], patch = []; for (let k = Math.floor((player.z - 240) / 60); k < (player.z + 1500) / 60; k++) { const y = -toZ(k * 60); slab.push(S.flat(-RH - 150, y - 1.4, -RH - 9, y + 1.4, 0.5), S.flat(RH + 9, y - 1.4, RH + 150, y + 1.4, 0.5)); if (k % 2) for (const x of [-84, 84]) dash.push(S.flat(x - 3, y - 42, x + 3, y, 0.5)); if (k % 3 === 0) patch.push(S.flat(((k * 73) % 260) - 130, y - 16, ((k * 73) % 260) - 96, y, 0.3)); } S.many(slab, 'rgba(40,46,60,0.4)'); S.many(patch, 'rgba(12,14,20,0.28)'); S.many(dash, '#f5cf45');
            for (let k = first + 9; k >= first; k--) for (const s of [-1, 1]) {
                const z = k * 230, y = -toZ(z + 115), i = Math.abs(k * 7 + (s > 0 ? 3 : 0)), x = s * (RH + 262), h = 105 + (i * 41) % 95, c = ['#b5533c', '#c9a27a', '#6f8fae', '#a8a29a', '#87604a'][i % 5];
                S.add(x, y - 60, 60, () => { S.box(x, y, 0, 108, 100, h, c, (f, br, p) => { if (f > 3) return; const on = [], off = []; for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) ((a * 5 + b * 3 + i) % 4 < 2 ? on : off).push(S.patch(p, 0.07 + a * 0.19, 0.22 + b * 0.155, 0.19 + a * 0.19, 0.32 + b * 0.155)); S.many(on, S.lit('#ffd98a', br)); S.many(off, '#31425f'); S.face(S.patch(p, 0.05, 0.02, 0.95, 0.15), S.lit('#27303f', br)); S.face(S.patch(p, 0.03, 0.15, 0.97, 0.18), S.lit(['#dc2626', '#16a34a', '#2563eb', '#f59e0b'][i % 4], br)); }); S.box(x, y, h * 2, 112, 104, 4, S.lit('#d6d3cd', 1)); });
                const lx = s * (RH + 26); S.add(lx, y, 60, () => { S.pipe(lx, y, 0, 3, 2.2, 128, '#4b5563', 8); S.box(lx - s * 16, y, 128, 18, 2.4, 2, '#4b5563'); S.ball(lx - s * 32, y, 125, 6, '#ffeeb0'); }); const tx = s * (RH + 92); S.add(tx, y + 70, 40, () => { S.box(tx, y + 70, 0, 17, 17, 6, '#7c5a43'); S.sprite('tree', tx, y + 70, 10, 100, { shadow: 0 }); });
            }
        }
        function cover(c, y) {
            const hit = c.hitFlash > 0, col = hit ? '#fff3a8' : c.style.body; S.shadow(c.x, y, 0.4, c.w * 0.56, 0.42);
            if (c.kind === 'car') { const f = S.frame(c.x, y, 0, c.x * 7 % 2 > 0 ? 0 : Math.PI), l = c.w / 2, d = c.d / 2, glass = (n, br, p) => { if (n < 4) { S.face(S.patch(p, 0.06, 0.1, 0.46, 0.88), S.lit('#9fd8f5', br)); S.face(S.patch(p, 0.54, 0.1, 0.94, 0.88), S.lit('#9fd8f5', br)); } }; for (const u of [-0.62, 0.62]) for (const s of [-1, 1]) f.wheel(u * l, s * (d - 2), 9, 9.5, 3, '#cbd5e1', 0); f.put(0, 0, 17, l, d, 9, col, (n, br, p) => { if (n === 2 || n === 3) { S.many([S.patch(p, 0.33, 0.06, 0.338, 0.94), S.patch(p, 0.60, 0.06, 0.608, 0.94)], 'rgba(0,0,0,0.4)'); S.face(S.patch(p, 0, 0.04, 1, 0.16), S.lit('#3a3f4b', br)); S.many([S.patch(p, 0.50, 0.62, 0.56, 0.7), S.patch(p, 0.24, 0.62, 0.30, 0.7)], '#e2e8f0'); } if (n < 2) { S.face(S.patch(p, 0.06, 0.45, 0.24, 0.8), n ? '#ff4040' : '#fff6cf'); S.face(S.patch(p, 0.76, 0.45, 0.94, 0.8), n ? '#ff4040' : '#fff6cf'); } }).put(-5, 0, 35, l * 0.54, d * 0.86, 9.5, col, glass).put(-5, 0, 45, l * 0.50, d * 0.82, 1, S.lit(c.style.roof || '#ffffff', 1)); f.draw(); return; }
            S.box(c.x, y, 0, c.w / 2, c.d / 2, c.h / 2, col, (n, br, p) => { if (n > 3) return; if (c.style.brick) { const l = []; for (let b = 0; b < 6; b++) { l.push(S.patch(p, 0, b / 6, 1, b / 6 + 0.02)); for (let a = 0; a < 6; a++) l.push(S.patch(p, (a + (b % 2) * 0.5) / 6, b / 6, (a + (b % 2) * 0.5) / 6 + 0.008, (b + 1) / 6)); } S.many(l, 'rgba(255,226,206,0.5)'); } else { S.many([0, 1, 2, 3, 4, 5, 6].map((k) => { const a = k / 7, q = (u, v) => S.patch(p, u, v, u, v)[0]; return [q(a, 0.68), q(a + 0.07, 0.68), q(a + 0.14, 0.92), q(a + 0.07, 0.92)]; }), S.lit(c.style.stripe, br)); S.many([S.patch(p, 0.33, 0, 0.337, 0.64), S.patch(p, 0.66, 0, 0.667, 0.64)], 'rgba(0,0,0,0.35)'); } }); S.box(c.x, y, c.h, c.w / 2 + 3, c.d / 2 + 3, 2.5, c.style.roof);
        }
        function draw(overlayTitle = '', overlaySub = '', accent = '#fde047') {
            const C3 = global.Cube3D;
            const use3D = Boolean(C3 && C3.isEnabled('coverrun'));

            if (use3D && S) {
                // The street seen over the runner's shoulder. The numbers of the camera are the same as in screenToWorldAim.
                const toZ = (wz) => (wz - player.z) * 0.95 + 160, RH = ROAD_HALF; S.cam.x = player.x * 0.65; S.begin(); S.still('skyline', skyline); street(toZ);
                const fy = -toZ(finishZ); if (fy < 60) { const a = [], b = []; for (let i = 0; i < 16; i++) for (let k = 0; k < 2; k++) ((i + k) % 2 ? a : b).push(S.flat(-RH + i * RH / 8, fy - 13 * (k + 1), -RH + (i + 1) * RH / 8, fy - 13 * k, 0.8)); S.many(a, '#111827'); S.many(b, '#f8fafc');
                    S.add(0, fy, 60, () => { for (const s of [-1, 1]) S.box(s * (RH - 6), fy, 0, 7, 7, 62, '#facc15'); S.box(0, fy, 124, RH, 6, 13, '#16a34a', (f, br, p) => { if (f === 2) S.many([S.patch(p, 0, 0, 1, 0.1), S.patch(p, 0, 0.9, 1, 1)], '#fde047'); }); const q = S.spot(0, fy + 7, 137); if (q && q.s > 0.16) S.words('🏁 CROSS LINE TO WIN! 🏁', 0, fy + 8, 137, clamp3(26 * q.s, 9, 30), '#ffffff'); }); }
                const by = -toZ(sniperZ), sx = sniper.x; S.add(sx, by, 30, () => { S.box(sx, by - 6, 0, 60, 20, 17, '#57606f', (f, br, p) => { if (f === 2) S.many([S.patch(p, 0, 0.8, 1, 1)], '#f59e0b'); }); for (let i = 0; i < 7; i++) S.ball(sx - 54 + i * 18, by + 14, 38, 10, '#c2a878', 0.6); });
                const aimAng = Math.atan2(160 - (-by), player.x - sx); S.person({ x: sx, y: by - 4, z: 34, floor: 34, face: Math.PI / 2, size: 0.95, shirt: '#991b1b', pants: '#1f2937', hat: 'helmet', hatCol: '#7f1d1d', stance: true }, sniper);
                const gun = S.frame(sx + 13, by + 10, 62, Math.PI / 2 - 0.02, 0.03); S.add(sx + 13, by + 16, 62, () => { gun.put(0, 0, 0, 20, 2.4, 3, '#1f2937').put(-10, 0, -6, 3, 2, 5, '#5b3a20').put(2, 0, 6, 7, 1.8, 1.8, '#111827').put(25, 0, 1, 8, 1.2, 1.2, '#4b5563'); gun.draw(); if (sniper.muzzleFlash > 0) { const p = gun.at(36, 0, 1); S.ball(...p, 15, '#fb923c'); S.ball(...p, 8, '#fff7c2'); } }); void aimAng;
                const q = S.spot(sx, by, 116); if (q && q.s > 0.14) S.words(sniper.state === 'RELOAD' ? '🔄 RELOADING!' : sniper.state === 'AIM' ? '🎯 AIMING!' : '💥 FIRING!', sx, by, 116, clamp3(22 * q.s, 10, 22), sniper.state === 'RELOAD' ? '#4ade80' : '#fca5a5');
                for (const c of covers) { const y = -toZ(c.z); if (y > 40 || y < -1950) continue; S.add(c.x, y, 20, () => cover(c, y)); }
                for (const b of bullets) { const y = -toZ(b.z); if (y > -20 || y < -1950) continue; S.add(b.x, y, 26, () => { const a = S.spot(b.x, y, 26), t = S.spot(b.x - b.vx * 0.05, -toZ(b.z - b.vz * 0.05), 26); if (a && t) { ctx.strokeStyle = 'rgba(253,186,116,0.8)'; ctx.lineWidth = Math.max(2, 5 * a.s); ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(a.x, a.y); ctx.stroke(); } S.ball(b.x, y, 26, 5, '#facc15'); }); }
                if (player.invuln <= 0 || Math.floor(player.invuln * 14) % 2 === 0) { const sp = Math.hypot(player.vx, player.vz); S.person({ x: player.x, y: -160, z: 0, me: true, size: 0.86, shirt: '#f97316', pants: '#1e3a8a', face: sp > 20 ? Math.atan2(-player.vz, player.vx) : -Math.PI / 2, run: sp > 20 ? Math.min(6, sp / 40) : 0 }, canvas); if (inCoverNow) S.band(player.x, -160, 0.7, 20, 25, 'rgba(74,222,128,0.85)', 1, 28); }
                S.end();
                if (sniper.state === 'AIM' || sniper.state === 'FIRE') {
                    const clip = raycastCovers(sx, sniperZ, online.active ? sniper.aimX : player.x, online.active ? sniper.aimZ : player.z), g = S.spot(...gun.at(33, 0, 1)), l = S.spot(clip.x, -Math.max(26, toZ(clip.z)), 27); if (g && l) { ctx.save(); ctx.strokeStyle = sniper.state === 'FIRE' ? 'rgba(255,60,60,0.9)' : 'rgba(255,60,60,0.6)'; ctx.lineWidth = sniper.state === 'FIRE' ? 3 : 2; ctx.setLineDash(sniper.state === 'AIM' ? [8, 6] : []); ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo(l.x, l.y); ctx.stroke(); ctx.fillStyle = '#ff2040'; ctx.beginPath(); ctx.arc(l.x, l.y, Math.max(3, 6 * l.s), 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
                }
                for (const s of sparks) { const p = S.spot(s.x, -toZ(s.z), s.y3); if (!p) continue; const r = Math.max(2, s.s * p.s); ctx.fillStyle = s.col; ctx.fillRect(p.x - r / 2, p.y - r / 2, r, r); }
                { const p = S.spot(player.x, -160, 0); if (p) { ctx.fillStyle = inCoverNow ? '#16a34a' : '#dc2626'; ctx.beginPath(); ctx.roundRect(p.x - 42, Math.min(H - 26, p.y + 12), 84, 18, 9); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.font = '900 10px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(inCoverNow ? '🛡️ IN COVER' : '⚠️ EXPOSED!', p.x, Math.min(H - 26, p.y + 12) + 12.5); } }
                ctx.font = '900 15px Outfit, sans-serif'; ctx.textAlign = 'center'; for (const pp of popups) { const p = S.spot(pp.x, -Math.max(40, toZ(pp.z)), 62); if (!p) continue; const y = Math.max(76, Math.min(H - 20, p.y)); ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4; ctx.strokeText(pp.text, p.x, y); ctx.fillStyle = pp.col; ctx.fillText(pp.text, p.x, y); }
            } else {
                // =============================================================
                // 🖼️ 2D MODE: CRISP TOP-DOWN TACTICAL COVER STREET!
                // =============================================================
                ctx.fillStyle = '#334155';
                ctx.fillRect(0, 0, W, H);
                const roadX = W * 0.5 - ROAD_HALF;
                ctx.fillStyle = '#1e293b';
                ctx.fillRect(roadX, 0, ROAD_HALF * 2, H);
                ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3;
                ctx.strokeRect(roadX, 0, ROAD_HALF * 2, H);

                const camZ = Math.max(0, Math.min(sniperZ - H + 110, player.z - 120));
                const zToY = (wz) => H - 70 - (wz - camZ) * 0.65;

                // Finish Line
                const fy = zToY(finishZ);
                if (fy > -20 && fy < H + 20) {
                    for (let sx = roadX; sx < roadX + ROAD_HALF * 2; sx += 24) {
                        ctx.fillStyle = (Math.floor((sx - roadX) / 24) % 2 === 0) ? '#ef4444' : '#ffffff';
                        ctx.fillRect(sx, fy - 8, 24, 16);
                    }
                    ctx.fillStyle = '#4ade80'; ctx.font = '900 14px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                    ctx.fillText('🏁 CROSS THIS LINE TO WIN! 🏁', W * 0.5, fy - 14);
                }

                // Sniper NPC at the top (far back)
                const sy = Math.max(58, zToY(sniperZ));
                const snX = W * 0.5 + sniper.x;
                ctx.fillStyle = '#475569'; ctx.fillRect(snX - 42, sy - 10, 84, 18);
                ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(snX, sy - 8, 14, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fef08a'; ctx.font = '900 11px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(sniper.state === 'RELOAD' ? '🔄 RELOAD' : '🎯 SNIPER', snX, sy - 26);

                // Laser sight clipped by Cars & Walls
                if (sniper.state === 'AIM' || sniper.state === 'FIRE') {
                    const aimClip = raycastCovers(sniper.x, sniperZ, online.active ? sniper.aimX : player.x, online.active ? sniper.aimZ : player.z);
                    ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.moveTo(snX, sy); ctx.lineTo(W * 0.5 + aimClip.x, zToY(aimClip.z)); ctx.stroke();
                }

                // Cars & Walls
                for (const c of covers) {
                    const cy = zToY(c.z);
                    if (cy < -60 || cy > H + 60) continue;
                    const cx = W * 0.5 + c.x;
                    ctx.fillStyle = c.hitFlash > 0 ? '#fde047' : c.style.body;
                    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.roundRect(cx - c.w * 0.5, cy - c.d * 0.35, c.w, c.d * 0.7, c.kind === 'car' ? 8 : 3); ctx.fill(); ctx.stroke();
                    if (c.kind === 'car') {
                        ctx.fillStyle = '#38bdf8';
                        ctx.fillRect(cx - c.w * 0.28, cy - c.d * 0.22, c.w * 0.56, c.d * 0.44);
                    }
                }

                // Bullets
                for (const b of bullets) {
                    ctx.fillStyle = '#facc15';
                    ctx.beginPath(); ctx.arc(W * 0.5 + b.x, zToY(b.z), 5, 0, Math.PI * 2); ctx.fill();
                }

                // Player
                drawMiniCubie(ctx, W * 0.5 + player.x, zToY(player.z), 28, { stroke: inCoverNow ? '#22c55e' : '#ef4444' });
            }

            // Shooter crosshair at the aim point (online only)
            if (online.active && amITheShooter()) {
                let cxp = 0, cyp = 0;
                if (use3D) {
                    const wz = Math.max(12, (shooterAim.z - player.z) * 0.95 + 160);
                    const s = 440 / wz;
                    cxp = W * 0.5 + (shooterAim.x - player.x * 0.65) * s;
                    cyp = 148 + 124 * s;
                } else {
                    const camZ = Math.max(0, Math.min(sniperZ - H + 110, player.z - 120));
                    cxp = W * 0.5 + shooterAim.x;
                    cyp = H - 70 - (shooterAim.z - camZ) * 0.65;
                }
                ctx.save();
                ctx.strokeStyle = '#ff0040'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(cxp, cyp, 13, 0, Math.PI * 2); ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(cxp - 20, cyp); ctx.lineTo(cxp - 7, cyp);
                ctx.moveTo(cxp + 7, cyp); ctx.lineTo(cxp + 20, cyp);
                ctx.moveTo(cxp, cyp - 20); ctx.lineTo(cxp, cyp - 7);
                ctx.moveTo(cxp, cyp + 7); ctx.lineTo(cxp, cyp + 20);
                ctx.stroke();
                ctx.restore();
            }

            // Top Tactical HUD Strip
            ctx.save();
            ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
            ctx.fillRect(0, 0, W, 52);
            let stCol = sniper.state === 'RELOAD' ? '#22c55e' : (sniper.state === 'AIM' ? '#f59e0b' : '#ef4444');
            let stTxt = sniper.state === 'RELOAD' ? '🟢 SNIPER RELOADING — RUN!' : (sniper.state === 'AIM' ? '🟡 SNIPER AIMING — TAKE COVER!' : '🔴 SNIPER FIRING! STAY BEHIND CARS/WALLS!');
            if (online.active && amITheShooter()) {
                if (shooterReloading) { stCol = '#38bdf8'; stTxt = '🔄 RELOADING…'; }
                else if (shooterAmmo <= 0) { stCol = '#f59e0b'; stTxt = '🔫 EMPTY! Press 🔄 RELOAD (or R key)!'; }
                else { stCol = '#ef4444'; stTxt = `🎯 SHOOTER • 🔫 ${shooterAmmo}/${SHOOTER_MAG} — click = 1 bullet!`; }
            } else if (online.active && amITheRunner()) {
                stCol = '#22c55e';
                stTxt = `🏃 RUNNER — cross the line! 🎯 Shooter: ${online.peerName || 'friend'}`;
            }
            ctx.fillStyle = stCol;
            ctx.beginPath(); ctx.roundRect(12, 8, 330, 34, 10); ctx.fill();
            ctx.fillStyle = '#0f172a'; ctx.font = '900 13px DynaPuff, Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(stTxt, 177, 30);

            const metersLeft = Math.max(0, Math.ceil((finishZ - player.z) / 16.5));
            ctx.fillStyle = '#38bdf8'; ctx.font = '900 14px Outfit, sans-serif'; ctx.textAlign = 'left';
            ctx.fillText(`🏁 ${metersLeft}m to Line`, 356, 22);
            ctx.fillStyle = '#cbd5e1'; ctx.font = '800 11px Outfit, sans-serif';
            ctx.fillText(`🛡️ ${shotsBlocked} shots blocked`, 356, 39);

            // Progress bar to far Finish Line
            const barX = 492, barW = W - barX - 16;
            ctx.fillStyle = '#1e293b';
            ctx.beginPath(); ctx.roundRect(barX, 18, barW, 14, 7); ctx.fill();
            const frac = Math.max(0, Math.min(1, player.z / finishZ));
            ctx.fillStyle = '#22c55e';
            ctx.beginPath(); ctx.roundRect(barX, 18, Math.max(10, barW * frac), 14, 7); ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.beginPath(); ctx.arc(barX + frac * barW, 25, 6, 0, Math.PI * 2); ctx.fill();
            ctx.restore();

            // Role splash banner (~2s at match start, then fades away)
            if (online.active && roleSplashText && Date.now() < roleSplashUntil) {
                const remainMs = roleSplashUntil - Date.now();
                const splashAlpha = Math.max(0, Math.min(1, remainMs / 500));
                const bw = 540, bh = 66, bx2 = W * 0.5 - bw * 0.5, by2 = 62;
                ctx.save();
                ctx.globalAlpha = splashAlpha;
                ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
                ctx.strokeStyle = amITheShooter() ? '#ef4444' : '#22c55e';
                ctx.lineWidth = 3;
                ctx.beginPath(); ctx.roundRect(bx2, by2, bw, bh, 14); ctx.fill(); ctx.stroke();
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillStyle = '#ffffff';
                ctx.font = '900 25px DynaPuff, sans-serif';
                ctx.fillText(roleSplashText, W * 0.5, by2 + 24);
                ctx.fillStyle = '#bae6fd';
                ctx.font = '800 13px Outfit, sans-serif';
                ctx.fillText(roleSplashSub, W * 0.5, by2 + 50);
                ctx.restore();
            }

            // Always-Visible Bottom-Left 4-Way Movement Pad + Bottom-Right Dash Button!
            ctx.save();
            ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.78)';
            ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(DPAD_CX, DPAD_CY, DPAD_R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#e2e8f0'; ctx.font = '900 14px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('▲', DPAD_CX, DPAD_CY - 34);
            ctx.fillText('▼', DPAD_CX, DPAD_CY + 34);
            ctx.fillText('◀', DPAD_CX - 34, DPAD_CY);
            ctx.fillText('▶', DPAD_CX + 34, DPAD_CY);
            const knobX = DPAD_CX + dpadPtr.dx * 22;
            const knobY = DPAD_CY - dpadPtr.dz * 22;
            ctx.fillStyle = dpadPtr.id !== null ? '#38bdf8' : 'rgba(56, 189, 248, 0.72)';
            ctx.beginPath(); ctx.arc(knobX, knobY, 16, 0, Math.PI * 2); ctx.fill();

            // Dash button
            const dashReady = player.dashCd <= 0;
            ctx.fillStyle = dashReady ? 'rgba(2, 132, 199, 0.88)' : 'rgba(30, 41, 59, 0.76)';
            ctx.strokeStyle = dashReady ? '#7dd3fc' : '#64748b';
            ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(DASH_BTN.x, DASH_BTN.y, DASH_BTN.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.font = '900 13px DynaPuff, sans-serif';
            ctx.fillText(amITheShooter() ? '🎯 FIRE' : (dashReady ? '⚡ DASH' : `${player.dashCd.toFixed(1)}s`), DASH_BTN.x, DASH_BTN.y);
            ctx.restore();

            // Shooter RELOAD button (manual reload after every 5 shots)
            if (online.active && amITheShooter()) {
                const needsReload = shooterAmmo <= 0 && !shooterReloading;
                ctx.save();
                ctx.fillStyle = shooterReloading ? 'rgba(56, 189, 248, 0.85)' : (needsReload ? 'rgba(245, 158, 11, 0.95)' : 'rgba(30, 41, 59, 0.85)');
                ctx.strokeStyle = needsReload ? '#fbbf24' : '#94a3b8';
                ctx.lineWidth = needsReload ? 3.5 : 2.5;
                ctx.beginPath(); ctx.arc(RELOAD_BTN.x, RELOAD_BTN.y, RELOAD_BTN.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.font = '900 15px DynaPuff, sans-serif';
                ctx.fillText(shooterReloading ? '⏳' : '🔄', RELOAD_BTN.x, RELOAD_BTN.y - 9);
                ctx.font = '900 11px DynaPuff, sans-serif';
                ctx.fillText(shooterReloading ? 'RELOADING' : `RELOAD ${shooterAmmo}/${SHOOTER_MAG}`, RELOAD_BTN.x, RELOAD_BTN.y + 10);
                ctx.restore();
            }

            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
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
            buildLevel(1);
            draw('🎯 SNIPER COVER RUN!', 'Hide behind Cars & Walls to block the Sniper NPC in the back — cross the far Finish Line to WIN!', '#38bdf8');
        }

        // Pointer & Touch Controls (always-visible bottom-left D-pad + bottom-right Dash + drag steer)
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startCoverRun(levelWon); return; }
            if (paused) { togglePauseCoverRun(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (amITheShooter()) {
                if (Math.hypot(pt.x - RELOAD_BTN.x, pt.y - RELOAD_BTN.y) <= RELOAD_BTN.r + 10) {
                    localReloadSeq++;
                    safeSfx('warning');
                    return;
                }
                shooterAim = screenToWorldAim(pt);
                localFireSeq++;
                return;
            }
            if (Math.hypot(pt.x - DASH_BTN.x, pt.y - DASH_BTN.y) <= DASH_BTN.r + 12) {
                triggerDash();
                return;
            }
            if (Math.hypot(pt.x - DPAD_CX, pt.y - DPAD_CY) <= DPAD_R + 22 && dpadPtr.id === null) {
                const dx = pt.x - DPAD_CX, dy = pt.y - DPAD_CY, d = Math.hypot(dx, dy);
                dpadPtr = { id: e.pointerId, dx: d > 8 ? dx / Math.max(d, 26) : 0, dz: d > 8 ? -dy / Math.max(d, 26) : 0 };
                try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
                return;
            }
            if (dragPtr.id === null) {
                dragPtr = { id: e.pointerId, sx: pt.x, sy: pt.y, dx: 0, dz: 0.65 };
                try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
            }
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            const pt = getCanvasPoint(canvas, e);
            if (amITheShooter()) { shooterAim = screenToWorldAim(pt); return; }
            if (dpadPtr.id === e.pointerId) {
                const dx = pt.x - DPAD_CX, dy = pt.y - DPAD_CY, d = Math.hypot(dx, dy);
                dpadPtr.dx = d > 6 ? Math.max(-1, Math.min(1, dx / 36)) : 0;
                dpadPtr.dz = d > 6 ? Math.max(-1, Math.min(1, -dy / 36)) : 0;
            } else if (dragPtr.id === e.pointerId) {
                const dx = pt.x - dragPtr.sx, dy = pt.y - dragPtr.sy;
                dragPtr.dx = Math.max(-1, Math.min(1, dx / 48));
                dragPtr.dz = Math.max(-1, Math.min(1, -dy / 48));
            }
        });
        const endPtr = (e) => {
            if (dpadPtr.id === e.pointerId) dpadPtr = { id: null, dx: 0, dz: 0 };
            if (dragPtr.id === e.pointerId) dragPtr = { id: null, sx: 0, sy: 0, dx: 0, dz: 0 };
        };
        canvas.addEventListener('pointerup', endPtr);
        canvas.addEventListener('pointercancel', endPtr);

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('coverrun') || isTypingTarget(e)) return;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
            if (e.code === 'KeyP') { togglePauseCoverRun(); return; }
            if (!active && (e.code === 'Space' || e.code === 'Enter')) { startCoverRun(levelWon); return; }
            if (e.code === 'Space' && !e.repeat && amITheShooter()) { localFireSeq++; keys[e.code] = true; return; }
            if (e.code === 'KeyR' && !e.repeat && amITheShooter()) { localReloadSeq++; keys[e.code] = true; return; }
            if ((e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat) triggerDash();
            keys[e.code] = true;
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });

        function setCoverRunDifficulty(d) {
            if (!COVER_DIFFS[d]) return;
            if (online.active) {
                setElText('coverrun-status', '🔒 Difficulty is locked during an online match — the Host picked it!');
                return;
            }
            difficulty = d;
            try { localStorage.setItem(DIFF_KEY, difficulty); } catch (_) {}
            ['easy', 'normal', 'hard'].forEach(k => {
                const inp = document.getElementById('coverrun-diff-' + k);
                if (inp) inp.checked = (k === difficulty);
            });
            const dCfg = COVER_DIFFS[difficulty];
            const distDesc = difficulty === 'easy' ? 'Very Close Finish Line (~41m)!' : (difficulty === 'hard' ? 'Very Far Finish Line (~194m • 2.5X 💰)!' : 'Normal Distance Finish Line (~100m • 1.5X 💰)!');
            setElText('coverrun-status', `${dCfg.icon} ${dCfg.label} Mode: ${distDesc} Hide behind Cars & Walls and cross the line to WIN!`);
            if (active) startCoverRun(false);
            else renderIdle();
        }
        ['easy', 'normal', 'hard'].forEach(k => {
            const inp = document.getElementById('coverrun-diff-' + k);
            if (inp) inp.checked = (k === difficulty);
        });

        // ---------------------------------------------------------------------
        // Online 2P via CubeJoin: RANDOM Shooter vs Runner roles (host deals)
        // ---------------------------------------------------------------------
        function packHostStateCover() {
            return {
                seed: levelSeed, builtLevel: level, difficulty,
                shooterSlot: online.shooterSlot,
                finishZ, score, shotsBlocked,
                levelWon: Boolean(levelWon), clearedLevel: lastClearedLevel,
                gameOver: Boolean(onlineGameOver),
                runner: {
                    x: Math.round(player.x), z: Math.round(player.z),
                    vx: Math.round(player.vx), vz: Math.round(player.vz),
                    hp: player.hp, invuln: Number(player.invuln.toFixed(2)),
                    dashCd: Number(player.dashCd.toFixed(2)), dashTimer: Number(player.dashTimer.toFixed(2))
                },
                sniper: {
                    x: Math.round(sniper.x), vx: Math.round(sniper.vx), state: sniper.state,
                    timer: Number(sniper.timer.toFixed(2)), burstLeft: sniper.burstLeft,
                    aimX: Math.round(sniper.aimX), aimZ: Math.round(sniper.aimZ),
                    muzzleFlash: Number(sniper.muzzleFlash.toFixed(2))
                },
                ammo: shooterAmmo, reloading: Boolean(shooterReloading),
                bullets: bullets.map(b => ({
                    x: Math.round(b.x), z: Math.round(b.z),
                    vx: Math.round(b.vx), vz: Math.round(b.vz),
                    life: Number(b.life.toFixed(2))
                })),
                inCoverNow
            };
        }

        function applyHostStateCover(st) {
            if (!st || online.role !== 'guest' || !online.active) return;
            const prevShooterSlot = online.shooterSlot;
            if (typeof st.shooterSlot === 'number') online.shooterSlot = st.shooterSlot;
            const roleJustDealt = online.shooterSlot >= 0 && online.shooterSlot !== prevShooterSlot;
            if (st.difficulty && COVER_DIFFS[st.difficulty] && st.difficulty !== guestDifficultySeen) {
                difficulty = st.difficulty;
                ['easy', 'normal', 'hard'].forEach(k => {
                    const inp = document.getElementById('coverrun-diff-' + k);
                    if (inp) inp.checked = (k === difficulty);
                });
                guestDifficultySeen = st.difficulty;
            }
            if (st.seed !== guestLevelSeedSeen || st.builtLevel !== guestLevelSeen) {
                buildLevel(st.builtLevel || 1, st.seed);
                guestLevelSeedSeen = st.seed;
                guestLevelSeen = st.builtLevel;
                guestEndShownLevel = 0;
                guestDeathShownLevel = 0;
                if (!st.levelWon && !st.gameOver && !active) {
                    active = true; paused = false;
                    lastTs = performance.now();
                    if (raf) cancelAnimationFrame(raf);
                    raf = requestAnimationFrame(loop);
                }
            }
            if (typeof st.finishZ === 'number') finishZ = st.finishZ;
            if (st.runner) {
                player.x = Number(st.runner.x) || 0;
                player.z = Number(st.runner.z) || 24;
                player.vx = Number(st.runner.vx) || 0;
                player.vz = Number(st.runner.vz) || 0;
                if (typeof st.runner.hp === 'number') player.hp = st.runner.hp;
                player.invuln = Number(st.runner.invuln) || 0;
                player.dashCd = Number(st.runner.dashCd) || 0;
                player.dashTimer = Number(st.runner.dashTimer) || 0;
            }
            if (st.sniper) {
                sniper.x = Number(st.sniper.x) || 0;
                sniper.vx = Number(st.sniper.vx) || 0;
                if (typeof st.sniper.state === 'string') sniper.state = st.sniper.state;
                sniper.timer = Number(st.sniper.timer) || 0;
                sniper.burstLeft = Number(st.sniper.burstLeft) || 0;
                sniper.aimX = Number(st.sniper.aimX) || 0;
                sniper.aimZ = Number(st.sniper.aimZ) || 24;
                sniper.muzzleFlash = Number(st.sniper.muzzleFlash) || 0;
                shooterAim = { x: sniper.aimX, z: sniper.aimZ };
            }
            bullets = Array.isArray(st.bullets) ? st.bullets.map(b => ({
                x: Number(b.x) || 0, z: Number(b.z) || 0,
                vx: Number(b.vx) || 0, vz: Number(b.vz) || 0,
                life: Number(b.life) || 1
            })) : [];
            if (typeof st.ammo === 'number') shooterAmmo = Math.max(0, Math.min(SHOOTER_MAG, st.ammo));
            shooterReloading = Boolean(st.reloading);
            if (typeof st.score === 'number') score = st.score;
            if (typeof st.shotsBlocked === 'number') shotsBlocked = st.shotsBlocked;
            inCoverNow = Boolean(st.inCoverNow);
            laserHit = raycastCovers(sniper.x, sniperZ, player.x, player.z);
            if (roleJustDealt) {
                showRoleSplash();
                const shooterIsMe = amITheShooter();
                setElText('coverrun-status', shooterIsMe
                    ? `🎲 RANDOM ROLES: YOU are 🎯 SHOOTER! Aim + click FIRE (1 bullet each, 5 per mag) — press 🔄 RELOAD when empty! Stop ${online.peerName} crossing!`
                    : `🎲 RANDOM ROLES: ${online.peerName} is 🎯 SHOOTER — you are 🏃 RUNNER! Cross the far line!`);
            }
            updateHud();
            if (st.levelWon && st.clearedLevel && guestEndShownLevel !== st.clearedLevel) {
                guestEndShownLevel = st.clearedLevel;
                guestAwardedLevel = st.clearedLevel;
                active = false;
                if (raf) cancelAnimationFrame(raf);
                raf = null;
                if (amITheRunner()) {
                    const dMult = (COVER_DIFFS[difficulty] || COVER_DIFFS.normal).coinMult;
                    const noHitBonus = player.hp >= player.maxHp ? 5 : 0;
                    const rewardCoins = Math.round((15 + noHitBonus) * dMult);
                    if (score > best) best = saveBestScore(BEST_KEY, score, 'coverrun-best');
                    safeCoins(rewardCoins, `Cover Run (${difficulty.toUpperCase()}) Level ${st.clearedLevel} Win!`, 'coverrun', false);
                    safeSfx('fanfare');
                    safeConfetti(32);
                    draw('🏆 YOU CROSSED THE LINE — YOU WIN!', `${difficulty.toUpperCase()} Level ${st.clearedLevel} Clear • ${shotsBlocked} blocked • ${nextLevel(st.clearedLevel + 1)}`, '#4ade80');
                } else {
                    safeSfx('crash');
                    draw('🏁 RUNNER CROSSED THE LINE — YOU LOSE!', `${online.peerName} crossed Level ${st.clearedLevel} • ${shotsBlocked} shots blocked • ${nextLevel(st.clearedLevel + 1)}`, '#f87171');
                }
                return;
            }
            if (st.gameOver && guestDeathShownLevel !== guestLevelSeen) {
                guestDeathShownLevel = guestLevelSeen;
                active = false;
                if (raf) cancelAnimationFrame(raf);
                raf = null;
                if (amITheRunner()) {
                    const c = Math.floor(score / 40);
                    if (c > 0) safeCoins(c, 'Cover Run Effort!', 'coverrun', false);
                    if (score > best) best = saveBestScore(BEST_KEY, score, 'coverrun-best');
                    safeSfx('crash');
                    draw('💀 SNIPER GOT YOU!', `Level ${guestLevelSeen} • Blocked ${shotsBlocked} shots • Score: ${score} • ${nextLevel(0)}`, '#f87171');
                } else {
                    safeSfx('fanfare');
                    draw('🎯 YOU SNIPED THE RUNNER — YOU WIN!', `Level ${guestLevelSeen} • Blocked ${shotsBlocked} shots • ${nextLevel(0)}`, '#f87171');
                }
            }
        }

        function packGuestInputCover() {
            const axes = gatherRunnerAxes();
            const sIn = localShooterInput();
            return {
                mx: axes.mx, mz: axes.mz, dashSeq: localDashSeq,
                aimX: sIn.aimX, aimZ: sIn.aimZ, fireSeq: sIn.fireSeq, moveX: sIn.moveX, reloadSeq: sIn.reloadSeq
            };
        }

        function applyGuestInputCover(inp) {
            if (!inp || online.role !== 'host' || !online.active) return;
            remoteRunnerInput = {
                mx: Number(inp.mx) || 0, mz: Number(inp.mz) || 0,
                dashSeq: Number(inp.dashSeq) || 0
            };
            remoteShooterInput = {
                aimX: Number(inp.aimX) || 0, aimZ: Number(inp.aimZ) || 24,
                fireSeq: Number(inp.fireSeq) || 0, moveX: Number(inp.moveX) || 0,
                reloadSeq: Number(inp.reloadSeq) || 0
            };
        }

        function startOnlineCoverRun(ctxInfo) {
            online = {
                active: true,
                role: (ctxInfo && ctxInfo.role) || 'guest',
                mySlot: (ctxInfo && typeof ctxInfo.mySlot === 'number') ? ctxInfo.mySlot : 0,
                shooterSlot: -1,
                peerName: (ctxInfo && ctxInfo.peerName) || 'Player 2',
                matchId: (ctxInfo && ctxInfo.matchId) || '',
                code: (ctxInfo && ctxInfo.code) || ''
            };
            remoteRunnerInput = { mx: 0, mz: 0, dashSeq: 0 };
            remoteShooterInput = { aimX: 0, aimZ: 24, fireSeq: 0, moveX: 0, reloadSeq: 0 };
            hostSeenDashSeq = 0; hostSeenFireSeq = 0; hostSeenReloadSeq = 0;
            localDashSeq = 0; localFireSeq = 0; localReloadSeq = 0;
            shooterAmmo = SHOOTER_MAG; shooterReloading = false; pendingShots = 0;
            shooterAim = { x: 0, z: 24 };
            onlineGameOver = false; lastClearedLevel = 0;
            guestLevelSeedSeen = 0; guestLevelSeen = 0; guestDifficultySeen = ''; guestAwardedLevel = 0; guestEndShownLevel = 0; guestDeathShownLevel = 0;
            score = 0; level = 1; levelWon = false; roundTime = 0;
            if (raf) cancelAnimationFrame(raf);
            active = true; paused = false;
            if (online.role === 'host') {
                // RANDOM roles: the Host flips a coin — either player may shoot!
                online.shooterSlot = Math.random() < 0.5 ? 0 : 1;
                buildLevel(1);
                const myLabel = (ctxInfo && ctxInfo.myName) || 'Host';
                const shooterName = online.shooterSlot === 0 ? myLabel : online.peerName;
                const runnerName = online.shooterSlot === 0 ? online.peerName : myLabel;
                setElText('coverrun-status', `🎲 RANDOM ROLES: ${shooterName} is 🎯 SHOOTER — ${runnerName} is 🏃 RUNNER! Runner crosses the far line!`);
                showRoleSplash();
                safeSfx('fanfare');
            } else {
                buildLevel(1);
                setElText('coverrun-status', '⏳ Waiting for Host to deal random roles… 🎲');
            }
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function stopOnlineCoverRun() {
            roleSplashText = '';
            roleSplashSub = '';
            roleSplashUntil = 0;
            online.active = false;
            online.role = 'none';
            online.shooterSlot = -1;
            online.mySlot = 0;
            active = false;
            paused = false;
            if (raf) cancelAnimationFrame(raf);
            raf = null;
        }

        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P('coverrun', {
                title: '🎯 Cover Run',
                desc: '🎲 Random roles! 🎯 Shooter snipes from the back (mouse aim + click FIRE) • 🏃 Runner dodges behind Cars & Walls and crosses the far line!',
                allowSolo: true,
                allowLocal2P: false,
                onSolo() {
                    online.active = false;
                    online.role = 'none';
                    online.shooterSlot = -1;
                    startCoverRun(false);
                },
                onStartMatch(ctxInfo) { startOnlineCoverRun(ctxInfo); },
                onStopMatch(info) { stopOnlineCoverRun(); if (info && info.why) renderIdle(); },
                packHostState() { return packHostStateCover(); },
                applyHostState(st) { applyHostStateCover(st); },
                packGuestInput() { return packGuestInputCover(); },
                applyGuestInput(inp) { applyGuestInputCover(inp); }
            });
        }

        global.setCoverRunDifficulty = setCoverRunDifficulty;
        global.startCoverRunGame = () => startCoverRun(false);
        global.togglePauseCoverRun = togglePauseCoverRun;
        if (global.Cube3D) global.Cube3D.mountToggle('coverrun', () => { if (!active) renderIdle(); else draw(); });

        global.__getCoverRunState = () => {
            const dCfg = COVER_DIFFS[difficulty] || COVER_DIFFS.normal;
            return {
                active, difficulty, level, levelWon, score, best,
                finishZ, sniperZ, shotsBlocked, inCoverNow,
                bulletSpeed: dCfg.bulletSpd + Math.min(340, (level - 1) * 55),
                leadFactor: dCfg.leadFactor,
                spreadCount: dCfg.spreadCount,
                carCount: covers.filter(c => c.kind === 'car').length,
                wallCount: covers.filter(c => c.kind === 'wall').length,
                covers: covers.slice(0, 6).map(c => ({ kind: c.kind, x: c.x, z: c.z, w: c.w, d: c.d })),
                bulletCount: bullets.length,
                bullets: bullets.slice(0, 8).map(b => ({ x: Math.round(b.x), z: Math.round(b.z), vx: Math.round(b.vx), vz: Math.round(b.vz) })),
                sniper: { x: Math.round(sniper.x), state: sniper.state, timer: Number(sniper.timer.toFixed(2)), burstLeft: sniper.burstLeft },
                player: { x: Math.round(player.x), z: Math.round(player.z), vx: Math.round(player.vx), hp: player.hp, invuln: Number(player.invuln.toFixed(2)) },
                onlineRole: online.role, mySlot: online.mySlot, shooterSlot: online.shooterSlot,
                isShooter: amITheShooter(), isRunner: amITheRunner(),
                levelSeed, gameOver: Boolean(onlineGameOver), clearedLevel: lastClearedLevel,
                ammo: shooterAmmo, reloading: Boolean(shooterReloading), shotsFiredTotal, magSize: SHOOTER_MAG,
                lastShotBulletCount, maxShotBulletCount,
                roleSplashText, roleSplashActive: Boolean(roleSplashText && Date.now() < roleSplashUntil),
                _testSetAim(x, z) { shooterAim = { x, z }; },
                _testFire() { localFireSeq++; },
                _testReload() { localReloadSeq++; },
                _testTeleport(x, z) { player.x = x; player.z = z; player.invuln = 0; },
                _testSetKeys(map) { Object.keys(keys).forEach(k => { keys[k] = false; }); Object.assign(keys, map || {}); },
                _testForceSniperFire(burst) { sniper.state = 'FIRE'; sniper.burstLeft = burst || dCfg.burstBase; sniper.burstFired = 0; sniper.shotCd = 0; },
                _testStep(dt) { update(dt); draw(); }
            };
        };

        registerGame('coverrun', {
            start: () => startCoverRun(levelWon),
            togglePause: togglePauseCoverRun,
            stop() {
                if (online.active && global.CubeJoin && typeof global.CubeJoin.leaveRoom === 'function') {
                    try { global.CubeJoin.leaveRoom(false); } catch (_) {}
                }
                active = false; paused = false; if (raf) cancelAnimationFrame(raf);
            },
            isActive: () => active,
            isPaused: () => paused,
            renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initCoverRunGame);
        else initCoverRunGame();
    }
})(typeof window !== 'undefined' ? window : globalThis);
