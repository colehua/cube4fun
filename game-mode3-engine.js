/* ============================================================================
   SECRET GAME MODE 3 — GOLD VAULT VIP ARCADE ENGINE (6 Exclusive Games)
   Hidden behind the 💰 Money Bag emoji in Cube Arcade!
   Games:
     1. vaultlaser  — 💰 Vault Heist Laser (Laser Grid Stealth & Phase-Dash)
     2. cyberpin    — ⚡ Cyber Pinball Blitz (Real Dual-Flipper Arcade Pinball)
     3. dragonraid  — 🐉 Dragon Sky Raid (Cyber-Dragon Aerial Boss Shooter)
     4. driftapex   — 🏎️ Neon Drift Apex (Top-Down Drift Racing + Nitro)
     5. crystaldrop — 💎 Crystal Merge Drop (Physics Jewel-Vault Merge Puzzle)
     6. shadowarena — ⚔️ Shadow Blade Arena (Samurai Dash-Slash & Bullet Parry)
   ============================================================================ */
(function (global) {
    'use strict';

    const W = 960;
    const H = 600;
    const COINS_KEY = 'cube_arcade_coins';
    const LEDGER_KEY = 'cube_arcade_coin_ledger';
    const SOUND_KEY = 'cube_gm3_sound';

    const GAMES_META = [
        {
            id: 'vaultlaser',
            name: 'Vault Heist Laser',
            icon: '💰',
            genre: 'Gold Vault Stealth Dash • Phase Through Beams',
            accent: '#fbbf24',
            accent2: '#f97316',
            iconBg: 'linear-gradient(135deg, #f59e0b, #ea580c)',
            scoreLabel: 'Loot',
            extraLabel: 'Shield',
            stars: [500, 1400, 3000],
            desc: 'Weave between rotating gold vault laser beams, grab glowing bullion & diamond chests, and phase-dash straight through danger!',
            hint: '🖐️ WASD / Arrows / Drag to move • Space / Click / Tap to Phase-Dash through lasers!'
        },
        {
            id: 'cyberpin',
            name: 'Cyber Pinball Blitz',
            icon: '⚡',
            genre: 'Neon Flipper Physics • Bumpers & Drop Targets',
            accent: '#38bdf8',
            accent2: '#a855f7',
            iconBg: 'linear-gradient(135deg, #0ea5e9, #9333ea)',
            scoreLabel: 'Score',
            extraLabel: 'Balls',
            stars: [1200, 3200, 6500],
            desc: 'Real neon pinball physics! Flip left & right paddles, smash pop bumpers, drop all 3 gold target banks for 5X multiplier & multiball!',
            hint: '🖐️ A/Left = Left Flipper • D/Right = Right Flipper • Tap left/right screen • Space launches ball!'
        },
        {
            id: 'dragonraid',
            name: 'Dragon Sky Raid',
            icon: '🐉',
            genre: 'Aerial Cyber-Dragon Shooter • Mega-Flame & Bosses',
            accent: '#34d399',
            accent2: '#f59e0b',
            iconBg: 'linear-gradient(135deg, #10b981, #f59e0b)',
            scoreLabel: 'Score',
            extraLabel: 'Hearts',
            stars: [600, 1600, 3500],
            desc: 'Soar above floating sky citadels on a neon cyber-dragon! Blast airship waves, collect dragon orbs, and hold Space/Click for Solar Mega-Flame!',
            hint: '🖐️ WASD / Arrows / Drag to fly • Auto-fire plasma • Hold Space / Click to blast Solar Mega-Flame!'
        },
        {
            id: 'driftapex',
            name: 'Neon Drift Apex',
            icon: '🏎️',
            genre: 'Grand Prix Drift Racing • Sparks & Nitro Turbo',
            accent: '#fb7185',
            accent2: '#38bdf8',
            iconBg: 'linear-gradient(135deg, #f43f5e, #0ea5e9)',
            scoreLabel: 'Points',
            extraLabel: 'Time',
            stars: [700, 1800, 3600],
            desc: 'Carve sweeping glowing turns around the Midnight Vault Circuit! Drift through corners to charge Nitro, pass rival cars, and smash lap records!',
            hint: '🖐️ A/D or Left/Right or Drag to steer • Hold Space / Tap to Drift-Boost Nitro!'
        },
        {
            id: 'crystaldrop',
            name: 'Crystal Merge Drop',
            icon: '💎',
            genre: 'Jewel Vault Physics Merge • Chain Combos',
            accent: '#c084fc',
            accent2: '#22d3ee',
            iconBg: 'linear-gradient(135deg, #a855f7, #06b6d4)',
            scoreLabel: 'Carats',
            extraLabel: 'Next',
            stars: [600, 1600, 3500],
            desc: 'Drop sparkling faceted gems into the Golden Vault! Matching crystals fuse into larger treasures all the way to the Crown Cube!',
            hint: '🖐️ Move Mouse / Finger / A-D to aim • Click / Tap / Space to drop crystal!'
        },
        {
            id: 'shadowarena',
            name: 'Shadow Blade Arena',
            icon: '⚔️',
            genre: 'Cyber-Samurai Dash-Slash • Deflect Lasers',
            accent: '#f43f5e',
            accent2: '#fbbf24',
            iconBg: 'linear-gradient(135deg, #e11d48, #f59e0b)',
            scoreLabel: 'Score',
            extraLabel: 'Hearts',
            stars: [600, 1600, 3400],
            desc: 'Slice waves of vault security drones with lightning katana dashes and deflect enemy laser bolts right back for double counter points!',
            hint: '🖐️ WASD / Arrows to move • Click / Tap / Space to Dash-Slash & deflect incoming shots!'
        }
    ];
    const META_BY_ID = Object.fromEntries(GAMES_META.map((g) => [g.id, g]));

    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const rand = (lo, hi) => lo + Math.random() * (hi - lo);
    const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

    function distPointSeg(px, py, x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len2 = dx * dx + dy * dy;
        if (len2 < 1e-6) return Math.hypot(px - x1, py - y1);
        const t = clamp(((px - x1) * dx + (py - y1) * dy) / len2, 0, 1);
        return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    }

    // -------------------------------------------------------------------------
    // Procedural Web Audio Synthesizer
    // -------------------------------------------------------------------------
    const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const SFX = {
        enabled: (function () { try { return localStorage.getItem(SOUND_KEY) !== '0'; } catch (_) { return true; } })(),
        ctx: null,
        ensure() {
            if (!this.enabled || typeof window === 'undefined') return null;
            if (!this.ctx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return null;
                try { this.ctx = new AC(); } catch (_) { return null; }
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
            return this.ctx;
        },
        tone(freq, dur = 0.12, type = 'sine', gain = 0.1, slideTo = null, delay = 0) {
            const c = this.ensure();
            if (!c) return;
            const t0 = c.currentTime + delay;
            const o = c.createOscillator();
            const g = c.createGain();
            o.type = type;
            o.frequency.setValueAtTime(freq, t0);
            if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
            o.connect(g);
            g.connect(c.destination);
            o.start(t0);
            o.stop(t0 + dur + 0.02);
        },
        coin() { this.tone(987.77, 0.08, 'sine', 0.09); this.tone(1318.51, 0.16, 'sine', 0.09, null, 0.05); },
        dash() { this.tone(240, 0.14, 'triangle', 0.11, 780); },
        hit() { this.tone(180, 0.16, 'sawtooth', 0.12, 65); },
        pop(i = 0) { const f = SCALE[Math.abs(i) % SCALE.length]; this.tone(f, 0.11, 'triangle', 0.1, f * 1.45); },
        flipper() { this.tone(220, 0.06, 'square', 0.07, 460); },
        fanfare() { this.tone(523.25, 0.12, 'triangle', 0.11); this.tone(659.25, 0.12, 'triangle', 0.11, null, 0.09); this.tone(783.99, 0.22, 'triangle', 0.12, null, 0.18); }
    };

    // -------------------------------------------------------------------------
    // Shared Particle / Popup / Shake FX Helper
    // -------------------------------------------------------------------------
    const FX = {
        parts: [],
        pops: [],
        shake: 0,
        clear() { this.parts = []; this.pops = []; this.shake = 0; },
        burst(x, y, col, n = 12, spd = 220) {
            for (let i = 0; i < n; i++) {
                const a = rand(0, Math.PI * 2);
                const s = rand(spd * 0.35, spd);
                this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: rand(2.5, 5.5), col, life: rand(0.28, 0.58), max: 0.58 });
            }
        },
        pop(x, y, text, col = '#fde047', size = 18) {
            this.pops.push({ x, y, text, col, size, life: 0.9, max: 0.9 });
        },
        update(dt) {
            this.shake = Math.max(0, this.shake - dt * 28);
            for (let i = this.parts.length - 1; i >= 0; i--) {
                const p = this.parts[i];
                p.life -= dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.vx *= Math.pow(0.92, dt * 60);
                p.vy *= Math.pow(0.92, dt * 60);
                if (p.life <= 0) this.parts.splice(i, 1);
            }
            for (let i = this.pops.length - 1; i >= 0; i--) {
                const p = this.pops[i];
                p.life -= dt;
                p.y -= 36 * dt;
                if (p.life <= 0) this.pops.splice(i, 1);
            }
        },
        draw(ctx) {
            for (const p of this.parts) {
                ctx.save();
                ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
                ctx.fillStyle = p.col;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
            for (const p of this.pops) {
                ctx.save();
                ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
                ctx.font = `900 ${p.size}px DynaPuff, Outfit, sans-serif`;
                ctx.textAlign = 'center';
                ctx.lineWidth = 4;
                ctx.strokeStyle = 'rgba(2,6,23,0.85)';
                ctx.strokeText(p.text, p.x, p.y);
                ctx.fillStyle = p.col;
                ctx.fillText(p.text, p.x, p.y);
                ctx.restore();
            }
        }
    };

    // -------------------------------------------------------------------------
    // Storage & Economy (Unified with Cube4Fun Coin Bank & CubeAccounts)
    // -------------------------------------------------------------------------
    function bestKey(id) { return `cube_gm3_${id}_best`; }
    function getBest(id) {
        try { return parseInt(localStorage.getItem(bestKey(id)) || '0', 10) || 0; } catch (_) { return 0; }
    }
    function setBest(id, val) {
        const clean = Math.max(getBest(id), Math.floor(val || 0));
        try { localStorage.setItem(bestKey(id), String(clean)); } catch (_) {}
        return clean;
    }
    function getCoins() {
        try {
            const raw = localStorage.getItem(COINS_KEY);
            return raw === null ? 100 : Math.min(Number.MAX_VALUE, Math.max(0, parseInt(raw, 10) || 0));
        } catch (_) { return 100; }
    }
    // coins have no limit (arcade-accounts.js)
    const coinMath = () => global.CubeCoins || { sum: (a, b) => String(Number(a) + b), show: String };
    const storedCoins = () => { try { return localStorage.getItem(COINS_KEY) || '100'; } catch (_) { return '100'; } };
    function addCoins(amt, sourceId) {
        const clean = Math.max(0, Math.floor(amt || 0));
        if (!clean) return getCoins();
        const next = coinMath().sum(storedCoins(), clean);
        try {
            localStorage.setItem(COINS_KEY, next);
            const ledger = JSON.parse(localStorage.getItem(LEDGER_KEY) || '{}');
            const k = 'gm3_' + sourceId;
            ledger[k] = (parseInt(ledger[k] || '0', 10) || 0) + clean;
            localStorage.setItem(LEDGER_KEY, JSON.stringify(ledger));
        } catch (_) {}
        try {
            if (typeof global.CubeAccounts !== 'undefined' && typeof global.CubeAccounts.saveActiveProgress === 'function') {
                global.CubeAccounts.saveActiveProgress();
            }
        } catch (_) {}
        if (typeof document !== 'undefined') {
            const pop = document.getElementById('gm3-coin-pop');
            if (pop) {
                pop.textContent = `+${clean}`;
                pop.classList.add('show');
                setTimeout(() => pop.classList.remove('show'), 1400);
            }
        }
        return next;
    }
    function getStarsFor(id, val) {
        const m = META_BY_ID[id];
        if (!m) return 0;
        let s = 0;
        for (const t of m.stars) if (val >= t) s++;
        return s;
    }

    // =========================================================================
    // GAME 1: 💰 VAULT HEIST LASER
    // =========================================================================
    function createVaultLaser(api) {
        let playing = false, paused = false;
        let score = 0, lives = 3, time = 0, combo = 1, comboT = 0;
        let player = { x: W / 2, y: H / 2, r: 16, dashT: 0, dashCd: 0, dashVx: 0, dashVy: 0, invT: 0, trail: [] };
        let beams = [], sweepers = [], loots = [];
        const keys = {};
        let ptr = { down: false, x: W / 2, y: H / 2 };

        function spawnLoot() {
            const isDia = Math.random() < 0.24;
            let x = rand(70, W - 70), y = rand(70, H - 70);
            if (dist(x, y, W / 2, H / 2) < 90) { x = W - 110; y = 110; }
            loots.push({ x, y, r: isDia ? 15 : 13, kind: isDia ? 'diamond' : 'gold', pulse: rand(0, 6.28) });
        }

        function reset() {
            score = 0; lives = 3; time = 0; combo = 1; comboT = 0;
            player = { x: 140, y: H / 2, r: 16, dashT: 0, dashCd: 0, dashVx: 0, dashVy: 0, invT: 1.0, trail: [] };
            beams = [
                { cx: W / 2, cy: H / 2, len: 250, ang: 0, spd: 0.72 },
                { cx: W / 2, cy: H / 2, len: 250, ang: Math.PI, spd: 0.72 },
                { cx: 240, cy: 170, len: 130, ang: 0.6, spd: -1.1 },
                { cx: W - 240, cy: H - 170, len: 130, ang: 2.2, spd: -1.1 }
            ];
            sweepers = [{ x: W * 0.75, dir: -1, spd: 110, gapY: H / 2, gapH: 135 }];
            loots = [];
            for (let i = 0; i < 6; i++) spawnLoot();
            FX.clear();
            api.updateHUD(0, getBest('vaultlaser'), '❤️❤️❤️');
        }

        function triggerDash() {
            if (!playing || paused || player.dashCd > 0) return;
            let dx = 0, dy = 0;
            if (keys.KeyA || keys.ArrowLeft) dx -= 1;
            if (keys.KeyD || keys.ArrowRight) dx += 1;
            if (keys.KeyW || keys.ArrowUp) dy -= 1;
            if (keys.KeyS || keys.ArrowDown) dy += 1;
            if (!dx && !dy) {
                const px = ptr.x - player.x, py = ptr.y - player.y, d = Math.hypot(px, py);
                if (d > 8) { dx = px / d; dy = py / d; } else { dx = 1; dy = 0; }
            }
            const m = Math.hypot(dx, dy) || 1;
            player.dashVx = (dx / m) * 700;
            player.dashVy = (dy / m) * 700;
            player.dashT = 0.22;
            player.dashCd = 0.72;
            SFX.dash();
            FX.burst(player.x, player.y, '#38bdf8', 10, 170);
        }

        function hurt() {
            if (player.invT > 0 || player.dashT > 0) return;
            lives--;
            combo = 1;
            player.invT = 1.45;
            FX.shake = 14;
            FX.burst(player.x, player.y, '#ef4444', 20, 260);
            FX.pop(player.x, player.y - 24, '⚡ ZAP!', '#f87171', 22);
            SFX.hit();
            api.updateHUD(score, getBest('vaultlaser'), lives > 0 ? '❤️'.repeat(lives) : '💀');
            if (lives <= 0) {
                playing = false;
                api.gameOver(score, Math.max(8, Math.floor(score / 40)));
            }
        }

        return {
            init: reset,
            start() { reset(); playing = true; paused = false; },
            pause(v) { paused = v; },
            onKeyDown(c) { keys[c] = true; if (c === 'Space') triggerDash(); },
            onKeyUp(c) { keys[c] = false; },
            onPointerDown(pt) { ptr.down = true; ptr.x = pt.x; ptr.y = pt.y; if (playing && !paused) triggerDash(); },
            onPointerMove(pt) { ptr.x = pt.x; ptr.y = pt.y; },
            onPointerUp() { ptr.down = false; },
            update(dt) {
                if (!playing || paused) return;
                time += dt;
                if (player.invT > 0) player.invT -= dt;
                if (player.dashCd > 0) player.dashCd -= dt;
                if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 1; }

                if (player.dashT > 0) {
                    player.dashT -= dt;
                    player.x += player.dashVx * dt;
                    player.y += player.dashVy * dt;
                    player.trail.push({ x: player.x, y: player.y, life: 0.24 });
                } else {
                    let vx = 0, vy = 0;
                    if (keys.KeyA || keys.ArrowLeft) vx -= 1;
                    if (keys.KeyD || keys.ArrowRight) vx += 1;
                    if (keys.KeyW || keys.ArrowUp) vy -= 1;
                    if (keys.KeyS || keys.ArrowDown) vy += 1;
                    if (!vx && !vy && ptr.down) {
                        const dx = ptr.x - player.x, dy = ptr.y - player.y, d = Math.hypot(dx, dy);
                        if (d > 8) { vx = dx / d; vy = dy / d; }
                    }
                    const m = Math.hypot(vx, vy);
                    if (m > 0) { player.x += (vx / m) * 285 * dt; player.y += (vy / m) * 285 * dt; }
                }
                player.x = clamp(player.x, 34, W - 34);
                player.y = clamp(player.y, 34, H - 34);
                for (let i = player.trail.length - 1; i >= 0; i--) {
                    player.trail[i].life -= dt;
                    if (player.trail[i].life <= 0) player.trail.splice(i, 1);
                }

                const speedScale = 1 + Math.min(1.1, time * 0.018);
                for (const b of beams) {
                    b.ang += b.spd * speedScale * dt;
                    const x2 = b.cx + Math.cos(b.ang) * b.len;
                    const y2 = b.cy + Math.sin(b.ang) * b.len;
                    if (distPointSeg(player.x, player.y, b.cx, b.cy, x2, y2) < player.r + 5) hurt();
                }

                for (const s of sweepers) {
                    s.x += s.dir * s.spd * speedScale * dt;
                    if (s.x < 90) { s.x = 90; s.dir = 1; s.gapY = rand(120, H - 120); }
                    if (s.x > W - 90) { s.x = W - 90; s.dir = -1; s.gapY = rand(120, H - 120); }
                    if (Math.abs(player.x - s.x) < player.r + 4) {
                        if (player.y < s.gapY - s.gapH / 2 || player.y > s.gapY + s.gapH / 2) hurt();
                    }
                }

                for (let i = loots.length - 1; i >= 0; i--) {
                    const l = loots[i];
                    l.pulse += dt * 5;
                    if (dist(player.x, player.y, l.x, l.y) < player.r + l.r + 4) {
                        const base = l.kind === 'diamond' ? 220 : 90;
                        const pts = base * combo;
                        score += pts;
                        combo = Math.min(8, combo + 1);
                        comboT = 4.0;
                        SFX.coin();
                        FX.burst(l.x, l.y, l.kind === 'diamond' ? '#38bdf8' : '#fbbf24', 16, 220);
                        FX.pop(l.x, l.y - 12, `+${pts}${combo > 2 ? ' x' + combo : ''}`, l.kind === 'diamond' ? '#7dd3fc' : '#fde047', 19);
                        loots.splice(i, 1);
                        spawnLoot();
                        api.updateHUD(score, getBest('vaultlaser'), '❤️'.repeat(lives) + (combo > 1 ? ` • ${combo}x` : ''));
                    }
                }
            },
            draw(ctx) {
                // Vault metallic floor grid
                ctx.fillStyle = '#0c1122';
                ctx.fillRect(0, 0, W, H);
                ctx.strokeStyle = 'rgba(251, 191, 36, 0.09)';
                ctx.lineWidth = 1;
                for (let x = 0; x <= W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
                for (let y = 0; y <= H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

                // Vault border frame
                ctx.strokeStyle = '#f59e0b';
                ctx.lineWidth = 6;
                ctx.strokeRect(14, 14, W - 28, H - 28);

                // Sweepers
                for (const s of sweepers) {
                    ctx.save();
                    ctx.strokeStyle = '#ef4444';
                    ctx.shadowColor = '#ef4444';
                    ctx.shadowBlur = 14;
                    ctx.lineWidth = 6;
                    ctx.beginPath();
                    ctx.moveTo(s.x, 18); ctx.lineTo(s.x, s.gapY - s.gapH / 2);
                    ctx.moveTo(s.x, s.gapY + s.gapH / 2); ctx.lineTo(s.x, H - 18);
                    ctx.stroke();
                    ctx.restore();
                }

                // Rotating laser emitters & beams
                for (const b of beams) {
                    const x2 = b.cx + Math.cos(b.ang) * b.len;
                    const y2 = b.cy + Math.sin(b.ang) * b.len;
                    ctx.save();
                    ctx.strokeStyle = '#f43f5e';
                    ctx.shadowColor = '#f43f5e';
                    ctx.shadowBlur = 16;
                    ctx.lineWidth = 5;
                    ctx.beginPath(); ctx.moveTo(b.cx, b.cy); ctx.lineTo(x2, y2); ctx.stroke();
                    ctx.strokeStyle = '#fecdd3';
                    ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.moveTo(b.cx, b.cy); ctx.lineTo(x2, y2); ctx.stroke();
                    ctx.fillStyle = '#1e293b';
                    ctx.strokeStyle = '#fbbf24';
                    ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.arc(b.cx, b.cy, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.restore();
                }

                // Loot bars & diamonds
                for (const l of loots) {
                    const sc = 1 + Math.sin(l.pulse) * 0.1;
                    ctx.save();
                    ctx.translate(l.x, l.y);
                    ctx.scale(sc, sc);
                    if (l.kind === 'diamond') {
                        ctx.fillStyle = '#38bdf8';
                        ctx.shadowColor = '#38bdf8';
                        ctx.shadowBlur = 14;
                        ctx.beginPath();
                        ctx.moveTo(0, -14); ctx.lineTo(13, 0); ctx.lineTo(0, 14); ctx.lineTo(-13, 0); ctx.closePath();
                        ctx.fill();
                        ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 2; ctx.stroke();
                    } else {
                        ctx.fillStyle = '#fbbf24';
                        ctx.shadowColor = '#fbbf24';
                        ctx.shadowBlur = 12;
                        ctx.fillRect(-14, -8, 28, 16);
                        ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2; ctx.strokeRect(-14, -8, 28, 16);
                    }
                    ctx.restore();
                }

                // Dash trail
                for (const tr of player.trail) {
                    ctx.save();
                    ctx.globalAlpha = tr.life * 2.5;
                    ctx.fillStyle = '#38bdf8';
                    ctx.beginPath(); ctx.arc(tr.x, tr.y, player.r * 0.85, 0, Math.PI * 2); ctx.fill();
                    ctx.restore();
                }

                // Player vault thief cube (uses equipped Cube Skin!)
                ctx.save();
                ctx.translate(player.x, player.y);
                if (player.invT > 0 && Math.floor(player.invT * 14) % 2 === 0) ctx.globalAlpha = 0.45;
                if (global.CubeSkin && global.CubeSkin.isCustom()) {
                    global.CubeSkin.drawCube2D(ctx, 0, 0, player.r * 2, { grid: 2, radius: 6, stroke: player.dashT > 0 ? '#38bdf8' : undefined, lineWidth: 2.5 });
                } else {
                    ctx.fillStyle = player.dashT > 0 ? '#38bdf8' : '#22c55e';
                    ctx.shadowColor = player.dashT > 0 ? '#38bdf8' : '#4ade80';
                    ctx.shadowBlur = 16;
                    ctx.beginPath(); ctx.arc(0, 0, player.r, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
                }
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(-7, -5, 5, 5); ctx.fillRect(2, -5, 5, 5);
                ctx.restore();
            }
        };
    }

    // =========================================================================
    // GAME 2: ⚡ CYBER PINBALL BLITZ
    // =========================================================================
    function createCyberPinball(api) {
        const TX = 250, TW = 460, TY = 16, TH = 568;
        const BUMPERS = [
            { x: TX + 165, y: 155, r: 28, col: '#f43f5e', pts: 120, flash: 0 },
            { x: TX + 295, y: 155, r: 28, col: '#38bdf8', pts: 120, flash: 0 },
            { x: TX + 230, y: 245, r: 30, col: '#fbbf24', pts: 180, flash: 0 },
            { x: TX + 135, y: 270, r: 20, col: '#a855f7', pts: 150, flash: 0 },
            { x: TX + 325, y: 270, r: 20, col: '#22c55e', pts: 150, flash: 0 }
        ];
        let playing = false, paused = false;
        let score = 0, ballsLeft = 3, mult = 1;
        let balls = [], targets = [];
        let lFlip = { down: false, ang: 0.42 }, rFlip = { down: false, ang: Math.PI - 0.42 };

        function spawnBall() {
            balls.push({ x: TX + TW - 26, y: H - 90, vx: rand(-65, -25), vy: -840, r: 10, inLane: true });
        }

        function resetTargets() {
            targets = [
                { x: TX + 22, y: 190, h: 46, hit: false },
                { x: TX + 22, y: 250, h: 46, hit: false },
                { x: TX + 22, y: 310, h: 46, hit: false }
            ];
        }

        function reset() {
            score = 0; ballsLeft = 3; mult = 1;
            balls = [];
            for (const b of BUMPERS) b.flash = 0;
            resetTargets();
            spawnBall();
            FX.clear();
            api.updateHUD(0, getBest('cyberpin'), `⚪×${ballsLeft} • ${mult}x`);
        }

        function launchIfReady() {
            for (const b of balls) {
                if (b.inLane && Math.abs(b.vy) < 40) {
                    b.vy = -860;
                    b.vx = rand(-55, -25);
                    SFX.dash();
                }
            }
        }

        function collideSegment(ball, x1, y1, x2, y2, bounce, extraVy = 0) {
            const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy;
            if (len2 < 1) return false;
            const t = clamp(((ball.x - x1) * dx + (ball.y - y1) * dy) / len2, 0, 1);
            const cx = x1 + t * dx, cy = y1 + t * dy;
            const nx = ball.x - cx, ny = ball.y - cy;
            const d = Math.hypot(nx, ny);
            if (d < ball.r + 5 && d > 0.001) {
                const ux = nx / d, uy = ny / d;
                ball.x = cx + ux * (ball.r + 5.5);
                ball.y = cy + uy * (ball.r + 5.5);
                const vn = ball.vx * ux + ball.vy * uy;
                if (vn < 0) {
                    ball.vx -= (1 + bounce) * vn * ux;
                    ball.vy -= (1 + bounce) * vn * uy;
                }
                if (extraVy) {
                    ball.vy = Math.min(ball.vy, -extraVy);
                    ball.vx += (t - 0.3) * 260 * (x2 > x1 ? 1 : -1);
                }
                return true;
            }
            return false;
        }

        return {
            init: reset,
            start() { reset(); playing = true; paused = false; SFX.dash(); },
            pause(v) { paused = v; },
            onKeyDown(c) {
                if (c === 'ArrowLeft' || c === 'KeyA') { if (!lFlip.down) SFX.flipper(); lFlip.down = true; }
                if (c === 'ArrowRight' || c === 'KeyD') { if (!rFlip.down) SFX.flipper(); rFlip.down = true; }
                if (c === 'Space' || c === 'ArrowDown') launchIfReady();
            },
            onKeyUp(c) {
                if (c === 'ArrowLeft' || c === 'KeyA') lFlip.down = false;
                if (c === 'ArrowRight' || c === 'KeyD') rFlip.down = false;
            },
            onPointerDown(pt) {
                launchIfReady();
                if (pt.x < W / 2) { lFlip.down = true; SFX.flipper(); }
                else { rFlip.down = true; SFX.flipper(); }
            },
            onPointerUp() { lFlip.down = false; rFlip.down = false; },
            update(dt) {
                if (!playing || paused) return;
                const targetL = lFlip.down ? -0.48 : 0.42;
                const targetR = rFlip.down ? Math.PI + 0.48 : Math.PI - 0.42;
                lFlip.ang += (targetL - lFlip.ang) * Math.min(1, dt * 28);
                rFlip.ang += (targetR - rFlip.ang) * Math.min(1, dt * 28);
                for (const b of BUMPERS) if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 4);

                const sub = 3;
                const sdt = dt / sub;
                const lp = { x: TX + 132, y: H - 72, len: 82 };
                const rp = { x: TX + TW - 132, y: H - 72, len: 82 };

                for (let step = 0; step < sub; step++) {
                    for (let bi = balls.length - 1; bi >= 0; bi--) {
                        const ball = balls[bi];
                        ball.vy += 680 * sdt;
                        ball.x += ball.vx * sdt;
                        ball.y += ball.vy * sdt;

                        // Playfield walls
                        if (ball.x < TX + ball.r + 6) { ball.x = TX + ball.r + 6; ball.vx = Math.abs(ball.vx) * 0.85; }
                        if (ball.x > TX + TW - ball.r - 6) { ball.x = TX + TW - ball.r - 6; ball.vx = -Math.abs(ball.vx) * 0.85; }
                        if (ball.y < TY + ball.r + 6) {
                            ball.y = TY + ball.r + 6;
                            ball.vy = Math.abs(ball.vy) * 0.85;
                            ball.inLane = false;
                            if (ball.x > TX + TW - 75) ball.vx -= 140;
                        }

                        // Guide rails feeding flippers
                        collideSegment(ball, TX + 10, H - 155, lp.x, lp.y, 0.72);
                        collideSegment(ball, TX + TW - 10, H - 155, rp.x, rp.y, 0.72);

                        // Flippers
                        const lx2 = lp.x + Math.cos(lFlip.ang) * lp.len;
                        const ly2 = lp.y + Math.sin(lFlip.ang) * lp.len;
                        if (collideSegment(ball, lp.x, lp.y, lx2, ly2, 0.75, lFlip.down ? 690 : 0) && lFlip.down) SFX.pop(4);

                        const rx2 = rp.x + Math.cos(rFlip.ang) * rp.len;
                        const ry2 = rp.y + Math.sin(rFlip.ang) * rp.len;
                        if (collideSegment(ball, rp.x, rp.y, rx2, ry2, 0.75, rFlip.down ? 690 : 0) && rFlip.down) SFX.pop(6);

                        // Bumpers
                        for (const bp of BUMPERS) {
                            const d = dist(ball.x, ball.y, bp.x, bp.y);
                            if (d < ball.r + bp.r) {
                                const ux = (ball.x - bp.x) / (d || 1), uy = (ball.y - bp.y) / (d || 1);
                                ball.x = bp.x + ux * (ball.r + bp.r + 1);
                                ball.y = bp.y + uy * (ball.r + bp.r + 1);
                                const spd = Math.max(460, Math.hypot(ball.vx, ball.vy) * 1.12);
                                ball.vx = ux * Math.min(820, spd);
                                ball.vy = uy * Math.min(820, spd);
                                bp.flash = 1;
                                const pts = bp.pts * mult;
                                score += pts;
                                SFX.pop(bp.pts / 30);
                                FX.burst(bp.x + ux * bp.r, bp.y + uy * bp.r, bp.col, 10, 190);
                                FX.pop(bp.x, bp.y - bp.r, `+${pts}`, bp.col, 16);
                                api.updateHUD(score, getBest('cyberpin'), `⚪×${ballsLeft} • ${mult}x`);
                            }
                        }

                        // Drop targets
                        for (const tg of targets) {
                            if (!tg.hit && ball.x < tg.x + 16 + ball.r && ball.y > tg.y && ball.y < tg.y + tg.h) {
                                tg.hit = true;
                                ball.vx = Math.abs(ball.vx) + 180;
                                score += 250 * mult;
                                SFX.coin();
                                FX.burst(tg.x + 8, tg.y + tg.h / 2, '#fde047', 12, 200);
                                if (targets.every((t) => t.hit)) {
                                    mult = Math.min(5, mult + 1);
                                    resetTargets();
                                    FX.pop(TX + TW / 2, 100, `⚡ MULTIBALL! ${mult}X!`, '#fde047', 24);
                                    SFX.fanfare();
                                    if (balls.length < 3) balls.push({ x: TX + TW / 2, y: 95, vx: rand(-220, 220), vy: 120, r: 10, inLane: false });
                                }
                                api.updateHUD(score, getBest('cyberpin'), `⚪×${ballsLeft} • ${mult}x`);
                            }
                        }

                        // Drain
                        if (ball.y > H + 25) {
                            balls.splice(bi, 1);
                            if (balls.length === 0) {
                                ballsLeft--;
                                SFX.hit();
                                FX.shake = 10;
                                if (ballsLeft <= 0) {
                                    playing = false;
                                    api.gameOver(score, Math.max(8, Math.floor(score / 85)));
                                    return;
                                }
                                mult = 1;
                                spawnBall();
                                api.updateHUD(score, getBest('cyberpin'), `⚪×${ballsLeft} • ${mult}x`);
                            }
                        }
                    }
                }
            },
            draw(ctx) {
                // Table cabinet
                ctx.fillStyle = '#070c1a';
                ctx.fillRect(0, 0, W, H);
                ctx.fillStyle = '#0f172a';
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 4;
                ctx.fillRect(TX, TY, TW, TH);
                ctx.strokeRect(TX, TY, TW, TH);

                // Neon table chevrons
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
                ctx.lineWidth = 2;
                for (let y = 110; y < 440; y += 64) {
                    ctx.beginPath();
                    ctx.moveTo(TX + 80, y + 20); ctx.lineTo(TX + TW / 2, y); ctx.lineTo(TX + TW - 80, y + 20);
                    ctx.stroke();
                }

                // Drop targets
                for (const tg of targets) {
                    ctx.fillStyle = tg.hit ? 'rgba(148,163,184,0.2)' : '#fbbf24';
                    ctx.fillRect(tg.x - 4, tg.y, 12, tg.h);
                }

                // Guide rails
                const lp = { x: TX + 132, y: H - 72, len: 82 };
                const rp = { x: TX + TW - 132, y: H - 72, len: 82 };
                ctx.strokeStyle = '#a855f7';
                ctx.lineWidth = 7;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(TX + 10, H - 155); ctx.lineTo(lp.x, lp.y);
                ctx.moveTo(TX + TW - 10, H - 155); ctx.lineTo(rp.x, rp.y);
                ctx.stroke();

                // Bumpers
                for (const bp of BUMPERS) {
                    ctx.save();
                    ctx.fillStyle = bp.flash > 0 ? '#ffffff' : bp.col;
                    ctx.shadowColor = bp.col;
                    ctx.shadowBlur = bp.flash > 0 ? 26 : 12;
                    ctx.beginPath(); ctx.arc(bp.x, bp.y, bp.r + bp.flash * 4, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
                    ctx.fillStyle = '#0f172a';
                    ctx.font = '900 12px Outfit, sans-serif';
                    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText(String(bp.pts), bp.x, bp.y);
                    ctx.restore();
                }

                // Flippers
                ctx.save();
                ctx.strokeStyle = '#fde047';
                ctx.shadowColor = '#fbbf24';
                ctx.shadowBlur = 14;
                ctx.lineWidth = 14;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(lp.x, lp.y); ctx.lineTo(lp.x + Math.cos(lFlip.ang) * lp.len, lp.y + Math.sin(lFlip.ang) * lp.len);
                ctx.moveTo(rp.x, rp.y); ctx.lineTo(rp.x + Math.cos(rFlip.ang) * rp.len, rp.y + Math.sin(rFlip.ang) * rp.len);
                ctx.stroke();
                ctx.restore();

                // Pinballs (uses equipped Cube Skin!)
                for (const b of balls) {
                    ctx.save();
                    if (global.CubeSkin && global.CubeSkin.isCustom()) {
                        global.CubeSkin.drawCube2D(ctx, b.x, b.y, b.r * 2.1, { grid: 2, shape: 'circle', lineWidth: 2 });
                    } else {
                        ctx.fillStyle = '#e0f2fe';
                        ctx.shadowColor = '#38bdf8';
                        ctx.shadowBlur = 14;
                        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
                    }
                    ctx.restore();
                }

                // Side score multiplier sign
                ctx.fillStyle = '#fde047';
                ctx.font = '900 22px DynaPuff, Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(`${mult}X`, TX / 2, 180);
                ctx.fillStyle = '#94a3b8';
                ctx.font = '700 13px Outfit, sans-serif';
                ctx.fillText('MULTIPLIER', TX / 2, 204);
                ctx.fillText('LEFT: A / ◀', TX / 2, 310);
                ctx.fillText('RIGHT: D / ▶', W - TX / 2, 310);
            }
        };
    }

    // =========================================================================
    // GAME 3: 🐉 DRAGON SKY RAID
    // =========================================================================
    function createDragonRaid(api) {
        let playing = false, paused = false;
        let score = 0, hp = 5, time = 0, wave = 1;
        let dragon = { x: 140, y: H / 2, fireCd: 0, mega: 100, megaT: 0, invT: 0 };
        let shots = [], eShots = [], foes = [], orbs = [], clouds = [];
        const keys = {};
        let ptr = { down: false, x: 140, y: H / 2 };

        function reset() {
            score = 0; hp = 5; time = 0; wave = 1;
            dragon = { x: 150, y: H / 2, fireCd: 0, mega: 100, megaT: 0, invT: 0.8 };
            shots = []; eShots = []; foes = []; orbs = [];
            clouds = Array.from({ length: 9 }, () => ({ x: rand(0, W), y: rand(40, H - 40), w: rand(80, 170), spd: rand(35, 95) }));
            FX.clear();
            api.updateHUD(0, getBest('dragonraid'), '❤️'.repeat(hp));
        }

        function spawnEnemy() {
            const isBoss = foes.every((f) => !f.boss) && time > wave * 18;
            if (isBoss) {
                wave++;
                foes.push({ x: W + 60, y: H / 2, r: 42, hp: 280 + wave * 90, maxHp: 280 + wave * 90, boss: true, cd: 1.0, phase: 0 });
                FX.pop(W / 2, 85, `🛸 SKY DREADNOUGHT WAVE ${wave}!`, '#f43f5e', 24);
                return;
            }
            const heavy = Math.random() < 0.28;
            foes.push({
                x: W + 35, y: rand(55, H - 55),
                r: heavy ? 24 : 16,
                hp: heavy ? 42 : 16,
                maxHp: heavy ? 42 : 16,
                spd: heavy ? rand(95, 130) : rand(150, 225),
                cd: rand(0.9, 1.9),
                boss: false,
                phase: rand(0, 6.28)
            });
        }

        let spawnT = 0.7;
        return {
            init: reset,
            start() { reset(); playing = true; paused = false; spawnT = 0.4; },
            pause(v) { paused = v; },
            onKeyDown(c) { keys[c] = true; },
            onKeyUp(c) { keys[c] = false; },
            onPointerDown(pt) { ptr.down = true; ptr.x = pt.x; ptr.y = pt.y; },
            onPointerMove(pt) { ptr.x = pt.x; ptr.y = pt.y; },
            onPointerUp() { ptr.down = false; },
            update(dt) {
                if (!playing || paused) return;
                time += dt;
                if (dragon.invT > 0) dragon.invT -= dt;
                dragon.mega = Math.min(100, dragon.mega + dt * 16);

                let vx = 0, vy = 0;
                if (keys.KeyA || keys.ArrowLeft) vx -= 1;
                if (keys.KeyD || keys.ArrowRight) vx += 1;
                if (keys.KeyW || keys.ArrowUp) vy -= 1;
                if (keys.KeyS || keys.ArrowDown) vy += 1;
                if (!vx && !vy && ptr.down) {
                    const dx = ptr.x - dragon.x, dy = ptr.y - dragon.y, d = Math.hypot(dx, dy);
                    if (d > 8) { vx = dx / d; vy = dy / d; }
                }
                const m = Math.hypot(vx, vy);
                if (m > 0) { dragon.x += (vx / m) * 320 * dt; dragon.y += (vy / m) * 320 * dt; }
                dragon.x = clamp(dragon.x, 45, W * 0.65);
                dragon.y = clamp(dragon.y, 40, H - 40);

                // Mega-Flame beam on Space
                if ((keys.Space || (ptr.down && dragon.mega >= 99)) && dragon.mega >= 45 && dragon.megaT <= 0) {
                    dragon.megaT = 0.85;
                    dragon.mega -= 45;
                    SFX.dash();
                }
                if (dragon.megaT > 0) dragon.megaT -= dt;

                // Auto plasma fireballs
                dragon.fireCd -= dt;
                if (dragon.fireCd <= 0) {
                    dragon.fireCd = 0.16;
                    shots.push({ x: dragon.x + 28, y: dragon.y, vx: 660, vy: 0, r: 7 });
                }

                for (const cl of clouds) {
                    cl.x -= cl.spd * dt;
                    if (cl.x + cl.w < -20) { cl.x = W + 40; cl.y = rand(40, H - 40); }
                }

                spawnT -= dt;
                if (spawnT <= 0) {
                    spawnEnemy();
                    spawnT = Math.max(0.42, 1.15 - time * 0.01);
                }

                for (let i = shots.length - 1; i >= 0; i--) {
                    const s = shots[i];
                    s.x += s.vx * dt;
                    if (s.x > W + 20) shots.splice(i, 1);
                }

                for (let i = eShots.length - 1; i >= 0; i--) {
                    const s = eShots[i];
                    s.x += s.vx * dt; s.y += s.vy * dt;
                    if (dist(s.x, s.y, dragon.x, dragon.y) < 22 && dragon.invT <= 0) {
                        eShots.splice(i, 1);
                        hp--; dragon.invT = 1.1; FX.shake = 12; SFX.hit();
                        FX.burst(dragon.x, dragon.y, '#ef4444', 16, 220);
                        api.updateHUD(score, getBest('dragonraid'), hp > 0 ? '❤️'.repeat(hp) : '💀');
                        if (hp <= 0) { playing = false; api.gameOver(score, Math.max(8, Math.floor(score / 45))); return; }
                        continue;
                    }
                    if (s.x < -30 || s.y < -30 || s.y > H + 30) eShots.splice(i, 1);
                }

                for (let i = foes.length - 1; i >= 0; i--) {
                    const f = foes[i];
                    f.phase += dt * 3;
                    if (f.boss) {
                        f.x += (W - 140 - f.x) * Math.min(1, dt * 2);
                        f.y = H / 2 + Math.sin(f.phase * 0.6) * 180;
                    } else {
                        f.x -= f.spd * dt;
                        f.y += Math.sin(f.phase) * 45 * dt;
                    }
                    f.cd -= dt;
                    if (f.cd <= 0) {
                        f.cd = f.boss ? 0.68 : 1.7;
                        const ang = Math.atan2(dragon.y - f.y, dragon.x - f.x);
                        eShots.push({ x: f.x - f.r, y: f.y, vx: Math.cos(ang) * 320, vy: Math.sin(ang) * 320 });
                    }
                    if (dragon.megaT > 0 && f.x > dragon.x && Math.abs(f.y - dragon.y) < f.r + 24) {
                        f.hp -= 190 * dt;
                    }
                    for (let j = shots.length - 1; j >= 0; j--) {
                        if (dist(shots[j].x, shots[j].y, f.x, f.y) < f.r + shots[j].r) {
                            f.hp -= 16;
                            FX.burst(shots[j].x, shots[j].y, '#34d399', 5, 110);
                            shots.splice(j, 1);
                        }
                    }
                    if (dist(dragon.x, dragon.y, f.x, f.y) < f.r + 20 && dragon.invT <= 0) {
                        hp--; dragon.invT = 1.1; FX.shake = 12; SFX.hit();
                        api.updateHUD(score, getBest('dragonraid'), hp > 0 ? '❤️'.repeat(hp) : '💀');
                        if (hp <= 0) { playing = false; api.gameOver(score, Math.max(8, Math.floor(score / 45))); return; }
                    }
                    if (f.hp <= 0) {
                        const pts = f.boss ? 500 : 85;
                        score += pts;
                        SFX.coin();
                        FX.burst(f.x, f.y, f.boss ? '#fbbf24' : '#34d399', f.boss ? 30 : 14, 260);
                        FX.pop(f.x, f.y - 12, `+${pts}`, '#fde047', f.boss ? 24 : 16);
                        orbs.push({ x: f.x, y: f.y, vx: -90 });
                        foes.splice(i, 1);
                        api.updateHUD(score, getBest('dragonraid'), '❤️'.repeat(hp));
                        continue;
                    }
                    if (f.x < -60) foes.splice(i, 1);
                }

                for (let i = orbs.length - 1; i >= 0; i--) {
                    const o = orbs[i];
                    o.x += o.vx * dt;
                    if (dist(o.x, o.y, dragon.x, dragon.y) < 34) {
                        score += 60;
                        dragon.mega = Math.min(100, dragon.mega + 22);
                        SFX.pop(8);
                        orbs.splice(i, 1);
                        api.updateHUD(score, getBest('dragonraid'), '❤️'.repeat(hp));
                    } else if (o.x < -20) orbs.splice(i, 1);
                }
            },
            draw(ctx) {
                const sky = ctx.createLinearGradient(0, 0, 0, H);
                sky.addColorStop(0, '#071a2f');
                sky.addColorStop(1, '#102d38');
                ctx.fillStyle = sky;
                ctx.fillRect(0, 0, W, H);

                ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
                for (const cl of clouds) {
                    ctx.beginPath(); ctx.roundRect(cl.x, cl.y, cl.w, 26, 13); ctx.fill();
                }

                // Solar Mega-Flame Beam
                if (dragon.megaT > 0) {
                    ctx.save();
                    const g = ctx.createLinearGradient(dragon.x, dragon.y - 22, dragon.x, dragon.y + 22);
                    g.addColorStop(0, 'rgba(251, 191, 36, 0.15)');
                    g.addColorStop(0.5, '#fef08a');
                    g.addColorStop(1, 'rgba(249, 115, 22, 0.15)');
                    ctx.fillStyle = g;
                    ctx.fillRect(dragon.x + 22, dragon.y - 22, W - dragon.x, 44);
                    ctx.restore();
                }

                // Dragon orbs
                for (const o of orbs) {
                    ctx.fillStyle = '#fbbf24';
                    ctx.beginPath(); ctx.arc(o.x, o.y, 8, 0, Math.PI * 2); ctx.fill();
                }

                // Plasma shots
                ctx.fillStyle = '#34d399';
                for (const s of shots) { ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill(); }
                ctx.fillStyle = '#f43f5e';
                for (const s of eShots) { ctx.beginPath(); ctx.arc(s.x, s.y, 6, 0, Math.PI * 2); ctx.fill(); }

                // Enemies
                for (const f of foes) {
                    ctx.save();
                    ctx.fillStyle = f.boss ? '#dc2626' : '#f97316';
                    ctx.strokeStyle = '#fde047';
                    ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    if (f.boss) {
                        ctx.fillStyle = '#1e293b'; ctx.fillRect(f.x - 42, f.y - f.r - 14, 84, 7);
                        ctx.fillStyle = '#fbbf24'; ctx.fillRect(f.x - 42, f.y - f.r - 14, 84 * clamp(f.hp / f.maxHp, 0, 1), 7);
                    }
                    ctx.restore();
                }

                // Cyber-Dragon (uses equipped Cube Skin!)
                const drSk = (global.CubeSkin && global.CubeSkin.isCustom()) ? global.CubeSkin.getPalette() : null;
                ctx.save();
                ctx.translate(dragon.x, dragon.y);
                if (dragon.invT > 0 && Math.floor(dragon.invT * 14) % 2 === 0) ctx.globalAlpha = 0.45;
                ctx.fillStyle = drSk ? drSk.primary : '#10b981';
                ctx.shadowColor = drSk ? drSk.glow : '#34d399'; ctx.shadowBlur = 16;
                ctx.beginPath();
                ctx.moveTo(28, 0); ctx.lineTo(-18, -18); ctx.lineTo(-8, 0); ctx.lineTo(-18, 18); ctx.closePath();
                ctx.fill();
                if (drSk && global.CubeSkin) {
                    global.CubeSkin.drawCube2D(ctx, -1, 0, 16, { grid: 2, radius: 3, lineWidth: 1.5 });
                } else {
                    ctx.fillStyle = '#fde047';
                    ctx.beginPath(); ctx.arc(10, -4, 4, 0, Math.PI * 2); ctx.fill();
                }
                ctx.restore();

                // Mega-Flame meter
                ctx.fillStyle = 'rgba(15,23,42,0.75)';
                ctx.fillRect(20, 18, 160, 14);
                ctx.fillStyle = dragon.mega >= 45 ? '#fbbf24' : '#64748b';
                ctx.fillRect(22, 20, 156 * (dragon.mega / 100), 10);
                ctx.fillStyle = '#f8fafc';
                ctx.font = '800 11px Outfit, sans-serif';
                ctx.fillText('🔥 MEGA FLAME (SPACE)', 24, 46);
            }
        };
    }

    // =========================================================================
    // GAME 4: 🏎️ NEON DRIFT APEX
    // =========================================================================
    function createDriftApex(api) {
        const CX = W / 2, CY = H / 2, RX = 365, RY = 215, RW = 94;
        let playing = false, paused = false;
        let score = 0, timeLeft = 65, laps = 0;
        let car = { ang: -Math.PI / 2, rOff: 0, spd: 0, nitro: 50, nitroT: 0, driftHold: 0, prevAng: -Math.PI / 2 };
        let rivals = [], skids = [], coins = [];
        const keys = {};
        let ptrSteer = 0, ptrBoost = false;

        function trackXY(ang, rOff) {
            return { x: CX + Math.cos(ang) * (RX + rOff), y: CY + Math.sin(ang) * (RY + rOff) };
        }

        function reset() {
            score = 0; timeLeft = 65; laps = 0;
            car = { ang: -Math.PI / 2, rOff: 0, spd: 0.72, nitro: 50, nitroT: 0, driftHold: 0, prevAng: -Math.PI / 2 };
            rivals = [
                { ang: -Math.PI / 2 + 0.5, rOff: -24, spd: 0.66, col: '#38bdf8', passed: false },
                { ang: -Math.PI / 2 + 1.8, rOff: 22, spd: 0.74, col: '#a855f7', passed: false },
                { ang: -Math.PI / 2 + 3.6, rOff: 0, spd: 0.80, col: '#22c55e', passed: false }
            ];
            skids = [];
            coins = Array.from({ length: 10 }, (_, i) => ({ ang: (i / 10) * Math.PI * 2 + 0.25, rOff: rand(-28, 28), active: true }));
            FX.clear();
            api.updateHUD(0, getBest('driftapex'), `${Math.ceil(timeLeft)}s`);
        }

        return {
            init: reset,
            start() { reset(); playing = true; paused = false; },
            pause(v) { paused = v; },
            onKeyDown(c) { keys[c] = true; },
            onKeyUp(c) { keys[c] = false; },
            onPointerDown(pt) { ptrBoost = true; ptrSteer = pt.x < W / 2 ? -1 : 1; },
            onPointerMove(pt) { if (ptrBoost) ptrSteer = pt.x < W / 2 ? -1 : 1; },
            onPointerUp() { ptrBoost = false; ptrSteer = 0; },
            update(dt) {
                if (!playing || paused) return;
                timeLeft -= dt;
                if (timeLeft <= 0) {
                    playing = false;
                    api.gameOver(Math.floor(score), Math.max(8, Math.floor(score / 45)));
                    return;
                }

                let steer = 0;
                if (keys.KeyA || keys.ArrowLeft) steer -= 1;
                if (keys.KeyD || keys.ArrowRight) steer += 1;
                if (!steer && ptrSteer) steer = ptrSteer;

                const drifting = Math.abs(steer) > 0 && (keys.Space || keys.ShiftLeft || ptrBoost);
                if (drifting) {
                    car.driftHold += dt;
                    car.nitro = Math.min(100, car.nitro + dt * 36);
                    score += dt * 45;
                } else if (car.driftHold > 0.35 && car.nitro >= 30) {
                    car.nitroT = 1.1;
                    car.nitro = Math.max(0, car.nitro - 30);
                    car.driftHold = 0;
                    SFX.dash();
                    const pos = trackXY(car.ang, car.rOff);
                    FX.pop(pos.x, pos.y - 18, '🔥 NITRO APEX!', '#fde047', 19);
                } else {
                    car.driftHold = 0;
                }

                if (car.nitroT > 0) car.nitroT -= dt;
                const targetSpd = car.nitroT > 0 ? 1.52 : (drifting ? 1.04 : 0.94);
                car.spd += (targetSpd - car.spd) * Math.min(1, dt * 4);

                car.rOff = clamp(car.rOff + steer * (drifting ? 175 : 130) * dt, -RW * 0.44, RW * 0.44);
                const prev = car.ang;
                car.ang += car.spd * dt;
                score += car.spd * 22 * dt;

                // Completed full lap check
                if (Math.floor((car.ang + Math.PI / 2) / (Math.PI * 2)) > Math.floor((prev + Math.PI / 2) / (Math.PI * 2))) {
                    laps++;
                    score += 320;
                    SFX.fanfare();
                    FX.pop(CX, CY - RY, `🏁 LAP ${laps}! +320`, '#fde047', 24);
                    for (const c of coins) c.active = true;
                }

                const me = trackXY(car.ang, car.rOff);
                if (drifting || car.nitroT > 0) {
                    skids.push({ x: me.x, y: me.y, col: car.nitroT > 0 ? '#fbbf24' : '#fb7185', life: 0.45 });
                }
                for (let i = skids.length - 1; i >= 0; i--) {
                    skids[i].life -= dt;
                    if (skids[i].life <= 0) skids.splice(i, 1);
                }

                for (const c of coins) {
                    if (!c.active) continue;
                    const cp = trackXY(c.ang, c.rOff);
                    if (dist(me.x, me.y, cp.x, cp.y) < 28) {
                        c.active = false;
                        score += 95;
                        car.nitro = Math.min(100, car.nitro + 18);
                        SFX.coin();
                        FX.burst(cp.x, cp.y, '#fbbf24', 10, 160);
                    }
                }

                for (const r of rivals) {
                    r.ang += r.spd * dt;
                    const rp = trackXY(r.ang, r.rOff);
                    if (dist(me.x, me.y, rp.x, rp.y) < 26) {
                        if (car.nitroT > 0) {
                            score += 120;
                            FX.pop(rp.x, rp.y - 16, '💨 OVERTAKE +120', '#38bdf8', 17);
                            r.ang -= 0.14;
                            SFX.pop(9);
                        } else {
                            car.spd *= 0.72;
                            FX.shake = 6;
                            SFX.hit();
                        }
                    }
                }
                api.updateHUD(Math.floor(score), getBest('driftapex'), `${Math.ceil(timeLeft)}s • L${laps + 1}`);
            },
            draw(ctx) {
                ctx.fillStyle = '#080e1c';
                ctx.fillRect(0, 0, W, H);

                // Outer & inner track edges
                ctx.save();
                ctx.strokeStyle = '#1e293b';
                ctx.lineWidth = RW;
                ctx.beginPath(); ctx.ellipse(CX, CY, RX, RY, 0, 0, Math.PI * 2); ctx.stroke();
                ctx.strokeStyle = 'rgba(251, 113, 133, 0.7)';
                ctx.lineWidth = 3;
                ctx.beginPath(); ctx.ellipse(CX, CY, RX + RW / 2, RY + RW / 2, 0, 0, Math.PI * 2); ctx.stroke();
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
                ctx.beginPath(); ctx.ellipse(CX, CY, RX - RW / 2, RY - RW / 2, 0, 0, Math.PI * 2); ctx.stroke();
                ctx.setLineDash([14, 16]);
                ctx.strokeStyle = 'rgba(255,255,255,0.22)';
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.ellipse(CX, CY, RX, RY, 0, 0, Math.PI * 2); ctx.stroke();
                ctx.setLineDash([]);
                // Start/Finish line at top
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(CX - 3, CY - RY - RW / 2, 6, RW);
                ctx.restore();

                for (const s of skids) {
                    ctx.save();
                    ctx.globalAlpha = s.life * 1.6;
                    ctx.fillStyle = s.col;
                    ctx.beginPath(); ctx.arc(s.x, s.y, 4.5, 0, Math.PI * 2); ctx.fill();
                    ctx.restore();
                }

                for (const c of coins) {
                    if (!c.active) continue;
                    const cp = trackXY(c.ang, c.rOff);
                    ctx.fillStyle = '#fbbf24';
                    ctx.beginPath(); ctx.arc(cp.x, cp.y, 8, 0, Math.PI * 2); ctx.fill();
                }

                const drawCar = (ang, rOff, col, isMe) => {
                    const p = trackXY(ang, rOff);
                    const tx = -Math.sin(ang) * (RX + rOff);
                    const ty = Math.cos(ang) * (RY + rOff);
                    const heading = Math.atan2(ty, tx);
                    ctx.save();
                    ctx.translate(p.x, p.y);
                    ctx.rotate(heading);
                    const daSk = (isMe && global.CubeSkin && global.CubeSkin.isCustom()) ? global.CubeSkin.getPalette() : null;
                    ctx.fillStyle = daSk ? daSk.primary : col;
                    if (isMe) { ctx.shadowColor = daSk ? daSk.glow : col; ctx.shadowBlur = 16; }
                    ctx.beginPath(); ctx.roundRect(-16, -9, 32, 18, 5); ctx.fill();
                    if (daSk && global.CubeSkin) {
                        global.CubeSkin.drawCube2D(ctx, 0, 0, 14, { grid: 2, radius: 2, lineWidth: 1.4 });
                    } else {
                        ctx.fillStyle = '#0f172a';
                        ctx.fillRect(-3, -6, 10, 12);
                    }
                    ctx.restore();
                };
                for (const r of rivals) drawCar(r.ang, r.rOff, r.col, false);
                drawCar(car.ang, car.rOff, car.nitroT > 0 ? '#fde047' : '#fb7185', true);

                // Center Nitro Gauge
                ctx.fillStyle = 'rgba(15,23,42,0.8)';
                ctx.beginPath(); ctx.roundRect(CX - 110, CY - 28, 220, 56, 14); ctx.fill();
                ctx.fillStyle = '#94a3b8';
                ctx.font = '800 12px Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('🔥 NITRO CHARGE (HOLD DRIFT)', CX, CY - 8);
                ctx.fillStyle = '#1e293b'; ctx.fillRect(CX - 86, CY + 4, 172, 12);
                ctx.fillStyle = '#fbbf24'; ctx.fillRect(CX - 86, CY + 4, 172 * (car.nitro / 100), 12);
            }
        };
    }

    // =========================================================================
    // GAME 5: 💎 CRYSTAL MERGE DROP
    // =========================================================================
    function createCrystalDrop(api) {
        const JX = 270, JW = 420, JY = 76, JH = 500, OVER_Y = 128;
        const TIERS = [
            { name: 'Topaz', r: 16, col: '#fbbf24', pts: 20 },
            { name: 'Ruby', r: 22, col: '#f43f5e', pts: 50 },
            { name: 'Sapphire', r: 29, col: '#38bdf8', pts: 110 },
            { name: 'Emerald', r: 36, col: '#22c55e', pts: 220 },
            { name: 'Amethyst', r: 44, col: '#a855f7', pts: 420 },
            { name: 'Sunstone', r: 53, col: '#f97316', pts: 750 },
            { name: 'Diamond', r: 63, col: '#e0f2fe', pts: 1400 },
            { name: 'Crown', r: 74, col: '#fde047', pts: 2800 }
        ];
        let playing = false, paused = false;
        let score = 0, aimX = W / 2, curTier = 0, nextTier = 1, dropCd = 0, overTimer = 0;
        let gems = [];
        const keys = {};

        function pickSmall() { return Math.floor(Math.random() * 4); }
        function reset() {
            score = 0; aimX = W / 2; curTier = pickSmall(); nextTier = pickSmall();
            dropCd = 0; overTimer = 0; gems = [];
            FX.clear();
            api.updateHUD(0, getBest('crystaldrop'), TIERS[nextTier].name);
        }

        function dropGem() {
            if (!playing || paused || dropCd > 0) return;
            const t = TIERS[curTier];
            const gx = clamp(aimX, JX + t.r + 6, JX + JW - t.r - 6);
            gems.push({ x: gx, y: JY + 24, vx: rand(-8, 8), vy: 40, r: t.r, tier: curTier, age: 0 });
            curTier = nextTier;
            nextTier = pickSmall();
            dropCd = 0.34;
            SFX.pop(curTier);
            api.updateHUD(score, getBest('crystaldrop'), TIERS[nextTier].name);
        }

        return {
            init: reset,
            start() { reset(); playing = true; paused = false; },
            pause(v) { paused = v; },
            onKeyDown(c) { keys[c] = true; if (c === 'Space' || c === 'ArrowDown') dropGem(); },
            onKeyUp(c) { keys[c] = false; },
            onPointerDown(pt) { aimX = clamp(pt.x, JX + 24, JX + JW - 24); dropGem(); },
            onPointerMove(pt) { aimX = clamp(pt.x, JX + 24, JX + JW - 24); },
            update(dt) {
                if (!playing || paused) return;
                if (dropCd > 0) dropCd -= dt;
                if (keys.KeyA || keys.ArrowLeft) aimX -= 360 * dt;
                if (keys.KeyD || keys.ArrowRight) aimX += 360 * dt;
                aimX = clamp(aimX, JX + 24, JX + JW - 24);

                const sub = 3, sdt = dt / sub;
                for (let s = 0; s < sub; s++) {
                    for (const g of gems) {
                        g.age += sdt;
                        g.vy += 760 * sdt;
                        g.x += g.vx * sdt;
                        g.y += g.vy * sdt;
                        if (g.x < JX + g.r + 4) { g.x = JX + g.r + 4; g.vx = Math.abs(g.vx) * 0.35; }
                        if (g.x > JX + JW - g.r - 4) { g.x = JX + JW - g.r - 4; g.vx = -Math.abs(g.vx) * 0.35; }
                        if (g.y > JY + JH - g.r - 4) {
                            g.y = JY + JH - g.r - 4;
                            g.vy = -Math.abs(g.vy) * 0.22;
                            g.vx *= 0.92;
                        }
                    }

                    // Gem-to-gem collisions & merges
                    for (let i = 0; i < gems.length; i++) {
                        for (let j = i + 1; j < gems.length; j++) {
                            const a = gems[i], b = gems[j];
                            if (!a || !b || a.dead || b.dead) continue;
                            const dx = b.x - a.x, dy = b.y - a.y;
                            const d = Math.hypot(dx, dy);
                            const minD = a.r + b.r;
                            if (d < minD && d > 0.001) {
                                if (a.tier === b.tier && a.tier < TIERS.length - 1) {
                                    const nt = a.tier + 1;
                                    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
                                    a.dead = true; b.dead = true;
                                    const spec = TIERS[nt];
                                    gems.push({ x: mx, y: my, vx: 0, vy: -80, r: spec.r, tier: nt, age: 0.4 });
                                    score += spec.pts;
                                    SFX.coin();
                                    FX.burst(mx, my, spec.col, 16, 220);
                                    FX.pop(mx, my - 10, `${spec.name}! +${spec.pts}`, spec.col, 19);
                                    api.updateHUD(score, getBest('crystaldrop'), TIERS[nextTier].name);
                                } else {
                                    const ux = dx / d, uy = dy / d;
                                    const pen = (minD - d) * 0.5;
                                    a.x -= ux * pen; a.y -= uy * pen;
                                    b.x += ux * pen; b.y += uy * pen;
                                    const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
                                    const vn = rvx * ux + rvy * uy;
                                    if (vn < 0) {
                                        const imp = -vn * 0.55;
                                        a.vx -= imp * ux; a.vy -= imp * uy;
                                        b.vx += imp * ux; b.vy += imp * uy;
                                    }
                                }
                            }
                        }
                    }
                    gems = gems.filter((g) => !g.dead);
                }

                const overflow = gems.some((g) => g.age > 1.0 && g.y - g.r < OVER_Y);
                if (overflow) {
                    overTimer += dt;
                    if (overTimer >= 2.0) {
                        playing = false;
                        api.gameOver(score, Math.max(8, Math.floor(score / 45)));
                    }
                } else {
                    overTimer = Math.max(0, overTimer - dt * 2);
                }
            },
            draw(ctx) {
                ctx.fillStyle = '#090d1c';
                ctx.fillRect(0, 0, W, H);

                // Vault jar
                ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
                ctx.fillRect(JX, JY, JW, JH);
                ctx.strokeStyle = '#fbbf24';
                ctx.lineWidth = 5;
                ctx.beginPath();
                ctx.moveTo(JX, JY); ctx.lineTo(JX, JY + JH); ctx.lineTo(JX + JW, JY + JH); ctx.lineTo(JX + JW, JY);
                ctx.stroke();

                // Overflow laser line
                ctx.save();
                ctx.setLineDash([8, 8]);
                ctx.strokeStyle = overTimer > 0 ? '#ef4444' : 'rgba(248, 113, 113, 0.45)';
                ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.moveTo(JX + 4, OVER_Y); ctx.lineTo(JX + JW - 4, OVER_Y); ctx.stroke();
                ctx.restore();

                // Aim guide + current crystal
                const ct = TIERS[curTier];
                const ax = clamp(aimX, JX + ct.r + 6, JX + JW - ct.r - 6);
                ctx.strokeStyle = 'rgba(255,255,255,0.16)';
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(ax, JY + 24); ctx.lineTo(ax, JY + JH - 6); ctx.stroke();

                const drawCrystal = (x, y, r, col, tier) => {
                    ctx.save();
                    ctx.translate(x, y);
                    ctx.fillStyle = col;
                    ctx.shadowColor = col; ctx.shadowBlur = 10;
                    ctx.beginPath();
                    for (let k = 0; k < 6; k++) {
                        const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
                        const px = Math.cos(a) * r, py = Math.sin(a) * r;
                        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
                    }
                    ctx.closePath();
                    ctx.fill();
                    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                    ctx.fillStyle = 'rgba(255,255,255,0.32)';
                    ctx.beginPath(); ctx.arc(-r * 0.25, -r * 0.25, r * 0.28, 0, Math.PI * 2); ctx.fill();
                    if (tier >= 6) {
                        ctx.fillStyle = '#0f172a'; ctx.font = '900 16px Outfit, sans-serif';
                        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                        ctx.fillText(tier === 7 ? '👑' : '💎', 0, 1);
                    }
                    ctx.restore();
                };

                drawCrystal(ax, JY + 24, ct.r, ct.col, curTier);
                for (const g of gems) drawCrystal(g.x, g.y, g.r, TIERS[g.tier].col, g.tier);
            }
        };
    }

    // =========================================================================
    // GAME 6: ⚔️ SHADOW BLADE ARENA
    // =========================================================================
    function createShadowArena(api) {
        let playing = false, paused = false;
        let score = 0, hp = 5, combo = 0, comboT = 0, time = 0, spawnT = 0.6;
        let p = { x: W / 2, y: H / 2, ang: 0, dashT: 0, dashCd: 0, vx: 0, vy: 0, invT: 0, slashArc: null };
        let drones = [], bolts = [];
        const keys = {};
        let ptr = { x: W / 2 + 80, y: H / 2 };

        function reset() {
            score = 0; hp = 5; combo = 0; comboT = 0; time = 0; spawnT = 0.4;
            p = { x: W / 2, y: H / 2, ang: 0, dashT: 0, dashCd: 0, vx: 0, vy: 0, invT: 0.8, slashArc: null };
            drones = []; bolts = [];
            FX.clear();
            api.updateHUD(0, getBest('shadowarena'), '❤️'.repeat(hp));
        }

        function spawnDrone() {
            const edge = Math.floor(Math.random() * 4);
            const x = edge === 0 ? 30 : (edge === 1 ? W - 30 : rand(60, W - 60));
            const y = edge === 2 ? 30 : (edge === 3 ? H - 30 : rand(60, H - 60));
            const shooter = Math.random() < 0.42;
            drones.push({ x, y, r: shooter ? 18 : 16, spd: shooter ? 85 : 135, shooter, cd: rand(1.1, 2.0) });
        }

        function doSlash() {
            if (!playing || paused || p.dashCd > 0) return;
            const ang = Math.atan2(ptr.y - p.y, ptr.x - p.x);
            p.ang = ang;
            p.vx = Math.cos(ang) * 760;
            p.vy = Math.sin(ang) * 760;
            p.dashT = 0.16;
            p.dashCd = 0.34;
            p.slashArc = { x: p.x, y: p.y, ang, life: 0.22 };
            SFX.dash();

            // Deflect nearby enemy bolts back!
            for (const b of bolts) {
                if (!b.reflected && dist(b.x, b.y, p.x + Math.cos(ang) * 28, p.y + Math.sin(ang) * 28) < 62) {
                    b.reflected = true;
                    b.vx = Math.cos(ang) * 580;
                    b.vy = Math.sin(ang) * 580;
                    SFX.pop(10);
                    FX.pop(b.x, b.y - 12, '⚡ PARRY!', '#38bdf8', 18);
                }
            }
        }

        return {
            init: reset,
            start() { reset(); playing = true; paused = false; },
            pause(v) { paused = v; },
            onKeyDown(c) { keys[c] = true; if (c === 'Space') doSlash(); },
            onKeyUp(c) { keys[c] = false; },
            onPointerDown(pt) { ptr.x = pt.x; ptr.y = pt.y; doSlash(); },
            onPointerMove(pt) { ptr.x = pt.x; ptr.y = pt.y; },
            update(dt) {
                if (!playing || paused) return;
                time += dt;
                if (p.invT > 0) p.invT -= dt;
                if (p.dashCd > 0) p.dashCd -= dt;
                if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
                if (p.slashArc) { p.slashArc.life -= dt; if (p.slashArc.life <= 0) p.slashArc = null; }

                if (p.dashT > 0) {
                    p.dashT -= dt;
                    p.x += p.vx * dt; p.y += p.vy * dt;
                } else {
                    let mx = 0, my = 0;
                    if (keys.KeyA || keys.ArrowLeft) mx -= 1;
                    if (keys.KeyD || keys.ArrowRight) mx += 1;
                    if (keys.KeyW || keys.ArrowUp) my -= 1;
                    if (keys.KeyS || keys.ArrowDown) my += 1;
                    const m = Math.hypot(mx, my);
                    if (m > 0) { p.x += (mx / m) * 265 * dt; p.y += (my / m) * 265 * dt; }
                }
                p.x = clamp(p.x, 30, W - 30);
                p.y = clamp(p.y, 30, H - 30);

                spawnT -= dt;
                if (spawnT <= 0) {
                    spawnDrone();
                    spawnT = Math.max(0.42, 1.2 - time * 0.012);
                }

                for (let i = bolts.length - 1; i >= 0; i--) {
                    const b = bolts[i];
                    b.x += b.vx * dt; b.y += b.vy * dt;
                    if (b.reflected) {
                        for (let j = drones.length - 1; j >= 0; j--) {
                            if (dist(b.x, b.y, drones[j].x, drones[j].y) < drones[j].r + 10) {
                                const pts = 200;
                                score += pts;
                                FX.burst(drones[j].x, drones[j].y, '#38bdf8', 16, 250);
                                FX.pop(drones[j].x, drones[j].y - 12, `⚡ COUNTER +${pts}`, '#7dd3fc', 19);
                                drones.splice(j, 1);
                                bolts.splice(i, 1);
                                SFX.coin();
                                api.updateHUD(score, getBest('shadowarena'), '❤️'.repeat(hp));
                                break;
                            }
                        }
                    } else if (dist(b.x, b.y, p.x, p.y) < 18 && p.invT <= 0 && p.dashT <= 0) {
                        bolts.splice(i, 1);
                        hp--; p.invT = 1.0; FX.shake = 12; SFX.hit();
                        api.updateHUD(score, getBest('shadowarena'), hp > 0 ? '❤️'.repeat(hp) : '💀');
                        if (hp <= 0) { playing = false; api.gameOver(score, Math.max(8, Math.floor(score / 45))); return; }
                        continue;
                    }
                    if (b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) bolts.splice(i, 1);
                }

                for (let i = drones.length - 1; i >= 0; i--) {
                    const d = drones[i];
                    const ang = Math.atan2(p.y - d.y, p.x - d.x);
                    d.x += Math.cos(ang) * d.spd * dt;
                    d.y += Math.sin(ang) * d.spd * dt;
                    if (d.shooter) {
                        d.cd -= dt;
                        if (d.cd <= 0) {
                            d.cd = 1.8;
                            bolts.push({ x: d.x, y: d.y, vx: Math.cos(ang) * 280, vy: Math.sin(ang) * 280, reflected: false });
                        }
                    }
                    if (dist(p.x, p.y, d.x, d.y) < d.r + 22) {
                        if (p.dashT > 0) {
                            combo++; comboT = 2.6;
                            const pts = 90 + combo * 25;
                            score += pts;
                            p.dashCd = 0; // Kill resets dash!
                            SFX.coin();
                            FX.burst(d.x, d.y, '#fbbf24', 14, 240);
                            FX.pop(d.x, d.y - 12, `+${pts}${combo > 1 ? ' x' + combo : ''}`, '#fde047', 18);
                            drones.splice(i, 1);
                            api.updateHUD(score, getBest('shadowarena'), '❤️'.repeat(hp));
                        } else if (p.invT <= 0) {
                            hp--; p.invT = 1.0; FX.shake = 12; SFX.hit();
                            drones.splice(i, 1);
                            api.updateHUD(score, getBest('shadowarena'), hp > 0 ? '❤️'.repeat(hp) : '💀');
                            if (hp <= 0) { playing = false; api.gameOver(score, Math.max(8, Math.floor(score / 45))); return; }
                        }
                    }
                }
            },
            draw(ctx) {
                ctx.fillStyle = '#0d0918';
                ctx.fillRect(0, 0, W, H);
                ctx.strokeStyle = 'rgba(244, 63, 94, 0.14)';
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(W / 2, H / 2, 230, 0, Math.PI * 2); ctx.stroke();

                if (p.slashArc) {
                    ctx.save();
                    ctx.strokeStyle = '#fde047';
                    ctx.shadowColor = '#fbbf24'; ctx.shadowBlur = 18;
                    ctx.lineWidth = 8;
                    ctx.beginPath();
                    ctx.arc(p.slashArc.x, p.slashArc.y, 46, p.slashArc.ang - 0.9, p.slashArc.ang + 0.9);
                    ctx.stroke();
                    ctx.restore();
                }

                for (const b of bolts) {
                    ctx.fillStyle = b.reflected ? '#38bdf8' : '#f43f5e';
                    ctx.beginPath(); ctx.arc(b.x, b.y, 7, 0, Math.PI * 2); ctx.fill();
                }

                for (const d of drones) {
                    ctx.save();
                    ctx.fillStyle = d.shooter ? '#a855f7' : '#f43f5e';
                    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.restore();
                }

                ctx.save();
                ctx.translate(p.x, p.y);
                if (p.invT > 0 && Math.floor(p.invT * 14) % 2 === 0) ctx.globalAlpha = 0.45;
                if (global.CubeSkin && global.CubeSkin.isCustom()) {
                    global.CubeSkin.drawCube2D(ctx, 0, 0, 34, { grid: 2, radius: 7, stroke: p.dashT > 0 ? '#fde047' : undefined, lineWidth: 2.5, face: true });
                } else {
                    ctx.fillStyle = p.dashT > 0 ? '#fde047' : '#38bdf8';
                    ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 16;
                    ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
                }
                ctx.restore();
            }
        };
    }

    const FACTORIES = {
        vaultlaser: createVaultLaser,
        cyberpin: createCyberPinball,
        dragonraid: createDragonRaid,
        driftapex: createDriftApex,
        crystaldrop: createCrystalDrop,
        shadowarena: createShadowArena
    };

    // -------------------------------------------------------------------------
    // Shell Controller (Browser DOM + Safe Headless VM Export)
    // -------------------------------------------------------------------------
    function bootShell() {
        if (typeof document === 'undefined') return;
        const canvas = document.getElementById('gm3-canvas');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const overlayEl = document.getElementById('gm3-overlay');
        const modalBadge = document.getElementById('gm3-modal-badge');
        const modalTitle = document.getElementById('gm3-modal-title');
        const modalDesc = document.getElementById('gm3-modal-desc');
        const modalStars = document.getElementById('gm3-modal-stars');
        const modalStats = document.getElementById('gm3-modal-stats');
        const primaryBtn = document.getElementById('gm3-primary-btn');
        const secondaryRow = document.getElementById('gm3-secondary-row');
        const secondaryBtn = document.getElementById('gm3-secondary-btn');
        const nextGameBtn = document.getElementById('gm3-next-game-btn');
        const pauseBtn = document.getElementById('gm3-pause-btn');
        const restartBtn = document.getElementById('gm3-restart-btn');
        const soundBtn = document.getElementById('gm3-sound-btn');
        const fsBtn = document.getElementById('gm3-fs-btn');
        const adminBtn = document.getElementById('gm3-admin-btn');

        let activeId = 'vaultlaser';
        let activeGame = null;
        let modeState = 'idle'; // idle | playing | paused | over

        function starsHTML(count) {
            return [1, 2, 3].map((i) => `<span class="${i <= count ? 'st-on' : 'st-off'}">★</span>`).join('');
        }

        function syncHeaderUI() {
            const cEl = document.getElementById('gm3-coins-val');
            if (cEl) cEl.textContent = coinMath().show(storedCoins());
            let totalStars = 0;
            for (const m of GAMES_META) {
                const st = getStarsFor(m.id, getBest(m.id));
                totalStars += st;
                const ts = document.getElementById(`tab-stars-${m.id}`);
                if (ts) ts.innerHTML = starsHTML(st);
            }
            const totEl = document.getElementById('gm3-total-stars');
            if (totEl) totEl.textContent = `${totalStars} / ${GAMES_META.length * 3}`;

            const acc = (typeof global.CubeAccounts !== 'undefined' && typeof global.CubeAccounts.getActiveAccount === 'function')
                ? global.CubeAccounts.getActiveAccount()
                : null;
            const nameEl = document.getElementById('gm3-account-name');
            const avEl = document.getElementById('gm3-account-avatar');
            if (nameEl && avEl) {
                if (acc && acc.name) {
                    nameEl.textContent = acc.name;
                    if (acc.avatarPhoto) avEl.innerHTML = `<img class="gm3-avatar-img" src="${acc.avatarPhoto}" alt="">`;
                    else avEl.textContent = acc.avatar || '😎';
                } else {
                    nameEl.textContent = 'Guest';
                    avEl.textContent = '😎';
                }
            }
        }

        let runBestStart = 0;
        let runNewBestShown = false;
        let runStarsReached = 0;

        const api = {
            updateHUD(scoreVal, bestVal, extraText) {
                const numScore = Math.floor(scoreVal || 0);
                const sEl = document.getElementById('gm3-score-val');
                const bEl = document.getElementById('gm3-best-val');
                const eEl = document.getElementById('gm3-extra-val');
                if (sEl) sEl.textContent = String(numScore);
                if (bEl) bEl.textContent = String(Math.max(numScore, Math.floor(bestVal || 0)));
                if (eEl && extraText !== undefined) eEl.textContent = String(extraText);
                const lit = getStarsFor(activeId, numScore);
                for (let i = 1; i <= 3; i++) {
                    const pip = document.getElementById(`gm3-star-${i}`);
                    if (pip) pip.classList.toggle('lit', i <= lit);
                }
                if (modeState === 'playing' && numScore > 0) {
                    if (lit > runStarsReached) {
                        runStarsReached = lit;
                        const label = lit === 3 ? '⭐⭐⭐ 3 STARS!' : (lit === 2 ? '⭐⭐ 2 STARS!' : '⭐ STAR UNLOCKED!');
                        FX.pop(W * 0.5, 88, label, '#fde047', 24);
                        FX.burst(W * 0.5, 92, '#fde047', 18, 220);
                        SFX.fanfare();
                    }
                    if (!runNewBestShown && runBestStart > 0 && numScore > runBestStart) {
                        runNewBestShown = true;
                        FX.pop(W * 0.5, 128, '🏆 NEW BEST!', '#38bdf8', 26);
                        FX.burst(W * 0.5, 128, '#38bdf8', 22, 240);
                        SFX.fanfare();
                        const liveBadge = document.getElementById('gm3-live-badge');
                        if (liveBadge) liveBadge.textContent = '🏆 NEW BEST!';
                    }
                }
            },
            gameOver(finalScore, earnedCoins) {
                modeState = 'over';
                const cleanScore = Math.max(0, Math.floor(finalScore || 0));
                const best = setBest(activeId, cleanScore);
                const coins = Math.max(5, Math.floor(earnedCoins || 8));
                addCoins(coins, activeId);
                syncHeaderUI();
                renderShelf();
                const stars = getStarsFor(activeId, cleanScore);
                if (stars >= 2) SFX.fanfare();
                const meta = META_BY_ID[activeId];
                if (modalBadge) modalBadge.textContent = `${meta.icon} Run Complete!`;
                if (modalTitle) modalTitle.textContent = meta.name;
                if (modalDesc) modalDesc.textContent = stars >= 3 ? '🏆 3-STAR SECRET VAULT LEGEND!' : 'Nice run! Play again to beat your best score!';
                if (modalStars) {
                    modalStars.hidden = false;
                    for (let i = 1; i <= 3; i++) {
                        const sp = document.getElementById(`gm3-ov-s${i}`);
                        if (sp) sp.className = i <= stars ? 'st-on' : 'st-off';
                    }
                }
                if (modalStats) modalStats.hidden = false;
                const os = document.getElementById('gm3-ov-score'); if (os) os.textContent = String(cleanScore);
                const ob = document.getElementById('gm3-ov-best'); if (ob) ob.textContent = String(best);
                const oc = document.getElementById('gm3-ov-coins'); if (oc) oc.textContent = `+${coins}`;
                if (primaryBtn) primaryBtn.textContent = '▶ Play Again';
                if (secondaryRow) secondaryRow.hidden = false;
                if (overlayEl) overlayEl.hidden = false;
                const badge = document.getElementById('gm3-live-badge');
                if (badge) badge.textContent = `Run Over • +${coins} 💰`;
            }
        };

        function showReadyOverlay(meta) {
            modeState = 'idle';
            if (modalBadge) modalBadge.textContent = `${meta.icon} Secret Game Mode 3 Exclusive`;
            if (modalTitle) modalTitle.textContent = meta.name;
            if (modalDesc) modalDesc.textContent = meta.desc;
            if (modalStars) modalStars.hidden = true;
            if (modalStats) modalStats.hidden = true;
            if (primaryBtn) primaryBtn.textContent = '▶ Play Secret Game';
            if (secondaryRow) secondaryRow.hidden = true;
            if (overlayEl) overlayEl.hidden = false;
            const badge = document.getElementById('gm3-live-badge');
            if (badge) badge.textContent = 'Secret Vault • Ready';
        }

        function startCurrentGame() {
            SFX.ensure();
            modeState = 'playing';
            runBestStart = getBest(activeId);
            runNewBestShown = false;
            runStarsReached = 0;
            if (overlayEl) overlayEl.hidden = true;
            if (pauseBtn) pauseBtn.textContent = '⏸ Pause';
            const badge = document.getElementById('gm3-live-badge');
            if (badge) badge.textContent = 'Live • Secret Vault';
            if (global.CubeLikesHistory && typeof global.CubeLikesHistory.recordPlay === 'function') {
                global.CubeLikesHistory.recordPlay('gm3:' + activeId, { explicitStart: true });
            }
            if (activeGame) activeGame.start();
        }

        function togglePause() {
            if (modeState === 'playing') {
                modeState = 'paused';
                if (activeGame) activeGame.pause(true);
                if (pauseBtn) pauseBtn.textContent = '▶ Resume';
                if (modalBadge) modalBadge.textContent = '⏸ Paused';
                if (modalTitle) modalTitle.textContent = META_BY_ID[activeId].name;
                if (modalDesc) modalDesc.textContent = 'Game paused — press Resume when ready!';
                if (modalStars) modalStars.hidden = true;
                if (modalStats) modalStats.hidden = true;
                if (primaryBtn) primaryBtn.textContent = '▶ Resume';
                if (secondaryRow) secondaryRow.hidden = false;
                if (overlayEl) overlayEl.hidden = false;
            } else if (modeState === 'paused') {
                modeState = 'playing';
                if (activeGame) activeGame.pause(false);
                if (pauseBtn) pauseBtn.textContent = '⏸ Pause';
                if (overlayEl) overlayEl.hidden = true;
            }
        }

        function selectGame(id, autoStart = false) {
            const meta = META_BY_ID[id] || GAMES_META[0];
            activeId = meta.id;
            document.documentElement.style.setProperty('--game-accent', meta.accent);
            document.documentElement.style.setProperty('--game-accent-2', meta.accent2);

            document.querySelectorAll('.gm3-tab').forEach((t) => {
                const on = t.dataset.gm3 === activeId;
                t.setAttribute('aria-selected', on ? 'true' : 'false');
                t.tabIndex = on ? 0 : -1;
            });
            const stage = document.getElementById('gm3-stage-panel');
            if (stage) stage.setAttribute('aria-labelledby', `tab-${activeId}`);
            const ic = document.getElementById('gm3-hud-icon'); if (ic) ic.textContent = meta.icon;
            const nm = document.getElementById('gm3-hud-name'); if (nm) nm.textContent = meta.name;
            const gn = document.getElementById('gm3-hud-genre'); if (gn) gn.textContent = meta.genre;
            const sl = document.getElementById('gm3-score-label'); if (sl) sl.textContent = meta.scoreLabel;
            const el = document.getElementById('gm3-extra-label'); if (el) el.textContent = meta.extraLabel;
            const ht = document.getElementById('gm3-controls-hint'); if (ht) ht.textContent = meta.hint;

            activeGame = FACTORIES[activeId](api);
            runBestStart = getBest(activeId);
            runNewBestShown = false;
            runStarsReached = 0;
            activeGame.init();
            if (autoStart) startCurrentGame();
            else showReadyOverlay(meta);
            if (global.CubeLikesHistory && typeof global.CubeLikesHistory.syncGm3LikeButton === 'function') {
                global.CubeLikesHistory.syncGm3LikeButton(activeId);
            }
            if (global.Cube3D && typeof global.Cube3D.syncExternalStage === 'function') {
                if (!document.getElementById('btn-3d-gm3') && typeof global.Cube3D.initGameMode3Page === 'function') {
                    global.Cube3D.initGameMode3Page(activeId);
                } else {
                    global.Cube3D.syncExternalStage('btn-3d-gm3', 'gm3_' + activeId);
                }
            }
            renderShelf();
        }

        function renderShelf() {
            const grid = document.getElementById('gm3-shelf-grid');
            if (!grid) return;
            grid.replaceChildren();
            for (const m of GAMES_META) {
                const b = getBest(m.id);
                const st = getStarsFor(m.id, b);
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'gm3-shelf-card' + (m.id === activeId ? ' active' : '');
                btn.innerHTML = `
                    <div class="gm3-shelf-icon" style="background:${m.iconBg};">${m.icon}</div>
                    <div class="gm3-shelf-meta">
                        <div class="gm3-shelf-name">${m.name}</div>
                        <div class="gm3-shelf-desc">${m.genre}</div>
                        <div class="gm3-shelf-foot"><span>${starsHTML(st)}</span><span>Best: ${b}</span></div>
                    </div>
                `;
                btn.addEventListener('click', () => {
                    selectGame(m.id, false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                });
                grid.appendChild(btn);
            }
        }

        function canvasPt(e) {
            if (global.Cube3D && typeof global.Cube3D.getCanvasPoint === 'function') {
                const p = global.Cube3D.getCanvasPoint(canvas, e);
                return { x: p.x * (W / (canvas.width || 1)), y: p.y * (H / (canvas.height || 1)) };
            }
            const r = canvas.getBoundingClientRect();
            return {
                x: (e.clientX - r.left) * (W / (r.width || 1)),
                y: (e.clientY - r.top) * (H / (r.height || 1))
            };
        }

        document.querySelectorAll('.gm3-tab').forEach((t) => {
            t.addEventListener('click', () => selectGame(t.dataset.gm3, false));
        });
        if (primaryBtn) primaryBtn.addEventListener('click', () => {
            if (modeState === 'paused') togglePause();
            else startCurrentGame();
        });
        if (secondaryBtn) secondaryBtn.addEventListener('click', () => startCurrentGame());
        if (nextGameBtn) nextGameBtn.addEventListener('click', () => {
            const idx = GAMES_META.findIndex((g) => g.id === activeId);
            selectGame(GAMES_META[(idx + 1) % GAMES_META.length].id, false);
        });
        if (pauseBtn) pauseBtn.addEventListener('click', togglePause);
        if (restartBtn) restartBtn.addEventListener('click', startCurrentGame);
        if (soundBtn) {
            soundBtn.textContent = SFX.enabled ? '🔊' : '🔇';
            soundBtn.setAttribute('aria-pressed', SFX.enabled ? 'true' : 'false');
            soundBtn.addEventListener('click', () => {
                SFX.enabled = !SFX.enabled;
                try { localStorage.setItem(SOUND_KEY, SFX.enabled ? '1' : '0'); } catch (_) {}
                soundBtn.textContent = SFX.enabled ? '🔊' : '🔇';
                soundBtn.setAttribute('aria-pressed', SFX.enabled ? 'true' : 'false');
            });
        }
        const fsDock = document.getElementById('gm3-fs-controls-dock');
        const fsControlsBtn = document.getElementById('btn-gm3-fs-controls');
        const fsExitBtn = document.getElementById('btn-gm3-fs-exit');
        function syncGm3FsUI() {
            const on = document.body.classList.contains('gm3-bigscreen');
            const shown = on && document.body.classList.contains('gm3-fs-controls-shown');
            if (fsBtn) fsBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
            if (fsDock) fsDock.hidden = !on;
            if (fsControlsBtn) {
                fsControlsBtn.setAttribute('aria-checked', shown ? 'true' : 'false');
                fsControlsBtn.setAttribute('aria-label', shown ? 'Hide control buttons' : 'Show control buttons');
            }
        }
        function setGm3Fullscreen(on) {
            const want = Boolean(on);
            document.body.classList.toggle('gm3-bigscreen', want);
            // Start with Controls ON by default when entering big screen!
            document.body.classList.toggle('gm3-fs-controls-shown', want);
            syncGm3FsUI();
        }
        if (fsBtn) {
            fsBtn.addEventListener('click', () => {
                setGm3Fullscreen(!document.body.classList.contains('gm3-bigscreen'));
            });
        }
        const bigBtn = document.getElementById('gm3-big-btn'); // the same button again beside the picture: on a phone the bar at the top is far away
        if (bigBtn) bigBtn.addEventListener('click', () => setGm3Fullscreen(true));
        if (fsControlsBtn) {
            fsControlsBtn.addEventListener('click', () => {
                if (!document.body.classList.contains('gm3-bigscreen')) return;
                document.body.classList.toggle('gm3-fs-controls-shown');
                syncGm3FsUI();
            });
        }
        if (fsExitBtn) {
            fsExitBtn.addEventListener('click', () => setGm3Fullscreen(false));
        }
        if (adminBtn) {
            adminBtn.addEventListener('click', () => {
                if (global.CubeAdmin && typeof global.CubeAdmin.open === 'function') global.CubeAdmin.open();
            });
        }

        canvas.addEventListener('pointerdown', (e) => {
            SFX.ensure();
            if (canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (_) {} }
            if (activeGame && activeGame.onPointerDown) activeGame.onPointerDown(canvasPt(e));
        });
        canvas.addEventListener('pointermove', (e) => {
            if (activeGame && activeGame.onPointerMove) activeGame.onPointerMove(canvasPt(e));
        });
        const endPtr = (e) => { if (activeGame && activeGame.onPointerUp) activeGame.onPointerUp(canvasPt(e)); };
        canvas.addEventListener('pointerup', endPtr);
        canvas.addEventListener('pointercancel', endPtr);

        window.addEventListener('keydown', (e) => {
            if (e.repeat) return;
            if (document.querySelector('dialog[open]')) return;
            const tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
            if (e.code === 'KeyP' || e.code === 'Escape') {
                if (modeState === 'playing' || modeState === 'paused') { e.preventDefault(); togglePause(); return; }
            }
            if (e.code === 'KeyR' && modeState !== 'idle') { e.preventDefault(); startCurrentGame(); return; }
            if ((e.code === 'Space' || e.code === 'Enter') && overlayEl && !overlayEl.hidden) {
                e.preventDefault();
                if (modeState === 'paused') togglePause(); else startCurrentGame();
                return;
            }
            if (modeState === 'playing' && activeGame && activeGame.onKeyDown) {
                if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
                activeGame.onKeyDown(e.code);
            }
        });
        window.addEventListener('keyup', (e) => {
            if (activeGame && activeGame.onKeyUp) activeGame.onKeyUp(e.code);
        });

        if (typeof global.CubeAccounts !== 'undefined' && typeof global.CubeAccounts.onChange === 'function') {
            global.CubeAccounts.onChange(() => {
                syncHeaderUI();
                renderShelf();
                if (global.CubeLikesHistory && typeof global.CubeLikesHistory.syncAllUI === 'function') {
                    global.CubeLikesHistory.syncAllUI();
                }
            });
        }
        window.addEventListener('cube-admin-coins-changed', syncHeaderUI);

        let lastTs = performance.now();
        function frame(ts) {
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
            lastTs = ts;
            if (activeGame && activeGame.update) activeGame.update(dt);
            FX.update(dt);

            ctx.save();
            if (FX.shake > 0.2) {
                ctx.translate((Math.random() - 0.5) * FX.shake, (Math.random() - 0.5) * FX.shake);
            }
            if (activeGame && activeGame.draw) activeGame.draw(ctx);
            FX.draw(ctx);
            ctx.restore();
            requestAnimationFrame(frame);
        }

        global.GameMode3 = {
            selectGame,
            startCurrentGame,
            togglePause,
            getState: () => ({ activeId, modeState, coins: getCoins(), best: getBest(activeId) }),
            games: GAMES_META.map((g) => g.id),
            factories: FACTORIES
        };

        syncHeaderUI();
        selectGame('vaultlaser', false);
        if (global.CubeLikesHistory && typeof global.CubeLikesHistory.initGameMode3Page === 'function') {
            global.CubeLikesHistory.initGameMode3Page(activeId);
        }
        requestAnimationFrame(frame);
    }

    // Export factories even in headless Node VM so verify-site.mjs can smoke-test all 6 engines
    global.GameMode3Meta = GAMES_META;
    global.GameMode3Factories = FACTORIES;

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootShell);
        else bootShell();
    }
})(typeof window !== 'undefined' ? window : globalThis);
