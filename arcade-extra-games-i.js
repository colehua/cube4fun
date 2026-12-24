// =========================================================================
// 🎮 AGENT COLE'S CUBE ARCADE — EXTRA GAMES PACK I (PARTY, COOKING, TYCOON, SPACE & VIRAL HITS!)
// 1. burger    — 🍔 Burger Chef Stack        7. snakeio   — ⚡ Tron Lightcycles
// 2. sushi     — 🍣 Conveyor Sushi Rush      8. piano     — 🎹 Neon Piano Tiles
// 3. lemonade  — 🍋 Tycoon Stand Empire      9. rope      — ✂️ Cut the Candy Rope
// 4. farm      — 🚜 Speed Harvest Farm      10. stackjump — 🏔️ Helix Spiral Drop
// 5. claw      — 🧸 Neon Claw Machine       11. draw      — ✏️ Draw-a-Bridge
// 6. gravity   — 🌌 Gravity Flip Run        12. bossrush  — 👑 Mega Cube Boss Rush
// =========================================================================
(function (global) {
    'use strict';

    const Extra = global.ExtraArcadeGames;
    if (!Extra || !Extra.helpers) return;
    const {
        safeSfx, safeAudio, safeCoins, safeConfetti,
        saveBestScore, readBestScore, setElText,
        isPanelActive, isTypingTarget, getCanvasPoint,
        drawOverlay, drawMiniCubie, registerGame
    } = Extra.helpers;

    function pauseOthers(myId) {
        try {
            if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames(myId);
        } catch (_) {}
        try {
            if (typeof Extra.pauseAll === 'function') Extra.pauseAll(myId);
        } catch (_) {}
    }

    function playTone(freq, dur = 0.12, type = 'triangle', gain = 0.14, slideTo = null) {
        try {
            const ac = typeof global.getAudioContext === 'function' ? global.getAudioContext() : null;
            if (!ac) return;
            const now = ac.currentTime;
            const osc = ac.createOscillator();
            const g = ac.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(Math.max(40, freq), now);
            if (slideTo && slideTo > 20) {
                osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
            }
            g.gain.setValueAtTime(Math.max(0.001, gain), now);
            g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
            osc.connect(g);
            g.connect(ac.destination);
            osc.start(now);
            osc.stop(now + dur + 0.01);
        } catch (_) {}
    }

    function playChord(freqs, dur = 0.28, type = 'triangle', gain = 0.09) {
        for (let i = 0; i < freqs.length; i++) {
            playTone(freqs[i], dur, type, gain / Math.max(1, freqs.length * 0.65));
        }
    }

    function rRect(ctx, x, y, w, h, r) {
        const rad = Math.max(0, Math.min(r || 0, Math.abs(w) / 2, Math.abs(h) / 2));
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(x, y, w, h, rad);
        } else {
            ctx.moveTo(x + rad, y);
            ctx.arcTo(x + w, y, x + w, y + h, rad);
            ctx.arcTo(x + w, y + h, x, y + h, rad);
            ctx.arcTo(x, y + h, x, y, rad);
            ctx.arcTo(x, y, x + w, y, rad);
            ctx.closePath();
        }
    }

    function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function dist(x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); }

    function segIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
        const rX = bx - ax, rY = by - ay;
        const sX = dx - cx, sY = dy - cy;
        const denom = rX * sY - rY * sX;
        if (Math.abs(denom) < 1e-6) return false;
        const u = ((cx - ax) * rY - (cy - ay) * rX) / denom;
        const t = ((cx - ax) * sY - (cy - ay) * sX) / denom;
        return t >= 0 && t <= 1 && u >= 0 && u <= 1;
    }

    function pointToSegInfo(px, py, ax, ay, bx, by) {
        const abx = bx - ax, aby = by - ay;
        const lenSq = abx * abx + aby * aby;
        let t = lenSq > 1e-6 ? ((px - ax) * abx + (py - ay) * aby) / lenSq : 0;
        t = clamp(t, 0, 1);
        const cx = ax + abx * t, cy = ay + aby * t;
        const dx = px - cx, dy = py - cy;
        const d = Math.hypot(dx, dy);
        return { dist: d, cx, cy, t, nx: d > 1e-5 ? dx / d : 0, ny: d > 1e-5 ? dy / d : -1 };
    }

    function spawnParticles(list, x, y, color, count = 12, speed = 150, size = 4, life = 0.55) {
        const cols = Array.isArray(color) ? color : [color];
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = speed * (0.35 + Math.random() * 0.85);
            list.push({
                x, y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 35,
                r: size * (0.55 + Math.random() * 0.75),
                col: cols[i % cols.length],
                life: life * (0.6 + Math.random() * 0.5),
                maxLife: life
            });
        }
        if (list.length > 260) list.splice(0, list.length - 260);
    }

    function updateParticles(list, dt, grav = 280) {
        for (let i = list.length - 1; i >= 0; i--) {
            const p = list[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += grav * dt;
            p.life -= dt;
            if (p.life <= 0) list.splice(i, 1);
        }
    }

    function drawParticles(ctx, list) {
        for (let i = 0; i < list.length; i++) {
            const p = list[i];
            const alpha = clamp(p.life / (p.maxLife || 0.5), 0, 1);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.col;
            ctx.beginPath();
            ctx.arc(p.x, p.y, Math.max(1, p.r * (0.4 + 0.6 * alpha)), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    function spawnPopup(list, x, y, text, color = '#fde047', size = 16) {
        list.push({ x, y, vy: -52, text, color, size, life: 0.95, maxLife: 0.95 });
        if (list.length > 40) list.shift();
    }

    function updatePopups(list, dt) {
        for (let i = list.length - 1; i >= 0; i--) {
            const pp = list[i];
            pp.y += pp.vy * dt;
            pp.vy *= 0.94;
            pp.life -= dt;
            if (pp.life <= 0) list.splice(i, 1);
        }
    }

    function drawPopups(ctx, list) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < list.length; i++) {
            const pp = list[i];
            const alpha = clamp(pp.life / (pp.maxLife * 0.45), 0, 1);
            ctx.globalAlpha = alpha;
            ctx.font = `900 ${pp.size}px Outfit, sans-serif`;
            ctx.lineWidth = 4;
            ctx.strokeStyle = 'rgba(15,23,42,0.92)';
            ctx.strokeText(pp.text, pp.x, pp.y);
            ctx.fillStyle = pp.color;
            ctx.fillText(pp.text, pp.x, pp.y);
        }
        ctx.restore();
    }

    function setPauseBtn(id, paused) {
        const pBtn = document.getElementById('btn-' + id + '-pause');
        if (pBtn) {
            pBtn.classList.toggle('paused', !!paused);
            pBtn.textContent = paused ? '▶ Resume' : '⏸️ Pause';
        }
    }

    function bindPanelButtons(id, startFn, pauseFn) {
        const sBtn = document.getElementById('btn-' + id + '-start');
        if (sBtn && !sBtn.getAttribute('onclick')) {
            sBtn.addEventListener('click', startFn);
        }
        const pBtn = document.getElementById('btn-' + id + '-pause');
        if (pBtn && !pBtn.getAttribute('onclick')) {
            pBtn.addEventListener('click', pauseFn);
        }
    }

    // =========================================================================
    // GAME 1: 🍔 BURGER CHEF STACK (burger)
    // Catch exact falling recipe layers on your diner tray & dodge rotten boots!
    // =========================================================================
    (function initBurgerGame() {
        const ID = 'burger';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_burger_best';
        const PLAY_L = 194, PLAY_R = W - 18, COUNTER_Y = 432;

        const ITEMS = {
            bottom_bun: { name: 'Bottom Bun', col: '#f59e0b', h: 15, w: 68 },
            patty:      { name: 'Beef Patty', col: '#78350f', h: 13, w: 66 },
            cheese:     { name: 'Cheddar',    col: '#facc15', h: 8,  w: 70 },
            lettuce:    { name: 'Lettuce',    col: '#22c55e', h: 10, w: 72 },
            tomato:     { name: 'Tomato',     col: '#ef4444', h: 10, w: 62 },
            bacon:      { name: 'Bacon',      col: '#be123c', h: 9,  w: 66 },
            top_bun:    { name: 'Top Bun',    col: '#f59e0b', h: 20, w: 70 },
            boot:       { name: 'Old Boot',   col: '#4d7c0f', h: 26, w: 38, hazard: true },
            fishbone:   { name: 'Fishbone',   col: '#94a3b8', h: 18, w: 46, hazard: true }
        };
        const PARTS = { bottom_bun: ['bunbottom', 72, 0, 0], top_bun: ['buntop', 74, 0, 1], patty: ['beefpatty', 72], cheese: ['cheeseslice', 70, 0, 0], lettuce: ['lettuceleaf', 76], tomato: ['tomatoslice', 66], bacon: ['baconstrip', 72], boot: ['oldboot', 50], fishbone: ['fishbone', 58] }; // model, size, place
        const MID_POOL = ['patty', 'cheese', 'lettuce', 'tomato', 'bacon'];
        const CUST_PALETTES = [
            ['#ef4444', '#facc15', '#3b82f6', '#22c55e'],
            ['#ec4899', '#a855f7', '#38bdf8', '#fde047'],
            ['#fb923c', '#22c55e', '#facc15', '#06b6d4'],
            ['#facc15', '#f59e0b', '#fef08a', '#facc15']
        ];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), ordersDone = 0, streak = 0, lives = 3;
        let trayX = (PLAY_L + PLAY_R) / 2, trayVx = 0, targetX = null;
        let keys = { left: false, right: false };
        let order = null, stack = [], falling = [], particles = [], popups = [];
        let spawnTimer = 0, needGuaranteedTimer = 0, shakeT = 0, trayBounce = 0, clock = 0;
        let servedAnim = null;

        function makeOrder() {
            const isRush = ordersDone >= 2 && (ordersDone + 1) % 3 === 0;
            const midCount = clamp(2 + Math.floor(ordersDone / 2), 2, 4);
            const recipe = ['bottom_bun'];
            const avail = ordersDone >= 2 ? MID_POOL : MID_POOL.slice(0, 4);
            for (let i = 0; i < midCount; i++) {
                let pick = avail[Math.floor(Math.random() * avail.length)];
                if (i === 0) pick = 'patty';
                if (i === 1 && Math.random() < 0.55) pick = 'cheese';
                recipe.push(pick);
            }
            recipe.push('top_bun');
            const maxPatience = Math.max(15, 27 - ordersDone * 0.85) * (isRush ? 0.85 : 1);
            order = {
                num: ordersDone + 1,
                recipe,
                isRush,
                patience: maxPatience,
                maxPatience,
                tip: (isRush ? 160 : 95) + midCount * 20,
                palette: CUST_PALETTES[isRush ? 3 : Math.floor(Math.random() * 3)],
                mood: 'happy'
            };
            stack = [];
            needGuaranteedTimer = 0.55;
        }

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `${ordersDone} • 🔥${streak}`);
            setElText(ID + '-stat3', '❤️'.repeat(Math.max(0, lives)) || '💀');
            setElText(ID + '-best', best);
        }

        function drawIngredient(ctx, type, x, y, scale = 1, rot = 0) {
            ctx.save();
            ctx.translate(x, y);
            if (rot) ctx.rotate(rot);
            ctx.scale(scale, scale);
            const real = PARTS[type];
            if (real && window.CubeProps && window.CubeProps.draw(ctx, real[0], real[2] || 0, real[3] || 0, real[1])) { ctx.restore(); return; }

            if (type === 'bottom_bun') {
                ctx.fillStyle = '#d97706';
                rRect(ctx, -33, -6, 66, 14, 6);
                ctx.fill();
                ctx.fillStyle = '#f59e0b';
                rRect(ctx, -33, -8, 66, 9, 4);
                ctx.fill();
                ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.8; ctx.stroke();
            } else if (type === 'top_bun') {
                ctx.fillStyle = '#f59e0b';
                ctx.beginPath();
                ctx.arc(0, 5, 34, Math.PI, 0);
                ctx.lineTo(34, 8);
                ctx.quadraticCurveTo(0, 12, -34, 8);
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2; ctx.stroke();
                ctx.fillStyle = '#fef3c7';
                const seeds = [[-16, -8], [-5, -13], [8, -11], [18, -5], [0, -5], [-10, -2]];
                for (const s of seeds) {
                    ctx.beginPath(); ctx.ellipse(s[0], s[1], 3, 1.5, -0.3, 0, Math.PI * 2); ctx.fill();
                }
            } else if (type === 'patty') {
                ctx.fillStyle = '#5c280b';
                rRect(ctx, -33, -7, 66, 14, 6);
                ctx.fill();
                ctx.strokeStyle = '#3b1706'; ctx.lineWidth = 2; ctx.stroke();
                ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2;
                for (let gx = -20; gx <= 20; gx += 13) {
                    ctx.beginPath(); ctx.moveTo(gx - 3, -5); ctx.lineTo(gx + 3, 5); ctx.stroke();
                }
            } else if (type === 'cheese') {
                ctx.fillStyle = '#facc15';
                ctx.beginPath();
                ctx.moveTo(-36, -4); ctx.lineTo(36, -4); ctx.lineTo(32, 4);
                ctx.lineTo(14, 8); ctx.lineTo(4, 3); ctx.lineTo(-12, 9); ctx.lineTo(-33, 4);
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 1.6; ctx.stroke();
            } else if (type === 'lettuce') {
                ctx.fillStyle = '#22c55e';
                ctx.beginPath();
                ctx.moveTo(-36, 2);
                for (let lx = -32; lx <= 36; lx += 9) {
                    ctx.quadraticCurveTo(lx - 4, -8, lx, 2);
                }
                ctx.lineTo(36, 5); ctx.lineTo(-36, 5); ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = '#15803d'; ctx.lineWidth = 1.5; ctx.stroke();
            } else if (type === 'tomato') {
                ctx.fillStyle = '#dc2626';
                rRect(ctx, -31, -5, 62, 10, 4);
                ctx.fill();
                ctx.fillStyle = '#fca5a5';
                ctx.fillRect(-20, -2, 14, 4);
                ctx.fillRect(6, -2, 14, 4);
                ctx.strokeStyle = '#991b1b'; ctx.lineWidth = 1.5;
                rRect(ctx, -31, -5, 62, 10, 4); ctx.stroke();
            } else if (type === 'bacon') {
                ctx.fillStyle = '#be123c';
                ctx.beginPath();
                ctx.moveTo(-33, -4);
                ctx.bezierCurveTo(-15, -10, 15, 4, 33, -4);
                ctx.lineTo(33, 4);
                ctx.bezierCurveTo(15, 11, -15, -2, -33, 4);
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = '#fda4af'; ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(-30, 0); ctx.bezierCurveTo(-14, -5, 14, 6, 30, 0); ctx.stroke();
            } else if (type === 'boot') {
                ctx.fillStyle = '#4d7c0f';
                ctx.strokeStyle = '#1a2e05'; ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(-12, -16); ctx.lineTo(4, -16); ctx.lineTo(4, 2);
                ctx.lineTo(20, 4); ctx.quadraticCurveTo(24, 12, 18, 14);
                ctx.lineTo(-14, 14); ctx.closePath();
                ctx.fill(); ctx.stroke();
                ctx.strokeStyle = '#a3e635'; ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(-6, -20); ctx.quadraticCurveTo(-11, -26, -5, -30);
                ctx.moveTo(4, -19); ctx.quadraticCurveTo(9, -25, 4, -29);
                ctx.stroke();
            } else if (type === 'fishbone') {
                ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.6;
                ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(18, 0); ctx.stroke();
                for (let fx = -10; fx <= 8; fx += 6) {
                    ctx.beginPath(); ctx.moveTo(fx, -8); ctx.lineTo(fx, 8); ctx.stroke();
                }
                ctx.fillStyle = '#94a3b8';
                ctx.beginPath(); ctx.arc(20, 0, 6, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(-30, -8); ctx.lineTo(-30, 8); ctx.closePath(); ctx.fill();
                ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(21, -2, 1.5, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
        }

        function spawnFallingItem(forceNeeded) {
            if (!order) return;
            const nextIdx = stack.length;
            const needed = order.recipe[nextIdx] || 'top_bun';
            let type = needed;

            if (!forceNeeded) {
                const r = Math.random();
                const hazardChance = clamp(0.16 + ordersDone * 0.015, 0.16, 0.34);
                if (r < hazardChance) {
                    type = Math.random() < 0.6 ? 'boot' : 'fishbone';
                } else if (r < hazardChance + 0.44) {
                    type = needed;
                } else {
                    const pool = ['bottom_bun', 'patty', 'cheese', 'lettuce', 'tomato', 'bacon', 'top_bun'];
                    type = pool[Math.floor(Math.random() * pool.length)];
                }
            }

            const speed = (145 + Math.min(180, ordersDone * 14)) * (0.88 + Math.random() * 0.28);
            const x = PLAY_L + 44 + Math.random() * (PLAY_R - PLAY_L - 88);
            falling.push({
                type,
                x,
                y: -26,
                vy: speed,
                vx: (Math.random() - 0.5) * 28,
                rot: (Math.random() - 0.5) * 0.3,
                vrot: (Math.random() - 0.5) * 1.4,
                isNeeded: type === needed
            });
        }

        function endGame(reason) {
            active = false; paused = false;
            if (raf) cancelAnimationFrame(raf);
            best = saveBestScore(BEST_KEY, score, ID + '-best');
            const coins = Math.floor(score / 110);
            if (coins > 0) safeCoins(coins, '🍔 Burger Chef Tips!', ID, false);
            setElText(ID + '-status', `${reason} Final Score: ${score} (${ordersDone} Burgers served!)`);
            safeSfx('gameover');
            updateHud();
            draw('🍔 KITCHEN CLOSED!', `${reason} • Score ${score} • Best ${best} • Tap or START to cook again!`, '#f97316');
        }

        function loseLife(msg, px, py) {
            lives--;
            streak = 0;
            shakeT = 0.32;
            spawnParticles(particles, px, py, ['#ef4444', '#84cc16', '#fde047'], 18, 190, 5, 0.6);
            spawnPopup(particles.length >= 0 ? popups : popups, px, py - 24, msg, '#f87171', 17);
            playTone(170, 0.24, 'sawtooth', 0.14, 75);
            updateHud();
            if (lives <= 0) {
                endGame('Out of hearts!');
            }
        }

        function update(dt) {
            clock += dt;
            if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
            if (trayBounce > 0) trayBounce = Math.max(0, trayBounce - dt * 5);

            // Tray movement
            const moveSpd = 520;
            if (keys.left) { targetX = null; trayVx = -moveSpd; }
            else if (keys.right) { targetX = null; trayVx = moveSpd; }
            else if (targetX !== null) {
                const dx = targetX - trayX;
                trayVx = clamp(dx * 16, -780, 780);
            } else {
                trayVx *= 0.78;
            }
            trayX = clamp(trayX + trayVx * dt, PLAY_L + 46, PLAY_R - 46);

            // Order patience
            if (order) {
                order.patience -= dt;
                if (order.patience <= 0) {
                    loseLife('TIME UP! -1❤️', 100, 140);
                    if (!active) return;
                    makeOrder();
                    setElText(ID + '-status', '⏰ Customer walked out! Catch the highlighted layer fast!');
                }
            }

            // Spawning
            const spawnInterval = Math.max(0.42, 0.92 - ordersDone * 0.045);
            spawnTimer -= dt;
            needGuaranteedTimer -= dt;
            if (needGuaranteedTimer <= 0) {
                spawnFallingItem(true);
                needGuaranteedTimer = Math.max(1.3, 2.35 - ordersDone * 0.08);
                spawnTimer = Math.max(spawnTimer, 0.35);
            } else if (spawnTimer <= 0) {
                spawnFallingItem(false);
                spawnTimer = spawnInterval;
            }

            // Top of current stack Y
            let stackTopY = COUNTER_Y - 26;
            for (let i = 0; i < stack.length; i++) stackTopY -= (ITEMS[stack[i]].h - 2);

            const nextNeeded = order ? order.recipe[stack.length] : null;

            for (let i = falling.length - 1; i >= 0; i--) {
                const f = falling[i];
                f.y += f.vy * dt;
                f.x = clamp(f.x + f.vx * dt, PLAY_L + 30, PLAY_R - 30);
                f.rot += f.vrot * dt;
                f.isNeeded = f.type === nextNeeded;

                // Catch check against top of stack / tray
                const catchY = stackTopY;
                if (Math.abs(f.y - catchY) < 20 && Math.abs(f.x - trayX) < 46) {
                    falling.splice(i, 1);
                    if (ITEMS[f.type].hazard) {
                        loseLife('YUCK! -1❤️', trayX, catchY);
                        if (!active) return;
                    } else if (f.type === nextNeeded) {
                        stack.push(f.type);
                        trayBounce = 1;
                        const pts = 25 + streak * 5;
                        score += pts;
                        playTone(360 + stack.length * 75, 0.12, 'triangle', 0.14, 480 + stack.length * 80);
                        spawnParticles(particles, trayX, catchY, ['#fde047', ITEMS[f.type].col, '#ffffff'], 12, 135, 4, 0.45);
                        spawnPopup(popups, trayX, catchY - 18, `+${pts}`, '#4ade80', 16);

                        // Order Complete!
                        if (order && stack.length >= order.recipe.length) {
                            ordersDone++;
                            streak++;
                            const speedRatio = clamp(order.patience / order.maxPatience, 0, 1);
                            const rushBonus = Math.round(speedRatio * 60);
                            const totalOrderPts = order.tip + rushBonus + streak * 25;
                            score += totalOrderPts;
                            best = saveBestScore(BEST_KEY, score, ID + '-best');
                            servedAnim = { x: trayX, y: stackTopY, stack: stack.slice(), t: 0 };
                            spawnParticles(particles, trayX, catchY - 20, ['#fde047', '#22c55e', '#f97316', '#38bdf8'], 28, 220, 5, 0.75);
                            spawnPopup(popups, trayX, catchY - 46, order.isRush ? `⚡ RUSH ORDER! +${totalOrderPts}` : `🍔 ORDER UP! +${totalOrderPts}`, '#fde047', 19);
                            playChord([523, 659, 784, 1046], 0.34, 'triangle', 0.13);
                            safeCoins(order.isRush ? 10 : 5, '🍔 Burger Order Served!', ID, true);
                            if (ordersDone % 3 === 0) safeConfetti(18);
                            setElText(ID + '-status', `🍔 Order #${ordersDone} served! Streak 🔥${streak} — Keep stacking!`);
                            makeOrder();
                        }
                        updateHud();
                    } else {
                        loseLife('WRONG LAYER! -1❤️', trayX, catchY);
                        if (!active) return;
                    }
                    continue;
                }

                if (f.y > H + 35) falling.splice(i, 1);
            }

            if (servedAnim) {
                servedAnim.t += dt * 2.4;
                if (servedAnim.t >= 1) servedAnim = null;
            }
            updateParticles(particles, dt);
            updatePopups(popups, dt);
        }

        function draw(overlayTitle, overlaySub, accent) {
            ctx.save();
            // Diner background
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#1e1b4b');
            bg.addColorStop(0.65, '#312e81');
            bg.addColorStop(1, '#1e293b');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);

            if (shakeT > 0) ctx.translate((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9); // only the things shake, not the wall

            // Checkered diner stripe
            const tileY = 340;
            for (let tx = PLAY_L - 10; tx < W; tx += 24) {
                for (let row = 0; row < 4; row++) {
                    ctx.fillStyle = ((Math.floor(tx / 24) + row) % 2 === 0) ? 'rgba(255,255,255,0.08)' : 'rgba(239,68,68,0.12)';
                    ctx.fillRect(tx, tileY + row * 22, 24, 22);
                }
            }

            // Neon Diner Sign in play area
            ctx.save();
            ctx.textAlign = 'center';
            ctx.font = '900 22px DynaPuff, Outfit, sans-serif';
            ctx.fillStyle = 'rgba(251,146,60,0.22)';
            ctx.fillText('★ CUBIE DINER ★', (PLAY_L + PLAY_R) / 2, 42);
            ctx.strokeStyle = 'rgba(253,224,71,0.3)';
            ctx.lineWidth = 2;
            rRect(ctx, PLAY_L + 115, 18, PLAY_R - PLAY_L - 230, 36, 18);
            ctx.stroke();
            ctx.restore();

            // Stainless counter
            const cntGrad = ctx.createLinearGradient(0, COUNTER_Y, 0, H);
            cntGrad.addColorStop(0, '#94a3b8');
            cntGrad.addColorStop(0.25, '#cbd5e1');
            cntGrad.addColorStop(1, '#475569');
            ctx.fillStyle = cntGrad;
            ctx.fillRect(PLAY_L - 8, COUNTER_Y, W - PLAY_L + 8, H - COUNTER_Y);
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(PLAY_L - 8, COUNTER_Y, W - PLAY_L + 8, 4);

            // Left Order Ticket Panel
            ctx.fillStyle = '#0f172a';
            rRect(ctx, 10, 12, 174, H - 24, 16);
            ctx.fill();
            ctx.strokeStyle = (order && order.isRush) ? '#facc15' : '#38bdf8';
            ctx.lineWidth = 3;
            ctx.stroke();

            if (order) {
                // Customer portrait & patience bar
                ctx.fillStyle = order.isRush ? 'rgba(250,204,21,0.18)' : 'rgba(56,189,248,0.12)';
                rRect(ctx, 18, 20, 158, 92, 12);
                ctx.fill();

                const bob = Math.sin(clock * 6) * 2;
                drawMiniCubie(ctx, 52, 56 + bob, 36, { stickers: order.palette, lookX: 2 });
                ctx.fillStyle = order.isRush ? '#fde047' : '#e2e8f0';
                ctx.font = '900 13px Outfit, sans-serif';
                ctx.textAlign = 'left';
                ctx.fillText(order.isRush ? '⚡ VIP RUSH!' : `ORDER #${order.num}`, 78, 44);
                ctx.fillStyle = '#4ade80';
                ctx.font = '800 12px Outfit, sans-serif';
                ctx.fillText(`TIP +${order.tip}`, 78, 63);

                // Patience bar
                const pRatio = clamp(order.patience / order.maxPatience, 0, 1);
                ctx.fillStyle = '#1e293b';
                rRect(ctx, 26, 90, 142, 12, 6);
                ctx.fill();
                ctx.fillStyle = pRatio > 0.5 ? '#22c55e' : (pRatio > 0.25 ? '#facc15' : '#ef4444');
                rRect(ctx, 26, 90, Math.max(6, 142 * pRatio), 12, 6);
                ctx.fill();

                // Recipe card (bottom to top visual stack!)
                ctx.fillStyle = '#f8fafc';
                rRect(ctx, 20, 122, 154, H - 144, 12);
                ctx.fill();
                ctx.fillStyle = '#0f172a';
                ctx.font = '900 12px Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('BUILD BOTTOM → TOP', 97, 140);

                const totalLayers = order.recipe.length;
                const slotH = Math.min(48, Math.floor(295 / totalLayers));
                const baseY = H - 46;
                for (let i = 0; i < totalLayers; i++) {
                    const itemKey = order.recipe[i];
                    const ry = baseY - i * slotH;
                    const done = i < stack.length;
                    const isNext = i === stack.length;

                    if (isNext) {
                        const pulse = 0.5 + 0.5 * Math.sin(clock * 10);
                        ctx.fillStyle = `rgba(250, 204, 21, ${0.28 + pulse * 0.28})`;
                        rRect(ctx, 26, ry - 18, 142, 36, 8);
                        ctx.fill();
                        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2; ctx.stroke();
                    } else if (done) {
                        ctx.fillStyle = 'rgba(34, 197, 94, 0.16)';
                        rRect(ctx, 26, ry - 16, 142, 32, 8);
                        ctx.fill();
                    }

                    drawIngredient(ctx, itemKey, 72, ry, 0.62, 0);
                    ctx.textAlign = 'left';
                    ctx.font = isNext ? '900 11px Outfit, sans-serif' : '700 10px Outfit, sans-serif';
                    ctx.fillStyle = done ? '#15803d' : (isNext ? '#b45309' : '#475569');
                    ctx.fillText(ITEMS[itemKey].name, 102, ry + 4);
                    if (done) {
                        ctx.fillStyle = '#16a34a';
                        ctx.font = '900 14px Outfit, sans-serif';
                        ctx.fillText('✓', 32, ry + 5);
                    } else if (isNext) {
                        ctx.fillStyle = '#ea580c';
                        ctx.font = '900 14px Outfit, sans-serif';
                        ctx.fillText('▶', 30 + Math.sin(clock * 12) * 2, ry + 5);
                    }
                }
            }

            // Falling ingredients
            for (const f of falling) {
                if (f.isNeeded) {
                    ctx.save();
                    ctx.fillStyle = 'rgba(253, 224, 71, 0.24)';
                    ctx.beginPath(); ctx.arc(f.x, f.y, 34, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = 'rgba(253, 224, 71, 0.75)';
                    ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
                    ctx.beginPath(); ctx.arc(f.x, f.y, 30, 0, Math.PI * 2); ctx.stroke();
                    ctx.restore();
                } else if (ITEMS[f.type].hazard) {
                    ctx.save();
                    ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
                    ctx.beginPath(); ctx.arc(f.x, f.y, 26, 0, Math.PI * 2); ctx.fill();
                    ctx.restore();
                }
                drawIngredient(ctx, f.type, f.x, f.y, 1, f.rot);
            }

            // Served flying burger animation
            if (servedAnim) {
                const bx = lerp(servedAnim.x, 96, servedAnim.t);
                const by = lerp(servedAnim.y, 70, servedAnim.t) - Math.sin(servedAnim.t * Math.PI) * 90;
                let sy = by;
                for (let i = 0; i < servedAnim.stack.length; i++) {
                    drawIngredient(ctx, servedAnim.stack[i], bx, sy, 1 - servedAnim.t * 0.45, 0);
                    sy -= (ITEMS[servedAnim.stack[i]].h - 2) * (1 - servedAnim.t * 0.45);
                }
            }

            // Chef Cubie + Tray + Current Stacked Burger
            const squish = Math.sin(trayBounce * Math.PI) * 5;
            const chefY = COUNTER_Y + 12;
            drawMiniCubie(ctx, trayX, chefY, 34, { useSkin: true, stickers: ['#ffffff', '#38bdf8', '#fde047', '#ffffff'], lookX: clamp(trayVx * 0.01, -3, 3) });
            // Chef hat
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(trayX - 8, chefY - 22, 8, 0, Math.PI * 2);
            ctx.arc(trayX, chefY - 25, 10, 0, Math.PI * 2);
            ctx.arc(trayX + 8, chefY - 22, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillRect(trayX - 11, chefY - 20, 22, 7);

            // Silver Tray
            const trayY = COUNTER_Y - 14 + squish;
            ctx.fillStyle = '#e2e8f0';
            ctx.strokeStyle = '#475569'; ctx.lineWidth = 2.5;
            rRect(ctx, trayX - 46, trayY, 92, 11, 5);
            ctx.fill(); ctx.stroke();

            // Stacked ingredients on tray with velocity sway
            let curY = trayY - 4;
            for (let i = 0; i < stack.length; i++) {
                const sway = -trayVx * 0.008 * i;
                drawIngredient(ctx, stack[i], trayX + sway, curY, 1, sway * 0.01);
                curY -= (ITEMS[stack[i]].h - 2);
            }

            drawParticles(ctx, particles);
            drawPopups(ctx, popups);

            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
            ctx.restore();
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

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; ordersDone = 0; streak = 0; lives = 3;
            trayX = (PLAY_L + PLAY_R) / 2; trayVx = 0; targetX = null;
            falling = []; particles = []; popups = []; servedAnim = null;
            spawnTimer = 0.25; shakeT = 0;
            makeOrder();
            setPauseBtn(ID, false);
            setElText(ID + '-status', '🍔 Catch the glowing NEXT ingredient in order! Dodge old boots & fishbones!');
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            setPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                draw('⏸️ KITCHEN PAUSED', 'Press Pause or tap screen to keep cooking!', '#facc15');
            } else {
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function renderIdle() {
            if (!order) makeOrder();
            updateHud();
            draw('🍔 BURGER CHEF STACK!', 'Move mouse/touch or A/D to catch exact recipe layers & earn rush tips!', '#f97316');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            targetX = clamp(getCanvasPoint(canvas, e).x, PLAY_L + 46, PLAY_R - 46);
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            targetX = clamp(getCanvasPoint(canvas, e).x, PLAY_L + 46, PLAY_R - 46);
        });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); keys.left = true; }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); keys.right = true; }
            if (e.key === ' ' && !active) { e.preventDefault(); start(); }
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
        });

        bindPanelButtons(ID, start, togglePause);
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 2: 🍣 CONVEYOR SUSHI RUSH (sushi)
    // Tap moving conveyor plates to feed 4 hungry Cubie customers & VIP Golden Chefs!
    // =========================================================================
    (function initSushiGame() {
        const ID = 'sushi';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_sushi_best';

        const DISHES = [
            { id: 'salmon',  name: 'Salmon',  plate: '#38bdf8', key: '1', pts: 40 },
            { id: 'tuna',    name: 'Tuna Roll', plate: '#f43f5e', key: '2', pts: 45 },
            { id: 'tempura', name: 'Tempura', plate: '#f97316', key: '3', pts: 55 },
            { id: 'dragon',  name: 'Dragon',  plate: '#facc15', key: '4', pts: 70 },
            { id: 'tea',     name: 'Green Tea', plate: '#22c55e', key: '5', pts: 35 }
        ];

        const SEAT_XS = [110, 275, 440, 605];
        const BELT = { x: 86, y: 274, w: 548, h: 150, r: 75 };
        const BELL_BTN = { x: 668, y: 348, r: 34 };

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), served = 0, combo = 0, lives = 3;
        let seats = [null, null, null, null];
        let plates = [], flying = [], particles = [], popups = [];
        let beltOffset = 0, bellCd = 0, clock = 0, shakeT = 0;

        function beltPoint(t) {
            // Parameter t in [0, 1) around oval conveyor track
            const straight = BELT.w - BELT.r * 2;
            const arc = Math.PI * BELT.r;
            const perim = straight * 2 + arc * 2;
            let d = ((t % 1) + 1) % 1 * perim;
            const leftCx = BELT.x + BELT.r;
            const rightCx = BELT.x + BELT.w - BELT.r;
            const midY = BELT.y + BELT.r;

            if (d < straight) {
                return { x: leftCx + d, y: BELT.y + 18 };
            }
            d -= straight;
            if (d < arc) {
                const a = -Math.PI / 2 + (d / arc) * Math.PI;
                return { x: rightCx + Math.cos(a) * (BELT.r - 18), y: midY + Math.sin(a) * (BELT.r - 18) };
            }
            d -= arc;
            if (d < straight) {
                return { x: rightCx - d, y: BELT.y + BELT.h - 18 };
            }
            d -= straight;
            const a = Math.PI / 2 + (d / arc) * Math.PI;
            return { x: leftCx + Math.cos(a) * (BELT.r - 18), y: midY + Math.sin(a) * (BELT.r - 18) };
        }

        function spawnCustomer(idx) {
            const isVip = served >= 2 && Math.random() < 0.22;
            const wantCount = (served >= 5 && Math.random() < 0.45) || isVip ? 2 : 1;
            const wants = [];
            for (let i = 0; i < wantCount; i++) {
                wants.push(DISHES[Math.floor(Math.random() * DISHES.length)].id);
            }
            const maxP = Math.max(12, 23 - served * 0.35) * (isVip ? 0.85 : 1);
            const palettes = [
                ['#38bdf8', '#facc15', '#ec4899', '#22c55e'],
                ['#a855f7', '#fb923c', '#38bdf8', '#fde047'],
                ['#4ade80', '#f43f5e', '#60a5fa', '#facc15']
            ];
            seats[idx] = {
                idx,
                x: SEAT_XS[idx],
                y: 162,
                isVip,
                wants,
                patience: maxP,
                maxPatience: maxP,
                palette: isVip ? ['#fde047', '#f59e0b', '#fef08a', '#facc15'] : palettes[idx % palettes.length],
                bounce: 1,
                happyT: 0
            };
        }

        function seedPlates() {
            plates = [];
            const count = 12;
            for (let i = 0; i < count; i++) {
                plates.push({
                    t: i / count,
                    dish: DISHES[i % DISHES.length].id,
                    shake: 0
                });
            }
        }

        function pickSmartDish() {
            const needed = [];
            for (const s of seats) {
                if (s && s.wants.length > 0) needed.push(...s.wants);
            }
            if (needed.length > 0 && Math.random() < 0.62) {
                return needed[Math.floor(Math.random() * needed.length)];
            }
            return DISHES[Math.floor(Math.random() * DISHES.length)].id;
        }

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `${served} • 🔥${combo}`);
            setElText(ID + '-stat3', '❤️'.repeat(Math.max(0, lives)) || '💀');
            setElText(ID + '-best', best);
        }

        function drawDish(ctx, dishId, x, y, scale = 1, showPlate = true) {
            const info = DISHES.find(d => d.id === dishId) || DISHES[0];
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(scale, scale);

            const P = window.CubeProps, real = { salmon: ['nigiri', 38], tuna: ['maki', 38], tempura: ['tempura', 38], dragon: ['dragonroll', 40], tea: ['teacup', 30] }[dishId];
            if (P && real && (!showPlate || P.draw(ctx, 'plate', 0, 4, 52, { colors: [info.plate], shadow: 0.22 }))) { if (P.draw(ctx, real[0], 0, dishId === 'tea' ? -8 : -4, real[1])) { ctx.restore(); return; } }
            if (showPlate) {
                ctx.fillStyle = info.plate;
                ctx.beginPath(); ctx.ellipse(0, 4, 24, 15, 0, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2; ctx.stroke();
                ctx.fillStyle = '#f8fafc';
                ctx.beginPath(); ctx.ellipse(0, 2, 17, 10, 0, 0, Math.PI * 2); ctx.fill();
            }

            if (dishId === 'salmon') {
                // Rice pillow + orange salmon with white stripes
                ctx.fillStyle = '#ffffff';
                rRect(ctx, -13, -3, 26, 11, 5); ctx.fill();
                ctx.fillStyle = '#fb923c';
                rRect(ctx, -15, -9, 30, 10, 5); ctx.fill();
                ctx.strokeStyle = '#fed7aa'; ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(-8, -8); ctx.lineTo(-4, 0);
                ctx.moveTo(0, -8); ctx.lineTo(4, 0);
                ctx.moveTo(8, -8); ctx.lineTo(11, 0);
                ctx.stroke();
                ctx.fillStyle = '#0f172a'; ctx.fillRect(-3, -9, 6, 17);
            } else if (dishId === 'tuna') {
                // Two cute maki rolls
                for (const ox of [-8, 8]) {
                    ctx.fillStyle = '#0f172a';
                    ctx.beginPath(); ctx.arc(ox, -1, 8.5, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#f8fafc';
                    ctx.beginPath(); ctx.arc(ox, -1, 6.2, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#e11d48';
                    ctx.beginPath(); ctx.arc(ox, -1, 3.2, 0, Math.PI * 2); ctx.fill();
                }
            } else if (dishId === 'tempura') {
                // Golden crispy shrimp tempura
                ctx.fillStyle = '#f59e0b';
                ctx.beginPath();
                ctx.ellipse(-2, -2, 14, 7, -0.2, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2; ctx.stroke();
                ctx.fillStyle = '#ef4444';
                ctx.beginPath();
                ctx.moveTo(10, -4); ctx.lineTo(19, -11); ctx.lineTo(17, 1); ctx.closePath(); ctx.fill();
            } else if (dishId === 'dragon') {
                // Golden avocado dragon roll with sparkle caviar
                ctx.fillStyle = '#22c55e';
                rRect(ctx, -15, -8, 30, 13, 6); ctx.fill();
                ctx.fillStyle = '#fde047';
                for (let gx = -10; gx <= 10; gx += 7) {
                    ctx.beginPath(); ctx.arc(gx, -5, 3, 0, Math.PI * 2); ctx.fill();
                }
                ctx.fillStyle = '#f97316';
                ctx.beginPath(); ctx.arc(-4, -9, 2.2, 0, Math.PI * 2);
                ctx.arc(4, -9, 2.2, 0, Math.PI * 2); ctx.fill();
            } else if (dishId === 'tea') {
                // Steaming green tea cup
                ctx.fillStyle = '#14532d';
                rRect(ctx, -10, -10, 20, 17, 5); ctx.fill();
                ctx.strokeStyle = '#86efac'; ctx.lineWidth = 1.6; ctx.stroke();
                ctx.fillStyle = '#4ade80';
                ctx.beginPath(); ctx.ellipse(0, -8, 8, 3.5, 0, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(-4, -14); ctx.quadraticCurveTo(-7, -18, -3, -21);
                ctx.moveTo(4, -14); ctx.quadraticCurveTo(7, -18, 3, -21);
                ctx.stroke();
            }
            ctx.restore();
        }

        function servePlate(plateIdx) {
            if (!active || paused) return;
            const pl = plates[plateIdx];
            if (!pl) return;
            const pos = beltPoint(pl.t);

            // Find most urgent customer wanting this dish (prefer VIP if tied/urgent)
            let bestSeat = null, bestUrgency = Infinity;
            for (const s of seats) {
                if (!s || s.happyT > 0) continue;
                const wi = s.wants.indexOf(pl.dish);
                if (wi !== -1) {
                    const urg = (s.patience / s.maxPatience) - (s.isVip ? 0.2 : 0);
                    if (urg < bestUrgency) {
                        bestUrgency = urg;
                        bestSeat = s;
                    }
                }
            }

            if (!bestSeat) {
                pl.shake = 0.35;
                combo = 0;
                score = Math.max(0, score - 10);
                spawnPopup(popups, pos.x, pos.y - 18, 'No order! -10', '#f87171', 14);
                playTone(180, 0.14, 'sawtooth', 0.11, 110);
                updateHud();
                return;
            }

            // Remove dish from seat's wants and launch plate!
            const dishId = pl.dish;
            const wi = bestSeat.wants.indexOf(dishId);
            bestSeat.wants.splice(wi, 1);

            flying.push({
                dish: dishId,
                sx: pos.x, sy: pos.y,
                tx: bestSeat.x, ty: bestSeat.y - 12,
                t: 0,
                seatIdx: bestSeat.idx,
                completes: bestSeat.wants.length === 0,
                isVip: bestSeat.isVip
            });

            // Respawn fresh dish on that plate
            pl.dish = pickSmartDish();
            playTone(540, 0.1, 'triangle', 0.13, 820);
        }

        function triggerBell() {
            if (!active || paused || bellCd > 0) return;
            bellCd = 4.0;
            for (const pl of plates) {
                if (Math.random() < 0.7) pl.dish = pickSmartDish();
            }
            playChord([659, 880, 1175], 0.25, 'sine', 0.12);
            spawnParticles(particles, BELL_BTN.x, BELL_BTN.y, ['#fde047', '#38bdf8', '#ffffff'], 16, 140, 4, 0.5);
            spawnPopup(popups, BELL_BTN.x - 10, BELL_BTN.y - 38, '🔔 FRESH BATCH!', '#fde047', 15);
        }

        function endGame() {
            active = false; paused = false;
            if (raf) cancelAnimationFrame(raf);
            best = saveBestScore(BEST_KEY, score, ID + '-best');
            const coins = Math.floor(score / 120);
            if (coins > 0) safeCoins(coins, '🍣 Sushi Master Tips!', ID, false);
            setElText(ID + '-status', `🍣 Rush ended! Served ${served} happy guests • Score ${score}!`);
            safeSfx('gameover');
            updateHud();
            draw('🍣 BAR CLOSED!', `Served ${served} guests • Score ${score} • Best ${best} • Tap or START!`, '#f43f5e');
        }

        function update(dt) {
            clock += dt;
            if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
            if (bellCd > 0) bellCd = Math.max(0, bellCd - dt);

            const beltSpd = 0.068 + Math.min(0.085, served * 0.003);
            beltOffset = (beltOffset + beltSpd * dt) % 1;
            for (const pl of plates) {
                pl.t = (pl.t + beltSpd * dt) % 1;
                if (pl.shake > 0) pl.shake = Math.max(0, pl.shake - dt);
            }

            // Flying plates reaching customers
            for (let i = flying.length - 1; i >= 0; i--) {
                const f = flying[i];
                f.t += dt * 4.2;
                if (f.t >= 1) {
                    const seat = seats[f.seatIdx];
                    const info = DISHES.find(d => d.id === f.dish) || DISHES[0];
                    combo++;
                    const mult = (f.isVip ? 3 : 1) * (1 + Math.min(2, Math.floor(combo / 5) * 0.25));
                    const pts = Math.round(info.pts * mult + (f.completes ? 35 * (f.isVip ? 2 : 1) : 0));
                    score += pts;
                    best = saveBestScore(BEST_KEY, score, ID + '-best');
                    spawnParticles(particles, f.tx, f.ty, f.isVip ? ['#fde047', '#f59e0b', '#ffffff'] : ['#4ade80', info.plate, '#fde047'], f.completes ? 22 : 10, 165, 4.5, 0.55);
                    spawnPopup(popups, f.tx, f.ty - 24, f.isVip ? `👑 VIP +${pts}!` : `+${pts}`, f.isVip ? '#fde047' : '#4ade80', f.isVip ? 18 : 15);
                    playTone(f.completes ? 784 : 620, 0.14, 'triangle', 0.14, f.completes ? 1046 : 780);

                    if (f.completes && seat) {
                        served++;
                        seat.happyT = 0.65;
                        if (f.isVip) {
                            safeCoins(12, '👑 VIP Golden Chef Tip!', ID, true);
                            safeConfetti(14);
                        } else if (served % 4 === 0) {
                            safeCoins(4, '🍣 Sushi Streak!', ID, true);
                        }
                    }
                    updateHud();
                    flying.splice(i, 1);
                }
            }

            // Update customers
            for (let i = 0; i < 4; i++) {
                const s = seats[i];
                if (!s) {
                    spawnCustomer(i);
                    continue;
                }
                if (s.bounce > 0) s.bounce = Math.max(0, s.bounce - dt * 3);
                if (s.happyT > 0) {
                    s.happyT -= dt;
                    if (s.happyT <= 0) spawnCustomer(i);
                    continue;
                }
                if (s.wants.length > 0) {
                    s.patience -= dt;
                    if (s.patience <= 0) {
                        lives--;
                        combo = 0;
                        shakeT = 0.3;
                        spawnParticles(particles, s.x, s.y, ['#ef4444', '#fb923c'], 16, 160, 5, 0.55);
                        spawnPopup(popups, s.x, s.y - 30, 'ANGRY! -1❤️', '#f87171', 16);
                        playTone(150, 0.25, 'sawtooth', 0.14, 70);
                        updateHud();
                        if (lives <= 0) { endGame(); return; }
                        spawnCustomer(i);
                    }
                }
            }

            updateParticles(particles, dt);
            updatePopups(popups, dt);
        }

        function draw(overlayTitle, overlaySub, accent) {
            ctx.save();
            if (shakeT > 0) ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);

            // Neon Tokyo sushi bar background
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#1a0b2e');
            bg.addColorStop(0.55, '#2b123b');
            bg.addColorStop(1, '#0f172a');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);

            // Subtle shoji vertical grid lines
            ctx.strokeStyle = 'rgba(251, 146, 60, 0.08)';
            ctx.lineWidth = 2;
            for (let gx = 40; gx < W; gx += 64) {
                ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, 240); ctx.stroke();
            }

            // Hanging swaying paper lanterns
            for (let lx = 60; lx <= W - 60; lx += 120) {
                const sway = Math.sin(clock * 2.5 + lx) * 3;
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx + sway, 18); ctx.stroke();
                ctx.fillStyle = '#ef4444';
                ctx.beginPath(); ctx.ellipse(lx + sway, 30, 15, 13, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fde047';
                ctx.fillRect(lx + sway - 7, 16, 14, 4);
                ctx.fillRect(lx + sway - 7, 41, 14, 4);
            }

            // Wooden counter bar behind belt
            ctx.fillStyle = '#78350f';
            ctx.fillRect(0, 198, W, 38);
            ctx.fillStyle = '#b45309';
            ctx.fillRect(0, 198, W, 8);

            // Customers at 4 seats
            for (let i = 0; i < 4; i++) {
                const s = seats[i];
                if (!s) continue;
                const yOff = Math.sin(s.bounce * Math.PI) * -16 + (s.happyT > 0 ? Math.sin(clock * 24) * -6 : Math.sin(clock * 4 + i) * 2);

                if (s.isVip) {
                    ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
                    ctx.beginPath(); ctx.arc(s.x, s.y + yOff, 36, 0, Math.PI * 2); ctx.fill();
                }

                drawMiniCubie(ctx, s.x, s.y + yOff, 46, { stickers: s.palette });

                // VIP Golden Crown
                if (s.isVip) {
                    ctx.fillStyle = '#facc15';
                    ctx.strokeStyle = '#92400e'; ctx.lineWidth = 1.8;
                    ctx.beginPath();
                    ctx.moveTo(s.x - 16, s.y + yOff - 24);
                    ctx.lineTo(s.x - 12, s.y + yOff - 38);
                    ctx.lineTo(s.x - 4, s.y + yOff - 29);
                    ctx.lineTo(s.x, s.y + yOff - 41);
                    ctx.lineTo(s.x + 4, s.y + yOff - 29);
                    ctx.lineTo(s.x + 12, s.y + yOff - 38);
                    ctx.lineTo(s.x + 16, s.y + yOff - 24);
                    ctx.closePath();
                    ctx.fill(); ctx.stroke();
                }

                // Speech bubble with wanted dishes
                if (s.happyT > 0) {
                    ctx.fillStyle = '#dcfce7';
                    rRect(ctx, s.x - 42, 58, 84, 46, 12);
                    ctx.fill();
                    ctx.fillStyle = '#15803d';
                    ctx.font = '900 15px Outfit, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('😋 YUM!', s.x, 86);
                } else {
                    const bw = s.wants.length > 1 ? 116 : 74;
                    ctx.fillStyle = s.isVip ? '#fef9c3' : '#f8fafc';
                    ctx.strokeStyle = s.isVip ? '#f59e0b' : '#38bdf8';
                    ctx.lineWidth = 2.5;
                    rRect(ctx, s.x - bw / 2, 54, bw, 56, 14);
                    ctx.fill(); ctx.stroke();

                    for (let wi = 0; wi < s.wants.length; wi++) {
                        const dx = s.wants.length === 1 ? s.x : (s.x + (wi === 0 ? -26 : 26));
                        drawDish(ctx, s.wants[wi], dx, 80, 0.86, true);
                        const dInfo = DISHES.find(d => d.id === s.wants[wi]);
                        ctx.fillStyle = '#0f172a';
                        ctx.font = '800 9px Outfit, sans-serif';
                        ctx.textAlign = 'center';
                        ctx.fillText(dInfo ? dInfo.name : '', dx, 104);
                    }

                    // Patience bar on counter
                    const pr = clamp(s.patience / s.maxPatience, 0, 1);
                    ctx.fillStyle = '#1e293b';
                    rRect(ctx, s.x - 44, 208, 88, 12, 6); ctx.fill();
                    ctx.fillStyle = pr > 0.5 ? '#22c55e' : (pr > 0.25 ? '#facc15' : '#ef4444');
                    rRect(ctx, s.x - 44, 208, Math.max(6, 88 * pr), 12, 6); ctx.fill();
                    if (s.isVip) {
                        ctx.fillStyle = '#fde047';
                        ctx.font = '900 10px Outfit, sans-serif';
                        ctx.textAlign = 'center';
                        ctx.fillText('👑 VIP 3× TIPS', s.x, 232);
                    }
                }
            }

            // Oval Neon Conveyor Belt
            ctx.save();
            ctx.fillStyle = '#1e293b';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 4;
            rRect(ctx, BELT.x - 24, BELT.y - 16, BELT.w + 48, BELT.h + 32, BELT.r + 16);
            ctx.fill(); ctx.stroke();

            // Inner island
            ctx.fillStyle = '#0f172a';
            ctx.strokeStyle = '#f43f5e';
            ctx.lineWidth = 3;
            rRect(ctx, BELT.x + 36, BELT.y + 42, BELT.w - 72, BELT.h - 84, 34);
            ctx.fill(); ctx.stroke();

            // Moving conveyor slats
            ctx.fillStyle = 'rgba(148, 163, 184, 0.26)';
            for (let i = 0; i < 28; i++) {
                const pt = beltPoint((i / 28 + beltOffset) % 1);
                ctx.beginPath(); ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2); ctx.fill();
            }

            // Center neon logo
            ctx.textAlign = 'center';
            ctx.fillStyle = '#f43f5e';
            ctx.font = '900 18px DynaPuff, Outfit, sans-serif';
            ctx.fillText('🍣 KAITEN SUSHI BAR • TAP PLATES OR KEYS 1–5', BELT.x + BELT.w / 2, BELT.y + BELT.h / 2 + 6);
            ctx.restore();

            // Highlight plates wanted by any customer + draw all plates
            const wantedSet = new Set();
            for (const s of seats) if (s && s.happyT <= 0) for (const w of s.wants) wantedSet.add(w);

            for (const pl of plates) {
                const pt = beltPoint(pl.t);
                const sx = pl.shake > 0 ? Math.sin(clock * 65) * 5 : 0;
                if (wantedSet.has(pl.dish)) {
                    ctx.save();
                    ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
                    ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.ellipse(pt.x + sx, pt.y + 3, 28, 19, 0, 0, Math.PI * 2); ctx.stroke();
                    ctx.restore();
                }
                drawDish(ctx, pl.dish, pt.x + sx, pt.y, 1.02, true);
            }

            // Flying plates
            for (const f of flying) {
                const fx = lerp(f.sx, f.tx, f.t);
                const fy = lerp(f.sy, f.ty, f.t) - Math.sin(f.t * Math.PI) * 65;
                drawDish(ctx, f.dish, fx, fy, 1.05, true);
            }

            // Chef Refill Bell button on right
            ctx.save();
            ctx.fillStyle = bellCd > 0 ? '#334155' : '#f59e0b';
            ctx.strokeStyle = bellCd > 0 ? '#64748b' : '#fef08a';
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(BELL_BTN.x, BELL_BTN.y, BELL_BTN.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.textAlign = 'center';
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 18px Outfit, sans-serif';
            ctx.fillText('🔔', BELL_BTN.x, BELL_BTN.y - 2);
            ctx.font = '800 10px Outfit, sans-serif';
            ctx.fillText(bellCd > 0 ? `${Math.ceil(bellCd)}s` : 'REFILL', BELL_BTN.x, BELL_BTN.y + 18);
            ctx.restore();

            // Key legend strip at very bottom
            ctx.fillStyle = 'rgba(15,23,42,0.75)';
            ctx.fillRect(0, H - 24, W, 24);
            ctx.font = '700 11px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#cbd5e1';
            ctx.fillText('KEYS: [1] Salmon  [2] Tuna Roll  [3] Tempura  [4] Dragon  [5] Tea  •  [SPACE] Refill Bell', W / 2, H - 8);

            drawParticles(ctx, particles);
            drawPopups(ctx, popups);
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
            ctx.restore();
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

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; served = 0; combo = 0; lives = 3;
            flying = []; particles = []; popups = []; bellCd = 0; shakeT = 0;
            for (let i = 0; i < 4; i++) spawnCustomer(i);
            seedPlates();
            setPauseBtn(ID, false);
            setElText(ID + '-status', '🍣 Tap matching plates on the conveyor belt to feed hungry Cubies & 👑 VIP Chefs!');
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            setPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                draw('⏸️ SUSHI BAR PAUSED', 'Press Pause or tap screen to resume serving!', '#facc15');
            } else {
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function renderIdle() {
            if (plates.length === 0) {
                for (let i = 0; i < 4; i++) spawnCustomer(i);
                seedPlates();
            }
            updateHud();
            draw('🍣 CONVEYOR SUSHI RUSH!', 'Tap moving sushi plates (or keys 1–5) to serve hungry Cubies & VIP Golden Chefs!', '#f43f5e');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (dist(pt.x, pt.y, BELL_BTN.x, BELL_BTN.y) <= BELL_BTN.r + 6) {
                triggerBell();
                return;
            }
            let bestIdx = -1, bestD = 36;
            for (let i = 0; i < plates.length; i++) {
                const pos = beltPoint(plates[i].t);
                const d = dist(pt.x, pt.y, pos.x, pos.y);
                if (d < bestD) { bestD = d; bestIdx = i; }
            }
            if (bestIdx !== -1) servePlate(bestIdx);
        });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.key === ' ') {
                e.preventDefault();
                if (!active) start();
                else triggerBell();
                return;
            }
            const idx = ['1', '2', '3', '4', '5'].indexOf(e.key);
            if (idx !== -1 && active && !paused) {
                e.preventDefault();
                const dishId = DISHES[idx].id;
                const pi = plates.findIndex(p => p.dish === dishId);
                if (pi !== -1) servePlate(pi);
                else playTone(160, 0.1, 'sawtooth', 0.08);
            }
        });

        bindPanelButtons(ID, start, togglePause);
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 3: 🍋 TYCOON STAND EMPIRE (lemonade)
    // 14-day business sim! Check Weather, set Price, stock Lemons/Ice, buy Upgrades & watch Cubies buy!
    // =========================================================================
    (function initLemonadeGame() {
        const ID = 'lemonade';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_lemonade_best';

        const WEATHERS = [
            { id: 'heat',   name: '🔥 Heatwave', sky1: '#fb923c', sky2: '#fde047', demand: 1.55, idealPrice: 3.00, iceBonus: true,  hint: 'Huge crowd! High price & Ice!' },
            { id: 'sunny',  name: '☀️ Sunny',    sky1: '#0284c7', sky2: '#7dd3fc', demand: 1.15, idealPrice: 2.25, iceBonus: false, hint: 'Great day for steady sales!' },
            { id: 'cloudy', name: '⛅ Cloudy',   sky1: '#475569', sky2: '#94a3b8', demand: 0.85, idealPrice: 1.75, iceBonus: false, hint: 'Fair crowd — keep price fair!' },
            { id: 'rain',   name: '🌧️ Rainy',    sky1: '#1e293b', sky2: '#475569', demand: 0.55, idealPrice: 1.25, iceBonus: false, hint: 'Low crowd — lower price or Neon Sign!' }
        ];

        const UPGRADES = [
            { id: 'neon',    name: '💡 Neon Sign',   cost: 45,  desc: '+35% Traffic' },
            { id: 'blender', name: '🌪️ Blender',     cost: 75,  desc: '+25% Price OK' },
            { id: 'mega',    name: '🏰 Mega Booth',  cost: 130, desc: '+50% Tips & +1x' }
        ];

        let active = false, paused = false, raf = null, lastTs = 0;
        let cash = 30, best = readBestScore(BEST_KEY), day = 1, targetCash = 500, endless = false;
        let lemons = 15, ice = 15, price = 2.00, reputation = 70;
        let phase = 'PREP'; // 'PREP' | 'SIM' | 'REPORT' | 'VICTORY'
        let weather = WEATHERS[1];
        let owned = { neon: false, blender: false, mega: false };
        let dayTimer = 0, dayDur = 9.5, fastMode = false;
        let daySold = 0, dayRev = 0, dayMissed = 0, dayCost = 0, totalCups = 0;
        let walkers = [], spawnWalkT = 0, particles = [], popups = [], raindrops = [];
        let clock = 0, buttons = [];

        for (let i = 0; i < 45; i++) {
            raindrops.push({ x: Math.random() * 425, y: Math.random() * H, len: 10 + Math.random() * 10 });
        }

        function rollWeather() {
            const r = Math.random();
            if (day === 1) return WEATHERS[1];
            if (r < 0.28) return WEATHERS[0];
            if (r < 0.62) return WEATHERS[1];
            if (r < 0.84) return WEATHERS[2];
            return WEATHERS[3];
        }

        function updateHud() {
            const scoreVal = Math.round(cash);
            setElText(ID + '-score', '$' + scoreVal);
            setElText(ID + '-stat2', endless ? `Day ${day} (∞)` : `Day ${day}/14`);
            setElText(ID + '-stat3', `⭐ ${Math.round(reputation)}% • ${totalCups}🥤`);
            setElText(ID + '-best', '$' + best);
        }

        function startDaySim() {
            if (phase !== 'PREP') return;
            if (lemons <= 0) {
                spawnPopup(popups, 220, 260, 'Buy Lemons first!', '#f87171', 18);
                playTone(170, 0.16, 'sawtooth', 0.12);
                return;
            }
            phase = 'SIM';
            dayTimer = 0;
            daySold = 0; dayRev = 0; dayMissed = 0;
            walkers = [];
            spawnWalkT = 0.25;
            playChord([440, 554, 659], 0.24, 'triangle', 0.12);
            setElText(ID + '-status', `🍋 Day ${day} OPEN! Watch Cubies visit your stand (${weather.name})!`);
        }

        function nextMorning() {
            // Unmelted ice disappears overnight
            const melted = ice;
            ice = 0;
            best = saveBestScore(BEST_KEY, Math.round(cash), ID + '-best');
            if (!endless && day >= 14) {
                if (cash >= targetCash) {
                    phase = 'VICTORY';
                    safeConfetti(40);
                    safeCoins(35, '🍋 Lemonade Tycoon Champion!', ID, false);
                    playChord([523, 659, 784, 1046], 0.45, 'triangle', 0.14);
                    setElText(ID + '-status', `🏆 EMPIRE BUILT! Finished Day 14 with $${cash.toFixed(0)}! Click Endless Mode to keep growing!`);
                    updateHud();
                    return;
                } else {
                    active = false;
                    if (raf) cancelAnimationFrame(raf);
                    const coins = Math.max(5, Math.floor(cash / 25));
                    safeCoins(coins, '🍋 Tycoon Run Bonus!', ID, false);
                    safeSfx('gameover');
                    draw('🍋 14 DAYS COMPLETE!', `Final Cash: $${cash.toFixed(0)} (Goal $${targetCash}) • Best $${best} • Tap to play again!`, '#facc15');
                    return;
                }
            }
            day++;
            weather = rollWeather();
            dayCost = 0;
            phase = 'PREP';
            walkers = [];
            if (melted > 0) spawnPopup(popups, 220, 310, `💧 ${melted} ice melted overnight`, '#38bdf8', 13);
            setElText(ID + '-status', `☀️ Day ${day} Forecast: ${weather.name} — ${weather.hint}`);
            updateHud();
        }

        function spawnWalker() {
            const fromLeft = Math.random() < 0.5;
            const palettes = [
                ['#38bdf8', '#facc15', '#22c55e', '#f43f5e'],
                ['#ec4899', '#a855f7', '#fde047', '#38bdf8'],
                ['#fb923c', '#22c55e', '#facc15', '#60a5fa']
            ];
            walkers.push({
                x: fromLeft ? -25 : 445,
                y: 378 + (Math.random() - 0.5) * 34,
                dir: fromLeft ? 1 : -1,
                spd: 72 + Math.random() * 44,
                stopX: 165 + Math.random() * 95,
                state: 'WALK_IN',
                waitT: 0,
                bubble: '',
                bubbleCol: '#ffffff',
                palette: palettes[Math.floor(Math.random() * palettes.length)]
            });
        }

        function handleCustomerDecision(w) {
            if (lemons <= 0) {
                w.bubble = '😢 Sold out!';
                w.bubbleCol = '#f87171';
                dayMissed++;
                reputation = clamp(reputation - 3, 20, 100);
                return;
            }
            const hasIce = ice > 0;
            const qualityBoost = (owned.blender ? 0.55 : 0) + (owned.mega ? 0.45 : 0) + (reputation - 60) * 0.012 + (hasIce ? (weather.iceBonus ? 0.55 : 0.25) : -0.45);
            const maxWilling = weather.idealPrice + qualityBoost + (Math.random() - 0.35) * 0.85;

            if (price <= maxWilling) {
                lemons--;
                if (hasIce) ice--;
                const tip = owned.mega ? Math.round((0.5 + Math.random() * 0.75) * 100) / 100 : (hasIce && weather.iceBonus ? 0.25 : 0);
                const earned = price + tip;
                cash = Math.round((cash + earned) * 100) / 100;
                dayRev += earned;
                daySold++;
                totalCups++;
                reputation = clamp(reputation + (hasIce ? 1.5 : 0.4), 20, 100);
                w.bubble = tip > 0 ? `😋 +$${earned.toFixed(2)}!` : `🍋 +$${price.toFixed(2)}`;
                w.bubbleCol = '#4ade80';
                spawnParticles(particles, w.x, w.y - 22, ['#fde047', '#4ade80', '#ffffff'], 8, 110, 3.5, 0.45);
                spawnPopup(popups, w.x, w.y - 36, `+$${earned.toFixed(2)}`, '#fde047', 14);
                playTone(580 + Math.random() * 140, 0.08, 'triangle', 0.1, 880);
                best = saveBestScore(BEST_KEY, Math.round(cash), ID + '-best');
            } else {
                w.bubble = !hasIce && weather.iceBonus ? '🥵 Need Ice!' : '💸 Pricey!';
                w.bubbleCol = '#fb923c';
                dayMissed++;
                reputation = clamp(reputation - 1.2, 20, 100);
                playTone(230, 0.07, 'sine', 0.06, 175);
            }
            updateHud();
        }

        function update(dt) {
            clock += dt;
            if (weather.id === 'rain') {
                for (const r of raindrops) {
                    r.y += 380 * dt;
                    r.x -= 65 * dt;
                    if (r.y > H) { r.y = -15; r.x = Math.random() * 440; }
                }
            }

            if (phase === 'SIM') {
                const simDt = dt * (fastMode ? 2.1 : 1);
                dayTimer += simDt;
                const trafficMult = weather.demand * (owned.neon ? 1.35 : 1) * (owned.mega ? 1.3 : 1) * (0.75 + reputation / 160);
                spawnWalkT -= simDt;
                if (spawnWalkT <= 0 && dayTimer < dayDur - 1.2) {
                    spawnWalker();
                    spawnWalkT = clamp(0.95 / trafficMult, 0.18, 1.45);
                }

                for (let i = walkers.length - 1; i >= 0; i--) {
                    const w = walkers[i];
                    if (w.state === 'WALK_IN') {
                        w.x += w.dir * w.spd * simDt;
                        if ((w.dir > 0 && w.x >= w.stopX) || (w.dir < 0 && w.x <= w.stopX)) {
                            w.state = 'BUY';
                            w.waitT = owned.blender ? 0.32 : 0.55;
                            handleCustomerDecision(w);
                        }
                    } else if (w.state === 'BUY') {
                        w.waitT -= simDt;
                        if (w.waitT <= 0) w.state = 'WALK_OUT';
                    } else {
                        w.x += w.dir * w.spd * 1.15 * simDt;
                        if (w.x < -50 || w.x > 460) walkers.splice(i, 1);
                    }
                }

                if (dayTimer >= dayDur && walkers.length === 0) {
                    phase = 'REPORT';
                    const coins = Math.min(12, Math.floor(daySold / 4));
                    if (coins > 0) safeCoins(coins, `🍋 Day ${day} Sales!`, ID, true);
                    playChord([523, 659, 784], 0.3, 'triangle', 0.12);
                    setElText(ID + '-status', `📊 Day ${day} Done! Sold ${daySold} cups for $${dayRev.toFixed(2)}! Tap NEXT DAY!`);
                    updateHud();
                }
            }

            updateParticles(particles, dt);
            updatePopups(popups, dt);
        }

        function addBtn(id, x, y, w, h, label, sub, fill, stroke, enabled, onClick) {
            buttons.push({ id, x, y, w, h, enabled, onClick });
            ctx.save();
            ctx.fillStyle = enabled ? fill : '#1e293b';
            ctx.strokeStyle = enabled ? stroke : '#475569';
            ctx.lineWidth = 2;
            rRect(ctx, x, y, w, h, 10);
            ctx.fill(); ctx.stroke();
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = enabled ? '#ffffff' : '#64748b';
            ctx.font = sub ? '900 12px Outfit, sans-serif' : '900 13px Outfit, sans-serif';
            ctx.fillText(label, x + w / 2, sub ? y + h * 0.36 : y + h / 2);
            if (sub) {
                ctx.font = '700 10px Outfit, sans-serif';
                ctx.fillStyle = enabled ? '#fde047' : '#64748b';
                ctx.fillText(sub, x + w / 2, y + h * 0.72);
            }
            ctx.restore();
        }

        function drawStandScene() {
            const sceneW = 420;
            // Sky gradient
            const sky = ctx.createLinearGradient(0, 0, 0, 320);
            sky.addColorStop(0, weather.sky1);
            sky.addColorStop(1, weather.sky2);
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, sceneW, 330);

            // Sun or clouds
            if (weather.id === 'sunny' || weather.id === 'heat') {
                const sunR = weather.id === 'heat' ? 38 : 28;
                ctx.fillStyle = weather.id === 'heat' ? 'rgba(254,240,138,0.4)' : 'rgba(254,240,138,0.25)';
                ctx.beginPath(); ctx.arc(64, 62, sunR + 12 + Math.sin(clock * 4) * 3, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fde047';
                ctx.beginPath(); ctx.arc(64, 62, sunR, 0, Math.PI * 2); ctx.fill();
            } else {
                ctx.fillStyle = 'rgba(226,232,240,0.65)';
                for (let cx = 65; cx <= 350; cx += 115) {
                    const ox = Math.sin(clock * 0.5 + cx) * 14;
                    ctx.beginPath();
                    ctx.arc(cx + ox, 66, 22, 0, Math.PI * 2);
                    ctx.arc(cx + ox + 22, 60, 26, 0, Math.PI * 2);
                    ctx.arc(cx + ox + 44, 68, 20, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            // Grass & Sidewalk & Street
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(0, 300, sceneW, 60);
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(0, 355, sceneW, 70);
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
            for (let sx = 0; sx < sceneW; sx += 70) {
                ctx.beginPath(); ctx.moveTo(sx, 355); ctx.lineTo(sx, 425); ctx.stroke();
            }
            ctx.fillStyle = '#334155';
            ctx.fillRect(0, 425, sceneW, H - 425);
            ctx.fillStyle = '#facc15';
            for (let dx = 18; dx < sceneW; dx += 54) ctx.fillRect(dx, 450, 28, 5);

            // Background trees
            for (const tx of [42, 372]) {
                if (window.CubeProps && window.CubeProps.draw(ctx, 'tree', tx, 258, 122, { shadow: 0.42 })) continue;
                ctx.fillStyle = '#78350f'; ctx.fillRect(tx - 8, 255, 16, 55);
                ctx.fillStyle = '#15803d';
                ctx.beginPath(); ctx.arc(tx, 240, 32, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#22c55e';
                ctx.beginPath(); ctx.arc(tx - 10, 232, 22, 0, Math.PI * 2); ctx.fill();
            }

            // Lemonade Stand!
            const sx = 210, sw = owned.mega ? 194 : 146;
            const sy = 250;

            // Vendor Cubie behind counter
            drawMiniCubie(ctx, sx, sy + 20 + Math.sin(clock * 4) * 2, 38, { useSkin: true, stickers: ['#fde047', '#f59e0b', '#22c55e', '#fde047'] });

            // Wooden poles
            ctx.fillStyle = owned.mega ? '#f59e0b' : '#92400e';
            ctx.fillRect(sx - sw / 2 + 8, sy - 42, 10, 128);
            ctx.fillRect(sx + sw / 2 - 18, sy - 42, 10, 128);

            // Striped Awning
            const stripes = 6;
            const stW = (sw + 16) / stripes;
            for (let i = 0; i < stripes; i++) {
                ctx.fillStyle = i % 2 === 0 ? (owned.mega ? '#f59e0b' : '#ef4444') : '#fef9c3';
                ctx.fillRect(sx - sw / 2 - 8 + i * stW, sy - 54, stW + 1, 26);
                ctx.beginPath();
                ctx.arc(sx - sw / 2 - 8 + i * stW + stW / 2, sy - 28, stW / 2, 0, Math.PI);
                ctx.fill();
            }

            // Neon Sign upgrade!
            if (owned.neon) {
                const glow = 0.65 + 0.35 * Math.sin(clock * 10);
                ctx.save();
                ctx.fillStyle = '#0f172a';
                ctx.strokeStyle = `rgba(34, 211, 238, ${glow})`;
                ctx.lineWidth = 3;
                rRect(ctx, sx - 76, sy - 92, 152, 30, 10);
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fde047';
                ctx.font = '900 13px DynaPuff, Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('⚡ ICE COLD LEMONADE!', sx, sy - 72);
                ctx.restore();
            }

            // Stand Counter Box
            ctx.fillStyle = owned.mega ? '#fef08a' : '#d97706';
            ctx.strokeStyle = '#78350f'; ctx.lineWidth = 3;
            rRect(ctx, sx - sw / 2, sy + 36, sw, 68, 8);
            ctx.fill(); ctx.stroke();

            // Front Sign on Stand
            ctx.fillStyle = '#fef9c3';
            rRect(ctx, sx - 56, sy + 50, 112, 40, 8);
            ctx.fill();
            ctx.fillStyle = '#b45309';
            ctx.font = '900 13px DynaPuff, Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`🍋 $${price.toFixed(2)}`, sx, sy + 67);
            ctx.fillStyle = '#15803d';
            ctx.font = '800 10px Outfit, sans-serif';
            ctx.fillText(owned.mega ? 'MEGA EMPIRE' : 'FRESH SQUEEZED', sx, sy + 82);

            // Pitcher + Blender on counter
            const P = window.CubeProps;
            if (P) { P.draw(ctx, 'lemon', sx - 24, sy + 29, 19); P.draw(ctx, 'lemon', sx - 38 + (owned.blender ? -26 : 0), sy + 30, 19, { flip: true }); }
            if (!(P && P.draw(ctx, 'lemonjug', sx + 45, sy + 20, 36))) {
                ctx.fillStyle = 'rgba(254, 240, 138, 0.9)';
                ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 2;
                rRect(ctx, sx + 32, sy + 12, 22, 24, 5); ctx.fill(); ctx.stroke();
            }
            if (owned.blender && !(P && P.draw(ctx, 'blender', sx - 46 + Math.sin(clock * 40) * 0.6, sy + 17, 42))) {
                ctx.fillStyle = '#38bdf8';
                rRect(ctx, sx - 54, sy + 6, 20, 30, 5); ctx.fill();
                ctx.fillStyle = '#facc15';
                ctx.fillRect(sx - 50, sy + 14 + Math.sin(clock * 25) * 2, 12, 12);
            }

            // Walking Cubie customers
            for (const w of walkers) {
                const hop = w.state === 'BUY' ? 0 : Math.abs(Math.sin(clock * 11 + w.stopX)) * -5;
                drawMiniCubie(ctx, w.x, w.y + hop, 32, { stickers: w.palette, lookX: w.dir * 2 });
                if (w.bubble) {
                    ctx.save();
                    ctx.fillStyle = '#0f172a';
                    ctx.strokeStyle = w.bubbleCol; ctx.lineWidth = 2;
                    rRect(ctx, w.x - 42, w.y - 44, 84, 22, 8);
                    ctx.fill(); ctx.stroke();
                    ctx.fillStyle = w.bubbleCol;
                    ctx.font = '900 11px Outfit, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText(w.bubble, w.x, w.y - 29);
                    ctx.restore();
                }
            }

            // Rain effect
            if (weather.id === 'rain') {
                ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
                ctx.lineWidth = 1.6;
                for (const r of raindrops) {
                    ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x - 4, r.y + r.len); ctx.stroke();
                }
            }

            // Progress bar along top of scene during SIM
            ctx.fillStyle = 'rgba(15,23,42,0.82)';
            rRect(ctx, 12, 12, sceneW - 24, 34, 12); ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.font = '900 13px Outfit, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(`DAY ${day}${endless ? ' ∞' : '/14'} • ${weather.name}`, 24, 33);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#4ade80';
            ctx.fillText(`GOAL: $${targetCash}`, sceneW - 24, 33);

            if (phase === 'SIM') {
                const p = clamp(dayTimer / dayDur, 0, 1);
                ctx.fillStyle = '#1e293b';
                rRect(ctx, 18, 52, sceneW - 36, 10, 5); ctx.fill();
                ctx.fillStyle = '#facc15';
                rRect(ctx, 18, 52, Math.max(8, (sceneW - 36) * p), 10, 5); ctx.fill();
            }
        }

        function drawDashboard() {
            buttons = [];
            const px = 420, pw = W - px;
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(px, 0, pw, H);
            ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.stroke();

            // Cash & Stock Header
            ctx.fillStyle = '#1e293b';
            rRect(ctx, px + 12, 12, pw - 24, 72, 12); ctx.fill();
            ctx.textAlign = 'left';
            ctx.fillStyle = '#4ade80';
            ctx.font = '900 22px Outfit, sans-serif';
            ctx.fillText(`$${cash.toFixed(2)}`, px + 24, 42);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '700 11px Outfit, sans-serif';
            ctx.fillText(`Rep ⭐${Math.round(reputation)}%`, px + 24, 66);

            ctx.textAlign = 'right';
            ctx.fillStyle = '#fde047';
            ctx.font = '900 14px Outfit, sans-serif';
            ctx.fillText(`🍋 ${lemons}`, W - 24, 38);
            ctx.fillStyle = '#38bdf8';
            ctx.fillText(`🧊 ${ice}`, W - 24, 64);

            if (phase === 'PREP') {
                // Weather tip
                ctx.fillStyle = '#cbd5e1';
                ctx.font = '700 11px Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(weather.hint, px + pw / 2, 102);

                // Price setter
                ctx.fillStyle = '#94a3b8';
                ctx.font = '800 11px Outfit, sans-serif';
                ctx.fillText('CUP PRICE', px + pw / 2, 124);
                addBtn('p_minus', px + 16, 134, 58, 36, '− $0.25', null, '#334155', '#64748b', price > 0.5, () => {
                    price = Math.max(0.5, Math.round((price - 0.25) * 100) / 100);
                    playTone(360, 0.06, 'triangle', 0.1);
                });
                ctx.fillStyle = '#1e293b';
                rRect(ctx, px + 82, 134, pw - 164, 36, 10); ctx.fill();
                ctx.fillStyle = '#fde047';
                ctx.font = '900 18px Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(`$${price.toFixed(2)}`, px + pw / 2, 157);
                addBtn('p_plus', W - 74, 134, 58, 36, '+ $0.25', null, '#334155', '#64748b', price < 5.0, () => {
                    price = Math.min(5.0, Math.round((price + 0.25) * 100) / 100);
                    playTone(520, 0.06, 'triangle', 0.1);
                });

                // Buy Supplies
                ctx.fillStyle = '#94a3b8';
                ctx.font = '800 11px Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('BUY SUPPLIES (Ice melts overnight!)', px + pw / 2, 190);

                addBtn('l10', px + 14, 200, 132, 42, '+10 🍋 Lemons', '$6.00', '#ca8a04', '#fde047', cash >= 6, () => {
                    cash = Math.round((cash - 6) * 100) / 100; lemons += 10; dayCost += 6; playTone(620, 0.08, 'triangle', 0.11); updateHud();
                });
                addBtn('l25', px + 154, 200, 132, 42, '+25 🍋 Bulk', '$13.00', '#ca8a04', '#fde047', cash >= 13, () => {
                    cash = Math.round((cash - 13) * 100) / 100; lemons += 25; dayCost += 13; playTone(700, 0.08, 'triangle', 0.11); updateHud();
                });
                addBtn('i15', px + 14, 248, 132, 42, '+15 🧊 Ice', '$4.00', '#0284c7', '#7dd3fc', cash >= 4, () => {
                    cash = Math.round((cash - 4) * 100) / 100; ice += 15; dayCost += 4; playTone(740, 0.08, 'sine', 0.11); updateHud();
                });
                addBtn('i35', px + 154, 248, 132, 42, '+35 🧊 Bulk', '$8.00', '#0284c7', '#7dd3fc', cash >= 8, () => {
                    cash = Math.round((cash - 8) * 100) / 100; ice += 35; dayCost += 8; playTone(820, 0.08, 'sine', 0.11); updateHud();
                });

                // Upgrades
                ctx.fillStyle = '#94a3b8';
                ctx.font = '800 11px Outfit, sans-serif';
                ctx.fillText('STAND UPGRADES', px + pw / 2, 308);
                for (let i = 0; i < UPGRADES.length; i++) {
                    const u = UPGRADES[i];
                    const isOwned = owned[u.id];
                    addBtn('u_' + u.id, px + 14, 316 + i * 34, pw - 28, 30,
                        isOwned ? `✓ ${u.name} (OWNED)` : `${u.name} — $${u.cost} (${u.desc})`,
                        null,
                        isOwned ? '#14532d' : '#6d28d9',
                        isOwned ? '#4ade80' : '#c084fc',
                        !isOwned && cash >= u.cost,
                        () => {
                            cash = Math.round((cash - u.cost) * 100) / 100;
                            owned[u.id] = true;
                            reputation = clamp(reputation + 8, 20, 100);
                            playChord([523, 659, 784], 0.25, 'triangle', 0.12);
                            spawnParticles(particles, 210, 240, ['#fde047', '#c084fc', '#38bdf8'], 20, 180, 5, 0.65);
                            updateHud();
                        }
                    );
                }

                // OPEN DAY button
                addBtn('open_day', px + 14, H - 54, pw - 28, 44, '▶ OPEN DAY!', 'Start selling (Space)', '#16a34a', '#86efac', true, startDaySim);
            } else if (phase === 'SIM') {
                ctx.fillStyle = '#e2e8f0';
                ctx.font = '900 16px Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('🏪 STAND OPEN!', px + pw / 2, 130);

                ctx.fillStyle = '#1e293b';
                rRect(ctx, px + 16, 150, pw - 32, 130, 12); ctx.fill();
                ctx.font = '800 14px Outfit, sans-serif';
                ctx.fillStyle = '#4ade80';
                ctx.fillText(`Cups Sold: ${daySold}`, px + pw / 2, 182);
                ctx.fillStyle = '#fde047';
                ctx.fillText(`Today's Sales: $${dayRev.toFixed(2)}`, px + pw / 2, 214);
                ctx.fillStyle = '#fb923c';
                ctx.fillText(`Walked Away: ${dayMissed}`, px + pw / 2, 246);

                addBtn('speed', px + 16, 304, pw - 32, 46, fastMode ? '⚡ 2× SPEED: ON' : '🐢 1× SPEED (Tap for 2×)', null, fastMode ? '#d97706' : '#334155', '#fde047', true, () => {
                    fastMode = !fastMode;
                    playTone(fastMode ? 760 : 420, 0.08, 'triangle', 0.1);
                });
            } else if (phase === 'REPORT') {
                ctx.fillStyle = '#fde047';
                ctx.font = '900 18px DynaPuff, Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(`📊 DAY ${day} REPORT`, px + pw / 2, 122);

                const profit = dayRev - dayCost;
                ctx.fillStyle = '#1e293b';
                rRect(ctx, px + 16, 142, pw - 32, 178, 12); ctx.fill();
                ctx.font = '800 14px Outfit, sans-serif';
                ctx.fillStyle = '#e2e8f0';
                ctx.fillText(`Cups Sold: ${daySold}`, px + pw / 2, 174);
                ctx.fillStyle = '#4ade80';
                ctx.fillText(`Revenue: +$${dayRev.toFixed(2)}`, px + pw / 2, 204);
                ctx.fillStyle = '#f87171';
                ctx.fillText(`Supplies: -$${dayCost.toFixed(2)}`, px + pw / 2, 234);
                ctx.fillStyle = profit >= 0 ? '#fde047' : '#f87171';
                ctx.font = '900 17px Outfit, sans-serif';
                ctx.fillText(`Net Profit: ${profit >= 0 ? '+' : ''}$${profit.toFixed(2)}`, px + pw / 2, 272);
                ctx.fillStyle = '#94a3b8';
                ctx.font = '700 11px Outfit, sans-serif';
                ctx.fillText(`Walked away: ${dayMissed} • Ice left melts`, px + pw / 2, 302);

                addBtn('next_day', px + 16, 354, pw - 32, 52, day >= 14 && !endless ? '🏆 FINISH DAY 14!' : `☀️ START DAY ${day + 1}`, 'Press Space or Click', '#2563eb', '#93c5fd', true, nextMorning);
            } else if (phase === 'VICTORY') {
                ctx.fillStyle = '#fde047';
                ctx.font = '900 20px DynaPuff, Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('🏆 TYCOON VICTORY!', px + pw / 2, 134);
                ctx.fillStyle = '#4ade80';
                ctx.font = '900 24px Outfit, sans-serif';
                ctx.fillText(`$${cash.toFixed(2)}`, px + pw / 2, 176);
                ctx.fillStyle = '#cbd5e1';
                ctx.font = '700 13px Outfit, sans-serif';
                ctx.fillText(`You beat the $${targetCash} goal`, px + pw / 2, 212);
                ctx.fillText(`and served ${totalCups} happy Cubies!`, px + pw / 2, 234);

                addBtn('endless', px + 16, 286, pw - 32, 52, '🚀 ENDLESS EMPIRE MODE', 'Keep building your fortune!', '#9333ea', '#e879f9', true, () => {
                    endless = true;
                    targetCash = 1500;
                    nextMorning();
                });
                addBtn('new_run', px + 16, 354, pw - 32, 44, '↻ NEW 14-DAY RUN', null, '#16a34a', '#86efac', true, start);
            }
        }

        function draw(overlayTitle, overlaySub, accent) {
            drawStandScene();
            drawDashboard();
            drawParticles(ctx, particles);
            drawPopups(ctx, popups);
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

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            cash = 35; day = 1; targetCash = 500; endless = false;
            lemons = 15; ice = 15; price = 2.00; reputation = 72;
            owned = { neon: false, blender: false, mega: false };
            weather = rollWeather();
            phase = 'PREP'; dayCost = 0; totalCups = 0; fastMode = false;
            walkers = []; particles = []; popups = [];
            setPauseBtn(ID, false);
            setElText(ID + '-status', '🍋 Check the weather, set your price & supplies, then hit ▶ OPEN DAY! Beat $500 by Day 14!');
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            setPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                draw('⏸️ STAND PAUSED', 'Press Pause or tap screen to resume business!', '#facc15');
            } else {
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function renderIdle() {
            updateHud();
            draw('🍋 TYCOON STAND EMPIRE!', 'Set price, buy Lemons/Ice & Upgrades, open each day & reach $500+ in 14 days!', '#facc15');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            const pt = getCanvasPoint(canvas, e);
            for (const b of buttons) {
                if (b.enabled && pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
                    b.onClick();
                    return;
                }
            }
        });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                if (!active) { start(); return; }
                if (phase === 'PREP') startDaySim();
                else if (phase === 'REPORT') nextMorning();
                else if (phase === 'SIM') fastMode = !fastMode;
            }
            if (phase === 'PREP' && active && !paused) {
                if (e.key === 'ArrowLeft') { e.preventDefault(); price = Math.max(0.5, Math.round((price - 0.25) * 100) / 100); }
                if (e.key === 'ArrowRight') { e.preventDefault(); price = Math.min(5.0, Math.round((price + 0.25) * 100) / 100); }
                if (e.key === 'l' || e.key === 'L') { if (cash >= 6) { cash = Math.round((cash - 6) * 100) / 100; lemons += 10; dayCost += 6; playTone(620, 0.08); updateHud(); } }
                if (e.key === 'i' || e.key === 'I') { if (cash >= 4) { cash = Math.round((cash - 4) * 100) / 100; ice += 15; dayCost += 4; playTone(740, 0.08); updateHud(); } }
            }
        });

        bindPanelButtons(ID, start, togglePause);
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 4: 🚜 SPEED HARVEST FARM (farm)
    // 4x4 glowing plots! Plant -> Turbo-Water -> Harvest to fill Truck Orders + Golden Sprinkler!
    // =========================================================================
    (function initFarmGame() {
        const ID = 'farm';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_farm_best';

        const CROP3D = { corn: 'corn', berry: 'strawberry', pumpkin: 'pumpkin' };
        const CROPS = [
            { id: 'corn',    name: 'Corn',    icon: '🌽', grow: 3.0, pts: 20, col: '#facc15', key: '1' },
            { id: 'berry',   name: 'Berry',   icon: '🍓', grow: 4.5, pts: 35, col: '#f43f5e', key: '2' },
            { id: 'pumpkin', name: 'Pumpkin', icon: '🎃', grow: 6.2, pts: 60, col: '#f97316', key: '3' }
        ];

        const GRID_X = 24, GRID_Y = 92, CELL = 88, GAP = 10;
        const SPRINKLER_BTN = { x: 320, y: 18, w: 122, h: 58 };

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), ordersFilled = 0, combo = 0;
        let timeLeft = 75, selectedSeed = 0, sprinklerCharge = 0, sprinklerAnim = 0;
        let plots = [], orders = [], flyingCrops = [], particles = [], popups = [];
        let dragging = false, clock = 0, truckOffset = 0, truckAnim = 0;
        let cursorIdx = 0;

        function makeOrder(slotIdx) {
            const tier = Math.min(4, Math.floor(ordersFilled / 2));
            const reqs = [];
            const typesCount = tier >= 1 ? 2 : 1;
            const picked = new Set();
            for (let i = 0; i < typesCount; i++) {
                let c = CROPS[Math.floor(Math.random() * CROPS.length)];
                while (picked.has(c.id)) c = CROPS[Math.floor(Math.random() * CROPS.length)];
                picked.add(c.id);
                const need = 1 + Math.floor(Math.random() * (2 + Math.min(2, tier)));
                reqs.push({ id: c.id, need, have: 0 });
            }
            const totalItems = reqs.reduce((s, r) => s + r.need, 0);
            return {
                slotIdx,
                reqs,
                reward: 85 + totalItems * 32 + tier * 20,
                bonusSec: 6 + Math.min(5, totalItems),
                flash: 0
            };
        }

        function resetPlots() {
            plots = [];
            for (let r = 0; r < 4; r++) {
                for (let c = 0; c < 4; c++) {
                    plots.push({
                        idx: r * 4 + c,
                        x: GRID_X + c * (CELL + GAP),
                        y: GRID_Y + r * (CELL + GAP),
                        state: 'EMPTY', // 'EMPTY' | 'GROWING' | 'RIPE'
                        cropIdx: 0,
                        progress: 0,
                        watered: false,
                        bounce: 0
                    });
                }
            }
        }

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `${ordersFilled} Trucks • 🔥${combo}`);
            setElText(ID + '-stat3', `⏱️ ${Math.ceil(timeLeft)}s`);
            setElText(ID + '-best', best);
        }

        function triggerSprinkler() {
            if (!active || paused || sprinklerCharge < 100) return;
            sprinklerCharge = 0;
            sprinklerAnim = 1.1;
            let boosted = 0;
            for (const p of plots) {
                if (p.state === 'EMPTY') {
                    // Auto-plant needed crop!
                    let neededId = CROPS[selectedSeed].id;
                    for (const o of orders) {
                        const r = o.reqs.find(req => req.have < req.need);
                        if (r) { neededId = r.id; break; }
                    }
                    p.cropIdx = Math.max(0, CROPS.findIndex(c => c.id === neededId));
                    p.state = 'RIPE';
                    p.progress = 1;
                    p.watered = true;
                    p.bounce = 1;
                    boosted++;
                } else if (p.state === 'GROWING') {
                    p.state = 'RIPE';
                    p.progress = 1;
                    p.watered = true;
                    p.bounce = 1;
                    boosted++;
                }
            }
            playChord([523, 659, 784, 1046, 1318], 0.45, 'triangle', 0.14);
            spawnParticles(particles, GRID_X + 190, GRID_Y + 190, ['#fde047', '#38bdf8', '#4ade80', '#f472b6'], 40, 260, 5, 0.85);
            spawnPopup(popups, GRID_X + 190, GRID_Y + 160, `🌈 GOLDEN SPRINKLER! (${boosted} RIPE!)`, '#fde047', 20);
            setElText(ID + '-status', '🌈 GOLDEN SPRINKLER BLAST! Swipe or click all glowing ripe crops to harvest!');
        }

        function interactPlot(p, isDrag) {
            if (!active || paused || !p) return;
            const cx = p.x + CELL / 2, cy = p.y + CELL / 2;

            if (p.state === 'EMPTY') {
                p.state = 'GROWING';
                p.cropIdx = selectedSeed;
                p.progress = 0;
                p.watered = false;
                p.bounce = 0.8;
                spawnParticles(particles, cx, cy, ['#78350f', '#a16207', '#4ade80'], 7, 90, 3.5, 0.35);
                playTone(320 + selectedSeed * 70, 0.08, 'triangle', 0.11, 420);
            } else if (p.state === 'GROWING') {
                if (!p.watered) {
                    p.watered = true;
                    p.progress = Math.min(0.98, p.progress + 0.22);
                    p.bounce = 0.8;
                    spawnParticles(particles, cx, cy, ['#38bdf8', '#7dd3fc', '#ffffff'], 12, 120, 3.5, 0.45);
                    spawnPopup(popups, cx, cy - 22, '💧 2.2× BOOST!', '#38bdf8', 12);
                    playTone(620, 0.1, 'sine', 0.12, 920);
                } else if (!isDrag) {
                    // Extra tap gives a small turbo tap nudge!
                    p.progress = Math.min(1, p.progress + 0.12);
                    p.bounce = 0.4;
                    spawnParticles(particles, cx, cy, ['#7dd3fc'], 4, 70, 2.5, 0.25);
                    playTone(760, 0.05, 'sine', 0.07);
                }
            } else if (p.state === 'RIPE') {
                const crop = CROPS[p.cropIdx];
                p.state = 'EMPTY';
                p.progress = 0;
                p.watered = false;
                p.bounce = 1;
                combo++;
                sprinklerCharge = Math.min(100, sprinklerCharge + 10);
                const pts = crop.pts + Math.min(40, combo * 3);
                score += pts;
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                spawnParticles(particles, cx, cy, [crop.col, '#fde047', '#ffffff'], 14, 155, 4.5, 0.5);
                spawnPopup(popups, cx, cy - 20, `${crop.icon} +${pts}`, '#fde047', 15);
                playTone(540 + (combo % 8) * 55, 0.11, 'triangle', 0.13, 820);

                // Auto-route to matching truck order!
                let targetOrder = null, targetReq = null;
                for (const o of orders) {
                    const req = o.reqs.find(r => r.id === crop.id && r.have < r.need);
                    if (req) { targetOrder = o; targetReq = req; break; }
                }

                if (targetOrder && targetReq) {
                    targetReq.have++;
                    targetOrder.flash = 0.35;
                    const oy = 112 + targetOrder.slotIdx * 102;
                    flyingCrops.push({ sx: cx, sy: cy, tx: 580, ty: oy + 32, t: 0, icon: crop.icon });

                    // Check if entire order complete!
                    if (targetOrder.reqs.every(r => r.have >= r.need)) {
                        ordersFilled++;
                        score += targetOrder.reward;
                        timeLeft = Math.min(99, timeLeft + targetOrder.bonusSec);
                        sprinklerCharge = Math.min(100, sprinklerCharge + 22);
                        truckAnim = 1;
                        best = saveBestScore(BEST_KEY, score, ID + '-best');
                        spawnParticles(particles, 580, oy + 32, ['#4ade80', '#fde047', '#38bdf8'], 24, 210, 5, 0.7);
                        spawnPopup(popups, 580, oy + 12, `🚜 +${targetOrder.reward} & +${targetOrder.bonusSec}s!`, '#4ade80', 17);
                        playChord([523, 659, 784, 1046], 0.32, 'triangle', 0.13);
                        safeCoins(6, '🚜 Truck Order Delivered!', ID, true);
                        if (ordersFilled % 3 === 0) safeConfetti(16);
                        orders[targetOrder.slotIdx] = makeOrder(targetOrder.slotIdx);
                        setElText(ID + '-status', `🚜 Order #${ordersFilled} delivered! +${targetOrder.bonusSec}s Market Time added!`);
                    }
                }
                updateHud();
            }
        }

        function endGame() {
            active = false; paused = false;
            if (raf) cancelAnimationFrame(raf);
            best = saveBestScore(BEST_KEY, score, ID + '-best');
            const coins = Math.floor(score / 110);
            if (coins > 0) safeCoins(coins, '🚜 Speed Harvest Payout!', ID, false);
            setElText(ID + '-status', `🚜 Market Closed! Filled ${ordersFilled} Truck Orders • Score ${score}!`);
            safeSfx('gameover');
            updateHud();
            draw('🚜 MARKET CLOSED!', `Orders Filled: ${ordersFilled} • Score ${score} • Best ${best} • Tap or START!`, '#22c55e');
        }

        function update(dt) {
            clock += dt;
            timeLeft -= dt;
            if (timeLeft <= 0) {
                timeLeft = 0;
                endGame();
                return;
            }
            if (sprinklerAnim > 0) sprinklerAnim = Math.max(0, sprinklerAnim - dt);
            if (truckAnim > 0) {
                truckAnim = Math.max(0, truckAnim - dt * 1.4);
                truckOffset = Math.sin(truckAnim * Math.PI) * 120;
            } else {
                truckOffset = 0;
            }

            for (const p of plots) {
                if (p.bounce > 0) p.bounce = Math.max(0, p.bounce - dt * 4);
                if (p.state === 'GROWING') {
                    const crop = CROPS[p.cropIdx];
                    const mult = p.watered ? 2.25 : 1.0;
                    p.progress += (dt * mult) / crop.grow;
                    if (p.progress >= 1) {
                        p.progress = 1;
                        p.state = 'RIPE';
                        p.bounce = 1;
                        playTone(880, 0.06, 'sine', 0.06);
                    }
                }
            }

            for (const o of orders) {
                if (o.flash > 0) o.flash = Math.max(0, o.flash - dt);
            }
            for (let i = flyingCrops.length - 1; i >= 0; i--) {
                flyingCrops[i].t += dt * 4.5;
                if (flyingCrops[i].t >= 1) flyingCrops.splice(i, 1);
            }

            updateParticles(particles, dt);
            updatePopups(popups, dt);
            updateHud();
        }

        function draw(overlayTitle, overlaySub, accent) {
            // Bright sunny meadow backdrop
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#166534');
            bg.addColorStop(0.35, '#15803d');
            bg.addColorStop(1, '#14532d');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);

            // Subtle meadow stripes
            ctx.fillStyle = 'rgba(255,255,255,0.035)';
            for (let gy = 0; gy < H; gy += 40) ctx.fillRect(0, gy, 456, 20);

            // Top Seed Selector Bar
            for (let i = 0; i < CROPS.length; i++) {
                const c = CROPS[i];
                const bx = 24 + i * 96, by = 18, bw = 88, bh = 58;
                const sel = selectedSeed === i;
                ctx.fillStyle = sel ? '#fef08a' : '#0f172a';
                ctx.strokeStyle = sel ? '#f59e0b' : '#475569';
                ctx.lineWidth = sel ? 3.5 : 2;
                rRect(ctx, bx, by, bw, bh, 12); ctx.fill(); ctx.stroke();
                ctx.textAlign = 'center';
                ctx.font = '24px Outfit, sans-serif';
                if (!(window.CubeProps && window.CubeProps.draw(ctx, CROP3D[c.id], bx + bw / 2, by + 20, 34))) ctx.fillText(c.icon, bx + bw / 2, by + 28);
                ctx.font = '900 11px Outfit, sans-serif';
                ctx.fillStyle = sel ? '#78350f' : '#e2e8f0';
                ctx.fillText(`[${c.key}] ${c.name}`, bx + bw / 2, by + 48);
            }

            // Golden Sprinkler Gauge / Button
            const spReady = sprinklerCharge >= 100;
            ctx.save();
            ctx.fillStyle = spReady ? '#ca8a04' : '#0f172a';
            ctx.strokeStyle = spReady ? '#fef08a' : '#38bdf8';
            ctx.lineWidth = spReady ? 3 : 2;
            rRect(ctx, SPRINKLER_BTN.x, SPRINKLER_BTN.y, SPRINKLER_BTN.w, SPRINKLER_BTN.h, 12);
            ctx.fill(); ctx.stroke();
            if (!spReady) {
                ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
                rRect(ctx, SPRINKLER_BTN.x + 3, SPRINKLER_BTN.y + 3, (SPRINKLER_BTN.w - 6) * (sprinklerCharge / 100), SPRINKLER_BTN.h - 6, 9);
                ctx.fill();
            }
            ctx.textAlign = 'center';
            ctx.fillStyle = spReady ? '#ffffff' : '#fde047';
            ctx.font = '900 12px Outfit, sans-serif';
            ctx.fillText(spReady ? '🌈 SPRINKLER!' : '💧 GOLDEN', SPRINKLER_BTN.x + SPRINKLER_BTN.w / 2, SPRINKLER_BTN.y + 24);
            ctx.font = '800 11px Outfit, sans-serif';
            ctx.fillStyle = spReady ? '#fef08a' : '#94a3b8';
            ctx.fillText(spReady ? 'TAP / SPACE' : `${Math.floor(sprinklerCharge)}%`, SPRINKLER_BTN.x + SPRINKLER_BTN.w / 2, SPRINKLER_BTN.y + 44);
            ctx.restore();

            // 4x4 Farm Plots
            for (const p of plots) {
                const cx = p.x + CELL / 2, cy = p.y + CELL / 2;
                const sc = 1 + Math.sin(p.bounce * Math.PI) * 0.1;

                ctx.save();
                ctx.translate(cx, cy);
                ctx.scale(sc, sc);
                ctx.translate(-cx, -cy);

                // Wooden border + rich soil
                ctx.fillStyle = p.watered ? '#3f200d' : '#5c3114';
                ctx.strokeStyle = p.state === 'RIPE' ? '#fde047' : (p.watered ? '#38bdf8' : '#92400e');
                ctx.lineWidth = p.state === 'RIPE' ? 3.5 : 2.5;
                rRect(ctx, p.x, p.y, CELL, CELL, 14);
                ctx.fill(); ctx.stroke();

                // Soil furrows
                ctx.strokeStyle = 'rgba(0,0,0,0.25)';
                ctx.lineWidth = 3;
                for (let fy = p.y + 18; fy <= p.y + CELL - 16; fy += 18) {
                    ctx.beginPath(); ctx.moveTo(p.x + 12, fy); ctx.lineTo(p.x + CELL - 12, fy); ctx.stroke();
                }

                if (p.state === 'EMPTY') {
                    ctx.fillStyle = 'rgba(255,255,255,0.22)';
                    ctx.font = '800 11px Outfit, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('+ PLANT', cx, cy + 4);
                } else if (p.state === 'GROWING') {
                    const crop = CROPS[p.cropIdx];
                    // Circular progress ring
                    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
                    ctx.lineWidth = 5;
                    ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2); ctx.stroke();
                    ctx.strokeStyle = p.watered ? '#38bdf8' : '#4ade80';
                    ctx.beginPath(); ctx.arc(cx, cy, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.progress); ctx.stroke();

                    // Sprout
                    ctx.font = `${Math.round(18 + p.progress * 14)}px Outfit, sans-serif`;
                    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    const young = p.progress < 0.55, big3 = young ? 26 + p.progress * 26 : 24 + p.progress * 22;
                    if (!(window.CubeProps && window.CubeProps.draw(ctx, young ? 'sprout' : CROP3D[crop.id], cx, cy, big3, { angle: Math.sin(clock * 2 + p.idx) * 0.05, shadow: 0.42 }))) ctx.fillText(young ? '🌱' : crop.icon, cx, cy);

                    if (!p.watered) {
                        ctx.fillStyle = '#38bdf8';
                        ctx.font = '900 10px Outfit, sans-serif';
                        ctx.fillText('TAP 💧', cx, p.y + CELL - 11);
                    }
                } else if (p.state === 'RIPE') {
                    const crop = CROPS[p.cropIdx];
                    const pulse = 0.5 + 0.5 * Math.sin(clock * 8 + p.idx);
                    ctx.fillStyle = `rgba(253, 224, 71, ${0.18 + pulse * 0.22})`;
                    ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.fill();
                    ctx.font = '38px Outfit, sans-serif';
                    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    if (!(window.CubeProps && window.CubeProps.draw(ctx, CROP3D[crop.id], cx, cy - 4 + Math.sin(clock * 7 + p.idx) * 2, 60, { shadow: 0.44 }))) ctx.fillText(crop.icon, cx, cy - 2 + Math.sin(clock * 7 + p.idx) * 3);
                    ctx.fillStyle = '#fde047';
                    ctx.font = '900 10px Outfit, sans-serif';
                    ctx.fillText('HARVEST!', cx, p.y + CELL - 10);
                }
                ctx.restore();
            }

            // Golden Sprinkler rotating spray visual
            if (sprinklerAnim > 0) {
                ctx.save();
                ctx.translate(GRID_X + 190, GRID_Y + 190);
                ctx.rotate(clock * 12);
                for (let k = 0; k < 6; k++) {
                    ctx.rotate(Math.PI / 3);
                    const grad = ctx.createLinearGradient(0, 0, 190, 0);
                    grad.addColorStop(0, 'rgba(253,224,71,0.9)');
                    grad.addColorStop(1, 'rgba(56,189,248,0)');
                    ctx.strokeStyle = grad;
                    ctx.lineWidth = 8;
                    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(190, 0); ctx.stroke();
                }
                ctx.restore();
            }

            // Right Market & Truck Order Board
            const rx = 456, rw = W - rx;
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(rx, 0, rw, H);
            ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(rx, 0); ctx.lineTo(rx, H); ctx.stroke();

            // Market Clock Header
            ctx.fillStyle = timeLeft <= 12 ? '#7f1d1d' : '#1e293b';
            rRect(ctx, rx + 12, 14, rw - 24, 58, 12); ctx.fill();
            ctx.textAlign = 'center';
            ctx.fillStyle = '#94a3b8';
            ctx.font = '800 11px Outfit, sans-serif';
            ctx.fillText('MARKET CLOCK (+TIME PER TRUCK!)', rx + rw / 2, 31);
            ctx.fillStyle = timeLeft <= 12 ? '#f87171' : '#fde047';
            ctx.font = '900 24px Outfit, sans-serif';
            ctx.fillText(`⏱️ ${Math.ceil(timeLeft)}s`, rx + rw / 2, 58);

            // 3 Active Truck Orders
            ctx.fillStyle = '#e2e8f0';
            ctx.font = '900 12px Outfit, sans-serif';
            ctx.fillText('🚜 TRUCK ORDERS', rx + rw / 2, 92);

            for (let i = 0; i < orders.length; i++) {
                const o = orders[i];
                const oy = 104 + i * 96;
                ctx.fillStyle = o.flash > 0 ? '#14532d' : '#1e293b';
                ctx.strokeStyle = o.flash > 0 ? '#4ade80' : '#334155';
                ctx.lineWidth = 2;
                rRect(ctx, rx + 12, oy, rw - 24, 86, 12);
                ctx.fill(); ctx.stroke();

                ctx.textAlign = 'left';
                ctx.fillStyle = '#4ade80';
                ctx.font = '900 12px Outfit, sans-serif';
                ctx.fillText(`+${o.reward} pts  •  +${o.bonusSec}s`, rx + 24, oy + 22);

                for (let ri = 0; ri < o.reqs.length; ri++) {
                    const req = o.reqs[ri];
                    const crop = CROPS.find(c => c.id === req.id);
                    const bx = rx + 24 + ri * 114;
                    const done = req.have >= req.need;
                    ctx.fillStyle = done ? 'rgba(34,197,94,0.22)' : 'rgba(15,23,42,0.75)';
                    rRect(ctx, bx, oy + 34, 104, 40, 8); ctx.fill();
                    ctx.font = '22px Outfit, sans-serif';
                    if (!(crop && window.CubeProps && window.CubeProps.draw(ctx, CROP3D[crop.id], bx + 22, oy + 54, 34))) ctx.fillText(crop ? crop.icon : '🌽', bx + 8, oy + 62);
                    ctx.font = '900 15px Outfit, sans-serif';
                    ctx.fillStyle = done ? '#4ade80' : '#f8fafc';
                    ctx.fillText(`${req.have}/${req.need}`, bx + 42, oy + 59);
                }
            }

            // Cute animated Delivery Truck at bottom-right
            const tx = rx + 42 + truckOffset, ty = H - 72;
            ctx.save();
            ctx.fillStyle = '#334155'; ctx.fillRect(rx + 8, H - 24, rw - 16, 16);
            const realTruck = !!(window.CubeProps && window.CubeProps.draw(ctx, 'truck', tx + 74, ty + 24, 150, { colors: ['#e8b21c', '#d92f2f'] }));
            if (!realTruck) {
            ctx.fillStyle = '#ef4444';
            rRect(ctx, tx, ty + 14, 108, 36, 8); ctx.fill();
            ctx.fillStyle = '#facc15';
            rRect(ctx, tx + 104, ty + 20, 44, 30, 8); ctx.fill();
            ctx.fillStyle = '#bae6fd';
            rRect(ctx, tx + 114, ty + 24, 24, 14, 4); ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(tx + 28, ty + 52, 12, 0, Math.PI * 2);
            ctx.arc(tx + 126, ty + 52, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#94a3b8';
            ctx.beginPath();
            ctx.arc(tx + 28, ty + 52, 5, 0, Math.PI * 2);
            ctx.arc(tx + 126, ty + 52, 5, 0, Math.PI * 2);
            ctx.fill();
            }
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 11px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('CUBIE FARM', tx + 54, ty + (realTruck ? 16 : 36));
            ctx.restore();

            // Flying harvested crops
            ctx.font = '26px Outfit, sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            for (const f of flyingCrops) {
                const fx = lerp(f.sx, f.tx, f.t);
                const fy = lerp(f.sy, f.ty, f.t) - Math.sin(f.t * Math.PI) * 70;
                const c3 = CROPS.find((c) => c.icon === f.icon); if (!(c3 && window.CubeProps && window.CubeProps.draw(ctx, CROP3D[c3.id], fx, fy, 40, { angle: f.t * 6 }))) ctx.fillText(f.icon, fx, fy);
            }

            drawParticles(ctx, particles);
            drawPopups(ctx, popups);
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

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; ordersFilled = 0; combo = 0;
            timeLeft = 75; selectedSeed = 0; sprinklerCharge = 0; sprinklerAnim = 0;
            flyingCrops = []; particles = []; popups = [];
            resetPlots();
            orders = [makeOrder(0), makeOrder(1), makeOrder(2)];
            setPauseBtn(ID, false);
            setElText(ID + '-status', '🚜 Click soil to Plant, click sprouts to Turbo-Water, swipe ripe crops to fill Truck Orders!');
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            setPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                draw('⏸️ FARM PAUSED', 'Press Pause or tap screen to keep harvesting!', '#facc15');
            } else {
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function renderIdle() {
            if (plots.length === 0) {
                resetPlots();
                orders = [makeOrder(0), makeOrder(1), makeOrder(2)];
            }
            updateHud();
            draw('🚜 SPEED HARVEST FARM!', 'Plant Corn/Berry/Pumpkin • Tap sprouts to Turbo-Water • Fill Truck Orders & fire Golden Sprinkler!', '#22c55e');
        }

        function plotAt(pt) {
            for (const p of plots) {
                if (pt.x >= p.x && pt.x <= p.x + CELL && pt.y >= p.y && pt.y <= p.y + CELL) return p;
            }
            return null;
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            dragging = true;
            const pt = getCanvasPoint(canvas, e);

            // Seed buttons
            for (let i = 0; i < CROPS.length; i++) {
                const bx = 24 + i * 96;
                if (pt.x >= bx && pt.x <= bx + 88 && pt.y >= 18 && pt.y <= 76) {
                    selectedSeed = i;
                    playTone(460 + i * 90, 0.08, 'triangle', 0.1);
                    return;
                }
            }
            // Golden Sprinkler button
            if (pt.x >= SPRINKLER_BTN.x && pt.x <= SPRINKLER_BTN.x + SPRINKLER_BTN.w && pt.y >= SPRINKLER_BTN.y && pt.y <= SPRINKLER_BTN.y + SPRINKLER_BTN.h) {
                triggerSprinkler();
                return;
            }
            const p = plotAt(pt);
            if (p) interactPlot(p, false);
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused || !dragging) return;
            const p = plotAt(getCanvasPoint(canvas, e));
            if (p && (p.state === 'EMPTY' || p.state === 'RIPE' || (p.state === 'GROWING' && !p.watered))) {
                interactPlot(p, true);
            }
        });
        window.addEventListener('pointerup', () => { dragging = false; });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.key === '1') { selectedSeed = 0; playTone(460, 0.07); }
            if (e.key === '2') { selectedSeed = 1; playTone(550, 0.07); }
            if (e.key === '3') { selectedSeed = 2; playTone(640, 0.07); }
            if (e.key === ' ') {
                e.preventDefault();
                if (!active) start();
                else if (sprinklerCharge >= 100) triggerSprinkler();
                else interactPlot(plots[cursorIdx], false);
            }
            if (active && !paused) {
                if (e.key === 'ArrowRight') { e.preventDefault(); cursorIdx = (cursorIdx + 1) % 16; }
                if (e.key === 'ArrowLeft') { e.preventDefault(); cursorIdx = (cursorIdx + 15) % 16; }
                if (e.key === 'ArrowDown') { e.preventDefault(); cursorIdx = (cursorIdx + 4) % 16; }
                if (e.key === 'ArrowUp') { e.preventDefault(); cursorIdx = (cursorIdx + 12) % 16; }
            }
        });

        bindPanelButtons(ID, start, togglePause);
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 5: 🧸 NEON CLAW MACHINE (claw)
    // Glass arcade prize crane! Sway physics, grab alignment slip, Mystery Capsules & Golden Crowns!
    // =========================================================================
    (function initClawGame() {
        const ID = 'claw';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_claw_best';

        const CAB_L = 32, CAB_R = W - 32, CAB_T = 24, CAB_B = 408;
        const CHUTE_R = 152, PIT_L = 166, PIT_R = CAB_R - 14, RAIL_Y = 58;

        const PRIZE_TYPES = [
            { id: 'plush_pink', name: 'Pink Cubie',   pts: 100, r: 22, col: '#f472b6', grip: 0.92, coins: 4,  stickers: ['#f472b6', '#fbcfe8', '#fde047', '#f472b6'] },
            { id: 'plush_cyan', name: 'Astro Cubie',  pts: 120, r: 22, col: '#38bdf8', grip: 0.90, coins: 5,  stickers: ['#38bdf8', '#a5f3fc', '#818cf8', '#38bdf8'] },
            { id: 'dino',       name: 'Dino Cubie',   pts: 200, r: 24, col: '#22c55e', grip: 0.84, coins: 8,  stickers: ['#22c55e', '#86efac', '#facc15', '#15803d'] },
            { id: 'capsule',    name: 'Mystery Orb',  pts: 180, r: 21, col: '#a855f7', grip: 0.86, coins: 7,  mystery: true },
            { id: 'crown',      name: 'Golden Crown', pts: 500, r: 22, col: '#facc15', grip: 0.74, coins: 20, crown: true },
            { id: 'diamond',    name: 'Hyper Prism',  pts: 750, r: 21, col: '#22d3ee', grip: 0.70, coins: 30, diamond: true }
        ];

        const UI_BTNS = {
            left:  { x: 182, y: 418, w: 96, h: 48, label: '◀ LEFT' },
            drop:  { x: 300, y: 416, w: 148, h: 52, label: '⬇ DROP CLAW!' },
            right: { x: 470, y: 418, w: 96, h: 48, label: 'RIGHT ▶' }
        };

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), prizesWon = 0, tokens = 8, nextTokenScore = 600;
        let state = 'AIM'; // 'AIM' | 'DROP' | 'GRAB' | 'LIFT' | 'MOVE_CHUTE' | 'RELEASE' | 'RETURN'
        let clawX = 390, clawVx = 0, cableLen = 36, openAmt = 0.25;
        let swayA = 0, swayV = 0, stateT = 0;
        let grabbed = null, slipCheckDone = false, willSlip = false, slipY = 180;
        let prizes = [], fallingChute = [], particles = [], popups = [];
        let keys = { left: false, right: false }, holdDir = 0, dragAimX = null;
        let clock = 0, shakeT = 0;

        function populatePit(isRefill) {
            const count = isRefill ? 10 : 14;
            for (let i = 0; i < count; i++) {
                const r = Math.random();
                let tIdx = 0;
                if (r < 0.08 && (prizesWon >= 1 || isRefill)) tIdx = 5;
                else if (r < 0.22) tIdx = 4;
                else if (r < 0.44) tIdx = 3;
                else if (r < 0.64) tIdx = 2;
                else if (r < 0.82) tIdx = 1;
                const def = PRIZE_TYPES[tIdx];
                prizes.push({
                    def,
                    x: PIT_L + 34 + (i % 7) * 68 + (Math.random() - 0.5) * 18,
                    y: isRefill ? 140 + Math.random() * 60 : 285 + Math.floor(i / 7) * 44 + (Math.random() - 0.5) * 14,
                    vx: 0, vy: 0,
                    rot: (Math.random() - 0.5) * 0.45,
                    r: def.r,
                    wiggle: 0
                });
            }
        }

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `${prizesWon} Won`);
            setElText(ID + '-stat3', `🪙 ${tokens} Tokens`);
            setElText(ID + '-best', best);
        }

        function startDrop() {
            if (!active || paused || state !== 'AIM' || tokens <= 0) return;
            tokens--;
            state = 'DROP';
            stateT = 0;
            grabbed = null;
            slipCheckDone = false;
            willSlip = false;
            playTone(300, 0.22, 'sawtooth', 0.08, 170);
            updateHud();
        }

        function settlePrizes(dt) {
            for (const p of prizes) {
                if (p === grabbed) continue;
                p.vy += 680 * dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.vx *= 0.92;
                if (p.y + p.r > CAB_B - 4) {
                    p.y = CAB_B - 4 - p.r;
                    p.vy = -p.vy * 0.2;
                    p.vx *= 0.8;
                }
                if (p.x - p.r < PIT_L) { p.x = PIT_L + p.r; p.vx = Math.abs(p.vx) * 0.3; }
                if (p.x + p.r > PIT_R) { p.x = PIT_R - p.r; p.vx = -Math.abs(p.vx) * 0.3; }
            }
            // Pairwise prize push-out so they pile nicely
            for (let iter = 0; iter < 3; iter++) {
                for (let i = 0; i < prizes.length; i++) {
                    const a = prizes[i];
                    if (a === grabbed) continue;
                    for (let j = i + 1; j < prizes.length; j++) {
                        const b = prizes[j];
                        if (b === grabbed) continue;
                        const dx = b.x - a.x, dy = b.y - a.y;
                        const d = Math.hypot(dx, dy) || 0.01;
                        const minD = a.r + b.r - 1;
                        if (d < minD) {
                            const pen = (minD - d) * 0.5;
                            const nx = dx / d, ny = dy / d;
                            a.x -= nx * pen; a.y -= ny * pen;
                            b.x += nx * pen; b.y += ny * pen;
                            if (a.y + a.r > CAB_B - 4) a.y = CAB_B - 4 - a.r;
                            if (b.y + b.r > CAB_B - 4) b.y = CAB_B - 4 - b.r;
                            a.x = clamp(a.x, PIT_L + a.r, PIT_R - a.r);
                            b.x = clamp(b.x, PIT_L + b.r, PIT_R - b.r);
                        }
                    }
                }
            }
        }

        function awardPrize(p) {
            prizesWon++;
            let pts = p.def.pts;
            let extraMsg = '';
            if (p.def.mystery) {
                const roll = Math.random();
                if (roll < 0.45) {
                    tokens++;
                    extraMsg = ' +1🪙 FREE TOKEN!';
                } else {
                    pts = 320;
                    extraMsg = ' JACKPOT!';
                }
            }
            score += pts;
            if (score >= nextTokenScore) {
                tokens++;
                nextTokenScore += 650;
                spawnPopup(popups, 94, 240, '+1🪙 BONUS TOKEN!', '#38bdf8', 16);
            }
            best = saveBestScore(BEST_KEY, score, ID + '-best');
            safeCoins(p.def.coins, `🧸 Won ${p.def.name}!`, ID, true);
            if (p.def.crown || p.def.diamond) safeConfetti(26);
            playChord([523, 659, 784, 1046], 0.36, 'triangle', 0.14);
            spawnParticles(particles, 92, 340, ['#fde047', p.def.col, '#ffffff', '#38bdf8'], 28, 220, 5, 0.75);
            spawnPopup(popups, 115, 290, `+${pts}${extraMsg}`, '#fde047', 17);
            setElText(ID + '-status', `🎉 Won ${p.def.name}! +${pts} pts${extraMsg}`);
            updateHud();
        }

        function endGame() {
            active = false; paused = false;
            if (raf) cancelAnimationFrame(raf);
            best = saveBestScore(BEST_KEY, score, ID + '-best');
            const coins = Math.floor(score / 120);
            if (coins > 0) safeCoins(coins, '🧸 Claw Arcade Cashout!', ID, false);
            setElText(ID + '-status', `🧸 Out of Tokens! Won ${prizesWon} prizes • Score ${score}!`);
            safeSfx('gameover');
            updateHud();
            draw('🧸 OUT OF TOKENS!', `Prizes Won: ${prizesWon} • Score ${score} • Best ${best} • Tap or START!`, '#ec4899');
        }

        function update(dt) {
            clock += dt;
            if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);

            const prevVx = clawVx;
            if (state === 'AIM') {
                const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + holdDir;
                if (dir !== 0) {
                    dragAimX = null;
                    clawVx = lerp(clawVx, dir * 240, dt * 10);
                } else if (dragAimX !== null) {
                    const dx = dragAimX - clawX;
                    clawVx = clamp(dx * 8, -260, 260);
                } else {
                    clawVx *= 0.84;
                }
                clawX = clamp(clawX + clawVx * dt, PIT_L + 18, PIT_R - 18);
                openAmt = lerp(openAmt, 0.25, dt * 6);
                cableLen = lerp(cableLen, 36, dt * 6);
            } else if (state === 'DROP') {
                clawVx *= 0.8;
                openAmt = lerp(openAmt, 1.0, dt * 10);
                cableLen += 235 * dt;
                const tipX = clawX + Math.sin(swayA) * cableLen;
                const tipY = RAIL_Y + Math.cos(swayA) * cableLen + 26;

                // Check prize contact
                let hit = null, bestD = 30;
                for (const p of prizes) {
                    const d = dist(tipX, tipY, p.x, p.y);
                    if (d < p.r + 12 && d < bestD) { bestD = d; hit = p; }
                }
                if (hit || tipY >= CAB_B - 20) {
                    state = 'GRAB';
                    stateT = 0.36;
                    if (hit) {
                        const align = clamp(1 - Math.abs(tipX - hit.x) / (hit.r * 1.15), 0, 1);
                        if (align > 0.28) {
                            grabbed = hit;
                            const holdChance = align * hit.def.grip;
                            willSlip = holdChance < 0.56 && Math.random() > holdChance;
                            slipY = RAIL_Y + 70 + Math.random() * 115;
                            playTone(480, 0.12, 'triangle', 0.12, 620);
                        } else {
                            // Nudge prize aside
                            hit.vx += (hit.x - tipX) * 6;
                            playTone(220, 0.1, 'square', 0.08);
                        }
                    } else {
                        playTone(180, 0.12, 'square', 0.08);
                    }
                }
            } else if (state === 'GRAB') {
                openAmt = lerp(openAmt, grabbed ? 0.32 : 0.05, dt * 14);
                stateT -= dt;
                if (stateT <= 0) state = 'LIFT';
            } else if (state === 'LIFT') {
                cableLen = Math.max(36, cableLen - 185 * dt);
                const tipX = clawX + Math.sin(swayA) * cableLen;
                const tipY = RAIL_Y + Math.cos(swayA) * cableLen + 28;
                if (grabbed) {
                    grabbed.wiggle = willSlip ? Math.sin(clock * 38) * 5 : 0;
                    grabbed.x = tipX + grabbed.wiggle;
                    grabbed.y = tipY;
                    if (willSlip && tipY <= slipY) {
                        spawnPopup(popups, grabbed.x, grabbed.y - 26, 'SLIPPED! 😱', '#fb923c', 15);
                        playTone(340, 0.22, 'sawtooth', 0.12, 140);
                        grabbed.vy = 60;
                        grabbed.vx = (Math.random() - 0.5) * 90;
                        grabbed = null;
                        willSlip = false;
                    }
                }
                if (cableLen <= 37) {
                    state = grabbed ? 'MOVE_CHUTE' : 'RETURN';
                }
            } else if (state === 'MOVE_CHUTE') {
                const targetX = 92;
                const step = 215 * dt;
                clawVx = -215;
                clawX = Math.max(targetX, clawX - step);
                if (grabbed) {
                    grabbed.x = clawX + Math.sin(swayA) * cableLen;
                    grabbed.y = RAIL_Y + Math.cos(swayA) * cableLen + 28;
                }
                if (clawX <= targetX + 1) {
                    clawVx = 0;
                    state = 'RELEASE';
                    stateT = 0.45;
                    if (grabbed) {
                        const idx = prizes.indexOf(grabbed);
                        if (idx !== -1) prizes.splice(idx, 1);
                        fallingChute.push({ p: grabbed, vy: 20 });
                        grabbed = null;
                        playTone(620, 0.14, 'triangle', 0.12, 920);
                    }
                }
            } else if (state === 'RELEASE') {
                openAmt = lerp(openAmt, 1.0, dt * 10);
                stateT -= dt;
                if (stateT <= 0) state = 'RETURN';
            } else if (state === 'RETURN') {
                const homeX = 370;
                const dx = homeX - clawX;
                clawVx = clamp(dx * 5, -240, 240);
                clawX += clawVx * dt;
                openAmt = lerp(openAmt, 0.25, dt * 8);
                if (Math.abs(dx) < 6) {
                    clawX = homeX; clawVx = 0;
                    state = 'AIM';
                    if (prizes.length <= 4) {
                        populatePit(true);
                        spawnPopup(popups, 420, 140, '✨ FRESH PRIZE REFILL!', '#38bdf8', 18);
                        playChord([523, 659, 784], 0.25, 'sine', 0.1);
                    }
                    if (tokens <= 0 && fallingChute.length === 0) {
                        endGame();
                        return;
                    }
                }
            }

            // Pendulum sway physics driven by trolley acceleration
            const accel = (clawVx - prevVx) / Math.max(0.008, dt);
            swayV += (-18 * swayA - accel * 0.0012 - swayV * 3.4) * dt;
            swayA = clamp(swayA + swayV * dt, -0.45, 0.45);

            // Falling won prizes down chute
            for (let i = fallingChute.length - 1; i >= 0; i--) {
                const fc = fallingChute[i];
                fc.vy += 860 * dt;
                fc.p.y += fc.vy * dt;
                if (fc.p.y >= CAB_B - 12) {
                    awardPrize(fc.p);
                    fallingChute.splice(i, 1);
                    if (tokens <= 0 && state === 'AIM' && fallingChute.length === 0) {
                        endGame();
                        return;
                    }
                }
            }

            settlePrizes(dt);
            updateParticles(particles, dt);
            updatePopups(popups, dt);
        }

        function drawPrize(p) {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            const d = p.def;
            if (d.crown) {
                ctx.fillStyle = 'rgba(250,204,21,0.28)';
                ctx.beginPath(); ctx.arc(0, 0, d.r + 6, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#facc15';
                ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2.4;
                ctx.beginPath();
                ctx.moveTo(-18, 12); ctx.lineTo(-16, -12); ctx.lineTo(-6, -2);
                ctx.lineTo(0, -16); ctx.lineTo(6, -2); ctx.lineTo(16, -12);
                ctx.lineTo(18, 12); ctx.closePath();
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(0, 3, 4, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(-10, 4, 3, 0, Math.PI * 2); ctx.arc(10, 4, 3, 0, Math.PI * 2); ctx.fill();
            } else if (d.diamond) {
                ctx.fillStyle = 'rgba(34,211,238,0.32)';
                ctx.beginPath(); ctx.arc(0, 0, d.r + 7, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#22d3ee';
                ctx.strokeStyle = '#ecfeff'; ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(0, -21); ctx.lineTo(19, 0); ctx.lineTo(0, 21); ctx.lineTo(-19, 0); ctx.closePath();
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = 'rgba(255,255,255,0.45)';
                ctx.beginPath(); ctx.moveTo(0, -21); ctx.lineTo(8, -2); ctx.lineTo(0, 6); ctx.lineTo(-8, -2); ctx.closePath(); ctx.fill();
            } else if (d.mystery) {
                ctx.fillStyle = '#a855f7';
                ctx.beginPath(); ctx.arc(0, 0, d.r, Math.PI, 0); ctx.fill();
                ctx.fillStyle = '#f8fafc';
                ctx.beginPath(); ctx.arc(0, 0, d.r, 0, Math.PI); ctx.fill();
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(0, 0, d.r, 0, Math.PI * 2); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(-d.r, 0); ctx.lineTo(d.r, 0); ctx.stroke();
                ctx.fillStyle = '#fde047';
                ctx.font = '900 15px Outfit, sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('?', 0, -5);
            } else {
                drawMiniCubie(ctx, 0, 0, d.r * 1.75, { stickers: d.stickers });
            }
            ctx.restore();
        }

        function draw(overlayTitle, overlaySub, accent) {
            // Neon arcade machine outer frame
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#1e1b4b');
            bg.addColorStop(1, '#090d1e');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);

            // Cabinet interior glass showcase
            const glass = ctx.createLinearGradient(0, CAB_T, 0, CAB_B);
            glass.addColorStop(0, '#172554');
            glass.addColorStop(0.65, '#1e1b4b');
            glass.addColorStop(1, '#312e81');
            ctx.fillStyle = glass;
            ctx.strokeStyle = '#ec4899';
            ctx.lineWidth = 5;
            rRect(ctx, CAB_L, CAB_T, CAB_R - CAB_L, CAB_B - CAB_T, 16);
            ctx.fill(); ctx.stroke();

            // Flashing LED marquee bulbs along top bezel
            for (let lx = CAB_L + 22; lx < CAB_R - 14; lx += 34) {
                const on = Math.floor(clock * 6 + lx) % 2 === 0;
                ctx.fillStyle = on ? '#fde047' : '#f472b6';
                ctx.beginPath(); ctx.arc(lx, CAB_T + 8, 4.5, 0, Math.PI * 2); ctx.fill();
            }

            // Prize Chute Wall (Left)
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(CAB_L + 3, 250, CHUTE_R - CAB_L - 3, CAB_B - 253);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(CHUTE_R, 246, 10, CAB_B - 246);
            ctx.fillStyle = '#38bdf8';
            ctx.font = '900 13px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('PRIZE', (CAB_L + CHUTE_R) / 2, 315);
            ctx.fillText('CHUTE', (CAB_L + CHUTE_R) / 2, 333);
            ctx.fillText('⬇', (CAB_L + CHUTE_R) / 2, 358);

            // Overhead Steel Rail
            ctx.fillStyle = '#64748b';
            ctx.fillRect(CAB_L + 10, RAIL_Y - 6, CAB_R - CAB_L - 20, 10);

            // Laser alignment guide line while aiming
            if (state === 'AIM') {
                ctx.save();
                ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
                ctx.lineWidth = 2;
                ctx.setLineDash([6, 6]);
                ctx.beginPath();
                ctx.moveTo(clawX, RAIL_Y + 34);
                ctx.lineTo(clawX, CAB_B - 6);
                ctx.stroke();
                ctx.restore();
            }

            // Prizes inside pit + falling chute prizes
            for (const p of prizes) drawPrize(p);
            for (const fc of fallingChute) drawPrize(fc.p);

            // Trolley + Cable + Mechanical 2-Prong Claw
            ctx.fillStyle = '#f43f5e';
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
            rRect(ctx, clawX - 24, RAIL_Y - 12, 48, 22, 7); ctx.fill(); ctx.stroke();

            const tipX = clawX + Math.sin(swayA) * cableLen;
            const tipY = RAIL_Y + Math.cos(swayA) * cableLen;
            ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.moveTo(clawX, RAIL_Y + 10); ctx.lineTo(tipX, tipY); ctx.stroke();

            ctx.save();
            ctx.translate(tipX, tipY);
            ctx.rotate(-swayA);
            // Claw hub
            ctx.fillStyle = '#38bdf8';
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(0, 4, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // Left & Right articulated prongs
            const spread = 0.25 + openAmt * 0.72;
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 5; ctx.lineCap = 'round';
            for (const side of [-1, 1]) {
                ctx.beginPath();
                ctx.moveTo(side * 6, 8);
                ctx.lineTo(side * (16 + spread * 18), 22);
                ctx.lineTo(side * (8 + spread * 12), 38);
                ctx.stroke();
            }
            ctx.restore();

            // Subtle diagonal glass shine
            ctx.save();
            ctx.fillStyle = 'rgba(255,255,255,0.04)';
            ctx.beginPath();
            ctx.moveTo(CAB_L + 40, CAB_T); ctx.lineTo(CAB_L + 130, CAB_T);
            ctx.lineTo(CAB_L + 40, CAB_B); ctx.lineTo(CAB_L, CAB_B);
            ctx.closePath(); ctx.fill();
            ctx.restore();

            // Bottom Control Panel Buttons
            for (const key of Object.keys(UI_BTNS)) {
                const b = UI_BTNS[key];
                const isDrop = key === 'drop';
                ctx.fillStyle = isDrop ? (state === 'AIM' ? '#ec4899' : '#475569') : '#1e293b';
                ctx.strokeStyle = isDrop ? '#fbcfe8' : '#38bdf8';
                ctx.lineWidth = 2.5;
                rRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.font = '900 14px Outfit, sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2);
            }

            // Token badge on bottom-left
            ctx.fillStyle = '#0f172a';
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2;
            rRect(ctx, 32, 418, 128, 46, 12); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fde047';
            ctx.font = '900 16px Outfit, sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(`🪙 ${tokens} TOKENS`, 96, 441);

            drawParticles(ctx, particles);
            drawPopups(ctx, popups);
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

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; prizesWon = 0; tokens = 8; nextTokenScore = 600;
            state = 'AIM'; clawX = 390; clawVx = 0; cableLen = 36; swayA = 0; swayV = 0;
            grabbed = null; prizes = []; fallingChute = []; particles = []; popups = [];
            holdDir = 0; dragAimX = null;
            populatePit(false);
            setPauseBtn(ID, false);
            setElText(ID + '-status', '🧸 Line up dead-center with A/D or drag, then tap DROP (Space) to grab rare Golden Crowns!');
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            setPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                draw('⏸️ CLAW PAUSED', 'Press Pause or tap screen to keep grabbing prizes!', '#facc15');
            } else {
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function renderIdle() {
            if (prizes.length === 0) populatePit(false);
            updateHud();
            draw('🧸 NEON CLAW MACHINE!', 'Move gantry (A/D, buttons, or drag) • Tap DROP / Space to grab Plushies, Mystery Orbs & Crowns!', '#ec4899');
        }

        function hitBtn(pt, b) {
            return pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h;
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (hitBtn(pt, UI_BTNS.left)) { holdDir = -1; return; }
            if (hitBtn(pt, UI_BTNS.right)) { holdDir = 1; return; }
            if (hitBtn(pt, UI_BTNS.drop)) { startDrop(); return; }
            if (pt.y < CAB_B && state === 'AIM') {
                dragAimX = clamp(pt.x, PIT_L + 18, PIT_R - 18);
            }
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused || dragAimX === null) return;
            dragAimX = clamp(getCanvasPoint(canvas, e).x, PIT_L + 18, PIT_R - 18);
        });
        window.addEventListener('pointerup', () => { holdDir = 0; dragAimX = null; });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); keys.left = true; }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); keys.right = true; }
            if (e.key === ' ' || e.key === 'ArrowDown') {
                e.preventDefault();
                if (!active) start();
                else startDrop();
            }
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
        });

        bindPanelButtons(ID, start, togglePause);
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 6: 🌌 GRAVITY FLIP RUN (gravity)
    // Zero-G space tunnel! Instant gravity flips between floor, ceiling & mid-air platforms!
    // =========================================================================
    (function initGravityGame() {
        const ID = 'gravity';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_gravity_best';
        const CEIL_Y = 64, FLOOR_Y = 416, PLAYER_X = 165, PLAYER_R = 17;

        const THEMES = [
            { name: 'Cyan Nebula',     rail: '#22d3ee', bg1: '#020617', bg2: '#0f172a', glow: '#38bdf8' },
            { name: 'Solar Violet',    rail: '#c084fc', bg1: '#14082a', bg2: '#2e1065', glow: '#e879f9' },
            { name: 'Crimson Drive',   rail: '#fb7185', bg1: '#1f0612', bg2: '#4c0519', glow: '#f43f5e' },
            { name: 'Gold Singularity', rail: '#fde047', bg1: '#1a1203', bg2: '#422006', glow: '#facc15' }
        ];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), distM = 0, starsGot = 0, speedMult = 1;
        let py = FLOOR_Y - PLAYER_R, pvy = 0, gDir = 1, grounded = true, airFlip = true, shield = false;
        let trail = [], bgStars = [], spikes = [], lasers = [], plats = [], pickups = [], particles = [], popups = [];
        let spawnX = W + 120, nextThemeDist = 450, themeIdx = 0;
        let clock = 0, shakeT = 0, invulnT = 0, flipSquash = 0;

        for (let i = 0; i < 65; i++) {
            bgStars.push({ x: Math.random() * W, y: CEIL_Y + Math.random() * (FLOOR_Y - CEIL_Y), s: 1 + Math.random() * 2.2, spd: 0.2 + Math.random() * 0.7 });
        }

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `${Math.floor(distM)}m • ${speedMult.toFixed(1)}×`);
            setElText(ID + '-stat3', `⭐ ${starsGot}${shield ? ' 🛡️' : ''}`);
            setElText(ID + '-best', best);
        }

        function flipGravity() {
            if (!active || paused) return;
            if (!grounded && !airFlip) return;
            if (!grounded) airFlip = false;
            gDir = -gDir;
            pvy = gDir * 240;
            grounded = false;
            flipSquash = 1;
            playTone(gDir < 0 ? 520 : 380, 0.12, 'triangle', 0.13, gDir < 0 ? 860 : 220);
            spawnParticles(particles, PLAYER_X, py, [THEMES[themeIdx].rail, '#ffffff', '#fde047'], 10, 150, 3.5, 0.4);
        }

        function spawnChunk(startX) {
            const pat = Math.floor(Math.random() * 5);
            const gapW = clamp(185 - distM * 0.04, 132, 185);

            if (pat === 0) {
                // Alternating floor & ceiling spike pits + star zigzag
                spikes.push({ x: startX, w: 96, onFloor: true });
                for (let k = 0; k < 3; k++) pickups.push({ x: startX + 20 + k * 28, y: CEIL_Y + 34, type: 'star' });
                spikes.push({ x: startX + 180, w: 96, onFloor: false });
                for (let k = 0; k < 3; k++) pickups.push({ x: startX + 200 + k * 28, y: FLOOR_Y - 34, type: 'star' });
                return startX + 350;
            } else if (pat === 1) {
                // Mid-air platform bridge with spikes below & stars above
                const midY = 235 + (Math.random() - 0.5) * 44;
                plats.push({ x: startX + 20, y: midY, w: 160, h: 16, vy: 0, baseY: midY, amp: distM > 250 ? 28 : 0, phase: Math.random() * 6 });
                spikes.push({ x: startX + 45, w: 110, onFloor: true });
                for (let k = 0; k < 4; k++) pickups.push({ x: startX + 42 + k * 34, y: midY - 26, type: 'star' });
                return startX + 265;
            } else if (pat === 2) {
                // Laser barrier gate with safe top or bottom lane
                const gapTop = Math.random() < 0.5;
                lasers.push({
                    x: startX + 40,
                    y1: gapTop ? CEIL_Y + gapW * 0.72 : CEIL_Y + 6,
                    y2: gapTop ? FLOOR_Y - 6 : FLOOR_Y - gapW * 0.72,
                    phase: Math.random() * 6
                });
                const safeY = gapTop ? CEIL_Y + 42 : FLOOR_Y - 42;
                for (let k = 0; k < 3; k++) pickups.push({ x: startX + 10 + k * 30, y: safeY, type: 'star' });
                return startX + 225;
            } else if (pat === 3) {
                // Double staggered platforms (run underside then top!)
                plats.push({ x: startX, y: 175, w: 120, h: 15, baseY: 175, amp: 0, phase: 0 });
                plats.push({ x: startX + 150, y: 295, w: 130, h: 15, baseY: 295, amp: 0, phase: 0 });
                spikes.push({ x: startX + 12, w: 96, onFloor: false });
                spikes.push({ x: startX + 162, w: 100, onFloor: true });
                pickups.push({ x: startX + 60, y: 212, type: 'star' });
                pickups.push({ x: startX + 215, y: 258, type: 'star' });
                if (!shield && Math.random() < 0.28) {
                    pickups.push({ x: startX + 135, y: 235, type: 'shield' });
                }
                return startX + 350;
            } else {
                // Center laser + top/bottom star arc
                lasers.push({ x: startX + 60, y1: 178, y2: 302, phase: 0 });
                const topArc = Math.random() < 0.5;
                const sy = topArc ? CEIL_Y + 40 : FLOOR_Y - 40;
                for (let k = 0; k < 4; k++) pickups.push({ x: startX + 10 + k * 32, y: sy, type: 'star' });
                return startX + 240;
            }
        }

        function hitObstacle() {
            if (invulnT > 0) return;
            if (shield) {
                shield = false;
                invulnT = 1.1;
                shakeT = 0.25;
                spawnParticles(particles, PLAYER_X, py, ['#38bdf8', '#ffffff', '#fde047'], 24, 230, 5, 0.65);
                spawnPopup(popups, PLAYER_X + 24, py - 24, '🛡️ SHIELD SAVED!', '#38bdf8', 17);
                playTone(260, 0.22, 'sawtooth', 0.14, 620);
                updateHud();
                return;
            }
            active = false; paused = false;
            if (raf) cancelAnimationFrame(raf);
            best = saveBestScore(BEST_KEY, score, ID + '-best');
            const coins = Math.floor(score / 100);
            if (coins > 0) safeCoins(coins, '🌌 Gravity Run Bonus!', ID, false);
            spawnParticles(particles, PLAYER_X, py, ['#f43f5e', '#fde047', '#38bdf8'], 28, 250, 5, 0.7);
            setElText(ID + '-status', `💥 Hull breached at ${Math.floor(distM)}m! Score ${score} • Stars ⭐${starsGot}!`);
            safeSfx('gameover');
            updateHud();
            draw('🌌 ZERO-G CRASH!', `${Math.floor(distM)}m • Score ${score} • Best ${best} • Tap or Space to fly again!`, '#38bdf8');
        }

        function update(dt) {
            clock += dt;
            if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
            if (invulnT > 0) invulnT = Math.max(0, invulnT - dt);
            if (flipSquash > 0) flipSquash = Math.max(0, flipSquash - dt * 5);

            speedMult = 1 + Math.min(1.45, distM * 0.00085);
            const vx = 290 * speedMult;
            distM += (vx * dt) / 22;
            score += Math.round(vx * dt * 0.12);

            if (distM >= nextThemeDist) {
                nextThemeDist += 450;
                themeIdx = (themeIdx + 1) % THEMES.length;
                score += 150;
                safeCoins(5, '🌌 Warp Gate Cleared!', ID, true);
                playChord([523, 659, 784, 1046], 0.3, 'triangle', 0.13);
                spawnPopup(popups, W / 2, H / 2 - 40, `⚡ WARP: ${THEMES[themeIdx].name.toUpperCase()} +150!`, THEMES[themeIdx].rail, 19);
            }

            // Starfield scroll
            for (const s of bgStars) {
                s.x -= vx * s.spd * dt;
                if (s.x < 0) { s.x = W; s.y = CEIL_Y + Math.random() * (FLOOR_Y - CEIL_Y); }
            }

            // Player vertical gravity physics
            const prevY = py;
            pvy += gDir * 2550 * dt;
            pvy = clamp(pvy, -980, 980);
            py += pvy * dt;
            grounded = false;

            if (py + PLAYER_R >= FLOOR_Y) {
                py = FLOOR_Y - PLAYER_R;
                if (pvy > 180) spawnParticles(particles, PLAYER_X, FLOOR_Y, [THEMES[themeIdx].rail, '#ffffff'], 6, 95, 3, 0.3);
                pvy = 0; grounded = true; airFlip = true;
            } else if (py - PLAYER_R <= CEIL_Y) {
                py = CEIL_Y + PLAYER_R;
                if (pvy < -180) spawnParticles(particles, PLAYER_X, CEIL_Y, [THEMES[themeIdx].rail, '#ffffff'], 6, 95, 3, 0.3);
                pvy = 0; grounded = true; airFlip = true;
            }

            // Moving platforms (support landing on TOP when gDir>0 or UNDERSIDE when gDir<0!)
            for (let i = plats.length - 1; i >= 0; i--) {
                const pl = plats[i];
                pl.x -= vx * dt;
                if (pl.amp > 0) pl.y = pl.baseY + Math.sin(clock * 2.5 + pl.phase) * pl.amp;
                if (PLAYER_X + PLAYER_R - 4 > pl.x && PLAYER_X - PLAYER_R + 4 < pl.x + pl.w) {
                    if (gDir > 0 && pvy >= 0 && prevY + PLAYER_R <= pl.y + 10 && py + PLAYER_R >= pl.y) {
                        py = pl.y - PLAYER_R; pvy = 0; grounded = true; airFlip = true;
                    } else if (gDir < 0 && pvy <= 0 && prevY - PLAYER_R >= pl.y + pl.h - 10 && py - PLAYER_R <= pl.y + pl.h) {
                        py = pl.y + pl.h + PLAYER_R; pvy = 0; grounded = true; airFlip = true;
                    }
                }
                if (pl.x + pl.w < -40) plats.splice(i, 1);
            }

            // Trail
            trail.push({ x: PLAYER_X, y: py });
            for (const tr of trail) tr.x -= vx * dt;
            if (trail.length > 22) trail.shift();

            // Spawning chunks
            spawnX -= vx * dt;
            while (spawnX < W + 220) {
                spawnX = spawnChunk(spawnX);
            }

            // Spikes collision
            for (let i = spikes.length - 1; i >= 0; i--) {
                const sp = spikes[i];
                sp.x -= vx * dt;
                const sy = sp.onFloor ? FLOOR_Y - 16 : CEIL_Y + 16;
                if (PLAYER_X + PLAYER_R - 5 > sp.x + 5 && PLAYER_X - PLAYER_R + 5 < sp.x + sp.w - 5) {
                    if ((sp.onFloor && py + PLAYER_R - 4 > sy) || (!sp.onFloor && py - PLAYER_R + 4 < sy)) {
                        hitObstacle();
                        if (!active) return;
                    }
                }
                if (sp.x + sp.w < -40) spikes.splice(i, 1);
            }

            // Laser barriers collision
            for (let i = lasers.length - 1; i >= 0; i--) {
                const l = lasers[i];
                l.x -= vx * dt;
                if (Math.abs(PLAYER_X - l.x) < PLAYER_R + 4 && py + PLAYER_R - 4 > l.y1 && py - PLAYER_R + 4 < l.y2) {
                    hitObstacle();
                    if (!active) return;
                }
                if (l.x < -40) lasers.splice(i, 1);
            }

            // Pickups
            for (let i = pickups.length - 1; i >= 0; i--) {
                const pk = pickups[i];
                pk.x -= vx * dt;
                if (dist(PLAYER_X, py, pk.x, pk.y) < PLAYER_R + 14) {
                    if (pk.type === 'star') {
                        starsGot++;
                        score += 30;
                        playTone(720 + (starsGot % 6) * 70, 0.09, 'sine', 0.11, 1080);
                        spawnParticles(particles, pk.x, pk.y, ['#fde047', '#ffffff'], 9, 130, 3.5, 0.4);
                        spawnPopup(popups, pk.x, pk.y - 16, '+30 ⭐', '#fde047', 14);
                    } else {
                        shield = true;
                        playChord([523, 659, 988], 0.25, 'sine', 0.12);
                        spawnPopup(popups, pk.x, pk.y - 18, '🛡️ SHIELD ON!', '#38bdf8', 16);
                    }
                    pickups.splice(i, 1);
                    continue;
                }
                if (pk.x < -30) pickups.splice(i, 1);
            }

            best = Math.max(best, score);
            updateParticles(particles, dt, 0);
            updatePopups(popups, dt);
            updateHud();
        }

        function draw(overlayTitle, overlaySub, accent) {
            const th = THEMES[themeIdx];
            ctx.save();
            if (shakeT > 0) ctx.translate((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9);

            // Space tunnel background
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, th.bg1);
            bg.addColorStop(0.5, th.bg2);
            bg.addColorStop(1, th.bg1);
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);

            // Stars
            ctx.fillStyle = '#e2e8f0';
            for (const s of bgStars) {
                ctx.globalAlpha = 0.35 + s.spd * 0.6;
                ctx.fillRect(s.x, s.y, s.s * 2.5, s.s);
            }
            ctx.globalAlpha = 1;

            // Metallic ceiling & floor tunnel conduits
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, 0, W, CEIL_Y);
            ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);

            // Glowing energy rails
            ctx.fillStyle = th.rail;
            ctx.fillRect(0, CEIL_Y - 5, W, 5);
            ctx.fillRect(0, FLOOR_Y, W, 5);

            // Scrolling distance chevrons inside walls
            const scrollX = (distM * 22) % 60;
            ctx.fillStyle = 'rgba(255,255,255,0.08)';
            for (let x = -scrollX; x < W + 60; x += 60) {
                ctx.fillRect(x, 18, 24, 18);
                ctx.fillRect(x, FLOOR_Y + 24, 24, 18);
            }

            // Spikes
            for (const sp of spikes) {
                const count = Math.max(2, Math.floor(sp.w / 18));
                const step = sp.w / count;
                ctx.fillStyle = '#f43f5e';
                ctx.strokeStyle = '#fecdd3'; ctx.lineWidth = 1.5;
                for (let k = 0; k < count; k++) {
                    const sx = sp.x + k * step;
                    ctx.beginPath();
                    if (sp.onFloor) {
                        ctx.moveTo(sx, FLOOR_Y); ctx.lineTo(sx + step / 2, FLOOR_Y - 22); ctx.lineTo(sx + step, FLOOR_Y);
                    } else {
                        ctx.moveTo(sx, CEIL_Y); ctx.lineTo(sx + step / 2, CEIL_Y + 22); ctx.lineTo(sx + step, CEIL_Y);
                    }
                    ctx.closePath(); ctx.fill(); ctx.stroke();
                }
            }

            // Platforms
            for (const pl of plats) {
                ctx.fillStyle = '#1e293b';
                ctx.strokeStyle = th.rail; ctx.lineWidth = 2.5;
                rRect(ctx, pl.x, pl.y, pl.w, pl.h, 6); ctx.fill(); ctx.stroke();
                ctx.fillStyle = 'rgba(255,255,255,0.22)';
                ctx.fillRect(pl.x + 8, pl.y + 4, pl.w - 16, 3);
            }

            // Laser Gates
            for (const l of lasers) {
                const pulse = 0.7 + 0.3 * Math.sin(clock * 22 + l.phase);
                ctx.save();
                ctx.strokeStyle = `rgba(244, 63, 94, ${0.45 * pulse})`;
                ctx.lineWidth = 14;
                ctx.beginPath(); ctx.moveTo(l.x, l.y1); ctx.lineTo(l.x, l.y2); ctx.stroke();
                ctx.strokeStyle = '#fecdd3';
                ctx.lineWidth = 4;
                ctx.beginPath(); ctx.moveTo(l.x, l.y1); ctx.lineTo(l.x, l.y2); ctx.stroke();
                ctx.fillStyle = '#94a3b8';
                ctx.beginPath(); ctx.arc(l.x, l.y1, 7, 0, Math.PI * 2); ctx.arc(l.x, l.y2, 7, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            }

            // Pickups
            for (const pk of pickups) {
                const bob = Math.sin(clock * 6 + pk.x * 0.05) * 4;
                if (pk.type === 'star') {
                    ctx.fillStyle = 'rgba(253,224,71,0.25)';
                    ctx.beginPath(); ctx.arc(pk.x, pk.y + bob, 14, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#fde047';
                    ctx.font = '18px Outfit, sans-serif';
                    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText('★', pk.x, pk.y + bob);
                } else {
                    ctx.fillStyle = 'rgba(56,189,248,0.28)';
                    ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.arc(pk.x, pk.y + bob, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.font = '16px Outfit, sans-serif';
                    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText('🛡️', pk.x, pk.y + bob);
                }
            }

            // Neon motion trail
            if (trail.length > 2) {
                ctx.save();
                ctx.lineCap = 'round';
                for (let i = 1; i < trail.length; i++) {
                    const alpha = (i / trail.length) * 0.65;
                    ctx.strokeStyle = th.rail;
                    ctx.globalAlpha = alpha;
                    ctx.lineWidth = (i / trail.length) * 14;
                    ctx.beginPath();
                    ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
                    ctx.lineTo(trail[i].x, trail[i].y);
                    ctx.stroke();
                }
                ctx.restore();
            }

            // Astronaut Cubie Player
            ctx.save();
            ctx.translate(PLAYER_X, py);
            const sx = 1 + flipSquash * 0.22;
            const sy = (1 - flipSquash * 0.18) * (gDir < 0 ? -1 : 1);
            ctx.scale(sx, sy);
            if (invulnT <= 0 || Math.floor(clock * 20) % 2 === 0) {
                drawMiniCubie(ctx, 0, 0, 34, { useSkin: true, stickers: [th.rail, '#ffffff', '#fde047', '#38bdf8'], lookX: 3 });
                // Thruster flame
                ctx.fillStyle = '#fb923c';
                ctx.beginPath();
                ctx.moveTo(-16, -4); ctx.lineTo(-28 - Math.random() * 8, 2); ctx.lineTo(-16, 8); ctx.closePath(); ctx.fill();
            }
            if (shield) {
                ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.stroke();
            }
            ctx.restore();

            // Top HUD bar inside tunnel ceiling
            ctx.fillStyle = '#e2e8f0';
            ctx.font = '900 13px Outfit, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(`SECTOR: ${th.name.toUpperCase()}`, 18, 34);
            ctx.textAlign = 'right';
            ctx.fillStyle = airFlip ? '#4ade80' : '#94a3b8';
            ctx.fillText(airFlip ? '⚡ AIR-FLIP READY' : 'LAND TO RECHARGE', W - 18, 34);

            drawParticles(ctx, particles);
            drawPopups(ctx, popups);
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
            ctx.restore();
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

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; distM = 0; starsGot = 0; speedMult = 1;
            py = FLOOR_Y - PLAYER_R; pvy = 0; gDir = 1; grounded = true; airFlip = true; shield = false;
            trail = []; spikes = []; lasers = []; plats = []; pickups = []; particles = []; popups = [];
            spawnX = W + 100; nextThemeDist = 450; themeIdx = 0; invulnT = 0; shakeT = 0;
            setPauseBtn(ID, false);
            setElText(ID + '-status', '🌌 Tap screen or Space to FLIP GRAVITY! Ride platform undersides & grab Quantum Stars!');
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            setPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                draw('⏸️ ZERO-G PAUSED', 'Press Pause or tap screen to resume warp run!', '#facc15');
            } else {
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function renderIdle() {
            updateHud();
            draw('🌌 GRAVITY FLIP RUN!', 'Tap / Click / Space to flip gravity between floor, ceiling & platforms!', '#22d3ee');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            flipGravity();
        });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'w' || e.key === 'W') {
                e.preventDefault();
                if (!active) start();
                else flipGravity();
            }
        });

        bindPanelButtons(ID, start, togglePause);
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 7: ⚡ TRON LIGHTCYCLES (snakeio)
    // Electrifying neon light-trail arena vs 3 smart AI Lightcycles, Nitro Pads & Shrinking Walls!
    // =========================================================================
    (function initTronGame() {
        const ID = 'snakeio';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_snakeio_best';
        const CELL = 8, COLS = Math.floor(W / CELL), ROWS = Math.floor(H / CELL); // 90 x 60
        const DIRS = [
            { dx: 1, dy: 0 },
            { dx: 0, dy: 1 },
            { dx: -1, dy: 0 },
            { dx: 0, dy: -1 }
        ];

        const CYCLE_SPECS = [
            { name: 'YOU',    col: '#22d3ee', glow: '#67e8f9', isPlayer: true,  sx: 15, sy: 30, dir: 0 },
            { name: 'VIPER',  col: '#f43f5e', glow: '#fda4af', isPlayer: false, sx: 74, sy: 30, dir: 2, style: 'hunter' },
            { name: 'SOLAR',  col: '#facc15', glow: '#fef08a', isPlayer: false, sx: 45, sy: 12, dir: 1, style: 'boost' },
            { name: 'PLASMA', col: '#a855f7', glow: '#d8b4fe', isPlayer: false, sx: 45, sy: 48, dir: 3, style: 'space' }
        ];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), round = 1, wins = 0;
        let grid = null, cycles = [], pads = [], particles = [], popups = [], vaporizing = [];
        let shrink = 0, roundTime = 0, padTimer = 0, roundBannerT = 0, bannerText = '';
        let stepAccum = 0, clock = 0, shakeT = 0;
        let boostHeld = false, swipeStart = null;
        let onlineRole = 'none', onlineSlot = 0, onlineRoster = [], onlineWinSlot = -1, onlineWinName = '';
        let guestInputs = Object.create(null), localDesiredDir = -1;

        function resetGrid() {
            grid = new Int8Array(COLS * ROWS); // 0 = empty, 1..4 = cycle id+1
        }

        function cellBlocked(x, y) {
            if (x < shrink || x >= COLS - shrink || y < shrink || y >= ROWS - shrink) return true;
            return grid[y * COLS + x] !== 0;
        }

        function setupRound() {
            resetGrid();
            cycles = [];
            pads = [];
            vaporizing = [];
            shrink = 0;
            roundTime = 0;
            padTimer = 2.5;
            stepAccum = 0;

            const humCount = onlineRole !== 'none' ? Math.max(2, onlineRoster.length) : 1;
            for (let i = 0; i < CYCLE_SPECS.length; i++) {
                const s = CYCLE_SPECS[i];
                const isHum = i === 0 || (onlineRole !== 'none' && i < humCount);
                const hSlot = isHum ? i : -1;
                const rInfo = isHum ? onlineRoster[i] : null;
                const c = {
                    id: i + 1,
                    name: isHum ? String((rInfo && rInfo.name) || s.name).slice(0, 10) : s.name,
                    col: s.col,
                    glow: s.glow,
                    isPlayer: s.isPlayer,
                    humanSlot: hSlot,
                    style: s.style || 'player',
                    x: s.sx,
                    y: s.sy,
                    dir: s.dir,
                    nextDir: s.dir,
                    alive: true,
                    boost: 100,
                    boosting: false,
                    boostCarry: 0,
                    trail: [{ x: s.sx, y: s.sy }]
                };
                grid[c.y * COLS + c.x] = c.id;
                cycles.push(c);
            }
            spawnPad();
            spawnPad();
            bannerText = onlineRole !== 'none' ? `🌐 ${humCount}P TRON GRID — LAST HUMAN STANDING!` : `⚡ ROUND ${round} — DEREZ RIVALS!`;
            roundBannerT = 1.4;
            updateHud();
        }

        function spawnPad() {
            if (pads.length >= 4) return;
            for (let tries = 0; tries < 30; tries++) {
                const x = shrink + 6 + Math.floor(Math.random() * Math.max(4, COLS - (shrink + 6) * 2));
                const y = shrink + 6 + Math.floor(Math.random() * Math.max(4, ROWS - (shrink + 6) * 2));
                if (!cellBlocked(x, y)) {
                    pads.push({ x, y, pulse: Math.random() * 6 });
                    return;
                }
            }
        }

        function getMyCycle() {
            if (onlineRole === 'guest') return cycles[onlineSlot] || cycles[0];
            return cycles[0];
        }

        function updateHud() {
            const aliveCount = cycles.filter(c => c.alive).length;
            const player = getMyCycle();
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `R${round} • ${aliveCount} Alive`);
            setElText(ID + '-stat3', `⚡ ${player ? Math.round(player.boost) : 0}% • 🏆${wins}`);
            setElText(ID + '-best', best);
        }

        function rayDist(x, y, dir, maxSteps) {
            const d = DIRS[dir];
            let steps = 0;
            let cx = x, cy = y;
            while (steps < maxSteps) {
                cx += d.dx; cy += d.dy;
                if (cellBlocked(cx, cy)) break;
                steps++;
            }
            return steps;
        }

        function quickFloodArea(sx, sy, limit) {
            if (cellBlocked(sx, sy)) return 0;
            const visited = new Set();
            const q = [sy * COLS + sx];
            visited.add(q[0]);
            let qi = 0;
            while (qi < q.length && visited.size < limit) {
                const cur = q[qi++];
                const cx = cur % COLS, cy = (cur / COLS) | 0;
                for (let k = 0; k < 4; k++) {
                    const nx = cx + DIRS[k].dx, ny = cy + DIRS[k].dy;
                    const idx = ny * COLS + nx;
                    if (!visited.has(idx) && !cellBlocked(nx, ny)) {
                        visited.add(idx);
                        q.push(idx);
                    }
                }
            }
            return visited.size;
        }

        function chooseAiDir(c) {
            const candidates = [c.dir, (c.dir + 1) % 4, (c.dir + 3) % 4];
            const player = cycles[0];
            let bestDir = c.dir, bestScore = -1e9;

            for (const cand of candidates) {
                const d = DIRS[cand];
                const nx = c.x + d.dx, ny = c.y + d.dy;
                if (cellBlocked(nx, ny)) continue;

                const forward = rayDist(c.x, c.y, cand, 24);
                const area = quickFloodArea(nx, ny, 38);
                let sc = area * 2.2 + forward * 1.4;
                if (cand === c.dir) sc += 2.2; // prefer smooth straight lines unless turning helps

                // Style quirks
                if (c.style === 'hunter' && player && player.alive) {
                    const tx = player.x + DIRS[player.dir].dx * 8;
                    const ty = player.y + DIRS[player.dir].dy * 8;
                    const curD = dist(c.x, c.y, tx, ty);
                    const nxtD = dist(nx, ny, tx, ty);
                    sc += (curD - nxtD) * 3.8;
                } else if (c.style === 'boost' && pads.length > 0) {
                    const pad = pads[0];
                    const curD = dist(c.x, c.y, pad.x, pad.y);
                    const nxtD = dist(nx, ny, pad.x, pad.y);
                    sc += (curD - nxtD) * 3.0;
                }
                // Slight edge avoidance
                const edgeDist = Math.min(nx - shrink, COLS - shrink - 1 - nx, ny - shrink, ROWS - shrink - 1 - ny);
                if (edgeDist < 3) sc -= (3 - edgeDist) * 6;
                sc += (Math.random() - 0.5) * 1.8;

                if (sc > bestScore) { bestScore = sc; bestDir = cand; }
            }
            c.nextDir = bestDir;
            // Smart AI nitro bursts when open space ahead
            const ahead = rayDist(c.x, c.y, bestDir, 15);
            c.boosting = c.boost > 35 && ahead >= 12 && Math.random() < (0.06 + round * 0.02);
        }

        function crashCycle(c, hitId) {
            c.alive = false;
            shakeT = 0.28;
            const px = c.x * CELL + CELL / 2, py = c.y * CELL + CELL / 2;
            spawnParticles(particles, px, py, [c.col, '#ffffff', '#fde047'], 32, 240, 4.5, 0.7);
            playTone(c.isPlayer ? 130 : 280, 0.28, 'sawtooth', 0.14, 55);
            vaporizing.push({ id: c.id, trail: c.trail.slice(), col: c.col, t: 0.42 });

            if (!c.isPlayer) {
                const isCutOff = hitId === 1;
                const pts = isCutOff ? 200 : 80;
                score += pts;
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                spawnPopup(popups, px, py - 18, isCutOff ? `⚡ CUT-OFF! +${pts}` : `💥 DEREZZED +${pts}`, isCutOff ? '#fde047' : c.col, 16);
                if (isCutOff) playChord([523, 784], 0.2, 'triangle', 0.12);
            }
        }

        function stepCycle(c) {
            if (!c.alive) return;
            if (!c.isPlayer && !(c.humanSlot > 0)) chooseAiDir(c);
            else if (c.humanSlot > 0) {
                const gi = guestInputs[c.humanSlot];
                if (gi) {
                    if (gi.dir >= 0 && gi.dir <= 3 && (gi.dir + 2) % 4 !== c.dir) c.nextDir = gi.dir;
                    c.boosting = Boolean(gi.boost) && c.boost > 4;
                }
            }
            // Prevent 180 reversal
            if ((c.nextDir + 2) % 4 !== c.dir) c.dir = c.nextDir;
            const d = DIRS[c.dir];
            const nx = c.x + d.dx, ny = c.y + d.dy;

            if (cellBlocked(nx, ny)) {
                const hitId = (nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS) ? grid[ny * COLS + nx] : -1;
                crashCycle(c, hitId);
                return;
            }
            c.x = nx; c.y = ny;
            grid[ny * COLS + nx] = c.id;
            c.trail.push({ x: nx, y: ny });

            // Check Nitro Boost pad pickup
            for (let i = pads.length - 1; i >= 0; i--) {
                if (Math.abs(pads[i].x - nx) <= 2 && Math.abs(pads[i].y - ny) <= 2) {
                    c.boost = 100;
                    const px = nx * CELL, py = ny * CELL;
                    spawnParticles(particles, px, py, ['#4ade80', '#fde047', '#ffffff'], 14, 150, 3.5, 0.45);
                    if (c.isPlayer) {
                        score += 50;
                        spawnPopup(popups, px, py - 16, '⚡ NITRO +50!', '#4ade80', 15);
                        playTone(720, 0.12, 'triangle', 0.13, 1180);
                    }
                    pads.splice(i, 1);
                }
            }
        }

        function endGame() {
            active = false; paused = false;
            if (raf) cancelAnimationFrame(raf);
            best = saveBestScore(BEST_KEY, score, ID + '-best');
            const coins = Math.floor(score / 110);
            if (coins > 0) safeCoins(coins, '⚡ Tron Grid Winnings!', ID, false);
            setElText(ID + '-status', `💥 DEREZZED on Round ${round}! Wins: ${wins} • Score ${score}!`);
            safeSfx('gameover');
            updateHud();
            draw('⚡ DEREZZED!', `Round ${round} • Wins ${wins} • Score ${score} • Best ${best} • Tap or START!`, '#22d3ee');
        }

        function update(dt) {
            clock += dt;
            if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
            if (roundBannerT > 0) roundBannerT = Math.max(0, roundBannerT - dt);
            if (onlineRole === 'guest') {
                updateParticles(particles, dt, 0);
                updatePopups(popups, dt);
                updateHud();
                return;
            }

            roundTime += dt;
            padTimer -= dt;
            if (padTimer <= 0) {
                spawnPad();
                padTimer = 4.2;
            }

            // Shrinking electric storm wall after 9s!
            if (roundTime > 9) {
                const targetShrink = Math.min(18, Math.floor((roundTime - 9) * 0.75));
                if (targetShrink > shrink) {
                    shrink = targetShrink;
                    playTone(180 + shrink * 14, 0.08, 'sawtooth', 0.06);
                }
            }

            // Vaporize dead cycle trails after brief flash
            for (let i = vaporizing.length - 1; i >= 0; i--) {
                const v = vaporizing[i];
                v.t -= dt;
                if (v.t <= 0) {
                    for (const pt of v.trail) {
                        if (grid[pt.y * COLS + pt.x] === v.id) grid[pt.y * COLS + pt.x] = 0;
                    }
                    vaporizing.splice(i, 1);
                }
            }

            const player = cycles[0];
            if (player && player.alive) {
                player.boosting = boostHeld && player.boost > 4;
            }

            const baseTick = Math.max(0.038, 0.068 - (round - 1) * 0.004);
            stepAccum += dt;
            while (stepAccum >= baseTick) {
                stepAccum -= baseTick;
                for (const c of cycles) {
                    if (!c.alive) continue;
                    stepCycle(c);
                    if (!c.alive) continue;
                    if (c.boosting && c.boost > 0) {
                        c.boost = Math.max(0, c.boost - 6.5);
                        c.boostCarry += 0.65;
                        if (c.boostCarry >= 1) {
                            c.boostCarry -= 1;
                            stepCycle(c);
                        }
                    } else {
                        c.boost = Math.min(100, c.boost + 0.65);
                    }
                }
                if (player && player.alive) score += 2;

                // Check round win/loss
                if (onlineRole === 'host') {
                    const aliveHumans = cycles.filter(c => c.humanSlot >= 0 && c.alive);
                    if (aliveHumans.length <= 1) {
                        active = false; paused = false;
                        if (raf) cancelAnimationFrame(raf);
                        const win = aliveHumans[0] || { humanSlot: 0, name: 'Draw' };
                        onlineWinSlot = win.humanSlot; onlineWinName = win.name;
                        const iWon = aliveHumans.length === 1 && win.humanSlot === 0;
                        if (iWon) { safeCoins(20, '⚡ Online Tron Lightcycles Win!', ID, false); safeConfetti(28); safeSfx('fanfare'); }
                        else safeSfx('gameover');
                        updateHud();
                        draw(iWon ? '👑 YOU WON THE GRID!' : `⚡ ${win.name} WINS!`, 'Press 🔄 Rematch in the live bar!', iWon ? '#fde047' : '#22d3ee');
                        return;
                    }
                    continue;
                }
                if (!player || !player.alive) {
                    endGame();
                    return;
                }
                const rivalsAlive = cycles.slice(1).filter(c => c.alive).length;
                if (rivalsAlive === 0) {
                    wins++;
                    const winPts = 280 + round * 90;
                    score += winPts;
                    best = saveBestScore(BEST_KEY, score, ID + '-best');
                    safeCoins(10, `⚡ Tron Round ${round} Victory!`, ID, true);
                    safeConfetti(22);
                    playChord([523, 659, 784, 1046], 0.36, 'triangle', 0.14);
                    spawnPopup(popups, W / 2, H / 2 - 20, `🏆 ROUND ${round} WON! +${winPts}`, '#fde047', 22);
                    round++;
                    setElText(ID + '-status', `🏆 Round ${round - 1} Champion! Entering faster Round ${round}!`);
                    setupRound();
                    break;
                }
            }

            updateParticles(particles, dt, 0);
            updatePopups(popups, dt);
            updateHud();
        }

        function draw(overlayTitle, overlaySub, accent) {
            ctx.save();
            if (shakeT > 0) ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);

            // Deep Tron dark grid
            ctx.fillStyle = '#020617';
            ctx.fillRect(0, 0, W, H);

            ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)';
            ctx.lineWidth = 1;
            for (let gx = 0; gx <= W; gx += 24) {
                ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
            }
            for (let gy = 0; gy <= H; gy += 24) {
                ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
            }

            // Shrinking Crimson Storm Border
            if (shrink > 0) {
                const sPx = shrink * CELL;
                ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
                ctx.fillRect(0, 0, W, sPx);
                ctx.fillRect(0, H - sPx, W, sPx);
                ctx.fillRect(0, sPx, sPx, H - sPx * 2);
                ctx.fillRect(W - sPx, sPx, sPx, H - sPx * 2);
                ctx.strokeStyle = '#fb7185';
                ctx.lineWidth = 3;
                ctx.strokeRect(sPx, sPx, W - sPx * 2, H - sPx * 2);
            } else {
                ctx.strokeStyle = '#22d3ee';
                ctx.lineWidth = 3;
                ctx.strokeRect(2, 2, W - 4, H - 4);
            }

            // Nitro Boost Pads
            for (const p of pads) {
                const px = p.x * CELL + CELL / 2, py = p.y * CELL + CELL / 2;
                const r = 10 + Math.sin(clock * 8 + p.pulse) * 2.5;
                ctx.fillStyle = 'rgba(74, 222, 128, 0.25)';
                ctx.beginPath(); ctx.arc(px, py, r + 5, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#4ade80';
                ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#0f172a';
                ctx.font = '900 12px Outfit, sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('⚡', px, py);
            }

            // Vaporizing trails (flashing)
            for (const v of vaporizing) {
                ctx.save();
                ctx.globalAlpha = clamp(v.t / 0.42, 0, 1);
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = CELL - 2;
                ctx.lineCap = 'round'; ctx.lineJoin = 'round';
                ctx.beginPath();
                for (let i = 0; i < v.trail.length; i++) {
                    const tx = v.trail[i].x * CELL + CELL / 2;
                    const ty = v.trail[i].y * CELL + CELL / 2;
                    if (i === 0) ctx.moveTo(tx, ty); else ctx.lineTo(tx, ty);
                }
                ctx.stroke();
                ctx.restore();
            }

            // Live Cycle Neon Plasma Walls & Cycle Heads
            for (const c of cycles) {
                if (!c.alive || c.trail.length === 0) continue;
                ctx.save();
                // Outer neon glow ribbon
                ctx.strokeStyle = c.col;
                ctx.globalAlpha = 0.32;
                ctx.lineWidth = CELL + 5;
                ctx.lineCap = 'round'; ctx.lineJoin = 'round';
                ctx.beginPath();
                for (let i = 0; i < c.trail.length; i++) {
                    const tx = c.trail[i].x * CELL + CELL / 2;
                    const ty = c.trail[i].y * CELL + CELL / 2;
                    if (i === 0) ctx.moveTo(tx, ty); else ctx.lineTo(tx, ty);
                }
                ctx.stroke();

                // Bright inner plasma beam
                ctx.globalAlpha = 1;
                ctx.strokeStyle = c.col;
                ctx.lineWidth = CELL - 2;
                ctx.stroke();
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 2;
                ctx.stroke();

                // Futuristic Lightcycle Head
                const hx = c.x * CELL + CELL / 2, hy = c.y * CELL + CELL / 2;
                ctx.translate(hx, hy);
                ctx.rotate(c.dir * Math.PI / 2);
                ctx.fillStyle = c.boosting ? '#ffffff' : c.glow;
                rRect(ctx, -9, -5.5, 18, 11, 4); ctx.fill();
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(0, -3.5, 5, 7);
                if (c.boosting) {
                    ctx.fillStyle = '#fde047';
                    ctx.beginPath(); ctx.moveTo(-9, -4); ctx.lineTo(-19, 0); ctx.lineTo(-9, 4); ctx.closePath(); ctx.fill();
                }
                ctx.restore();
                if (onlineRole !== 'none' && c.humanSlot >= 0) {
                    const isMe = c.humanSlot === onlineSlot;
                    const lbl = isMe ? 'YOU' : ('👥 ' + c.name);
                    const tw = Math.max(36, lbl.length * 6.5 + 10);
                    ctx.save();
                    ctx.fillStyle = isMe ? '#0284c7' : '#d97706';
                    rRect(ctx, hx - tw / 2, hy - 22, tw, 13, 6); ctx.fill();
                    ctx.fillStyle = '#ffffff'; ctx.font = '900 10px Outfit, sans-serif'; ctx.textAlign = 'center';
                    ctx.fillText(lbl, hx, hy - 12);
                    ctx.restore();
                }
            }

            // On-canvas Boost Meter (top-left) & Controls hint
            const player = getMyCycle();
            if (player) {
                ctx.fillStyle = 'rgba(15,23,42,0.82)';
                rRect(ctx, 14, 12, 168, 28, 10); ctx.fill();
                ctx.fillStyle = '#1e293b';
                rRect(ctx, 74, 20, 96, 12, 6); ctx.fill();
                ctx.fillStyle = player.boosting ? '#fde047' : '#22d3ee';
                rRect(ctx, 74, 20, 96 * (player.boost / 100), 12, 6); ctx.fill();
                ctx.fillStyle = '#e2e8f0';
                ctx.font = '900 11px Outfit, sans-serif';
                ctx.textAlign = 'left';
                ctx.fillText('⚡ BOOST', 22, 30);
            }

            if (roundBannerT > 0) {
                ctx.save();
                ctx.globalAlpha = clamp(roundBannerT, 0, 1);
                ctx.fillStyle = 'rgba(15,23,42,0.85)';
                rRect(ctx, W / 2 - 175, 54, 350, 42, 12); ctx.fill();
                ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 2; ctx.stroke();
                ctx.fillStyle = '#fde047';
                ctx.font = '900 18px DynaPuff, Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(bannerText, W / 2, 80);
                ctx.restore();
            }

            drawParticles(ctx, particles);
            drawPopups(ctx, popups);
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
            ctx.restore();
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

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; round = 1; wins = 0; boostHeld = false;
            particles = []; popups = [];
            setupRound();
            setPauseBtn(ID, false);
            setElText(ID + '-status', '⚡ Steer with WASD / Arrows / Swipe! Hold Space/Shift for Nitro Boost & box rivals in!');
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            setPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                draw('⏸️ GRID PAUSED', 'Press Pause or tap screen to return to the Arena!', '#facc15');
            } else {
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function renderIdle() {
            if (!grid) setupRound();
            updateHud();
            draw('⚡ TRON LIGHTCYCLES!', 'WASD / Arrows / Swipe to steer • Hold Space for Nitro • Cut off 3 AI Lightcycles!', '#22d3ee');
        }

        function setPlayerDir(newDir) {
            if (onlineRole === 'guest') { localDesiredDir = newDir; return; }
            const p = cycles[0];
            if (!p || !p.alive) return;
            if ((newDir + 2) % 4 !== p.dir) p.nextDir = newDir;
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { if (onlineRole === 'none') start(); return; }
            if (paused) { togglePause(); return; }
            swipeStart = getCanvasPoint(canvas, e);
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused || !swipeStart) return;
            const pt = getCanvasPoint(canvas, e);
            const dx = pt.x - swipeStart.x, dy = pt.y - swipeStart.y;
            if (Math.hypot(dx, dy) > 22) {
                if (Math.abs(dx) > Math.abs(dy)) setPlayerDir(dx > 0 ? 0 : 2);
                else setPlayerDir(dy > 0 ? 1 : 3);
                swipeStart = pt;
            }
        });
        canvas.addEventListener('pointerup', (e) => {
            const myC = getMyCycle();
            if (!active || paused || !swipeStart) { swipeStart = null; return; }
            const pt = getCanvasPoint(canvas, e);
            if (dist(pt.x, pt.y, swipeStart.x, swipeStart.y) <= 22 && myC) {
                // Click quadrant relative to player cycle!
                const px = myC.x * CELL, py = myC.y * CELL;
                const dx = pt.x - px, dy = pt.y - py;
                if (Math.abs(dx) > Math.abs(dy)) setPlayerDir(dx > 0 ? 0 : 2);
                else setPlayerDir(dy > 0 ? 1 : 3);
            }
            swipeStart = null;
        });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); setPlayerDir(0); }
            if (e.key === 'ArrowDown'  || e.key === 's' || e.key === 'S') { e.preventDefault(); setPlayerDir(1); }
            if (e.key === 'ArrowLeft'  || e.key === 'a' || e.key === 'A') { e.preventDefault(); setPlayerDir(2); }
            if (e.key === 'ArrowUp'    || e.key === 'w' || e.key === 'W') { e.preventDefault(); setPlayerDir(3); }
            if (e.key === ' ' || e.key === 'Shift') {
                e.preventDefault();
                if (!active && onlineRole === 'none') start();
                else if (active) boostHeld = true;
            }
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === ' ' || e.key === 'Shift') boostHeld = false;
        });

        bindPanelButtons(ID, start, togglePause);
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P(ID, {
                allowMultiCount: true,
                allowLocal2P: false,
                soloLabel: '🤖 Solo vs AI Cycles',
                onStartMatch(ctxInfo) {
                    onlineRole = ctxInfo.role === 'host' ? 'host' : 'guest';
                    onlineSlot = typeof ctxInfo.slot === 'number' ? ctxInfo.slot : (onlineRole === 'host' ? 0 : 1);
                    onlineRoster = Array.isArray(ctxInfo.roster) ? ctxInfo.roster.slice() : [];
                    onlineWinSlot = -1; onlineWinName = '';
                    guestInputs = Object.create(null); localDesiredDir = -1;
                    start();
                },
                onStopMatch() { onlineRole = 'none'; onlineSlot = 0; onlineRoster = []; active = false; if (raf) cancelAnimationFrame(raf); renderIdle(); },
                onSolo() { onlineRole = 'none'; onlineSlot = 0; onlineRoster = []; start(); },
                packHostState() {
                    return {
                        sh: shrink,
                        pd: pads.map(p => [p.x, p.y]),
                        cs: cycles.map(c => {
                            // Compress trail by storing turning corner vertices only!
                            const tr = c.trail;
                            const pts = [];
                            if (tr.length) {
                                pts.push(tr[0].x, tr[0].y);
                                for (let i = 1; i < tr.length - 1; i++) {
                                    const dx1 = tr[i].x - tr[i - 1].x, dy1 = tr[i].y - tr[i - 1].y;
                                    const dx2 = tr[i + 1].x - tr[i].x, dy2 = tr[i + 1].y - tr[i].y;
                                    if (dx1 !== dx2 || dy1 !== dy2) pts.push(tr[i].x, tr[i].y);
                                }
                                const last = tr[tr.length - 1];
                                if (tr.length > 1) pts.push(last.x, last.y);
                            }
                            return [c.x, c.y, c.dir, c.alive ? 1 : 0, Math.round(c.boost), c.boosting ? 1 : 0, c.humanSlot, c.name, pts];
                        }),
                        over: !active && onlineWinSlot >= 0, win: onlineWinSlot, wn: onlineWinName
                    };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return;
                    if (typeof st.sh === 'number') shrink = st.sh;
                    if (Array.isArray(st.pd)) pads = st.pd.map(p => ({ x: p[0], y: p[1], pulse: clock }));
                    if (Array.isArray(st.cs)) {
                        for (let i = 0; i < Math.min(cycles.length, st.cs.length); i++) {
                            const r = st.cs[i];
                            const c = cycles[i];
                            c.x = r[0]; c.y = r[1]; c.dir = r[2]; c.alive = r[3] !== 0;
                            c.boost = r[4]; c.boosting = r[5] !== 0; c.humanSlot = r[6];
                            if (r[7]) c.name = r[7];
                            if (Array.isArray(r[8])) {
                                const t = [];
                                for (let k = 0; k < r[8].length; k += 2) t.push({ x: r[8][k], y: r[8][k + 1] });
                                c.trail = t;
                            }
                        }
                    }
                    updateHud();
                    if (st.over && active) {
                        active = false; if (raf) cancelAnimationFrame(raf);
                        const iWon = st.win === onlineSlot;
                        if (iWon) { safeCoins(20, '⚡ Online Tron Lightcycles Win!', ID, false); safeConfetti(28); safeSfx('fanfare'); }
                        else safeSfx('gameover');
                        draw(iWon ? '👑 YOU WON THE GRID!' : `⚡ ${st.wn || 'HOST'} WINS!`, 'Press 🔄 Rematch in the live bar!', iWon ? '#fde047' : '#22d3ee');
                    }
                },
                packGuestInput() { return { dir: localDesiredDir, boost: boostHeld ? 1 : 0 }; },
                applyGuestInput(inp, slot) {
                    if (!inp || onlineRole !== 'host') return;
                    guestInputs[slot || 1] = { dir: typeof inp.dir === 'number' ? inp.dir : -1, boost: inp.boost ? 1 : 0 };
                }
            });
        }
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 8: 🎹 NEON PIANO TILES (piano)
    // High-speed 4-lane musical rhythm tapper! Real synthesized melodies, Fever 4x & rising BPM!
    // =========================================================================
    (function initPianoGame() {
        const ID = 'piano';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_piano_best';
        const BOARD_X = 140, LANE_W = 110, BOARD_W = LANE_W * 4;
        const HIT_Y = 398, TILE_H = 82;

        const LANE_COLS = ['#22d3ee', '#4ade80', '#facc15', '#f472b6'];
        const LANE_KEYS = ['D', 'F', 'J', 'K'];

        // Musical note frequencies (Hz)
        const N = {
            C4: 261.6, D4: 293.7, Ds4: 311.1, E4: 329.6, F4: 349.2, Fs4: 370.0, G4: 392.0, Gs4: 415.3, A4: 440.0, B4: 493.9,
            C5: 523.3, D5: 587.3, Ds5: 622.3, E5: 659.3, F5: 698.5, G5: 784.0, A5: 880.0
        };

        const SONGS = [
            {
                name: 'Ode to Joy',
                baseBpm: 112,
                notes: [
                    [2, N.E4], [2, N.E4], [3, N.F4], [3, N.G4], [3, N.G4], [2, N.F4], [1, N.E4], [0, N.D4],
                    [0, N.C4], [0, N.C4], [1, N.D4], [2, N.E4], [2, N.E4], [1, N.D4], [1, N.D4],
                    [2, N.E4], [2, N.E4], [3, N.F4], [3, N.G4], [3, N.G4], [2, N.F4], [1, N.E4], [0, N.D4],
                    [0, N.C4], [0, N.C4], [1, N.D4], [2, N.E4], [1, N.D4], [0, N.C4], [0, N.C4]
                ]
            },
            {
                name: 'Twinkle Synth',
                baseBpm: 122,
                notes: [
                    [0, N.C4], [0, N.C4], [2, N.G4], [2, N.G4], [3, N.A4], [3, N.A4], [2, N.G4],
                    [1, N.F4], [1, N.F4], [2, N.E4], [2, N.E4], [1, N.D4], [1, N.D4], [0, N.C4],
                    [2, N.G4], [2, N.G4], [1, N.F4], [1, N.F4], [2, N.E4], [2, N.E4], [1, N.D4],
                    [2, N.G4], [2, N.G4], [1, N.F4], [1, N.F4], [2, N.E4], [2, N.E4], [1, N.D4],
                    [0, N.C4], [0, N.C4], [2, N.G4], [3, N.A4], [2, N.G4], [1, N.F4], [0, N.C4]
                ]
            },
            {
                name: 'Für Elise',
                baseBpm: 128,
                notes: [
                    [3, N.E5], [2, N.Ds5], [3, N.E5], [2, N.Ds5], [3, N.E5], [1, N.B4], [2, N.D5], [1, N.C5], [0, N.A4],
                    [0, N.C4], [1, N.E4], [2, N.A4], [3, N.B4], [1, N.E4], [2, N.Gs4], [2, N.B4], [3, N.C5],
                    [3, N.E5], [2, N.Ds5], [3, N.E5], [2, N.Ds5], [3, N.E5], [1, N.B4], [2, N.D5], [1, N.C5], [0, N.A4],
                    [0, N.C4], [1, N.E4], [2, N.A4], [3, N.B4], [1, N.E4], [3, N.C5], [2, N.B4], [0, N.A4]
                ]
            },
            {
                name: 'Arcade Synth',
                baseBpm: 138,
                notes: [
                    [0, N.C5], [1, N.E5], [2, N.G5], [3, N.E5], [2, N.F5], [1, N.D5], [2, N.G5], [0, N.C5],
                    [1, N.D5], [2, N.F5], [3, N.A5], [2, N.F5], [3, N.G5], [2, N.E5], [1, N.D5], [0, N.C5],
                    [0, N.C5], [2, N.G4], [1, N.E5], [3, N.G5], [2, N.F5], [1, N.E5], [0, N.D5], [2, N.G5],
                    [3, N.A5], [2, N.G5], [1, N.F5], [0, N.E5], [1, N.D5], [2, N.E5], [0, N.C5], [3, N.C5]
                ]
            }
        ];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), combo = 0, maxCombo = 0;
        let songIdx = 0, noteCursor = 0, loopCount = 0, bpm = 112;
        let feverShield = false, tiles = [], laneFlash = [0, 0, 0, 0], eqBars = new Array(16).fill(0.15);
        let spawnTimer = 0, particles = [], popups = [], clock = 0, shakeT = 0;

        function playPianoNote(freq, isGold) {
            playTone(freq, 0.28, 'triangle', 0.16);
            playTone(freq * 2, 0.16, 'sine', 0.06);
            if (isGold) playTone(freq * 1.5, 0.24, 'sine', 0.07);
        }

        function getMultiplier() {
            if (combo >= 40) return 4;
            if (combo >= 24) return 3;
            if (combo >= 10) return 2;
            return 1;
        }

        function updateHud() {
            const s = SONGS[songIdx];
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `${combo}🔥 • ${Math.round(bpm)} BPM`);
            setElText(ID + '-stat3', `${s.name}${feverShield ? ' 🛡️' : ''}`);
            setElText(ID + '-best', best);
        }

        function spawnNextNote() {
            const song = SONGS[songIdx];
            const entry = song.notes[noteCursor];
            const lane = entry[0];
            const freq = entry[1];
            const isGold = (noteCursor > 0 && noteCursor % 10 === 0);
            tiles.push({
                lane,
                freq,
                y: -TILE_H,
                hit: false,
                isGold,
                songIdx
            });

            // Occasional chord double-tile on Loop 2+
            if (loopCount >= 1 && noteCursor % 7 === 0) {
                const altLane = (lane + 2) % 4;
                tiles.push({
                    lane: altLane,
                    freq: freq * 1.25,
                    y: -TILE_H,
                    hit: false,
                    isGold: false,
                    songIdx
                });
            }

            noteCursor++;
            if (noteCursor >= song.notes.length) {
                noteCursor = 0;
                songIdx = (songIdx + 1) % SONGS.length;
                if (songIdx === 0) loopCount++;
                bpm = Math.min(205, SONGS[songIdx].baseBpm + loopCount * 16);
                score += 220;
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                safeCoins(8, `🎹 Cleared ${song.name}!`, ID, true);
                safeConfetti(18);
                spawnPopup(popups, W / 2, 140, `🎵 ${song.name.toUpperCase()} CLEAR! +220`, '#fde047', 19);
                setElText(ID + '-status', `🎹 Now Playing: ${SONGS[songIdx].name} (${Math.round(bpm)} BPM)!`);
            }
        }

        function missHit(reason, lane) {
            if (feverShield) {
                feverShield = false;
                combo = Math.floor(combo / 2);
                shakeT = 0.22;
                const lx = BOARD_X + lane * LANE_W + LANE_W / 2;
                spawnPopup(popups, lx, HIT_Y - 26, '🛡️ FEVER SHIELD SAVED!', '#38bdf8', 16);
                playTone(220, 0.2, 'sawtooth', 0.12, 440);
                updateHud();
                return;
            }
            active = false; paused = false;
            if (raf) cancelAnimationFrame(raf);
            best = saveBestScore(BEST_KEY, score, ID + '-best');
            const coins = Math.floor(score / 130);
            if (coins > 0) safeCoins(coins, '🎹 Piano Virtuoso Bonus!', ID, false);
            playChord([140, 152, 165], 0.35, 'sawtooth', 0.14);
            setElText(ID + '-status', `🎹 ${reason} • Max Combo ${maxCombo}🔥 • Score ${score}!`);
            updateHud();
            draw('🎹 SONG STOPPED!', `${reason} • Score ${score} • Best ${best} • Tap or START to jam again!`, '#f472b6');
        }

        function tapLane(lane) {
            if (!active || paused) return;
            laneFlash[lane] = 1;
            const lx = BOARD_X + lane * LANE_W + LANE_W / 2;

            // Find lowest unhit tile in this lane inside hit zone
            let target = null, bestY = -1e9;
            for (const t of tiles) {
                if (!t.hit && t.lane === lane) {
                    const center = t.y + TILE_H / 2;
                    if (center >= 240 && center <= H + 20 && t.y > bestY) {
                        bestY = t.y;
                        target = t;
                    }
                }
            }

            if (!target) {
                missHit(`Wrong key [${LANE_KEYS[lane]}]!`, lane);
                return;
            }

            target.hit = true;
            const center = target.y + TILE_H / 2;
            const diff = Math.abs(center - HIT_Y);
            const rating = diff < 32 ? 'PERFECT!' : (diff < 68 ? 'GREAT!' : 'GOOD');
            const basePts = rating === 'PERFECT!' ? 30 : (rating === 'GREAT!' ? 20 : 12);
            combo++;
            if (combo > maxCombo) maxCombo = combo;
            if (combo === 40 && !feverShield) {
                feverShield = true;
                spawnPopup(popups, W / 2, 220, '🔥 4× FEVER + SHIELD!', '#fde047', 20);
            }
            const mult = getMultiplier() * (target.isGold ? 2 : 1);
            const pts = basePts * mult;
            score += pts;
            best = saveBestScore(BEST_KEY, score, ID + '-best');

            playPianoNote(target.freq, target.isGold);
            spawnParticles(particles, lx, HIT_Y, [LANE_COLS[lane], '#ffffff', '#fde047'], target.isGold ? 18 : 10, 175, 4, 0.45);
            spawnPopup(popups, lx, HIT_Y - 26, `${rating} +${pts}`, target.isGold ? '#fde047' : LANE_COLS[lane], rating === 'PERFECT!' ? 16 : 14);
            // Pulse visualizer bars!
            for (let i = 0; i < eqBars.length; i++) {
                eqBars[i] = Math.min(1, eqBars[i] + 0.35 + Math.random() * 0.5);
            }
            updateHud();
        }

        function update(dt) {
            clock += dt;
            if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
            for (let i = 0; i < 4; i++) laneFlash[i] = Math.max(0, laneFlash[i] - dt * 4.5);
            for (let i = 0; i < eqBars.length; i++) eqBars[i] = Math.max(0.08, eqBars[i] - dt * 1.9);

            const beatSec = 60 / bpm;
            const fallSpd = 215 + bpm * 1.55;
            spawnTimer -= dt;
            if (spawnTimer <= 0) {
                spawnNextNote();
                spawnTimer = beatSec * 0.88;
            }

            for (let i = tiles.length - 1; i >= 0; i--) {
                const t = tiles[i];
                t.y += fallSpd * dt;
                if (t.hit) {
                    tiles.splice(i, 1);
                    continue;
                }
                if (t.y > H - 14) {
                    tiles.splice(i, 1);
                    missHit('Missed a tile!', t.lane);
                    if (!active) return;
                }
            }

            updateParticles(particles, dt, 180);
            updatePopups(popups, dt);
        }

        function draw(overlayTitle, overlaySub, accent) {
            const mult = getMultiplier();
            const fever = mult >= 4;

            ctx.save();
            if (shakeT > 0) ctx.translate((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9);

            // Synth stage backdrop
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, fever ? '#2e1065' : '#090d1f');
            bg.addColorStop(1, '#020617');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);

            // Side Audio Equalizer Bars (left & right wings)
            for (let i = 0; i < 8; i++) {
                const hL = eqBars[i] * 140;
                const hR = eqBars[i + 8] * 140;
                ctx.fillStyle = LANE_COLS[i % 4];
                ctx.globalAlpha = 0.55;
                ctx.fillRect(14 + i * 14, H - 30 - hL, 9, hL);
                ctx.fillRect(BOARD_X + BOARD_W + 16 + i * 14, H - 30 - hR, 9, hR);
            }
            ctx.globalAlpha = 1;

            // Left Wing Info (Multiplier + Song)
            ctx.fillStyle = '#0f172a';
            ctx.strokeStyle = fever ? '#fde047' : '#334155';
            ctx.lineWidth = 2.5;
            rRect(ctx, 12, 22, 116, 124, 14); ctx.fill(); ctx.stroke();
            ctx.textAlign = 'center';
            ctx.fillStyle = '#94a3b8';
            ctx.font = '800 11px Outfit, sans-serif';
            ctx.fillText('MULTIPLIER', 70, 44);
            ctx.fillStyle = fever ? '#fde047' : '#38bdf8';
            ctx.font = '900 34px DynaPuff, Outfit, sans-serif';
            ctx.fillText(`${mult}×`, 70, 84);
            ctx.fillStyle = fever ? '#f472b6' : '#cbd5e1';
            ctx.font = '900 11px Outfit, sans-serif';
            ctx.fillText(fever ? '🔥 FEVER!' : `${combo} COMBO`, 70, 122);

            // Right Wing Info (Song + BPM)
            ctx.fillStyle = '#0f172a';
            ctx.strokeStyle = '#334155'; ctx.lineWidth = 2.5;
            rRect(ctx, BOARD_X + BOARD_W + 12, 22, 116, 124, 14); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#94a3b8';
            ctx.font = '800 11px Outfit, sans-serif';
            ctx.fillText('NOW PLAYING', BOARD_X + BOARD_W + 70, 44);
            ctx.fillStyle = '#fde047';
            ctx.font = '900 13px Outfit, sans-serif';
            ctx.fillText(SONGS[songIdx].name, BOARD_X + BOARD_W + 70, 72);
            ctx.fillStyle = '#4ade80';
            ctx.font = '900 18px Outfit, sans-serif';
            ctx.fillText(`${Math.round(bpm)} BPM`, BOARD_X + BOARD_W + 70, 102);
            ctx.fillStyle = feverShield ? '#38bdf8' : '#64748b';
            ctx.font = '800 10px Outfit, sans-serif';
            ctx.fillText(feverShield ? '🛡️ SHIELD ON' : '40🔥 = SHIELD', BOARD_X + BOARD_W + 70, 128);

            // 4-Lane Piano Highway
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(BOARD_X, 0, BOARD_W, H);
            for (let i = 0; i < 4; i++) {
                const lx = BOARD_X + i * LANE_W;
                if (laneFlash[i] > 0) {
                    const grad = ctx.createLinearGradient(0, HIT_Y, 0, 80);
                    grad.addColorStop(0, LANE_COLS[i]);
                    grad.addColorStop(1, 'rgba(0,0,0,0)');
                    ctx.save();
                    ctx.globalAlpha = laneFlash[i] * 0.42;
                    ctx.fillStyle = grad;
                    ctx.fillRect(lx, 80, LANE_W, HIT_Y - 80);
                    ctx.restore();
                }
                ctx.strokeStyle = 'rgba(148,163,184,0.22)';
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, H); ctx.stroke();
            }
            ctx.strokeStyle = fever ? '#fde047' : '#38bdf8';
            ctx.lineWidth = 3;
            ctx.strokeRect(BOARD_X, 0, BOARD_W, H);

            // Hit Line
            ctx.fillStyle = 'rgba(255,255,255,0.12)';
            ctx.fillRect(BOARD_X, HIT_Y - 22, BOARD_W, 44);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(BOARD_X, HIT_Y); ctx.lineTo(BOARD_X + BOARD_W, HIT_Y); ctx.stroke();

            // Falling Glossy Piano Tiles
            for (const t of tiles) {
                const tx = BOARD_X + t.lane * LANE_W + 8;
                const col = t.isGold ? '#facc15' : LANE_COLS[t.lane];
                ctx.fillStyle = col;
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 2.5;
                rRect(ctx, tx, t.y, LANE_W - 16, TILE_H, 12);
                ctx.fill(); ctx.stroke();

                // Glossy top shine
                ctx.fillStyle = 'rgba(255,255,255,0.34)';
                rRect(ctx, tx + 6, t.y + 6, LANE_W - 28, 16, 6); ctx.fill();

                ctx.fillStyle = '#0f172a';
                ctx.font = '900 18px Outfit, sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(t.isGold ? '★ 2×' : '♪', tx + (LANE_W - 16) / 2, t.y + TILE_H / 2 + 4);
            }

            // Bottom Piano Keys (D, F, J, K)
            for (let i = 0; i < 4; i++) {
                const kx = BOARD_X + i * LANE_W + 5;
                const pressed = laneFlash[i] > 0.25;
                ctx.fillStyle = pressed ? LANE_COLS[i] : '#1e293b';
                ctx.strokeStyle = LANE_COLS[i];
                ctx.lineWidth = 3;
                rRect(ctx, kx, HIT_Y + 6 + (pressed ? 4 : 0), LANE_W - 10, 68, 12);
                ctx.fill(); ctx.stroke();

                ctx.fillStyle = pressed ? '#0f172a' : '#f8fafc';
                ctx.font = '900 22px Outfit, sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(LANE_KEYS[i], kx + (LANE_W - 10) / 2, HIT_Y + 42 + (pressed ? 4 : 0));
            }

            drawParticles(ctx, particles);
            drawPopups(ctx, popups);
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
            ctx.restore();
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

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; combo = 0; maxCombo = 0;
            songIdx = 0; noteCursor = 0; loopCount = 0; bpm = SONGS[0].baseBpm;
            feverShield = false; tiles = []; particles = []; popups = [];
            laneFlash = [0, 0, 0, 0]; spawnTimer = 0.25; shakeT = 0;
            setPauseBtn(ID, false);
            setElText(ID + '-status', '🎹 Tap lanes or press D / F / J / K when tiles hit the glowing line! Hit 40🔥 for Fever Shield!');
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            setPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                draw('⏸️ SYNTH PAUSED', 'Press Pause or tap screen to resume the melody!', '#facc15');
            } else {
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function renderIdle() {
            updateHud();
            draw('🎹 NEON PIANO TILES!', 'Press D / F / J / K or tap the 4 lanes to play real melodies with rising BPM!', '#f472b6');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (pt.x >= BOARD_X && pt.x <= BOARD_X + BOARD_W) {
                const lane = clamp(Math.floor((pt.x - BOARD_X) / LANE_W), 0, 3);
                tapLane(lane);
            }
        });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.repeat) return;
            const k = e.key.toLowerCase();
            if (k === ' ' && !active) { e.preventDefault(); start(); return; }
            if (!active || paused) return;
            let lane = -1;
            if (k === 'd' || k === '1' || e.key === 'ArrowLeft') lane = 0;
            else if (k === 'f' || k === '2' || e.key === 'ArrowDown') lane = 1;
            else if (k === 'j' || k === '3' || e.key === 'ArrowUp') lane = 2;
            else if (k === 'k' || k === '4' || e.key === 'ArrowRight') lane = 3;
            if (lane !== -1) {
                e.preventDefault();
                tapLane(lane);
            }
        });

        bindPanelButtons(ID, start, togglePause);
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 9: ✂️ CUT THE CANDY ROPE (rope)
    // 1100 stages: 1-12 by hand, 13-1000 classic, 1001-1100 super hard. No stage is a free fall.
    // =========================================================================
    (function initRopeGame() {
        const ID = 'rope';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_rope_best';
        const CANDY_R = 20;

        // ---- Physics core: one step is always 1/60 s, so a stage plays the same on every screen. ----
        // It only changes the world object w. The game reads w.ev (events of the last steps) for sound and sparks.
        const STEP = 1 / 60, SUB = 6, SDT = STEP / SUB, TAU = Math.PI * 2, GRAV = 560;
        const { sqrt, sin, cos, abs, atan2, floor, PI } = Math;
        const hyp = (x, y) => sqrt(x * x + y * y);
        // -1..1 for everything that moves to and fro (T = seconds for one round, ph = start phase 0..1)
        const wave = (o, n) => sin(TAU * (n * STEP / o.T + (o.ph || 0)));
        // Lasers and fans with a clock: true in the first part of each round
        const isOn = (o, n) => { const c = n * STEP / o.T + (o.ph || 0); return c - floor(c) < o.on; };
        const fanPower = (f, n) => (!f.T || isOn(f, n) ? 1 : (f.alt || 0));
        const inWind = (f, x, y) => (f.up ? abs(x - f.x) < 46 && y < f.y && y > f.y - f.range
            : abs(y - f.y) < 54 && (f.dir > 0 ? (x > f.x && x < f.x + f.range) : (x < f.x && x > f.x - f.range)));

        // Every rope has the same fields: T/dx/dy = rail, k = gummy, reel/min = pulls itself in, fuse = burns through, lock = chain
        const newRope = (r, id, born) => ({
            ax: r.ax, ay: r.ay, x0: r.ax, y0: r.ay, len: r.len, dx: r.dx || 0, dy: r.dy || 0, T: r.T || 0, ph: r.ph || 0, mx: 0, my: 0,
            k: r.k || 0, reel: r.reel || 0, min: r.min || 0, fuse: r.fuse || 0, lock: !!r.lock, id, born, cut: false
        });
        // A wooden board; far = squared distance from its middle at which the candy cannot touch it
        const solid = (x1, y1, x2, y2, hidden) => ({ x1, y1, x2, y2, hidden, mx: (x1 + x2) / 2, my: (y1 + y2) / 2, far: (hyp(x2 - x1, y2 - y1) / 2 + 26) ** 2, hit: false });

        function makeWorld(st) {
            const all = (list) => (list || []).map((o) => ({ ...o }));
            const w = {
                st, n: 0, x: st.candy.x, y: st.candy.y, vx: st.candy.vx || 0, vy: st.candy.vy || 0, px: st.candy.x, py: st.candy.y, down: 1,
                air: st.air || 0.999, bubble: null, gun: null, gunN: 0, tube: null, tubeN: 0, still: 0, end: '', ev: [], unlocked: false, open: !st.dome,
                ropes: st.ropes.map((r, i) => newRope(r, i + 1, 0)),
                stars: st.stars.map((s) => ({ x: s.x, y: s.y, got: false })),
                bubbles: (st.bubbles || []).map((b) => ({ ...b, active: true, holding: false, left: b.life || 0 })),
                bumpers: all(st.bumpers), hooks: (st.hooks || []).map((h) => ({ ...h, x: h.ax, y: h.ay, used: false })), fans: all(st.fans), spikes: all(st.spikes),
                springs: all(st.springs), portals: all(st.portals), guns: all(st.guns), balls: all(st.balls), lasers: all(st.lasers),
                keys: all(st.keys), orbs: all(st.orbs), solids: (st.planks || []).map((p) => solid(p.x1, p.y1, p.x2, p.y2, false)), cubie: { ...st.cubie, x0: st.cubie.x }
            };
            // The back of a spring is a small wooden block
            for (const s of w.springs) {
                const tx = -sin(s.a) * 26, ty = cos(s.a) * 26, bx = s.x - cos(s.a) * 7, by = s.y - sin(s.a) * 7;
                w.solids.push(solid(bx - tx, by - ty, bx + tx, by + ty, true));
            }
            if (st.inGun) { w.gun = w.guns[0]; w.x = w.px = w.gun.x; w.y = w.py = w.gun.y; }
            return w;
        }

        function cloneWorld(w) {
            const all = (list) => list.map((o) => ({ ...o }));
            const c = {
                ...w, ev: [], ropes: all(w.ropes), stars: all(w.stars), bubbles: all(w.bubbles), hooks: all(w.hooks), guns: all(w.guns),
                fans: all(w.fans), orbs: all(w.orbs), keys: all(w.keys), solids: all(w.solids), cubie: { ...w.cubie }
            };
            if (w.bubble) c.bubble = c.bubbles[w.bubbles.indexOf(w.bubble)];
            if (w.gun) c.gun = c.guns[w.guns.indexOf(w.gun)];
            return c;
        }

        const ballX = (b, n) => (b.arm ? b.x + b.arm * cos(TAU * (n * STEP / b.T + (b.ph || 0))) : b.x + (b.dx || 0) * wave(b, n));
        const ballY = (b, n) => (b.arm ? b.y + b.arm * sin(TAU * (n * STEP / b.T + (b.ph || 0))) : b.y + (b.dy || 0) * wave(b, n));
        const gunAngle = (g, k) => g.a + g.s * sin(TAU * k * STEP / g.T);

        // Tube curve: starts in the direction e of its funnel and ends in the exit direction a
        function tubePoint(p, t) {
            const u = 1 - t, b1 = 3 * u * u * t, b2 = 3 * u * t * t, b0 = u * u * u, b3 = t * t * t;
            return {
                x: b0 * p.x + b1 * (p.x + cos(p.e) * 110) + b2 * (p.bx - cos(p.a) * 110) + b3 * p.bx,
                y: b0 * p.y + b1 * (p.y + sin(p.e) * 110) + b2 * (p.by - sin(p.a) * 110) + b3 * p.by
            };
        }
        function leavePortal(w, p) {
            w.x = w.px = p.bx; w.y = w.py = p.by;
            w.vx = cos(p.a) * p.v; w.vy = sin(p.a) * p.v;
            w.ev.push(['portal', p]);
        }

        function dropRopes(w) { for (const r of w.ropes) if (!r.cut) { r.cut = true; w.ev.push(['snap', r]); } }
        function cutRope(w, r) {
            if (r.cut || w.end) return false;
            if (r.lock && !w.unlocked) { w.ev.push(['clink', r]); return false; }
            r.cut = true;
            w.ev.push(['cut', r]);
            return true;
        }
        function popBubble(w, why) {
            const b = w.bubble;
            if (!b) return false;
            b.active = b.holding = false;
            w.bubble = null;
            w.vy = Math.max(w.vy, -30);
            w.ev.push([why || 'pop', b]);
            return true;
        }
        function fireGun(w) {
            const g = w.gun;
            if (!g) return false;
            const a = gunAngle(g, w.n - w.gunN);
            w.gun = null;
            g.wait = true;
            w.x = g.x + cos(a) * 30; w.y = g.y + sin(a) * 30;
            w.vx = cos(a) * g.v; w.vy = sin(a) * g.v;
            w.ev.push(['fire', g]);
            return true;
        }
        // One player action: '1'..'9' cuts that rope, ' ' pops the bubble or fires the cannon
        function act(w, key) {
            if (w.end) return false;
            if (key === ' ') return w.gun ? fireGun(w) : popBubble(w);
            const r = w.ropes.find((q) => !q.cut && q.id === +key);
            return r ? cutRope(w, r) : false;
        }

        function stepWorld(w) {
            if (w.end) return;
            const n = ++w.n, cu = w.cubie;
            w.px = w.x; w.py = w.y;
            if (cu.dx) cu.x = cu.x0 + cu.dx * wave(cu, n);
            // The candy waits inside the cannon until the player fires
            if (w.gun) { w.x = w.gun.x; w.y = w.gun.y; w.vx = w.vy = 0; return; }
            // Inside a glass tube the candy rides along the curve and shoots out at its end
            if (w.tube) {
                const p = w.tube, q = tubePoint(p, (n - w.tubeN) / p.go);
                w.x = q.x; w.y = q.y;
                if (n - w.tubeN >= p.go) { w.tube = null; leavePortal(w, p); }
                return;
            }
            let x = w.x, y = w.y, vx = w.vx, vy = w.vy, held = false;
            // Rails move anchors, reels pull ropes in, fuses burn ropes through
            for (const r of w.ropes) {
                if (r.cut) continue;
                if (r.fuse && n >= r.born + r.fuse * 60) { r.cut = true; w.ev.push(['burnt', r]); continue; }
                held = true;
                if (r.T) { const q = wave(r, n); r.mx = (r.x0 + r.dx * q - r.ax) / SUB; r.my = (r.y0 + r.dy * q - r.ay) / SUB; }
                if (r.reel && r.len > r.min) r.len = Math.max(r.min, r.len - r.reel * STEP);
            }
            const ropes = w.ropes, fans = w.fans, solids = w.solids, air = w.air, g = GRAV * w.down;
            for (let s = 0; s < SUB; s++) {
                if (w.bubble) {
                    vy -= 145 * SDT;
                    vy = clamp(vy, -135, 90);
                    vx *= 0.992;
                } else {
                    vy += g * SDT;
                    vx *= air;
                }
                for (let i = 0; i < fans.length; i++) {
                    const f = fans[i];
                    if (!inWind(f, x, y)) continue;
                    if (f.up) vy -= 1150 * fanPower(f, n) * SDT; else vx += f.dir * 520 * fanPower(f, n) * SDT;
                }
                x += vx * SDT;
                y += vy * SDT;
                for (let i = 0; i < ropes.length; i++) {
                    const r = ropes[i];
                    if (r.cut) continue;
                    if (r.T) { r.ax += r.mx; r.ay += r.my; }
                    const dx = x - r.ax, dy = y - r.ay, d = hyp(dx, dy) || 0.001;
                    if (d <= r.len) continue;
                    const nx = dx / d, ny = dy / d;
                    if (r.k) {
                        // Gummy rope: pulls like a spring instead of stopping the candy
                        const pull = (r.k * (d - r.len) + 0.5 * (vx * nx + vy * ny)) * SDT;
                        vx -= nx * pull; vy -= ny * pull;
                        continue;
                    }
                    x = r.ax + nx * r.len;
                    y = r.ay + ny * r.len;
                    const out = r.T ? (vx - r.mx / SDT) * nx + (vy - r.my / SDT) * ny : vx * nx + vy * ny;
                    if (out > 0) { vx -= out * nx; vy -= out * ny; }
                }
                for (let i = 0; i < solids.length; i++) {
                    const p = solids[i];
                    if ((x - p.mx) * (x - p.mx) + (y - p.my) * (y - p.my) > p.far) continue;
                    const q = pointToSegInfo(x, y, p.x1, p.y1, p.x2, p.y2);
                    if (q.dist >= CANDY_R + 5) continue;
                    if (!p.hit && !p.hidden) { p.hit = true; w.ev.push(['slide', p]); }
                    x = q.cx + q.nx * (CANDY_R + 5); y = q.cy + q.ny * (CANDY_R + 5);
                    const into = vx * q.nx + vy * q.ny;
                    if (into < 0) {
                        const back = into < -40 ? 1.42 : 1;
                        vx = (vx - back * into * q.nx) * 0.9992; vy = (vy - back * into * q.ny) * 0.9992;
                        if (into < -60) w.ev.push(['knock', p, -into]);
                    }
                }
                if (x < CANDY_R + 6) { x = CANDY_R + 6; vx = abs(vx) * 0.6; }
                if (x > W - CANDY_R - 6) { x = W - CANDY_R - 6; vx = -abs(vx) * 0.6; }
            }

            for (const f of fans) {
                const inside = inWind(f, x, y);
                if (inside && !f.inside) w.ev.push(['wind', f]);
                f.inside = inside;
            }
            // Magnetic hooks grab the candy with a new rope
            for (const h of w.hooks) {
                if (h.used) continue;
                if (h.T) { const q = wave(h, n); h.x = h.ax + (h.dx || 0) * q; h.y = h.ay + (h.dy || 0) * q; }
                const d = hyp(x - h.x, y - h.y);
                if (d > h.r) continue;
                h.used = held = true;
                const r = newRope(h, w.ropes.length + 1, n);
                r.ax = h.x; r.ay = h.y; r.len = Math.min(h.len, d);
                w.ropes.push(r);
                w.ev.push(['hook', h]);
            }
            for (const b of w.bubbles) {
                if (b.active && !w.bubble && hyp(x - b.x, y - b.y) < 34) {
                    b.holding = true;
                    w.bubble = b;
                    vy = -75;
                    w.ev.push(['bubble', b]);
                }
                if (b.holding) {
                    b.x = x; b.y = y;
                    if (b.life && (b.left -= STEP) <= 0) { w.vy = vy; popBubble(w, 'burst'); vy = w.vy; }
                }
            }
            for (const b of w.bumpers) {
                const d = hyp(x - b.x, y - b.y);
                if (d >= CANDY_R + b.r) continue;
                const nx = (x - b.x) / (d || 1), ny = (y - b.y) / (d || 1);
                x = b.x + nx * (CANDY_R + b.r + 2); y = b.y + ny * (CANDY_R + b.r + 2);
                vx = b.kickX; vy = b.kickY;
                w.ev.push(['bump', b]);
            }
            // A spring throws the candy the way it points; its cup shape pulls the flight towards the middle
            for (const s of w.springs) {
                const nx = cos(s.a), ny = sin(s.a), dx = x - s.x, dy = y - s.y, up = dx * nx + dy * ny, side = dx * -ny + dy * nx;
                if (up <= 0 || up > CANDY_R + 7 || abs(side) > 36 || vx * nx + vy * ny > 0) continue;
                const fx = nx * 150 + ny * side, fy = ny * 150 - nx * side, f = s.v / hyp(fx, fy);
                vx = fx * f; vy = fy * f;
                w.ev.push(['spring', s]);
            }
            for (const p of w.portals) {
                if (hyp(x - p.x, y - p.y) >= 30) continue;
                dropRopes(w);
                held = false;
                if (p.go) { w.tube = p; w.tubeN = n; w.x = p.x; w.y = p.y; w.vx = w.vy = 0; w.ev.push(['tube', p]); return; }
                leavePortal(w, p);
                x = w.x; y = w.y; vx = w.vx; vy = w.vy;
                break;
            }
            for (const o of w.orbs) {
                if (o.used || hyp(x - o.x, y - o.y) >= CANDY_R + 17) continue;
                o.used = true;
                w.down = -w.down;
                w.ev.push(['orb', o]);
            }
            for (const k of w.keys) {
                if (k.got || hyp(x - k.x, y - k.y) >= CANDY_R + 18) continue;
                k.got = w.unlocked = true;
                w.ev.push(['key', k]);
            }
            let left = 0;
            for (const s of w.stars) {
                if (s.got) continue;
                if (hyp(x - s.x, y - s.y) < CANDY_R + 18) { s.got = true; w.ev.push(['star', s]); } else left++;
            }
            for (const c of w.guns) {
                const d = hyp(x - c.x, y - c.y);
                if (c.wait) { if (d > 64) c.wait = false; continue; }
                if (d >= 32 || w.bubble) continue;
                dropRopes(w);
                w.gun = c; w.gunN = n;
                x = c.x; y = c.y; vx = vy = 0;
                w.ev.push(['load', c]);
                break;
            }
            w.x = x; w.y = y; w.vx = vx; w.vy = vy;
            if (w.gun) return;

            for (const sp of w.spikes) {
                if (x + CANDY_R - 4 > sp.x && x - CANDY_R + 4 < sp.x + sp.w && abs(y - sp.y) < CANDY_R + 10) { w.end = 'spike'; return; }
            }
            for (const b of w.balls) {
                if (hyp(x - ballX(b, n), y - ballY(b, n)) < CANDY_R - 3 + b.r) { w.end = 'spike'; return; }
            }
            for (const l of w.lasers) {
                if (isOn(l, n) && pointToSegInfo(x, y, l.x1, l.y1, l.x2, l.y2).dist < CANDY_R - 3) { w.end = 'laser'; return; }
            }
            if (!w.open && (w.st.dome === 2 ? w.unlocked : !left)) { w.open = true; w.ev.push(['open']); }
            const cx = x - cu.x, cy = y - cu.y, dc = hyp(cx, cy);
            if (w.open) {
                if (dc < 42) { w.end = 'win'; return; }
            } else if (dc < 62) {
                // The closed glass dome is hard: the candy bounces off
                const nx = cx / (dc || 1), ny = cy / (dc || 1), into = vx * nx + vy * ny;
                w.x = cu.x + nx * 62; w.y = cu.y + ny * 62;
                if (into < 0) { w.vx = vx - 1.5 * into * nx; w.vy = vy - 1.5 * into * ny; if (into < -50) w.ev.push(['dome', cu, -into]); }
            }
            if (y > H + 40 || y < -60) { w.end = 'off'; return; }
            // A candy that lies still with no rope left can never win
            if (!held && !w.bubble && vx * vx + vy * vy < 60) { if (++w.still > 80) w.end = 'stuck'; } else w.still = 0;
        }
        // ---- Free falls are forbidden. A stage is a free fall when ----
        // 1. the candy hangs still at the start (it moves less than 12 px in the first 0.7 s), or
        // 2. at any moment of the solution (start, turning points, rest) everything can be cut at once and the candy
        //    drops into Cubie on a path steeper than 4:1 without touching a trick.
        function dropsIntoCubie(w) {
            const cu = w.cubie, fall = (cu.y - w.y) * w.down;
            if (fall < 60 || w.gun || w.tube || !(w.bubble || w.ropes.some((r) => !r.cut))) return false;
            const t = (sqrt(w.vy * w.vy + 2 * GRAV * fall) - w.vy * w.down) / GRAV;
            if (abs(w.vx * t) > fall * 0.27 || abs(w.x + w.vx * t * 0.9 - cu.x0) > 50 + abs(cu.dx || 0)) return false;
            const c = cloneWorld(w);
            for (const r of c.ropes) r.cut = true;
            popBubble(c);
            c.ev = [];
            for (let i = 0; i < 150 && !c.end && c.ev.every((e) => e[0] === 'star'); i++) stepWorld(c);
            return c.end === 'win' && abs(c.x - w.x) < fall * 0.25 && c.ev.every((e) => e[0] === 'star');
        }
        // Plays the first j actions of a solution, then waits; calls look(w) before every step
        function playPart(st, j, extra, look) {
            const w = makeWorld(st), plan = st._solve;
            let k = 0, stop = 0;
            while (!w.end) {
                while (k < j && w.n >= plan[k].n) act(w, plan[k++].key);
                if (k === j && !stop) stop = w.n + extra;
                if ((stop && w.n >= stop) || w.n > 1500) break;
                if (look && look(w, k)) return null;
                stepWorld(w);
            }
            return w;
        }
        function isFreeFall(st) {
            if (!st.inGun) {
                let far = 0;
                const w = playPart(st, 0, 42, (q) => { far = Math.max(far, hyp(q.x - st.candy.x, q.y - st.candy.y)); return false; });
                if (far < 12 && !w.end) return true;
            }
            for (let j = 0; j <= st._solve.length; j++) if (!playPart(st, j, 300, (w, k) => k === j && w.n % 3 === 0 && dropsIntoCubie(w))) return true;
            return false;
        }
        // ---- Stages 13-1000: built only when a child opens them, from the stage number and one salt number. ----
        // The candy really flies through the stage while it is built; every trick is put into its way.
        // The salts were picked offline: with them each stage can be won with 3 stars and is no free fall.
        function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) | t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
        // P = one swing, V = two ropes, b = bumper, h = magnetic hook, o = bubble and fan
        const CLASSIC = ['P V Pb P Vo Ph Po', 'V Po Ph Vb Vo P Phb', 'Ph Vo Vh Phb Pho Po Pbh', 'Pho Vh Phb Vho Voh Poh Phoh', 'Vho Phoh Phb Voh Pho Phob Vhb', 'Phoh Phbo Vho Voh Phhb Pho Vh', 'Phoh Vho Phhb Phbo Vhob Voh Phbh'].map((s) => s.split(' '));
        const WORDS = { P: 'Swing', V: 'Twin', b: 'Bounce', h: 'Hook', o: 'Bubble' };
        function buildClassic(n, salt) {
            const rng = mulberry32(n * 7919 + salt * 104729), r = (a, b) => a + (b - a) * rng(), i = (a, b) => Math.round(r(a, b));
            const hard = (n - 13) / 987, tier = CLASSIC[Math.min(6, floor(hard * 7))], recipe = tier[n % tier.length];
            const side = rng() < 0.5 ? 1 : -1, ax = side > 0 ? i(110, 330) : W - i(110, 330), ay = i(74, 108), len = i(95, 165), a = r(0.75, 1.4);
            const st = {
                name: `${n}. ${[...recipe].map((c) => WORDS[c]).join(' ')}`,
                candy: { x: Math.round(clamp(ax - side * sin(a) * len, 30, W - 30)), y: Math.round(ay + cos(a) * len) }, cubie: { x: -500, y: 422 },
                ropes: [{ ax, ay, len }], stars: [], hooks: [], bumpers: [], bubbles: [], fans: [], spikes: []
            };
            if (recipe[0] === 'V') st.ropes.push({ ax: ax + side * i(80, 170), ay: i(74, 100), len: i(110, 210) });
            const w = makeWorld(st), path = [], plan = [];
            const go = (k) => { while (k-- > 0 && !w.end && path.length < 900) { stepWorld(w); path.push([w.x, w.y]); } };
            const act1 = (key) => { plan.push({ n: w.n, key }); act(w, key); };
            // Rides on rope q until it swings up past the angle b (the longer it takes, the smaller the angle), then cuts it
            const ride = (q) => { const b = r(0.25, 0.85); go(18); for (let k = 0; k < 260 && !((w.x - q.ax) * w.vx > 0 && abs(w.x - q.ax) > sin(Math.max(0.12, b - k / 250)) * q.len); k++) go(1); act1(String(q.id)); };
            if (recipe[0] === 'V') { go(i(32, 70)); act1('1'); ride(w.ropes[1]); } else ride(w.ropes[0]);
            for (const c of recipe.slice(1)) {
                go(9);
                for (let k = i(8, 28); k > 0 && (c === 'h' ? w.vy < -20 : w.vy < 0 || w.y < 290); k--) go(1);
                const v = hyp(w.vx, w.vy) || 1, ux = w.vx / v, uy = w.vy / v, way = w.x < 200 ? 1 : w.x > W - 200 ? -1 : Math.sign(w.vx);
                if (c === 'b') {
                    const R = i(26, 34), b = { x: Math.round(w.x + ux * (CANDY_R + R)), y: Math.round(w.y + uy * (CANDY_R + R)), r: R, kickX: way * i(150, 320), kickY: -i(190, 320) };
                    st.bumpers.push(b); w.bumpers.push({ ...b }); go(1);
                } else if (c === 'h') {
                    const R = i(82, 122), t = Math.min(r(0.3, w.y > 230 ? 1.3 : 0.95), Math.asin(clamp((w.y - 80) / R, -1, 1))), h = { ax: Math.round(w.x + Math.sign(w.vx) * cos(t) * R), ay: Math.round(w.y - sin(t) * R), r: R, len: R };
                    st.hooks.push(h); w.hooks.push({ ...h, x: h.ax, y: h.ay }); go(1); ride(w.ropes[w.ropes.length - 1]);
                } else {
                    const b = { x: Math.round(w.x + ux * 30), y: Math.round(w.y + uy * 30) }, f = { x: Math.round(clamp(w.x - way * i(70, 110), 34, W - 34)), y: Math.round(clamp(w.y - i(40, 170), 124, 330)), dir: way, range: i(260, 420) };
                    st.bubbles.push(b); w.bubbles.push({ ...b, active: true, holding: false, left: 0 }); st.fans.push(f); w.fans.push({ ...f }); 
                    for (let k = i(70, 190); k > 0 && w.y > 120; k--) go(1);
                    act1(' ');
                }
            }
            for (let k = 0; k < 400 && w.y < 420; k++) go(1);
            st.cubie.x = Math.round(clamp(w.x, 50, W - 50));
            // Three stars along the way, counted from shortly before the first cut
            const from = Math.max(0, plan[0].n - 14), way = [0];
            for (let k = from + 1; k < path.length; k++) way.push(way[k - from - 1] + hyp(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]));
            // the last one a little before Cubie, the others earlier on the way and never close together
            const back = (k, far) => { while (k > from && !far(path[k])) k--; return path[k]; }, last = r(64, 120), at = (part) => from + way.findIndex((q) => q >= part * way[way.length - 1]);
            const s3 = back(path.length - 1, (p) => hyp(p[0] - st.cubie.x, p[1] - 422) > last), s2 = back(at(r(0.5, 0.75)), (p) => hyp(p[0] - s3[0], p[1] - s3[1]) > 70), s1 = back(at(r(0.15, 0.4)), (p) => hyp(p[0] - s3[0], p[1] - s3[1]) > 70 && hyp(p[0] - s2[0], p[1] - s2[1]) > 70);
            for (const p of [s1, s2, s3]) st.stars.push({ x: Math.round(p[0]), y: Math.round(p[1]) });
            for (let k = 0; k < 2; k++) if (rng() < 0.25 + hard * 0.6) st.spikes.push({ x: i(20, 560), y: k ? i(300, 400) : 440, w: 18 * i(4, 9) });
            st._solve = plan;
            return st;
        }
        // ---- Stage list. One row = "number. name|letter + values;values|...", the letters stand for these fields. ----
        const FIELDS = {
            c: ['candy', 'x', 'y', 'vx', 'vy'], e: ['cubie', 'x', 'y', 'dx', 'T', 'ph'],
            r: ['ropes', 'ax', 'ay', 'len', 'dx', 'dy', 'T', 'ph', 'k', 'reel', 'min', 'fuse', 'lock'],
            h: ['hooks', 'ax', 'ay', 'r', 'len', 'dx', 'dy', 'T', 'ph', 'k', 'reel', 'min', 'fuse', 'lock'],
            s: ['stars', 'x', 'y'], b: ['bubbles', 'x', 'y', 'life'], u: ['bumpers', 'x', 'y', 'r', 'kickX', 'kickY'],
            f: ['fans', 'x', 'y', 'dir', 'range', 'up', 'T', 'on', 'alt', 'ph'], n: ['spikes', 'x', 'y', 'w'], g: ['springs', 'x', 'y', 'a', 'v'],
            p: ['portals', 'x', 'y', 'bx', 'by', 'a', 'v', 'e', 'go'], G: ['guns', 'x', 'y', 'a', 's', 'T', 'v'], B: ['balls', 'x', 'y', 'r', 'arm', 'dx', 'dy', 'T', 'ph'],
            L: ['lasers', 'x1', 'y1', 'x2', 'y2', 'T', 'on', 'ph'], k: ['keys', 'x', 'y'], o: ['orbs', 'x', 'y'], w: ['planks', 'x1', 'y1', 'x2', 'y2'],
            d: ['dome'], i: ['inGun'], A: ['_solve', 'n', 'key']
        };
        function readStage(row) {
            const part = row.split('|'), n = parseInt(row, 10), st = { name: part[0], ropes: [], stars: [], bubbles: [], bumpers: [], hooks: [], fans: [], spikes: [] };
            if (n > 1000) st.air = 0.9997;
            for (const p of part.slice(1)) {
                const [list, ...names] = FIELDS[p[0]], items = p.slice(1).split(';').map((t) => { const v = t.split(','), o = {}; names.forEach((k, i) => { o[k] = +v[i] || 0; }); return o; });
                st[list] = !names.length ? +p.slice(1) : list === 'candy' || list === 'cubie' ? items[0] : items;
            }
            // Key 0 stands for the space bar
            for (const a of st._solve) a.key = a.key ? String(a.key) : ' ';
            return st;
        }
        const ROWS = new Map(`
1. First Slice|c30,167|e342,422|r148,107,165|s205,262;276,247;312,310|A86,1
2. Pendulum Arc|c521,209|e211,422|r392,108,164|s385,272;314,272;261,320|A66,1
3. Magnetic Hook|c590,186|e87,422|r446,108,164|h236,195,112,112|s276,297;179,292;120,336|A80,1;143,2
4. Twin Ropes|c633,141|e60,422|r473,99,165;366,97,194|s348,290;256,257;95,321|n558,440,144|A38,1;89,2
5. Bubble Lift|c89,224|e650,422|r203,106,164|s396,130;628,242;685,335|b302,314|f172,158,1,407|A62,1;167
6. Bumper Ricochet|c690,134|e54,422|r538,106,162|s396,227;70,257;30,315|u293,306,34,-319,-278|A77,1
7. Hook and Float|c520,211|e670,422|r399,108,159|h255,141,120,120|s325,249;548,207;638,303|b320,321|f204,137,1,420|A79,1;228,2;337
8. Twin Bounce|c572,135|e644,422|r418,99,158;263,95,203|s226,295;529,231;599,321|u367,327,34,288,-310|A49,1;222,2
9. Relay Swing|c556,172|e640,422|r420,95,156|h239,166,99,99;305,80,112,112|s159,273;583,167;678,306|b151,321|f59,124,1,419|A77,1;147,2;262;308,3
10. Bubble Express|c522,176|e670,422|r390,97,154;247,98,207|s232,304;494,197;615,327|b286,338|f169,139,1,340|A67,1;254,2;355
11. Pinball Hook|c557,133|e604,422|r397,105,162|h435,107,111,111|s284,194;525,205;576,305|u154,298,32,316,-312|A74,1;179,2
12. Candy Finale|c551,132|e624,422|r424,106,130;259,100,136|h129,135,119,119|s64,234;321,127;574,345|b210,319|f93,144,1,380|A63,1;133,2;283,3;394
68. Ricochet Swing|c552,210|e119,422|r409,118,170|s296,200;216,249;145,361|u451,318,29,-320,-291|A57,1
85. Double Ricochet|c105,180|e471,422|r111,71,126;225,71,180|s155,203;291,151;405,259|u170,280,32,304,-251;200,232,32,282,-227|A49,1;103,2
125. Double Ricochet|c260,136|e662,422|r264,76,76;378,76,149|s329,161;477,122;599,242|u340,258,33,260,-296;338,224,33,316,-279|A39,1;87,2
143. Ricochet Swing|c514,197|e98,422|r443,97,123|s315,139;220,172;139,302|u417,265,30,-288,-300|A49,1
144. Ricochet Swing|c514,196|e143,422|r353,98,188|s271,189;215,251;161,366|u441,302,33,-277,-299|A63,1
150. Ricochet Swing|c690,212|e298,422|r567,85,177|s465,184;391,230;326,345|u577,296,28,-276,-285|A57,1
180. Ricochet Swing|c681,207|e295,422|r562,114,151|s460,169;388,225;324,343|u613,294,32,-293,-300|A51,1
192. Ricochet Swing|c436,176|e108,422|r331,76,145|s248,183;184,230;131,344|u300,263,30,-213,-201|A54,1
210. Ricochet Swing|c459,167|e60,422|r317,90,162|s185,170;90,208;37,328|u302,289,31,-320,-298|A58,1
228. Ricochet Swing|c640,185|e161,422|r537,117,123|s401,167;295,192;205,314|u497,287,33,-316,-290|A50,1
242. Ricochet Swing|c434,158|e580,422|r568,103,145|s689,165;647,212;601,334|u553,284,31,314,-292|A55,1
247. Ricochet Swing|c576,185|e184,422|r437,115,156|s339,185;270,237;209,351|u472,304,31,-277,-292|A58,1
252. Ricochet Swing|c481,166|e61,422|r350,111,142|s240,164;162,222;92,343|u403,281,33,-317,-284|A53,1
261. Ricochet Swing|c220,181|e645,422|r328,89,142|s452,189;537,237;615,353|u349,273,34,318,-214|A53,1
355. Ricochet Swing|c574,163|e132,422|r464,68,145|s339,129;251,174;172,308|u455,249,30,-299,-300|A52,1
372. Ricochet Swing|c662,160|e312,422|r524,88,156|s440,177;382,246;330,365|u588,269,34,-266,-257|A58,1
396. Ricochet Swing|c619,149|e297,422|r503,83,133|s425,156;366,232;317,355|u562,241,34,-253,-243|A51,1
399. Ricochet Swing|c728,155|e231,422|r557,90,183|s431,192;342,231;263,346|u550,312,34,-317,-294|A64,1
414. Double Ricochet|c452,172|e271,422|r455,88,100;599,88,173|s595,183;487,107;352,216|u542,290,34,294,-284;666,206,34,-299,-267|A15,1;59,2
434. Ricochet Swing|c627,175|e202,422|r490,90,161|s379,167;300,220;231,342|u516,288,34,-298,-291|A57,1
466. Ricochet Swing|c665,135|e194,422|r529,86,145|s402,149;310,196;230,326|u527,268,32,-314,-292|A56,1
498. Ricochet Swing|c563,218|e135,422|r412,106,188|s306,199;227,253;160,361|u464,325,34,-317,-299|A59,1
505. Ricochet Swing|c436,142|e59,422|r331,90,117|s201,173;100,209;34,328|u277,257,33,-319,-199|A50,1
591. Ricochet Swing|c692,159|e275,422|r563,111,138|s452,164;375,208;307,328|u559,288,34,-276,-300|A55,1
594. Ricochet Swing|c600,139|e168,422|r464,104,140|s353,161;272,213;201,334|u491,280,34,-305,-285|A56,1
606. Ricochet Swing|c735,133|e319,422|r555,83,187|s463,196;398,256;340,367|u617,298,34,-293,-267|A67,1
669. Ricochet Swing|c586,198|e146,422|r452,89,173|s334,180;251,214;179,330|u428,304,34,-277,-299|A59,1
716. Double Ricochet|c442,206|e586,422|r460,118,96;562,118,166|s510,218;669,151;631,253|u521,318,34,213,-251;543,264,34,320,-286|A43,1;93,2
740. Ricochet Swing|c712,150|e278,422|r543,102,176|s441,194;368,232;304,346|u535,312,27,-256,-298|A65,1
758. Ricochet Swing|c647,186|e286,422|r491,102,177|s413,188;355,249;303,366|u549,308,34,-251,-298|A64,1
763. Ricochet Swing|c226,185|e615,422|r332,103,134|s439,157;516,185;583,312|u368,282,32,234,-300|A52,1
775. Ricochet Swing|c413,166|e95,422|r300,118,123|s156,164;50,186;67,306|u253,288,33,-319,-298|A51,1
786. Ricochet Swing|c678,161|e295,422|r570,81,134|s468,149;392,181;327,311|u530,262,33,-228,-273|A52,1
806. Ricochet Swing|c420,127|e68,422|r307,97,117|s216,129;152,184;97,315|u314,253,34,-231,-298|A53,1
826. Ricochet Swing|c401,161|e597,422|r556,101,166|s674,177;659,229;614,350|u514,298,30,320,-294|A60,1
854. Ricochet Swing|c582,210|e230,422|r504,111,126|s402,159;325,213;260,334|u517,275,34,-277,-283|A42,1
900. Ricochet Swing|c401,147|e61,422|r288,117,117|s165,146;80,194;40,324|u295,272,33,-304,-300|A51,1
921. Ricochet Swing|c658,163|e196,422|r534,118,132|s401,184;310,224;231,338|u506,292,34,-314,-267|A54,1
943. Ricochet Swing|c584,160|e188,422|r436,88,165|s342,165;275,215;215,335|u457,289,32,-256,-299|A61,1
977. Ricochet Swing|c643,138|e159,422|r511,90,140|s377,146;284,187;199,318|u499,266,30,-317,-299|A55,1
990. Ricochet Swing|c499,206|e76,422|r360,86,184|s251,197;171,251;102,361|u400,302,30,-320,-267|A57,1
999. Ricochet Swing|c631,178|e151,422|r504,115,142|s371,173;275,207;192,323|u483,295,32,-319,-300|A55,1
1001. Fuse Bubble Maze|c537,197|e648,303|r374,140,173;167,175,371,,,,,,,,2.8|s436,130;497,177;321,131|b355,212|f179,112,1,400,,2.9,.5,-1,.602|p144,400,513,308,-2.356,490|w610,341,686,341|d1|A316,1;458
1002. Twin Stretch Tango|c64,177|e655,270|r187,136,130;435,161,372|h403,130,96,96,,,,,23|s302,265;328,150;503,84|p387,429,539,266,-1.833,500|w617,308,693,308|d1|A110,2;274,1;487,3
1003. Fuse Stretch Safari|c511,187|e369,389|r396,92,150;192,169,320,,,,,,,,2.7|h621,249,96,96,,,,,23|s456,206;210,317;125,313|p159,260,485,385,-1.309,500|G212,409,-1.134,.873,2.4,510|w407,427,331,427|d1|A274,1;433;602,3
1004. Twin Gust Puzzle|c389,138|e355,415|r511,100,128;684,88,300|s639,175;564,196;167,221|f224,214,-1,440|p257,357,136,290,-1.833,490|G86,179,-.785,-.96,3.3,410|w393,453,317,453|d1|A66,2;164,1;393
1005. Twin Bubble Dream|c687,150|e138,260|r564,109,130;316,134,372|s600,195;284,376;402,356|b212,385|f443,435,-1,430;334,254,-1,350|p364,402,83,391,-.262,480|w100,298,176,298|d1|A112,2;276,1;454
1006. Fuse Spark Magic|c679,208|e651,422|r564,113,150;360,190,320,,,,,,,,2.7|h522,135,99,99,,,,,,,,2.8|s660,160;511,271;404,280|p327,281,526,367,-1.833,500|G380,430,-1.134,.873,2.4,510|d1|A279,1;439;578,3
1007. Fuse Tube Rally|c650,172|e651,422|r481,132,174;221,171,430,,,,,,,,2.8|h522,135,99,99,,,,,,,,2.8|s264,312;643,292;584,180|p173,270,526,367,-1.833,500,-1.833,46|G199,408,-.785,1.047,3.4,490|d1|A309,1;514;686,3
1008. Rail Spark Rocket|c114,204|e649,422|r261,185,148.3,-129,,3.7|h520,135,99,99,,,,,,,,2.8|s470,247;322,380;623,344|p398,435,524,367,-1.833,500|d1|A134,1;280,2
1009. Winch Bubble Comet|c206,321|e109,389|r405,189,238.8,,,,,,44,96|s433,243;187,263;484,186|b402,298|f578,198,-1,400,,2.9,.5,-1,.901|p663,439,244,394,-.785,490|B484,388,15,,,57,3.2,.9|w147,427,71,427|d1|A90,1;232
1010. Gummy Spark Storm|c599,352|e89,293|r628,448,101;430,145,120,,,,,12|h263,132,97,97,,,,,,,,3|s290,189;181,187;578,316|g409,431,-2.094,580|p667,388,263,344,-1.309,380|B183,245,15,,,99,2.6,.55|w127,331,51,331|d1|A51,1;212,2
1011. Fuse Spring Parade|c687,196|e555,422,-60,3.8,.849|r530,132,170;277,211,411,,,,,,,,2.8|s362,341;302,308;561,189|g133,307,-1.571,580|p297,437,441,361,-2.356,490|G133,148,-.873,-.96,3.4,580|B406,146,14,72,,,2.2,.65|d1|A304,1;609
1012. Cannon Stretch Jungle|c433,429|e332,425|h410,170,71,71,,,,,28|s413,317;243,140;400,208|f298,207,-1,290|g493,359,-1.658,580|p601,166,261,286,-.524,340|G433,429,-1.571,.785,2.8,600;147,197,-.96,.785,2.9,540|w294,463,370,463|d1|i1|A144;365;676,1
1013. Twin Tube Express|c600,140|e381,421|r477,99,130;229,124,372|s295,315;383,143;307,185|f250,220,-1,440|p277,392,162,296,-1.833,490,1.833,24|G112,185,-.785,-.96,3.3,410|w419,459,343,459|d1|A108,2;272,1;518
1014. Winch Reel Dance|c603,332|e118,313|r404,237,220.6,,,,,,56,92|h243,75,114,114,,,,,,57,59|s325,204;187,258;573,302|g622,397,-.873,510|p136,437,494,328,-.262,410|G605,253,-2.356,.611,3.1,520|B435,120,12,80,,,2.7,.85|w80,351,156,351|d1|A72,1;352
1015. Rail Jet Relay|c580,210|e129,290|r433,191,148.3,129,,3.7|h636,138,82,82,,,,,,56,54;303,129,97,97,,,,,,,,3|s367,251;267,251;297,389|f662,431,,260,1|g449,428,-2.094,580|p296,441,531,379,-1.047,440;493,231,303,341,-1.309,380|w167,328,91,328|d1|A139,1;381,2
1016. Winch Reel Circus|c97,287|e356,422|r296,155,238.8,,,,,,44,96|h663,320,93,93,,,,,,54,62,,1;601,202,96,96,,,,,,,,3|s623,400;448,249;641,199|g645,451,-1.484,520|p554,405,439,352,-.262,350|k667,377|d1|A85,1;269,2;417,3
1017. Fuse Tube Maze|c684,203|e560,422,-60,3.8,.744|r521,146,173;314,181,371,,,,,,,,2.8|s277,321;182,177;163,263|g138,307,-1.571,580|p291,406,446,361,-2.356,490,1.833,24|G138,148,-.873,-.96,3.4,580|d1|A307,1;624
1018. Winch Spark Tango|c575,262|e632,422|r376,130,238.8,,,,,,44,96|h503,135,99,99,,,,,,,,2.8|s578,248;173,236;643,183|p118,380,507,367,-1.833,500|B636,239,14,,,93,3.4,.7|d1|A91,1;259,2
1019. Fuse Bubble Safari|c617,223|e154,364|r493,173,134;249,174,372,,,,,,,,2.8|s392,315;186,252;233,132|b472,229|f398,385,1,410;629,149,-1,360,,3,.5,-1,.106|p280,439,483,391,-.785,440|G598,323,-2.094,1.047,2.9,540|B382,107,14,87,,,3.2,.65|w116,402,192,402|d1|A265,1;492;585
1020. Twin Bubble Puzzle|c689,170|e553,422,-106,4.4,.885|r566,129,130;318,154,372|s649,183;175,303;445,275|b261,254|f340,193,-1,440;78,102,1,360|p366,422,248,369,-1.833,480|G96,254,-.873,-1.047,3.4,510|d1|A115,2;279,1;569
1021. Rail Bubble Dream|c416,205|e655,328|r269,186,148.3,129,,3.7|s590,198;196,400;477,251|b362,237|f186,137,1,400,,2.9,.5,-1,.436|p132,436,520,333,-2.356,490,2.094,50|w617,366,693,366|d1|A134,1;317
1022. Twin Stretch Magic|c530,146|e298,396|r408,108,128;235,96,300|h376,141,71,71,,,,,28|s278,308;318,239;613,350|g459,330,-1.658,580|p662,365,227,257,-.524,340|B583,121,14,88,,,2.5,.8|w260,434,336,434|d1|A71,2;169,1;464,3
1023. Gummy Hook Rally|c160,389|e647,423|r130,454,72;326,132,107,,,,,16|h630,210,84,84|s573,313;586,244;540,169|f397,330,1,300|p498,255,480,430,-1.047,490|w609,461,685,461|d1|A67,1;103,2;380,3
1024. Twin Bubble Rocket|c283,208|e652,362|r405,170,128;578,158,300|s387,288;498,228;334,101|b351,182|f160,94,1,370,,2.8,.5,-1,.252|p151,427,438,247,-2.356,500,2.094,42|B591,127,12,87,,,2.1,.9|w690,400,614,400|d1|A66,2;164,1;334
1025. Twin Bubble Comet|c477,130|e257,272|r355,92,128;182,80,300|s387,187;274,183;504,243|b334,440|f454,445,-1,340;454,282,-1,460,,3,.5,-1,.289|p609,349,121,391,-.262,390|w219,310,295,310|d1|A71,2;164,1;354
1026. Twin Spark Storm|c649,158|e251,300|r480,135,171;226,153,424|h425,139,97,97,,,,,,,,3|s637,307;507,339;665,252|g571,438,-2.094,580|p621,376,425,351,-1.309,380|B359,283,13,,,106,3.2,.25|w289,338,213,338;399,403,283,435|d1|A102,2;190,1
1027. Twin Blast Parade|c390,189|e640,422|r512,151,128;685,139,300|s318,369;441,376;549,406|p258,408,667,287,-2.88,500|G356,326,-.873,-1.047,2.2,560|d1|A68,2;166,1;358
1028. Twin Reel Jungle|c534,144|e501,422,-61,3.3,.627|r412,106,128;239,94,300|h294,317,103,103,,,,,,58,53|s454,265;191,362;567,268|g626,200,2.793,460|p666,363,397,355,-1.047,480,1.047,34|d1|A61,2;159,1;510,3
1029. Twin Hook Express|c670,158|e303,264|r508,125,166;281,166,390|h164,239,86,86|s649,326;101,341;110,226|f344,407,-1,390,,3.2,.5,-1,.944|p643,383,207,400,-2.618,400,1.833,55|G107,428,-.873,-.873,1.8,460|w341,302,265,302|d1|A75,2;203,1;499;614,3
1030. Twin Breeze Dance|c509,187|e264,422,91,4.1,.564|r387,149,128;214,137,300|h191,249,73,73,,,,,,,,2.9|s320,347;522,283;558,331|f84,380,1,430,,3,.5,-1,.389|p641,406,461,365,-2.356,390|B628,231,14,67,,,2.1,.4|d1|A63,2;161,1;358,3
1031. Cannon Breeze Relay|c562,367|e382,407|s483,362;587,151;403,188|f83,189,1,340,,2,.5,-1,.9;513,206,1,440|p411,138,601,282,-1.309,490|G562,367,-1.222,1.134,2.6,590;288,365,-.785,.611,3.2,580;651,171,-2.356,.96,3.3,410|w344,445,420,445|d1|i1|A115;373;560
1032. Cannon Stretch Circus|c415,430|e654,359|h402,219,96,96,,,,,23|s535,268;178,108;622,235|f280,208,-1,290|p583,167,538,355,-1.833,500|G415,430,-1.571,.785,2.8,600;129,198,-.96,.785,2.9,540|w616,397,692,397|d1|i1|A144;363;596,1
1033. Twin Reel Maze|c634,141|e393,422,-61,3.3,.693|r462,120,174;253,180,383|h186,317,103,103,,,,,,58,53|s689,319;363,261;215,349|g518,200,2.793,460|p637,372,289,355,-1.047,480|d1|A92,2;191,1;504,3
1034. Winch Bubble Tango|c688,263|e149,408|r489,131,238.8,,,,,,44,96|s250,301;212,215;401,212|b467,273|f393,429,1,410;624,193,-1,360,,3,.5,-1,.128|p231,381,478,435,-.785,440|G593,367,-2.094,1.047,2.9,540|w111,446,187,446;343,401,227,433|d1|A87,1;318;404
1035. Winch Key Safari|c486,187|e69,246|r268,154,220.5,,,,,,58,99,,1|s288,296;303,230;252,205|b572,202|f636,120,-1,400,,2.8,.5,-1,.8;542,443,-1,330|g509,338,-1.222,580|p621,402,347,419,-.262,430,1.571,34|G474,424,-1.833,.698,3.3,580|k150,162|w31,284,107,284|d1|A176,1;312;614
1036. Gummy Breeze Puzzle|c629,360|e605,142|r668,453,101;490,150,114,,,,,17|h136,148,87,87,,,,,,,,2.9,1|s333,192;371,156;536,96|f152,96,1,330,,3.1,.5,-1,.408|p451,363,415,101,-2.88,500|G338,260,-2.356,-.873,3.2,470|k91,219|w643,180,567,180;703,404,607,430|d1|A52,1;109,2;323,3;494
1037. Winch Key Dream|c495,155|e104,243|r277,122,220.5,,,,,,58,99,,1|s552,272;670,303;442,300|b581,170|f645,88,-1,400,,2.8,.5,-1,.8;577,440,-1,330|g518,306,-1.222,580|p630,370,382,416,-.262,430|G509,421,-1.833,.698,3.3,580|B303,270,12,87,,,2.6,.95|k159,130|w66,281,142,281|d1|A178,1;307;568
1038. Twin Hook Magic|c79,183|e646,330|r202,142,130;450,167,372|h629,117,84,84|s657,151;693,94;330,299|f396,237,1,300|p402,435,479,337,-1.047,490|w608,368,684,368|d1|A112,2;276,1;543,3
1039. Fuse Breeze Rally|c610,203|e154,422,72,4.4,.333|r495,108,150;291,185,320,,,,,,,,2.7|s545,228;671,338;346,266|f409,386,1,350,,2.8,.5,-1,.358|p258,276,525,359,-.524,470|G311,425,-1.134,.873,2.4,510;614,389,-2.356,.96,1.8,470|B650,229,14,77,,,2.7,.9|d1|A270,1;415;541
1040. Rail Reel Rocket|c683,109|e637,322|r536,90,148.3,129,,3.7|h306,139,113,113,,,,,,48,58,,1|s395,277;604,90;634,144|g120,412,-.96,520|p399,340,284,398,-2.88,450|G468,426,-2.356,-.96,3.2,580|k252,160|w675,360,599,360|d1|A141,1;380,2;585
1041. Gummy Bubble Comet|c388,385|e91,390|r357,456,78;544,150,111,,,,,12|s634,193;634,322;144,300|b392,210|f583,122,-1,370,,2.8,.5,-1,.86|p612,379,305,275,-.785,500|w53,428,129,428|d1|A45,1;92,2;230
1042. Fuse Stretch Storm|c529,170|e411,422|r414,75,150;210,152,320,,,,,,,,2.7|h660,184,100,100,,,,,24,,,,1|s223,304;643,255;152,305|f327,301,1,340|p177,243,437,310,-.524,420|G230,392,-1.134,.873,2.4,510;655,406,-2.356,1.047,3.3,450|k672,321|d1|A274,1;433;593,3;808
1043. Twin Bumper Parade|c633,194|e326,133|r461,173,174;252,233,383|s320,229;530,131;409,122|b400,283|u234,299,31,439,-28|f223,121,1,370,,2.9,.5,-1,.526|p636,425,520,229,-2.618,370|B661,261,14,71,,,3.2,.9|w288,171,364,171|d1|A92,2;191,1;386
1044. Cannon Bubble Jungle|c202,431|e95,330|s237,315;158,133;321,132|b413,195|f339,351,1,410;570,115,-1,360,,3,.5,-1,.206|p224,254,424,357,-.785,440|G202,431,-1.222,1.134,3.4,540;539,289,-2.094,1.047,2.9,540|L20,129,252,191,2.5,.5,.95|w57,368,133,368|d1|i1|A109;303;400
1045. Gummy Reel Express|c595,352|e368,422,-61,3.3,.557|r624,448,101;426,145,120,,,,,12|h161,317,103,103,,,,,,58,53|s465,345;204,307;569,306|g493,200,2.793,460|p663,388,264,355,-1.047,480|B333,218,12,72,,,2.7,.75|d1|A48,1;215,2;536,3
1046. Twin Breeze Parade|c631,189|e148,422,72,4.4,.685|r508,148,130;260,173,372|s574,249;505,248;173,327|f403,386,1,350,,2.8,.5,-1,.912|p308,441,519,359,-.524,470|G608,389,-2.356,.96,1.8,470|B274,275,12,59,,,3.2,.95|d1|A114,2;273,1;445
1047. Gummy Spark Relay|c397,385|e236,243|r366,456,78;553,150,111,,,,,12|h390,106,107,107,,,,,,,,3|s231,143;477,328;674,360|p621,379,407,325,-1.309,500|w274,281,198,281|d1|A51,1;112,2;292,3
1048. Twin Tube Circus|c689,165|e520,326|r566,124,130;318,149,372|h336,104,111,111,,,,,,,,2.1|s541,220;368,270;137,404|g110,447,-1.745,580|p366,417,209,300,-1.833,310,1.833,24|G76,277,-1.309,-1.047,2.4,460|w558,364,482,364|d1|A110,2;274,1;549
1049. Twin Gust Maze|c654,188|e552,422,-102,4.3,.555|r531,147,130;283,172,372|s419,265;315,243;529,337|f303,349,-1,440|p331,440,176,362,-2.356,430|G70,299,-.96,-.96,2,520|d1|A110,2;274,1;456
1050. Twin Jet Tango|c615,160|e209,323|r492,119,130;244,144,372|s210,241;317,212;369,238|b413,276|f624,416,,180,1;561,112,-1,460|p292,412,486,330,-.524,360,1.833,26|G639,225,-2.269,.96,2.3,580|B279,173,13,,,79,3.1,.2|w171,361,247,361|d1|A110,2;274,1;516;575
1051. Twin Bubble Safari|c312,187|e109,387|r435,146,130;683,171,372|s171,265;447,228;571,315|b410,207|f601,119,-1,370,,2.8,.5,-1,.812|p635,439,323,272,-.785,500|B229,138,14,88,,,3,.25|w71,425,147,425|d1|A112,2;276,1;405
1052. Gummy Gust Puzzle|c427,352|e641,400|r456,448,101;258,145,120,,,,,12|s465,318;573,304;158,273|f317,445,-1,440|p495,388,227,406,-2.88,330|G86,411,-.96,-1.047,3.1,570|L463,193,573,383,2.2,.5,.95|w679,438,603,438|d1|A48,1;208,2;450
1053. Twin Breeze Dream|c633,178|e148,422,72,4.4,.579|r510,137,130;262,162,372|s172,325;303,365;355,209|f403,386,1,350,,2.8,.5,-1,.745|p310,430,519,359,-.524,470,1.833,28|G608,389,-2.356,.96,1.8,470|d1|A114,2;273,1;473
1054. Cannon Bubble Magic|c371,431|e602,388|s583,243;250,95;450,283|b309,297|f506,209,1,290;133,197,1,400,,2.9,.5,-1,.154|p203,168,467,393,-2.356,490|G371,431,-1.571,-.785,2.8,600;657,199,-2.182,-.785,2.9,540|w564,426,640,426|d1|i1|A144;364;537
1055. Twin Tube Rally|c651,206|e90,422|r482,183,171;228,201,424|h219,135,99,99,,,,,,,,2.8|s585,296;663,294;49,202|p623,424,215,367,-1.309,500,1.833,51|B105,191,14,79,,,-3.2,.45|d1|A109,2;197,1;418,3
1056. Twin Spark Rocket|c672,188|e299,314|r549,147,130;301,172,372|h145,177,107,107,,,,,,,,3|s627,199;252,235;308,218|p349,440,128,396,-1.833,500|w261,352,337,352|d1|A112,2;276,1;463,3
1057. Twin Bumper Comet|c678,150|e530,422,-77,2.3,.03|r555,109,130;307,134,372|h165,291,95,95,,,,,,,,,1|s108,294;585,251;637,248|u515,310,25,-449,-21|p355,402,256,231,-.785,340|G270,391,-1.309,-.873,3.4,580|k170,197|d1|A110,2;274,1;598,3;820
1058. Twin Blast Storm|c256,189|e107,215|r379,148,130;627,173,372|s337,233;136,139;558,249|p579,441,90,345,-.262,490|G394,385,-2.269,.873,3.4,550|w69,253,145,253|d1|A108,2;272,1;462
1059. Gummy Bubble Parade|c434,360|e192,294|r395,453,101;573,150,114,,,,,17|s484,98;453,262;366,177|b485,203|f661,103,-1,400,,2.9,.5,-1,.533|p612,363,327,299,-.785,490,1.833,37|w230,332,154,332|d1|A59,1;127,2;289
1060. Winch Breeze Jungle|c645,317|e134,352|r446,185,238.8,,,,,,44,96|h306,177,106,106,,,,,,,,3|s281,300;250,221;170,258|f505,230,1,390,,3,.5,-1,.028|p188,435,599,248,-.785,310|G656,367,-2.356,.698,3.1,570|B145,181,13,64,,,2.3,.95|w96,390,172,390|d1|A93,1;393;464,2
1061. Twin Spark Express|c636,202|e97,326|r464,181,174;255,241,383|h281,104,111,111,,,,,,,,2.1|s685,341;503,224;683,267|g507,447,-1.396,580|p639,433,408,300,-1.309,310|G541,277,-1.833,1.047,2.4,460|w59,364,135,364|d1|A104,2;205,1;452;515,3
1062. Twin Slider Dance|c387,203|e481,422|r231,128,174;56,97,348|h629,143,70,70,74,,3.1|s679,193;537,221;504,278|p71,389,648,336,-1.833,480|d1|A110,2;283,1;411,3
1063. Gummy Bubble Relay|c388,385|e150,387|r357,456,78;544,150,111,,,,,12|s397,416;666,224;285,179|b451,207|f642,119,-1,370,,2.8,.5,-1,.86|p612,379,364,272,-.785,500|B368,156,15,,,61,3.4,.05|w112,425,188,425|d1|A45,1;97,2;230
1064. Twin Breeze Circus|c507,222|e259,358|r385,184,128;212,172,300|s610,188;605,121;669,131|f350,153,1,340,,2.9,.5,-1,.647|p639,441,519,170,-1.047,360|G652,225,-2.356,1.047,2.9,470|L669,316,457,373,1.9,.5,.8|w221,396,297,396|d1|A70,2;168,1;454
1065. Gummy Breeze Maze|c440,360|e89,346|r401,453,101;579,150,114,,,,,17|s604,214;310,189;368,95|f180,141,1,340,,2.9,.5,-1,.705|p618,363,349,158,-1.047,360,1.833,42|G482,213,-2.356,1.047,2.9,470|B212,306,15,,,91,2.8,.35;390,336,13,82,,,3.2,.45|w51,384,127,384|d1|A64,1;122,2;436
1066. Twin Bubble Tango|c479,222|e144,368|r357,184,128;184,172,300|s412,287;184,268;530,166|b445,188|f636,100,-1,370,,2.8,.5,-1,.502|p611,441,358,253,-.785,500|w106,406,182,406;371,402,235,438|d1|A73,2;166,1;295
1067. Cannon Gust Safari|c492,428|e650,261|s291,199;317,112;436,239|f357,206,-1,290|p660,165,667,391,-2.88,490|G492,428,-1.571,.785,2.8,600;206,196,-.96,.785,2.9,540;363,431,-.873,-.873,3.4,550|B578,213,15,,,110,3.2,.95|w688,299,612,299|d1|i1|A146;375;570
1068. Twin Bubble Maze|c690,149|e552,422,-106,4.4,.885|r567,108,130;319,133,372|s255,129;589,230;379,300|b260,254|f339,193,-1,440;77,102,1,360|p367,401,247,369,-1.833,480|G95,254,-.873,-1.047,3.4,510|B581,266,14,,95,,3.3,.95|d1|A111,2;275,1;592;693
1069. Gummy Tube Dream|c439,360|e143,422|r400,453,101;578,150,114,,,,,17|h306,167,109,109,,,,,,,,3|s259,225;496,137;589,210|f121,175,1,400|p617,363,489,204,-2.094,380,1.833,26|G545,293,-1.92,.873,3.3,430|d1|A62,1;130,2;434;672,3
1070. Twin Stretch Safari|c522,135|e487,422,-108,3.2,.815|r400,97,128;227,85,300|h176,112,73,73,,,,,34,,,,1|s253,231;466,110;617,231|g85,364,-1.134,520|p654,354,221,338,-2.88,360|G264,409,-2.182,-.96,3.1,550|k138,135|d1|A72,2;162,1;447,3;655
1071. Twin Bubble Rally|c619,202|e156,387|r447,181,174;238,241,383|s530,311;634,381;450,82|b565,226|f653,120,-1,450|g561,378,-1.571,520|p622,433,304,369,-.524,440|B337,224,13,58,,,2.3,.1|w118,425,194,425|d1|A98,2;197,1;386
1072. Twin Jet Rocket|c436,178|e226,320|r313,137,130;65,162,372|s370,204;317,180;139,231|b430,273|f641,413,,180,1;578,109,-1,460|p113,430,503,327,-.524,360|G656,222,-2.269,.96,2.3,580|w188,358,264,358|d1|A108,2;272,1;472;524
1073. Twin Slider Comet|c381,222|e637,321|r259,184,128;86,172,300|h432,98,110,110,,,,,,,,,1;656,128,100,100,-79,,3.3,.899|s197,252;518,374;693,262|g390,367,-1.745,580|p513,441,179,386,-.785,390|B606,152,14,88,,,2.1,.95|k486,191|w675,359,599,359|d1|A62,2;163,1;399,3;585,4
1074. Twin Stretch Storm|c533,129|e413,422|r410,88,130;162,113,372|h662,184,100,100,,,,,24,,,,1|s492,160;581,307;185,319|f329,301,1,340|p210,381,439,310,-.524,420|G657,406,-2.356,1.047,3.3,450|k674,321|d1|A107,2;271,1;466,3;672
1075. Twin Tube Parade|c631,210|e232,358|r459,189,174;250,249,383|h414,151,114,114,,,,,,,,2.9|s392,225;598,351;223,283|p634,441,393,413,-1.309,500,2.094,30|w194,396,270,396|d1|A101,2;194,1;398,3
1076. Twin Stretch Jungle|c94,169|e182,392|r266,148,174;475,208,383|h306,162,112,112,,,,,34|s235,320;313,303;375,354|f406,402,1,380,,2.6,.5,-1,.868|p91,400,480,387,-.262,310|G603,392,-2.356,.96,2,480|B438,247,13,87,,,-2.1,.45|w144,430,220,430|d1|A100,2;191,1;443
1077. Twin Bubble Express|c689,169|e552,422,-106,4.4,.794|r566,128,130;318,153,372|s391,123;501,200;343,360|b260,254|f339,193,-1,440;77,102,1,360|p366,421,247,369,-1.833,480,1.833,24|G95,254,-.873,-1.047,3.4,510|d1|A107,2;271,1;608;703
1078. Twin Bubble Dance|c612,187|e155,341|r489,146,130;241,171,372|s263,385;287,120;189,253|b473,206|f399,362,1,410;630,126,-1,360,,3,.5,-1,.044|p289,439,484,368,-.785,440|G599,300,-2.094,1.047,2.9,540|w117,379,193,379|d1|A107,2;271,1;509;623
1079. Twin Bumper Relay|c685,154|e538,422,-77,2.3,.03|r562,113,130;314,138,372|h173,291,95,95,,,,,,,,,1|s629,240;156,241;558,165|u523,310,25,-449,-21|p362,406,264,231,-.785,340|G278,391,-1.309,-.873,3.4,580|k178,197|d1|A110,2;274,1;598,3;824
1080. Gummy Hook Circus|c400,385|e380,109|r369,456,78;556,150,111,,,,,12|h241,84,86,86|s469,373;673,158;292,91|f421,252,-1,390,,3.2,.5,-1,.777|p624,379,284,245,-2.618,400|G184,273,-.873,-.873,1.8,460|w418,147,342,147|d1|A45,1;110,2;338;457,3
1081. Gummy Bubble Maze|c399,385|e545,408|r368,456,78;555,150,111,,,,,12|s562,329;449,146;505,124|b227,273|f301,429,-1,410;70,193,1,360,,3,.5,-1,.022|p623,379,216,435,-2.356,440|G101,367,-1.047,-1.047,2.9,540|B513,199,15,,,102,3.3,.55|w583,446,507,446|d1|A39,1;99,2;328;420
1082. Twin Key Tango|c689,169|e87,167|r566,128,130;318,153,372|h293,199,100,100,,,,,,,,3,1|s667,198;293,260;430,312|g653,322,-2.705,570|p366,421,500,298,-.262,330|G325,337,-.96,1.047,3.3,580|B202,91,14,67,,,-3.2,.9|k210,255|w49,205,125,205|d1|A113,2;277,1;493,3;657
1083. Twin Hook Safari|c456,150|e461,266|r333,109,130;85,134,372|h600,241,86,86|s690,366;139,286;551,251|f420,409,1,390,,3.2,.5,-1,.86|p133,402,557,402,-.524,400|G657,430,-2.269,.873,1.8,460|B167,271,13,,,93,2.5,.7|w423,304,499,304|d1|A110,2;274,1;511;629,3
1084. Twin Spark Puzzle|c388,221|e535,422,-73,4.2,.085|r510,183,128;683,171,300|h247,189,107,107,,,,,,,,2.2|s248,120;392,146;118,130|g532,129,2.793,550|p256,440,163,351,-.262,380|G353,379,-1.92,-.785,3.1,580|d1|A65,2;163,1;385;514,3
1085. Twin Bubble Relay|c508,209|e381,422,-58,3.6,.791|r386,171,128;213,159,300|s96,213;612,305;251,392|b320,331|f483,163,-1,450|g47,244,.087,580|p640,428,170,370,-2.094,480|G65,366,-1.047,-.785,3.3,440|d1|A69,2;167,1;364;570
1086. Twin Spark Magic|c528,135|e76,187|r405,94,130;157,119,372|h641,207,110,110,,,,,,,,2.9|s535,195;112,90;266,289|f639,303,-1,340|p205,387,428,274,-.262,470|G374,377,-.873,.873,3.3,570|w38,225,114,225|d1|A113,2;277,1;511,3;697
1087. Twin Reel Rally|c535,190|e97,291|r413,152,128;240,140,300|h167,306,106,106,,,,,,58,61,,1|s302,216;313,310;230,384|f120,382,1,410|p667,409,423,346,-2.88,500,1.047,32|G330,405,-2.356,-1.047,2.2,570|k226,313|w135,329,59,329|d1|A66,2;164,1;454,3;610
1088. Twin Reel Rocket|c231,160|e356,422|r354,119,130;602,144,372|h663,320,93,93,,,,,,54,62,,1;601,202,96,96,,,,,,,,3|s226,192;637,220;523,237|g645,451,-1.484,520|p554,412,439,352,-.262,350|k667,377|d1|A98,2;256,1;458,3;607,4
1089. Twin Slider Magic|c262,219|e542,422,-109,2.9,.697|r384,181,128;557,169,300|h54,144,107,107,-72,,2.6,.603,,,,,1|s171,224;658,343;117,201|g67,367,-1.309,470|p130,438,274,325,-2.356,330|G206,407,-.873,-1.047,3.1,580|k163,159|d1|A72,2;171,1;400,3;645
1090. Gummy Slider Storm|c396,379|e320,346|r357,456,87;550,149,101,,,,,16|h157,113,67,67,-55,,2.3,.754,,,,,1;438,151,73,73,,,,,26|s50,124;50,194;378,272|f413,234,-1,440|p523,335,315,253,-2.356,500|B164,234,14,50,,,2.8,.95|k261,97|w358,384,282,384|d1|A53,1;95,2;375,3;553,4
1091. Twin Key Parade|c681,189|e88,188|r558,148,130;310,173,372|h294,220,100,100,,,,,,,,3,1|s231,139;428,319;167,158|g654,343,-2.705,570|p358,441,501,319,-.262,330,1.833,24|G326,358,-.96,1.047,3.3,580|k211,276|w50,226,126,226|d1|A113,2;277,1;517,3;676
1092. Twin Gravity Jungle|c368,197|e431,92|r246,159,128;73,147,300|h610,453,99,99|s495,137;494,209;363,286|p500,416,303,370,-.524,500|G645,185,1.134,1.047,3.3,540|B653,353,12,66,,,2.2,.45|o522,319|d1|A63,2;161,1;378;575,3
1093. Gummy Reel Storm|c399,379|e635,318|r360,456,87;553,149,101,,,,,16|h304,135,113,113,,,,,,48,58,,1|s613,139;667,237;393,269|g118,408,-.96,520|p526,335,282,394,-2.88,450|G466,422,-2.356,-.96,3.2,580|B268,116,13,88,,,3.2,.95|k250,156|w673,356,597,356|d1|A53,1;89,2;372,3;567
1094. Gummy Tube Dance|c440,360|e113,322|r401,453,101;579,150,114,,,,,17|h297,100,111,111,,,,,,,,2.1|s475,245;539,160;156,241|g523,443,-1.396,580|p618,363,424,296,-1.309,310,1.833,26|G557,273,-1.833,1.047,2.4,460|B75,140,12,86,,,3.1,.95|w75,360,151,360;285,380,163,450|d1|A56,1;129,2;377;443,3
1095. Gummy Tube Relay|c437,360|e102,321|r398,453,101;576,150,114,,,,,17|h286,99,111,111,,,,,,,,2.1|s644,206;174,191;140,248|g512,442,-1.396,580|p615,363,413,295,-1.309,310,1.833,27|G546,272,-1.833,1.047,2.4,460|B287,138,13,83,,,2.3,.8|w64,359,140,359|d1|A63,1;131,2;379;443,3
1096. Twin Stretch Circus|c387,216|e111,357|r509,178,128;682,166,300|h540,211,61,61,,,,,34|s308,303;351,146;384,309|b412,177|f603,89,-1,370,,2.8,.5,-1,.401|p255,435,408,356,-.785,500;656,439,325,242,-.785,500|w73,395,149,395|d1|A65,2;163,1;349,3;470
1097. Gummy Spark Maze|c431,360|e100,327|r392,453,101;570,150,114,,,,,17|h284,105,111,111,,,,,,,,2.1|s602,314;474,353;151,236|g510,448,-1.396,580|p609,363,411,301,-1.309,310|G544,278,-1.833,1.047,2.4,460|w62,365,138,365|d1|A63,1;124,2;351;417,3
1098. Twin Reel Tango|c259,222|e130,267|r381,184,128;554,172,300|h461,84,113,113,,,,,,48,58,,1|s216,359;305,189;101,180|g647,357,-2.182,520|p127,441,483,343,-.262,450|G299,371,-.785,.96,3.2,580|k515,105|w92,305,168,305|d1|A62,2;159,1;420,3;625
1099. Twin Spark Safari|c633,204|e83,317|r461,183,174;252,243,383|h267,95,111,111,,,,,,,,2.1|s191,211;631,330;123,240|g493,438,-1.396,580|p636,435,394,291,-1.309,310|G527,268,-1.833,1.047,2.4,460|w45,355,121,355;260,362,156,422|d1|A101,2;195,1;434;498,3
1100. Gummy Jet Puzzle|c496,379|e291,422,-61,3.8,.989|r535,456,87;342,149,101,,,,,16|h634,96,82,82,,,,,,56,54|s93,141;252,309;294,88|f660,389,,260,1|g101,451,-1.658,440|p369,335,529,337,-1.047,440;491,189,197,350,-2.88,370|G80,274,-1.047,-1.047,2.5,480|B200,141,14,73,,,-3.2,.65|d1|A42,1;83,2;382,3;648`.trim().split('\n').map((row) => [parseInt(row, 10), row]));
        // Two characters for each of the stages 13-1000; ".." = the stage has a row above
        const SALTS = 'APABBeAAAAAMBMAYAAA6AEAAAOA4ACAACaAAAAAEAOAAAAApABAAALFKAGAAADAAAAAEAEAIABARACAAAZB4ACAAAkACAAAMCBABAAAkACAAAL..AIAAAZAJAAAGAEAAABA9AKABAMAYAJAB..AAAAADAUAAAABaAFABAMATAAAAAoADAAAMCQAIAABoABAAAOBEAPABBdAFAAACBEALAAA8AkAAAEBK..ABA8ALAAARBKACAABdAbAAADAnABAABQAa....AXAAABAsAQ..ARBVAFBXAACeAfARABAEA7AJB-ASAOADAGBtABB4AQAJAAAHAYAHCTBFAB..ADA2AAAMAOAEAAAMAGAJAL..AYABAhAlABAbAYACADATA4AJCSAiAAABAC..ABAPAzADACAFAmADAPAdAAAFAPAvAAAlAN..AHAKAmANBIACACAEACAzACAtAd..AUAAAUAB..AjAjAXAA..ADAlAFAJAVAFABAA..ARAEABAJAPABAZA6ADAcAEBlAAA3A0AIBNABA5ACDdAOAAAJABBQADAGBIAJA5ArAbArCjADA7AAEeBUAFU5ABAEACAxAEANMGAXBQANB6ATANDaADAbAFDODPAFKOAABHAAAsCrADfNABAOAIAmA-ABIRADAKABAwAaAFU0AGBFAQAgAzAPObATAK..DrAPAaORAQBOADDkBsALDRAhATASDJBd..CEANAdACD1BsATILAKApACBQAdAaSfAHAJAGCNAAAFFXAW..AAC-..ARG0AaABACBFAdAYRHAJBYAHAnAq..C_AdAdABBXABAPagAIAWAYBsCaAFRyADAZAABb..ARAGByGeAkBlAmBbA_FxDGADA6APDUAQBjCzBbAFA4IzAKC4GJBMALBMPwAEEW..FiA-BemCA-B5GCBBAKArKqApAnElCrCDA3PlAvAhAADgBIATMlA2ChA9DgAbAs..BcBbCALAAvAW..BfB9CgBHAeARD0BkBwBfBGAXAmVyBmBECaBiAiAFFyBgAiAKCaAxBaDSAcAzBABtBQBhZnA7BJBgDHBlAyHjAGAKAZAdAnBND5AoBmCeBtBsAJKgATAUALA9AVAGC4AfApBgCxAZARXHAaAxAFCxCwBfBMASBzAyBtAnDiFZAM..AXE8..A8AbBeJVBuI7ANANAMBqGD..AqAGCfBuAnDxApBeBWBkBgAFBdAYA2GBBKAJBeFGACHDAxA3AhAHClAsBjANBYAPABCuBXDYBPAsBsBVEDBLAfAlBmBPALCRAKAvBKAKBnAnCmAlC3BjCiAYBrAE..BWAMDkAVBnA9AAANEMAcBeBGByAMGcAQDKBeBJAWBmGvB4BsB8AMDJAKFwBzCOBMAlBtAiBoDBBGBrASBhANCDBhALA7..BJDVAdALAPByBrAnAmAjSnAeBgB-ALBfAQLNAtAwDICVCD..IlAhAjApBrBiA2NFA9ATBsAoA6ALDiA5Aw..CrAmBRMF..BkAvCjDYAFX9BPAKBZCQBl..BqBKBhAyAFCXAmBhBmBe..ALDeBC49AJBgAzAjBNAeFCAdAOAdDrAuAmOKBt..CbApAhBnJlAjAQBBAxBmASUJBlA9CFAHDIAJAZ..BhBJIgFpBPBhAKBRACBpB7AbPgA2AKATFrAuA4I4BkAZC0AWAFBRLS..ACJQAZAbAfD5BnDFDjBFCUAOFABmGjAaDdEeAAHiACF7AmA7JbBzFaAIAKBdA3CoBZdWA0DpB-AXAfBwBOAlBjBAAw..AWBBAiBPADAPJlCdEwADGwAQAXEFB5WPBCBqBxAL..AQAcAUAIAOBNEyASBaBSBSAQAHBpAuSSA7AeAoALBh..DvA2AGClASBuDGHpBnBkBzBJAcBoBdBeBhBMBiJlBOIRBYAAD6AyCbClBZA1AAAIAC..B0F4B9AeBGAuJcCHCDBLBTBE..DQCPHMBkBrC_AqG6..De';
        const STAGE_COUNT = 1100, SUPER = 1000;

        // ---- Drawing. Everything that never moves is painted once per stage into a picture of its own. ----
        function layer(w, h, paint, old) {
            const c = old || document.createElement('canvas');
            if (!old) { c.width = w; c.height = h; }
            paint(c.getContext('2d'));
            return c;
        }
        const FONT = 'DynaPuff, Outfit, sans-serif';
        function disc(g, x, y, r, fill, line, lw) {
            g.beginPath(); g.arc(x, y, r, 0, TAU);
            if (fill) { g.fillStyle = fill; g.fill(); }
            if (line) { g.strokeStyle = line; g.lineWidth = lw || 2; g.stroke(); }
        }
        function line(g, x1, y1, x2, y2, col, lw) {
            g.strokeStyle = col; g.lineWidth = lw;
            g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
        }
        function box(g, x, y, w, h, r, fill, edge, lw) {
            rRect(g, x, y, w, h, r);
            if (fill) { g.fillStyle = fill; g.fill(); }
            if (edge) { g.strokeStyle = edge; g.lineWidth = lw || 2; g.stroke(); }
        }
        function shade(g, x, y, rx, ry, a) { g.fillStyle = `rgba(30,12,4,${a})`; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
        function ramp(g, x0, y0, x1, y1, ...cols) {
            const q = g.createLinearGradient(x0, y0, x1, y1);
            cols.forEach((c, i) => q.addColorStop(i / (cols.length - 1), c));
            return q;
        }
        function glow(g, x, y, r0, r, ...cols) {
            const q = g.createRadialGradient(x, y, r0, x, y, r);
            cols.forEach((c, i) => q.addColorStop(i / (cols.length - 1), c));
            return q;
        }
        function words(g, text, x, y, size, col, align) {
            g.font = `900 ${size}px ${FONT}`; g.textAlign = align || 'center'; g.textBaseline = 'middle';
            g.fillStyle = col; g.fillText(text, x, y);
        }
        function starPath(g, r) {
            g.beginPath();
            for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, q = i % 2 ? r * 0.5 : r; g.lineTo(cos(a) * q, sin(a) * q); }
            g.closePath();
        }

        // The candy kitchen by day (1-1000) and by night with a glowing oven (1001-1100)
        // The kitchen gets new wallpaper every 100 stages
        const WALLS = [['#ffe9c7', '#f7c98c'], ['#e2f6d8', '#a9d99a'], ['#dff1fb', '#9ccbe8'], ['#ffe3ea', '#f4b0c0'], ['#ece4fb', '#bfaae6']];
        let room = null, roomKey = '';
        function paintRoom(g, night, wall) {
            const c = night ? { a: '#3b1d4f', b: '#74284a', s: 'rgba(255,190,140,0.045)', sky: ['#1e1b4b', '#4c1d95'], beam: ['#5b2c1d', '#3a1a12'], floor: ['#5d2f22', '#2f1512'], jar: 0.24, far: '#f9a8d4' }
                : { a: wall[0], b: wall[1], s: 'rgba(150,80,30,0.06)', sky: ['#8fd3ff', '#e6f8ff'], beam: ['#a86432', '#7a431d'], floor: ['#c98548', '#84491f'], jar: 0.32, far: '#fff' };
            g.fillStyle = ramp(g, 0, 50, 0, 445, c.a, c.b); g.fillRect(0, 0, W, H);
            g.fillStyle = c.s; for (let x = 0; x < W; x += 48) g.fillRect(x, 50, 24, 395);
            // Window with the light that falls through it
            const wx = 74, wy = 104;
            box(g, wx - 9, wy - 9, 142, 122, 8, night ? '#4a2418' : '#fff7ea', 'rgba(60,25,8,0.35)', 2);
            g.fillStyle = ramp(g, 0, wy, 0, wy + 104, ...c.sky); g.fillRect(wx, wy, 124, 104);
            if (night) { disc(g, wx + 88, wy + 30, 13, '#fef3c7'); disc(g, wx + 82, wy + 26, 11, '#2c2166'); for (const [x, y] of [[18, 20], [42, 44], [60, 16], [104, 70], [28, 78]]) disc(g, wx + x, wy + y, 1.6, '#fff'); }
            else for (const [x, y, r] of [[30, 40, 12], [46, 36, 16], [64, 42, 11], [90, 74, 9], [102, 72, 12]]) disc(g, wx + x, wy + y, r, 'rgba(255,255,255,0.8)');
            g.fillStyle = night ? '#4a2418' : '#fff7ea'; g.fillRect(wx + 59, wy, 6, 104); g.fillRect(wx, wy + 49, 124, 6);
            g.fillStyle = night ? 'rgba(165,160,255,0.06)' : 'rgba(255,255,240,0.2)';
            g.beginPath(); g.moveTo(wx, wy + 113); g.lineTo(wx + 124, wy + 113); g.lineTo(wx + 330, 445); g.lineTo(wx + 120, 445); g.closePath(); g.fill();
            // Shelves with candy jars, pale because they stand far away
            g.save(); g.globalAlpha = c.jar;
            for (const [x, y, n] of [[470, 186, 5], [500, 300, 4], [60, 330, 3]]) {
                shade(g, x + n * 21, y + 14, n * 23, 6, 0.18);
                box(g, x - 8, y, n * 42 + 12, 9, 3, night ? '#6b3a26' : '#b97a43');
                for (let i = 0; i < n; i++) {
                    const jx = x + i * 42, col = ['#fb7185', '#fbbf24', '#4ade80', '#60a5fa', '#c084fc'][(i + n) % 5];
                    box(g, jx, y - 38, 32, 38, 7, night ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.75)');
                    for (let k = 0; k < 7; k++) disc(g, jx + 7 + (k * 9) % 21, y - 6 - floor(k / 3) * 8, 4.6, col);
                    box(g, jx + 3, y - 44, 26, 8, 3, night ? '#8b5a3c' : '#d6a26a');
                }
            }
            g.restore();
            if (night) { g.fillStyle = glow(g, W - 60, 455, 10, 330, 'rgba(255,140,50,0.42)', 'rgba(255,90,40,0.12)', 'rgba(255,90,40,0)'); g.fillRect(0, 50, W, 400); }
            // Floor boards run away from the viewer
            g.fillStyle = ramp(g, 0, 444, 0, H, ...c.floor); g.fillRect(0, 444, W, H - 444);
            for (let i = -8; i <= 8; i++) line(g, 360 + i * 46, 444, 360 + i * 62, H, 'rgba(40,16,4,0.28)', 1.5);
            g.fillStyle = night ? '#4a2418' : '#fff3dd'; g.fillRect(0, 434, W, 10);
            g.fillStyle = 'rgba(60,25,8,0.28)'; g.fillRect(0, 443, W, 3);
            // Beam that carries the title and the buttons
            g.fillStyle = 'rgba(40,14,4,0.2)'; g.fillRect(0, 58, W, 7);
            g.fillStyle = ramp(g, 0, 0, 0, 58, ...c.beam); g.fillRect(0, 0, W, 58);
            for (const y of [9, 24, 41, 52]) line(g, 0, y, W, y + 3, 'rgba(40,14,4,0.16)', 1.6);
            g.fillStyle = 'rgba(255,225,170,0.3)'; g.fillRect(0, 56, W, 2);
            g.fillStyle = glow(g, 360, 235, 210, 480, 'rgba(40,12,0,0)', night ? 'rgba(12,2,20,0.42)' : 'rgba(90,40,5,0.24)'); g.fillRect(0, 58, W, H - 58);
        }

        // Sprites are painted once, twice as large as they appear
        let art = null;
        function makeArt() {
            const pic = (r, paint) => ({ r, c: layer(r * 4, r * 4, (g) => { g.scale(2, 2); g.translate(r, r); paint(g); }) });
            art = {
                candy: pic(38, (g) => {
                    for (const s of [-1, 1]) {
                        g.save(); g.scale(s, 1);
                        g.beginPath(); g.moveTo(15, 0); g.lineTo(35, -14); g.quadraticCurveTo(30, -6, 36, -2); g.quadraticCurveTo(30, 3, 35, 14); g.closePath();
                        g.fillStyle = ramp(g, 14, 0, 36, 0, '#fb7185', '#fecdd3'); g.fill(); g.strokeStyle = '#be123c'; g.lineWidth = 1.6; g.stroke();
                        line(g, 18, -1, 31, -7, 'rgba(190,18,60,0.55)', 1.2); line(g, 18, 1, 31, 6, 'rgba(190,18,60,0.55)', 1.2);
                        g.restore();
                    }
                    disc(g, 0, 0, CANDY_R, glow(g, -5, -6, 2, 25, '#ff8fa3', '#f43f5e', '#b3123b'), '#9f1239', 1.6);
                    g.save(); g.beginPath(); g.arc(0, 0, CANDY_R - 1.6, 0, TAU); g.clip();
                    g.fillStyle = 'rgba(255,255,255,0.88)';
                    for (let i = 0; i < 5; i++) { const a = i * TAU / 5; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(cos(a) * 13, sin(a) * 13, cos(a + 0.75) * 23, sin(a + 0.75) * 23); g.lineTo(cos(a + 1.3) * 23, sin(a + 1.3) * 23); g.quadraticCurveTo(cos(a + 0.6) * 11, sin(a + 0.6) * 11, 0, 0); g.fill(); }
                    g.fillStyle = glow(g, -4, -5, 8, 24, 'rgba(120,0,40,0)', 'rgba(120,0,40,0.42)'); g.fillRect(-24, -24, 48, 48);
                    g.restore();
                }),
                star: pic(30, (g) => {
                    disc(g, 0, 0, 27, glow(g, 0, 0, 6, 27, 'rgba(255,214,70,0.6)', 'rgba(255,190,40,0)'));
                    g.lineJoin = 'round'; g.translate(0, 1);
                    starPath(g, 17); g.strokeStyle = '#92400e'; g.lineWidth = 4.5; g.stroke();
                    g.fillStyle = ramp(g, 0, -16, 0, 16, '#fff3a6', '#fbbf24', '#f08c0c'); g.fill();
                    g.save(); g.scale(0.62, 0.62); g.translate(-2, -3); starPath(g, 17); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fill(); g.restore();
                }),
                bubble: pic(34, (g) => {
                    disc(g, 0, 0, 31, glow(g, -6, -8, 6, 32, 'rgba(255,255,255,0.05)', 'rgba(186,230,253,0.2)', 'rgba(125,211,252,0.62)'), 'rgba(2,132,199,0.75)', 1.8);
                    g.lineCap = 'round'; g.strokeStyle = 'rgba(244,114,182,0.55)'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 26, 0.5, 1.7); g.stroke();
                    g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 23, 3.5, 4.5); g.stroke();
                    disc(g, -3, -23, 2.2, '#fff');
                }),
                bumper: pic(40, (g) => {
                    disc(g, 0, 3, 36, 'rgba(60,10,30,0.28)');
                    disc(g, 0, 0, 34, glow(g, -10, -12, 3, 40, '#ffd1e6', '#f472b6', '#be185d'), '#831843', 2.5);
                    disc(g, 0, 0, 24, null, 'rgba(255,255,255,0.85)', 3);
                    disc(g, 0, 0, 16, glow(g, -5, -6, 1, 18, '#fff7c2', '#fbbf24', '#ea7a0c'), '#92400e', 1.8);
                    g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 29, 3.7, 4.6); g.stroke();
                }),
                mace: pic(34, (g) => {
                    g.fillStyle = '#ef4444'; for (let i = 0; i < 10; i++) { const a = i * TAU / 10; g.beginPath(); g.moveTo(cos(a - 0.2) * 20, sin(a - 0.2) * 20); g.lineTo(cos(a) * 31, sin(a) * 31); g.lineTo(cos(a + 0.2) * 20, sin(a + 0.2) * 20); g.closePath(); g.fill(); }
                    disc(g, 0, 0, 22, glow(g, -7, -8, 2, 26, '#f1f5f9', '#94a3b8', '#334155'), '#0f172a', 2);
                }),
                orb: pic(28, (g) => {
                    disc(g, 0, 0, 26, glow(g, 0, 0, 8, 26, 'rgba(167,139,250,0.65)', 'rgba(167,139,250,0)'));
                    disc(g, 0, 0, 17, glow(g, -5, -6, 2, 19, '#f5f3ff', '#a78bfa', '#5b21b6'), '#4c1d95', 2);
                    g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-5 * s, 1 * s); g.lineTo(-5 * s, -5 * s); g.lineTo(-9 * s, -5 * s); g.lineTo(-3 * s, -11 * s); g.lineTo(3 * s, -5 * s); g.lineTo(-1 * s, -5 * s); g.lineTo(-1 * s, 1 * s); g.closePath(); g.fill(); }
                }),
                key: pic(26, (g) => {
                    disc(g, 0, 0, 24, glow(g, 0, 0, 5, 24, 'rgba(255,230,120,0.65)', 'rgba(255,230,120,0)'));
                    for (const [c, q] of [['#854d0e', 0], ['#fde047', 1]]) {
                        g.lineCap = 'round'; line(g, -2, 0, 14, 0, c, 6 - q * 3); line(g, 9, 0, 9, 6, c, 5 - q * 3); line(g, 14, 0, 14, 7, c, 5 - q * 3);
                        disc(g, -8, 0, 7, null, c, 6 - q * 3);
                    }
                })
            };
        }
        function put(p, x, y, k, rot, g) {
            const c = g || ctx;
            if (!rot) { c.drawImage(p.c, x - p.r * k, y - p.r * k, p.r * 2 * k, p.r * 2 * k); return; }
            c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(p.c, -p.r * k, -p.r * k, p.r * 2 * k, p.r * 2 * k); c.restore();
        }

        function pin(g, x, y, big) {
            shade(g, x + 2, y + 5, 12, 9, 0.22);
            disc(g, x, y, big ? 12 : 11, glow(g, x - 3, y - 4, 1, 14, '#ffe9b0', '#d99a3c', '#8a5215'), '#5b3410', 2);
        }
        function wood(g, x1, y1, x2, y2, h) {
            const l = hyp(x2 - x1, y2 - y1);
            g.save(); g.translate(x1, y1); g.rotate(atan2(y2 - y1, x2 - x1));
            box(g, -4, -h / 2 + 4, l + 8, h, 5, 'rgba(40,14,4,0.22)');
            box(g, -4, -h / 2, l + 8, h, 5, ramp(g, 0, -h / 2, 0, h / 2, '#e0a562', '#a9692f'), '#5b3410', 2);
            for (let x = 10; x < l - 6; x += 26) line(g, x, -h / 2 + 3, x + 14, -h / 2 + 4, 'rgba(91,52,16,0.45)', 1.4);
            disc(g, 2, 0, 2, '#5b3410'); disc(g, l - 2, 0, 2, '#5b3410');
            g.restore();
        }
        const PAIR = ['#f97316', '#0ea5e9', '#a855f7', '#22c55e'];

        function paintStage(g, st, night) {
            const nr = floor((parseInt(st.name, 10) - 1) / 100) % 5, key = night ? 'night' : 'day' + nr;
            if (roomKey !== key) { room = layer(W, H, (q) => paintRoom(q, night, WALLS[nr])); roomKey = key; }
            g.drawImage(room, 0, 0);
            // Glass tubes lie behind everything else
            (st.portals || []).forEach((p, i) => {
                const col = PAIR[i % 4];
                if (p.go) {
                    const pts = []; for (let k = 0; k <= 24; k++) pts.push(tubePoint(p, k / 24));
                    g.lineCap = 'butt'; g.lineJoin = 'round';
                    for (const [c, lw, dy] of [['rgba(40,14,4,0.2)', 46, 6], [col, 46, 0], ['#eaf7ff', 41, 0], ['rgba(150,205,235,0.75)', 41, 0], ['rgba(255,255,255,0.7)', 6, -10]]) {
                        g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); pts.forEach((q) => g.lineTo(q.x, q.y + dy)); g.stroke();
                    }
                    for (const [x, y, a] of [[p.x, p.y, p.e], [p.bx, p.by, p.a]]) { g.save(); g.translate(x, y); g.rotate(a); box(g, -6, -28, 12, 56, 5, col, '#0f172a', 2); g.restore(); }
                } else {
                    // A dotted trail shows where the candy comes out
                    g.fillStyle = col; g.globalAlpha = 0.4;
                    for (let k = 1; k < 9; k++) disc(g, lerp(p.x, p.bx, k / 9), lerp(p.y, p.by, k / 9), 2.4, col);
                    g.globalAlpha = 1;
                }
                // Arrow at the exit
                g.save(); g.translate(p.bx, p.by); g.rotate(p.a); g.globalAlpha = 0.85; g.fillStyle = col;
                g.beginPath(); g.moveTo(34, -8); g.lineTo(50, 0); g.lineTo(34, 8); g.closePath(); g.fill(); g.restore();
            });
            for (const f of st.fans || []) {
                g.save(); g.translate(f.x, f.y); g.rotate(f.up ? -PI / 2 : f.dir > 0 ? 0 : PI);
                g.fillStyle = ramp(g, 0, 0, f.range, 0, 'rgba(56,189,248,0.24)', 'rgba(56,189,248,0.04)'); g.fillRect(0, f.up ? -44 : -50, f.range, f.up ? 88 : 100);
                box(g, -30, -36, 34, 76, 9, 'rgba(40,14,4,0.2)');
                box(g, -30, -40, 34, 80, 9, ramp(g, 0, -40, 0, 40, '#e8f6ff', '#6fb3d6', '#33708f'), '#143a4e', 2.2);
                box(g, -5, -34, 9, 68, 4, '#12384c');
                g.restore();
            }
            for (const p of st.planks || []) wood(g, p.x1, p.y1, p.x2, p.y2, 11);
            for (const s of st.spikes || []) {
                const cnt = Math.max(3, floor(s.w / 18)), q = s.w / cnt;
                if (s.y < 425) wood(g, s.x, s.y + 15, s.x + s.w, s.y + 15, 11); else shade(g, s.x + s.w / 2, s.y + 13, s.w / 2 + 6, 5, 0.3);
                for (let k = 0; k < cnt; k++) {
                    const x = s.x + k * q; g.beginPath(); g.moveTo(x + 1, s.y + 11); g.lineTo(x + q / 2, s.y - 13); g.lineTo(x + q - 1, s.y + 11); g.closePath();
                    g.fillStyle = ramp(g, x, 0, x + q, 0, '#fff5f5', '#e2394c', '#8f1525'); g.fill(); g.strokeStyle = '#6b1020'; g.lineWidth = 1.5; g.stroke();
                }
            }
            for (const s of st.springs || []) {
                g.save(); g.translate(s.x, s.y); g.rotate(s.a);
                box(g, -13, -30, 9, 60, 3, ramp(g, 0, -30, 0, 30, '#c98548', '#7a431d'), '#4a210c', 2);
                g.restore();
            }
            for (const l of st.lasers || []) for (const [x, y] of [[l.x1, l.y1], [l.x2, l.y2]]) {
                shade(g, x + 1, y + 4, 13, 11, 0.25); disc(g, x, y, 12, glow(g, x - 3, y - 4, 1, 14, '#e2e8f0', '#64748b', '#1e293b'), '#0f172a', 2);
            }
            const rail = (x, y, dx, dy, r) => { if (!dx && !dy) return; g.lineCap = 'round'; for (const [c, lw] of [['rgba(40,14,4,0.3)', r + 5], ['#e2e8f0', r + 1], ['#64748b', r - 3]]) line(g, x - dx, y - dy, x + dx, y + dy, c, lw); };
            for (const o of [...(st.ropes || []), ...(st.hooks || [])]) if (o.T) rail(o.ax, o.ay, o.dx || 0, o.dy || 0, 8);
            for (const b of st.balls || []) if (!b.arm) rail(b.x, b.y, b.dx || 0, b.dy || 0, 6);
            const cu = st.cubie;
            if (cu.dx) rail(cu.x, cu.y + 34, cu.dx + 24, 0, 8);
            else if (cu.y < 200) { box(g, cu.x - 44, cu.y - 40, 88, 10, 4, ramp(g, 0, cu.y - 40, 0, cu.y - 30, '#e0a562', '#a9692f'), '#5b3410', 2); }
            else if (cu.y < 410) { for (const s of [-1, 1]) line(g, cu.x + s * 30, cu.y + 34, cu.x + s * 12, cu.y + 58, '#6b3a1a', 5); wood(g, cu.x - 44, cu.y + 35, cu.x + 44, cu.y + 35, 11); }
            else { shade(g, cu.x, cu.y + 33, 44, 9, 0.32); box(g, cu.x - 36, cu.y + 25, 72, 11, 6, '#f472b6', '#9d174d', 2); }
        }

        // ---- What moves ----
        function drawFan(f, n) {
            const p = fanPower(f, n), t = clock * (2 + 20 * abs(p));
            ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.up ? -PI / 2 : f.dir > 0 ? 0 : PI);
            ctx.fillStyle = '#e0f2fe';
            for (let k = 0; k < 4; k++) { const y = sin(t + k * PI / 2) * 30; ctx.fillRect(-3, Math.min(0, y), 5, abs(y)); }
            disc(ctx, 0, 0, 5, '#fbbf24', '#78350f', 1.5);
            if (f.T) disc(ctx, -20, 0, 5, p > 0 ? '#4ade80' : p < 0 ? '#fb923c' : '#64748b', '#0f172a', 1.5);
            if (p) {
                ctx.lineCap = 'round';
                for (let k = 0; k < 6; k++) {
                    const q = (clock * 1.1 * abs(p) + k * 0.37) % 1, u = p > 0 ? q : 1 - q, x = 12 + u * (f.range - 50), y = -36 + k * 14;
                    ctx.globalAlpha = 0.55 * sin(q * PI); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4;
                    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 14, y - 5, x + 28, y); ctx.stroke();
                }
            }
            ctx.restore();
        }
        // Colours of a rope: dark edge, body, light fibre
        const ropeLook = (r) => (r.k ? ['#9d174d', '#f472b6', '#fbcfe8'] : r.reel ? ['#0f3b57', '#38a3d1', '#d5f1ff'] : r.fuse ? ['#292524', '#78716c', '#d6d3d1'] : r.lock ? ['#1f2937', '#94a3b8', '#f1f5f9'] : ['#6b3a12', '#d29a55', '#fbe3b4']);
        function strokeRope(look, lw) {
            ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
            ctx.strokeStyle = look[0]; ctx.lineWidth = lw + 2.6; ctx.stroke();
            ctx.strokeStyle = look[1]; ctx.lineWidth = lw; ctx.stroke();
            // Light dashes across the body look like twisted fibres
            ctx.setLineDash([3, 5]); ctx.strokeStyle = look[2]; ctx.lineWidth = lw * 0.62; ctx.stroke(); ctx.setLineDash([]);
        }
        function drawRope(r, x, y) {
            const dx = x - r.ax, dy = y - r.ay, d = hyp(dx, dy) || 1, slack = r.k ? 0 : Math.max(0, r.len - d), sag = sqrt(slack * d) * 0.6 + slack * 0.3, look = ropeLook(r);
            // A tight rope swings a little to the side after a jerk
            const wob = r.wob > 0 ? sin(clock * 46) * r.wob * 7 : 0, mx = r.ax + dx / 2 - dy / d * wob, my = r.ay + dy / 2 + dx / d * wob + sag * 1.6;
            ctx.beginPath(); ctx.moveTo(r.ax, r.ay); ctx.quadraticCurveTo(mx, my, x, y);
            strokeRope(look, r.k ? clamp(7 - (d - r.len) * 0.02, 3.4, 7) : 4.6);
            if (r.fuse) {
                // The spark creeps from the hook to the candy; the burnt part is dark
                const t = clamp((world.n - r.born) / (r.fuse * 60), 0, 1), u = 1 - t, sx = u * u * r.ax + 2 * u * t * mx + t * t * x, sy = u * u * r.ay + 2 * u * t * my + t * t * y;
                line(ctx, r.ax, r.ay, sx, sy, '#1c1917', 5); disc(ctx, sx, sy, 6 + sin(clock * 40) * 1.5, '#fb923c'); disc(ctx, sx, sy, 3, '#fef9c3');
                if (Math.random() < 0.3) spawnParticles(particles, sx, sy, ['#fde047', '#fb923c'], 1, 60, 2, 0.3);
            }
        }
        function drawAnchor(r) {
            pin(ctx, r.ax, r.ay, r.reel);
            if (r.reel) { ctx.save(); ctx.translate(r.ax, r.ay); ctx.rotate(r.len * 0.08); for (let k = 0; k < 3; k++) { ctx.rotate(TAU / 3); line(ctx, 0, 0, 10, 0, '#5b3410', 2.5); } ctx.restore(); }
            if (r.lock && !world.unlocked) { box(ctx, r.ax + 9, r.ay - 4, 20, 16, 4, '#fbbf24', '#78350f', 2); ctx.beginPath(); ctx.arc(r.ax + 19, r.ay - 4, 6, PI, 0); ctx.strokeStyle = '#475569'; ctx.lineWidth = 3; ctx.stroke(); disc(ctx, r.ax + 19, r.ay + 3, 2.4, '#78350f'); }
            if (!r.cut) { disc(ctx, r.ax, r.ay, 7.5, '#fffaf0'); words(ctx, String(r.id), r.ax, r.ay + 0.5, 11, '#7c2d12'); }
        }
        function drawHook(h) {
            if (h.used) { pin(ctx, h.x, h.y); return; }
            const col = h.k ? '236,72,153' : h.reel ? '14,165,233' : h.fuse ? '245,158,11' : '2,132,199', p = 0.5 + 0.5 * sin(clock * 3 + h.ax);
            disc(ctx, h.x, h.y, h.r, `rgba(${col},${0.05 + p * 0.05})`);
            ctx.setLineDash([9, 8]); disc(ctx, h.x, h.y, h.r, null, `rgba(${col},0.75)`, 2.4); ctx.setLineDash([]);
            pin(ctx, h.x, h.y);
            // Horseshoe magnet
            ctx.lineCap = 'butt'; ctx.beginPath(); ctx.arc(h.x, h.y, 6, 0, PI, true); ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 5; ctx.stroke();
            for (const s of [-1, 1]) { ctx.fillStyle = '#dc2626'; ctx.fillRect(h.x + s * 6 - 2.5, h.y, 5, 4); ctx.fillStyle = '#f8fafc'; ctx.fillRect(h.x + s * 6 - 2.5, h.y + 4, 5, 4); }
        }
        function drawPortal(p, i) {
            const col = PAIR[i % 4];
            if (p.go) return;
            for (const [x, y, s] of [[p.x, p.y, 1], [p.bx, p.by, -1]]) {
                disc(ctx, x, y, 27, '#1e1033', col, 6);
                ctx.save(); ctx.translate(x, y); ctx.rotate(clock * 3 * s);
                for (let k = 0; k < 3; k++) { ctx.rotate(TAU / 3); ctx.beginPath(); ctx.arc(0, 0, 9 + k * 5, 0, 1.7); ctx.strokeStyle = k % 2 ? '#fff' : col; ctx.globalAlpha = 0.85; ctx.lineWidth = 3; ctx.stroke(); }
                ctx.restore();
                disc(ctx, x, y, 30.5, null, 'rgba(255,255,255,0.5)', 1.4);
            }
        }
        function drawGun(c) {
            const a = world.gun === c ? gunAngle(c, world.n - world.gunN) : c.a;
            shade(ctx, c.x + 2, c.y + 8, 25, 20, 0.22);
            ctx.save(); ctx.translate(c.x, c.y);
            if (world.gun === c && c.s) { ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.arc(0, 0, 52, c.a - abs(c.s), c.a + abs(c.s)); ctx.stroke(); ctx.setLineDash([]); }
            ctx.rotate(a);
            box(ctx, -20, -19, 58, 38, 12, ramp(ctx, 0, -19, 0, 19, '#8ea1ff', '#4f46e5', '#2b2380'), '#1e1b4b', 2.5);
            box(ctx, 31, -23, 11, 46, 4, '#fbbf24', '#78350f', 2);
            if (world.gun === c) for (let k = 0; k < 4; k++) disc(ctx, 56 + k * 16 + (clock * 30) % 16, 0, 3, 'rgba(255,255,255,0.8)');
            ctx.restore();
            disc(ctx, c.x, c.y, 10, '#fbbf24', '#78350f', 2);
            if (world.gun === c) { words(ctx, 'TAP', c.x, c.y + 0.5, 9, '#7c2d12'); }
        }
        function drawSpring(s, i) {
            const q = springKick[i] || 0, out = 8 + q * 12;
            ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a);
            ctx.strokeStyle = '#475569'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
            for (const y of [-14, 14]) { ctx.beginPath(); ctx.moveTo(-5, y); for (let k = 1; k <= 4; k++) ctx.lineTo(-5 + (out + 1) * k / 4, y + (k % 2 ? 6 : -6)); ctx.stroke(); }
            box(ctx, out - 5, -33, 8, 66, 4, ramp(ctx, 0, -33, 0, 33, '#bbf7d0', '#22c55e', '#15803d'), '#14532d', 2);
            ctx.fillStyle = 'rgba(21,128,61,0.75)'; for (const x of [18, 28]) { ctx.beginPath(); ctx.moveTo(x, -7); ctx.lineTo(x + 7, 0); ctx.lineTo(x, 7); ctx.closePath(); ctx.fill(); }
            ctx.restore();
        }
        function drawLaser(l, n) {
            const on = isOn(l, n), c = n * STEP / l.T + (l.ph || 0), warn = !on && c - floor(c) > 0.85;
            ctx.lineCap = 'round';
            if (on) { line(ctx, l.x1, l.y1, l.x2, l.y2, 'rgba(239,68,68,0.3)', 13); line(ctx, l.x1, l.y1, l.x2, l.y2, '#ef4444', 5); line(ctx, l.x1, l.y1, l.x2, l.y2, '#fff1f2', 2); }
            else { ctx.setLineDash([3, 9]); line(ctx, l.x1, l.y1, l.x2, l.y2, warn ? 'rgba(239,68,68,0.9)' : 'rgba(239,68,68,0.4)', 2); ctx.setLineDash([]); }
            for (const [x, y] of [[l.x1, l.y1], [l.x2, l.y2]]) disc(ctx, x, y, 5, on ? '#fecaca' : warn ? '#f59e0b' : '#7f1d1d');
        }
        function drawBall(b, n) {
            const x = ballX(b, n), y = ballY(b, n);
            if (b.arm) { ctx.lineCap = 'round'; line(ctx, b.x, b.y, x, y, '#3f3f46', 7); line(ctx, b.x, b.y, x, y, '#a1a1aa', 3); pin(ctx, b.x, b.y); }
            put(art.mace, x, y, b.r / 24, clock * 2);
        }

        // Cubie looks at the candy, opens the mouth when it comes near, chews when fed and is sad when it is lost
        function drawCubie(cx, cy) {
            const cu = world.cubie, mood = stageState === 'WIN' ? 'chew' : stageState === 'FAIL' ? 'sad' : '', d = hyp(cx - cu.x, cy - cu.y), up = cu.y < 200;
            const open = mood ? 0 : clamp((190 - d) / 110, 0, 1), chew = mood === 'chew' ? abs(sin(stateClock * 13)) : 0, hop = mood === 'chew' ? abs(sin(stateClock * 7)) * 7 : mood ? -2 : sin(clock * 3) * 1.5;
            if (cu.dx) { for (const s of [-1, 1]) disc(ctx, cu.x + s * 20, cu.y + 33, 7, '#475569', '#0f172a', 2); box(ctx, cu.x - 34, cu.y + 23, 68, 9, 4, '#f472b6', '#9d174d', 2); }
            ctx.save();
            ctx.translate(cu.x, cu.y);
            if (up) ctx.rotate(PI);
            ctx.translate(0, 26 - hop);
            ctx.scale(1 + open * 0.05 + chew * 0.05, 1 - chew * 0.07 + open * 0.05 + (mood === 'sad' ? -0.06 : 0));
            drawMiniCubie(ctx, 0, -28, 56, { useSkin: true, stickers: ['#22c55e', '#4ade80', '#38bdf8', '#facc15'], face: false });
            // Light from above and a face plate that keeps the face readable on every skin
            box(ctx, -25, -53, 50, 13, 6, 'rgba(255,255,255,0.22)');
            box(ctx, -23, -44, 46, 37, 13, 'rgba(255,250,235,0.93)', 'rgba(15,23,42,0.35)', 1.5);
            const s = up ? -1 : 1, l = d || 1, ex = (cx - cu.x) / l * 3 * s, ey = (cy - cu.y) / l * 3 * s, blink = !mood && (clock % 3.4) < 0.12;
            for (const q of [-10, 10]) {
                if (blink || mood === 'chew') { ctx.beginPath(); ctx.arc(q, -30, 5, PI * 1.1, PI * 1.9); ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.stroke(); continue; }
                disc(ctx, q, -31, 7, '#fff', '#1e293b', 1.8); disc(ctx, q + ex, -31 + ey, 3.6, '#1e293b'); disc(ctx, q + ex - 1.2, -32.2 + ey, 1.2, '#fff');
                if (mood === 'sad') { ctx.lineCap = 'round'; line(ctx, q - 5 * Math.sign(q), -42, q + 5 * Math.sign(q), -39, '#1e293b', 2.4); }
            }
            ctx.fillStyle = 'rgba(251,113,133,0.5)'; for (const q of [-17, 17]) { ctx.beginPath(); ctx.ellipse(q, -21, 4, 2.6, 0, 0, TAU); ctx.fill(); }
            ctx.lineCap = 'round'; ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 2.8;
            if (mood === 'sad') { ctx.beginPath(); ctx.arc(0, -10, 7, 1.15 * PI, 1.85 * PI); ctx.stroke(); disc(ctx, 14, -20 + (stateClock * 14) % 10, 2.6, '#38bdf8'); }
            else if (mood === 'chew') { ctx.beginPath(); ctx.ellipse(0, -16, 9, 2 + chew * 5, 0, 0, TAU); ctx.fillStyle = '#9f1239'; ctx.fill(); ctx.stroke(); }
            else if (open > 0.05) { ctx.beginPath(); ctx.ellipse(0, -16, 7 + open * 4, 2 + open * 8, 0, 0, TAU); ctx.fillStyle = '#7f1d1d'; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, -13 + open * 2, 5 + open * 2, 1 + open * 3, 0, 0, TAU); ctx.fillStyle = '#fb7185'; ctx.fill(); }
            else { ctx.beginPath(); ctx.arc(0, -20, 7, 0.15 * PI, 0.85 * PI); ctx.stroke(); }
            ctx.restore();
            if (world.st.dome) drawDome(cu, up);
        }
        // The glass dome opens as soon as all three star lamps shine (or the key is found)
        function drawDome(cu, up) {
            const t = world.open ? clamp((world.n - openN) / 24, 0, 1) : 0, s = up ? -1 : 1;
            if (t >= 1) return;
            ctx.save(); ctx.translate(cu.x, cu.y - t * 46 * s); ctx.scale(1, s); ctx.globalAlpha = 1 - t;
            ctx.beginPath(); ctx.moveTo(-42, 34); ctx.lineTo(-42, -4); ctx.arc(0, -4, 42, PI, 0); ctx.lineTo(42, 34); ctx.closePath();
            ctx.fillStyle = 'rgba(190,230,255,0.3)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = 'rgba(56,130,170,0.7)'; ctx.lineWidth = 1.2; ctx.stroke();
            ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, -4, 34, 3.5, 4.3); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 5; ctx.stroke();
            box(ctx, -46, 31, 92, 8, 4, '#cbd5e1', '#475569', 1.6);
            ctx.scale(1, s);
            const got = world.stars.filter((q) => q.got).length;
            if (world.st.dome === 2) put(art.key, 0, -52 * s, 0.7);
            else for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate((i - 1) * 19, (i === 1 ? -52 : -46) * s); starPath(ctx, 8.5); ctx.fillStyle = i < got ? '#fde047' : '#475569'; ctx.fill(); ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.8; ctx.stroke(); ctx.restore(); }
            ctx.restore();
        }

        // ---- Game ----
        // Stages are read or built when they are needed and then kept
        const made = [];
        function stageAt(idx) {
            if (!made[idx]) {
                const n = idx + 1, q = (n - 13) * 2, digit = (c) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'.indexOf(c);
                const st = ROWS.has(n) ? readStage(ROWS.get(n)) : buildClassic(n, digit(SALTS[q]) * 64 + digit(SALTS[q + 1]));
                for (const a of st._solve) a.t = (a.n - 0.5) * STEP;
                made[idx] = st;
            }
            return made[idx];
        }
        // What is explained in the first super-hard stage that has it
        const NEWS = [
            [(s) => s.dome === 1, '🔮 The glass dome opens when you have all 3 stars!'], [(s) => s.dome === 2, '🔑 Only the key opens this dome!'], [(s) => s.keys && s.ropes.concat(s.hooks).some((r) => r.lock), '🔑 A locked rope cannot be cut before you have the key!'],
            [(s) => s.springs, '🟢 Springs throw the candy the way they point!'], [(s) => s.portals && s.portals.some((p) => !p.go), '🌀 Portals: in at one ring, out at the other!'], [(s) => s.portals && s.portals.some((p) => p.go), '🧪 Glass tubes carry the candy to their other end!'],
            [(s) => s.lasers, '🔴 Lasers go on and off. Pass while the beam is off!'], [(s) => s.guns, '💥 Tap the cannon when it points the right way!'], [(s) => s.balls, '🪨 Stay away from the prickly balls!'],
            [(s) => s.orbs, '🟣 The purple ball turns up and down around!'], [(s) => s.planks && s.planks.some((p) => abs(p.y1 - s.cubie.y) !== 38), '🪵 The candy bounces off wooden boards!'], [(s) => s.cubie.dx, '🛒 Cubie rides to and fro. Time your cut!'],
            [(s) => s.ropes.concat(s.hooks).some((r) => r.fuse), '🧨 A fuse burns: this rope lets go by itself!'], [(s) => s.ropes.concat(s.hooks).some((r) => r.k), '🍬 Pink gummy ropes stretch!'], [(s) => s.ropes.concat(s.hooks).some((r) => r.reel), '🎣 Blue ropes roll themselves up!'],
            [(s) => s.ropes.concat(s.hooks).some((r) => r.T), '🛤️ This hook rides on a rail!'], [(s) => s.fans.some((f) => f.up), '💨 This wind blows upwards!'], [(s) => s.fans.some((f) => f.T), '💨 This fan has a clock. Watch its lamp!'], [(s) => s.bubbles.some((b) => b.life), '🫧 This bubble bursts by itself!']
        ];
        let firstAt = null;
        function newsFor(idx) {
            if (idx < SUPER) return [];
            if (!firstAt) { firstAt = NEWS.map(() => -1); for (let i = SUPER; i < STAGE_COUNT; i++) NEWS.forEach((q, k) => { if (firstAt[k] < 0 && q[0](stageAt(i))) firstAt[k] = i; }); }
            return NEWS.filter((_, k) => firstAt[k] === idx).map((q) => q[1]);
        }

        const BTN = { prev: [226, 13, 34, 34], next: [264, 13, 34, 34], hard: [306, 13, 172, 34], retry: [W - 112, 13, 100, 34] };
        const hit = (b, p) => p.x >= b[0] && p.x <= b[0] + b[2] && p.y >= b[1] - 6 && p.y <= b[1] + b[3] + 6;

        let active = false, paused = false, raf = null, lastTs = 0, bank = 0, mix = 1;
        let score = 0, best = readBestScore(BEST_KEY), stageIdx = 0, totalStars = 0, starsOf = {};
        let world = null, picture = null, bar = null, news = [];
        let stageState = 'PLAY'; // 'PLAY' | 'WIN' | 'FAIL'
        let stateT = 0, stateClock = 0, combo = 0, openN = 0, spin = 0, springKick = [];
        let slicing = false, slicePts = [], particles = [], popups = [], scraps = [], clock = 0;

        const inStore = (n) => (global.CubeProgress && typeof global.CubeProgress[n] === 'function' ? global.CubeProgress[n].bind(global.CubeProgress) : null);
        function progLoad(id, def) {
            try {
                const get = inStore('load');
                if (get) return get(id, def);
                const v = parseInt(localStorage.getItem('cube_prog_' + id), 10);
                return Number.isFinite(v) && v >= 1 ? v : def;
            } catch (_) { return def; }
        }
        function progSave(id, v) {
            try {
                const set = inStore('save');
                if (set) set(id, v); else localStorage.setItem('cube_prog_' + id, String(v));
            } catch (_) {}
        }
        const savedStageIdx = () => clamp(progLoad(ID, 1) - 1, 0, STAGE_COUNT - 1);

        function loadStage(idx) {
            stageIdx = clamp(floor(idx) || 0, 0, STAGE_COUNT - 1);
            const hard = stageIdx >= SUPER, st = stageAt(stageIdx);
            progSave(ID, stageIdx + 1);
            progSave(ID + (hard ? '_super' : '_classic'), stageIdx + 1);
            world = makeWorld(st);
            if (!art) makeArt();
            picture = layer(W, H, (g) => paintStage(g, st, hard), picture);
            bar = layer(W, 58, (g) => { g.drawImage(room, 0, 0); paintBar(g, st, hard); }, bar);
            stageState = 'PLAY';
            stateT = stateClock = combo = bank = spin = 0; mix = 1;
            slicePts = []; scraps = []; springKick = [];
            news = newsFor(stageIdx);
            setElText(ID + '-status', news.length ? `${st.name}: ${news.join(' ')}` : `✂️ ${st.name} — Swipe or tap ropes to cut (keys 1-9) • Tap bubble or cannon (Space) • [R] Retry • [←/→] Stage • [H] ${hard ? 'Classic' : 'Super hard'}`);
            updateHud();
        }
        // Jumps between the classic and the super-hard stages; each side remembers its stage
        function switchSide() {
            const hard = stageIdx < SUPER, v = progLoad(ID + (hard ? '_super' : '_classic'), hard ? SUPER + 1 : 1);
            loadStage(hard ? clamp(v - 1, SUPER, STAGE_COUNT - 1) : clamp(v - 1, 0, SUPER - 1));
            playChord(hard ? [330, 415, 494] : [523, 659, 784], 0.25, 'triangle', 0.12);
        }

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `Stage ${stageIdx + 1}/${STAGE_COUNT}`);
            setElText(ID + '-stat3', `⭐ ${totalStars}/${STAGE_COUNT * 3}`);
            setElText(ID + '-best', best);
        }
        function addScore(v) { score += v; best = saveBestScore(BEST_KEY, score, ID + '-best'); }
        const burst = (x, y, cols, n, v) => spawnParticles(particles, x, y, cols, n, v || 150, 3.6, 0.5);

        // A cut rope becomes two loose pieces: one hangs from the hook, one trails behind the candy
        function addScraps(r) {
            const look = ropeLook(r), d = Math.min(r.len, hyp(world.x - r.ax, world.y - r.ay)), seg = d / 12, ux = (world.x - r.ax) / (d || 1), uy = (world.y - r.ay) / (d || 1);
            for (const s of [0, 1]) {
                const pts = [];
                for (let i = 0; i <= 6; i++) { const t = s ? d - i * seg : i * seg, x = r.ax + ux * t, y = r.ay + uy * t, j = s ? 1 : -1; pts.push({ x, y, px: x - uy * j * i * 0.4, py: y + ux * j * i * 0.4 }); }
                scraps.push({ pts, seg, look, r: s ? null : r, life: s ? 0.9 : 1.6 });
            }
        }
        function moveScraps() {
            for (const c of scraps) {
                c.life -= STEP;
                for (const p of c.pts) { const vx = (p.x - p.px) * 0.985, vy = (p.y - p.py) * 0.985; p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + 0.2; }
                for (let k = 0; k < 3; k++) {
                    const a = c.pts[0]; a.x = c.r ? c.r.ax : world.x; a.y = c.r ? c.r.ay : world.y;
                    for (let i = 1; i < c.pts.length; i++) {
                        const p = c.pts[i - 1], q = c.pts[i], dx = q.x - p.x, dy = q.y - p.y, d = hyp(dx, dy) || 1, e = (d - c.seg) / d * (i === 1 ? 1 : 0.5);
                        q.x -= dx * e; q.y -= dy * e;
                        if (i > 1) { p.x += dx * e; p.y += dy * e; }
                    }
                }
            }
            scraps = scraps.filter((c) => c.life > 0);
        }

        // Sounds, sparks and points for everything the physics reports
        function trick(x, y, text) {
            combo++;
            if (combo > 1) { addScore(combo * 10); spawnPopup(popups, clamp(x, 70, W - 70), Math.max(90, y - 30), `${text} x${combo}`, '#fdba74', 15); updateHud(); }
        }
        const HAPPEN = {
            cut(r) { addScraps(r); burst((r.ax + world.x) / 2, (r.ay + world.y) / 2, ['#fde047', '#d29a55', '#fff'], 12); playTone(740, 0.09, 'triangle', 0.14, 1180); jerk(); },
            snap(r) { addScraps(r); }, burnt(r) { addScraps(r); burst(r.ax, r.ay, ['#fb923c', '#fde047'], 12); playTone(300, 0.2, 'sawtooth', 0.06, 90); },
            clink(r) { burst(r.ax, r.ay, ['#fbbf24', '#cbd5e1'], 6, 90); spawnPopup(popups, r.ax, Math.max(90, r.ay - 14), '🔒 Get the key!', '#fde047', 14); playTone(1500, 0.07, 'square', 0.05, 1200); },
            pop(b) { burst(b.x, b.y, ['#7dd3fc', '#fff', '#38bdf8'], 18, 175); playTone(880, 0.1, 'sine', 0.14, 1400); }, burst(b) { HAPPEN.pop(b); },
            fire(c) { burst(world.x, world.y, ['#fde047', '#fb923c', '#fff'], 20, 220); playTone(150, 0.22, 'sawtooth', 0.14, 60); trick(c.x, c.y, 'BOOM!'); }, load() { playTone(260, 0.12, 'square', 0.07, 180); },
            hook(h) { burst(h.x, h.y, ['#38bdf8', '#fde047'], 12, 130); playTone(620, 0.12, 'sine', 0.12, 920); jerk(); trick(h.x, h.y, 'Catch!'); },
            bubble(b) { playTone(540, 0.14, 'sine', 0.12, 760); trick(b.x, b.y, 'Float!'); },
            bump(b) { b.flash = 1; burst(b.x, b.y, ['#ec4899', '#fde047', '#fff'], 14, 180); playTone(460, 0.14, 'triangle', 0.14, 880); trick(b.x, b.y, 'Boing!'); },
            spring(s) { springKick[world.springs.indexOf(s)] = 1; burst(s.x, s.y, ['#4ade80', '#fff'], 10); playTone(320, 0.18, 'sine', 0.16, 980); trick(s.x, s.y, 'Jump!'); },
            portal(p) { burst(p.bx, p.by, ['#c084fc', '#fff', '#38bdf8'], 14); playTone(980, 0.16, 'sine', 0.1, 420); trick(p.bx, p.by, p.go ? 'Whee!' : 'Zap!'); }, tube() { playTone(240, 0.35, 'sine', 0.1, 700); },
            orb(o) { burst(o.x, o.y, ['#a78bfa', '#fff'], 18); playTone(300, 0.3, 'sine', 0.13, 1200); trick(o.x, o.y, 'Flip!'); },
            key(k) { burst(k.x, k.y, ['#fde047', '#fff'], 18); playChord([784, 988, 1175], 0.22, 'triangle', 0.12); },
            star(s) {
                const got = world.stars.filter((q) => q.got).length;
                if (got > (starsOf[stageIdx] || 0)) { starsOf[stageIdx] = got; totalStars++; addScore(100); }
                burst(s.x, s.y, ['#fde047', '#fff', '#fb923c'], 14, 160); spawnPopup(popups, s.x, Math.max(90, s.y - 18), `⭐ ${got}/3`, '#fde047', 16);
                playTone(760 + got * 120, 0.12, 'triangle', 0.13, 1200); updateHud();
            },
            slide() { playTone(200, 0.06, 'triangle', 0.08); }, knock(p, v) { playTone(150 + v * 0.2, 0.05, 'triangle', Math.min(0.12, v / 2500)); }, wind() { playTone(180, 0.3, 'sine', 0.05, 320); },
            open() { openN = world.n; playChord([523, 784, 1046], 0.3, 'sine', 0.13); burst(world.cubie.x, world.cubie.y - 40, ['#bae6fd', '#fff', '#fde047'], 16); },
            dome(c, v) { playTone(1250, 0.12, 'sine', Math.min(0.12, v / 2000), 900); if (combo > 0) combo = 0; }
        };
        // A jerk makes the tight ropes tremble for a moment
        function jerk() { for (const r of world.ropes) if (!r.cut) r.wob = 1; }
        function report() {
            for (const e of world.ev) HAPPEN[e[0]](e[1], e[2]);
            world.ev.length = 0;
        }
        function press(key) {
            if (stageState !== 'PLAY' || !act(world, key)) { report(); return; }
            report();
        }

        function endStage() {
            const x = clamp(world.x, 100, W - 100), y = clamp(world.y, 100, H - 40), got = world.stars.filter((s) => s.got).length;
            stateClock = 0;
            if (world.end === 'win') {
                stageState = 'WIN';
                stateT = 1.35;
                const plan = stageAt(stageIdx)._solve, quick = world.n < plan[plan.length - 1].n + 190, bonus = 150 + got * 50 + combo * 20 + (quick ? 50 : 0);
                addScore(bonus);
                safeCoins((stageIdx >= SUPER ? 8 : 4) + got * 2, `🍬 Cleared Stage ${stageIdx + 1}!`, ID, true);
                if (got === 3) safeConfetti(stageIdx >= SUPER ? 26 : 16);
                burst(world.cubie.x, world.cubie.y - 12, ['#fde047', '#4ade80', '#f472b6', '#38bdf8'], 28, 220);
                spawnPopup(popups, clamp(world.cubie.x, 160, W - 160), Math.max(100, world.cubie.y - 62), `😋 YUM! ${'⭐'.repeat(got)} +${bonus}${quick ? ' ⚡ FAST' : ''}`, '#4ade80', 19);
                playChord([523, 659, 784, 1046], 0.34, 'triangle', 0.14);
                updateHud();
                return;
            }
            stageState = 'FAIL';
            stateT = 0.95;
            const prick = world.end === 'spike', zap = world.end === 'laser';
            burst(world.x, world.y, prick || zap ? ['#fb7185', '#fff', '#fecdd3'] : ['#fecdd3', '#fff'], 22, 190);
            spawnPopup(popups, x, y - 20, prick ? 'Ouch! Try again!' : zap ? 'Zap! Try again!' : world.end === 'stuck' ? 'Stuck! Try again!' : 'Missed! Try again!', '#fdba74', 17);
            playTone(prick || zap ? 260 : 210, 0.24, 'triangle', 0.13, 110);
        }

        // One fixed step of 1/60 s
        function tick() {
            clock += STEP; stateClock += STEP;
            if (stageState === 'PLAY') {
                stepWorld(world);
                spin += (world.x - world.px) * 0.045;
                report();
                if (world.end) endStage();
            } else {
                stateT -= STEP;
                // Crumbs fly while Cubie chews
                if (stageState === 'WIN' && stateT > 0.35 && Math.random() < 0.35) spawnParticles(particles, world.cubie.x, world.cubie.y + 10, ['#fb7185', '#fff', '#fecdd3'], 2, 90, 2.6, 0.45);
            }
            for (const r of world.ropes) if (r.wob > 0) r.wob -= STEP * 2.6;
            for (const b of world.bumpers) if (b.flash > 0) b.flash -= STEP * 4;
            springKick = springKick.map((q) => Math.max(0, q - STEP * 5));
            if (scraps.length) moveScraps();
            updateParticles(particles, STEP);
            updatePopups(popups, STEP);
            if (slicePts.length > (slicing ? 12 : 0)) slicePts.shift();
        }
        function nextStage() {
            if (stageState === 'FAIL') { loadStage(stageIdx); return; }
            if (stageIdx + 1 < STAGE_COUNT) { loadStage(stageIdx + 1); return; }
            active = false; paused = false;
            addScore(500);
            safeCoins(35, '✂️ Candy Rope Grand Master!', ID, false);
            safeConfetti(42);
            updateHud();
            draw(`🍬 ALL ${STAGE_COUNT} STAGES CLEARED!`, `Total Stars ⭐${totalStars}/${STAGE_COUNT * 3} • Score ${score} • Best ${best}!`, '#facc15');
        }

        // Title and buttons on the wooden beam (drawn over rings and wind, but behind the candy)
        function paintBar(g, st, hard) {
            const key = (b, text, cols, edge, size) => { box(g, b[0], b[1] + 3, b[2], b[3], 10, 'rgba(30,8,0,0.35)'); box(g, b[0], b[1], b[2], b[3], 10, ramp(g, 0, b[1], 0, b[1] + b[3], ...cols), edge, 2); words(g, text, b[0] + b[2] / 2, b[1] + b[3] / 2 + 1, size, '#fff'); };
            box(g, 12, 13, 206, 34, 10, hard ? '#4c0519' : '#fff3dd', hard ? '#fb923c' : '#6b3a12', 2);
            g.save(); rRect(g, 14, 13, 202, 34, 9); g.clip();
            words(g, st.name, 22, 31, st.name.length > 25 ? 11 : st.name.length > 21 ? 12.5 : 14, hard ? '#ffedd5' : '#6b3a12', 'left');
            g.restore();
            key(BTN.prev, '◀', ['#fbbf24', '#d97706'], '#78350f', 15); key(BTN.next, '▶', ['#fbbf24', '#d97706'], '#78350f', 15);
            if (hard) key(BTN.hard, '🍬 CLASSIC 1–1000', ['#38bdf8', '#0369a1'], '#0c4a6e', 13); else key(BTN.hard, '🔥 SUPER HARD 1001+', ['#fb7185', '#be123c'], '#4c0519', 13);
            key(BTN.retry, '↻ RETRY [R]', ['#f87171', '#dc2626'], '#7f1d1d', 13);
        }

        function draw(overlayTitle, overlaySub, accent) {
            const w = world, n = w.n, x = lerp(w.px, w.x, mix), y = lerp(w.py, w.y, mix), hidden = w.gun || stageState === 'WIN' || (stageState === 'FAIL' && (w.end === 'spike' || w.end === 'laser'));
            ctx.drawImage(picture, 0, 0);
            for (const f of w.fans) drawFan(f, n);
            for (const h of w.hooks) drawHook(h);
            w.portals.forEach(drawPortal);
            w.bumpers.forEach((b) => put(art.bumper, b.x, b.y, b.r / 34 * (1 + Math.max(0, b.flash || 0) * 0.2)));
            w.springs.forEach(drawSpring);
            for (const l of w.lasers) drawLaser(l, n);
            for (const b of w.balls) drawBall(b, n);
            w.stars.forEach((s, i) => { if (!s.got) put(art.star, s.x, s.y + sin(clock * 2.4 + i * 2) * 2, 1 + sin(clock * 4 + i) * 0.06, sin(clock * 1.7 + i) * 0.12); });
            for (const k of w.keys) if (!k.got) put(art.key, k.x, k.y + sin(clock * 3) * 3, 1);
            for (const o of w.orbs) if (!o.used) put(art.orb, o.x, o.y, 1 + sin(clock * 4) * 0.06);
            for (const c of w.guns) drawGun(c);
            ctx.drawImage(bar, 0, 0);
            // Stars of this try
            for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(510 + i * 30, 30); starPath(ctx, 12); ctx.fillStyle = w.stars.filter((s) => s.got).length > i ? '#fde047' : 'rgba(40,14,4,0.45)'; ctx.fill(); ctx.strokeStyle = '#5b3410'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); }
            for (const c of scraps) {
                ctx.globalAlpha = clamp(c.life * 2, 0, 1);
                ctx.beginPath(); ctx.moveTo(c.pts[0].x, c.pts[0].y);
                for (let i = 1; i < c.pts.length - 1; i++) ctx.quadraticCurveTo(c.pts[i].x, c.pts[i].y, (c.pts[i].x + c.pts[i + 1].x) / 2, (c.pts[i].y + c.pts[i + 1].y) / 2);
                strokeRope(c.look, 4.2); ctx.globalAlpha = 1;
            }
            for (const r of w.ropes) if (!r.cut) drawRope(r, x, y);
            for (const r of w.ropes) drawAnchor(r);
            drawCubie(x, y);
            if (!hidden) {
                // Soft shadow on the wall behind the candy
                shade(ctx, x + 7, y + 10, CANDY_R, CANDY_R * 0.92, 0.2);
                put(art.candy, x, y, w.tube ? 0.86 : 1, spin);
                disc(ctx, x - 7, y - 8, 4.6, 'rgba(255,255,255,0.9)'); disc(ctx, x - 1, y - 12, 2, 'rgba(255,255,255,0.8)');
            }
            for (const b of w.bubbles) {
                if (!b.active) continue;
                const bx = b.holding ? x : b.x, by = b.holding ? y : b.y, q = sin(clock * 3.2 + b.x * 0.05) * 0.035;
                put(art.bubble, bx, by, 1 + q);
                if (b.life) { ctx.beginPath(); ctx.arc(bx, by, 35, -PI / 2, -PI / 2 + TAU * clamp(b.left / b.life, 0, 1)); ctx.strokeStyle = '#f97316'; ctx.lineWidth = 3.5; ctx.stroke(); }
                if (b.holding) { ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(12,40,60,0.85)'; ctx.font = `900 12px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeText('TAP TO POP!', clamp(bx, 50, W - 50), by - 44); words(ctx, 'TAP TO POP!', clamp(bx, 50, W - 50), by - 44, 12, '#fff'); }
            }
            if (w.down < 0) { ctx.globalAlpha = 0.6; words(ctx, '⬆', x, y - 36, 18, '#a78bfa'); ctx.globalAlpha = 1; }
            // New things are explained one after the other
            const tip = stageState === 'PLAY' ? news[floor(stateClock / 3.5)] : '';
            if (tip) { box(ctx, 110, H - 31, W - 220, 26, 12, 'rgba(30,10,40,0.86)', '#fde047', 1.8); words(ctx, tip, W / 2, H - 17.5, 14, '#fff7d6'); }
            if (slicePts.length > 1) {
                ctx.lineCap = ctx.lineJoin = 'round';
                ctx.beginPath(); for (const p of slicePts) ctx.lineTo(p.x, p.y);
                ctx.strokeStyle = 'rgba(34,211,238,0.75)'; ctx.lineWidth = 7; ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; ctx.stroke();
            }
            drawParticles(ctx, particles);
            drawPopups(ctx, popups);
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
        }

        function loop(ts) {
            if (!active || paused) return;
            // After a long break the game goes on where it was instead of catching up
            bank += clamp((ts - lastTs) / 1000, 0, 0.1);
            lastTs = ts;
            while (bank >= STEP - 1e-4 && active) {
                bank -= STEP;
                tick();
                if (stageState !== 'PLAY' && stateT <= 0) nextStage();
            }
            if (!active) return;
            mix = clamp(bank / STEP, 0, 1);
            draw();
            raf = requestAnimationFrame(loop);
        }
        function go() { lastTs = performance.now(); raf = requestAnimationFrame(loop); }

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; totalStars = 0; starsOf = {};
            particles = []; popups = [];
            loadStage(savedStageIdx());
            setPauseBtn(ID, false);
            safeSfx('fanfare');
            go();
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            setPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                draw('⏸️ PUZZLE PAUSED', 'Press Pause or tap screen to keep slicing!', '#facc15');
            } else go();
        }

        function renderIdle() {
            if (!world) loadStage(savedStageIdx());
            updateHud();
            draw('✂️ CUT THE CANDY ROPE!', `Swing the candy, collect 3 stars and feed Cubie! ${STAGE_COUNT} stages`, '#f59e0b');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            const pt = getCanvasPoint(canvas, e);
            if (!active) { start(); if (hit(BTN.hard, pt)) switchSide(); return; }
            if (paused) { togglePause(); return; }
            if (hit(BTN.retry, pt)) { loadStage(stageIdx); playTone(420, 0.1, 'triangle', 0.1); return; }
            if (hit(BTN.prev, pt)) { loadStage(stageIdx - 1); return; }
            if (hit(BTN.next, pt)) { loadStage(stageIdx + 1); return; }
            if (hit(BTN.hard, pt)) { switchSide(); return; }
            // A tap on the bubble pops it, a tap on the loaded cannon fires it
            if ((world.bubble || world.gun) && dist(pt.x, pt.y, world.x, world.y) < 48) { press(' '); return; }
            // A tap on a rope cuts the nearest one
            let near = null, d0 = 18;
            for (const r of world.ropes) { const d = r.cut ? 99 : pointToSegInfo(pt.x, pt.y, r.ax, r.ay, world.x, world.y).dist; if (d < d0) { d0 = d; near = r; } }
            if (near) { press(String(near.id)); return; }
            slicing = true;
            slicePts = [pt];
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused || !slicing) return;
            const pt = getCanvasPoint(canvas, e), prev = slicePts[slicePts.length - 1];
            if (!prev || dist(prev.x, prev.y, pt.x, pt.y) <= 4) { if (!prev) slicePts.push(pt); return; }
            for (const r of world.ropes.slice()) if (!r.cut && segIntersect(prev.x, prev.y, pt.x, pt.y, r.ax, r.ay, world.x, world.y)) press(String(r.id));
            slicePts.push(pt);
        });
        for (const ev of ['pointerup', 'pointercancel']) window.addEventListener(ev, () => { slicing = false; });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.key === ' ' && !active) { e.preventDefault(); start(); return; }
            if (!active || paused) return;
            if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'ArrowLeft') e.preventDefault();
            if (e.key === 'r' || e.key === 'R') loadStage(stageIdx);
            else if (e.key === 'h' || e.key === 'H') switchSide();
            else if (e.key === 'ArrowRight') loadStage(stageIdx + 1);
            else if (e.key === 'ArrowLeft') loadStage(stageIdx - 1);
            else if (e.key === ' ' || (e.key >= '1' && e.key <= '9')) press(e.key);
        });

        bindPanelButtons(ID, start, togglePause);
        if (global.CubeProgress && typeof global.CubeProgress.register === 'function') {
            global.CubeProgress.register(ID, {
                restart() { progSave(ID, 1); start(); }
            });
        }
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            getStages: () => Array.from({ length: STAGE_COUNT }, (_, i) => stageAt(i)),
            loadStage, stageAt, isFreeFall, peek: () => ({ state: stageState, n: world.n, end: world.end }),
            physics: { makeWorld, stepWorld, act },
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        // The picture for the closed panel is only painted when it can be seen
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 10: 🏔️ HELIX SPIRAL DROP (3D-ILLUSION ROTATING SPIRAL TOWER!)
    // =========================================================================
    (function initStackJumpGame() {
        const ID = 'stackjump';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';
        const W = canvas.width, H = canvas.height, BEST_KEY = 'cube_' + ID + '_best';
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), floor = 1, streak = 0, rot = 0;
        let ball = { y: 120, vy: 0 }, camY = 0, rings = [], pops = [];
        const keys = {};
        let dragX = null;

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', 'Fl ' + floor);
            setElText(ID + '-stat3', streak >= 3 ? '🔥 FIRE x' + streak : 'x' + streak);
            setElText(ID + '-best', best);
        }
        function makeRing(idx) {
            const gapStart = Math.random() * Math.PI * 2;
            const gapSize = Math.max(0.75, 1.35 - idx * 0.012);
            const hasDanger = idx >= 2;
            const dangerStart = (gapStart + gapSize + 0.5 + Math.random() * 1.4) % (Math.PI * 2);
            return { idx, y: 210 + idx * 96, gapStart, gapSize, dangerStart, dangerSize: hasDanger ? 0.65 : 0, passed: false, broken: false };
        }
        function normAng(a) { return ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); }
        function inArc(a, s, len) { const d = normAng(a - s); return d >= 0 && d <= len; }

        function startGame() {
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers(ID);
            active = true; paused = false; score = 0; floor = 1; streak = 0; rot = 0; camY = 0;
            ball = { y: 110, vy: 0 }; rings = []; pops = [];
            for (let i = 0; i < 18; i++) rings.push(makeRing(i));
            const pBtn = document.getElementById('btn-' + ID + '-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud(); safeSfx('fanfare'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
        }
        function togglePause() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-' + ID + '-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause'); draw('⏸️ HELIX DROP PAUSED', 'Press P or Resume!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }
        function update(dt) {
            if (keys.ArrowLeft || keys.KeyA) rot -= 3.2 * dt;
            if (keys.ArrowRight || keys.KeyD) rot += 3.2 * dt;
            ball.vy += 980 * dt;
            const prevY = ball.y;
            ball.y += ball.vy * dt;
            camY += ((ball.y - 165) - camY) * Math.min(1, dt * 8);

            const ballAng = normAng(-rot);
            for (const r of rings) {
                if (r.broken) continue;
                if (!r.passed && prevY <= r.y - 12 && ball.y >= r.y - 12 && ball.vy > 0) {
                    const inGap = inArc(ballAng, r.gapStart, r.gapSize);
                    const inDanger = r.dangerSize > 0 && inArc(ballAng, r.dangerStart, r.dangerSize);
                    if (inGap) {
                        r.passed = true; floor++; streak++;
                        const pts = 25 * streak; score += pts;
                        playTone(380 + streak * 55, 0.1, 'triangle', 0.14);
                        pops.push({ x: W / 2, y: r.y - camY - 12, txt: streak >= 3 ? `🔥 FIREBALL +${pts}!` : `+${pts}`, col: '#fde047', life: 0.7 });
                        if (floor % 4 === 0) safeCoins(3, 'Helix Drop!', ID);
                        if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                        updateHud();
                    } else if (streak >= 3) {
                        // FIREBALL SMASH destroys entire ring!
                        r.broken = true; r.passed = true; floor++; score += 120; streak = 0;
                        ball.y = r.y - 14; ball.vy = -440;
                        safeSfx('explosion'); safeCoins(5, 'Helix Fireball Smash!', ID);
                        pops.push({ x: W / 2, y: r.y - camY - 24, txt: '💥 FIREBALL SMASH +120!', col: '#f97316', life: 0.9 });
                        if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                        updateHud();
                    } else if (inDanger) {
                        active = false; best = saveBestScore(BEST_KEY, score, ID + '-best');
                        safeSfx('gameover'); draw('💥 HIT RED DANGER ZONE!', `Floor ${floor} • Score: ${score} • Tap to Retry!`, '#f87171');
                        return;
                    } else {
                        ball.y = r.y - 14; ball.vy = -440; streak = 0; playTone(220, 0.08, 'sine', 0.12); updateHud();
                    }
                }
            }
            const lastRing = rings[rings.length - 1];
            if (lastRing && lastRing.y - camY < H + 260) rings.push(makeRing(lastRing.idx + 1));
            for (let i = pops.length - 1; i >= 0; i--) { pops[i].y -= 34 * dt; pops[i].life -= dt; if (pops[i].life <= 0) pops.splice(i, 1); }
        }
        function draw(ot, os, oc) {
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#0f172a'); g.addColorStop(1, '#1e1b4b');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            // Center pillar
            ctx.fillStyle = '#334155'; ctx.fillRect(W / 2 - 26, 0, 52, H);
            ctx.fillStyle = '#475569'; ctx.fillRect(W / 2 - 12, 0, 14, H);
            // Draw rings back-to-front
            for (const r of rings) {
                if (r.broken) continue;
                const sy = r.y - camY;
                if (sy < -60 || sy > H + 60) continue;
                const segs = 28;
                for (let k = 0; k < segs; k++) {
                    const a0 = (k / segs) * Math.PI * 2;
                    const worldA = normAng(a0);
                    if (inArc(worldA, r.gapStart, r.gapSize)) continue;
                    const isDanger = r.dangerSize > 0 && inArc(worldA, r.dangerStart, r.dangerSize);
                    const sA = a0 + rot, eA = sA + (Math.PI * 2 / segs) + 0.02;
                    const x1 = W / 2 + Math.sin(sA) * 145, y1 = sy + Math.cos(sA) * 34;
                    const x2 = W / 2 + Math.sin(eA) * 145, y2 = sy + Math.cos(eA) * 34;
                    ctx.strokeStyle = isDanger ? '#ef4444' : (r.passed ? '#4ade80' : '#38bdf8');
                    ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
                }
            }
            // Bouncing ball at front of pillar (uses equipped Cube Skin!)
            const by = ball.y - camY + 34;
            if (global.CubeSkin && global.CubeSkin.isCustom()) {
                global.CubeSkin.drawCube2D(ctx, W / 2, by, 28, { grid: 2, shape: 'circle', stroke: streak >= 3 ? '#f97316' : undefined, lineWidth: 2.5 });
            } else {
                ctx.fillStyle = streak >= 3 ? '#f97316' : '#fde047';
                ctx.beginPath(); ctx.arc(W / 2, by, 14, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
            }
            ctx.font = '900 16px Outfit, sans-serif'; ctx.textAlign = 'center';
            for (const pp of pops) { ctx.fillStyle = pp.col; ctx.fillText(pp.txt, pp.x, pp.y); }
            if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#f97316');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)); lastTs = ts;
            update(dt); if (active) { draw(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!active) { startGame(); return; } dragX = getCanvasPoint(canvas, e).x; });
        canvas.addEventListener('pointermove', (e) => {
            if (dragX === null || !active || paused) return;
            const nx = getCanvasPoint(canvas, e).x;
            rot += (nx - dragX) * 0.015; dragX = nx;
        });
        window.addEventListener('pointerup', () => { dragX = null; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            keys[e.code] = true;
            if (e.code === 'KeyP') { e.preventDefault(); togglePause(); return; }
            if (e.code === 'Space' && !active) { e.preventDefault(); startGame(); }
            if (['ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });
        function renderIdle() { draw('🏔️ HELIX SPIRAL DROP', 'Drag Left/Right to rotate gaps — 3 drops = Fireball Smash!', '#f97316'); }
        registerGame(ID, {
            start: startGame, togglePause,
            stop() { active = false; paused = false; if (raf) { cancelAnimationFrame(raf); raf = null; } },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 11: ✏️ DRAW-A-BRIDGE (PHYSICS INK BRIDGE BUILDER!)
    // =========================================================================
    (function initDrawBridgeGame() {
        const ID = 'draw';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';
        const W = canvas.width, H = canvas.height, BEST_KEY = 'cube_' + ID + '_best';
        const STAGES = [
            { leftW: 165, rightX: 525, leftY: 320, rightY: 320, spike: null, ink: 480 },
            { leftW: 155, rightX: 545, leftY: 340, rightY: 270, spike: null, ink: 540 },
            { leftW: 150, rightX: 545, leftY: 260, rightY: 320, spike: { x: 355, y: 295, r: 28 }, ink: 560 },
            { leftW: 140, rightX: 565, leftY: 350, rightY: 250, spike: { x: 360, y: 315, r: 30 }, ink: 620 },
            { leftW: 135, rightX: 575, leftY: 300, rightY: 290, spike: { x: 355, y: 275, r: 34 }, ink: 640 }
        ];
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), stage = 1, mode = 'draw', ink = 480, maxInk = 480;
        let lines = [], drawing = false, lastPt = null, car = { x: 75, y: 290, vx: 0, vy: 0, rot: 0 };

        function stCfg() { return STAGES[(stage - 1) % STAGES.length]; }
        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', 'Stg ' + stage);
            setElText(ID + '-stat3', Math.round((ink / Math.max(1, maxInk)) * 100) + '% Ink');
            setElText(ID + '-best', best);
        }
        function resetStage() {
            const s = stCfg();
            mode = 'draw'; lines = []; ink = s.ink; maxInk = s.ink; drawing = false; lastPt = null;
            car = { x: 70, y: s.leftY - 22, vx: 0, vy: 0, rot: 0 };
            updateHud();
        }
        function launchCar() {
            if (!active || paused || mode !== 'draw') return;
            mode = 'drive'; car.vx = 175; car.vy = 0; playTone(440, 0.14, 'triangle', 0.14);
        }
        function startGame() {
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers(ID);
            active = true; paused = false; score = 0; stage = 1; resetStage();
            const pBtn = document.getElementById('btn-' + ID + '-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            safeSfx('fanfare'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
        }
        function togglePause() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-' + ID + '-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause'); draw('⏸️ DRAW BRIDGE PAUSED', 'Press P or Resume!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }
        function update(dt) {
            if (mode !== 'drive') return;
            const s = stCfg();
            car.vy += 640 * dt;
            car.vx = Math.min(240, Math.max(110, car.vx + 40 * dt));
            car.x += car.vx * dt;
            car.y += car.vy * dt;

            // Ground platforms
            if (car.x <= s.leftW + 10 && car.y + 18 >= s.leftY && car.y < s.leftY + 25) { car.y = s.leftY - 18; car.vy = 0; car.rot = 0; }
            if (car.x >= s.rightX - 10 && car.y + 18 >= s.rightY && car.y < s.rightY + 25) { car.y = s.rightY - 18; car.vy = 0; car.rot = 0; }

            // Drawn ink segments support
            for (const seg of lines) {
                const dx = seg.x2 - seg.x1, dy = seg.y2 - seg.y1, len2 = dx * dx + dy * dy || 1;
                const t = Math.max(0, Math.min(1, ((car.x - seg.x1) * dx + (car.y + 14 - seg.y1) * dy) / len2));
                const px = seg.x1 + t * dx, py = seg.y1 + t * dy;
                const dist = Math.hypot(car.x - px, (car.y + 14) - py);
                if (dist < 15 && car.vy >= -30) {
                    car.y = py - 18;
                    const slope = Math.atan2(dy, dx);
                    car.rot = slope * (dx >= 0 ? 1 : -1);
                    car.vy = Math.sin(car.rot) * car.vx * 0.5;
                }
            }
            if (s.spike && Math.hypot(car.x - s.spike.x, car.y - s.spike.y) < s.spike.r + 14) {
                safeSfx('bonk'); resetStage(); return;
            }
            if (car.y > H - 25) { safeSfx('bonk'); resetStage(); return; }
            if (car.x >= s.rightX + 80) {
                const bonus = 150 + Math.round((ink / maxInk) * 150);
                score += bonus; stage++;
                safeCoins(12, 'Bridge Crossed!', ID, false); safeConfetti(26);
                if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                resetStage();
            }
        }
        function draw(ot, os, oc) {
            const s = stCfg();
            ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, W, H);
            // Lava below
            ctx.fillStyle = '#dc2626'; ctx.fillRect(0, H - 36, W, 36);
            ctx.fillStyle = '#f97316'; ctx.fillRect(0, H - 36, W, 8);
            // Cliffs
            ctx.fillStyle = '#334155'; ctx.fillRect(0, s.leftY, s.leftW, H - s.leftY);
            ctx.fillStyle = '#22c55e'; ctx.fillRect(0, s.leftY, s.leftW, 10);
            ctx.fillStyle = '#334155'; ctx.fillRect(s.rightX, s.rightY, W - s.rightX, H - s.rightY);
            ctx.fillStyle = '#22c55e'; ctx.fillRect(s.rightX, s.rightY, W - s.rightX, 10);
            // Checkered Flag
            ctx.font = '32px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🏁', s.rightX + 85, s.rightY - 12);
            if (s.spike) {
                ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(s.spike.x, s.spike.y, s.spike.r, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fff'; ctx.font = '24px sans-serif'; ctx.fillText('🌋', s.spike.x, s.spike.y + 8);
            }
            if (global.CubeProps?.ready()) { // glowing lava, rock and trees
                const lg = ctx.createLinearGradient(0, H - 96, 0, H - 30); lg.addColorStop(0, 'rgba(255,110,20,0)'); lg.addColorStop(1, 'rgba(255,120,20,0.55)'); ctx.fillStyle = lg; ctx.fillRect(0, H - 96, W, 66);
                for (const [x0, x1, y] of [[0, s.leftW, s.leftY], [s.rightX, W, s.rightY]]) {
                    for (let yy = y + 24, r = 0; yy < H - 30; yy += 30, r++) for (let x = x0 + 14 + (r % 2) * 14; x < x1 - 8; x += 30) global.CubeProps.draw(ctx, 'rock', x, yy, 37, { angle: (x * 7 + yy * 3) % 6 });
                    for (let x = x0 + 26, k = 0; x < x1 - 90; x += 58, k++) global.CubeProps.draw(ctx, k % 2 ? 'tree' : 'pine', x, y - 24, 56);
                }
            }
            // Drawn ink lines
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 8; ctx.lineCap = 'round';
            for (const seg of lines) { ctx.beginPath(); ctx.moveTo(seg.x1, seg.y1); ctx.lineTo(seg.x2, seg.y2); ctx.stroke(); }
            // Rover Cubie
            ctx.save(); ctx.translate(car.x, car.y); ctx.rotate(car.rot);
            drawMiniCubie(ctx, 0, -4, 30, { useSkin: true, body: '#0284c7', stickers: ['#fde047', '#ef4444', '#22c55e', '#ffffff'] });
            if (!(global.CubeProps?.draw(ctx, 'marble', -11, 14, 16, { colors: ['#30343e'] }) && global.CubeProps.draw(ctx, 'marble', 11, 14, 16, { colors: ['#30343e'] }))) {
            ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(-11, 14, 7, 0, Math.PI * 2); ctx.arc(11, 14, 7, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
            // Buttons: GO + CLEAR
            ctx.fillStyle = mode === 'draw' ? '#16a34a' : '#475569'; ctx.beginPath(); ctx.roundRect(W - 220, 14, 96, 36, 10); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.font = '900 14px Outfit, sans-serif'; ctx.fillText('🚗 GO!', W - 172, 37);
            ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.roundRect(W - 114, 14, 98, 36, 10); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.fillText('🗑️ CLEAR', W - 65, 37);
            if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#facc15');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)); lastTs = ts;
            update(dt); if (active) { draw(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startGame(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (pt.y < 56 && pt.x > W - 225 && pt.x < W - 120) { launchCar(); return; }
            if (pt.y < 56 && pt.x > W - 118) { resetStage(); return; }
            if (mode === 'draw' && ink > 0) { drawing = true; lastPt = pt; }
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!drawing || mode !== 'draw' || ink <= 0) return;
            const pt = getCanvasPoint(canvas, e);
            const d = Math.hypot(pt.x - lastPt.x, pt.y - lastPt.y);
            if (d >= 8 && ink >= d) {
                lines.push({ x1: lastPt.x, y1: lastPt.y, x2: pt.x, y2: pt.y });
                ink -= d; lastPt = pt; updateHud();
            }
        });
        window.addEventListener('pointerup', () => { drawing = false; lastPt = null; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.code === 'KeyP') { e.preventDefault(); togglePause(); return; }
            if (e.code === 'Space') { e.preventDefault(); if (!active) startGame(); else launchCar(); }
            if (e.code === 'KeyR' && active) resetStage();
        });
        function renderIdle() { draw('✏️ DRAW-A-BRIDGE', 'Draw bridges across lava with your finger, then hit 🚗 GO!', '#facc15'); }
        registerGame(ID, {
            start: startGame, togglePause,
            stop() { active = false; paused = false; if (raf) { cancelAnimationFrame(raf); raf = null; } },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 12: 👑 MEGA CUBE BOSS RUSH (5-STAGE ADRENALINE BOSS GAUNTLET!)
    // =========================================================================
    (function initBossRushGame() {
        const ID = 'bossrush';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';
        const W = canvas.width, H = canvas.height, BEST_KEY = 'cube_' + ID + '_best';
        const BOSSES = [
            { name: '👁️ CYCLOPS LASER EYE', hp: 500, col: '#ef4444', pat: 'radial' },
            { name: '⚙️ TWIN SAWBOTS', hp: 700, col: '#f97316', pat: 'dash' },
            { name: '🐉 FROST WYVERN', hp: 900, col: '#38bdf8', pat: 'spiral' },
            { name: '🌀 GRAVITY CORE', hp: 1150, col: '#a855f7', pat: 'pull' },
            { name: '👑 OMEGA 9×9 TITAN', hp: 1500, col: '#facc15', pat: 'omega' }
        ];
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), bossIdx = 0, shake = 0;
        let p = { x: 140, y: H / 2, hp: 6, dashT: 0, dashCd: 0, inv: 0, shootT: 0, superCharge: 0 };
        let boss = null, pShots = [], bShots = [], parts = [], pops = [];
        const keys = {};
        let ptr = { down: false, x: 140, y: H / 2 };

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `Boss ${bossIdx + 1}/5`);
            setElText(ID + '-stat3', '❤️'.repeat(Math.max(0, p.hp)));
            setElText(ID + '-best', best);
        }
        function spawnBoss(idx) {
            const cfg = BOSSES[idx % BOSSES.length];
            const mult = 1 + Math.floor(idx / BOSSES.length) * 0.5;
            boss = { name: cfg.name, pat: cfg.pat, col: cfg.col, x: W - 150, y: H / 2, hp: Math.round(cfg.hp * mult), maxHp: Math.round(cfg.hp * mult), t: 0, atkT: 1.0, phase: 0 };
            bShots = [];
            pops.push({ x: W / 2, y: 110, txt: `⚠️ ${boss.name} APPEARS!`, col: boss.col, life: 1.6 });
        }
        function doDashOrSuper() {
            if (!active || paused) return;
            if (p.superCharge >= 100 && boss) {
                p.superCharge = 0; boss.hp -= 180; shake = 0.35; bShots = [];
                safeSfx('explosion');
                pops.push({ x: boss.x, y: boss.y - 40, txt: '⚡ SUPER BEAM -180!', col: '#fde047', life: 1.1 });
                return;
            }
            if (p.dashCd <= 0) { p.dashT = 0.22; p.inv = Math.max(p.inv, 0.34); p.dashCd = 0.8; playTone(560, 0.1, 'triangle', 0.14); }
        }
        function startGame() {
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers(ID);
            active = true; paused = false; score = 0; bossIdx = 0; shake = 0;
            p = { x: 140, y: H / 2, hp: 6, dashT: 0, dashCd: 0, inv: 0, shootT: 0, superCharge: 0 };
            pShots = []; bShots = []; parts = []; pops = []; spawnBoss(0);
            const pBtn = document.getElementById('btn-' + ID + '-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud(); safeSfx('fanfare'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
        }
        function togglePause() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-' + ID + '-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause'); draw('⏸️ BOSS RUSH PAUSED', 'Press P or Resume!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }
        function update(dt) {
            if (shake > 0) shake = Math.max(0, shake - dt);
            if (p.dashT > 0) p.dashT -= dt;
            if (p.dashCd > 0) p.dashCd -= dt;
            if (p.inv > 0) p.inv -= dt;
            let mx = 0, my = 0;
            if (keys.ArrowLeft || keys.KeyA) mx -= 1;
            if (keys.ArrowRight || keys.KeyD) mx += 1;
            if (keys.ArrowUp || keys.KeyW) my -= 1;
            if (keys.ArrowDown || keys.KeyS) my += 1;
            if (ptr.down && !mx && !my) {
                const dx = ptr.x - p.x, dy = ptr.y - p.y, d = Math.hypot(dx, dy);
                if (d > 10) { mx = dx / d; my = dy / d; }
            } else if (mx || my) { const l = Math.hypot(mx, my); mx /= l; my /= l; }
            const spd = p.dashT > 0 ? 520 : 270;
            p.x = Math.max(36, Math.min(W - 36, p.x + mx * spd * dt));
            p.y = Math.max(66, Math.min(H - 36, p.y + my * spd * dt));

            // Auto-shoot plasma bolts toward boss
            p.shootT -= dt;
            if (boss && p.shootT <= 0) {
                p.shootT = 0.16;
                const a = Math.atan2(boss.y - p.y, boss.x - p.x);
                pShots.push({ x: p.x, y: p.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520 });
            }
            if (boss) {
                boss.t += dt;
                boss.y = H / 2 + Math.sin(boss.t * (boss.pat === 'dash' ? 2.4 : 1.5)) * 135;
                boss.x = W - 155 + Math.cos(boss.t * 1.1) * 55;
                boss.atkT -= dt;
                if (boss.atkT <= 0) {
                    const count = boss.pat === 'omega' ? 14 : (boss.pat === 'spiral' ? 10 : 8);
                    boss.atkT = boss.pat === 'omega' ? 0.85 : 1.1;
                    boss.phase += 0.35;
                    for (let k = 0; k < count; k++) {
                        const a = (k / count) * Math.PI * 2 + boss.phase;
                        bShots.push({ x: boss.x, y: boss.y, vx: Math.cos(a) * 215, vy: Math.sin(a) * 215, col: boss.col });
                    }
                }
                if (boss.hp <= 0) {
                    score += 500 + bossIdx * 250;
                    safeCoins(25 + bossIdx * 10, `${boss.name} Defeated!`, ID, false); safeConfetti(36);
                    if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                    bossIdx++; p.hp = Math.min(6, p.hp + 2);
                    spawnBoss(bossIdx); updateHud();
                }
            }
            for (let i = pShots.length - 1; i >= 0; i--) {
                const s = pShots[i]; s.x += s.vx * dt; s.y += s.vy * dt;
                if (s.x < 0 || s.x > W || s.y < 0 || s.y > H) { pShots.splice(i, 1); continue; }
                if (boss && Math.hypot(s.x - boss.x, s.y - boss.y) < 48) {
                    pShots.splice(i, 1); boss.hp -= 20; score += 8; p.superCharge = Math.min(100, p.superCharge + 4);
                }
            }
            for (let i = bShots.length - 1; i >= 0; i--) {
                const b = bShots[i]; b.x += b.vx * dt; b.y += b.vy * dt;
                if (b.x < -10 || b.x > W + 10 || b.y < -10 || b.y > H + 10) { bShots.splice(i, 1); continue; }
                if (Math.hypot(b.x - p.x, b.y - p.y) < 19 && p.inv <= 0) {
                    bShots.splice(i, 1); p.hp--; p.inv = 1.05; shake = 0.28; safeSfx('bonk'); updateHud();
                    if (p.hp <= 0) {
                        active = false; best = saveBestScore(BEST_KEY, score, ID + '-best');
                        safeSfx('gameover'); draw('👑 GAUNTLET OVER!', `Reached Boss ${bossIdx + 1} • Score: ${score} • Tap to Retry!`, '#f87171');
                        return;
                    }
                }
            }
            for (let i = pops.length - 1; i >= 0; i--) { pops[i].y -= 28 * dt; pops[i].life -= dt; if (pops[i].life <= 0) pops.splice(i, 1); }
        }
        function draw(ot, os, oc) {
            ctx.save();
            if (shake > 0) ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
            ctx.fillStyle = '#020617'; ctx.fillRect(0, 0, W, H);
            ctx.strokeStyle = 'rgba(56,189,248,0.12)';
            for (let x = 0; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
            for (let y = 0; y < H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
            if (boss) {
                // Top Boss HP Bar
                ctx.fillStyle = '#1e293b'; ctx.fillRect(110, 14, W - 220, 22);
                ctx.fillStyle = boss.col; ctx.fillRect(110, 14, (W - 220) * Math.max(0, boss.hp / boss.maxHp), 22);
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.strokeRect(110, 14, W - 220, 22);
                ctx.fillStyle = '#fff'; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(boss.name, W / 2, 30);
                drawMiniCubie(ctx, boss.x, boss.y, 82, { body: boss.col, stickers: ['#fde047', '#ef4444', '#ffffff', '#0f172a'], model: 'robot', grow: 1.6, colors: [boss.col, '#ffd23a'] });
            }
            for (const s of pShots) { ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, Math.PI * 2); ctx.fill(); }
            for (const b of bShots) { ctx.fillStyle = b.col; ctx.beginPath(); ctx.arc(b.x, b.y, 7, 0, Math.PI * 2); ctx.fill(); }
            if (!(p.inv > 0 && Math.floor(p.inv * 18) % 2 === 0)) {
                drawMiniCubie(ctx, p.x, p.y, 32, { useSkin: true, body: p.dashT > 0 ? '#fde047' : '#0284c7', stickers: ['#00f0ff', '#fde047', '#22c55e', '#ffffff'] });
            }
            // Super Charge pill
            ctx.fillStyle = '#1e293b'; ctx.fillRect(18, H - 30, 150, 16);
            ctx.fillStyle = p.superCharge >= 100 ? '#fde047' : '#38bdf8'; ctx.fillRect(18, H - 30, 150 * (p.superCharge / 100), 16);
            ctx.fillStyle = '#fff'; ctx.font = '800 11px Outfit, sans-serif'; ctx.textAlign = 'left';
            ctx.fillText(p.superCharge >= 100 ? '⚡ SUPER READY [Space/Tap]!' : '⚡ SUPER CHARGE', 22, H - 18);
            ctx.textAlign = 'center'; ctx.font = '900 16px Outfit, sans-serif';
            for (const pp of pops) { ctx.fillStyle = pp.col; ctx.fillText(pp.txt, pp.x, pp.y); }
            ctx.restore();
            if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#f43f5e');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)); lastTs = ts;
            update(dt); if (active) { draw(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startGame(); return; }
            ptr.down = true; const pt = getCanvasPoint(canvas, e); ptr.x = pt.x; ptr.y = pt.y; doDashOrSuper();
        });
        canvas.addEventListener('pointermove', (e) => { if (!ptr.down) return; const pt = getCanvasPoint(canvas, e); ptr.x = pt.x; ptr.y = pt.y; });
        window.addEventListener('pointerup', () => { ptr.down = false; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            keys[e.code] = true;
            if (e.code === 'KeyP') { e.preventDefault(); togglePause(); return; }
            if (e.code === 'Space') { e.preventDefault(); if (!active) startGame(); else doDashOrSuper(); }
            if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });
        function renderIdle() { draw('👑 MEGA CUBE BOSS RUSH', 'Auto-fire & Dash-Dodge through 5 Mega-Bosses!', '#f43f5e'); }
        registerGame(ID, {
            start: startGame, togglePause,
            stop() { active = false; paused = false; if (raf) { cancelAnimationFrame(raf); raf = null; } },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();
})(typeof window !== 'undefined' ? window : globalThis);
