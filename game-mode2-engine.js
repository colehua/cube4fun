/* ============================================================================
   GAME MODE 2 — Apple App Store-Inspired Arcade Engine (6 Flagship Games)
   Games:
     1. orbit   — Neon Orbit (Alpine Hover Odyssey)
     2. prism   — Prism Breaker DX (Luminous Ballz Arcade)
     3. stack3d — Hyper Stack 3D (Isometric Glass Tower)
     4. skyhop  — Sky Hopper (Cloud Bounce Precision Jumper)
     5. vortex  — Gravity Vortex (Star Sling Orbital Arcade)
     6. lumina  — Lumina Match (Chain & Square Blast Puzzle)
   ============================================================================ */
(function () {
    'use strict';

    const W = 960;
    const H = 600;
    const COINS_KEY = 'cube_arcade_coins';
    const LEDGER_KEY = 'cube_arcade_coin_ledger';
    const SOUND_KEY = 'cube_gm2_sound';

    const GAMES_META = [
        {
            id: 'orbit',
            name: 'Neon Orbit',
            icon: '🌅',
            genre: 'Alpine Hover Odyssey • Tap Jump & Hold Backflip',
            accent: '#fb923c',
            accent2: '#f43f5e',
            iconBg: 'linear-gradient(135deg, #f97316, #ec4899)',
            scoreLabel: 'Score',
            stars: [400, 1200, 2600],
            desc: 'Carve down glowing twilight slopes! Tap to leap chasms, hold mid-air to pull backflips for speed shields, and grind neon sky rails.',
            hint: '🖐️ Tap / Click / Space to Jump • Hold in air to Backflip • Smash crystal totems while boosting!'
        },
        {
            id: 'prism',
            name: 'Prism Breaker DX',
            icon: '💎',
            genre: 'Luminous Ballz Ricochet • Chain Lasers & Bombs',
            accent: '#38bdf8',
            accent2: '#8b5cf6',
            iconBg: 'linear-gradient(135deg, #06b6d4, #7c3aed)',
            scoreLabel: 'Round',
            stars: [5, 12, 22],
            desc: 'Aim your laser reflection line and unleash dozens of plasma balls through neon glass prisms, +1 Ball orbs, beam crystals, and chain bombs.',
            hint: '🖐️ Drag or Move to Aim • Release / Click to Fire Volley • Collect +1 Balls & hit ⚡ Laser Crystals!'
        },
        {
            id: 'stack3d',
            name: 'Hyper Stack 3D',
            icon: '🧊',
            genre: 'Isometric Glass Tower • Perfect Combo Expansion',
            accent: '#f472b6',
            accent2: '#38bdf8',
            iconBg: 'linear-gradient(135deg, #ec4899, #38bdf8)',
            scoreLabel: 'Floors',
            stars: [12, 25, 45],
            desc: 'Drop gliding isometric glass slabs onto the tower with pinpoint timing. Chain 5 Perfect drops in a row to grow your slab wider again!',
            hint: '🖐️ Tap / Click / Space to Drop Slab • Nail exact alignment for Perfect Chimes & Slab Growth!'
        },
        {
            id: 'skyhop',
            name: 'Sky Hopper',
            icon: '☁️',
            genre: 'Cloud Bounce Jumper • Hold-to-Arc & Bullseyes',
            accent: '#38bdf8',
            accent2: '#fbbf24',
            iconBg: 'linear-gradient(135deg, #0ea5e9, #f59e0b)',
            scoreLabel: 'Score',
            stars: [350, 950, 2000],
            desc: 'Hold to charge a glowing parabolic arc across floating cloud islands, bouncy trampolines, and moving platforms. Hit center bullseyes for 2X combos!',
            hint: '🖐️ Hold Click / Touch / Space to aim arc • Release to leap • Land on Golden Bullseyes for 2X!'
        },
        {
            id: 'vortex',
            name: 'Gravity Vortex',
            icon: '🌌',
            genre: 'Star Sling Orbital Arcade • One-Tap Space Flight',
            accent: '#34d399',
            accent2: '#6366f1',
            iconBg: 'linear-gradient(135deg, #10b981, #6366f1)',
            scoreLabel: 'Planets',
            stars: [6, 15, 28],
            desc: 'Orbit shimmering planets and tap at the exact angle to slingshot through stardust rings straight into the next planet’s gravity well.',
            hint: '🖐️ Tap / Click / Space to release along the green tangent arrow • Aim for the next glowing planet!'
        },
        {
            id: 'lumina',
            name: 'Lumina Match',
            icon: '✨',
            genre: 'Chain & Square Blast Puzzle • 25-Move or Zen Mode',
            accent: '#a78bfa',
            accent2: '#2dd4bf',
            iconBg: 'linear-gradient(135deg, #8b5cf6, #14b8a6)',
            scoreLabel: 'Score',
            stars: [800, 2200, 4500],
            desc: 'Draw glowing lines across matching gems. Close a 2×2 Square Loop to trigger a board-wide Square Blast and spawn Rainbow Wild gems!',
            hint: '🖐️ Drag across adjacent matching gems • Close a Square Loop to clear ALL gems of that color!'
        }
    ];

    const META_BY_ID = Object.fromEntries(GAMES_META.map(g => [g.id, g]));

    // =========================================================================
    // 1. PROCEDURAL APPLE-STYLE WEB AUDIO SYNTHESIZER
    // =========================================================================
    const SCALE = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51];
    const SFX = {
        enabled: localStorage.getItem(SOUND_KEY) !== '0',
        ctx: null,
        ensure() {
            if (!this.enabled) return null;
            if (!this.ctx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return null;
                this.ctx = new AC();
            }
            if (this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
            return this.ctx;
        },
        tone(freq, dur = 0.14, type = 'sine', gain = 0.11, slideTo = null, delay = 0) {
            const ctx = this.ensure();
            if (!ctx) return;
            const t0 = ctx.currentTime + delay;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, t0);
            if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(t0);
            osc.stop(t0 + dur + 0.02);
        },
        chime(step = 0, gain = 0.11) {
            const f = SCALE[Math.max(0, Math.min(SCALE.length - 1, step))];
            this.tone(f, 0.22, 'sine', gain);
            this.tone(f * 2, 0.12, 'triangle', gain * 0.28);
        },
        pop(step = 0) {
            const f = SCALE[Math.abs(step) % SCALE.length];
            this.tone(f * 0.8, 0.09, 'sine', 0.1, f * 1.45);
        },
        jump() {
            this.tone(240, 0.15, 'triangle', 0.1, 560);
        },
        coin() {
            this.tone(987.77, 0.09, 'sine', 0.09);
            this.tone(1318.51, 0.18, 'sine', 0.09, null, 0.055);
        },
        perfect(combo = 1) {
            const idx = Math.min(SCALE.length - 3, Math.max(0, combo - 1));
            this.chime(idx, 0.12);
            this.chime(idx + 2, 0.08);
        },
        blast() {
            this.tone(160, 0.26, 'sawtooth', 0.1, 46);
            this.chime(5, 0.1);
            this.chime(7, 0.1);
            this.chime(10, 0.09);
        },
        crash() {
            this.tone(180, 0.3, 'sawtooth', 0.11, 52);
            this.tone(110, 0.35, 'triangle', 0.1, 40);
        },
        fanfare() {
            [5, 7, 9, 10].forEach((n, i) => this.tone(SCALE[n], 0.24, 'triangle', 0.1, null, i * 0.075));
        }
    };

    // =========================================================================
    // 2. UNIFIED ACCOUNT, COIN BANK & BEST SCORE SYNC
    // =========================================================================
    function getCoins() {
        const n = parseInt(localStorage.getItem(COINS_KEY) || '100', 10);
        return n >= 0 ? Math.min(Number.MAX_VALUE, n) : 100;
    }
    const coinMath = window.CubeCoins || { sum: (a, b) => String(Number(a) + b), show: String }; // coins have no limit (arcade-accounts.js)
    const storedCoins = () => localStorage.getItem(COINS_KEY) || '100';

    function getBest(id) {
        const n = parseInt(localStorage.getItem(`cube_gm2_${id}_best`) || '0', 10);
        return Number.isFinite(n) && n >= 0 ? n : 0;
    }

    function setBest(id, val) {
        const clean = Math.max(0, Math.floor(val));
        if (clean > getBest(id)) {
            localStorage.setItem(`cube_gm2_${id}_best`, String(clean));
            if (typeof CubeAccounts !== 'undefined' && typeof CubeAccounts.saveActiveProgress === 'function') {
                CubeAccounts.saveActiveProgress();
            }
            return true;
        }
        return false;
    }

    function getStarsFor(id, score) {
        const m = META_BY_ID[id];
        if (!m) return 0;
        let s = 0;
        for (const t of m.stars) if (score >= t) s++;
        return s;
    }

    let coinPopTimer = null;
    function awardCoins(amount, gameId, immediate = false) {
        const gain = Math.max(0, Math.floor(amount));
        if (gain <= 0) return 0;
        const next = coinMath.sum(storedCoins(), gain);
        localStorage.setItem(COINS_KEY, next);
        try {
            const parsed = JSON.parse(localStorage.getItem(LEDGER_KEY) || '{}');
            const ledger = (parsed && typeof parsed === 'object') ? parsed : {};
            const key = `gm2_${gameId}`;
            ledger[key] = (parseInt(ledger[key] || '0', 10) || 0) + gain;
            localStorage.setItem(LEDGER_KEY, JSON.stringify(ledger));
        } catch (_) {}
        if (typeof CubeAccounts !== 'undefined' && typeof CubeAccounts.saveActiveProgress === 'function') {
            CubeAccounts.saveActiveProgress(immediate ? { immediate: true } : undefined);
        }
        syncHeaderUI();
        const pop = document.getElementById('gm2-coin-pop');
        if (pop) {
            pop.textContent = `+${gain} 💰`;
            pop.classList.add('show');
            if (coinPopTimer) clearTimeout(coinPopTimer);
            coinPopTimer = setTimeout(() => pop.classList.remove('show'), 1400);
        }
        return gain;
    }

    // =========================================================================
    // 3. SHARED JUICE & PARTICLE SYSTEM
    // =========================================================================
    const FX = {
        particles: [],
        popups: [],
        rings: [],
        shake: 0,
        hitstop: 0,
        clear() {
            this.particles.length = 0;
            this.popups.length = 0;
            this.rings.length = 0;
            this.shake = 0;
            this.hitstop = 0;
        },
        burst(x, y, color, count = 14, speed = 220, size = 4.5) {
            for (let i = 0; i < count; i++) {
                const a = Math.random() * Math.PI * 2;
                const sp = speed * (0.35 + Math.random() * 0.85);
                this.particles.push({
                    x, y,
                    vx: Math.cos(a) * sp,
                    vy: Math.sin(a) * sp - 20,
                    size: size * (0.55 + Math.random() * 0.8),
                    color,
                    life: 0.42 + Math.random() * 0.35,
                    maxLife: 0.77,
                    gravity: 340
                });
            }
        },
        ring(x, y, color, maxR = 72, lineW = 4) {
            this.rings.push({ x, y, r: 8, maxR, color, lineW, life: 0.45, maxLife: 0.45 });
        },
        popup(x, y, text, color = '#ffffff', size = 20) {
            this.popups.push({ x, y, text, color, size, life: 0.95, maxLife: 0.95 });
        },
        bump(mag = 6, stop = 0) {
            this.shake = Math.max(this.shake, mag);
            if (stop > 0) this.hitstop = Math.max(this.hitstop, stop);
        },
        update(dt) {
            if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);
            for (let i = this.particles.length - 1; i >= 0; i--) {
                const p = this.particles[i];
                p.life -= dt;
                if (p.life <= 0) { this.particles.splice(i, 1); continue; }
                p.vy += p.gravity * dt;
                p.vx *= Math.pow(0.96, dt * 60);
                p.x += p.vx * dt;
                p.y += p.vy * dt;
            }
            for (let i = this.rings.length - 1; i >= 0; i--) {
                const r = this.rings[i];
                r.life -= dt;
                if (r.life <= 0) { this.rings.splice(i, 1); continue; }
                const prog = 1 - r.life / r.maxLife;
                r.r = 8 + (r.maxR - 8) * (1 - Math.pow(1 - prog, 3));
            }
            for (let i = this.popups.length - 1; i >= 0; i--) {
                const t = this.popups[i];
                t.life -= dt;
                if (t.life <= 0) { this.popups.splice(i, 1); continue; }
                t.y -= 52 * dt;
            }
        },
        draw(ctx) {
            for (const r of this.rings) {
                const a = Math.max(0, r.life / r.maxLife);
                ctx.save();
                ctx.globalAlpha = a * 0.9;
                ctx.strokeStyle = r.color;
                ctx.lineWidth = Math.max(1, r.lineW * a);
                ctx.beginPath();
                ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }
            for (const p of this.particles) {
                const a = Math.max(0, p.life / p.maxLife);
                ctx.save();
                ctx.globalAlpha = a;
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * a), 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
            for (const t of this.popups) {
                const a = Math.max(0, Math.min(1, (t.life / t.maxLife) * 1.4));
                ctx.save();
                ctx.globalAlpha = a;
                ctx.font = `900 ${t.size}px -apple-system, BlinkMacSystemFont, "Outfit", sans-serif`;
                ctx.textAlign = 'center';
                ctx.lineWidth = 4.5;
                ctx.strokeStyle = 'rgba(4, 8, 20, 0.82)';
                ctx.strokeText(t.text, t.x, t.y);
                ctx.fillStyle = t.color;
                ctx.fillText(t.text, t.x, t.y);
                ctx.restore();
            }
        }
    };

    function roundRectPath(ctx, x, y, w, h, r) {
        const rr = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + rr, y);
        ctx.arcTo(x + w, y, x + w, y + h, rr);
        ctx.arcTo(x + w, y + h, x, y + h, rr);
        ctx.arcTo(x, y + h, x, y, rr);
        ctx.arcTo(x, y, x + w, y, rr);
        ctx.closePath();
    }

    function lerp(a, b, t) { return a + (b - a) * t; }
    function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

    function lerpColor(c1, c2, t) {
        const r = Math.round(lerp(c1[0], c2[0], t));
        const g = Math.round(lerp(c1[1], c2[1], t));
        const b = Math.round(lerp(c1[2], c2[2], t));
        return `rgb(${r},${g},${b})`;
    }

    // =========================================================================
    // 4. GAME 1: NEON ORBIT (ALPINE HOVER ODYSSEY — ALTO MEETS HOVERBOARD)
    // =========================================================================
    function createOrbitGame(api) {
        const SKY_THEMES = [
            { top: [26, 20, 62], mid: [138, 49, 98], bot: [251, 146, 60], hill: [24, 16, 46], snow: '#ffd8b5' },
            { top: [12, 22, 64], mid: [54, 48, 134], bot: [236, 72, 153], hill: [18, 20, 52], snow: '#f5d0fe' },
            { top: [4, 12, 34], mid: [12, 48, 76], bot: [34, 211, 238], hill: [10, 22, 42], snow: '#bae6fd' },
            { top: [24, 34, 86], mid: [92, 68, 148], bot: [253, 224, 71], hill: [22, 26, 56], snow: '#fef08a' }
        ];

        let state = 'idle';
        let worldX = 0;
        let speed = 320;
        let score = 0;
        let trickPoints = 0;
        let runCoins = 0;
        let timeOfDay = 0;
        let holding = false;
        let combo = 1;
        let comboTimer = 0;
        let boostTimer = 0;
        let shieldOrb = false;
        let shields = [];
        let scarf = [];
        let stars = Array.from({ length: 65 }, () => ({
            x: Math.random() * W,
            y: Math.random() * H * 0.56,
            r: 0.8 + Math.random() * 1.9,
            tw: Math.random() * Math.PI * 2
        }));
        let petals = Array.from({ length: 24 }, () => ({
            x: Math.random() * W,
            y: Math.random() * H,
            vx: -40 - Math.random() * 55,
            vy: 14 + Math.random() * 24,
            s: 2 + Math.random() * 2.5
        }));

        let player = {};
        let chasms = [];
        let rails = [];
        let totems = [];
        let coins = [];
        let rings = [];
        let nextChunkX = 550;

        function rawHillY(wx) {
            return 398
                + Math.sin(wx * 0.0029) * 76
                + Math.sin(wx * 0.0067 + 1.4) * 34
                + Math.cos(wx * 0.0014) * 44;
        }

        function hillSlope(wx) {
            return (rawHillY(wx + 6) - rawHillY(wx - 6)) / 12;
        }

        function isInChasm(wx) {
            for (const c of chasms) {
                if (wx > c.x && wx < c.x + c.w) return c;
            }
            return null;
        }

        function spawnChunksAhead() {
            while (nextChunkX < worldX + W + 900) {
                const startX = nextChunkX;
                const r = Math.random();
                if (startX > 1100 && r < 0.27) {
                    // Glowing Chasm with jump beacon + coin arc above
                    const cw = 135 + Math.min(75, worldX * 0.003) + Math.random() * 40;
                    chasms.push({ x: startX, w: cw });
                    for (let i = 0; i < 5; i++) {
                        const t = i / 4;
                        const cx = startX + cw * t;
                        const baseY = Math.min(rawHillY(startX - 10), rawHillY(startX + cw + 10));
                        coins.push({ x: cx, y: baseY - 68 - Math.sin(t * Math.PI) * 58, taken: false });
                    }
                    nextChunkX += cw + 340 + Math.random() * 140;
                } else if (r < 0.56) {
                    // Neon Sky Rail + boost ring at end
                    const rw = 240 + Math.random() * 140;
                    const y1 = rawHillY(startX) - 96;
                    const y2 = rawHillY(startX + rw) - 108;
                    rails.push({ x1: startX, y1, x2: startX + rw, y2 });
                    for (let i = 0; i < 5; i++) {
                        const t = (i + 0.5) / 5;
                        coins.push({ x: lerp(startX, startX + rw, t), y: lerp(y1, y2, t) - 24, taken: false });
                    }
                    rings.push({ x: startX + rw + 95, y: y2 - 44, taken: false });
                    nextChunkX += rw + 360 + Math.random() * 140;
                } else if (r < 0.82 && startX > 920) {
                    // Crystal Totem obstacle (jump over OR smash through while boosting!)
                    totems.push({ x: startX + 95, h: 40 + Math.random() * 14, smashed: false });
                    if (Math.random() < 0.36) {
                        shields.push({ x: startX + 10, y: rawHillY(startX + 10) - 52, taken: false });
                    }
                    for (let i = 0; i < 4; i++) {
                        coins.push({ x: startX + 45 + i * 36, y: rawHillY(startX + 45 + i * 36) - 86 - (i === 1 || i === 2 ? 22 : 0), taken: false });
                    }
                    nextChunkX += 360 + Math.random() * 160;
                } else {
                    // Flow coin wave + floating ring
                    for (let i = 0; i < 6; i++) {
                        const cx = startX + i * 44;
                        coins.push({ x: cx, y: rawHillY(cx) - 38 - Math.sin((i / 5) * Math.PI) * 44, taken: false });
                    }
                    if (Math.random() < 0.5) {
                        rings.push({ x: startX + 140, y: rawHillY(startX + 140) - 125, taken: false });
                    }
                    nextChunkX += 340 + Math.random() * 140;
                }
            }
        }

        function reset(mode = 'idle') {
            state = mode;
            worldX = 0;
            speed = 325;
            score = 0;
            trickPoints = 0;
            runCoins = 0;
            holding = false;
            combo = 1;
            comboTimer = 0;
            boostTimer = 0;
            shieldOrb = true; // Start with 1 protective aurora shield!
            chasms = [];
            rails = [];
            totems = [];
            coins = [];
            rings = [];
            shields = [];
            nextChunkX = 680;
            const sy = rawHillY(220);
            player = {
                screenX: 220,
                y: sy - 16,
                vy: 0,
                angle: Math.atan(hillSlope(220)),
                grounded: true,
                grinding: false,
                coyote: 0,
                jumpBuf: 0,
                flipAccum: 0,
                flipsThisJump: 0,
                squash: 1
            };
            scarf = Array.from({ length: 12 }, (_, i) => ({ x: 220 - i * 8, y: sy - 18 }));
            spawnChunksAhead();
            FX.clear();
            api.setExtra('Combo', '1x', false);
            api.setSpecialBtn(null);
            api.updateHUD(0, getBest('orbit'));
        }

        function triggerJump() {
            if (state !== 'playing') return;
            player.jumpBuf = 0.14;
            holding = true;
        }

        function executeJump() {
            const slope = hillSlope(worldX + player.screenX);
            player.vy = -555 + Math.min(0, slope * 135);
            player.grounded = false;
            player.grinding = false;
            player.coyote = 0;
            player.jumpBuf = 0;
            player.flipAccum = 0;
            player.flipsThisJump = 0;
            player.squash = 1.28;
            SFX.jump();
            FX.burst(player.screenX, player.y + 12, '#fde68a', 9, 150, 3.8);
        }

        function update(dt) {
            timeOfDay = (timeOfDay + dt * 0.032) % SKY_THEMES.length;

            // Ambient petals
            for (const p of petals) {
                p.x += (p.vx - speed * 0.25) * dt;
                p.y += p.vy * dt;
                if (p.x < -10) { p.x = W + 10; p.y = Math.random() * H * 0.85; }
                if (p.y > H + 10) { p.y = -10; p.x = Math.random() * W; }
            }

            if (state === 'paused' || state === 'gameover') return;

            const isDemo = state === 'idle';
            if (isDemo) {
                // Smooth AI demo surf behind the title card
                const aheadX = worldX + player.screenX + 95;
                const chasmSoon = isInChasm(aheadX) || isInChasm(aheadX + 50);
                const totemSoon = totems.some(t => !t.smashed && t.x > worldX + player.screenX + 35 && t.x < worldX + player.screenX + 125);
                if (player.grounded && (chasmSoon || totemSoon)) executeJump();
                holding = !player.grounded && player.vy < 140 && Math.abs(player.flipAccum) < Math.PI * 1.95;
            }

            const targetSpeed = Math.min(620, 330 + worldX * 0.012) + (boostTimer > 0 ? 155 : 0);
            speed = lerp(speed, targetSpeed, Math.min(1, dt * 3.5));
            worldX += speed * dt;
            spawnChunksAhead();

            if (boostTimer > 0) boostTimer = Math.max(0, boostTimer - dt);
            if (comboTimer > 0) {
                comboTimer -= dt;
                if (comboTimer <= 0) combo = 1;
            }

            if (player.coyote > 0) player.coyote -= dt;
            if (player.jumpBuf > 0) player.jumpBuf -= dt;
            player.squash = lerp(player.squash, 1, Math.min(1, dt * 11));

            const pxWorld = worldX + player.screenX;
            const prevY = player.y;

            if ((player.grounded || player.grinding || player.coyote > 0) && player.jumpBuf > 0) {
                executeJump();
            }

            if (player.grounded) {
                const chasm = isInChasm(pxWorld);
                if (chasm) {
                    player.grounded = false;
                    player.coyote = 0.14;
                } else {
                    const gy = rawHillY(pxWorld);
                    player.y = gy - 16;
                    player.vy = 0;
                    const targetA = Math.atan(hillSlope(pxWorld));
                    player.angle = lerp(player.angle, targetA, Math.min(1, dt * 14));
                    if (Math.random() < dt * 35) {
                        FX.particles.push({
                            x: player.screenX - 10,
                            y: player.y + 13,
                            vx: -speed * 0.22 - Math.random() * 40,
                            vy: -18 - Math.random() * 25,
                            size: boostTimer > 0 ? 4.2 : 2.8,
                            color: boostTimer > 0 ? '#38bdf8' : 'rgba(255,255,255,0.75)',
                            life: 0.28,
                            maxLife: 0.28,
                            gravity: 90
                        });
                    }
                }
            } else {
                // Airborne or Grinding
                player.vy += 1080 * dt;
                player.y += player.vy * dt;

                // Check Rail Grind!
                let onRail = false;
                if (player.vy >= -20) {
                    for (const rl of rails) {
                        if (pxWorld >= rl.x1 && pxWorld <= rl.x2) {
                            const t = (pxWorld - rl.x1) / (rl.x2 - rl.x1);
                            const ry = lerp(rl.y1, rl.y2, t);
                            if (prevY <= ry - 6 && player.y >= ry - 20) {
                                if (!player.grinding) {
                                    SFX.chime(Math.min(10, combo + 2), 0.11);
                                    if (!isDemo) {
                                        trickPoints += 45 * combo;
                                        combo = Math.min(8, combo + 1);
                                        comboTimer = 4.2;
                                        FX.popup(player.screenX, ry - 48, `⚡ RAIL GRIND x${combo}!`, '#38bdf8', 19);
                                    }
                                }
                                player.y = ry - 15;
                                player.vy = 0;
                                player.grinding = true;
                                player.coyote = 0.14;
                                player.angle = Math.atan2(rl.y2 - rl.y1, rl.x2 - rl.x1);
                                onRail = true;
                                if (!isDemo) trickPoints += dt * 45 * combo;
                                if (Math.random() < dt * 55) {
                                    FX.burst(player.screenX - 6, ry, '#fde047', 1, 140, 2.8);
                                }
                                break;
                            }
                        }
                    }
                }
                if (!onRail) {
                    player.grinding = false;
                    // Backflip rotation while holding!
                    if (holding) {
                        const spin = -6.9 * dt;
                        player.angle += spin;
                        player.flipAccum += Math.abs(spin);
                        if (player.flipAccum >= Math.PI * 1.88) {
                            player.flipAccum -= Math.PI * 2;
                            player.flipsThisJump++;
                            if (!isDemo) {
                                SFX.perfect(player.flipsThisJump + combo);
                                FX.ring(player.screenX, player.y, '#fde047', 66, 3.5);
                                FX.popup(player.screenX, player.y - 44, player.flipsThisJump > 1 ? `🔥 ${player.flipsThisJump}X BACKFLIP!` : '✨ BACKFLIP!', '#fde047', 21);
                            }
                        }
                    } else {
                        // Gentle auto-level toward slope when not holding
                        const slopeA = Math.atan(hillSlope(pxWorld));
                        const norm = ((player.angle - slopeA + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
                        player.angle -= norm * Math.min(1, dt * 4.5);
                    }

                    // Landing check
                    const chasm = isInChasm(pxWorld);
                    if (!chasm) {
                        const gy = rawHillY(pxWorld);
                        if (player.y >= gy - 16) {
                            const slopeA = Math.atan(hillSlope(pxWorld));
                            const diff = Math.abs((((player.angle - slopeA) + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
                            // Forgiving crash angle: only crash if upside-down while attempting a mid-flip
                            if (!isDemo && diff > 1.72 && holding) {
                                crash('Wiped out mid-backflip! Release early to stick the landing.');
                                return;
                            }
                            player.y = gy - 16;
                            player.vy = 0;
                            player.grounded = true;
                            player.angle = slopeA;
                            player.squash = 0.72;
                            FX.burst(player.screenX, gy, '#f8fafc', 10, 140, 3.4);
                            if (player.flipsThisJump > 0 && !isDemo) {
                                const pts = 120 * player.flipsThisJump * combo;
                                trickPoints += pts;
                                combo = Math.min(8, combo + player.flipsThisJump);
                                comboTimer = 4.6;
                                boostTimer = Math.max(boostTimer, 2.8);
                                SFX.perfect(combo + 2);
                                FX.ring(player.screenX, player.y, '#38bdf8', 84, 4);
                                FX.popup(player.screenX, player.y - 50, `🚀 BOOST +${pts}!`, '#38bdf8', 22);
                                FX.bump(5, 0.02);
                            }
                            player.flipsThisJump = 0;
                            player.flipAccum = 0;
                        }
                    } else if (player.y > H + 60) {
                        if (isDemo) { reset('idle'); return; }
                        crash('Fell into a glowing alpine chasm!');
                        return;
                    }
                }
            }

            // Collect Coins
            for (const c of coins) {
                if (c.taken) continue;
                const sx = c.x - worldX;
                const dx = sx - player.screenX;
                const dy = c.y - player.y;
                if (dx * dx + dy * dy < 34 * 34) {
                    c.taken = true;
                    if (!isDemo) {
                        runCoins += 2;
                        trickPoints += 20 * combo;
                        SFX.coin();
                        FX.burst(sx, c.y, '#fde047', 7, 130, 3);
                    }
                }
            }

            // Boost Rings
            for (const rg of rings) {
                if (rg.taken) continue;
                const sx = rg.x - worldX;
                const dx = sx - player.screenX;
                const dy = rg.y - player.y;
                if (dx * dx + dy * dy < 44 * 44) {
                    rg.taken = true;
                    boostTimer = Math.max(boostTimer, 3.2);
                    player.vy = Math.min(player.vy, -240);
                    if (!isDemo) {
                        trickPoints += 150 * combo;
                        combo = Math.min(8, combo + 1);
                        comboTimer = 4.5;
                        SFX.fanfare();
                        FX.ring(sx, rg.y, '#4ade80', 95, 4.5);
                        FX.popup(sx, rg.y - 34, `🌟 WARP RING +${150 * combo}!`, '#4ade80', 21);
                    }
                }
            }

            // Shield Orbs
            for (const sh of shields) {
                if (sh.taken) continue;
                const sx = sh.x - worldX;
                const dx = sx - player.screenX;
                const dy = sh.y - player.y;
                if (dx * dx + dy * dy < 36 * 36) {
                    sh.taken = true;
                    shieldOrb = true;
                    if (!isDemo) {
                        SFX.perfect(4);
                        FX.ring(sx, sh.y, '#38bdf8', 60, 3.5);
                        FX.popup(sx, sh.y - 26, '🛡️ AURORA SHIELD!', '#7dd3fc', 19);
                    }
                }
            }

            // Crystal Totems
            for (const tm of totems) {
                if (tm.smashed) continue;
                const sx = tm.x - worldX;
                const gy = rawHillY(tm.x);
                if (Math.abs(sx - player.screenX) < 25 && player.y + 12 > gy - tm.h && player.y - 12 < gy) {
                    if (boostTimer > 0 || isDemo) {
                        tm.smashed = true;
                        if (!isDemo) {
                            trickPoints += 140 * combo;
                            SFX.blast();
                            FX.burst(sx, gy - tm.h * 0.5, '#38bdf8', 18, 260, 4.5);
                            FX.popup(sx, gy - tm.h - 22, `💥 SMASH +${140 * combo}!`, '#38bdf8', 21);
                            FX.bump(7, 0.03);
                        }
                    } else if (shieldOrb) {
                        tm.smashed = true;
                        shieldOrb = false;
                        boostTimer = Math.max(boostTimer, 1.2);
                        SFX.blast();
                        FX.ring(player.screenX, player.y, '#7dd3fc', 88, 4.5);
                        FX.burst(sx, gy - tm.h * 0.5, '#7dd3fc', 18, 260, 4.5);
                        FX.popup(player.screenX, player.y - 46, '🛡️ SHIELD SAVED!', '#7dd3fc', 21);
                        FX.bump(7, 0.03);
                    } else {
                        crash('Hit a Crystal Totem! Jump over it or smash it while Boosting.');
                        return;
                    }
                }
            }

            // Update Scarf Ribbon
            scarf[0].x = player.screenX - Math.cos(player.angle) * 10;
            scarf[0].y = player.y - Math.sin(player.angle) * 10 - 6;
            for (let i = 1; i < scarf.length; i++) {
                scarf[i].x = lerp(scarf[i].x - speed * dt * 0.36, scarf[i - 1].x - 7, Math.min(1, dt * 18));
                scarf[i].y = lerp(scarf[i].y + Math.sin(timeOfDay * 40 + i * 0.8) * 18 * dt, scarf[i - 1].y, Math.min(1, dt * 16));
            }

            // Prune old entities
            const cut = worldX - 240;
            if (chasms.length > 8) chasms = chasms.filter(c => c.x + c.w > cut);
            if (rails.length > 10) rails = rails.filter(r => r.x2 > cut);
            if (totems.length > 12) totems = totems.filter(t => t.x > cut);
            if (coins.length > 40) coins = coins.filter(c => !c.taken && c.x > cut);
            if (rings.length > 10) rings = rings.filter(r => !r.taken && r.x > cut);
            if (shields.length > 8) shields = shields.filter(s => !s.taken && s.x > cut);

            if (!isDemo) {
                score = Math.floor(worldX * 0.14 + trickPoints);
                api.updateHUD(score, Math.max(score, getBest('orbit')));
                api.setExtra(
                    boostTimer > 0 ? 'Boost' : (shieldOrb ? 'Shield' : 'Combo'),
                    boostTimer > 0 ? `${boostTimer.toFixed(1)}s ⚡` : (shieldOrb ? `🛡️ ${combo}x` : `${combo}x`),
                    true
                );
            }
        }

        function crash(reason) {
            state = 'gameover';
            SFX.crash();
            FX.bump(11, 0.04);
            FX.burst(player.screenX, player.y, '#fb923c', 26, 300, 5);
            const totalCoins = Math.max(4, Math.floor(runCoins + score * 0.03));
            api.finishGame('orbit', score, totalCoins, reason);
        }

        function draw(ctx) {
            const idx0 = Math.floor(timeOfDay) % SKY_THEMES.length;
            const idx1 = (idx0 + 1) % SKY_THEMES.length;
            const blend = timeOfDay - Math.floor(timeOfDay);
            const t0 = SKY_THEMES[idx0];
            const t1 = SKY_THEMES[idx1];

            // Smooth Sky Gradient
            const sky = ctx.createLinearGradient(0, 0, 0, H);
            sky.addColorStop(0, lerpColor(t0.top, t1.top, blend));
            sky.addColorStop(0.55, lerpColor(t0.mid, t1.mid, blend));
            sky.addColorStop(1, lerpColor(t0.bot, t1.bot, blend));
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, W, H);

            // Twinkling Stars
            for (const s of stars) {
                const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(timeOfDay * 18 + s.tw));
                ctx.fillStyle = `rgba(255,255,255,${a})`;
                ctx.beginPath();
                ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                ctx.fill();
            }

            // Aurora Borealis Luminous Ribbon during twilight/night
            ctx.save();
            ctx.globalAlpha = 0.24 + 0.18 * Math.sin(timeOfDay * Math.PI);
            const aur = ctx.createLinearGradient(0, 40, W, 190);
            aur.addColorStop(0, 'rgba(52, 211, 153, 0)');
            aur.addColorStop(0.35, 'rgba(52, 211, 153, 0.7)');
            aur.addColorStop(0.65, 'rgba(56, 189, 248, 0.75)');
            aur.addColorStop(1, 'rgba(167, 139, 250, 0)');
            ctx.strokeStyle = aur;
            ctx.lineWidth = 34;
            ctx.lineCap = 'round';
            ctx.beginPath();
            for (let x = 0; x <= W; x += 48) {
                const ay = 104 + Math.sin(x * 0.008 + timeOfDay * 6) * 28 + Math.cos(x * 0.004 - timeOfDay * 3) * 14;
                if (x === 0) ctx.moveTo(x, ay);
                else ctx.lineTo(x, ay);
            }
            ctx.stroke();
            ctx.restore();

            // Luminous Sun / Moon Disk with atmospheric halo
            const orbX = W * 0.74;
            const orbY = 128 + Math.sin(timeOfDay * Math.PI * 0.5) * 28;
            const halo = ctx.createRadialGradient(orbX, orbY, 14, orbX, orbY, 145);
            halo.addColorStop(0, 'rgba(255, 248, 220, 0.92)');
            halo.addColorStop(0.32, 'rgba(253, 186, 116, 0.35)');
            halo.addColorStop(1, 'rgba(253, 186, 116, 0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(orbX, orbY, 145, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fffbeb';
            ctx.beginPath();
            ctx.arc(orbX, orbY, 34, 0, Math.PI * 2);
            ctx.fill();

            // Distant Parallax Mountain Ranges (2 layers)
            for (let layer = 0; layer < 2; layer++) {
                const par = layer === 0 ? 0.12 : 0.28;
                const base = layer === 0 ? 330 : 390;
                ctx.fillStyle = layer === 0 ? 'rgba(15, 23, 52, 0.38)' : 'rgba(15, 20, 48, 0.62)';
                ctx.beginPath();
                ctx.moveTo(0, H);
                for (let x = 0; x <= W; x += 24) {
                    const wx = x + worldX * par;
                    const y = base - Math.abs(Math.sin(wx * 0.0022 + layer * 2.1)) * (layer === 0 ? 135 : 92)
                        - Math.sin(wx * 0.0054) * 24;
                    ctx.lineTo(x, y);
                }
                ctx.lineTo(W, H);
                ctx.closePath();
                ctx.fill();
            }

            // Drifting ambient petals / snow
            ctx.fillStyle = 'rgba(255, 244, 224, 0.58)';
            for (const p of petals) {
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2);
                ctx.fill();
            }

            // Foreground Slopes (split cleanly around glowing chasms!)
            const hillColor = lerpColor(t0.hill, t1.hill, blend);
            ctx.lineWidth = 4;
            let drawingSegment = false;
            let segStart = 0;
            const strokePts = [];
            for (let sx = -12; sx <= W + 16; sx += 12) {
                const wx = worldX + sx;
                const inGap = !!isInChasm(wx);
                if (!inGap) {
                    const gy = rawHillY(wx);
                    if (!drawingSegment) {
                        ctx.beginPath();
                        ctx.moveTo(sx, H + 10);
                        ctx.lineTo(sx, gy);
                        drawingSegment = true;
                        segStart = sx;
                        strokePts.length = 0;
                    } else {
                        ctx.lineTo(sx, gy);
                    }
                    strokePts.push([sx, gy]);
                } else if (drawingSegment) {
                    ctx.lineTo(sx - 12, H + 10);
                    ctx.closePath();
                    ctx.fillStyle = hillColor;
                    ctx.fill();
                    // Snow / Neon Crest Line
                    ctx.beginPath();
                    strokePts.forEach((pt, i) => i === 0 ? ctx.moveTo(pt[0], pt[1]) : ctx.lineTo(pt[0], pt[1]));
                    ctx.strokeStyle = t0.snow;
                    ctx.stroke();
                    drawingSegment = false;
                }
            }
            if (drawingSegment) {
                ctx.lineTo(W + 16, H + 10);
                ctx.closePath();
                ctx.fillStyle = hillColor;
                ctx.fill();
                ctx.beginPath();
                strokePts.forEach((pt, i) => i === 0 ? ctx.moveTo(pt[0], pt[1]) : ctx.lineTo(pt[0], pt[1]));
                ctx.strokeStyle = t0.snow;
                ctx.stroke();
            }

            // Chasm Warning Beacons
            for (const c of chasms) {
                const sx = c.x - worldX;
                if (sx > -40 && sx < W + 40) {
                    const gy = rawHillY(c.x - 6);
                    ctx.strokeStyle = '#38bdf8';
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.moveTo(sx - 8, gy);
                    ctx.lineTo(sx - 8, gy - 32);
                    ctx.stroke();
                    ctx.fillStyle = '#38bdf8';
                    ctx.beginPath();
                    ctx.arc(sx - 8, gy - 35, 5, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            // Neon Sky Rails
            for (const rl of rails) {
                const x1 = rl.x1 - worldX;
                const x2 = rl.x2 - worldX;
                if (x2 < -20 || x1 > W + 20) continue;
                ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(x1 + 14, rl.y1);
                ctx.lineTo(x1 + 14, rawHillY(rl.x1 + 14));
                ctx.moveTo(x2 - 14, rl.y2);
                ctx.lineTo(x2 - 14, rawHillY(rl.x2 - 14));
                ctx.stroke();

                ctx.save();
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 6;
                ctx.lineCap = 'round';
                ctx.shadowColor = '#38bdf8';
                ctx.shadowBlur = 14;
                ctx.beginPath();
                ctx.moveTo(x1, rl.y1);
                ctx.lineTo(x2, rl.y2);
                ctx.stroke();
                ctx.strokeStyle = '#e0f2fe';
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.restore();
            }

            // Crystal Totems
            for (const tm of totems) {
                if (tm.smashed) continue;
                const sx = tm.x - worldX;
                if (sx < -40 || sx > W + 40) continue;
                const gy = rawHillY(tm.x);
                ctx.save();
                ctx.fillStyle = boostTimer > 0 ? '#38bdf8' : '#f43f5e';
                ctx.shadowColor = boostTimer > 0 ? '#38bdf8' : '#fb7185';
                ctx.shadowBlur = 14;
                ctx.beginPath();
                ctx.moveTo(sx, gy - tm.h);
                ctx.lineTo(sx + 16, gy - tm.h * 0.35);
                ctx.lineTo(sx + 12, gy + 4);
                ctx.lineTo(sx - 12, gy + 4);
                ctx.lineTo(sx - 16, gy - tm.h * 0.35);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = 'rgba(255,255,255,0.4)';
                ctx.beginPath();
                ctx.moveTo(sx, gy - tm.h);
                ctx.lineTo(sx + 5, gy - tm.h * 0.3);
                ctx.lineTo(sx - 7, gy - tm.h * 0.3);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            }

            // Boost Rings
            for (const rg of rings) {
                if (rg.taken) continue;
                const sx = rg.x - worldX;
                if (sx < -60 || sx > W + 60) continue;
                ctx.save();
                ctx.strokeStyle = '#4ade80';
                ctx.lineWidth = 5;
                ctx.shadowColor = '#4ade80';
                ctx.shadowBlur = 16;
                ctx.beginPath();
                ctx.ellipse(sx, rg.y, 16, 36, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }

            // Shield Pickup Orbs
            for (const sh of shields) {
                if (sh.taken) continue;
                const sx = sh.x - worldX;
                if (sx < -30 || sx > W + 30) continue;
                ctx.save();
                ctx.strokeStyle = '#7dd3fc';
                ctx.lineWidth = 3;
                ctx.shadowColor = '#38bdf8';
                ctx.shadowBlur = 14;
                ctx.beginPath();
                ctx.arc(sx, sh.y, 13, 0, Math.PI * 2);
                ctx.stroke();
                ctx.fillStyle = 'rgba(56, 189, 248, 0.32)';
                ctx.fill();
                ctx.fillStyle = '#e0f2fe';
                ctx.font = '800 12px Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('🛡️', sx, sh.y + 1);
                ctx.restore();
            }

            // Star Coins
            for (const c of coins) {
                if (c.taken) continue;
                const sx = c.x - worldX;
                if (sx < -24 || sx > W + 24) continue;
                ctx.save();
                ctx.fillStyle = '#fde047';
                ctx.shadowColor = '#f59e0b';
                ctx.shadowBlur = 10;
                ctx.beginPath();
                ctx.arc(sx, c.y, 9, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#fffbeb';
                ctx.beginPath();
                ctx.arc(sx - 2.5, c.y - 2.5, 3, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            // Fluttering Scarf Trail (matches equipped Cube Skin!)
            const orbSk = (window.CubeSkin && window.CubeSkin.isCustom()) ? window.CubeSkin.getPalette() : null;
            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.strokeStyle = orbSk ? orbSk.border : (boostTimer > 0 ? '#38bdf8' : '#fb7185');
            ctx.lineWidth = 6;
            ctx.shadowColor = orbSk ? orbSk.glow : (boostTimer > 0 ? '#38bdf8' : '#f43f5e');
            ctx.shadowBlur = 12;
            ctx.beginPath();
            scarf.forEach((pt, i) => i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
            ctx.stroke();
            ctx.restore();

            // Hoverboard Cube Hero
            ctx.save();
            ctx.translate(player.screenX, player.y);
            ctx.rotate(player.angle);
            ctx.scale(2 - player.squash, player.squash);
            if (boostTimer > 0 || shieldOrb) {
                ctx.strokeStyle = boostTimer > 0 ? 'rgba(56, 189, 248, 0.92)' : 'rgba(125, 211, 252, 0.58)';
                ctx.lineWidth = boostTimer > 0 ? 3.5 : 2.2;
                ctx.shadowColor = '#38bdf8';
                ctx.shadowBlur = boostTimer > 0 ? 18 : 10;
                ctx.beginPath();
                ctx.arc(0, -2, 28, 0, Math.PI * 2);
                ctx.stroke();
            }
            // Hoverboard deck
            ctx.fillStyle = '#f8fafc';
            roundRectPath(ctx, -20, 8, 40, 7, 4);
            ctx.fill();
            ctx.fillStyle = orbSk ? orbSk.primary : '#38bdf8';
            ctx.fillRect(-14, 14, 28, 3);
            // Cube surfer body
            if (orbSk && window.CubeSkin) {
                window.CubeSkin.drawCube2D(ctx, 0, -4, 24, { grid: 2, radius: 5, lineWidth: 1.8 });
            } else {
                const bodyGrad = ctx.createLinearGradient(-12, -16, 12, 8);
                bodyGrad.addColorStop(0, '#38bdf8');
                bodyGrad.addColorStop(1, '#6366f1');
                ctx.fillStyle = bodyGrad;
                roundRectPath(ctx, -12, -16, 24, 24, 6);
                ctx.fill();
                ctx.strokeStyle = 'rgba(255,255,255,0.65)';
                ctx.lineWidth = 1.6;
                ctx.stroke();
            }
            // Expressive visor eyes
            ctx.fillStyle = '#0f172a';
            roundRectPath(ctx, -3, -11, 13, 8, 3);
            ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.fillRect(1, -9, 3, 4);
            ctx.fillRect(6, -9, 3, 4);
            ctx.restore();
        }

        return {
            init() { reset('idle'); },
            start() { reset('playing'); },
            pause(p) { if (state === 'playing' && p) state = 'paused'; else if (state === 'paused' && !p) state = 'playing'; },
            update,
            draw,
            onPointerDown() { triggerJump(); },
            onPointerUp() { holding = false; },
            onKeyDown(code) { if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') triggerJump(); },
            onKeyUp(code) { if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') holding = false; }
        };
    }

    // =========================================================================
    // 5. GAME 2: PRISM BREAKER DX (LUMINOUS BALLZ + LASERS + CHAIN BOMBS)
    // =========================================================================
    function createPrismGame(api) {
        const COLS = 8;
        const ROWS = 7;
        const BOARD_X = 140;
        const BOARD_W = 680;
        const CELL_W = BOARD_W / COLS;
        const CELL_H = 54;
        const TOP_Y = 26;
        const FLOOR_Y = TOP_Y + ROWS * CELL_H + 132;

        let state = 'idle';
        let phase = 'aim'; // 'aim' | 'shoot'
        let round = 1;
        let ballCount = 2;
        let pendingExtraBalls = 0;
        let launchX = W / 2;
        let nextLaunchX = null;
        let aimAngle = -Math.PI / 2;
        let dragging = false;
        let blocks = [];
        let pickups = [];
        let balls = [];
        let lasers = [];
        let fireQueue = 0;
        let fireTimer = 0;
        let fastForward = false;
        let hitCombo = 0;
        let runCoins = 0;

        function blockColor(hp) {
            const hue = (195 + hp * 17) % 360;
            return { fill: `hsl(${hue}, 82%, 52%)`, glow: `hsl(${hue}, 95%, 64%)`, dark: `hsl(${hue}, 70%, 34%)` };
        }

        function spawnRow() {
            // Shift everything down 1 row
            for (const b of blocks) b.row++;
            for (const p of pickups) p.row++;
            // Check lose condition
            if (blocks.some(b => b.row >= ROWS)) {
                state = 'gameover';
                SFX.crash();
                api.setSpecialBtn(null);
                api.finishGame('prism', round, Math.max(5, runCoins + round * 4), `Prisms reached the barrier on Round ${round}!`);
                return false;
            }
            const used = new Set();
            // Always guarantee at least one +1 Ball orb
            const ballCol = Math.floor(Math.random() * COLS);
            used.add(ballCol);
            pickups.push({ col: ballCol, row: 0, type: 'ball', used: false });

            // Optional laser trigger crystal
            if (round >= 2 && Math.random() < 0.55) {
                let lc = Math.floor(Math.random() * COLS);
                while (used.has(lc)) lc = (lc + 1) % COLS;
                used.add(lc);
                pickups.push({ col: lc, row: 0, type: Math.random() < 0.55 ? 'laserH' : 'laserV', used: false });
            }

            const count = Math.min(COLS - 2, 3 + Math.floor(Math.random() * 3) + (round > 8 ? 1 : 0));
            for (let i = 0; i < count; i++) {
                let c = Math.floor(Math.random() * COLS);
                let tries = 0;
                while (used.has(c) && tries++ < 12) c = (c + 1) % COLS;
                if (used.has(c)) continue;
                used.add(c);
                const isBomb = round >= 3 && Math.random() < 0.14;
                const isHeavy = Math.random() < 0.22;
                const hp = Math.max(1, round * (isHeavy ? 2 : 1));
                blocks.push({
                    col: c,
                    row: 0,
                    hp,
                    maxHp: hp,
                    kind: isBomb ? 'bomb' : 'rect',
                    flash: 0
                });
            }
            return true;
        }

        function reset(mode = 'idle') {
            state = mode;
            phase = 'aim';
            round = 1;
            ballCount = 2;
            pendingExtraBalls = 0;
            launchX = W / 2;
            nextLaunchX = null;
            aimAngle = -Math.PI / 2 + 0.18;
            dragging = false;
            blocks = [];
            pickups = [];
            balls = [];
            lasers = [];
            fireQueue = 0;
            fireTimer = 0;
            fastForward = false;
            hitCombo = 0;
            runCoins = 0;
            FX.clear();
            spawnRow();
            spawnRow();
            api.setExtra('Balls', `${ballCount} ⚪`, true);
            api.setSpecialBtn(null);
            api.updateHUD(round, getBest('prism'));
        }

        function fireVolley() {
            if (state !== 'playing' || phase !== 'aim') return;
            phase = 'shoot';
            fireQueue = ballCount;
            fireTimer = 0;
            nextLaunchX = null;
            fastForward = false;
            hitCombo = 0;
            SFX.jump();
            api.setSpecialBtn('⚡ 3× Fast', () => {
                fastForward = true;
                api.setSpecialBtn('⚡ Turbo ON', null);
            });
        }

        function damageBlock(b, amt) {
            b.hp -= amt;
            b.flash = 0.14;
            hitCombo++;
            if (hitCombo % 2 === 1) SFX.chime(Math.min(12, Math.floor(hitCombo / 2) % 11), 0.075);
            if (b.hp <= 0) {
                const bx = BOARD_X + (b.col + 0.5) * CELL_W;
                const by = TOP_Y + (b.row + 0.5) * CELL_H;
                const col = blockColor(b.maxHp).glow;
                FX.burst(bx, by, col, 14, 240, 4.5);
                runCoins += 1;
                if (b.kind === 'bomb') {
                    SFX.blast();
                    FX.ring(bx, by, '#fb923c', 125, 5);
                    FX.popup(bx, by, '💥 CHAIN BLAST!', '#fde047', 19);
                    FX.bump(8, 0.025);
                    for (const nb of blocks) {
                        if (nb !== b && nb.hp > 0 && Math.abs(nb.col - b.col) <= 1 && Math.abs(nb.row - b.row) <= 1) {
                            nb.hp -= Math.max(2, Math.ceil(round * 1.4));
                            nb.flash = 0.22;
                        }
                    }
                }
            }
        }

        function updateAim(pt) {
            const dx = pt.x - launchX;
            const dy = pt.y - FLOOR_Y;
            if (dy < -24) {
                aimAngle = clamp(Math.atan2(dy, dx), -Math.PI + 0.17, -0.17);
            }
        }

        function update(dt) {
            if (state === 'paused' || state === 'gameover') return;
            if (state === 'idle') {
                aimAngle = -Math.PI / 2 + Math.sin(performance.now() * 0.0018) * 0.58;
                return;
            }

            for (const b of blocks) if (b.flash > 0) b.flash = Math.max(0, b.flash - dt);
            for (let i = lasers.length - 1; i >= 0; i--) {
                lasers[i].life -= dt;
                if (lasers[i].life <= 0) lasers.splice(i, 1);
            }

            if (phase === 'shoot') {
                const mult = fastForward ? 3 : 1;
                const stepDt = (dt * mult) / 6;

                for (let sub = 0; sub < 6; sub++) {
                    if (fireQueue > 0) {
                        fireTimer -= stepDt;
                        if (fireTimer <= 0) {
                            fireQueue--;
                            fireTimer = 0.055;
                            const spd = 760;
                            balls.push({
                                x: launchX,
                                y: FLOOR_Y - 10,
                                vx: Math.cos(aimAngle) * spd,
                                vy: Math.sin(aimAngle) * spd,
                                trail: []
                            });
                        }
                    }

                    for (let i = balls.length - 1; i >= 0; i--) {
                        const bl = balls[i];
                        bl.x += bl.vx * stepDt;
                        bl.y += bl.vy * stepDt;
                        if (sub === 0) {
                            bl.trail.push([bl.x, bl.y]);
                            if (bl.trail.length > 7) bl.trail.shift();
                        }

                        // Wall collisions
                        if (bl.x < BOARD_X + 8) { bl.x = BOARD_X + 8; bl.vx = Math.abs(bl.vx); SFX.pop(1); }
                        if (bl.x > BOARD_X + BOARD_W - 8) { bl.x = BOARD_X + BOARD_W - 8; bl.vx = -Math.abs(bl.vx); SFX.pop(1); }
                        if (bl.y < TOP_Y + 8) { bl.y = TOP_Y + 8; bl.vy = Math.abs(bl.vy); SFX.pop(3); }

                        // Prevent flat infinite horizontal loops
                        if (Math.abs(bl.vy) < 42) bl.vy = bl.vy < 0 ? -65 : 65;

                        // Pickup collisions
                        for (const pk of pickups) {
                            if (pk.used) continue;
                            const px = BOARD_X + (pk.col + 0.5) * CELL_W;
                            const py = TOP_Y + (pk.row + 0.5) * CELL_H;
                            const dx = bl.x - px;
                            const dy = bl.y - py;
                            if (dx * dx + dy * dy < 24 * 24) {
                                if (pk.type === 'ball') {
                                    pk.used = true;
                                    pendingExtraBalls++;
                                    SFX.coin();
                                    FX.ring(px, py, '#38bdf8', 46, 3);
                                    FX.popup(px, py - 12, '+1 BALL!', '#7dd3fc', 16);
                                } else {
                                    pk.hitThisTurn = true;
                                    if (!pk.cd || pk.cd <= 0) {
                                        pk.cd = 0.08;
                                        SFX.perfect(6);
                                        if (pk.type === 'laserH') {
                                            lasers.push({ x1: BOARD_X, y1: py, x2: BOARD_X + BOARD_W, y2: py, life: 0.22, color: '#38bdf8' });
                                            for (const b of blocks) if (b.hp > 0 && b.row === pk.row) damageBlock(b, 1);
                                        } else {
                                            lasers.push({ x1: px, y1: TOP_Y, x2: px, y2: FLOOR_Y, life: 0.22, color: '#a78bfa' });
                                            for (const b of blocks) if (b.hp > 0 && b.col === pk.col) damageBlock(b, 1);
                                        }
                                    }
                                }
                            }
                        }

                        // Block collisions
                        for (const b of blocks) {
                            if (b.hp <= 0) continue;
                            const bx = BOARD_X + b.col * CELL_W + 4;
                            const by = TOP_Y + b.row * CELL_H + 4;
                            const bw = CELL_W - 8;
                            const bh = CELL_H - 8;
                            const cx = clamp(bl.x, bx, bx + bw);
                            const cy = clamp(bl.y, by, by + bh);
                            const dx = bl.x - cx;
                            const dy = bl.y - cy;
                            if (dx * dx + dy * dy <= 64) {
                                if (Math.abs(dx) > Math.abs(dy)) bl.vx = dx >= 0 ? Math.abs(bl.vx) : -Math.abs(bl.vx);
                                else bl.vy = dy >= 0 ? Math.abs(bl.vy) : -Math.abs(bl.vy);
                                damageBlock(b, 1);
                                break;
                            }
                        }

                        // Floor return
                        if (bl.y >= FLOOR_Y) {
                            if (nextLaunchX === null) nextLaunchX = clamp(bl.x, BOARD_X + 24, BOARD_X + BOARD_W - 24);
                            balls.splice(i, 1);
                        }
                    }
                    for (const pk of pickups) if (pk.cd > 0) pk.cd -= stepDt;
                    blocks = blocks.filter(b => b.hp > 0);
                }

                // End of volley!
                if (fireQueue === 0 && balls.length === 0) {
                    pickups = pickups.filter(pk => !pk.used && !pk.hitThisTurn);
                    if (nextLaunchX !== null) launchX = nextLaunchX;
                    ballCount += pendingExtraBalls;
                    pendingExtraBalls = 0;
                    round++;
                    phase = 'aim';
                    fastForward = false;
                    api.setSpecialBtn(null);
                    if (blocks.length === 0) {
                        SFX.fanfare();
                        runCoins += 10;
                        FX.popup(W / 2, H / 2 - 40, '✨ PERFECT CLEAR +10 💰!', '#fde047', 26);
                    }
                    api.setExtra('Balls', `${ballCount} ⚪`, true);
                    api.updateHUD(round, Math.max(round, getBest('prism')));
                    spawnRow();
                }
            }
        }

        function draw(ctx) {
            // Deep obsidian prism backdrop
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#070b1a');
            bg.addColorStop(1, '#0e172a');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);

            // Arena glass frame
            ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
            roundRectPath(ctx, BOARD_X, TOP_Y, BOARD_W, FLOOR_Y - TOP_Y + 14, 18);
            ctx.fill();
            ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Subtle grid
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
            ctx.lineWidth = 1;
            for (let c = 1; c < COLS; c++) {
                ctx.beginPath();
                ctx.moveTo(BOARD_X + c * CELL_W, TOP_Y);
                ctx.lineTo(BOARD_X + c * CELL_W, FLOOR_Y);
                ctx.stroke();
            }

            // Danger line near floor
            ctx.strokeStyle = 'rgba(244, 63, 94, 0.42)';
            ctx.setLineDash([7, 7]);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(BOARD_X + 8, TOP_Y + ROWS * CELL_H);
            ctx.lineTo(BOARD_X + BOARD_W - 8, TOP_Y + ROWS * CELL_H);
            ctx.stroke();
            ctx.setLineDash([]);

            // Pickups
            const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.006);
            for (const pk of pickups) {
                if (pk.used) continue;
                const px = BOARD_X + (pk.col + 0.5) * CELL_W;
                const py = TOP_Y + (pk.row + 0.5) * CELL_H;
                ctx.save();
                if (pk.type === 'ball') {
                    ctx.strokeStyle = '#38bdf8';
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.arc(px, py, 14 + pulse * 3, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.fillStyle = '#e0f2fe';
                    ctx.beginPath();
                    ctx.arc(px, py, 7, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = '#38bdf8';
                    ctx.font = '800 11px Outfit, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('+1', px, py - 19);
                } else {
                    const col = pk.type === 'laserH' ? '#38bdf8' : '#c084fc';
                    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
                    ctx.strokeStyle = col;
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.arc(px, py, 16, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                    ctx.fillStyle = col;
                    ctx.font = '900 15px Outfit, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(pk.type === 'laserH' ? '↔' : '↕', px, py);
                }
                ctx.restore();
            }

            // Glass Blocks
            for (const b of blocks) {
                const bx = BOARD_X + b.col * CELL_W + 5;
                const by = TOP_Y + b.row * CELL_H + 5;
                const bw = CELL_W - 10;
                const bh = CELL_H - 10;
                const pal = b.kind === 'bomb'
                    ? { fill: '#f97316', glow: '#fde047', dark: '#9a3412' }
                    : blockColor(b.hp);
                ctx.save();
                roundRectPath(ctx, bx, by, bw, bh, 12);
                ctx.fillStyle = b.flash > 0 ? '#ffffff' : pal.fill;
                ctx.shadowColor = pal.glow;
                ctx.shadowBlur = b.flash > 0 ? 18 : 8;
                ctx.fill();
                // Top specular glass highlight
                ctx.fillStyle = 'rgba(255,255,255,0.24)';
                roundRectPath(ctx, bx + 3, by + 3, bw - 6, bh * 0.36, 8);
                ctx.fill();
                ctx.fillStyle = b.flash > 0 ? '#0f172a' : '#ffffff';
                ctx.font = '900 20px -apple-system, Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(b.kind === 'bomb' ? `💣${b.hp}` : String(b.hp), bx + bw / 2, by + bh / 2 + 1);
                ctx.restore();
            }

            // Laser Beams
            for (const ls of lasers) {
                ctx.save();
                ctx.globalAlpha = ls.life / 0.22;
                ctx.strokeStyle = ls.color;
                ctx.lineWidth = 10;
                ctx.shadowColor = ls.color;
                ctx.shadowBlur = 18;
                ctx.beginPath();
                ctx.moveTo(ls.x1, ls.y1);
                ctx.lineTo(ls.x2, ls.y2);
                ctx.stroke();
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 3;
                ctx.stroke();
                ctx.restore();
            }

            // Reflected Laser Sightline during Aim Phase
            if (phase === 'aim') {
                let rx = launchX, ry = FLOOR_Y - 10;
                let rdx = Math.cos(aimAngle), rdy = Math.sin(aimAngle);
                ctx.save();
                ctx.strokeStyle = 'rgba(125, 211, 252, 0.78)';
                ctx.lineWidth = 3;
                ctx.setLineDash([8, 8]);
                ctx.beginPath();
                ctx.moveTo(rx, ry);
                let bounces = 0;
                for (let step = 0; step < 52; step++) {
                    rx += rdx * 14;
                    ry += rdy * 14;
                    if (rx <= BOARD_X + 8 || rx >= BOARD_X + BOARD_W - 8) {
                        rx = clamp(rx, BOARD_X + 8, BOARD_X + BOARD_W - 8);
                        rdx = -rdx;
                        bounces++;
                    }
                    if (ry <= TOP_Y + 8) {
                        ry = TOP_Y + 8;
                        rdy = -rdy;
                        bounces++;
                    }
                    ctx.lineTo(rx, ry);
                    if (bounces >= 2 || ry > FLOOR_Y - 12) break;
                }
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.fillStyle = '#38bdf8';
                ctx.beginPath();
                ctx.arc(rx, ry, 5, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            // Plasma Balls (uses equipped Cube Skin!)
            const prSk = (window.CubeSkin && window.CubeSkin.isCustom()) ? window.CubeSkin.getPalette() : null;
            for (const bl of balls) {
                ctx.save();
                bl.trail.forEach((pt, idx) => {
                    ctx.fillStyle = prSk ? prSk.trail : `rgba(56, 189, 248, ${(idx + 1) / (bl.trail.length * 2.4)})`;
                    ctx.beginPath();
                    ctx.arc(pt[0], pt[1], 4 + idx * 0.5, 0, Math.PI * 2);
                    ctx.fill();
                });
                if (prSk && window.CubeSkin) {
                    window.CubeSkin.drawCube2D(ctx, bl.x, bl.y, 17, { grid: 2, shape: 'circle', lineWidth: 1.8 });
                } else {
                    ctx.fillStyle = '#ffffff';
                    ctx.shadowColor = '#38bdf8';
                    ctx.shadowBlur = 12;
                    ctx.beginPath();
                    ctx.arc(bl.x, bl.y, 8, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.restore();
            }

            // Launcher Pad
            ctx.save();
            ctx.fillStyle = '#38bdf8';
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 14;
            ctx.beginPath();
            ctx.arc(launchX, FLOOR_Y - 6, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.font = '800 13px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`x${ballCount}`, launchX, FLOOR_Y + 20);
            ctx.restore();
        }

        return {
            init() { reset('idle'); },
            start() { reset('playing'); },
            pause(p) { if (state === 'playing' && p) state = 'paused'; else if (state === 'paused' && !p) state = 'playing'; },
            update,
            draw,
            onPointerDown(pt) {
                if (state !== 'playing' || phase !== 'aim') return;
                dragging = true;
                updateAim(pt);
            },
            onPointerMove(pt) {
                if (state !== 'playing' || phase !== 'aim') return;
                if (dragging || pt.y < FLOOR_Y - 12) updateAim(pt);
            },
            onPointerUp(pt) {
                if (state !== 'playing' || phase !== 'aim' || !dragging) return;
                dragging = false;
                updateAim(pt);
                fireVolley();
            },
            onKeyDown(code) {
                if (state !== 'playing') return;
                if (code === 'ArrowLeft' || code === 'KeyA') aimAngle = clamp(aimAngle - 0.1, -Math.PI + 0.17, -0.17);
                if (code === 'ArrowRight' || code === 'KeyD') aimAngle = clamp(aimAngle + 0.1, -Math.PI + 0.17, -0.17);
                if (code === 'Space' || code === 'Enter') fireVolley();
            }
        };
    }

    // =========================================================================
    // 6. GAME 3: HYPER STACK 3D (KETCHAPP STACK ISOMETRIC GLASS TOWER)
    // =========================================================================
    function createStack3DGame(api) {
        const SLAB_H = 26;
        const ISO_X = 0.86;
        const ISO_Y = 0.44;

        let state = 'idle';
        let stack = [];
        let falling = [];
        let ripples = [];
        let moving = null;
        let floors = 0;
        let perfectStreak = 0;
        let camY = 0;
        let targetCamY = 0;
        let hueBase = 325;
        let runCoins = 0;

        function isoProject(x, y, z) {
            return {
                x: W / 2 + (x - z) * ISO_X,
                y: 445 + (x + z) * ISO_Y - y + camY
            };
        }

        function drawIsoBox(ctx, b, alpha = 1) {
            const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2;
            const z0 = b.z - b.d / 2, z1 = b.z + b.d / 2;
            const y0 = b.y, y1 = b.y + SLAB_H;

            const pTop0 = isoProject(x0, y1, z0);
            const pTop1 = isoProject(x1, y1, z0);
            const pTop2 = isoProject(x1, y1, z1);
            const pTop3 = isoProject(x0, y1, z1);
            const pBot1 = isoProject(x1, y0, z0);
            const pBot2 = isoProject(x1, y0, z1);
            const pBot3 = isoProject(x0, y0, z1);

            ctx.save();
            ctx.globalAlpha = alpha;

            // Left face (z1 side)
            ctx.fillStyle = `hsl(${b.hue}, 76%, 46%)`;
            ctx.beginPath();
            ctx.moveTo(pTop3.x, pTop3.y);
            ctx.lineTo(pTop2.x, pTop2.y);
            ctx.lineTo(pBot2.x, pBot2.y);
            ctx.lineTo(pBot3.x, pBot3.y);
            ctx.closePath();
            ctx.fill();

            // Right face (x1 side)
            ctx.fillStyle = `hsl(${b.hue}, 74%, 35%)`;
            ctx.beginPath();
            ctx.moveTo(pTop1.x, pTop1.y);
            ctx.lineTo(pTop2.x, pTop2.y);
            ctx.lineTo(pBot2.x, pBot2.y);
            ctx.lineTo(pBot1.x, pBot1.y);
            ctx.closePath();
            ctx.fill();

            // Top lit glass facet
            ctx.fillStyle = `hsl(${b.hue}, 86%, 64%)`;
            ctx.beginPath();
            ctx.moveTo(pTop0.x, pTop0.y);
            ctx.lineTo(pTop1.x, pTop1.y);
            ctx.lineTo(pTop2.x, pTop2.y);
            ctx.lineTo(pTop3.x, pTop3.y);
            ctx.closePath();
            ctx.fill();

            // Specular highlight edge
            ctx.strokeStyle = 'rgba(255,255,255,0.42)';
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.restore();
        }

        function spawnNextSlab() {
            const top = stack[stack.length - 1];
            const axis = stack.length % 2 === 1 ? 'x' : 'z';
            const dist = 215;
            const spd = Math.min(410, 195 + floors * 5.2);
            moving = {
                x: axis === 'x' ? top.x - dist : top.x,
                z: axis === 'z' ? top.z - dist : top.z,
                y: top.y + SLAB_H,
                w: top.w,
                d: top.d,
                axis,
                dir: 1,
                speed: spd,
                hue: (hueBase + stack.length * 11) % 360
            };
        }

        function reset(mode = 'idle') {
            state = mode;
            floors = 0;
            perfectStreak = 0;
            runCoins = 0;
            hueBase = 190 + Math.floor(Math.random() * 140);
            stack = [];
            falling = [];
            ripples = [];
            // Solid foundation pedestal (4 layers)
            for (let i = 0; i < 4; i++) {
                stack.push({ x: 0, z: 0, y: i * SLAB_H, w: 170, d: 170, hue: (hueBase + i * 10) % 360 });
            }
            camY = 0;
            targetCamY = 0;
            spawnNextSlab();
            FX.clear();
            api.setExtra('Streak', '0 ✨', true);
            api.setSpecialBtn(null);
            api.updateHUD(0, getBest('stack3d'));
        }

        function dropSlab() {
            if (state !== 'playing' || !moving) return;
            const prev = stack[stack.length - 1];
            const axis = moving.axis;
            const delta = axis === 'x' ? moving.x - prev.x : moving.z - prev.z;
            const size = axis === 'x' ? moving.w : moving.d;
            const absDelta = Math.abs(delta);

            if (absDelta >= size) {
                // Complete miss!
                falling.push({ ...moving, vy: 0, alpha: 1 });
                moving = null;
                state = 'gameover';
                SFX.crash();
                FX.bump(8, 0.03);
                api.finishGame('stack3d', floors, Math.max(4, runCoins + Math.floor(floors * 1.5)), `Tower reached ${floors} floors!`);
                return;
            }

            if (absDelta <= 9.5) {
                // PERFECT SNAP!
                moving.x = prev.x;
                moving.z = prev.z;
                perfectStreak++;
                runCoins += 2;
                // Expand slab back bigger after 5 Perfects in a row!
                let expanded = false;
                if (perfectStreak >= 5) {
                    if (moving.w < 170) { moving.w = Math.min(170, moving.w + 14); expanded = true; }
                    if (moving.d < 170) { moving.d = Math.min(170, moving.d + 14); expanded = true; }
                }
                stack.push({ ...moving });
                const centerPt = isoProject(moving.x, moving.y + SLAB_H, moving.z);
                ripples.push({ x: moving.x, z: moving.z, y: moving.y + SLAB_H, w: moving.w, d: moving.d, grow: 0, life: 0.55 });
                SFX.perfect(perfectStreak);
                FX.burst(centerPt.x, centerPt.y, '#fde047', 16, 200, 3.8);
                FX.popup(centerPt.x, centerPt.y - 26, expanded ? `✨ EXPAND! x${perfectStreak}` : `✨ PERFECT x${perfectStreak}!`, '#fde047', 21);
            } else {
                // Slice overhang cleanly!
                perfectStreak = 0;
                const overlap = size - absDelta;
                const cutSize = absDelta;
                const placed = { ...moving };
                const piece = { ...moving, vy: 0, alpha: 1 };

                if (axis === 'x') {
                    placed.w = overlap;
                    placed.x = prev.x + delta / 2;
                    piece.w = cutSize;
                    piece.x = delta > 0 ? placed.x + overlap / 2 + cutSize / 2 : placed.x - overlap / 2 - cutSize / 2;
                } else {
                    placed.d = overlap;
                    placed.z = prev.z + delta / 2;
                    piece.d = cutSize;
                    piece.z = delta > 0 ? placed.z + overlap / 2 + cutSize / 2 : placed.z - overlap / 2 - cutSize / 2;
                }
                stack.push(placed);
                falling.push(piece);
                runCoins += 1;
                SFX.chime(floors % 8, 0.09);
                const pt = isoProject(piece.x, piece.y + SLAB_H, piece.z);
                FX.burst(pt.x, pt.y, `hsl(${piece.hue}, 86%, 72%)`, 8, 130, 3);
            }

            floors++;
            targetCamY = Math.max(0, (stack.length - 5) * SLAB_H);
            api.setExtra('Streak', `${perfectStreak} ✨`, true);
            api.updateHUD(floors, Math.max(floors, getBest('stack3d')));
            spawnNextSlab();
        }

        function update(dt) {
            if (state === 'paused') return;
            camY = lerp(camY, targetCamY, Math.min(1, dt * 6.5));

            if (moving && (state === 'playing' || state === 'idle')) {
                const top = stack[stack.length - 1];
                const limit = 215;
                if (moving.axis === 'x') {
                    moving.x += moving.dir * moving.speed * dt;
                    if (moving.x > top.x + limit) { moving.x = top.x + limit; moving.dir = -1; }
                    if (moving.x < top.x - limit) { moving.x = top.x - limit; moving.dir = 1; }
                } else {
                    moving.z += moving.dir * moving.speed * dt;
                    if (moving.z > top.z + limit) { moving.z = top.z + limit; moving.dir = -1; }
                    if (moving.z < top.z - limit) { moving.z = top.z - limit; moving.dir = 1; }
                }
            }

            for (let i = falling.length - 1; i >= 0; i--) {
                const f = falling[i];
                f.vy -= 760 * dt;
                f.y += f.vy * dt;
                f.alpha -= dt * 1.1;
                if (f.alpha <= 0) falling.splice(i, 1);
            }

            for (let i = ripples.length - 1; i >= 0; i--) {
                const r = ripples[i];
                r.life -= dt;
                r.grow += dt * 120;
                if (r.life <= 0) ripples.splice(i, 1);
            }
        }

        function draw(ctx) {
            const topHue = (hueBase + stack.length * 11) % 360;
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, `hsl(${(topHue + 200) % 360}, 44%, 11%)`);
            bg.addColorStop(1, `hsl(${(topHue + 235) % 360}, 38%, 19%)`);
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);

            // Soft glowing floor aura
            const glow = ctx.createRadialGradient(W / 2, H * 0.56, 30, W / 2, H * 0.56, 360);
            glow.addColorStop(0, `hsla(${topHue}, 85%, 60%, 0.18)`);
            glow.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = glow;
            ctx.fillRect(0, 0, W, H);

            // Huge calm background floor watermark (signature Stack style!)
            if (state === 'playing') {
                ctx.save();
                ctx.fillStyle = 'rgba(255, 255, 255, 0.13)';
                ctx.font = '900 124px -apple-system, Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(String(floors), W / 2, 130);
                if (perfectStreak >= 2) {
                    ctx.fillStyle = '#fde047';
                    ctx.font = '800 16px -apple-system, Outfit, sans-serif';
                    ctx.fillText(
                        perfectStreak >= 5 ? `🔥 ${perfectStreak} PERFECTS — SLAB EXPANDING!` : `✨ ${perfectStreak} PERFECTS (${5 - perfectStreak} TO EXPAND)`,
                        W / 2, 162
                    );
                }
                ctx.restore();
            }

            // Draw visible tower slabs bottom-up
            const startIdx = Math.max(0, stack.length - 22);
            for (let i = startIdx; i < stack.length; i++) {
                drawIsoBox(ctx, stack[i], 1);
            }

            // Perfect Halo Ripples
            for (const r of ripples) {
                const a = Math.max(0, r.life / 0.55);
                const w = r.w + r.grow;
                const d = r.d + r.grow;
                const p0 = isoProject(r.x - w / 2, r.y, r.z - d / 2);
                const p1 = isoProject(r.x + w / 2, r.y, r.z - d / 2);
                const p2 = isoProject(r.x + w / 2, r.y, r.z + d / 2);
                const p3 = isoProject(r.x - w / 2, r.y, r.z + d / 2);
                ctx.save();
                ctx.globalAlpha = a;
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 4 * a;
                ctx.beginPath();
                ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y);
                ctx.closePath();
                ctx.stroke();
                ctx.restore();
            }

            // Active gliding slab
            if (moving) drawIsoBox(ctx, moving, 1);

            // Falling cut pieces
            for (const f of falling) drawIsoBox(ctx, f, Math.max(0, f.alpha));
        }

        return {
            init() { reset('idle'); },
            start() { reset('playing'); },
            pause(p) { if (state === 'playing' && p) state = 'paused'; else if (state === 'paused' && !p) state = 'playing'; },
            update,
            draw,
            onPointerDown() { dropSlab(); },
            onKeyDown(code) { if (code === 'Space' || code === 'Enter' || code === 'ArrowDown') dropSlab(); }
        };
    }

    // =========================================================================
    // 7. GAME 4: SKY HOPPER (CLOUD BOUNCE PRECISION ARC JUMPER)
    // =========================================================================
    function createSkyHopGame(api) {
        let state = 'idle';
        let platforms = [];
        let clouds = Array.from({ length: 12 }, (_, i) => ({
            x: i * 110 + Math.random() * 60,
            y: 70 + Math.random() * 240,
            w: 80 + Math.random() * 90,
            sp: 8 + Math.random() * 14
        }));
        let coins = [];
        let camX = 0;
        let targetCamX = 0;
        let score = 0;
        let streak = 0;
        let runCoins = 0;
        let charging = false;
        let charge = 0;
        let hero = {};

        function spawnPlatformAfter(prev) {
            const gap = 125 + Math.random() * 155;
            const w = Math.max(82, 134 - score * 0.015 + Math.random() * 24);
            const y = clamp(prev.y + (Math.random() - 0.5) * 105, 250, 455);
            const r = Math.random();
            const type = r < 0.18 ? 'spring' : (r < 0.36 ? 'moving' : (r < 0.5 ? 'gold' : 'cloud'));
            const p = {
                x: prev.x + prev.w / 2 + gap + w / 2,
                y,
                baseY: y,
                w,
                type,
                phase: Math.random() * Math.PI * 2,
                landed: false
            };
            platforms.push(p);
            // Floating coin arc between prev and p
            const midX = (prev.x + p.x) / 2;
            const midY = Math.min(prev.y, p.y) - 95;
            for (let i = -1; i <= 1; i++) {
                coins.push({ x: midX + i * 32, y: midY + Math.abs(i) * 14, taken: false });
            }
            return p;
        }

        function reset(mode = 'idle') {
            state = mode;
            score = 0;
            streak = 0;
            runCoins = 0;
            charging = false;
            charge = 0;
            platforms = [{ x: 180, y: 410, baseY: 410, w: 148, type: 'cloud', phase: 0, landed: true }];
            coins = [];
            for (let i = 0; i < 7; i++) spawnPlatformAfter(platforms[platforms.length - 1]);
            camX = 0;
            targetCamX = 0;
            hero = {
                x: 180,
                y: 410 - 20,
                vx: 0,
                vy: 0,
                grounded: true,
                plat: platforms[0],
                rot: 0,
                squash: 1
            };
            FX.clear();
            api.setExtra('Bullseye', '0 🎯', true);
            api.setSpecialBtn(null);
            api.updateHUD(0, getBest('skyhop'));
        }

        function releaseJump() {
            if (state !== 'playing' || !hero.grounded || !charging) return;
            charging = false;
            const power = clamp(charge, 0.16, 1.0);
            hero.vx = 250 + power * 430;
            hero.vy = -(430 + power * 340);
            hero.grounded = false;
            hero.plat = null;
            hero.squash = 1.32;
            charge = 0;
            SFX.jump();
            FX.burst(hero.x - camX, hero.y + 18, '#e0f2fe', 10, 140, 3.6);
        }

        function update(dt) {
            for (const c of clouds) {
                c.x -= c.sp * dt;
                if (c.x < -180) c.x = W + 120;
            }
            if (state === 'paused' || state === 'gameover') return;

            for (const p of platforms) {
                if (p.type === 'moving') {
                    p.phase += dt * 1.9;
                    p.y = p.baseY + Math.sin(p.phase) * 34;
                }
            }

            if (state === 'idle') {
                hero.y = hero.plat.y - 20 - Math.abs(Math.sin(performance.now() * 0.004)) * 10;
                return;
            }

            camX = lerp(camX, targetCamX, Math.min(1, dt * 5.2));
            hero.squash = lerp(hero.squash, 1, Math.min(1, dt * 10));

            if (hero.grounded) {
                if (hero.plat) hero.y = hero.plat.y - 20;
                if (charging) {
                    charge = Math.min(1, charge + dt * 1.05);
                    hero.squash = 1 - charge * 0.34;
                }
            } else {
                const prevY = hero.y;
                hero.vy += 1180 * dt;
                hero.x += hero.vx * dt;
                hero.y += hero.vy * dt;
                hero.rot += dt * 4.8;
                targetCamX = Math.max(targetCamX, hero.x - 220);

                // Collect coins
                for (const cn of coins) {
                    if (cn.taken) continue;
                    const dx = hero.x - cn.x;
                    const dy = hero.y - cn.y;
                    if (dx * dx + dy * dy < 32 * 32) {
                        cn.taken = true;
                        runCoins += 2;
                        score += 25;
                        SFX.coin();
                        FX.burst(cn.x - camX, cn.y, '#fde047', 7, 120, 3);
                    }
                }

                // Landing check
                if (hero.vy > 0) {
                    for (const p of platforms) {
                        if (Math.abs(hero.x - p.x) <= p.w / 2 + 12 && prevY + 18 <= p.y + 10 && hero.y + 20 >= p.y) {
                            hero.y = p.y - 20;
                            hero.rot = 0;
                            hero.squash = 0.68;

                            if (p.type === 'spring') {
                                // Super Spring Trampoline auto-hops toward the next island!
                                const idx = platforms.indexOf(p);
                                const nextP = platforms[idx + 1];
                                if (nextP) {
                                    const flightT = 0.78;
                                    hero.vx = (nextP.x - hero.x) / flightT;
                                    hero.vy = (nextP.y - 20 - hero.y - 0.5 * 1180 * flightT * flightT) / flightT;
                                } else {
                                    hero.vy = -660;
                                }
                                SFX.perfect(5);
                                FX.ring(hero.x - camX, p.y, '#4ade80', 74, 4);
                                FX.popup(hero.x - camX, p.y - 44, '🟢 MEGA BOUNCE!', '#4ade80', 21);
                                if (!p.landed) { p.landed = true; score += 120; runCoins += 3; }
                                break;
                            }

                            hero.vx = 0;
                            hero.vy = 0;
                            hero.grounded = true;
                            hero.plat = p;
                            targetCamX = Math.max(targetCamX, p.x - 200);

                            if (!p.landed) {
                                p.landed = true;
                                const bullseye = Math.abs(hero.x - p.x) <= 18;
                                if (bullseye) {
                                    streak++;
                                    const pts = 100 * (1 + streak);
                                    score += pts;
                                    runCoins += 4;
                                    SFX.perfect(streak + 1);
                                    FX.ring(hero.x - camX, p.y, '#fde047', 80, 4);
                                    FX.popup(hero.x - camX, p.y - 48, `🎯 BULLSEYE +${pts}!`, '#fde047', 22);
                                } else {
                                    streak = 0;
                                    const pts = p.type === 'gold' ? 140 : 70;
                                    score += pts;
                                    runCoins += p.type === 'gold' ? 6 : 2;
                                    SFX.chime(2, 0.1);
                                    if (p.type === 'gold') FX.popup(hero.x - camX, p.y - 42, '💰 GOLD ISLAND!', '#fde047', 20);
                                }
                                FX.burst(hero.x - camX, p.y, '#ffffff', 12, 150, 3.5);
                                while (platforms[platforms.length - 1].x < hero.x + W + 400) {
                                    spawnPlatformAfter(platforms[platforms.length - 1]);
                                }
                            }
                            api.setExtra('Bullseye', `${streak} 🎯`, true);
                            api.updateHUD(score, Math.max(score, getBest('skyhop')));
                            break;
                        }
                    }
                }

                if (hero.y > H + 70) {
                    state = 'gameover';
                    SFX.crash();
                    FX.bump(8, 0.03);
                    api.finishGame('skyhop', score, Math.max(4, runCoins + Math.floor(score * 0.025)), 'Fell through the clouds! Watch the dotted jump arc.');
                }
            }
        }

        function draw(ctx) {
            // Dreamy Apple Arcade Daylight-to-Golden Sky
            const sky = ctx.createLinearGradient(0, 0, 0, H);
            sky.addColorStop(0, '#0c4a6e');
            sky.addColorStop(0.52, '#0284c7');
            sky.addColorStop(1, '#38bdf8');
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, W, H);

            // Soft Glowing Sun
            const sun = ctx.createRadialGradient(W * 0.82, 95, 10, W * 0.82, 95, 150);
            sun.addColorStop(0, 'rgba(254, 249, 195, 0.95)');
            sun.addColorStop(0.35, 'rgba(253, 224, 71, 0.32)');
            sun.addColorStop(1, 'rgba(253, 224, 71, 0)');
            ctx.fillStyle = sun;
            ctx.beginPath();
            ctx.arc(W * 0.82, 95, 150, 0, Math.PI * 2);
            ctx.fill();

            // Seamless Silky Parallax Clouds (unified cloud silhouette — zero seam overlaps!)
            ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
            for (const c of clouds) {
                ctx.beginPath();
                const cx = c.x, cy = c.y, cw = c.w;
                ctx.moveTo(cx + 16, cy + 28);
                ctx.lineTo(cx + cw - 16, cy + 28);
                ctx.quadraticCurveTo(cx + cw + 4, cy + 28, cx + cw - 4, cy + 12);
                ctx.quadraticCurveTo(cx + cw - 12, cy - 6, cx + cw * 0.68, cy + 2);
                ctx.quadraticCurveTo(cx + cw * 0.52, cy - 22, cx + cw * 0.34, cy - 4);
                ctx.quadraticCurveTo(cx + 8, cy - 8, cx + 4, cy + 12);
                ctx.quadraticCurveTo(cx - 4, cy + 28, cx + 16, cy + 28);
                ctx.closePath();
                ctx.fill();
            }

            // Distant Parallax Hot-Air Balloons for Apple Arcade atmosphere
            for (let b = 0; b < 3; b++) {
                const bx = ((b * 340 + 180 - camX * 0.08) % (W + 180) + (W + 180)) % (W + 180) - 90;
                const by = 110 + b * 48 + Math.sin(performance.now() * 0.0014 + b * 2) * 10;
                ctx.save();
                ctx.globalAlpha = 0.42;
                ctx.fillStyle = b === 0 ? '#fb7185' : (b === 1 ? '#fde047' : '#a78bfa');
                ctx.beginPath();
                ctx.arc(bx, by, 15, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#cbd5e1';
                ctx.fillRect(bx - 4, by + 18, 8, 6);
                ctx.restore();
            }

            // Platforms
            for (const p of platforms) {
                const sx = p.x - camX;
                if (sx < -160 || sx > W + 160) continue;
                ctx.save();
                // Island underside
                const bodyCol = p.type === 'gold' ? '#d97706' : (p.type === 'spring' ? '#15803d' : (p.type === 'moving' ? '#6d28d9' : '#334155'));
                const topCol = p.type === 'gold' ? '#fde047' : (p.type === 'spring' ? '#4ade80' : (p.type === 'moving' ? '#a78bfa' : '#f8fafc'));
                ctx.fillStyle = bodyCol;
                roundRectPath(ctx, sx - p.w / 2, p.y, p.w, 24, 12);
                ctx.fill();
                // Glossy top deck
                ctx.fillStyle = topCol;
                roundRectPath(ctx, sx - p.w / 2, p.y - 4, p.w, 13, 8);
                ctx.fill();
                // Bullseye target center
                if (p.type !== 'spring') {
                    ctx.fillStyle = '#f59e0b';
                    roundRectPath(ctx, sx - 16, p.y - 3, 32, 6, 3);
                    ctx.fill();
                } else {
                    ctx.fillStyle = '#bbf7d0';
                    ctx.font = '800 12px Outfit, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('▲▲▲', sx, p.y + 18);
                }
                ctx.restore();
            }

            // Coins
            for (const cn of coins) {
                if (cn.taken) continue;
                const sx = cn.x - camX;
                if (sx < -30 || sx > W + 30) continue;
                ctx.save();
                ctx.fillStyle = '#fde047';
                ctx.shadowColor = '#f59e0b';
                ctx.shadowBlur = 10;
                ctx.beginPath();
                ctx.arc(sx, cn.y, 9, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

                // Live Dotted Parabolic Trajectory Preview + Golden Touchdown Reticle!
            if (charging && hero.grounded) {
                const power = clamp(charge, 0.16, 1.0);
                const vx = 250 + power * 430;
                const vy = -(430 + power * 340);
                ctx.save();
                let hitPt = null;
                for (let i = 1; i <= 18; i++) {
                    const t = i * 0.062;
                    const px = hero.x + vx * t;
                    const py = hero.y + vy * t + 0.5 * 1180 * t * t;
                    if (!hitPt && py >= 230) {
                        for (const pl of platforms) {
                            if (pl !== hero.plat && Math.abs(px - pl.x) <= pl.w / 2 + 12 && Math.abs(py - (pl.y - 16)) < 26) {
                                hitPt = { x: px - camX, y: pl.y - 2, bull: Math.abs(px - pl.x) <= 18 };
                                break;
                            }
                        }
                    }
                    ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0.14, 0.92 - i * 0.045)})`;
                    ctx.beginPath();
                    ctx.arc(px - camX, py, Math.max(2.4, 5.8 - i * 0.2), 0, Math.PI * 2);
                    ctx.fill();
                }
                if (hitPt) {
                    ctx.strokeStyle = hitPt.bull ? '#fde047' : '#4ade80';
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.ellipse(hitPt.x, hitPt.y, 16, 6, 0, 0, Math.PI * 2);
                    ctx.stroke();
                }
                ctx.restore();

                // Clean sleek power gauge below hero
                const gx = hero.x - camX - 30;
                const gy = hero.y + 38;
                ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
                roundRectPath(ctx, gx, gy, 60, 8, 4);
                ctx.fill();
                ctx.fillStyle = power > 0.78 ? '#fb923c' : '#4ade80';
                roundRectPath(ctx, gx + 1, gy + 1, 58 * power, 6, 3);
                ctx.fill();
            }

            // Bouncy Cube Hero (uses equipped Cube Skin!)
            const hx = hero.x - camX;
            ctx.save();
            ctx.translate(hx, hero.y);
            ctx.rotate(hero.rot);
            ctx.scale(2 - hero.squash, hero.squash);
            if (window.CubeSkin && window.CubeSkin.isCustom()) {
                window.CubeSkin.drawCube2D(ctx, 0, 0, 36, { grid: 2, radius: 9, lineWidth: 2.2 });
            } else {
                const hg = ctx.createLinearGradient(-18, -18, 18, 18);
                hg.addColorStop(0, '#fb7185');
                hg.addColorStop(1, '#f97316');
                ctx.fillStyle = hg;
                ctx.shadowColor = 'rgba(249, 115, 22, 0.55)';
                ctx.shadowBlur = 14;
                roundRectPath(ctx, -18, -18, 36, 36, 10);
                ctx.fill();
                ctx.strokeStyle = 'rgba(255,255,255,0.75)';
                ctx.lineWidth = 2;
                ctx.stroke();
            }
            // Cute expressive eyes
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(-4, -3, 5, 0, Math.PI * 2);
            ctx.arc(8, -3, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(-2.5, -3.5, 2.5, 0, Math.PI * 2);
            ctx.arc(9.5, -3.5, 2.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        return {
            init() { reset('idle'); },
            start() { reset('playing'); },
            pause(p) { if (state === 'playing' && p) state = 'paused'; else if (state === 'paused' && !p) state = 'playing'; },
            update,
            draw,
            onPointerDown() { if (state === 'playing' && hero.grounded) { charging = true; charge = 0.08; } },
            onPointerUp() { releaseJump(); },
            onKeyDown(code) { if ((code === 'Space' || code === 'ArrowUp') && state === 'playing' && hero.grounded && !charging) { charging = true; charge = 0.08; } },
            onKeyUp(code) { if (code === 'Space' || code === 'ArrowUp') releaseJump(); }
        };
    }

    // =========================================================================
    // 8. GAME 5: GRAVITY VORTEX (STAR SLING ORBITAL ARCADE)
    // =========================================================================
    function createVortexGame(api) {
        const PALETTES = [
            { core: '#34d399', rim: '#059669', ring: 'rgba(52, 211, 153, 0.45)' },
            { core: '#38bdf8', rim: '#0284c7', ring: 'rgba(56, 189, 248, 0.45)' },
            { core: '#f472b6', rim: '#db2777', ring: 'rgba(244, 114, 182, 0.45)' },
            { core: '#fbbf24', rim: '#d97706', ring: 'rgba(251, 191, 36, 0.45)' },
            { core: '#a78bfa', rim: '#7c3aed', ring: 'rgba(167, 139, 250, 0.45)' }
        ];

        let state = 'idle';
        let planets = [];
        let stars = [];
        let bgStars = Array.from({ length: 85 }, () => ({
            x: Math.random() * W,
            y: Math.random() * H,
            r: 0.7 + Math.random() * 1.9,
            p: 0.12 + Math.random() * 0.45
        }));
        let camX = 0;
        let targetCamX = 0;
        let score = 0;
        let runCoins = 0;
        let probe = {};
        let trail = [];

        function spawnNextPlanet(prev) {
            const dist = 240 + Math.random() * 115;
            const py = clamp(150 + Math.random() * 300, 135, H - 135);
            const r = 30 + Math.random() * 14;
            const orbitR = r + 40;
            const pal = PALETTES[planets.length % PALETTES.length];
            const pl = {
                id: planets.length,
                x: prev.x + dist,
                y: py,
                r,
                orbitR,
                captureR: orbitR + 40,
                pal,
                visited: false,
                omega: (1.9 + Math.min(1.1, planets.length * 0.04)) * (Math.random() < 0.5 ? 1 : -1)
            };
            planets.push(pl);
            // Floating Star Dust orbs along the flight path
            const mx = (prev.x + pl.x) / 2;
            const my = (prev.y + pl.y) / 2;
            stars.push({ x: mx, y: my, taken: false });
            return pl;
        }

        function reset(mode = 'idle') {
            state = mode;
            score = 0;
            runCoins = 0;
            planets = [{
                id: 0, x: 240, y: H / 2, r: 38, orbitR: 78, captureR: 118,
                pal: PALETTES[0], visited: true, omega: 2.05
            }];
            stars = [];
            for (let i = 0; i < 6; i++) spawnNextPlanet(planets[planets.length - 1]);
            camX = 0;
            targetCamX = 0;
            probe = {
                mode: 'orbit',
                planet: planets[0],
                angle: -0.6,
                x: 240 + Math.cos(-0.6) * 78,
                y: H / 2 + Math.sin(-0.6) * 78,
                vx: 0,
                vy: 0,
                rebounds: 1
            };
            trail = [];
            FX.clear();
            api.setExtra('Shield', '1 🛡️', true);
            api.setSpecialBtn(null);
            api.updateHUD(0, getBest('vortex'));
        }

        function releaseProbe() {
            if (state !== 'playing' || probe.mode !== 'orbit') return;
            const pl = probe.planet;
            const dir = pl.omega >= 0 ? 1 : -1;
            const tangA = probe.angle + dir * (Math.PI / 2);
            const spd = 490;
            probe.mode = 'fly';
            probe.vx = Math.cos(tangA) * spd;
            probe.vy = Math.sin(tangA) * spd;
            probe.rebounds = 1;
            probe.lastPlanetId = pl.id;
            SFX.jump();
            FX.burst(probe.x - camX, probe.y, '#4ade80', 12, 160, 3.6);
            api.setExtra('Shield', '1 🛡️', true);
        }

        function update(dt) {
            if (state === 'paused' || state === 'gameover') return;
            camX = lerp(camX, targetCamX, Math.min(1, dt * 4.2));

            if (probe.mode === 'orbit') {
                const pl = probe.planet;
                probe.angle += pl.omega * dt;
                probe.x = pl.x + Math.cos(probe.angle) * pl.orbitR;
                probe.y = pl.y + Math.sin(probe.angle) * pl.orbitR;
                trail.push([probe.x, probe.y]);
                if (trail.length > 18) trail.shift();
            } else {
                probe.x += probe.vx * dt;
                probe.y += probe.vy * dt;
                trail.push([probe.x, probe.y]);
                if (trail.length > 26) trail.shift();

                // One forgiving aurora wall rebound top/bottom!
                if ((probe.y < 24 || probe.y > H - 24) && probe.rebounds > 0) {
                    probe.rebounds--;
                    probe.vy = -probe.vy;
                    probe.y = clamp(probe.y, 26, H - 26);
                    SFX.pop(6);
                    FX.ring(probe.x - camX, probe.y, '#38bdf8', 56, 3);
                    api.setExtra('Shield', '0 🛡️', true);
                }

                // Collect stardust orbs
                for (const st of stars) {
                    if (st.taken) continue;
                    const dx = probe.x - st.x;
                    const dy = probe.y - st.y;
                    if (dx * dx + dy * dy < 32 * 32) {
                        st.taken = true;
                        runCoins += 3;
                        SFX.coin();
                        FX.burst(st.x - camX, st.y, '#fde047', 10, 150, 3.4);
                        FX.popup(st.x - camX, st.y - 20, '+3 💰', '#fde047', 17);
                    }
                }

                // Planet Capture Check!
                for (const pl of planets) {
                    if (pl.id === probe.lastPlanetId) continue;
                    const dx = probe.x - pl.x;
                    const dy = probe.y - pl.y;
                    const dist = Math.hypot(dx, dy);
                    if (dist <= pl.captureR) {
                        // Compute natural orbit spin from cross product (r × v)
                        const cross = dx * probe.vy - dy * probe.vx;
                        pl.omega = Math.abs(pl.omega) * (cross >= 0 ? 1 : -1);
                        probe.mode = 'orbit';
                        probe.planet = pl;
                        probe.angle = Math.atan2(dy, dx);
                        if (!pl.visited) {
                            pl.visited = true;
                            score++;
                            runCoins += 4;
                            SFX.perfect(Math.min(10, score));
                            FX.ring(pl.x - camX, pl.y, pl.pal.core, pl.orbitR + 48, 4);
                            FX.popup(pl.x - camX, pl.y - pl.orbitR - 14, `🪐 PLANET #${score}!`, pl.pal.core, 21);
                            targetCamX = Math.max(targetCamX, pl.x - 240);
                            while (planets[planets.length - 1].x < pl.x + W + 400) {
                                spawnNextPlanet(planets[planets.length - 1]);
                            }
                            api.updateHUD(score, Math.max(score, getBest('vortex')));
                        } else {
                            SFX.chime(2, 0.08);
                        }
                        break;
                    }
                }

                // Lost in deep space?
                if (probe.x < camX - 120 || probe.x > camX + W + 160 || probe.y < -80 || probe.y > H + 80) {
                    state = 'gameover';
                    SFX.crash();
                    FX.bump(8, 0.03);
                    api.finishGame('vortex', score, Math.max(4, runCoins + score * 2), `Drifted into deep space after ${score} planets!`);
                }
            }
        }

        function draw(ctx) {
            const bg = ctx.createRadialGradient(W * 0.45, H * 0.45, 40, W * 0.5, H * 0.5, 620);
            bg.addColorStop(0, '#0f1734');
            bg.addColorStop(1, '#040712');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);

            // Parallax Starfield
            for (const s of bgStars) {
                const sx = ((s.x - camX * s.p) % W + W) % W;
                ctx.fillStyle = 'rgba(255,255,255,0.65)';
                ctx.beginPath();
                ctx.arc(sx, s.y, s.r, 0, Math.PI * 2);
                ctx.fill();
            }

            // Soft aurora top/bottom shield indicator
            if (probe.mode === 'fly' && probe.rebounds > 0) {
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(0, 22); ctx.lineTo(W, 22);
                ctx.moveTo(0, H - 22); ctx.lineTo(W, H - 22);
                ctx.stroke();
            }

            // Planets
            const nextTarget = planets.find(pl => !pl.visited);
            const tNow = performance.now() * 0.005;
            for (const pl of planets) {
                const sx = pl.x - camX;
                if (sx < -160 || sx > W + 160) continue;

                // Gravity Capture Ring
                ctx.save();
                ctx.strokeStyle = pl === nextTarget ? '#fde047' : pl.pal.ring;
                ctx.lineWidth = pl === nextTarget ? 2.6 : 2;
                ctx.setLineDash([6, 8]);
                ctx.beginPath();
                ctx.arc(sx, pl.y, pl.captureR + (pl === nextTarget ? Math.sin(tNow) * 3 : 0), 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);

                // Orbit path
                ctx.strokeStyle = 'rgba(255,255,255,0.16)';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(sx, pl.y, pl.orbitR, 0, Math.PI * 2);
                ctx.stroke();

                // Atmospheric Glow
                const g = ctx.createRadialGradient(sx - pl.r * 0.3, pl.y - pl.r * 0.3, 4, sx, pl.y, pl.r);
                g.addColorStop(0, '#ffffff');
                g.addColorStop(0.28, pl.pal.core);
                g.addColorStop(1, pl.pal.rim);
                ctx.fillStyle = g;
                ctx.shadowColor = pl.pal.core;
                ctx.shadowBlur = 22;
                ctx.beginPath();
                ctx.arc(sx, pl.y, pl.r, 0, Math.PI * 2);
                ctx.fill();

                // Tilted Saturn Ring on every 3rd planet
                if (pl.id > 0 && pl.id % 3 === 0) {
                    ctx.shadowBlur = 0;
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
                    ctx.lineWidth = 4;
                    ctx.beginPath();
                    ctx.ellipse(sx, pl.y, pl.r * 1.65, pl.r * 0.38, -0.32, 0, Math.PI * 2);
                    ctx.stroke();
                }

                if (pl === nextTarget) {
                    ctx.shadowBlur = 0;
                    ctx.fillStyle = '#fde047';
                    ctx.font = '800 11px Outfit, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('NEXT TARGET', sx, pl.y - pl.captureR - 10);
                }
                ctx.restore();
            }

            // Stardust Orbs
            for (const st of stars) {
                if (st.taken) continue;
                const sx = st.x - camX;
                if (sx < -30 || sx > W + 30) continue;
                ctx.save();
                ctx.fillStyle = '#fde047';
                ctx.shadowColor = '#fbbf24';
                ctx.shadowBlur = 14;
                ctx.beginPath();
                ctx.arc(sx, st.y, 8, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            // Probe Trail
            if (trail.length > 1) {
                ctx.save();
                ctx.lineCap = 'round';
                for (let i = 1; i < trail.length; i++) {
                    const a = i / trail.length;
                    ctx.strokeStyle = `rgba(74, 222, 128, ${a * 0.72})`;
                    ctx.lineWidth = 2 + a * 6;
                    ctx.beginPath();
                    ctx.moveTo(trail[i - 1][0] - camX, trail[i - 1][1]);
                    ctx.lineTo(trail[i][0] - camX, trail[i][1]);
                    ctx.stroke();
                }
                ctx.restore();
            }

            // Tangent Aim Arrow when Orbiting
            const px = probe.x - camX;
            const py = probe.y;
            if (probe.mode === 'orbit') {
                const dir = probe.planet.omega >= 0 ? 1 : -1;
                const tangA = probe.angle + dir * (Math.PI / 2);
                ctx.save();
                ctx.strokeStyle = '#4ade80';
                ctx.lineWidth = 3;
                ctx.setLineDash([7, 7]);
                ctx.beginPath();
                ctx.moveTo(px, py);
                ctx.lineTo(px + Math.cos(tangA) * 96, py + Math.sin(tangA) * 96);
                ctx.stroke();
                ctx.setLineDash([]);
                const ax = px + Math.cos(tangA) * 96;
                const ay = py + Math.sin(tangA) * 96;
                ctx.fillStyle = '#4ade80';
                ctx.beginPath();
                ctx.arc(ax, ay, 5, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            // Explorer Probe Cube (uses equipped Cube Skin!)
            ctx.save();
            ctx.translate(px, py);
            if (window.CubeSkin && window.CubeSkin.isCustom()) {
                window.CubeSkin.drawCube2D(ctx, 0, 0, 22, { grid: 2, radius: 5, lineWidth: 2 });
            } else {
                ctx.fillStyle = '#ffffff';
                ctx.shadowColor = '#4ade80';
                ctx.shadowBlur = 16;
                roundRectPath(ctx, -10, -10, 20, 20, 6);
                ctx.fill();
                ctx.fillStyle = '#22c55e';
                roundRectPath(ctx, -5, -5, 10, 10, 3);
                ctx.fill();
            }
            ctx.restore();
        }

        return {
            init() { reset('idle'); },
            start() { reset('playing'); },
            pause(p) { if (state === 'playing' && p) state = 'paused'; else if (state === 'paused' && !p) state = 'playing'; },
            update,
            draw,
            onPointerDown() { releaseProbe(); },
            onKeyDown(code) { if (code === 'Space' || code === 'Enter' || code === 'ArrowUp') releaseProbe(); }
        };
    }

    // =========================================================================
    // 9. GAME 6: LUMINA MATCH (TWO DOTS-INSPIRED CHAIN & SQUARE BLAST PUZZLE)
    // =========================================================================
    function createLuminaGame(api) {
        const GRID = 6;
        const CELL = 76;
        const BOARD_W = GRID * CELL;
        const OX = (W - BOARD_W) / 2;
        const OY = (H - BOARD_W) / 2 + 8;
        const GEM_COLORS = [
            { id: 0, fill: '#fb7185', glow: '#f43f5e', hi: '#ffe4e6' }, // Coral Ruby
            { id: 1, fill: '#38bdf8', glow: '#0284c7', hi: '#e0f2fe' }, // Sky Sapphire
            { id: 2, fill: '#34d399', glow: '#059669', hi: '#d1fae5' }, // Mint Emerald
            { id: 3, fill: '#fbbf24', glow: '#d97706', hi: '#fef3c7' }, // Solar Amber
            { id: 4, fill: '#c084fc', glow: '#7c3aed', hi: '#f3e8ff' }  // Amethyst Violet
        ];

        let state = 'idle';
        let zenMode = false;
        let board = [];
        let chain = [];
        let chainColor = -1;
        let isSquare = false;
        let dragging = false;
        let pointerPt = { x: W / 2, y: H / 2 };
        let movesLeft = 25;
        let score = 0;
        let runCoins = 0;
        let squareFlash = 0;
        let squareFlashColor = '#ffffff';

        function cellCenter(r, c) {
            return { x: OX + (c + 0.5) * CELL, y: OY + (r + 0.5) * CELL };
        }

        function makeGem(r, c, color = Math.floor(Math.random() * GEM_COLORS.length), dropOffset = 0, wild = false) {
            const p = cellCenter(r, c);
            return { r, c, color, wild, x: p.x, y: p.y - dropOffset, vy: 0, scale: 1 };
        }

        function hasAnyPair() {
            for (let r = 0; r < GRID; r++) {
                for (let c = 0; c < GRID; c++) {
                    const g = board[r][c];
                    if (!g) continue;
                    if (g.wild) return true;
                    if (r + 1 < GRID && board[r + 1][c] && (board[r + 1][c].color === g.color || board[r + 1][c].wild)) return true;
                    if (c + 1 < GRID && board[r][c + 1] && (board[r][c + 1].color === g.color || board[r][c + 1].wild)) return true;
                }
            }
            return false;
        }

        function fillBoard(initial = false) {
            for (let c = 0; c < GRID; c++) {
                let write = GRID - 1;
                for (let r = GRID - 1; r >= 0; r--) {
                    if (board[r][c]) {
                        const g = board[r][c];
                        g.r = write;
                        g.c = c;
                        board[write][c] = g;
                        if (write !== r) board[r][c] = null;
                        write--;
                    }
                }
                let dropCount = 1;
                for (let r = write; r >= 0; r--) {
                    board[r][c] = makeGem(r, c, Math.floor(Math.random() * GEM_COLORS.length), initial ? 80 + r * 20 : dropCount * CELL + 70, false);
                    dropCount++;
                }
            }
            if (!hasAnyPair()) {
                board[2][2].color = board[2][3].color;
                FX.popup(W / 2, H / 2, '🔄 SMART SHUFFLE!', '#38bdf8', 20);
            }
        }

        function syncModeButton() {
            api.setSpecialBtn(zenMode ? '♾️ Zen Mode' : '🎯 25 Moves', () => {
                zenMode = !zenMode;
                reset('playing');
            });
        }

        function reset(mode = 'idle') {
            state = mode;
            movesLeft = 25;
            score = 0;
            runCoins = 0;
            chain = [];
            chainColor = -1;
            isSquare = false;
            dragging = false;
            squareFlash = 0;
            board = Array.from({ length: GRID }, () => Array(GRID).fill(null));
            fillBoard(true);
            FX.clear();
            api.setExtra('Moves', zenMode ? '♾️ Zen' : `${movesLeft}`, true);
            syncModeButton();
            api.updateHUD(0, getBest('lumina'));
        }

        function gemAtPoint(pt) {
            const c = Math.floor((pt.x - OX) / CELL);
            const r = Math.floor((pt.y - OY) / CELL);
            if (r < 0 || r >= GRID || c < 0 || c >= GRID) return null;
            const g = board[r][c];
            if (!g) return null;
            const ctr = cellCenter(r, c);
            if (Math.hypot(pt.x - ctr.x, pt.y - ctr.y) <= CELL * 0.48) return g;
            return null;
        }

        function tryExtendChain(g) {
            if (!g || chain.length === 0) return;
            const last = chain[chain.length - 1];
            if (g === last) return;
            // Backtrack one step!
            if (chain.length >= 2 && g === chain[chain.length - 2]) {
                chain.pop();
                isSquare = false;
                if (chain.every(x => x.wild)) chainColor = -1;
                SFX.pop(chain.length);
                return;
            }
            if (isSquare) return;
            // Orthogonal adjacency check
            if (Math.abs(g.r - last.r) + Math.abs(g.c - last.c) !== 1) return;
            // Color match check (Wild matches anything!)
            const effColor = chainColor >= 0 ? chainColor : (g.wild ? -1 : g.color);
            if (!g.wild && effColor >= 0 && g.color !== effColor) return;
            if (chainColor < 0 && !g.wild) chainColor = g.color;

            // Closed Square Loop check!
            const alreadyIdx = chain.indexOf(g);
            if (alreadyIdx >= 0 && chain.length >= 4) {
                chain.push(g);
                isSquare = true;
                SFX.fanfare();
                FX.bump(6, 0);
                FX.popup(g.x, g.y - 26, '🌈 SQUARE LOOP!', '#fde047', 22);
                return;
            }
            if (alreadyIdx >= 0) return;

            chain.push(g);
            g.scale = 1.24;
            SFX.chime(Math.min(12, chain.length - 1), 0.11);
        }

        function commitChain() {
            if (!dragging) return;
            dragging = false;
            if (chain.length < 2) {
                chain = [];
                chainColor = -1;
                isSquare = false;
                return;
            }

            const toClear = new Set(chain);
            let spawnWildPos = null;
            if (isSquare && chainColor >= 0) {
                const pal = GEM_COLORS[chainColor];
                squareFlash = 0.45;
                squareFlashColor = pal.fill;
                for (let r = 0; r < GRID; r++) {
                    for (let c = 0; c < GRID; c++) {
                        if (board[r][c] && board[r][c].color === chainColor) toClear.add(board[r][c]);
                    }
                }
                const last = chain[chain.length - 1];
                spawnWildPos = { r: last.r, c: last.c };
                SFX.blast();
                FX.bump(9, 0.03);
            } else if (chain.length >= 5) {
                const last = chain[chain.length - 1];
                spawnWildPos = { r: last.r, c: last.c };
                SFX.perfect(6);
            }

            let count = 0;
            toClear.forEach(g => {
                if (board[g.r][g.c] === g) {
                    const col = g.wild ? '#fde047' : GEM_COLORS[g.color].fill;
                    FX.burst(g.x, g.y, col, 11, 210, 4.2);
                    FX.ring(g.x, g.y, col, 46, 3);
                    board[g.r][g.c] = null;
                    count++;
                }
            });

            if (spawnWildPos) {
                board[spawnWildPos.r][spawnWildPos.c] = makeGem(spawnWildPos.r, spawnWildPos.c, 0, 0, true);
                board[spawnWildPos.r][spawnWildPos.c].scale = 1.4;
            }

            const gainPts = Math.floor(count * 35 * (isSquare ? 2.4 : (1 + (count - 2) * 0.22)));
            score += gainPts;
            runCoins += Math.max(1, Math.floor(count * (isSquare ? 1.2 : 0.6)));
            const mid = chain[Math.floor(chain.length / 2)];
            FX.popup(mid.x, mid.y - 16, isSquare ? `✨ SQUARE BLAST +${gainPts}!` : `+${gainPts}`, isSquare ? '#fde047' : '#ffffff', isSquare ? 23 : 19);

            chain = [];
            chainColor = -1;
            isSquare = false;
            fillBoard(false);

            if (!zenMode) {
                movesLeft--;
                api.setExtra('Moves', `${movesLeft}`, true);
                if (movesLeft <= 0) {
                    state = 'gameover';
                    SFX.fanfare();
                    api.finishGame('lumina', score, Math.max(6, runCoins + Math.floor(score * 0.015)), `25-Move Challenge complete! Score: ${score}`);
                }
            }
            api.updateHUD(score, Math.max(score, getBest('lumina')));
        }

        function update(dt) {
            if (state === 'paused') return;
            if (squareFlash > 0) squareFlash = Math.max(0, squareFlash - dt);
            for (let r = 0; r < GRID; r++) {
                for (let c = 0; c < GRID; c++) {
                    const g = board[r][c];
                    if (!g) continue;
                    const target = cellCenter(r, c);
                    if (g.y < target.y) {
                        g.vy += 1750 * dt;
                        g.y += g.vy * dt;
                        if (g.y >= target.y) {
                            g.y = target.y;
                            g.vy = 0;
                            g.scale = 0.84;
                        }
                    } else {
                        g.y = target.y;
                    }
                    g.x = lerp(g.x, target.x, Math.min(1, dt * 16));
                    g.scale = lerp(g.scale, 1, Math.min(1, dt * 11));
                }
            }
        }

        function draw(ctx) {
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#090b1d');
            bg.addColorStop(1, '#131630');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);

            // Board Glass Surface
            ctx.save();
            ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
            roundRectPath(ctx, OX - 18, OY - 18, BOARD_W + 36, BOARD_W + 36, 26);
            ctx.fill();
            ctx.strokeStyle = isSquare ? '#fde047' : 'rgba(255, 255, 255, 0.14)';
            ctx.lineWidth = isSquare ? 3.5 : 2;
            ctx.stroke();
            ctx.restore();

            if (squareFlash > 0) {
                ctx.save();
                ctx.globalAlpha = (squareFlash / 0.45) * 0.28;
                ctx.fillStyle = squareFlashColor;
                roundRectPath(ctx, OX - 18, OY - 18, BOARD_W + 36, BOARD_W + 36, 26);
                ctx.fill();
                ctx.restore();
            }

            // Recessed soft grid wells for Apple puzzle polish
            ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
            for (let r = 0; r < GRID; r++) {
                for (let c = 0; c < GRID; c++) {
                    const ctr = cellCenter(r, c);
                    ctx.beginPath();
                    ctx.arc(ctr.x, ctr.y, 26, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            // Live Floating Chain Preview Pill above board while dragging
            if (dragging && chain.length >= 2) {
                const estPts = Math.floor(chain.length * 35 * (isSquare ? 2.4 : (1 + (chain.length - 2) * 0.22)));
                const label = isSquare ? `🌈 SQUARE BLAST READY!` : `✨ CHAIN ${chain.length}  •  +${estPts}`;
                ctx.save();
                ctx.fillStyle = isSquare ? 'rgba(250, 204, 21, 0.22)' : 'rgba(56, 189, 248, 0.2)';
                ctx.strokeStyle = isSquare ? '#fde047' : '#38bdf8';
                ctx.lineWidth = 1.8;
                roundRectPath(ctx, W / 2 - 125, OY - 54, 250, 30, 15);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = isSquare ? '#fde047' : '#e0f2fe';
                ctx.font = '800 14px -apple-system, Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(label, W / 2, OY - 39);
                ctx.restore();
            }

            // Energy Chain Line
            if (chain.length > 0) {
                const lineCol = chainColor >= 0 ? GEM_COLORS[chainColor].fill : '#fde047';
                ctx.save();
                ctx.strokeStyle = isSquare ? '#fde047' : lineCol;
                ctx.lineWidth = 10;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.shadowColor = isSquare ? '#fde047' : lineCol;
                ctx.shadowBlur = 18;
                ctx.beginPath();
                chain.forEach((g, i) => i === 0 ? ctx.moveTo(g.x, g.y) : ctx.lineTo(g.x, g.y));
                if (dragging && !isSquare) ctx.lineTo(pointerPt.x, pointerPt.y);
                ctx.stroke();
                ctx.restore();
            }

            // Luminous Gems
            const t = performance.now() * 0.004;
            for (let r = 0; r < GRID; r++) {
                for (let c = 0; c < GRID; c++) {
                    const g = board[r][c];
                    if (!g) continue;
                    const inChain = chain.includes(g);
                    const rad = 22 * g.scale * (inChain ? 1.12 : 1);
                    ctx.save();
                    ctx.translate(g.x, g.y);
                    if (g.wild) {
                        const hue = (t * 90) % 360;
                        ctx.fillStyle = `hsl(${hue}, 92%, 62%)`;
                        ctx.shadowColor = `hsl(${hue}, 95%, 65%)`;
                        ctx.shadowBlur = 18;
                        ctx.beginPath();
                        ctx.arc(0, 0, rad, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.fillStyle = '#ffffff';
                        ctx.font = '900 18px Outfit, sans-serif';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillText('★', 0, 1);
                    } else {
                        const pal = GEM_COLORS[g.color];
                        ctx.fillStyle = pal.fill;
                        ctx.shadowColor = pal.glow;
                        ctx.shadowBlur = inChain ? 22 : 10;
                        ctx.beginPath();
                        ctx.arc(0, 0, rad, 0, Math.PI * 2);
                        ctx.fill();
                        // Specular Apple glass gloss
                        ctx.fillStyle = pal.hi;
                        ctx.globalAlpha = 0.55;
                        ctx.beginPath();
                        ctx.ellipse(-rad * 0.28, -rad * 0.3, rad * 0.34, rad * 0.2, -0.5, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    if (inChain) {
                        ctx.globalAlpha = 1;
                        ctx.strokeStyle = '#ffffff';
                        ctx.lineWidth = 3;
                        ctx.beginPath();
                        ctx.arc(0, 0, rad + 4, 0, Math.PI * 2);
                        ctx.stroke();
                    }
                    ctx.restore();
                }
            }
        }

        return {
            init() { reset('idle'); },
            start() { reset('playing'); },
            pause(p) { if (state === 'playing' && p) state = 'paused'; else if (state === 'paused' && !p) state = 'playing'; },
            update,
            draw,
            onPointerDown(pt) {
                if (state !== 'playing') return;
                pointerPt = pt;
                const g = gemAtPoint(pt);
                if (!g) return;
                dragging = true;
                chain = [g];
                chainColor = g.wild ? -1 : g.color;
                isSquare = false;
                g.scale = 1.24;
                SFX.chime(0, 0.1);
            },
            onPointerMove(pt) {
                pointerPt = pt;
                if (state !== 'playing' || !dragging) return;
                const g = gemAtPoint(pt);
                if (g) tryExtendChain(g);
            },
            onPointerUp() { commitChain(); }
        };
    }

    // =========================================================================
    // 10. SHELL ORCHESTRATOR, UI BINDINGS & GAME LOOP
    // =========================================================================
    const canvas = document.getElementById('gm2-canvas');
    const ctx = canvas.getContext('2d', { alpha: false });
    const overlayEl = document.getElementById('gm2-overlay');
    const modalBadge = document.getElementById('gm2-modal-badge');
    const modalTitle = document.getElementById('gm2-modal-title');
    const modalDesc = document.getElementById('gm2-modal-desc');
    const modalStars = document.getElementById('gm2-modal-stars');
    const modalStats = document.getElementById('gm2-modal-stats');
    const primaryBtn = document.getElementById('gm2-primary-btn');
    const secondaryRow = document.getElementById('gm2-secondary-row');
    const secondaryBtn = document.getElementById('gm2-secondary-btn');
    const nextGameBtn = document.getElementById('gm2-next-game-btn');
    const specialBtn = document.getElementById('gm2-special-btn');
    const pauseBtn = document.getElementById('gm2-pause-btn');
    const restartBtn = document.getElementById('gm2-restart-btn');
    const soundBtn = document.getElementById('gm2-sound-btn');
    const fsBtn = document.getElementById('gm2-fs-btn');

    let activeId = 'orbit';
    let activeGame = null;
    let modeState = 'idle'; // 'idle' | 'playing' | 'paused' | 'gameover'
    let specialAction = null;
    let runBestStart = 0;
    let runNewBestShown = false;
    let runStarsReached = 0;

    const api = {
        updateHUD(score, best) {
            const numScore = Number(score) || 0;
            const sEl = document.getElementById('gm2-score-val');
            const bEl = document.getElementById('gm2-best-val');
            if (sEl) sEl.textContent = String(score);
            if (bEl) bEl.textContent = String(best);
            const stars = getStarsFor(activeId, numScore);
            for (let i = 1; i <= 3; i++) {
                const pip = document.getElementById(`gm2-star-${i}`);
                if (pip) pip.classList.toggle('lit', i <= stars);
            }
            if (modeState === 'playing' && numScore > 0) {
                if (stars > runStarsReached) {
                    runStarsReached = stars;
                    const label = stars === 3 ? '⭐⭐⭐ 3 STARS!' : (stars === 2 ? '⭐⭐ 2 STARS!' : '⭐ STAR UNLOCKED!');
                    FX.popup(W * 0.5, 92, label, '#fde047', 24);
                    FX.burst(W * 0.5, 96, '#fde047', 16, 210, 4.2);
                    FX.ring(W * 0.5, 96, '#fde047', 84, 3.5);
                    SFX.fanfare();
                }
                if (!runNewBestShown && runBestStart > 0 && numScore > runBestStart) {
                    runNewBestShown = true;
                    FX.popup(W * 0.5, 134, '🏆 NEW BEST!', '#38bdf8', 26);
                    FX.burst(W * 0.5, 134, '#38bdf8', 22, 240, 4.5);
                    SFX.fanfare();
                    const liveBadge = document.getElementById('gm2-live-badge');
                    if (liveBadge) liveBadge.textContent = '🏆 NEW BEST!';
                }
            }
        },
        setExtra(label, val, visible) {
            const chip = document.getElementById('gm2-extra-chip');
            if (!chip) return;
            chip.hidden = !visible;
            if (visible) {
                document.getElementById('gm2-extra-label').textContent = label;
                document.getElementById('gm2-extra-val').textContent = val;
            }
        },
        setSpecialBtn(label, fn) {
            specialAction = fn || null;
            if (!specialBtn) return;
            if (!label) {
                specialBtn.hidden = true;
            } else {
                specialBtn.hidden = false;
                specialBtn.textContent = label;
            }
        },
        finishGame(id, finalScore, coinsEarned, summaryText) {
            modeState = 'gameover';
            const isNewBest = setBest(id, finalScore);
            const best = getBest(id);
            const stars = getStarsFor(id, finalScore);
            const bonusStarCoins = stars * 5;
            const totalGain = awardCoins(coinsEarned + bonusStarCoins, id, true);

            modalBadge.textContent = isNewBest ? '🏆 NEW RECORD!' : '✨ Run Complete';
            modalTitle.textContent = META_BY_ID[id].name;
            modalDesc.textContent = summaryText;
            modalStars.hidden = false;
            for (let i = 1; i <= 3; i++) {
                document.getElementById(`gm2-ov-s${i}`).classList.toggle('earned', i <= stars);
            }
            modalStats.hidden = false;
            document.getElementById('gm2-ov-score').textContent = String(finalScore);
            document.getElementById('gm2-ov-best').textContent = String(best);
            document.getElementById('gm2-ov-coins').textContent = `+${totalGain} 💰`;
            primaryBtn.textContent = '↻ Play Again';
            secondaryRow.hidden = false;
            secondaryBtn.textContent = '🎮 Game Mode 1';
            overlayEl.hidden = false;
            document.getElementById('gm2-live-badge').textContent = isNewBest ? '🏆 New Best!' : `Earned +${totalGain} 💰`;
            syncHeaderUI();
            renderShelf();
        }
    };

    const GAME_FACTORIES = {
        orbit: createOrbitGame,
        prism: createPrismGame,
        stack3d: createStack3DGame,
        skyhop: createSkyHopGame,
        vortex: createVortexGame,
        lumina: createLuminaGame
    };

    let viewScale = 1;
    let viewOffX = 0;
    let viewOffY = 0;

    function resizeCanvas() {
        const host = canvas.parentElement || canvas;
        const cssW = host.clientWidth || canvas.offsetWidth || canvas.getBoundingClientRect().width;
        const cssH = host.clientHeight || canvas.offsetHeight || canvas.getBoundingClientRect().height;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const tw = Math.max(320, Math.round(cssW * dpr));
        const th = Math.max(200, Math.round(cssH * dpr));
        if (canvas.width !== tw || canvas.height !== th) {
            canvas.width = tw;
            canvas.height = th;
        }
        // Uniform aspect-preserving scale so circles/gems/planets are NEVER stretched!
        viewScale = Math.min(canvas.width / W, canvas.height / H);
        viewOffX = (canvas.width - W * viewScale) / 2;
        viewOffY = (canvas.height - H * viewScale) / 2;
    }

    function canvasPt(e) {
        let cx, cy;
        if (window.Cube3D && typeof window.Cube3D.getCanvasPoint === 'function') {
            const p = window.Cube3D.getCanvasPoint(canvas, e);
            cx = p.x; cy = p.y;
        } else {
            const rect = canvas.getBoundingClientRect();
            const dprX = canvas.width / Math.max(1, rect.width);
            const dprY = canvas.height / Math.max(1, rect.height);
            cx = (e.clientX - rect.left) * dprX;
            cy = (e.clientY - rect.top) * dprY;
        }
        return {
            x: (cx - viewOffX) / Math.max(0.001, viewScale),
            y: (cy - viewOffY) / Math.max(0.001, viewScale)
        };
    }

    function showReadyOverlay(meta) {
        modeState = 'idle';
        modalBadge.textContent = `${meta.icon} Game Mode 2 Exclusive`;
        modalTitle.textContent = meta.name;
        modalDesc.textContent = meta.desc;
        modalStars.hidden = true;
        modalStats.hidden = true;
        primaryBtn.textContent = '▶ Play Now';
        secondaryRow.hidden = true;
        overlayEl.hidden = false;
        document.getElementById('gm2-live-badge').textContent = `3★ Targets: ${meta.stars.join(' / ')}`;
    }

    function startCurrentGame() {
        SFX.ensure();
        modeState = 'playing';
        runBestStart = getBest(activeId);
        runNewBestShown = false;
        runStarsReached = 0;
        overlayEl.hidden = true;
        pauseBtn.textContent = '⏸ Pause';
        document.getElementById('gm2-live-badge').textContent = 'Live • Playing';
        if (window.CubeLikesHistory && typeof window.CubeLikesHistory.recordPlay === 'function') {
            window.CubeLikesHistory.recordPlay('gm2:' + activeId, { explicitStart: true });
        }
        if (activeGame) activeGame.start();
    }

    function togglePause() {
        if (modeState === 'playing') {
            modeState = 'paused';
            if (activeGame) activeGame.pause(true);
            pauseBtn.textContent = '▶ Resume';
            modalBadge.textContent = '⏸ Paused';
            modalTitle.textContent = META_BY_ID[activeId].name;
            modalDesc.textContent = 'Take a breather — your run is safely paused.';
            modalStars.hidden = true;
            modalStats.hidden = true;
            primaryBtn.textContent = '▶ Resume';
            secondaryRow.hidden = false;
            secondaryBtn.textContent = '↻ Restart';
            overlayEl.hidden = false;
        } else if (modeState === 'paused') {
            modeState = 'playing';
            if (activeGame) activeGame.pause(false);
            pauseBtn.textContent = '⏸ Pause';
            overlayEl.hidden = true;
        }
    }

    function selectGame(id, autoStart = false) {
        const meta = META_BY_ID[id] || GAMES_META[0];
        activeId = meta.id;
        document.documentElement.style.setProperty('--game-accent', meta.accent);
        document.documentElement.style.setProperty('--game-accent-2', meta.accent2);

        // Update tablist ARIA state + scroll selected tab into view
        const tabs = document.querySelectorAll('.gm2-tab');
        tabs.forEach(t => {
            const on = t.dataset.gm2 === activeId;
            t.setAttribute('aria-selected', on ? 'true' : 'false');
            t.tabIndex = on ? 0 : -1;
            if (on) {
                t.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' });
            }
        });
        document.getElementById('gm2-stage-panel').setAttribute('aria-labelledby', `tab-${activeId}`);
        document.getElementById('gm2-hud-icon').textContent = meta.icon;
        document.getElementById('gm2-hud-name').textContent = meta.name;
        document.getElementById('gm2-hud-genre').textContent = meta.genre;
        document.getElementById('gm2-score-label').textContent = meta.scoreLabel;
        document.getElementById('gm2-controls-hint').textContent = meta.hint;

        activeGame = GAME_FACTORIES[activeId](api);
        runBestStart = getBest(activeId);
        runNewBestShown = false;
        runStarsReached = 0;
        activeGame.init();
        if (autoStart) startCurrentGame();
        else showReadyOverlay(meta);
        if (window.CubeLikesHistory && typeof window.CubeLikesHistory.syncGm2LikeButton === 'function') {
            window.CubeLikesHistory.syncGm2LikeButton(activeId);
        }
        if (window.Cube3D && typeof window.Cube3D.syncExternalStage === 'function') {
            if (!document.getElementById('btn-3d-gm2') && typeof window.Cube3D.initGameMode2Page === 'function') {
                window.Cube3D.initGameMode2Page(activeId);
            } else {
                window.Cube3D.syncExternalStage('btn-3d-gm2', 'gm2_' + activeId);
            }
        }
        renderShelf();
    }

    function starsHTML(count) {
        let html = '';
        for (let i = 1; i <= 3; i++) {
            html += `<span class="${i <= count ? 'st-on' : 'st-off'}">★</span>`;
        }
        return html;
    }

    function syncHeaderUI() {
        document.getElementById('gm2-coins-val').textContent = coinMath.show(storedCoins());
        let totalStars = 0;
        for (const m of GAMES_META) {
            const st = getStarsFor(m.id, getBest(m.id));
            totalStars += st;
            const ts = document.getElementById(`tab-stars-${m.id}`);
            if (ts) ts.innerHTML = starsHTML(st);
        }
        document.getElementById('gm2-total-stars').textContent = `${totalStars} / ${GAMES_META.length * 3}`;

        const acc = (typeof CubeAccounts !== 'undefined' && typeof CubeAccounts.getActiveAccount === 'function')
            ? CubeAccounts.getActiveAccount()
            : null;
        const nameEl = document.getElementById('gm2-account-name');
        const avEl = document.getElementById('gm2-account-avatar');
        if (acc && acc.name) {
            nameEl.textContent = acc.name;
            if (acc.avatarPhoto) {
                avEl.innerHTML = `<img class="gm2-avatar-img" src="${acc.avatarPhoto}" alt="">`;
            } else {
                avEl.textContent = acc.avatar || '😎';
            }
        } else {
            nameEl.textContent = 'Guest';
            avEl.textContent = '😎';
        }
    }

    function renderShelf() {
        const grid = document.getElementById('gm2-shelf-grid');
        if (!grid) return;
        grid.innerHTML = '';
        for (const m of GAMES_META) {
            const best = getBest(m.id);
            const st = getStarsFor(m.id, best);
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `gm2-app-card${m.id === activeId ? ' active' : ''}`;
            btn.innerHTML = `
                <div class="gm2-app-icon" style="background:${m.iconBg};">${m.icon}</div>
                <div class="gm2-app-meta">
                    <div class="gm2-app-title">${m.name}</div>
                    <div class="gm2-app-sub">${m.genre.split('•')[0].trim()}</div>
                    <div class="gm2-app-progress">
                        <span>${starsHTML(st)}</span>
                        <span>Best: ${best}</span>
                    </div>
                </div>
                <span class="gm2-app-get">${m.id === activeId ? 'Playing' : 'Play'}</span>
            `;
            btn.addEventListener('click', () => {
                selectGame(m.id, false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
            grid.appendChild(btn);
        }
    }

    // Event wiring
    const tablist = document.getElementById('gm2-tablist');
    const tabButtons = Array.from(tablist.querySelectorAll('.gm2-tab'));
    tabButtons.forEach((btn, idx) => {
        btn.addEventListener('click', () => selectGame(btn.dataset.gm2, false));
        btn.addEventListener('keydown', (e) => {
            let next = -1;
            if (e.key === 'ArrowRight') next = (idx + 1) % tabButtons.length;
            else if (e.key === 'ArrowLeft') next = (idx - 1 + tabButtons.length) % tabButtons.length;
            else if (e.key === 'Home') next = 0;
            else if (e.key === 'End') next = tabButtons.length - 1;
            if (next >= 0) {
                e.preventDefault();
                tabButtons[next].focus();
                selectGame(tabButtons[next].dataset.gm2, false);
            }
        });
    });

    // IntersectionObserver fallback for tab scroll edge fades (modern-web-guidance: tabs)
    if (!window.CSS || !CSS.supports('animation-timeline', 'scroll()')) {
        const first = tablist.firstElementChild;
        const last = tablist.lastElementChild;
        if (first && last && 'IntersectionObserver' in window) {
            const obs = new IntersectionObserver(entries => {
                for (const { target, intersectionRatio } of entries) {
                    tablist.classList.toggle(target === first ? 'more-start' : 'more-end', intersectionRatio < 1);
                }
            }, { root: tablist, threshold: 1, rootMargin: '1px' });
            obs.observe(first);
            obs.observe(last);
        }
    }

    primaryBtn.addEventListener('click', () => {
        if (modeState === 'paused') togglePause();
        else startCurrentGame();
    });
    secondaryBtn.addEventListener('click', () => {
        if (modeState === 'gameover') window.location.href = 'games.html';
        else startCurrentGame();
    });
    nextGameBtn.addEventListener('click', () => {
        const idx = GAMES_META.findIndex(g => g.id === activeId);
        const next = GAMES_META[(idx + 1) % GAMES_META.length];
        selectGame(next.id, false);
    });
    specialBtn.addEventListener('click', () => { if (specialAction) specialAction(); });
    pauseBtn.addEventListener('click', togglePause);
    restartBtn.addEventListener('click', startCurrentGame);

    function syncSoundBtn() {
        soundBtn.textContent = SFX.enabled ? '🔊' : '🔇';
        soundBtn.setAttribute('aria-pressed', SFX.enabled ? 'true' : 'false');
    }
    syncSoundBtn();
    soundBtn.addEventListener('click', () => {
        SFX.enabled = !SFX.enabled;
        localStorage.setItem(SOUND_KEY, SFX.enabled ? '1' : '0');
        syncSoundBtn();
        if (SFX.enabled) SFX.chime(5, 0.09);
    });

    const fsDock = document.getElementById('gm2-fs-controls-dock');
    const fsControlsBtn = document.getElementById('btn-gm2-fs-controls');
    const fsExitBtn = document.getElementById('btn-gm2-fs-exit');

    function syncGm2FsUI() {
        const on = document.body.classList.contains('gm2-fullscreen');
        const shown = on && document.body.classList.contains('gm2-fs-controls-shown');
        fsBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        fsBtn.textContent = on ? '✕' : '⛶';
        if (fsDock) fsDock.hidden = !on;
        if (fsControlsBtn) {
            fsControlsBtn.setAttribute('aria-checked', shown ? 'true' : 'false');
            fsControlsBtn.setAttribute('aria-label', shown ? 'Hide control buttons' : 'Show control buttons');
        }
    }
    function setGm2Fullscreen(on) {
        const want = Boolean(on);
        document.body.classList.toggle('gm2-fullscreen', want);
        // Start with Controls ON by default when entering fullscreen!
        document.body.classList.toggle('gm2-fs-controls-shown', want);
        syncGm2FsUI();
        setTimeout(resizeCanvas, 60);
    }
    fsBtn.addEventListener('click', () => {
        setGm2Fullscreen(!document.body.classList.contains('gm2-fullscreen'));
    });
    const bigBtn = document.getElementById('gm2-big-btn'); // the same button again beside the picture: on a phone the bar at the top is far away
    if (bigBtn) bigBtn.addEventListener('click', () => setGm2Fullscreen(true));
    if (fsControlsBtn) {
        fsControlsBtn.addEventListener('click', () => {
            if (!document.body.classList.contains('gm2-fullscreen')) return;
            document.body.classList.toggle('gm2-fs-controls-shown');
            syncGm2FsUI();
            setTimeout(resizeCanvas, 60);
        });
    }
    if (fsExitBtn) {
        fsExitBtn.addEventListener('click', () => setGm2Fullscreen(false));
    }

    const adminBtn = document.getElementById('gm2-admin-btn');
    if (adminBtn) {
        adminBtn.addEventListener('click', () => {
            if (window.CubeAdmin && typeof window.CubeAdmin.open === 'function') {
                window.CubeAdmin.open();
            }
        });
    }
    window.addEventListener('cube-admin-coins-changed', () => {
        syncHeaderUI();
    });
    if (window.CubePlatform && typeof window.CubePlatform.onAppLifecycle === 'function') {
        window.CubePlatform.onAppLifecycle({
            onPause() {
                if (modeState === 'playing') togglePause();
            },
            onResume() {
                if (typeof CubeAccounts !== 'undefined' && typeof CubeAccounts.syncActiveNow === 'function') {
                    CubeAccounts.syncActiveNow().catch(() => {});
                }
                syncHeaderUI();
            }
        });
    }

    // Pointer Controls on Canvas
    canvas.addEventListener('pointerdown', (e) => {
        SFX.ensure();
        canvas.setPointerCapture(e.pointerId);
        if (activeGame && activeGame.onPointerDown) activeGame.onPointerDown(canvasPt(e));
    });
    canvas.addEventListener('pointermove', (e) => {
        if (activeGame && activeGame.onPointerMove) activeGame.onPointerMove(canvasPt(e));
    });
    const endPtr = (e) => {
        if (activeGame && activeGame.onPointerUp) activeGame.onPointerUp(canvasPt(e));
    };
    canvas.addEventListener('pointerup', endPtr);
    canvas.addEventListener('pointercancel', endPtr);

    // Keyboard Controls
    window.addEventListener('keydown', (e) => {
        if (e.repeat) return;
        if (document.querySelector('dialog[open]')) return;
        if (e.code === 'KeyP' || e.code === 'Escape') {
            if (modeState === 'playing' || modeState === 'paused') {
                e.preventDefault();
                togglePause();
                return;
            }
        }
        if (e.code === 'KeyR' && modeState !== 'idle') {
            e.preventDefault();
            startCurrentGame();
            return;
        }
        if ((e.code === 'Space' || e.code === 'Enter') && !overlayEl.hidden) {
            e.preventDefault();
            if (modeState === 'paused') togglePause();
            else startCurrentGame();
            return;
        }
        if (modeState === 'playing' && activeGame && activeGame.onKeyDown) {
            if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
            activeGame.onKeyDown(e.code);
        }
    });
    window.addEventListener('keyup', (e) => {
        if (modeState === 'playing' && activeGame && activeGame.onKeyUp) {
            activeGame.onKeyUp(e.code);
        }
    });

    // Cloud Account Live Sync
    if (typeof CubeAccounts !== 'undefined' && typeof CubeAccounts.onChange === 'function') {
        CubeAccounts.onChange(() => {
            syncHeaderUI();
            renderShelf();
            if (window.CubeLikesHistory && typeof window.CubeLikesHistory.syncAllUI === 'function') {
                window.CubeLikesHistory.syncAllUI();
            }
            if (activeId) api.updateHUD(parseInt(document.getElementById('gm2-score-val').textContent || '0', 10) || 0, getBest(activeId));
        });
    }
    window.addEventListener('storage', (e) => {
        if (!e.key || e.key === COINS_KEY || e.key.startsWith('cube_gm2_')) {
            syncHeaderUI();
            renderShelf();
        }
    });
    window.addEventListener('focus', () => {
        if (typeof CubeAccounts !== 'undefined' && typeof CubeAccounts.syncActiveNow === 'function') {
            CubeAccounts.syncActiveNow().catch(() => {});
        }
        syncHeaderUI();
    });
    window.addEventListener('resize', resizeCanvas);

    // Expose safe debug/QA handle for verification
    window.GameMode2 = {
        selectGame,
        startCurrentGame,
        togglePause,
        getState: () => ({ activeId, modeState, coins: getCoins(), best: getBest(activeId) }),
        games: GAMES_META.map(g => g.id)
    };

    // Main High-DPI 60-120fps Loop
    let lastTs = performance.now();
    function frame(ts) {
        const rawDt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
        lastTs = ts;
        resizeCanvas();

        if (FX.hitstop > 0) {
            FX.hitstop = Math.max(0, FX.hitstop - rawDt);
        } else {
            if (activeGame) activeGame.update(rawDt);
            FX.update(rawDt);
        }

        // Full-bleed edge backdrop matching active game theme (zero black pillarbox bars!)
        const fillPal = {
            orbit: ['#1a143e', '#2a183b'],
            prism: ['#070b1a', '#0e172a'],
            stack3d: ['#0f1428', '#1a203b'],
            skyhop: ['#0c4a6e', '#38bdf8'],
            vortex: ['#0a1026', '#040712'],
            lumina: ['#090b1d', '#131630']
        }[activeId] || ['#060913', '#0c1222'];
        const fullBg = ctx.createLinearGradient(0, 0, 0, canvas.height);
        fullBg.addColorStop(0, fillPal[0]);
        fullBg.addColorStop(1, fillPal[1]);
        ctx.fillStyle = fullBg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.save();
        ctx.translate(viewOffX, viewOffY);
        ctx.scale(viewScale, viewScale);
        if (viewOffX > 6 || viewOffY > 6) {
            roundRectPath(ctx, 0, 0, W, H, 16);
            ctx.clip();
        }
        if (FX.shake > 0.2) {
            ctx.translate((Math.random() - 0.5) * FX.shake, (Math.random() - 0.5) * FX.shake);
        }
        if (activeGame) activeGame.draw(ctx);
        FX.draw(ctx);
        ctx.restore();
        if (viewOffX > 6 || viewOffY > 6) {
            ctx.save();
            ctx.translate(viewOffX, viewOffY);
            ctx.scale(viewScale, viewScale);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
            ctx.lineWidth = 1.5;
            roundRectPath(ctx, 0.75, 0.75, W - 1.5, H - 1.5, 16);
            ctx.stroke();
            ctx.restore();
        }

        requestAnimationFrame(frame);
    }

    // Boot
    syncHeaderUI();
    selectGame('orbit', false);
    if (window.CubeLikesHistory && typeof window.CubeLikesHistory.initGameMode2Page === 'function') {
        window.CubeLikesHistory.initGameMode2Page(activeId);
    }
    requestAnimationFrame(frame);
})();
