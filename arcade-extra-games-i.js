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
        drawOverlay, drawMiniCubie, registerGame, playAgain = () => false, againText = () => 'Tap or press START to play again!'
    } = Extra.helpers;

    // 🧊 A real 3D picture (arcade-look3d.js); without 3D a game draws its old one
    const look3D = (id, ctx, state) => Boolean(global.Look3D && global.Look3D.draw(id, ctx, ctx.canvas.width, ctx.canvas.height, state)), skin3D = () => (global.CubeSkin && global.CubeSkin.isCustom() ? global.CubeSkin.getPalette() : null);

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
            // 🧊 the 3D kitchen shows everything but the flying words
            ctx.save();
            if (shakeT > 0) ctx.translate((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9);
            const real3D = look3D(ID, ctx, { live: active, order, stack, falling, served: servedAnim, x: trayX, vx: trayVx, bounce: trayBounce, left: PLAY_L, right: PLAY_R, counter: COUNTER_Y, high: ITEMS, skin: skin3D() });
            if (real3D) { drawParticles(ctx, particles); drawPopups(ctx, popups); }
            ctx.restore();
            if (real3D) { if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent); return; }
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
        if (isPanelActive(ID)) renderIdle();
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
            // 🧊 the 3D bar shows everything but the flying words
            ctx.save();
            if (shakeT > 0) ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
            const wanted = new Set(); for (const s of seats) if (s && s.happyT <= 0) for (const w of s.wants) wanted.add(w);
            const real3D = look3D(ID, ctx, { live: active, clock, seats, dishes: DISHES, belt: BELT, bell: BELL_BTN, bellCd, served, detail: true, flow: Array.from({ length: 28 }, (_, i) => beltPoint((i / 28 + beltOffset) % 1)), plates: plates.map((pl) => { const p = beltPoint(pl.t); return { x: p.x + (pl.shake > 0 ? Math.sin(clock * 65) * 5 : 0), y: p.y, dish: pl.dish, want: wanted.has(pl.dish) }; }), flying: flying.map((f) => ({ x: lerp(f.sx, f.tx, f.t), y: lerp(f.sy, f.ty, f.t), t: f.t, dish: f.dish })) });
            if (real3D) { drawParticles(ctx, particles); drawPopups(ctx, popups); }
            ctx.restore();
            if (real3D) { if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent); return; }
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
        if (isPanelActive(ID)) renderIdle();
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
        let clock = 0, buttons = [], days = [], bright = false; // days: the sales of every day; bright: the 3D picture is on
        const col = (dark, light) => (bright ? light : dark);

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

        function grandma() { // without lemons and without money nobody is stuck: Grandma brings some
            if (lemons > 0 || cash >= 6) return false;
            lemons = 8; spawnPopup(popups, 210, 130, '👵 Grandma brings you 8 lemons!', '#fde047', 17); playChord([523, 659, 784], 0.25, 'triangle', 0.12); updateHud(); return true;
        }

        function startDaySim() {
            if (phase !== 'PREP') return;
            if (lemons <= 0 && !grandma()) {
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
            updateHud(); grandma();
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
                    phase = 'REPORT'; days.push({ rev: dayRev, id: weather.id });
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
            if (bright) {
                ctx.fillStyle = 'rgba(44, 20, 6, 0.55)'; rRect(ctx, x, y + 3, w, h, 10); ctx.fill(); ctx.fillStyle = enabled ? fill : '#c9ad80'; rRect(ctx, x, y, w, h - 1, 10); ctx.fill();
                ctx.fillStyle = 'rgba(255, 255, 255, 0.22)'; rRect(ctx, x + 3, y + 3, w - 6, h * 0.42, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)'; ctx.lineWidth = 1.6; rRect(ctx, x + 0.8, y + 0.8, w - 1.6, h - 2.6, 9); ctx.stroke();
            } else {
            ctx.fillStyle = enabled ? fill : '#1e293b';
            ctx.strokeStyle = enabled ? stroke : '#475569';
            ctx.lineWidth = 2;
            rRect(ctx, x, y, w, h, 10);
            ctx.fill(); ctx.stroke();
            }
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = enabled ? '#ffffff' : col('#64748b', '#7a5f38');
            ctx.font = sub ? '900 13px Outfit, sans-serif' : '900 13.5px Outfit, sans-serif';
            ctx.fillText(label, x + w / 2, sub ? y + h * 0.36 : y + h / 2, w - 10);
            if (sub) {
                ctx.font = '800 11.5px Outfit, sans-serif';
                ctx.fillStyle = enabled ? '#fff3a8' : col('#64748b', '#7a5f38');
                ctx.fillText(sub, x + w / 2, y + h * 0.74, w - 10);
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

        function drawDays(y, h) { // a column for every day, in the colour of its weather
            const list = days.slice(-14), most = Math.max(10, ...list.map((d) => d.rev)), x = 434, w = (W - x - 14) / 14;
            ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = col('#94a3b8', '#ffe9bf'); ctx.font = '800 11.5px Outfit, sans-serif'; ctx.fillText('SALES OF EVERY DAY', x + w * 7, y);
            list.forEach((d, i) => {
                const k = Math.max(3, (h - 26) * d.rev / most); ctx.fillStyle = { heat: '#fb923c', sunny: '#fde047', cloudy: '#dbe4ee', rain: '#60a5fa' }[d.id] || '#fde047'; rRect(ctx, x + i * w + 2, y + h - 14 - k, w - 4, k, 3); ctx.fill();
                ctx.fillStyle = col('#cbd5e1', '#ffffff'); ctx.font = '800 9.5px Outfit, sans-serif'; ctx.fillText(String(days.length - list.length + i + 1), x + (i + 0.5) * w, y + h - 3);
            });
        }

        function drawDashboard() {
            buttons = [];
            const px = 420, pw = W - px;
            if (bright) { // wooden boards
                const g = ctx.createLinearGradient(px, 0, W, H); g.addColorStop(0, '#b87a42'); g.addColorStop(1, '#8c552a'); ctx.fillStyle = g; ctx.fillRect(px, 0, pw, H);
                ctx.fillStyle = 'rgba(60, 28, 8, 0.28)'; for (let y = 60; y < H; y += 60) ctx.fillRect(px, y, pw, 2); ctx.fillStyle = 'rgba(255, 230, 180, 0.10)'; for (let y = 2; y < H; y += 60) ctx.fillRect(px, y, pw, 3);
            } else { ctx.fillStyle = '#0f172a'; ctx.fillRect(px, 0, pw, H); }
            ctx.strokeStyle = col('#334155', '#5a3a18'); ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.stroke();

            // Cash & Stock Header
            ctx.fillStyle = col('#1e293b', '#fff6dd');
            rRect(ctx, px + 12, 12, pw - 24, 72, 12); ctx.fill();
            ctx.textAlign = 'left';
            ctx.fillStyle = col('#4ade80', '#15803d');
            ctx.font = '900 22px Outfit, sans-serif';
            ctx.fillText(`$${cash.toFixed(2)}`, px + 24, 42);
            ctx.fillStyle = col('#94a3b8', '#7a5a34');
            ctx.font = '700 11px Outfit, sans-serif';
            ctx.fillText(`Rep ⭐${Math.round(reputation)}%`, px + 24, 66);

            ctx.textAlign = 'right';
            ctx.fillStyle = col('#fde047', '#b45309');
            ctx.font = '900 14px Outfit, sans-serif';
            ctx.fillText(`🍋 ${lemons}`, W - 24, 38);
            ctx.fillStyle = col('#38bdf8', '#0369a1');
            ctx.fillText(`🧊 ${ice}`, W - 24, 64);

            if (phase === 'PREP') {
                // Weather tip
                ctx.fillStyle = col('#cbd5e1', '#ffffff');
                ctx.font = '700 11px Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(weather.hint, px + pw / 2, 102);

                // Price setter
                ctx.fillStyle = col('#94a3b8', '#ffe9bf');
                ctx.font = '800 11px Outfit, sans-serif';
                ctx.fillText('CUP PRICE', px + pw / 2, 124);
                addBtn('p_minus', px + 16, 134, 58, 36, '− $0.25', null, '#334155', '#64748b', price > 0.5, () => {
                    price = Math.max(0.5, Math.round((price - 0.25) * 100) / 100);
                    playTone(360, 0.06, 'triangle', 0.1);
                });
                ctx.fillStyle = col('#1e293b', '#fff6dd');
                rRect(ctx, px + 82, 134, pw - 164, 36, 10); ctx.fill();
                ctx.fillStyle = col('#fde047', '#b45309');
                ctx.font = '900 18px Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(`$${price.toFixed(2)}`, px + pw / 2, 157);
                addBtn('p_plus', W - 74, 134, 58, 36, '+ $0.25', null, '#334155', '#64748b', price < 5.0, () => {
                    price = Math.min(5.0, Math.round((price + 0.25) * 100) / 100);
                    playTone(520, 0.06, 'triangle', 0.1);
                });

                // Buy Supplies
                ctx.fillStyle = col('#94a3b8', '#ffe9bf');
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
                ctx.fillStyle = col('#94a3b8', '#ffe9bf');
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
                ctx.fillStyle = col('#e2e8f0', '#ffffff');
                ctx.font = '900 16px Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('🏪 STAND OPEN!', px + pw / 2, 130);

                ctx.fillStyle = col('#1e293b', '#fff6dd');
                rRect(ctx, px + 16, 150, pw - 32, 130, 12); ctx.fill();
                ctx.font = '800 14px Outfit, sans-serif';
                ctx.fillStyle = col('#4ade80', '#15803d');
                ctx.fillText(`Cups Sold: ${daySold}`, px + pw / 2, 182);
                ctx.fillStyle = col('#fde047', '#b45309');
                ctx.fillText(`Today's Sales: $${dayRev.toFixed(2)}`, px + pw / 2, 214);
                ctx.fillStyle = col('#fb923c', '#c2410c');
                ctx.fillText(`Walked Away: ${dayMissed}`, px + pw / 2, 246);

                addBtn('speed', px + 16, 304, pw - 32, 46, fastMode ? '⚡ 2× SPEED: ON' : '🐢 1× SPEED (Tap for 2×)', null, fastMode ? '#d97706' : '#334155', '#fde047', true, () => {
                    fastMode = !fastMode;
                    playTone(fastMode ? 760 : 420, 0.08, 'triangle', 0.1);
                });
                if (days.length) drawDays(376, 92);
            } else if (phase === 'REPORT') {
                ctx.fillStyle = col('#fde047', '#ffe24a');
                ctx.font = '900 18px DynaPuff, Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(`📊 DAY ${day} REPORT`, px + pw / 2, 122);

                const profit = dayRev - dayCost;
                ctx.fillStyle = col('#1e293b', '#fff6dd');
                rRect(ctx, px + 16, 142, pw - 32, 178, 12); ctx.fill();
                ctx.font = '800 14px Outfit, sans-serif';
                ctx.fillStyle = col('#e2e8f0', '#5a3a18');
                ctx.fillText(`Cups Sold: ${daySold}`, px + pw / 2, 174);
                ctx.fillStyle = col('#4ade80', '#15803d');
                ctx.fillText(`Revenue: +$${dayRev.toFixed(2)}`, px + pw / 2, 204);
                ctx.fillStyle = col('#f87171', '#c92c2c');
                ctx.fillText(`Supplies: -$${dayCost.toFixed(2)}`, px + pw / 2, 234);
                ctx.fillStyle = profit >= 0 ? col('#fde047', '#b45309') : col('#f87171', '#c92c2c');
                ctx.font = '900 17px Outfit, sans-serif';
                ctx.fillText(`Net Profit: ${profit >= 0 ? '+' : ''}$${profit.toFixed(2)}`, px + pw / 2, 272);
                ctx.fillStyle = col('#94a3b8', '#7a5a34');
                ctx.font = '700 11px Outfit, sans-serif';
                ctx.fillText(`Walked away: ${dayMissed} • Ice left melts`, px + pw / 2, 302);

                addBtn('next_day', px + 16, 354, pw - 32, 52, day >= 14 && !endless ? '🏆 FINISH DAY 14!' : `☀️ START DAY ${day + 1}`, 'Press Space or Click', '#2563eb', '#93c5fd', true, nextMorning);
            } else if (phase === 'VICTORY') {
                ctx.fillStyle = col('#fde047', '#ffe24a');
                ctx.font = '900 20px DynaPuff, Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('🏆 TYCOON VICTORY!', px + pw / 2, 134);
                ctx.fillStyle = col('#4ade80', '#b8ffc9');
                ctx.font = '900 24px Outfit, sans-serif';
                ctx.fillText(`$${cash.toFixed(2)}`, px + pw / 2, 176);
                ctx.fillStyle = col('#cbd5e1', '#ffffff');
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
            const real3D = look3D(ID, ctx, { live: active, weather, owned, price, lemons, walkers, sim: phase === 'SIM', part: clamp(dayTimer / dayDur, 0, 1), drops: raindrops, day, endless, goal: targetCash, skin: skin3D() });
            bright = real3D; if (!real3D) drawStandScene();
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
            walkers = []; particles = []; popups = []; days = [];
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
        if (isPanelActive(ID)) renderIdle();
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
        let cursorIdx = 0, byKeys = false; // byKeys: the arrow keys choose a bed, so it gets a blue frame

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
            const real3D = look3D(ID, ctx, { live: active, crops: CROPS, seed: selectedSeed, charge: sprinklerCharge, spray: sprinklerAnim, button: SPRINKLER_BTN, plots, cell: CELL, mid: [GRID_X + 190, GRID_Y + 190], cursor: byKeys ? cursorIdx : -1, orders, time: timeLeft, drive: truckOffset, right: 456, flying: flyingCrops.map((f) => ({ x: lerp(f.sx, f.tx, f.t), y: lerp(f.sy, f.ty, f.t), t: f.t, icon: f.icon })) });
            if (real3D) { drawParticles(ctx, particles); drawPopups(ctx, popups); if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent); return; }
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

                if (byKeys && p.idx === cursorIdx) { ctx.strokeStyle = '#4fd0ff'; ctx.lineWidth = 5; rRect(ctx, p.x - 4, p.y - 4, CELL + 8, CELL + 8, 16); ctx.stroke(); }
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
            dragging = true; byKeys = false;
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
                if (e.key === 'ArrowRight') { e.preventDefault(); byKeys = true; cursorIdx = (cursorIdx + 1) % 16; }
                if (e.key === 'ArrowLeft') { e.preventDefault(); byKeys = true; cursorIdx = (cursorIdx + 15) % 16; }
                if (e.key === 'ArrowDown') { e.preventDefault(); byKeys = true; cursorIdx = (cursorIdx + 4) % 16; }
                if (e.key === 'ArrowUp') { e.preventDefault(); byKeys = true; cursorIdx = (cursorIdx + 12) % 16; }
            }
        });

        bindPanelButtons(ID, start, togglePause);
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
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

        // The glass box of the machine; the prizes move on the plane y = 0, that is 1:1 with the picture
        const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: 0, x: W / 2, y: 0, z: 50, dist: 620, F: 620, cy: H / 2 - 50 }) : null, Z = (y) => H / 2 - y;
        function machine() {
            const c = S.ctx, l = CAB_L + 8, r = CAB_R - 8, zt = Z(CAB_T + 6), zb = Z(CAB_B), by = -150; S.sky('#2a0f4a', '#120a2c', H); for (let i = 0; i < 26; i++) { const g = c.createRadialGradient((i * 83) % W, (i * 57) % H, 1, (i * 83) % W, (i * 57) % H, 34); if (g && g.addColorStop) { g.addColorStop(0, ['rgba(244,114,182,0.5)', 'rgba(56,189,248,0.5)', 'rgba(253,224,71,0.4)'][i % 3]); g.addColorStop(1, 'rgba(0,0,0,0)'); } c.fillStyle = g; c.fillRect(0, 0, W, H); }
            S.face([[l, by, zb], [r, by, zb], [r, by, zt], [l, by, zt]], '#5b8fe0'); for (let i = 0; i < 12; i++) { const x = l + (i + 0.5) * (r - l) / 12; S.face([[x - 13, by + 1, zb], [x + 13, by + 1, zb], [x + 13, by + 1, zt], [x - 13, by + 1, zt]], 'rgba(255,255,255,0.12)'); } for (let i = 0; i < 14; i++) S.star(l + 50 + (i * 97) % (r - l - 90), by + 4, zb + 120 + (i * 61) % 190, 9 + i % 4 * 2, 0, i % 2 ? '#fde68a' : '#ffffff');
            S.face([[l, by, zb], [l, 24, zb], [l, 24, zt], [l, by, zt]], '#3f6cc0'); S.face([[r, by, zb], [r, 24, zb], [r, 24, zt], [r, by, zt]], '#3f6cc0'); S.face([[l, by, zt], [r, by, zt], [r, 24, zt], [l, 24, zt]], '#cfe3ff'); S.face([[l, by, zb], [r, by, zb], [r, 24, zb], [l, 24, zb]], '#f3b6d6'); S.specks(l, by, r, 24, 1, ['rgba(0,0,0,0)'], 1);
            const q = S.dice(3); for (let i = 0; i < 260; i++) { const x = CHUTE_R + 20 + q() * (r - CHUTE_R - 34), y = by + 12 + q() * 128; S.ball(x, y, zb + 5 + q() * 8 + (-y) * 0.12, 8, ['#f472b6', '#7dd3fc', '#fde047', '#86efac', '#c4b5fd'][i % 5]); }
            for (const z of [Z(RAIL_Y) + 10]) for (const y of [-34, 34]) S.box(W / 2, y * 0.5 - 14, z, (r - l) / 2, 2.4, 2.4, '#dfe7f1');
        }
        function toy(p, depth) {
            const d = p.def, x = p.x, y = depth, z = Z(p.y), k = d.r / 22, f = S.frame(x, y, z, 0, p.rot);
            if (d.crown) { f.put(0, 0, -8 * k, 16 * k, 13 * k, 5 * k, '#eab308', (n, br, q) => { if (n < 4) for (let i = 0; i < 3; i++) S.face(S.patch(q, 0.12 + i * 0.3, 0.25, 0.28 + i * 0.3, 0.75), ['#ef4444', '#38bdf8', '#22c55e'][i]); }); for (const [a, b] of [[-14, 10], [0, 11], [14, 10], [-14, -10], [14, -10], [0, -11]]) f.put(a * k, b * k, 3 * k, 3 * k, 2 * k, 8 * k, '#facc15').put(a * k, b * k, 13 * k, 2.6 * k, 2.6 * k, 2.6 * k, '#fff3b0', null, 0.78); f.draw(); return; }
            if (d.diamond) { const n = 8, ring = (h, r0) => { const l = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + 0.2 + clock * 0.4; l.push(f.at(Math.cos(a) * r0, Math.sin(a) * r0, h)); } return l; }, a = ring(16 * k, 11 * k), b = ring(6 * k, 19 * k), t = f.at(0, 0, -21 * k); for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (b[i][1] + b[j][1] < y * 2 - 6) continue; const c = 0.8 + 0.5 * ((i * 3) % 4) / 3; S.face([b[i], b[j], t], S.lit('#38dff5', c), '#e6fdff', 0.8); S.face([a[i], a[j], b[j], b[i]], S.lit('#7deeff', c), '#e6fdff', 0.8); } S.face(a, '#dcfcff', '#ffffff', 1); return; }
            if (d.mystery) { S.ball(x, y, z, d.r, '#a855f7'); const s = S.spot(x, y, z); if (!s) return; ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(p.rot); const r = d.r * s.s, g = ctx.createLinearGradient(-r, 0, r, r); if (g && g.addColorStop) { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#b8c2d3'); } ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0.08, Math.PI - 0.08); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#3b1a5c'; ctx.fillRect(-r, -2, r * 2, 4); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fde047'; ctx.font = '900 14px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, -r * 0.5); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(-r * 0.4, -r * 0.55, r * 0.22, r * 0.12, -0.6, 0, Math.PI * 2); ctx.fill(); ctx.restore(); return; }
            // a soft cube toy with a face, arms, feet and ears
            const c = d.col, face = (n, br, q) => { if (n === 2) { S.face(S.patch(q, 0.08, 0.1, 0.92, 0.92), S.lit(d.stickers[1], 1)); for (const u of [0.24, 0.62]) { S.face(S.patch(q, u, 0.5, u + 0.15, 0.76), '#1b1f2b'); S.face(S.patch(q, u + 0.02, 0.64, u + 0.08, 0.73), '#ffffff'); } S.face(S.patch(q, 0.36, 0.26, 0.64, 0.34), '#7a2340'); S.many([S.patch(q, 0.12, 0.34, 0.24, 0.46), S.patch(q, 0.76, 0.34, 0.88, 0.46)], '#fb9bb5'); } else S.stickers(d.stickers, 2)(n, br, q); };
            f.put(0, 0, 0, 14 * k, 13 * k, 14 * k, c, face); for (const s of [-1, 1]) { f.put(s * 16 * k, 3 * k, -3 * k, 3.4 * k, 4 * k, 5 * k, S.lit(c, 0.9)).put(s * 7 * k, 7 * k, -16 * k, 4.6 * k, 6 * k, 3 * k, S.lit(c, 0.9)); if (d.id === 'dino') f.put(s * 5 * k, -6 * k, 17 * k, 3 * k, 2 * k, 4 * k, '#facc15', null, 0.78); else f.put(s * 9 * k, 0, 17 * k, 4 * k, 2.4 * k, 5 * k, S.lit(c, 0.95)); } f.draw();
        }
        function draw(overlayTitle, overlaySub, accent) {
            if (!S) { if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent); return; }
            S.begin(); S.still('machine', machine); const zb = Z(CAB_B), rz = Z(RAIL_Y);
            S.add(CHUTE_R, -60, zb, () => { S.face([[CAB_L + 8, 24, zb + 1], [CHUTE_R, 24, zb + 1], [CHUTE_R, -148, zb + 1], [CAB_L + 8, -148, zb + 1]], '#16122e'); S.box(CHUTE_R + 5, -62, zb, 5, 86, 80, 'rgba(150,220,255,0.38)', (f, br, p) => { if (f === 4) S.face(p, '#38bdf8'); }); S.words('PRIZE', (CAB_L + CHUTE_R) / 2, -60, zb + 100, 15, '#fde047'); S.words('⬇ CHUTE', (CAB_L + CHUTE_R) / 2, -60, zb + 78, 15, '#fde047'); }, true);
            prizes.forEach((p, i) => { const y = p === grabbed ? 0 : ((i * 7) % 5 - 2) * 7; S.add(p.x, y, Z(p.y), () => { if (p.y > CAB_B - 60) S.face(S.disc(p.x, y, zb + 0.8, p.r * 0.9, 12), 'rgba(60,10,50,0.28)'); toy(p, y); }); }); for (const c of fallingChute) S.add(c.p.x, -20, Z(c.p.y), () => toy(c.p, -20));
            const tx = clawX + Math.sin(swayA) * cableLen, ty = RAIL_Y + Math.cos(swayA) * cableLen; S.add(clawX, 40, rz, () => {
                S.box(clawX, -14, rz - 6, 26, 22, 9, '#f43f5e', (f, br, p) => { if (f === 2) S.face(S.patch(p, 0.12, 0.25, 0.88, 0.75), '#fde047'); }); ctx.lineCap = 'round'; for (const [w, c] of [[5, '#5b6679'], [2, '#e6edf6']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(clawX, RAIL_Y + 6); ctx.lineTo(tx, ty); ctx.stroke(); }
                const f = S.frame(tx, 0, Z(ty), 0, -swayA), sp = 0.25 + openAmt * 0.72; f.put(0, 0, 1, 9, 9, 5, '#cbd5e1').put(0, 0, -6, 12, 12, 4, '#38bdf8'); for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) { const w = dx ? 3 : 2.4, a = 16 + sp * 18, b = 8 + sp * 12; if (dx) f.put(dx * (a * 0.5 + 4), 0, -14, a * 0.42, 3, 2.4, '#e8eef6', null, dx * 0.55).put(dx * (a + b) / 2, 0, -29, 9.5, 3, 2.4, '#cfd8e4', null, dx * (Math.PI / 2 + 0.42)).put(dx * b, 0, -38, 3, 3, 2, '#f43f5e'); else f.put(0, dy * (a + b) * 0.36, -22, w, 2.4, 15, '#dbe3ed').put(0, dy * b * 0.8, -38, 3, 3, 2, '#f43f5e'); } f.draw(); });
            S.end(); if (state === 'AIM') { ctx.save(); ctx.strokeStyle = 'rgba(255,60,90,0.65)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(clawX, RAIL_Y + 76); ctx.lineTo(clawX, CAB_B - 6); ctx.stroke(); ctx.restore(); }
            // the front: glass shine, a pink frame with lamps and the desk with buttons
            ctx.fillStyle = 'rgba(255,255,255,0.10)'; for (const [a, b] of [[60, 70], [150, 22]]) { ctx.beginPath(); ctx.moveTo(CAB_L + a + 70, CAB_T); ctx.lineTo(CAB_L + a + b + 70, CAB_T); ctx.lineTo(CAB_L + a + b - 30, CAB_B); ctx.lineTo(CAB_L + a - 30, CAB_B); ctx.closePath(); ctx.fill(); }
            const bar = (x, y, w, h, c) => { const g = w > h ? ctx.createLinearGradient(0, y, 0, y + h) : ctx.createLinearGradient(x, 0, x + w, 0); if (g && g.addColorStop) { g.addColorStop(0, S.lit(c, 1.5)); g.addColorStop(0.45, c); g.addColorStop(1, S.lit(c, 0.55)); } ctx.fillStyle = g; ctx.fillRect(x, y, w, h); }; bar(0, CAB_B, W, H - CAB_B, '#7c3aed'); bar(CAB_L - 14, CAB_T - 14, 20, CAB_B - CAB_T + 22, '#ec4899'); bar(CAB_R - 6, CAB_T - 14, 20, CAB_B - CAB_T + 22, '#ec4899'); bar(CAB_L - 14, 2, CAB_R - CAB_L + 28, 28, '#ec4899'); bar(CAB_L - 14, CAB_B - 4, CAB_R - CAB_L + 28, 9, '#fbcfe8');
            for (let x = CAB_L + 6, i = 0; x < CAB_R; x += 26, i++) { ctx.fillStyle = (Math.floor(clock * 6) + i) % 2 ? '#fff7b0' : '#f59e0b'; ctx.beginPath(); ctx.arc(x, 16, 6, 0, Math.PI * 2); ctx.fill(); }
            for (const key of Object.keys(UI_BTNS)) { const b = UI_BTNS[key], c = key === 'drop' ? (state === 'AIM' ? '#e11d48' : '#64748b') : '#0284c7'; ctx.fillStyle = S.lit(c, 0.5); rRect(ctx, b.x, b.y + 5, b.w, b.h, 14); ctx.fill(); ctx.fillStyle = c; rRect(ctx, b.x, b.y, b.w, b.h, 14); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.28)'; rRect(ctx, b.x + 6, b.y + 4, b.w - 12, 14, 7); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.font = '900 14px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1); }
            ctx.fillStyle = '#1b1035'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; rRect(ctx, 32, 418, 128, 46, 12); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fde047'; ctx.font = '900 16px Outfit, sans-serif'; ctx.fillText(`🪙 ${tokens} TOKENS`, 96, 441);
            drawParticles(ctx, particles); drawPopups(ctx, popups); if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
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
        if (isPanelActive(ID)) renderIdle();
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

        // The play field is a flat plane that has the same place in the picture: z = H / 2 - y. The room goes back behind it.
        const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: 0, x: W / 2, y: 0, z: 0, dist: 560, F: 560, cy: H / 2 }) : null, Z = (y) => H / 2 - y; let turn = 0;
        function space() {
            const c = S.ctx, th = THEMES[themeIdx], r = S.dice(themeIdx + 3), glow = (x, y, q, col, a) => { const g = c.createRadialGradient(x, y, 1, x, y, q); if (g && g.addColorStop) { g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); } c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); c.globalAlpha = 1; };
            S.sky(th.bg1, th.bg2, H); for (let i = 0; i < 7; i++) glow(r() * W, 60 + r() * 360, 110 + r() * 120, i % 2 ? th.glow : '#6d5bd0', 0.20); for (let i = 0; i < 190; i++) { c.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.75})`; const q = r() < 0.1 ? 2.4 : 1.2; c.fillRect(r() * W, r() * H, q, q); }
            const ring = (u, v) => { c.strokeStyle = 'rgba(255,240,200,0.6)'; c.lineWidth = 7; c.beginPath(); c.ellipse(540, 205, 138, 26, -0.3, u, v); c.stroke(); }; ring(Math.PI, Math.PI * 2); const g = c.createRadialGradient(505, 170, 8, 540, 205, 92); if (g && g.addColorStop) { g.addColorStop(0, S.lit(th.rail, 1.5)); g.addColorStop(0.5, th.rail); g.addColorStop(1, S.lit(th.rail, 0.2)); } c.fillStyle = g; c.beginPath(); c.arc(540, 205, 84, 0, Math.PI * 2); c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,0.13)'; for (let i = 0; i < 6; i++) c.fillRect(440, 135 + i * 26, 200, 5 + (i * 5) % 9); c.restore(); ring(0, Math.PI);
        }
        function draw(overlayTitle, overlaySub, accent) {
            if (!S) { if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent); return; }
            const th = THEMES[themeIdx], zf = Z(FLOOR_Y), zc = Z(CEIL_Y), go = distM * 22, X0 = -500, X1 = W + 500, back = -230; S.begin(); if (shakeT > 0) ctx.translate((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9); S.still('space' + themeIdx, space);
            // the corridor of a space station: floor, roof, a rear wall with big windows, lamps and pipes
            S.face([[X0, back, zf], [X1, back, zf], [X1, 60, zf], [X0, 60, zf]], '#4a566d'); S.face([[X0, back, zc], [X1, back, zc], [X1, 60, zc], [X0, 60, zc]], '#39445a'); const seam = [], lamp = [], arrows = [], m = (v, n) => ((v % n) + n) % n;
            for (let i = 0; i < 26; i++) { const x = X0 + i * 70 - m(go, 70); seam.push([[x, back, zf + 0.3], [x + 3, back, zf + 0.3], [x + 3, 60, zf + 0.3], [x, 60, zf + 0.3]], [[x, back, zc - 0.3], [x + 3, back, zc - 0.3], [x + 3, 60, zc - 0.3], [x, 60, zc - 0.3]]); if (i % 2 === (Math.floor(go / 70) % 2)) { lamp.push([[x + 14, -130, zc - 0.5], [x + 58, -130, zc - 0.5], [x + 58, -90, zc - 0.5], [x + 14, -90, zc - 0.5]]); arrows.push([[x + 20, -46, zf + 0.4], [x + 42, -30, zf + 0.4], [x + 20, -14, zf + 0.4], [x + 29, -30, zf + 0.4]]); } }
            S.many([[[X0, -160, zf + 0.2], [X1, -160, zf + 0.2], [X1, -152, zf + 0.2], [X0, -152, zf + 0.2]], [[X0, 34, zf + 0.2], [X1, 34, zf + 0.2], [X1, 40, zf + 0.2], [X0, 40, zf + 0.2]]], 'rgba(12,18,34,0.45)'); S.many(seam, 'rgba(12,18,34,0.42)'); S.many(lamp, '#eaf6ff'); S.many(arrows, th.rail);
            for (let i = 0; i < 9; i++) { const x = X0 + i * 210 - m(go, 210); S.box(x, back - 6, zf, 22, 7, (zc - zf) / 2, '#5d6a84', (f, br, p) => { if (f === 2) { S.many([S.patch(p, 0.38, 0.06, 0.62, 0.3), S.patch(p, 0.38, 0.7, 0.62, 0.94)], S.lit(th.rail, 1)); S.many([S.patch(p, 0.2, 0.46, 0.8, 0.5), S.patch(p, 0.2, 0.52, 0.8, 0.56)], 'rgba(10,16,30,0.5)'); } }); } for (const [z, h] of [[zf, 17], [zc - 34, 17]]) S.box(W / 2, back - 4, z, 900, 6, h, '#6b7a96');
            for (const [z, y] of [[zf - 28, FLOOR_Y], [zc, CEIL_Y]]) S.box(W / 2, 30, z, 900, 30, 14, '#2a3347', (f, br, p) => { if (f === 2) S.many([S.patch(p, 0, y === FLOOR_Y ? 0.78 : 0.04, 1, y === FLOOR_Y ? 0.96 : 0.22)], th.rail); }); ctx.fillStyle = '#1b2233'; ctx.fillRect(0, FLOOR_Y + 30, W, H); ctx.fillRect(0, 0, W, CEIL_Y - 30);
            const spike = (x, y, z, h) => { const q = 8.4, t = [x, y, z + h], b = [[x - q, y - q, z], [x + q, y - q, z], [x + q, y + q, z], [x - q, y + q, z]]; for (const [i, j, k] of [[3, 0, 0.75], [1, 2, 0.8], [2, 3, 1.1]]) S.face([b[i], b[j], t], S.lit('#ff4d6d', k), '#ffd0d8', 0.8); };
            for (const s of spikes) { if (s.x > W + 60 || s.x + s.w < -60) continue; const n = Math.max(2, Math.floor(s.w / 18)), st = s.w / n, f = s.onFloor, z = f ? zf : zc; S.add(s.x + s.w / 2, -8, z, () => { S.box(s.x + s.w / 2, -8, f ? z : z - 3, s.w / 2 + 3, 26, 1.5, '#6b1428'); for (const y of [-24, 2]) for (let k = 0; k < n; k++) spike(s.x + (k + 0.5) * st, y, f ? z + 3 : z - 3, f ? 20 : -20); }); }
            for (const p of plats) S.add(p.x + p.w / 2, -30, Z(p.y), () => { const y = Z(p.y + p.h); S.box(p.x + p.w / 2, -28, y, p.w / 2, 40, p.h / 2, '#55627c', (f, br, q) => { if (f === 2) S.many([S.patch(q, 0, 0.7, 1, 0.95)], th.rail); if (f > 3) S.many([S.patch(q, 0.03, 0.1, 0.97, 0.16), S.patch(q, 0.03, 0.84, 0.97, 0.9)], S.lit(th.rail, br)); }); for (const s of [0.2, 0.8]) S.ball(p.x + p.w * s, -20, y - 6, 7, th.glow, 0.6); });
            for (const l of lasers) S.add(l.x, 4, 0, () => { const w = 0.7 + 0.3 * Math.sin(clock * 22 + l.phase); for (const [k, c] of [[17, `rgba(255,40,80,${0.18 * w})`], [10, `rgba(255,60,100,${0.45 * w})`], [4, '#fff0f3']]) { ctx.strokeStyle = c; ctx.lineWidth = k; ctx.beginPath(); ctx.moveTo(l.x, l.y1); ctx.lineTo(l.x, l.y2); ctx.stroke(); } for (const y of [l.y1, l.y2]) { S.box(l.x, 0, Z(y) - 7, 11, 11, 7, '#94a3b8', (f, br, p) => { if (f < 4) S.face(S.patch(p, 0.25, 0.3, 0.75, 0.7), '#ff4d6d'); }); } });
            for (const p of pickups) { const z = Z(p.y + Math.sin(clock * 6 + p.x * 0.05) * 4); S.add(p.x, 0, z, () => { if (p.type === 'star') S.star(p.x, 0, z, 14, clock * 3, '#fde047'); else { S.ball(p.x, 0, z, 10, '#38bdf8'); ctx.strokeStyle = '#d6f3ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, H / 2 - z, 15, 0, Math.PI * 2); ctx.stroke(); } }); }
            for (let i = 1; i < trail.length; i++) { const a = i / trail.length; ctx.strokeStyle = th.rail; ctx.globalAlpha = a * 0.55; ctx.lineWidth = a * 13; ctx.beginPath(); ctx.moveTo(trail[i - 1].x, trail[i - 1].y); ctx.lineTo(trail[i].x, trail[i].y); ctx.stroke(); } ctx.globalAlpha = 1;
            turn += ((gDir < 0 ? Math.PI : 0) - turn) * 0.3; if (invulnT <= 0 || Math.floor(clock * 20) % 2 === 0) { S.person({ x: PLAYER_X, y: 0, z: Z(py) - 17, me: true, size: 0.70, shirt: '#eef3fa', pants: '#cbd6e6', shoes: th.rail, face: 0.25, flip: turn, pivot: 17, run: active && grounded ? 5 : 0.4, pose: grounded ? '' : 'balance', noShadow: true }, canvas); S.add(PLAYER_X - 12, -4, Z(py), () => { S.box(PLAYER_X - 10, 0, Z(py) - 8, 4, 6, 8, '#64748b'); for (let i = 0; i < 4; i++) S.ball(PLAYER_X - 18 - i * 6 - Math.random() * 3, 0, Z(py) - 4 * gDir, 6 - i * 1.2, i < 2 ? '#fff3b0' : '#fb923c'); }); } if (grounded) S.add(PLAYER_X, -40, -999, () => { const z = gDir > 0 ? Z(py) - 17 : Z(py) + 17; S.face(S.disc(PLAYER_X, 0, z, 16, 14), 'rgba(6,10,22,0.45)'); }, true);
            S.end(); if (shield) { ctx.strokeStyle = 'rgba(125,211,252,0.9)'; ctx.fillStyle = 'rgba(56,189,248,0.18)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(PLAYER_X, py, 27, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
            ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(8,14,30,0.86)'; ctx.fillRect(0, 0, W, 32); ctx.fillStyle = '#eef4ff'; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(`SECTOR: ${th.name.toUpperCase()}`, 18, 17); ctx.textAlign = 'right'; ctx.fillStyle = airFlip ? '#4ade80' : '#a9b6c9'; ctx.fillText(airFlip ? '⚡ AIR-FLIP READY' : 'LAND TO RECHARGE', W - 18, 17);
            drawParticles(ctx, particles); drawPopups(ctx, popups); if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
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
        if (isPanelActive(ID)) renderIdle();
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
                        draw(iWon ? '👑 YOU WON THE GRID!' : `⚡ ${win.name} WINS!`, againText(ID), iWon ? '#fde047' : '#22d3ee');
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

        const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: 0.96, fit: [0, 0, W, H, 6, 38] }) : null;
        // A night arena: a dark glass floor with light lines, a wall of light and a city around it
        function arena() {
            S.sky('#0a0a2a', '#43256e', 60); S.face(S.flat(-1400, -1200, W + 1400, H + 500, -14), '#0b0f2a'); const r = S.dice(7); for (let i = 0; i < 46; i++) { const e = i % 3, x = e === 0 ? -200 + (i * 53) % (W + 400) : e === 1 ? -70 - r() * 260 : W + 70 + r() * 260, y = e === 0 ? -90 - r() * 260 : r() * (H + 60) - 30, h = 24 + r() * 60; S.box(x, y, -14, 20 + r() * 14, 20, h, '#202a5c', (f, br, p) => { if (f > 3) return; const l = []; for (let a = 0; a < 3; a++) for (let b = 0; b < 5; b++) if (r() < 0.5) l.push(S.patch(p, 0.12 + a * 0.28, 0.08 + b * 0.18, 0.3 + a * 0.28, 0.18 + b * 0.18)); S.many(l, ['#22d3ee', '#f472b6', '#fde047'][i % 3]); }); }
            S.box(W / 2, H / 2, -14, W / 2 + 12, H / 2 + 12, 6.8, '#34407a'); S.face(S.flat(0, 0, W, H, 0), '#0d1636'); const a = [], b = []; for (let x = 0; x <= W; x += 24) (x % 120 ? a : b).push(S.flat(x - 0.6, 0, x + 0.6, H, 0.3)); for (let y = 0; y <= H; y += 24) (y % 120 ? a : b).push(S.flat(0, y - 0.6, W, y + 0.6, 0.3)); S.many(a, 'rgba(80,150,255,0.22)'); S.many(b, 'rgba(110,210,255,0.50)');
        }
        function draw(overlayTitle, overlaySub, accent) {
            if (!S) { if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent); return; }
            S.begin(); if (shakeT > 0) ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8); S.still('arena', arena); const q = shrink * CELL, wc = shrink > 0 ? '#fb4d6d' : '#22d3ee', mid = (v) => v * CELL + CELL / 2;
            if (shrink > 0) S.many([S.flat(0, 0, W, q, 0.5), S.flat(0, H - q, W, H, 0.5), S.flat(0, q, q, H - q, 0.5), S.flat(W - q, q, W, H - q, 0.5)], 'rgba(244,40,80,0.35)');
            const rail = (x, y, hx, hy) => S.add(x, y, 4, () => S.box(x, y, 0, hx, hy, 6, wc, (f, br, p) => { if (f === 4) S.face(p, S.lit(wc, 1.45)); })); for (let i = 0; i < 6; i++) { const w = (W - 2 * q) / 12, h = (H - 2 * q) / 12; for (const y of [q - 3, H - q + 3]) rail(q + w * (2 * i + 1), y, w, 3); for (const x of [q - 3, W - q + 3]) rail(x, q + h * (2 * i + 1), 3, h); }
            for (const p of pads) { const x = mid(p.x), y = mid(p.y), k = Math.sin(clock * 8 + p.pulse); S.add(x, y, 2, () => { S.band(x, y, 0.6, 14 + k * 2, 18 + k * 2, 'rgba(74,222,128,0.7)', 1, 24); S.pipe(x, y, 0, 11, 10, 4, '#16a34a', 16); S.face([[x - 2, y + 7, 14 + k], [x + 5, y, 22 + k], [x + 1, y, 22 + k], [x + 4, y - 4, 32 + k], [x - 5, y + 1, 21 + k], [x - 1, y + 1, 21 + k]], '#fde047', '#a16207', 1); }); }
            // the light walls: straight parts of the way as long glass boxes
            const walls = (trail, col, h, alpha) => { let a = 0; for (let i = 1; i <= trail.length; i++) { const A = trail[a], P = trail[i - 1], N = trail[i], straight = N && (N.x === A.x || N.y === A.y) && Math.abs(N.x - P.x) + Math.abs(N.y - P.y) === 1 && i - a < 9; if (straight) continue; const x0 = Math.min(mid(A.x), mid(P.x)), x1 = Math.max(mid(A.x), mid(P.x)), y0 = Math.min(mid(A.y), mid(P.y)), y1 = Math.max(mid(A.y), mid(P.y)), x = (x0 + x1) / 2, y = (y0 + y1) / 2; S.add(x, y, 4, () => { ctx.globalAlpha = alpha; S.box(x, y, 0, (x1 - x0) / 2 + 2.2, (y1 - y0) / 2 + 2.2, h, col, (f, br, p) => { if (f === 4) S.face(p, '#ffffff'); else S.many([S.patch(p, 0, 0, 1, 0.12)], S.lit(col, 1.5)); }); ctx.globalAlpha = 1; }); a = N && Math.abs(N.x - P.x) + Math.abs(N.y - P.y) === 1 ? i - 1 : i; } };
            for (const v of vaporizing) if (v.trail.length) walls(v.trail, '#ffffff', 6, clamp(v.t / 0.42, 0, 1));
            for (const c of cycles) {
                if (!c.alive || !c.trail.length) continue; const n = c.trail.length; if (n > 2) walls(c.trail.slice(0, n - 1), c.col, 6, 0.86); const x = mid(c.x), y = mid(c.y), a = c.dir * Math.PI / 2; S.add(x, y + 3, 9, () => {
                    S.shadow(x, y, 0.4, 15, 0.5); const f = S.frame(x, y, 0, a), K = 1.45, put = (...v) => { for (let i = 0; i < 6; i++) v[i] *= K; f.put(...v); return { put }; }; for (const u of [-9, 9]) f.wheel(u * K, 0, 5.6 * K, 5.8 * K, 2.6 * K, c.glow, clock * 20); put(0, 0, 9, 10, 3.2, 3, c.col).put(8, 0, 11, 6, 2.6, 2.4, '#1e293b').put(-9, 0, 12, 5, 2.6, 2, S.lit(c.col, 1.3)).put(1, 0, 15, 3.4, 3, 4.6, '#111827').put(4, 0, 22, 4.6, 4.6, 4.6, '#14161d', S.stickers(c.isPlayer || c.humanSlot === onlineSlot && onlineRole !== 'none' ? S.skin() : [c.col, c.glow, '#ffffff'], 1, 2)); f.draw(); if (c.boosting) for (let i = 0; i < 5; i++) S.ball(...f.at(-25 - i * 7, 0, 10), 8 - i, i < 2 ? '#ffffff' : '#fde047'); });
                if (onlineRole !== 'none' && c.humanSlot >= 0) { const isMe = c.humanSlot === onlineSlot; S.add(x, 9999, 0, () => S.words(isMe ? 'YOU' : '👥 ' + c.name, x, y, 46, 12, isMe ? '#7dd3fc' : '#fdba74')); }
            }
            S.end(); for (const p of particles) { const v = S.spot(p.x, p.y, 8); if (!v) continue; const a = clamp(p.life / (p.maxLife || 0.5), 0, 1); ctx.globalAlpha = a; ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(v.x, v.y, Math.max(1, p.r * (0.4 + 0.6 * a)), 0, Math.PI * 2); ctx.fill(); } ctx.globalAlpha = 1; for (const p of popups) S.words(p.text, p.x, p.y, 34, p.size, p.color);
            const player = getMyCycle(); ctx.textBaseline = 'alphabetic'; if (player) { ctx.fillStyle = 'rgba(8,14,34,0.88)'; rRect(ctx, 14, 8, 168, 28, 10); ctx.fill(); ctx.fillStyle = '#26304d'; rRect(ctx, 74, 16, 96, 12, 6); ctx.fill(); ctx.fillStyle = player.boosting ? '#fde047' : '#22d3ee'; rRect(ctx, 74, 16, 96 * (player.boost / 100), 12, 6); ctx.fill(); ctx.fillStyle = '#eef4ff'; ctx.font = '900 11px Outfit, sans-serif'; ctx.textAlign = 'left'; ctx.fillText('⚡ BOOST', 22, 26); }
            if (roundBannerT > 0) { ctx.save(); ctx.globalAlpha = clamp(roundBannerT, 0, 1); ctx.fillStyle = 'rgba(8,14,34,0.88)'; rRect(ctx, W / 2 - 175, 54, 350, 42, 12); ctx.fill(); ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#fde047'; ctx.font = '900 18px DynaPuff, Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(bannerText, W / 2, 80); ctx.restore(); }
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
            if (playAgain(ID)) return;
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
            if (!active) { start(); return; }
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
                if (!active) start();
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
                onPeerLeft(s) { if (onlineRole !== 'host') return; const c = cycles.find((q) => q.humanSlot === s); if (c) { c.humanSlot = -1; c.boosting = false; } delete guestInputs[s]; }, // a robot takes the cycle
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
                        draw(iWon ? '👑 YOU WON THE GRID!' : `⚡ ${st.wn || 'HOST'} WINS!`, againText(ID), iWon ? '#fde047' : '#22d3ee');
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
        if (isPanelActive(ID)) renderIdle();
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
            // 🧊 the 3D stage shows everything but the flying words
            ctx.save();
            if (shakeT > 0) ctx.translate((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9);
            const real3D = look3D(ID, ctx, { live: active, x: BOARD_X, lane: LANE_W, hit: HIT_Y, th: TILE_H, tiles, flash: laneFlash, eq: eqBars, cols: LANE_COLS, keys: LANE_KEYS, mult: getMultiplier(), combo, song: SONGS[songIdx].name, bpm, shield: Boolean(feverShield) });
            if (real3D) { drawParticles(ctx, particles); drawPopups(ctx, popups); }
            ctx.restore();
            if (real3D) { if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent); return; }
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
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 9: ✂️ CUT THE CANDY ROPE (rope)
    // 1100 stages, all different: 1-1000 classic, 1001-1100 super hard. The candy hangs still (no swings) and no stage is a free fall.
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

        // Every rope has the same fields: T/dx/dy = rail, reel/min = pulls itself in, fuse = burns through, lock = chain, up = the candy hangs above it (bubble on a leash)
        const newRope = (r, id, born) => ({
            ax: r.ax, ay: r.ay, x0: r.ax, y0: r.ay, len: r.len, dx: r.dx || 0, dy: r.dy || 0, T: r.T || 0, ph: r.ph || 0, mx: 0, my: 0,
            reel: r.reel || 0, min: r.min || 0, fuse: r.fuse || 0, lock: !!r.lock, up: !!r.up, late: r.late ? born : 0, snug: !born, id, born, cut: false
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
            if (st.inBubble) { w.bubble = w.bubbles[0]; w.bubble.holding = true; }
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
            if (!b || (!why && w.ropes.some((r) => !r.cut))) return false; // a bubble on a leash is cut loose first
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
            let x = w.x, y = w.y, vx = w.vx, vy = w.vy, held = null;
            // Rails move anchors, reels pull ropes in, fuses burn ropes through
            for (const r of w.ropes) {
                if (r.cut) continue;
                if (r.fuse && n >= r.born + r.fuse * 60) { r.cut = true; w.ev.push(['burnt', r]); continue; }
                held = r;
                if (r.T) { const q = r.late ? sin(TAU * (n - r.late) * STEP / r.T) : wave(r, n); r.ax = r.x0 + r.dx * q; r.ay = r.y0 + r.dy * q; }
                if (r.reel && r.len > r.min) r.len = Math.max(r.min, r.len - r.reel * STEP);
            }
            // A rope never swings: the candy hangs straight down and still, and it only moves together with its rope
            if (held) {
                const tx = held.ax, ty = held.ay + (held.up ? -held.len : held.len), dx = tx - x, dy = ty - y, d = hyp(dx, dy);
                if (held.snug || d < 3) { held.snug = true; x = tx; y = ty; vx = clamp((x - w.x) / STEP, -260, 260); vy = clamp((y - w.y) / STEP, -260, 260); } else { const q = Math.min(1, 0.2 + 2 / d); x += dx * q; y += dy * q; vx = vy = 0; }
            }
            const fans = w.fans, solids = w.solids, air = w.air, g = GRAV * w.down;
            for (let s = held ? SUB : 0; s < SUB; s++) {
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
            // Magnetic claws catch the candy and hold it still
            for (const h of w.hooks) {
                if (h.used || held) continue;
                if (hyp(x - h.x, y - h.y - h.len) > h.r) continue;
                popBubble(w, 'burst'); vx = vy = 0;
                h.used = true;
                const r = newRope(h, w.ropes.length + 1, n);
                w.ropes.push(r); held = r;
                w.ev.push(['hook', h]);
            }
            for (const b of w.bubbles) {
                if (b.active && !w.bubble && !held && hyp(x - b.x, y - b.y) < 34) {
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
                if (held) break;
                const d = hyp(x - b.x, y - b.y);
                if (d >= CANDY_R + b.r) continue;
                const nx = (x - b.x) / (d || 1), ny = (y - b.y) / (d || 1);
                x = b.x + nx * (CANDY_R + b.r + 2); y = b.y + ny * (CANDY_R + b.r + 2);
                vx = b.kickX; vy = b.kickY;
                w.ev.push(['bump', b]);
            }
            // A spring throws the candy the way it points; its cup shape pulls the flight towards the middle
            for (const s of w.springs) {
                if (held) break;
                const nx = cos(s.a), ny = sin(s.a), dx = x - s.x, dy = y - s.y, up = dx * nx + dy * ny, side = dx * -ny + dy * nx;
                if (up <= 0 || up > CANDY_R + 7 || abs(side) > 36 || vx * nx + vy * ny > 0) continue;
                const fx = nx * 150 + ny * side, fy = ny * 150 - nx * side, f = s.v / hyp(fx, fy);
                vx = fx * f; vy = fy * f;
                w.ev.push(['spring', s]);
            }
            for (const p of w.portals) {
                if (held) break;
                if (hyp(x - p.x, y - p.y) >= 30) continue;
                dropRopes(w);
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
                if (d >= 32 || w.bubble || held) continue;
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
        // at any moment of the solution everything can be cut at once and the candy drops into Cubie
        // on a path steeper than 4:1 without touching a trick.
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
            for (let j = 0; j <= st._solve.length; j++) if (!playPart(st, j, 300, (w, k) => k === j && w.n % 3 === 0 && dropsIntoCubie(w))) return true;
            return false;
        }
        const STAGE_COUNT = 1100, SUPER = 1000;
        // ---- All stages are built only when a child opens them, from the stage number and one salt number. ----
        // The candy really flies through the stage while it is built; every trick is put into its way.
        // Each stage has its own recipe: no two stages have the same tricks in the same order.
        // The salts were picked offline: every stage can be won with 3 stars, is no free fall and is not won by cutting everything at once.
        function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) | t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
        // How the candy waits: H still, R on a rail, L on a lift, F on a fuse, T bubble on a leash, G in the cannon
        // Tricks: s spring, b bumper, p portal, t tube, g cannon, w wind, u upwind, o bubble, c claw, m claw on a rail, x claw that winds up, f claw with a fuse, r board, z upside down
        const STARTS = 'RLHFTG', TRICKS = 'spwtgrocxumzfb';
        const FIRST = ['Adventure', 'Banana', 'Caramel', 'Diamond', 'Electric', 'Flying', 'Golden', 'Honey', 'Icy', 'Jelly', 'Kooky', 'Lucky', 'Magic', 'Neon', 'Orange', 'Peppermint', 'Quick', 'Rainbow', 'Sugar', 'Tricky', 'Ultra', 'Vanilla', 'Wild', 'Extra', 'Yummy', 'Zigzag', 'Bubbly', 'Crazy', 'Double', 'Epic', 'Fancy', 'Giant', 'Happy', 'Jumbo', 'Mighty', 'Royal', 'Super'];
        const LAST = ['Factory', 'Rocket', 'Parade', 'Kitchen', 'Castle', 'Machine', 'Express', 'Puzzle', 'Garden', 'Circus', 'Mountain', 'Island', 'Tower', 'Tunnel', 'Party', 'Jungle', 'River', 'Station', 'Palace', 'Bridge', 'Harbour', 'Comet', 'Volcano', 'Workshop', 'Playground', 'Maze', 'Bakery', 'Planet', 'Carnival', 'Treehouse', 'Lab'];
        // tier 0 = the first stages, 1-10 = up to stage 1000, 11 = super hard
        const tierOf = (n) => (n > SUPER ? 11 : n < 13 ? 0 : 1 + Math.min(9, floor((n - 13) / 99)));
        function buildStage(n, salt) {
            const tier = tierOf(n), rng = mulberry32(salt * 7919 + tier * 104729 + 17), r = (a, b) => a + (b - a) * rng(), i = (a, b) => Math.round(r(a, b)), pick = (s) => s[floor(rng() * s.length)], sign = () => (rng() < 0.5 ? 1 : -1), flip = (p) => rng() < p;
            const count = tier === 0 ? 1 : tier === 11 ? i(3, 5) : i(tier < 4 ? 1 : 2, tier < 3 ? 2 : tier < 7 ? 3 : 4), hard = tier / 11, slow = 1.35 - hard * 0.45;
            let recipe = tier === 0 ? pick('RL') : pick(STARTS);
            for (let k = 0; k < count; k++) { let c = pick(TRICKS); while (c === recipe[recipe.length - 1] || (c === 'b' && flip(0.6))) c = pick(TRICKS); recipe += c; }
            const st = { name: `${n}. ${FIRST[n % FIRST.length]} ${LAST[n % LAST.length]}`, air: 0.9997, ropes: [], stars: [], hooks: [], bumpers: [], bubbles: [], fans: [], spikes: [], springs: [], portals: [], guns: [], balls: [], lasers: [], keys: [], orbs: [], planks: [], cubie: { x: -500, y: 422 } };
            // --- How the candy waits
            const x0 = i(120, 600), kind = recipe[0], y0 = i(130, 215), c0 = { x: x0, y: y0 };
            if (kind === 'R') { const dx = i(70, 150) * sign(); c0.x = clamp(x0, 60 + abs(dx), W - 60 - abs(dx)); const ph = r(0, 1); st.ropes.push({ ax: c0.x, ay: 82, len: y0 - 82, dx, T: +(r(3.6, 5) * slow).toFixed(2), ph: +ph.toFixed(3) }); c0.x += dx * sin(TAU * ph); }
            else if (kind === 'L') { const dy = i(34, 60), ph = r(0, 1); c0.y = i(165, 240); st.ropes.push({ ax: c0.x, ay: 136, len: c0.y - 136, dy, T: +(r(3.2, 4.6) * slow).toFixed(2), ph: +ph.toFixed(3) }); c0.y += dy * sin(TAU * ph); }
            else if (kind === 'T') { c0.y = i(300, 385); st.ropes.push({ ax: c0.x, ay: 436, len: 436 - c0.y, up: 1 }); st.bubbles.push({ x: c0.x, y: c0.y }); st.inBubble = 1; }
            else if (kind === 'G') { c0.y = i(240, 400); st.inGun = 1; }
            else st.ropes.push({ ax: c0.x, ay: i(76, 100), len: 0, fuse: kind === 'F' ? i(3, 5) : 0 }), st.ropes[0].len = c0.y - st.ropes[0].ay;
            st.candy = { x: Math.round(c0.x * 10) / 10, y: Math.round(c0.y * 10) / 10 };
            const newGun = (x, y) => { const a = -PI / 2 + (x < 210 ? 1 : x > W - 210 ? -1 : sign()) * r(0.15, 0.75); return { x, y, a: +a.toFixed(3), s: +r(0.45, 0.8).toFixed(2), T: +(r(2.6, 3.6) * slow).toFixed(2), v: i(430, 590) }; };
            if (kind === 'G') st.guns.push(newGun(c0.x, c0.y));
            const w = makeWorld(st), path = [], plan = [], spots = [];
            const go = (k) => { while (k-- > 0 && !w.end && path.length < 1100) { stepWorld(w); path.push([w.x, w.y]); } };
            const press = (key) => { plan.push({ n: w.n, key }); act(w, key); }, waitGun = () => { go(i(24, floor(w.gun.T * 60) + 10)); press(' '); };
            const bad = () => { st.broken = true; st._solve = plan; return st; };
            // No trick stands on another one or on the way that the candy has flown already
            const free = (x, y, far) => x > 34 && x < W - 34 && y > 86 && y < 440 && spots.every((q) => hyp(q[0] - x, q[1] - y) > far + q[2]);
            const clear = (x, y, far) => { for (let k = 0; k < path.length - 14; k += 3) if (hyp(path[k][0] - x, path[k][1] - y) < far) return false; return true; };
            const take = (x, y, far) => spots.push([x, y, far]);
            if (kind === 'G') { take(c0.x, c0.y, 34); waitGun(); }
            else if (kind === 'F') { take(c0.x, st.ropes[0].ay, 14); go(st.ropes[0].fuse * 60 + 1); }
            else { take(c0.x, st.ropes[0].ay, 14); go(kind === 'T' || kind === 'H' ? i(40, 70) : i(50, 200)); press('1'); if (kind === 'T') { take(c0.x, 436, 16); const f = { x: 0, y: i(150, 300), dir: c0.x > W / 2 ? -1 : 1, range: i(300, 440) }; f.x = Math.round(clamp(c0.x - f.dir * i(70, 130), 34, W - 34)); if (!free(f.x, f.y, 44)) return bad(); take(f.x, f.y, 40); st.fans.push(f); w.fans.push({ ...f }); go(i(80, 170)); if (!w.bubble) return bad(); press(' '); } }
            // --- One trick after the other, each one where the candy comes
            for (const c of recipe.slice(1)) {
                go(8);
                const D = w.down, most = i(6, 40); let k = 0;
                for (; k < 90 && !w.end; k++) { const falls = w.vy * D > 40; if (k > most && falls && free(w.x, w.y, 40)) break; if ((D > 0 ? w.y > 335 : w.y < 165) && falls) break; go(1); }
                const v = hyp(w.vx, w.vy) || 1, ux = w.vx / v, uy = w.vy / v, way = w.x < 220 ? 1 : w.x > W - 220 ? -1 : flip(0.75) ? Math.sign(w.vx) || 1 : -Math.sign(w.vx) || 1, X = Math.round(w.x + ux * 22), Y = Math.round(w.y + uy * 22);
                if (w.end || !free(X, Y, 30)) return bad();
                if (c === 's') {
                    const a = +(-PI / 2 * D + way * D * r(0.12, 0.62)).toFixed(3), s = { x: Math.round(w.x - cos(a) * 22), y: Math.round(w.y - sin(a) * 22), a, v: i(430, 610) };
                    if (w.vx * cos(a) + w.vy * sin(a) > -30 || !clear(s.x, s.y, 48)) return bad();
                    take(s.x, s.y, 34); st.springs.push(s); w.springs.push({ ...s }); const tx = -sin(a) * 26, ty = cos(a) * 26, bx = s.x - cos(a) * 7, by = s.y - sin(a) * 7; w.solids.push(solid(bx - tx, by - ty, bx + tx, by + ty, true));
                } else if (c === 'b') {
                    const R = i(26, 34), b = { x: Math.round(w.x + ux * (CANDY_R + R)), y: Math.round(w.y + uy * (CANDY_R + R)), r: R, kickX: way * i(150, 320), kickY: -D * i(230, 380) };
                    if (!free(b.x, b.y, R) || !clear(b.x, b.y, R + 22)) return bad();
                    take(b.x, b.y, R + 4); st.bumpers.push(b); w.bumpers.push({ ...b });
                } else if (c === 'p' || c === 't') {
                    let p = null;
                    for (let q = 0; q < 30 && !p; q++) { const bx = i(60, W - 60), by = i(110, 390); if (hyp(bx - w.x, by - w.y) > 190 && free(bx, by, 42) && clear(bx, by, 52)) p = { x: X, y: Y, bx, by }; }
                    if (!p || !clear(X, Y, 50)) return bad();
                    const side = p.bx < 220 ? 1 : p.bx > W - 220 ? -1 : sign(); p.a = +(-PI / 2 * D + side * D * r(0.2, 1.5)).toFixed(3); p.v = i(230, 460);
                    if (c === 't') { p.e = +atan2(uy, ux).toFixed(3); p.go = i(34, 60); for (let q = 0; q <= 10; q++) { const o = tubePoint(p, q / 10); if (o.x < 26 || o.x > W - 26 || o.y < 84 || o.y > 446) return bad(); } }
                    take(X, Y, 32); take(p.bx, p.by, 34); st.portals.push(p); w.portals.push({ ...p });
                } else if (c === 'g') {
                    if (D < 0 || !clear(X, Y, 62)) return bad();
                    const g = newGun(X, Y); take(X, Y, 38); st.guns.push(g); w.guns.push({ ...g }); go(4); if (!w.gun) return bad(); waitGun();
                } else if (c === 'w') {
                    const f = { x: Math.round(clamp(w.x - way * i(80, 170), 34, W - 34)), y: Math.round(clamp(w.y + D * i(20, 80), 120, 400)), dir: way, range: i(280, 440) }; if (tier > 5 && flip(0.4)) { f.T = +r(2.4, 3.4).toFixed(2); f.on = 0.6; f.ph = +r(0, 1).toFixed(3); }
                    if (!free(f.x, f.y, 40) || !clear(f.x, f.y, 60)) return bad();
                    take(f.x, f.y, 42); st.fans.push(f); w.fans.push({ ...f }); const vx = w.vx; go(i(18, 40)); if (abs(w.vx - vx) < 50) return bad();
                } else if (c === 'u') {
                    if (D < 0) return bad(); const f = { x: Math.round(clamp(w.x + w.vx * 0.3, 60, W - 60)), y: i(410, 440), dir: 0, range: i(170, 270), up: 1 }; if (!free(f.x, f.y, 40)) return bad();
                    take(f.x, f.y, 42); st.fans.push(f); w.fans.push({ ...f }); for (let q = 0; q < 160 && w.vy > -60 && !w.end; q++) go(1); if (w.vy > -60) return bad(); go(10);
                } else if (c === 'o') {
                    if (D < 0 || !clear(X, Y, 48)) return bad(); const b = { x: X, y: Y }, f = { x: Math.round(clamp(w.x - way * i(70, 120), 34, W - 34)), y: Math.round(clamp(w.y - i(40, 190), 124, 330)), dir: way, range: i(280, 440) };
                    if (!free(f.x, f.y, 44)) return bad();
                    take(f.x, f.y, 42); st.bubbles.push(b); w.bubbles.push({ ...b, active: true, holding: false, left: 0 }); st.fans.push(f); w.fans.push({ ...f }); go(i(60, 180)); if (!w.bubble || w.y < 90) return bad(); press(' ');
                } else if (c === 'c' || c === 'm' || c === 'x' || c === 'f') {
                    if (D < 0 || Y < 175) return bad(); const len = c === 'x' ? i(Math.min(110, Y - 80), Y - 78) : i(70, Math.min(150, Y - 78)), h = { ax: X, ay: Y - len, r: 40, len };
                    if (h.ay < 76 || !free(h.ax, h.ay, 16)) return bad();
                    if (c === 'm') { const T = +(r(3.4, 4.6) * slow).toFixed(2), dx = Math.min(i(50, 120), h.ax - 50, W - 50 - h.ax); if (dx < 45) return bad(); h.dx = dx * sign(); h.T = T; h.late = 1; }
                    if (c === 'x') { h.reel = i(55, 90); h.min = i(40, 62); if (h.len - h.min < 60) return bad(); }
                    if (c === 'f') h.fuse = i(2, 4);
                    take(h.ax, h.ay, 14); st.hooks.push(h); w.hooks.push({ ...h, x: h.ax, y: h.ay, used: false }); go(3); const q = w.ropes[w.ropes.length - 1]; if (!q || q.cut) return bad();
                    if (c === 'f') go(h.fuse * 60 + 1); else { go(c === 'x' ? Math.round((h.len - h.min) / h.reel * 60 * r(0.45, 1.05)) + 12 : i(30, c === 'm' ? 200 : 60)); press(String(q.id)); }
                } else if (c === 'r') {
                    const a = way * r(0.3, 0.62), nx = sin(a), ny = -D * cos(a), px = w.x + ux * 4 - nx * 27, py = w.y + uy * 4 - ny * 27, l = i(44, 70), tx = -ny * l, ty = nx * l, p = { x1: Math.round(px - tx), y1: Math.round(py - ty), x2: Math.round(px + tx), y2: Math.round(py + ty) };
                    if (w.vx * nx + w.vy * ny > -60 || Math.min(p.y1, p.y2) < 90 || Math.max(p.y1, p.y2) > 445 || Math.min(p.x1, p.x2) < 20 || Math.max(p.x1, p.x2) > W - 20 || !free(px, py, 40) || !clear(p.x1, p.y1, 32) || !clear(px, py, 32) || !clear(p.x2, p.y2, 32)) return bad();
                    take(px, py, 38); st.planks.push(p); w.solids.push(solid(p.x1, p.y1, p.x2, p.y2, false));
                } else { // z: upside down
                    if (D < 0 ? w.y > 240 : w.y < 200) return bad(); const o = { x: X, y: Y }; if (!clear(X, Y, 48)) return bad(); take(X, Y, 26); st.orbs.push(o); w.orbs.push({ ...o }); go(2); if (w.down === D) return bad();
                }
                if (w.end) return bad();
            }
            // --- Cubie sits where the candy lands: on the floor, on a shelf, under the ceiling or on a cart
            const D = w.down, goal = D < 0 ? 108 : tier && flip(0.4) ? i(270, 390) : 422; go(6);
            for (let k = 0; k < 400 && !w.end && !(D < 0 ? w.y < goal + 8 && w.vy < 0 : w.y > goal - 6 && w.vy > 0); k++) go(1);
            const cu = st.cubie; cu.x = Math.round(w.x); cu.y = goal;
            if (w.end || path.length > 1050 || cu.x < 52 || cu.x > W - 52 || !spots.every((q) => hyp(q[0] - cu.x, q[1] - cu.y) > 46 + q[2]) || !clear(cu.x, cu.y, 74) || (goal < 420 && D > 0 && !clear(cu.x, cu.y + 40, 60))) return bad();
            if (tier > 1 && D > 0 && flip(0.2 + hard * 0.35)) { cu.dx = i(45, 100) * sign(); cu.T = +(r(3.6, 5) * slow).toFixed(2); cu.ph = +r(0, 1).toFixed(3); cu.x = Math.round(cu.x - cu.dx * wave(cu, w.n)); if (cu.x - abs(cu.dx) < 46 || cu.x + abs(cu.dx) > W - 46) return bad(); }
            // --- Three stars along the way, never close together or hidden behind a trick
            const ways = [0], from = Math.max(0, plan.length ? plan[0].n : 60); for (let k = 1; k < path.length; k++) ways.push(ways[k - 1] + (k > from ? hyp(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]) : 0));
            const all = ways[ways.length - 1]; if (all < 330) return bad();
            for (const part of [r(0.12, 0.34), r(0.42, 0.62), r(0.7, 0.88)]) {
                let k = ways.findIndex((q) => q >= part * all), s = null;
                for (let q = 0; q < 60 && !s; q++) { const p = path[Math.min(path.length - 1, Math.max(from, k + (q % 2 ? q : -q)))]; if (p[1] > 82 && p[1] < 440 && st.stars.every((o) => hyp(o.x - p[0], o.y - p[1]) > 64) && hyp(p[0] - cu.x, p[1] - cu.y) > 66 && spots.every((o) => hyp(o[0] - p[0], o[1] - p[1]) > o[2] + 10)) s = { x: Math.round(p[0]), y: Math.round(p[1]) }; }
                if (!s) return bad(); st.stars.push(s);
            }
            // --- Things that make it harder; none of them stands where the candy flies in the solution
            const near = (x, y, far) => path.some((p) => hyp(p[0] - x, p[1] - y) < far) || spots.some((q) => hyp(q[0] - x, q[1] - y) < q[2] + 22) || hyp(x - cu.x, y - cu.y) < 80 + abs(cu.dx || 0) || st.stars.some((s) => hyp(s.x - x, s.y - y) < 40);
            const extras = tier === 0 ? 0 : tier === 11 ? i(2, 4) : i(0, 1 + floor(tier / 4));
            for (let e = 0; e < extras; e++) {
                const what = pick(tier < 3 ? 'nn' : tier < 6 ? 'nnLd' : 'nLLBBdk');
                if (what === 'n') { for (let q = 0; q < 12; q++) { const l = i(3, 7) * 18, x = i(16, W - 16 - l), y = flip(0.5) ? 440 : i(300, 400); let ok = true; for (let k = 0; k <= l && ok; k += 18) ok = !near(x + k, y, 44); if (ok) { st.spikes.push({ x, y, w: l }); break; } } }
                else if (what === 'L') { const at = floor(r(0.15, 0.85) * path.length), p = path[at], q = path[Math.min(path.length - 1, at + 2)], d = hyp(q[0] - p[0], q[1] - p[1]); if (d < 4) continue; const nx = -(q[1] - p[1]) / d, ny = (q[0] - p[0]) / d, l = i(52, 78), T = +(r(2.2, 3.2) * slow).toFixed(2), on = 0.55, z = { x1: Math.round(p[0] - nx * l), y1: Math.round(p[1] - ny * l), x2: Math.round(p[0] + nx * l), y2: Math.round(p[1] + ny * l), T, on }; z.ph = +((((on + 1) / 2 - (at + 1) * STEP / T) % 1 + 1) % 1).toFixed(3); if ([[z.x1, z.y1], [z.x2, z.y2]].some(([x, y]) => !free(x, y, 16) || hyp(x - cu.x, y - cu.y) < 60 || st.stars.some((s) => hyp(s.x - x, s.y - y) < 34))) continue; st.lasers.push(z); take(z.x1, z.y1, 14); take(z.x2, z.y2, 14); }
                else if (what === 'B') { for (let q = 0; q < 14; q++) { const b = { x: i(60, W - 60), y: i(120, 400), r: i(12, 15), arm: 0, dx: 0, dy: 0, T: +r(2.2, 3.6).toFixed(2), ph: +r(0, 1).toFixed(3) }; if (flip(0.5)) b.arm = i(50, 85); else if (flip(0.5)) b.dx = i(50, 100); else b.dy = i(50, 90); if (!free(b.x, b.y, 24) || !free(b.x + b.dx, b.y + b.dy, 20) || !free(b.x - b.dx, b.y - b.dy, 20) || (b.arm && !(free(b.x, b.y - b.arm, 14) && free(b.x, b.y + b.arm, 10)))) continue; let gap = 999; for (let k = 0; k < path.length; k++) gap = Math.min(gap, hyp(path[k][0] - ballX(b, k + 1), path[k][1] - ballY(b, k + 1))); if (gap > 44 + b.r && gap < 130) { st.balls.push(b); take(b.x, b.y, 24); break; } } }
                else if (what === 'd' && !st.dome) st.dome = 1;
                else if (what === 'k' && !st.dome) { const p = path[floor(r(0.35, 0.8) * path.length)]; if (st.stars.every((s) => hyp(s.x - p[0], s.y - p[1]) > 50) && hyp(p[0] - cu.x, p[1] - cu.y) > 100 && spots.every((o) => hyp(o[0] - p[0], o[1] - p[1]) > o[2] + 14) && p[1] > 90) { st.keys.push({ x: Math.round(p[0]), y: Math.round(p[1]) }); st.dome = 2; } }
            }
            st._recipe = recipe; st._solve = plan;
            return st;
        }
        // Three characters for each stage
        const SALTS = 'Ab7T7DAQ1A5mBsOAABAA8ANoBSaARmAKoAYwAn9AoOB1HCCjCoFDtGFnzFraAYgArQCeZC5AAT2AdaAjPC5pAaeB9gABwDCrHoXBX7CSAAlsFrFH0jCMSHfUCmxAIEAo2HwSAVSAEVCw1BMxADCC0BALwAjvAxBBQ3AGmEOkGNYCd8EGkAAVBV-E4MAs6ErQAP6BI1BRYGwZAzJAVZAVlFJqHewCZUEVHHvABmQBKUCQtBWwFEVCyxEYLC5DGOZAlUB9TBHkEVoHNpAJ7AHgBaDGhqCatBcjA7YGVJAQoA2vAPhEvBAn5BWgDHDAHQA06C_1FzxCfqAmlBykCXRD1cEnjF_-GTgH6TK5AMlmNRTT7WXYvX5YZrbZ-VaJqbmYsEwDZgDr6YQafjsI1qmxwU9kClQGU4hKmGOxW0OL2zPI7qXxCtfGjLBeKMnJb7cfNDfrFRIzD_SRXZmLkCHhaPRIl0JH4KIaD3ZcrSI6mn57wJPVrMk56I1EWNgVAWLDUUQJuTVBpDrRqAwvB5UEE3P3eXaxPw7PgeD31LRmHyzAGrUMOD5-ELQEh-xQ7BFwJDPlYSxeMwgeGr8q8luhrjycHFDc-hr-iIwlKc2UTXEYXwCzC7dXzFDiPSjfXdyY7BZ18aUvdOhh90qFfAIEAqkBCPBtXDCQDzqFz2HoOKfCFnrH6LGhIheCDESAT2Ff_FdPCpTRhuIifTqZH0ulKbIvYMDXDo8ARvqhaDLkXyQAxwAp1KNsG4BwRhADzxTDCoELXZkecwMWEGIKLfO7oPqoU3gAzMBQKrbSFAnymUIFXMX7hxgi_sBIhA0zWT7i4eKRkngeA69nB4CSzc2kuGFSBpaZ-GADKWbIlKTuIUG_VvjOXHgWqIz9OfuvC8BTObF7xrkMapAbwhE_VFLC38GilPPHHKcDCHGGwNv7P6FS0qU6IXjnZSoaRHgtMAKfBajC3dEojG0nISDLGXMgvNpcSxnHPBB8MOWROd0j3ICADCNWxvjszfABINmVePG3N915pJcwvnlD-6KX4D0LTsEfw0916LGpIOCfXwASujrGGpJWup8fLLsAAZFZN1OH8Xm1CnFNDnsWxDa59QFBjMB2gHRt-QuFkME6qG2pG58KQGfhp2fc-69FfwVGawbhBNxH9iAAoM4ab5UIw3chdxaNARRjgsav6GJcbKmLszzeKh3bLc1-6ltrQmTGkQkSOiCVolxzCDUCfyCyYDcaEbMFjpIV2IYXJehND1UesUqoV3TAxrDX0E89FbPGvRIbDJ6jN5CO9tPedRMJBNeSMxGSSNzgGVZCekKvLWg2KWkADICmXJUGQUtImqLHSUxLCJGGvjUd8fGMCT4JqpNiIQMOAOwNt2JatNH_E0vQ_VGyid_zQhCelfDv9erMQnCKDoIF9L6XExmIbvdAUFrtBy8PUAcLuBQqEXcIvyUB_ZqmM7mPl0C5kLRPNQkaAgCleAPQN7LVZpDrhTHQNG9VTmKnICs-CbjbeWIV_CkxXqNK9CZS2GnFIacIoBMHmOFgRsJS1ZUDMUgeVMfZBNc2RqqpBIaEzUFlcPAwY8EcSABVEcCtINgkVa0bWDgqbDuSHfryLegbMokVsTkPxGEHTkKdeKXFJJd2-SgERvOdczNAcEwXsQehpBLwflw0NrCKFVAUjHy_1KG1-Yh9905NhOaA1C8GFahLkkL_LTVdk5dJzIegDOydubIZg2N6-3LMkOUR8t39uSoCfbJcYrd-vAwdCdCmJFs9HKTmQCgR_vdeuJjAdYXSWu8A39_kXuL_uDPmaMR1tuAD1gx1LInacqMVEkBQBFlTVPvWpxbnwdf6fWDfxbhrGkvpljJ9IGAo2CoWDrlEYbFYxFiFGSJI5zJaoLzMMCZM3ATpKVwZQmzUodPtpOWaukcDloQchdN-P-tHuRH8xJamNqOTCLCShLFWfFqStMAuwPlVSLSCjqT45WnhFbxJS8NA1RLgR7jDotWeeTfIKtTJ2SNaeMRYF0TBb_GBxBGjULDEjcJFI-paPF7HpNEjhg9taMPf7ESDB4_w9dmEdkSdTLAOIdoOLwDvpD9TMxh35TkUatPFu96J2TOgCBw7Ih_T2FPiaP0KBSgIf8Nj0eyCez9sZuA6MCA_CZBFfkK0xMq_NyhOxKPcVTl3TsCU1xW9XXcxZAbWqeB40Y7QNf22uRKQuPorTFjgFYT4WFpuOGxWMwE2V3DhCYFDkMNyeFDSIsv7ihHZMZUDFlteJRR1FQOJZmEGZ2W7KaGNFRYK9OVY9Qi8Gs6UTIXwgXzir1wRmGOT3h7OEbfKAZKI_HSGKLrRMYBZ_BO1EuIZT2aB5PHlddvA15WskIeHBnAJiRvDGZJ5IH_LoUZlpDuGQtRFXMEpxWPqMptLYJVL7KiBXkABf0V0ARkNN3cyYl0OPA0TIh6KnSNdGNjAPR4R7YVS5PJrbpeNHfBL_e-ySnOBySQwtwUVRBITxpN-Axy_IGzL5peexOtVcd_USrRz8SCEcZlFxca-ZcuTVDvAkdBJPbv7dKAY8QdHZxPeHtig0aC_3OxrZOsZPYFUvSkgXgnDM3KQaKcFNTvZ2ZIcnEmaW3BaKwO7fABWCrtN2v9cUIlkUD-DA8Zh-Zm8RFbEgQd79EVhQqaU-CS1Lc3ldclUc-C1eYvCuX-UTBT-9GN3Mr5GwNL9vP7Oe71QLkOApTwZMrE-SJLRbX6vg33iuUrgL_1lA7NBu6B7lDk_IdxJV6JaoMWwTJhVAoVb0XXDbKrSSfcPDsXARBmPg5KtMGqaJKSVupUwxjNFXiKQeY-8BBXK1QyUvKSoye0LTLCPV3Uqtt2lVvmW8iPG6LcyVNeluGOEejR0PGCFy_Qp1lpNi0XV5VLXQaAAcfAK8jiGucszq6dM80VYoCCtU81DYMzggCaYZHk1PZH9PfGoPvIFe7In3e3XeN-JQP44JOQ6SdBb9jY8dSSWg55GrqVDQELOCEOydCousixvCnzH-Tzeic9vAJ9BkVDC-EcZHubIQYI1lMpCPE9P9NSUiT0TUggZ55dPhexuB6TcMCc-0dp-K_4Lk4XxADMnM4waipL4qR5SdRvMVyR6SMgkaQ2Fz5SIUTXvKElNJ4LSwGPbISMS8PAw5PqyY7nJoPZIEIbdPKNDLMXJvKH_dv_E4LPpuE-RRd4auOIEPP3fH2OZ85DAtUGyD3TMqBGiycLyMHTWA4ZrAO2TAmLGhCC4RK4oJZEKZMK1hOtNAEoHqAcMBJ4aETkTPiFHQCX-HifaDwd2DAtKAEgb9CcukGB1QsTHi6TcBble';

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
        // Every stage has its own room: colour and pattern of the wallpaper, side of the window, shelves and floor
        const tint = (h, sat, l) => `hsl(${(h % 360 + 360) % 360},${sat}%,${l}%)`;
        let room = null, roomKey = 0;
        function paintRoom(g, night, n) {
            const hue = n * 47 + floor(n / 8) * 13, look = floor(n * 7 / 3) % 5, right = n % 2, up = (n * 5) % 4;
            const c = night ? { a: tint(250 + hue % 90, 46, 21), b: tint(290 + hue % 90, 48, 31), s: 'rgba(255,190,140,0.045)', sky: ['#1e1b4b', '#4c1d95'], beam: ['#5b2c1d', '#3a1a12'], floor: ['#5d2f22', '#2f1512'], jar: 0.24, far: '#f9a8d4' }
                : { a: tint(hue, 78, 92), b: tint(hue + 14, 56, 76), s: 'rgba(110,50,20,0.07)', sky: ['#8fd3ff', '#e6f8ff'], beam: ['#a86432', '#7a431d'], floor: [['#c98548', '#84491f'], ['#d9a066', '#9a6231'], ['#a86a4a', '#6b3a26']][n % 3], jar: 0.32, far: '#fff' };
            g.fillStyle = ramp(g, 0, 50, 0, 445, c.a, c.b); g.fillRect(0, 0, W, H);
            g.fillStyle = c.s;
            if (look === 0) for (let x = 0; x < W; x += 48) g.fillRect(x, 50, 24, 395);
            else if (look === 1) for (let y = 74; y < 440; y += 44) for (let x = 0; x < W + 20; x += 48) disc(g, x + (floor(y / 44) % 2) * 24, y, 8, c.s);
            else if (look === 2) for (let y = 50; y < 440; y += 36) for (let x = (floor(y / 36) % 2) * 36; x < W; x += 72) g.fillRect(x, y, 36, Math.min(36, 445 - y));
            else if (look === 3) { g.strokeStyle = c.s; g.lineWidth = 9; for (let x = -400; x < W; x += 52) { g.beginPath(); g.moveTo(x, 445); g.lineTo(x + 395, 50); g.stroke(); } }
            else for (let y = 78; y < 440; y += 50) for (let x = 20; x < W; x += 62) { g.save(); g.translate(x + (floor(y / 50) % 2) * 31, y); starPath(g, 9); g.fill(); g.restore(); }
            // Window with the light that falls through it
            const wx = right ? 506 : 74, wy = 104 + up * 10;
            box(g, wx - 9, wy - 9, 142, 122, 8, night ? '#4a2418' : '#fff7ea', 'rgba(60,25,8,0.35)', 2);
            g.fillStyle = ramp(g, 0, wy, 0, wy + 104, ...c.sky); g.fillRect(wx, wy, 124, 104);
            if (night) { disc(g, wx + 88, wy + 30, 13, '#fef3c7'); disc(g, wx + 82, wy + 26, 11, '#2c2166'); for (const [x, y] of [[18, 20], [42, 44], [60, 16], [104, 70], [28, 78]]) disc(g, wx + x, wy + y, 1.6, '#fff'); }
            else for (const [x, y, r] of [[30, 40, 12], [46, 36, 16], [64, 42, 11], [90, 74, 9], [102, 72, 12]]) disc(g, wx + x, wy + y, r, 'rgba(255,255,255,0.8)');
            g.fillStyle = night ? '#4a2418' : '#fff7ea'; g.fillRect(wx + 59, wy, 6, 104); g.fillRect(wx, wy + 49, 124, 6);
            g.fillStyle = night ? 'rgba(165,160,255,0.06)' : 'rgba(255,255,240,0.2)';
            g.beginPath(); g.moveTo(wx, wy + 113); g.lineTo(wx + 124, wy + 113); g.lineTo(wx + (right ? -80 : 330), 445); g.lineTo(wx + (right ? -290 : 120), 445); g.closePath(); g.fill();
            // Shelves with candy jars, pale because they stand far away
            g.save(); g.globalAlpha = c.jar;
            for (const [x, y, cnt] of (right ? [[40, 186 + up * 12, 5], [70, 306, 4], [540, 330, 3]] : [[470, 186 + up * 12, 5], [500, 306, 4], [60, 330, 3]])) {
                shade(g, x + cnt * 21, y + 14, cnt * 23, 6, 0.18);
                box(g, x - 8, y, cnt * 42 + 12, 9, 3, night ? '#6b3a26' : '#b97a43');
                for (let i = 0; i < cnt; i++) {
                    const jx = x + i * 42, col = ['#fb7185', '#fbbf24', '#4ade80', '#60a5fa', '#c084fc'][(i + cnt + n) % 5];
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
            const key = parseInt(st.name, 10);
            if (roomKey !== key) { room = layer(W, H, (q) => paintRoom(q, night, key)); roomKey = key; }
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
        const ropeLook = (r) => (r.reel ? ['#0f3b57', '#38a3d1', '#d5f1ff'] : r.fuse ? ['#292524', '#78716c', '#d6d3d1'] : r.lock ? ['#1f2937', '#94a3b8', '#f1f5f9'] : ['#6b3a12', '#d29a55', '#fbe3b4']);
        function strokeRope(look, lw) {
            ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
            ctx.strokeStyle = look[0]; ctx.lineWidth = lw + 2.6; ctx.stroke();
            ctx.strokeStyle = look[1]; ctx.lineWidth = lw; ctx.stroke();
            // Light dashes across the body look like twisted fibres
            ctx.setLineDash([3, 5]); ctx.strokeStyle = look[2]; ctx.lineWidth = lw * 0.62; ctx.stroke(); ctx.setLineDash([]);
        }
        function drawRope(r, x, y) {
            const dx = x - r.ax, dy = y - r.ay, d = hyp(dx, dy) || 1, slack = r.up ? 0 : Math.max(0, r.len - d), sag = sqrt(slack * d) * 0.6 + slack * 0.3, look = ropeLook(r);
            // A rope trembles for a moment after a jerk
            const wob = r.wob > 0 ? sin(clock * 46) * r.wob * 7 : 0, mx = r.ax + dx / 2 - dy / d * wob, my = r.ay + dy / 2 + dx / d * wob + sag * 1.6;
            ctx.beginPath(); ctx.moveTo(r.ax, r.ay); ctx.quadraticCurveTo(mx, my, x, y);
            strokeRope(look, 4.6);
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
            const col = h.reel ? '14,165,233' : h.fuse ? '245,158,11' : h.T ? '168,85,247' : '2,132,199', p = 0.5 + 0.5 * sin(clock * 3 + h.ax), y = h.y + h.len;
            // The rope hangs down with a magnet at its end; the ring shows where it catches the candy
            ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(h.x, y - 14); strokeRope(ropeLook(h), 3.6);
            disc(ctx, h.x, y, h.r, `rgba(${col},${0.08 + p * 0.08})`);
            ctx.setLineDash([9, 8]); disc(ctx, h.x, y, h.r, null, `rgba(${col},0.85)`, 2.4); ctx.setLineDash([]);
            pin(ctx, h.x, h.y);
            ctx.lineCap = 'butt'; ctx.beginPath(); ctx.arc(h.x, y - 4, 10, PI, 0); ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 9.5; ctx.stroke(); ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 7; ctx.stroke();
            for (const s of [-1, 1]) { ctx.fillStyle = '#dc2626'; ctx.fillRect(h.x + s * 10 - 3.5, y - 5, 7, 7); ctx.fillStyle = '#f8fafc'; ctx.fillRect(h.x + s * 10 - 3.5, y + 2, 7, 6); }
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
                const n = idx + 1, q = idx * 3, digit = (c) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'.indexOf(c);
                const st = buildStage(n, (digit(SALTS[q]) * 64 + digit(SALTS[q + 1])) * 64 + digit(SALTS[q + 2]));
                for (const a of st._solve) a.t = (a.n - 0.5) * STEP;
                made[idx] = st;
            }
            return made[idx];
        }
        // What is explained in the first stage that has it
        const NEWS = [
            [(s) => s.dome === 1, '🔮 The glass dome opens when you have all 3 stars!'], [(s) => s.dome === 2, '🔑 Only the key opens this dome!'], [(s) => s.hooks.length, '🧲 The magnet catches the candy. Then cut its rope!'], [(s) => s.bumpers.length, '🟡 Bumpers kick the candy away!'], [(s) => s.inBubble, '🫧 Cut the leash and the bubble flies up. Tap it to pop it!'],
            [(s) => s.springs.length, '🟢 Springs throw the candy the way they point!'], [(s) => s.portals.some((p) => !p.go), '🌀 Portals: in at one ring, out at the other!'], [(s) => s.portals.some((p) => p.go), '🧪 Glass tubes carry the candy to their other end!'],
            [(s) => s.lasers.length, '🔴 Lasers go on and off. Pass while the beam is off!'], [(s) => s.guns.length, '💥 Tap the cannon when it points the right way!'], [(s) => s.balls.length, '🪨 Stay away from the prickly balls!'],
            [(s) => s.orbs.length, '🟣 The purple ball turns up and down around!'], [(s) => s.planks.length, '🪵 The candy bounces off wooden boards!'], [(s) => s.cubie.dx, '🛒 Cubie rides to and fro. Time your cut!'],
            [(s) => s.ropes.concat(s.hooks).some((r) => r.fuse), '🧨 A fuse burns: this rope lets go by itself!'], [(s) => s.ropes.concat(s.hooks).some((r) => r.reel), '🎣 Blue ropes roll themselves up!'],
            [(s) => s.ropes.concat(s.hooks).some((r) => r.T), '🛤️ This hook rides on a rail!'], [(s) => s.fans.some((f) => f.up), '💨 This wind blows upwards!'], [(s) => s.fans.some((f) => f.T), '💨 This fan has a clock. Watch its lamp!'], [(s) => s.bubbles.some((b) => b.life), '🫧 This bubble bursts by itself!']
        ];
        let firstAt = null;
        function newsFor(idx) {
            const from = idx < SUPER ? 0 : SUPER, to = from + 30; if (idx >= to) return []; // the first 30 stages of each side explain things
            if (!firstAt || firstAt.from !== from) { firstAt = NEWS.map(() => -1); firstAt.from = from; for (let i = from; i < to; i++) NEWS.forEach((q, k) => { if (firstAt[k] < 0 && q[0](stageAt(i))) firstAt[k] = i; }); }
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
                const more = got - (starsOf[stageIdx] || 0); if (more > 0) { starsOf[stageIdx] = got; totalStars += more; addScore(100 * more); } // two stars can come in the same moment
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
                if (!world.ropes.some((q) => !q.cut)) spin += (world.x - world.px) * 0.045; else spin *= 0.9; // on a rope the candy does not turn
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
            draw('✂️ CUT THE CANDY ROPE!', `Cut the ropes, collect 3 stars and feed Cubie! ${STAGE_COUNT} different stages`, '#f59e0b');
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
            physics: { makeWorld, stepWorld, act, buildStage },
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
        // The camera follows the ball down the tower; -y of the game is the height
        const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: 0.30, x: W / 2, y: 0, z: 0, dist: 640, F: 640, cy: H / 2 }) : null;
        function heaven() { S.sky('#2b62d9', '#ffc9a3', H); const c = S.ctx, r = S.dice(12), g = c.createRadialGradient(590, 90, 5, 590, 90, 110); if (g && g.addColorStop) { g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, '#fff3b8'); g.addColorStop(0.3, 'rgba(255,240,180,0.45)'); g.addColorStop(1, 'rgba(255,240,180,0)'); } c.fillStyle = g; c.fillRect(470, 0, 240, 220); for (let i = 0; i < 15; i++) { const x = r() * W, y = 60 + r() * 400, q = 16 + r() * 22; c.fillStyle = 'rgba(255,255,255,0.55)'; for (const [a, b, k] of [[0, 0, 1], [-1.1, 0.25, 0.7], [1.1, 0.2, 0.75], [0.3, -0.4, 0.8]]) { c.beginPath(); c.arc(x + a * q, y + b * q, q * k, 0, Math.PI * 2); c.fill(); } } }
        const HUE = ['#38a8f5', '#22b8a6', '#8b6cf0', '#e6b422', '#e879b9'];
        function draw(ot, os, oc) {
            if (!S) { if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#f97316'); return; }
            S.cam.z = -(camY + H / 2) + 16; S.begin(); S.still('heaven', heaven); const t = S.clock, x = W / 2, eye = S.cam.ez, R0 = 34, R1 = 150, TAU = Math.PI * 2, at = (a, r, z) => [x + Math.sin(a) * r, Math.cos(a) * r, z], list = [];
            // far towers of cubes that pass by
            for (let i = 0; i < 12; i++) { const z0 = -Math.floor(camY / 260) * 260 - ((i >> 2) - 1) * 260, q = [-420, -300, 300, 430][i % 4]; S.box(x + q, -420 - (i % 3) * 60, z0 - 400, 30, 30, 30, '#1b2030', S.stickers(S.CUBE, i), t * 0.3 + i); }
            for (const r of rings) { const y = r.y - camY; if (y > -170 && y < H + 150) list.push([Math.abs(-r.y - eye), 0, r]); } const bz = -ball.y; list.push([Math.abs(bz - 6 - eye), 1]); list.sort((a, b) => b[0] - a[0]);
            const pole = (z, h) => S.pipe(x, 0, z, R0 - 5, R0 - 5, h, '#e8edf6', 20), top = rings.length ? -rings[0].y : 0; if (rings.length && rings[0].y - camY > -200) pole(top, 420);
            for (const [, kind, r] of list) {
                if (kind) { const b = S.spot(x, 118, bz); if (!b) continue; S.face(S.disc(x, 118, 0, 0.1, 3), 'rgba(0,0,0,0)'); if (streak >= 3) for (let i = 0; i < 7; i++) S.ball(x + (Math.random() - 0.5) * 16, 116, bz + 8 + i * 6, 13 - i * 1.5, i < 3 ? '#fde047' : '#f97316'); if (global.CubeSkin && global.CubeSkin.isCustom()) global.CubeSkin.drawCube2D(ctx, b.x, b.y, 28 * b.s, { grid: 2, shape: 'circle', stroke: streak >= 3 ? '#f97316' : undefined, lineWidth: 2.5 }); else S.ball(x, 118, bz, 14, streak >= 3 ? '#f97316' : '#facc15'); continue; }
                const z = -r.y, below = z > eye, N = 36, base = r.passed ? '#4ade80' : HUE[Math.floor(r.idx / 4) % 5], back = [], front = []; pole(below ? z - 96 : z, 96); if (r.broken) continue;
                for (let k = 0; k < N; k++) { const a = k / N * TAU; if (inArc(normAng(a), r.gapStart, r.gapSize)) continue; const s = a + rot, e = s + TAU / N + 0.012; (Math.cos((s + e) / 2) < 0 ? back : front).push([s, e, a, k, r.dangerSize > 0 && inArc(normAng(a), r.dangerStart, r.dangerSize)]); }
                const seg = ([s, e, a, k, bad]) => { const c = bad ? '#ef2f3c' : k % 2 ? base : S.lit(base, 0.93), m = (s + e) / 2, q = Math.cos(m), h = 14, col = bad ? '#ef2f3c' : base; if (q > -0.25) S.face([at(s, R1, z), at(e, R1, z), at(e, R1, z - h), at(s, R1, z - h)], S.lit(col, 0.62 + 0.2 * q - 0.12 * Math.sin(m)), S.lit(col, 0.6)); else S.face([at(s, R0, z), at(e, R0, z), at(e, R0, z - h), at(s, R0, z - h)], S.lit(col, 0.6)); for (const [g, n] of [[s, normAng(a - 0.09)], [e, normAng(a + TAU / N + 0.09)]]) if (inArc(n, r.gapStart, r.gapSize)) S.face([at(g, R0, z), at(g, R1, z), at(g, R1, z - h), at(g, R0, z - h)], S.lit(col, 0.72)); const zz = below ? z - h : z, f = below ? S.lit(col, 0.55) : c; S.face([at(s, R0, zz), at(s, R1, zz), at(e, R1, zz), at(e, R0, zz)], f, f); if (!below) { S.face([at(s, R1 - 12, z + 0.2), at(s, R1 - 3, z + 0.2), at(e, R1 - 3, z + 0.2), at(e, R1 - 12, z + 0.2)], 'rgba(255,255,255,0.30)'); if (bad && k % 2) for (const q2 of [70, 112]) { const p = at(m, q2, z); S.cone(p[0], p[1], z, 8, 12, '#ff8a80', 6); } } };
                back.sort((a, b) => Math.cos(a[0]) - Math.cos(b[0])).forEach(seg); pole(below ? z - 96 : z, 96); front.sort((a, b) => Math.cos(a[0]) - Math.cos(b[0])).forEach(seg);
                if (!below) { const over = ball.y < r.y - 6 && r.y - ball.y < 96 && !inArc(normAng(-rot), r.gapStart, r.gapSize); if (over) S.shadow(x, 118, z, 13 - (r.y - ball.y) * 0.05, 0.32); }
            }
            S.end(); ctx.font = '900 16px Outfit, sans-serif'; ctx.textAlign = 'center'; for (const p of pops) { ctx.strokeStyle = 'rgba(15,23,42,0.9)'; ctx.lineWidth = 4; ctx.strokeText(p.txt, p.x, p.y); ctx.fillStyle = p.col; ctx.fillText(p.txt, p.x, p.y); }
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
        if (isPanelActive(ID)) renderIdle();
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
        // The finger draws on the plane y = 0, that is 1:1 with the picture (z = H / 2 - y); the eye is a little higher
        const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: 0, x: W / 2, y: 0, z: 130, dist: 620, F: 620, cy: H / 2 - 130 }) : null, Z = (y) => H / 2 - y;
        function gorge() {
            const s = stCfg(), c = S.ctx, lz = Z(H - 36); S.sky('#3b1d5e', '#ff9a4d', 118); const g = c.createRadialGradient(360, 104, 6, 360, 104, 130); if (g && g.addColorStop) { g.addColorStop(0, '#fffbe0'); g.addColorStop(0.22, '#ffe08a'); g.addColorStop(0.27, 'rgba(255,190,100,0.45)'); g.addColorStop(1, 'rgba(255,170,80,0)'); } c.fillStyle = g; c.fillRect(220, 0, 280, 240);
            S.face([[-2600, -2600, lz], [W + 2600, -2600, lz], [W + 2600, 80, lz], [-2600, 80, lz]], '#f2570f'); for (let i = 0; i < 9; i++) S.cone(-900 + i * 320, -1500 - (i * 137) % 400, lz, 260, 300 + (i * 71) % 170, i % 2 ? '#7a3a3a' : '#6a2f3c', 9); const r = S.dice(4), a = [], b = []; for (let i = 0; i < 150; i++) { const x = -700 + r() * 2100, y = -900 + r() * 960, w = 10 + r() * 34; (i % 3 ? a : b).push([[x - w, y, lz + 0.3], [x - w * 0.2, y - w * 0.4, lz + 0.3], [x + w, y - w * 0.1, lz + 0.3], [x + w * 0.3, y + w * 0.5, lz + 0.3]]); } S.many(a, 'rgba(98,20,6,0.60)'); S.many(b, 'rgba(255,214,80,0.60)');
            for (const [x0, x1, y] of [[-300, s.leftW, s.leftY], [s.rightX, W + 300, s.rightY]]) { const zt = Z(y), x = (x0 + x1) / 2, h = (zt - lz + 30) / 2; S.box(x, -60, lz - 30, (x1 - x0) / 2, 90, h, ['#7b6a60', '#7b6a60', '#8a786c', '#7b6a60', '#55a845', '#7b6a60'], (f, br, p) => { if (f > 3) return; const l = [], d = [], q = S.dice(f + 5), n = f === 2 ? 14 : 6, m = Math.max(3, Math.round(h / 9)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const o = (j % 2) * 0.5 / n; ((i * 3 + j * 5) % 4 ? l : d).push(S.patch(p, Math.max(0, i / n + o + 0.003), j / m + 0.012, Math.min(1, (i + 1) / n + o - 0.004), (j + 1) / m - 0.014)); } S.many(l, S.lit('#94816f', br * (0.94 + q() * 0.1))); S.many(d, S.lit('#6e5d54', br)); S.face(S.patch(p, 0, 1 - 9 / (h * 2), 1, 1), S.lit('#4c9a3e', br)); }); const gr = []; for (let i = 0; i < 90; i++) { const gx = x0 + r() * (x1 - x0), gy = -146 + r() * 170; gr.push([[gx - 2, gy, zt], [gx + 2, gy, zt], [gx + 1, gy, zt + 5 + r() * 4]]); } S.many(gr, '#3f8f35'); }
            for (const [x, y, z, k] of [[26, -118, s.leftY, 'pine'], [88, -104, s.leftY, 'tree'], [-40, -90, s.leftY, 'tree'], [s.rightX + 34, -122, s.rightY, 'pine'], [s.rightX + 104, -108, s.rightY, 'tree'], [W + 40, -96, s.rightY, 'pine']]) S.sprite(k, x, y, Z(z), 74, { shadow: 0.3 });
            { const x = s.rightX + 85, z = Z(s.rightY); S.pipe(x, -20, z, 2.4, 2, 62, '#f1f5f9', 8); const w = [], k = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) ((i + j) % 2 ? w : k).push([[x + 2 + i * 9, -20, z + 32 + j * 7.5], [x + 11 + i * 9, -20, z + 32 + j * 7.5], [x + 11 + i * 9, -20, z + 39.5 + j * 7.5], [x + 2 + i * 9, -20, z + 39.5 + j * 7.5]]); S.many(w, '#ffffff'); S.many(k, '#111827'); }
        }
        function draw(ot, os, oc) {
            const s = stCfg(); if (!S) { if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#facc15'); return; }
            S.begin(); S.still('gorge' + ((stage - 1) % STAGES.length) + (global.CubeProps?.ready() ? 1 : 0), gorge); const t = S.clock, lz = Z(H - 36);
            for (let i = 0; i < 9; i++) { const k = (t * 0.5 + i * 0.31) % 1, x = s.leftW + 20 + (i * 79) % Math.max(40, s.rightX - s.leftW - 40), y = -30 - (i * 47) % 220; S.add(x, y, lz, () => { ctx.globalAlpha = k < 0.85 ? 1 : 0.4; S.ball(x, y, lz + 2, 4 + k * 10, '#ffc04a', 0.7); ctx.globalAlpha = 1; }); }
            if (s.spike) { const { x, y, r } = s.spike, z = Z(y); S.add(x, 0, z, () => { ctx.globalAlpha = 0.35; S.ball(x, 0, z, r * 1.45, '#ff6a1a'); ctx.globalAlpha = 1; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + t * 0.5, c = Math.cos(a), q = Math.sin(a); S.face([[x + c * r * 0.8 - q * 7, 0, z + q * r * 0.8 + c * 7], [x + c * r * 0.8 + q * 7, 0, z + q * r * 0.8 - c * 7], [x + c * (r + 5), 0, z + q * (r + 5)]], '#ffb13b', '#7c2d12', 1); } S.ball(x, 0, z, r * 0.9, '#b3301a'); for (const [a, b, q] of [[-0.3, 0.3, 0.24], [0.35, 0.05, 0.18], [-0.05, -0.42, 0.2]]) S.ball(x + a * r, 6, z + b * r, r * q, '#ffc04a'); }); }
            // the drawn bridge: planks with a thick edge
            for (const l of lines) { const x = (l.x1 + l.x2) / 2, z = Z((l.y1 + l.y2) / 2), up = l.x1 < l.x2 ? 1 : -1; S.add(x, -8, z, () => { const a = [l.x1 - up, Z(l.y1) + 4], b = [l.x2 + up, Z(l.y2) + 4]; S.face([[a[0], -27, a[1]], [b[0], -27, b[1]], [b[0], 27, b[1]], [a[0], 27, a[1]]], '#d99a55', '#9c6430', 1); S.face([[a[0], 27, a[1]], [b[0], 27, b[1]], [b[0], 27, b[1] - 8], [a[0], 27, a[1] - 8]], '#38bdf8', '#38bdf8'); }, true); }
            { const x = car.x, z = Z(car.y), f = S.frame(x, 0, z, 0, car.rot); S.add(x, 10, z, () => { for (const u of [-12, 12]) for (const v of [-11, 11]) f.wheel(u, v, -13.5, 7.5, 3, '#e2e8f0', x * 0.13); f.put(0, 0, -6, 19, 9, 4, '#ef4444', (n, br, p) => { if (n === 2 || n === 3) S.many([S.patch(p, 0.05, 0.35, 0.95, 0.6)], '#ffffff'); }).put(12, 0, -1, 7, 8, 2, '#dc2626').put(19, 0, -6, 1, 7, 2, '#fde047').put(-3, 0, 6, 8.4, 8.4, 8.4, '#14161d', S.stickers(S.skin(), 2)).put(-15, 0, 4, 2, 8, 6, '#1f2937'); f.draw(); const e = f.at(5.6, 0, 7); void e; if (mode === 'drive') for (let i = 0; i < 4; i++) S.ball(...f.at(-24 - i * 7, 0, -7), 3 + i * 1.6, '#e9edf3'); }); }
            S.end(); if (drawing && lastPt) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(lastPt.x, lastPt.y, 10, 0, Math.PI * 2); ctx.stroke(); }
            ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = mode === 'draw' ? '#16a34a' : '#475569'; ctx.beginPath(); ctx.roundRect(W - 220, 14, 96, 36, 10); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '900 14px Outfit, sans-serif'; ctx.fillText('🚗 GO!', W - 172, 37); ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.roundRect(W - 114, 14, 98, 36, 10); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText('🗑️ CLEAR', W - 65, 37);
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
        if (isPanelActive(ID)) renderIdle();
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
            // 🧊 the 3D arena shows everything but the title card
            ctx.save();
            if (shake > 0) ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
            const real3D = look3D(ID, ctx, { live: active, me: p, boss, no: bossIdx, shots: pShots, bolts: bShots, pops, load: p.superCharge, skin: skin3D() });
            ctx.restore();
            if (real3D) { if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#f43f5e'); return; }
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
        if (isPanelActive(ID)) renderIdle();
    })();
})(typeof window !== 'undefined' ? window : globalThis);
