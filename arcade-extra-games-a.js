// =========================================================================
// 🧊 AGENT COLE'S CUBE ARCADE — EXTRA GAMES PACK A (GAMES 29–35)
// 29. Stay in the Circle  30. Cube Obby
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

    // The start box and the end box of the games. The words are as big as they can be, they fit in the box, and they are easy to read on a phone too
    const boxText = new Map();
    function layOut(ctx, w, h, title, sub, seen) {
        const key = [w, h, title, sub, Math.round(seen * 20)].join('|'), old = boxText.get(key), now = Date.now();
        if (old && now - old.at < 1500) return old; // measured again now and then: the letters of the page can come later
        const width = Math.min(w - 28, 620), room = width - 48, face = 'DynaPuff, Outfit, sans-serif', long = (t) => { const m = ctx.measureText(t); return (m && m.width) || 0; };
        let big = Math.min(38, Math.max(27, 19 / seen)); for (; big > 13; big--) { ctx.font = `900 ${big}px ${face}`; if (long(title) <= room) break; }
        let size = Math.min(27, Math.max(17, 14 / seen)), lines = [];
        for (; ; size--) { // whole parts between the dots stay together when there is room
            ctx.font = `700 ${size}px ${face}`; lines = []; let line = '';
            for (const part of sub.split(' • ')) {
                const more = line ? `${line} • ${part}` : part; if (long(more) <= room) { line = more; continue; }
                if (line) lines.push(line); line = '';
                for (const word of part.split(' ')) { const next = line ? `${line} ${word}` : word; if (line && long(next) > room) { lines.push(line); line = word; } else line = next; }
            }
            if (line) lines.push(line); if (size <= 11 || big + 46 + lines.length * size * 1.36 <= h - 24) break;
        }
        const made = { at: now, width, big, size, lines, high: big + 50 + lines.length * size * 1.36 };
        if (boxText.size > 60) boxText.clear(); boxText.set(key, made); return made;
    }
    function drawOverlay(ctx, w, h, title, sub, accent = '#fde047') {
        if (!title) return;
        const cv = ctx.canvas, seen = Math.min(1.4, Math.max(0.35, (cv && cv.clientWidth > 0 ? cv.clientWidth : w) / w)); // how big the picture is on the screen
        ctx.save();
        const box = layOut(ctx, w, h, String(title), String(sub || 'Tap screen or press START to play!'), seen), bx = (w - box.width) / 2, by = (h - box.high) / 2;
        const sunny = Boolean(global.Look3D && global.Look3D.onTop && global.Look3D.onTop(ctx)), blue = sunny ? ctx.createLinearGradient(0, by, 0, by + box.high) : null; // over a 3D picture: a bright blue card
        if (blue) { blue.addColorStop(0, '#2f8bff'); blue.addColorStop(1, '#1c57d6'); ctx.globalAlpha = 0.95; }
        ctx.fillStyle = sunny ? 'rgba(10, 30, 80, 0.3)' : 'rgba(2, 6, 23, 0.5)';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = sunny ? blue : 'rgba(15, 23, 42, 0.93)';
        ctx.strokeStyle = sunny ? '#ffffff' : accent;
        ctx.lineWidth = sunny ? 6 : 3;
        ctx.beginPath();
        ctx.roundRect(bx, by, box.width, box.high, 20);
        ctx.fill();
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.globalAlpha = 1;
        ctx.fillStyle = sunny ? '#ffe14a' : accent;
        ctx.font = `900 ${box.big}px DynaPuff, Outfit, sans-serif`;
        if (sunny) { ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(8, 28, 90, 0.65)'; ctx.strokeText(title, w / 2, by + 20 + box.big / 2); }
        ctx.fillText(title, w / 2, by + 20 + box.big / 2);
        ctx.fillStyle = '#f1f5f9';
        ctx.font = `700 ${box.size}px DynaPuff, Outfit, sans-serif`;
        box.lines.forEach((line, i) => ctx.fillText(line, w / 2, by + 32 + box.big + (i + 0.5) * box.size * 1.36));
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

    // 🕹️ The round move stick of Gobblox Escape, for every game: put a finger down and pull. It waits at its home place at the lower left.
    //   o.box, o.canvas = where it lives · o.live() = is the game running · o.zone(x, y) = may a finger start it here (0 to 1 of the picture) · o.mouse = the mouse can pull it everywhere, too
    //   o.always = you see it all the time · o.wake() = a press on the stick while the game waits · o.tap(e) = a short touch without a pull
    //   It gives x and y (-1 to 1) and held (somebody pulls it).
    function moveStick(o) {
        const { box, canvas } = o, S = { x: 0, y: 0, held: false, shown: false }; let p = null;
        const ring = document.createElement('div'), knob = document.createElement('i');
        ring.className = 'move-stick' + (o.always ? ' always' : ''); ring.hidden = true; ring.setAttribute('aria-hidden', 'true'); ring.appendChild(knob); box.appendChild(ring); S.ring = ring;
        const put = () => { knob.style.transform = `translate(${Math.round(S.x * 40)}px, ${Math.round(S.y * 40)}px)`; };
        const rest = () => { p = null; S.x = 0; S.y = 0; S.held = false; ring.classList.remove('held'); ring.style.left = ''; ring.style.top = ''; put(); };
        const pull = (e) => {
            const dx = e.clientX - p.cx, dy = e.clientY - p.cy, far = Math.hypot(dx, dy), k = Math.max(44, far);
            p.far = Math.max(p.far, Math.hypot(e.clientX - p.e.clientX, e.clientY - p.e.clientY)); S.x = far < 5 ? 0 : dx / k; S.y = far < 5 ? 0 : dy / k; put();
        };
        S.drop = rest;
        S.show = (on) => { S.shown = Boolean(on); ring.hidden = !on; if (!on) rest(); };
        S.takes = (e) => {
            if (!S.shown || p || !o.live()) return false; if (e.target === ring) return true; if (e.pointerType !== 'touch' && !o.mouse) return false;
            const r = canvas.getBoundingClientRect(); return !o.zone || o.zone((e.clientX - r.left) / (r.width || 1), (e.clientY - r.top) / (r.height || 1));
        };
        S.down = (e) => {
            const r = ring.getBoundingClientRect(), b = box.getBoundingClientRect(), hx = r.left + r.width / 2, hy = r.top + r.height / 2, home = r.width > 0 && Math.hypot(e.clientX - hx, e.clientY - hy) < r.width / 2 + 6;
            p = { id: e.pointerId, e, cx: home ? hx : e.clientX, cy: home ? hy : e.clientY, far: 0, at: performance.now(), home }; S.held = true; ring.classList.add('held');
            if (!home) { const half = (r.width || 104) / 2; ring.style.left = `${Math.round(e.clientX - b.left - half)}px`; ring.style.top = `${Math.round(e.clientY - b.top - half)}px`; }
            try { (e.target && e.target.setPointerCapture ? e.target : canvas).setPointerCapture(e.pointerId); } catch (_) {}
            if (e.preventDefault) e.preventDefault(); pull(e);
        };
        ring.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (!o.live() && o.wake) o.wake(); if (S.takes(e)) S.down(e); });
        window.addEventListener('pointermove', (e) => { if (p && e.pointerId === p.id) pull(e); });
        const lift = (e) => { if (!p || e.pointerId !== p.id) return; const was = p; rest(); if (e.type === 'pointerup' && o.tap && !was.home && was.far < 9 && performance.now() - was.at < 350) o.tap(was.e); };
        for (const w of ['pointerup', 'pointercancel', 'lostpointercapture']) window.addEventListener(w, lift);
        window.addEventListener('blur', rest);
        return S;
    }

    function registerGame(id, api) {
        registry[id] = api;
    }

    // With friends (Host / Join): a game asks playAgain(id) before it starts. true = the room starts the next round for everybody
    function playAgain(id) { const J = global.CubeJoin; return Boolean(J && typeof J.again === 'function' && J.again(id)); }
    function againText(id) { const J = global.CubeJoin; return J && typeof J.over === 'function' ? J.over(id) : 'Tap or press START to play again!'; }

    // Who taps very fast or holds a key down when the game ends wants to see the result first: such a tap or key never starts the next game
    const old = { id: '', on: false, t: 0, from: 0, keys: {} };
    function tooEarly(e) {
        if (!e || typeof e.stopImmediatePropagation !== 'function' || isTypingTarget(e)) return;
        const panel = document.querySelector('.game-panel.active'), id = panel && panel.id ? String(panel.id).replace('panel-', '') : '', g = registry[id]; if (!g || typeof g.isActive !== 'function') return;
        const tap = e.type === 'pointerdown'; if (tap && !(e.target && e.target.id === 'canvas-' + id)) return;
        const on = Boolean(g.isActive()), now = Date.now(); let stop = false;
        if (!tap && e.repeat) stop = !on && old.keys[e.code] === id; else {
            if (!tap) old.keys[e.code] = on ? id : '';
            if (!on && old.on && old.id === id && now - old.t < 650) { if (!old.from) old.from = now; stop = now - old.from < 1100; }
            if (stop) old.t = now; else Object.assign(old, { id, on, t: now, from: 0 });
        }
        if (stop) { e.stopImmediatePropagation(); if (typeof e.preventDefault === 'function' && (tap || /^(Space|Arrow|Enter)/.test(e.code || ''))) e.preventDefault(); }
    }
    if (typeof global.addEventListener === 'function') { global.addEventListener('pointerdown', tooEarly, true); global.addEventListener('keydown', tooEarly, true); }

    const ExtraArcadeGames = {
        registry,
        helpers: {
            safeSfx, safeAudio, safeCoins, safeConfetti,
            saveBestScore, readBestScore, setElText,
            isPanelActive, isTypingTarget, getCanvasPoint,
            drawOverlay, drawMiniCubie, registerGame, moveStick, playAgain, againText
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
                if (g && g.isActive && g.isActive()) continue; // a file that comes late must not touch a game that is already running
                if (g && g.reloadBest) g.reloadBest();
                if (g && g.renderIdle && isPanelActive(id)) g.renderIdle(); // the others paint when they open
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
    // GAME 29: ⭕ STAY IN THE CIRCLE
    // A block-world survival game: a camera behind you, block avatars with cube heads, a stud plate high in the
    // sky, 47 different challenges, 8 maps, pushing, power-ups, health, chat, a leaderboard and a lobby.
    // =========================================================================
    (function initCircleGame() {
        const canvas = document.getElementById('canvas-circle');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = 720, H = 460, SC = (canvas.width || W) / W, TAU = Math.PI * 2, SIZE = 2000, MID = SIZE / 2, OPEN_R = 380; // the map and the first circle: a lot of room for 12 cubies
        const BEST_KEY = 'cube_circle_best', OUT_LIMIT_SEC = 2.4, BOT_LIMIT = 2.2;
        const NAMES = ['NoobCube', 'BloxPro', 'Speed3x3', 'ObbieKid', 'Turbo2x2', 'NeonBot', 'Mega5x5', 'EpicCube', 'CoolGuy', 'PixelCat', 'GoldRush'];
        const HUES = [['#facc15', '#3b82f6', '#22c55e', '#f97316'], ['#ef4444', '#fb923c', '#fde047', '#f8fafc'], ['#38bdf8', '#a855f7', '#ec4899', '#f8fafc'], ['#4ade80', '#14b8a6', '#22d3ee', '#fde047'], ['#f472b6', '#fb7185', '#fde047', '#a78bfa'], ['#60a5fa', '#818cf8', '#c084fc', '#f8fafc']];
        const CLOTHES = [['#2f7de1', '#274690'], ['#d63c3c', '#2b2b35'], ['#20a464', '#6b4a2b'], ['#8a4fd8', '#23233a'], ['#f08a24', '#3b4a63'], ['#e2539b', '#ffffff'], ['#1fa7b8', '#1d3557'], ['#f2c230', '#5b3b1c'], ['#4c5a6e', '#a02c2c'], ['#76c043', '#2f4f2f'], ['#f4f4f6', '#3066be'], ['#0d9ad8', '#1e6b2f']];
        const HATS = ['cap', '', 'party', '', 'phones', 'cap', '', 'top', 'cap', 'ears', 'crown'];
        const CHAT = { start: ['hi everyone!!', 'ez win', 'gl hf', 'lets gooo', 'who wants to team?', 'i am the best cubie'], hurt: ['ouch!', 'noooo', 'hey!!', 'not fair lol', 'who did that'], out: ['OOF', 'nooooo!', 'lag!!!', 'gg', 'rematch pls'], safe: ['too easy', 'haha', 'wow', 'that was close!', 'lol', 'POG'], push: ['yeet!', 'bye bye', 'boop!', 'sorry not sorry'] };
        const MAPS = [
            { name: 'CLASSIC BASEPLATE', sky: ['#3f9bea', '#bfe6ff'], a: '#4fae4a', b: '#48a344', side: '#7a5a3a', ring: '#7CFF6B', deco: 'tree', sea: '#cfeaff' },
            { name: 'FROZEN LAKE', sky: ['#5aa7dd', '#e6f6ff'], a: '#dcf1fb', b: '#cbe7f6', side: '#8fb9d1', ring: '#38bdf8', deco: 'pine', sea: '#eaf7ff' },
            { name: 'VOLCANO', sky: ['#3a1420', '#f0733a'], a: '#5a4a4c', b: '#524245', side: '#33272b', ring: '#ffd34d', deco: 'rock', sea: '#ff7a2f' },
            { name: 'CANDY LAND', sky: ['#ff9ed1', '#ffe9f4'], a: '#ffb3d6', b: '#ffa6ce', side: '#a5613c', ring: '#7c3aed', deco: 'candy', sea: '#fff2f8' },
            { name: 'SPACE STATION', sky: ['#050716', '#2a2360'], a: '#7a86a0', b: '#6f7b95', side: '#3c4560', ring: '#5CF2FF', deco: 'space', sea: '#1b1747' },
            { name: 'SUNNY BEACH', sky: ['#28a5e6', '#d9f6ff'], a: '#f3dca0', b: '#ecd394', side: '#c79a5b', ring: '#0ea5e9', deco: 'palm', sea: '#53c8e8' },
            { name: 'NEON CITY', sky: ['#120a2e', '#7b2a8c'], a: '#353a55', b: '#2f344d', side: '#1a1c30', ring: '#ff5CF0', deco: 'tower', sea: '#3a1a5a' },
            { name: 'TOY ROOM', sky: ['#f6c56b', '#fff1cf'], a: '#c98d53', b: '#c1854c', side: '#8a5a30', ring: '#2563eb', deco: 'toy', sea: '#ffe3ad' }
        ];
        const POWERS = { speed: ['💨', 'SPEED COIL!', '#38bdf8'], jump: ['🦘', 'GRAVITY COIL!', '#a855f7'], shield: ['🛡️', 'SHIELD!', '#facc15'], glove: ['🥊', 'MEGA GLOVE!', '#ef4444'], heart: ['❤️', 'FULL HEALTH!', '#fb7185'] };
        const JUMP_BTN = { x: W - 62, y: H - 58, r: 40 }, PUSH_BTN = { x: W - 146, y: H - 44, r: 30 };
        const JOY_HOME = { x: 86, y: H - 80, baseR: 50, knobR: 22, maxDist: 42 };

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), round = 1, clock = 0, done = 0, bag = [], map = 0;
        let player = null, rivals = [], circle = { x: MID, y: MID, r: OPEN_R, tx: MID, ty: MID, tr: OPEN_R }, twin = null;
        let coins = [], powers = [], powerCd = 8, bits = [], popups = [], killFeed = [], ev = { type: 'CALM', timer: 3.4, max: 3.4, age: 0, d: {} };
        let joy = { ptrId: null, baseX: JOY_HOME.x, baseY: JOY_HOME.y, knobX: JOY_HOME.x, knobY: JOY_HOME.y, dx: 0, dy: 0, fresh: null }, look = { ptrId: null, x: 0, y: 0 };
        const keys = { up: false, down: false, left: false, right: false, camL: false, camR: false }; let pressed = 0;
        let auto = false, lastBeep = 0, shake = 0, place = 12;
        let onlineRole = 'none', onlineSlot = 0, onlineRoster = [], onlineWinnerSlot = -1, onlineWinnerName = '', onlineNew = false, stamp = 0;
        let guestInputs = Object.create(null), guestJumpSeq = 0, guestPushSeq = 0, hostLastJumpSeq = Object.create(null), hostLastPushSeq = Object.create(null), hostHeard = Object.create(null), matchOf = '';

        const rnd = (a = 1, b = 0) => b + Math.random() * (a - b), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), any = (l) => l[Math.floor(Math.random() * l.length)], far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
        const everyone = () => [player].concat(rivals), living = () => everyone().filter((a) => a && a.alive !== false), limit = (a) => (a === player || a.humanSlot > 0 ? OUT_LIMIT_SEC : BOT_LIMIT);
        const hard = () => Math.min(1, (round - 1) * 0.13 + done * 0.035);
        const spot = (part = 0.8) => { const a = rnd(TAU), r = Math.sqrt(Math.random()) * circle.r * part; return { x: circle.x + Math.cos(a) * r, y: circle.y + Math.sin(a) * r }; };

        function resetJoystick() { Object.assign(joy, { ptrId: null, baseX: JOY_HOME.x, baseY: JOY_HOME.y, knobX: JOY_HOME.x, knobY: JOY_HOME.y, dx: 0, dy: 0, fresh: null }); look.ptrId = null; }
        function updateJoystickFromPoint(pt) {
            if (joy.fresh && Math.hypot(pt.x - joy.fresh.x, pt.y - joy.fresh.y) > 6) { joy.baseX = joy.fresh.x; joy.baseY = joy.fresh.y; joy.fresh = null; }
            const rx = pt.x - joy.baseX, ry = pt.y - joy.baseY, dist = Math.hypot(rx, ry), a = Math.atan2(ry, rx);
            if (!joy.fresh && dist > JOY_HOME.maxDist) { joy.baseX = pt.x - Math.cos(a) * JOY_HOME.maxDist; joy.baseY = pt.y - Math.sin(a) * JOY_HOME.maxDist; }
            const k = Math.min(JOY_HOME.maxDist, dist), mag = dist < 4 ? 0 : Math.min(1, dist / JOY_HOME.maxDist);
            joy.knobX = joy.baseX + Math.cos(a) * k; joy.knobY = joy.baseY + Math.sin(a) * k; joy.dx = Math.cos(a) * mag; joy.dy = Math.sin(a) * mag;
        }
        // What you press, turned to the direction of the camera. When you hold two keys against each other, the last one wins
        const axis = (a, b) => ((keys[a] || 0) > (keys[b] || 0) ? 1 : keys[b] ? -1 : 0);
        function myInput() {
            let ix = axis('right', 'left'), iy = axis('down', 'up');
            if (ix || iy) { const m = Math.hypot(ix, iy); ix /= m; iy /= m; } else if (joy.ptrId !== null && !(joy.fresh && performance.now() - joy.fresh.t < 130)) { ix = joy.dx; iy = joy.dy; }
            const q = cam.top ? 0 : cam.yaw, c = Math.cos(q), s = Math.sin(q); return [ix * c - iy * s, ix * s + iy * c]; // the same turn as the picture: right on the glass is always right
        }

        // ---- people
        function newBody(o) { return Object.assign({ x: MID, y: MID, z: 0, vx: 0, vy: 0, vz: 0, fx: 0, fy: 1, outSec: 0, hitCd: 0, pushCd: 0, pushT: 0, size: 1, alive: true, speed: 0, jump: 0, shield: 0, glove: 0, wins: 0, humanSlot: 0, say: '', sayT: 0, by: '', byT: 0, skill: 0.6, wT: 0, wA: rnd(TAU), lag: 0.5, view: null }, o); }
        function setPlaces() { everyone().forEach((a, i, l) => { const g = (i / l.length) * TAU + Math.PI / 2; Object.assign(a, { x: circle.x + Math.cos(g) * circle.r * 0.62, y: circle.y + Math.sin(g) * circle.r * 0.62, z: 0, vx: 0, vy: 0, vz: 0, fx: -Math.cos(g), fy: -Math.sin(g), outSec: 0, hitCd: 0, view: null }); }); }
        function spawnRivals() {
            const old = rivals;
            rivals = NAMES.map((name, i) => {
                const friend = onlineRole !== 'none' && i < 3 ? onlineRoster.find((r) => r.slot === i + 1) : null;
                return newBody({ name: friend ? friend.name : name, humanSlot: friend ? friend.slot : 0, look: i + 1, wins: old[i] ? old[i].wins : 0, skill: Math.min(0.96, rnd(0.86, 0.36) + (round - 1) * 0.04), wA: rnd(TAU) });
            });
        }
        function aliveTotal() { return living().length; }
        function talk(a, kind, chance = 1) { if (a.humanSlot || a === player || Math.random() > chance) return; a.say = any(CHAT[kind]); a.sayT = 2.2; }
        function addFeed(msg, color = '#fde047') { killFeed.unshift({ msg, color, life: 4.5 }); if (killFeed.length > 4) killFeed.pop(); }
        function burst(x, y, z, colors, n = 14, s = 4.5) { for (let i = 0; i < n; i++) { const a = rnd(TAU), v = rnd(s, 1); bits.push({ x, y, z: z + rnd(20), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(8, 2), r: rnd(6, 2.5), color: any(colors), life: rnd(60, 30) }); } if (bits.length > 130) bits.splice(0, bits.length - 130); }
        function pop(a, text, color) { popups.push({ x: a.x, y: a.y, z: (a.z || 0) + 62, text, color, life: 46 }); if (popups.length > 14) popups.shift(); }

        function updateHud() {
            setElText('circle-score', Math.floor(score)); setElText('circle-alive', `${aliveTotal()}/12`); setElText('circle-round', round); setElText('circle-best', best);
        }
        function status() { const c = CH[ev.type], st = document.getElementById('circle-status'); if (st) st.textContent = `${c.icon} ${c.name}! ${c.hint}`; }

        // ---- the ground: pillars are high, holes and lava are open
        const lavaOn = () => ev.type === 'FLOOD' && ev.age > 4.2 && ev.timer > 0.4;
        function floorAt(x, y) { if (ev.type === 'FLOOD') for (const p of ev.d.p || []) if (Math.hypot(x - p.x, y - p.y) < p.r) return p.h * Math.min(1, ev.age / 0.8) * Math.min(1, Math.max(0, ev.timer / 0.4)); return 0; }
        function openAt(x, y) { // true = lava or a hole is here
            const d = ev.d; const r = Math.hypot(x - circle.x, y - circle.y);
            if (ev.type === 'DONUT') return r < d.r - 5;
            if (ev.type === 'COLOURS') return d.drop > 0 && r < circle.r && slice(x, y) !== d.pick;
            if (ev.type === 'PIZZA') return r > 6 && r < circle.r && (d.gone || []).includes(Math.floor(((Math.atan2(y - circle.y, x - circle.x) % TAU) + TAU) % TAU / TAU * 8) % 8);
            if (ev.type === 'TILES') return (d.t || []).some((t) => t.t <= 0 && Math.abs(x - t.x) < 40 && Math.abs(y - t.y) < 40);
            return lavaOn() && r < circle.r + 14 && floorAt(x, y) < 6;
        }
        const slice = (x, y) => Math.floor((((Math.atan2(y - circle.y, x - circle.x) + (ev.d.turn || 0)) % TAU) + TAU) % TAU / TAU * 6) % 6;
        const inside = (a, room = 4) => (ev.type === 'TELEPORT' && ev.d.t > 0) || far(a, circle) < circle.r - room || Boolean(twin && far(a, twin) < twin.r - room);

        // ---- hits, pushes, falling out
        function hurt(a, part, kx = 0, ky = 0, up = 0, by = '') {
            if (!a || a.alive === false || a.hitCd > 0 || ev.type === 'CALM' || ev.type === 'WIN') return false;
            a.hitCd = 0.55; const k = a.shield > 0 ? 0.35 : 1; if (a.shield <= 0) a.outSec += part * limit(a) * (a === player ? 0.85 : 1.15);
            a.vx += kx * k; a.vy += ky * k; if (up) { a.vz = Math.max(a.vz, up * k); a.z = Math.max(a.z, 0.2); } if (by) { a.by = by; a.byT = 3; }
            burst(a.x, a.y, a.z + 20, a.shield > 0 ? ['#fde047', '#ffffff'] : ['#ffffff', '#fca5a5', '#ef4444'], 7, 3);
            if (a === player) { safeSfx('bonk'); shake = 8; pop(a, a.shield > 0 ? '🛡️ BLOCKED!' : `-${Math.round(part * 85)} ❤️`, a.shield > 0 ? '#fde047' : '#f87171'); } else talk(a, 'hurt', 0.25);
            return true;
        }
        function doPush(a) {
            if (a.alive === false || a.pushCd > 0) return; const party = ev.type === 'PUSHPARTY', big = a.glove > 0 || party; a.pushCd = party ? 0.4 : 0.95; a.pushT = 0.28;
            if (a === player) safeSfx('jump'); let hit = false;
            for (const b of living()) {
                if (b === a) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; if (d > 44 + 16 * a.size || Math.abs(a.z - b.z) > 34 || (dx * a.fx + dy * a.fy) / d < 0.25) continue;
                const f = (party ? 20 : big ? 17 : 11.5) * (b.shield > 0 ? 0.4 : 1); b.vx += dx / d * f; b.vy += dy / d * f; b.vz = Math.max(b.vz, big ? 5 : 3); b.z = Math.max(b.z, 0.2); b.by = a.name || 'You'; b.byT = 3; hit = true; burst(b.x, b.y, 26, ['#ffffff', '#fde047'], 6, 3);
            }
            if (hit) { if (a === player || far(a, player) < 160) safeSfx('bonk'); if (a === player) { score += 5; pop(a, '🥊 PUSH! +5', '#fde047'); } else talk(a, 'push', 0.35); }
        }
        function leap(a, k = 1) { if (a.alive === false || a.z > floorAt(a.x, a.y) + 1.5) return false; a.vz = (a.jump > 0 ? 11.6 : 8.7) * k; a.z += 0.3; return true; }
        function doJump() {
            if (!active || paused) return;
            if (onlineRole === 'guest') { guestJumpSeq++; safeSfx('jump'); if (global.CubeJoin) global.CubeJoin.pushNow('circle'); return; }
            if (leap(player)) { safeSfx('jump'); burst(player.x, player.y, 0, ['#ffffff', '#dbeafe'], 5, 2); }
        }
        function pressPush() {
            if (!active || paused) return;
            if (onlineRole === 'guest') { guestPushSeq++; safeSfx('jump'); if (global.CubeJoin) global.CubeJoin.pushNow('circle'); return; }
            doPush(player);
        }
        function knockOut(a, how) {
            if (a.alive === false) return; const left = aliveTotal() - 1; a.alive = false; a.outAt = clock; a.view = null; burst(a.x, a.y, Math.max(0, a.z) + 16, HUES[(a.look || 0) % HUES.length], 22, 5); safeSfx(a === player ? 'crash' : 'bonk');
            const who = a === player ? (onlineRole === 'host' ? 'Host' : 'You') : a.name;
            addFeed(a.byT > 0 && a.by !== who ? `🥊 ${a.by} pushed ${who} out! (${left} left)` : `💥 ${who} ${how} (${left} left)`, '#fca5a5');
            if (a !== player) { a.say = any(CHAT.out); a.sayT = 3; score += 12; pop(a, `${a.name} OUT! +12`, '#fca5a5'); if (a.byT > 0 && a.by === (player.name || 'You')) { score += 15; safeCoins(2, 'You pushed a rival out!', 'circle', true); pop(player, '🥊 KNOCK-OUT! +15', '#fde047'); } else safeCoins(1, 'Rival Out!', 'circle', true); return; }
            if (onlineRole !== 'host') { place = left + 1; finishCircle(how); }
        }

        // =====================================================================
        // THE CHALLENGES. start(d) builds it, step(d, dt) runs it, want(a, d) tells a robot where to go, leap(a, d) when to jump.
        // Everything in d is plain data, so a friend online sees the same.
        // =====================================================================
        const drift = (speed) => { const dx = circle.tx - circle.x, dy = circle.ty - circle.y, l = Math.hypot(dx, dy); if (l < speed) return true; circle.x += dx / l * speed; circle.y += dy / l * speed; return false; };
        const newTarget = (least = 300) => { const pad = circle.tr + 45; for (let i = 0; i < 12; i++) { circle.tx = rnd(SIZE - pad, pad); circle.ty = rnd(SIZE - pad, pad); if (far({ x: circle.tx, y: circle.ty }, circle) > least) break; } };
        const flee = (a, o, r) => { const d = far(a, o) || 1; if (d > r) return null; const g = { x: a.x + (a.x - o.x) / d * 60, y: a.y + (a.y - o.y) / d * 60 }; if (far(g, circle) > circle.r - 16) { const t = Math.atan2(a.y - circle.y, a.x - circle.x) + 0.9 * (a.wA > Math.PI ? 1 : -1); return { x: circle.x + Math.cos(t) * circle.r * 0.7, y: circle.y + Math.sin(t) * circle.r * 0.7 }; } return g; };
        const lineGap = (a, l) => (a.x - l.x) * -Math.sin(l.a) + (a.y - l.y) * Math.cos(l.a), along = (a, l) => (a.x - l.x) * Math.cos(l.a) + (a.y - l.y) * Math.sin(l.a);
        const CH = {
            CALM: { icon: '⏳', name: 'GET READY', hint: 'Stay inside the glowing circle!', t: 3.4 },
            WIN: { icon: '👑', name: 'WINNER', hint: 'Last cubie standing! The next map comes now!', t: 3.4 },
            MOVE: { icon: '🏃', name: 'RUNAWAY CIRCLE', hint: 'The circle runs away! Follow it!', t: 9, r: 270, start: () => newTarget(), step: (d, dt) => { if (drift((2.35 + hard() * 0.8) * dt * 60)) newTarget(); } },
            SHRINK: { icon: '📏', name: 'TINY CIRCLE', hint: 'It gets very small! Squeeze to the middle!', t: 8, r: 140 },
            SWEEPER: { icon: '🔄', name: 'SPINNING BEAM', hint: 'JUMP over the red bar!', t: 9.5, r: 320, start: (d) => { d.a = rnd(TAU); d.n = hard() > 0.45 ? 2 : 1; d.v = (1.25 + hard() * 0.7) * any([-1, 1]); },
                step: (d, dt) => { d.a += d.v * dt * Math.min(1, ev.age / 1.5); for (const a of living()) for (let k = 0; k < d.n; k++) { const g = d.a + k * Math.PI / 2, l = { x: circle.x, y: circle.y, a: g }, p = lineGap(a, l); if (Math.abs(p) < 9 + Math.abs(along(a, l) * d.v) * dt * 0.4 && Math.abs(along(a, l)) < circle.r + 10 && a.z < 17) { const o = far(a, circle) || 1; hurt(a, 0.2, (a.x - circle.x) / o * 6, (a.y - circle.y) / o * 7, 4); } } },
                leap: (a, d) => { for (let k = 0; k < d.n; k++) { const l = { x: circle.x, y: circle.y, a: d.a + k * Math.PI / 2 }, p = lineGap(a, l), s = along(a, l) * d.v; if (Math.abs(p) < 14 + Math.abs(s) * 0.2 && p * s > 0) return true; } return false; } },
            METEOR: { icon: '☄️', name: 'CUBE METEORS', hint: 'Get out of the red rings!', t: 9, r: 330, start: (d) => { d.m = []; d.cd = 0.4; },
                step: (d, dt) => { d.cd -= dt; if (d.cd <= 0 && ev.timer > 1.6) { d.cd = 0.26 - hard() * 0.1; const p = Math.random() < 0.35 ? any(living()) : spot(0.95); d.m.push({ x: p.x, y: p.y, t: 1.35, r: 50 }); } for (let i = d.m.length - 1; i >= 0; i--) { const m = d.m[i], was = m.t; m.t -= dt; if (was > 0 && m.t <= 0) { boom(m.x, m.y, m.r, 0.34); } if (m.t < -0.35) d.m.splice(i, 1); } },
                want: (a, d) => { const m = d.m.filter((q) => q.t > 0 && q.t < 1.2).sort((p, q) => far(a, p) - far(a, q))[0]; return m ? flee(a, m, m.r + 16) : null; } },
            WIND: { icon: '🌪️', name: 'STORM WIND', hint: 'Run against the wind!', t: 8.5, r: 270, start: (d) => { d.a = rnd(TAU); d.f = 0.66 + hard() * 0.2; d.cd = 3; }, step: (d, dt) => { d.cd -= dt; if (d.cd <= 0) { d.cd = 2.8; d.a += rnd(3.6, 1.8); } const g = 0.75 + 0.35 * Math.sin(ev.age * 2.4); for (const a of living()) { a.vx += Math.cos(d.a) * d.f * g * dt * 60; a.vy += Math.sin(d.a) * d.f * g * dt * 60; } }, want: (a, d) => ({ x: circle.x - Math.cos(d.a) * circle.r * 0.4, y: circle.y - Math.sin(d.a) * circle.r * 0.4 }) },
            ICE: { icon: '🧊', name: 'SLIPPERY ICE', hint: 'You slide! Turn early!', t: 9, r: 290, start: () => newTarget(140), step: (d, dt) => { if (drift(1.05 * dt * 60)) newTarget(140); } },
            TELEPORT: { icon: '📍', name: 'NEW CIRCLE', hint: 'Run to the YELLOW circle!', t: 7.6, r: 0, start: (d) => { const r = 235 - hard() * 40, lo = r + 40, hi = SIZE - r - 40; for (let i = 0; i < 60; i++) { const g = rnd(TAU), l = rnd(680, 460); d.x = circle.x + Math.cos(g) * l; d.y = circle.y + Math.sin(g) * l; if (d.x > lo && d.x < hi && d.y > lo && d.y < hi) break; } d.x = clamp(d.x, lo, hi); d.y = clamp(d.y, lo, hi); d.r = r; d.t = 4.5; }, step: (d, dt) => { if (d.t > 0) { d.t -= dt; if (d.t <= 0) { Object.assign(circle, { x: d.x, y: d.y, r: d.r, tx: d.x, ty: d.y, tr: d.r }); safeSfx('upgrade'); burst(circle.x, circle.y, 10, ['#fde047', '#ffffff'], 24, 7); } } }, want: (a, d) => (d.t > 0 ? { x: d.x + Math.cos(a.wA) * d.r * 0.5, y: d.y + Math.sin(a.wA) * d.r * 0.5 } : null) },
            LASERS: { icon: '⚡', name: 'LASER SHOW', hint: 'Leave the pink lines or JUMP!', t: 9, r: 310, start: (d) => { d.l = []; d.cd = 0.3; },
                step: (d, dt) => { d.cd -= dt; if (d.cd <= 0 && ev.timer > 1.9) { d.cd = 1 - hard() * 0.35; const p = Math.random() < 0.55 ? any(living()) : spot(0.7), n = 1 + (Math.random() < 0.35 + hard() ? 1 : 0), g = rnd(Math.PI); for (let k = 0; k < n; k++) d.l.push({ x: p.x, y: p.y, a: g + k * Math.PI / 2, t: 1.2 }); } for (let i = d.l.length - 1; i >= 0; i--) { const l = d.l[i], was = l.t; l.t -= dt; if (was > 0 && l.t <= 0) safeSfx('laser'); if (l.t <= 0) for (const a of living()) { const p = lineGap(a, l); if (Math.abs(p) < 14 && Math.abs(along(a, l)) < 660 && a.z < 20) hurt(a, 0.28, -Math.sin(l.a) * Math.sign(p || 1) * 8, Math.cos(l.a) * Math.sign(p || 1) * 8, 3); } if (l.t < -0.4) d.l.splice(i, 1); } },
                want: (a, d) => { for (const l of d.l) if (l.t > -0.4 && Math.abs(lineGap(a, l)) < 36) { const s = Math.sign(lineGap(a, l) || 1); return { x: a.x - Math.sin(l.a) * s * 60, y: a.y + Math.cos(l.a) * s * 60 }; } return null; }, leap: (a, d) => d.l.some((l) => l.t < 0.12 && Math.abs(lineGap(a, l)) < 22) },
            COINS: { icon: '💰', name: 'COIN RAIN', hint: 'Catch as many coins as you can!', t: 8, r: 360, start: (d) => { d.cd = 0; }, step: (d, dt) => { d.cd -= dt; if (d.cd <= 0 && coins.length < 26) { d.cd = 0.17; coins.push({ ...spot(0.92), z: 170, t: 7 }); } }, want: (a) => coins.slice().sort((p, q) => far(a, p) - far(a, q))[0] || null },
            DONUT: { icon: '🍩', name: 'LAVA DONUT', hint: 'The middle turns into lava! Stay on the ring!', t: 9.5, r: 360, start: (d) => { d.r = 0; }, step: (d, dt) => { if (ev.age > 1.2) d.r = Math.min(circle.r * (0.5 + hard() * 0.16), d.r + 66 * dt); }, want: (a, d) => { const g = Math.atan2(a.y - circle.y, a.x - circle.x) + Math.sin(a.wA + ev.age * 0.4) * 0.35, r = (d.r + circle.r) / 2 + 4; return { x: circle.x + Math.cos(g) * r, y: circle.y + Math.sin(g) * r }; } },
            COLOURS: { icon: '🎨', name: 'COLOUR FLOOR', hint: 'Run to the colour that you see on the big sign!', t: 12.2, r: 340, start: (d) => { Object.assign(d, { pick: Math.floor(rnd(6)), turn: rnd(TAU), wait: 4 - hard() * 0.8, drop: 0 }); }, step: (d, dt) => { if (d.drop > 0) { d.drop -= dt; if (d.drop <= 0) { d.turn += rnd(4, 1); d.pick = (d.pick + 1 + Math.floor(rnd(5))) % 6; d.wait = 3.5 - hard() * 0.8; } } else if ((d.wait -= dt) <= 0) { d.drop = 1.5; safeSfx('explosion'); } }, want: (a, d) => { const g = (d.pick + 0.3 + 0.4 * (a.wA / TAU)) / 6 * TAU - d.turn, r = circle.r * (0.4 + 0.35 * a.skill); return { x: circle.x + Math.cos(g) * r, y: circle.y + Math.sin(g) * r }; } },
            BOULDERS: { icon: '🎲', name: 'ROLLING GIANT CUBES', hint: 'Big cubes roll over the circle! Dodge!', t: 9.5, r: 320, start: (d) => { d.b = []; d.cd = 0.4; }, step: (d, dt) => { d.cd -= dt; if (d.cd <= 0 && ev.timer > 2.4) { d.cd = 0.62 - hard() * 0.22; const g = rnd(TAU), aim = Math.random() < 0.45 ? any(living()) : spot(0.7), v = 5.6 + hard() * 1.6; d.b.push({ x: aim.x - Math.cos(g) * 680, y: aim.y - Math.sin(g) * 680, vx: Math.cos(g) * v, vy: Math.sin(g) * v, r: 38, s: 0 }); } for (let i = d.b.length - 1; i >= 0; i--) { const b = d.b[i]; b.x += b.vx * dt * 60; b.y += b.vy * dt * 60; b.s += dt * 60; for (const a of living()) if (a.z < b.r * 1.7 && far(a, b) < b.r + 9 * a.size) hurt(a, 0.32, b.vx * 1.7, b.vy * 1.7, 5); if (b.s * Math.hypot(b.vx, b.vy) > 1500) d.b.splice(i, 1); } },
                want: (a, d) => { for (const b of d.b) { const v = Math.hypot(b.vx, b.vy), g = Math.atan2(b.vy, b.vx), l = { x: b.x, y: b.y, a: g }, p = lineGap(a, l), q = along(a, l); if (q > -10 && q < v * 60 && Math.abs(p) < b.r + 20) { const s = Math.sign(p || 1); return { x: a.x - Math.sin(g) * s * 90, y: a.y + Math.cos(g) * s * 90 }; } } return null; } },
            SHOCK: { icon: '💥', name: 'SHOCK WAVES', hint: 'JUMP over every ring!', t: 10, r: 320, start: (d) => { d.w = []; d.cd = 1.1; }, step: (d, dt) => { d.cd -= dt; if (d.cd <= 0 && ev.timer > 1.7) { d.cd = 1.65 - hard() * 0.45; d.w.push({ r: 14 }); shake = Math.max(shake, 5); safeSfx('explosion'); } for (let i = d.w.length - 1; i >= 0; i--) { const w = d.w[i]; w.r += (3.7 + hard() * 1.2) * dt * 60; for (const a of living()) { const r = far(a, circle); if (Math.abs(r - w.r) < 9 && a.z < 13) hurt(a, 0.24, (a.x - circle.x) / (r || 1) * 7.5, (a.y - circle.y) / (r || 1) * 7.5, 4); } if (w.r > circle.r + 40) d.w.splice(i, 1); } }, leap: (a, d) => d.w.some((w) => { const g = far(a, circle) - w.r; return g > 4 && g < 60; }) },
            BOUNCE: { icon: '🤸', name: 'TRAMPOLINE FLOOR', hint: 'Everybody bounces! Steer in the air!', t: 8.5, r: 215, step: () => { for (const a of living()) if (a.z <= 0.01) { a.vz = 10.5; a.z = 0.2; if (a === player) safeSfx('jump'); } } },
            DARK: { icon: '🌙', name: 'LIGHTS OUT', hint: 'It is dark! Follow the glowing ring!', t: 9.5, r: 240, start: () => newTarget(190), step: (d, dt) => { if (drift(1.8 * dt * 60)) newTarget(190); } },
            BOMB: { icon: '💣', name: 'HOT POTATO', hint: 'The one with the bomb runs faster. Touch somebody to pass it on!', t: 9.6, r: 290, start: (d) => { const l = living(); d.who = everyone().indexOf(any(l)); d.cd = 1; d.t = 8.6; }, step: (d, dt) => { const l = everyone(), h = l[d.who]; d.cd -= dt; if (d.t <= 0) return; if (!h || h.alive === false) { d.who = l.indexOf(any(living())); d.cd = 0.6; return; } h.speed = Math.max(h.speed, 0.12); if (d.cd <= 0) for (const b of living()) if (b !== h && far(b, h) < 26 + 8 * (h.size - 1) && Math.abs(b.z - h.z) < 36) { d.who = l.indexOf(b); d.cd = 0.55; if (b === player || h === player) safeSfx('warning'); if (b === player) pop(player, '💣 YOU HAVE IT!', '#f87171'); break; } d.t -= dt; if (d.t <= 0) { boom(h.x, h.y, 84, 0.3, h); h.hitCd = 0; hurt(h, 0.95, 0, 0, 9); d.x = h.x; d.y = h.y; } }, want: (a, d) => { const h = everyone()[d.who]; if (!h || d.t <= 0) return null; if (h === a) { const n = living().filter((b) => b !== a).sort((p, q) => far(a, p) - far(a, q))[0]; return n ? { x: n.x, y: n.y } : null; } return flee(a, h, 160); } },
            TRAIN: { icon: '🚂', name: 'CUBE EXPRESS', hint: 'Get off the rails! The train does not stop!', t: 10, r: 320, start: (d) => { d.l = []; d.cd = 0.2; }, step: (d, dt) => { d.cd -= dt; if (d.cd <= 0 && ev.timer > 3.2) { d.cd = 1.25 - hard() * 0.4; const p = Math.random() < 0.5 ? any(living()) : spot(0.6); d.l.push({ x: p.x, y: p.y, a: rnd(TAU), t: 1.5, p: -940 }); safeSfx('warning'); } for (let i = d.l.length - 1; i >= 0; i--) { const l = d.l[i]; if (l.t > 0) { l.t -= dt; continue; } l.p += 15 * dt * 60; for (const a of living()) { const q = along(a, l), g = lineGap(a, l); if (Math.abs(g) < 34 && q < l.p && q > l.p - 364 && a.z < 62) hurt(a, 0.45, Math.cos(l.a) * 5 - Math.sin(l.a) * Math.sign(g || 1) * 9, Math.sin(l.a) * 5 + Math.cos(l.a) * Math.sign(g || 1) * 9, 6); } if (l.p > 1320) d.l.splice(i, 1); } }, want: (a, d) => { for (const l of d.l) if (Math.abs(lineGap(a, l)) < 56 && along(a, l) > l.p - 374) { const s = Math.sign(lineGap(a, l) || 1); return { x: a.x - Math.sin(l.a) * s * 100, y: a.y + Math.cos(l.a) * s * 100 }; } return null; } },
            STOMP: { icon: '🦶', name: 'GIANT CUBE STOMP', hint: 'A giant cube jumps after you! Leave its shadow!', t: 9.8, r: 330, start: (d) => { Object.assign(d, { x: circle.x, y: circle.y, z: 330, t: 1.8, on: 0 }); }, step: (d, dt) => { if (d.on > 0) { d.on -= dt; if (d.on <= 0) { d.t = 1.55 - hard() * 0.35; d.aim = everyone().indexOf(any(living())); } return; } const l = everyone()[d.aim] || player; d.t -= dt; if (d.t > 0.5) { const k = Math.min(1, 0.075 * dt * 60); d.x += (l.x - d.x) * k; d.y += (l.y - d.y) * k; d.z += (330 - d.z) * Math.min(1, 0.12 * dt * 60); } else d.z = 330 * Math.max(0, d.t / 0.5) ** 0.7; if (d.t <= 0) { d.z = 0; d.on = 0.6; boom(d.x, d.y, 72, 0.4); shake = 14; } }, want: (a, d) => (d.on > 0 ? null : flee(a, d, 110)) },
            TILES: { icon: '🧱', name: 'FALLING TILES', hint: 'Red tiles fall into the lava! Find a safe tile!', t: 10, r: 340, start: (d) => { d.t = []; d.cd = 0.4; }, step: (d, dt) => { d.cd -= dt; if (d.cd <= 0 && ev.timer > 3) { d.cd = 2.5; const n = 4; for (let x = -n; x <= n; x++) for (let y = -n; y <= n; y++) if (Math.hypot(x, y) * 84 < circle.r && Math.random() < 0.42 + hard() * 0.16) d.t.push({ x: circle.x + x * 84, y: circle.y + y * 84, t: 1.45 }); safeSfx('warning'); } for (let i = d.t.length - 1; i >= 0; i--) if ((d.t[i].t -= dt) < -0.95) d.t.splice(i, 1); }, want: (a, d) => { const bad = (x, y) => d.t.some((t) => Math.abs(x - t.x) < 45 && Math.abs(y - t.y) < 45); if (!d.t.length || !bad(a.x, a.y)) return bad(a.x, a.y) ? null : d.t.length ? { x: a.x, y: a.y } : null; let g = null, n = 1e9; for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) { const p = { x: circle.x + x * 84, y: circle.y + y * 84 }; if (Math.hypot(x, y) * 84 < circle.r - 20 && !bad(p.x, p.y) && far(a, p) < n) { n = far(a, p); g = p; } } return g; } },
            TORNADO: { icon: '🌀', name: 'TORNADO', hint: 'Do not let it lift you up!', t: 9.5, r: 330, start: (d) => { const p = spot(0.9); Object.assign(d, { x: p.x, y: p.y, aim: 0, cd: 0 }); }, step: (d, dt) => { d.cd -= dt; if (d.cd <= 0) { d.cd = 2.2; d.aim = everyone().indexOf(any(living())); } const l = everyone()[d.aim] || player, r = far(l, d) || 1, v = (2.4 + hard() * 0.7) * dt * 60; if (ev.age > 1) { d.x += (l.x - d.x) / r * v; d.y += (l.y - d.y) / r * v; for (const a of living()) { const q = far(a, d) || 1; if (q > 190) continue; if (q < 38) { if (hurt(a, 0.24, (a.x - circle.x) * 0.05 + rnd(6, -6), (a.y - circle.y) * 0.05 + rnd(6, -6), 13)) d.cd = 0; } else { const f = 0.42 * (1 - q / 220) * dt * 60; a.vx += ((d.x - a.x) / q - (d.y - a.y) / q * 0.8) * f; a.vy += ((d.y - a.y) / q + (d.x - a.x) / q * 0.8) * f; } } } }, want: (a, d) => flee(a, d, 200) },
            SPLIT: { icon: '👯', name: 'TWO CIRCLES', hint: 'Only one is real! Watch which one blinks red!', t: 7.6, r: 200, start: (d) => { const g = rnd(TAU), x = clamp(circle.x, 480, SIZE - 480), y = clamp(circle.y, 480, SIZE - 480); Object.assign(circle, { tx: x + Math.cos(g) * 225, ty: y + Math.sin(g) * 225 }); twin = { x: x - Math.cos(g) * 225, y: y - Math.sin(g) * 225, r: 200, bad: 0 }; d.real = 0; d.t = 5.2 - hard() * 0.5; }, step: (d, dt) => { drift(5.4 * dt * 60); d.t -= dt; if (twin) { twin.bad = d.t < 2 ? 1 : 0; if (d.t <= 0) { burst(twin.x, twin.y, 5, ['#ef4444', '#fca5a5'], 30, 7); twin = null; safeSfx('explosion'); } } }, want: (a, d) => { const c = twin && (d.t > 2 - a.lag * 0.7) && a.wA > Math.PI ? twin : { x: circle.tx, y: circle.ty, r: circle.r }; return { x: c.x + Math.cos(a.wA * 3) * c.r * 0.45, y: c.y + Math.sin(a.wA * 3) * c.r * 0.45 }; } },
            FREEZE: { icon: '🚦', name: 'RED LIGHT, GREEN LIGHT', hint: 'Green: follow the circle. RED: do not move!', t: 10.4, r: 260, start: (d) => { d.red = 0; d.t = 2.4; newTarget(230); }, step: (d, dt) => { d.t -= dt; if (d.t <= 0) { d.red = d.red ? 0 : 1; d.t = d.red ? 1.5 : rnd(2.5, 1.5); d.grace = 0.42; safeSfx(d.red ? 'warning' : 'upgrade'); } if (!d.red) { if (drift(2.5 * dt * 60)) newTarget(230); } else if ((d.grace -= dt) <= 0) for (const a of living()) if (Math.hypot(a.ix || 0, a.iy || 0) > 0.3) hurt(a, 0.3, 0, 0, 5); }, stop: (a, d) => d.red && (d.grace || 0) < 0.45 - a.lag * 0.35 && !(Math.random() < 0.012 * (1 - a.skill)) },
            SPIN: { icon: '🎠', name: 'MERRY-GO-ROUND', hint: 'The floor spins! Run to the middle!', t: 9, r: 270, start: (d) => { d.a = 0; d.v = (0.48 + hard() * 0.14) * any([-1, 1]); }, step: (d, dt) => { const k = Math.min(1, ev.age / 1.5) * Math.min(1, ev.timer); d.a += d.v * k * dt; for (const a of living()) { const x = a.x - circle.x, y = a.y - circle.y; if (a.z > 2 || Math.hypot(x, y) > circle.r + 10) continue; a.x += -y * d.v * k * dt; a.y += x * d.v * k * dt; a.vx += x * 0.003 * k * dt * 60; a.vy += y * 0.003 * k * dt * 60; } }, want: (a) => ({ x: circle.x + Math.cos(a.wA) * 70, y: circle.y + Math.sin(a.wA) * 70 }) },
            SLIME: { icon: '🟢', name: 'HUNGRY SLIME', hint: 'The big slime hops after the closest cubie!', t: 10, r: 330, start: (d) => { const p = spot(0.6); Object.assign(d, { x: p.x, y: p.y, z: 0, t: 1.3, fx: 0, fy: 0 }); }, step: (d, dt) => { d.t -= dt; if (d.z <= 0 && d.t <= 0) { const n = living().sort((p, q) => far(d, p) - far(d, q))[0]; if (!n) return; const l = far(n, d) || 1, v = Math.min(l, 185) / 38; d.fx = (n.x - d.x) / l * v; d.fy = (n.y - d.y) / l * v; d.up = 9.5; d.z = 0.1; } if (d.z > 0) { d.x += d.fx * dt * 60; d.y += d.fy * dt * 60; d.z += d.up * dt * 60; d.up -= 0.5 * dt * 60; if (d.z <= 0) { d.z = 0; d.t = 0.62 - hard() * 0.2; shake = Math.max(shake, 5); safeSfx('bonk'); for (const a of living()) if (far(a, d) < 60 && a.z < 42) { const l = far(a, d) || 1; hurt(a, 0.36, (a.x - d.x) / l * 11, (a.y - d.y) / l * 11, 6); } } } }, want: (a, d) => flee(a, d, 175) },
            HONEY: { icon: '🍯', name: 'HONEY PUDDLES', hint: 'Honey is sticky and makes you slow! Run around it!', t: 9, r: 255, start: (d) => { d.h = []; for (let i = 0; i < 90 && d.h.length < 20; i++) { const g = rnd(TAU), l = 80 + Math.sqrt(Math.random()) * 560, q = { x: circle.x + Math.cos(g) * l, y: circle.y + Math.sin(g) * l, r: rnd(70, 42) }; if (!living().some((a) => far(a, q) < q.r + 8) && !d.h.some((o) => far(o, q) < o.r + q.r + 34)) d.h.push(q); } newTarget(230); }, step: (d, dt) => { if (drift(2.1 * dt * 60)) newTarget(230); for (const a of living()) if (a.z < 4 && d.h.some((q) => far(a, q) < q.r)) { if (a === player && !(a.sticky > 0)) { pop(a, '🍯 STICKY!', '#fbbf24'); safeSfx('bonk'); } a.sticky = 0.15; } }, want: (a, d) => { const q = d.h.find((o) => far(a, o) < o.r + 34); if (!q || far(a, circle) > circle.r - 20) return null; const l = far(a, q) || 1; return { x: a.x + (a.x - q.x) / l * 60 + (circle.x - a.x) * 0.4, y: a.y + (a.y - q.y) / l * 60 + (circle.y - a.y) * 0.4 }; } },
            FLOOD: { icon: '🌋', name: 'THE FLOOR IS LAVA', hint: 'JUMP on a tower before the lava comes!', t: 10, r: 340, start: (d) => { d.p = []; for (let k = 0; k < 12; k++) { const out = k < 8, g = out ? k / 8 * TAU + 0.3 : k / 4 * TAU + 0.7, l = out ? 236 : 100; d.p.push({ x: Math.round(circle.x + Math.cos(g) * l), y: Math.round(circle.y + Math.sin(g) * l), r: 47, h: 24, c: k }); } }, want: (a, d) => { const on = d.p.find((p) => far(a, p) < p.r - 6); if (on && a.z > 10) return { x: on.x, y: on.y }; const n = d.p.slice().sort((p, q) => far(a, p) - far(a, q))[a.wA > 5 ? 1 : 0]; return { x: n.x, y: n.y }; }, leap: (a, d) => a.z < 6 && d.p.some((p) => { const g = far(a, p) - p.r; return g > 0 && g < 26; }) },
            GIANTS: { icon: '🦣', name: 'GIANT CUBIES', hint: 'Everybody is huge! There is no room!', t: 8.5, r: 275 },
            PUSHPARTY: { icon: '🥊', name: 'PUSH PARTY', hint: 'Mega gloves for everybody! PUSH them out!', t: 9.5, r: 230, want: (a) => { const n = living().filter((b) => b !== a).sort((p, q) => far(a, p) - far(a, q))[0]; return n && a.wA > 2.2 ? { x: n.x + (circle.x - n.x) * 0.12, y: n.y + (circle.y - n.y) * 0.12 } : null; } },
            WALL: { icon: '🚪', name: 'MOVING WALL', hint: 'Run through the gap!', t: 10.5, r: 320, start: (d) => { d.l = []; d.cd = 0.1; }, step: (d, dt) => { d.cd -= dt; if (d.cd <= 0 && ev.timer > 3.6) { d.cd = 3.3 - hard() * 0.6; d.l.push({ x: circle.x, y: circle.y, a: Math.floor(rnd(4)) * Math.PI / 2 + rnd(0.3, -0.3), p: -circle.r - 110, g: rnd(0.62, -0.62) * circle.r }); } for (let i = d.l.length - 1; i >= 0; i--) { const l = d.l[i]; l.p += (2.6 + hard() * 0.7) * dt * 60; for (const a of living()) { const q = along(a, l) - l.p, g = lineGap(a, l) - l.g; if (Math.abs(q) < 12 && Math.abs(g) > 44 && Math.abs(lineGap(a, l)) < circle.r + 30 && a.z < 60) { if (a.hitCd <= 0) hurt(a, 0.12, 0, 0, 0); a.x += Math.cos(l.a) * (12 - q); a.y += Math.sin(l.a) * (12 - q); } } if (l.p > circle.r + 80) d.l.splice(i, 1); } }, want: (a, d) => { const l = d.l.filter((w) => along(a, w) > w.p - 6).sort((p, q) => (along(a, p) - p.p) - (along(a, q) - q.p))[0]; if (!l) return null; const q = Math.max(l.p + 30, -circle.r * 0.4); const keep = along(a, l) - l.p < 26 && Math.abs(lineGap(a, l) - l.g) < 34 ? l.p - 40 : Math.max(q, Math.min(along(a, l), circle.r * 0.5)); return { x: l.x + Math.cos(l.a) * keep - Math.sin(l.a) * l.g, y: l.y + Math.sin(l.a) * keep + Math.cos(l.a) * l.g }; } },
            CROWN: { icon: '👑', name: 'GOLDEN CROWN', hint: 'Touch the crown and keep it! It is heavy, so the king is a bit slower!', t: 10, r: 300, start: (d) => { Object.assign(d, { who: -1, cd: 0.6, s: 0 }, spot(0.5)); }, step: (d, dt) => { const l = everyone(), h = l[d.who]; d.cd -= dt; if (h && h.alive === false) { d.who = -1; d.x = clamp(h.x, circle.x - 160, circle.x + 160); d.y = clamp(h.y, circle.y - 160, circle.y + 160); } if (d.cd <= 0) { const from = l[d.who] || d, n = living().find((b) => b !== l[d.who] && far(b, from) < 31 && b.z < 40); if (n) { d.who = l.indexOf(n); d.cd = 0.7; safeSfx('coin'); if (n === player) pop(player, '👑 YOU ARE THE KING!', '#fde047'); } } if (l[d.who]) l[d.who].heavy = 0.12; if (l[d.who] === player) { score += 14 * dt; d.s += dt; if (d.s > 2.5) { d.s = 0; safeCoins(2, 'You keep the crown!', 'circle', true); pop(player, '+2 💰', '#fde047'); } } }, want: (a, d) => { const h = everyone()[d.who]; if (h === a) { const n = living().filter((b) => b !== a).sort((p, q) => far(a, p) - far(a, q))[0]; return n ? flee(a, n, 135) : null; } return a.wA > 2 ? { x: (h || d).x, y: (h || d).y } : null; } },
            SNAKE: { icon: '🐍', name: 'CUBE SNAKE', hint: 'The long snake is hungry! Run away or JUMP over it!', t: 10, r: 330, start: (d) => { d.a = rnd(TAU); d.s = []; for (let i = 0; i < 17; i++) d.s.push({ x: circle.x - Math.cos(d.a) * (430 + i * 32), y: circle.y - Math.sin(d.a) * (430 + i * 32) }); }, step: (d, dt) => { const h = d.s[0], n = living().sort((p, q) => far(h, p) - far(h, q))[0]; if (n) { const g = Math.atan2(n.y - h.y, n.x - h.x); let q = g - d.a; q = Math.atan2(Math.sin(q), Math.cos(q)); d.a += clamp(q, -2 * dt, 2 * dt); } const v = (3.1 + hard() * 0.7) * dt * 60; h.x += Math.cos(d.a) * v; h.y += Math.sin(d.a) * v; for (let i = 1; i < d.s.length; i++) { const a = d.s[i - 1], b = d.s[i], l = far(a, b) || 1; if (l > 32) { b.x = a.x + (b.x - a.x) / l * 32; b.y = a.y + (b.y - a.y) / l * 32; } } for (const a of living()) if (a.z < 22) { const k = d.s.findIndex((b) => far(a, b) < 29); if (k >= 0) { const b = d.s[k], l = far(a, b) || 1; hurt(a, k ? 0.16 : 0.34, (a.x - b.x) / l * 9, (a.y - b.y) / l * 9, 5); } } }, want: (a, d) => { const b = d.s.slice().sort((p, q) => far(a, p) - far(a, q))[0]; return flee(a, b, b === d.s[0] ? 140 : 62); }, leap: (a, d) => d.s.some((b) => far(a, b) < 50) },
            BUMPERS: { icon: '🔴', name: 'PINBALL', hint: 'Do not touch the bumpers! They shoot you away!', t: 9, r: 330, start: (d) => { d.b = [{ x: circle.x, y: circle.y, on: 0 }]; for (let k = 0; k < 12; k++) { const g = k < 5 ? k / 5 * TAU : k / 7 * TAU + 0.3, l = k < 5 ? 118 : 236; d.b.push({ x: circle.x + Math.cos(g) * l, y: circle.y + Math.sin(g) * l, on: 0 }); } d.a = 0; }, step: (d, dt) => { const v = 0.32 * dt; for (const b of d.b) { const x = b.x - circle.x, y = b.y - circle.y; b.x = circle.x + x * Math.cos(v) - y * Math.sin(v); b.y = circle.y + x * Math.sin(v) + y * Math.cos(v); b.on = Math.max(0, b.on - dt); for (const a of living()) { const l = far(a, b) || 1; if (l < 41 && a.z < 38) { a.vx = (a.x - b.x) / l * 16; a.vy = (a.y - b.y) / l * 16; if (b.on <= 0 && a === player) { safeSfx('jump'); score += 3; } b.on = 0.3; } } } }, want: (a, d) => { const b = d.b.slice().sort((p, q) => far(a, p) - far(a, q))[0]; if (far(a, circle) > circle.r - 40) { const g = Math.atan2(a.y - circle.y, a.x - circle.x) + 0.5; return { x: circle.x + Math.cos(g) * 178, y: circle.y + Math.sin(g) * 178 }; } return far(a, b) < 60 ? { x: a.x + (a.x - b.x), y: a.y + (a.y - b.y) } : null; } },
            BALLOONS: { icon: '🎈', name: 'BALLOON POP', hint: 'JUMP up and pop the balloons! Coins are inside!', t: 9, r: 350, start: (d) => { d.l = []; d.cd = 0; }, step: (d, dt) => { d.cd -= dt; if (d.cd <= 0 && d.l.length < 17) { d.cd = 0.22; d.l.push({ ...spot(0.88), c: Math.floor(rnd(6)), t: 0 }); } for (let i = d.l.length - 1; i >= 0; i--) { const b = d.l[i]; b.t += dt; const who = b.t > 0.5 && living().find((a) => a.z > 14 && far(a, b) < 30); if (who) { burst(b.x, b.y, 52, [CUBE[b.c], '#ffffff'], 9, 4); if (who === player) { const g = safeCoins(2, 'Pop!', 'circle', true); score += 15; safeSfx('coin'); pop(player, `💥 POP! +${g || 2} 💰`, '#fde047'); } d.l.splice(i, 1); } } }, want: (a, d) => d.l.slice().sort((p, q) => far(a, p) - far(a, q))[0] || null, leap: (a, d) => d.l.some((b) => far(a, b) < 28) },
            BULL: { icon: '🐂', name: 'ANGRY BULL', hint: 'He looks at you… then he runs! Step to the side!', t: 10, r: 330, start: (d) => { const g = rnd(TAU); Object.assign(d, { x: circle.x + Math.cos(g) * 290, y: circle.y + Math.sin(g) * 290, a: g + Math.PI, t: 1.9, run: 0, aim: 0 }); }, step: (d, dt) => { d.t -= dt; const l = everyone()[d.aim]; if (!d.run) { if (l && l.alive !== false && d.t > 0.35) { let q = Math.atan2(l.y - d.y, l.x - d.x) - d.a; q = Math.atan2(Math.sin(q), Math.cos(q)); d.a += clamp(q, -4 * dt, 4 * dt); } if (d.t <= 0) { d.run = 1; d.t = 1.35; safeSfx('warning'); } return; } const v = (8.8 + hard() * 1.6) * dt * 60; d.x += Math.cos(d.a) * v; d.y += Math.sin(d.a) * v; for (const a of living()) if (a.z < 46 && far(a, d) < 43) hurt(a, 0.4, Math.cos(d.a) * 16, Math.sin(d.a) * 16, 8); if (d.t <= 0 || (far(d, circle) > circle.r + 20 && (d.x - circle.x) * Math.cos(d.a) + (d.y - circle.y) * Math.sin(d.a) > 0)) { d.run = 0; d.t = 1.45 - hard() * 0.4; d.aim = everyone().indexOf(any(living())); } }, want: (a, d) => { const q = along(a, d), g = lineGap(a, d); if (q > -30 && q < 760 && Math.abs(g) < 62) { const s = Math.sign(g || 1), t = { x: a.x - Math.sin(d.a) * s * 90, y: a.y + Math.cos(d.a) * s * 90 }; return far(t, circle) < circle.r - 8 ? t : { x: a.x + Math.sin(d.a) * s * 100, y: a.y - Math.cos(d.a) * s * 100 }; } return null; } },
            PIZZA: { icon: '🍕', name: 'PIZZA TIME', hint: 'Somebody eats the pizza! Leave the slice that shakes!', t: 11, r: 340, start: (d) => { d.gone = []; d.next = -1; d.t = 1.6; d.k = Math.floor(rnd(8)); d.lo = d.k; d.hi = d.k; }, step: (d, dt) => { d.t -= dt; if (d.t > 0) return; if (d.next < 0) { if (d.gone.length >= 5) return; d.next = !d.gone.length ? d.k : Math.random() < 0.5 ? (d.lo + 7) % 8 : (d.hi + 1) % 8; d.t = 1.35 - hard() * 0.25; safeSfx('warning'); } else { if (d.next === (d.lo + 7) % 8 && d.gone.length) d.lo = d.next; else if (d.gone.length) d.hi = d.next; d.gone.push(d.next); d.next = -1; d.t = 0.25; safeSfx('bonk'); } }, want: (a, d) => { const g = ((Math.atan2(a.y - circle.y, a.x - circle.x) % TAU) + TAU) % TAU, bad = (k) => d.gone.includes(k) || d.next === k; let best = null, n = 99; for (let k = 0; k < 8; k++) if (!bad(k)) { let q = Math.abs((k + 0.5) / 8 * TAU - g); q = Math.min(q, TAU - q); if (q < n) { n = q; best = k; } } if (best === null) return null; const m = (best + 0.5) / 8 * TAU, r = circle.r * (0.5 + 0.2 * Math.sin(a.wA)); return { x: circle.x + Math.cos(m) * r, y: circle.y + Math.sin(m) * r }; } },
            DRAGON: { icon: '🐉', name: 'DRAGON FIRE', hint: 'Hide BEHIND a rock before the dragon breathes fire!', t: 11.4, r: 330, start: (d) => { d.r = []; for (let k = 0; k < 9; k++) { const g = k < 3 ? k / 3 * TAU + 0.9 : k / 6 * TAU + 0.4, l = k < 3 ? 84 : 212; d.r.push({ x: circle.x + Math.cos(g) * l, y: circle.y + Math.sin(g) * l }); } d.a = -Math.PI / 2 + rnd(1, -1); d.t = 3; d.fire = 0; }, step: (d, dt) => { d.t -= dt; if (d.t <= 0) { if (d.fire) { d.fire = 0; d.a = -Math.PI / 2 + (d.a > -Math.PI / 2 ? -1 : 1) * rnd(1.15, 0.35); d.t = 2.7 - hard() * 0.5; } else if (ev.timer > 1.1) { d.fire = 1; d.t = 0.9; safeSfx('explosion'); shake = Math.max(shake, 6); } else d.t = 9; } for (const a of living()) { for (const r of d.r) { const l = far(a, r) || 1; if (l < 37 && a.z < 44) { a.x = r.x + (a.x - r.x) / l * 37; a.y = r.y + (a.y - r.y) / l * 37; } } if (d.fire && d.t < 0.75 && !CH.DRAGON.safe(a, d)) hurt(a, 0.34, -Math.cos(d.a) * 6, -Math.sin(d.a) * 6, 4); } }, safe: (a, d) => d.r.some((r) => { const x = r.x - a.x, y = r.y - a.y, q = x * Math.cos(d.a) + y * Math.sin(d.a), g = -x * Math.sin(d.a) + y * Math.cos(d.a); return q > 0 && q < 130 && Math.abs(g) < 38; }), want: (a, d) => { const k = a.wA > 3 ? 50 : 84; return d.r.map((r) => ({ x: r.x - Math.cos(d.a) * k, y: r.y - Math.sin(d.a) * k })).filter((q) => far(q, circle) < circle.r - 12).sort((p, q) => far(a, p) - far(a, q))[0] || null; } },
            SNOW: { icon: '⛄', name: 'SNOWMAN ATTACK', hint: 'Snowballs from every side! Do not let them push you out!', t: 9.5, r: 300, start: (d) => { d.b = []; d.cd = 0.5; d.m = [0, 1, 2, 3, 4, 5].map((k) => { const g = k / 6 * TAU + 0.6; return { x: circle.x + Math.cos(g) * 405, y: circle.y + Math.sin(g) * 405, on: 0 }; }); }, step: (d, dt) => { d.cd -= dt; for (const m of d.m) m.on = Math.max(0, m.on - dt); if (d.cd <= 0 && ev.timer > 1.2) { d.cd = 0.3 - hard() * 0.1; const m = any(d.m), a = Math.random() < 0.5 ? any(living()) : spot(0.8), l = far(a, m) || 1; m.on = 0.3; d.b.push({ x: m.x, y: m.y, vx: (a.x - m.x) / l * 7.4, vy: (a.y - m.y) / l * 7.4, t: 1.7 }); } for (let i = d.b.length - 1; i >= 0; i--) { const b = d.b[i]; b.t -= dt; b.x += b.vx * dt * 60; b.y += b.vy * dt * 60; const a = living().find((q) => q.z < 32 && far(q, b) < 25); if (a) { hurt(a, 0.13, b.vx * 1.9, b.vy * 1.9, 3); burst(b.x, b.y, 16, ['#ffffff', '#dbeafe'], 8, 3); } if (a || b.t <= 0) d.b.splice(i, 1); } }, want: (a, d) => { for (const b of d.b) { const l = { x: b.x, y: b.y, a: Math.atan2(b.vy, b.vx) }, q = along(a, l), g = lineGap(a, l); if (q > 0 && q < 210 && Math.abs(g) < 32) { const s = Math.sign(g || 1); return { x: a.x - Math.sin(l.a) * s * 60, y: a.y + Math.cos(l.a) * s * 60 }; } } return far(a, circle) > circle.r * 0.6 ? { x: circle.x, y: circle.y } : null; } },
            BLACKHOLE: { icon: '🕳️', name: 'BLACK HOLE', hint: 'It pulls you to the middle! Run away from it!', t: 9, r: 350, start: (d) => { d.k = 0; }, step: (d, dt) => { d.k = Math.min(1, Math.max(0, ev.age - 0.8) / 2.5) * Math.min(1, ev.timer / 0.6); for (const a of living()) { const l = far(a, circle) || 1, f = (0.5 + hard() * 0.16) * d.k * (1.15 - l / 620) * dt * 60; a.vx -= (a.x - circle.x) / l * f; a.vy -= (a.y - circle.y) / l * f; a.vx -= (a.y - circle.y) / l * f * 0.35; a.vy += (a.x - circle.x) / l * f * 0.35; if (l < 44 && d.k > 0.2) hurt(a, 0.36, (a.x - circle.x) / l * 15, (a.y - circle.y) / l * 15, 9); } }, want: (a) => { const g = Math.atan2(a.y - circle.y, a.x - circle.x) + 0.12; return { x: circle.x + Math.cos(g) * circle.r * 0.8, y: circle.y + Math.sin(g) * circle.r * 0.8 }; } },
            ROPE: { icon: '🪢', name: 'JUMP ROPE', hint: 'JUMP when the rope comes! It gets faster!', t: 10.5, r: 300, start: (d) => { d.a = rnd(TAU); d.p = -circle.r - 70; d.n = 0; }, step: (d, dt) => { d.p += Math.min(9.2, 4.8 + d.n * 0.6 + hard()) * dt * 60; for (const a of living()) { const l = { x: circle.x, y: circle.y, a: d.a }; if (Math.abs(along(a, l) - d.p) < 11 && a.z < 13 && Math.abs(lineGap(a, l)) < circle.r + 12) hurt(a, 0.24, Math.cos(d.a) * 8, Math.sin(d.a) * 8, 4); } if (d.p > circle.r + 45 && ev.timer > 1.4) { d.n++; d.a += Math.PI + rnd(0.5, -0.5); d.p = -circle.r - 45; } }, leap: (a, d) => { const g = along(a, { x: circle.x, y: circle.y, a: d.a }) - d.p; return g > 2 && g < 72; } },
            BEES: { icon: '🐝', name: 'ANGRY BEES', hint: 'Somebody shook the hive! Keep running!', t: 9.5, r: 330, start: (d) => { d.b = []; const n = 9 + Math.round(hard() * 4); for (let k = 0; k < n; k++) d.b.push({ x: circle.x, y: circle.y, i: -1, w: 0.9 + k * 0.16, a: rnd(TAU) }); }, step: (d, dt) => { const l = everyone(); for (const b of d.b) { b.w -= dt; if (b.w > 0) { if (ev.age > 1.5) { b.x += Math.cos(b.a) * 2.4 * dt * 60; b.y += Math.sin(b.a) * 2.4 * dt * 60; } continue; } let a = l[b.i]; if (!a || a.alive === false) { b.i = l.indexOf(any(living())); a = l[b.i]; if (!a) return; } const r = far(a, b) || 1, v = (2.9 + hard() * 0.7) * dt * 60, z = Math.sin(clock * 7 + b.a * 9) * 0.7; b.x += ((a.x - b.x) / r - (a.y - b.y) / r * z) * v; b.y += ((a.y - b.y) / r + (a.x - b.x) / r * z) * v; if (r < 20 && a.z < 46) { hurt(a, 0.14, (a.x - b.x) / r * 5, (a.y - b.y) / r * 5, 3); b.w = 1.5; b.a = rnd(TAU); b.i = -1; } } }, want: (a, d) => { const b = d.b.filter((q) => q.w <= 0).sort((p, q) => far(a, p) - far(a, q))[0]; return b ? flee(a, b, 105) : null; } },
            MINES: { icon: '💣', name: 'MINE FIELD', hint: 'Do not step on the blinking mines! JUMP over them!', t: 10, r: 320, start: (d) => { d.m = []; d.cd = 0.3; newTarget(150); }, step: (d, dt) => { if (drift(1.1 * dt * 60)) newTarget(150); d.cd -= dt; if (d.cd <= 0 && d.m.length < 34) { d.cd = 0.21 - hard() * 0.06; const p = spot(0.92); if (!living().some((a) => far(a, p) < 46)) d.m.push({ x: p.x, y: p.y, t: 0.9 }); } for (let i = d.m.length - 1; i >= 0; i--) { const m = d.m[i]; m.t = Math.max(0, m.t - dt); if (far(m, circle) > circle.r + 30) { d.m.splice(i, 1); continue; } if (m.t <= 0 && living().some((a) => a.z < 9 && far(a, m) < 21)) { d.m.splice(i, 1); boom(m.x, m.y, 42, 0.34); } } }, want: (a, d) => { const m = d.m.slice().sort((p, q) => far(a, p) - far(a, q))[0]; return m && far(a, m) < 46 ? { x: a.x + (a.x - m.x) * 2 + (circle.x - a.x) * 0.2, y: a.y + (a.y - m.y) * 2 + (circle.y - a.y) * 0.2 } : null; }, leap: (a, d) => d.m.some((m) => far(a, m) < 40) },
            GEYSER: { icon: '⛲', name: 'HOT SPRINGS', hint: 'Water shoots out of the bubbles and throws you up high!', t: 9.5, r: 300, start: (d) => { d.g = []; d.cd = 0.4; }, step: (d, dt) => { d.cd -= dt; if (d.cd <= 0 && ev.timer > 2) { d.cd = 0.32 - hard() * 0.1; const p = Math.random() < 0.42 ? any(living()) : spot(0.9); d.g.push({ x: p.x, y: p.y, t: 1.3 }); } for (let i = d.g.length - 1; i >= 0; i--) { const g = d.g[i], was = g.t; g.t -= dt; if (was > 0 && g.t <= 0) safeSfx('jump'); if (g.t <= 0) for (const a of living()) if (far(a, g) < 35 && a.z < 12) { const l = far(a, circle) || 1; hurt(a, 0.12, (a.x - circle.x) / l * 5 + rnd(3, -3), (a.y - circle.y) / l * 5 + rnd(3, -3), 0); a.vz = 14; a.z += 1; } if (g.t < -0.6) d.g.splice(i, 1); } }, want: (a, d) => { const g = d.g.slice().sort((p, q) => far(a, p) - far(a, q))[0]; return g ? flee(a, g, 54) : null; } },
            CHICKEN: { icon: '🐔', name: 'GOLDEN CHICKEN', hint: 'Catch the golden chicken! It is very fast!', t: 10, r: 340, start: (d) => { Object.assign(d, { a: 0, cd: 0.8, egg: 0 }, spot(0.6)); }, step: (d, dt) => { d.cd -= dt; const n = living().sort((p, q) => far(d, p) - far(d, q))[0]; if (!n) return; const l = far(n, d) || 1, c0 = far(d, circle) || 1; let x = (d.x - n.x) / l, y = (d.y - n.y) / l; const e = clamp((c0 / circle.r - 0.55) / 0.35, 0, 1.6); x -= (d.x - circle.x) / c0 * e; y -= (d.y - circle.y) / c0 * e; x += Math.cos(clock * 2.3) * 0.5; y += Math.sin(clock * 1.9) * 0.5; const m = Math.hypot(x, y) || 1, v = (l < 150 ? 3.35 : 1.6) * dt * 60; d.x += x / m * v; d.y += y / m * v; d.a = Math.atan2(y, x); if (d.cd <= 0 && l < 34 && n.z < 40) { burst(d.x, d.y, 14, ['#fde047', '#ffffff'], 16, 5); if (n === player) { const g = safeCoins(5, 'Golden chicken!', 'circle', true); score += 40; safeSfx('upgrade'); pop(player, `🐔 GOT IT! +${g || 5} 💰`, '#fde047'); } else pop(n, '🐔 GOT IT!', '#fde047'); const p = spot(0.8); d.x = p.x; d.y = p.y; d.cd = 0.8; } }, want: (a, d) => (a.wA > 2.5 ? { x: d.x, y: d.y } : null) },
            HAMMER: { icon: '🔨', name: 'WRECKING BALL', hint: 'The giant ball swings! Stay away from its line!', t: 9.8, r: 320, start: (d) => { d.a = rnd(TAU); d.v = 0.3 * any([-1, 1]); d.t = 0; d.p = circle.r; d.z = 60; }, step: (d, dt) => { d.t += dt * (1.4 + hard() * 0.45); d.a += d.v * dt; d.p = Math.cos(d.t) * (circle.r + 22); d.z = (d.p / circle.r) ** 2 * 66; const b = { x: circle.x + Math.cos(d.a) * d.p, y: circle.y + Math.sin(d.a) * d.p }, way = -Math.sign(Math.sin(d.t)); if (ev.age > 0.9) for (const a of living()) { const l = far(a, b); if (l < 56 && Math.abs(d.z - a.z) < 56) hurt(a, 0.36, Math.cos(d.a) * way * 16, Math.sin(d.a) * way * 16, 7); } }, want: (a, d) => { const l = { x: circle.x, y: circle.y, a: d.a }, g = lineGap(a, l); if (Math.abs(g) > 86) return Math.abs(g) < 122 ? { x: a.x, y: a.y } : null; const s = Math.sign(g || 1), q = clamp(along(a, l), -150, 150); return { x: circle.x + Math.cos(d.a) * q - Math.sin(d.a) * s * 116, y: circle.y + Math.sin(d.a) * q + Math.cos(d.a) * s * 116 }; } },
            PULSE: { icon: '💓', name: 'BEATING HEART', hint: 'The circle gets big and small with the beat!', t: 9.5, r: 300, start: (d) => { d.b = 0; }, step: (d, dt) => { drift(2 * dt * 60); const k = ev.age * 2.1; circle.tr = 228 + 84 * Math.cos(k); circle.r += (circle.tr - circle.r) * Math.min(1, 0.2 * dt * 60); const n = Math.floor(k / TAU); if (n > d.b) { d.b = n; safeSfx('jump'); } }, want: (a) => ({ x: circle.x + Math.cos(a.wA) * 80, y: circle.y + Math.sin(a.wA) * 80 }) },
            CHAIRS: { icon: '🎵', name: 'MUSIC PADS', hint: 'Run around! When the music stops: stand on a pad!', t: 11.4, r: 330, start: (d) => { d.n = 9; d.t = 3.4; d.stop = 0; CH.CHAIRS.pads(d); }, pads: (d) => { d.q = []; const o = rnd(TAU); for (let k = 0; k < d.n; k++) { const r = circle.r * (k % 2 ? 0.44 : 0.76), g = o + k / d.n * TAU; d.q.push({ x: circle.x + Math.cos(g) * r, y: circle.y + Math.sin(g) * r }); } }, step: (d, dt) => { d.t -= dt; if (d.t > 0) return; if (!d.stop) { d.stop = 1; d.t = 0.6; safeSfx('warning'); for (const a of living()) if (!d.q.some((p) => far(a, p) < 45)) hurt(a, 0.42, 0, 0, 8); return; } d.stop = 0; d.n = Math.max(5, d.n - 1); d.t = ev.timer > 3 ? 2.9 - hard() * 0.4 : 9; CH.CHAIRS.pads(d); }, want: (a, d) => { const p = d.q.slice().sort((x, y) => far(a, x) - far(a, y))[a.wA > 5.2 ? 1 : 0]; return d.t < 2.5 || d.stop ? { x: p.x + Math.cos(a.wA * 5) * 13, y: p.y + Math.sin(a.wA * 5) * 13 } : null; } },
            UFO: { icon: '🛸', name: 'UFO VISIT', hint: 'Do not stand in the green light! It pulls you up!', t: 10, r: 330, start: (d) => { const p = spot(0.9); Object.assign(d, { x: p.x, y: p.y, aim: 0, cd: 0 }); }, step: (d, dt) => { d.cd -= dt; if (d.cd <= 0) { d.cd = 2; d.aim = everyone().indexOf(any(living())); } const l = everyone()[d.aim] || player, r = far(l, d) || 1, v = Math.min(r, (3 + hard() * 0.7) * dt * 60); if (ev.age < 1) return; d.x += (l.x - d.x) / r * v; d.y += (l.y - d.y) / r * v; for (const a of living()) if (far(a, d) < 55) { a.vz = Math.max(a.vz, 2.6); a.z = Math.max(a.z, 0.4); a.vx += (d.x - a.x) * 0.012 * dt * 60; a.vy += (d.y - a.y) * 0.012 * dt * 60; if (a.z > 64) { const g = Math.atan2(a.y - circle.y, a.x - circle.x); hurt(a, 0.34, Math.cos(g) * 9, Math.sin(g) * 9, 0); a.vz = -3; a.x += Math.cos(g) * 40; a.y += Math.sin(g) * 40; d.cd = 0; } } }, want: (a, d) => flee(a, d, 135) }
        };
        const LIST = Object.keys(CH).filter((k) => k !== 'CALM' && k !== 'WIN');
        function boom(x, y, r, part, not) {
            safeSfx('explosion'); burst(x, y, 10, ['#f97316', '#fde047', '#ef4444', '#ffffff'], 18, 6); shake = Math.max(shake, 7);
            for (const a of living()) { if (a === not) continue; const d = Math.hypot(a.x - x, a.y - y) || 1; if (d < r + 8 && a.z < 40) hurt(a, part, (a.x - x) / d * 10, (a.y - y) / d * 10, 6); }
        }
        // All challenges come once in a mixed order before one comes again
        function pickNextEvent(force) {
            if (!bag.length) { bag = LIST.slice(); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(rnd(i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } if (done === 0 && round === 1) { bag = bag.filter((k) => !['MOVE', 'SWEEPER'].includes(k)).concat(['SWEEPER', 'MOVE']); } }
            if (force) bag = bag.filter((k) => k !== force); const type = force || bag.pop(), c = CH[type]; done++; twin = null; if (done > 1 && done % 5 === 1) { map = (map + 1) % MAPS.length; addFeed(`🗺️ New map: ${MAPS[map].name}`, '#7dd3fc'); } if (type !== 'COINS') coins = coins.filter((q) => q.t > 0);
            ev = { type, timer: c.t, max: c.t, age: 0, d: {} }; if (c.r) circle.tr = Math.max(130, c.r - Math.min(66, done * 4.2) * (c.r > 225 ? 1 : 0.3)); circle.tx = clamp(circle.x, circle.tr + 40, SIZE - circle.tr - 40); circle.ty = clamp(circle.y, circle.tr + 40, SIZE - circle.tr - 40);
            for (const a of everyone()) { a.lag = 0.15 + (1 - a.skill) * rnd(1.5, 0.5); a.wA = rnd(TAU); a.nap = a !== player && Math.random() < Math.max(0.14, 0.36 - round * 0.03) * (1.5 - a.skill) * (1 + done * 0.09) ? rnd(c.t * 0.6, 0.5) : 99; a.napFor = rnd(3.6, 2); a.nx = 0; } if (c.start) c.start(ev.d); safeSfx('warning'); status();
        }

        // ---- one step of a body: walk, slide, jump, stand on towers, burn on lava
        function moveBody(a, ix, iy, dt) {
            const step = dt * 60, ice = ev.type === 'ICE'; a.ix = ix; a.iy = iy; if (Math.hypot(ix, iy) > 0.15) { const m = Math.hypot(ix, iy); a.fx = ix / m; a.fy = iy / m; }
            for (const k of ['hitCd', 'pushCd', 'pushT', 'speed', 'jump', 'shield', 'glove', 'sayT', 'byT', 'sticky', 'heavy']) if (a[k] > 0) a[k] = Math.max(0, a[k] - dt);
            const k = (ice ? 0.40 : 1.22) * (a.speed > 0 ? 1.45 : 1) * (a.sticky > 0 ? 0.45 : 1) * (a.heavy > 0 ? 0.86 : 1) * (a.z > 1 && !ice ? 0.75 : 1); a.vx += ix * k * step; a.vy += iy * k * step;
            const damp = Math.pow(ice ? 0.95 : a.z > 1 ? 0.84 : 0.78, step); a.vx *= damp; a.vy *= damp; const v = Math.hypot(a.vx, a.vy), top = a.glide || 17; if (v > top) { a.vx *= top / v; a.vy *= top / v; }
            a.x += a.vx * step; a.y += a.vy * step; const off = a.x < -4 || a.y < -4 || a.x > SIZE + 4 || a.y > SIZE + 4, ground = off ? -400 : floorAt(a.x, a.y);
            if (ground > a.z + 9 && a.z >= 0) { const p = (ev.d.p || []).find((q) => far(a, q) < q.r); if (p) { const d = far(a, p) || 1; a.x = p.x + (a.x - p.x) / d * p.r; a.y = p.y + (a.y - p.y) / d * p.r; } }
            const g2 = off ? -400 : floorAt(a.x, a.y);
            if (a.z > g2 || a.vz !== 0) { a.z += a.vz * step; a.vz -= 0.6 * step; if (a.z <= g2 && a.vz <= 0) { a.z = g2; a.vz = 0; } } else if (a.z < g2) a.z = Math.min(g2, a.z + 3 * step);
            if (a.z < 4 && !off && ev.type !== 'CALM' && openAt(a.x, a.y)) { const d = far(a, circle) || 1; if (a.hitCd <= 0) hurt(a, 0.3, 0, 0, 8.6); a.vz = Math.max(a.vz, 7); a.z = Math.max(a.z, 0.3); if (ev.type === 'DONUT') { a.vx += (a.x - circle.x) / d * 2.4; a.vy += (a.y - circle.y) / d * 2.4; } }
            if (a.z < -160) knockOut(a, 'fell into the sky!');
        }
        function botInput(a, dt) {
            const c = CH[ev.type], d = ev.d; a.wT -= dt; if (a.wT <= 0) { a.wT = rnd(2.2, 0.8); a.wR = rnd(0.62, 0.1); a.wG = rnd(TAU); }
            if (ev.type === 'WIN') { leap(a, 0.7); return [0, 0]; }
            let g = { x: circle.x + Math.cos(a.wG || 0) * circle.r * (a.wR || 0.4), y: circle.y + Math.sin(a.wG || 0) * circle.r * (a.wR || 0.4) }, sharp = false;
            const w = c.want && ev.age > a.lag ? c.want(a, d) : null; if (w) { g = w; sharp = true; }
            if (ev.age > a.nap && ev.age < a.nap + a.napFor) { if (!a.nx) { a.nx = a.x + rnd(260, -260); a.ny = a.y + rnd(260, -260); } const x = a.nx - a.x, y = a.ny - a.y, l = Math.hypot(x, y); return l < 8 ? [0, 0] : [x / l * 0.5, y / l * 0.5]; } // it dreams for a moment
            if (c.stop && c.stop(a, d)) return [0, 0];
            if (!inside(a, 14) && !sharp) g = { x: circle.x, y: circle.y };
            const p = powers.find((q) => far(a, q) < 140 && far(q, circle) < circle.r - 12); if (p && !sharp && a.skill > 0.5) g = p;
            const lead = ev.type === 'ICE' ? 13 : 0, x = g.x - a.x - a.vx * lead, y = g.y - a.y - a.vy * lead, l = Math.hypot(x, y); if (c.leap && ev.age > a.lag && c.leap(a, d) && Math.random() < (0.05 + 0.30 * a.skill) * dt * 60) leap(a);
            if (a.pushCd <= 0 && Math.random() < (ev.type === 'PUSHPARTY' ? 0.07 : 0.0035) * dt * 60 * (0.4 + a.skill)) { const n = living().find((b) => b !== a && far(a, b) < 44); if (n) { const m = far(a, n) || 1; a.fx = (n.x - a.x) / m; a.fy = (n.y - a.y) / m; doPush(a); } }
            if (a.sayT <= 0 && Math.random() < 0.0006 * dt * 60) talk(a, 'safe');
            if (l < 7) return [0, 0]; const v = Math.min(1, l / 34) * (sharp ? 0.80 + 0.2 * a.skill : 0.42 + 0.3 * a.skill); return [x / l * v, y / l * v];
        }

        function startCircleGame() {
            if (playAgain('circle')) return;
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers('circle');
            mountChat(); talks = []; if (chat) { if (onlineRole === 'none' || onlineNew) chat.reset(); chat.show(true); } onlineNew = false;
            active = true; paused = false; score = 0; round = 1; clock = 0; done = 0; bag = []; map = 0; twin = null; shake = 0; place = 12; cam.yaw = 0;
            circle = { x: MID, y: MID, r: OPEN_R, tx: MID, ty: MID, tr: OPEN_R }; player = newBody({ name: 'You', look: 0 }); onlineWinnerSlot = -1; onlineWinnerName = '';
            coins = []; powers = []; powerCd = 7; bits = []; popups = []; killFeed = []; resetJoystick(); rivals = []; spawnRivals(); setPlaces(); calm();
            for (const a of rivals) talk(a, 'start', 0.4);
            const friends = onlineRole !== 'none' ? onlineRoster.length : 1; addFeed(onlineRole !== 'none' ? `🌐 ${friends} friends + ${12 - friends} robots joined` : '🎮 12 cubies joined the game', '#7dd3fc');
            const pBtn = document.getElementById('btn-circle-pause'); if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud(); safeSfx('fanfare'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
        }
        function calm() { ev = { type: 'CALM', timer: CH.CALM.t, max: CH.CALM.t, age: 0, d: {} }; status(); }
        function togglePauseCircle() {
            if (!active) return; paused = !paused; const pBtn = document.getElementById('btn-circle-pause');
            if (paused) { if (raf) cancelAnimationFrame(raf); resetJoystick(); if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; } safeSfx('pause'); draw('⏸️ PAUSED', 'Press P or Resume to go on!'); }
            else { if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; } safeSfx('resume'); lastTs = performance.now(); raf = requestAnimationFrame(loop); }
        }
        function finishCircle(reason) {
            active = false; resetJoystick(); if (raf) cancelAnimationFrame(raf); if (chat) chat.show(false); const total = Math.floor(score); best = saveBestScore(BEST_KEY, total, 'circle-best');
            const bonus = Math.floor(total / 50); if (bonus > 0) safeCoins(bonus, 'Stay in the Circle!', 'circle', false); safeSfx('crash'); updateHud();
            const st = document.getElementById('circle-status'); if (st) st.textContent = `💀 OOF! You ${reason} Place ${place} of 12 • Score ${total} • Round ${round}`;
            draw(`💀 OOF! PLACE ${place} OF 12`, `Score ${total} • Round ${round} • Tap or START to play again!`, '#f87171');
        }

        function update(dt) {
            ev.age += dt; clock += dt; stepBits(dt); stepTalks(); if (onlineRole === 'guest') { ev.timer = Math.max(0, ev.timer - dt); updateHud(); return; }
            const step = dt * 60, c = CH[ev.type]; if (player.alive !== false && ev.type !== 'CALM') score += dt * (8 + round * 2);
            ev.timer -= dt; if (ev.timer <= 0) { if (ev.type === 'WIN') nextRound(); else { if (ev.type !== 'CALM') { score += 25; if (player.alive !== false) { pop(player, '+25 SURVIVED!', '#4ade80'); } for (const a of rivals) if (a.alive) talk(a, 'safe', 0.12); } pickNextEvent(); } }
            circle.r += (circle.tr - circle.r) * Math.min(1, 0.024 * step); if (CH[ev.type].step) CH[ev.type].step(ev.d, dt); else if (ev.type !== 'SPLIT') drift(2.2 * step);
            const big = ev.type === 'GIANTS' ? 2.3 : 1; for (const a of everyone()) a.size += (big - a.size) * Math.min(1, 0.08 * step);
            // everybody walks
            const l = living(); for (const a of l) { let v; if (a === player) v = auto ? botInput(a, dt) : myInput(); else if (a.humanSlot > 0 && onlineRole === 'host') { const g = guestInputs[a.humanSlot] || { ix: 0, iy: 0 }; v = [clamp(Number(g.ix) || 0, -1, 1), clamp(Number(g.iy) || 0, -1, 1)]; } else v = botInput(a, dt); moveBody(a, v[0], v[1], dt); }
            for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], x = b.x - a.x, y = b.y - a.y, d = Math.hypot(x, y) || 1, n = 9 * (a.size + b.size); if (d < n && Math.abs(a.z - b.z) < 32) { const f = (n - d) * 0.16 * step / d; a.x -= x * f; a.y -= y * f; b.x += x * f; b.y += y * f; } }
            // coins and power-ups
            for (let i = coins.length - 1; i >= 0; i--) { const q = coins[i]; q.t -= dt; q.z = Math.max(9, (q.z || 9) - 5 * step); const who = q.z < 40 ? l.find((a) => far(a, q) < 24 && a.z < 40) : null; if (who) { if (who === player) { const g = safeCoins(2, 'Circle Coin!', 'circle', true); score += 15; safeSfx('coin'); popups.push({ x: q.x, y: q.y, z: 40, text: `+${g || 2} 💰`, color: '#fde047', life: 34 }); } coins.splice(i, 1); } else if (q.t <= 0) coins.splice(i, 1); }
            powerCd -= dt; if (powerCd <= 0 && ev.type !== 'CALM' && ev.type !== 'WIN') { powerCd = rnd(6.5, 4); if (powers.length < 5) powers.push({ ...spot(0.8), k: any(Object.keys(POWERS)), t: 12 }); }
            for (let i = powers.length - 1; i >= 0; i--) { const q = powers[i]; q.t -= dt; const who = l.find((a) => far(a, q) < 25 && a.z < 46); if (who) { takePower(who, q.k); powers.splice(i, 1); } else if (q.t <= 0) powers.splice(i, 1); }
            // your health goes down outside and comes back inside
            let rivalLeft = false; for (const a of living()) {
                if (ev.type !== 'WIN' && ev.type !== 'CALM' && !(ev.type === 'FREEZE' && ev.d.red) && !inside(a)) { a.outSec += dt; if (a === player && clock - lastBeep > 0.4) { lastBeep = clock; safeSfx('warning'); } } else a.outSec = Math.max(0, a.outSec - dt * (ev.type === 'CALM' ? 2.4 : a === player || a.humanSlot ? 0.25 : 0.1) * limit(a) / OUT_LIMIT_SEC);
                if (a.outSec >= limit(a)) { knockOut(a, inside(a) ? 'lost all hearts!' : 'left the circle!'); if (!active) return; } if (a !== player && a.alive !== false) rivalLeft = true;
            }
            if (onlineRole === 'host') { // the last real player wins
                const humans = []; if (player.alive !== false) humans.push({ slot: 0, name: (onlineRoster.find((r) => r.slot === 0) || {}).name || 'Host' }); for (const a of rivals) if (a.alive && a.humanSlot > 0) humans.push({ slot: a.humanSlot, name: a.name });
                if (humans.length <= 1) {
                    onlineWinnerSlot = humans.length ? humans[0].slot : 0; onlineWinnerName = humans.length ? humans[0].name : 'Draw'; active = false; if (raf) cancelAnimationFrame(raf);
                    if (onlineWinnerSlot === 0) { safeCoins(20, 'Online Stay in the Circle Win!', 'circle', false); safeConfetti(30); safeSfx('fanfare'); } else safeSfx('crash'); if (global.CubeJoin) global.CubeJoin.pushNow('circle');
                    draw(onlineWinnerSlot === 0 ? '👑 YOU WON THE CIRCLE!' : `👑 ${onlineWinnerName} WON!`, againText('circle'), onlineWinnerSlot === 0 ? '#fde047' : '#38bdf8'); return;
                }
            }
            if (onlineRole === 'none' && !rivalLeft && ev.type !== 'WIN') {
                ev = { type: 'WIN', timer: CH.WIN.t, max: CH.WIN.t, age: 0, d: {} }; twin = null; status(); player.wins++; score += 150; player.outSec = 0; const g = safeCoins(15, `Circle Round ${round} Victory!`, 'circle', false); safeSfx('fanfare'); safeConfetti(28);
                addFeed(`👑 You are the last one standing! +150 (+${g || 15} 💰)`, '#fde047'); pop(player, `👑 WINNER OF ROUND ${round}!`, '#fde047');
            }
            if (Math.floor(score) > best) best = saveBestScore(BEST_KEY, Math.floor(score), 'circle-best');
            updateHud();
        }
        function nextRound() {
            round++; done = Math.floor(done * 0.3); map = (map + 1) % MAPS.length; twin = null; coins = []; powers = []; circle = { x: MID, y: MID, r: OPEN_R, tx: MID, ty: MID, tr: OPEN_R }; spawnRivals(); setPlaces(); calm(); addFeed(`🗺️ Map ${round}: ${MAPS[map].name}`, '#7dd3fc'); for (const a of rivals) talk(a, 'start', 0.3);
        }
        function takePower(a, k) { const p = POWERS[k]; if (k === 'heart') a.outSec = 0; else a[k] = k === 'shield' ? 9 : 8; if (a === player || a.humanSlot) pop(a, `${p[0]} ${p[1]}`, p[2]); if (a === player) { safeSfx('upgrade'); score += 10; } burst(a.x, a.y, 20, [p[2], '#ffffff'], 12, 3.5); }
        function stepBits(dt) {
            const step = dt * 60; shake = Math.max(0, shake - step * 0.7);
            for (let i = bits.length - 1; i >= 0; i--) { const p = bits[i]; p.x += p.vx * step; p.y += p.vy * step; p.z += p.vz * step; p.vz -= 0.45 * step; if (p.z < 1 && p.vz < 0) { p.z = 1; p.vz *= -0.4; p.vx *= 0.7; p.vy *= 0.7; } if ((p.life -= step) <= 0) bits.splice(i, 1); }
            for (let i = popups.length - 1; i >= 0; i--) { popups[i].z += 0.7 * step; if ((popups[i].life -= step) <= 0) popups.splice(i, 1); }
            for (let i = killFeed.length - 1; i >= 0; i--) if ((killFeed[i].life -= dt) <= 0) killFeed.splice(i, 1);
            const turn = (keys.camR ? 1 : 0) - (keys.camL ? 1 : 0); if (turn && !cam.top) cam.yaw += turn * 2.4 * dt;
        }

        // =====================================================================
        // THE PICTURE: a small 3D engine for flat faces. x to the right, y to the front of the picture, z up.
        // =====================================================================
        const cam = { yaw: 0, x: MID, y: MID, z: 0, ex: 0, ey: 0, ez: 0, F: 470, cy: H * 0.5, dist: 330, pitch: 0.5, top: false, R: [1, 0, 0], U: [0, 0, 1], D: [0, -1, 0] };
        function aimCamera(me) {
            const flat = Boolean(global.Cube3D && !global.Cube3D.isEnabled('circle')), gone = !me || me.alive === false, big = gone ? 1 : me.size || 1, t = gone ? { x: circle.x, y: circle.y, z: 0 } : { x: me.x, y: me.y, z: clamp(me.z, 0, 60) * 0.5 + 34 * big };
            const k = active ? 0.16 : 1; cam.x += (t.x - cam.x) * k; cam.y += (t.y - cam.y) * k; cam.z += (t.z - cam.z) * k; cam.top = flat; const pitch = flat ? 1.5 : gone ? 0.62 : 0.43, dist = flat ? 950 : gone ? 880 : 312 + (big - 1) * 150, yaw = flat ? 0 : cam.yaw;
            cam.pitch += (pitch - cam.pitch) * (active ? 0.1 : 1); cam.dist += (dist - cam.dist) * (active ? 0.1 : 1); const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), s = Math.sin(yaw), c = Math.cos(yaw);
            cam.D = [s * cp, -c * cp, -sp]; cam.R = [c, s, 0]; cam.U = [s * sp, -c * sp, cp]; const q = shake > 0 ? shake * 0.5 : 0;
            cam.ex = cam.x - cam.D[0] * cam.dist + rnd(q, -q); cam.ey = cam.y - cam.D[1] * cam.dist + rnd(q, -q); cam.ez = cam.z - cam.D[2] * cam.dist;
        }
        const NEAR = 14;
        function see(x, y, z) { const a = x - cam.ex, b = y - cam.ey, c = z - cam.ez; return [a * cam.R[0] + b * cam.R[1], a * cam.U[0] + b * cam.U[1] + c * cam.U[2], a * cam.D[0] + b * cam.D[1] + c * cam.D[2]]; }
        function dot2(x, y, z) { const v = see(x, y, z); if (v[2] < NEAR) return null; const s = cam.F / v[2]; return { x: W / 2 + v[0] * s, y: cam.cy - v[1] * s, s, d: v[2] }; }
        // adds a flat face to the path; parts behind the camera are cut off
        function trace(pts) {
            const v = pts.map((p) => see(p[0], p[1], p[2])), n = v.length; let first = true;
            for (let i = 0; i < n; i++) { const a = v[i], b = v[(i + 1) % n], ia = a[2] >= NEAR, ib = b[2] >= NEAR, put = (q) => { const s = cam.F / q[2], x = W / 2 + q[0] * s, y = cam.cy - q[1] * s; if (first) { ctx.moveTo(x, y); first = false; } else ctx.lineTo(x, y); }; if (ia) put(a); if (ia !== ib) { const t = (NEAR - a[2]) / (b[2] - a[2]); put([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]); } }
            if (!first) ctx.closePath();
        }
        function face(pts, fill, edge) { ctx.beginPath(); trace(pts); ctx.fillStyle = fill; ctx.fill(); if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 0.7; ctx.stroke(); } }
        function many(list, fill) { if (!list.length) return; ctx.beginPath(); for (const p of list) trace(p); ctx.fillStyle = fill; ctx.fill(); }
        const shades = Object.create(null);
        function lit(col, m) { const q = Math.round(m * 20) / 20, key = col + q; if (shades[key]) return shades[key]; let h = String(col).slice(1); if (h.length === 3) h = h.replace(/./g, '$&$&'); const n = parseInt(h, 16); if (col[0] !== '#' || !Number.isFinite(n)) return col; const f = (v) => Math.round(q <= 1 ? v * q : v + (255 - v) * (q - 1)); return (shades[key] = `rgb(${f(n >> 16 & 255)},${f(n >> 8 & 255)},${f(n & 255)})`); }
        function grow(x, y, k, f) { const { ex, ey, ez } = cam; cam.ex = x + (ex - x) / k; cam.ey = y + (ey - y) / k; cam.ez = ez / k; f(); cam.ex = ex; cam.ey = ey; cam.ez = ez; }
        const disc = (x, y, z, r, n = 44) => { const p = []; for (let i = 0; i < n; i++) p.push([x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r, z]); return p; };
        const square = (x, y, z, h) => [[x - h, y - h, z], [x + h, y - h, z], [x + h, y + h, z], [x - h, y + h, z]];
        function band(x, y, z, r0, r1, col, n = 52) { ctx.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1.05) / n * TAU; trace([[x + Math.cos(a) * r0, y + Math.sin(a) * r0, z], [x + Math.cos(a) * r1, y + Math.sin(a) * r1, z], [x + Math.cos(b) * r1, y + Math.sin(b) * r1, z], [x + Math.cos(b) * r0, y + Math.sin(b) * r0, z]]); } ctx.fillStyle = col; ctx.fill(); }
        const LIGHT = [-0.35, 0.42, 0.84], LN = Math.hypot(...LIGHT);
        // A turned box: middle, three directions with half sizes. deco(k, a, b, q) paints on a face that you see.
        function block(c, A, B, C, col, deco) {
            const ax = [A, B, C], corner = (i, j, k) => [c[0] + A[0] * i + B[0] * j + C[0] * k, c[1] + A[1] * i + B[1] * j + C[1] * k, c[2] + A[2] * i + B[2] * j + C[2] * k];
            for (let f = 0; f < 6; f++) {
                const n = ax[f >> 1], s = f & 1 ? -1 : 1, m = [c[0] + n[0] * s, c[1] + n[1] * s, c[2] + n[2] * s]; if ((cam.ex - m[0]) * n[0] * s + (cam.ey - m[1]) * n[1] * s + (cam.ez - m[2]) * n[2] * s <= 0) continue;
                const l = Math.hypot(...n) || 1, glow = (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) * s / l / LN, br = 0.80 + 0.26 * glow, p = f < 2 ? [corner(s, -1, -1), corner(s, 1, -1), corner(s, 1, 1), corner(s, -1, 1)] : f < 4 ? [corner(-1, s, -1), corner(1, s, -1), corner(1, s, 1), corner(-1, s, 1)] : [corner(-1, -1, s), corner(1, -1, s), corner(1, 1, s), corner(-1, 1, s)], fill = lit(Array.isArray(col) ? col[f] : col, br);
                face(p, fill, fill); if (deco) deco(f, br, p);
            }
        }
        const box = (x, y, z, hx, hy, hz, col, deco, turn = 0) => { const c = Math.cos(turn), s = Math.sin(turn); block([x, y, z + hz], [c * hx, s * hx, 0], [-s * hy, c * hy, 0], [0, 0, hz], col, deco); };
        const inFace = (p, u, v) => { const a = [0, 1, 2].map((k) => (p[0][k] * (1 - u) + p[1][k] * u) * (1 - v) + (p[3][k] * (1 - u) + p[2][k] * u) * v); return a; };
        const patch = (p, u0, v0, u1, v1) => [inFace(p, u0, v0), inFace(p, u1, v0), inFace(p, u1, v1), inFace(p, u0, v1)];
        const CUBE = ['#ef4444', '#f97316', '#22c55e', '#2563eb', '#f8fafc', '#facc15'];
        // nine stickers; seed changes the mix
        const stickers = (cols, seed, n = 3) => (f, br, p) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const g = 0.10 / n; face(patch(p, i / n + g, j / n + g, (i + 1) / n - g, (j + 1) / n - g), lit(cols[(i * 5 + j * 3 + f * 7 + seed * 11 + ((i * j + f + seed) % 3)) % cols.length], br)); } };
        // round things: one soft picture for each colour
        const balls = Object.create(null);
        function ballPic(col) { if (balls[col]) return balls[col]; const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); if (g && g.createRadialGradient) { const r = g.createRadialGradient(36, 30, 4, 48, 48, 47); if (r && r.addColorStop) { r.addColorStop(0, lit(col, 1.55)); r.addColorStop(0.35, lit(col, 1.1)); r.addColorStop(0.75, lit(col, 0.85)); r.addColorStop(1, lit(col, 0.55)); } g.fillStyle = r; g.beginPath(); g.arc(48, 48, 47, 0, TAU); g.fill(); } return (balls[col] = c); }
        function ball(x, y, z, r, col, flat = 1) { const p = dot2(x, y, z); if (!p) return; const k = r * p.s; if (k < 0.4 || k > 900) return; ctx.drawImage(ballPic(col), p.x - k, p.y - k * flat, k * 2, k * 2 * flat); }
        function cone(x, y, z, r, h, col, n = 9) { const top = [x, y, z + h]; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, m = (a + b) / 2, nx = Math.cos(m), ny = Math.sin(m); if ((cam.ex - x - nx * r * 0.6) * nx + (cam.ey - y - ny * r * 0.6) * ny + (cam.ez - z - h * 0.4) * (r / h) < 0) continue; const f = lit(col, 0.84 + 0.2 * (nx * LIGHT[0] + ny * LIGHT[1])); face([[x + Math.cos(a) * r, y + Math.sin(a) * r, z], [x + Math.cos(b) * r, y + Math.sin(b) * r, z], top], f, f); } }
        function pipe(x, y, z, r0, r1, h, col, n = 9) { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, m = (a + b) / 2, nx = Math.cos(m), ny = Math.sin(m); if ((cam.ex - x - nx * r0) * nx + (cam.ey - y - ny * r0) * ny < 0) continue; const f = lit(col, 0.84 + 0.2 * (nx * LIGHT[0] + ny * LIGHT[1])); face([[x + Math.cos(a) * r0, y + Math.sin(a) * r0, z], [x + Math.cos(b) * r0, y + Math.sin(b) * r0, z], [x + Math.cos(b) * r1, y + Math.sin(b) * r1, z + h], [x + Math.cos(a) * r1, y + Math.sin(a) * r1, z + h]], f, f); } if (cam.ez > z + h) { const f = lit(col, 1.02); face(disc(x, y, z + h, r1, n + 5), f, f); } }
        const shadow = (x, y, z, r, a = 0.26) => face(disc(x, y, z + 0.4, r, 14), `rgba(8,14,30,${a})`);

        // ---- a block avatar with a cube head
        function avatar(a, v, me) {
            const k = v.size, z = v.z, cx = v.x, cy = v.y, Fw = [Math.cos(v.face), Math.sin(v.face), 0], R = [-Fw[1], Fw[0], 0], U = [0, 0, 1], sw = Math.sin(v.walk) * Math.min(1, v.speed / 2.4), air = v.z > v.ground + 4, look = CLOTHES[(a.look || 0) % CLOTHES.length], skin = '#ffd9a8';
            const at = (r, f, u) => [cx + (R[0] * r + Fw[0] * f) * k, cy + (R[1] * r + Fw[1] * f) * k, z + u * k], mul = (d, h) => [d[0] * h * k, d[1] * h * k, d[2] * h * k];
            const parts = [], limb = (r, u, len, hr, hf, ang, col, end) => { const c = Math.cos(ang), s = Math.sin(ang), dn = [Fw[0] * s, Fw[1] * s, -c], fd = [Fw[0] * c, Fw[1] * c, s], o = at(r, 0, u), m = [o[0] + dn[0] * len / 2 * k, o[1] + dn[1] * len / 2 * k, o[2] + dn[2] * len / 2 * k]; parts.push([m, () => { block(m, mul(R, hr), mul(fd, hf), mul(dn, len / 2), col); if (end) { const e = [o[0] + dn[0] * (len - 1.6) * k, o[1] + dn[1] * (len - 1.6) * k, o[2] + dn[2] * (len - 1.6) * k]; block(e, mul(R, hr + 0.3), mul(fd, hf + 0.3 + (end[1] || 0)), mul(dn, 1.9), end[0]); } }]); };
            const push = v.push > 0, dance = ev.type === 'WIN' && a.alive !== false, leg = air ? 0.55 : sw * 0.85, arm = dance ? 2.6 + Math.sin(clock * 9 + (a.look || 0)) * 0.4 : air ? 2.5 : push ? 1.55 : -sw * 0.95;
            limb(4, 16, 16, 3.7, 3.7, leg, look[1], ['#20242e', 1.2]); limb(-4, 16, 16, 3.7, 3.7, air ? -0.35 : -leg, look[1], ['#20242e', 1.2]);
            const body = at(0, 0, 24); parts.push([body, () => block(body, mul(R, 8), mul(Fw, 4), mul(U, 8), look[0], (f, br, p) => { if (f === 2) { face(patch(p, 0.32, 0.30, 0.68, 0.78), lit('#111827', br)); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) face(patch(p, 0.35 + i * 0.16, 0.34 + j * 0.21, 0.49 + i * 0.16, 0.52 + j * 0.21), lit(CUBE[(i + j * 2 + (a.look || 0)) % 6], br)); } if (f < 4) face(patch(p, 0, 0, 1, 0.10), lit('#1b1f2a', br)); })]);
            limb(10.6, 31, 15, 2.6, 3, push ? 1.55 : arm, look[0], [a.glove > 0 || ev.type === 'PUSHPARTY' ? '#e11d2e' : skin, a.glove > 0 || ev.type === 'PUSHPARTY' ? 1.6 : 0]); limb(-10.6, 31, 15, 2.6, 3, push ? 1.55 : dance || air ? arm : -arm, look[0], [a.glove > 0 || ev.type === 'PUSHPARTY' ? '#e11d2e' : skin, a.glove > 0 || ev.type === 'PUSHPARTY' ? 1.6 : 0]);
            const head = at(0, 0, 40.5), pal = me && mySkin() ? mySkin() : a.look ? HUES[a.look % HUES.length].concat(HUES[(a.look + 2) % HUES.length].slice(0, 2)) : CUBE, near = dot2(...head);
            parts.push([head, () => {
                const n = near && near.s * k > 0.55 ? 3 : 1, paint = stickers(pal, a.look || 0, n);
                block(head, mul(R, 8.4), mul(Fw, 8.4), mul(U, 8.4), '#14161d', (f, br, p) => { paint(f, br, p); if (f === 2) smile(p, br, v.hurt); });
                hat(HATS[(a.look || 0) - 1] || (me && player.wins > 0 ? 'crown' : ''), at, mul, R, Fw, U, look[0]);
            }]);
            parts.map((q) => [see(...q[0])[2], q[1]]).sort((p, q) => q[0] - p[0]).forEach((q) => q[1]());
            if (a.shield > 0) { const p = dot2(cx, cy, z + 24 * k); if (p) { ctx.globalAlpha = 0.28 + 0.1 * Math.sin(clock * 8); ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(p.x, p.y, 31 * p.s * k, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = '#fff7c2'; ctx.lineWidth = 2; ctx.stroke(); } }
        }
        function smile(p, br, hurtNow) {
            const spotAt = (u, v) => dot2(...inFace(p, u, v)), l = spotAt(0.29, 0.62), r = spotAt(0.71, 0.62), w = l && r ? Math.hypot(r.x - l.x, r.y - l.y) : 0; if (w < 2) return;
            for (const e of [l, r]) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(e.x, e.y, w * 0.33, 0, TAU); ctx.fill(); ctx.fillStyle = '#10131c'; ctx.beginPath(); ctx.arc(e.x, e.y, w * (hurtNow ? 0.1 : 0.18), 0, TAU); ctx.fill(); }
            const a = spotAt(0.30, 0.30), b = spotAt(0.5, hurtNow ? 0.36 : 0.14), c = spotAt(0.70, 0.30); if (a && b && c) { ctx.strokeStyle = '#10131c'; ctx.lineWidth = Math.max(1, w * 0.17); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(b.x, b.y, c.x, c.y); ctx.stroke(); }
        }
        function hat(kind, at, mul, R, Fw, U, col) {
            if (kind === 'cap') { block(at(0, 0, 50.6), mul(R, 8.8), mul(Fw, 8.8), mul(U, 2.2), col); block(at(0, 12, 49.4), mul(R, 7), mul(Fw, 4), mul(U, 0.7), col); }
            else if (kind === 'top') { block(at(0, 0, 49.6), mul(R, 11), mul(Fw, 11), mul(U, 0.8), '#1c1f2b'); block(at(0, 0, 57), mul(R, 6.6), mul(Fw, 6.6), mul(U, 7), '#1c1f2b', (f, br, p) => { if (f < 4) face(patch(p, 0, 0.04, 1, 0.26), lit('#dc2626', br)); }); }
            else if (kind === 'crown') { block(at(0, 0, 51), mul(R, 7.4), mul(Fw, 7.4), mul(U, 2), '#facc15'); for (const [r, f] of [[-6, -6], [6, -6], [-6, 6], [6, 6], [0, 6], [0, -6]]) block(at(r, f, 55), mul(R, 1.4), mul(Fw, 1.4), mul(U, 2.6), '#fbbf24'); }
            else if (kind === 'party') { const p = at(0, 0, 49), k = Math.hypot(...mul(U, 1)); cone(p[0], p[1], p[2], 6 * k, 16 * k, '#ec4899'); ball(p[0], p[1], p[2] + 16 * k, 2.6 * k, '#fde047'); }
            else if (kind === 'phones') { block(at(0, 0, 50.4), mul(R, 10), mul(Fw, 1.6), mul(U, 1.3), '#111827'); for (const s of [-1, 1]) block(at(s * 9.8, 0, 41), mul(R, 1.8), mul(Fw, 4), mul(U, 4.6), '#ef4444'); }
            else if (kind === 'ears') for (const s of [-1, 1]) block(at(s * 5.4, 0, 52), mul(R, 2.4), mul(Fw, 1.4), mul(U, 3.6), '#f9a8d4');
        }
        let skinAt = -9, skinIs = null;
        function mySkin() { if (clock - skinAt > 0.4 || clock < skinAt) { skinAt = clock; skinIs = null; try { const p = global.CubeSkin && global.CubeSkin.getPalette ? global.CubeSkin.getPalette() : null; if (p && p.isCustom && Array.isArray(p.stickers9)) skinIs = p.stickers9; } catch (_) {} } return skinIs; }

        // ---- things around the plate, always the same places
        const DECO = (() => { const l = []; for (let i = 0; i < 46; i++) { const a = i / 46 * TAU + (i % 3) * 0.03, k = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), r = (MID - 52 - (i * 37 % 31)) * k; const x = MID + Math.cos(a) * r, y = MID + Math.sin(a) * r; if (y < 150 && Math.abs(x - MID) < 390) continue; l.push({ x, y, s: 1.15 + (i * 29 % 10) / 15, i }); } return l; })();
        const ISLES = [[-620, 100, -130, 150], [1650, 250, -90, 190], [300, -900, -60, 210], [1100, -760, -170, 150], [-420, 1250, -150, 170], [1500, 1350, -110, 180], [520, 1850, -150, 200], [-950, -700, 40, 170], [1950, -650, 60, 190]].map(([x, y, z, r]) => [(x - 500) * 1.5 + MID, (y - 500) * 1.5 + MID, z, r * 1.35]);
        const CLOUDS = Array.from({ length: 22 }, (_, i) => ({ a: i * 2.4, r: 2300 + (i * 353 % 1400), z: i % 3 ? -430 - (i * 61 % 300) : 330 + (i * 83 % 340), s: 170 + (i * 47 % 160) }));
        function decoration(kind, x, y, s, i, z = 0) {
            if (kind === 'tree') { pipe(x, y, z, 7 * s, 5 * s, 44 * s, '#7a4e2a', 7); const c = i % 4 === 1 ? '#3f9a3a' : '#4fb347'; ball(x - 13 * s, y, z + 50 * s, 19 * s, c); ball(x + 13 * s, y + 3, z + 52 * s, 18 * s, c); ball(x, y - 4, z + 66 * s, 21 * s, c); ball(x, y + 8, z + 48 * s, 18 * s, '#5cc552'); }
            else if (kind === 'pine') { pipe(x, y, z, 6 * s, 5 * s, 18 * s, '#6b4526', 7); cone(x, y, z + 14 * s, 26 * s, 38 * s, '#2f7a5a'); cone(x, y, z + 34 * s, 20 * s, 32 * s, '#3f936e'); cone(x, y, z + 54 * s, 13 * s, 28 * s, '#f4fbff'); }
            else if (kind === 'rock') { cone(x, y, z, 26 * s, 46 * s, '#4a3b40', 7); if (i % 2) { cone(x + 18 * s, y + 8, z, 16 * s, 26 * s, '#5b494e', 6); } else ball(x, y, z + 47 * s, 7 * s, '#ff8a2a'); }
            else if (kind === 'candy') { if (i % 3 === 2) { box(x, y, z, 15 * s, 15 * s, 13 * s, '#f8fafc', (f, br, p) => { if (f < 4) for (let k = 0; k < 3; k++) face(patch(p, k / 3 + 0.04, 0, k / 3 + 0.18, 1), lit('#ec4899', br)); }); ball(x, y, z + 34 * s, 13 * s, '#ff5f9e'); } else { pipe(x, y, z, 3.4 * s, 3.4 * s, 58 * s, '#ffffff', 7); ball(x, y, z + 72 * s, 21 * s, ['#ff4f8b', '#7c5cff', '#22b8cf', '#ff9f1c'][i % 4]); ball(x, y, z + 72 * s, 13 * s, '#ffffff'); ball(x, y, z + 72 * s, 7 * s, ['#ff4f8b', '#7c5cff', '#22b8cf', '#ff9f1c'][i % 4]); } }
            else if (kind === 'space') { if (i % 2) { pipe(x, y, z, 12 * s, 8 * s, 14 * s, '#aab4cc', 8); pipe(x, y, z + 14 * s, 3 * s, 3 * s, 34 * s, '#dfe6f5', 6); ball(x, y, z + 54 * s, 9 * s, '#5CF2FF'); } else { box(x, y, z, 16 * s, 16 * s, 13 * s, '#5a6684', (f, br, p) => { if (f < 4) face(patch(p, 0.18, 0.3, 0.82, 0.7), lit('#5CF2FF', 1)); }); ball(x, y, z + 27 * s, 13 * s, '#cbd5e1'); } }
            else if (kind === 'palm') { for (let k = 0; k < 5; k++) pipe(x + k * k * 0.9 * s, y, z + k * 13 * s, (6 - k * 0.5) * s, (5.6 - k * 0.5) * s, 14 * s, k % 2 ? '#a77b48' : '#b78a55', 7); const tx = x + 21 * s, tz = z + 66 * s; for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, c = Math.cos(a), q = Math.sin(a), w = 7 * s; many([[[tx, y, tz], [tx + c * 20 * s - q * w, y + q * 20 * s + c * w, tz + 7 * s], [tx + c * 44 * s, y + q * 44 * s, tz - 12 * s], [tx + c * 20 * s + q * w, y + q * 20 * s - c * w, tz + 7 * s]]], k % 2 ? '#2f9a45' : '#3fb457'); } ball(tx, y + 4, tz - 4 * s, 5 * s, '#7a4a24'); }
            else if (kind === 'tower') { const h = (34 + (i * 31 % 50)) * s; box(x, y, z, 17 * s, 17 * s, h, i % 2 ? '#2b3154' : '#3a2a5e', (f, br, p) => { if (f < 4) { const w = []; for (let a = 0; a < 3; a++) for (let b = 0; b < 5; b++) if ((a * 3 + b * 5 + i + f) % 4) w.push(patch(p, 0.12 + a * 0.28, 0.08 + b * 0.18, 0.30 + a * 0.28, 0.19 + b * 0.18)); many(w, ['#ffe08a', '#7DF9FF', '#ff8ae2'][i % 3]); } }); }
            else { const c = CUBE[i % 6]; if (i % 3 === 0) { box(x, y, z, 16 * s, 16 * s, 16 * s, '#14161d', stickers(CUBE, i), 0.5); } else if (i % 3 === 1) { box(x, y, z, 15 * s, 15 * s, 13 * s, c, null, 0.3); box(x, y, z + 26 * s, 11 * s, 11 * s, 10 * s, CUBE[(i + 2) % 6], null, 0.7); } else { pipe(x, y, z, 13 * s, 13 * s, 24 * s, c, 10); cone(x, y, z + 24 * s, 15 * s, 22 * s, CUBE[(i + 3) % 6]); } }
        }
        function sign(x0, x1, y, z0, z1, draw2) { // a big flat sign that looks to the south
            if (cam.ey < y) return; const a = dot2(x0, y, z1), b = dot2(x1, y, z1), c = dot2(x0, y, z0); if (!a || !b || !c) return; const w = 400, h = w * (z1 - z0) / (x1 - x0); ctx.save(); ctx.transform((b.x - a.x) / w, (b.y - a.y) / w, (c.x - a.x) / h, (c.y - a.y) / h, a.x, a.y); draw2(w, h); ctx.restore();
        }
        const FLOOR6 = ['#ef4444', '#3b82f6', '#facc15', '#22c55e', '#a855f7', '#f97316'], NAME6 = ['RED', 'BLUE', 'YELLOW', 'GREEN', 'PURPLE', 'ORANGE'];

        function drawWorld(M) {
            // sky, sun or stars, clouds, far islands
            const g = ctx.createLinearGradient(0, 0, 0, H), dark = ev.type === 'DARK'; if (g && g.addColorStop) { g.addColorStop(0, M.sky[0]); g.addColorStop(0.55, M.sky[1]); g.addColorStop(1, M.sea); } ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            if (M.deco === 'space' || M.deco === 'tower' || M.deco === 'rock') { ctx.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 60; i++) { const a = i * 2.399, p = dot2(cam.ex + Math.cos(a) * 3000, cam.ey + Math.sin(a) * 3000, cam.ez + 40 + (i * 127 % 1700)); if (p) ctx.fillRect(p.x, p.y, 1 + i % 2, 1 + i % 2); } }
            else { const p = dot2(cam.ex + 900, cam.ey - 3000, cam.ez + 900); if (p && ctx.createRadialGradient) { const s = ctx.createRadialGradient(p.x, p.y, 8, p.x, p.y, 120); if (s && s.addColorStop) { s.addColorStop(0, 'rgba(255,255,240,1)'); s.addColorStop(0.2, 'rgba(255,248,200,0.75)'); s.addColorStop(1, 'rgba(255,248,200,0)'); ctx.fillStyle = s; ctx.fillRect(p.x - 120, p.y - 120, 240, 240); } } }
            const back = []; for (const c of CLOUDS) { const a = c.a + clock * 0.004, x = MID + Math.cos(a) * c.r, y = MID + Math.sin(a) * c.r; back.push([see(x, y, c.z)[2], () => { ctx.globalAlpha = M.deco === 'space' ? 0.16 : 0.85; for (const [dx, dz, r] of [[-0.8, 0, 0.7], [0, 0.22, 1], [0.8, 0, 0.75], [0.25, -0.12, 0.8]]) ball(x - Math.sin(a) * dx * c.s, y + Math.cos(a) * dx * c.s, c.z + dz * c.s, c.s * r, M.deco === 'rock' ? '#8a5a58' : M.deco === 'tower' ? '#b77ad0' : '#ffffff', 0.62); ctx.globalAlpha = 1; }]); }
            ISLES.forEach(([x, y, z, r], i) => back.push([see(x, y, z)[2], () => { const n = 8, up = [], mid = []; for (let k = 0; k < n; k++) { const a = k / n * TAU + i, q = r * (0.86 + (k * 7 + i) % 4 * 0.07); up.push([x + Math.cos(a) * q, y + Math.sin(a) * q, z]); mid.push([x + Math.cos(a) * q * 0.55, y + Math.sin(a) * q * 0.55, z - r * 0.55]); } const tip = [x, y, z - r * 1.05]; for (let k = 0; k < n; k++) { const j = (k + 1) % n, f = lit(M.side, 0.75 + 0.3 * ((k * 5) % 4) / 4), nx = (up[k][0] + up[j][0]) / 2 - x, ny = (up[k][1] + up[j][1]) / 2 - y; if ((cam.ex - up[k][0]) * nx + (cam.ey - up[k][1]) * ny < 0) continue; face([up[k], up[j], mid[j], mid[k]], f, f); face([mid[k], mid[j], tip], f, f); } if (cam.ez > z) face(up, lit(M.a, 1.05)); decoration(M.deco, x, y, 1.9, i, z); decoration(M.deco, x + r * 0.5, y + r * 0.3, 1.2, i + 3, z); }]));
            back.sort((a, b) => b[0] - a[0]).forEach((b) => b[1]());
            // the plate with studs
            box(MID, MID, -46, SIZE / 2, SIZE / 2, 23, M.side); face(square(MID, MID, 0, MID), M.a); const half = [], T = 125; for (let x = 0; x < 16; x++) for (let y = x % 2; y < 16; y += 2) half.push([[x * T, y * T, 0], [x * T + T, y * T, 0], [x * T + T, y * T + T, 0], [x * T, y * T + T, 0]]); many(half, M.b);
            const lo = [], hi = [], X = cam.x, Y = cam.y, reach = cam.top ? 0 : 215; for (let x = Math.max(12.5, Math.ceil((X - reach) / 25) * 25 - 12.5); x < Math.min(SIZE, X + reach); x += 25) for (let y = Math.max(12.5, Math.ceil((Y - reach) / 25) * 25 - 12.5); y < Math.min(SIZE, Y + reach); y += 25) if (Math.hypot(x - X, y - Y) < reach && see(x, y, 0)[2] > 90) { lo.push(disc(x + 1.4, y - 1.8, 0.1, 7.2, 8)); hi.push(disc(x, y, 1.6, 6.6, 8)); } many(lo, 'rgba(10,20,30,0.20)'); many(hi, lit(M.a, 1.1));
            many([[[0, 0, 0.3], [SIZE, 0, 0.3], [SIZE, 14, 0.3], [0, 14, 0.3]], [[0, SIZE - 14, 0.3], [SIZE, SIZE - 14, 0.3], [SIZE, SIZE, 0.3], [0, SIZE, 0.3]], [[0, 0, 0.3], [14, 0, 0.3], [14, SIZE, 0.3], [0, SIZE, 0.3]], [[SIZE - 14, 0, 0.3], [SIZE, 0, 0.3], [SIZE, SIZE, 0.3], [SIZE - 14, SIZE, 0.3]]], '#ef4444'); void dark;
        }
        function drawFloor(M, out) {
            const c = circle, d = ev.d, t = ev.type, col = out ? '#ef4444' : t === 'ICE' ? '#7dd3fc' : M.ring;
            face(disc(c.x, c.y, 0.5, c.r, 72), t === 'ICE' ? '#c9efff' : out ? 'rgba(239,68,68,0.30)' : lit(col, 1.25).replace('rgb(', 'rgba(').replace(')', ',0.34)'));
            if (t === 'ICE') { const l = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = c.r * (0.2 + (i * 7 % 6) / 9), x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r; l.push([[x - 46, y, 0.8], [x + 11, y - 22, 0.8], [x + 22, y - 17, 0.8], [x - 34, y + 7, 0.8]]); } many(l, 'rgba(255,255,255,0.75)'); }
            if (t === 'COLOURS') for (let i = 0; i < 6; i++) { const p = [[c.x, c.y, 0.8]]; for (let k = 0; k <= 9; k++) { const a = (i + k / 9) / 6 * TAU - (d.turn || 0); p.push([c.x + Math.cos(a) * (c.r - 3), c.y + Math.sin(a) * (c.r - 3), 0.8]); } const gone = d.drop > 0 && i !== d.pick; face(p, gone ? '#3a0d0a' : lit(FLOOR6[i], i === d.pick && d.drop <= 0 ? 1.05 + 0.15 * Math.sin(clock * 12) : 1), 'rgba(255,255,255,0.7)'); if (gone) lava(c.x + Math.cos((i + 0.5) / 6 * TAU - d.turn) * c.r * 0.55, c.y + Math.sin((i + 0.5) / 6 * TAU - d.turn) * c.r * 0.55, c.r * 0.26); }
            if (t === 'HONEY') for (const q of d.h || []) { const w = 1 + 0.03 * Math.sin(clock * 2 + q.x); face(disc(q.x, q.y, 0.7, q.r * w, 24), '#b45309'); face(disc(q.x, q.y, 0.8, q.r * w - 3.5, 24), '#f59e0b'); face(disc(q.x - q.r * 0.25, q.y + q.r * 0.2, 0.9, q.r * 0.42, 16), '#fbbf24'); face(disc(q.x - q.r * 0.38, q.y + q.r * 0.34, 1, q.r * 0.13, 10), '#fff7d6'); }
            if (t === 'DONUT' && d.r > 3) { band(c.x, c.y, 0.9, d.r - 3, d.r + 9, '#4a2a1c'); lava(c.x, c.y, d.r); }
            if (t === 'TILES') for (const q of d.t) { if (q.t > 0) face(square(q.x, q.y, 1, 39.5), `rgba(239,68,68,${0.35 + 0.4 * Math.abs(Math.sin(clock * (q.t < 0.6 ? 16 : 8)))})`, '#7f1d1d'); else { face(square(q.x, q.y, 1, 40.5), '#ff7a1a', '#5a1208'); face(square(q.x + Math.sin(clock * 3 + q.x) * 3, q.y, 1.1, 23), '#ffd34d'); box(q.x, q.y, q.t * 90 - 6, 38.5, 38.5, 4, lit(M.a, 0.8)); } }
            if (t === 'FLOOD' && ev.age > 1.6) { const k = lavaOn() ? 1 : 0.4 + 0.3 * Math.sin(clock * 14); ctx.globalAlpha = clamp(k, 0, 1); lava(c.x, c.y, c.r); ctx.globalAlpha = 1; }
            if (t === 'BOUNCE') { for (let i = 1; i < 5; i++) band(c.x, c.y, 0.9, c.r * i / 5 - 4, c.r * i / 5 + 4, i % 2 ? 'rgba(236,72,153,0.75)' : 'rgba(250,204,21,0.8)', 48); }
            if (t === 'SPIN') { const l = []; for (let i = 0; i < 8; i++) if (i % 2) { const p = [[c.x, c.y, 0.8]]; for (let k = 0; k <= 5; k++) { const a = d.a + (i + k / 5) / 8 * TAU; p.push([c.x + Math.cos(a) * (c.r - 4), c.y + Math.sin(a) * (c.r - 4), 0.8]); } l.push(p); } many(l, 'rgba(236,72,153,0.55)'); face(disc(c.x, c.y, 1, 27, 20), '#fde047'); }
            if (t === 'TELEPORT' && d.t > 0) { face(disc(d.x, d.y, 0.6, d.r, 48), 'rgba(250,204,21,0.35)'); for (let i = 0; i < 24; i += 2) many([[[d.x + Math.cos((i + clock * 3) / 24 * TAU) * (d.r - 12), d.y + Math.sin((i + clock * 3) / 24 * TAU) * (d.r - 12), 0.9], [d.x + Math.cos((i + clock * 3) / 24 * TAU) * d.r, d.y + Math.sin((i + clock * 3) / 24 * TAU) * d.r, 0.9], [d.x + Math.cos((i + 1 + clock * 3) / 24 * TAU) * d.r, d.y + Math.sin((i + 1 + clock * 3) / 24 * TAU) * d.r, 0.9], [d.x + Math.cos((i + 1 + clock * 3) / 24 * TAU) * (d.r - 12), d.y + Math.sin((i + 1 + clock * 3) / 24 * TAU) * (d.r - 12), 0.9]]], '#fde047'); }
            if (twin) { const bad = twin.bad && Math.sin(clock * 18) > 0; face(disc(twin.x, twin.y, 0.5, twin.r, 48), bad ? 'rgba(239,68,68,0.45)' : lit(col, 1.25).replace('rgb(', 'rgba(').replace(')', ',0.34)')); band(twin.x, twin.y, 1, twin.r - 10, twin.r, bad ? '#ef4444' : col); }
            if (t === 'METEOR') for (const m of d.m) if (m.t > 0) { band(m.x, m.y, 1, m.r - 5, m.r, '#ef4444', 24); face(disc(m.x, m.y, 1, m.r * (1 - m.t / 1.35), 20), 'rgba(239,68,68,0.45)'); } else face(disc(m.x, m.y, 1, m.r * 1.15, 20), 'rgba(251,146,60,0.7)');
            if (t === 'LASERS') for (const l of d.l) if (l.t > 0) face(strip(l, -660, 660, 5, 1), `rgba(236,72,153,${0.35 + 0.45 * Math.abs(Math.sin(clock * 12))})`);
            if (t === 'TRAIN') for (const l of d.l) { const s = []; for (let q = -980; q < 980; q += 44) s.push(strip(l, q, q + 15, 36, 0.9)); many(s, '#6b4526'); for (const g of [-22, 22]) face(strip({ ...l, x: l.x - Math.sin(l.a) * g, y: l.y + Math.cos(l.a) * g }, -980, 980, 3.4, 1.4), '#cbd5e1'); if (l.t > 0) face(strip(l, -980, 980, 38, 1.5), `rgba(239,68,68,${0.18 + 0.22 * Math.abs(Math.sin(clock * 10))})`); }
            if (t === 'SHOCK') { for (const w of d.w) { band(c.x, c.y, 1, w.r - 11, w.r + 11, 'rgba(255,255,255,0.45)'); } }
            if (t === 'PIZZA') { const cut = (k, z, r) => { const p = [[c.x, c.y, z]]; for (let q = 0; q <= 7; q++) { const g = (k + q / 7) / 8 * TAU; p.push([c.x + Math.cos(g) * r, c.y + Math.sin(g) * r, z]); } return p; }; for (let k = 0; k < 8; k++) { if ((d.gone || []).includes(k)) { face(cut(k, 0.8, c.r - 2), '#3a0d0a'); const g = (k + 0.5) / 8 * TAU; lava(c.x + Math.cos(g) * c.r * 0.64, c.y + Math.sin(g) * c.r * 0.64, c.r * 0.21); continue; } const hot = d.next === k, w = hot ? Math.sin(clock * 40) * 1.6 : 0; face(cut(k, 0.8, c.r - 2), hot && Math.sin(clock * 16) > 0 ? '#ef4444' : '#c47a34'); face(cut(k, 1 + Math.abs(w), c.r - 28), hot ? '#fb923c' : '#ffd166', 'rgba(150,70,20,0.6)'); for (const [r, o] of [[0.36, 0.5], [0.62, 0.26], [0.66, 0.74], [0.8, 0.5]]) { const g = (k + o) / 8 * TAU; face(disc(c.x + Math.cos(g) * c.r * r, c.y + Math.sin(g) * c.r * r, 1.4, 17, 14), '#c22f22'); face(disc(c.x + Math.cos(g) * c.r * r - 4, c.y + Math.sin(g) * c.r * r - 4, 1.6, 10, 10), '#e2553f'); } } }
            if (t === 'BLACKHOLE') { const k = d.k || 0; for (let i = 6; i > 0; i--) band(c.x, c.y, 0.8 + i * 0.02, 40 + i * 19 * k, 49 + i * 22 * k, `rgba(139,92,246,${0.62 - i * 0.08})`, 30); for (let i = 0; i < 26; i++) { const q = 1 - ((clock * 0.35 + i / 26) % 1), g = i * 2.4 + q * 5; face(disc(c.x + Math.cos(g) * c.r * q, c.y + Math.sin(g) * c.r * q, 1.1, 2.5 + 4 * q, 6), i % 3 ? '#e9d5ff' : '#fde047'); } face(disc(c.x, c.y, 1.4, 44 * Math.max(0.3, k), 30), '#05010f'); }
            if (t === 'BULL' && !d.run && d.t < 1.1) face(strip(d, 34, 740, 30, 1), `rgba(239,68,68,${0.14 + 0.16 * Math.abs(Math.sin(clock * 11))})`);
            if (t === 'GEYSER') for (const g of d.g) { face(disc(g.x, g.y, 1, 36, 22), 'rgba(14,116,194,0.75)'); for (let i = 0; i < 6; i++) { const q = i * 2.4, r = 7 + (i * 7) % 20, b = Math.abs(Math.sin(clock * 6 + i * 1.7)); face(disc(g.x + Math.cos(q) * r, g.y + Math.sin(q) * r, 1.3, 3 + 5.5 * b, 9), 'rgba(224,242,254,0.85)'); } }
            if (t === 'CHAIRS') d.q.forEach((p, i) => { band(p.x, p.y, 0.9, 42, 47, d.t < 1.2 || d.stop ? '#fde047' : 'rgba(255,255,255,0.7)', 26); face(disc(p.x, p.y, 1, 42, 28), CUBE[i % 6]); face(disc(p.x, p.y, 1.2, 27, 22), 'rgba(255,255,255,0.35)'); });
            if (t === 'HAMMER') face(strip({ x: c.x, y: c.y, a: d.a }, -c.r, c.r, 5, 1), 'rgba(239,68,68,0.4)');
            if (t === 'PULSE') for (let i = 1; i < 4; i++) band(c.x, c.y, 0.9, c.r * i / 4 - 5, c.r * i / 4 + 5, 'rgba(244,63,94,0.55)', 48);
            if (t === 'UFO') { face(disc(d.x, d.y, 1, 55, 28), 'rgba(74,222,128,0.5)'); band(d.x, d.y, 1.2, 51, 57, '#bbf7d0', 26); }
            if (t === 'DRAGON') { const u = [Math.cos(d.a), Math.sin(d.a)]; if (!d.fire && d.t < 1.3) for (let i = -2; i < 3; i++) face(strip({ x: c.x - u[1] * i * 122, y: c.y + u[0] * i * 122, a: d.a }, -c.r, c.r, 8, 1), `rgba(251,146,60,${0.2 + 0.3 * Math.abs(Math.sin(clock * 12))})`); for (const r of d.r) face([[r.x + u[1] * 35, r.y - u[0] * 35, 1.1], [r.x - u[1] * 35, r.y + u[0] * 35, 1.1], [r.x - u[1] * 35 - u[0] * 127, r.y + u[0] * 35 - u[1] * 127, 1.1], [r.x + u[1] * 35 - u[0] * 127, r.y - u[0] * 35 - u[1] * 127, 1.1]], 'rgba(56,189,248,0.42)'); }
            if (t === 'STOMP') { const k = 1 - clamp(d.z / 420, 0, 0.8); face(disc(d.x, d.y, 1, 68 * (0.5 + 0.5 * k), 28), `rgba(20,8,20,${0.2 + 0.45 * k})`); band(d.x, d.y, 1.2, 68, 73, d.t < 0.6 && d.on <= 0 ? '#ef4444' : 'rgba(255,255,255,0.5)', 34); }
            band(c.x, c.y, 1.2, c.r - 11, c.r, col, 72); band(c.x, c.y, 1.3, c.r - 18, c.r - 14, 'rgba(255,255,255,0.75)', 72);
        }
        const strip = (l, a, b, w, z) => { const c = Math.cos(l.a), s = Math.sin(l.a), p = (q, g) => [l.x + c * q - s * g, l.y + s * q + c * g, z]; return [p(a, -w), p(b, -w), p(b, w), p(a, w)]; };
        function lava(x, y, r) { face(disc(x, y, 0.9, r, 40), '#f2561d'); for (let i = 0; i < 7; i++) { const a = i * 2.4 + clock * 0.12, q = r * (0.12 + (i * 5 % 7) / 9), s = r * (0.10 + 0.05 * Math.sin(clock * 2 + i)); if (q + s < r) face(disc(x + Math.cos(a) * q, y + Math.sin(a) * q, 1, s, 12), i % 2 ? '#ffb52e' : '#ffe27a'); } }
        function wall(col, front) { // the light curtain on the edge of the circle
            for (const c of twin ? [circle, twin] : [circle]) { const use = c === twin && twin.bad && Math.sin(clock * 18) > 0 ? '#ef4444' : col, n = 56; for (const [h, al] of [[36, 0.20], [17, 0.24]]) { ctx.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, m = (a + b) / 2, x = c.x + Math.cos(m) * c.r, y = c.y + Math.sin(m) * c.r, near = (cam.ex - x) * Math.cos(m) + (cam.ey - y) * Math.sin(m) > 0; if (near !== front) continue; trace([[c.x + Math.cos(a) * c.r, c.y + Math.sin(a) * c.r, 0], [c.x + Math.cos(b) * c.r, c.y + Math.sin(b) * c.r, 0], [c.x + Math.cos(b) * c.r, c.y + Math.sin(b) * c.r, h], [c.x + Math.cos(a) * c.r, c.y + Math.sin(a) * c.r, h]]); } ctx.globalAlpha = al; ctx.fillStyle = use; ctx.fill(); ctx.globalAlpha = 1; } }
        }
        function things(M, list) {
            const add = (x, y, z, f, k = 1, wide = 180) => { const v = see(x, y, z); if (v[2] > NEAR && Math.abs(v[0]) < v[2] * 0.8 + wide) list.push([v[2], k === 1 ? f : () => grow(x, y, k, f)]); }, d = ev.d, t = ev.type, c = circle;
            for (const o of DECO) add(o.x, o.y, 20, () => { shadow(o.x + 4, o.y - 4, 0, 22 * o.s); decoration(M.deco, o.x, o.y, o.s, o.i); });
            // the lobby with the big screen; everybody who is out watches from there
            add(MID, 8, 40, () => {
                for (const x of [-323, 323]) box(MID + x, 18, 0, 12, 12, 178, '#334155'); box(MID, 20, 0, 285, 40, 18, '#475569', (f, br, p) => { if (f === 2) for (let i = 0; i < 16; i++) face(patch(p, i / 16 + 0.006, 0.7, (i + 1) / 16 - 0.006, 0.92), lit(CUBE[i % 6], br)); }); box(MID, 2, 143, 342, 8, 105, '#0f172a');
                sign(MID - 332, MID + 332, 10.6, 152, 344, (w, h) => { const g = CH[t]; ctx.fillStyle = '#0b1226'; ctx.fillRect(0, 0, w, h); if (t === 'COLOURS') { ctx.fillStyle = FLOOR6[d.pick]; ctx.fillRect(0, 0, w, h); } ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = '900 34px DynaPuff, Outfit, sans-serif'; if (t === 'COLOURS') { ctx.fillText(NAME6[d.pick] + '!', w / 2, h * 0.62); } else { ctx.font = '900 26px DynaPuff, Outfit, sans-serif'; ctx.fillStyle = '#fde047'; ctx.fillText('STAY IN THE CIRCLE', w / 2, h * 0.42, w - 20); void g; ctx.fillStyle = '#7dd3fc'; ctx.font = '800 22px Outfit, sans-serif'; ctx.fillText(`ROUND ${round}  •  ${aliveTotal()} LEFT`, w / 2, h * 0.76); } });
                let n = 0; for (const a of everyone()) if (a && a.alive === false) { const x = MID - 240 + n * 46; n++; if (n > 11) break; const v = { x, y: 26, z: 36 + Math.max(0, Math.sin(clock * 6 + n)) * 7, face: Math.PI / 2, walk: 0, speed: 0, size: 1.35, ground: 0, push: 0 }; avatar(a, v, a === mine()); const w = wordsOf(a); if (w) bubbles.push([x, 26, 128, w]); }
            }, 1, 460);
            for (const q of coins) add(q.x, q.y, q.z || 9, () => { shadow(q.x, q.y, 0, 8, 0.3); const p = dot2(q.x, q.y, (q.z || 9) + 4), w = Math.abs(Math.cos(clock * 5 + q.x)); if (!p) return; const r = 10 * p.s; ctx.fillStyle = '#b45309'; ctx.beginPath(); ctx.ellipse(p.x + 1.2 * p.s, p.y, Math.max(1.5, r * w), r, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(1.5, r * w), r, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(0.8, r * w * 0.62), r * 0.62, 0, 0, TAU); ctx.fill(); });
            for (const q of powers) add(q.x, q.y, 14, () => { const P = POWERS[q.k], z = 20 + Math.sin(clock * 4 + q.x) * 4; band(q.x, q.y, 1.1, 19, 23, P[2], 20); shadow(q.x, q.y, 0, 13, 0.3); const p = dot2(q.x, q.y, z); if (!p) return; const r = 17 * p.s; ctx.globalAlpha = 0.45; ctx.fillStyle = P[2]; ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.15, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.font = `${Math.round(r * 1.25)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffffff'; ctx.fillText(P[0], p.x, p.y); ctx.textBaseline = 'alphabetic'; });
            if (t === 'SWEEPER') { add(c.x, c.y, 10, () => { pipe(c.x, c.y, 0, 15, 12, 26, '#475569', 12); pipe(c.x, c.y, 26, 13, 6, 9, '#facc15', 12); }, 1.5); for (let k = 0; k < d.n; k++) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const g = d.a + k * Math.PI / 2, n = (c.r - 16) / 9, r = s * (22 + n * (i + 0.5)), x = c.x + Math.cos(g) * r, y = c.y + Math.sin(g) * r; add(x, y, 10, () => { shadow(x, y, 0, 15, 0.18); box(x, y, 4, n / 2, 6.5, 6.2, i % 2 ? '#f8fafc' : '#ef4444', null, g); }); } }
            if (t === 'METEOR') for (const m of d.m) if (m.t > 0 && m.t < 0.75) { const z = m.t * 420; add(m.x, m.y, z, () => { for (let i = 3; i > 0; i--) { ctx.globalAlpha = 0.5 - i * 0.11; ball(m.x, m.y, z + 21 + i * 32, 25 - i * 4, i % 2 ? '#f97316' : '#fde047'); } ctx.globalAlpha = 1; box(m.x, m.y, z, 21, 21, 21, '#1c0f0c', stickers(['#ef4444', '#f97316', '#fbbf24'], Math.round(m.x)), clock * 5); }); }
            if (t === 'LASERS') for (const l of d.l) if (l.t <= 0) for (let q = -650; q < 650; q += 100) { const x = l.x + Math.cos(l.a) * (q + 50), y = l.y + Math.sin(l.a) * (q + 50); add(x, y, 8, () => { const A = [l.x + Math.cos(l.a) * q, l.y + Math.sin(l.a) * q], B = [l.x + Math.cos(l.a) * (q + 100), l.y + Math.sin(l.a) * (q + 100)]; for (const [h0, h1, k] of [[0, 34, 'rgba(236,72,153,0.35)'], [7, 25, 'rgba(244,114,182,0.75)'], [12, 19, '#ffffff']]) face([[A[0], A[1], h0], [B[0], B[1], h0], [B[0], B[1], h1], [A[0], A[1], h1]], k); }); }
            if (t === 'BOULDERS') for (const b of d.b) add(b.x, b.y, b.r, () => { shadow(b.x, b.y, 0, b.r * 1.15, 0.34); const g = Math.atan2(b.vy, b.vx), w = (b.s * Math.hypot(b.vx, b.vy) / b.r) % (Math.PI / 2) - Math.PI / 4, C = Math.cos(w), S = Math.sin(w), h = b.r * 0.86, f = [Math.cos(g), Math.sin(g)]; block([b.x, b.y, h * (Math.abs(C) + Math.abs(S))], [f[0] * C * h, f[1] * C * h, -S * h], [-f[1] * h, f[0] * h, 0], [f[0] * S * h, f[1] * S * h, C * h], '#14161d', stickers(CUBE, 3)); });
            if (t === 'SHOCK') { add(c.x, c.y, 20, () => { pipe(c.x, c.y, 0, 20, 17, 12, '#334155', 12); const z = 12 + 34 * Math.abs(Math.sin(Math.min(1, Math.max(0, d.cd) / 0.8) * Math.PI / 2)); box(c.x, c.y, z, 13, 13, 12, '#14161d', stickers(CUBE, 1), 0.6); }, 1.5); for (const w of d.w) for (let i = 0; i < 44; i++) { const a = i / 44 * TAU, x = c.x + Math.cos(a) * w.r, y = c.y + Math.sin(a) * w.r; add(x, y, 5, () => box(x, y, 0, 6, w.r * 0.069, 6.2, i % 2 ? '#38bdf8' : '#e0f2fe', null, a)); } }
            if (t === 'TRAIN') for (const l of d.l) if (l.t <= 0) for (let i = 0; i < 4; i++) { const q = l.p - 46 - i * 91, x = l.x + Math.cos(l.a) * q, y = l.y + Math.sin(l.a) * q; add(x, y, 20, () => { shadow(x, y, 0, 34, 0.3); box(x, y, 4, 28, 19, i ? 15 : 13, i ? CUBE[i + 1] : '#d62828', (f, br, p) => { if (f > 1 && f < 4) many([patch(p, 0.10, 0.45, 0.28, 0.85), patch(p, 0.41, 0.45, 0.59, 0.85), patch(p, 0.72, 0.45, 0.90, 0.85)], lit(i ? '#dff4ff' : '#facc15', br)); if (!i && f === 0) { face(patch(p, 0.36, 0.2, 0.64, 0.6), '#fff7c2'); } }, l.a); if (!i) { const u = [x + Math.cos(l.a) * 12, y + Math.sin(l.a) * 12]; pipe(u[0], u[1], 30, 5, 7, 14, '#1f2937', 8); for (let k = 0; k < 3; k++) { ctx.globalAlpha = 0.5 - k * 0.14; ball(u[0] - Math.cos(l.a) * k * 20, u[1] - Math.sin(l.a) * k * 20, 54 + k * 12, 9 + k * 5, '#ffffff'); } ctx.globalAlpha = 1; box(x - Math.cos(l.a) * 14, y - Math.sin(l.a) * 14, 30, 13, 18, 10, '#a11d1d', null, l.a); } }, 1.45); }
            if (t === 'STOMP') add(d.x, d.y, d.z + 30, () => { box(d.x, d.y, d.z / 1.48, 34, 34, 34 * (d.on > 0.4 ? 0.82 : 1), '#14161d', (f, br, p) => { stickers(CUBE, 2)(f, br, p); if (f === 2) smile(p, br, false); }); }, 1.48);
            if (t === 'TORNADO') { const p = [d.x, d.y]; add(p[0], p[1], 40, () => { shadow(p[0], p[1], 0, 26, 0.3); for (let i = 0; i < 13; i++) { const z = i * 9, r = 9 + i * 3.8, a = clock * (9 - i * 0.3) + i * 1.3, x = p[0] + Math.cos(a) * r * 0.22, y = p[1] + Math.sin(a) * r * 0.22; ctx.globalAlpha = 0.34; face(disc(x, y, z, r, 16), i % 2 ? '#94a3b8' : '#e2e8f0'); ctx.globalAlpha = 0.9; box(x + Math.cos(a * 1.4) * r, y + Math.sin(a * 1.4) * r, z, 2.6, 2.6, 2.6, CUBE[i % 6], null, a); } ctx.globalAlpha = 1; }, 1.55); }
            if (t === 'SLIME') add(d.x, d.y, d.z + 20, () => { shadow(d.x, d.y, 0, 36, 0.34); const s = d.z > 0 ? 1.12 : 1 - 0.18 * Math.abs(Math.sin(clock * 7)); ctx.globalAlpha = 0.82; box(d.x, d.y, d.z / 1.45, 31 / Math.sqrt(s), 31 / Math.sqrt(s), 27 * s, '#4ade80', (f, br, p) => { face(patch(p, 0.08, 0.08, 0.92, 0.92), lit('#86efac', br)); if (f === 2) smile(p, br, false); }); ctx.globalAlpha = 1; }, 1.45);
            if (t === 'FLOOD') for (const p of d.p) { const h = p.h * Math.min(1, ev.age / 0.8) * clamp(ev.timer / 0.4, 0, 1); if (h > 1) add(p.x, p.y, h / 2, () => { pipe(p.x, p.y, 0, p.r, p.r, h, FLOOR6[p.c % 6], 16); band(p.x, p.y, h + 0.4, p.r - 5, p.r - 1.5, 'rgba(255,255,255,0.8)', 20); }); }
            if (t === 'CROWN') { const h = everyone()[d.who], v = h && h.view ? h.view : null, x = v ? v.x : d.x, y = v ? v.y : d.y, z = v ? v.z + 62 * v.size : 16 + Math.sin(clock * 3) * 4; add(x, y, z, () => { if (!v) { shadow(x, y, 0, 13, 0.3); band(x, y, 1, 19, 23, '#fde047', 20); } pipe(x, y, z, 11, 12, 6, '#facc15', 10); for (let i = 0; i < 6; i++) { const g = i / 6 * TAU + clock * (v ? 0 : 1.4), X = x + Math.cos(g) * 10.5, Y = y + Math.sin(g) * 10.5; pipe(X, Y, z + 6, 3.2, 0.3, 9, '#fbbf24', 5); ball(X, Y, z + 16, 2.4, CUBE[i]); } }); }
            if (t === 'SNAKE') d.s.forEach((b, i) => add(b.x, b.y, 12, () => { const n = d.s[i ? i - 1 : 1], g = i ? Math.atan2(n.y - b.y, n.x - b.x) : d.a, w = i ? 11.5 - i * 0.27 : 14, z = Math.abs(Math.sin(clock * 6 - i * 0.7)) * 2; shadow(b.x, b.y, 0, w * 1.3, 0.3); box(b.x, b.y, z, w, w, w, i % 2 ? '#15803d' : '#22c55e', (f, br, p) => { face(patch(p, 0.14, 0.14, 0.86, 0.86), lit(i % 2 ? '#22c55e' : '#a3e635', br)); }, g); if (!i) { for (const s of [-1, 1]) { const X = b.x + Math.cos(g) * 10 - Math.sin(g) * s * 7, Y = b.y + Math.sin(g) * 10 + Math.cos(g) * s * 7; ball(X, Y, z + 29, 5, '#ffffff'); ball(X + Math.cos(g) * 3, Y + Math.sin(g) * 3, z + 29.5, 2.6, '#111827'); } const L = 18 + 6 * Math.abs(Math.sin(clock * 9)); face([[b.x + Math.cos(g) * 14 - Math.sin(g) * 1.6, b.y + Math.sin(g) * 14 + Math.cos(g) * 1.6, z + 9], [b.x + Math.cos(g) * (14 + L), b.y + Math.sin(g) * (14 + L), z + 8], [b.x + Math.cos(g) * 14 + Math.sin(g) * 1.6, b.y + Math.sin(g) * 14 - Math.cos(g) * 1.6, z + 9]], '#ef4444'); } }, 1.4));
            if (t === 'BUMPERS') d.b.forEach((b, i) => add(b.x, b.y, 14, () => { const k = b.on > 0 ? 1.18 : 1; shadow(b.x, b.y, 0, 25, 0.3); pipe(b.x, b.y, 0, 16, 16, 16, '#e2e8f0', 12); pipe(b.x, b.y, 14, 22 * k, 22 * k, 9, b.on > 0 ? '#fde047' : CUBE[i % 6], 14); face(disc(b.x, b.y, 23.5, 13 * k, 16), '#ffffff'); face(disc(b.x, b.y, 24, 8 * k, 14), b.on > 0 ? '#f97316' : CUBE[(i + 1) % 6]); }, 1.42));
            if (t === 'BALLOONS') for (const b of d.l) { const z = 46 + Math.sin(clock * 2 + b.x) * 5, k = Math.min(1, b.t * 2.5); add(b.x, b.y, z, () => { shadow(b.x, b.y, 0, 9, 0.22); face([[b.x - 0.6, b.y, 14], [b.x + 0.6, b.y, 14], [b.x + 0.6, b.y, z - 8], [b.x - 0.6, b.y, z - 8]], '#f8fafc'); ball(b.x, b.y, z + 7, 17 * k, CUBE[b.c], 1.16); pipe(b.x, b.y, z - 13, 3.4, 1, 3, CUBE[b.c], 6); }); }
            if (t === 'BULL') add(d.x, d.y, 22, () => { const C = Math.cos(d.a), S = Math.sin(d.a), at = (f, s) => [d.x + C * f - S * s, d.y + S * f + C * s], sw = d.run ? Math.sin(clock * 26) * 7 : d.t < 1 ? Math.max(0, Math.sin(clock * 14)) * 6 : 0; shadow(d.x, d.y, 0, 33, 0.32); for (const [f, s, k] of [[15, 9, 1], [15, -9, -1], [-15, 9, -1], [-15, -9, 1]]) { const q = at(f + sw * k, s); box(q[0], q[1], 0, 4.5, 4.5, 8, '#1f1410', null, d.a); } box(d.x, d.y, 14, 25, 15, 13, '#5b3320', (f, br, p) => { if (f === 2) face(patch(p, 0.2, 0.2, 0.55, 0.7), lit('#7a4a2f', br)); }, d.a); const h = at(29, 0); box(h[0], h[1], 20 - (d.run ? 5 : 0), 9, 10, 10, '#432416', (f, br, p) => { if (f === 0) { for (const u of [0.18, 0.62]) { face(patch(p, u, 0.55, u + 0.2, 0.78), '#ffffff'); face(patch(p, u + 0.05, 0.55, u + 0.15, 0.7), '#dc2626'); } face(patch(p, 0.2, 0.08, 0.8, 0.4), lit('#d9a07a', br)); face(patch(p, 0.3, 0.16, 0.4, 0.3), '#3b1d10'); face(patch(p, 0.6, 0.16, 0.7, 0.3), '#3b1d10'); } }, d.a); for (const s of [-1, 1]) { const a0 = at(30, s * 10), b0 = at(33, s * 21), e = at(42, s * 22), z = 37 - (d.run ? 5 : 0); face([[a0[0], a0[1], z - 3], [a0[0], a0[1], z + 3], [b0[0], b0[1], z + 5], [b0[0], b0[1], z]], '#f3e9d2'); face([[b0[0], b0[1], z], [b0[0], b0[1], z + 5], [e[0], e[1], z + 11]], '#fffbeb'); } if (!d.run && d.t < 1) for (const s of [-1, 1]) { ctx.globalAlpha = 0.55; const q = at(44 + 8 * Math.abs(Math.sin(clock * 8)), s * 7); ball(q[0], q[1], 24, 6, '#ffffff'); ctx.globalAlpha = 1; } }, 1.45);
            if (t === 'DRAGON') { const u = [Math.cos(d.a), Math.sin(d.a)], x = c.x + u[0] * (c.r + 120), y = c.y + u[1] * (c.r + 120), face0 = d.a + Math.PI, F = (f, s) => [x - u[0] * f + u[1] * s, y - u[1] * f - u[0] * s]; for (const r of d.r) add(r.x, r.y, 18, () => { shadow(r.x, r.y, 0, 27, 0.32); box(r.x, r.y, 0, 18, 18, 22, '#7b8494', (f, br, p) => { face(patch(p, 0.1, 0.55, 0.45, 0.88), lit('#98a2b3', br)); face(patch(p, 0.55, 0.15, 0.88, 0.5), lit('#646d7d', br)); }, r.x); }, 1.48); const z = 34 + Math.sin(clock * 2.4) * 5; add(x, y, z, () => { shadow(x, y, 0, 46, 0.3); for (const s of [-1, 1]) { const w = Math.sin(clock * 6) * 22, a0 = F(-14, s * 18), b0 = F(-22, s * 86), e = F(-58, s * 60), g = F(-46, s * 18); face([[...a0, z + 30], [...b0, z + 46 + w], [...e, z + 26 + w * 0.6], [...g, z + 24]], '#991b1b', '#450a0a'); } const b = F(-26, 0); box(b[0], b[1], z - 8, 26, 21, 20, '#dc2626', (f, br, p) => { if (f === 0) face(patch(p, 0.18, 0, 0.82, 0.9), lit('#fbbf24', br)); }, face0); const h = F(12, 0); box(h[0], h[1], z + 14, 17, 16, 14, '#ef4444', (f, br, p) => { if (f === 0) { for (const q of [0.12, 0.62]) { face(patch(p, q, 0.52, q + 0.26, 0.82), '#fef08a'); face(patch(p, q + 0.1, 0.52, q + 0.16, 0.82), '#111827'); } face(patch(p, 0.12, 0.06, 0.88, 0.42), d.fire ? '#fff7c2' : '#7f1d1d'); if (!d.fire) for (let i = 0; i < 4; i++) face(patch(p, 0.16 + i * 0.18, 0.28, 0.26 + i * 0.18, 0.42), '#ffffff'); } }, face0); for (const s of [-1, 1]) { const q = F(4, s * 11); pipe(q[0], q[1], z + 42, 4.5, 0.5, 16, '#fde68a', 6); } }, 1.55, 260); if (d.fire) for (let i = 0; i < 74; i++) { const q = ((clock * 1.6 + i * 0.137) % 1) * (c.r * 2 + 60), s = ((i * 53) % 100 / 50 - 1) * (44 + q * 0.55), X = x - u[0] * (52 + q) - u[1] * s, Y = y - u[1] * (52 + q) + u[0] * s; if (Math.hypot(X - c.x, Y - c.y) > c.r + 60 || d.r.some((r) => { const a = (r.x - X) * u[0] + (r.y - Y) * u[1], g = -(r.x - X) * u[1] + (r.y - Y) * u[0]; return a > 0 && a < 130 && Math.abs(g) < 38; })) continue; add(X, Y, 14, () => { ctx.globalAlpha = 0.72; ball(X, Y, 19 + (i % 5) * 5, 20 + (i % 4) * 7, i % 3 === 0 ? '#fde047' : i % 3 === 1 ? '#f97316' : '#ef4444'); ctx.globalAlpha = 1; }); } }
            if (t === 'SNOW') { for (const m of d.m) add(m.x, m.y, 24, () => { shadow(m.x, m.y, 0, 24, 0.3); const g = Math.atan2(c.y - m.y, c.x - m.x), k = m.on > 0 ? 6 : 0, X = Math.cos(g), Y = Math.sin(g); pipe(m.x, m.y, -8, 24, 24, 8, '#dbeafe', 12); ball(m.x, m.y, 14, 21, '#ffffff'); ball(m.x + X * k * 0.5, m.y + Y * k * 0.5, 38, 15, '#ffffff'); ball(m.x + X * k, m.y + Y * k, 57, 11, '#ffffff'); pipe(m.x + X * k, m.y + Y * k, 65, 9, 9, 1.5, '#1f2937', 10); pipe(m.x + X * k, m.y + Y * k, 66, 6, 6, 10, '#1f2937', 10); for (const s of [-1, 1]) ball(m.x + X * (k + 10) - Y * s * 4, m.y + Y * (k + 10) + X * s * 4, 60, 1.8, '#111827'); ball(m.x + X * (k + 13), m.y + Y * (k + 13), 56, 2.8, '#f97316'); for (const z of [36, 43]) ball(m.x + X * 14, m.y + Y * 14, z, 1.6, '#111827'); }, 1.45); for (const b of d.b) add(b.x, b.y, 20, () => { shadow(b.x, b.y, 0, 9, 0.26); ball(b.x, b.y, 17, 10, '#f8fbff'); }, 1.4); }
            if (t === 'ROPE') { const C = Math.cos(d.a), S = Math.sin(d.a), w = c.r + 12, x0 = c.x + C * d.p, y0 = c.y + S * d.p; for (let i = 0; i < 24; i++) { const g = -w + (i + 0.5) * w / 12, x = x0 - S * g, y = y0 + C * g; add(x, y, 7, () => { shadow(x, y, 0, 8, 0.2); box(x, y, 3 + Math.sin(clock * 20 + i) * 0.8, 5, w / 24, 4.6, i % 2 ? '#f8fafc' : '#ec4899', null, d.a); }); } for (const s of [-1, 1]) { const x = x0 - S * s * (w + 14), y = y0 + C * s * (w + 14); add(x, y, 20, () => { shadow(x, y, 0, 14, 0.3); box(x, y, 0, 10, 10, 11, '#14161d', stickers(CUBE, 2)); ball(x, y, 28, 8, '#fcd34d'); }, 1.45); } }
            if (t === 'BEES') { add(c.x, c.y, 24, () => { shadow(c.x, c.y, 0, 20, 0.3); for (let i = 0; i < 5; i++) pipe(c.x, c.y, i * 8, [14, 19, 21, 18, 12][i], [19, 21, 18, 12, 5][i], 8, i % 2 ? '#d99a26' : '#f5bd42', 12); }, 1.5); d.b.forEach((b, i) => { const z = 28 + Math.sin(clock * 9 + i) * 5; add(b.x, b.y, z, () => { shadow(b.x, b.y, 0, 7, 0.25); const L = everyone()[b.i], g = L && b.w <= 0 ? Math.atan2(L.y - b.y, L.x - b.x) : b.a, X = Math.cos(g), Y = Math.sin(g), f = 0.6 + 0.4 * Math.sin(clock * 50 + i); for (let k = 0; k < 3; k++) box(b.x + X * (5 - k * 5), b.y + Y * (5 - k * 5), z, 2.5, 6, 6, k % 2 ? '#1f2937' : '#fbbf24', null, g); ctx.globalAlpha = 0.65; for (const s of [-1, 1]) face([[b.x, b.y, z + 12], [b.x - Y * s * 13 + X * 4, b.y + X * s * 13 + Y * 4, z + 14 + f * 7], [b.x - Y * s * 13 - X * 6, b.y + X * s * 13 - Y * 6, z + 14 + f * 7]], '#e0f2fe'); ctx.globalAlpha = 1; for (const s of [-1, 1]) ball(b.x + X * 8 - Y * s * 3, b.y + Y * 8 + X * s * 3, z + 7, 1.8, '#111827'); }, 1.3); }); }
            if (t === 'MINES') for (const m of d.m) add(m.x, m.y, 5, () => { const on = m.t <= 0 && Math.sin(clock * 9 + m.x) > 0; pipe(m.x, m.y, 0, 14, 11, 5, '#334155', 12); pipe(m.x, m.y, 5, 5, 4, 3, on ? '#ef4444' : m.t > 0 ? '#22c55e' : '#7f1d1d', 8); if (on) { ctx.globalAlpha = 0.4; ball(m.x, m.y, 9, 11, '#ef4444'); ctx.globalAlpha = 1; } }, 1.3);
            if (t === 'GEYSER') for (const g of d.g) if (g.t <= 0) add(g.x, g.y, 30, () => { const k = Math.sin(clamp(-g.t / 0.6, 0, 1) * Math.PI); ctx.globalAlpha = 0.75; pipe(g.x, g.y, 0, 15, 11, 95 * k, '#38bdf8', 12); ctx.globalAlpha = 0.9; pipe(g.x, g.y, 0, 7, 6, 100 * k, '#e0f2fe', 8); for (let i = 0; i < 8; i++) { const a = i * 0.8 + clock * 3, r = 8 + 13 * ((clock * 2 + i * 0.3) % 1); ball(g.x + Math.cos(a) * r, g.y + Math.sin(a) * r, 98 * k - r * 0.9, 5, '#ffffff'); } ctx.globalAlpha = 1; }, 1.42);
            if (t === 'CHICKEN') add(d.x, d.y, 12, () => { const X = Math.cos(d.a), Y = Math.sin(d.a), z = Math.abs(Math.sin(clock * 14)) * 4, at = (f, s) => [d.x + X * f - Y * s, d.y + Y * f + X * s]; shadow(d.x, d.y, 0, 13, 0.3); for (const s of [-1, 1]) { const q = at(Math.sin(clock * 20) * s * 4, s * 4); box(q[0], q[1], 0, 1.4, 1.4, 4, '#f97316', null, d.a); } box(d.x, d.y, 7 + z, 10, 8, 7, '#facc15', (f, br, p) => face(patch(p, 0.12, 0.12, 0.88, 0.88), lit('#fde047', br)), d.a); for (const s of [-1, 1]) { const q = at(-1, s * 9.5); box(q[0], q[1], 10 + z + Math.abs(Math.sin(clock * 24)) * 3, 6, 1.5, 4, '#eab308', null, d.a); } const h = at(9, 0), b = at(16, 0), k = at(9, 0); box(h[0], h[1], 18 + z, 5.5, 5.5, 6, '#fde047', (f, br, p) => { if (f === 0) for (const u of [0.1, 0.65]) face(patch(p, u, 0.5, u + 0.25, 0.8), '#111827'); }, d.a); box(b[0], b[1], 21 + z, 3, 2.6, 1.8, '#f97316', null, d.a); box(k[0], k[1], 30 + z, 4, 1.3, 2.6, '#ef4444', null, d.a); }, 1.45);
            if (t === 'HAMMER') { const x = c.x + Math.cos(d.a) * d.p, y = c.y + Math.sin(d.a) * d.p, z = d.z / 1.48 + 2; add(x, y, z + 20, () => { shadow(x, y, 0, 32, 0.36); for (let i = 0; i < 9; i++) { const k = i / 9; ball(x + (c.x - x) * k / 1.48, y + (c.y - y) * k / 1.48, z + 58 + k * 190, 4.4, i % 2 ? '#64748b' : '#cbd5e1'); } ball(x, y, z + 28, 31, '#3b4252'); ball(x - 6, y - 6, z + 38, 11, '#7b8597'); band(x, y, z + 28, 30, 33, '#facc15', 20); }, 1.48); }
            if (t === 'PULSE') add(c.x, c.y, 50, () => { const k = 1 + 0.16 * Math.cos(ev.age * 2.1), z = 74, r = 11 * k; for (const s of [-1, 1]) ball(c.x + s * r * 0.72, c.y, z + r * 0.8, r, '#f43f5e'); for (let i = 0; i < 5; i++) ball(c.x, c.y, z - i * r * 0.28, r * (1.25 - i * 0.22), '#f43f5e'); ball(c.x - r * 0.9, c.y - 2, z + r * 1.1, r * 0.28, '#ffe4e6'); }, 1.5);
            if (t === 'CHAIRS') add(c.x, c.y, 30, () => { shadow(c.x, c.y, 0, 18, 0.3); box(c.x, c.y, 0, 14, 14, 16, '#1e1b4b', (f, br, p) => { if (f < 2) { face(patch(p, 0.16, 0.1, 0.84, 0.62), d.stop ? '#ef4444' : lit('#a78bfa', br)); face(patch(p, 0.34, 0.24, 0.66, 0.48), '#111827'); } }, clock * 0.5); if (!d.stop) for (let i = 0; i < 3; i++) { const q = (clock * 0.8 + i / 3) % 1, X = c.x + Math.cos(i * 2.1 + clock) * 22, Y = c.y + Math.sin(i * 2.1 + clock) * 22, z = 34 + q * 46; ctx.globalAlpha = 1 - q; ball(X, Y, z, 5, CUBE[i]); box(X + 4, Y, z + 1, 0.9, 0.9, 7, CUBE[i]); ctx.globalAlpha = 1; } }, 1.5);
            if (t === 'UFO') { const z = 88 + Math.sin(clock * 2) * 4; add(d.x, d.y, 60, () => { ctx.globalAlpha = 0.24; pipe(d.x, d.y, 0, 38, 17, z, '#4ade80', 18); ctx.globalAlpha = 1; pipe(d.x, d.y, z, 26, 50, 9, '#64748b', 18); pipe(d.x, d.y, z + 9, 50, 22, 10, '#cbd5e1', 18); ball(d.x, d.y, z + 23, 19, '#7dd3fc', 0.8); ball(d.x, d.y, z + 24, 8, '#4ade80'); for (let k = 0; k < 10; k++) { const g = k / 10 * TAU + clock * 1.5; ball(d.x + Math.cos(g) * 46, d.y + Math.sin(g) * 46, z + 8, 4, (k + Math.floor(clock * 5)) % 2 ? '#fde047' : '#f472b6'); } }, 1.45, 260); }
            if (t === 'WALL') for (const l of d.l) { const w = c.r + 34, C = Math.cos(l.a), S = Math.sin(l.a); for (const [from, to] of [[-w, l.g - 45], [l.g + 45, w]]) for (let n = Math.max(1, Math.round((to - from) / 34)), h = (to - from) / n / 2, i = 0; to - from > 8 && i < n; i++) { const m = from + (i * 2 + 1) * h, x = l.x + C * l.p - S * m, y = l.y + S * l.p + C * m; add(x, y, 24, () => { shadow(x, y, 0, 19, 0.22); box(x, y, 0, 8, h - 0.4, 34, CUBE[(i + (from > 0 ? 3 : 0)) % 6], (f, br, p) => { if (f < 2) face(patch(p, 0.14, 0.08, 0.86, 0.92), lit('#ffffff', br * 0.95).replace('rgb(', 'rgba(').replace(')', ',0.25)')); }, l.a); }); } }
            for (const b of bits) add(b.x, b.y, b.z, () => { const p = dot2(b.x, b.y, b.z); if (p) { const r = b.r * p.s * 0.7; ctx.fillStyle = b.color; ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2); } });
        }

        // ---- 💬 the chat. Place 0 = the host or you alone, 1 to 11 = the others in their order (friends first)
        const SEATS = ['#60a5fa', '#f87171', '#4ade80', '#c084fc'], seatOf = (a) => (a === player ? 0 : rivals.indexOf(a) + 1), at = (s) => (s === 0 ? player : rivals[s - 1]) || null;
        let chat = null, talks = [], glass = 1, glassAt = -9;
        const glassScale = () => { if (Math.abs(clock - glassAt) > 0.5) { glassAt = clock; const w = canvas.clientWidth || W; glass = clamp(w / W, 0.3, 4); if (chat) { const s = chat.root.style, x = `${(canvas.offsetLeft || 0) + 8}px`, y = `${(canvas.offsetTop || 0) + 8}px`; if (s.left !== x) s.left = x; if (s.top !== y) s.top = y; const p = `${Math.max(5, Math.round(92 * glass - 40))}px`; if (chat.peek && chat.peek.style.marginTop !== p) chat.peek.style.marginTop = p; } } return glass; };
        function mountChat() { // the chat may come later than this file
            if (!chat && global.CubeChat && canvas.parentElement) chat = global.CubeChat.mount({ box: canvas.parentElement, quick: ['hi! 👋', 'ready! 🔥', 'gg 🏆', '😂', 'push them out! 🥊', 'jump! 🦘', 'help! 😱', 'so close! 😅', 'one more! 🔁'], me: () => (onlineRole === 'guest' ? onlineSlot : 0), nameOf: (s) => { const a = at(s), r = onlineRole !== 'none' ? onlineRoster.find((q) => q.slot === s) : null; return r && r.name ? String(r.name).slice(0, 18) : s === 0 ? (onlineRole === 'none' ? 'You' : 'Host') : a ? a.name : '?'; }, colourOf: (s) => (onlineRole !== 'none' && s < onlineRoster.length ? SEATS[s % 4] : s === 0 ? '#7dd3fc' : HUES[s % HUES.length][0]), live: () => active && !paused, sent(text) { robotsAnswer(text); if (onlineRole !== 'none' && global.CubeJoin) global.CubeJoin.pushNow('circle'); }, opened(on) { if (on) letGo(); } });
            glassAt = -9; return chat;
        }
        function robotsAnswer(text) { if (onlineRole === 'guest' || !global.CubeChat) return; const l = rivals.filter((a) => !a.humanSlot && a.alive !== false), one = onlineRole === 'none' ? 1 : 0.4; for (const k of [one, 0.35]) if (l.length && Math.random() < k) { const a = l.splice(Math.floor(Math.random() * l.length), 1)[0]; talks.push({ a, at: clock + rnd(2.4, 0.9) + talks.length * 0.8, text: global.CubeChat.answer(text) }); } }
        function stepTalks() { for (const q of talks.filter((v) => v.at <= clock)) { talks.splice(talks.indexOf(q), 1); if (chat && rivals.includes(q.a)) chat.say(seatOf(q.a), q.text); } }
        const wordsOf = (a) => (chat && chat.bubble(seatOf(a))) || (a.sayT > 0 ? a.say : '');

        const mine = () => (onlineRole === 'guest' && onlineSlot > 0 ? rivals.find((r) => r.humanSlot === onlineSlot) || player : player);
        let bubbles = [];
        // where a body is shown: soft for friends online, and it turns to the way it walks
        function viewOf(a) {
            const guest = onlineRole === 'guest'; if (!a.view) a.view = { x: a.x, y: a.y, z: a.z, face: Math.atan2(a.fy, a.fx), walk: 0, speed: 0 }; const v = a.view, k = guest ? 0.35 : 1, ox = v.x, oy = v.y;
            v.x += (a.x - v.x) * k; v.y += (a.y - v.y) * k; v.z += (a.z - v.z) * k; v.speed = v.speed * 0.8 + Math.hypot(v.x - ox, v.y - oy) * 0.2; if (guest && v.speed > 0.5) { a.fx = v.x - ox; a.fy = v.y - oy; }
            const g = Math.atan2(a.fy, a.fx); let t = g - v.face; while (t > Math.PI) t -= TAU; while (t < -Math.PI) t += TAU; v.face += t * 0.25; v.walk += v.speed * 0.115 / Math.sqrt(a.size); v.size = a.size; v.hurt = a.hitCd > 0.1; v.push = a.pushT || 0; v.ground = floorAt(a.x, a.y); return v;
        }
        function draw(overlayTitle = '', overlaySub = '', overlayAccent = '#fde047') {
            const M = MAPS[map], me = mine(), out = Boolean(me && me.alive !== false && ev.type !== 'WIN' && ev.type !== 'CALM' && !inside(me)); bubbles = [];
            ctx.save(); if (SC !== 1) ctx.scale(SC, SC); ctx.lineJoin = 'round'; aimCamera(me && me.view ? { alive: me.alive, size: me.size, x: me.view.x, y: me.view.y, z: me.view.z } : me);
            drawWorld(M); drawFloor(M, out); const col = out ? '#ef4444' : M.ring; wall(col, false);
            const list = []; things(M, list); const tags = [], eye = me && me.alive !== false && active ? (() => { const v = viewOf(me); return dot2(v.x, v.y, v.z + 26 * v.size); })() : null;
            for (const a of living()) { const v = eye && a === me ? a.view : viewOf(a), d = see(v.x, v.y, v.z + 20)[2]; shadow(v.x, v.y, v.ground, 11 * v.size, 0.32); if (d < NEAR) continue; if (a === me && active) { const r = (15 + Math.sin(clock * 5)) * v.size, w = 4.6 * v.size, C = Math.cos(v.face), S = Math.sin(v.face), P = (f, s) => [v.x + C * f - S * s, v.y + S * f + C * s, v.ground + 0.9]; band(v.x, v.y, v.ground + 0.7, r, r + w, '#22d3ee', 26); band(v.x, v.y, v.ground + 0.8, r + w, r + w * 1.4, '#ffffff', 26); face([P(r + w * 3.4, 0), P(r + w * 1.6, w * 1.7), P(r + w * 1.6, -w * 1.7)], '#22d3ee', '#ffffff'); }
                const glass = a !== me && eye && d < eye.d - 1.5 && (() => { const q = dot2(v.x, v.y, v.z + 26 * v.size); return q && Math.abs(q.x - eye.x) < (13 * v.size + 8) * q.s && q.y - eye.y < 42 * v.size * q.s + 8; })(); list.push([d, glass ? () => { ctx.globalAlpha = 0.32; avatar(a, v, false); ctx.globalAlpha = 1; } : () => avatar(a, v, a === me)]); const p = dot2(v.x, v.y, v.z + 60 * v.size); if (p) tags.push([a, p, d]); }
            if (ev.type === 'BOMB' && ev.d.t > 0) { const h = everyone()[ev.d.who]; if (h && h.alive !== false && h.view) { const v = h.view, z = v.z + 66 * v.size, s = 1 + 0.12 * Math.sin(clock * (ev.d.t < 3 ? 30 : 12)); list.push([see(v.x, v.y, v.z)[2] - 1, () => { ball(v.x, v.y, z, 12 * s, ev.d.t < 3 && Math.sin(clock * 24) > 0 ? '#ef4444' : '#20242e'); box(v.x, v.y, z + 10, 3, 3, 3, '#94a3b8'); ball(v.x + 3, v.y, z + 21 + Math.sin(clock * 20) * 1.5, 4.5, '#fbbf24'); }]); } }
            list.sort((a, b) => b[0] - a[0]).forEach((q) => q[1]()); wall(col, true);
            // an arrow on the floor shows the way back
            const goal = ev.type === 'TELEPORT' && ev.d.t > 0 ? ev.d : circle; if (active && me && me.alive !== false && ev.type !== 'WIN' && far(me, goal) > goal.r - 4) { const a = Math.atan2(goal.y - me.y, goal.x - me.x), r = 34 + Math.sin(clock * 9) * 4, P = (f, s) => [me.x + Math.cos(a) * f - Math.sin(a) * s, me.y + Math.sin(a) * f + Math.cos(a) * s, 2]; face([P(r + 26, 0), P(r + 8, 14), P(r + 8, 6), P(r - 8, 6), P(r - 8, -6), P(r + 8, -6), P(r + 8, -14)], '#fde047', '#7c2d12'); }
            // darkness with light around you and on the ring
            if (ev.type === 'DARK') { const k = clamp(ev.age / 0.8, 0, 1) * clamp(ev.timer / 0.5, 0, 1), p = me ? dot2(me.x, me.y, 20) : null; if (p && ctx.createRadialGradient) { const g = ctx.createRadialGradient(p.x, p.y, 40, p.x, p.y, 235); if (g && g.addColorStop) { g.addColorStop(0, 'rgba(4,6,20,0)'); g.addColorStop(1, `rgba(4,6,20,${0.93 * k})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); } } ctx.globalAlpha = 0.9; band(circle.x, circle.y, 1.5, circle.r - 11, circle.r, M.ring, 72); ctx.globalAlpha = 1; }
            drawTags(tags, me); if (out && active) { ctx.strokeStyle = `rgba(239,68,68,${0.55 + 0.3 * Math.sin(clock * 14)})`; ctx.lineWidth = 12; ctx.strokeRect(6, 6, W - 12, H - 12); }
            if (ev.type === 'FREEZE') { const r = ev.d.red; ctx.strokeStyle = r ? 'rgba(239,68,68,0.9)' : 'rgba(34,197,94,0.8)'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, W - 8, H - 8); plate(W / 2 - 92, 92, 184, 34, r ? '#b91c1c' : '#15803d'); words(r ? '🔴 DO NOT MOVE!' : '🟢 GO!', W / 2, 115, 17, '#fff'); }
            if (ev.type === 'COLOURS' && active) { plate(W / 2 - 92, 92, 184, 34, FLOOR6[ev.d.pick]); words(`▶ ${NAME6[ev.d.pick]} ◀`, W / 2, 115, 18, '#fff'); }
            hud(me, out); if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, overlayAccent); ctx.restore();
        }
        function plate(x, y, w, h, fill = 'rgba(12,16,28,0.62)', r = 10) { ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
        function words(t, x, y, size, col, align = 'center', max) { ctx.font = `900 ${size}px DynaPuff, Outfit, sans-serif`; ctx.textAlign = align; ctx.lineWidth = Math.max(2, size * 0.2); ctx.strokeStyle = 'rgba(8,12,24,0.85)'; if (max) { ctx.strokeText(t, x, y, max); ctx.fillStyle = col; ctx.fillText(t, x, y, max); } else { ctx.strokeText(t, x, y); ctx.fillStyle = col; ctx.fillText(t, x, y); } }
        const hostName = () => (onlineRoster[0] && onlineRoster[0].name ? String(onlineRoster[0].name).slice(0, 12) : 'Host');
        const nameOf = (a, me) => (a === me ? 'YOU' : a === player ? '👥 ' + hostName() : (a.humanSlot > 0 ? '👥 ' : '') + a.name);
        const linesOf = (t) => { const l = ['']; for (const w of String(t).split(' ')) { if (l[l.length - 1] && l[l.length - 1].length + w.length > 26) l.push(''); l[l.length - 1] += (l[l.length - 1] ? ' ' : '') + w.slice(0, 30); } if (l.length > 3) { l.length = 3; l[2] += ' …'; } return l; };
        function drawTags(tags, me) {
            tags.sort((a, b) => b[2] - a[2]); const taken = []; for (const [a, p] of tags.slice().reverse()) { const near = taken.some((q) => Math.abs(q.x - p.x) < 52 && Math.abs(q.y - p.y) < 13); p.hide = near && a !== me && !(a.humanSlot > 0) && a.outSec < 0.05; if (!p.hide) taken.push(p); }
            for (const [a, p] of tags) { if (p.hide) continue;
                const isMe = a === me, s = clamp(p.s, 0.55, 1.25), size = Math.round((isMe ? 14.5 : 11.5) * s), y = p.y - 4, said = wordsOf(a); if (isMe && active && !said) { const u = y - size - 7 - Math.abs(Math.sin(clock * 4)) * 6; ctx.fillStyle = '#22d3ee'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, u + 9); ctx.lineTo(p.x - 10, u - 5); ctx.lineTo(p.x + 10, u - 5); ctx.closePath(); ctx.fill(); ctx.stroke(); } ctx.font = `800 ${size}px Outfit, sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(8,12,24,0.75)'; const n = nameOf(a, me); ctx.strokeText(n, p.x, y); ctx.fillStyle = isMe ? '#7dd3fc' : a.humanSlot > 0 || (a === player && !isMe) ? '#fde047' : '#ffffff'; ctx.fillText(n, p.x, y);
                const left = clamp(1 - a.outSec / limit(a), 0, 1); if (left < 0.985) { const w = 38 * s; plate(p.x - w / 2, y + 3, w, 5 * s, 'rgba(8,12,24,0.8)', 2.5); plate(p.x - w / 2 + 0.8, y + 3.8, Math.max(1, (w - 1.6) * left), 5 * s - 1.6, left > 0.55 ? '#4ade80' : left > 0.28 ? '#facc15' : '#ef4444', 2); }
                const got = [a.speed > 0 ? '💨' : '', a.jump > 0 ? '🦘' : '', a.glove > 0 ? '🥊' : ''].join(''); if (got) { ctx.font = `${size}px sans-serif`; ctx.fillStyle = '#fff'; ctx.fillText(got, p.x, y - size - 1); }
                if (said && a.view) bubbles.push([a.view.x, a.view.y, a.view.z + 76 * a.size, said]);
            }
            for (const [x, y, z, t] of bubbles) { const p = dot2(x, y, z); if (!p || p.s < 0.45) continue; ctx.font = '700 11px Outfit, sans-serif'; const l = linesOf(t), w = Math.max(...l.map((q) => q.length)) * 6.3 + 16, by = p.y - 22, up = (l.length - 1) * 13; ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.roundRect(p.x - w / 2, by - 9 - up, w, 19 + up, 8); ctx.fill(); ctx.beginPath(); ctx.moveTo(p.x - 5, by + 9); ctx.lineTo(p.x + 5, by + 9); ctx.lineTo(p.x, by + 15); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#1e293b'; ctx.textAlign = 'center'; l.forEach((q, i) => ctx.fillText(q, p.x, by + 5 - up + i * 13)); }
            for (const q of popups) { const p = dot2(q.x, q.y, q.z); if (p) { ctx.globalAlpha = clamp(q.life / 14, 0, 1); words(q.text, p.x, p.y, 15, q.color); ctx.globalAlpha = 1; } }
        }
        function hud(me, out) {
            const c = CH[ev.type], part = clamp(ev.timer / (ev.max || 1), 0, 1);
            // the challenge
            plate(W / 2 - 178, 8, 356, 44, 'rgba(12,16,28,0.86)', 12); words(`${c.icon} ${c.name}`, W / 2, 28, 16, '#fde047', 'center', 336); ctx.font = '700 11.5px Outfit, sans-serif'; ctx.fillStyle = '#e2e8f0'; ctx.fillText(c.hint, W / 2, 43, 338); plate(W / 2 - 170, 54, 340, 5, 'rgba(12,16,28,0.6)', 2.5); plate(W / 2 - 170, 54, Math.max(3, 340 * part), 5, part > 0.35 ? '#4ade80' : '#f97316', 2.5);
            if (active && ev.age < 1.5 && ev.type !== 'CALM') { const k = ev.age < 0.25 ? 0.5 + ev.age * 2 : 1; ctx.globalAlpha = clamp((1.5 - ev.age) * 3, 0, 1); if (ev.type !== 'WIN') words(`CHALLENGE ${done}`, W / 2, H * 0.31 - 34, 16, '#7dd3fc'); words(`${c.icon} ${c.name}`, W / 2, H * 0.31, Math.round(34 * k), '#ffffff', 'center', W - 60); ctx.globalAlpha = 1; }
            if (active && ev.type === 'CALM') { const n = Math.ceil(ev.timer - 0.3), f = ev.timer % 1; words(n > 0 ? String(n) : 'GO!', W / 2, H * 0.79, Math.round(54 + 16 * f), n > 0 ? '#ffffff' : '#4ade80'); words(`🗺️ ${MAPS[map].name}`, W / 2, H * 0.79 + 32, 16, '#fde047'); }
            // the leaderboard
            const l = everyone().filter(Boolean).slice().sort((a, b) => (b.alive !== false) - (a.alive !== false) || (b.outAt || 0) - (a.outAt || 0) || b.wins - a.wins).slice(0, 7), x = W - 150; plate(x, 8, 142, 20 + l.length * 14.5, 'rgba(12,16,28,0.55)', 8); ctx.font = '800 10.5px Outfit, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff'; ctx.fillText('PLAYERS', x + 9, 21); ctx.textAlign = 'right'; ctx.fillText('♥  WINS', W - 16, 21);
            l.forEach((a, i) => { const y = 35 + i * 14.5, dead = a.alive === false, h = clamp(1 - a.outSec / limit(a), 0, 1); ctx.globalAlpha = dead ? 0.45 : 1; ctx.font = `${a === me ? 800 : 600} 11px Outfit, sans-serif`; ctx.textAlign = 'left'; ctx.fillStyle = a === me ? '#7dd3fc' : a.humanSlot ? '#fde047' : '#f1f5f9'; ctx.fillText((dead ? '✖ ' : '') + nameOf(a, me), x + 9, y, 78); plate(W - 56, y - 6.5, 22, 5, 'rgba(0,0,0,0.5)', 2); if (!dead) plate(W - 56, y - 6.5, 22 * h, 5, h > 0.5 ? '#4ade80' : '#ef4444', 2); ctx.textAlign = 'right'; ctx.fillStyle = '#f1f5f9'; ctx.fillText(String(a.wins || 0), W - 16, y); ctx.globalAlpha = 1; });
            // the small map and the news
            const mx = chat ? 53 / glassScale() : 10, m = clamp(176 - mx, 62, 84), k = m / SIZE; plate(mx, 8, m, m, 'rgba(12,16,28,0.6)', 8); const dotAt = (o, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(mx + clamp(o.x, 0, SIZE) * k, 8 + clamp(o.y, 0, SIZE) * k, r, 0, TAU); ctx.fill(); }; ctx.globalAlpha = 0.75; dotAt(circle, circle.r * k, out ? '#ef4444' : '#22c55e'); if (twin) dotAt(twin, twin.r * k, twin.bad ? '#ef4444' : '#22c55e'); if (ev.type === 'TELEPORT' && ev.d.t > 0) dotAt(ev.d, ev.d.r * k, '#fde047'); ctx.globalAlpha = 1; for (const a of living()) if (a !== me) dotAt(a, 1.7, '#ffffff'); if (me && me.alive !== false) { dotAt(me, 4.4, '#ffffff'); dotAt(me, 3.2, '#06b6d4'); }
            ctx.textAlign = 'right'; ctx.font = '700 11px Outfit, sans-serif'; killFeed.forEach((q, i) => { const w = Math.min(230, q.msg.length * 6 + 14), y = 36 + l.length * 14.5 + i * 19; ctx.globalAlpha = clamp(q.life, 0, 1); plate(W - 8 - w, y, w, 16, 'rgba(12,16,28,0.6)', 5); ctx.fillStyle = q.color; ctx.fillText(q.msg, W - 15, y + 12, w - 12); ctx.globalAlpha = 1; });
            // your health
            if (me && me.alive !== false) { const h = clamp(1 - me.outSec / limit(me), 0, 1), w = 200, bx = W / 2 - w / 2, by = H - 24; plate(bx - 3, by - 3, w + 6, 18, 'rgba(12,16,28,0.75)', 9); plate(bx, by, Math.max(8, w * h), 12, h > 0.55 ? '#4ade80' : h > 0.28 ? '#facc15' : '#ef4444', 6); words(`❤️ ${Math.ceil(h * 100)}`, W / 2, by + 11, 11, '#ffffff'); if (out && active) { plate(W / 2 - 140, H - 66, 280, 32, '#dc2626', 11); words('⚠️ GET BACK IN THE CIRCLE!', W / 2, H - 44, 16, '#ffffff'); } }
            else if (active && me) { plate(W / 2 - 165, H - 54, 330, 34, 'rgba(12,16,28,0.8)', 12); words('👻 You are out. Watch your friends!', W / 2, H - 32, 14, '#fde047'); }
            controls(me);
        }
        function controls(me) {
            const kx = axis('right', 'left'), ky = axis('down', 'up'), byKeys = kx || ky, bx = byKeys ? JOY_HOME.x : joy.baseX, by = byKeys ? JOY_HOME.y : joy.baseY, m = Math.hypot(kx, ky) || 1, nx = byKeys ? bx + kx / m * 34 : joy.knobX, ny = byKeys ? by + ky / m * 34 : joy.knobY, on = byKeys || joy.ptrId !== null;
            const ring = (x, y, r, fill, line) => { ctx.fillStyle = fill; ctx.strokeStyle = line; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke(); };
            ring(bx, by, JOY_HOME.baseR, on ? 'rgba(12,16,28,0.5)' : 'rgba(12,16,28,0.34)', on ? 'rgba(56,189,248,0.9)' : 'rgba(255,255,255,0.5)'); ring(nx, ny, JOY_HOME.knobR, on ? 'rgba(56,189,248,0.9)' : 'rgba(255,255,255,0.75)', '#ffffff'); if (!on) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = '800 10px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('MOVE', bx, by + JOY_HOME.baseR + 12); }
            ring(JUMP_BTN.x, JUMP_BTN.y, JUMP_BTN.r, me && me.z > 3 ? 'rgba(56,189,248,0.85)' : 'rgba(12,16,28,0.55)', '#ffffff'); ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = '900 12px DynaPuff, sans-serif'; ctx.beginPath(); ctx.moveTo(JUMP_BTN.x, JUMP_BTN.y - 20); ctx.lineTo(JUMP_BTN.x + 11, JUMP_BTN.y - 7); ctx.lineTo(JUMP_BTN.x - 11, JUMP_BTN.y - 7); ctx.closePath(); ctx.fill(); ctx.fillText('JUMP', JUMP_BTN.x, JUMP_BTN.y + 12);
            const cd = me ? clamp((me.pushCd || 0) / 0.95, 0, 1) : 0; ring(PUSH_BTN.x, PUSH_BTN.y, PUSH_BTN.r, cd > 0 ? 'rgba(12,16,28,0.75)' : 'rgba(185,28,28,0.75)', '#ffffff'); if (cd > 0) { ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(PUSH_BTN.x, PUSH_BTN.y, PUSH_BTN.r - 3, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - cd)); ctx.stroke(); } ctx.fillStyle = '#ffffff'; ctx.font = '18px sans-serif'; ctx.fillText('🥊', PUSH_BTN.x, PUSH_BTN.y + 1); ctx.font = '900 10px DynaPuff, sans-serif'; ctx.fillText('PUSH', PUSH_BTN.x, PUSH_BTN.y + 16);
        }

        function loop(ts) {
            if (!active || paused) return; const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)); lastTs = ts; update(dt); if (!active) return; draw(); raf = requestAnimationFrame(loop);
        }
        function renderIdle() {
            map = 0; round = 1; done = 0; twin = null; cam.yaw = 0.35; circle = { x: MID, y: MID, r: OPEN_R, tx: MID, ty: MID, tr: OPEN_R }; player = newBody({ name: 'You', look: 0 }); coins = []; powers = []; bits = []; popups = []; killFeed = []; resetJoystick(); rivals = []; spawnRivals(); setPlaces(); player.y = MID + 60; player.x = MID; player.fx = 0.4; player.fy = 1;
            ev = { type: 'CALM', timer: 9.9, max: 9.9, age: 0, d: {} }; updateHud(); draw('⭕ STAY IN THE CIRCLE!', `${LIST.length} challenges • Move, JUMP and PUSH • Be the last cubie in the circle!`, '#4ade80'); cam.yaw = 0;
        }

        const pointOf = (e) => { const p = getCanvasPoint(canvas, e); return { x: p.x / SC, y: p.y / SC }; };
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault(); if (!active) { startCircleGame(); return; } if (paused) { togglePauseCircle(); return; } const p = pointOf(e);
            if (Math.hypot(p.x - JUMP_BTN.x, p.y - JUMP_BTN.y) <= JUMP_BTN.r + 8) { doJump(); return; } if (Math.hypot(p.x - PUSH_BTN.x, p.y - PUSH_BTN.y) <= PUSH_BTN.r + 6) { pressPush(); return; }
            try { if (typeof canvas.setPointerCapture === 'function') canvas.setPointerCapture(e.pointerId); } catch (_) {}
            if (p.x > W * 0.55) { if (look.ptrId === null) Object.assign(look, { ptrId: e.pointerId, x: p.x, y: p.y }); return; } // the right side turns the camera
            if (joy.ptrId === null) { joy.ptrId = e.pointerId; const home = Math.hypot(p.x - JOY_HOME.x, p.y - JOY_HOME.y) <= JOY_HOME.baseR + 6; joy.baseX = home ? JOY_HOME.x : p.x; joy.baseY = home ? JOY_HOME.y : p.y; joy.fresh = home ? { x: p.x, y: p.y, t: performance.now() } : null; updateJoystickFromPoint(p); }
        });
        canvas.addEventListener('pointermove', (e) => { if (!active || paused) return; if (joy.ptrId !== null && e.pointerId === joy.ptrId) updateJoystickFromPoint(pointOf(e)); else if (look.ptrId !== null && e.pointerId === look.ptrId) { const p = pointOf(e); if (!cam.top) cam.yaw += (p.x - look.x) * 0.0085; look.x = p.x; look.y = p.y; } });
        const release = (e) => { if (e && e.pointerId === look.ptrId) { look.ptrId = null; return; } if (joy.ptrId !== null && (!e || e.pointerId === joy.ptrId)) { const l = look.ptrId; resetJoystick(); look.ptrId = l; } };
        canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
        const letGo = () => { resetJoystick(); for (const k of Object.keys(keys)) keys[k] = false; }; window.addEventListener('blur', letGo);
        const KEYS = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', q: 'camL', r: 'camR' };
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('circle') || isTypingTarget(e) || e.ctrlKey || e.metaKey || e.altKey) return; const k = String(e.key).toLowerCase(); if (KEYS[k]) { e.preventDefault(); if (!keys[KEYS[k]]) keys[KEYS[k]] = ++pressed; }
            if (k === ' ') { e.preventDefault(); if (e.repeat && !active) return; if (!active) startCircleGame(); else doJump(); } if (k === 'e' || k === 'f') { e.preventDefault(); if (!e.repeat) pressPush(); }
        });
        window.addEventListener('keyup', (e) => { const k = KEYS[String(e.key).toLowerCase()]; if (k) keys[k] = false; });

        global.startCircleGame = startCircleGame; global.togglePauseCircle = togglePauseCircle;
        if (global.Cube3D) global.Cube3D.mountToggle('circle', () => { if (!active) renderIdle(); else draw(); });
        const short = (v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : Array.isArray(v) ? v.map(short) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, short(q)])) : v);
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P('circle', {
                title: '⭕ Stay in the Circle', desc: 'Online 2P–4P + robots! Your friends join your circle. Push, jump and outlast everybody to win!', allowSolo: true, allowLocal2P: false, allowMultiCount: true, soloLabel: '🤖 1P vs 11 Bots',
                onStartMatch(info) { onlineRole = info.role; onlineSlot = info.mySlot || info.slot || 0; onlineRoster = Array.isArray(info.roster) ? info.roster.slice() : []; guestInputs = Object.create(null); hostLastJumpSeq = Object.create(null); hostLastPushSeq = Object.create(null); guestJumpSeq = 0; guestPushSeq = 0; stamp = 0; hostHeard = Object.create(null); onlineNew = matchOf !== String(info.code); matchOf = String(info.code); startCircleGame(); const st = document.getElementById('circle-status'); if (st) st.textContent = `🌐 ONLINE (${info.code}) • ${onlineRoster.length} players + ${12 - onlineRoster.length} robots! Stay in the circle!`; },
                onStopMatch() { onlineRole = 'none'; onlineSlot = 0; onlineRoster = []; active = false; matchOf = ''; if (raf) cancelAnimationFrame(raf); if (chat) chat.show(false); renderIdle(); },
                onPeerLeft(s, name) { addFeed(`👋 ${name} quit`, '#fca5a5'); if (chat) chat.note(`${name} quit.`); if (onlineRole !== 'host') return; const a = rivals.find((r) => r.humanSlot === s); if (a) a.humanSlot = 0; delete guestInputs[s]; }, // a robot takes the place
                onSolo() { onlineRole = 'none'; onlineSlot = 0; onlineRoster = []; startCircleGame(); },
                packHostState() {
                    const row = (a) => [Math.round(a.x), Math.round(a.y), Math.round(a.z * 10) / 10, a.alive === false ? 0 : 1, a.humanSlot || 0, a.name, Number((a.outSec || 0).toFixed(2)), short([a.fx, a.fy]), short(a.size), (a.speed > 0 ? 1 : 0) + (a.jump > 0 ? 2 : 0) + (a.shield > 0 ? 4 : 0) + (a.glove > 0 ? 8 : 0) + (a.pushT > 0 ? 16 : 0) + (a.hitCd > 0.1 ? 32 : 0), a.sayT > 0 ? a.say : ''];
                    return { q: Date.now(), ch: chat ? chat.packAll() : [], c: [Math.round(circle.x), Math.round(circle.y), Math.round(circle.r)], tw: twin ? short(twin) : null, ev: { t: ev.type, m: ev.max, a: short(ev.age), tm: short(ev.timer), d: short(ev.d) }, p: row(player), rv: rivals.map(row), cn: coins.map((q) => [Math.round(q.x), Math.round(q.y), Math.round(q.z || 9)]), pw: powers.map((q) => [Math.round(q.x), Math.round(q.y), q.k]), mp: map, dn: done, sc: Math.floor(score), rd: round, over: !active && onlineWinnerSlot >= 0, win: onlineWinnerSlot, wn: onlineWinnerName };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return; if (chat) chat.fromHost(st.ch); const q0 = Number(st.q) || 0; if (q0 < stamp && stamp - q0 < 9000) return; stamp = q0; // a late message is old news
                    if (Array.isArray(st.c)) Object.assign(circle, { x: st.c[0], y: st.c[1], r: st.c[2], tx: st.c[0], ty: st.c[1], tr: st.c[2] }); twin = st.tw || null;
                    if (st.ev && CH[st.ev.t]) { const fresh = st.ev.t !== ev.type; ev = { type: st.ev.t, max: st.ev.m || 1, age: st.ev.a || 0, timer: st.ev.tm || 0, d: st.ev.d || {} }; if (fresh) { status(); safeSfx('warning'); } }
                    const read = (a, r) => { if (!a || !Array.isArray(r)) return; const was = a.alive !== false; Object.assign(a, { x: r[0], y: r[1], z: r[2], alive: r[3] !== 0, humanSlot: r[4] || 0, outSec: r[6] || 0 }); if (r[5] && a !== player) a.name = r[5]; if (Array.isArray(r[7])) { a.fx = r[7][0]; a.fy = r[7][1]; } if (r[8]) a.size = r[8]; const f = r[9] || 0; a.speed = f & 1; a.jump = f & 2; a.shield = f & 4; a.glove = f & 8; a.pushT = f & 16 ? 0.2 : 0; const hit = Boolean(f & 32); if (hit && !(a.hitCd > 0.1) && a === mine()) { safeSfx('bonk'); shake = 8; } a.hitCd = hit ? 0.3 : 0; a.say = r[10] || ''; a.sayT = r[10] ? 1 : 0; if (was && a.alive === false) { burst(a.x, a.y, 16, HUES[(a.look || 0) % HUES.length], 20, 5); addFeed(`💥 ${a === mine() ? 'You are' : nameOf(a, mine()) + ' is'} out!`, '#fca5a5'); } };
                    read(player, st.p); if (Array.isArray(st.rv)) for (let i = 0; i < Math.min(rivals.length, st.rv.length); i++) read(rivals[i], st.rv[i]);
                    if (Array.isArray(st.cn)) coins = st.cn.map((q) => ({ x: q[0], y: q[1], z: q[2], t: 5 })); if (Array.isArray(st.pw)) powers = st.pw.filter((q) => POWERS[q[2]]).map((q) => ({ x: q[0], y: q[1], k: q[2], t: 5 })); if (typeof st.mp === 'number' && MAPS[st.mp]) map = st.mp; if (typeof st.dn === 'number') done = st.dn; if (typeof st.sc === 'number') score = st.sc; if (typeof st.rd === 'number') round = st.rd; updateHud();
                    if (st.over && active) { active = false; if (raf) cancelAnimationFrame(raf); const won = st.win === onlineSlot; if (won) { safeCoins(20, 'Online Stay in the Circle Win!', 'circle', false); safeConfetti(30); safeSfx('fanfare'); } draw(won ? '👑 YOU WON THE CIRCLE!' : `👑 ${st.wn || 'Host'} WON!`, againText('circle'), won ? '#fde047' : '#38bdf8'); }
                },
                packGuestInput() { const [ix, iy] = myInput(); return { ix: Number(ix.toFixed(2)), iy: Number(iy.toFixed(2)), jSeq: guestJumpSeq, pSeq: guestPushSeq, q: Date.now(), ch: chat ? chat.pack() : [] }; },
                applyGuestInput(inp, slot) {
                    if (!inp || onlineRole !== 'host') return; const s = slot || 1, a = rivals.find((r) => r.humanSlot === s && r.alive); if (chat) chat.fromGuest(s, inp.ch); const q0 = Number(inp.q) || 0; if (q0 < (hostHeard[s] || 0) && hostHeard[s] - q0 < 9000) return; hostHeard[s] = q0; guestInputs[s] = { ix: Number(inp.ix) || 0, iy: Number(inp.iy) || 0 };
                    if (inp.jSeq && inp.jSeq > (hostLastJumpSeq[s] || 0)) { hostLastJumpSeq[s] = inp.jSeq; if (a) leap(a); } if (inp.pSeq && inp.pSeq > (hostLastPushSeq[s] || 0)) { hostLastPushSeq[s] = inp.pSeq; if (a) doPush(a); }
                }
            });
        }
        global.CircleGame = { CH, LIST, MAPS, state: () => ({ active, ev, circle, twin, player, rivals, coins, powers, round, done, map, score, place }), play: (type) => { pickNextEvent(type); return ev; }, tick: (dt) => update(dt), show: () => draw(), setMap: (i) => { map = i; }, press: (o) => Object.assign(keys, o), chat: () => chat, jump: doJump, push: pressPush, floorAt, openAt, inside, input: myInput, cam, auto: (on) => { auto = Boolean(on); } };
        player = newBody({ name: 'You', look: 0 });
        registerGame('circle', {
            start: startCircleGame, togglePause: togglePauseCircle, stop() { active = false; paused = false; letGo(); if (raf) cancelAnimationFrame(raf); if (chat) chat.show(false); }, isActive: () => active, isPaused: () => paused, renderIdle, reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // GAME 30: 🏃 CUBE OBBY lives in arcade-extra-games-w.js (3D, 40 stages)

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
            if (playAgain('slither')) return;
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
                    draw(onlineWinnerSlot === 0 ? '👑 YOU WON SLITHER!' : `👑 ${onlineWinnerName} WON!`, againText('slither'), onlineWinnerSlot === 0 ? '#4ade80' : '#f43f5e');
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
                        // The tail gets thinner, and every worm has light rings
                        const n = w.segs.length, tail = Math.min(1, 0.32 + (n - i) / Math.max(5, n * 0.4) * 0.68), ring = i % 8 < 2;
                        ents.push({ kind: 'seg', y: sy, sx, sy, col: ring && !(isPlayer && slithSk) ? C3.shade(w.color, 1.7) : segCol, r: (isPlayer ? 13 : 11.5) * tail, shine: i % 2 === 0 });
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
                        if (e.shine) C3.drawEllipse(ctx, sp.x - rad * 0.25, sp.y - rad * 0.5, rad * 0.3, rad * 0.16, 'rgba(255,255,255,0.38)', null);
                    } else {
                        const sz = e.isPlayer ? 25 : 21;
                        C3.drawRubikCube3D(ctx, cam, e.sx, e.sy, 0, sz, {
                            useSkin: e.isPlayer,
                            topColors: [e.w.color, '#ffffff', e.w.color, '#fde047', e.w.color, '#ffffff', e.w.color, '#fde047', e.w.color],
                            frontColors: [e.w.color, '#fde047', e.w.color, '#ffffff', e.w.color, '#ffffff', e.w.color, '#fde047', e.w.color]
                        });
                        // Two eyes on top of the head: they look where the worm goes
                        const ca = Math.cos(e.w.angle || 0), sa = Math.sin(e.w.angle || 0);
                        for (const side of [-1, 1]) {
                            const ex = e.sx + ca * sz * 0.14 - sa * side * sz * 0.3, ey = e.sy + sa * sz * 0.14 + ca * side * sz * 0.3;
                            const eye = cam.project(ex, ey, sz * 1.08), pup = cam.project(ex + ca * sz * 0.1, ey + sa * sz * 0.1, sz * 1.1), q = sz * 0.23 * eye.s;
                            C3.drawEllipse(ctx, eye.x, eye.y, q * 1.16, q * 1.16, '#0f172a', null);
                            C3.drawEllipse(ctx, eye.x, eye.y, q, q, '#ffffff', null);
                            C3.drawEllipse(ctx, pup.x, pup.y, q * 0.55, q * 0.55, '#0f172a', null);
                            C3.drawEllipse(ctx, pup.x - q * 0.2, pup.y - q * 0.22, q * 0.2, q * 0.2, '#ffffff', null);
                        }
                        headLabels.push({ name: e.w.name, lp: cam.project(e.sx, e.sy, sz * 0.9 + 30) });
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
                onPeerLeft(s) { if (onlineRole !== 'host') return; const b = bots.find((w) => w.humanSlot === s); if (b) { b.humanSlot = 0; b.aiT = 0; } delete guestInputs[s]; }, // a robot takes the place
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
                        draw(iWon ? '👑 YOU WON SLITHER!' : `👑 ${st.wn || 'Host'} WON!`, againText('slither'), iWon ? '#4ade80' : '#f43f5e');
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
        let mpCloudWriteQueue = Promise.resolve(), mpLastJob = null;
        let mpJoinPendingSlot = -1;
        let mpInList = false; // has the host taken me into the list? Only then I can be removed from it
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
            const job = { sig: `${code}|${keys.join()}`, body: JSON.stringify({ fields }), tries: maxAttempts, started: false, done: null };
            // The newest news count: a message that still waits in the line is replaced. Before, the line got longer and longer on slow internet and the friends saw an old race
            if (mpLastJob && !mpLastJob.started && mpLastJob.sig === job.sig) { mpLastJob.body = job.body; mpLastJob.tries = Math.max(mpLastJob.tries, job.tries); return mpLastJob.done; }
            mpLastJob = job;
            const attemptWrite = async () => {
                job.started = true;
                for (let attempt = 0; attempt < job.tries; attempt++) {
                    try {
                        const r = await fetch(url, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: job.body
                        });
                        if (r && r.ok) return true;
                        if (attempt < job.tries - 1) await new Promise(res => setTimeout(res, mpRetryDelayMs(r, attempt)));
                    } catch (_) {
                        if (attempt < job.tries - 1) await new Promise(res => setTimeout(res, mpRetryDelayMs(null, attempt)));
                    }
                }
                return false;
            };
            job.done = mpCloudWriteQueue = mpCloudWriteQueue.then(attemptWrite).catch(() => false);
            return job.done;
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
                gone: mpRacers.filter((r) => r.gone).map((r) => r.id), // friends who quit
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
            if (global.CubeJoin && global.CubeJoin.syncButtons) global.CubeJoin.syncButtons();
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
            if (!target || target.isMe || target.gone) return;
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

        // The page may be closing: this short message goes out at once, beside the waiting line and into its own field
        function mpSayBye() {
            if (typeof fetch !== 'function' || !mpRoomCode || !mpMatchId) return; const f = `bye${mpRole === 'host' ? 0 : mpMySlot}Json`;
            try { Promise.resolve(fetch(`${mpFsUrl(mpRoomCode)}?updateMask.fieldPaths=${f}`, { method: 'PATCH', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { [f]: { stringValue: JSON.stringify({ m: mpMatchId, id: mpClientId, name: mpMyName }) } } }) })).catch(() => {}); } catch (_) {}
        }

        // A friend quits: out of the list in the waiting room, out of the race on the track. Nobody left to run with: the race is over
        function mpFriendLeft(id, name) {
            const m = mpRoster.find((q) => q.id === id); if (!m || id === mpClientId || !mpRoomCode) return;
            const who = cleanName(m.name || name, 'Your friend'), tell = (text) => { if (typeof global.showToast === 'function') global.showToast(text, '🚪'); };
            if (mpRoomStatus === 'waiting') { if (mpRole === 'host') { mpRoster = mpRoster.filter((q) => q.id !== id); mpRenderRosterLists(); mpSyncHostNow(); tell(`${who} left the room.`); } return; }
            const r = mpRacers.find((q) => q.id === id); if (!r || r.gone) return;
            r.gone = true; r.moving = false; r.vx = 0; if (!r.finished) r.alive = false;
            const left = mpRacers.filter((q) => !q.gone).length; safeSfx('pause');
            if (left < 2 && !mpRaceDone && mpRole === 'host') { mpLeaveRoom(true); mpSetError(''); mpShowOverlay(true); mpShowView('rl-view-home'); tell(`${who} quit. The race is over.`); return; }
            tell(left < 2 ? `${who} quit.` : `${who} quit. The race goes on with ${left} players.`);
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
                const inRace = mpMode; mpLeaveRoom(false);
                mpShowOverlay(true);
                mpShowView('rl-view-join-setup');
                mpSetMsg('rl-join-setup-msg', `${snap.name || 'The host'} ${inRace ? 'quit. The race is over.' : 'closed the room.'}`, '#f87171');
                if (inRace && typeof global.showToast === 'function') global.showToast(`${snap.name || 'The host'} quit. The race is over.`, '🚪');
                return;
            }
            if (Array.isArray(snap.gone)) for (const id of snap.gone) mpFriendLeft(id, '');
            if (typeof snap.targetPlayers === 'number') mpTargetPlayers = snap.targetPlayers;
            if (Array.isArray(snap.roster)) {
                mpRoster = snap.roster.map(m => ({ id: m.id, name: m.name, slot: m.slot }));
                const me = mpRoster.find(m => m.id === mpClientId);
                if (me) {
                    mpMySlot = me.slot;
                    mpJoinPendingSlot = me.slot; mpInList = true;
                } else if (mpInList && snap.status === 'waiting') {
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
            } else if (msg.type === 'racer_left') {
                mpFriendLeft(msg.from, msg.name);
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
                            const readCode = mpRoomCode, doc = await mpCloudRead(readCode);
                            if (doc && mpRoomCode === readCode) {
                                if (mpMode) for (let s = 0; s < 4; s++) { // a friend has closed the page
                                    const b = mpParseJson(mpGetFieldStr(doc, `bye${s}Json`)); if (!b || !b.m || b.m !== mpMatchId || b.id === mpClientId) continue;
                                    if (s === 0 && mpRole === 'join') { mpApplyHostSnap({ code: readCode, status: 'closed', name: b.name, ts: Date.now() }); break; }
                                    if (s && mpRole === 'host') mpFriendLeft(b.id, b.name);
                                }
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
                                    if (gSnap.left) { if (mpRole === 'host') mpFriendLeft(gSnap.id, gSnap.name); continue; }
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
            if (notifyClose && mpMode) mpSayBye();
            if (notifyClose && wasHost && oldCode) {
                const closedSnap = { code: oldCode, status: 'closed', name: mpMyName, ts: Date.now() };
                mpSendBc({ type: 'host_sync', snap: closedSnap });
                mpCloudWriteFields(oldCode, { hostJson: JSON.stringify(closedSnap) });
            } else if (notifyClose && mpRole === 'join' && oldCode && mpMySlot > 0 && RL_SLOT_FIELDS[mpMySlot]) { // the others hear that I quit
                mpSendBc({ type: 'racer_left', name: mpMyName });
                mpCloudWriteFields(oldCode, { [RL_SLOT_FIELDS[mpMySlot]]: JSON.stringify({ left: true, id: mpClientId, name: mpMyName, ts: Date.now() }) });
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
            mpJoinPendingSlot = -1; mpInList = false;
            active = false;
            paused = false;
            holding = false;
            if (raf) { cancelAnimationFrame(raf); raf = null; }
            if (global.CubeJoin && global.CubeJoin.syncButtons) global.CubeJoin.syncButtons();
        }

        // Public RedlightMulti lobby API wired to HTML buttons (100% matching Battle... flow!)
        const RedlightMulti = {
            openHome() {
                safeAudio();
                if (mpMode && global.CubeJoin && global.CubeJoin.quitTap && global.CubeJoin.quitTap('redlight')) return; // in a race this is the QUIT button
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
                    mpRoster = mpRoster.filter((m) => !(mpRacers.find((r) => r.id === m.id) || {}).gone).sort((a, b) => a.slot - b.slot);
                    if (mpRoster.length < 2) { RedlightMulti.leaveRoom(); if (typeof global.showToast === 'function') global.showToast('Your friends quit. Make a new room!', '🚪'); return; }
                    mpHostStartMatch();
                }
            }
        };
        global.RedlightMulti = RedlightMulti;
        if (global.CubeJoin && global.CubeJoin.ownRoom) global.CubeJoin.ownRoom('redlight', { button: 'btn-redlight-multi', words: '🏠 Host / Join', live: () => Boolean(mpMode && mpRole && mpRoomCode), quit: () => RedlightMulti.leaveRoom() });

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
                const realTree = Boolean(global.CubeProps?.ready());
                if (!realTree) {
                    C3.drawRect(ctx, treeFoot.x - 18 * treeSc, treeFoot.y - 160 * treeSc, 36 * treeSc, 160 * treeSc, '#78350f', null);
                    C3.drawEllipse(ctx, treeFoot.x, treeFoot.y - 190 * treeSc, 86 * treeSc, 86 * treeSc, '#15803d', null, 0, 24);
                    C3.drawEllipse(ctx, treeFoot.x - 24 * treeSc, treeFoot.y - 205 * treeSc, 52 * treeSc, 52 * treeSc, '#22c55e', null, 0, 20);
                }
                const dSc = Math.max(0.45, Math.min(2.8, dollFoot.s * 1.45));
                const dollEyesY = dollFoot.y - 115 * dSc;
                C3.drawEllipse(ctx, dollFoot.x, dollFoot.y, 44 * dSc, 12 * dSc, 'rgba(120, 53, 15, 0.32)', null, 0, 18);

                if (GPU) GPU.endScene(ctx);
                if (realTree) { const size = 330 * treeSc; global.CubeProps.draw(ctx, 'tree', treeFoot.x, treeFoot.y - size * 0.43, size, { shadow: 0.4 }); }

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
            if (playAgain('soccer')) return;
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
                            draw('🏆 PLAYER 2 WINS!', `Final Score ${myGoals} - ${aiGoals} • ${againText('soccer')}`, '#fb7185');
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
                            draw('🏆 PLAYER 1 WINS!', `Final Score ${myGoals} - ${aiGoals} • ${againText('soccer')}`, '#38bdf8');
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
                        draw(st.win === 2 ? '🏆 YOU WIN! (P2)' : '🏆 PLAYER 1 WINS!', `Final Score ${myGoals} - ${aiGoals} • ${againText('soccer')}`, st.win === 2 ? '#fb7185' : '#38bdf8');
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
