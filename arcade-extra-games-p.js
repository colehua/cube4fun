// =============================================================================
// 🧩 STUFF (GAME #189) — GIANT COLOR-SWITCH SURVIVAL ARENA!
// One GIANT patchwork place (2400x1600) full of colored zones. Every 5 minutes
// a different color becomes forbidden: touch that color and you DIE and
// respawn at the safe middle pad. Grab stars, survive the full 5 minutes for
// a bonus, and never step on the wrong color!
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
        const COLOR_CYCLE_SEC = 300; // a different forbidden color every 5 minutes!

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
            updateHud(`🚫 New forbidden color: ${forbidden().name}! Don't touch ${forbidden().name} for 5 minutes!`);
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
            updateHud(`💀 ${touchedName} got you! Respawned at the middle. Avoid ${touchedName} for ${fmtClock(colorTimer)}!`);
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

            // 5-minute forbidden-color rotation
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

            // Touching the forbidden color = die & respawn
            if (player.invuln <= 0 && zoneColorAt(player.x, player.y) === forbidden().id) {
                die();
                return;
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

        function draw(overlayTitle, overlaySub, accent) {
            ctx.save();
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#0b1120');
            bg.addColorStop(1, '#111827');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);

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

            // Stars
            ctx.font = '22px sans-serif';
            for (const st of stars) {
                const bob = Math.sin(animT * 3 + st.phase) * 4;
                ctx.fillText('⭐', st.x - camX, st.y - camY + bob);
            }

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
            ctx.fillText(`⭐ ${starsGot}   💀 ${deaths}`, W - 80, 30);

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
            draw('🧩 STUFF!', "Giant color arena! Every 5 minutes a color dies — don't touch it or you respawn!", '#f43f5e');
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
            for (let i = 0; i < 14; i++) spawnStar();
            setPauseBtn('stuff', false);
            showBanner(`🚫 DON'T TOUCH ${forbidden().name}!`, 'Touch it and you respawn at the middle!', 2600);
            updateHud(`🧩 STUFF! 🚫 Don't touch ${forbidden().name}! Grab ⭐ stars — the color changes in ${fmtClock(colorTimer)}!`);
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
            player: { x: Math.round(player.x), y: Math.round(player.y), invuln: Number(player.invuln.toFixed(2)) },
            spawn: { x: SPAWN.x, y: SPAWN.y },
            palette: PALETTE.map(c => c.id),
            zoneColorAt(x, y) { return zoneColorAt(x, y); },
            _testStep(dt) { update(dt); draw(); },
            _testTeleport(x, y) { player.x = x; player.y = y; player.invuln = 0; },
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
