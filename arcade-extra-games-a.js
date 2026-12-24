// =========================================================================
// 🧊 AGENT COLE'S CUBE ARCADE — EXTRA GAMES PACK A (GAMES 29–35)
// 29. Stay in the Circle (Roblox Edition)  30. Cube Obby
// 31. Cube Slither                         32. Red Light, Green Light
// 33. Cube Tank Battle                     34. Cube Tower Defense
// 35. Cube Soccer
// =========================================================================
(function (global) {
    'use strict';

    const registry = Object.create(null);

    function safeSfx(type, arg) {
        try {
            if (typeof global.playSfx === 'function') global.playSfx(type, arg);
        } catch (_) {}
    }

    function safeAudio() {
        try {
            if (typeof global.getAudioContext === 'function') global.getAudioContext();
        } catch (_) {}
    }

    function safeCoins(amount, label, source, silentToast = true) {
        try {
            if (typeof global.addArcadeCoins === 'function' && amount > 0) {
                return global.addArcadeCoins(amount, label || 'Arcade Bonus!', { source, silentToast });
            }
        } catch (_) {}
        return 0;
    }

    function safeConfetti(count = 24) {
        try {
            if (typeof global.triggerConfetti === 'function') global.triggerConfetti(count);
        } catch (_) {}
    }

    function saveBestScore(storageKey, val, bestElId) {
        const clean = Math.max(0, Math.floor(val || 0));
        const prev = parseInt(localStorage.getItem(storageKey) || '0', 10) || 0;
        const best = Math.max(prev, clean);
        if (clean > prev) {
            try { localStorage.setItem(storageKey, String(best)); } catch (_) {}
            try {
                if (typeof global.CubeAccounts !== 'undefined' && typeof global.CubeAccounts.saveActiveProgress === 'function') {
                    global.CubeAccounts.saveActiveProgress();
                }
            } catch (_) {}
        }
        const el = bestElId ? document.getElementById(bestElId) : null;
        if (el) el.textContent = String(best);
        return best;
    }

    function readBestScore(storageKey) {
        return parseInt(localStorage.getItem(storageKey) || '0', 10) || 0;
    }

    function setElText(id, val) {
        const el = document.getElementById(id);
        if (el) el.textContent = String(val);
    }

    function isPanelActive(id) {
        const el = document.getElementById('panel-' + id);
        return !!(el && el.classList.contains('active'));
    }

    function isTypingTarget(e) {
        return !!(e && e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName));
    }

    function getCanvasPoint(canvas, e) {
        if (global.Cube3D && typeof global.Cube3D.getCanvasPoint === 'function') {
            return global.Cube3D.getCanvasPoint(canvas, e);
        }
        const rect = canvas.getBoundingClientRect();
        return {
            x: (e.clientX - rect.left) * (canvas.width / (rect.width || 1)),
            y: (e.clientY - rect.top) * (canvas.height / (rect.height || 1))
        };
    }

    function drawOverlay(ctx, w, h, title, sub, accent = '#fde047') {
        if (!title) return;
        ctx.save();
        ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
        ctx.fillRect(0, 0, w, h);
        const bw = Math.min(w - 36, 560);
        const bh = 136;
        const bx = (w - bw) / 2;
        const by = (h - bh) / 2;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
        ctx.strokeStyle = accent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 18);
        ctx.fill();
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = accent;
        ctx.font = '900 26px DynaPuff, Outfit, sans-serif';
        ctx.fillText(title, w / 2, by + 48);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '700 14px Outfit, sans-serif';
        ctx.fillText(sub || 'Tap screen or press START to play!', w / 2, by + 92);
        ctx.restore();
    }

    // 🎨 Unified Cube Skin & Chroma Aura Engine for EVERY extra game!
    // Uses global.CubeSkin (arcade-3d-fx.js) with built-in fallback palettes so any
    // equipped skin (lava, gold, rainbow, matrix, void, emerald, galaxy, diamond, omega)
    // automatically shows up across all games (no Chroma upgrade required!).
    const CHROMA_PALETTES = {
        default: ['#ef4444', '#facc15', '#3b82f6', '#22c55e'],
        gold: ['#f59e0b', '#fde68a', '#facc15', '#fff7cc'],
        matrix: ['#14532d', '#22c55e', '#16a34a', '#86efac'],
        void: ['#4c0519', '#e11d48', '#881337', '#fb7185'],
        emerald: ['#047857', '#34d399', '#10b981', '#a7f3d0'],
        galaxy: ['#4c1d95', '#38bdf8', '#a855f7', '#ec4899'],
        diamond: ['#0284c7', '#bae6fd', '#38bdf8', '#ffffff'],
        lava: ['#450a0a', '#ea580c', '#f97316', '#fde047'],
        omega: ['#00f0ff', '#ffd700', '#ff007f', '#a855f7']
    };
    const CHROMA_BODIES = {
        default: ['#1e293b', '#00f0ff'],
        gold: ['#78350f', '#ffd700'],
        matrix: ['#022c22', '#22c55e'],
        void: ['#18041d', '#f43f5e'],
        emerald: ['#064e3b', '#34d399'],
        galaxy: ['#1e1b4b', '#a855f7'],
        diamond: ['#0c4a6e', '#7dd3fc'],
        lava: ['#3b0a0a', '#f97316'],
        omega: ['#0f172a', '#ffd700']
    };
    function getChromaSkin() {
        try {
            if (global.CubeSkin && typeof global.CubeSkin.getPalette === 'function') {
                const pal = global.CubeSkin.getPalette();
                if (!pal.isCustom && !pal.chromaLevel) return null;
                return { level: pal.chromaLevel || 0, skin: pal.id, palette: pal };
            }
            let skinId = 'default';
            let lvl = 0;
            if (typeof global.getArcadeUpgrades === 'function') {
                const u = global.getArcadeUpgrades();
                if (u && u.cubeSkin) skinId = u.cubeSkin;
            }
            if (typeof global.getEffectiveUpgrades === 'function') {
                const eff = global.getEffectiveUpgrades();
                if (eff) {
                    if (eff.cubeSkin && skinId === 'default') skinId = eff.cubeSkin;
                    lvl = eff.chromaSkin || 0;
                }
            }
            if (skinId === 'default' && !lvl) return null;
            return { level: lvl, skin: skinId, palette: null };
        } catch (_) { return null; }
    }

    function drawMiniCubie(ctx, x, y, size, opts = {}) {
        const half = size / 2;
        // model: a special figure (alien, zombie, rock...) in place of the cube
        if (opts.model && global.CubeProps && global.CubeProps.draw(ctx, opts.model, x, y, size * (opts.grow || 1.25), { colors: opts.colors, angle: opts.rot, flip: opts.flip })) return;
        let body = opts.body || '#1e293b';
        let stroke = opts.stroke || '#0f172a';
        let stickers = opts.stickers || ['#ef4444', '#facc15', '#3b82f6', '#22c55e'];
        const wantsSkin = (opts.useSkin === true) || (opts.useSkin !== false && !opts.stickers);
        const chroma = wantsSkin ? getChromaSkin() : null;
        let activePal = null;
        if (chroma) {
            if (chroma.palette) {
                activePal = chroma.palette;
                if (activePal.isCustom) {
                    stickers = activePal.stickers4;
                    body = activePal.body;
                    if (!opts.stroke || opts.useSkin === true) stroke = activePal.border;
                }
            } else if (chroma.skin === 'rainbow') {
                const hue = Math.floor(((global.performance ? performance.now() : Date.now()) / 22) % 360);
                stickers = [`hsl(${hue},95%,58%)`, `hsl(${(hue + 90) % 360},95%,62%)`, `hsl(${(hue + 180) % 360},95%,58%)`, `hsl(${(hue + 270) % 360},95%,62%)`];
                body = '#0f172a';
                if (!opts.stroke || opts.useSkin === true) stroke = `hsl(${(hue + 30) % 360},100%,65%)`;
            } else if (chroma.skin !== 'default' && CHROMA_PALETTES[chroma.skin]) {
                stickers = CHROMA_PALETTES[chroma.skin];
                const bd = CHROMA_BODIES[chroma.skin];
                if (bd) {
                    body = bd[0];
                    if (!opts.stroke || opts.useSkin === true) stroke = bd[1];
                }
            }
            if (!activePal && chroma.level >= 3 && chroma.skin === 'default') {
                const hue = Math.floor(((global.performance ? performance.now() : Date.now()) / 25) % 360);
                stickers = [`hsl(${hue},90%,60%)`, `hsl(${(hue + 90) % 360},90%,65%)`, `hsl(${(hue + 180) % 360},90%,60%)`, `hsl(${(hue + 270) % 360},90%,65%)`];
            }
        }
        ctx.save();
        ctx.translate(x, y);
        if (opts.rot) ctx.rotate(opts.rot);
        if (chroma && (chroma.level >= 1 || chroma.skin === 'lava' || chroma.skin === 'omega' || chroma.skin === 'rainbow')) {
            try {
                const glowCol = (activePal && activePal.glow) ? activePal.glow : stickers[1] || stickers[0];
                ctx.shadowColor = glowCol;
                ctx.shadowBlur = chroma.level >= 2 ? size * 0.5 : (chroma.level >= 1 ? size * 0.36 : size * 0.24);
            } catch (_) {}
        }
        // The realistic 3D model, as soon as its picture is there
        if (global.CubeProps && global.CubeProps.hero(ctx, size, { body: opts.stroke || body, stickers, face: opts.face, lookX: opts.lookX })) { ctx.restore(); return; }
        ctx.fillStyle = body;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-half, -half, size, size, Math.max(4, size * 0.2));
        ctx.fill();
        ctx.stroke();
        try { ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; } catch (_) {}
        const pad = size * 0.14;
        const cell = (size - pad * 3) / 2;
        for (let i = 0; i < 4; i++) {
            ctx.fillStyle = stickers[i % stickers.length];
            const cx = -half + pad + (i % 2) * (cell + pad);
            const cy = -half + pad + Math.floor(i / 2) * (cell + pad);
            ctx.fillRect(cx, cy, cell, cell);
        }
        if (activePal && activePal.isCustom && global.CubeSkin && typeof global.CubeSkin.drawSpecialFx === 'function') {
            global.CubeSkin.drawSpecialFx(ctx, half, size, activePal);
        }
        if (opts.face !== false) {
            const look = opts.lookX || 0;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(-size * 0.18, -size * 0.08, Math.max(2.5, size * 0.11), 0, Math.PI * 2);
            ctx.arc(size * 0.18, -size * 0.08, Math.max(2.5, size * 0.11), 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(-size * 0.18 + look, -size * 0.08, Math.max(1.4, size * 0.055), 0, Math.PI * 2);
            ctx.arc(size * 0.18 + look, -size * 0.08, Math.max(1.4, size * 0.055), 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    function registerGame(id, api) {
        registry[id] = api;
    }

    const ExtraArcadeGames = {
        registry,
        helpers: {
            safeSfx, safeAudio, safeCoins, safeConfetti,
            saveBestScore, readBestScore, setElText,
            isPanelActive, isTypingTarget, getCanvasPoint,
            drawOverlay, drawMiniCubie, registerGame
        },
        getIds() {
            return Object.keys(registry);
        },
        pauseAll(excludeId) {
            for (const id of Object.keys(registry)) {
                if (id === excludeId) continue;
                const g = registry[id];
                if (g && g.isActive && g.isActive() && (!g.isPaused || !g.isPaused())) {
                    if (g.togglePause) g.togglePause();
                }
            }
        },
        stopAll() {
            for (const id of Object.keys(registry)) {
                const g = registry[id];
                if (g && g.stop) g.stop();
            }
        },
        start(id) {
            const g = registry[id];
            if (g && g.start) g.start();
        },
        togglePause(id) {
            const g = registry[id];
            if (g && g.togglePause) g.togglePause();
        },
        renderIdle(id) {
            const g = registry[id];
            if (g && g.isActive && !g.isActive() && g.renderIdle) {
                g.renderIdle();
            }
        },
        reloadBests() {
            for (const id of Object.keys(registry)) {
                const g = registry[id];
                if (g && g.reloadBest) g.reloadBest();
            }
        },
        initAll() {
            for (const id of Object.keys(registry)) {
                const g = registry[id];
                if (g && g.reloadBest) g.reloadBest();
                if (g && g.renderIdle) g.renderIdle();
            }
        }
    };

    global.ExtraArcadeGames = ExtraArcadeGames;

    function pauseOthers(myId) {
        try {
            if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames(myId);
        } catch (_) {}
        ExtraArcadeGames.pauseAll(myId);
    }

    // =========================================================================
    // GAME 29: ⭕ STAY IN THE CIRCLE (ROBLOX EDITION!)
    // Authentic Roblox Survival: Studded baseplate, glowing circle, out-of-circle
    // elimination timer, 11 named Roblox-Cubie rivals, 9 chaotic Roblox events!
    // =========================================================================
    (function initCircleGame() {
        const canvas = document.getElementById('canvas-circle');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_circle_best';
        const RIVAL_NAMES = [
            'NoobCube', 'BloxPro', 'Speed3x3', 'ObbieKid', 'Turbo2x2',
            'NeonBot', 'Mega5x5', 'EpicCube', 'CoolGuy', 'PixelCat', 'GoldRush'
        ];
        const RIVAL_PALETTES = [
            ['#facc15', '#3b82f6', '#22c55e', '#facc15'],
            ['#ef4444', '#fb923c', '#fde047', '#ef4444'],
            ['#38bdf8', '#a855f7', '#ec4899', '#38bdf8'],
            ['#4ade80', '#14b8a6', '#22d3ee', '#4ade80'],
            ['#f472b6', '#fb7185', '#fde047', '#f472b6'],
            ['#60a5fa', '#818cf8', '#c084fc', '#60a5fa']
        ];
        const JUMP_BTN = { x: W - 70, y: H - 56, r: 42 };
        const JOY_HOME = { x: 86, y: H - 80, baseR: 54, knobR: 23, maxDist: 44 };
        const OUT_LIMIT_SEC = 1.95;

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), round = 1, clock = 0;
        let player = { x: W / 2, y: H / 2, vx: 0, vy: 0, z: 0, vz: 0, outSec: 0, hitCd: 0 };
        let circle = { x: W / 2, y: H / 2, r: 178, tx: W / 2, ty: H / 2, tr: 178 };
        let nextCircle = null; // for TELEPORT event
        let rivals = [];
        let meteors = [];
        let lasers = [];
        let coins = [];
        let particles = [];
        let popups = [];
        let killFeed = [];
        let eventState = { type: 'CALM', label: '⭕ STAY INSIDE THE GREEN CIRCLE!', timer: 3.5, sweepAngle: 0, windX: 0, windY: 0, spawnCd: 0 };
        let eventsDone = 0;
        let joy = { ptrId: null, baseX: JOY_HOME.x, baseY: JOY_HOME.y, knobX: JOY_HOME.x, knobY: JOY_HOME.y, dx: 0, dy: 0 };
        let keys = { up: false, down: false, left: false, right: false };
        let lastWarnBeep = 0;
        let onlineRole = 'none', onlineSlot = 0, onlineRoster = [], onlineWinnerSlot = -1, onlineWinnerName = '';
        let guestInputs = Object.create(null);
        let guestJumpSeq = 0, hostLastJumpSeq = Object.create(null);

        function resetJoystick() {
            joy.ptrId = null;
            joy.baseX = JOY_HOME.x;
            joy.baseY = JOY_HOME.y;
            joy.knobX = JOY_HOME.x;
            joy.knobY = JOY_HOME.y;
            joy.dx = 0;
            joy.dy = 0;
        }

        function updateJoystickFromPoint(pt) {
            const rx = pt.x - joy.baseX;
            const ry = pt.y - joy.baseY;
            const dist = Math.hypot(rx, ry);
            const clamped = Math.min(JOY_HOME.maxDist, dist);
            const ang = Math.atan2(ry, rx);
            joy.knobX = joy.baseX + Math.cos(ang) * clamped;
            joy.knobY = joy.baseY + Math.sin(ang) * clamped;
            if (dist < 4) {
                joy.dx = 0;
                joy.dy = 0;
            } else {
                const mag = Math.min(1, dist / JOY_HOME.maxDist);
                joy.dx = Math.cos(ang) * mag;
                joy.dy = Math.sin(ang) * mag;
            }
        }

        // Cached studded Roblox baseplate canvas for 0-lag 60fps rendering!
        let baseplateCache = null;
        function getBaseplate() {
            if (baseplateCache) return baseplateCache;
            const c = document.createElement('canvas');
            c.width = W; c.height = H;
            const b = c.getContext('2d');
            b.fillStyle = '#334155';
            b.fillRect(0, 0, W, H);
            const tile = 36;
            for (let gx = 0; gx < W; gx += tile) {
                for (let gy = 0; gy < H; gy += tile) {
                    const even = ((gx / tile) + (gy / tile)) % 2 === 0;
                    b.fillStyle = even ? '#3f4e63' : '#364559';
                    b.fillRect(gx, gy, tile, tile);
                    // Classic Roblox plastic studs!
                    b.fillStyle = 'rgba(255,255,255,0.08)';
                    b.beginPath();
                    b.arc(gx + 10, gy + 10, 4.2, 0, Math.PI * 2);
                    b.arc(gx + 26, gy + 10, 4.2, 0, Math.PI * 2);
                    b.arc(gx + 10, gy + 26, 4.2, 0, Math.PI * 2);
                    b.arc(gx + 26, gy + 26, 4.2, 0, Math.PI * 2);
                    b.fill();
                    b.strokeStyle = 'rgba(15,23,42,0.22)';
                    b.lineWidth = 1;
                    b.stroke();
                }
            }
            // Arena outer caution stripe border
            b.strokeStyle = '#ef4444';
            b.lineWidth = 6;
            b.strokeRect(3, 3, W - 6, H - 6);
            baseplateCache = c;
            return c;
        }

        function spawnBurst(x, y, color, n = 12) {
            for (let i = 0; i < n; i++) {
                const a = Math.random() * Math.PI * 2;
                const s = 1.5 + Math.random() * 4.5;
                particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 3 + Math.random() * 4, color, life: 22 + Math.random() * 14 });
            }
            if (particles.length > 90) particles.splice(0, particles.length - 90);
        }

        function addFeed(msg, color = '#fde047') {
            killFeed.unshift({ msg, color, life: 4.0 });
            if (killFeed.length > 4) killFeed.pop();
        }

        function spawnRivals() {
            rivals = [];
            const humanPalettes = [
                ['#fb7185', '#f43f5e', '#fde047', '#ffffff'],
                ['#4ade80', '#22c55e', '#fde047', '#ffffff'],
                ['#c084fc', '#a855f7', '#38bdf8', '#ffffff']
            ];
            for (let i = 0; i < RIVAL_NAMES.length; i++) {
                const a = (i / RIVAL_NAMES.length) * Math.PI * 2 + Math.random() * 0.4;
                const dist = 35 + Math.random() * Math.max(40, circle.r - 45);
                const rosterEntry = (onlineRole !== 'none' && i < 3) ? onlineRoster.find(r => r.slot === i + 1) : null;
                rivals.push({
                    name: rosterEntry ? rosterEntry.name : RIVAL_NAMES[i],
                    humanSlot: rosterEntry ? rosterEntry.slot : 0,
                    x: circle.x + Math.cos(a) * dist,
                    y: circle.y + Math.sin(a) * dist,
                    vx: 0, vy: 0, z: 0, vz: 0,
                    alive: true, outSec: 0, hitCd: 0,
                    skill: 0.42 + Math.random() * 0.48,
                    wanderA: Math.random() * Math.PI * 2,
                    wanderT: 0.5 + Math.random() * 1.5,
                    palette: rosterEntry ? humanPalettes[i % humanPalettes.length] : RIVAL_PALETTES[i % RIVAL_PALETTES.length]
                });
            }
        }

        function aliveTotal() {
            let n = (player && player.alive !== false) ? 1 : 0;
            for (const r of rivals) if (r.alive) n++;
            return n;
        }

        function updateHud() {
            setElText('circle-score', Math.floor(score));
            setElText('circle-alive', `${aliveTotal()}/12`);
            setElText('circle-round', round);
            setElText('circle-best', best);
        }

        function doJump() {
            if (!active || paused) return;
            if (onlineRole === 'guest') {
                guestJumpSeq++;
                safeSfx('jump');
                if (global.CubeJoin) global.CubeJoin.pushNow('circle');
                return;
            }
            if (player.alive === false || player.z > 2) return;
            player.vz = 10.0;
            safeSfx('jump');
            spawnBurst(player.x, player.y + 10, '#38bdf8', 7);
        }

        function pickNextEvent() {
            eventsDone++;
            const pool = ['MOVE', 'SHRINK', 'SWEEPER', 'METEOR', 'WIND', 'ICE', 'TELEPORT', 'LASERS', 'COINS'];
            let next = pool[Math.floor(Math.random() * pool.length)];
            if (next === eventState.type) next = pool[(pool.indexOf(next) + 2) % pool.length];
            meteors = [];
            lasers = [];
            nextCircle = null;
            const speedBoost = Math.min(1.40, 1 + (round - 1) * 0.10 + eventsDone * 0.02);

            if (next === 'MOVE') {
                const pad = Math.max(100, circle.r + 16);
                circle.tx = pad + Math.random() * Math.max(40, W - pad * 2);
                circle.ty = pad + Math.random() * Math.max(40, H - pad * 2);
                circle.tr = Math.max(114, 160 - round * 5);
                eventState = { type: 'MOVE', label: '🏃 MOVING CIRCLE! Follow the glowing ring!', timer: 7.5, sweepAngle: 0, windX: 0, windY: 0, spawnCd: 0 };
            } else if (next === 'SHRINK') {
                circle.tr = Math.max(78, 108 - round * 4);
                eventState = { type: 'SHRINK', label: '📏 SHRINKING CIRCLE! Squeeze to the middle!', timer: 7.2, sweepAngle: 0, windX: 0, windY: 0, spawnCd: 0 };
            } else if (next === 'SWEEPER') {
                circle.tr = Math.max(128, Math.min(172, circle.r + 15));
                eventState = { type: 'SWEEPER', label: '🔄 SWEEPER BEAM! Press JUMP (Space/Button) over the red bar!', timer: 7.8, sweepAngle: 0, sweepSpeed: 1.30 * speedBoost, windX: 0, windY: 0, spawnCd: 0 };
            } else if (next === 'METEOR') {
                circle.tr = Math.max(132, Math.min(172, circle.r + 12));
                eventState = { type: 'METEOR', label: '☄️ METEOR SHOWER! Dodge the red danger rings!', timer: 7.6, sweepAngle: 0, windX: 0, windY: 0, spawnCd: 0.55 };
            } else if (next === 'WIND') {
                const a = Math.random() * Math.PI * 2;
                const force = 2.05 * speedBoost;
                circle.tr = Math.max(128, Math.min(170, circle.r + 10));
                eventState = { type: 'WIND', label: '🌪️ WIND GUST! Run against the wind!', timer: 6.8, sweepAngle: 0, windX: Math.cos(a) * force, windY: Math.sin(a) * force, spawnCd: 0 };
            } else if (next === 'ICE') {
                circle.tr = Math.max(124, Math.min(168, circle.r + 8));
                eventState = { type: 'ICE', label: '🧊 SLIPPERY ICE FLOOR! Watch your traction!', timer: 7.2, sweepAngle: 0, windX: 0, windY: 0, spawnCd: 0 };
            } else if (next === 'TELEPORT') {
                const nr = Math.max(122, 156 - round * 4);
                let nx = nr + 30 + Math.random() * (W - (nr + 30) * 2);
                let ny = nr + 30 + Math.random() * (H - (nr + 30) * 2);
                if (Math.hypot(nx - circle.x, ny - circle.y) < 150) {
                    nx = circle.x < W / 2 ? W - nr - 42 : nr + 42;
                    ny = circle.y < H / 2 ? H - nr - 42 : nr + 42;
                }
                nextCircle = { x: nx, y: ny, r: nr, countdown: 4.0 };
                eventState = { type: 'TELEPORT', label: '📍 CIRCLE TELEPORT! Sprint to the YELLOW circle!', timer: 6.6, sweepAngle: 0, windX: 0, windY: 0, spawnCd: 0 };
            } else if (next === 'LASERS') {
                circle.tr = Math.max(130, Math.min(172, circle.r + 12));
                eventState = { type: 'LASERS', label: '⚡ LASER SLICES! Dodge the glowing pink beams!', timer: 7.4, sweepAngle: 0, windX: 0, windY: 0, spawnCd: 0.72 };
            } else {
                circle.tr = Math.max(140, Math.min(180, circle.r + 18));
                eventState = { type: 'COINS', label: '💰 COIN RAIN! Grab golden coins inside the circle!', timer: 6.5, sweepAngle: 0, windX: 0, windY: 0, spawnCd: 0.25 };
            }
            safeSfx('warning');
            const st = document.getElementById('circle-status');
            if (st) st.textContent = eventState.label;
        }

        function startCircleGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('circle');
            active = true;
            paused = false;
            score = 0;
            round = 1;
            clock = 0;
            eventsDone = 0;
            circle = { x: W / 2, y: H / 2, r: 178, tx: W / 2, ty: H / 2, tr: 178 };
            nextCircle = null;
            player = { x: W / 2, y: H / 2, vx: 0, vy: 0, z: 0, vz: 0, outSec: 0, hitCd: 0, alive: true };
            onlineWinnerSlot = -1; onlineWinnerName = '';
            meteors = []; lasers = []; coins = []; particles = []; popups = []; killFeed = [];
            resetJoystick();
            spawnRivals();
            const humanCount = onlineRole !== 'none' ? onlineRoster.length : 1;
            const botCount = Math.max(0, 12 - humanCount);
            eventState = {
                type: 'CALM',
                label: onlineRole !== 'none'
                    ? `🌐 ONLINE ${humanCount}P + ${botCount} BOTS! Last human standing wins!`
                    : '⭕ STAY IN THE CIRCLE! Outlast 11 Roblox Cubies!',
                timer: 3.3, sweepAngle: 0, windX: 0, windY: 0, spawnCd: 0
            };
            addFeed('🎮 12 Cubies entered the Roblox Circle!', '#38bdf8');
            const st = document.getElementById('circle-status');
            if (st) st.textContent = eventState.label;
            const pBtn = document.getElementById('btn-circle-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseCircle() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-circle-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                resetJoystick();
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ PAUSED', 'Press P or Resume to stay in the circle!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function finishCircle(reason) {
            active = false;
            resetJoystick();
            if (raf) cancelAnimationFrame(raf);
            const finalScore = Math.floor(score);
            best = saveBestScore(BEST_KEY, finalScore, 'circle-best');
            const bonus = Math.floor(finalScore / 50);
            if (bonus > 0) safeCoins(bonus, 'Stay in the Circle!', 'circle', false);
            safeSfx('crash');
            updateHud();
            const st = document.getElementById('circle-status');
            if (st) st.textContent = `💀 ${reason} Final Score: ${finalScore} (Round ${round})`;
            draw('💀 YOU LEFT THE CIRCLE!', `${reason} • Score: ${finalScore} • Tap or START to retry!`, '#f87171');
        }

        function update(dt) {
            if (onlineRole === 'guest') {
                clock += dt;
                updateHud();
                return;
            }
            const step = dt * 60;
            clock += dt;
            score += dt * (8 + round * 2);

            // Event lifecycle
            eventState.timer -= dt;
            if (eventState.timer <= 0) {
                score += 25;
                popups.push({ x: player.x, y: player.y - 26, text: '+25 SURVIVED!', color: '#4ade80', life: 44 });
                pickNextEvent();
            }

            // Smooth circle movement & sizing
            const moveLerp = eventState.type === 'MOVE' ? 0.018 * step : 0.036 * step;
            circle.x += (circle.tx - circle.x) * Math.min(1, moveLerp);
            circle.y += (circle.ty - circle.y) * Math.min(1, moveLerp);
            circle.r += (circle.tr - circle.r) * Math.min(1, 0.028 * step);

            // Teleport countdown
            if (eventState.type === 'TELEPORT' && nextCircle) {
                nextCircle.countdown -= dt;
                if (nextCircle.countdown <= 0) {
                    circle.x = nextCircle.x; circle.y = nextCircle.y;
                    circle.tx = nextCircle.x; circle.ty = nextCircle.y;
                    circle.r = nextCircle.r; circle.tr = nextCircle.r;
                    nextCircle = null;
                    spawnBurst(circle.x, circle.y, '#4ade80', 18);
                    safeSfx('upgrade');
                }
            }

            // Sweeper spin
            if (eventState.type === 'SWEEPER') {
                eventState.sweepAngle += (eventState.sweepSpeed || 1.35) * dt;
            }

            // Spawn Meteors
            if (eventState.type === 'METEOR') {
                eventState.spawnCd -= dt;
                if (eventState.spawnCd <= 0 && meteors.length < 5) {
                    eventState.spawnCd = Math.max(0.52, 0.90 - round * 0.04);
                    const a = Math.random() * Math.PI * 2;
                    const d = Math.random() * Math.max(20, circle.r - 22);
                    meteors.push({ x: circle.x + Math.cos(a) * d, y: circle.y + Math.sin(a) * d, t: 1.25, maxT: 1.25, r: 27, boom: 0 });
                }
            }
            for (let i = meteors.length - 1; i >= 0; i--) {
                const m = meteors[i];
                if (m.boom > 0) {
                    m.boom -= dt;
                    if (m.boom <= 0) meteors.splice(i, 1);
                    continue;
                }
                m.t -= dt;
                if (m.t <= 0) {
                    m.boom = 0.28;
                    safeSfx('explosion');
                    spawnBurst(m.x, m.y, '#f97316', 14);
                    // Knockback player & rivals
                    const pd = Math.hypot(player.x - m.x, player.y - m.y);
                    if (pd < m.r + 20 && player.z < 18) {
                        const ka = Math.atan2(player.y - m.y, player.x - m.x);
                        player.vx += Math.cos(ka) * 8.2;
                        player.vy += Math.sin(ka) * 8.2;
                        safeSfx('bonk');
                        popups.push({ x: player.x, y: player.y - 24, text: '💥 BOOM!', color: '#fb923c', life: 32 });
                    }
                    for (const rv of rivals) {
                        if (!rv.alive) continue;
                        const rd = Math.hypot(rv.x - m.x, rv.y - m.y);
                        if (rd < m.r + 26) {
                            const ka = Math.atan2(rv.y - m.y, rv.x - m.x);
                            rv.vx += Math.cos(ka) * 12;
                            rv.vy += Math.sin(ka) * 12;
                        }
                    }
                }
            }

            // Spawn Lasers
            if (eventState.type === 'LASERS') {
                eventState.spawnCd -= dt;
                if (eventState.spawnCd <= 0 && lasers.length < 3) {
                    eventState.spawnCd = 1.45;
                    const a = Math.random() * Math.PI;
                    const off = (Math.random() - 0.5) * circle.r * 1.1;
                    lasers.push({ cx: circle.x + Math.cos(a + Math.PI / 2) * off, cy: circle.y + Math.sin(a + Math.PI / 2) * off, angle: a, warn: 1.15, fire: 0.42 });
                }
            }
            for (let i = lasers.length - 1; i >= 0; i--) {
                const ls = lasers[i];
                if (ls.warn > 0) {
                    ls.warn -= dt;
                    if (ls.warn <= 0) safeSfx('laser');
                } else {
                    ls.fire -= dt;
                    // Check distance to laser line
                    const nx = -Math.sin(ls.angle), ny = Math.cos(ls.angle);
                    const pDist = (player.x - ls.cx) * nx + (player.y - ls.cy) * ny;
                    if (Math.abs(pDist) < 15 && player.z < 14 && player.hitCd <= 0) {
                        const s = pDist >= 0 ? 1 : -1;
                        player.vx += nx * s * 7.6;
                        player.vy += ny * s * 7.6;
                        player.hitCd = 0.4;
                        safeSfx('bonk');
                    }
                    for (const rv of rivals) {
                        if (!rv.alive) continue;
                        const rDist = (rv.x - ls.cx) * nx + (rv.y - ls.cy) * ny;
                        if (Math.abs(rDist) < 18) {
                            const s = rDist >= 0 ? 1 : -1;
                            rv.vx += nx * s * 10;
                            rv.vy += ny * s * 10;
                        }
                    }
                    if (ls.fire <= 0) lasers.splice(i, 1);
                }
            }

            // Spawn Coins
            if (eventState.type === 'COINS') {
                eventState.spawnCd -= dt;
                if (eventState.spawnCd <= 0 && coins.length < 12) {
                    eventState.spawnCd = 0.38;
                    const a = Math.random() * Math.PI * 2;
                    const d = Math.random() * Math.max(25, circle.r - 22);
                    coins.push({ x: circle.x + Math.cos(a) * d, y: circle.y + Math.sin(a) * d, life: 7.5 });
                }
            }
            for (let i = coins.length - 1; i >= 0; i--) {
                coins[i].life -= dt;
                if (Math.hypot(player.x - coins[i].x, player.y - coins[i].y) < 24) {
                    const g = safeCoins(2, 'Circle Coin!', 'circle', true);
                    score += 15;
                    popups.push({ x: coins[i].x, y: coins[i].y - 12, text: `+${g || 2} 💰`, color: '#fde047', life: 34 });
                    coins.splice(i, 1);
                    continue;
                }
                if (coins[i].life <= 0) coins.splice(i, 1);
            }

            // Player movement (Keyboard > Minecraft/Roblox Drag Joystick)
            if (player.hitCd > 0) player.hitCd = Math.max(0, player.hitCd - dt);
            const isIce = eventState.type === 'ICE';
            const accel = isIce ? 0.42 : 1.22;
            const maxSpd = 5.4;
            let ix = 0, iy = 0;
            if (keys.left) ix -= 1;
            if (keys.right) ix += 1;
            if (keys.up) iy -= 1;
            if (keys.down) iy += 1;
            if (ix !== 0 || iy !== 0) {
                const mag = Math.hypot(ix, iy);
                ix /= mag; iy /= mag;
            } else if (joy.ptrId !== null) {
                ix = joy.dx;
                iy = joy.dy;
            }
            player.vx += ix * accel * step;
            player.vy += iy * accel * step;
            if (eventState.type === 'WIND') {
                player.vx += eventState.windX * 0.20 * step;
                player.vy += eventState.windY * 0.20 * step;
            }
            const damp = isIce ? Math.pow(0.955, step) : Math.pow(0.78, step);
            player.vx *= damp;
            player.vy *= damp;
            const curSpd = Math.hypot(player.vx, player.vy);
            if (curSpd > maxSpd * 1.9) {
                player.vx = (player.vx / curSpd) * maxSpd * 1.9;
                player.vy = (player.vy / curSpd) * maxSpd * 1.9;
            }
            player.x = Math.max(20, Math.min(W - 20, player.x + player.vx * step));
            player.y = Math.max(20, Math.min(H - 20, player.y + player.vy * step));

            // Player jump arc
            if (player.z > 0 || player.vz !== 0) {
                player.z += player.vz * step;
                player.vz -= 0.54 * step;
                if (player.z <= 0) { player.z = 0; player.vz = 0; }
            }

            // Sweeper collision check
            if (eventState.type === 'SWEEPER') {
                const bx = Math.cos(eventState.sweepAngle), by = Math.sin(eventState.sweepAngle);
                const checkSweep = (ent, isPlayer) => {
                    const rx = ent.x - circle.x, ry = ent.y - circle.y;
                    const proj = rx * bx + ry * by;
                    if (Math.abs(proj) > circle.r + 16) return;
                    const perp = Math.abs(-rx * by + ry * bx);
                    if (perp < 15 && ent.z < 16) {
                        const outA = Math.atan2(ry, rx);
                        const push = isPlayer ? 8.2 : 13.5;
                        ent.vx += Math.cos(outA) * push + (-by) * (isPlayer ? 2.6 : 3.5);
                        ent.vy += Math.sin(outA) * push + bx * (isPlayer ? 2.6 : 3.5);
                        if (isPlayer && ent.hitCd <= 0) {
                            ent.hitCd = 0.4;
                            safeSfx('bonk');
                            popups.push({ x: ent.x, y: ent.y - 24, text: '💥 BONK! JUMP!', color: '#f87171', life: 34 });
                        }
                    }
                };
                checkSweep(player, true);
                for (const rv of rivals) if (rv.alive) checkSweep(rv, false);
            }

            // Update Rival Roblox Cubies (Bots + Real Online Human Friends!)
            let anyRivalAlive = false;
            for (const rv of rivals) {
                if (!rv.alive) continue;
                anyRivalAlive = true;
                if (rv.hitCd > 0) rv.hitCd = Math.max(0, rv.hitCd - dt);
                if (rv.humanSlot > 0 && onlineRole === 'host') {
                    const gi = guestInputs[rv.humanSlot] || { ix: 0, iy: 0 };
                    const gix = Math.max(-1, Math.min(1, Number(gi.ix) || 0));
                    const giy = Math.max(-1, Math.min(1, Number(gi.iy) || 0));
                    rv.vx += gix * accel * step;
                    rv.vy += giy * accel * step;
                    if (eventState.type === 'WIND') {
                        rv.vx += eventState.windX * 0.20 * step;
                        rv.vy += eventState.windY * 0.20 * step;
                    }
                    rv.vx *= damp;
                    rv.vy *= damp;
                    const gSpd = Math.hypot(rv.vx, rv.vy);
                    if (gSpd > maxSpd * 1.9) {
                        rv.vx = (rv.vx / gSpd) * maxSpd * 1.9;
                        rv.vy = (rv.vy / gSpd) * maxSpd * 1.9;
                    }
                } else {
                    rv.wanderT -= dt;
                    if (rv.wanderT <= 0) {
                        rv.wanderT = 0.5 + Math.random() * 1.1;
                        rv.wanderA = Math.random() * Math.PI * 2;
                    }
                    const goalC = (eventState.type === 'TELEPORT' && nextCircle && nextCircle.countdown < 2.5 * rv.skill + 0.6)
                        ? nextCircle : circle;
                    const tx = goalC.x + Math.cos(rv.wanderA) * Math.max(10, goalC.r * 0.45);
                    const ty = goalC.y + Math.sin(rv.wanderA) * Math.max(10, goalC.r * 0.45);
                    const dx = tx - rv.x, dy = ty - rv.y;
                    const d = Math.hypot(dx, dy) || 1;
                    const rvSpd = (2.1 + rv.skill * 2.15) * (isIce ? 0.42 : 0.85);
                    rv.vx += (dx / d) * rvSpd * 0.32 * step;
                    rv.vy += (dy / d) * rvSpd * 0.32 * step;
                    if (eventState.type === 'WIND') {
                        rv.vx += eventState.windX * (0.28 - rv.skill * 0.08) * step;
                        rv.vy += eventState.windY * (0.28 - rv.skill * 0.08) * step;
                    }
                    if (eventState.type === 'SWEEPER' && rv.z <= 0 && Math.random() < 0.025 * rv.skill) {
                        rv.vz = 8.4;
                    }
                    rv.vx *= isIce ? Math.pow(0.96, step) : Math.pow(0.80, step);
                    rv.vy *= isIce ? Math.pow(0.96, step) : Math.pow(0.80, step);
                }
                if (rv.z > 0 || rv.vz !== 0) {
                    rv.z += rv.vz * step;
                    rv.vz -= 0.56 * step;
                    if (rv.z <= 0) { rv.z = 0; rv.vz = 0; }
                }
                rv.x = Math.max(16, Math.min(W - 16, rv.x + rv.vx * step));
                rv.y = Math.max(16, Math.min(H - 16, rv.y + rv.vy * step));

                const rvLimit = rv.humanSlot > 0 ? OUT_LIMIT_SEC : 1.15;
                const rvDist = Math.hypot(rv.x - circle.x, rv.y - circle.y);
                if (rvDist > circle.r - 4) {
                    rv.outSec += dt;
                    if (rv.outSec >= rvLimit) {
                        rv.alive = false;
                        score += 12;
                        safeCoins(1, 'Rival Out!', 'circle', true);
                        spawnBurst(rv.x, rv.y, '#ef4444', 12);
                        addFeed(`💥 ${rv.name} left the circle! (${aliveTotal()} left)`, '#fca5a5');
                        popups.push({ x: rv.x, y: rv.y - 16, text: `${rv.name} OUT! +12`, color: '#fca5a5', life: 42 });
                    }
                } else {
                    rv.outSec = Math.max(0, rv.outSec - dt * 1.5);
                }
            }

            // Check if Player is inside or outside the Safe Circle!
            if (player.alive !== false) {
                const pDist = Math.hypot(player.x - circle.x, player.y - circle.y);
                if (pDist > circle.r - 4) {
                    player.outSec += dt;
                    if (clock - lastWarnBeep > 0.35) {
                        lastWarnBeep = clock;
                        safeSfx('warning');
                    }
                    if (player.outSec >= OUT_LIMIT_SEC) {
                        if (onlineRole === 'host') {
                            player.alive = false;
                            spawnBurst(player.x, player.y, '#ef4444', 16);
                            addFeed(`💥 Host left the circle! (${aliveTotal()} left)`, '#fca5a5');
                        } else {
                            finishCircle('Stayed outside the Safe Circle too long!');
                            return;
                        }
                    }
                } else {
                    player.outSec = Math.max(0, player.outSec - dt * 2.1);
                }
            }

            // Online match end check: crown last surviving human!
            if (onlineRole === 'host') {
                const aliveHumans = [];
                if (player.alive !== false) aliveHumans.push({ slot: 0, name: (onlineRoster.find(r => r.slot === 0) || {}).name || 'Host' });
                for (const rv of rivals) if (rv.alive && rv.humanSlot > 0) aliveHumans.push({ slot: rv.humanSlot, name: rv.name });
                if (aliveHumans.length <= 1) {
                    onlineWinnerSlot = aliveHumans.length === 1 ? aliveHumans[0].slot : 0;
                    onlineWinnerName = aliveHumans.length === 1 ? aliveHumans[0].name : 'Draw';
                    active = false;
                    if (raf) cancelAnimationFrame(raf);
                    if (onlineWinnerSlot === 0) { safeCoins(20, 'Online Stay in the Circle Win!', 'circle', false); safeConfetti(30); safeSfx('fanfare'); }
                    else safeSfx('crash');
                    if (global.CubeJoin) global.CubeJoin.pushNow('circle');
                    draw(
                        onlineWinnerSlot === 0 ? '👑 YOU WON THE CIRCLE!' : `👑 ${onlineWinnerName} WON!`,
                        'Press 🔄 Rematch in the live bar for another round!',
                        onlineWinnerSlot === 0 ? '#fde047' : '#38bdf8'
                    );
                    return;
                }
            }

            // Check if Solo Player won Last One Standing!
            if (onlineRole === 'none' && !anyRivalAlive) {
                round++;
                score += 150;
                const g = safeCoins(15, `Circle Round ${round - 1} Victory!`, 'circle', false);
                safeSfx('fanfare');
                safeConfetti(28);
                addFeed(`👑 LAST ONE STANDING! +150 pts (+${g || 15} 💰) → Round ${round}!`, '#fde047');
                popups.push({ x: player.x, y: player.y - 34, text: `👑 VICTORY! ROUND ${round}!`, color: '#fde047', life: 70 });
                circle.tr = 165;
                spawnRivals();
                eventState = { type: 'CALM', label: `👑 ROUND ${round}! 11 NEW ROBLOX CUBIES JOINED!`, timer: 2.8, sweepAngle: 0, windX: 0, windY: 0, spawnCd: 0 };
            }

            // Update particles, popups, killFeed
            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.x += p.vx * step; p.y += p.vy * step; p.life -= step;
                if (p.life <= 0) particles.splice(i, 1);
            }
            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 0.7 * step; popups[i].life -= step;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            for (let i = killFeed.length - 1; i >= 0; i--) {
                killFeed[i].life -= dt;
                if (killFeed[i].life <= 0) killFeed.splice(i, 1);
            }

            if (Math.floor(score) > best) {
                best = saveBestScore(BEST_KEY, Math.floor(score), 'circle-best');
            }
            updateHud();
        }

        function draw(overlayTitle = '', overlaySub = '', overlayAccent = '#fde047') {
            const C3 = global.Cube3D;
            const use3D = Boolean(C3 && C3.isEnabled('circle'));
            const myActor = (onlineRole === 'guest' && onlineSlot > 0) ? (rivals.find(r => r.humanSlot === onlineSlot) || player) : player;
            const playerOut = Boolean(myActor && myActor.alive !== false && myActor.outSec > 0.02);
            const hostName = (onlineRoster[0] && onlineRoster[0].name) ? String(onlineRoster[0].name).slice(0, 12) : 'Host';

            if (use3D) {
                // =============================================================
                // 🧊 3D MODE: ROBLOX FLOATING 3D NEON ARENA STADIUM! (WebGL2 GPU Batched!)
                // =============================================================
                const GPU = global.CubeGPU;
                if (GPU) GPU.beginScene(ctx, W, H, { clear: '#020617' });
                C3.drawGradientRect(ctx, 0, 0, W, H * 0.55, '#020617', '#0f172a');
                C3.drawGradientRect(ctx, 0, H * 0.55, W, H * 0.45 + 1, '#0f172a', '#1e1b4b');
                // Twinkling void stars
                for (let s = 0; s < 26; s++) {
                    const sx = ((s * 97 + clock * 4) % W);
                    const sy = (s * 43) % (H * 0.42);
                    const sr = 1 + (s % 2);
                    C3.drawRect(ctx, sx, sy, sr, sr, 'rgba(226, 232, 240, 0.55)', null);
                }

                const cam = C3.makeTiltedCam(W, H, {
                    screenCy: H * 0.54, depthBase: 2.85, tiltStrength: 0.64,
                    scaleX: 0.88, tiltY: 0.72, heightScale: 1.08
                });

                // Thick floating 3D Baseplate slab!
                C3.drawBox(ctx, cam, 18, 22, W - 18, H - 22, -26, 0, '#334155', {
                    top: '#1e293b', front: '#0f172a', side: '#172033', stroke: '#38bdf8', lw: 1.6
                });
                // Perspective 3D studio grid lines on top of baseplate
                for (let gx = 48; gx < W - 18; gx += 48) {
                    const p0 = cam.project(gx, 22, 0), p1 = cam.project(gx, H - 22, 0);
                    C3.drawLine(ctx, p0.x, p0.y, p1.x, p1.y, 'rgba(56, 189, 248, 0.16)', 1);
                }
                for (let gy = 58; gy < H - 22; gy += 48) {
                    const p0 = cam.project(18, gy, 0), p1 = cam.project(W - 18, gy, 0);
                    C3.drawLine(ctx, p0.x, p0.y, p1.x, p1.y, 'rgba(56, 189, 248, 0.16)', 1);
                }

                // 3D Raised Glowing Safe Circle Arena Disk!
                const ringCol = playerOut ? '#ef4444' : (eventState.type === 'ICE' ? '#38bdf8' : '#22c55e');
                const ringFill = eventState.type === 'ICE' ? '#0ea5e9' : (playerOut ? '#7f1d1d' : '#15803d');
                C3.drawCylinder3D(ctx, cam, circle.x, circle.y, circle.r, 0, 7, ringFill, C3.shade(ringCol, 0.55), ringCol);
                const cTop = cam.project(circle.x, circle.y, 7);
                C3.drawEllipse(ctx, cTop.x, cTop.y, Math.max(4, (circle.r - 6) * cTop.sx), Math.max(3, (circle.r - 6) * cTop.sy), null, 'rgba(255, 255, 255, 0.72)', 2.5, 36);

                // Next Teleport Circle 3D Portal Preview (fill on GPU, dashed stroke & label deferred)
                let nextCircleOverlay = null;
                if (nextCircle) {
                    const np = cam.project(nextCircle.x, nextCircle.y, 8);
                    C3.drawEllipse(ctx, np.x, np.y, Math.max(4, nextCircle.r * np.sx), Math.max(3, nextCircle.r * np.sy), 'rgba(250, 204, 21, 0.16)', null, 0, 32);
                    nextCircleOverlay = { x: np.x, y: np.y, rx: Math.max(4, nextCircle.r * np.sx), ry: Math.max(3, nextCircle.r * np.sy), countdown: nextCircle.countdown };
                }

                // 3D Wind Streaks
                if (eventState.type === 'WIND') {
                    const wa = Math.atan2(eventState.windY, eventState.windX);
                    for (let i = 0; i < 14; i++) {
                        const t = ((clock * 260 + i * 73) % (W + 120)) - 60;
                        const wx0 = (i * 97 + Math.cos(wa) * t + W * 4) % W;
                        const wy0 = (i * 61 + Math.sin(wa) * t + H * 4) % H;
                        const p0 = cam.project(wx0, wy0, 24), p1 = cam.project(wx0 + Math.cos(wa) * 38, wy0 + Math.sin(wa) * 38, 24);
                        C3.drawLine(ctx, p0.x, p0.y, p1.x, p1.y, 'rgba(224, 242, 254, 0.6)', 2.5);
                    }
                }

                // 3D Floating Spinning Coins
                const coinLabels = [];
                for (const c of coins) {
                    const bob = 12 + Math.sin(clock * 6 + c.x) * 4;
                    C3.drawShadow(ctx, cam, c.x, c.y, 9, 7, 0.34);
                    const cp = cam.project(c.x, c.y, bob);
                    const cr = Math.max(5, 10 * cp.s);
                    C3.drawEllipse(ctx, cp.x, cp.y + 3, cr, cr * 0.85, '#d97706', null, 0, 14);
                    C3.drawEllipse(ctx, cp.x, cp.y, cr, cr * 0.85, '#facc15', '#92400e', 2, 14);
                    coinLabels.push({ x: cp.x, y: cp.y, cr });
                }

                // 3D Meteor Impact Rings & Falling Flaming 3D Meteors!
                for (const m of meteors) {
                    const gp = cam.project(m.x, m.y, 8);
                    if (m.boom > 0) {
                        C3.drawEllipse(ctx, gp.x, gp.y, m.r * 1.25 * gp.sx, m.r * 1.25 * gp.sy, 'rgba(249, 115, 22, 0.55)', '#fde047', 3, 24);
                        C3.drawEllipse(ctx, gp.x, gp.y - 8, m.r * 0.72 * gp.s, m.r * 0.52 * gp.s, 'rgba(251, 146, 60, 0.52)', null, 0, 20);
                    } else {
                        const prog = 1 - Math.max(0, m.t / (m.maxT || 1.25));
                        C3.drawEllipse(ctx, gp.x, gp.y, m.r * gp.sx, m.r * gp.sy, `rgba(239, 68, 68, ${0.15 + prog * 0.35})`, '#ef4444', 2.5, 22);
                        C3.drawEllipse(ctx, gp.x, gp.y, Math.max(2, m.r * prog * gp.sx), Math.max(2, m.r * prog * gp.sy), null, '#ef4444', 2.5, 20);
                        const alt = Math.max(0, (1 - prog) * 240);
                        C3.drawBox(ctx, cam, m.x - 13, m.y - 13, m.x + 13, m.y + 13, alt + 6, alt + 32, '#ef4444', {
                            top: '#fde047', front: '#f97316', side: '#991b1b', stroke: '#450a0a'
                        });
                    }
                }

                // 3D Laser Slice Walls!
                const warnLasers = [];
                for (const ls of lasers) {
                    const dx = Math.cos(ls.angle) * 520, dy = Math.sin(ls.angle) * 520;
                    const b0 = cam.project(ls.cx - dx, ls.cy - dy, 8), b1 = cam.project(ls.cx + dx, ls.cy + dy, 8);
                    if (ls.warn > 0) {
                        warnLasers.push({ b0, b1 });
                    } else {
                        const t0 = cam.project(ls.cx - dx, ls.cy - dy, 38), t1 = cam.project(ls.cx + dx, ls.cy + dy, 38);
                        C3.drawQuad(ctx, [b0, b1, t1, t0], 'rgba(236, 72, 153, 0.45)', '#f472b6', 2);
                        C3.drawLine(ctx, (b0.x + t0.x) * 0.5, (b0.y + t0.y) * 0.5, (b1.x + t1.x) * 0.5, (b1.y + t1.y) * 0.5, '#ffffff', 4);
                    }
                }

                // 3D Elevated Sweeper Arm & Central Tower Hub!
                if (eventState.type === 'SWEEPER') {
                    const bx = Math.cos(eventState.sweepAngle) * (circle.r + 12);
                    const by = Math.sin(eventState.sweepAngle) * (circle.r + 12);
                    C3.drawCylinder3D(ctx, cam, circle.x, circle.y, 15, 7, 34, '#fde047', '#1e293b', '#f59e0b');
                    const pA = cam.project(circle.x - bx, circle.y - by, 18);
                    const pB = cam.project(circle.x + bx, circle.y + by, 18);
                    const sA = cam.project(circle.x - bx, circle.y - by, 8);
                    const sB = cam.project(circle.x + bx, circle.y + by, 8);
                    C3.drawLine(ctx, sA.x, sA.y, sB.x, sB.y, 'rgba(2, 6, 23, 0.45)', 10);
                    C3.drawLine(ctx, pA.x, pA.y, pB.x, pB.y, '#ef4444', 13);
                    C3.drawLine(ctx, pA.x, pA.y, pB.x, pB.y, '#fde047', 4);
                }

                // Painter's depth-sorted 3D Rubik's Cube Rivals + Player!
                const actors = [];
                for (const rv of rivals) if (rv.alive) actors.push({ isPlayer: false, y: rv.y, rv });
                if (player.alive !== false) actors.push({ isPlayer: true, y: player.y });
                actors.sort((a, b) => a.y - b.y);
                const actorTags = [];

                for (const ac of actors) {
                    if (ac.isPlayer) {
                        const isMe = onlineRole !== 'guest';
                        const pts = C3.drawRubikCube3D(ctx, cam, player.x, player.y, 7 + player.z, isMe ? 30 : 26, {
                            useSkin: isMe,
                            outline: player.outSec > 0.02 ? '#ef4444' : (isMe ? undefined : '#facc15')
                        });
                        const tagX = (pts.tBL.x + pts.tBR.x) * 0.5;
                        const tagY = Math.min(pts.tBL.y, pts.tBR.y) - 10;
                        const lbl = isMe ? 'YOU' : ('👥 ' + hostName);
                        actorTags.push({ tagX, tagY, lbl, tw: Math.max(40, lbl.length * 6.8 + 12), isMe, isHuman: true });
                    } else {
                        const rv = ac.rv;
                        const isMe = onlineRole === 'guest' && rv.humanSlot === onlineSlot;
                        const isHuman = rv.humanSlot > 0;
                        const pts = C3.drawRubikCube3D(ctx, cam, rv.x, rv.y, 7 + rv.z, isMe ? 30 : (isHuman ? 26 : 23), {
                            useSkin: isMe,
                            topColors: rv.palette, frontColors: rv.palette,
                            outline: rv.outSec > 0.02 ? '#ef4444' : (isMe ? undefined : (isHuman ? '#facc15' : '#0f172a'))
                        });
                        const tagX = (pts.tBL.x + pts.tBR.x) * 0.5;
                        const tagY = Math.min(pts.tBL.y, pts.tBR.y) - (isHuman ? 10 : 6);
                        const lbl = isMe ? 'YOU' : (isHuman ? ('👥 ' + rv.name) : rv.name);
                        actorTags.push({ tagX, tagY, lbl, tw: Math.max(isMe ? 40 : 56, lbl.length * 6.5 + 12), isMe, isHuman });
                    }
                }

                // 3D-projected Particles (on GPU!)
                for (const p of particles) {
                    const pp = cam.project(p.x, p.y, 18);
                    C3.drawRect(ctx, pp.x - p.r / 2, pp.y - p.r / 2, p.r * pp.s, p.r * pp.s, p.color, null);
                }

                if (GPU) GPU.endScene(ctx);

                // Post-GPU crisp 2D overlays (dashed rings, warn lines, coin $, player badges, popups)
                if (nextCircleOverlay) {
                    ctx.save();
                    ctx.setLineDash([8, 6]);
                    ctx.lineWidth = 3.5;
                    ctx.strokeStyle = '#fde047';
                    ctx.beginPath();
                    ctx.ellipse(nextCircleOverlay.x, nextCircleOverlay.y, nextCircleOverlay.rx, nextCircleOverlay.ry, 0, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.setLineDash([]);
                    ctx.fillStyle = '#fde047';
                    ctx.font = '900 18px DynaPuff, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText(`NEW CIRCLE: ${Math.max(0.1, nextCircleOverlay.countdown).toFixed(1)}s`, nextCircleOverlay.x, nextCircleOverlay.y);
                    ctx.restore();
                }
                if (warnLasers.length) {
                    ctx.save();
                    ctx.setLineDash([8, 8]);
                    ctx.strokeStyle = 'rgba(244, 114, 182, 0.85)'; ctx.lineWidth = 3;
                    for (const wl of warnLasers) {
                        ctx.beginPath(); ctx.moveTo(wl.b0.x, wl.b0.y); ctx.lineTo(wl.b1.x, wl.b1.y); ctx.stroke();
                    }
                    ctx.restore();
                }
                if (coinLabels.length) {
                    ctx.save();
                    ctx.fillStyle = '#fef9c3'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    for (const cl of coinLabels) {
                        ctx.font = `900 ${Math.round(cl.cr * 1.1)}px sans-serif`;
                        ctx.fillText('$', cl.x, cl.y + 0.5);
                    }
                    ctx.restore();
                }
                for (const t of actorTags) {
                    ctx.save();
                    ctx.font = (t.isHuman ? '900 11px' : '700 10px') + ' Outfit, sans-serif'; ctx.textAlign = 'center';
                    ctx.fillStyle = t.isMe ? '#0284c7' : (t.isHuman ? '#d97706' : 'rgba(15,23,42,0.72)');
                    ctx.beginPath(); ctx.roundRect(t.tagX - t.tw / 2, t.tagY - 11, t.tw, 14, t.isHuman ? 6 : 3); ctx.fill();
                    ctx.fillStyle = t.isHuman ? '#ffffff' : '#e2e8f0';
                    ctx.fillText(t.lbl, t.tagX, t.tagY);
                    ctx.restore();
                }
                ctx.font = '900 15px Outfit, sans-serif'; ctx.textAlign = 'center';
                for (const pp of popups) {
                    const pr = cam.project(pp.x, pp.y, 38);
                    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
                    ctx.strokeText(pp.text, pr.x, pr.y);
                    ctx.fillStyle = pp.color; ctx.fillText(pp.text, pr.x, pr.y);
                }
            } else {
            ctx.drawImage(getBaseplate(), 0, 0);

            // Safe Circle Floor Glow
            ctx.save();
            ctx.beginPath();
            ctx.arc(circle.x, circle.y, circle.r, 0, Math.PI * 2);
            if (eventState.type === 'ICE') {
                ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
            } else {
                ctx.fillStyle = playerOut ? 'rgba(239, 68, 68, 0.16)' : 'rgba(34, 197, 94, 0.22)';
            }
            ctx.fill();
            ctx.lineWidth = 6;
            ctx.strokeStyle = playerOut ? '#ef4444' : (eventState.type === 'ICE' ? '#38bdf8' : '#22c55e');
            ctx.stroke();
            ctx.lineWidth = 2;
            ctx.strokeStyle = 'rgba(255,255,255,0.65)';
            ctx.beginPath();
            ctx.arc(circle.x, circle.y, Math.max(4, circle.r - 5), 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();

            // Next Teleport Circle Preview
            if (nextCircle) {
                ctx.save();
                ctx.setLineDash([10, 8]);
                ctx.lineWidth = 4;
                ctx.strokeStyle = '#fde047';
                ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
                ctx.beginPath();
                ctx.arc(nextCircle.x, nextCircle.y, nextCircle.r, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.fillStyle = '#fde047';
                ctx.font = '900 22px DynaPuff, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(`NEW CIRCLE: ${Math.max(0.1, nextCircle.countdown).toFixed(1)}s`, nextCircle.x, nextCircle.y);
                ctx.restore();
            }

            // Wind streaks
            if (eventState.type === 'WIND') {
                ctx.save();
                ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
                ctx.lineWidth = 3;
                const wa = Math.atan2(eventState.windY, eventState.windX);
                for (let i = 0; i < 14; i++) {
                    const t = ((clock * 260 + i * 73) % (W + 120)) - 60;
                    const sx = (i * 97 + Math.cos(wa) * t + W * 4) % W;
                    const sy = (i * 61 + Math.sin(wa) * t + H * 4) % H;
                    ctx.beginPath();
                    ctx.moveTo(sx, sy);
                    ctx.lineTo(sx + Math.cos(wa) * 34, sy + Math.sin(wa) * 34);
                    ctx.stroke();
                }
                ctx.restore();
            }

            // Coins
            for (const c of coins) {
                ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(c.x, c.y, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef9c3'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
                ctx.fillText('$', c.x, c.y + 4);
            }

            // Meteor targets & explosions
            for (const m of meteors) {
                ctx.save();
                if (m.boom > 0) {
                    ctx.fillStyle = 'rgba(249, 115, 22, 0.65)';
                    ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 1.25, 0, Math.PI * 2); ctx.fill();
                } else {
                    const prog = 1 - Math.max(0, m.t / (m.maxT || 1.25));
                    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3;
                    ctx.fillStyle = `rgba(239, 68, 68, ${0.15 + prog * 0.35})`;
                    ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.beginPath(); ctx.arc(m.x, m.y, m.r * prog, 0, Math.PI * 2); ctx.stroke();
                }
                ctx.restore();
            }

            // Laser Slices
            for (const ls of lasers) {
                ctx.save();
                const dx = Math.cos(ls.angle) * 800, dy = Math.sin(ls.angle) * 800;
                ctx.beginPath();
                ctx.moveTo(ls.cx - dx, ls.cy - dy);
                ctx.lineTo(ls.cx + dx, ls.cy + dy);
                if (ls.warn > 0) {
                    ctx.setLineDash([8, 8]);
                    ctx.strokeStyle = 'rgba(244, 114, 182, 0.8)';
                    ctx.lineWidth = 3;
                } else {
                    ctx.strokeStyle = '#ec4899';
                    ctx.lineWidth = 14;
                    ctx.stroke();
                    ctx.strokeStyle = '#ffffff';
                    ctx.lineWidth = 5;
                }
                ctx.stroke();
                ctx.restore();
            }

            // Sweeper Beam
            if (eventState.type === 'SWEEPER') {
                const bx = Math.cos(eventState.sweepAngle) * (circle.r + 12);
                const by = Math.sin(eventState.sweepAngle) * (circle.r + 12);
                ctx.save();
                ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 14; ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(circle.x - bx, circle.y - by);
                ctx.lineTo(circle.x + bx, circle.y + by);
                ctx.stroke();
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4;
                ctx.stroke();
                ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.arc(circle.x, circle.y, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.restore();
            }

            // Rival Roblox Cubies (+ Online Friends!)
            for (const rv of rivals) {
                if (!rv.alive) continue;
                const isMe = onlineRole === 'guest' && rv.humanSlot === onlineSlot;
                const isHuman = rv.humanSlot > 0;
                const sz = isMe ? 30 : (isHuman ? 26 : 22);
                ctx.fillStyle = 'rgba(0,0,0,0.34)';
                ctx.beginPath(); ctx.ellipse(rv.x, rv.y + sz * 0.48, sz * 0.5, sz * 0.22, 0, 0, Math.PI * 2); ctx.fill();
                drawMiniCubie(ctx, rv.x, rv.y - rv.z, sz, {
                    useSkin: isMe,
                    stickers: rv.palette,
                    stroke: rv.outSec > 0.02 ? '#ef4444' : (isMe ? undefined : (isHuman ? '#facc15' : '#0f172a'))
                });
                const lbl = isMe ? 'YOU' : (isHuman ? ('👥 ' + rv.name) : rv.name);
                const tw = Math.max(isMe ? 40 : 56, lbl.length * 6.5 + 12);
                ctx.font = (isHuman ? '900 11px' : '700 10px') + ' Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = isMe ? '#0284c7' : (isHuman ? '#d97706' : 'rgba(15,23,42,0.72)');
                ctx.beginPath(); ctx.roundRect(rv.x - tw / 2, rv.y - rv.z - (sz * 0.5 + 16), tw, 14, isHuman ? 6 : 3); ctx.fill();
                ctx.fillStyle = isHuman ? '#ffffff' : '#e2e8f0';
                ctx.fillText(lbl, rv.x, rv.y - rv.z - (sz * 0.5 + 5));
            }

            // Host / Solo Player Cubie
            if (player.alive !== false) {
                const isMe = onlineRole !== 'guest';
                const sz = isMe ? 30 : 26;
                ctx.fillStyle = 'rgba(0,0,0,0.42)';
                ctx.beginPath(); ctx.ellipse(player.x, player.y + 14, 15, 6.5, 0, 0, Math.PI * 2); ctx.fill();
                drawMiniCubie(ctx, player.x, player.y - player.z, sz, {
                    useSkin: isMe,
                    stroke: player.outSec > 0.02 ? '#ef4444' : (isMe ? undefined : '#facc15'),
                    lookX: Math.max(-2.5, Math.min(2.5, player.vx * 0.5))
                });
                const lbl = isMe ? 'YOU' : ('👥 ' + hostName);
                const tw = Math.max(40, lbl.length * 6.8 + 12);
                ctx.font = '900 11px Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = isMe ? '#0284c7' : '#d97706';
                ctx.beginPath(); ctx.roundRect(player.x - tw / 2, player.y - player.z - 32, tw, 14, 6); ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.fillText(lbl, player.x, player.y - player.z - 21);
            }

            // Particles & Popups
            for (const p of particles) {
                ctx.fillStyle = p.color;
                ctx.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r);
            }
            ctx.font = '900 15px Outfit, sans-serif'; ctx.textAlign = 'center';
            for (const pp of popups) {
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
                ctx.strokeText(pp.text, pp.x, pp.y);
                ctx.fillStyle = pp.color; ctx.fillText(pp.text, pp.x, pp.y);
            }
            }

            // Top Roblox Event Banner
            ctx.save();
            ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(W / 2 - 235, 10, 470, 34, 12); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fde047'; ctx.font = '800 14px DynaPuff, Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(`${eventState.label} (${Math.max(0, eventState.timer).toFixed(1)}s)`, W / 2, 31);
            ctx.restore();

            // Kill-feed notifications (top-left)
            ctx.textAlign = 'left'; ctx.font = '700 11px Outfit, sans-serif';
            for (let i = 0; i < killFeed.length; i++) {
                const kf = killFeed[i];
                ctx.fillStyle = 'rgba(15,23,42,0.72)';
                ctx.fillRect(12, 52 + i * 20, 240, 17);
                ctx.fillStyle = kf.color;
                ctx.fillText(kf.msg, 18, 64 + i * 20);
            }

            // Out-of-Circle Urgent Warning Bar (or Spectating Banner in Online Mode)!
            if (onlineRole !== 'none' && active && myActor && myActor.alive === false) {
                ctx.save();
                ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
                ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(W / 2 - 165, H - 54, 330, 34, 12); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fde047'; ctx.font = '900 14px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText('👻 ELIMINATED — SPECTATING FRIENDS...', W / 2, H - 32);
                ctx.restore();
            } else if (playerOut && active) {
                const left = Math.max(0, OUT_LIMIT_SEC - myActor.outSec);
                ctx.save();
                ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
                ctx.lineWidth = 14;
                ctx.strokeRect(7, 7, W - 14, H - 14);
                ctx.fillStyle = '#dc2626';
                ctx.beginPath(); ctx.roundRect(W / 2 - 165, H - 54, 330, 36, 12); ctx.fill();
                ctx.fillStyle = '#ffffff'; ctx.font = '900 16px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(`⚠️ GET BACK IN THE CIRCLE! ${left.toFixed(1)}s`, W / 2, H - 30);
                ctx.restore();
            }

            // Minecraft / Roblox-Style Drag Virtual Joystick (bottom-left, floats cleanly if dragged elsewhere!)
            {
                const kx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
                const ky = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
                const usingKeys = (kx !== 0 || ky !== 0);
                const bx = usingKeys ? JOY_HOME.x : joy.baseX;
                const by = usingKeys ? JOY_HOME.y : joy.baseY;
                let nx = joy.knobX, ny = joy.knobY;
                if (usingKeys) {
                    const km = Math.hypot(kx, ky) || 1;
                    nx = bx + (kx / km) * JOY_HOME.maxDist * 0.85;
                    ny = by + (ky / km) * JOY_HOME.maxDist * 0.85;
                }
                const activeJoy = joy.ptrId !== null || usingKeys;
                ctx.save();
                // Outer translucent joystick base ring
                ctx.fillStyle = activeJoy ? 'rgba(15, 23, 42, 0.68)' : 'rgba(15, 23, 42, 0.52)';
                ctx.strokeStyle = activeJoy ? 'rgba(56, 189, 248, 0.92)' : 'rgba(226, 232, 240, 0.55)';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(bx, by, JOY_HOME.baseR, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                // Subtle Minecraft-style 4-way directional arrows inside the joystick pad
                const dxDir = (nx - bx) / JOY_HOME.maxDist;
                const dyDir = (ny - by) / JOY_HOME.maxDist;
                const drawArrow = (ax, ay, rot, lit) => {
                    ctx.save();
                    ctx.translate(ax, ay);
                    ctx.rotate(rot);
                    ctx.fillStyle = lit ? '#38bdf8' : 'rgba(226, 232, 240, 0.42)';
                    ctx.beginPath();
                    ctx.moveTo(0, -6);
                    ctx.lineTo(5.5, 4);
                    ctx.lineTo(-5.5, 4);
                    ctx.closePath();
                    ctx.fill();
                    ctx.restore();
                };
                drawArrow(bx, by - 36, 0, dyDir < -0.3);
                drawArrow(bx, by + 36, Math.PI, dyDir > 0.3);
                drawArrow(bx - 36, by, -Math.PI / 2, dxDir < -0.3);
                drawArrow(bx + 36, by, Math.PI / 2, dxDir > 0.3);

                // Draggable glowing thumb knob
                ctx.fillStyle = activeJoy ? 'rgba(56, 189, 248, 0.92)' : 'rgba(241, 245, 249, 0.82)';
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.arc(nx, ny, JOY_HOME.knobR, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.strokeStyle = activeJoy ? 'rgba(15, 23, 42, 0.35)' : 'rgba(15, 23, 42, 0.25)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(nx, ny, JOY_HOME.knobR * 0.52, 0, Math.PI * 2);
                ctx.stroke();

                if (!activeJoy) {
                    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
                    ctx.font = '800 10px Outfit, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('DRAG TO MOVE', bx, by + JOY_HOME.baseR + 13);
                }
                ctx.restore();
            }

            // On-canvas Jump Button (bottom-right for phones/tablets/mouse!)
            ctx.save();
            ctx.fillStyle = (myActor && myActor.z > 0) ? 'rgba(56, 189, 248, 0.92)' : 'rgba(15, 23, 42, 0.84)';
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(JUMP_BTN.x, JUMP_BTN.y, JUMP_BTN.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.font = '900 13px DynaPuff, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🦘', JUMP_BTN.x, JUMP_BTN.y - 3);
            ctx.fillText('JUMP', JUMP_BTN.x, JUMP_BTN.y + 15);
            ctx.restore();

            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, overlayAccent);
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
            circle = { x: W / 2, y: H / 2, r: 178, tx: W / 2, ty: H / 2, tr: 178 };
            player = { x: W / 2, y: H / 2, vx: 0, vy: 0, z: 0, vz: 0, outSec: 0, hitCd: 0, alive: true };
            nextCircle = null; meteors = []; lasers = []; coins = []; killFeed = [];
            resetJoystick();
            spawnRivals();
            eventState = { type: 'CALM', label: '⭕ ROBLOX STAY IN THE CIRCLE!', timer: 9.9, sweepAngle: 0, windX: 0, windY: 0, spawnCd: 0 };
            updateHud();
            draw('⭕ STAY IN THE CIRCLE!', 'Drag the bottom-left Joystick (or WASD) to move • Tap JUMP over sweepers!', '#4ade80');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startCircleGame(); return; }
            if (paused) { togglePauseCircle(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (Math.hypot(pt.x - JUMP_BTN.x, pt.y - JUMP_BTN.y) <= JUMP_BTN.r + 12) {
                doJump();
                return;
            }
            if (joy.ptrId === null) {
                joy.ptrId = e.pointerId;
                try { if (typeof canvas.setPointerCapture === 'function') canvas.setPointerCapture(e.pointerId); } catch (_) {}
                // If pressing near the bottom-left joystick pad, keep it anchored there; otherwise spawn dynamic thumbstick at thumb!
                if (Math.hypot(pt.x - JOY_HOME.x, pt.y - JOY_HOME.y) <= JOY_HOME.baseR + 30) {
                    joy.baseX = JOY_HOME.x;
                    joy.baseY = JOY_HOME.y;
                } else {
                    joy.baseX = Math.max(JOY_HOME.baseR + 8, Math.min(W - 140, pt.x));
                    joy.baseY = Math.max(72, Math.min(H - JOY_HOME.baseR - 8, pt.y));
                }
                updateJoystickFromPoint(pt);
            }
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            if (joy.ptrId !== null && e.pointerId === joy.ptrId) {
                updateJoystickFromPoint(getCanvasPoint(canvas, e));
            }
        });
        const releaseJoy = (e) => {
            if (joy.ptrId !== null && (!e || e.pointerId === joy.ptrId)) {
                resetJoystick();
            }
        };
        canvas.addEventListener('pointerup', releaseJoy);
        canvas.addEventListener('pointercancel', releaseJoy);
        window.addEventListener('blur', resetJoystick);

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('circle') || isTypingTarget(e)) return;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); keys.left = true; }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); keys.right = true; }
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); keys.up = true; }
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); keys.down = true; }
            if (e.key === ' ') {
                e.preventDefault();
                if (!active) startCircleGame();
                else doJump();
            }
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = false;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.down = false;
        });

        global.startCircleGame = startCircleGame;
        global.togglePauseCircle = togglePauseCircle;
        if (global.Cube3D) global.Cube3D.mountToggle('circle', () => { if (!active) renderIdle(); else draw(); });
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P('circle', {
                title: '⭕ Stay in the Circle',
                desc: 'Online 2P–4P + Roblox Bots! Real friends join your circle — outlast every friend & robot to win!',
                allowSolo: true,
                allowLocal2P: false,
                allowMultiCount: true,
                soloLabel: '🤖 1P vs 11 Bots',
                onStartMatch(ctxInfo) {
                    onlineRole = ctxInfo.role;
                    onlineSlot = ctxInfo.mySlot || 0;
                    onlineRoster = Array.isArray(ctxInfo.roster) ? ctxInfo.roster.slice() : [];
                    guestInputs = Object.create(null);
                    hostLastJumpSeq = Object.create(null);
                    guestJumpSeq = 0;
                    startCircleGame();
                    const st = document.getElementById('circle-status');
                    if (st) st.textContent = `🌐 ONLINE (${ctxInfo.code}) • ${onlineRoster.length} Real Players + ${12 - onlineRoster.length} Bots! Stay inside the green circle!`;
                },
                onStopMatch() { onlineRole = 'none'; onlineSlot = 0; onlineRoster = []; active = false; if (raf) cancelAnimationFrame(raf); renderIdle(); },
                onSolo() { onlineRole = 'none'; onlineSlot = 0; onlineRoster = []; startCircleGame(); },
                packHostState() {
                    return {
                        c: [Math.round(circle.x), Math.round(circle.y), Math.round(circle.r)],
                        nc: nextCircle ? [Math.round(nextCircle.x), Math.round(nextCircle.y), Math.round(nextCircle.r), Number(nextCircle.countdown.toFixed(1))] : null,
                        ev: { t: eventState.type, l: eventState.label, sa: Number((eventState.sweepAngle || 0).toFixed(2)), tm: Number((eventState.timer || 0).toFixed(1)) },
                        p: [Math.round(player.x), Math.round(player.y), Math.round(player.z), player.alive === false ? 0 : 1, Number(player.outSec.toFixed(2))],
                        rv: rivals.map(r => [Math.round(r.x), Math.round(r.y), Math.round(r.z), r.alive ? 1 : 0, r.humanSlot || 0, r.name, Number((r.outSec || 0).toFixed(2))]),
                        mt: meteors.map(m => [Math.round(m.x), Math.round(m.y), Math.round(m.r), Number(m.t.toFixed(2)), Number(m.boom.toFixed(2))]),
                        ls: lasers.map(l => [Math.round(l.cx), Math.round(l.cy), Number(l.angle.toFixed(2)), Number(l.warn.toFixed(2)), Number(l.fire.toFixed(2))]),
                        cn: coins.map(c => [Math.round(c.x), Math.round(c.y)]),
                        sc: Math.floor(score), rd: round, over: !active && onlineWinnerSlot >= 0, win: onlineWinnerSlot, wn: onlineWinnerName
                    };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return;
                    if (Array.isArray(st.c)) { circle.x = st.c[0]; circle.y = st.c[1]; circle.r = st.c[2]; circle.tx = st.c[0]; circle.ty = st.c[1]; circle.tr = st.c[2]; }
                    nextCircle = Array.isArray(st.nc) ? { x: st.nc[0], y: st.nc[1], r: st.nc[2], countdown: st.nc[3] } : null;
                    if (st.ev) { eventState.type = st.ev.t; eventState.label = st.ev.l; eventState.sweepAngle = st.ev.sa; eventState.timer = st.ev.tm; }
                    if (Array.isArray(st.p)) { player.x = st.p[0]; player.y = st.p[1]; player.z = st.p[2]; player.alive = st.p[3] !== 0; player.outSec = st.p[4] || 0; }
                    if (Array.isArray(st.rv)) {
                        for (let i = 0; i < Math.min(rivals.length, st.rv.length); i++) {
                            const row = st.rv[i];
                            rivals[i].x = row[0]; rivals[i].y = row[1]; rivals[i].z = row[2];
                            rivals[i].alive = row[3] !== 0; rivals[i].humanSlot = row[4] || 0;
                            if (row[5]) rivals[i].name = row[5];
                            if (typeof row[6] === 'number') rivals[i].outSec = row[6];
                        }
                    }
                    if (Array.isArray(st.mt)) meteors = st.mt.map(m => ({ x: m[0], y: m[1], r: m[2], t: m[3], maxT: 1.25, boom: m[4] }));
                    if (Array.isArray(st.ls)) lasers = st.ls.map(l => ({ cx: l[0], cy: l[1], angle: l[2], warn: l[3], fire: l[4] }));
                    if (Array.isArray(st.cn)) coins = st.cn.map(c => ({ x: c[0], y: c[1], life: 5 }));
                    if (typeof st.sc === 'number') score = st.sc;
                    if (typeof st.rd === 'number') round = st.rd;
                    const stEl = document.getElementById('circle-status');
                    if (stEl && eventState.label) stEl.textContent = eventState.label;
                    updateHud();
                    if (st.over && active) {
                        active = false;
                        if (raf) cancelAnimationFrame(raf);
                        const iWon = st.win === onlineSlot;
                        if (iWon) { safeCoins(20, 'Online Stay in the Circle Win!', 'circle', false); safeConfetti(30); safeSfx('fanfare'); }
                        draw(iWon ? '👑 YOU WON THE CIRCLE!' : `👑 ${st.wn || 'Host'} WON!`, 'Press 🔄 Rematch in the live bar!', iWon ? '#fde047' : '#38bdf8');
                    }
                },
                packGuestInput() {
                    let ix = 0, iy = 0;
                    if (keys.left) ix -= 1;
                    if (keys.right) ix += 1;
                    if (keys.up) iy -= 1;
                    if (keys.down) iy += 1;
                    if (ix || iy) { const m = Math.hypot(ix, iy); ix /= m; iy /= m; }
                    else if (joy.ptrId !== null) { ix = joy.dx; iy = joy.dy; }
                    return { ix: Number(ix.toFixed(2)), iy: Number(iy.toFixed(2)), jSeq: guestJumpSeq };
                },
                applyGuestInput(inp, slot) {
                    if (!inp || onlineRole !== 'host') return;
                    const s = slot || 1;
                    guestInputs[s] = { ix: Number(inp.ix) || 0, iy: Number(inp.iy) || 0 };
                    if (inp.jSeq && inp.jSeq > (hostLastJumpSeq[s] || 0)) {
                        hostLastJumpSeq[s] = inp.jSeq;
                        const rv = rivals.find(r => r.humanSlot === s && r.alive);
                        if (rv && rv.z <= 2) rv.vz = 10.0;
                    }
                }
            });
        }
        registerGame('circle', {
            start: startCircleGame,
            togglePause: togglePauseCircle,
            stop() { active = false; paused = false; resetJoystick(); if (raf) cancelAnimationFrame(raf); },
            isActive: () => active,
            isPaused: () => paused,
            renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 30: 🏃 CUBE OBBY (ROBLOX PARKOUR OBSTACLE COURSE!)
    // Double-jump parkour, checkpoints, moving & disappearing rainbow tiles,
    // bounce pads, red kill-bricks, and touch buttons!
    // =========================================================================
    (function initObbyGame() {
        const canvas = document.getElementById('canvas-obby');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_obby_best';
        const COLORS = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7', '#ec4899'];
        const BTN_L = { x: 54, y: H - 52, r: 36 };
        const BTN_R = { x: 144, y: H - 52, r: 36 };
        const BTN_J = { x: W - 64, y: H - 54, r: 42 };
        const BTN_CAM_RESET = { x: W - 118, y: 12, w: 104, h: 30 };

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), stage = 1, lives = 3;
        let camX = 0, nextGenX = 0, platIndex = 0;
        let player = { x: 80, y: 240, vx: 0, vy: 0, grounded: false, jumpsLeft: 2, coyote: 0, invuln: 0 };
        let checkpoint = { x: 80, y: 240 };
        let platforms = [], coins = [], popups = [], particles = [];
        let keys = { left: false, right: false, camLeft: false, camRight: false, zoomIn: false, zoomOut: false };
        let activeTouches = new Map();

        // Roblox-Style 3D Orbit Camera (drag anywhere to look around 360° & tilt up/down!)
        const DEFAULT_YAW = 0.16;
        const DEFAULT_PITCH = 0.30;
        const DEFAULT_DIST = 250;
        let camYaw = DEFAULT_YAW;
        let camPitch = DEFAULT_PITCH;
        let camDist = DEFAULT_DIST;
        let smoothPivotY = 90;
        let camDrag = { id: null, startX: 0, startY: 0, lastX: 0, lastY: 0, moved: false, isRight: false };
        let lastPlayerScreenPos = { x: W * 0.5, y: H * 0.57 };

        function updateHud() {
            setElText('obby-score', score);
            setElText('obby-stage', stage);
            setElText('obby-lives', lives > 0 ? '❤️'.repeat(lives) : '💀');
            setElText('obby-best', best);
        }

        function spawnObbyChunk() {
            platIndex++;
            const isCheckpoint = platIndex % 8 === 0;
            const gap = isCheckpoint ? 72 : (64 + Math.random() * 58);
            const w = isCheckpoint ? 136 : (76 + Math.random() * 56);
            const prevY = platforms.length ? platforms[platforms.length - 1].baseY : 310;
            const targetY = Math.max(150, Math.min(345, prevY + (Math.random() - 0.5) * 110));
            const x = nextGenX + gap;
            let kind = 'solid';
            if (!isCheckpoint && platIndex > 2) {
                const r = Math.random();
                if (r < 0.22) kind = 'moving';
                else if (r < 0.36) kind = 'fade';
                else if (r < 0.48) kind = 'bounce';
            }
            const hasKill = !isCheckpoint && kind === 'solid' && w >= 102 && platIndex > 3 && Math.random() < 0.32;
            const pl = {
                x, y: targetY, baseY: targetY, baseX: x, w, h: 18,
                kind, isCheckpoint, reached: false,
                color: isCheckpoint ? '#22c55e' : COLORS[platIndex % COLORS.length],
                phase: Math.random() * Math.PI * 2,
                fadeTimer: -1, goneTimer: 0,
                killX: hasKill ? w * 0.42 : -1, killW: 22
            };
            platforms.push(pl);
            if (!isCheckpoint && Math.random() < 0.65) {
                coins.push({ x: x + w / 2, y: targetY - 34, got: false });
            }
            nextGenX = x + w;
        }

        function jumpObby() {
            if (!active || paused) return;
            if (player.grounded || player.coyote > 0 || player.jumpsLeft > 0) {
                player.vy = -10.8;
                if (!player.grounded && player.coyote <= 0) {
                    player.jumpsLeft = Math.max(0, player.jumpsLeft - 1);
                    popups.push({ x: player.x, y: player.y - 14, text: '✨ 2X JUMP', color: '#38bdf8', life: 22 });
                } else {
                    player.jumpsLeft = 1;
                }
                player.grounded = false;
                player.coyote = 0;
                safeSfx('jump');
            }
        }

        function respawnAtCheckpoint(msg) {
            lives--;
            safeSfx('bonk');
            updateHud();
            if (lives <= 0) {
                active = false;
                if (raf) cancelAnimationFrame(raf);
                best = saveBestScore(BEST_KEY, score, 'obby-best');
                const b = Math.floor(score / 45);
                if (b > 0) safeCoins(b, 'Cube Obby Parkour!', 'obby', false);
                safeSfx('crash');
                draw('🌋 OBBY OVER!', `Reached Stage ${stage} • Score: ${score} • Tap START to jump again!`, '#f87171');
                return;
            }
            player.x = checkpoint.x;
            player.y = checkpoint.y - 26;
            player.vx = 0; player.vy = 0;
            player.jumpsLeft = 2; player.invuln = 1.2;
            popups.push({ x: player.x, y: player.y - 20, text: msg || '🚩 CHECKPOINT!', color: '#fde047', life: 42 });
        }

        function startObbyGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('obby');
            active = true; paused = false;
            score = 0; stage = 1; lives = 3;
            camX = 0; platIndex = 0;
            platforms = [{ x: 20, y: 310, baseY: 310, baseX: 20, w: 150, h: 20, kind: 'solid', isCheckpoint: true, reached: true, color: '#22c55e', phase: 0, fadeTimer: -1, goneTimer: 0, killX: -1, killW: 0 }];
            nextGenX = 170;
            coins = []; popups = []; particles = [];
            for (let i = 0; i < 14; i++) spawnObbyChunk();
            player = { x: 80, y: 270, vx: 0, vy: 0, grounded: false, jumpsLeft: 2, coyote: 0, invuln: 0 };
            checkpoint = { x: 80, y: 270 };
            smoothPivotY = (350 - (player.y + 15)) * 1.15 + 24;
            const pBtn = document.getElementById('btn-obby-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseObby() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-obby-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ OBBY PAUSED', 'Press P or Resume to keep parkouring!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            const step = dt * 60;
            if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);

            let moveDir = 0;
            if (keys.left) moveDir -= 1;
            if (keys.right) moveDir += 1;
            for (const act of activeTouches.values()) {
                if (act === 'L') moveDir -= 1;
                if (act === 'R') moveDir += 1;
            }
            moveDir = Math.max(-1, Math.min(1, moveDir));
            player.vx += (moveDir * 5.2 - player.vx) * Math.min(1, 0.25 * step);
            player.vy += 0.52 * step;
            const prevY = player.y;
            player.x = Math.max(20, player.x + player.vx * step);
            player.y += player.vy * step;

            player.grounded = false;
            for (const pl of platforms) {
                if (pl.kind === 'moving') {
                    pl.phase += 0.032 * step;
                    pl.y = pl.baseY + Math.sin(pl.phase) * 42;
                }
                if (pl.kind === 'fade') {
                    if (pl.goneTimer > 0) {
                        pl.goneTimer -= dt;
                        continue;
                    }
                    if (pl.fadeTimer >= 0) {
                        pl.fadeTimer -= dt;
                        if (pl.fadeTimer <= 0) { pl.fadeTimer = -1; pl.goneTimer = 2.2; continue; }
                    }
                }
                // Landing collision
                if (player.vy >= 0 && prevY + 15 <= pl.y + 10 && player.y + 15 >= pl.y && player.x + 13 >= pl.x && player.x - 13 <= pl.x + pl.w) {
                    player.y = pl.y - 15;
                    player.grounded = true;
                    player.coyote = 0.12;
                    player.jumpsLeft = 2;
                    if (pl.kind === 'bounce') {
                        player.vy = -15.2;
                        player.grounded = false;
                        safeSfx('upgrade');
                        popups.push({ x: player.x, y: player.y - 18, text: '🌀 BOING!', color: '#38bdf8', life: 28 });
                    } else {
                        player.vy = 0;
                    }
                    if (pl.kind === 'fade' && pl.fadeTimer < 0) pl.fadeTimer = 0.72;
                    if (pl.isCheckpoint && !pl.reached) {
                        pl.reached = true;
                        stage++;
                        score += 60;
                        checkpoint = { x: pl.x + pl.w / 2, y: pl.y - 16 };
                        const g = safeCoins(5, `Obby Stage ${stage}!`, 'obby', true);
                        safeSfx('fanfare');
                        popups.push({ x: player.x, y: player.y - 26, text: `🚩 STAGE ${stage}! +${g || 5}💰`, color: '#4ade80', life: 52 });
                    }
                }
                // Red laser kill-brick on platform
                if (pl.killX >= 0 && player.invuln <= 0) {
                    const kx = pl.x + pl.killX;
                    if (player.x + 11 > kx && player.x - 11 < kx + pl.killW && player.y + 14 > pl.y - 10 && player.y - 14 < pl.y + 4) {
                        respawnAtCheckpoint('🔴 TOUCHED KILL-BRICK!');
                        return;
                    }
                }
            }
            if (!player.grounded && player.coyote > 0) player.coyote = Math.max(0, player.coyote - dt);

            // Distance score & coin pickups
            const distScore = Math.max(0, Math.floor((player.x - 80) / 14));
            if (distScore > score) score = distScore;
            for (const c of coins) {
                if (!c.got && Math.hypot(player.x - c.x, player.y - c.y) < 25) {
                    c.got = true;
                    score += 15;
                    const g = safeCoins(2, 'Obby Coin!', 'obby', true);
                    popups.push({ x: c.x, y: c.y - 10, text: `+${g || 2} 💰`, color: '#fde047', life: 30 });
                }
            }

            // Keyboard camera orbit (Q/E or ,/.) and Roblox zoom (I/O)
            if (keys.camLeft) camYaw -= 2.1 * dt;
            if (keys.camRight) camYaw += 2.1 * dt;
            if (keys.zoomIn) camDist = Math.max(150, camDist - 220 * dt);
            if (keys.zoomOut) camDist = Math.min(390, camDist + 220 * dt);

            // Smooth vertical pivot tracking so player cube stays right near center screen
            const targetPivotY = (350 - (player.y + 15)) * 1.15 + 24;
            smoothPivotY += (targetPivotY - smoothPivotY) * Math.min(1, 0.18 * step);

            // Camera & infinite procedural generation
            const targetCam = Math.max(0, player.x - W * 0.34);
            camX += (targetCam - camX) * Math.min(1, 0.14 * step);
            while (nextGenX < camX + W + 450) spawnObbyChunk();
            if (platforms.length > 36) platforms.splice(0, platforms.length - 36);
            coins = coins.filter(c => !c.got && c.x > camX - 120);

            // Lava fall check
            if (player.y > H - 22) {
                respawnAtCheckpoint('🌋 FELL IN LAVA!');
                return;
            }

            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 0.8 * step; popups[i].life -= step;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'obby-best');
            updateHud();
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#fde047') {
            const C3 = global.Cube3D;
            const use3D = Boolean(C3 && C3.isEnabled('obby'));

            if (use3D) {
                // =============================================================
                // 🧊 AUTHENTIC ROBLOX 3D ORBIT CAMERA OBBY!
                // - Player Cube sits centered slightly below middle (~57% Y)
                // - Drag anywhere (or Right-Drag / Q-E / Wheel) to orbit 360°
                //   & tilt up/down around your Cube just like Roblox!
                // =============================================================
                const toZ = (wx) => (wx - player.x) * 1.48;
                const toY = (wy) => (350 - wy) * 1.15;
                const pFootY = toY(player.y + 15);
                const pivotY = active ? smoothPivotY : (pFootY + 24);
                const focal = 420;
                const screenCx = W * 0.50;
                const screenCy = H * 0.555; // Places Player Cube right near middle, down a tiny bit (~57-58%)!

                const cosP = Math.cos(camPitch), sinP = Math.sin(camPitch);
                const cosY = Math.cos(camYaw), sinY = Math.sin(camYaw);
                // Camera eye orbiting around Target (0, pivotY, 0)
                const ex = sinY * cosP * camDist;
                const ey = pivotY + sinP * camDist;
                const ez = -cosY * cosP * camDist;

                // Orthonormal Camera Basis: Forward F, Right R, Up U
                const Fx = -sinY * cosP, Fy = -sinP, Fz = cosY * cosP;
                const Rx = cosY, Ry = 0, Rz = sinY;
                const Ux = -sinP * sinY, Uy = cosP, Uz = sinP * cosY;

                const toCamSpace = (wx, wy, wz) => {
                    const dx = wx - ex, dy = wy - ey, dz = wz - ez;
                    return {
                        cx: dx * Rx + dy * Ry + dz * Rz,
                        cy: dx * Ux + dy * Uy + dz * Uz,
                        cz: dx * Fx + dy * Fy + dz * Fz
                    };
                };

                const projPt = (wx, wy, wz) => {
                    const p = toCamSpace(wx, wy, wz);
                    const cz = Math.max(14, p.cz);
                    const s = focal / cz;
                    return { x: screenCx + p.cx * s, y: screenCy - p.cy * s, s, cz: p.cz };
                };

                // Near-plane clipped 3D quad renderer (zero explosion when platforms pass behind camera!)
                const NEAR_Z = 14;
                const drawQuad3D = (worldPts, fill, stroke, lw = 1.2) => {
                    const camPts = worldPts.map(pt => toCamSpace(pt.x, pt.y, pt.z));
                    let allBehind = true;
                    for (const p of camPts) if (p.cz > NEAR_Z) { allBehind = false; break; }
                    if (allBehind) return null;

                    const clipped = [];
                    for (let i = 0; i < camPts.length; i++) {
                        const a = camPts[i], b = camPts[(i + 1) % camPts.length];
                        const aIn = a.cz >= NEAR_Z, bIn = b.cz >= NEAR_Z;
                        if (aIn) clipped.push(a);
                        if (aIn !== bIn) {
                            const t = (NEAR_Z - a.cz) / (b.cz - a.cz);
                            clipped.push({
                                cx: a.cx + (b.cx - a.cx) * t,
                                cy: a.cy + (b.cy - a.cy) * t,
                                cz: NEAR_Z
                            });
                        }
                    }
                    if (clipped.length < 3) return null;
                    const scr = clipped.map(p => {
                        const s = focal / p.cz;
                        return { x: screenCx + p.cx * s, y: screenCy - p.cy * s };
                    });
                    C3.drawQuad(ctx, scr, fill, stroke, lw);
                    return scr;
                };

                // Dynamic Roblox Sky + Rotating Sun & Fluffy Clouds + Glowing Lava Sea (GPU-batched!)
                const GPU = global.CubeGPU;
                if (GPU && GPU.beginScene) GPU.beginScene(ctx, W, H, { clear: '#0284c7' });
                const horizonY = Math.max(-180, Math.min(H + 180, screenCy + Math.tan(camPitch) * focal));
                const skyBot = Math.max(80, Math.min(H, horizonY + 26));
                C3.drawGradientRect(ctx, 0, 0, W, skyBot * 0.55, '#0284c7', '#38bdf8');
                C3.drawGradientRect(ctx, 0, skyBot * 0.55, W, H - skyBot * 0.55, '#38bdf8', '#e0f2fe');

                // Sun & fluffy clouds pan naturally with 360° camYaw!
                const yawShift = ((camYaw / (Math.PI * 2)) % 1 + 1) % 1;
                const sunX = ((W * 0.82 - yawShift * W * 2.2) % (W * 2.2) + W * 2.2) % (W * 2.2) - W * 0.25;
                const sunY = Math.min(horizonY - 36, Math.max(38, horizonY - 125));
                if (sunX > -90 && sunX < W + 90 && sunY > -80 && sunY < H) {
                    C3.drawRadialDisc(ctx, sunX, sunY, 72, 72, 'rgba(254, 249, 195, 0.96)', 'rgba(253, 224, 71, 0)');
                }

                for (let i = 0; i < 8; i++) {
                    const span = W + 240;
                    const cx = ((i * 165 - player.x * 0.06 - yawShift * span * 1.4) % span + span) % span - 120;
                    const cy = horizonY - 58 - (i % 3) * 34;
                    if (cy < -30 || cy > horizonY + 12) continue;
                    C3.drawEllipse(ctx, cx, cy, 46, 15, 'rgba(255, 255, 255, 0.74)', null);
                    C3.drawEllipse(ctx, cx - 22, cy + 5, 26, 11, 'rgba(255, 255, 255, 0.74)', null);
                    C3.drawEllipse(ctx, cx + 24, cy + 4, 28, 12, 'rgba(255, 255, 255, 0.74)', null);
                }

                // Distant pastel Roblox Obby towers around the horizon
                const towerCols = ['#a855f7', '#ec4899', '#f59e0b', '#10b981', '#3b82f6'];
                for (let i = 0; i < 6; i++) {
                    const ang = (i / 6) * Math.PI * 2;
                    const tx = Math.sin(ang) * 1450;
                    const tz = Math.cos(ang) * 1450;
                    const tp = projPt(tx, -25, tz);
                    if (tp.cz <= 80) continue;
                    const tw = 34 + (i % 3) * 14, th = 68 + (i % 3) * 26;
                    C3.drawRect(ctx, tp.x - tw / 2, tp.y - th, tw, th, 'rgba(15, 23, 42, 0.14)', null);
                    ctx.globalAlpha = 0.28;
                    C3.drawRect(ctx, tp.x - tw / 2, tp.y - th, tw, 11, towerCols[i % towerCols.length], null);
                    ctx.globalAlpha = 1;
                }

                // Glowing Molten Lava Sea far below the floating Obby course (rotates in true 3D!)
                const lavaY = -128;
                const lavaTopY = Math.max(0, Math.min(H, horizonY + 8));
                if (lavaTopY < H) {
                    const lh = H - lavaTopY;
                    C3.drawGradientRect(ctx, 0, lavaTopY, W, lh * 0.28, '#fb923c', '#ea580c');
                    C3.drawGradientRect(ctx, 0, lavaTopY + lh * 0.28, W, lh * 0.72, '#ea580c', '#7c2d12');

                    const zOff = ((player.x * 1.48) % 140 + 140) % 140;
                    for (let gz = -700; gz <= 1400; gz += 140) {
                        const zz = gz - zOff;
                        const a = toCamSpace(-1100, lavaY, zz), b = toCamSpace(1100, lavaY, zz);
                        if (a.cz <= NEAR_Z && b.cz <= NEAR_Z) continue;
                        let p0 = a, p1 = b;
                        if (p0.cz < NEAR_Z) { const t = (NEAR_Z - p0.cz) / (p1.cz - p0.cz); p0 = { cx: p0.cx + (p1.cx - p0.cx) * t, cy: p0.cy + (p1.cy - p0.cy) * t, cz: NEAR_Z }; }
                        if (p1.cz < NEAR_Z) { const t = (NEAR_Z - p1.cz) / (p0.cz - p1.cz); p1 = { cx: p1.cx + (p0.cx - p1.cx) * t, cy: p1.cy + (p0.cy - p1.cy) * t, cz: NEAR_Z }; }
                        const sx0 = screenCx + p0.cx * (focal / p0.cz), sy0 = screenCy - p0.cy * (focal / p0.cz);
                        const sx1 = screenCx + p1.cx * (focal / p1.cz), sy1 = screenCy - p1.cy * (focal / p1.cz);
                        if (sy0 >= lavaTopY || sy1 >= lavaTopY) C3.drawLine(ctx, sx0, Math.max(lavaTopY, sy0), sx1, Math.max(lavaTopY, sy1), 'rgba(254, 240, 138, 0.26)', 1.4);
                    }
                    for (let gx = -980; gx <= 980; gx += 140) {
                        const a = toCamSpace(gx, lavaY, -700), b = toCamSpace(gx, lavaY, 1400);
                        if (a.cz <= NEAR_Z && b.cz <= NEAR_Z) continue;
                        let p0 = a, p1 = b;
                        if (p0.cz < NEAR_Z) { const t = (NEAR_Z - p0.cz) / (p1.cz - p0.cz); p0 = { cx: p0.cx + (p1.cx - p0.cx) * t, cy: p0.cy + (p1.cy - p0.cy) * t, cz: NEAR_Z }; }
                        if (p1.cz < NEAR_Z) { const t = (NEAR_Z - p1.cz) / (p0.cz - p1.cz); p1 = { cx: p1.cx + (p0.cx - p1.cx) * t, cy: p1.cy + (p0.cy - p1.cy) * t, cz: NEAR_Z }; }
                        const sx0 = screenCx + p0.cx * (focal / p0.cz), sy0 = screenCy - p0.cy * (focal / p0.cz);
                        const sx1 = screenCx + p1.cx * (focal / p1.cz), sy1 = screenCy - p1.cy * (focal / p1.cz);
                        if (sy0 >= lavaTopY || sy1 >= lavaTopY) C3.drawLine(ctx, sx0, Math.max(lavaTopY, sy0), sx1, Math.max(lavaTopY, sy1), 'rgba(254, 240, 138, 0.26)', 1.4);
                    }
                }

                // True 6-face backface-culled 3D box renderer (works seamlessly from EVERY 360° orbit angle!)
                const drawBox3D = (x0, x1, y0, y1, z0, z1, col, opts) => {
                    const o = opts || {};
                    const topCol = o.top || C3.shade(col, 1.18);
                    const botCol = o.bottom || C3.shade(col, 0.50);
                    const sideCol = o.side || C3.shade(col, 0.72);
                    const frontCol = o.front || C3.shade(col, 0.90);
                    const stroke = o.stroke !== undefined ? o.stroke : 'rgba(15, 23, 42, 0.48)';
                    const lw = o.lw || 1.2;

                    const faces = [];
                    if (ey < y0) faces.push({ key: 'bot', col: botCol, pts: [{ x: x0, y: y0, z: z0 }, { x: x1, y: y0, z: z0 }, { x: x1, y: y0, z: z1 }, { x: x0, y: y0, z: z1 }] });
                    if (ex < x0) faces.push({ key: 'left', col: sideCol, pts: [{ x: x0, y: y1, z: z1 }, { x: x0, y: y1, z: z0 }, { x: x0, y: y0, z: z0 }, { x: x0, y: y0, z: z1 }] });
                    if (ex > x1) faces.push({ key: 'right', col: sideCol, pts: [{ x: x1, y: y1, z: z0 }, { x: x1, y: y1, z: z1 }, { x: x1, y: y0, z: z1 }, { x: x1, y: y0, z: z0 }] });
                    if (ez < z0) faces.push({ key: 'near', col: frontCol, pts: [{ x: x0, y: y1, z: z0 }, { x: x1, y: y1, z: z0 }, { x: x1, y: y0, z: z0 }, { x: x0, y: y0, z: z0 }] });
                    if (ez > z1) faces.push({ key: 'far', col: frontCol, pts: [{ x: x1, y: y1, z: z1 }, { x: x0, y: y1, z: z1 }, { x: x0, y: y0, z: z1 }, { x: x1, y: y0, z: z1 }] });
                    if (ey > y1) faces.push({ key: 'top', col: topCol, pts: [{ x: x0, y: y1, z: z1 }, { x: x1, y: y1, z: z1 }, { x: x1, y: y1, z: z0 }, { x: x0, y: y1, z: z0 }] });

                    for (const f of faces) drawQuad3D(f.pts, f.col, stroke, lw);

                    // Iconic Roblox Circular Plastic Studs on visible top face (GPU-batched!)
                    if (o.studs && ey > y1) {
                        const midCam = toCamSpace((x0 + x1) * 0.5, y1, (z0 + z1) * 0.5);
                        if (midCam.cz > 30 && midCam.cz < 950) {
                            const rows = Math.max(2, Math.min(5, Math.round((z1 - z0) / 38)));
                            const cols = Math.max(2, Math.min(4, Math.round((x1 - x0) / 38)));
                            for (let r = 0; r < rows; r++) {
                                const sz = z0 + ((r + 0.5) / rows) * (z1 - z0);
                                for (let c = 0; c < cols; c++) {
                                    const sx = x0 + ((c + 0.5) / cols) * (x1 - x0);
                                    const sp = projPt(sx, y1 + 0.5, sz);
                                    if (sp.cz < NEAR_Z) continue;
                                    const rx = Math.max(1.8, 7.2 * sp.s);
                                    const ry = Math.max(1.1, Math.max(0.32, Math.abs(sinP)) * 7.2 * sp.s);
                                    C3.drawEllipse(ctx, sp.x, sp.y, rx, ry, 'rgba(255, 255, 255, 0.28)', 'rgba(15, 23, 42, 0.18)', 0.8);
                                }
                            }
                        }
                    }
                };

                // Draw 3x3 Rubik's Cube stickers on a visible face of the player's Cube!
                const drawRubikFace = (p00, p10, p11, p01, palette, drawEyes) => {
                    drawQuad3D([p00, p10, p11, p01], '#0f172a', '#020617', 1.6);
                    const bilerp3 = (u, v) => ({
                        x: (1 - u) * (1 - v) * p00.x + u * (1 - v) * p10.x + u * v * p11.x + (1 - u) * v * p01.x,
                        y: (1 - u) * (1 - v) * p00.y + u * (1 - v) * p10.y + u * v * p11.y + (1 - u) * v * p01.y,
                        z: (1 - u) * (1 - v) * p00.z + u * (1 - v) * p10.z + u * v * p11.z + (1 - u) * v * p01.z
                    });
                    for (let r = 0; r < 3; r++) {
                        for (let c = 0; c < 3; c++) {
                            const u0 = c / 3 + 0.045, u1 = (c + 1) / 3 - 0.045;
                            const v0 = r / 3 + 0.045, v1 = (r + 1) / 3 - 0.045;
                            drawQuad3D([bilerp3(u0, v0), bilerp3(u1, v0), bilerp3(u1, v1), bilerp3(u0, v1)], palette[r * 3 + c], null, 0);
                        }
                    }
                    if (drawEyes) {
                        const eL = projPt(bilerp3(0.32, 0.38).x, bilerp3(0.32, 0.38).y, bilerp3(0.32, 0.38).z);
                        const eR = projPt(bilerp3(0.68, 0.38).x, bilerp3(0.68, 0.38).y, bilerp3(0.68, 0.38).z);
                        if (eL.cz > NEAR_Z && eR.cz > NEAR_Z) {
                            const er = Math.max(2.2, 3.6 * eL.s);
                            C3.drawEllipse(ctx, eL.x, eL.y, er, er, '#0f172a', null);
                            C3.drawEllipse(ctx, eR.x, eR.y, er, er, '#0f172a', null);
                            C3.drawEllipse(ctx, eL.x - er * 0.25, eL.y - er * 0.25, er * 0.38, er * 0.38, '#ffffff', null);
                            C3.drawEllipse(ctx, eR.x - er * 0.25, eR.y - er * 0.25, er * 0.38, er * 0.38, '#ffffff', null);
                        }
                    }
                };

                const renderPlatform3D = (pl) => {
                    if (pl.goneTimer > 0) return;
                    const z0 = toZ(pl.x), z1 = toZ(pl.x + pl.w);
                    if (z1 < -650 || z0 > 1750) return;
                    const yTop = toY(pl.y), yBot = yTop - 22;
                    const halfW = pl.isCheckpoint ? 86 : (pl.kind === 'bounce' ? 72 : 62);
                    const pCol = pl.kind === 'bounce' ? '#06b6d4' : (pl.kind === 'fade' ? '#ec4899' : pl.color);

                    const prevAlpha = ctx.globalAlpha;
                    if (pl.fadeTimer >= 0) ctx.globalAlpha = 0.32 + (pl.fadeTimer / 0.72) * 0.68;

                    if (pl.kind === 'moving') {
                        const midZ = (z0 + z1) * 0.5;
                        const railBot = projPt(-halfW - 6, toY(pl.baseY + 52), midZ);
                        const railTop = projPt(-halfW - 6, toY(pl.baseY - 52), midZ);
                        if (railBot.cz > NEAR_Z && railTop.cz > NEAR_Z) {
                            C3.drawLine(ctx, railBot.x, railBot.y, railTop.x, railTop.y, 'rgba(226, 232, 240, 0.52)', Math.max(1.5, 4 * railTop.s));
                        }
                    }

                    drawBox3D(-halfW, halfW, yBot, yTop, z0, z1, pCol, { studs: true });

                    if (pl.isCheckpoint) {
                        const midZ = (z0 + z1) * 0.5;
                        const padC = projPt(0, yTop + 1, midZ);
                        if (padC.cz > NEAR_Z && padC.s > 0.14 && ey > yTop) {
                            C3.drawEllipse(ctx, padC.x, padC.y, 40 * padC.s, Math.max(6, Math.abs(sinP) * 40 * padC.s), null, '#ffffff', Math.max(1.5, 4 * padC.s));
                        }
                        const poleBase = projPt(-halfW + 14, yTop, midZ);
                        const poleTop = projPt(-halfW + 14, yTop + 84, midZ);
                        if (poleBase.cz > NEAR_Z && poleTop.cz > NEAR_Z) {
                            C3.drawLine(ctx, poleBase.x, poleBase.y, poleTop.x, poleTop.y, '#f8fafc', Math.max(2, 4.5 * poleBase.s));
                            drawQuad3D([
                                { x: -halfW + 14, y: yTop + 84, z: midZ },
                                { x: -halfW + 58, y: yTop + 70, z: midZ },
                                { x: -halfW + 14, y: yTop + 56, z: midZ }
                            ], pl.reached ? '#22c55e' : '#facc15', '#0f172a', 1.2);
                        }
                    }

                    if (pl.kind === 'bounce') {
                        drawBox3D(-halfW + 14, halfW - 14, yTop, yTop + 10, z0 + 12, z1 - 12, '#facc15', {
                            top: '#fef08a', front: '#eab308', side: '#ca8a04', stroke: '#713f12'
                        });
                    }

                    if (pl.killX >= 0) {
                        const kz0 = toZ(pl.x + pl.killX), kz1 = toZ(pl.x + pl.killX + pl.killW);
                        drawBox3D(-halfW + 2, halfW - 2, yTop, yTop + 16, kz0, kz1, '#ef4444', {
                            top: '#fca5a5', front: '#ef4444', side: '#991b1b', stroke: '#fef08a', lw: 1.5
                        });
                    }
                    ctx.globalAlpha = prevAlpha;
                };

                const coinLabels = [];
                const renderCoin3D = (c) => {
                    if (c.got) return;
                    const cz = toZ(c.x);
                    const cp = projPt(0, toY(c.y), cz);
                    if (cp.cz < 24 || cp.cz > 1550) return;
                    const spin = 0.52 + Math.abs(Math.sin(performance.now() * 0.005 + c.x * 0.05)) * 0.48;
                    const rad = Math.max(4, 20 * cp.s);
                    C3.drawEllipse(ctx, cp.x + rad * 0.22, cp.y - rad * 0.1, rad * spin, rad, '#b45309', null);
                    C3.drawEllipse(ctx, cp.x, cp.y, rad * spin, rad, '#facc15', '#92400e', Math.max(1.2, 2.5 * cp.s));
                    if (rad > 8) coinLabels.push({ x: cp.x, y: cp.y + rad * 0.36, rad });
                };

                const renderPlayer3D = () => {
                    const pScr = projPt(0, pFootY + 18, 0);
                    lastPlayerScreenPos = { x: pScr.x, y: pScr.y };
                    if (player.invuln > 0 && Math.floor(player.invuln * 14) % 2 !== 0) return;

                    let shadowPlatY = null;
                    for (const pl of platforms) {
                        if (pl.goneTimer > 0) continue;
                        if (player.x >= pl.x - 14 && player.x <= pl.x + pl.w + 14 && pl.y >= player.y + 10) {
                            if (shadowPlatY === null || pl.y < shadowPlatY) shadowPlatY = pl.y;
                        }
                    }
                    if (shadowPlatY !== null) {
                        const shY = toY(shadowPlatY) + 1;
                        const shP = projPt(0, shY, 0);
                        if (shP.cz > NEAR_Z) {
                            const airGap = Math.max(0, shadowPlatY - (player.y + 15));
                            const shScale = Math.max(0.38, 1 - airGap / 220);
                            C3.drawEllipse(ctx, shP.x, shP.y, 24 * shP.s * shScale, Math.max(5, Math.abs(sinP) * 24 * shP.s * shScale), 'rgba(2, 6, 23, 0.42)', 'rgba(56, 189, 248, 0.72)', 2);
                        }
                    }

                    const hC = 18, y0 = pFootY, y1 = pFootY + 36;
                    const obbySk = (global.CubeSkin && global.CubeSkin.isCustom()) ? global.CubeSkin.getPalette() : null;
                    const topPal = obbySk ? obbySk.stickers9 : ['#facc15', '#facc15', '#ffffff', '#facc15', '#fde047', '#facc15', '#ffffff', '#facc15', '#facc15'];
                    const botPal = obbySk ? obbySk.stickers9 : ['#ffffff', '#e2e8f0', '#ffffff', '#e2e8f0', '#ffffff', '#e2e8f0', '#ffffff', '#e2e8f0', '#ffffff'];
                    const backPal = obbySk ? obbySk.stickers9 : ['#ef4444', '#ffffff', '#22c55e', '#38bdf8', '#facc15', '#f97316', '#22c55e', '#ef4444', '#38bdf8'];
                    const frontPal = obbySk ? obbySk.stickers9 : ['#f97316', '#facc15', '#f97316', '#fde047', '#ffffff', '#fde047', '#f97316', '#facc15', '#f97316'];
                    const rightPal = obbySk ? obbySk.stickers9 : ['#38bdf8', '#2563eb', '#38bdf8', '#ffffff', '#38bdf8', '#facc15', '#2563eb', '#38bdf8', '#2563eb'];
                    const leftPal = obbySk ? obbySk.stickers9 : ['#22c55e', '#16a34a', '#22c55e', '#facc15', '#22c55e', '#ffffff', '#16a34a', '#22c55e', '#16a34a'];

                    if (ey < y0) drawRubikFace({ x: -hC, y: y0, z: -hC }, { x: hC, y: y0, z: -hC }, { x: hC, y: y0, z: hC }, { x: -hC, y: y0, z: hC }, botPal, false);
                    if (ex < -hC) drawRubikFace({ x: -hC, y: y1, z: hC }, { x: -hC, y: y1, z: -hC }, { x: -hC, y: y0, z: -hC }, { x: -hC, y: y0, z: hC }, leftPal, false);
                    if (ex > hC) drawRubikFace({ x: hC, y: y1, z: -hC }, { x: hC, y: y1, z: hC }, { x: hC, y: y0, z: hC }, { x: hC, y: y0, z: -hC }, rightPal, false);
                    if (ez < -hC) drawRubikFace({ x: -hC, y: y1, z: -hC }, { x: hC, y: y1, z: -hC }, { x: hC, y: y0, z: -hC }, { x: -hC, y: y0, z: -hC }, backPal, false);
                    if (ez > hC) drawRubikFace({ x: hC, y: y1, z: hC }, { x: -hC, y: y1, z: hC }, { x: -hC, y: y0, z: hC }, { x: hC, y: y0, z: hC }, frontPal, true);
                    if (ey > y1) drawRubikFace({ x: -hC, y: y1, z: hC }, { x: hC, y: y1, z: hC }, { x: hC, y: y1, z: -hC }, { x: -hC, y: y1, z: -hC }, topPal, false);
                };

                // Exact camera-space depth sorting across EVERY 360° orbit angle!
                const pCamDepth = toCamSpace(0, pFootY + 18, 0).cz;
                const behindItems = [];
                const underPlats = [];
                const frontItems = [];

                for (const pl of platforms) {
                    if (pl.goneTimer > 0) continue;
                    const z0 = toZ(pl.x), z1 = toZ(pl.x + pl.w);
                    if (z1 < -650 || z0 > 1750) continue;
                    const yTop = toY(pl.y), yBot = yTop - 22;
                    const midZ = (z0 + z1) * 0.5;
                    const plDepth = toCamSpace(0, (yTop + yBot) * 0.5, midZ).cz;
                    const playerOverlapsZ = (0 >= z0 - 20 && 0 <= z1 + 20);
                    if (playerOverlapsZ && pFootY >= yTop - 3 && ey >= yTop) {
                        underPlats.push({ pl, depth: plDepth });
                    } else if (playerOverlapsZ && pFootY + 36 <= yBot + 3 && ey < yBot) {
                        frontItems.push({ kind: 'pl', pl, depth: plDepth });
                    } else if (plDepth >= pCamDepth) {
                        behindItems.push({ kind: 'pl', pl, depth: plDepth });
                    } else {
                        frontItems.push({ kind: 'pl', pl, depth: plDepth });
                    }
                }
                for (const c of coins) {
                    if (c.got) continue;
                    const cz = toZ(c.x);
                    if (cz < -600 || cz > 1550) continue;
                    const cDepth = toCamSpace(0, toY(c.y), cz).cz;
                    if (cDepth >= pCamDepth) behindItems.push({ kind: 'coin', c, depth: cDepth });
                    else frontItems.push({ kind: 'coin', c, depth: cDepth });
                }

                behindItems.sort((a, b) => b.depth - a.depth);
                underPlats.sort((a, b) => b.depth - a.depth);
                frontItems.sort((a, b) => b.depth - a.depth);

                for (const it of behindItems) {
                    if (it.kind === 'pl') renderPlatform3D(it.pl);
                    else renderCoin3D(it.c);
                }
                for (const u of underPlats) renderPlatform3D(u.pl);
                renderPlayer3D();
                for (const it of frontItems) {
                    if (it.kind === 'pl') renderPlatform3D(it.pl);
                    else renderCoin3D(it.c);
                }
                // ⚡ Flush entire 3D Roblox Obby scene (sky, lava, platforms, studs, coins, Rubik's hero) in 1 GPU draw call!
                if (GPU && GPU.endScene) GPU.endScene(ctx);

                if (coinLabels.length > 0) {
                    ctx.fillStyle = '#fef9c3'; ctx.textAlign = 'center';
                    for (const cl of coinLabels) {
                        ctx.font = `900 ${Math.round(cl.rad * 1.1)}px sans-serif`;
                        ctx.fillText('$', cl.x, cl.y);
                    }
                }

                // 3D Stage & Camera Hint Pills at top
                ctx.save();
                ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(14, 12, 236, 30, 12); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#f8fafc'; ctx.font = '900 12.5px DynaPuff, Outfit, sans-serif'; ctx.textAlign = 'left';
                ctx.fillText(`🏃 STAGE ${stage}  •  DRAG TO LOOK 360°`, 24, 31);

                // Reset Camera Pill (top-right)
                ctx.fillStyle = 'rgba(15, 23, 42, 0.74)';
                ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
                ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.roundRect(BTN_CAM_RESET.x, BTN_CAM_RESET.y, BTN_CAM_RESET.w, BTN_CAM_RESET.h, 12); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fde047'; ctx.font = '900 12px DynaPuff, Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText('🎥 Reset Cam', BTN_CAM_RESET.x + BTN_CAM_RESET.w * 0.5, BTN_CAM_RESET.y + 19);
                ctx.restore();

                // 3D Popups
                ctx.font = '900 16px Outfit, sans-serif'; ctx.textAlign = 'center';
                for (const pp of popups) {
                    const pr = projPt(0, toY(pp.y) + 28, toZ(pp.x));
                    if (pr.cz < NEAR_Z) continue;
                    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
                    ctx.strokeText(pp.text, pr.x, Math.max(58, Math.min(H - 24, pr.y)));
                    ctx.fillStyle = pp.color;
                    ctx.fillText(pp.text, pr.x, Math.max(58, Math.min(H - 24, pr.y)));
                }
            } else {
                const grad = ctx.createLinearGradient(0, 0, 0, H);
                grad.addColorStop(0, '#0f172a');
                grad.addColorStop(0.55, '#1d4ed8');
                grad.addColorStop(1, '#38bdf8');
                ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);

                ctx.fillStyle = 'rgba(255,255,255,0.22)';
                for (let i = 0; i < 6; i++) {
                    const cx = ((i * 190 - camX * 0.25) % (W + 160) + (W + 160)) % (W + 160) - 80;
                    ctx.beginPath(); ctx.ellipse(cx, 65 + (i % 3) * 38, 48, 18, 0, 0, Math.PI * 2); ctx.fill();
                }

                ctx.fillStyle = '#ea580c';
                ctx.fillRect(0, H - 30, W, 30);
                ctx.fillStyle = '#facc15';
                ctx.fillRect(0, H - 30, W, 6);

                for (const pl of platforms) {
                    if (pl.goneTimer > 0) continue;
                    const sx = pl.x - camX;
                    if (sx + pl.w < -60 || sx > W + 60) continue;
                    ctx.save();
                    if (pl.fadeTimer >= 0) ctx.globalAlpha = 0.35 + (pl.fadeTimer / 0.72) * 0.65;
                    const pCol = pl.kind === 'bounce' ? '#06b6d4' : (pl.kind === 'fade' ? '#f472b6' : pl.color);
                    ctx.fillStyle = pCol;
                    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.roundRect(sx, pl.y, pl.w, pl.h, 6); ctx.fill(); ctx.stroke();
                    if (pl.isCheckpoint) {
                        ctx.font = '18px sans-serif'; ctx.textAlign = 'center';
                        ctx.fillText(pl.reached ? '🚩' : '🏁', sx + pl.w / 2, pl.y - 6);
                    }
                    if (pl.kind === 'bounce') {
                        ctx.fillStyle = '#fde047'; ctx.fillRect(sx + 10, pl.y - 5, pl.w - 20, 6);
                    }
                    if (pl.killX >= 0) {
                        ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
                        ctx.fillRect(sx + pl.killX, pl.y - 9, pl.killW, 10);
                        ctx.strokeRect(sx + pl.killX, pl.y - 9, pl.killW, 10);
                    }
                    ctx.restore();
                }

                for (const c of coins) {
                    if (c.got) continue;
                    const sx = c.x - camX;
                    if (sx < -20 || sx > W + 20) continue;
                    ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.arc(sx, c.y, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#fef08a'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
                    ctx.fillText('$', sx, c.y + 4);
                }

                if (player.invuln <= 0 || Math.floor(player.invuln * 14) % 2 === 0) {
                    drawMiniCubie(ctx, player.x - camX, player.y, 30, { lookX: Math.max(-2.5, Math.min(2.5, player.vx * 0.5)) });
                }

                ctx.font = '900 15px Outfit, sans-serif'; ctx.textAlign = 'center';
                for (const pp of popups) {
                    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
                    ctx.strokeText(pp.text, pp.x - camX, pp.y);
                    ctx.fillStyle = pp.color; ctx.fillText(pp.text, pp.x - camX, pp.y);
                }
            }

            // On-canvas Touch Controls
            const drawBtn = (b, txt, activeColor) => {
                ctx.save();
                ctx.fillStyle = activeColor ? 'rgba(56,189,248,0.85)' : 'rgba(15,23,42,0.72)';
                ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.font = '900 15px DynaPuff, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(txt, b.x, b.y);
                ctx.restore();
            };
            const touches = Array.from(activeTouches.values());
            const sideView = use3D && Math.abs(Math.sin(camYaw)) > 0.65;
            drawBtn(BTN_L, (use3D && !sideView) ? '▼' : '◀', touches.includes('L'));
            drawBtn(BTN_R, (use3D && !sideView) ? '▲' : '▶', touches.includes('R'));
            drawBtn(BTN_J, '⬆', false);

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
            camX = 0; platIndex = 0; nextGenX = 170;
            platforms = [{ x: 20, y: 310, baseY: 310, baseX: 20, w: 150, h: 20, kind: 'solid', isCheckpoint: true, reached: true, color: '#22c55e', phase: 0, fadeTimer: -1, goneTimer: 0, killX: -1, killW: 0 }];
            coins = [];
            for (let i = 0; i < 6; i++) spawnObbyChunk();
            player = { x: 85, y: 295, vx: 0, vy: 0, grounded: true, jumpsLeft: 2, coyote: 0, invuln: 0 };
            updateHud();
            draw('🏃 CUBE OBBY PARKOUR!', 'Double-Jump across rainbow platforms, dodge red bricks & hit 🚩 Checkpoints!', '#38bdf8');
        }

        canvas.addEventListener('contextmenu', (e) => e.preventDefault());
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            const pt = getCanvasPoint(canvas, e);
            const use3D = Boolean(global.Cube3D && global.Cube3D.isEnabled('obby'));

            // Top-right Reset Camera pill works anytime in 3D Mode!
            if (use3D && pt.x >= BTN_CAM_RESET.x - 6 && pt.x <= BTN_CAM_RESET.x + BTN_CAM_RESET.w + 6 &&
                pt.y >= BTN_CAM_RESET.y - 6 && pt.y <= BTN_CAM_RESET.y + BTN_CAM_RESET.h + 6) {
                camYaw = DEFAULT_YAW; camPitch = DEFAULT_PITCH; camDist = DEFAULT_DIST;
                if (!active) renderIdle(); else draw();
                return;
            }
            if (!active) { startObbyGame(); return; }
            if (paused) { togglePauseObby(); return; }

            if (Math.hypot(pt.x - BTN_L.x, pt.y - BTN_L.y) <= BTN_L.r + 14) {
                activeTouches.set(e.pointerId, 'L');
                return;
            }
            if (Math.hypot(pt.x - BTN_R.x, pt.y - BTN_R.y) <= BTN_R.r + 14) {
                activeTouches.set(e.pointerId, 'R');
                return;
            }
            if (Math.hypot(pt.x - BTN_J.x, pt.y - BTN_J.y) <= BTN_J.r + 14) {
                jumpObby();
                return;
            }

            if (use3D) {
                // Start Roblox-style drag-to-look orbit! Quick tap (<9px) still jumps cleanly on release.
                camDrag = { id: e.pointerId, startX: pt.x, startY: pt.y, lastX: pt.x, lastY: pt.y, moved: false, isRight: e.button === 2 };
                try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
            } else {
                jumpObby();
            }
        });
        canvas.addEventListener('pointermove', (e) => {
            if (camDrag.id !== e.pointerId) return;
            const pt = getCanvasPoint(canvas, e);
            const dx = pt.x - camDrag.lastX;
            const dy = pt.y - camDrag.lastY;
            camDrag.lastX = pt.x; camDrag.lastY = pt.y;
            if (!camDrag.moved && Math.hypot(pt.x - camDrag.startX, pt.y - camDrag.startY) >= 8) {
                camDrag.moved = true;
            }
            if (camDrag.moved || camDrag.isRight) {
                camYaw += dx * 0.0095;
                camPitch = Math.max(-0.14, Math.min(1.15, camPitch + dy * 0.0075));
                if (!active || paused) draw();
            }
        });
        const endObbyPtr = (e) => {
            activeTouches.delete(e.pointerId);
            if (camDrag.id === e.pointerId) {
                if (!camDrag.moved && !camDrag.isRight && active && !paused) jumpObby();
                camDrag.id = null;
            }
        };
        canvas.addEventListener('pointerup', endObbyPtr);
        canvas.addEventListener('pointercancel', endObbyPtr);
        canvas.addEventListener('wheel', (e) => {
            if (!global.Cube3D || !global.Cube3D.isEnabled('obby')) return;
            e.preventDefault();
            camDist = Math.max(150, Math.min(390, camDist + Math.sign(e.deltaY) * 22));
            if (!active || paused) draw();
        }, { passive: false });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('obby') || isTypingTarget(e)) return;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); keys.left = true; }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); keys.right = true; }
            if (e.key === 'q' || e.key === 'Q' || e.key === ',') { keys.camLeft = true; }
            if (e.key === 'e' || e.key === 'E' || e.key === '.') { keys.camRight = true; }
            if (e.key === 'i' || e.key === 'I') { keys.zoomIn = true; }
            if (e.key === 'o' || e.key === 'O') { keys.zoomOut = true; }
            if (e.key === 'c' || e.key === 'C') { camYaw = DEFAULT_YAW; camPitch = DEFAULT_PITCH; camDist = DEFAULT_DIST; if (!active || paused) draw(); }
            if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
                e.preventDefault();
                if (!active) startObbyGame();
                else jumpObby();
            }
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
            if (e.key === 'q' || e.key === 'Q' || e.key === ',') keys.camLeft = false;
            if (e.key === 'e' || e.key === 'E' || e.key === '.') keys.camRight = false;
            if (e.key === 'i' || e.key === 'I') keys.zoomIn = false;
            if (e.key === 'o' || e.key === 'O') keys.zoomOut = false;
        });

        global.startObbyGame = startObbyGame;
        global.togglePauseObby = togglePauseObby;
        global.__getObbyCameraState = () => ({
            active, camYaw: Number(camYaw.toFixed(3)), camPitch: Number(camPitch.toFixed(3)), camDist: Math.round(camDist),
            playerScreenX: Math.round(lastPlayerScreenPos.x), playerScreenY: Math.round(lastPlayerScreenPos.y),
            playerScreenYRatio: Number((lastPlayerScreenPos.y / H).toFixed(3)), canvasW: W, canvasH: H
        });
        global.__setObbyCamera = (yaw, pitch, dist) => {
            if (typeof yaw === 'number') camYaw = yaw;
            if (typeof pitch === 'number') camPitch = Math.max(-0.14, Math.min(1.15, pitch));
            if (typeof dist === 'number') camDist = Math.max(150, Math.min(390, dist));
            draw();
        };
        if (global.Cube3D) global.Cube3D.mountToggle('obby', () => { if (!active) renderIdle(); else draw(); });
        registerGame('obby', {
            start: startObbyGame,
            togglePause: togglePauseObby,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active,
            isPaused: () => paused,
            renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 31: 🐍 CUBE SLITHER (SLITHER.IO NEON ARENA!)
    // Smooth 360° steering, glowing food orbs, Turbo Boost, 9 AI rival worms!
    // =========================================================================
    (function initSlitherGame() {
        const canvas = document.getElementById('canvas-slither');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const ARENA = 1500;
        const BEST_KEY = 'cube_slither_best';
        const WORM_COLS = ['#22c55e', '#38bdf8', '#f472b6', '#facc15', '#fb923c', '#a855f7', '#ef4444', '#14b8a6'];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), kills = 0;
        let player = null, bots = [], orbs = [], popups = [];
        let aimAngle = 0, boosting = false, keys = { left: false, right: false };
        let onlineRole = 'none', onlineSlot = 0, onlineRoster = [], onlineWinnerSlot = -1, onlineWinnerName = '';
        let guestInputs = Object.create(null);

        function makeWorm(x, y, len, color, name) {
            const segs = [];
            for (let i = 0; i < len; i++) segs.push({ x: x - i * 8, y });
            return { x, y, angle: Math.random() * Math.PI * 2, segs, targetLen: len, color, name, alive: true, aiT: 0, aiTurn: 0 };
        }

        function spawnOrb(x, y, val = 1, color = null) {
            orbs.push({
                x: x !== undefined ? x : 70 + Math.random() * (ARENA - 140),
                y: y !== undefined ? y : 70 + Math.random() * (ARENA - 140),
                val,
                r: val > 2 ? 9 : 5.5,
                color: color || WORM_COLS[Math.floor(Math.random() * WORM_COLS.length)]
            });
        }

        function updateHud() {
            setElText('slither-score', score);
            setElText('slither-len', player ? player.segs.length : 12);
            setElText('slither-kills', kills);
            setElText('slither-best', best);
        }

        function startSlitherGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('slither');
            active = true; paused = false;
            score = 0; kills = 0; boosting = false; aimAngle = 0;
            player = makeWorm(ARENA / 2, ARENA / 2, 14, '#00f0ff', 'YOU');
            bots = [];
            const botNames = ['SlitherBot', 'Viper3x3', 'NeonBoa', 'PyraWorm', 'CoilPro', 'Zappy', 'Prism', 'MegaTube'];
            const humanCols = ['#f43f5e', '#4ade80', '#c084fc'];
            for (let i = 0; i < botNames.length; i++) {
                const a = (i / botNames.length) * Math.PI * 2;
                const rosterEntry = (onlineRole !== 'none' && i < 3) ? onlineRoster.find(r => r.slot === i + 1) : null;
                const w = makeWorm(
                    ARENA / 2 + Math.cos(a) * (rosterEntry ? 260 : 420),
                    ARENA / 2 + Math.sin(a) * (rosterEntry ? 260 : 420),
                    rosterEntry ? 14 : (12 + Math.floor(Math.random() * 14)),
                    rosterEntry ? humanCols[i % humanCols.length] : WORM_COLS[i % WORM_COLS.length],
                    rosterEntry ? rosterEntry.name : botNames[i]
                );
                w.humanSlot = rosterEntry ? rosterEntry.slot : 0;
                bots.push(w);
            }
            if (onlineRole !== 'none') {
                const hostEntry = onlineRoster.find(r => r.slot === 0);
                if (hostEntry && hostEntry.name) player.name = hostEntry.name;
            }
            onlineWinnerSlot = -1; onlineWinnerName = '';
            orbs = []; popups = [];
            for (let i = 0; i < 140; i++) spawnOrb();
            const pBtn = document.getElementById('btn-slither-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseSlither() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-slither-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ SLITHER PAUSED', 'Press P or Resume to keep growing!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function stepWorm(w, spd, step) {
            w.x += Math.cos(w.angle) * spd * step;
            w.y += Math.sin(w.angle) * spd * step;
            w.segs.unshift({ x: w.x, y: w.y });
            // Keep smooth spacing
            while (w.segs.length > Math.floor(w.targetLen)) w.segs.pop();
        }

        function burstWorm(w) {
            for (let i = 0; i < w.segs.length; i += 2) {
                spawnOrb(w.segs[i].x + (Math.random() - 0.5) * 14, w.segs[i].y + (Math.random() - 0.5) * 14, 3, w.color);
            }
        }

        function finishSlither(msg) {
            active = false;
            if (raf) cancelAnimationFrame(raf);
            best = saveBestScore(BEST_KEY, score, 'slither-best');
            const b = Math.floor(score / 40);
            if (b > 0) safeCoins(b, 'Cube Slither Arena!', 'slither', false);
            safeSfx('crash');
            updateHud();
            draw('🐍 SLITHER OVER!', `${msg} • Score: ${score} • Takedowns: ${kills}`, '#f87171');
        }

        function update(dt) {
            if (onlineRole === 'guest') {
                const step = dt * 60;
                if (keys.left) aimAngle -= 0.085 * step;
                if (keys.right) aimAngle += 0.085 * step;
                updateHud();
                return;
            }
            const step = dt * 60;
            if (keys.left) aimAngle -= 0.085 * step;
            if (keys.right) aimAngle += 0.085 * step;
            // Smooth turn toward aimAngle
            let diff = Math.atan2(Math.sin(aimAngle - player.angle), Math.cos(aimAngle - player.angle));
            player.angle += diff * Math.min(1, 0.18 * step);
            const canBoost = boosting && player.targetLen > 10;
            const pSpd = canBoost ? 5.6 : 3.3;
            if (canBoost) {
                player.targetLen = Math.max(10, player.targetLen - dt * 2.4);
                if (Math.random() < 0.16 && orbs.length < 240) {
                    const tail = player.segs[player.segs.length - 1];
                    spawnOrb(tail.x, tail.y, 1, '#38bdf8');
                }
            }
            stepWorm(player, pSpd, step);

            // Arena wall check for player
            if (player.alive && (player.x < 18 || player.x > ARENA - 18 || player.y < 18 || player.y > ARENA - 18)) {
                if (onlineRole === 'host') { player.alive = false; burstWorm(player); }
                else { finishSlither('Bumped the neon arena wall!'); return; }
            }

            // Eat orbs (player)
            for (let i = orbs.length - 1; i >= 0; i--) {
                const o = orbs[i];
                if (Math.hypot(player.x - o.x, player.y - o.y) < 22) {
                    player.targetLen = Math.min(160, player.targetLen + o.val * 0.65);
                    score += o.val * 5;
                    if (o.val >= 3) safeCoins(1, 'Mega Orb!', 'slither', true);
                    else safeSfx('score');
                    orbs.splice(i, 1);
                }
            }
            while (orbs.length < 130) spawnOrb();

            // Update AI rival worms + Online Human Friend Worms!
            for (const b of bots) {
                if (!b.alive) continue;
                let bSpd = 2.85;
                if (b.humanSlot > 0 && onlineRole === 'host') {
                    const gi = guestInputs[b.humanSlot];
                    if (gi && typeof gi.ang === 'number') {
                        const d = Math.atan2(Math.sin(gi.ang - b.angle), Math.cos(gi.ang - b.angle));
                        b.angle += d * Math.min(1, 0.18 * step);
                    }
                    const gBoost = Boolean(gi && gi.boost && b.targetLen > 10);
                    bSpd = gBoost ? 5.4 : 3.3;
                    if (gBoost) b.targetLen = Math.max(10, b.targetLen - dt * 2.4);
                } else {
                    b.aiT -= dt;
                    if (b.x < 130 || b.x > ARENA - 130 || b.y < 130 || b.y > ARENA - 130) {
                        const toCenter = Math.atan2(ARENA / 2 - b.y, ARENA / 2 - b.x);
                        const d = Math.atan2(Math.sin(toCenter - b.angle), Math.cos(toCenter - b.angle));
                        b.angle += d * Math.min(1, 0.12 * step);
                    } else if (b.aiT <= 0) {
                        b.aiT = 0.6 + Math.random() * 1.4;
                        b.aiTurn = (Math.random() - 0.5) * 0.09;
                    } else {
                        b.angle += b.aiTurn * step;
                    }
                }
                stepWorm(b, bSpd, step);

                // Bot/Friend eats orbs
                for (let i = orbs.length - 1; i >= 0; i--) {
                    if (Math.hypot(b.x - orbs[i].x, b.y - orbs[i].y) < 20) {
                        b.targetLen = Math.min(140, b.targetLen + orbs[i].val * 0.55);
                        orbs.splice(i, 1);
                        break;
                    }
                }

                // Check if worm head hits wall or Host's body -> TAKEDOWN!
                let botDead = (b.x < 14 || b.x > ARENA - 14 || b.y < 14 || b.y > ARENA - 14);
                if (!botDead && player.alive) {
                    for (let j = 2; j < player.segs.length; j += 2) {
                        if (Math.hypot(b.x - player.segs[j].x, b.y - player.segs[j].y) < 17) {
                            botDead = true;
                            kills++;
                            score += 100;
                            const g = safeCoins(6, `Eliminated ${b.name}!`, 'slither', true);
                            safeSfx('explosion');
                            popups.push({ x: b.x, y: b.y - 16, text: `💥 ${b.name} OUT! +100 (+${g || 6}💰)`, color: '#4ade80', life: 56 });
                            break;
                        }
                    }
                }
                if (!botDead && b.humanSlot > 0) {
                    for (const ob of bots) {
                        if (ob === b || !ob.alive) continue;
                        for (let j = 2; j < ob.segs.length; j += 2) {
                            if (Math.hypot(b.x - ob.segs[j].x, b.y - ob.segs[j].y) < 16) { botDead = true; break; }
                        }
                        if (botDead) break;
                    }
                }
                if (botDead) {
                    burstWorm(b);
                    if (b.humanSlot > 0 && onlineRole === 'host') {
                        b.alive = false;
                        continue;
                    }
                    const rx = 200 + Math.random() * (ARENA - 400);
                    const ry = 200 + Math.random() * (ARENA - 400);
                    const nw = makeWorm(rx, ry, 14, b.color, b.name);
                    nw.humanSlot = 0;
                    Object.assign(b, nw);
                    continue;
                }

                // Check if player head hits bot/friend's body -> Game Over!
                if (player.alive) {
                    for (let j = 1; j < b.segs.length; j += 2) {
                        if (Math.hypot(player.x - b.segs[j].x, player.y - b.segs[j].y) < 16) {
                            if (onlineRole === 'host') { player.alive = false; burstWorm(player); break; }
                            finishSlither(`Crashed into ${b.name}!`);
                            return;
                        }
                    }
                }
            }

            // Online Slither win check (last human snake alive!)
            if (onlineRole === 'host') {
                const aliveH = [];
                if (player && player.alive) aliveH.push({ slot: 0, name: player.name });
                for (const b of bots) if (b.alive && b.humanSlot > 0) aliveH.push({ slot: b.humanSlot, name: b.name });
                if (aliveH.length <= 1) {
                    onlineWinnerSlot = aliveH.length === 1 ? aliveH[0].slot : 0;
                    onlineWinnerName = aliveH.length === 1 ? aliveH[0].name : 'Draw';
                    active = false;
                    if (raf) cancelAnimationFrame(raf);
                    if (onlineWinnerSlot === 0) { safeCoins(20, 'Online Slither Win!', 'slither', false); safeConfetti(28); safeSfx('fanfare'); }
                    else safeSfx('crash');
                    if (global.CubeJoin) global.CubeJoin.pushNow('slither');
                    draw(onlineWinnerSlot === 0 ? '👑 YOU WON SLITHER!' : `👑 ${onlineWinnerName} WON!`, 'Press 🔄 Rematch to slither again!', onlineWinnerSlot === 0 ? '#4ade80' : '#f43f5e');
                    return;
                }
            }

            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 0.7 * step; popups[i].life -= step;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'slither-best');
            updateHud();
        }

        function getSlitherCam() {
            const C3 = global.Cube3D;
            return C3 ? C3.makeTiltedCam(W, H, {
                screenCy: H * 0.54, depthBase: 3.1, tiltStrength: 0.52,
                scaleX: 0.90, tiltY: 0.74, heightScale: 0.85
            }) : null;
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#00f0ff') {
            const C3 = global.Cube3D;
            const use3D = Boolean(C3 && C3.isEnabled('slither'));
            ctx.fillStyle = '#070b1a';
            ctx.fillRect(0, 0, W, H);
            const focusWorm = (onlineRole === 'guest' && onlineSlot > 0 && bots[onlineSlot - 1]) ? bots[onlineSlot - 1] : player;
            const camX = (focusWorm ? focusWorm.x : ARENA / 2) - W / 2;
            const camY = (focusWorm ? focusWorm.y : ARENA / 2) - H / 2;

            if (use3D) {
                const GPU = global.CubeGPU;
                const cam = getSlitherCam();
                const toP = (wx, wy, wz = 0) => cam.project(wx - camX, wy - camY, wz);
                if (GPU && GPU.beginScene) GPU.beginScene(ctx, W, H, { clear: '#070b1a' });
                // 3D Tilted Cyber Floor Grid (GPU-batched!)
                const gStep = 60;
                const x0 = Math.floor(camX / gStep) * gStep - 120;
                const y0 = Math.floor(camY / gStep) * gStep - 120;
                for (let x = x0; x <= camX + W + 180; x += gStep) {
                    const a = toP(x, camY - 120, 0), b = toP(x, camY + H + 120, 0);
                    C3.drawLine(ctx, a.x, a.y, b.x, b.y, 'rgba(56, 189, 248, 0.14)', 1);
                }
                for (let y = y0; y <= camY + H + 180; y += gStep) {
                    const a = toP(camX - 120, y, 0), b = toP(camX + W + 120, y, 0);
                    C3.drawLine(ctx, a.x, a.y, b.x, b.y, 'rgba(56, 189, 248, 0.14)', 1);
                }
                // 3D Glowing Red Arena Perimeter Wall
                const bTL = toP(0, 0, 0), bTR = toP(ARENA, 0, 0), bBR = toP(ARENA, ARENA, 0), bBL = toP(0, ARENA, 0);
                C3.drawQuad(ctx, [bTL, bTR, bBR, bBL], null, '#ef4444', 5);

                // Painter-sort visible Orbs & 3D Worm Segments by screen Y!
                const ents = [];
                for (const o of orbs) {
                    const sx = o.x - camX, sy = o.y - camY;
                    if (sx < -60 || sx > W + 60 || sy < -60 || sy > H + 60) continue;
                    ents.push({ kind: 'orb', y: sy, sx, sy, o });
                }
                const slithSk = (global.CubeSkin && global.CubeSkin.isCustom()) ? global.CubeSkin.getPalette() : null;
                const addWormEnts = (w, isPlayer) => {
                    for (let i = w.segs.length - 1; i >= 1; i--) {
                        const s = w.segs[i], sx = s.x - camX, sy = s.y - camY;
                        if (sx < -60 || sx > W + 60 || sy < -60 || sy > H + 60) continue;
                        const segCol = (isPlayer && slithSk) ? slithSk.stickers4[i % 4] : w.color;
                        ents.push({ kind: 'seg', y: sy, sx, sy, col: segCol, r: isPlayer ? 12 : 10.5 });
                    }
                    const hx = w.x - camX, hy = w.y - camY;
                    if (hx >= -70 && hx <= W + 70 && hy >= -70 && hy <= H + 70) {
                        ents.push({ kind: 'head', y: hy + 1, sx: hx, sy: hy, w, isPlayer });
                    }
                };
                for (const b of bots) addWormEnts(b, false);
                if (player) addWormEnts(player, true);
                ents.sort((a, b) => a.y - b.y);

                const headLabels = [];
                for (const e of ents) {
                    if (e.kind === 'orb') {
                        const sh = cam.project(e.sx, e.sy, 0);
                        const op = cam.project(e.sx, e.sy, 9);
                        const rad = Math.max(2.5, e.o.r * op.s);
                        C3.drawEllipse(ctx, sh.x, sh.y, rad, rad * 0.45, 'rgba(2, 6, 23, 0.35)', null);
                        C3.drawEllipse(ctx, op.x, op.y, rad, rad, e.o.color, null);
                        C3.drawEllipse(ctx, op.x - rad * 0.3, op.y - rad * 0.3, rad * 0.32, rad * 0.32, 'rgba(255,255,255,0.55)', null);
                    } else if (e.kind === 'seg') {
                        const sh = cam.project(e.sx, e.sy, 0);
                        const sp = cam.project(e.sx, e.sy, 11);
                        const rad = Math.max(4, e.r * sp.s);
                        C3.drawEllipse(ctx, sh.x, sh.y, rad * 1.05, rad * 0.5, 'rgba(2, 6, 23, 0.38)', null);
                        // GPU Gouraud-shaded 3D sphere disc (replaces 300+ createRadialGradient allocations per frame!)
                        C3.drawRadialDisc(ctx, sp.x, sp.y, rad, rad, C3.shade(e.col, 1.32), C3.shade(e.col, 0.58));
                    } else {
                        const sz = e.isPlayer ? 25 : 21;
                        C3.drawRubikCube3D(ctx, cam, e.sx, e.sy, 0, sz, {
                            useSkin: e.isPlayer,
                            topColors: [e.w.color, '#ffffff', e.w.color, '#fde047', e.w.color, '#ffffff', e.w.color, '#fde047', e.w.color],
                            frontColors: [e.w.color, '#fde047', e.w.color, '#ffffff', e.w.color, '#ffffff', e.w.color, '#fde047', e.w.color]
                        });
                        headLabels.push({ name: e.w.name, lp: cam.project(e.sx, e.sy, sz * 0.9 + 12) });
                    }
                }
                // ⚡ Flush entire 3D Slither grid, orbs, worms & heads on WebGL GPU in 1 draw call!
                if (GPU && GPU.endScene) GPU.endScene(ctx);

                ctx.fillStyle = '#f8fafc'; ctx.font = '800 11px Outfit, sans-serif'; ctx.textAlign = 'center';
                for (const hl of headLabels) ctx.fillText(hl.name, hl.lp.x, hl.lp.y);
                // 3D Popups
                ctx.font = '900 15px Outfit, sans-serif'; ctx.textAlign = 'center';
                for (const pp of popups) {
                    const pr = cam.project(pp.x - camX, pp.y - camY, 34);
                    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
                    ctx.strokeText(pp.text, pr.x, pr.y);
                    ctx.fillStyle = pp.color; ctx.fillText(pp.text, pr.x, pr.y);
                }
            } else {
            // Grid
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
            ctx.lineWidth = 1;
            const gStep = 50;
            const startX = -((camX % gStep + gStep) % gStep);
            const startY = -((camY % gStep + gStep) % gStep);
            for (let x = startX; x < W; x += gStep) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
            for (let y = startY; y < H; y += gStep) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

            // Arena neon red boundary
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 8;
            ctx.strokeRect(-camX, -camY, ARENA, ARENA);

            // Orbs
            for (const o of orbs) {
                const sx = o.x - camX, sy = o.y - camY;
                if (sx < -15 || sx > W + 15 || sy < -15 || sy > H + 15) continue;
                ctx.fillStyle = o.color;
                ctx.beginPath(); ctx.arc(sx, sy, o.r, 0, Math.PI * 2); ctx.fill();
            }

            // Draw worms (bots then player)
            const slithSk2 = (global.CubeSkin && global.CubeSkin.isCustom()) ? global.CubeSkin.getPalette() : null;
            const drawWorm = (w, isPlayer) => {
                for (let i = w.segs.length - 1; i >= 1; i--) {
                    const s = w.segs[i];
                    const sx = s.x - camX, sy = s.y - camY;
                    if (sx < -25 || sx > W + 25 || sy < -25 || sy > H + 25) continue;
                    const r = isPlayer ? 11 : 10;
                    ctx.fillStyle = (isPlayer && slithSk2) ? slithSk2.stickers4[i % 4] : w.color;
                    ctx.strokeStyle = (isPlayer && slithSk2) ? slithSk2.border : '#0f172a'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.roundRect(sx - r, sy - r, r * 2, r * 2, 6); ctx.fill(); ctx.stroke();
                }
                const hx = w.x - camX, hy = w.y - camY;
                if (hx >= -35 && hx <= W + 35 && hy >= -35 && hy <= H + 35) {
                    drawMiniCubie(ctx, hx, hy, isPlayer ? 28 : 24, {
                        useSkin: isPlayer,
                        stickers: [w.color, '#ffffff', w.color, '#fde047'],
                        rot: w.angle
                    });
                    ctx.fillStyle = '#e2e8f0'; ctx.font = '700 11px Outfit, sans-serif'; ctx.textAlign = 'center';
                    ctx.fillText(w.name, hx, hy - 20);
                }
            };
            for (const b of bots) drawWorm(b, false);
            if (player) drawWorm(player, true);

            // Popups
            ctx.font = '900 15px Outfit, sans-serif'; ctx.textAlign = 'center';
            for (const pp of popups) {
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
                ctx.strokeText(pp.text, pp.x - camX, pp.y - camY);
                ctx.fillStyle = pp.color; ctx.fillText(pp.text, pp.x - camX, pp.y - camY);
            }
            }

            // Minimap (top-right)
            const mm = 86, mx = W - mm - 12, my = 12;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.8)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
            ctx.fillRect(mx, my, mm, mm); ctx.strokeRect(mx, my, mm, mm);
            for (const b of bots) {
                ctx.fillStyle = b.color;
                ctx.fillRect(mx + (b.x / ARENA) * mm - 2, my + (b.y / ARENA) * mm - 2, 4, 4);
            }
            if (player) {
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(mx + (player.x / ARENA) * mm, my + (player.y / ARENA) * mm, 3.5, 0, Math.PI * 2); ctx.fill();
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
            player = makeWorm(ARENA / 2, ARENA / 2, 16, '#00f0ff', 'YOU');
            bots = [makeWorm(ARENA / 2 + 150, ARENA / 2 - 80, 14, '#f472b6', 'Viper3x3')];
            orbs = [];
            for (let i = 0; i < 60; i++) spawnOrb(ARENA / 2 - 320 + Math.random() * 640, ARENA / 2 - 200 + Math.random() * 400);
            updateHud();
            draw('🐍 CUBE SLITHER ARENA!', 'Steer with finger/mouse • Hold click or Space to ⚡ BOOST • Cut off rivals!', '#00f0ff');
        }

        const updateAim = (e) => {
            let pt = getCanvasPoint(canvas, e);
            if (global.Cube3D && global.Cube3D.isEnabled('slither')) pt = getSlitherCam().unproject(pt.x, pt.y);
            aimAngle = Math.atan2(pt.y - H / 2, pt.x - W / 2);
        };
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startSlitherGame(); return; }
            if (paused) { togglePauseSlither(); return; }
            updateAim(e);
            boosting = true;
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            updateAim(e);
        });
        canvas.addEventListener('pointerup', () => { boosting = false; });
        canvas.addEventListener('pointercancel', () => { boosting = false; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('slither') || isTypingTarget(e)) return;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
            if (e.key === ' ' || e.key === 'Shift') { e.preventDefault(); if (!active) startSlitherGame(); else boosting = true; }
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
            if (e.key === ' ' || e.key === 'Shift') boosting = false;
        });

        global.startSlitherGame = startSlitherGame;
        global.togglePauseSlither = togglePauseSlither;
        if (global.Cube3D) global.Cube3D.mountToggle('slither', () => { if (!active) renderIdle(); else draw(); });
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P('slither', {
                title: '🐍 Cube Slither',
                desc: 'Online 2P–4P + AI Snakes! Friends slither in the same neon arena — cut off rivals to be last snake alive!',
                allowSolo: true,
                allowLocal2P: false,
                allowMultiCount: true,
                soloLabel: '🤖 1P vs 8 AI Snakes',
                onStartMatch(ctxInfo) {
                    onlineRole = ctxInfo.role;
                    onlineSlot = ctxInfo.mySlot || 0;
                    onlineRoster = Array.isArray(ctxInfo.roster) ? ctxInfo.roster.slice() : [];
                    guestInputs = Object.create(null);
                    startSlitherGame();
                },
                onStopMatch() { onlineRole = 'none'; onlineSlot = 0; onlineRoster = []; active = false; if (raf) cancelAnimationFrame(raf); renderIdle(); },
                onSolo() { onlineRole = 'none'; onlineSlot = 0; onlineRoster = []; startSlitherGame(); },
                packHostState() {
                    const packW = (w) => {
                        const out = [];
                        const stride = Math.max(1, Math.ceil(w.segs.length / 26));
                        for (let i = 0; i < w.segs.length; i += stride) out.push(Math.round(w.segs[i].x), Math.round(w.segs[i].y));
                        return { x: Math.round(w.x), y: Math.round(w.y), a: Number(w.angle.toFixed(2)), al: w.alive ? 1 : 0, c: w.color, n: w.name, hs: w.humanSlot || 0, s: out };
                    };
                    return {
                        p: player ? packW(player) : null,
                        bs: bots.map(packW),
                        or: orbs.slice(0, 80).map(o => [Math.round(o.x), Math.round(o.y), o.val, o.color]),
                        over: !active && onlineWinnerSlot >= 0, win: onlineWinnerSlot, wn: onlineWinnerName
                    };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return;
                    const unpackW = (dst, src) => {
                        if (!dst || !src) return;
                        dst.x = src.x; dst.y = src.y; dst.angle = src.a; dst.alive = src.al !== 0;
                        dst.color = src.c || dst.color; dst.name = src.n || dst.name; dst.humanSlot = src.hs || 0;
                        const segs = [];
                        if (Array.isArray(src.s)) {
                            for (let i = 0; i < src.s.length - 1; i += 2) segs.push({ x: src.s[i], y: src.s[i + 1] });
                        }
                        dst.segs = segs.length ? segs : [{ x: dst.x, y: dst.y }];
                    };
                    if (st.p && player) unpackW(player, st.p);
                    if (Array.isArray(st.bs)) {
                        for (let i = 0; i < Math.min(bots.length, st.bs.length); i++) unpackW(bots[i], st.bs[i]);
                    }
                    if (Array.isArray(st.or)) orbs = st.or.map(o => ({ x: o[0], y: o[1], val: o[2] || 1, r: (o[2] || 1) > 2 ? 9 : 5.5, color: o[3] || '#38bdf8' }));
                    if (st.over && active) {
                        active = false;
                        if (raf) cancelAnimationFrame(raf);
                        const iWon = st.win === onlineSlot;
                        if (iWon) { safeCoins(20, 'Online Slither Win!', 'slither', false); safeConfetti(28); safeSfx('fanfare'); }
                        draw(iWon ? '👑 YOU WON SLITHER!' : `👑 ${st.wn || 'Host'} WON!`, 'Press 🔄 Rematch to slither again!', iWon ? '#4ade80' : '#f43f5e');
                    }
                },
                packGuestInput() {
                    return { ang: Number(aimAngle.toFixed(2)), boost: boosting ? 1 : 0 };
                },
                applyGuestInput(inp, slot) {
                    if (!inp || onlineRole !== 'host') return;
                    guestInputs[slot || 1] = { ang: Number(inp.ang) || 0, boost: Boolean(inp.boost) };
                }
            });
        }
        registerGame('slither', {
            start: startSlitherGame,
            togglePause: togglePauseSlither,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active,
            isPaused: () => paused,
            renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 32: 🚦 RED LIGHT, GREEN LIGHT (LONG 100m SQUID ARENA RACE!)
    // Solo vs 10 NPCs + Real People Multiplayer Mode (2P / 3P / 4P with Room
    // Code, Live Joined Players List, and Automatic Start when Full!)
    // =========================================================================
    (function initRedlightGame() {
        const canvas = document.getElementById('canvas-redlight');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_redlight_best';
        const START_X = 64;
        const COURSE_LEN = 2200; // 4x longer 100m walk to reach the Giant Doll!
        const FINISH_X = START_X + COURSE_LEN;
        const DOLL_WORLD_X = FINISH_X + 76;
        const PLAYER_Y = 256;

        // Multiplayer constants (exact same collision-free per-slot Firestore + BC + localStorage as Battle...!)
        const RL_FIREBASE_PROJECT = (global.CUBE_FIREBASE_CONFIG && global.CUBE_FIREBASE_CONFIG.projectId) || 'cube4fun-eefe2';
        const RL_FS_BASE = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(RL_FIREBASE_PROJECT)}/databases/(default)/documents/redlight_rooms`;
        const RL_BC_NAME = 'cube4fun_redlight_v2';
        const RL_LOCAL_PREFIX = 'cube_redlight_room_v2_';
        const RL_CUSTOM_NAME_KEY = 'cube_battle_player_name_v1';
        const RL_SLOT_FIELDS = ['hostJson', 'p2Json', 'p3Json', 'p4Json'];
        const RL_TEAMS = [
            { slot: 0, field: 'hostJson', label: 'Blue',   col: '#38bdf8', dark: '#0369a1', body: '#0c4a6e', num: '001', emoji: '🔵' },
            { slot: 1, field: 'p2Json',   label: 'Red',    col: '#f87171', dark: '#b91c1c', body: '#7f1d1d', num: '002', emoji: '🔴' },
            { slot: 2, field: 'p3Json',   label: 'Green',  col: '#4ade80', dark: '#15803d', body: '#14532d', num: '003', emoji: '🟢' },
            { slot: 3, field: 'p4Json',   label: 'Purple', col: '#c084fc', dark: '#7e22ce', body: '#581c87', num: '004', emoji: '🟣' }
        ];

        function getMpLaneY(slot, count) {
            if (count <= 2) return slot === 0 ? 196 : 312;
            if (count === 3) return [164, 256, 348][slot] || 256;
            return [144, 218, 292, 366][slot] || 256;
        }

        function escHtml(s) {
            return String(s || '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
        }

        function cleanCode(raw) {
            return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
        }

        function cleanName(raw, fallback) {
            const t = String(raw || '').trim().replace(/\s+/g, ' ').slice(0, 20);
            return t || fallback || 'Racer';
        }

        function randomRoomCode() {
            const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
            let out = '';
            for (let i = 0; i < 5; i++) out += chars[Math.floor(Math.random() * chars.length)];
            return out;
        }

        function getAccountDefaultName() {
            try {
                if (global.CubeAccounts && typeof global.CubeAccounts.getActiveAccount === 'function') {
                    const acc = global.CubeAccounts.getActiveAccount();
                    if (acc && acc.name) return cleanName(acc.name, 'Racer');
                }
            } catch (_) {}
            try {
                const saved = localStorage.getItem(RL_CUSTOM_NAME_KEY) || localStorage.getItem('cube_rl_name');
                if (saved) return cleanName(saved, 'Racer');
            } catch (_) {}
            return '';
        }

        // Solo + shared race state
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), round = 1, lives = 3, timeLeft = 62;
        let light = 'GREEN', lightTimer = 2.8, zapFlash = 0, animT = 0;
        let holding = false, playerX = START_X, playerSpeed = 0, graceMove = 0, camX = 0;
        let rivals = [], coins = [], popups = [], zapBeams = [];
        let zappedWhileStoppedCount = 0;
        let roundZapBudget = 2;
        let roundZappedCount = 0;
        let roundElapsed = 0;
        let finishOrder = []; // Exact 1st, 2nd, 3rd crossing order!
        let lastPodium = null;
        let podiumBannerTimer = 0;
        let lastClearedRound = 1;
        let lastAwardedCoins = 0;

        // Real People Multiplayer state (2P / 3P / 4P)
        const mpClientId = 'rl_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36);
        let mpMode = false;
        let mpLobbyOpen = false;
        let mpRole = null; // 'host' | 'join' | null
        let mpRoomCode = '';
        let mpTargetPlayers = 2; // 2, 3, or 4
        let mpRoomStatus = 'idle'; // 'idle' | 'waiting' | 'playing'
        let mpMyName = 'Racer';
        let mpMySlot = 0;
        let mpRoster = []; // [{ id, name, slot }]
        let mpMatchId = '';
        let mpLastAwardedMatchId = '';
        let mpLightSeq = 0;
        let mpRacers = []; // [{ slot, id, name, col, dark, body, num, emoji, y, x, targetX, vx, moving, lives, alive, finished, finishTime, zapFlash, zapSeq, phase, isMe }]
        let mpRaceDone = false;
        let mpFinalPodium = null;
        let mpLastAwardedCoins = 0;
        let mpBc = null;
        let mpPollTimer = null;
        let mpPollBusy = false;
        let mpLastBcSyncAt = 0;
        let mpLastFsSyncAt = 0;
        let mpCloudWriteQueue = Promise.resolve();
        let mpJoinPendingSlot = -1;
        let mpLastJoinReqAt = 0;

        // Interactive canvas hit boxes on MP end-of-race podium overlay
        const MP_BTN_REMATCH = { x: W * 0.5 - 165, y: 368, w: 155, h: 40 };
        const MP_BTN_LOBBY = { x: W * 0.5 + 10, y: 368, w: 155, h: 40 };

        function mpGetMyRacer() {
            return mpRacers.find(r => r.slot === mpMySlot) || mpRacers[0] || null;
        }

        function mpGetFieldStr(doc, field) {
            return doc && doc.fields && doc.fields[field] && typeof doc.fields[field].stringValue === 'string'
                ? doc.fields[field].stringValue : '';
        }

        function mpParseJson(raw) {
            if (!raw || typeof raw !== 'string') return null;
            try { return JSON.parse(raw); } catch (_) { return null; }
        }

        function mpFsUrl(code) {
            return `${RL_FS_BASE}/ROOM_${encodeURIComponent(code)}`;
        }

        function mpReadLocalDoc(code) {
            try {
                const raw = localStorage.getItem(RL_LOCAL_PREFIX + code);
                return raw ? JSON.parse(raw) : null;
            } catch (_) { return null; }
        }

        function mpWriteLocalFields(code, fieldObj) {
            try {
                const cur = mpReadLocalDoc(code) || { fields: {} };
                if (!cur.fields) cur.fields = {};
                for (const k of Object.keys(fieldObj)) {
                    cur.fields[k] = { stringValue: String(fieldObj[k] == null ? '' : fieldObj[k]) };
                }
                localStorage.setItem(RL_LOCAL_PREFIX + code, JSON.stringify(cur));
            } catch (_) {}
        }

        function mpRetryDelayMs(res, attempt) {
            // Respect Retry-After (seconds) on a Firestore 429 quota response,
            // capped so lobby creation can never hang forever.
            try {
                const ra = res && res.headers && typeof res.headers.get === 'function' ? res.headers.get('Retry-After') : null;
                const secs = Number(ra);
                if (ra && Number.isFinite(secs) && secs >= 0) return Math.min(8000, Math.max(300, secs * 1000));
            } catch (_) {}
            return [350, 900, 2000][Math.min(attempt, 2)];
        }

        // Returns Promise<boolean> for THIS write: true only when the PATCH
        // really landed in Firestore (or local-only mode). Live sync writes
        // default to 2 quick tries (next tick supersedes); room creation and
        // join claims pass { maxAttempts: 4 } with patient backoff so a
        // 429/network blip cannot silently lose the whole room.
        function mpCloudWriteFields(code, fieldObj, opts) {
            if (!code) return Promise.resolve(false);
            const keys = Object.keys(fieldObj);
            if (!keys.length) return Promise.resolve(false);
            mpWriteLocalFields(code, fieldObj);
            if (typeof fetch !== 'function') return Promise.resolve(true);
            const fields = {};
            const maskParams = [];
            for (const k of keys) {
                fields[k] = { stringValue: String(fieldObj[k] == null ? '' : fieldObj[k]) };
                maskParams.push('updateMask.fieldPaths=' + encodeURIComponent(k));
            }
            const url = `${mpFsUrl(code)}?${maskParams.join('&')}`;
            const maxAttempts = Math.max(1, Math.min(4, Math.floor(Number(opts && opts.maxAttempts) || 2)));
            const attemptWrite = async () => {
                for (let attempt = 0; attempt < maxAttempts; attempt++) {
                    try {
                        const r = await fetch(url, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ fields })
                        });
                        if (r && r.ok) return true;
                        if (attempt < maxAttempts - 1) await new Promise(res => setTimeout(res, mpRetryDelayMs(r, attempt)));
                    } catch (_) {
                        if (attempt < maxAttempts - 1) await new Promise(res => setTimeout(res, mpRetryDelayMs(null, attempt)));
                    }
                }
                return false;
            };
            mpCloudWriteQueue = mpCloudWriteQueue.then(attemptWrite).catch(() => false);
            return mpCloudWriteQueue;
        }

        // Status-aware cloud read: 'ok' | 'missing' (404) | 'transient'
        // (429/5xx/network — room may exist, we just could not ask) |
        // 'offline' (no fetch). Conflating transient with missing made
        // guests report a live room as "not found" when Firestore was busy.
        function mpCloudReadWithStatus(code) {
            if (!code) return Promise.resolve({ doc: null, cloudStatus: 'missing' });
            const localDoc = mpReadLocalDoc(code);
            if (typeof fetch !== 'function') return Promise.resolve({ doc: localDoc, cloudStatus: 'offline' });
            return fetch(mpFsUrl(code), { cache: 'no-store' })
                .then(r => {
                    if (!r || !r.ok) {
                        return { doc: localDoc, cloudStatus: r && r.status === 404 ? 'missing' : 'transient' };
                    }
                    return r.json()
                        .then((cloudDoc) => {
                            if (!cloudDoc || !cloudDoc.fields) return { doc: localDoc, cloudStatus: 'ok' };
                            if (!localDoc || !localDoc.fields) return { doc: cloudDoc, cloudStatus: 'ok' };
                            const merged = { fields: Object.assign({}, cloudDoc.fields) };
                            for (const fn of RL_SLOT_FIELDS) {
                                const cObj = mpParseJson(mpGetFieldStr(cloudDoc, fn));
                                const lObj = mpParseJson(mpGetFieldStr(localDoc, fn));
                                if (lObj && (!cObj || (lObj.ts || 0) > (cObj.ts || 0))) {
                                    merged.fields[fn] = localDoc.fields[fn];
                                }
                            }
                            return { doc: merged, cloudStatus: 'ok' };
                        })
                        .catch(() => ({ doc: localDoc, cloudStatus: 'transient' }));
                })
                .catch(() => ({ doc: localDoc, cloudStatus: 'transient' }));
        }

        function mpCloudRead(code) {
            return mpCloudReadWithStatus(code).then(r => r.doc);
        }

        // Proof another device can find this room: a PURE cloud GET (no
        // local merge, which would mask a failed PATCH) shows our hostJson.
        async function mpConfirmHostRoomInCloud(code) {
            if (typeof fetch !== 'function') {
                const localDoc = mpReadLocalDoc(code);
                const hs = localDoc ? mpParseJson(mpGetFieldStr(localDoc, 'hostJson')) : null;
                return Boolean(hs && hs.code === code && hs.hostId === mpClientId);
            }
            for (let attempt = 0; attempt < 3; attempt++) {
                try {
                    const r = await fetch(mpFsUrl(code), { cache: 'no-store' });
                    if (r && r.ok) {
                        const d = await r.json();
                        const hs = mpParseJson(mpGetFieldStr(d, 'hostJson'));
                        if (hs && hs.code === code && hs.hostId === mpClientId && hs.status === 'waiting') return true;
                    }
                } catch (_) {}
                if (attempt < 2) await new Promise(res => setTimeout(res, 500 + attempt * 700));
            }
            return false;
        }

        function mpEnsureBc() {
            if (mpBc) return mpBc;
            if (typeof BroadcastChannel !== 'function') return null;
            try {
                mpBc = new BroadcastChannel(RL_BC_NAME);
                mpBc.onmessage = (ev) => mpHandleBcMessage(ev && ev.data);
            } catch (_) { mpBc = null; }
            return mpBc;
        }

        function mpSendBc(payload) {
            const ch = mpEnsureBc();
            if (!ch || !mpRoomCode) return;
            try {
                ch.postMessage(Object.assign({ code: mpRoomCode, from: mpClientId, ts: Date.now() }, payload));
            } catch (_) {}
        }

        function mpShowOverlay(show) {
            mpLobbyOpen = Boolean(show);
            const ov = document.getElementById('redlight-lobby-overlay');
            if (ov) {
                ov.hidden = !mpLobbyOpen;
                ov.style.display = mpLobbyOpen ? 'flex' : 'none';
            }
        }

        function mpShowView(viewId) {
            const ids = ['rl-view-home', 'rl-view-host-setup', 'rl-view-host-wait', 'rl-view-join-setup', 'rl-view-join-wait'];
            for (const id of ids) {
                const el = document.getElementById(id);
                if (el) el.hidden = (id !== viewId);
            }
        }

        function mpSetError(text) {
            const el = document.getElementById('rl-lobby-error');
            if (!el) return;
            el.textContent = text || '';
            el.hidden = !text;
        }

        function mpSetMsg(id, text, color) {
            if (id === 'rl-host-setup-msg' || id === 'rl-join-setup-msg') {
                mpSetError(text);
                return;
            }
            const el = document.getElementById(id);
            if (!el) return;
            el.textContent = text || '';
            if (color) el.style.color = color;
        }

        function mpUpdatePlayerCountUI() {
            [2, 3, 4].forEach((n) => {
                const btn = document.getElementById('btn-rl-players-' + n);
                if (btn) {
                    const on = mpTargetPlayers === n;
                    btn.classList.toggle('active', on);
                    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
                }
            });
            const desc = document.getElementById('rl-players-desc');
            if (desc) {
                desc.textContent = `${mpTargetPlayers}-Player 100m Race • Auto-starts as soon as ${mpTargetPlayers}/${mpTargetPlayers} players join!`;
            }
        }

        function mpRenderRosterLists() {
            const countText = `${mpRoster.length} / ${mpTargetPlayers} • Auto-starts when full!`;
            setElText('rl-host-roster-count', countText);
            setElText('rl-join-roster-count', countText);
            const waitLbl = document.getElementById('rl-host-wait-label');
            if (waitLbl) waitLbl.textContent = `Room live (${mpTargetPlayers}P)! Share this code — auto-starts at ${mpTargetPlayers}/${mpTargetPlayers}:`;

            const startNowBtn = document.getElementById('btn-rl-host-start-now');
            if (startNowBtn) {
                startNowBtn.hidden = !(mpRole === 'host' && mpRoomStatus === 'waiting' && mpRoster.length >= 2 && mpRoster.length < mpTargetPlayers);
            }

            const renderInto = (elId, allowKick) => {
                const box = document.getElementById(elId);
                if (!box) return;
                let html = '';
                for (let s = 0; s < mpTargetPlayers; s++) {
                    const team = RL_TEAMS[s] || RL_TEAMS[0];
                    const member = mpRoster.find(m => m.slot === s);
                    if (member) {
                        const isMe = member.id === mpClientId;
                        const hostTag = s === 0 ? ' (Host)' : '';
                        const youTag = isMe ? ' (YOU)' : '';
                        const kickBtn = (allowKick && s > 0)
                            ? `<button type="button" class="battle-roster-kick" onclick="RedlightMulti.kickSlot(${s})">✖ Kick</button>`
                            : `<span style="color:#4ade80;">✓ Joined</span>`;
                        html += `<div class="battle-roster-row filled">` +
                            `<span class="battle-roster-left">${team.emoji} P${s + 1}: ${escHtml(member.name)}${hostTag}${youTag}</span>` +
                            kickBtn +
                            `</div>`;
                    } else {
                        html += `<div class="battle-roster-row">` +
                            `<span class="battle-roster-left">${team.emoji} Slot ${s + 1}: Waiting for player...</span>` +
                            `<span>⏳</span>` +
                            `</div>`;
                    }
                }
                box.innerHTML = html;
            };
            renderInto('rl-joined-list', mpRole === 'host');
            renderInto('rl-join-roster-list', false);

            if (mpRoomStatus === 'waiting') {
                const msg = `✅ Joined Room "${mpRoomCode}" (${mpTargetPlayers}P)! Auto-starts as soon as all ${mpTargetPlayers} players join...`;
                mpSetMsg('rl-join-wait-msg', msg, '#bae6fd');
            }
        }

        function mpBuildHostSnapshot(extra) {
            const myR = mpGetMyRacer();
            return Object.assign({
                code: mpRoomCode,
                hostId: mpClientId,
                targetPlayers: mpTargetPlayers,
                status: mpRoomStatus,
                roster: mpRoster.map(m => ({ id: m.id, name: m.name, slot: m.slot })),
                matchId: mpMatchId,
                light,
                lightSeq: mpLightSeq,
                graceMove: Number(graceMove.toFixed(3)),
                timeLeft: Number(timeLeft.toFixed(2)),
                roundElapsed: Number(roundElapsed.toFixed(2)),
                raceDone: mpRaceDone,
                finalPodium: mpFinalPodium,
                racer: myR ? {
                    id: myR.id, slot: 0, name: myR.name, matchId: mpMatchId,
                    x: Math.round(myR.x), vx: Math.round(myR.vx), moving: myR.moving,
                    lives: myR.lives, alive: myR.alive, finished: myR.finished,
                    finishTime: myR.finishTime, zapSeq: myR.zapSeq
                } : null,
                ts: Date.now()
            }, extra || {});
        }

        function mpBuildGuestSnapshot() {
            const myR = mpGetMyRacer();
            return {
                code: mpRoomCode,
                id: mpClientId,
                name: mpMyName,
                slot: mpMySlot,
                matchId: mpMatchId,
                racer: myR ? {
                    id: myR.id, slot: mpMySlot, name: myR.name, matchId: mpMatchId,
                    x: Math.round(myR.x), vx: Math.round(myR.vx), moving: myR.moving,
                    lives: myR.lives, alive: myR.alive, finished: myR.finished,
                    finishTime: myR.finishTime, zapSeq: myR.zapSeq
                } : null,
                ts: Date.now()
            };
        }

        function mpSyncHostNow(extra) {
            if (mpRole !== 'host' || !mpRoomCode) return;
            const snap = mpBuildHostSnapshot(extra);
            mpSendBc({ type: 'host_sync', snap });
            mpCloudWriteFields(mpRoomCode, { hostJson: JSON.stringify(snap) });
        }

        function mpSyncGuestNow() {
            if (mpRole !== 'join' || !mpRoomCode || mpMySlot < 1 || mpMySlot > 3) return;
            const snap = mpBuildGuestSnapshot();
            mpSendBc({ type: 'racer_sync', snap });
            const field = RL_SLOT_FIELDS[mpMySlot];
            if (field) mpCloudWriteFields(mpRoomCode, { [field]: JSON.stringify(snap) });
        }

        function mpSetupRacersFromRoster(rosterList) {
            const sorted = (rosterList || []).slice().sort((a, b) => a.slot - b.slot);
            const count = Math.max(2, sorted.length);
            mpRacers = sorted.map((m, idx) => {
                const team = RL_TEAMS[m.slot] || RL_TEAMS[idx % RL_TEAMS.length];
                return {
                    slot: m.slot,
                    id: m.id,
                    name: cleanName(m.name, `Player ${m.slot + 1}`),
                    col: team.col,
                    dark: team.dark,
                    body: team.body,
                    num: team.num,
                    emoji: team.emoji,
                    y: getMpLaneY(m.slot, count),
                    x: START_X,
                    targetX: START_X,
                    vx: 0,
                    moving: false,
                    lives: 3,
                    alive: true,
                    finished: false,
                    finishTime: null,
                    zapFlash: 0,
                    zapSeq: 0,
                    phase: m.slot * 1.4,
                    isMe: m.id === mpClientId
                };
            });
            const me = mpGetMyRacer();
            if (me) mpMySlot = me.slot;
            // Track coins lined up along MY lane!
            coins = [];
            const myLaneY = me ? me.y : PLAYER_Y;
            const coinCount = 16;
            for (let i = 0; i < coinCount; i++) {
                coins.push({
                    x: START_X + 140 + i * Math.floor((COURSE_LEN - 220) / coinCount),
                    y: myLaneY,
                    got: false
                });
            }
        }

        function mpLaunchRace(matchId, rosterList) {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('redlight');
            mpMode = true;
            mpRoomStatus = 'playing';
            mpMatchId = matchId;
            mpRaceDone = false;
            mpFinalPodium = null;
            mpLastAwardedCoins = 0;
            mpRoster = (rosterList || mpRoster).map(m => ({ id: m.id, name: m.name, slot: m.slot }));
            mpSetupRacersFromRoster(mpRoster);

            active = true;
            paused = false;
            holding = false;
            playerX = START_X;
            playerSpeed = 0;
            camX = 0;
            lives = 3;
            timeLeft = 65;
            roundElapsed = 0;
            light = 'GREEN';
            lightTimer = 2.9;
            graceMove = 0;
            zapFlash = 0;
            zapBeams = [];
            popups = [];
            podiumBannerTimer = 0;
            lastPodium = null;
            finishOrder = [];
            rivals = []; // Real people race has NO fake NPCs!

            mpShowOverlay(false);
            const pBtn = document.getElementById('btn-redlight-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            setElText('redlight-status', `🏁 ${mpRoster.length}P REAL PEOPLE RACE (${mpRoomCode}) — HOLD to run on 🟢 GREEN, FREEZE on 🔴 RED!`);
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            mpLastBcSyncAt = 0;
            mpLastFsSyncAt = 0;
            raf = requestAnimationFrame(loop);
        }

        function mpHostStartMatch() {
            if (mpRole !== 'host' || mpRoster.length < 2) return;
            const newMatchId = 'm_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
            mpLightSeq = 1;
            mpLaunchRace(newMatchId, mpRoster);
            mpSyncHostNow({ status: 'playing', matchId: newMatchId });
        }

        function mpHostAcceptJoiner(joinerId, joinerName) {
            if (mpRole !== 'host' || mpRoomStatus !== 'waiting') return false;
            if (!joinerId || joinerId === mpClientId) return false;
            const existing = mpRoster.find(m => m.id === joinerId);
            if (existing) {
                existing.name = cleanName(joinerName, existing.name);
                mpRenderRosterLists();
                if (mpRoster.length >= mpTargetPlayers) mpHostStartMatch();
                else mpSyncHostNow();
                return true;
            }
            if (mpRoster.length >= mpTargetPlayers) {
                mpSendBc({ type: 'room_full', targetId: joinerId });
                return false;
            }
            // Pick lowest unused slot 1..(mpTargetPlayers-1)
            let freeSlot = -1;
            for (let s = 1; s < mpTargetPlayers; s++) {
                if (!mpRoster.some(m => m.slot === s)) { freeSlot = s; break; }
            }
            if (freeSlot < 1) return false;
            mpRoster.push({ id: joinerId, name: cleanName(joinerName, `Player ${freeSlot + 1}`), slot: freeSlot });
            mpRoster.sort((a, b) => a.slot - b.slot);
            safeSfx('score');
            mpRenderRosterLists();
            // AUTO-START the moment everyone joins!
            if (mpRoster.length >= mpTargetPlayers) {
                mpHostStartMatch();
            } else {
                mpSyncHostNow();
            }
            return true;
        }

        function mpApplyRemoteRacer(rData) {
            if (!rData || rData.id === mpClientId) return;
            if (rData.matchId && mpMatchId && rData.matchId !== mpMatchId) return;
            const target = mpRacers.find(r => r.slot === rData.slot || r.id === rData.id);
            if (!target || target.isMe) return;
            if (typeof rData.x === 'number') target.targetX = Math.max(START_X, Math.min(FINISH_X + 20, rData.x));
            if (typeof rData.vx === 'number') target.vx = rData.vx;
            target.moving = Boolean(rData.moving);
            if (typeof rData.lives === 'number') target.lives = rData.lives;
            if (typeof rData.alive === 'boolean') target.alive = rData.alive;
            if (rData.finished && !target.finished) {
                target.finished = true;
                target.finishTime = typeof rData.finishTime === 'number' ? rData.finishTime : roundElapsed;
                popups.push({ x: FINISH_X - 30, y: target.y - 18, text: `🏁 ${target.name} FINISHED!`, color: target.col, life: 56 });
            }
            if (typeof rData.zapSeq === 'number' && rData.zapSeq > target.zapSeq) {
                target.zapSeq = rData.zapSeq;
                target.zapFlash = 0.55;
                zapBeams.push({ tx: target.x, ty: target.y, life: 0.48 });
                popups.push({ x: target.x, y: target.y - 20, text: `⚡ ${target.name} MOVED!`, color: '#fca5a5', life: 45 });
            }
        }

        function mpComputeLivePodium() {
            const list = mpRacers.map((r) => ({
                slot: r.slot,
                id: r.id,
                name: r.isMe ? `${r.name} (YOU)` : r.name,
                rawName: r.name,
                isPlayer: r.isMe,
                col: r.col,
                emoji: r.emoji,
                finished: r.finished,
                alive: r.alive,
                time: r.finishTime,
                x: r.x,
                meters: `${Math.max(0, Math.min(100, Math.round(((r.x - START_X) / COURSE_LEN) * 100)))}m`
            }));
            list.sort((a, b) => {
                if (a.finished && !b.finished) return -1;
                if (!a.finished && b.finished) return 1;
                if (a.finished && b.finished) return (a.time || 999) - (b.time || 999);
                if (a.alive && !b.alive) return -1;
                if (!a.alive && b.alive) return 1;
                return b.x - a.x;
            });
            const pIdx = list.findIndex(e => e.isPlayer);
            return {
                all: list,
                top3: list.slice(0, 3),
                playerPlace: pIdx >= 0 ? pIdx + 1 : null
            };
        }

        function mpFinishRace(podiumList) {
            if (mpRaceDone && mpLastAwardedMatchId === mpMatchId) return;
            mpRaceDone = true;
            holding = false;
            mpFinalPodium = podiumList || mpComputeLivePodium().all;
            const myPlace = mpFinalPodium.findIndex(e => e.id === mpClientId) + 1;
            const myEntry = mpFinalPodium.find(e => e.id === mpClientId);
            if (mpLastAwardedMatchId !== mpMatchId) {
                mpLastAwardedMatchId = mpMatchId;
                const coinTable = [100, 50, 25, 10];
                const rawCoins = coinTable[Math.max(0, Math.min(3, (myPlace || 4) - 1))];
                const earned = (myEntry && !myEntry.finished && !myEntry.alive) ? Math.min(25, rawCoins) : rawCoins;
                mpLastAwardedCoins = earned;
                score += (myPlace === 1 ? 300 : (myPlace === 2 ? 200 : (myPlace === 3 ? 120 : 60)));
                if (score > best) best = saveBestScore(BEST_KEY, score, 'redlight-best');
                const placeLabel = myPlace === 1 ? '🥇 1ST PLACE!' : (myPlace === 2 ? '🥈 2ND PLACE!' : (myPlace === 3 ? '🥉 3RD PLACE!' : '4TH PLACE'));
                const g = safeCoins(earned, `Red Light ${mpRoster.length}P ${placeLabel}`, 'redlight', false);
                if (myPlace === 1) { safeSfx('fanfare'); safeConfetti(48); }
                else if (myEntry && myEntry.finished) { safeSfx('fanfare'); safeConfetti(22); }
                else { safeSfx('crash'); }
                const winner = mpFinalPodium[0];
                setElText('redlight-status', `🏆 ${mpRoster.length}P RACE OVER! Winner: ${winner ? winner.rawName || winner.name : '—'} • You placed #${myPlace || '-'} (+${g || earned} 💰)!`);
                updateHud();
            }
            if (mpRole === 'host') {
                mpSyncHostNow({ raceDone: true, finalPodium: mpFinalPodium });
            }
        }

        function mpApplyHostSnap(snap) {
            if (!snap || mpRole !== 'join') return;
            if (snap.status === 'closed') {
                mpLeaveRoom(false);
                mpShowOverlay(true);
                mpShowView('rl-view-join-setup');
                mpSetMsg('rl-join-setup-msg', 'Host closed the room.', '#f87171');
                return;
            }
            if (typeof snap.targetPlayers === 'number') mpTargetPlayers = snap.targetPlayers;
            if (Array.isArray(snap.roster)) {
                mpRoster = snap.roster.map(m => ({ id: m.id, name: m.name, slot: m.slot }));
                const me = mpRoster.find(m => m.id === mpClientId);
                if (me) {
                    mpMySlot = me.slot;
                    mpJoinPendingSlot = me.slot;
                } else if (mpMySlot > 0 && snap.status === 'waiting') {
                    // Was kicked by host!
                    mpLeaveRoom(false);
                    mpShowOverlay(true);
                    mpShowView('rl-view-join-setup');
                    mpSetMsg('rl-join-setup-msg', 'You were removed from the room by Host.', '#f87171');
                    return;
                }
                if (mpRoomStatus === 'waiting') mpRenderRosterLists();
            }

            if (snap.status === 'playing' && snap.matchId && snap.matchId !== mpMatchId) {
                if (mpRoster.some(m => m.id === mpClientId)) {
                    mpLightSeq = snap.lightSeq || 1;
                    mpLaunchRace(snap.matchId, mpRoster);
                    mpSyncGuestNow();
                } else {
                    mpSetMsg('rl-join-wait-msg', 'Race already started without your slot — try another code.', '#f87171');
                }
                return;
            }

            if (mpMode && mpRoomStatus === 'playing' && snap.matchId === mpMatchId) {
                if (typeof snap.lightSeq === 'number' && snap.lightSeq > mpLightSeq) {
                    mpLightSeq = snap.lightSeq;
                    if (snap.light === 'YELLOW') safeSfx('warning');
                    else if (snap.light === 'RED') safeSfx('laser');
                    else if (snap.light === 'GREEN') safeSfx('score');
                }
                if (snap.light) light = snap.light;
                if (typeof snap.graceMove === 'number') graceMove = snap.graceMove;
                if (typeof snap.timeLeft === 'number') timeLeft = snap.timeLeft;
                if (typeof snap.roundElapsed === 'number') roundElapsed = snap.roundElapsed;
                if (snap.racer) mpApplyRemoteRacer(snap.racer);
                if (snap.raceDone && !mpRaceDone) {
                    mpFinishRace(snap.finalPodium || null);
                }
            }
        }

        function mpHandleBcMessage(msg) {
            if (!msg || !mpRoomCode || msg.code !== mpRoomCode || msg.from === mpClientId) return;
            if (msg.type === 'join_req' && mpRole === 'host' && mpRoomStatus === 'waiting') {
                mpHostAcceptJoiner(msg.from, msg.name);
            } else if (msg.type === 'host_sync' && mpRole === 'join') {
                mpApplyHostSnap(msg.snap);
            } else if (msg.type === 'racer_sync' && mpMode && mpRoomStatus === 'playing') {
                if (msg.snap && msg.snap.racer) mpApplyRemoteRacer(msg.snap.racer);
            } else if (msg.type === 'room_full' && msg.targetId === mpClientId && mpRole === 'join') {
                mpLeaveRoom(false);
                mpShowOverlay(true);
                mpShowView('rl-view-join-setup');
                mpSetMsg('rl-join-setup-msg', 'That race room is already full!', '#f87171');
            }
        }

        function mpStartPolling() {
            mpStopPolling();
            const tick = () => {
                if (!mpRoomCode || !mpRole) return;
                const interval = (mpRoomStatus === 'playing') ? 260 : 950;
                mpPollTimer = setTimeout(async () => {
                    if (!mpRoomCode || !mpRole) return;
                    if (!mpPollBusy) {
                        mpPollBusy = true;
                        try {
                            // Joiner periodically re-broadcasts join_req on BC until accepted
                            if (mpRole === 'join' && mpRoomStatus === 'waiting' && !mpRoster.some(m => m.id === mpClientId)) {
                                if (Date.now() - mpLastJoinReqAt > 900) {
                                    mpLastJoinReqAt = Date.now();
                                    mpSendBc({ type: 'join_req', name: mpMyName });
                                }
                            }
                            const doc = await mpCloudRead(mpRoomCode);
                            if (doc && mpRoomCode) {
                                const hostSnap = mpParseJson(mpGetFieldStr(doc, 'hostJson'));
                                if (mpRole === 'join' && hostSnap) {
                                    // If not yet in roster and room is waiting with free slot, write join claim to an open slot
                                    if (mpRoomStatus === 'waiting' && hostSnap.status === 'waiting' && Array.isArray(hostSnap.roster) && !hostSnap.roster.some(m => m.id === mpClientId)) {
                                        const tgt = hostSnap.targetPlayers || 2;
                                        if (hostSnap.roster.length >= tgt) {
                                            mpSetMsg('rl-join-wait-msg', `Room is full (${hostSnap.roster.length}/${tgt}).`, '#f87171');
                                        } else {
                                            let claimSlot = mpJoinPendingSlot;
                                            const slotBusy = (s) => {
                                                if (hostSnap.roster.some(m => m.slot === s)) return true;
                                                const cur = mpParseJson(mpGetFieldStr(doc, RL_SLOT_FIELDS[s]));
                                                return Boolean(cur && cur.joinClaim && cur.joinClaim.id && cur.joinClaim.id !== mpClientId && (Date.now() - (cur.joinClaim.ts || 0)) < 15000);
                                            };
                                            if (claimSlot < 1 || claimSlot >= tgt || slotBusy(claimSlot)) {
                                                claimSlot = -1;
                                                for (let s = 1; s < tgt; s++) {
                                                    if (!slotBusy(s)) { claimSlot = s; break; }
                                                }
                                            }
                                            if (claimSlot >= 1) {
                                                mpJoinPendingSlot = claimSlot;
                                                const fName = RL_SLOT_FIELDS[claimSlot];
                                                mpCloudWriteFields(mpRoomCode, {
                                                    [fName]: JSON.stringify({ joinClaim: { id: mpClientId, name: mpMyName, code: mpRoomCode, ts: Date.now() } })
                                                });
                                            }
                                        }
                                    }
                                    mpApplyHostSnap(hostSnap);
                                }
                                // Read all guest slots (for Host joining + all players during race)
                                for (let s = 1; s < RL_SLOT_FIELDS.length; s++) {
                                    const gSnap = mpParseJson(mpGetFieldStr(doc, RL_SLOT_FIELDS[s]));
                                    if (!gSnap) continue;
                                    if (mpRole === 'host' && mpRoomStatus === 'waiting' && gSnap.joinClaim && gSnap.joinClaim.code === mpRoomCode) {
                                        mpHostAcceptJoiner(gSnap.joinClaim.id, gSnap.joinClaim.name);
                                    }
                                    if (mpMode && mpRoomStatus === 'playing' && gSnap.racer) {
                                        mpApplyRemoteRacer(gSnap.racer);
                                    }
                                }
                                if (mpRole === 'host' && mpRoomStatus === 'waiting' && mpRoster.length >= mpTargetPlayers) {
                                    mpHostStartMatch();
                                }
                            }
                        } catch (_) {}
                        mpPollBusy = false;
                    }
                    tick();
                }, interval);
            };
            tick();
        }

        function mpStopPolling() {
            if (mpPollTimer) { clearTimeout(mpPollTimer); mpPollTimer = null; }
            mpPollBusy = false;
        }

        function mpLeaveRoom(notifyClose = true) {
            const wasHost = mpRole === 'host';
            const oldCode = mpRoomCode;
            mpStopPolling();
            if (notifyClose && wasHost && oldCode) {
                const closedSnap = { code: oldCode, status: 'closed', ts: Date.now() };
                mpSendBc({ type: 'host_sync', snap: closedSnap });
                mpCloudWriteFields(oldCode, { hostJson: JSON.stringify(closedSnap) });
            }
            if (mpBc) { try { mpBc.close(); } catch (_) {} mpBc = null; }
            mpMode = false;
            mpRole = null;
            mpRoomCode = '';
            mpRoomStatus = 'idle';
            mpRoster = [];
            mpRacers = [];
            mpMatchId = '';
            mpRaceDone = false;
            mpFinalPodium = null;
            mpMySlot = 0;
            mpJoinPendingSlot = -1;
            active = false;
            paused = false;
            holding = false;
            if (raf) { cancelAnimationFrame(raf); raf = null; }
        }

        // Public RedlightMulti lobby API wired to HTML buttons (100% matching Battle... flow!)
        const RedlightMulti = {
            openHome() {
                safeAudio();
                if (mpRoomCode) mpLeaveRoom(true);
                else {
                    active = false; paused = false; holding = false;
                    if (raf) { cancelAnimationFrame(raf); raf = null; }
                }
                const defName = getAccountDefaultName();
                const inp = document.getElementById('rl-name-input');
                if (inp && (!inp.value.trim() || inp.value.trim() === 'Racer')) inp.value = defName;
                const jInp = document.getElementById('rl-join-name-input');
                if (jInp && (!jInp.value.trim() || jInp.value.trim() === 'Racer')) jInp.value = defName;
                mpSetError('');
                mpShowOverlay(true);
                mpShowView('rl-view-home');
            },
            closeAndSolo() {
                mpLeaveRoom(true);
                mpSetError('');
                mpShowOverlay(false);
                startRedlightGame();
            },
            setPlayerCount(n) {
                mpTargetPlayers = (n === 3 || n === 4) ? n : 2;
                safeSfx('tick');
                mpUpdatePlayerCountUI();
            },
            openHostSetup() {
                safeAudio();
                const inp = document.getElementById('rl-name-input');
                mpMyName = cleanName(inp ? inp.value : '', getAccountDefaultName() || 'Host');
                try { localStorage.setItem(RL_CUSTOM_NAME_KEY, mpMyName); } catch (_) {}
                mpUpdatePlayerCountUI();
                mpSetError('');
                mpShowOverlay(true);
                mpShowView('rl-view-host-setup');
                const codeInp = document.getElementById('rl-host-code-input');
                if (codeInp) codeInp.focus();
            },
            randomCode() {
                const codeInp = document.getElementById('rl-host-code-input');
                if (codeInp) codeInp.value = randomRoomCode();
                safeSfx('tick');
            },
            async confirmHostCode() {
                safeAudio();
                const codeInp = document.getElementById('rl-host-code-input');
                const code = cleanCode(codeInp ? codeInp.value : '');
                if (code.length < 2) {
                    mpSetError('⚠️ Please type a code with at least 2 letters or numbers!');
                    return false;
                }
                if (codeInp) codeInp.value = code;
                const nameInp = document.getElementById('rl-name-input');
                mpMyName = cleanName(nameInp ? nameInp.value : mpMyName, getAccountDefaultName() || 'Host');
                try { localStorage.setItem(RL_CUSTOM_NAME_KEY, mpMyName); } catch (_) {}

                mpLeaveRoom(false);
                mpSetError('');
                mpRole = 'host';
                mpRoomCode = code;
                mpRoomStatus = 'waiting';
                mpMySlot = 0;
                mpMatchId = '';
                mpRoster = [{ id: mpClientId, name: mpMyName, slot: 0 }];
                mpEnsureBc();

                // Initialize room cleanly (clearing stale p2/p3/p4 fields for reused codes)
                try { localStorage.removeItem(RL_LOCAL_PREFIX + code); } catch (_) {}
                const initSnap = mpBuildHostSnapshot({ status: 'waiting' });
                mpSendBc({ type: 'host_sync', snap: initSnap });
                // Save the room FIRST and prove it landed in the cloud before
                // showing "Room live!". This write used to be fire-and-forget
                // with zero retries: one 429/network blip left a phantom live
                // room on the Host screen that every other device correctly
                // reported as "code not found".
                mpSetError('☁️ Saving room to the cloud…');
                const hostSaved = await mpCloudWriteFields(code, {
                    hostJson: JSON.stringify(initSnap),
                    p2Json: '',
                    p3Json: '',
                    p4Json: ''
                }, { maxAttempts: 4 });
                const confirmed = hostSaved ? await mpConfirmHostRoomInCloud(code) : false;
                if (!confirmed) {
                    mpRole = null;
                    mpRoomCode = '';
                    mpRoomStatus = 'idle';
                    mpRoster = [];
                    mpShowOverlay(true);
                    mpShowView('rl-view-host-setup');
                    mpSetError('⚠️ Could not save this room to the cloud — check your internet (Firestore may be busy or out of quota, wait a few seconds), then press "Set Code" again. Do NOT share the code yet: players can only find a room that is really saved!');
                    safeSfx('bonk');
                    return false;
                }
                mpSetError('');
                setElText('rl-active-code-display', code);
                mpShowOverlay(true);
                mpShowView('rl-view-host-wait');
                mpRenderRosterLists();
                mpStartPolling();
                safeSfx('score');
                return true;
            },
            kickSlot(slot) {
                if (mpRole !== 'host' || mpRoomStatus !== 'waiting' || slot < 1) return;
                mpRoster = mpRoster.filter(m => m.slot !== slot);
                mpRenderRosterLists();
                const fName = RL_SLOT_FIELDS[slot];
                if (fName) mpCloudWriteFields(mpRoomCode, { [fName]: '' });
                mpSyncHostNow();
                safeSfx('bonk');
            },
            hostStartNow() {
                if (mpRole === 'host' && mpRoomStatus === 'waiting' && mpRoster.length >= 2) {
                    mpHostStartMatch();
                }
            },
            openJoinSetup() {
                safeAudio();
                if (mpRoomCode) mpLeaveRoom(false);
                const mainName = document.getElementById('rl-name-input');
                const jName = document.getElementById('rl-join-name-input');
                const resolved = cleanName(mainName ? mainName.value : '', getAccountDefaultName());
                if (jName) jName.value = resolved === 'Racer' ? '' : resolved;
                mpSetError('');
                mpShowOverlay(true);
                mpShowView('rl-view-join-setup');
                const jCode = document.getElementById('rl-join-code-input');
                if (jName && !jName.value.trim()) jName.focus();
                else if (jCode) jCode.focus();
            },
            async submitJoinCode() {
                safeAudio();
                const jName = document.getElementById('rl-join-name-input');
                const rawName = String(jName ? jName.value : '').trim().replace(/\s+/g, ' ').slice(0, 20) || getAccountDefaultName();
                if (!rawName) {
                    mpSetError('⚠️ Please type your player name first!');
                    if (jName) jName.focus();
                    return;
                }
                const jCode = document.getElementById('rl-join-code-input');
                const code = cleanCode(jCode ? jCode.value : '');
                if (code.length < 2) {
                    mpSetError('⚠️ Please type the Host\'s room code first!');
                    if (jCode) jCode.focus();
                    return;
                }
                if (jCode) jCode.value = code;
                mpMyName = rawName;
                const mainName = document.getElementById('rl-name-input');
                if (mainName) mainName.value = rawName;
                try { localStorage.setItem(RL_CUSTOM_NAME_KEY, mpMyName); } catch (_) {}

                mpSetError('');
                // Look the room up patiently: the Host may still be saving it
                // right now, and a 429/network blip must not be misreported
                // as "no such code" when the Host did everything right.
                let doc = null;
                let hostSnap = null;
                let cloudStatus = 'offline';
                const joinRetryDelays = [0, 700, 1400, 2400];
                for (let attempt = 0; attempt < joinRetryDelays.length; attempt++) {
                    if (attempt > 0) {
                        mpSetError(`🔎 Looking for room "${code}"… make sure the Host pressed "Set Code" first!`);
                        await new Promise(res => setTimeout(res, joinRetryDelays[attempt]));
                    }
                    const readRes = await mpCloudReadWithStatus(code);
                    doc = readRes.doc;
                    cloudStatus = readRes.cloudStatus;
                    hostSnap = doc ? mpParseJson(mpGetFieldStr(doc, 'hostJson')) : null;
                    if (hostSnap && hostSnap.code === code) break;
                }
                if (!hostSnap || hostSnap.code !== code) {
                    mpSetError(cloudStatus === 'transient'
                        ? '❌ Could not reach the room server — Firestore may be busy right now. Check your internet, keep the Host\'s room open, wait a few seconds, then tap Join again!'
                        : `❌ Room "${code}" not found! Ask the Host to press "Set Code" first.`);
                    safeSfx('bonk');
                    return;
                }
                mpSetError('');
                if (hostSnap.status === 'closed') {
                    mpSetError(`❌ Room "${code}" was closed by the Host!`);
                    safeSfx('bonk');
                    return;
                }
                if (hostSnap.status === 'playing' || hostSnap.status === 'finished') {
                    mpSetError(`❌ Room "${code}" already started! Ask Host for a new room.`);
                    safeSfx('bonk');
                    return;
                }

                const tgt = hostSnap.targetPlayers || 2;
                const curRoster = Array.isArray(hostSnap.roster) ? hostSnap.roster : [];
                if (curRoster.length >= tgt && !curRoster.some(m => m.id === mpClientId)) {
                    mpSetError(`❌ Room "${code}" is already full (${tgt}/${tgt} players)!`);
                    safeSfx('bonk');
                    return;
                }

                let freeSlot = -1;
                for (let s = 1; s < tgt; s++) {
                    if (curRoster.some(m => m.slot === s && m.id !== mpClientId)) continue;
                    const cur = mpParseJson(mpGetFieldStr(doc, RL_SLOT_FIELDS[s]));
                    if (cur && cur.joinClaim && cur.joinClaim.id && cur.joinClaim.id !== mpClientId && (Date.now() - (cur.joinClaim.ts || 0)) < 15000) continue;
                    freeSlot = s; break;
                }
                if (freeSlot < 1) {
                    mpSetError(`❌ Room "${code}" is already full (${tgt}/${tgt} players)!`);
                    safeSfx('bonk');
                    return;
                }

                mpLeaveRoom(false);
                mpRole = 'join';
                mpRoomCode = code;
                mpRoomStatus = 'waiting';
                mpTargetPlayers = tgt;
                mpMySlot = freeSlot;
                mpJoinPendingSlot = freeSlot;
                mpRoster = curRoster.filter(m => m.slot !== freeSlot).concat([{ id: mpClientId, name: mpMyName, slot: freeSlot }]).sort((a, b) => a.slot - b.slot);

                mpShowOverlay(true);
                mpShowView('rl-view-join-wait');
                mpRenderRosterLists();
                mpEnsureBc();
                mpLastJoinReqAt = Date.now();
                mpSendBc({ type: 'join_req', name: mpMyName });
                const claimSaved = await mpCloudWriteFields(code, {
                    [RL_SLOT_FIELDS[freeSlot]]: JSON.stringify({ joinClaim: { id: mpClientId, name: mpMyName, code, ts: Date.now() }, ts: Date.now() })
                }, { maxAttempts: 4 });
                if (claimSaved === false && typeof fetch === 'function') {
                    mpRole = null;
                    mpRoomCode = '';
                    mpRoomStatus = 'idle';
                    mpRoster = [];
                    mpShowOverlay(true);
                    mpShowView('rl-view-join-setup');
                    mpSetError('❌ Could not reach the room server — your join was not saved. Wait a few seconds and tap Join again!');
                    safeSfx('bonk');
                    return;
                }
                safeSfx('score');
                mpStartPolling();
            },
            leaveRoom() {
                mpLeaveRoom(true);
                mpSetError('');
                mpShowOverlay(true);
                mpShowView('rl-view-home');
            },
            rematch() {
                if (mpMode && mpRole === 'host' && mpRaceDone) {
                    mpHostStartMatch();
                }
            }
        };
        global.RedlightMulti = RedlightMulti;

        // Wire Enter key, auto-uppercase codes, click-to-copy badge & account name sync identically to Battle...
        const autoUpperRlCode = (e) => {
            if (!e || !e.target) return;
            const cleaned = mpCleanCode(e.target.value);
            if (e.target.value !== cleaned) e.target.value = cleaned;
        };
        const rlHostCodeInp = document.getElementById('rl-host-code-input');
        if (rlHostCodeInp) {
            rlHostCodeInp.addEventListener('input', autoUpperRlCode);
            rlHostCodeInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') RedlightMulti.confirmHostCode(); });
        }
        const rlJoinCodeInp = document.getElementById('rl-join-code-input');
        if (rlJoinCodeInp) {
            rlJoinCodeInp.addEventListener('input', autoUpperRlCode);
            rlJoinCodeInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') RedlightMulti.submitJoinCode(); });
        }
        const rlActiveCodeEl = document.getElementById('rl-active-code-display');
        if (rlActiveCodeEl) {
            rlActiveCodeEl.style.cursor = 'pointer';
            rlActiveCodeEl.title = 'Click to copy room code';
            rlActiveCodeEl.addEventListener('click', () => {
                if (!mpRoomCode) return;
                try {
                    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(mpRoomCode).catch(() => {});
                    }
                } catch (_) {}
                if (typeof global.showToast === 'function') global.showToast(`Copied room code "${mpRoomCode}"!`, '📋');
            });
        }
        if (typeof global.addEventListener === 'function') {
            global.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && mpLobbyOpen && !mpRole) {
                    const homeView = document.getElementById('rl-view-home');
                    if (homeView && !homeView.hidden) mpShowOverlay(false);
                }
            });
        }
        const rlNameInp = document.getElementById('rl-name-input');
        const rlJoinNameInp = document.getElementById('rl-join-name-input');
        const syncRlNames = (e) => {
            const v = e.target.value;
            if (rlNameInp && e.target !== rlNameInp) rlNameInp.value = v;
            if (rlJoinNameInp && e.target !== rlJoinNameInp) rlJoinNameInp.value = v;
        };
        if (rlNameInp) rlNameInp.addEventListener('input', syncRlNames);
        if (rlJoinNameInp) rlJoinNameInp.addEventListener('input', syncRlNames);
        if (global.CubeAccounts && typeof global.CubeAccounts.onChange === 'function') {
            global.CubeAccounts.onChange(() => {
                const n = getAccountDefaultName();
                if (n) {
                    if (rlNameInp) rlNameInp.value = n;
                    if (rlJoinNameInp) rlJoinNameInp.value = n;
                }
            });
        }

        function computeTop3Podium(includePlayerNow = false) {
            if (mpMode) return mpComputeLivePodium();
            const list = finishOrder.map(e => Object.assign({}, e));
            if (includePlayerNow && !list.some(e => e.isPlayer)) {
                list.push({ name: 'YOU #456', isPlayer: true, time: roundElapsed, col: '#facc15', finished: true });
            }
            const remaining = [];
            if (!list.some(e => e.isPlayer) && lives > 0) {
                remaining.push({ name: 'YOU #456', isPlayer: true, x: playerX, col: '#facc15', finished: false });
            }
            for (const r of rivals) {
                if (r.alive && !list.some(e => !e.isPlayer && e.num === r.num)) {
                    remaining.push({ name: `#${r.num}`, num: r.num, isPlayer: false, x: r.x, col: r.col, finished: false });
                }
            }
            remaining.sort((a, b) => b.x - a.x);
            while (list.length < 3 && remaining.length > 0) {
                const nxt = remaining.shift();
                const m = Math.max(0, Math.min(100, Math.round(((nxt.x - START_X) / COURSE_LEN) * 100)));
                list.push({ name: nxt.name, num: nxt.num, isPlayer: nxt.isPlayer, meters: `${m}m`, col: nxt.col, finished: false });
            }
            const top3 = list.slice(0, 3);
            const pIdx = list.findIndex(e => e.isPlayer);
            return { top3, playerPlace: pIdx >= 0 ? pIdx + 1 : null };
        }

        function formatPodiumLine(pod) {
            const medals = ['🥇 1st', '🥈 2nd', '🥉 3rd'];
            return pod.top3.map((e, i) => {
                const stat = e.finished && e.time !== undefined && e.time !== null ? `${e.time.toFixed(1)}s` : (e.meters || '');
                return `${medals[i]}: ${e.name}${stat ? ` (${stat})` : ''}`;
            }).join('  •  ');
        }

        function updateHud() {
            setElText('redlight-score', score);
            setElText('redlight-round', mpMode ? `${mpRoster.length}P` : round);
            const curLives = mpMode ? (mpGetMyRacer() ? mpGetMyRacer().lives : lives) : lives;
            setElText('redlight-lives', curLives > 0 ? '❤️'.repeat(curLives) : '💀');
            setElText('redlight-best', best);
        }

        function setupRound() {
            playerX = START_X; playerSpeed = 0; holding = false; camX = 0;
            timeLeft = Math.max(42, 64 - (round - 1) * 4);
            light = 'GREEN'; lightTimer = 2.7; zapFlash = 0; graceMove = 0;
            zapBeams = [];
            rivals = [];
            // Cap eliminations to 2 or 3 out of 10 NPCs per round so mostly survivors make it!
            roundZapBudget = 2 + Math.floor(Math.random() * 2);
            roundZappedCount = 0;
            roundElapsed = 0;
            finishOrder = [];
            const lanes = [116, 142, 168, 194, 220, 294, 320, 346, 372, 398];
            const nums = ['067', '218', '199', '001', '101', '240', '388', '120', '222', '333'];
            const cols = ['#10b981', '#14b8a6', '#22c55e', '#38bdf8', '#facc15', '#f472b6', '#a855f7', '#fb923c', '#34d399', '#60a5fa'];
            for (let i = 0; i < lanes.length; i++) {
                rivals.push({
                    x: START_X - 8 + (i % 3) * 10,
                    y: lanes[i],
                    vx: 0,
                    maxSpd: 108 + Math.random() * 68,
                    moving: false,
                    alive: true,
                    finished: false,
                    slipTimer: 0,
                    wantStopAtYellow: 0.08 + Math.random() * 0.22,
                    yellowElapsed: 0,
                    num: nums[i],
                    col: cols[i],
                    phase: Math.random() * Math.PI * 2
                });
            }
            coins = [];
            const coinCount = 18;
            for (let i = 0; i < coinCount; i++) {
                coins.push({
                    x: START_X + 130 + i * Math.floor((COURSE_LEN - 200) / coinCount),
                    y: PLAYER_Y,
                    got: false
                });
            }
        }

        function startRedlightGame() {
            safeAudio();
            if (mpRoomCode || mpMode) mpLeaveRoom(true);
            mpShowOverlay(false);
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('redlight');
            active = true; paused = false;
            score = 0; round = 1; lives = 3;
            zappedWhileStoppedCount = 0;
            lastPodium = null;
            podiumBannerTimer = 0;
            popups = [];
            setupRound();
            const pBtn = document.getElementById('btn-redlight-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            setElText('redlight-status', '🟢 Solo 100m Squid Arena! HOLD to sprint toward the Giant Doll • 🔴 FREEZE on RED LIGHT!');
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseRedlight() {
            if (!active) return;
            if (mpMode) {
                setElText('redlight-status', '👥 Real People Race stays live so all players stay in sync!');
                return;
            }
            paused = !paused;
            const pBtn = document.getElementById('btn-redlight-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ PAUSED', 'Press P or Resume to continue the 100m race!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function finishRedlight(msg) {
            active = false;
            if (raf) cancelAnimationFrame(raf);
            best = saveBestScore(BEST_KEY, score, 'redlight-best');
            const b = Math.floor(score / 45);
            if (b > 0) safeCoins(b, 'Red Light Green Light!', 'redlight', false);
            safeSfx('crash');
            const pod = computeTop3Podium(false);
            lastPodium = pod;
            const podLine = formatPodiumLine(pod);
            setElText('redlight-status', `🏆 Round ${round} Podium — ${podLine}`);
            updateHud();
            draw('🔴 ELIMINATED!', `${msg} • Score: ${score} | ${podLine}`, '#f87171');
        }

        function updateMp(dt) {
            animT += dt;
            if (zapFlash > 0) zapFlash = Math.max(0, zapFlash - dt);
            for (let i = zapBeams.length - 1; i >= 0; i--) {
                zapBeams[i].life -= dt;
                if (zapBeams[i].life <= 0) zapBeams.splice(i, 1);
            }
            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 0.7 * dt * 60; popups[i].life -= dt * 60;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            for (const r of mpRacers) {
                if (r.zapFlash > 0) r.zapFlash = Math.max(0, r.zapFlash - dt);
                if (!r.isMe) {
                    r.x += (r.targetX - r.x) * Math.min(1, dt * 15);
                }
            }

            if (mpRaceDone) return;

            let immediateSync = false;

            // Host drives the shared Giant Doll traffic light & race timer!
            if (mpRole === 'host') {
                roundElapsed += dt;
                timeLeft -= dt;
                lightTimer -= dt;
                if (lightTimer <= 0) {
                    if (light === 'GREEN') {
                        light = 'YELLOW';
                        lightTimer = 0.65;
                        mpLightSeq++;
                        safeSfx('warning');
                        immediateSync = true;
                    } else if (light === 'YELLOW') {
                        light = 'RED';
                        lightTimer = 1.85 + Math.random() * 0.9;
                        graceMove = 0.24;
                        mpLightSeq++;
                        safeSfx('laser');
                        immediateSync = true;
                    } else {
                        light = 'GREEN';
                        lightTimer = 2.0 + Math.random() * 1.45;
                        mpLightSeq++;
                        safeSfx('score');
                        immediateSync = true;
                    }
                }
                if (light === 'RED' && graceMove > 0) graceMove = Math.max(0, graceMove - dt);
            } else {
                // Joiner smoothly advances local timers between host packets
                roundElapsed += dt;
                timeLeft = Math.max(0, timeLeft - dt);
                if (light === 'RED' && graceMove > 0) graceMove = Math.max(0, graceMove - dt);
            }

            // Local player movement & fair client-side RED LIGHT check!
            const me = mpGetMyRacer();
            if (me && me.alive && !me.finished) {
                if (holding) {
                    const topSpd = 158;
                    me.vx = Math.min(topSpd, me.vx + 640 * dt);
                    me.x += me.vx * dt;
                    me.moving = me.vx > 14;
                    if (light === 'RED' && graceMove <= 0 && me.zapFlash <= 0) {
                        me.lives--;
                        lives = me.lives;
                        me.zapFlash = 0.65;
                        zapFlash = 0.65;
                        me.zapSeq++;
                        me.x = Math.max(START_X, me.x - 80);
                        me.vx = 0;
                        me.moving = false;
                        holding = false;
                        zapBeams.push({ tx: me.x, ty: me.y, life: 0.48 });
                        safeSfx('explosion');
                        popups.push({ x: me.x, y: me.y - 30, text: '⚡ CAUGHT MOVING! -1 ❤️', color: '#f87171', life: 52 });
                        if (me.lives <= 0) {
                            me.alive = false;
                            popups.push({ x: me.x, y: me.y - 48, text: '💀 ELIMINATED! SPECTATING...', color: '#fca5a5', life: 66 });
                        }
                        immediateSync = true;
                        updateHud();
                    }
                } else {
                    me.vx = Math.max(0, me.vx - 1250 * dt);
                    me.moving = me.vx > 14;
                }
                me.targetX = me.x;
                playerX = me.x;
                playerSpeed = me.vx;
                lives = me.lives;

                // Collect track coins along my lane
                for (const c of coins) {
                    if (!c.got && Math.abs(me.x - c.x) < 24) {
                        c.got = true;
                        score += 15;
                        const g = safeCoins(1, 'Track Coin!', 'redlight', true);
                        popups.push({ x: c.x, y: me.y - 24, text: `+${g || 1} 💰`, color: '#fde047', life: 34 });
                    }
                }

                // Crossed Finish Line!
                if (me.x >= FINISH_X) {
                    me.x = FINISH_X + 12;
                    me.targetX = me.x;
                    me.vx = 0;
                    me.moving = false;
                    me.finished = true;
                    me.finishTime = Number(Math.max(0.1, roundElapsed).toFixed(2));
                    holding = false;
                    safeSfx('fanfare');
                    popups.push({ x: FINISH_X - 36, y: me.y - 36, text: `🏁 FINISHED (${me.finishTime.toFixed(1)}s)!`, color: '#4ade80', life: 70 });
                    immediateSync = true;
                }
            } else if (me) {
                me.vx = 0;
                me.moving = false;
                playerX = me.x;
            }

            // Camera tracks me (or lead alive racer if I'm eliminated)
            let focusX = me ? me.x : START_X;
            if (me && !me.alive) {
                const leadAlive = mpRacers.filter(r => r.alive).sort((a, b) => b.x - a.x)[0];
                if (leadAlive) focusX = leadAlive.x;
            }
            const targetCam = Math.max(0, Math.min(DOLL_WORLD_X - W + 76, focusX - 185));
            camX += (targetCam - camX) * Math.min(1, dt * 8.5);

            // Host checks if race is complete (everyone finished/eliminated OR timer hit 0)
            if (mpRole === 'host') {
                const allDone = mpRacers.length > 0 && mpRacers.every(r => r.finished || !r.alive);
                if (allDone || timeLeft <= 0) {
                    timeLeft = Math.max(0, timeLeft);
                    mpFinishRace(mpComputeLivePodium().all);
                    return;
                }
            }

            // Broadcast + Firestore cadence
            const now = Date.now();
            if (immediateSync) {
                mpLastBcSyncAt = now;
                mpLastFsSyncAt = now;
                if (mpRole === 'host') mpSyncHostNow();
                else mpSyncGuestNow();
            } else {
                if (now - mpLastBcSyncAt >= 65) {
                    mpLastBcSyncAt = now;
                    if (mpRole === 'host') mpSendBc({ type: 'host_sync', snap: mpBuildHostSnapshot() });
                    else mpSendBc({ type: 'racer_sync', snap: mpBuildGuestSnapshot() });
                }
                if (now - mpLastFsSyncAt >= 260) {
                    mpLastFsSyncAt = now;
                    if (mpRole === 'host') mpCloudWriteFields(mpRoomCode, { hostJson: JSON.stringify(mpBuildHostSnapshot()) });
                    else if (mpMySlot >= 1 && mpMySlot <= 3) {
                        mpCloudWriteFields(mpRoomCode, { [RL_SLOT_FIELDS[mpMySlot]]: JSON.stringify(mpBuildGuestSnapshot()) });
                    }
                }
            }
            updateHud();
        }

        function update(dt) {
            if (mpMode) { updateMp(dt); return; }
            animT += dt;
            roundElapsed += dt;
            if (podiumBannerTimer > 0) podiumBannerTimer = Math.max(0, podiumBannerTimer - dt);
            timeLeft -= dt;
            if (zapFlash > 0) zapFlash = Math.max(0, zapFlash - dt);
            for (let i = zapBeams.length - 1; i >= 0; i--) {
                zapBeams[i].life -= dt;
                if (zapBeams[i].life <= 0) zapBeams.splice(i, 1);
            }

            if (timeLeft <= 0) {
                finishRedlight('Ran out of time before reaching the Giant Doll!');
                return;
            }

            lightTimer -= dt;
            if (lightTimer <= 0) {
                const fast = Math.min(0.55, (round - 1) * 0.07);
                if (light === 'GREEN') {
                    light = 'YELLOW';
                    lightTimer = Math.max(0.46, 0.72 - fast * 0.18);
                    for (const r of rivals) {
                        r.yellowElapsed = 0;
                        r.slipTimer = 0;
                    }
                    safeSfx('warning');
                } else if (light === 'YELLOW') {
                    light = 'RED';
                    lightTimer = Math.max(1.4, 2.25 - fast * 0.35) + Math.random() * 0.85;
                    graceMove = 0.22;
                    // Cap total NPC eliminations to 2 or 3 per round (7-8 survivors out of 10!),
                    // and a stopped character is NEVER zapped!
                    const activeRunners = rivals.filter(r => r.alive && !r.finished);
                    const remainingZaps = roundZapBudget - roundZappedCount;
                    if (remainingZaps > 0 && activeRunners.length > (10 - roundZapBudget) && Math.random() < 0.44) {
                        const unlucky = activeRunners[Math.floor(Math.random() * activeRunners.length)];
                        unlucky.slipTimer = 0.45 + Math.random() * 0.22;
                    }
                    safeSfx('laser');
                } else {
                    light = 'GREEN';
                    lightTimer = Math.max(1.55, 2.85 - fast * 0.45) + Math.random() * 1.45;
                    for (const r of rivals) r.slipTimer = 0;
                    safeSfx('score');
                }
            }

            if (light === 'RED' && graceMove > 0) graceMove = Math.max(0, graceMove - dt);

            // Player sprint across the long 2200px courtyard
            if (holding) {
                const topSpd = 152 + Math.min(36, (round - 1) * 7);
                playerSpeed = Math.min(topSpd, playerSpeed + 620 * dt);
                playerX += playerSpeed * dt;
                if (light === 'RED' && graceMove <= 0 && zapFlash <= 0) {
                    lives--;
                    zapFlash = 0.65;
                    playerX = Math.max(START_X, playerX - 80);
                    playerSpeed = 0;
                    holding = false;
                    safeSfx('explosion');
                    popups.push({ x: playerX, y: PLAYER_Y - 34, text: '⚡ CAUGHT MOVING! -1 ❤️', color: '#f87171', life: 50 });
                    updateHud();
                    if (lives <= 0) {
                        finishRedlight('Moved during RED LIGHT!');
                        return;
                    }
                }
            } else {
                playerSpeed = Math.max(0, playerSpeed - 1200 * dt);
            }

            // Smooth camera follow so player walks far across the arena toward the Giant Doll
            const targetCam = Math.max(0, Math.min(DOLL_WORLD_X - W + 76, playerX - 185));
            camX += (targetCam - camX) * Math.min(1, dt * 8.5);

            // Collect track coins
            for (const c of coins) {
                if (!c.got && Math.abs(playerX - c.x) < 24) {
                    c.got = true;
                    score += 15;
                    const g = safeCoins(1, 'Track Coin!', 'redlight', true);
                    popups.push({ x: c.x, y: PLAYER_Y - 26, text: `+${g || 1} 💰`, color: '#fde047', life: 34 });
                }
            }

            // Update fake NPC runners: realistic braking & NEVER zap stopped NPCs!
            for (const r of rivals) {
                if (!r.alive || r.finished) continue;
                if (light === 'GREEN') {
                    r.vx = Math.min(r.maxSpd, r.vx + 420 * dt);
                    r.x += r.vx * dt;
                    r.moving = r.vx > 14;
                } else if (light === 'YELLOW') {
                    r.yellowElapsed += dt;
                    if (r.yellowElapsed < r.wantStopAtYellow) {
                        r.vx = Math.min(r.maxSpd, r.vx + 220 * dt);
                        r.x += r.vx * dt;
                    } else {
                        r.vx = Math.max(0, r.vx - 950 * dt);
                        r.x += r.vx * dt;
                    }
                    r.moving = r.vx > 14;
                } else {
                    // RED LIGHT
                    if (r.slipTimer > 0) {
                        // Only this rare slipping NPC keeps stumbling forward visibly!
                        r.slipTimer = Math.max(0, r.slipTimer - dt);
                        r.vx = Math.max(48, r.maxSpd * 0.65);
                        r.x += r.vx * dt;
                        r.moving = true;
                    } else {
                        // Normal NPC brakes immediately to a full statue freeze!
                        r.vx = Math.max(0, r.vx - 1650 * dt);
                        if (r.vx < 10) r.vx = 0;
                        r.x += r.vx * dt;
                        r.moving = r.vx > 14;
                    }

                    // STRICT RULE: Only zap an NPC if they are ACTUALLY MOVING after grace period!
                    if (graceMove <= 0 && r.moving && r.vx > 18 && roundZappedCount < roundZapBudget) {
                        if (!r.moving || r.vx <= 18) zappedWhileStoppedCount++;
                        r.alive = false;
                        roundZappedCount++;
                        r.vx = 0;
                        r.moving = false;
                        zapBeams.push({ tx: r.x, ty: r.y, life: 0.45 });
                        popups.push({ x: r.x, y: r.y - 18, text: `⚡ #${r.num} MOVED!`, color: '#fca5a5', life: 42 });
                    }
                }
                if (r.x >= FINISH_X) {
                    r.x = FINISH_X + 12;
                    r.vx = 0;
                    r.moving = false;
                    if (!r.finished) {
                        r.finished = true;
                        finishOrder.push({ name: `#${r.num}`, num: r.num, isPlayer: false, time: roundElapsed, col: r.col, finished: true });
                        const place = finishOrder.length;
                        if (place <= 3) {
                            const mIcons = ['🥇 1ST', '🥈 2ND', '🥉 3RD'];
                            popups.push({ x: FINISH_X - 30, y: r.y - 18, text: `${mIcons[place - 1]}: #${r.num}!`, color: '#fde047', life: 56 });
                        }
                    }
                }
            }

            // Crossed Finish Line & Reached the Giant Doll!
            if (playerX >= FINISH_X) {
                finishOrder.push({ name: 'YOU #456', isPlayer: true, time: roundElapsed, col: '#facc15', finished: true });
                const pod = computeTop3Podium(true);
                lastPodium = pod;
                lastClearedRound = round;
                podiumBannerTimer = 5.5;
                // Exact Podium Coin Rewards: 1st = 100 coins, 2nd = 50 coins, 3rd = 25 coins, 4th+ = 10 coins!
                const exactCoins = pod.playerPlace === 1 ? 100 : (pod.playerPlace === 2 ? 50 : (pod.playerPlace === 3 ? 25 : 10));
                lastAwardedCoins = exactCoins;
                const placeTag = pod.playerPlace === 1 ? '🥇 1ST PLACE!' : (pod.playerPlace === 2 ? '🥈 2ND PLACE!' : (pod.playerPlace === 3 ? '🥉 3RD PLACE!' : `#${pod.playerPlace} FINISH!`));
                const timeBonus = Math.floor(timeLeft * 6);
                score += 180 + timeBonus + exactCoins * 2;
                const g = safeCoins(exactCoins, `Red Light 100m ${placeTag}`, 'redlight', false);
                safeSfx('fanfare');
                safeConfetti(pod.playerPlace === 1 ? 42 : 28);
                setElText('redlight-status', `🏆 Round ${round} Podium — ${formatPodiumLine(pod)} • You earned +${g || exactCoins} 💰!`);
                popups.push({ x: FINISH_X - 40, y: PLAYER_Y - 40, text: `${placeTag} +${g || exactCoins}💰`, color: '#4ade80', life: 72 });
                round++;
                setupRound();
            }

            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 0.7 * dt * 60; popups[i].life -= dt * 60;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'redlight-best');
            updateHud();
        }

        function drawDoll(cx, cy, size, isRed, isYellow) {
            // Iconic Squid Game Giant Doll Cube Watcher ("the dude")
            ctx.save();
            // Doll dress / torso
            ctx.fillStyle = '#f97316';
            ctx.strokeStyle = '#7c2d12';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.roundRect(cx - size * 0.42, cy + size * 0.16, size * 0.84, size * 0.56, 8);
            ctx.fill(); ctx.stroke();
            // Yellow collar shirt
            ctx.fillStyle = '#facc15';
            ctx.fillRect(cx - size * 0.34, cy + size * 0.14, size * 0.68, size * 0.18);
            // Head (turns away on GREEN, turns sideways on YELLOW, stares with RED laser eyes on RED!)
            drawMiniCubie(ctx, cx, cy - size * 0.14, size * 0.76, {
                body: isRed ? '#7f1d1d' : (isYellow ? '#78350f' : '#1e293b'),
                stickers: isRed ? ['#ef4444', '#fca5a5', '#ef4444', '#fde047'] : ['#fde68a', '#f59e0b', '#fde68a', '#f59e0b'],
                face: isRed || isYellow,
                lookX: isRed ? -2.8 : -1.2
            });
            if (isRed) {
                // Glowing red scanner eyes
                ctx.fillStyle = '#ff0040';
                ctx.beginPath();
                ctx.arc(cx - size * 0.15, cy - size * 0.2, 4.5, 0, Math.PI * 2);
                ctx.arc(cx + size * 0.11, cy - size * 0.2, 4.5, 0, Math.PI * 2);
                ctx.fill();
            } else if (!isYellow) {
                // Back of head hair bun while facing away!
                ctx.fillStyle = '#0f172a';
                ctx.beginPath();
                ctx.arc(cx, cy - size * 0.14, size * 0.25, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        function drawMpPodiumOverlay() {
            if (!mpFinalPodium || !mpFinalPodium.length) return;
            ctx.save();
            ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
            ctx.fillRect(0, 82, W, H - 82);

            const bx = 46, by = 104, bw = W - 92, bh = 316;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 18); ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#fde047';
            ctx.font = '900 22px DynaPuff, Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`🏆 ${mpRoster.length}-PLAYER RACE PODIUM (ROOM ${mpRoomCode})`, W * 0.5, by + 34);

            const myPlace = mpFinalPodium.findIndex(e => e.id === mpClientId) + 1;
            ctx.fillStyle = '#bae6fd';
            ctx.font = '800 13px Outfit, sans-serif';
            ctx.fillText(`You finished #${myPlace || '-'} and earned +${mpLastAwardedCoins} 💰!`, W * 0.5, by + 56);

            const medals = ['🥇 1ST', '🥈 2ND', '🥉 3RD', '4TH'];
            const coinTags = ['+100💰', '+50💰', '+25💰', '+10💰'];
            const n = mpFinalPodium.length;
            const gap = 10;
            const cardW = Math.floor((bw - 28 - gap * (n - 1)) / n);
            const cardY = by + 74;
            const cardH = 166;

            mpFinalPodium.forEach((entry, i) => {
                const cx = bx + 14 + i * (cardW + gap);
                const isMe = entry.id === mpClientId;
                ctx.fillStyle = isMe ? 'rgba(56, 189, 248, 0.20)' : 'rgba(30, 41, 59, 0.85)';
                ctx.strokeStyle = isMe ? '#facc15' : (entry.col || '#475569');
                ctx.lineWidth = isMe ? 2.6 : 1.8;
                ctx.beginPath(); ctx.roundRect(cx, cardY, cardW, cardH, 12); ctx.fill(); ctx.stroke();

                ctx.fillStyle = i === 0 ? '#fde047' : (i === 1 ? '#e2e8f0' : (i === 2 ? '#fdba74' : '#94a3b8'));
                ctx.font = '900 15px DynaPuff, Outfit, sans-serif';
                ctx.fillText(medals[i] || `#${i + 1}`, cx + cardW / 2, cardY + 26);

                // Mini player cubie icon
                drawMiniCubie(ctx, cx + cardW / 2, cardY + 62, 30, {
                    body: '#0f172a',
                    stickers: [entry.col || '#38bdf8', '#ffffff', entry.col || '#38bdf8', '#facc15'],
                    face: true
                });

                ctx.fillStyle = '#ffffff';
                ctx.font = '900 13px DynaPuff, Outfit, sans-serif';
                const disp = (entry.rawName || entry.name || 'Racer').slice(0, 12);
                ctx.fillText(disp, cx + cardW / 2, cardY + 104);

                ctx.fillStyle = entry.finished ? '#4ade80' : (entry.alive ? '#fde047' : '#f87171');
                ctx.font = '800 12px Outfit, sans-serif';
                const stat = entry.finished && entry.time != null
                    ? `🏁 ${Number(entry.time).toFixed(1)}s`
                    : (entry.alive ? `📏 ${entry.meters}` : `💀 ${entry.meters}`);
                ctx.fillText(stat, cx + cardW / 2, cardY + 126);

                ctx.fillStyle = '#fde047';
                ctx.font = '800 12px Outfit, sans-serif';
                ctx.fillText(coinTags[i] || '+10💰', cx + cardW / 2, cardY + 148);
            });

            // Interactive Rematch & Lobby buttons
            const b1 = MP_BTN_REMATCH;
            ctx.fillStyle = mpRole === 'host' ? '#16a34a' : '#334155';
            ctx.strokeStyle = mpRole === 'host' ? '#86efac' : '#64748b';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(b1.x, b1.y, b1.w, b1.h, 12); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 13px DynaPuff, Outfit, sans-serif';
            ctx.fillText(mpRole === 'host' ? '🔄 REMATCH' : '⏳ WAIT FOR HOST', b1.x + b1.w / 2, b1.y + 25);

            const b2 = MP_BTN_LOBBY;
            ctx.fillStyle = '#0284c7';
            ctx.strokeStyle = '#7dd3fc';
            ctx.beginPath(); ctx.roundRect(b2.x, b2.y, b2.w, b2.h, 12); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.fillText('🏠 LOBBY', b2.x + b2.w / 2, b2.y + 25);
            ctx.restore();
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#fde047') {
            const C3 = global.Cube3D;
            const use3D = Boolean(C3 && C3.isEnabled('redlight'));
            const meMp = mpMode ? mpGetMyRacer() : null;
            const focusLaneY = mpMode ? (meMp ? meMp.y : PLAYER_Y) : PLAYER_Y;
            let focusWorldX = mpMode ? (meMp ? meMp.x : START_X) : playerX;
            if (mpMode && meMp && !meMp.alive) {
                const lead = mpRacers.filter(r => r.alive).sort((a, b) => b.x - a.x)[0];
                if (lead) focusWorldX = lead.x;
            }

            if (use3D) {
                // =============================================================
                // 🧊 3D MODE: OVER-THE-SHOULDER 3D SQUID GAME COURTYARD ARENA! (WebGL2 GPU Batched!)
                // =============================================================
                const horY = 178;
                const cam = C3.makeForwardCam(W, H, { focal: 420, horizonY: horY, camH: 118, camX: 0, centerX: W * 0.5 });
                const laneTo3DX = (worldY) => (worldY - focusLaneY) * 1.95;
                const worldTo3DZ = (worldX) => (worldX - focusWorldX) * 0.92 + 170;
                const GPU = global.CubeGPU;
                if (GPU) GPU.beginScene(ctx, W, H);

                // Sunny painted sky backdrop
                C3.drawGradientRect(ctx, 0, 82, W, horY - 82, '#38bdf8', '#bae6fd');

                // Painted distant courtyard wall & clouds
                const wallZ = Math.max(210, worldTo3DZ(DOLL_WORLD_X + 120));
                const wL = cam.project(-420, 0, wallZ), wR = cam.project(420, 0, wallZ);
                const wLT = cam.project(-420, 210, wallZ), wRT = cam.project(420, 210, wallZ);
                C3.drawQuad(ctx, [wLT, wRT, wR, wL], '#93c5fd', '#60a5fa', 1.5);
                // Sandy ground trapezoid
                const gNearL = cam.project(-420, 0, 22), gNearR = cam.project(420, 0, 22);
                C3.drawQuad(ctx, [wL, wR, gNearR, gNearL], '#fde68a', null);
                // Side canyon courtyard walls in true 3D perspective
                const sNearLT = cam.project(-420, 210, 22), sNearRT = cam.project(420, 210, 22);
                C3.drawQuad(ctx, [sNearLT, wLT, wL, gNearL], '#d97706', '#92400e', 1.5);
                C3.drawQuad(ctx, [wRT, sNearRT, gNearR, wR], '#b45309', '#78350f', 1.5);

                // Receding 10m chalk bands & distance markers
                const distLabels = [];
                for (let m = 100; m >= 0; m -= 10) {
                    const wx = FINISH_X - (m / 100) * COURSE_LEN;
                    const z = worldTo3DZ(wx);
                    if (z < 24 || z > 2400) continue;
                    const pL = cam.project(-360, 0, z), pR = cam.project(360, 0, z);
                    if (m === 0) {
                        const z2 = z + 26;
                        const pL2 = cam.project(-360, 0, z2), pR2 = cam.project(360, 0, z2);
                        const segs = 14;
                        for (let s = 0; s < segs; s++) {
                            const u0 = s / segs, u1 = (s + 1) / segs;
                            const lerp = (a, b, u) => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });
                            C3.drawQuad(ctx, [lerp(pL2, pR2, u0), lerp(pL2, pR2, u1), lerp(pL, pR, u1), lerp(pL, pR, u0)], s % 2 === 0 ? '#ef4444' : '#ffffff', null);
                        }
                    } else {
                        C3.drawLine(ctx, pL.x, pL.y, pR.x, pR.y, 'rgba(146, 64, 14, 0.34)', Math.max(1, 3 * pL.s));
                        if (pL.s > 0.25) distLabels.push({ x: (pL.x + pR.x) * 0.5, y: pL.y - 3, sz: Math.max(10, Math.round(18 * pL.s)), m });
                    }
                }

                // Giant Shady Tree + Doll Shadow on GPU!
                const dollZ = Math.max(95, worldTo3DZ(DOLL_WORLD_X));
                const dollFoot = cam.project(0, 0, dollZ);
                const treeFoot = cam.project(0, 0, dollZ + 32);
                const treeSc = Math.max(0.28, Math.min(2.6, treeFoot.s));
                C3.drawRect(ctx, treeFoot.x - 18 * treeSc, treeFoot.y - 160 * treeSc, 36 * treeSc, 160 * treeSc, '#78350f', null);
                C3.drawEllipse(ctx, treeFoot.x, treeFoot.y - 190 * treeSc, 86 * treeSc, 86 * treeSc, '#15803d', null, 0, 24);
                C3.drawEllipse(ctx, treeFoot.x - 24 * treeSc, treeFoot.y - 205 * treeSc, 52 * treeSc, 52 * treeSc, '#22c55e', null, 0, 20);
                const dSc = Math.max(0.45, Math.min(2.8, dollFoot.s * 1.45));
                const dollEyesY = dollFoot.y - 115 * dSc;
                C3.drawEllipse(ctx, dollFoot.x, dollFoot.y, 44 * dSc, 12 * dSc, 'rgba(120, 53, 15, 0.32)', null, 0, 18);

                if (GPU) GPU.endScene(ctx);

                // Crisp 2D distance text + Doll + depth-sorted racers
                if (distLabels.length) {
                    ctx.save();
                    ctx.fillStyle = 'rgba(120, 53, 15, 0.8)'; ctx.textAlign = 'center';
                    for (const dl of distLabels) {
                        ctx.font = `900 ${dl.sz}px Outfit, sans-serif`;
                        ctx.fillText(`${dl.m}m`, dl.x, dl.y);
                    }
                    ctx.restore();
                }
                drawDoll(dollFoot.x, dollFoot.y - 78 * dSc, 118 * dSc, light === 'RED', light === 'YELLOW');

                if (light === 'RED') {
                    ctx.save();
                    const coneG = ctx.createLinearGradient(0, dollEyesY, 0, H);
                    coneG.addColorStop(0, 'rgba(239, 68, 68, 0.34)');
                    coneG.addColorStop(1, 'rgba(239, 68, 68, 0.08)');
                    ctx.fillStyle = coneG;
                    ctx.beginPath();
                    ctx.moveTo(dollFoot.x, dollEyesY);
                    ctx.lineTo(0, H);
                    ctx.lineTo(W, H);
                    ctx.closePath();
                    ctx.fill();
                    ctx.restore();
                }

                // Collect & painter-sort ALL 3D objects from farthest Z -> closest Z!
                const drawList = [];
                for (const c of coins) {
                    if (c.got) continue;
                    const z = worldTo3DZ(c.x);
                    if (z > 28 && z < 1600) drawList.push({ kind: 'coin', z, x3: laneTo3DX(c.y), c });
                }
                if (mpMode) {
                    for (const mr of mpRacers) {
                        if (!mr.alive) continue;
                        const z = worldTo3DZ(mr.x);
                        if (z > 24 && z < 2200) drawList.push({ kind: 'mp', z, x3: laneTo3DX(mr.y), mr });
                    }
                } else {
                    for (const r of rivals) {
                        if (!r.alive) continue;
                        const z = worldTo3DZ(r.x);
                        if (z > 28 && z < 2000) drawList.push({ kind: 'npc', z, x3: laneTo3DX(r.y), r });
                    }
                    drawList.push({ kind: 'player', z: worldTo3DZ(playerX), x3: 0 });
                }
                drawList.sort((a, b) => b.z - a.z);

                for (const it of drawList) {
                    if (it.kind === 'coin') {
                        const bob = 26 + Math.sin(animT * 6 + it.c.x) * 8;
                        const cp = cam.project(it.x3, bob, it.z);
                        const sh = cam.project(it.x3, 0, it.z);
                        const rad = Math.max(4, 15 * cp.s);
                        ctx.fillStyle = 'rgba(120, 53, 15, 0.28)';
                        ctx.beginPath(); ctx.ellipse(sh.x, sh.y, rad, rad * 0.35, 0, 0, Math.PI * 2); ctx.fill();
                        ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = Math.max(1.2, 2.5 * cp.s);
                        ctx.beginPath(); ctx.arc(cp.x, cp.y, rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    } else if (it.kind === 'mp') {
                        const mr = it.mr;
                        const bob = mr.moving ? Math.abs(Math.sin(animT * 17 + mr.phase)) * 14 : 0;
                        const fp = cam.project(it.x3, 0, it.z);
                        const bp = cam.project(it.x3, 34 + bob, it.z);
                        const sz = Math.max(14, (mr.isMe ? 58 : 50) * bp.s);
                        ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
                        ctx.beginPath(); ctx.ellipse(fp.x, fp.y, sz * 0.56, sz * 0.20, 0, 0, Math.PI * 2); ctx.fill();
                        const rlSkMp = (mr.isMe && global.CubeSkin && global.CubeSkin.isCustom()) ? global.CubeSkin.getPalette() : null;
                        if (!global.CubeProps?.ready()) C3.drawObbyBox3D(ctx, bp.x - sz * 0.5, bp.y - sz * 0.5, sz, sz, sz * 0.24, sz * 0.20, rlSkMp ? rlSkMp.body : mr.body, {
                            top: rlSkMp ? rlSkMp.primary : mr.col, side: rlSkMp ? rlSkMp.side : mr.dark, front: rlSkMp ? rlSkMp.body : mr.body
                        });
                        drawMiniCubie(ctx, bp.x, bp.y, global.CubeProps?.ready() ? sz * 1.12 : sz, {
                            useSkin: mr.isMe,
                            body: mr.body,
                            stickers: [mr.col, '#ffffff', mr.col, '#facc15'],
                            stroke: mr.moving ? '#22c55e' : (light === 'RED' ? '#38bdf8' : '#0f172a'),
                            face: false
                        });
                        const tagText = mr.isMe ? `YOU • ${mr.name}` : mr.name;
                        const tw = Math.max(58, tagText.length * 7.2 + 16);
                        ctx.fillStyle = mr.dark;
                        ctx.strokeStyle = mr.isMe ? '#facc15' : mr.col;
                        ctx.lineWidth = 1.6;
                        ctx.beginPath(); ctx.roundRect(bp.x - tw * 0.5, bp.y + sz * 0.56, tw, 18, 8); ctx.fill(); ctx.stroke();
                        ctx.fillStyle = '#ffffff'; ctx.font = '900 10.5px Outfit, sans-serif'; ctx.textAlign = 'center';
                        ctx.fillText(tagText, bp.x, bp.y + sz * 0.56 + 12.5);
                    } else if (it.kind === 'npc') {
                        const r = it.r;
                        const bob = r.moving ? Math.abs(Math.sin(animT * 14 + r.phase)) * 12 : 0;
                        const fp = cam.project(it.x3, 0, it.z);
                        const bp = cam.project(it.x3, 28 + bob, it.z);
                        const sz = Math.max(9, 44 * bp.s);
                        ctx.fillStyle = 'rgba(120, 53, 15, 0.34)';
                        ctx.beginPath(); ctx.ellipse(fp.x, fp.y, sz * 0.52, sz * 0.18, 0, 0, Math.PI * 2); ctx.fill();
                        if (!global.CubeProps?.ready()) C3.drawObbyBox3D(ctx, bp.x - sz * 0.5, bp.y - sz * 0.5, sz, sz, sz * 0.24, sz * 0.18, '#065f46', {
                            top: r.col, side: '#064e3b', front: '#065f46'
                        });
                        drawMiniCubie(ctx, bp.x, bp.y, global.CubeProps?.ready() ? sz * 1.12 : sz, {
                            body: '#065f46',
                            stickers: [r.col, '#ffffff', '#10b981', '#064e3b'],
                            stroke: (!r.moving && light === 'RED') ? '#38bdf8' : '#0f172a',
                            face: false
                        });
                        if (sz > 14) {
                            ctx.fillStyle = '#0f172a'; ctx.font = `900 ${Math.max(8, Math.round(sz * 0.32))}px Outfit, sans-serif`; ctx.textAlign = 'center';
                            ctx.fillText(`#${r.num}`, bp.x, bp.y - sz * 0.72);
                        }
                    } else {
                        const pBob = (holding && playerSpeed > 15) ? Math.abs(Math.sin(animT * 18)) * 14 : 0;
                        const fp = cam.project(0, 0, it.z);
                        const bp = cam.project(0, 34 + pBob, it.z);
                        const sz = Math.max(24, 58 * bp.s);
                        ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
                        ctx.beginPath(); ctx.ellipse(fp.x, fp.y, sz * 0.56, sz * 0.20, 0, 0, Math.PI * 2); ctx.fill();
                        const rlSk = (global.CubeSkin && global.CubeSkin.isCustom()) ? global.CubeSkin.getPalette() : null;
                        if (!global.CubeProps?.ready()) C3.drawObbyBox3D(ctx, bp.x - sz * 0.5, bp.y - sz * 0.5, sz, sz, sz * 0.24, sz * 0.20, rlSk ? rlSk.body : '#0f172a', {
                            top: rlSk ? rlSk.primary : '#facc15', side: rlSk ? rlSk.side : '#22c55e', front: rlSk ? rlSk.body : '#0f172a'
                        });
                        drawMiniCubie(ctx, bp.x, bp.y, global.CubeProps?.ready() ? sz * 1.12 : sz, {
                            stroke: holding ? '#22c55e' : (light === 'RED' ? '#38bdf8' : (rlSk ? rlSk.border : '#0f172a')),
                            face: false
                        });
                        ctx.fillStyle = '#0284c7';
                        ctx.beginPath(); ctx.roundRect(bp.x - 34, bp.y + sz * 0.56, 68, 18, 8); ctx.fill();
                        ctx.fillStyle = '#ffffff'; ctx.font = '900 11px Outfit, sans-serif'; ctx.textAlign = 'center';
                        ctx.fillText('YOU #456', bp.x, bp.y + sz * 0.56 + 13);
                    }
                }

                // 3D Crimson Zap Laser Beams straight from Doll's eyes!
                for (const zb of zapBeams) {
                    const tp = cam.project(laneTo3DX(zb.ty), 28, Math.max(30, worldTo3DZ(zb.tx)));
                    ctx.save();
                    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 5;
                    ctx.beginPath(); ctx.moveTo(dollFoot.x, dollEyesY); ctx.lineTo(tp.x, tp.y); ctx.stroke();
                    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
                    ctx.stroke();
                    ctx.restore();
                }
                if (zapFlash > 0) {
                    const pp = cam.project(0, 34, worldTo3DZ(focusWorldX));
                    ctx.save();
                    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 7;
                    ctx.beginPath(); ctx.moveTo(dollFoot.x, dollEyesY); ctx.lineTo(pp.x, pp.y); ctx.stroke();
                    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
                    ctx.stroke();
                    ctx.restore();
                }

                // 3D Popups
                ctx.font = '900 15px Outfit, sans-serif'; ctx.textAlign = 'center';
                for (const pp of popups) {
                    const pr = cam.project(laneTo3DX(pp.y), 70, Math.max(40, worldTo3DZ(pp.x)));
                    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
                    ctx.strokeText(pp.text, pr.x, Math.max(106, Math.min(H - 18, pr.y)));
                    ctx.fillStyle = pp.color;
                    ctx.fillText(pp.text, pr.x, Math.max(106, Math.min(H - 18, pr.y)));
                }
            } else {
                // Sandy sunlit Squid Courtyard floor (2D)
                ctx.fillStyle = '#fde68a';
                ctx.fillRect(0, 0, W, H);
                ctx.fillStyle = '#fef3c7';
                for (let y = 94; y < H - 16; y += 32) {
                    ctx.fillRect(0, y, W, 14);
                }

                ctx.fillStyle = '#bae6fd';
                ctx.fillRect(0, 82, W, 16);
                ctx.fillStyle = '#15803d';
                ctx.fillRect(0, 94, W, 6);

                ctx.save();
                ctx.translate(-camX, 0);

                // Distance markers every 10 meters
                ctx.font = '900 13px Outfit, sans-serif';
                ctx.textAlign = 'center';
                for (let m = 0; m <= 100; m += 10) {
                    const wx = FINISH_X - (m / 100) * COURSE_LEN;
                    if (wx < camX - 40 || wx > camX + W + 40) continue;
                    ctx.strokeStyle = m === 0 ? '#ef4444' : 'rgba(146, 64, 14, 0.28)';
                    ctx.lineWidth = m === 0 ? 4 : 2;
                    ctx.setLineDash(m === 0 ? [] : [8, 8]);
                    ctx.beginPath(); ctx.moveTo(wx, 100); ctx.lineTo(wx, H); ctx.stroke();
                    ctx.setLineDash([]);
                    if (m > 0 && m < 100) {
                        ctx.fillStyle = 'rgba(146, 64, 14, 0.72)';
                        ctx.fillText(`${m}m`, wx, 114);
                        ctx.fillText(`${m}m`, wx, H - 10);
                    }
                }

                // Start line & Finish line
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(START_X - 4, 100, 8, H - 100);
                for (let y = 100; y < H; y += 18) {
                    ctx.fillStyle = (((y - 100) / 18) % 2 === 0) ? '#ef4444' : '#ffffff';
                    ctx.fillRect(FINISH_X, y, 16, 18);
                }

                // Giant Doll at the end of the 100m arena!
                drawDoll(DOLL_WORLD_X, PLAYER_Y, 74, light === 'RED', light === 'YELLOW');

                if (light === 'RED') {
                    ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
                    ctx.beginPath();
                    ctx.moveTo(DOLL_WORLD_X - 24, PLAYER_Y - 12);
                    ctx.lineTo(camX - 20, 100);
                    ctx.lineTo(camX - 20, H);
                    ctx.closePath();
                    ctx.fill();
                }

                // Track coins
                for (const c of coins) {
                    if (c.got || c.x < camX - 20 || c.x > camX + W + 20) continue;
                    ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.arc(c.x, c.y, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#78350f'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
                    ctx.fillText('$', c.x, c.y + 4);
                }

                if (mpMode) {
                    // Draw all 2/3/4 Real People Racers!
                    for (const mr of mpRacers) {
                        if (!mr.alive || mr.x < camX - 50 || mr.x > camX + W + 50) continue;
                        const bob = mr.moving ? Math.sin(animT * 18 + mr.phase) * 3.5 : 0;
                        drawMiniCubie(ctx, mr.x, mr.y + bob, mr.isMe ? 34 : 30, {
                            useSkin: mr.isMe,
                            body: mr.body,
                            stickers: [mr.col, '#ffffff', mr.col, '#facc15'],
                            stroke: mr.moving ? '#22c55e' : (light === 'RED' ? '#38bdf8' : '#0f172a'),
                            lookX: mr.moving ? 2.6 : 0
                        });
                        const label = mr.isMe ? `YOU (${mr.name})` : mr.name;
                        ctx.font = '900 10.5px Outfit, sans-serif';
                        const lw = Math.max(46, ctx.measureText(label).width + 12);
                        ctx.fillStyle = mr.dark;
                        ctx.strokeStyle = mr.isMe ? '#facc15' : mr.col;
                        ctx.lineWidth = 1.5;
                        ctx.beginPath(); ctx.roundRect(mr.x - lw * 0.5, mr.y + 18, lw, 16, 7); ctx.fill(); ctx.stroke();
                        ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
                        ctx.fillText(label, mr.x, mr.y + 29.5);
                    }
                } else {
                    // Fake NPC rivals
                    for (const r of rivals) {
                        if (!r.alive || r.x < camX - 40 || r.x > camX + W + 40) continue;
                        const bob = r.moving ? Math.sin(animT * 14 + r.phase) * 3 : 0;
                        drawMiniCubie(ctx, r.x, r.y + bob, 24, {
                            body: '#065f46',
                            stickers: [r.col, '#ffffff', '#10b981', '#064e3b'],
                            stroke: (!r.moving && light === 'RED') ? '#38bdf8' : '#0f172a',
                            lookX: r.moving ? 2 : 0
                        });
                        ctx.fillStyle = '#0f172a';
                        ctx.font = '800 9px Outfit, sans-serif';
                        ctx.textAlign = 'center';
                        ctx.fillText(r.num, r.x, r.y + 21);
                    }

                    // Player Cubie (#456)
                    const pBob = (holding && playerSpeed > 15) ? Math.sin(animT * 18) * 3.5 : 0;
                    drawMiniCubie(ctx, playerX, PLAYER_Y + pBob, 34, {
                        stroke: holding ? '#22c55e' : (light === 'RED' ? '#38bdf8' : '#0f172a'),
                        lookX: holding ? 2.6 : 0
                    });
                    ctx.fillStyle = '#0f172a';
                    ctx.font = '900 11px Outfit, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('YOU #456', playerX, PLAYER_Y + 28);
                }

                // Zap laser beams
                for (const zb of zapBeams) {
                    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4;
                    ctx.beginPath(); ctx.moveTo(Math.min(DOLL_WORLD_X - 20, camX + W - 20), PLAYER_Y - 12); ctx.lineTo(zb.tx, zb.ty); ctx.stroke();
                }
                if (zapFlash > 0 && !mpMode) {
                    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 5.5;
                    ctx.beginPath(); ctx.moveTo(Math.min(DOLL_WORLD_X - 20, camX + W - 20), PLAYER_Y - 12); ctx.lineTo(playerX, PLAYER_Y); ctx.stroke();
                }

                // World-space popups
                ctx.font = '900 15px Outfit, sans-serif'; ctx.textAlign = 'center';
                for (const pp of popups) {
                    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
                    ctx.strokeText(pp.text, pp.x, pp.y);
                    ctx.fillStyle = pp.color; ctx.fillText(pp.text, pp.x, pp.y);
                }
                ctx.restore();
            }

            // Top HUD Banner
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, 0, W, 82);

            const lightCol = light === 'GREEN' ? '#22c55e' : (light === 'YELLOW' ? '#facc15' : '#ef4444');
            ctx.fillStyle = lightCol;
            ctx.beginPath(); ctx.roundRect(14, 10, 290, 42, 12); ctx.fill();
            ctx.fillStyle = '#0f172a'; ctx.font = '900 19px DynaPuff, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(light === 'GREEN' ? '🟢 GREEN LIGHT! RUN!' : (light === 'YELLOW' ? '🟡 DOLL TURNING...' : '🔴 RED LIGHT! FREEZE!'), 159, 37);

            const metersLeft = Math.max(0, Math.ceil(((FINISH_X - focusWorldX) / COURSE_LEN) * 100));
            ctx.fillStyle = '#38bdf8'; ctx.font = '900 16px Outfit, sans-serif'; ctx.textAlign = 'left';
            ctx.fillText(`📏 ${metersLeft}m to Doll`, 318, 28);
            ctx.fillStyle = '#94a3b8'; ctx.font = '800 12px Outfit, sans-serif';
            if (mpMode) {
                const aliveReal = mpRacers.filter(r => r.alive).length;
                ctx.fillText(`👥 ${aliveReal}/${mpRacers.length} Real Racers • ${mpRoomCode}`, 318, 46);
            } else {
                const aliveNpcs = rivals.filter(r => r.alive).length;
                ctx.fillText(`👥 ${aliveNpcs}/${rivals.length} NPCs Alive`, 318, 46);
            }

            ctx.fillStyle = timeLeft < 10 ? '#f87171' : '#fde047';
            ctx.font = '900 20px Outfit, sans-serif'; ctx.textAlign = 'right';
            ctx.fillText(`⏱️ ${Math.max(0, timeLeft).toFixed(1)}s`, W - 74, 38);

            // Mini live Doll-Cam in top-right
            ctx.fillStyle = light === 'RED' ? 'rgba(239,68,68,0.28)' : 'rgba(30,41,59,0.9)';
            ctx.strokeStyle = lightCol; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.roundRect(W - 64, 8, 52, 66, 10); ctx.fill(); ctx.stroke();
            drawDoll(W - 38, 43, 34, light === 'RED', light === 'YELLOW');

            // Full-Course Minimap Progress Bar
            const mapX = 16, mapW = W - 92, mapY = 64;
            ctx.fillStyle = '#1e293b';
            ctx.beginPath(); ctx.roundRect(mapX, mapY - 5, mapW, 10, 5); ctx.fill();
            const pRatio = Math.max(0, Math.min(1, (focusWorldX - START_X) / COURSE_LEN));
            ctx.fillStyle = '#22c55e';
            ctx.beginPath(); ctx.roundRect(mapX, mapY - 5, Math.max(8, mapW * pRatio), 10, 5); ctx.fill();
            if (mpMode) {
                for (const mr of mpRacers) {
                    if (!mr.alive) continue;
                    const rr = Math.max(0, Math.min(1, (mr.x - START_X) / COURSE_LEN));
                    ctx.fillStyle = mr.col;
                    ctx.strokeStyle = mr.isMe ? '#facc15' : '#0f172a';
                    ctx.lineWidth = mr.isMe ? 2 : 1.2;
                    ctx.beginPath(); ctx.arc(mapX + rr * mapW, mapY, mr.isMe ? 5.8 : 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                }
            } else {
                for (const r of rivals) {
                    if (!r.alive) continue;
                    const rr = Math.max(0, Math.min(1, (r.x - START_X) / COURSE_LEN));
                    ctx.fillStyle = '#cbd5e1';
                    ctx.beginPath(); ctx.arc(mapX + rr * mapW, mapY, 3, 0, Math.PI * 2); ctx.fill();
                }
                ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.arc(mapX + pRatio * mapW, mapY, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }

            // Live 1st / 2nd / 3rd Place Leaders Pill right under HUD bar!
            const livePod = computeTop3Podium(false);
            if (livePod.top3.length > 0 && !overlayTitle && !mpRaceDone) {
                const medals = ['🥇', '🥈', '🥉'];
                const liveText = livePod.top3.map((e, i) => `${medals[i]} ${e.name}${e.finished ? ' ✓' : ''}`).join('   ');
                ctx.save();
                ctx.font = '900 12px Outfit, sans-serif';
                const pw = Math.min(W - 28, ctx.measureText(liveText).width + 28);
                ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
                ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
                ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.roundRect(14, 88, pw, 26, 13); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef9c3'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
                ctx.fillText(liveText, 26, 101);
                ctx.restore();
            }

            // Finished/Spectator status ribbon in MP while waiting for others
            if (mpMode && !mpRaceDone && meMp && (meMp.finished || !meMp.alive)) {
                ctx.save();
                const bannerText = meMp.finished
                    ? `🏁 YOU FINISHED IN ${meMp.finishTime.toFixed(1)}s! Waiting for other racers...`
                    : '💀 ELIMINATED! Spectating remaining racers...';
                ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
                ctx.strokeStyle = meMp.finished ? '#4ade80' : '#f87171';
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(W * 0.5 - 220, H - 52, 440, 36, 14); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.font = '900 13px DynaPuff, Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(bannerText, W * 0.5, H - 29);
                ctx.restore();
            }

            // Celebratory Solo 1st / 2nd / 3rd Place Podium Banner after clearing a round!
            if (!mpMode && podiumBannerTimer > 0 && lastPodium && lastPodium.top3.length > 0 && !overlayTitle) {
                ctx.save();
                const bx = W * 0.5 - 230, by = 122, bw = 460, bh = 112;
                ctx.globalAlpha = Math.min(1, podiumBannerTimer * 1.6);
                ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
                ctx.strokeStyle = '#facc15';
                ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 16); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fde047';
                ctx.font = '900 16px DynaPuff, Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(`🏆 ROUND ${lastClearedRound} PODIUM — TOP 3 FINISHERS`, W * 0.5, by + 24);
                const labels = ['🥇 1ST (+100💰)', '🥈 2ND (+50💰)', '🥉 3RD (+25💰)'];
                const cardW = 138;
                lastPodium.top3.forEach((e, i) => {
                    const cx = bx + 14 + i * (cardW + 9);
                    const cy = by + 36;
                    ctx.fillStyle = e.isPlayer ? 'rgba(250, 204, 21, 0.22)' : 'rgba(30, 41, 59, 0.88)';
                    ctx.strokeStyle = e.isPlayer ? '#facc15' : '#475569';
                    ctx.lineWidth = e.isPlayer ? 2.2 : 1.4;
                    ctx.beginPath(); ctx.roundRect(cx, cy, cardW, 64, 10); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = i === 0 ? '#fde047' : (i === 1 ? '#e2e8f0' : '#fdba74');
                    ctx.font = '900 13px Outfit, sans-serif';
                    ctx.fillText(labels[i], cx + cardW / 2, cy + 20);
                    ctx.fillStyle = e.isPlayer ? '#fef08a' : '#f8fafc';
                    ctx.font = '900 14px DynaPuff, Outfit, sans-serif';
                    ctx.fillText(e.name, cx + cardW / 2, cy + 40);
                    ctx.fillStyle = '#94a3b8';
                    ctx.font = '800 11px Outfit, sans-serif';
                    ctx.fillText(e.finished && e.time !== undefined ? `${e.time.toFixed(1)}s` : (e.meters || ''), cx + cardW / 2, cy + 56);
                });
                ctx.restore();
            }

            if (mpMode && mpRaceDone) {
                drawMpPodiumOverlay();
            } else if (overlayTitle) {
                drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
            }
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
            if (mpMode || mpLobbyOpen) return;
            setupRound();
            updateHud();
            draw('🚦 RED LIGHT, GREEN LIGHT (100m)!', 'HOLD screen or Space to RUN • Tap 👥 Real People above to race 2P, 3P, or 4P!', '#4ade80');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (mpLobbyOpen) return;
            if (mpMode && mpRaceDone) {
                const rect = canvas.getBoundingClientRect();
                const sx = (e.clientX - rect.left) * (W / Math.max(1, rect.width));
                const sy = (e.clientY - rect.top) * (H / Math.max(1, rect.height));
                const hit = (b) => sx >= b.x && sx <= b.x + b.w && sy >= b.y && sy <= b.y + b.h;
                if (hit(MP_BTN_REMATCH) && mpRole === 'host') { RedlightMulti.rematch(); return; }
                if (hit(MP_BTN_LOBBY)) { RedlightMulti.leaveRoom(); return; }
                return;
            }
            if (!active) { startRedlightGame(); return; }
            if (paused) { togglePauseRedlight(); return; }
            holding = true;
        });
        canvas.addEventListener('pointerup', () => { holding = false; });
        canvas.addEventListener('pointercancel', () => { holding = false; });
        canvas.addEventListener('pointerleave', () => { holding = false; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('redlight') || isTypingTarget(e) || mpLobbyOpen) return;
            if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
                e.preventDefault();
                if (mpMode && mpRaceDone) return;
                if (!active) startRedlightGame();
                else holding = true;
            }
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') holding = false;
        });

        global.startRedlightGame = startRedlightGame;
        global.togglePauseRedlight = togglePauseRedlight;
        if (global.Cube3D) global.Cube3D.mountToggle('redlight', () => { if (!active && !mpMode) renderIdle(); else draw(); });
        global.__getRedlightState = () => ({
            active, courseLen: COURSE_LEN, finishX: FINISH_X, playerX, light, timeLeft,
            aliveRivals: rivals.filter(r => r.alive).length,
            totalRivals: rivals.length,
            zappedWhileStoppedCount,
            finishOrder: finishOrder.slice(),
            podium: computeTop3Podium(false),
            lastPodium,
            lastAwardedCoins,
            mpMode, mpRole, mpRoomCode, mpTargetPlayers, mpRoomStatus, mpMatchId, mpMySlot,
            mpRoster: mpRoster.map(m => Object.assign({}, m)),
            mpRacers: mpRacers.map(r => ({
                slot: r.slot, id: r.id, name: r.name, x: Math.round(r.x),
                lives: r.lives, alive: r.alive, finished: r.finished, finishTime: r.finishTime, isMe: r.isMe
            })),
            mpRaceDone, mpFinalPodium, mpLastAwardedCoins,
            _testFinishAt(px) { playerX = px; },
            _testStep(dt) { update(dt); draw(); },
            _testHold(on) { holding = Boolean(on); },
            _testSetLight(l, gr) { light = l; graceMove = gr !== undefined ? gr : 0; },
            _testSetMyX(px) {
                const me = mpGetMyRacer();
                if (me) { me.x = px; me.targetX = px; }
                playerX = px;
            },
            rivals: rivals.map(r => ({ num: r.num, x: Math.round(r.x), vx: Math.round(r.vx), moving: r.moving, alive: r.alive, finished: r.finished }))
        });
        registerGame('redlight', {
            start: startRedlightGame,
            togglePause: togglePauseRedlight,
            stop() {
                if (mpRoomCode) mpLeaveRoom(true);
                mpShowOverlay(false);
                active = false; paused = false; holding = false;
                if (raf) { cancelAnimationFrame(raf); raf = null; }
            },
            isActive: () => active,
            isPaused: () => paused,
            renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 33: 🛡️ CUBE TANK BATTLE (RICOCHET ARENA WAVES!)
    // Drive & shoot bouncing plasma shells off walls to blast enemy tank waves!
    // =========================================================================
    (function initTankGame() {
        const canvas = document.getElementById('canvas-tank');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_tank_best';
        const WALLS = [
            { x: 185, y: 95, w: 32, h: 120 },
            { x: 503, y: 245, w: 32, h: 120 },
            { x: 315, y: 205, w: 90, h: 32 }
        ];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), wave = 1;
        let player = { x: 95, y: H / 2, angle: 0, turret: 0, hp: 5, maxHp: 5, cd: 0, triple: 0, invuln: 0 };
        let enemies = [], bullets = [], pickups = [], particles = [], popups = [];
        let keys = { up: false, down: false, left: false, right: false };
        let aimPt = { x: W / 2, y: H / 2 };

        function updateHud() {
            setElText('tank-score', score);
            setElText('tank-wave', wave);
            setElText('tank-hp', player.hp > 0 ? '❤️'.repeat(player.hp) : '💀');
            setElText('tank-best', best);
        }

        function collidesWall(x, y, r) {
            if (x - r < 14 || x + r > W - 14 || y - r < 14 || y + r > H - 14) return true;
            for (const w of WALLS) {
                if (x + r > w.x && x - r < w.x + w.w && y + r > w.y && y - r < w.y + w.h) return true;
            }
            return false;
        }

        function spawnWave(n) {
            enemies = [];
            const count = Math.min(8, 2 + n);
            const spots = [
                { x: W - 70, y: 70 }, { x: W - 70, y: H - 70 }, { x: W / 2, y: 65 },
                { x: W / 2, y: H - 65 }, { x: W - 150, y: H / 2 }, { x: 120, y: 65 },
                { x: 120, y: H - 65 }, { x: W - 70, y: H / 2 }
            ];
            for (let i = 0; i < count; i++) {
                const sp = spots[i % spots.length];
                const isBoss = (n % 3 === 0 && i === 0);
                enemies.push({
                    x: sp.x, y: sp.y,
                    hp: isBoss ? 6 : (n >= 3 && i % 2 === 0 ? 2 : 1),
                    maxHp: isBoss ? 6 : (n >= 3 && i % 2 === 0 ? 2 : 1),
                    isBoss,
                    spd: isBoss ? 1.15 : (1.45 + Math.min(1.1, n * 0.12)),
                    cd: 1.0 + Math.random() * 1.4,
                    angle: Math.PI
                });
            }
        }

        function firePlayerShot(tx, ty) {
            if (!active || paused || player.cd > 0) return;
            player.cd = 0.24;
            const baseA = Math.atan2(ty - player.y, tx - player.x);
            player.turret = baseA;
            const angles = player.triple > 0 ? [baseA - 0.18, baseA, baseA + 0.18] : [baseA];
            for (const a of angles) {
                bullets.push({
                    x: player.x + Math.cos(a) * 24,
                    y: player.y + Math.sin(a) * 24,
                    vx: Math.cos(a) * 7.8,
                    vy: Math.sin(a) * 7.8,
                    bounces: 2,
                    fromPlayer: true
                });
            }
            safeSfx('laser');
        }

        function startTankGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('tank');
            active = true; paused = false;
            score = 0; wave = 1;
            player = { x: 90, y: H / 2, angle: 0, turret: 0, hp: 5, maxHp: 5, cd: 0, triple: 0, invuln: 0 };
            bullets = []; pickups = []; particles = []; popups = [];
            spawnWave(1);
            const pBtn = document.getElementById('btn-tank-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseTank() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-tank-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ TANK BATTLE PAUSED', 'Press P or Resume to keep blasting!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            const step = dt * 60;
            if (player.cd > 0) player.cd = Math.max(0, player.cd - dt);
            if (player.triple > 0) player.triple = Math.max(0, player.triple - dt);
            if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);

            let mx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
            let my = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
            if (mx !== 0 || my !== 0) {
                const m = Math.hypot(mx, my);
                mx /= m; my /= m;
                const nx = player.x + mx * 3.4 * step;
                const ny = player.y + my * 3.4 * step;
                if (!collidesWall(nx, player.y, 18)) player.x = nx;
                if (!collidesWall(player.x, ny, 18)) player.y = ny;
                player.angle = Math.atan2(my, mx);
            }
            player.turret = Math.atan2(aimPt.y - player.y, aimPt.x - player.x);

            // Enemies move & fire
            for (const en of enemies) {
                const a = Math.atan2(player.y - en.y, player.x - en.x);
                en.angle = a;
                const dist = Math.hypot(player.x - en.x, player.y - en.y);
                if (dist > 140) {
                    const nx = en.x + Math.cos(a) * en.spd * step;
                    const ny = en.y + Math.sin(a) * en.spd * step;
                    if (!collidesWall(nx, en.y, en.isBoss ? 22 : 16)) en.x = nx;
                    if (!collidesWall(en.x, ny, en.isBoss ? 22 : 16)) en.y = ny;
                }
                en.cd -= dt;
                if (en.cd <= 0) {
                    en.cd = en.isBoss ? 1.3 : Math.max(1.25, 2.2 - wave * 0.08);
                    bullets.push({
                        x: en.x + Math.cos(a) * 22, y: en.y + Math.sin(a) * 22,
                        vx: Math.cos(a) * 4.4, vy: Math.sin(a) * 4.4,
                        bounces: 1, fromPlayer: false
                    });
                }
            }

            // Bullets with authentic wall ricochet!
            for (let i = bullets.length - 1; i >= 0; i--) {
                const b = bullets[i];
                const nx = b.x + b.vx * step;
                const ny = b.y + b.vy * step;
                let bounced = false;
                if (collidesWall(nx, b.y, 5)) { b.vx *= -1; bounced = true; }
                else b.x = nx;
                if (collidesWall(b.x, ny, 5)) { b.vy *= -1; bounced = true; }
                else b.y = ny;
                if (bounced) {
                    b.bounces--;
                    if (b.bounces < 0) { bullets.splice(i, 1); continue; }
                }
                if (b.fromPlayer) {
                    let hit = false;
                    for (let j = enemies.length - 1; j >= 0; j--) {
                        const en = enemies[j];
                        if (Math.hypot(b.x - en.x, b.y - en.y) < (en.isBoss ? 26 : 20)) {
                            hit = true;
                            en.hp--;
                            safeSfx('bonk');
                            if (en.hp <= 0) {
                                const pts = en.isBoss ? 200 : 50;
                                score += pts;
                                const g = safeCoins(en.isBoss ? 8 : 2, 'Tank Destroyed!', 'tank', true);
                                safeSfx('explosion');
                                popups.push({ x: en.x, y: en.y - 16, text: `💥 +${pts} (+${g || 2}💰)`, color: '#fde047', life: 42 });
                                if (Math.random() < 0.35) {
                                    pickups.push({ x: en.x, y: en.y, kind: Math.random() < 0.5 ? 'triple' : 'heal', life: 9 });
                                }
                                enemies.splice(j, 1);
                            }
                            break;
                        }
                    }
                    if (hit) bullets.splice(i, 1);
                } else {
                    if (player.invuln <= 0 && Math.hypot(b.x - player.x, b.y - player.y) < 20) {
                        bullets.splice(i, 1);
                        player.hp--;
                        player.invuln = 0.85;
                        safeSfx('explosion');
                        updateHud();
                        if (player.hp <= 0) {
                            active = false;
                            if (raf) cancelAnimationFrame(raf);
                            best = saveBestScore(BEST_KEY, score, 'tank-best');
                            const bon = Math.floor(score / 45);
                            if (bon > 0) safeCoins(bon, 'Cube Tank Battle!', 'tank', false);
                            safeSfx('crash');
                            draw('💥 TANK DESTROYED!', `Wave ${wave} • Score: ${score} • Tap START to roll out again!`, '#f87171');
                            return;
                        }
                    }
                }
            }

            // Pickups
            for (let i = pickups.length - 1; i >= 0; i--) {
                pickups[i].life -= dt;
                if (Math.hypot(player.x - pickups[i].x, player.y - pickups[i].y) < 26) {
                    if (pickups[i].kind === 'triple') {
                        player.triple = 8;
                        popups.push({ x: player.x, y: player.y - 22, text: '🔫 TRIPLE SHOT!', color: '#38bdf8', life: 44 });
                    } else {
                        player.hp = Math.min(player.maxHp, player.hp + 1);
                        popups.push({ x: player.x, y: player.y - 22, text: '❤️ +1 REPAIR!', color: '#4ade80', life: 44 });
                    }
                    safeSfx('upgrade');
                    pickups.splice(i, 1);
                    continue;
                }
                if (pickups[i].life <= 0) pickups.splice(i, 1);
            }

            // Next wave
            if (enemies.length === 0) {
                wave++;
                score += 100;
                safeCoins(5, `Tank Wave ${wave - 1} Clear!`, 'tank', true);
                safeSfx('fanfare');
                popups.push({ x: W / 2, y: H / 2 - 40, text: `🏆 WAVE ${wave}!`, color: '#fde047', life: 56 });
                spawnWave(wave);
            }

            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 0.7 * step; popups[i].life -= step;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'tank-best');
            updateHud();
        }

        function getTankCam() {
            const C3 = global.Cube3D;
            return C3 ? C3.makeTiltedCam(W, H, { screenCy: H * 0.54, depthBase: 2.9, tiltStrength: 0.62, scaleX: 0.88, tiltY: 0.74, heightScale: 1.0 }) : null;
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#fde047') {
            const C3 = global.Cube3D;
            const use3D = Boolean(C3 && C3.isEnabled('tank'));
            if (use3D) {
                const GPU = global.CubeGPU;
                if (GPU && GPU.beginScene) GPU.beginScene(ctx, W, H, { clear: '#020617' });
                C3.drawGradientRect(ctx, 0, 0, W, H, '#020617', '#0f172a');
                const cam = getTankCam();
                C3.drawBox(ctx, cam, 8, 8, W - 8, H - 8, -22, 0, '#1e293b', { top: '#c9a468', front: '#7a5a30', side: '#8a683a', stroke: '#5d4424', lw: 1.8 });
                for (let x = 40; x < W - 8; x += 40) {
                    const p0 = cam.project(x, 8, 0), p1 = cam.project(x, H - 8, 0);
                    C3.drawLine(ctx, p0.x, p0.y, p1.x, p1.y, 'rgba(90,60,25,0.10)', 1);
                }
                for (let y = 40; y < H - 8; y += 40) {
                    const p0 = cam.project(8, y, 0), p1 = cam.project(W - 8, y, 0);
                    C3.drawLine(ctx, p0.x, p0.y, p1.x, p1.y, 'rgba(90,60,25,0.10)', 1);
                }

                // Painter depth-sort Walls + Tanks + Pickups by bottom Y!
                const items = [];
                for (const w of WALLS) items.push({ kind: 'wall', y: w.y + w.h, w });
                for (const p of pickups) items.push({ kind: 'pick', y: p.y, p });
                for (const en of enemies) items.push({ kind: 'enemy', y: en.y, en });
                items.push({ kind: 'player', y: player.y });
                items.sort((a, b) => a.y - b.y);

                const tanks = [], realTank = global.CubeProps?.ready();
                const drawTank3D = (tx, ty, turrA, col, size, bodyA) => {
                    if (realTank) { tanks.push([tx, ty, turrA, bodyA, col, size]); return; }
                    const hs = size * 0.5;
                    C3.drawShadow(ctx, cam, tx, ty, hs * 1.2, hs, 0.42);
                    C3.drawBox(ctx, cam, tx - hs, ty - hs * 0.85, tx + hs, ty + hs * 0.85, 0, 14, '#1e293b', {
                        top: '#334155', front: '#0f172a', side: '#172033', stroke: col, lw: 1.4
                    });
                    C3.drawCylinder3D(ctx, cam, tx, ty, hs * 0.54, 14, 24, col, C3.shade(col, 0.62), '#0f172a');
                    const b0 = cam.project(tx, ty, 20);
                    const b1 = cam.project(tx + Math.cos(turrA) * size * 0.82, ty + Math.sin(turrA) * size * 0.82, 20);
                    C3.drawLine(ctx, b0.x, b0.y, b1.x, b1.y, '#0f172a', 8 * b0.s);
                    C3.drawLine(ctx, b0.x, b0.y, b1.x, b1.y, col, 5 * b0.s);
                };

                const pickIcons = [];
                for (const it of items) {
                    if (it.kind === 'wall') {
                        const w = it.w;
                        C3.drawBox(ctx, cam, w.x, w.y, w.x + w.w, w.y + w.h, 0, 32, '#334155', {
                            top: '#b9b4a6', front: '#8a8577', side: '#6d695d', stroke: '#4c493f', lw: 1.5
                        });
                    } else if (it.kind === 'pick') {
                        const pp = cam.project(it.p.x, it.p.y, 16);
                        C3.drawShadow(ctx, cam, it.p.x, it.p.y, 10, 8, 0.35);
                        pickIcons.push({ kind: it.p.kind, pp });
                    } else if (it.kind === 'enemy') {
                        const en = it.en;
                        drawTank3D(en.x, en.y, en.angle, en.isBoss ? '#facc15' : '#ef4444', en.isBoss ? 40 : 30, en.angle);
                        if (en.maxHp > 1) {
                            const hp = cam.project(en.x, en.y, 38);
                            C3.drawRect(ctx, hp.x - 18, hp.y, 36, 5, '#0f172a', null);
                            C3.drawRect(ctx, hp.x - 18, hp.y, 36 * (en.hp / en.maxHp), 5, '#ef4444', null);
                        }
                    } else if (player.invuln <= 0 || Math.floor(player.invuln * 16) % 2 === 0) {
                        const tSk = (global.CubeSkin && global.CubeSkin.isCustom()) ? global.CubeSkin.getPalette() : null;
                        drawTank3D(player.x, player.y, player.turret, tSk ? tSk.primary : '#22c55e', 34, player.angle);
                    }
                }
                for (const b of bullets) {
                    C3.drawShadow(ctx, cam, b.x, b.y, 5, 4, 0.3);
                    const bp = cam.project(b.x, b.y, 18);
                    const br = Math.max(3.5, 6 * bp.s);
                    C3.drawEllipse(ctx, bp.x, bp.y, br, br, b.fromPlayer ? '#fde047' : '#f43f5e', null);
                }
                if (GPU && GPU.endScene) GPU.endScene(ctx);
                for (const [tx, ty, turrA, bodyA, col, size] of tanks) { // real tanks: hull and tower turn on their own
                    const g0 = cam.project(tx, ty, 6), k = size * 1.55 * g0.s;
                    ctx.save(); ctx.translate(g0.x, g0.y); ctx.fillStyle = 'rgba(0,0,0,0.40)'; ctx.beginPath(); ctx.ellipse(3, 5, k * 0.52, k * 0.42, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.scale(1, 0.80); global.CubeProps?.draw(ctx, 'tank', 0, 0, k, { colors: [col], angle: (bodyA || 0) + Math.PI / 2 });
                    global.CubeProps?.draw(ctx, 'turret', 0, -5, k * 0.95, { colors: [col], angle: turrA + Math.PI / 2 }); ctx.restore();
                }

                for (const pi of pickIcons) {
                    ctx.font = `${Math.round(20 * pi.pp.s)}px sans-serif`; ctx.textAlign = 'center';
                    ctx.fillText(pi.kind === 'triple' ? '🔫' : '❤️', pi.pp.x, pi.pp.y + 6);
                }
                ctx.font = '900 15px Outfit, sans-serif'; ctx.textAlign = 'center';
                for (const pp of popups) {
                    const pr = cam.project(pp.x, pp.y, 34);
                    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4; ctx.strokeText(pp.text, pr.x, pr.y);
                    ctx.fillStyle = pp.color; ctx.fillText(pp.text, pr.x, pr.y);
                }
                if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
                return;
            }
            ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, W, H);
            ctx.strokeStyle = 'rgba(56,189,248,0.12)'; ctx.lineWidth = 1;
            for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
            for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, W - 8, H - 8);

            // Arena cover walls
            for (const w of WALLS) {
                ctx.fillStyle = '#334155'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.roundRect(w.x, w.y, w.w, w.h, 6); ctx.fill(); ctx.stroke();
            }

            // Pickups
            for (const p of pickups) {
                ctx.font = '20px sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(p.kind === 'triple' ? '🔫' : '❤️', p.x, p.y + 7);
            }

            // Bullets
            for (const b of bullets) {
                ctx.fillStyle = b.fromPlayer ? '#fde047' : '#f43f5e';
                ctx.beginPath(); ctx.arc(b.x, b.y, 5.5, 0, Math.PI * 2); ctx.fill();
            }

            // Draw Tank helper
            const drawTank = (x, y, bodyA, turrA, col, size) => {
                if (global.CubeProps?.draw(ctx, 'tank', x, y, size * 1.5, { colors: [col], angle: bodyA + Math.PI / 2 }) && global.CubeProps?.draw(ctx, 'turret', x, y, size * 1.45, { colors: [col], angle: turrA + Math.PI / 2 })) return;
                ctx.save(); ctx.translate(x, y); ctx.rotate(bodyA);
                ctx.fillStyle = '#1e293b'; ctx.strokeStyle = col; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.roundRect(-size / 2, -size / 2, size, size, 6); ctx.fill(); ctx.stroke();
                ctx.restore();
                ctx.save(); ctx.translate(x, y); ctx.rotate(turrA);
                ctx.fillStyle = col; ctx.fillRect(0, -4, size * 0.72, 8);
                ctx.beginPath(); ctx.arc(0, 0, size * 0.28, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            };

            for (const en of enemies) {
                drawTank(en.x, en.y, en.angle, en.angle, en.isBoss ? '#facc15' : '#ef4444', en.isBoss ? 40 : 30);
                if (en.maxHp > 1) {
                    ctx.fillStyle = '#0f172a'; ctx.fillRect(en.x - 18, en.y - 26, 36, 5);
                    ctx.fillStyle = '#ef4444'; ctx.fillRect(en.x - 18, en.y - 26, 36 * (en.hp / en.maxHp), 5);
                }
            }
            if (player.invuln <= 0 || Math.floor(player.invuln * 16) % 2 === 0) {
                const tSk2 = (global.CubeSkin && global.CubeSkin.isCustom()) ? global.CubeSkin.getPalette() : null;
                drawTank(player.x, player.y, player.angle, player.turret, tSk2 ? tSk2.primary : '#22c55e', 34);
            }

            ctx.font = '900 15px Outfit, sans-serif'; ctx.textAlign = 'center';
            for (const pp of popups) {
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4; ctx.strokeText(pp.text, pp.x, pp.y);
                ctx.fillStyle = pp.color; ctx.fillText(pp.text, pp.x, pp.y);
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
            player = { x: 95, y: H / 2, angle: 0, turret: 0, hp: 5, maxHp: 5, cd: 0, triple: 0, invuln: 0 };
            spawnWave(1); bullets = []; pickups = [];
            updateHud();
            draw('🛡️ CUBE TANK BATTLE!', 'WASD/Arrows to drive (or tap to aim & shoot!) • Bank shots off walls!', '#22c55e');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startTankGame(); return; }
            if (paused) { togglePauseTank(); return; }
            let pt = getCanvasPoint(canvas, e);
            if (global.Cube3D && global.Cube3D.isEnabled('tank')) pt = getTankCam().unproject(pt.x, pt.y);
            aimPt = pt;
            firePlayerShot(pt.x, pt.y);
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            let pt = getCanvasPoint(canvas, e);
            if (global.Cube3D && global.Cube3D.isEnabled('tank')) pt = getTankCam().unproject(pt.x, pt.y);
            aimPt = pt;
            if (e.pointerType === 'touch') {
                // Smoothly steer tank gently toward touch drag too
                const dx = pt.x - player.x, dy = pt.y - player.y;
                if (Math.hypot(dx, dy) > 45) {
                    const nx = player.x + (dx / Math.hypot(dx, dy)) * 2.5;
                    const ny = player.y + (dy / Math.hypot(dx, dy)) * 2.5;
                    if (!collidesWall(nx, player.y, 18)) player.x = nx;
                    if (!collidesWall(player.x, ny, 18)) player.y = ny;
                    player.angle = Math.atan2(dy, dx);
                }
            }
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('tank') || isTypingTarget(e)) return;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); keys.left = true; }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); keys.right = true; }
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); keys.up = true; }
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); keys.down = true; }
            if (e.key === ' ') { e.preventDefault(); if (!active) startTankGame(); else firePlayerShot(aimPt.x, aimPt.y); }
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = false;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.down = false;
        });

        global.startTankGame = startTankGame;
        global.togglePauseTank = togglePauseTank;
        if (global.Cube3D) global.Cube3D.mountToggle('tank', () => { if (!active) renderIdle(); else draw(); });
        registerGame('tank', {
            start: startTankGame,
            togglePause: togglePauseTank,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active,
            isPaused: () => paused,
            renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 34: 🏰 CUBE TOWER DEFENSE (WINDING-PATH 4-TOWER TD!)
    // Tap glowing pads to build & upgrade Blaster, Frost, Cannon & Tesla towers!
    // =========================================================================
    (function initTdGame() {
        const canvas = document.getElementById('canvas-td');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_td_best';
        const PATH = [
            { x: -20, y: 90 }, { x: 580, y: 90 }, { x: 580, y: 210 },
            { x: 140, y: 210 }, { x: 140, y: 330 }, { x: 660, y: 330 }
        ];
        const PADS = [
            { x: 140, y: 150 }, { x: 280, y: 150 }, { x: 420, y: 150 }, { x: 515, y: 150 },
            { x: 225, y: 270 }, { x: 360, y: 270 }, { x: 495, y: 270 }, { x: 645, y: 210 },
            { x: 310, y: 385 }, { x: 520, y: 385 }
        ];
        const TOWERS = [
            { id: 'blaster', icon: '🔫', name: 'Blaster', cost: 50, range: 135, dmg: 18, rate: 0.42, col: '#38bdf8' },
            { id: 'frost', icon: '❄️', name: 'Frost', cost: 65, range: 120, dmg: 9, rate: 0.72, col: '#67e8f9', slow: 1.8 },
            { id: 'cannon', icon: '💣', name: 'Cannon', cost: 85, range: 140, dmg: 38, rate: 1.05, col: '#f97316', splash: 54 },
            { id: 'tesla', icon: '⚡', name: 'Tesla', cost: 110, range: 130, dmg: 26, rate: 0.65, col: '#fde047', chain: 3 },
            { id: 'bazooka', icon: '🚀', name: 'Bazooka', cost: 200, range: 215, dmg: 145, rate: 1.25, col: '#ef4444', splash: 82, isRocket: true, bossBonus: 1.35 }
        ];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), wave = 1, gold = 140, lives = 15;
        let goldPulse = 0, lastGoldDelta = 0, goldDeltaTimer = 0, tdClock = 0;
        let selectedType = 0, shovelMode = false;
        let placed = [], creeps = [], shots = [], arcs = [], rewindArcs = [], shockwaves = [], popups = [], bursts = [];
        let toSpawn = 0, totalWaveSpawns = 0, spawnCd = 0, waveDelay = 2.0;
        let rewinderSlot = -1, rewinderSpawnedThisWave = false;

        function getWaveHpMult(w) {
            return Math.pow(1.26, Math.max(0, w - 1));
        }

        function getWaveGoldMult(w) {
            return Math.pow(1.24, Math.max(0, w - 1));
        }

        function toRomanRank(n) {
            const romans = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
            return n < romans.length ? romans[n] : String(n);
        }

        function getBossSpec(w, forceKind = '') {
            // HUGE escalating bosses matched to exponential infinite upgrades so EVERY wave is hard yet 100% possible!
            const mult = Math.pow(1.34, Math.max(0, w - 2)) * (1 + Math.max(0, w - 2) * 0.10);
            const spdBonus = Math.min(32, Math.max(0, w - 2) * 2.2);
            const goldMult = getWaveGoldMult(w);
            const mkNum = Math.max(1, Math.floor((w + 1) / 2));
            const mkTag = `MK ${toRomanRank(mkNum)}`;
            if (!forceKind && w % 5 === 0) {
                const superRank = Math.max(1, Math.floor(w / 5));
                const superMult = Math.pow(1.38, Math.max(0, w - 5)) * (1 + (superRank - 1) * 0.35);
                return {
                    tier: 4, isSuper5x5x5: true, bossRank: superRank,
                    name: `👹 SUPER 5×5×5 MK ${toRomanRank(superRank)}`,
                    size: Math.min(74, 62 + (superRank - 1) * 3),
                    hp: Math.round((8500 + w * 1900) * superMult),
                    spd: 26 + spdBonus * 0.65,
                    baseDmg: 10 + (superRank - 1) * 2,
                    reward: Math.round(360 * goldMult), scorePts: 2400 + w * 200, coins: 50 + (superRank - 1) * 15,
                    armorPct: Math.min(0.55, 0.24 + (superRank - 1) * 0.08),
                    slowResist: Math.min(0.82, 0.70 + (superRank - 1) * 0.04),
                    regenPct: Math.min(0.026, 0.016 + (superRank - 1) * 0.003),
                    enragePct: Math.min(0.40, 0.32 + (superRank - 1) * 0.02),
                    enrageBoost: Math.min(1.42, 1.30 + (superRank - 1) * 0.03),
                    empTargets: 2,
                    summonThresholds: superRank >= 2 ? [0.75, 0.50, 0.25] : [0.70, 0.40],
                    summonCount: Math.min(6, 3 + superRank),
                    aura: 'rgba(220, 38, 38, 0.48)', border: '#ef4444',
                    stickers: ['#dc2626', '#facc15', '#991b1b', '#f97316']
                };
            }
            if (forceKind === 'overlord' || (!forceKind && (w % 3 === 0 || (w >= 7 && w % 2 === 1)))) {
                return {
                    tier: 2, bossRank: mkNum,
                    name: `⚡ CYBER 7×7 OVERLORD ${mkTag}`,
                    size: Math.min(60, 48 + Math.floor(w / 4) * 2),
                    hp: Math.round((1550 + w * 540) * mult),
                    spd: 33 + spdBonus * 0.78,
                    baseDmg: 6 + Math.floor(w / 4),
                    reward: Math.round(165 * goldMult), scorePts: 720 + w * 60, coins: 20 + Math.floor(w / 4) * 5,
                    armorPct: Math.min(0.50, 0.18 + Math.max(0, w - 3) * 0.03),
                    slowResist: Math.min(0.76, 0.48 + Math.max(0, w - 3) * 0.025),
                    regenPct: Math.min(0.020, 0.010 + Math.max(0, w - 3) * 0.0015),
                    enragePct: 0.30,
                    enrageBoost: Math.min(1.38, 1.28 + Math.max(0, w - 3) * 0.02),
                    empTargets: 1,
                    summonThresholds: w >= 9 ? [0.65, 0.35] : [0.50],
                    summonCount: Math.min(5, 2 + Math.floor(w / 4)),
                    aura: 'rgba(168, 85, 247, 0.40)', border: '#c084fc',
                    stickers: ['#a855f7', '#ec4899', '#ef4444', '#fde047']
                };
            }
            if (forceKind === 'vanguard' || w >= 7 || (w >= 2 && w % 2 === 0)) {
                return {
                    tier: 1, bossRank: mkNum,
                    name: `${forceKind === 'vanguard' ? '👹 VANGUARD 5×5' : '👹 IRON 5×5 BOSS'} ${mkTag}`,
                    size: Math.min(54, 43 + Math.floor(w / 4) * 2),
                    hp: Math.round((850 + w * 380) * mult),
                    spd: 36 + spdBonus * 0.85,
                    baseDmg: 5 + Math.floor(w / 4),
                    reward: Math.round(120 * goldMult), scorePts: 420 + w * 45, coins: 14 + Math.floor(w / 4) * 3,
                    armorPct: Math.min(0.45, 0.12 + Math.max(0, w - 2) * 0.03),
                    slowResist: Math.min(0.68, 0.28 + Math.max(0, w - 2) * 0.03),
                    regenPct: w >= 4 ? Math.min(0.016, 0.008 + (w - 4) * 0.0015) : 0,
                    enragePct: w >= 4 ? 0.30 : 0,
                    enrageBoost: Math.min(1.35, 1.25 + Math.max(0, w - 4) * 0.02),
                    empTargets: w >= 8 ? 1 : 0,
                    summonThresholds: w >= 4 ? [0.50] : [],
                    summonCount: w >= 4 ? Math.min(4, 2 + Math.floor((w - 4) / 3)) : 0,
                    aura: 'rgba(239, 68, 68, 0.36)', border: '#f87171',
                    stickers: ['#dc2626', '#facc15', '#991b1b', '#f97316']
                };
            }
            return null;
        }

        function triggerBossEmp(boss) {
            const count = boss.empTargets || 0;
            if (count <= 0 || placed.length === 0) return;
            const nearby = placed
                .map(tw => ({ tw, d: Math.hypot(tw.x - boss.x, tw.y - boss.y) }))
                .filter(item => item.d <= 195 && (item.tw.empImmunityT || 0) <= 0)
                .sort((a, b) => a.d - b.d)
                .slice(0, count);
            if (nearby.length === 0) return;
            shockwaves.push({ x: boss.x, y: boss.y, r: 16, maxR: 195, life: 0.34, maxLife: 0.34, isEmp: true });
            for (const { tw } of nearby) {
                tw.stunT = Math.max(tw.stunT || 0, 1.0);
                tw.empImmunityT = 5.0; // Prevents permastun chains during multi-boss waves!
                spawnTdBurst(tw.x, tw.y, '#fde047', 10);
                popups.push({ x: tw.x, y: tw.y - 24, text: '⚡ EMP STUN!', color: '#fde047', life: 44 });
            }
        }

        function dealCreepDmg(c, rawDmg, bossBonus = 1, isRocket = false) {
            let dmg = (c.isBoss && bossBonus > 1) ? Math.round(rawDmg * bossBonus) : rawDmg;
            if (c.armorPct > 0) {
                // Bazooka rockets pierce 50% of Boss Armor!
                const effArmor = isRocket ? c.armorPct * 0.5 : c.armorPct;
                dmg = Math.max(1, Math.round(dmg * (1 - effArmor)));
            }
            c.hp -= dmg;
        }

        function syncShovelBtn() {
            const btn = document.getElementById('btn-td-shovel');
            if (!btn) return;
            btn.setAttribute('aria-pressed', shovelMode ? 'true' : 'false');
            btn.textContent = shovelMode ? '🪓 Shovel ON' : '🪓 Shovel';
            btn.style.borderColor = shovelMode ? '#ef4444' : '';
            btn.style.background = shovelMode ? 'rgba(220, 38, 38, 0.85)' : '';
        }

        function toggleTdShovel(forceVal = null) {
            shovelMode = forceVal !== null ? Boolean(forceVal) : !shovelMode;
            syncShovelBtn();
            if (active && !paused) safeSfx('slice');
        }

        function getUpgradeCost(lv) {
            return Math.max(50, Math.round((55 * Math.pow(1.32, Math.max(0, lv - 1))) / 5) * 5);
        }

        function spawnTdBurst(x, y, col, n = 16) {
            for (let i = 0; i < n; i++) {
                const a = Math.random() * Math.PI * 2;
                const s = 1.8 + Math.random() * 5.2;
                bursts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 3 + Math.random() * 5, col, life: 24 + Math.random() * 14 });
            }
            if (bursts.length > 90) bursts.splice(0, bursts.length - 90);
        }

        function changeGold(delta) {
            gold = Math.max(0, gold + delta);
            lastGoldDelta = delta;
            goldDeltaTimer = 0.95;
            goldPulse = 1.0;
        }

        function updateHud() {
            setElText('td-score', score);
            setElText('td-wave', wave);
            setElText('td-gold', gold);
            setElText('td-lives', lives);
            setElText('td-best', best);
        }

        function queueWave(w) {
            totalWaveSpawns = Math.min(82, 6 + w * 3 + Math.floor(w * w * 0.35));
            toSpawn = totalWaveSpawns;
            spawnCd = 0.42;
            // Exactly ONE ⏪ Rewind Cube per wave, guaranteed never to collide with Boss spawn slots!
            rewinderSpawnedThisWave = false;
            const bossSlots = new Set([0]);
            if (w >= 12) {
                bossSlots.add(Math.floor((totalWaveSpawns * 2) / 3));
                bossSlots.add(Math.floor(totalWaveSpawns / 3));
            } else if (w >= 10) {
                bossSlots.add(Math.floor(totalWaveSpawns / 2));
            }
            let rSlot = Math.max(1, Math.floor(totalWaveSpawns * 0.42));
            while (bossSlots.has(rSlot) && rSlot > 1) rSlot--;
            if (bossSlots.has(rSlot)) rSlot = 1;
            rewinderSlot = rSlot;

            const multTxt = getWaveHpMult(w).toFixed(1);
            if (w % 5 === 0) popups.push({ x: W / 2, y: 145, text: `🚨 WAVE ${w}: 👹 SUPER 5×5×5 MONSTER MK ${toRomanRank(Math.floor(w / 5))}!! 🚨`, color: '#ef4444', life: 92 });
            else if (w === 3) popups.push({ x: W / 2, y: 145, text: `⚠️ WAVE 3 (x${multTxt}): 🛡️ ARMORED BRUTES!`, color: '#60a5fa', life: 74 });
            else if (w === 6) popups.push({ x: W / 2, y: 145, text: `⚠️ WAVE 6 (x${multTxt}): ⚡ HYPER RUSHERS!`, color: '#f472b6', life: 74 });
            else if (w === 8) popups.push({ x: W / 2, y: 145, text: `⚠️ WAVE 8 (x${multTxt}): 🔥 REGEN MAGMA CUBES!`, color: '#fb923c', life: 74 });
            else if (w === 10) popups.push({ x: W / 2, y: 145, text: `💀 WAVE 10 (x${multTxt}): DOUBLE-BOSS NIGHTMARE!`, color: '#ef4444', life: 80 });
            else if (w >= 12) popups.push({ x: W / 2, y: 145, text: `💀 WAVE ${w} (x${multTxt}): TRIPLE-BOSS APOCALYPSE!`, color: '#ef4444', life: 80 });
            else if (w >= 2) popups.push({ x: W / 2, y: 145, text: `🔥 WAVE ${w} — HARDER! (DIFFICULTY x${multTxt})`, color: '#fde047', life: 64 });
        }

        function startTdGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('td');
            active = true; paused = false;
            score = 0; wave = 1; gold = 140; lives = 15; selectedType = 0; shovelMode = false;
            syncShovelBtn();
            goldPulse = 0; lastGoldDelta = 0; goldDeltaTimer = 0; tdClock = 0;
            placed = []; creeps = []; shots = []; arcs = []; rewindArcs = []; shockwaves = []; popups = []; bursts = [];
            waveDelay = 0;
            queueWave(1);
            const pBtn = document.getElementById('btn-td-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseTd() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-td-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ TOWER DEFENSE PAUSED', 'Press P or Resume to defend your Cube Base!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            tdClock += dt;
            if (goldPulse > 0) goldPulse = Math.max(0, goldPulse - dt * 4.5);
            if (goldDeltaTimer > 0) goldDeltaTimer = Math.max(0, goldDeltaTimer - dt);
            if (toSpawn > 0) {
                spawnCd -= dt;
                if (spawnCd <= 0) {
                    toSpawn--;
                    spawnCd = Math.max(0.14, 0.88 - wave * 0.06);
                    const isTripleFirst = wave >= 12 && toSpawn === Math.floor((totalWaveSpawns * 2) / 3);
                    const isTripleMid = wave >= 12 && toSpawn === Math.floor(totalWaveSpawns / 3);
                    const isDoubleMid = wave >= 10 && wave < 12 && toSpawn === Math.floor(totalWaveSpawns / 2);
                    const bossSpec = (toSpawn === 0) ? getBossSpec(wave, '')
                        : (isTripleMid ? getBossSpec(wave, 'overlord')
                        : ((isTripleFirst || isDoubleMid) ? getBossSpec(wave, 'vanguard') : null));
                    if (bossSpec) {
                        creeps.push({
                            x: PATH[0].x, y: PATH[0].y, wp: 1,
                            hp: bossSpec.hp, maxHp: bossSpec.hp,
                            spd: bossSpec.spd, slowT: 0,
                            isBoss: true, isFast: false,
                            isSuper5x5x5: !!bossSpec.isSuper5x5x5,
                            enragePct: bossSpec.enragePct || 0,
                            enrageBoost: bossSpec.enrageBoost || 1.35,
                            empTargets: bossSpec.empTargets || 0,
                            enraged: false,
                            bossTier: bossSpec.tier,
                            bossRank: bossSpec.bossRank || 1,
                            bossName: bossSpec.name,
                            size: bossSpec.size,
                            baseDmg: bossSpec.baseDmg,
                            reward: bossSpec.reward,
                            scorePts: bossSpec.scorePts,
                            coins: bossSpec.coins,
                            armorPct: bossSpec.armorPct || 0,
                            slowResist: bossSpec.slowResist,
                            regenPct: bossSpec.regenPct || 0,
                            aura: bossSpec.aura,
                            border: bossSpec.border,
                            stickers: bossSpec.stickers,
                            summonThresholds: bossSpec.summonThresholds.slice(),
                            summonCount: bossSpec.summonCount
                        });
                        safeSfx('warning');
                        const armTag = bossSpec.armorPct > 0 ? ` (🛡️${Math.round(bossSpec.armorPct * 100)}% ARMOR)` : '';
                        popups.push({ x: W / 2, y: 120, text: `⚠️ ${bossSpec.name}${armTag} INCOMING!`, color: bossSpec.border, life: 74 });
                    } else if (!rewinderSpawnedThisWave && (toSpawn === rewinderSlot || toSpawn === 1)) {
                        // Exactly ONE ⏪ REWIND CUBE per wave: zaps nearby upgraded towers back down 1 level!
                        rewinderSpawnedThisWave = true;
                        const hpMult = getWaveHpMult(wave);
                        const goldMult = getWaveGoldMult(wave);
                        const baseSpd = 64 + Math.min(58, (wave - 1) * 3.5);
                        const rHp = Math.round((75 + wave * 16) * hpMult);
                        creeps.push({
                            x: PATH[0].x, y: PATH[0].y, wp: 1,
                            hp: rHp, maxHp: rHp, spd: baseSpd * 0.86, slowT: 0,
                            isBoss: false, isRewinder: true,
                            rewindCd: 1.1, zappedPads: [],
                            size: 28, baseDmg: 2, reward: Math.round(38 * goldMult),
                            scorePts: 55 + wave * 5, coins: 2,
                            armorPct: 0, slowResist: 0.25, regenPct: 0,
                            stickers: ['#a855f7', '#38bdf8', '#c084fc', '#e879f9'],
                            border: '#e879f9'
                        });
                        safeSfx('warning');
                        popups.push({ x: W / 2, y: 124, text: '⏪ REWIND CUBE! Stop it before it lowers Weapon Levels!', color: '#e879f9', life: 72 });
                    } else {
                        const hpMult = getWaveHpMult(wave);
                        const goldMult = getWaveGoldMult(wave);
                        const baseSpd = 64 + Math.min(58, (wave - 1) * 3.5);
                        const isRegen = wave >= 8 && toSpawn % 6 === 1;
                        const isHyper = !isRegen && wave >= 6 && toSpawn % 5 === 2;
                        const isArmored = !isRegen && !isHyper && wave >= 3 && toSpawn % 4 === 1;
                        const isFast = !isRegen && !isHyper && !isArmored && wave >= 2 && toSpawn % 4 === 0;

                        let hp = Math.round((44 + wave * 10) * hpMult);
                        let spd = baseSpd;
                        let size = 24, baseDmg = 1, reward = Math.round(16 * goldMult), slowResist = 0, regenPct = 0, stickers = null, border = '#0f172a';
                        if (isRegen) {
                            hp = Math.round(hp * 2.0);
                            spd = baseSpd * 0.94;
                            size = 27; baseDmg = 2; reward = Math.round(28 * goldMult); regenPct = 0.025;
                            stickers = ['#fb923c', '#ef4444', '#facc15', '#dc2626'];
                            border = '#fb923c';
                        } else if (isHyper) {
                            hp = Math.round(hp * 0.78);
                            spd = Math.min(158, baseSpd * 1.40);
                            size = 20; baseDmg = 1; reward = Math.round(22 * goldMult); slowResist = 0.22;
                            stickers = ['#f472b6', '#ec4899', '#fde047', '#f472b6'];
                            border = '#f472b6';
                        } else if (isArmored) {
                            hp = Math.round(hp * 2.4);
                            spd = baseSpd * 0.76;
                            size = 28; baseDmg = 2; reward = Math.round(26 * goldMult); slowResist = 0.2;
                            stickers = ['#3b82f6', '#1d4ed8', '#94a3b8', '#60a5fa'];
                            border = '#93c5fd';
                        } else if (isFast) {
                            hp = Math.round(hp * 0.62);
                            spd = Math.min(148, baseSpd * 1.28);
                            size = 20;
                        }
                        creeps.push({
                            x: PATH[0].x, y: PATH[0].y, wp: 1,
                            hp, maxHp: hp, spd, slowT: 0,
                            isBoss: false, isFast, isArmored, isHyper, isRegen,
                            size, baseDmg, reward, scorePts: 15 + wave * 2,
                            coins: 0, armorPct: 0, slowResist, regenPct, stickers, border
                        });
                    }
                }
            } else if (creeps.length === 0) {
                waveDelay += dt;
                if (waveDelay >= 1.8) {
                    waveDelay = 0;
                    score += wave * 45;
                    changeGold(Math.round((45 + wave * 10) * getWaveGoldMult(wave)));
                    const g = safeCoins(4 + Math.floor(wave / 3), `TD Wave ${wave} Clear!`, 'td', true);
                    popups.push({ x: W / 2, y: 170, text: `🏆 WAVE ${wave} CLEAR! +${g || 4}💰`, color: '#4ade80', life: 54 });
                    safeSfx('fanfare');
                    wave++;
                    queueWave(wave);
                }
            }

            // Move creeps, run Rewind Cube de-level beam, regenerate HP, & trigger Boss Enrage / Minion summons!
            for (let i = creeps.length - 1; i >= 0; i--) {
                const c = creeps[i];
                if (c.slowT > 0) c.slowT = Math.max(0, c.slowT - dt);
                if (c.regenPct > 0 && c.hp > 0 && c.hp < c.maxHp) {
                    c.hp = Math.min(c.maxHp, c.hp + c.maxHp * c.regenPct * dt);
                }
                if (c.isBoss && c.enragePct > 0 && !c.enraged && c.hp > 0 && (c.hp / c.maxHp) <= c.enragePct) {
                    c.enraged = true;
                    c.spd *= (c.enrageBoost || 1.45);
                    if (c.isSuper5x5x5) {
                        // Emergency 8% Shield Surge heal when the Super 5x5x5 Monster enrages!
                        c.hp = Math.min(c.maxHp, c.hp + Math.round(c.maxHp * 0.08));
                    }
                    triggerBossEmp(c);
                    safeSfx('warning');
                    spawnTdBurst(c.x, c.y, '#ef4444', 26);
                    const rageTxt = c.isSuper5x5x5 ? `🔥 ${c.bossName} ENRAGED + SHIELD SURGE!! 🔥` : `🔥 ${c.bossName} ENRAGED!!`;
                    popups.push({ x: W / 2, y: 118, text: rageTxt, color: '#f97316', life: 76 });
                }
                if (c.isRewinder && c.hp > 0) {
                    c.rewindCd -= dt;
                    if (c.rewindCd <= 0) {
                        // Find closest upgraded (Lv >= 2) tower within 155px not yet zapped by this Rewind Cube
                        let bestTw = null, bestDist = 155;
                        for (const tw of placed) {
                            if (tw.lv <= 1) continue;
                            if (c.zappedPads && c.zappedPads.includes(tw.padIdx)) continue;
                            const distTw = Math.hypot(tw.x - c.x, tw.y - c.y);
                            if (distTw <= bestDist) {
                                bestDist = distTw;
                                bestTw = tw;
                            }
                        }
                        if (bestTw) {
                            const prevLv = bestTw.lv;
                            bestTw.lv = Math.max(1, bestTw.lv - 1);
                            const prevUpCost = getUpgradeCost(bestTw.lv);
                            bestTw.invested = Math.max(TOWERS[bestTw.typeIdx].cost, (bestTw.invested || TOWERS[bestTw.typeIdx].cost) - prevUpCost);
                            bestTw.rewindFlash = 0.9;
                            if (!c.zappedPads) c.zappedPads = [];
                            c.zappedPads.push(bestTw.padIdx);
                            rewindArcs.push({ x1: c.x, y1: c.y, x2: bestTw.x, y2: bestTw.y, life: 0.45, maxLife: 0.45 });
                            spawnTdBurst(bestTw.x, bestTw.y, '#e879f9', 16);
                            safeSfx('warning');
                            popups.push({ x: bestTw.x, y: bestTw.y - 26, text: `⏪ LV ${prevLv} → LV ${bestTw.lv}!`, color: '#e879f9', life: 64 });
                            c.rewindCd = 2.4;
                        } else {
                            c.rewindCd = 0.25;
                        }
                    }
                }
                if (c.isBoss && c.summonThresholds && c.summonThresholds.length > 0 && c.hp > 0) {
                    const ratio = c.hp / c.maxHp;
                    if (ratio <= c.summonThresholds[0]) {
                        c.summonThresholds.shift();
                        const minHp = Math.round((45 + wave * 14) * getWaveHpMult(wave) * 0.90);
                        for (let m = 0; m < c.summonCount; m++) {
                            creeps.push({
                                x: c.x + (Math.random() - 0.5) * 18, y: c.y + (Math.random() - 0.5) * 18, wp: c.wp,
                                hp: minHp, maxHp: minHp, spd: 102 + Math.min(62, wave * 4), slowT: 0,
                                isBoss: false, isFast: true, size: 19, baseDmg: 1,
                                reward: 14, scorePts: 16, coins: 0, armorPct: 0.10, slowResist: 0.2, regenPct: 0
                            });
                        }
                        triggerBossEmp(c);
                        safeSfx('warning');
                        spawnTdBurst(c.x, c.y, c.border || '#fde047', 14);
                        popups.push({ x: c.x, y: c.y - 34, text: `👾 BOSS SUMMONED MINIONS!`, color: '#f472b6', life: 48 });
                    }
                }
                const tgt = PATH[c.wp];
                const dx = tgt.x - c.x, dy = tgt.y - c.y;
                const d = Math.hypot(dx, dy);
                const slowFactor = c.slowT > 0 ? (0.5 + (c.slowResist || 0) * 0.5) : 1;
                const spd = c.spd * slowFactor;
                if (d <= spd * dt + 2) {
                    c.x = tgt.x; c.y = tgt.y; c.wp++;
                    if (c.wp >= PATH.length) {
                        creeps.splice(i, 1);
                        lives -= (c.baseDmg || (c.isBoss ? 4 : 1));
                        safeSfx(c.isBoss ? 'explosion' : 'bonk');
                        if (lives <= 0) {
                            lives = 0; active = false;
                            if (raf) cancelAnimationFrame(raf);
                            best = saveBestScore(BEST_KEY, score, 'td-best');
                            const b = Math.floor(score / 50);
                            if (b > 0) safeCoins(b, 'Cube Tower Defense!', 'td', false);
                            safeSfx('crash');
                            updateHud();
                            draw('🏰 BASE BREACHED!', `Survived to Wave ${wave} • Score: ${score}`, '#f87171');
                            return;
                        }
                    }
                } else {
                    c.x += (dx / d) * spd * dt;
                    c.y += (dy / d) * spd * dt;
                }
            }

            // Towers fire (EXPONENTIAL INFINITE upgrade scaling so every wave is possible!)
            for (const tw of placed) {
                if (tw.rewindFlash > 0) tw.rewindFlash = Math.max(0, tw.rewindFlash - dt);
                if (tw.empImmunityT > 0) tw.empImmunityT = Math.max(0, tw.empImmunityT - dt);
                if (tw.stunT > 0) { tw.stunT = Math.max(0, tw.stunT - dt); continue; }
                tw.cd -= dt;
                if (tw.cd > 0) continue;
                const cfg = TOWERS[tw.typeIdx];
                const rng = Math.min(350, cfg.range + (tw.lv - 1) * 14);
                const dmg = Math.round(cfg.dmg * Math.pow(1.42, tw.lv - 1));
                let target = null, bestProg = -1;
                for (const c of creeps) {
                    if (Math.hypot(c.x - tw.x, c.y - tw.y) <= rng && c.wp > bestProg) {
                        bestProg = c.wp; target = c;
                    }
                }
                if (!target) continue;
                tw.cd = Math.max(0.10, cfg.rate * Math.pow(0.91, tw.lv - 1));
                if (cfg.chain) {
                    // Instant chain lightning (gains extra chain targets every 2 levels!)
                    const maxChain = cfg.chain + Math.floor((tw.lv - 1) / 2);
                    let hits = [target];
                    for (const c of creeps) {
                        if (hits.length >= maxChain) break;
                        if (c !== target && Math.hypot(c.x - target.x, c.y - target.y) < 125) hits.push(c);
                    }
                    let px = tw.x, py = tw.y;
                    for (const h of hits) {
                        dealCreepDmg(h, dmg);
                        arcs.push({ x1: px, y1: py, x2: h.x, y2: h.y, life: 0.16 });
                        px = h.x; py = h.y;
                    }
                    safeSfx('laser');
                } else {
                    const splashR = cfg.splash ? Math.min(cfg.isRocket ? 165 : 130, cfg.splash + (tw.lv - 1) * (cfg.isRocket ? 8 : 6)) : 0;
                    const slowDur = cfg.slow ? Math.min(4.0, cfg.slow + (tw.lv - 1) * 0.25) : 0;
                    shots.push({
                        x: tw.x, y: tw.y, target, dmg, splash: splashR, slow: slowDur,
                        col: cfg.col, isRocket: !!cfg.isRocket, bossBonus: cfg.bossBonus || 1,
                        angle: Math.atan2(target.y - tw.y, target.x - tw.x)
                    });
                    safeSfx(cfg.isRocket ? 'turbo' : 'score');
                }
            }

            // Update projectiles (including homing Bazooka Rockets with massive shockwave blasts!)
            for (let i = shots.length - 1; i >= 0; i--) {
                const s = shots[i];
                if (!creeps.includes(s.target)) { shots.splice(i, 1); continue; }
                const dx = s.target.x - s.x, dy = s.target.y - s.y;
                const d = Math.hypot(dx, dy);
                s.angle = Math.atan2(dy, dx);
                if (d < (s.isRocket ? 18 : 14)) {
                    if (s.splash) {
                        for (const c of creeps) {
                            if (Math.hypot(c.x - s.target.x, c.y - s.target.y) <= s.splash) {
                                dealCreepDmg(c, s.dmg, s.bossBonus || 1, !!s.isRocket);
                            }
                        }
                        if (s.isRocket) {
                            shockwaves.push({ x: s.target.x, y: s.target.y, r: 14, maxR: s.splash, life: 0.28, maxLife: 0.28 });
                            spawnTdBurst(s.target.x, s.target.y, '#f97316', 16);
                            spawnTdBurst(s.target.x, s.target.y, '#fde047', 10);
                        }
                        safeSfx('explosion');
                    } else {
                        dealCreepDmg(s.target, s.dmg, s.bossBonus || 1);
                        if (s.slow) s.target.slowT = Math.max(s.target.slowT, s.slow);
                    }
                    shots.splice(i, 1);
                } else {
                    const spd = s.isRocket ? 375 : 420;
                    s.x += (dx / d) * spd * dt;
                    s.y += (dy / d) * spd * dt;
                }
            }

            // Reap dead creeps & celebrate Big Boss / Rewind Cube kills!
            for (let i = creeps.length - 1; i >= 0; i--) {
                if (creeps[i].hp <= 0) {
                    const c = creeps[i];
                    changeGold(c.reward);
                    score += (c.scorePts || (c.isBoss ? 250 : 15));
                    if (c.isBoss) {
                        const g = safeCoins(c.coins || 10, `${c.bossName || 'Big Boss'} Defeated!`, 'td', false);
                        safeSfx('explosion');
                        safeSfx('fanfare');
                        if (c.bossTier >= 3) safeConfetti(28);
                        spawnTdBurst(c.x, c.y, c.border || '#fde047', 26);
                        popups.push({ x: Math.max(120, Math.min(W - 120, c.x)), y: Math.max(90, c.y - 24), text: `💥 BOSS DOWN! +$${c.reward} (+${g || c.coins}💰)`, color: '#fde047', life: 68 });
                    } else if (c.isRewinder) {
                        const g = safeCoins(c.coins || 2, 'Stopped Rewind Cube!', 'td', true);
                        spawnTdBurst(c.x, c.y, '#e879f9', 18);
                        popups.push({ x: c.x, y: c.y - 16, text: `⏪ STOPPED! +$${c.reward} (+${g || 2}💰)`, color: '#e879f9', life: 48 });
                    } else {
                        popups.push({ x: c.x, y: c.y - 12, text: `+$${c.reward}`, color: '#fde047', life: 28 });
                    }
                    creeps.splice(i, 1);
                }
            }

            for (let i = bursts.length - 1; i >= 0; i--) {
                const pt = bursts[i];
                pt.x += pt.vx * dt * 60; pt.y += pt.vy * dt * 60; pt.life -= dt * 60;
                if (pt.life <= 0) bursts.splice(i, 1);
            }
            for (let i = shockwaves.length - 1; i >= 0; i--) {
                const sw = shockwaves[i];
                sw.life -= dt;
                sw.r = sw.maxR * (1 - Math.max(0, sw.life / sw.maxLife));
                if (sw.life <= 0) shockwaves.splice(i, 1);
            }
            for (let i = arcs.length - 1; i >= 0; i--) {
                arcs[i].life -= dt; if (arcs[i].life <= 0) arcs.splice(i, 1);
            }
            for (let i = rewindArcs.length - 1; i >= 0; i--) {
                rewindArcs[i].life -= dt; if (rewindArcs[i].life <= 0) rewindArcs.splice(i, 1);
            }
            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 0.7 * dt * 60; popups[i].life -= dt * 60;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'td-best');
            updateHud();
        }

        let wood = null; // trees where no road and no building place is
        function woods() {
            if (wood) return wood; wood = [];
            const off = (x, y) => { let d = 1e9; for (let i = 1; i < PATH.length; i++) { const a = PATH[i - 1], b = PATH[i], lx = b.x - a.x, ly = b.y - a.y, t = Math.max(0, Math.min(1, ((x - a.x) * lx + (y - a.y) * ly) / (lx * lx + ly * ly || 1))); d = Math.min(d, Math.hypot(a.x + lx * t - x, a.y + ly * t - y)); } return d; };
            for (let y = 40; y < 400; y += 30) for (let x = 34; x < W - 24; x += 34) { const h = Math.abs(Math.sin(x * 12.9 + y * 78.2) * 43758.5) % 1, px = x + h * 18, py = y + (h * 7 % 1) * 12; if (h < 0.34 && off(px, py) > 46 && PADS.every(p => Math.hypot(p.x - px, p.y - py) > 48) && Math.hypot(672 - px, 342 - py) > 80) wood.push([px, py, 40 + Math.floor(h * 60)]); }
            return wood;
        }

        function getTdCam() {
            const C3 = global.Cube3D;
            return C3 ? C3.makeTiltedCam(W, 412, {
                cx: W * 0.5, cy: 206, halfW: W * 0.5, halfH: 206,
                screenCx: W * 0.5, screenCy: 224, depthBase: 2.95, tiltStrength: 0.60,
                scaleX: 0.90, tiltY: 0.78, heightScale: 1.0
            }) : null;
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#fde047') {
            const C3 = global.Cube3D;
            const use3D = Boolean(C3 && C3.isEnabled('td'));
            let activeBoss = null;

            if (use3D) {
                const GPU = global.CubeGPU;
                if (GPU && GPU.beginScene) GPU.beginScene(ctx, W, H, { clear: '#020617' });
                C3.drawGradientRect(ctx, 0, 0, W, 412, '#020617', '#0f172a');
                const cam = getTdCam();

                // Raised 3D Fortress Battlefield Terrain Slab!
                C3.drawBox(ctx, cam, 12, 14, W - 12, 404, -22, 0, '#14532d', {
                    top: '#4f9a3b', front: '#6b4826', side: '#5a3c1f', stroke: '#2f5f22', lw: 1.5
                });
                // Winding 3D Perspective Neon Road (GPU-batched!)
                let prevRp = cam.project(Math.max(24, PATH[0].x), PATH[0].y, 1);
                const roadTop = [];
                for (let i = 1; i < PATH.length; i++) {
                    const rp = cam.project(PATH[i].x, PATH[i].y, 1);
                    // a little longer at both ends, so the corners are closed
                    const A = PATH[i - 1], B = PATH[i], ln = Math.hypot(B.x - A.x, B.y - A.y) || 1, ux = (B.x - A.x) / ln, uy = (B.y - A.y) / ln, up = uy ? 27 : 20;
                    const far = (k) => [cam.project(Math.max(20, A.x - ux * k), A.y - uy * k, 1), cam.project(B.x + ux * k, B.y + uy * k, 1)];
                    const [w0, w1] = far(up); C3.drawLine(ctx, w0.x, w0.y, w1.x, w1.y, '#7a5c36', 40);
                    roadTop.push(far(up - 5));
                    prevRp = rp;
                }

                for (const [q0, q1] of roadTop) { C3.drawLine(ctx, q0.x, q0.y, q1.x, q1.y, '#c9a873', 32); }
                // 3D Base Fortress Castle at PATH end!
                C3.drawBox(ctx, cam, 650, 320, 694, 364, 0, 44, '#64748b', { top: '#94a3b8', front: '#475569', side: '#334155', stroke: '#38bdf8' });
                const fortP = cam.project(672, 342, 52);

                // Empty glowing 3D Build Pads
                const emptyPadLabels = [];
                for (let i = 0; i < PADS.length; i++) {
                    const pad = PADS[i];
                    if (placed.some(t => t.padIdx === i)) continue;
                    C3.drawCylinder3D(ctx, cam, pad.x, pad.y, 18, 0, 5, '#b8bec9', '#7b8392', '#eef2f8');
                    emptyPadLabels.push(cam.project(pad.x, pad.y, 6));
                }

                // Painter depth-sort ALL 3D Towers + 3D Creeps & Bosses by world Y!
                const ents = [];
                for (const tw of placed) ents.push({ kind: 'tower', y: tw.y, tw });
                for (const c of creeps) {
                    if (c.isBoss && (!activeBoss || (c.bossTier || 0) >= (activeBoss.bossTier || 0))) activeBoss = c;
                    ents.push({ kind: 'creep', y: c.y, c });
                }
                ents.sort((a, b) => a.y - b.y);

                const tdLabels = [];
                for (const e of ents) {
                    if (e.kind === 'tower') {
                        const tw = e.tw;
                        const cfg = TOWERS[tw.typeIdx];
                        const nextCost = getUpgradeCost(tw.lv);
                        const canUp = gold >= nextCost;
                        const refundVal = Math.round((tw.invested || cfg.cost) * 0.70);
                        const tH = Math.min(58, 24 + tw.lv * 4);
                        const col = shovelMode ? '#dc2626' : (tw.lv >= 10 ? '#00f0ff' : (tw.lv >= 6 ? '#fb923c' : cfg.col));
                        C3.drawCylinder3D(ctx, cam, tw.x, tw.y, 21, 0, 8, '#1e293b', '#0f172a', col);
                        C3.drawBox(ctx, cam, tw.x - 13, tw.y - 13, tw.x + 13, tw.y + 13, 8, 8 + tH, col, {
                            top: C3.shade(col, 1.2), front: col, side: C3.shade(col, 0.65), stroke: '#0f172a'
                        });
                        tdLabels.push({ kind: 'tower', tw, cfg, nextCost, canUp, refundVal, topP: cam.project(tw.x, tw.y, 12 + tH), baseP: cam.project(tw.x, tw.y + 22, 0) });
                    } else {
                        const c = e.c;
                        const sz = c.size || (c.isBoss ? 44 : (c.isFast ? 20 : 24));
                        const h = c.isSuper5x5x5 ? 58 : (c.isBoss ? 44 : (c.isFast ? 18 : 24));
                        const pal = c.slowT > 0 ? ['#67e8f9', '#38bdf8', '#ffffff', '#67e8f9']
                            : (c.isSuper5x5x5 ? ['#dc2626', '#991b1b', '#f97316', '#facc15', '#7f1d1d']
                            : (c.stickers || (c.isBoss ? ['#facc15', '#ef4444', '#facc15', '#ef4444'] : ['#ef4444', '#f97316', '#dc2626', '#facc15'])));
                        C3.drawRubikCube3D(ctx, cam, c.x, c.y, 2, sz * 0.92, {
                            height: h, grid: c.isSuper5x5x5 ? 5 : 3,
                            topColors: pal, frontColors: pal,
                            outline: c.isSuper5x5x5 ? (c.enraged ? '#fde047' : '#ef4444') : (c.border || '#0f172a')
                        });
                        const tp = cam.project(c.x, c.y, h + 10);
                        const bw = c.isSuper5x5x5 ? 58 : (c.isBoss ? 46 : 30);
                        C3.drawRect(ctx, tp.x - bw / 2, tp.y - 3, bw, 5, '#0f172a', null);
                        C3.drawRect(ctx, tp.x - bw / 2, tp.y - 3, bw * Math.max(0, c.hp / c.maxHp), 5, c.isSuper5x5x5 ? (c.enraged ? '#fde047' : '#ef4444') : (c.isRewinder ? '#e879f9' : '#4ade80'), null);
                        if (c.isBoss || c.isRewinder) tdLabels.push({ kind: 'creep', c, tp });
                    }
                }

                // 3D Shockwaves, Bursts, Rockets, Shots & Beams (all GPU-batched!)
                for (const sw of shockwaves) {
                    const sp = cam.project(sw.x, sw.y, 6);
                    const prevA = ctx.globalAlpha;
                    ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife) * 0.72;
                    C3.drawEllipse(ctx, sp.x, sp.y, sw.r * sp.sx, sw.r * sp.sy, sw.isEmp ? 'rgba(168, 85, 247, 0.24)' : 'rgba(249, 115, 22, 0.35)', sw.isEmp ? '#38bdf8' : '#fde047', 3.5);
                    ctx.globalAlpha = prevA;
                }
                for (const pt of bursts) {
                    const bp = cam.project(pt.x, pt.y, 20);
                    C3.drawRect(ctx, bp.x - pt.r / 2, bp.y - pt.r / 2, pt.r, pt.r, pt.col, null);
                }
                for (const s of shots) {
                    const sp = cam.project(s.x, s.y, s.isRocket ? 34 : 24);
                    const sr = s.isRocket ? 7 * sp.s : 5 * sp.s;
                    C3.drawEllipse(ctx, sp.x, sp.y, sr, sr, s.isRocket ? '#fb923c' : s.col, null);
                    if (s.isRocket) C3.drawEllipse(ctx, sp.x, sp.y, 3.5 * sp.s, 3.5 * sp.s, '#fef08a', null);
                }
                for (const a of arcs) {
                    const p1 = cam.project(a.x1, a.y1, 30), p2 = cam.project(a.x2, a.y2, 22);
                    const mx = (p1.x + p2.x) / 2 + (Math.random() - 0.5) * 14, my = (p1.y + p2.y) / 2 + (Math.random() - 0.5) * 14;
                    C3.drawLine(ctx, p1.x, p1.y, mx, my, '#fde047', 3);
                    C3.drawLine(ctx, mx, my, p2.x, p2.y, '#fde047', 3);
                }
                // ⚡ Flush entire 3D Tower Defense scene in 1 WebGL GPU draw call!
                if (GPU && GPU.endScene) GPU.endScene(ctx);

                // Crisp 2D icons & level/cost labels
                ctx.textAlign = 'center';
                ctx.font = '46px sans-serif'; ctx.fillText('🏰', fortP.x, fortP.y + 16);
                if (global.CubeProps?.ready()) for (const [tx, ty, s] of woods()) { const q = cam.project(tx, ty, 0); global.CubeProps.draw(ctx, s % 2 ? 'tree' : 'pine', q.x, q.y - s * 0.42 * q.s, s * q.s, { shadow: 0.46 }); }
                ctx.fillStyle = '#1d4ed8'; ctx.font = '900 16px sans-serif';
                for (const pp of emptyPadLabels) ctx.fillText('+', pp.x, pp.y + 5);
                for (const lb of tdLabels) {
                    if (lb.kind === 'tower') {
                        let near = null, nd = 1e9; for (const c of creeps) { const d = Math.hypot(c.x - lb.tw.x, c.y - lb.tw.y); if (d < nd) { nd = d; near = c; } }
                        const gun = global.CubeProps?.draw(ctx, 'turret', lb.topP.x, lb.topP.y, 46 * lb.topP.s, { colors: [shovelMode ? '#dc2626' : lb.cfg.col], angle: near ? Math.atan2(near.y - lb.tw.y, near.x - lb.tw.x) + Math.PI / 2 : 0 });
                        ctx.font = `${Math.round((gun ? 13 : 18) * lb.topP.s)}px sans-serif`;
                        ctx.fillText(lb.cfg.icon, lb.topP.x + (gun ? 19 : 0), lb.topP.y + (gun ? 14 : 4));
                        ctx.fillStyle = lb.tw.lv >= 10 ? '#00f0ff' : (lb.tw.lv >= 6 ? '#fb923c' : '#fde047');
                        ctx.font = '900 10px Outfit, sans-serif';
                        ctx.fillText(`Lv${lb.tw.lv}`, lb.topP.x, lb.topP.y - 12);
                        ctx.fillStyle = shovelMode ? '#fca5a5' : (lb.canUp ? '#4ade80' : '#94a3b8');
                        ctx.font = '900 9px Outfit, sans-serif';
                        ctx.fillText(shovelMode ? `🪓+$${lb.refundVal}` : `⬆$${lb.nextCost}`, lb.baseP.x, lb.baseP.y + 7);
                    } else if (lb.c.isBoss) {
                        ctx.font = `${lb.c.isSuper5x5x5 ? 20 : 15}px sans-serif`;
                        ctx.fillText(lb.c.isSuper5x5x5 ? '👑' : (lb.c.bossTier === 2 ? '⚡' : '👹'), lb.tp.x, lb.tp.y - 8);
                    } else {
                        ctx.font = '14px sans-serif';
                        ctx.fillText('⏪', lb.tp.x, lb.tp.y - 7);
                    }
                }
                for (const ra of rewindArcs) {
                    const p1 = cam.project(ra.x1, ra.y1, 24), p2 = cam.project(ra.x2, ra.y2, 28);
                    ctx.save(); ctx.globalAlpha = Math.max(0, ra.life / ra.maxLife);
                    ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 5;
                    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
                    ctx.restore();
                }
            } else {
            ctx.fillStyle = '#0b1528'; ctx.fillRect(0, 0, W, H);

            // Winding Neon Road
            ctx.save();
            ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.strokeStyle = '#334155'; ctx.lineWidth = 44;
            ctx.beginPath(); ctx.moveTo(PATH[0].x, PATH[0].y);
            for (let i = 1; i < PATH.length; i++) ctx.lineTo(PATH[i].x, PATH[i].y);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(56,189,248,0.4)'; ctx.lineWidth = 3; ctx.setLineDash([12, 12]);
            ctx.stroke(); ctx.restore();

            // Base Fortress
            ctx.font = '32px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🏰', 672, 342);

            // Build Pads
            for (let i = 0; i < PADS.length; i++) {
                const pad = PADS[i];
                const tw = placed.find(t => t.padIdx === i);
                if (!tw) {
                    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
                    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.arc(pad.x, pad.y, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
                    ctx.fillText('+', pad.x, pad.y + 6);
                } else {
                    const cfg = TOWERS[tw.typeIdx];
                    const nextCost = getUpgradeCost(tw.lv);
                    const canUp = gold >= nextCost;
                    const refundVal = Math.round((tw.invested || cfg.cost) * 0.70);
                    if (shovelMode) {
                        ctx.save();
                        ctx.setLineDash([5, 4]);
                        ctx.strokeStyle = '#ef4444';
                        ctx.lineWidth = 3;
                        ctx.beginPath(); ctx.arc(tw.x, tw.y, 26, 0, Math.PI * 2); ctx.stroke();
                        ctx.restore();
                    } else if (tw.stunT > 0) {
                        ctx.save();
                        ctx.setLineDash([4, 3]);
                        ctx.strokeStyle = '#fde047';
                        ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
                        ctx.lineWidth = 3;
                        ctx.beginPath(); ctx.arc(tw.x, tw.y, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                        ctx.restore();
                    } else if (tw.rewindFlash > 0) {
                        ctx.save();
                        ctx.strokeStyle = '#e879f9';
                        ctx.fillStyle = 'rgba(192, 132, 252, 0.34)';
                        ctx.lineWidth = 3.5;
                        ctx.beginPath(); ctx.arc(tw.x, tw.y, 27 + Math.sin(tdClock * 20) * 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                        ctx.restore();
                    } else if (tw.lv >= 4) {
                        ctx.save();
                        ctx.fillStyle = tw.lv >= 10 ? 'rgba(0, 240, 255, 0.24)' : (tw.lv >= 6 ? 'rgba(251, 146, 60, 0.22)' : 'rgba(250, 204, 21, 0.18)');
                        ctx.beginPath(); ctx.arc(tw.x, tw.y, 26 + Math.min(5, tw.lv * 0.4), 0, Math.PI * 2); ctx.fill();
                        ctx.restore();
                    }
                    ctx.fillStyle = shovelMode ? '#450a0a' : '#1e293b';
                    ctx.strokeStyle = shovelMode ? '#ef4444' : (tw.lv >= 10 ? '#00f0ff' : (tw.lv >= 6 ? '#fb923c' : cfg.col));
                    ctx.lineWidth = tw.lv >= 4 || shovelMode ? 3.5 : 3;
                    ctx.beginPath(); ctx.arc(tw.x, tw.y, 21, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.font = '20px sans-serif'; ctx.textAlign = 'center';
                    ctx.fillText(cfg.icon, tw.x, tw.y + 7);
                    ctx.fillStyle = tw.lv >= 10 ? '#00f0ff' : (tw.lv >= 6 ? '#fb923c' : '#fde047');
                    ctx.font = '900 10px Outfit, sans-serif';
                    ctx.fillText(`Lv${tw.lv}`, tw.x, tw.y - 24);
                    if (shovelMode) {
                        ctx.fillStyle = '#fca5a5';
                        ctx.font = '900 9px Outfit, sans-serif';
                        ctx.fillText(`🪓+$${refundVal}`, tw.x, tw.y + 31);
                    } else {
                        ctx.fillStyle = canUp ? '#4ade80' : '#64748b';
                        ctx.font = '800 9px Outfit, sans-serif';
                        ctx.fillText(`⬆$${nextCost}`, tw.x, tw.y + 31);
                    }
                }
            }

            // Creeps & Colossal Big Bosses (including the every-5-waves SUPER 5×5×5 MONSTER!)
            for (const c of creeps) {
                const sz = c.size || (c.isBoss ? 44 : (c.isFast ? 20 : 24));
                if (c.isBoss) {
                    if (!activeBoss || (c.bossTier || 0) >= (activeBoss.bossTier || 0)) activeBoss = c;
                    const pulse = 1 + Math.sin(tdClock * (c.enraged ? 14 : 7)) * 0.1;
                    ctx.save();
                    // Glowing boss shockwave aura
                    ctx.fillStyle = c.enraged ? 'rgba(249, 115, 22, 0.45)' : (c.aura || 'rgba(239, 68, 68, 0.30)');
                    ctx.beginPath();
                    ctx.arc(c.x, c.y, (sz * 0.76) * pulse, 0, Math.PI * 2);
                    ctx.fill();
                    if (c.isSuper5x5x5) {
                        ctx.strokeStyle = c.enraged ? '#fde047' : '#ef4444';
                        ctx.lineWidth = 3;
                        ctx.beginPath();
                        ctx.arc(c.x, c.y, (sz * 0.84) * pulse, 0, Math.PI * 2);
                        ctx.stroke();
                    }
                    // Boss curved horns!
                    const hh = sz / 2;
                    ctx.fillStyle = c.isSuper5x5x5 ? '#dc2626' : (c.bossTier >= 3 ? '#facc15' : '#7f1d1d');
                    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(c.x - hh * 0.65, c.y - hh + 4);
                    ctx.lineTo(c.x - hh * 1.15, c.y - hh - (c.isSuper5x5x5 ? 16 : 11));
                    ctx.lineTo(c.x - hh * 0.25, c.y - hh + 2);
                    ctx.closePath(); ctx.fill(); ctx.stroke();
                    ctx.beginPath();
                    ctx.moveTo(c.x + hh * 0.65, c.y - hh + 4);
                    ctx.lineTo(c.x + hh * 1.15, c.y - hh - (c.isSuper5x5x5 ? 16 : 11));
                    ctx.lineTo(c.x + hh * 0.25, c.y - hh + 2);
                    ctx.closePath(); ctx.fill(); ctx.stroke();
                    ctx.restore();
                }
                if (c.isRewinder) {
                    // Swirling violet-cyan Time-Rewind Aura Ring!
                    ctx.save();
                    ctx.translate(c.x, c.y);
                    ctx.fillStyle = 'rgba(168, 85, 247, 0.34)';
                    ctx.beginPath(); ctx.arc(0, 0, sz * 0.85, 0, Math.PI * 2); ctx.fill();
                    ctx.rotate(-tdClock * 5.2);
                    ctx.setLineDash([5, 4]);
                    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.arc(0, 0, sz * 0.92, 0, Math.PI * 2); ctx.stroke();
                    ctx.restore();
                }
                if (c.isSuper5x5x5) {
                    // Authentic colossal 5×5×5 obsidian-crimson Monster Grid (25 stickers + fierce face!)
                    const half = sz / 2;
                    ctx.save();
                    ctx.translate(c.x, c.y);
                    ctx.fillStyle = '#0f172a';
                    ctx.strokeStyle = c.enraged ? '#fde047' : '#ef4444';
                    ctx.lineWidth = 3.5;
                    ctx.beginPath(); ctx.roundRect(-half, -half, sz, sz, 9); ctx.fill(); ctx.stroke();
                    const pad = 4;
                    const cell = (sz - pad * 2 - 4 * 2) / 5;
                    const pal = c.slowT > 0 ? ['#38bdf8', '#0284c7', '#7dd3fc'] : ['#dc2626', '#991b1b', '#f97316', '#facc15', '#7f1d1d'];
                    for (let r = 0; r < 5; r++) {
                        for (let col = 0; col < 5; col++) {
                            ctx.fillStyle = pal[(r * 3 + col * 2) % pal.length];
                            ctx.fillRect(-half + pad + col * (cell + 2), -half + pad + r * (cell + 2), cell, cell);
                        }
                    }
                    // Angry glowing eyes, slanted brows & sharp fangs!
                    ctx.fillStyle = '#0f172a';
                    ctx.fillRect(-17, -12, 13, 10); ctx.fillRect(4, -12, 13, 10);
                    ctx.fillStyle = c.enraged ? '#ffffff' : '#fef08a';
                    ctx.fillRect(-14, -9, 7, 5); ctx.fillRect(7, -9, 7, 5);
                    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.moveTo(-19, -15); ctx.lineTo(-4, -9);
                    ctx.moveTo(19, -15); ctx.lineTo(4, -9);
                    ctx.stroke();
                    // Fangs
                    ctx.fillStyle = '#0f172a'; ctx.fillRect(-15, 7, 30, 11);
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath();
                    ctx.moveTo(-12, 7); ctx.lineTo(-8, 16); ctx.lineTo(-4, 7);
                    ctx.moveTo(-2, 7); ctx.lineTo(0, 14); ctx.lineTo(2, 7);
                    ctx.moveTo(4, 7); ctx.lineTo(8, 16); ctx.lineTo(12, 7);
                    ctx.fill();
                    ctx.restore();
                } else {
                    drawMiniCubie(ctx, c.x, c.y, sz, {
                        stroke: c.border || (c.isBoss ? '#fde047' : '#0f172a'),
                        stickers: c.slowT > 0 ? ['#67e8f9', '#38bdf8', '#ffffff', '#67e8f9']
                            : (c.stickers || (c.isBoss ? ['#facc15', '#ef4444', '#facc15', '#ef4444'] : ['#ef4444', '#f97316', '#dc2626', '#facc15']))
                    });
                }
                if (c.isBoss) {
                    ctx.font = `${c.isSuper5x5x5 ? 19 : (c.bossTier >= 3 ? 18 : 14)}px sans-serif`;
                    ctx.textAlign = 'center';
                    ctx.fillText(c.isSuper5x5x5 ? '👑' : (c.bossTier === 2 ? '⚡' : '👹'), c.x, c.y - sz / 2 - 14);
                } else if (c.isRewinder) {
                    ctx.font = '14px sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('⏪', c.x, c.y - sz / 2 - 13);
                }
                const bw = c.isSuper5x5x5 ? sz + 22 : (c.isBoss ? sz + 14 : (c.isRewinder ? 38 : 32));
                const bh = c.isSuper5x5x5 ? 7 : (c.isBoss ? 6 : 4);
                ctx.fillStyle = '#0f172a'; ctx.fillRect(c.x - bw / 2, c.y - sz / 2 - 9, bw, bh);
                ctx.fillStyle = c.isSuper5x5x5 ? (c.enraged ? '#fde047' : '#ef4444') : (c.isBoss ? (c.border || '#ef4444') : (c.isRewinder ? '#e879f9' : '#4ade80'));
                ctx.fillRect(c.x - bw / 2, c.y - sz / 2 - 9, bw * Math.max(0, c.hp / c.maxHp), bh);
            }

            // Bazooka fiery shockwaves & Boss EMP shockwaves!
            for (const sw of shockwaves) {
                const alpha = Math.max(0, sw.life / sw.maxLife);
                ctx.save();
                ctx.globalAlpha = alpha * 0.75;
                ctx.fillStyle = sw.isEmp ? 'rgba(168, 85, 247, 0.22)' : 'rgba(249, 115, 22, 0.35)';
                ctx.strokeStyle = sw.isEmp ? '#38bdf8' : '#fde047';
                ctx.lineWidth = 4;
                ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.restore();
            }

            // Boss & Rocket explosion particles
            for (const pt of bursts) {
                ctx.fillStyle = pt.col;
                ctx.fillRect(pt.x - pt.r / 2, pt.y - pt.r / 2, pt.r, pt.r);
            }

            // Shots, Homing Bazooka Rockets & Lightning Arcs
            for (const s of shots) {
                if (s.isRocket) {
                    ctx.save();
                    ctx.translate(s.x, s.y);
                    ctx.rotate(s.angle || 0);
                    // Flame trail
                    ctx.fillStyle = '#fde047';
                    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-20 - Math.random() * 5, -5); ctx.lineTo(-20 - Math.random() * 5, 5); ctx.closePath(); ctx.fill();
                    // Rocket body & warhead
                    ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5;
                    ctx.beginPath(); ctx.roundRect(-9, -4.5, 16, 9, 3); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#ef4444';
                    ctx.beginPath(); ctx.moveTo(7, -5); ctx.lineTo(15, 0); ctx.lineTo(7, 5); ctx.closePath(); ctx.fill();
                    ctx.restore();
                } else {
                    ctx.fillStyle = s.col;
                    ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, Math.PI * 2); ctx.fill();
                }
            }
            for (const a of arcs) {
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.moveTo(a.x1, a.y1); ctx.lineTo((a.x1 + a.x2) / 2 + (Math.random() - 0.5) * 14, (a.y1 + a.y2) / 2 + (Math.random() - 0.5) * 14); ctx.lineTo(a.x2, a.y2); ctx.stroke();
            }
            for (const ra of rewindArcs) {
                const alpha = Math.max(0, ra.life / ra.maxLife);
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 6;
                ctx.beginPath(); ctx.moveTo(ra.x1, ra.y1); ctx.lineTo(ra.x2, ra.y2); ctx.stroke();
                ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.moveTo(ra.x1, ra.y1); ctx.lineTo((ra.x1 + ra.x2) / 2 + (Math.random() - 0.5) * 16, (ra.y1 + ra.y2) / 2 + (Math.random() - 0.5) * 16); ctx.lineTo(ra.x2, ra.y2); ctx.stroke();
                ctx.restore();
            }
            }

            // Top-Left Corner Money / Cash Tracker Widget (always visible, even in Big Screen!)
            {
                const sc = 1 + goldPulse * 0.08;
                ctx.save();
                ctx.translate(88, 31);
                ctx.scale(sc, sc);
                ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
                ctx.strokeStyle = goldPulse > 0.1 ? '#fef08a' : '#facc15';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.roundRect(-76, -21, 152, 42, 12);
                ctx.fill();
                ctx.stroke();
                // Golden coin emblem
                ctx.fillStyle = '#facc15';
                ctx.strokeStyle = '#92400e';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(-52, 0, 12, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#fef9c3';
                ctx.font = '900 13px Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('$', -52, 1);
                // Label & Live Dollar Amount
                ctx.textAlign = 'left';
                ctx.fillStyle = '#fde68a';
                ctx.font = '800 9px Outfit, sans-serif';
                ctx.fillText('MONEY', -33, -9);
                ctx.fillStyle = '#ffffff';
                ctx.font = '900 18px DynaPuff, Outfit, sans-serif';
                ctx.fillText(`$${gold}`, -33, 8);
                ctx.restore();

                // Live +/- delta tag neatly under/beside the Money tracker
                if (goldDeltaTimer > 0 && lastGoldDelta !== 0) {
                    ctx.save();
                    ctx.globalAlpha = Math.min(1, goldDeltaTimer * 1.4);
                    ctx.font = '900 13px DynaPuff, Outfit, sans-serif';
                    ctx.textAlign = 'left';
                    ctx.fillStyle = lastGoldDelta > 0 ? '#4ade80' : '#fb7185';
                    ctx.fillText(lastGoldDelta > 0 ? `+$${lastGoldDelta}` : `-$${Math.abs(lastGoldDelta)}`, activeBoss ? 18 : 172, activeBoss ? 65 : 36);
                    ctx.restore();
                }

                // Dramatic Top-Center BIG BOSS Health Bar (fits cleanly between Money & Wave pills!)
                if (activeBoss) {
                    const bx = 176, by = 10, bw = 352, bh = 42;
                    const pct = Math.max(0, activeBoss.hp / activeBoss.maxHp);
                    ctx.save();
                    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
                    ctx.strokeStyle = activeBoss.border || '#ef4444';
                    ctx.lineWidth = 2.5;
                    ctx.beginPath();
                    ctx.roundRect(bx, by, bw, bh, 12);
                    ctx.fill();
                    ctx.stroke();
                    ctx.fillStyle = activeBoss.enraged ? '#fde047' : '#fef08a';
                    ctx.font = '900 12px DynaPuff, Outfit, sans-serif';
                    ctx.textAlign = 'left';
                    ctx.textBaseline = 'middle';
                    const armInfo = activeBoss.armorPct > 0 ? ` • 🛡️${Math.round(activeBoss.armorPct * 100)}%` : '';
                    const bLabel = (activeBoss.enraged ? `🔥 ENRAGED ${activeBoss.bossName || 'BOSS'}!` : (activeBoss.bossName || '👹 BIG BOSS')) + armInfo;
                    ctx.fillText(bLabel, bx + 12, by + 13);
                    ctx.fillStyle = '#f8fafc';
                    ctx.font = '800 11px Outfit, sans-serif';
                    ctx.textAlign = 'right';
                    ctx.fillText(`${Math.ceil(activeBoss.hp)} / ${activeBoss.maxHp} HP`, bx + bw - 12, by + 13);
                    // Fill bar
                    ctx.fillStyle = '#1e293b';
                    ctx.beginPath(); ctx.roundRect(bx + 12, by + 24, bw - 24, 11, 6); ctx.fill();
                    ctx.fillStyle = activeBoss.isSuper5x5x5 ? (activeBoss.enraged ? '#f97316' : '#dc2626') : (activeBoss.bossTier === 2 ? '#a855f7' : '#ef4444');
                    ctx.beginPath(); ctx.roundRect(bx + 12, by + 24, Math.max(0, (bw - 24) * pct), 11, 6); ctx.fill();
                    ctx.restore();
                } else if (shovelMode) {
                    // Clear Shovel Mode banner when active!
                    ctx.save();
                    ctx.fillStyle = 'rgba(127, 29, 29, 0.92)';
                    ctx.strokeStyle = '#ef4444';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.roundRect(178, 12, 348, 38, 12);
                    ctx.fill();
                    ctx.stroke();
                    ctx.fillStyle = '#fef08a';
                    ctx.font = '900 12px DynaPuff, Outfit, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('🪓 SHOVEL ON — Tap a Tower to dig up (+70% cash)!', 352, 31);
                    ctx.restore();
                }

                // Top-Right Corner Compact Wave & Base Hearts Pill (with escalating danger badge!)
                const heat = wave >= 10 ? ' 💀' : (wave >= 6 ? ' 🔥' : (wave >= 3 ? ' ⚡' : ''));
                ctx.save();
                ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
                ctx.strokeStyle = wave >= 10 ? '#ef4444' : (wave >= 6 ? '#f97316' : 'rgba(56, 189, 248, 0.65)');
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.roundRect(W - 186, 12, 174, 38, 12);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#e2e8f0';
                ctx.font = '900 13px DynaPuff, Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(`🌊 W${wave}${heat} • ❤️ ${lives}`, W - 99, 31);
                ctx.restore();
            }

            // Bottom Tower Shop Bar (5 Towers incl. $200 🚀 Bazooka + 🪓 Shovel, y = 412..460)
            ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
            ctx.fillRect(0, 412, W, 48);
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(0, 412); ctx.lineTo(W, 412); ctx.stroke();
            for (let i = 0; i < TOWERS.length; i++) {
                const t = TOWERS[i];
                const bx = 8 + i * 118;
                const sel = !shovelMode && selectedType === i;
                ctx.fillStyle = sel ? (t.isRocket ? 'rgba(239, 68, 68, 0.35)' : 'rgba(56, 189, 248, 0.28)') : (t.isRocket && gold >= t.cost ? 'rgba(127, 29, 29, 0.55)' : 'rgba(30, 41, 59, 0.9)');
                ctx.strokeStyle = sel ? '#fde047' : (gold >= t.cost ? t.col : '#475569');
                ctx.lineWidth = sel ? 3 : (t.isRocket && gold >= t.cost ? 2.2 : 1.5);
                ctx.beginPath(); ctx.roundRect(bx, 418, 112, 36, 9); ctx.fill(); ctx.stroke();
                ctx.fillStyle = gold >= t.cost ? '#ffffff' : '#64748b';
                ctx.font = '800 10.5px DynaPuff, Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(`${t.icon} ${t.name} $${t.cost}`, bx + 56, 440);
            }
            // 6th Slot: 🪓 Shovel Button (dig up a tower to swap it for a better one!)
            ctx.fillStyle = shovelMode ? 'rgba(220, 38, 38, 0.85)' : 'rgba(51, 65, 85, 0.92)';
            ctx.strokeStyle = shovelMode ? '#fde047' : '#ef4444';
            ctx.lineWidth = shovelMode ? 3 : 2;
            ctx.beginPath(); ctx.roundRect(598, 418, 114, 36, 9); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 11px DynaPuff, Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(shovelMode ? '🪓 SHOVEL ON' : '🪓 Shovel', 655, 440);

            ctx.font = '900 14px Outfit, sans-serif'; ctx.textAlign = 'center';
            for (const pp of popups) {
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3; ctx.strokeText(pp.text, pp.x, pp.y);
                ctx.fillStyle = pp.color; ctx.fillText(pp.text, pp.x, pp.y);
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
            placed = [
                { padIdx: 1, x: PADS[1].x, y: PADS[1].y, typeIdx: 0, lv: 1, cd: 0, invested: TOWERS[0].cost },
                { padIdx: 5, x: PADS[5].x, y: PADS[5].y, typeIdx: 3, lv: 1, cd: 0, invested: TOWERS[3].cost }
            ];
            creeps = []; shots = []; arcs = []; rewindArcs = []; shovelMode = false;
            syncShovelBtn();
            updateHud();
            draw('🏰 CUBE TOWER DEFENSE!', 'Build & upgrade infinitely • Use 🪓 Shovel to swap towers for stronger ones!', '#fde047');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startTdGame(); return; }
            if (paused) { togglePauseTd(); return; }
            let pt = getCanvasPoint(canvas, e);
            if (pt.y >= 412) {
                if (pt.x >= 594) {
                    toggleTdShovel();
                    return;
                }
                const idx = Math.floor((pt.x - 8) / 118);
                if (idx >= 0 && idx < TOWERS.length) {
                    selectedType = idx;
                    shovelMode = false;
                    syncShovelBtn();
                    safeSfx('score');
                }
                return;
            }
            if (global.Cube3D && global.Cube3D.isEnabled('td')) pt = getTdCam().unproject(pt.x, pt.y);
            for (let i = 0; i < PADS.length; i++) {
                const pad = PADS[i];
                if (Math.hypot(pt.x - pad.x, pt.y - pad.y) <= 30) {
                    const existingIdx = placed.findIndex(t => t.padIdx === i);
                    const existing = existingIdx >= 0 ? placed[existingIdx] : null;
                    if (shovelMode) {
                        if (existing) {
                            const cfg = TOWERS[existing.typeIdx];
                            const refund = Math.round((existing.invested || cfg.cost) * 0.70);
                            placed.splice(existingIdx, 1);
                            changeGold(refund);
                            shovelMode = false;
                            syncShovelBtn();
                            safeSfx('slice');
                            safeSfx('coin');
                            spawnTdBurst(pad.x, pad.y, '#ef4444', 14);
                            popups.push({ x: pad.x, y: pad.y - 20, text: `🪓 SHOVELED! +$${refund}`, color: '#fde047', life: 48 });
                            updateHud();
                        } else {
                            shovelMode = false;
                            syncShovelBtn();
                            safeSfx('bonk');
                        }
                        return;
                    }
                    if (!existing) {
                        const cfg = TOWERS[selectedType];
                        if (gold >= cfg.cost) {
                            changeGold(-cfg.cost);
                            placed.push({ padIdx: i, x: pad.x, y: pad.y, typeIdx: selectedType, lv: 1, cd: 0, invested: cfg.cost });
                            safeSfx('upgrade');
                            popups.push({ x: pad.x, y: pad.y - 20, text: `${cfg.icon} BUILT!`, color: cfg.col, life: 36 });
                            updateHud();
                        } else {
                            safeSfx('bonk');
                            popups.push({ x: pad.x, y: pad.y - 20, text: `Need $${cfg.cost}!`, color: '#f87171', life: 32 });
                        }
                    } else {
                        const upCost = getUpgradeCost(existing.lv);
                        if (gold >= upCost) {
                            changeGold(-upCost);
                            existing.lv++;
                            existing.invested = (existing.invested || TOWERS[existing.typeIdx].cost) + upCost;
                            safeSfx('levelup');
                            spawnTdBurst(pad.x, pad.y, existing.lv >= 10 ? '#00f0ff' : '#fde047', 10);
                            popups.push({ x: pad.x, y: pad.y - 20, text: `⬆️ LV ${existing.lv}!`, color: existing.lv >= 10 ? '#00f0ff' : '#fde047', life: 42 });
                            updateHud();
                        } else {
                            safeSfx('bonk');
                            popups.push({ x: pad.x, y: pad.y - 20, text: `Need $${upCost}`, color: '#f87171', life: 32 });
                        }
                    }
                    return;
                }
            }
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('td') || isTypingTarget(e)) return;
            if ((e.key === 's' || e.key === 'S') && active && !paused) {
                e.preventDefault();
                toggleTdShovel();
            }
        });

        global.startTdGame = startTdGame;
        global.togglePauseTd = togglePauseTd;
        global.toggleTdShovel = toggleTdShovel;
        if (global.Cube3D) global.Cube3D.mountToggle('td', () => { if (!active) renderIdle(); else draw(); });
        registerGame('td', {
            start: startTdGame,
            togglePause: togglePauseTd,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active,
            isPaused: () => paused,
            renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 35: ⚽ CUBE HEAD SOCCER CUP (SIDE-VIEW GRAVITY VOLLEY SOCCER!)
    // Side-view stadium with jumping headers, crossbars & flaming power kicks!
    // =========================================================================
    (function initSoccerGame() {
        const canvas = document.getElementById('canvas-soccer');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_soccer_best';
        const GROUND_Y = H - 54;
        const GOAL_W = 46;
        const GOAL_H = 148;
        const GOAL_TOP = GROUND_Y - GOAL_H;
        const GRAV = 1480;

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), round = 1, myGoals = 0, aiGoals = 0;
        let me = { x: 175, y: GROUND_Y - 22, vx: 0, vy: 0, r: 22, onGround: true, kickCd: 0, kickAnim: 0 };
        let ai = { x: W - 175, y: GROUND_Y - 22, vx: 0, vy: 0, r: 22, onGround: true, kickCd: 0, kickAnim: 0 };
        let ball = { x: W / 2, y: 150, vx: 0, vy: 0, r: 15, fire: 0, spin: 0 };
        let ptrTarget = null, ptr2Target = null, p1PtrId = null, p2PtrId = null;
        let keys = { up: false, down: false, left: false, right: false };
        let keys2 = { up: false, down: false, left: false, right: false };
        let banner = { text: '', life: 0 }, sparks = [];
        let onlineRole = 'none', onlineWinner = 0, guestKickSeq = 0, hostLastKickSeq = 0;
        const is2P = () => onlineRole !== 'none' || Boolean(global.Cube2P && global.Cube2P.isEnabled('soccer'));

        function updateHud() {
            setElText('soccer-score', score);
            setElText('soccer-match', `${myGoals} - ${aiGoals}`);
            setElText('soccer-round', is2P() ? '2P' : round);
            setElText('soccer-best', best);
        }

        function spawnSparks(x, y, col, n = 10) {
            for (let i = 0; i < n; i++) {
                const a = Math.random() * Math.PI * 2;
                const s = 90 + Math.random() * 220;
                sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, col, life: 0.35 + Math.random() * 0.25 });
            }
            if (sparks.length > 70) sparks.splice(0, sparks.length - 70);
        }

        function resetKickoff(serveRight = true) {
            me = { x: 175, y: GROUND_Y - 22, vx: 0, vy: 0, r: 22, onGround: true, kickCd: 0, kickAnim: 0 };
            ai = { x: W - 175, y: GROUND_Y - 22, vx: 0, vy: 0, r: 22, onGround: true, kickCd: 0, kickAnim: 0 };
            ball = { x: W / 2, y: 120, vx: serveRight ? 75 : -75, vy: -80, r: 15, fire: 0, spin: 0 };
        }

        function doJump(p) {
            if (!p.onGround) return;
            p.vy = -590;
            p.onGround = false;
            safeSfx('jump');
        }

        function powerKick() {
            if (!active || paused || me.kickCd > 0) return;
            me.kickCd = 0.42;
            me.kickAnim = 0.22;
            const dx = ball.x - me.x, dy = ball.y - me.y;
            const d = Math.hypot(dx, dy);
            if (d < 84) {
                ball.vx = 520 + Math.max(0, me.vx * 0.4);
                ball.vy = -340 + (dy < -10 ? -90 : 20);
                ball.fire = 0.9;
                spawnSparks(ball.x, ball.y, '#f97316', 14);
                safeSfx('turbo');
            } else {
                safeSfx('slice');
            }
        }

        function powerKickP2() {
            if (!active || paused || ai.kickCd > 0) return;
            ai.kickCd = 0.42;
            ai.kickAnim = 0.22;
            const dx = ball.x - ai.x, dy = ball.y - ai.y;
            const d = Math.hypot(dx, dy);
            if (d < 84) {
                ball.vx = -(520 + Math.max(0, -ai.vx * 0.4));
                ball.vy = -340 + (dy < -10 ? -90 : 20);
                ball.fire = 0.9;
                spawnSparks(ball.x, ball.y, '#f43f5e', 14);
                safeSfx('turbo');
            } else {
                safeSfx('slice');
            }
        }

        function startSoccerGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('soccer');
            active = true; paused = false;
            score = 0; round = 1; myGoals = 0; aiGoals = 0;
            ptrTarget = null; ptr2Target = null; p1PtrId = null; p2PtrId = null; sparks = [];
            banner = { text: is2P() ? '👥 2P HEAD SOCCER! FIRST TO 5!' : '⚽ HEAD SOCCER CUP! FIRST TO 5!', life: 1.7 };
            resetKickoff(true);
            const pBtn = document.getElementById('btn-soccer-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseSoccer() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-soccer-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ HEAD SOCCER PAUSED', 'Press P or Resume for the second half!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function stepActor(p, dt) {
            p.vy += GRAV * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            if (p.y >= GROUND_Y - p.r) {
                p.y = GROUND_Y - p.r;
                p.vy = 0;
                p.onGround = true;
            }
            p.x = Math.max(GOAL_W + p.r, Math.min(W - GOAL_W - p.r, p.x));
        }

        function collideBallWithPlayer(p, isMe) {
            const dx = ball.x - p.x, dy = ball.y - p.y;
            const d = Math.hypot(dx, dy);
            const minD = ball.r + p.r;
            if (d < minD && d > 0.01) {
                const nx = dx / d, ny = dy / d;
                ball.x = p.x + nx * (minD + 1);
                ball.y = p.y + ny * (minD + 1);
                const power = (isMe || is2P()) ? 330 : (290 + round * 18);
                ball.vx = nx * power + p.vx * 0.65;
                ball.vy = Math.min(-180, ny * power + p.vy * 0.55 - 120);
                ball.spin = ball.vx * 0.015;
                spawnSparks(ball.x - nx * ball.r, ball.y - ny * ball.r, isMe ? '#38bdf8' : '#fb7185', 6);
                safeSfx('brick');
            }
        }

        function update(dt) {
            if (onlineRole === 'guest') {
                if (banner.life > 0) banner.life = Math.max(0, banner.life - dt);
                for (let i = sparks.length - 1; i >= 0; i--) {
                    const sp = sparks[i]; sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += 400 * dt; sp.life -= dt;
                    if (sp.life <= 0) sparks.splice(i, 1);
                }
                return;
            }
            const twoP = is2P();
            if (banner.life > 0) banner.life = Math.max(0, banner.life - dt);
            if (me.kickCd > 0) me.kickCd = Math.max(0, me.kickCd - dt);
            if (me.kickAnim > 0) me.kickAnim = Math.max(0, me.kickAnim - dt);
            if (ai.kickCd > 0) ai.kickCd = Math.max(0, ai.kickCd - dt);
            if (ai.kickAnim > 0) ai.kickAnim = Math.max(0, ai.kickAnim - dt);
            if (ball.fire > 0) ball.fire = Math.max(0, ball.fire - dt);

            // Player 1 horizontal + jump controls
            let dirX = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
            if (dirX === 0 && ptrTarget) {
                const diff = ptrTarget.x - me.x;
                if (Math.abs(diff) > 14) dirX = Math.sign(diff);
            }
            me.vx += (dirX * 320 - me.vx) * Math.min(1, dt * 14);
            if (keys.up) doJump(me);
            stepActor(me, dt);

            // Player 2 (2P) or AI Side-View Header / Goalkeeper (1P)
            if (twoP) {
                let dir2X = (keys2.right ? 1 : 0) - (keys2.left ? 1 : 0);
                if (dir2X === 0 && ptr2Target) {
                    const diff2 = ptr2Target.x - ai.x;
                    if (Math.abs(diff2) > 14) dir2X = Math.sign(diff2);
                }
                ai.vx += (dir2X * 320 - ai.vx) * Math.min(1, dt * 14);
                if (keys2.up) doJump(ai);
            } else {
                const aiSpd = Math.min(310, 175 + round * 24);
                const desiredX = ball.x > W * 0.36 ? Math.min(W - GOAL_W - 28, ball.x + 26) : W - 155;
                const adiff = desiredX - ai.x;
                ai.vx += (Math.max(-aiSpd, Math.min(aiSpd, adiff * 4.2)) - ai.vx) * Math.min(1, dt * 10);
                if (ai.onGround && Math.abs(ball.x - ai.x) < 75 && ball.y < GROUND_Y - 68 && ball.y > GROUND_Y - 195) {
                    doJump(ai);
                }
                if (ai.kickCd <= 0 && Math.hypot(ball.x - ai.x, ball.y - ai.y) < 58 && ball.x < ai.x + 12) {
                    ai.kickCd = 0.78;
                    ai.kickAnim = 0.2;
                    ball.vx = -(370 + round * 22);
                    ball.vy = -265;
                    safeSfx('jump');
                }
            }
            stepActor(ai, dt);

            // Gravity Ball Physics
            ball.vy += 920 * dt;
            ball.x += ball.vx * dt;
            ball.y += ball.vy * dt;
            ball.vx *= Math.pow(0.996, dt * 60);
            ball.spin = ball.vx * 0.012;

            collideBallWithPlayer(me, true);
            collideBallWithPlayer(ai, false);

            // Floor & Ceiling bounces
            if (ball.y > GROUND_Y - ball.r) {
                ball.y = GROUND_Y - ball.r;
                ball.vy = -Math.abs(ball.vy) * 0.78;
                if (Math.abs(ball.vy) < 40) ball.vy = 0;
            }
            if (ball.y < 16 + ball.r) {
                ball.y = 16 + ball.r;
                ball.vy = Math.abs(ball.vy) * 0.75;
            }

            // Crossbars (left & right top goal posts!)
            if (ball.x < GOAL_W + ball.r && Math.abs(ball.y - GOAL_TOP) < ball.r + 6) {
                ball.vy = -Math.abs(ball.vy) * 0.8 - 110;
                ball.vx = Math.abs(ball.vx) * 0.75 + 90;
                safeSfx('bonk');
            }
            if (ball.x > W - GOAL_W - ball.r && Math.abs(ball.y - GOAL_TOP) < ball.r + 6) {
                ball.vy = -Math.abs(ball.vy) * 0.8 - 110;
                ball.vx = -Math.abs(ball.vx) * 0.75 - 90;
                safeSfx('bonk');
            }

            // Side walls vs Goals
            const inGoal = ball.y > GOAL_TOP + 8;
            if (ball.x < GOAL_W - 6) {
                if (inGoal) {
                    aiGoals++;
                    safeSfx(twoP ? 'fanfare' : 'bonk');
                    spawnSparks(GOAL_W, ball.y, '#ef4444', 18);
                    banner = { text: twoP ? '🔴 PLAYER 2 GOAL!!' : '😬 AI HEADER GOAL!', life: 1.4 };
                    resetKickoff(false);
                    if (aiGoals >= 5) {
                        active = false;
                        onlineWinner = 2;
                        if (onlineRole === 'host' && global.CubeJoin) global.CubeJoin.pushNow('soccer');
                        if (raf) cancelAnimationFrame(raf);
                        best = saveBestScore(BEST_KEY, score, 'soccer-best');
                        if (twoP) {
                            safeCoins(12, '2P Head Soccer Champion!', 'soccer', false);
                            safeConfetti(28);
                            updateHud();
                            draw('🏆 PLAYER 2 WINS!', `Final Score ${myGoals} - ${aiGoals} • Tap or START for rematch!`, '#fb7185');
                        } else {
                            const b = Math.floor(score / 45);
                            if (b > 0) safeCoins(b, 'Cube Head Soccer!', 'soccer', false);
                            safeSfx('crash');
                            updateHud();
                            draw('⚽ FULL TIME!', `Reached Cup Round ${round} • Score: ${score}`, '#f87171');
                        }
                        return;
                    }
                } else {
                    ball.x = GOAL_W + ball.r; ball.vx = Math.abs(ball.vx) * 0.82;
                }
            } else if (ball.x > W - GOAL_W + 6) {
                if (inGoal) {
                    myGoals++;
                    score += 85 + (ball.fire > 0 ? 25 : 0);
                    const g = safeCoins(3, 'Header Goal!!', 'soccer', true);
                    safeSfx('fanfare');
                    spawnSparks(W - GOAL_W, ball.y, '#4ade80', 22);
                    banner = {
                        text: twoP
                            ? (ball.fire > 0 ? '🔥 P1 SUPER VOLLEY GOAL!!' : '🔵 PLAYER 1 GOAL!!')
                            : (ball.fire > 0 ? `🔥 SUPER VOLLEY GOAL!! +110 (+${g || 3}💰)` : `⚽ GOAL!! +85 (+${g || 3}💰)`),
                        life: 1.5
                    };
                    resetKickoff(true);
                    if (myGoals >= 5) {
                        if (twoP) {
                            active = false;
                            onlineWinner = 1;
                            if (onlineRole === 'host' && global.CubeJoin) global.CubeJoin.pushNow('soccer');
                            if (raf) cancelAnimationFrame(raf);
                            score += 220;
                            if (score > best) best = saveBestScore(BEST_KEY, score, 'soccer-best');
                            safeCoins(12, '2P Head Soccer Champion!', 'soccer', false);
                            safeConfetti(28);
                            updateHud();
                            draw('🏆 PLAYER 1 WINS!', `Final Score ${myGoals} - ${aiGoals} • Tap or START for rematch!`, '#38bdf8');
                            return;
                        }
                        round++; myGoals = 0; aiGoals = 0; score += 220;
                        safeCoins(12, `Head Soccer Round ${round - 1} Trophy!`, 'soccer', false);
                        safeConfetti(24);
                        banner = { text: `🏆 CUP CHAMPION! ROUND ${round}!`, life: 2.0 };
                    }
                } else {
                    ball.x = W - GOAL_W - ball.r; ball.vx = -Math.abs(ball.vx) * 0.82;
                }
            }

            for (let i = sparks.length - 1; i >= 0; i--) {
                const sp = sparks[i];
                sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += 400 * dt; sp.life -= dt;
                if (sp.life <= 0) sparks.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'soccer-best');
            updateHud();
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#4ade80') {
            const C3 = global.Cube3D;
            const use3D = Boolean(C3 && C3.isEnabled('soccer'));
            const twoP = is2P();

            const GPU = use3D ? global.CubeGPU : null;
            if (GPU) GPU.beginScene(ctx, W, H, { clear: '#0f172a' });

            // Night stadium sky + floodlight glow
            if (use3D) {
                C3.drawGradientRect(ctx, 0, 0, W, GROUND_Y * 0.65, '#0f172a', '#1e3a8a');
                C3.drawGradientRect(ctx, 0, GROUND_Y * 0.65, W, GROUND_Y * 0.35 + 1, '#1e3a8a', '#1d4ed8');
                C3.drawQuad(ctx, [{ x: 90, y: 0 }, { x: 10, y: GROUND_Y }, { x: 250, y: GROUND_Y }], 'rgba(254, 240, 138, 0.1)', null);
                C3.drawQuad(ctx, [{ x: W - 90, y: 0 }, { x: W - 250, y: GROUND_Y }, { x: W - 10, y: GROUND_Y }], 'rgba(254, 240, 138, 0.1)', null);
                C3.drawRect(ctx, 0, GROUND_Y - 52, W, 52, '#0f172a', null);
                const crowdCols = ['#38bdf8', '#facc15', '#f472b6', '#4ade80', '#ffffff'];
                for (let x = 18; x < W; x += 24) {
                    C3.drawRect(ctx, x, GROUND_Y - 40 + ((x * 7) % 18), 8, 8, crowdCols[(x / 24) % 5], null);
                }
            } else {
                const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
                sky.addColorStop(0, '#0f172a');
                sky.addColorStop(0.65, '#1e3a8a');
                sky.addColorStop(1, '#1d4ed8');
                ctx.fillStyle = sky;
                ctx.fillRect(0, 0, W, GROUND_Y);

                // Floodlight cones & crowd stands
                ctx.fillStyle = 'rgba(254, 240, 138, 0.1)';
                ctx.beginPath(); ctx.moveTo(90, 0); ctx.lineTo(10, GROUND_Y); ctx.lineTo(250, GROUND_Y); ctx.closePath(); ctx.fill();
                ctx.beginPath(); ctx.moveTo(W - 90, 0); ctx.lineTo(W - 250, GROUND_Y); ctx.lineTo(W - 10, GROUND_Y); ctx.closePath(); ctx.fill();
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(0, GROUND_Y - 52, W, 52);
                for (let x = 18; x < W; x += 24) {
                    ctx.fillStyle = ['#38bdf8', '#facc15', '#f472b6', '#4ade80', '#ffffff'][(x / 24) % 5];
                    ctx.fillRect(x, GROUND_Y - 40 + ((x * 7) % 18), 8, 8);
                }
            }

            // Grass pitch floor (Perspective 3D mowed stadium turf in 3D Mode!)
            if (use3D) {
                const pitchTop = GROUND_Y - 18;
                C3.drawRect(ctx, 0, pitchTop, W, H - pitchTop, '#166534', null);
                for (let i = 0; i < 10; i++) {
                    const x0 = (i / 10) * W, x1 = ((i + 1) / 10) * W;
                    const bx0 = (x0 - W * 0.5) * 1.18 + W * 0.5;
                    const bx1 = (x1 - W * 0.5) * 1.18 + W * 0.5;
                    if (i % 2 === 0) C3.drawQuad(ctx, [{ x: x0, y: pitchTop }, { x: x1, y: pitchTop }, { x: bx1, y: H }, { x: bx0, y: H }], '#15803d', null);
                }
                C3.drawLine(ctx, 0, pitchTop, W, pitchTop, 'rgba(255,255,255,0.65)', 2.5);
                C3.drawLine(ctx, W / 2, pitchTop, W / 2, H, 'rgba(255,255,255,0.65)', 2.5);
                C3.drawEllipse(ctx, W / 2, GROUND_Y + 6, 62, 16, null, 'rgba(255,255,255,0.65)', 2.5, 24);
            } else {
                ctx.fillStyle = '#15803d'; ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
                ctx.fillStyle = '#22c55e'; ctx.fillRect(0, GROUND_Y, W, 8);
                ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(W / 2 - 2, GROUND_Y, 4, H - GROUND_Y);
            }

            // Side-view Goals
            const drawGoal = (gx, isLeft) => {
                if (use3D) {
                    const dx = isLeft ? 16 : -16, dy = 14;
                    C3.drawQuad(ctx, [
                        { x: gx, y: GOAL_TOP }, { x: gx + GOAL_W, y: GOAL_TOP },
                        { x: gx + GOAL_W + dx, y: GOAL_TOP - dy }, { x: gx + dx, y: GOAL_TOP - dy }
                    ], 'rgba(255,255,255,0.22)', '#e2e8f0', 2);
                    const backX = isLeft ? gx + dx : gx + GOAL_W + dx;
                    C3.drawLine(ctx, backX, GOAL_TOP - dy, backX, GROUND_Y - dy, 'rgba(226, 232, 240, 0.55)', 3);
                    C3.drawRect(ctx, gx, GOAL_TOP, GOAL_W, GOAL_H, isLeft ? 'rgba(56, 189, 248, 0.22)' : 'rgba(244, 63, 94, 0.22)', null);
                    for (let x = gx + 10; x < gx + GOAL_W; x += 10) C3.drawLine(ctx, x, GOAL_TOP, x, GROUND_Y, 'rgba(255,255,255,0.35)', 1.5);
                    for (let y = GOAL_TOP + 14; y < GROUND_Y; y += 16) C3.drawLine(ctx, gx, y, gx + GOAL_W, y, 'rgba(255,255,255,0.35)', 1.5);
                    C3.drawRect(ctx, gx, GOAL_TOP, GOAL_W, GOAL_H, null, '#ffffff', 5);
                } else {
                    ctx.fillStyle = isLeft ? 'rgba(56, 189, 248, 0.22)' : 'rgba(244, 63, 94, 0.22)';
                    ctx.fillRect(gx, GOAL_TOP, GOAL_W, GOAL_H);
                    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5;
                    for (let x = gx + 10; x < gx + GOAL_W; x += 10) {
                        ctx.beginPath(); ctx.moveTo(x, GOAL_TOP); ctx.lineTo(x, GROUND_Y); ctx.stroke();
                    }
                    for (let y = GOAL_TOP + 14; y < GROUND_Y; y += 16) {
                        ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + GOAL_W, y); ctx.stroke();
                    }
                    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
                    ctx.strokeRect(gx, GOAL_TOP, GOAL_W, GOAL_H);
                }
            };
            drawGoal(0, true);
            drawGoal(W - GOAL_W, false);
            if (GPU) GPU.endScene(ctx);

            // Players
            const drawStriker = (p, isMe) => {
                const airScale = Math.max(0.45, 1 - (GROUND_Y - p.y) / 260);
                ctx.fillStyle = 'rgba(0,0,0,0.34)';
                ctx.beginPath(); ctx.ellipse(p.x + (use3D ? 5 : 0), GROUND_Y + 4, 22 * airScale, 6 * airScale, 0, 0, Math.PI * 2); ctx.fill();
                const bootKick = p.kickAnim > 0 ? (isMe ? 14 : -14) : 0;
                ctx.fillStyle = isMe ? '#38bdf8' : '#ef4444';
                ctx.beginPath();
                ctx.roundRect(p.x + (isMe ? -4 + bootKick : -18 + bootKick), p.y + p.r - 6, 22, 10, 5);
                ctx.fill();
                const sz = p.r * 1.95;
                if (use3D && !global.CubeProps?.ready()) {
                    C3.drawObbyBox3D(ctx, p.x - sz * 0.5, p.y - 4 - sz * 0.5, sz, sz, 11, 9, isMe ? '#0284c7' : '#b91c1c', {
                        top: isMe ? '#7dd3fc' : '#fca5a5', side: isMe ? '#0369a1' : '#7f1d1d'
                    });
                }
                drawMiniCubie(ctx, p.x, p.y - 4, sz, {
                    useSkin: isMe,
                    stickers: isMe ? ['#38bdf8', '#facc15', '#22c55e', '#ffffff'] : ['#ef4444', '#f97316', '#fde047', '#dc2626'],
                    stroke: p.kickAnim > 0 ? '#fde047' : '#0f172a',
                    lookX: isMe ? 2.5 : -2.5
                });
                if (twoP) {
                    ctx.fillStyle = isMe ? '#38bdf8' : '#fb7185';
                    ctx.font = '900 11px Outfit, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText(isMe ? 'P1' : 'P2', p.x, p.y - 32);
                }
            };
            drawStriker(me, true);
            drawStriker(ai, false);

            // Soccer Ball
            if (use3D) {
                const bScale = Math.max(0.35, 1 - (GROUND_Y - ball.y) / 320);
                ctx.fillStyle = 'rgba(2, 6, 23, 0.35)';
                ctx.beginPath(); ctx.ellipse(ball.x + 4, GROUND_Y + 4, 15 * bScale, 5 * bScale, 0, 0, Math.PI * 2); ctx.fill();
            }
            if (ball.fire > 0) {
                ctx.fillStyle = 'rgba(249, 115, 22, 0.45)';
                ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r + 8, 0, Math.PI * 2); ctx.fill();
            }
if (!(global.CubeProps?.draw(ctx, 'soccer', ball.x, ball.y, ball.r * 2.1, { angle: ball.x * 0.05 }))) {
            if (use3D) {
                const bg = ctx.createRadialGradient(ball.x - 5, ball.y - 5, 2, ball.x, ball.y, ball.r);
                bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.7, '#e2e8f0'); bg.addColorStop(1, '#64748b');
                ctx.fillStyle = bg; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            } else {
                ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.arc(ball.x, ball.y, 5.5, 0, Math.PI * 2); ctx.fill();
}

            for (const sp of sparks) {
                ctx.fillStyle = sp.col; ctx.fillRect(sp.x - 2.5, sp.y - 2.5, 5, 5);
            }

            // Touch Action Pads
            if (twoP) {
                ctx.fillStyle = 'rgba(15,23,42,0.78)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(12, H - 44, 78, 34, 10); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.roundRect(96, H - 44, 78, 34, 10); ctx.fill(); ctx.stroke();
                ctx.strokeStyle = '#fb7185';
                ctx.beginPath(); ctx.roundRect(W - 174, H - 44, 78, 34, 10); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.roundRect(W - 90, H - 44, 78, 34, 10); ctx.fill(); ctx.stroke();
                ctx.font = '900 12px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillStyle = '#7dd3fc'; ctx.fillText('P1 ⬆️', 51, H - 22);
                ctx.fillStyle = '#fde047'; ctx.fillText('P1 ⚡', 135, H - 22);
                ctx.fillStyle = '#fda4af'; ctx.fillText('P2 ⬆️', W - 135, H - 22);
                ctx.fillStyle = '#fde047'; ctx.fillText('P2 ⚡', W - 51, H - 22);
            } else {
                ctx.fillStyle = 'rgba(15,23,42,0.72)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(W - 188, H - 44, 84, 34, 10); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.roundRect(W - 96, H - 44, 84, 34, 10); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText('⬆️ JUMP', W - 146, H - 22);
                ctx.fillStyle = '#fde047';
                ctx.fillText('⚡ KICK', W - 54, H - 22);
            }

            if (banner.life > 0) {
                ctx.fillStyle = 'rgba(15,23,42,0.88)';
                ctx.beginPath(); ctx.roundRect(W / 2 - 205, 16, 410, 38, 12); ctx.fill();
                ctx.fillStyle = '#fde047'; ctx.font = '900 17px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(banner.text, W / 2, 41);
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
            resetKickoff(true); updateHud();
            draw(
                is2P() ? '⚽ HEAD SOCCER — 2 PLAYERS!' : '⚽ CUBE HEAD SOCCER CUP!',
                is2P() ? 'P1: A/D + W Jump + Space Kick • P2: ⬅️/➡️ + ⬆️ Jump + Enter Kick!' : 'A/D or Slide to Move • W/↑/⬆️ JUMP for Headers • Space/⚡ KICK for Fire Volley!',
                '#4ade80'
            );
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) {
                if (onlineRole !== 'none' && global.CubeJoin) { global.CubeJoin.rematch(); return; }
                startSoccerGame(); return;
            }
            if (paused) { togglePauseSoccer(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (onlineRole === 'guest') {
                p2PtrId = e.pointerId; ptr2Target = pt;
                if (pt.y > H - 54 && pt.x >= W - 94) { guestKickSeq++; if (global.CubeJoin) global.CubeJoin.pushNow('soccer'); return; }
                if (pt.y < GROUND_Y - 120) { keys2.up = true; setTimeout(() => { keys2.up = false; }, 140); }
                if (global.CubeJoin) global.CubeJoin.pushNow('soccer');
                return;
            }
            if (onlineRole === 'none' && is2P()) {
                if (pt.y > H - 54) {
                    if (pt.x < 94) { doJump(me); return; }
                    if (pt.x < 180) { powerKick(); return; }
                    if (pt.x > W - 180 && pt.x < W - 94) { doJump(ai); return; }
                    if (pt.x >= W - 94) { powerKickP2(); return; }
                }
                if (pt.x < W / 2) {
                    p1PtrId = e.pointerId; ptrTarget = pt;
                    if (pt.y < GROUND_Y - 120) doJump(me);
                } else {
                    p2PtrId = e.pointerId; ptr2Target = pt;
                    if (pt.y < GROUND_Y - 120) doJump(ai);
                }
                return;
            }
            if (pt.y > H - 54 && pt.x > W - 196 && pt.x < W - 100) { doJump(me); return; }
            if (pt.y > H - 54 && pt.x >= W - 100) { powerKick(); return; }
            p1PtrId = e.pointerId; ptrTarget = pt;
            if (pt.y < GROUND_Y - 120) doJump(me);
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            if (e.buttons > 0 || e.pointerType === 'touch') {
                const pt = getCanvasPoint(canvas, e);
                if (is2P()) {
                    if (e.pointerId === p2PtrId) ptr2Target = pt;
                    else if (e.pointerId === p1PtrId) ptrTarget = pt;
                } else {
                    ptrTarget = pt;
                }
            }
        });
        const endSoccerPtr = (e) => {
            if (e.pointerId === p1PtrId) { p1PtrId = null; ptrTarget = null; }
            if (e.pointerId === p2PtrId) { p2PtrId = null; ptr2Target = null; }
        };
        canvas.addEventListener('pointerup', endSoccerPtr);
        canvas.addEventListener('pointercancel', endSoccerPtr);
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('soccer') || isTypingTarget(e)) return;
            const k = e.key.toLowerCase();
            if (onlineRole === 'guest') {
                if (e.key === 'ArrowLeft' || k === 'a') { e.preventDefault(); keys2.left = true; ptr2Target = null; }
                if (e.key === 'ArrowRight' || k === 'd') { e.preventDefault(); keys2.right = true; ptr2Target = null; }
                if (e.key === 'ArrowUp' || k === 'w') { e.preventDefault(); keys2.up = true; }
                if (e.key === ' ' || e.key === 'Enter' || k === 'f') { e.preventDefault(); if (!e.repeat) { guestKickSeq++; if (global.CubeJoin) global.CubeJoin.pushNow('soccer'); } }
                return;
            }
            if (onlineRole === 'host') {
                if (e.key === 'ArrowLeft' || k === 'a') { e.preventDefault(); keys.left = true; ptrTarget = null; }
                if (e.key === 'ArrowRight' || k === 'd') { e.preventDefault(); keys.right = true; ptrTarget = null; }
                if (e.key === 'ArrowUp' || k === 'w') { e.preventDefault(); keys.up = true; doJump(me); }
                if (e.key === ' ' || e.key === 'Enter' || k === 'f') { e.preventDefault(); if (!active && global.CubeJoin) global.CubeJoin.rematch(); else powerKick(); }
                return;
            }
            if (is2P()) {
                if (k === 'a') { e.preventDefault(); keys.left = true; ptrTarget = null; }
                if (k === 'd') { e.preventDefault(); keys.right = true; ptrTarget = null; }
                if (k === 'w') { e.preventDefault(); keys.up = true; doJump(me); }
                if (e.key === ' ' || k === 'f') { e.preventDefault(); if (!active) startSoccerGame(); else powerKick(); }
                if (e.key === 'ArrowLeft') { e.preventDefault(); keys2.left = true; ptr2Target = null; }
                if (e.key === 'ArrowRight') { e.preventDefault(); keys2.right = true; ptr2Target = null; }
                if (e.key === 'ArrowUp') { e.preventDefault(); keys2.up = true; doJump(ai); }
                if (e.key === 'Enter' || e.key === '/' || e.key === 'ArrowDown') { e.preventDefault(); if (!active) startSoccerGame(); else powerKickP2(); }
                return;
            }
            if (e.key === 'ArrowLeft' || k === 'a') { e.preventDefault(); keys.left = true; ptrTarget = null; }
            if (e.key === 'ArrowRight' || k === 'd') { e.preventDefault(); keys.right = true; ptrTarget = null; }
            if (e.key === 'ArrowUp' || k === 'w') { e.preventDefault(); keys.up = true; doJump(me); }
            if (e.key === ' ') { e.preventDefault(); if (!active) startSoccerGame(); else powerKick(); }
        });
        window.addEventListener('keyup', (e) => {
            const k = e.key.toLowerCase();
            if (k === 'a') { keys.left = false; keys2.left = false; }
            if (k === 'd') { keys.right = false; keys2.right = false; }
            if (k === 'w') { keys.up = false; keys2.up = false; }
            if (e.key === 'ArrowLeft') { keys.left = false; keys2.left = false; }
            if (e.key === 'ArrowRight') { keys.right = false; keys2.right = false; }
            if (e.key === 'ArrowUp') { keys.up = false; keys2.up = false; }
        });

        global.startSoccerGame = startSoccerGame;
        global.togglePauseSoccer = togglePauseSoccer;
        if (global.Cube3D) global.Cube3D.mountToggle('soccer', () => { if (!active) renderIdle(); else draw(); });
        if (global.Cube2P) global.Cube2P.mountToggle('soccer', () => {
            setElText('soccer-status', is2P()
                ? '👥 2P SOCCER! P1: A/D + W Jump + Space Kick • P2: ⬅️/➡️ + ⬆️ Jump + Enter Kick!'
                : '⚽ Head Soccer Cup! Jump for headers & blast flaming power kicks — first to 5 goals!');
            if (!active) renderIdle(); else { updateHud(); draw(); }
        });
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P('soccer', {
                title: '⚽ Cube Soccer',
                desc: 'Online 2-Player Head Soccer! Host (🔵 Left) vs Joiner (🔴 Right) • First to 5 goals wins!',
                allowSolo: true,
                allowLocal2P: true,
                onStartMatch(ctxInfo) {
                    onlineRole = ctxInfo.role;
                    onlineWinner = 0;
                    guestKickSeq = 0;
                    hostLastKickSeq = 0;
                    keys2 = { up: false, down: false, left: false, right: false };
                    startSoccerGame();
                    setElText('soccer-status', onlineRole === 'host'
                        ? `🌐 ONLINE 2P (${ctxInfo.code}) • You are 🔵 P1 vs ${ctxInfo.peerName} (🔴 P2) • WASD/Arrows + Space Kick!`
                        : `🌐 ONLINE 2P (${ctxInfo.code}) • You are 🔴 P2 vs ${ctxInfo.peerName} (🔵 P1) • WASD/Arrows + Space Kick!`);
                },
                onStopMatch() { onlineRole = 'none'; active = false; if (raf) cancelAnimationFrame(raf); renderIdle(); },
                onLocal2P() { onlineRole = 'none'; startSoccerGame(); },
                onSolo() { onlineRole = 'none'; startSoccerGame(); },
                packHostState() {
                    return {
                        p1: [Math.round(me.x), Math.round(me.y), Number(me.kickAnim.toFixed(2))],
                        p2: [Math.round(ai.x), Math.round(ai.y), Number(ai.kickAnim.toFixed(2))],
                        b: [Math.round(ball.x), Math.round(ball.y), Number(ball.fire.toFixed(2))],
                        s1: myGoals, s2: aiGoals,
                        over: !active && onlineWinner > 0, win: onlineWinner,
                        bn: banner.life > 0 ? banner.text : ''
                    };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return;
                    if (Array.isArray(st.p1)) { me.x = st.p1[0]; me.y = st.p1[1]; me.kickAnim = st.p1[2] || 0; }
                    if (Array.isArray(st.p2)) { ai.x = st.p2[0]; ai.y = st.p2[1]; ai.kickAnim = st.p2[2] || 0; }
                    if (Array.isArray(st.b)) { ball.x = st.b[0]; ball.y = st.b[1]; ball.fire = st.b[2] || 0; }
                    if (typeof st.s1 === 'number') myGoals = st.s1;
                    if (typeof st.s2 === 'number') aiGoals = st.s2;
                    if (st.bn) banner = { text: st.bn, life: 0.7 };
                    updateHud();
                    if (st.over && active) {
                        active = false;
                        if (raf) cancelAnimationFrame(raf);
                        if (st.win === 2) { safeCoins(12, 'Online 2P Head Soccer Win!', 'soccer', false); safeConfetti(28); }
                        draw(st.win === 2 ? '🏆 YOU WIN! (P2)' : '🏆 PLAYER 1 WINS!', `Final Score ${myGoals} - ${aiGoals} • Press Rematch!`, st.win === 2 ? '#fb7185' : '#38bdf8');
                    }
                },
                packGuestInput() {
                    return { l: keys2.left ? 1 : 0, r: keys2.right ? 1 : 0, u: keys2.up ? 1 : 0, px: ptr2Target ? Math.round(ptr2Target.x) : null, kSeq: guestKickSeq };
                },
                applyGuestInput(inp) {
                    if (!inp || onlineRole !== 'host') return;
                    keys2.left = Boolean(inp.l);
                    keys2.right = Boolean(inp.r);
                    keys2.up = Boolean(inp.u);
                    if (inp.u) doJump(ai);
                    ptr2Target = typeof inp.px === 'number' ? { x: inp.px, y: GROUND_Y - 22 } : null;
                    if (inp.kSeq && inp.kSeq > hostLastKickSeq) { hostLastKickSeq = inp.kSeq; powerKickP2(); }
                }
            });
        }
        global.__getSoccerState = () => ({ active, is2P: is2P(), p1X: me.x, p2X: ai.x, p1Y: me.y, p2Y: ai.y, myGoals, aiGoals, _testStep(dt) { update(dt); draw(); } });
        registerGame('soccer', {
            start: startSoccerGame,
            togglePause: togglePauseSoccer,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active,
            isPaused: () => paused,
            renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();
})(window);
