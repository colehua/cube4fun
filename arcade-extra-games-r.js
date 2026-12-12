// =============================================================================
// 🛠️ MAKE YOUR GAME (GAME #191) — COMMAND GAME MAKER!
// It starts with NOTHING (blank world). You give COMMANDS to build your game:
//   add hero cat · hero color red · give hero a crown · add coin · add coins 5
//   add star · add enemy · theme space · speed fast · timer 90 · play · save
// Press ▶ PLAY (or type: play) to play the world YOU built.
// SAFETY: commands are whitelist-parsed only — no code editing/eval exists.
// The maker can ONLY change your saved game design on this device; it can
// NEVER change the website or any other game.
// =============================================================================
(function (global) {
    'use strict';

    function initMyGameMaker() {
        const Extra = global.ExtraArcadeGames;
        const H_API = Extra && Extra.helpers;
        const canvas = document.getElementById('canvas-mygame');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx || !H_API) return;
        canvas.style.touchAction = 'none';

        const {
            safeAudio, safeSfx, safeCoins, safeConfetti,
            readBestScore, saveBestScore, setElText, isPanelActive,
            isTypingTarget, getCanvasPoint, drawOverlay, registerGame
        } = H_API;

        const W = canvas.width;
        const H = canvas.height;
        const BEST_KEY = 'cube_mygame_best';
        const CONFIG_KEY = 'cube_maker_config_v1';
        const GROUND_Y = H - 56;
        const PLAY_BTN = { x: 250, y: H - 122, w: 280, h: 52 };

        const THEMES = ['blank', 'sky', 'space', 'candy', 'lava', 'forest'];
        const SHAPES = ['cube', 'circle', 'cat', 'robot', 'star', 'rocket'];
        const ACCESSORIES = ['none', 'crown', 'hat', 'antenna', 'bow'];
        const FACES = ['happy', 'wink', 'sleepy', 'silly'];
        const COLOR_NAMES = {
            red: '#ef4444', blue: '#3b82f6', green: '#22c55e', purple: '#a855f7',
            pink: '#ec4899', yellow: '#eab308', orange: '#f97316', black: '#111827', white: '#ffffff'
        };
        const THEME_STYLE = {
            blank:  { top: '#0f172a', bot: '#1e293b', ground: '#334155', hazard: '💣', blank: true },
            sky:    { top: '#0284c7', bot: '#bae6fd', ground: '#22c55e', hazard: '💣' },
            space:  { top: '#0f172a', bot: '#312e81', ground: '#475569', hazard: '☄️' },
            candy:  { top: '#f472b6', bot: '#fdf2f8', ground: '#f9a8d4', hazard: '👾' },
            lava:   { top: '#7c2d12', bot: '#431407', ground: '#b91c1c', hazard: '🌋' },
            forest: { top: '#14532d', bot: '#dcfce7', ground: '#166534', hazard: '🕷️' }
        };
        const DEFAULT_CFG = {
            gameName: 'My Game', theme: 'blank', speed: 230, timer: 60,
            charName: 'Hero', charShape: 'cube', charColor: '#38bdf8', charAccessory: 'crown', charFace: 'happy'
        };

        let cfg = Object.assign({}, DEFAULT_CFG);
        let active = false, paused = false, raf = null, lastTs = 0;
        let phase = 'design'; // design (builder stage) | play | gameover
        let best = readBestScore(BEST_KEY);
        // The built world — EMPTY at first (start with nothing!)
        let heroPlaced = false;
        let heroPos = { x: W / 2, y: H - 130 };
        let worldCoins = [];   // {x,y,kind:'coin'|'star',phase}
        let worldHazards = []; // {x,y,vx,vy,phase}
        let commandLog = [];
        // Play-session copies
        let score = 0, hearts = 3, timeLeft = cfg.timer, animT = 0;
        let collected = 0, totalToCollect = 0, won = false, coinsAwarded = false;
        let player = { x: W / 2, y: H - 110, r: 22, invuln: 0, dashCd: 0, dashT: 0, moving: false };
        let playCoins = [], playHazards = [], sparks = [], popups = [];
        let dragPt = null;
        const keys = Object.create(null);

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
        function el(id) { try { return document.getElementById(id); } catch (_) { return null; } }
        function elVal(id) { const e = el(id); return e ? String(e.value || '').trim() : ''; }

        // Whitelist sanitizer — the safety wall. Unknown keys/values never survive.
        function sanitizeCfg(input, base) {
            const out = Object.assign({}, base || DEFAULT_CFG);
            if (!input || typeof input !== 'object') return out;
            if (typeof input.gameName === 'string' && input.gameName.trim()) out.gameName = input.gameName.trim().slice(0, 24);
            if (THEMES.includes(input.theme)) out.theme = input.theme;
            if (SHAPES.includes(input.charShape)) out.charShape = input.charShape;
            if (ACCESSORIES.includes(input.charAccessory)) out.charAccessory = input.charAccessory;
            if (FACES.includes(input.charFace)) out.charFace = input.charFace;
            const sp = parseInt(input.speed, 10);
            if ([150, 230, 320].includes(sp)) out.speed = sp;
            const tm = parseInt(input.timer, 10);
            if (Number.isFinite(tm)) out.timer = clamp(tm, 10, 180);
            if (typeof input.charName === 'string' && input.charName.trim()) out.charName = input.charName.trim().slice(0, 16);
            if (typeof input.charColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(input.charColor.trim())) out.charColor = input.charColor.trim();
            return out;
        }
        function sanitizeWorld(w) {
            const pos = (p, dx, dy) => ({
                x: clamp(Number(p && p.x) || dx, 24, W - 24),
                y: clamp(Number(p && p.y) || dy, 70, H - 24)
            });
            const coins = (w && Array.isArray(w.coins) ? w.coins : []).slice(0, 60).map((c, i) => {
                const p = pos(c, 100 + (i * 67) % (W - 200), 150 + (i * 53) % 200);
                return { x: p.x, y: p.y, kind: c && c.kind === 'star' ? 'star' : 'coin', phase: Number(c && c.phase) || 0 };
            });
            const hazards = (w && Array.isArray(w.hazards) ? w.hazards : []).slice(0, 20).map((hz, i) => {
                const p = pos(hz, 120 + (i * 89) % (W - 240), 140 + (i * 61) % 180);
                return {
                    x: p.x, y: p.y,
                    vx: Number.isFinite(Number(hz && hz.vx)) ? Number(hz.vx) : 80,
                    vy: Number.isFinite(Number(hz && hz.vy)) ? Number(hz.vy) : 60,
                    phase: Number(hz && hz.phase) || 0
                };
            });
            return {
                heroPlaced: !!(w && w.heroPlaced),
                heroPos: pos(w && w.heroPos, W / 2, H - 130),
                coins, hazards
            };
        }
        function saveConfig(silent) {
            const data = { cfg, world: { heroPlaced, heroPos, coins: worldCoins, hazards: worldHazards } };
            try { localStorage.setItem(CONFIG_KEY, JSON.stringify(data)); } catch (_) {}
            if (!silent) logCmdOnly(`💾 Saved “${cfg.gameName}” on this device!`);
            return data;
        }
        function loadConfig() {
            try {
                const raw = localStorage.getItem(CONFIG_KEY);
                if (raw) {
                    const data = JSON.parse(raw);
                    // Support both new {cfg,world} and legacy flat cfg saves
                    cfg = sanitizeCfg(data && data.cfg ? data.cfg : data, DEFAULT_CFG);
                    const w = sanitizeWorld(data && data.world ? data.world : null);
                    heroPlaced = w.heroPlaced; heroPos = w.heroPos; worldCoins = w.coins; worldHazards = w.hazards;
                }
            } catch (_) {}
            return cfg;
        }
        function resetWorld() {
            cfg = Object.assign({}, DEFAULT_CFG);
            heroPlaced = false;
            heroPos = { x: W / 2, y: H - 130 };
            worldCoins = []; worldHazards = [];
            try { localStorage.removeItem(CONFIG_KEY); } catch (_) {}
        }

        // ---------------- Command log ----------------
        function renderLog() {
            const logEl = el('mygame-command-log');
            if (logEl) {
                try {
                    logEl.textContent = commandLog.map(l => l.text).join('\n');
                    logEl.scrollTop = logEl.scrollHeight || 0;
                } catch (_) {}
            }
        }
        function logCmdOnly(text) {
            commandLog.push({ text, ok: true });
            if (commandLog.length > 40) commandLog.shift();
            renderLog();
        }
        function updateHud(msg) {
            setElText('mygame-score', Math.floor(score));
            setElText('mygame-level', `${cfg.theme === 'blank' ? '🌌 Blank world' : 'Level: ' + cfg.theme} • ⏱${cfg.timer}s`);
            setElText('mygame-hp', `❤️×${hearts}`);
            setElText('mygame-best', best);
            if (msg !== undefined) setElText('mygame-status', msg);
        }

        // ---------------- Spawning world pieces ----------------
        function spawnCoin(kind) {
            for (let tries = 0; tries < 20; tries++) {
                const x = 50 + Math.random() * (W - 100);
                const y = 95 + Math.random() * (GROUND_Y - 130);
                const clearOfCoins = worldCoins.every(c => Math.hypot(x - c.x, y - c.y) > 36);
                if (clearOfCoins && (!heroPlaced || Math.hypot(x - heroPos.x, y - heroPos.y) > 80)) {
                    worldCoins.push({ x, y, kind, phase: Math.random() * 7 });
                    return;
                }
            }
            worldCoins.push({ x: 100 + Math.random() * (W - 200), y: 150, kind, phase: 0 });
        }
        function spawnHazard() {
            const ang = Math.random() * Math.PI * 2;
            worldHazards.push({
                x: 100 + Math.random() * (W - 200),
                y: 110 + Math.random() * 180,
                vx: Math.cos(ang) * (70 + Math.random() * 60),
                vy: Math.sin(ang) * (55 + Math.random() * 50),
                phase: Math.random() * 7
            });
        }
        function spawnSparks(x, y, col, count) {
            for (let i = 0; i < (count || 10); i++) {
                const a = Math.random() * Math.PI * 2;
                const sp = 50 + Math.random() * 140;
                sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, col, life: 0.45 });
            }
        }

        // ---------------- THE COMMAND PARSER (whitelist only) ----------------
        function runCommand(raw) {
            const text = String(raw == null ? '' : raw).trim();
            if (!text) return false;
            // Multiple commands at once: "add hero cat; add coins 5; play"
            const multiParts = text.split(';').map(s2 => s2.trim()).filter(Boolean);
            if (multiParts.length > 1) {
                let allOk = true;
                for (const part of multiParts) { if (!runCommand(part)) allOk = false; }
                return allOk;
            }
            const lower = text.toLowerCase();
            const tokens = lower.split(/\s+/).filter(Boolean);
            const say = (msg, ok) => {
                commandLog.push({ text: `▸ ${text} → ${msg}`, ok: !!ok });
                if (commandLog.length > 40) commandLog.shift();
                renderLog();
                updateHud(msg);
                if (phase === 'design') draw();
                return !!ok;
            };
            const countN = () => {
                const xTok = tokens.map(t => t.match(/^x(\d+)$/)).find(Boolean);
                if (xTok) return clamp(parseInt(xTok[1], 10) || 1, 1, 10);
                const numTok = tokens.find(t => /^\d+$/.test(t));
                return numTok ? clamp(parseInt(numTok, 10) || 1, 1, 10) : 1;
            };
            // help
            if (lower === 'help' || lower === 'commands' || lower === '?' || lower.startsWith('help')) {
                return say('Commands: add hero cat • hero color red • give hero a crown • hero name Rex • add coin • add coins 5 • add star • add enemy • theme space • speed fast • timer 90 • move hero left • remove coin • clear coins • save • play • reset', true);
            }
            // reset to NOTHING
            if (lower === 'reset' || lower === 'clear all' || lower === 'start over' || lower === 'new game' || lower === 'blank') {
                resetWorld();
                return say('🌌 Blank again — nothing here. Try: add hero cat', true);
            }
            // play
            if (lower === 'play' || lower === 'start' || lower === 'start game' || lower === 'run' || lower === 'go' || lower === 'begin' || tokens.includes('play') || lower.includes('play game') || lower.includes('play my') || lower.includes('start the game') || lower.includes('start playing')) {
                if (!heroPlaced) return say('🧍 Add a hero first! Try: add hero cat', false);
                startPlay();
                return say(`▶ Playing “${cfg.gameName}”! Collect everything, dodge hazards!`, true);
            }
            // save
            if (lower === 'save' || lower === 'save game' || lower === 'save my game') {
                saveConfig(true);
                return say('💾 Saved your game on this device!', true);
            }
            // theme
            const themeTok = tokens.find(t => THEMES.includes(t));
            if (tokens.includes('theme') || lower.startsWith('make it ') || lower.startsWith('set theme')) {
                if (themeTok) { cfg.theme = themeTok; return say(`🌈 Theme set to ${themeTok}!`, true); }
                return say('🎨 Themes: blank, sky, space, candy, lava, forest — try: theme space', false);
            }
            // speed
            if (tokens.includes('speed') || tokens.includes('fast') || tokens.includes('faster') || tokens.includes('slow') || tokens.includes('slower') || tokens.includes('turbo')) {
                if (tokens.includes('fast') || tokens.includes('faster') || tokens.includes('turbo')) cfg.speed = 320;
                else if (tokens.includes('slow') || tokens.includes('slower')) cfg.speed = 150;
                else if (tokens.includes('normal')) cfg.speed = 230;
                else return say('🎚️ Try: speed fast / speed slow / speed normal', false);
                return say(`🎚️ Speed set to ${cfg.speed}!`, true);
            }
            // timer (also: "set timer to 2 minutes" / "make it 1 minute")
            if (tokens.includes('timer') || ((tokens.includes('minute') || tokens.includes('minutes') || tokens.includes('min')) && (tokens.includes('set') || tokens.includes('make')))) {
                const nRaw = parseInt((tokens.find(t => /^\d+$/.test(t)) || ''), 10);
                const isMin = tokens.includes('minute') || tokens.includes('minutes') || tokens.includes('min');
                const n = (Number.isFinite(nRaw) && isMin) ? nRaw * 60 : nRaw;
                if (Number.isFinite(n) && n >= 10 && n <= 180) { cfg.timer = n; return say(`⏱️ Timer set to ${n}s!`, true); }
                return say('⏱️ Try: timer 90 — or: set timer to 2 minutes (10–180 seconds)', false);
            }
            // hero color (check before generic hero-add: "hero color red" must not just add hero)
            const hexTok = (text.match(/#[0-9a-fA-F]{6}/) || [])[0];
            const colorTok = tokens.find(t => COLOR_NAMES[t]);
            if (tokens.includes('color') || tokens.includes('colour') || hexTok || (colorTok && (tokens.includes('hero') || tokens.includes('make') || tokens.includes('turn') || tokens.includes('change') || tokens.includes('set') || tokens.includes('paint')))) {
                const col = hexTok || (colorTok ? COLOR_NAMES[colorTok] : null);
                if (col) {
                    cfg.charColor = col;
                    if (!heroPlaced) { heroPlaced = true; }
                    return say(`🎨 Hero color set to ${col}!`, true);
                }
                return say('🎨 Colors: red blue green purple pink yellow orange black white — try: hero color red', false);
            }
            // accessory
            const accTok = ACCESSORIES.find(a => a !== 'none' && tokens.includes(a));
            if (accTok || lower.includes('accessory') || (tokens.includes('none') && tokens.includes('hat'))) {
                if (accTok || tokens.includes('none')) {
                    cfg.charAccessory = accTok || 'none';
                    if (!heroPlaced) heroPlaced = true;
                    return say(`👑 Accessory set to ${cfg.charAccessory}!`, true);
                }
                return say('👑 Accessories: crown, hat, antenna, bow, none — try: give hero a crown', false);
            }
            // face
            const faceTok = FACES.find(f => tokens.includes(f));
            if (tokens.includes('face') || faceTok) {
                if (faceTok) {
                    cfg.charFace = faceTok;
                    if (!heroPlaced) heroPlaced = true;
                    return say(`😀 Face set to ${faceTok}!`, true);
                }
                return say('😀 Faces: happy, wink, sleepy, silly — try: hero face wink', false);
            }
            // rename hero
            if (lower.startsWith('rename') || tokens.includes('name')) {
                const words = text.split(/\s+/);
                const ni = words.findIndex(w => w.toLowerCase() === 'name');
                const rest = ni >= 0 ? words.slice(ni + 1) : words.slice(words.indexOf('hero') + 1).filter(w => !['rename', 'hero'].includes(w.toLowerCase()));
                const nm = rest.join(' ').trim().slice(0, 16);
                if (nm) {
                    cfg.charName = nm;
                    if (!heroPlaced) heroPlaced = true;
                    return say(`✨ Hero renamed to ${nm}!`, true);
                }
                return say('✨ Try: hero name Rex', false);
            }
            // move hero (design placement)
            if (tokens.includes('move') || (tokens.includes('hero') && ['left', 'right', 'up', 'down'].some(d => tokens.includes(d)) && !tokens.includes('add'))) {
                if (!heroPlaced) return say('🧍 Add a hero first! Try: add hero cat', false);
                const step = 48;
                if (tokens.includes('left')) heroPos.x = clamp(heroPos.x - step, 30, W - 30);
                if (tokens.includes('right')) heroPos.x = clamp(heroPos.x + step, 30, W - 30);
                if (tokens.includes('up')) heroPos.y = clamp(heroPos.y - step, 80, H - 30);
                if (tokens.includes('down')) heroPos.y = clamp(heroPos.y + step, 80, H - 30);
                return say(`🧍 Hero moved ${tokens.includes('left') ? 'left' : tokens.includes('right') ? 'right' : tokens.includes('up') ? 'up' : 'down'}!`, true);
            }
            // add hero / character / player — forgiving phrasing:
            // "add hero cat", "add a cat", "make a robot", "turn hero into a robot", "make hero purple" (color handled above)
            {
                const heroish = tokens.includes('hero') || tokens.includes('character') || tokens.includes('player');
                const shapeTok0 = tokens.find(t => SHAPES.includes(t));
                const pieceTok = tokens.includes('coin') || tokens.includes('coins') || tokens.includes('enemy') || tokens.includes('enemies') || tokens.includes('hazard') || tokens.includes('hazards');
                const actionTok = ['add', 'make', 'create', 'spawn', 'put', 'give', 'turn', 'change', 'set'].some(a => tokens.includes(a));
                const wantsHero = (heroish && (actionTok || shapeTok0) && !(pieceTok && !shapeTok0)) ||
                    (shapeTok0 && shapeTok0 !== 'star' && actionTok && !pieceTok);
                if (wantsHero) {
                    const wasPlaced = heroPlaced;
                    heroPlaced = true;
                    if (!wasPlaced) heroPos = { x: W / 2, y: H - 130 };
                    if (shapeTok0) cfg.charShape = shapeTok0;
                    return say(`🧍 Hero added: ${cfg.charName} the ${cfg.charShape}!`, true);
                }
            }
            // remove / clear pieces
            if (tokens.includes('remove') || tokens.includes('clear') || tokens.includes('delete')) {
                const all = tokens.includes('all') || tokens.includes('coins') || tokens.includes('enemies') || tokens.includes('hazards') || tokens.includes('stars');
                if (tokens.includes('coin') || tokens.includes('coins')) {
                    if (all) worldCoins = worldCoins.filter(c => c.kind !== 'coin');
                    else worldCoins.pop();
                    return say('🪙 Coins removed!', true);
                }
                if (tokens.includes('star') || tokens.includes('stars')) {
                    if (all) worldCoins = worldCoins.filter(c => c.kind !== 'star');
                    else { const i = worldCoins.map(c => c.kind).lastIndexOf('star'); if (i >= 0) worldCoins.splice(i, 1); }
                    return say('⭐ Stars removed!', true);
                }
                if (tokens.includes('enemy') || tokens.includes('enemies') || tokens.includes('hazard') || tokens.includes('hazards')) {
                    if (all) worldHazards = [];
                    else worldHazards.pop();
                    return say('💣 Enemies removed!', true);
                }
                return say('🗑️ Try: remove coin • clear coins • clear enemies', false);
            }
            // add coin / star / enemy
            if (tokens.includes('add') || tokens.includes('spawn') || tokens.includes('make') || tokens.includes('put') || tokens.includes('give')) {
                if (tokens.includes('enemy') || tokens.includes('enemies') || tokens.includes('hazard') || tokens.includes('hazards')) {
                    const n = countN();
                    for (let i = 0; i < n; i++) spawnHazard();
                    return say(`💣 Added ${n} enem${n > 1 ? 'ies' : 'y'}!`, true);
                }
                if (tokens.includes('star') || tokens.includes('stars')) {
                    const n = countN();
                    for (let i = 0; i < n; i++) spawnCoin('star');
                    return say(`⭐ Added ${n} star${n > 1 ? 's' : ''}!`, true);
                }
                if (tokens.includes('coin') || tokens.includes('coins')) {
                    const n = countN();
                    for (let i = 0; i < n; i++) spawnCoin('coin');
                    return say(`🪙 Added ${n} coin${n > 1 ? 's' : ''}!`, true);
                }
            }
            // bare shape word creates that hero (e.g. typing just "cat")
            if (tokens.length === 1 && SHAPES.includes(tokens[0])) {
                heroPlaced = true;
                heroPos = { x: W / 2, y: H - 130 };
                cfg.charShape = tokens[0];
                return say(`🧍 Hero added: a ${tokens[0]}!`, true);
            }
            return say(`🤔 I didn't understand “${text}”. Try: add hero cat`, false);
        }

        // ---------------- Character designer (procedural) ----------------
        function drawCharacter(cx, cy, size, c, bounce) {
            const s = size;
            const bob = bounce ? Math.sin(animT * 5) * s * 0.06 : 0;
            const y = cy + bob;
            ctx.save();
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.52, s * 0.42, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();
            const col = c.charColor;
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = Math.max(2, s * 0.06);
            const eyeY = y - s * 0.06;
            function face() {
                ctx.fillStyle = '#0f172a';
                ctx.strokeStyle = '#0f172a';
                if (c.charFace === 'sleepy') {
                    ctx.lineWidth = Math.max(2, s * 0.05);
                    ctx.beginPath(); ctx.moveTo(cx - s * 0.26, eyeY); ctx.lineTo(cx - s * 0.1, eyeY); ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(cx + s * 0.1, eyeY); ctx.lineTo(cx + s * 0.26, eyeY); ctx.stroke();
                    ctx.beginPath(); ctx.arc(cx, y + s * 0.22, s * 0.07, 0, Math.PI * 2); ctx.fill();
                } else if (c.charFace === 'wink') {
                    ctx.beginPath(); ctx.arc(cx - s * 0.18, eyeY, s * 0.055, 0, Math.PI * 2); ctx.fill();
                    ctx.lineWidth = Math.max(2, s * 0.05);
                    ctx.beginPath(); ctx.moveTo(cx + s * 0.08, eyeY); ctx.lineTo(cx + s * 0.28, eyeY); ctx.stroke();
                    ctx.beginPath(); ctx.arc(cx, y + s * 0.1, s * 0.18, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
                } else if (c.charFace === 'silly') {
                    ctx.beginPath(); ctx.arc(cx - s * 0.18, eyeY, s * 0.06, 0, Math.PI * 2); ctx.fill();
                    ctx.beginPath(); ctx.arc(cx + s * 0.18, eyeY, s * 0.06, 0, Math.PI * 2); ctx.fill();
                    ctx.beginPath(); ctx.arc(cx, y + s * 0.16, s * 0.13, 0, Math.PI * 2);
                    ctx.fillStyle = '#ef4444'; ctx.fill(); ctx.stroke();
                } else {
                    ctx.beginPath(); ctx.arc(cx - s * 0.18, eyeY, s * 0.055, 0, Math.PI * 2); ctx.fill();
                    ctx.beginPath(); ctx.arc(cx + s * 0.18, eyeY, s * 0.055, 0, Math.PI * 2); ctx.fill();
                    ctx.lineWidth = Math.max(2, s * 0.05);
                    ctx.beginPath(); ctx.arc(cx, y + s * 0.08, s * 0.2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
                }
            }
            if (c.charShape === 'circle') {
                ctx.fillStyle = col;
                ctx.beginPath(); ctx.arc(cx, y, s * 0.46, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                face();
            } else if (c.charShape === 'cat') {
                ctx.fillStyle = col;
                ctx.beginPath();
                ctx.moveTo(cx - s * 0.42, y - s * 0.3); ctx.lineTo(cx - s * 0.3, y - s * 0.62); ctx.lineTo(cx - s * 0.08, y - s * 0.38); ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(cx + s * 0.42, y - s * 0.3); ctx.lineTo(cx + s * 0.3, y - s * 0.62); ctx.lineTo(cx + s * 0.08, y - s * 0.38); ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.arc(cx, y, s * 0.46, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                face();
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = Math.max(1.5, s * 0.04);
                for (const dir of [-1, 1]) {
                    ctx.beginPath(); ctx.moveTo(cx + dir * s * 0.3, y + s * 0.12); ctx.lineTo(cx + dir * s * 0.55, y + s * 0.08); ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(cx + dir * s * 0.3, y + s * 0.2); ctx.lineTo(cx + dir * s * 0.54, y + s * 0.24); ctx.stroke();
                }
            } else if (c.charShape === 'robot') {
                ctx.fillStyle = col;
                rRect(ctx, cx - s * 0.4, y - s * 0.32, s * 0.8, s * 0.68, s * 0.1); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#22d3ee';
                ctx.beginPath(); ctx.arc(cx - s * 0.18, eyeY, s * 0.07, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.arc(cx + s * 0.18, eyeY, s * 0.07, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = Math.max(2, s * 0.05);
                ctx.beginPath(); ctx.moveTo(cx - s * 0.2, y + s * 0.18); ctx.lineTo(cx + s * 0.2, y + s * 0.18); ctx.stroke();
                ctx.fillStyle = col;
                rRect(ctx, cx - s * 0.52, y - s * 0.05, s * 0.14, s * 0.34, 4); ctx.fill(); ctx.stroke();
                rRect(ctx, cx + s * 0.38, y - s * 0.05, s * 0.14, s * 0.34, 4); ctx.fill(); ctx.stroke();
            } else if (c.charShape === 'star') {
                ctx.fillStyle = col;
                ctx.beginPath();
                for (let i = 0; i < 10; i++) {
                    const a = -Math.PI / 2 + i * Math.PI / 5;
                    const rr = i % 2 === 0 ? s * 0.52 : s * 0.24;
                    const px = cx + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
                    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
                }
                ctx.closePath(); ctx.fill(); ctx.stroke();
                face();
            } else if (c.charShape === 'rocket') {
                const fl = s * (0.22 + Math.abs(Math.sin(animT * 9)) * 0.12);
                ctx.fillStyle = '#f97316';
                ctx.beginPath();
                ctx.moveTo(cx - s * 0.18, y + s * 0.34); ctx.lineTo(cx, y + s * 0.34 + fl); ctx.lineTo(cx + s * 0.18, y + s * 0.34); ctx.closePath(); ctx.fill();
                ctx.fillStyle = '#ef4444';
                ctx.beginPath(); ctx.moveTo(cx - s * 0.28, y + s * 0.12); ctx.lineTo(cx - s * 0.48, y + s * 0.4); ctx.lineTo(cx - s * 0.24, y + s * 0.36); ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(cx + s * 0.28, y + s * 0.12); ctx.lineTo(cx + s * 0.48, y + s * 0.4); ctx.lineTo(cx + s * 0.24, y + s * 0.36); ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.fillStyle = col;
                ctx.beginPath();
                ctx.moveTo(cx, y - s * 0.58);
                ctx.quadraticCurveTo(cx + s * 0.34, y - s * 0.2, cx + s * 0.3, y + s * 0.36);
                ctx.lineTo(cx - s * 0.3, y + s * 0.36);
                ctx.quadraticCurveTo(cx - s * 0.34, y - s * 0.2, cx, y - s * 0.58);
                ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#bae6fd';
                ctx.beginPath(); ctx.arc(cx, y - s * 0.08, s * 0.16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            } else {
                ctx.fillStyle = col;
                rRect(ctx, cx - s * 0.42, y - s * 0.42, s * 0.84, s * 0.84, s * 0.12); ctx.fill(); ctx.stroke();
                ctx.fillStyle = 'rgba(255,255,255,0.25)';
                rRect(ctx, cx - s * 0.42, y - s * 0.42, s * 0.84, s * 0.24, s * 0.12); ctx.fill();
                face();
            }
            const topY = y - s * 0.52;
            if (c.charAccessory === 'crown') {
                ctx.fillStyle = '#facc15';
                ctx.beginPath();
                const bw = s * 0.62, x0 = cx - bw / 2;
                ctx.moveTo(x0, topY + s * 0.12);
                ctx.lineTo(x0, topY - s * 0.1); ctx.lineTo(x0 + bw * 0.25, topY + s * 0.02);
                ctx.lineTo(cx, topY - s * 0.2);
                ctx.lineTo(x0 + bw * 0.75, topY + s * 0.02);
                ctx.lineTo(x0 + bw, topY - s * 0.12);
                ctx.lineTo(x0 + bw, topY + s * 0.12);
                ctx.closePath(); ctx.fill();
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = Math.max(1.5, s * 0.04); ctx.stroke();
                ctx.fillStyle = '#ef4444';
                ctx.beginPath(); ctx.arc(cx, topY + s * 0.05, s * 0.05, 0, Math.PI * 2); ctx.fill();
            } else if (c.charAccessory === 'hat') {
                ctx.fillStyle = '#a855f7';
                ctx.beginPath(); ctx.ellipse(cx, topY + s * 0.1, s * 0.42, s * 0.13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.arc(cx, topY + s * 0.06, s * 0.26, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
            } else if (c.charAccessory === 'antenna') {
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = Math.max(2, s * 0.05);
                ctx.beginPath(); ctx.moveTo(cx, topY + s * 0.1); ctx.lineTo(cx, topY - s * 0.24); ctx.stroke();
                ctx.fillStyle = '#f87171';
                ctx.beginPath(); ctx.arc(cx, topY - s * 0.32, s * 0.1 + Math.sin(animT * 6) * s * 0.015, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            } else if (c.charAccessory === 'bow') {
                ctx.fillStyle = '#ec4899';
                ctx.beginPath();
                ctx.moveTo(cx, topY + s * 0.08); ctx.lineTo(cx - s * 0.34, topY - s * 0.08); ctx.lineTo(cx - s * 0.34, topY + s * 0.22); ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(cx, topY + s * 0.08); ctx.lineTo(cx + s * 0.34, topY - s * 0.08); ctx.lineTo(cx + s * 0.34, topY + s * 0.22); ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.arc(cx, topY + s * 0.08, s * 0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
            ctx.restore();
        }

        // ---------------- Play the built world ----------------
        function themeOf() { return THEME_STYLE[cfg.theme] || THEME_STYLE.blank; }
        function ensureLoop() {
            if (!raf) { lastTs = performance.now(); raf = requestAnimationFrame(loop); }
        }
        function startPlay() {
            if (!heroPlaced) {
                updateHud('🧍 Nothing to play yet — add a hero first! Try: add hero cat');
                logCmdOnly('🧍 Add a hero first! Try: add hero cat');
                ensureLoop();
                return false;
            }
            safeAudio();
            saveConfig(true);
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('mygame');
            active = true; paused = false;
            phase = 'play';
            score = 0; hearts = 3; collected = 0; won = false; coinsAwarded = false;
            timeLeft = cfg.timer;
            player = { x: heroPos.x, y: heroPos.y, r: 22, invuln: 0, dashCd: 0, dashT: 0, moving: false };
            playCoins = worldCoins.map(c => Object.assign({}, c));
            totalToCollect = playCoins.length;
            playHazards = worldHazards.map(h => ({
                x: h.x, y: h.y,
                vx: Number.isFinite(Number(h.vx)) ? Number(h.vx) : 80,
                vy: Number.isFinite(Number(h.vy)) ? Number(h.vy) : 60,
                phase: h.phase || 0
            }));
            // Never spawn a hazard on top of the hero (no free unfair hit at GO!)
            for (const hz of playHazards) {
                if (Math.hypot(hz.x - player.x, hz.y - player.y) < 90) {
                    hz.x = clamp(hz.x + 180, 40, W - 40);
                    if (Math.hypot(hz.x - player.x, hz.y - player.y) < 90) hz.x = clamp(player.x < W / 2 ? W - 90 : 90, 40, W - 40);
                }
            }
            sparks = []; popups = []; dragPt = null;
            setPauseBtn('mygame', false);
            safeSfx('fanfare');
            updateHud(`▶ “${cfg.gameName}” — ${cfg.charName} starts! Collect ${totalToCollect} thing${totalToCollect === 1 ? '' : 's'}, dodge hazards!`);
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
            return true;
        }
        function endGame(isWin) {
            if (phase !== 'play') return;
            phase = 'gameover';
            won = !!isWin;
            score = Math.floor(score);
            if (score > best) best = saveBestScore(BEST_KEY, score, 'mygame-best');
            if (!coinsAwarded) {
                coinsAwarded = true;
                if (won) { safeCoins(30, `My Game “${cfg.gameName}” WIN!`, 'mygame', false); safeConfetti(30); safeSfx('fanfare'); }
                else safeCoins(5, `My Game “${cfg.gameName}” finished`, 'mygame', true);
            }
            updateHud(won ? `🏆 YOU WIN “${cfg.gameName}”! Score ${score} — add more stuff with commands!` : `💥 Game over! Score ${score} — tweak your world below!`);
        }
        function triggerDash() {
            if (phase !== 'play' || paused || player.dashCd > 0) return;
            player.dashT = 0.22;
            player.dashCd = 1.0;
            safeSfx('jump');
        }
        function updateFx(dt) {
            for (let i = sparks.length - 1; i >= 0; i--) { sparks[i].life -= dt; sparks[i].x += sparks[i].vx * dt; sparks[i].y += sparks[i].vy * dt; if (sparks[i].life <= 0) sparks.splice(i, 1); }
            for (let i = popups.length - 1; i >= 0; i--) { popups[i].life -= dt; popups[i].y -= 26 * dt; if (popups[i].life <= 0) popups.splice(i, 1); }
        }
        function update(dt) {
            animT += dt;
            if (phase !== 'play') { updateFx(dt); return; }
            timeLeft -= dt;
            if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
            if (player.dashCd > 0) player.dashCd = Math.max(0, player.dashCd - dt);
            if (player.dashT > 0) player.dashT = Math.max(0, player.dashT - dt);
            let mx = 0, my = 0;
            if (keys.KeyA || keys.ArrowLeft) mx -= 1;
            if (keys.KeyD || keys.ArrowRight) mx += 1;
            if (keys.KeyW || keys.ArrowUp) my -= 1;
            if (keys.KeyS || keys.ArrowDown) my += 1;
            if (dragPt) {
                const dx = dragPt.x - player.x, dy = dragPt.y - player.y;
                const d = Math.hypot(dx, dy);
                if (d > 10) { mx += dx / d; my += dy / d; }
            }
            const mLen = Math.hypot(mx, my);
            const spd = cfg.speed * (player.dashT > 0 ? 1.8 : 1);
            player.moving = mLen > 0.05;
            if (player.moving) {
                player.x = clamp(player.x + (mx / Math.max(1, mLen)) * spd * dt, player.r + 4, W - player.r - 4);
                player.y = clamp(player.y + (my / Math.max(1, mLen)) * spd * dt, 66, GROUND_Y - 6);
            }
            // Collect placed coins/stars
            for (let i = playCoins.length - 1; i >= 0; i--) {
                const c = playCoins[i];
                if (Math.hypot(player.x - c.x, player.y - c.y) < player.r + 20) {
                    playCoins.splice(i, 1);
                    collected++;
                    const val = c.kind === 'star' ? 15 : 10;
                    score += val;
                    spawnSparks(c.x, c.y, c.kind === 'star' ? '#fde047' : '#facc15', 10);
                    popups.push({ x: c.x, y: c.y - 24, text: c.kind === 'star' ? '⭐ +15' : '🪙 +10', col: '#fde047', life: 0.7 });
                    safeSfx('coin');
                    playTone(740, 0.1, 'triangle', 0.12);
                    if (totalToCollect > 0 && collected >= totalToCollect) { endGame(true); return; }
                }
            }
            // Hazards bounce around your world
            for (const hz of playHazards) {
                hz.x += hz.vx * dt; hz.y += hz.vy * dt;
                if (hz.x < 36) { hz.x = 36; hz.vx = Math.abs(hz.vx); }
                if (hz.x > W - 36) { hz.x = W - 36; hz.vx = -Math.abs(hz.vx); }
                if (hz.y < 76) { hz.y = 76; hz.vy = Math.abs(hz.vy); }
                if (hz.y > GROUND_Y - 20) { hz.y = GROUND_Y - 20; hz.vy = -Math.abs(hz.vy); }
                if (player.invuln <= 0 && Math.hypot(player.x - hz.x, player.y - hz.y) < player.r + 20) {
                    hearts--;
                    player.invuln = 1.3;
                    score = Math.max(0, score - 30);
                    spawnSparks(player.x, player.y, '#f87171', 14);
                    popups.push({ x: player.x, y: player.y - 30, text: '💥 OUCH! -30', col: '#f87171', life: 0.8 });
                    safeSfx('crash');
                    playTone(160, 0.25, 'sawtooth', 0.15);
                    if (hearts <= 0) { endGame(false); return; }
                    updateHud(`💥 Ouch! ${hearts} ❤️ left!`);
                }
            }
            updateFx(dt);
            if (timeLeft <= 0) {
                endGame(totalToCollect === 0 ? hearts > 0 : collected >= totalToCollect);
                return;
            }
            updateHud();
        }

        // ---------------- Drawing ----------------
        function drawThemeBG() {
            const t = themeOf();
            if (t.blank) {
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(0, 0, W, H);
                ctx.strokeStyle = 'rgba(148,163,184,0.13)';
                ctx.lineWidth = 1;
                for (let x = 0; x <= W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
                for (let y = 0; y <= H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
                ctx.fillStyle = '#1e293b';
                ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
                return;
            }
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, t.top); g.addColorStop(1, t.bot);
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, W, H);
            if (cfg.theme === 'space') {
                ctx.fillStyle = 'rgba(255,255,255,0.8)';
                for (let i = 0; i < 40; i++) ctx.fillRect((i * 97 + 13) % W, (i * 53 + 7) % (H * 0.7), 2, 2);
            }
            ctx.fillStyle = t.ground;
            ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
            ctx.fillStyle = 'rgba(255,255,255,0.25)';
            ctx.fillRect(0, GROUND_Y, W, 4);
        }
        function drawWorldPieces(coins, hazards, forPlay) {
            ctx.save();
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.font = '28px sans-serif';
            for (const c of coins) {
                const bob = Math.sin(animT * 4 + (c.phase || 0)) * 4;
                ctx.fillText(c.kind === 'star' ? '⭐' : '🪙', c.x, c.y + bob);
            }
            ctx.font = '34px sans-serif';
            for (const hz of hazards) ctx.fillText(themeOf().hazard, hz.x, hz.y + Math.sin(animT * 5 + (hz.phase || 0)) * 3);
            ctx.restore();
            void forPlay;
        }
        function drawDesign() {
            drawThemeBG();
            drawWorldPieces(worldCoins, worldHazards, false);
            ctx.save();
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            if (!heroPlaced && !worldCoins.length && !worldHazards.length) {
                ctx.fillStyle = '#e2e8f0';
                ctx.font = '900 30px DynaPuff, Outfit, sans-serif';
                ctx.fillText('✨ Blank world — nothing here yet!', W / 2, 190);
                ctx.font = '800 16px Outfit, sans-serif'; ctx.fillStyle = '#fde047';
                ctx.fillText('Type a command below to build YOUR game:', W / 2, 232);
                ctx.font = '800 15px Outfit, sans-serif'; ctx.fillStyle = '#cbd5e1';
                ctx.fillText('add hero cat  •  add coin  •  add enemy  •  theme space  •  play', W / 2, 262);
            } else {
                ctx.fillStyle = '#ffffff';
                ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 6;
                ctx.font = '900 24px DynaPuff, Outfit, sans-serif';
                ctx.fillText(cfg.gameName, W / 2, 78);
                ctx.shadowBlur = 0;
                if (heroPlaced) {
                    drawCharacter(heroPos.x, heroPos.y, 84, cfg, true);
                    ctx.font = '900 15px Outfit, sans-serif'; ctx.fillStyle = '#ffffff';
                    ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 4;
                    ctx.fillText(cfg.charName, heroPos.x, heroPos.y - 62);
                    ctx.shadowBlur = 0;
                }
                // Big PLAY button (only when a hero exists)
                if (heroPlaced) {
                    ctx.fillStyle = '#16a34a';
                    rRect(ctx, PLAY_BTN.x, PLAY_BTN.y, PLAY_BTN.w, PLAY_BTN.h, 14); ctx.fill();
                    ctx.strokeStyle = '#86efac'; ctx.lineWidth = 3; ctx.stroke();
                    ctx.fillStyle = '#ffffff';
                    ctx.font = '900 20px Outfit, sans-serif';
                    ctx.fillText('▶ PLAY MY GAME!', PLAY_BTN.x + PLAY_BTN.w / 2, PLAY_BTN.y + PLAY_BTN.h / 2);
                } else {
                    ctx.font = '800 14px Outfit, sans-serif'; ctx.fillStyle = '#fde047';
                    ctx.fillText('👇 Give a command below — start with: add hero cat', W / 2, H - 30);
                }
            }
            ctx.restore();
        }
        function drawPlay() {
            drawThemeBG();
            ctx.save();
            ctx.fillStyle = 'rgba(12,18,38,0.88)';
            ctx.fillRect(0, 0, W, 52);
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillStyle = '#fff';
            ctx.font = '900 15px Outfit, sans-serif';
            ctx.fillText(`${cfg.gameName}  ⭐${Math.floor(score)}  (${collected}/${totalToCollect})`, 200, 27);
            ctx.fillStyle = timeLeft <= 10 ? '#f87171' : '#fde047';
            ctx.font = '900 17px Outfit, sans-serif';
            ctx.fillText(`⏱ ${Math.max(0, Math.ceil(timeLeft))}s`, W / 2 + 60, 27);
            ctx.font = '16px sans-serif'; ctx.fillStyle = '#fff';
            ctx.fillText('❤️'.repeat(Math.max(0, hearts)) + '🤍'.repeat(Math.max(0, 3 - hearts)), W - 90, 27);
            ctx.restore();
            drawWorldPieces(playCoins, playHazards, true);
            ctx.save();
            for (const s of sparks) { ctx.fillStyle = s.col; ctx.fillRect(s.x - 2, s.y - 2, 4, 4); }
            ctx.font = '900 14px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            for (const p of popups) { ctx.fillStyle = p.col; ctx.fillText(p.text, p.x, p.y); }
            if (dragPt) {
                ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;
                ctx.setLineDash([6, 6]);
                ctx.beginPath(); ctx.arc(dragPt.x, dragPt.y, 26, 0, Math.PI * 2); ctx.stroke();
                ctx.setLineDash([]);
            }
            ctx.restore();
            if (!(player.invuln > 0 && Math.floor(animT * 10) % 2 === 0)) {
                drawCharacter(player.x, player.y, 52, cfg, player.moving);
            }
            ctx.fillStyle = '#fff';
            ctx.font = '900 12px Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(cfg.charName, player.x, player.y - 42);
        }
        function drawGameOver() {
            drawPlay();
            ctx.save();
            ctx.fillStyle = 'rgba(2,6,23,0.72)';
            ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = 'rgba(15,23,42,0.95)';
            ctx.strokeStyle = won ? '#facc15' : '#f87171'; ctx.lineWidth = 3;
            rRect(ctx, W / 2 - 260, 120, 520, 210, 18); ctx.fill(); ctx.stroke();
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillStyle = '#fff';
            ctx.font = '900 34px DynaPuff, Outfit, sans-serif';
            ctx.fillText(won ? '🏆 YOU WIN!' : '💥 GAME OVER!', W / 2, 162);
            ctx.font = '800 17px Outfit, sans-serif';
            ctx.fillText(`“${cfg.gameName}” — ⭐ Score ${Math.floor(score)}  🏆 Best ${best}`, W / 2, 202);
            ctx.font = '800 14px Outfit, sans-serif'; ctx.fillStyle = '#cbd5e1';
            ctx.fillText(won ? `${cfg.charName} collected everything! +30💰` : `${cfg.charName} collected ${collected}/${totalToCollect} — add more stuff below!`, W / 2, 232);
            for (const b of [{ id: 'again', x: 180, y: 268, w: 190, h: 48, label: '🔁 PLAY AGAIN' }, { id: 'design', x: 410, y: 268, w: 190, h: 48, label: '🛠️ BUILD MORE' }]) {
                ctx.fillStyle = b.id === 'again' ? '#16a34a' : 'rgba(30,41,59,0.95)';
                rRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
                ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2; ctx.stroke();
                ctx.fillStyle = '#fff'; ctx.font = '900 16px Outfit, sans-serif';
                ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2);
            }
            ctx.restore();
        }
        function draw(overlayTitle, overlaySub, accent) {
            ctx.save();
            if (phase === 'design') drawDesign();
            else if (phase === 'play') drawPlay();
            else if (phase === 'gameover') drawGameOver();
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
            phase = 'design';
            draw();
        }
        function start() {
            // Bezel button: play if a hero exists, otherwise open the builder loop with a hint
            if (!heroPlaced) {
                active = true; paused = false;
                pauseOthers('mygame');
                setPauseBtn('mygame', false);
                phase = 'design';
                updateHud('🧍 Nothing to play yet — add a hero first! Try: add hero cat');
                logCmdOnly('🧍 Add a hero first! Try: add hero cat');
                lastTs = performance.now();
                if (raf) cancelAnimationFrame(raf);
                raf = requestAnimationFrame(loop);
                return;
            }
            startPlay();
        }
        function togglePause() {
            if (!active || phase !== 'play') return;
            paused = !paused;
            setPauseBtn('mygame', paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                safeSfx('pause');
                draw('⏸️ MY GAME PAUSED', 'Press Resume to keep playing your game!');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }
        function goDesign() {
            phase = 'design';
            won = false;
            draw();
            updateHud(`🛠️ Building “${cfg.gameName}” — give commands below, then ▶ PLAY!`);
        }

        // ---------------- Pointer / keyboard ----------------
        function inRect(pt, r) { return pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h; }
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            const pt = getCanvasPoint(canvas, e);
            if (paused) { togglePause(); return; }
            if (phase === 'design') {
                if (!active) {
                    active = true; paused = false;
                    pauseOthers('mygame');
                    setPauseBtn('mygame', false);
                    lastTs = performance.now();
                    raf = requestAnimationFrame(loop);
                }
                if (inRect(pt, PLAY_BTN)) {
                    if (heroPlaced) startPlay();
                    else updateHud('🧍 Add a hero first! Try: add hero cat');
                } else {
                    updateHud('👇 Type a command below: add hero cat — then tap ▶ PLAY!');
                }
                return;
            }
            if (phase === 'gameover') {
                const again = { x: 180, y: 268, w: 190, h: 48 };
                const design = { x: 410, y: 268, w: 190, h: 48 };
                if (inRect(pt, again)) { startPlay(); return; }
                if (inRect(pt, design)) { goDesign(); return; }
                return;
            }
            if (phase === 'play') {
                dragPt = { x: pt.x, y: pt.y };
                try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
            }
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused || phase !== 'play' || !dragPt) return;
            const pt = getCanvasPoint(canvas, e);
            dragPt = { x: pt.x, y: pt.y };
        });
        const endDrag = () => { dragPt = null; };
        canvas.addEventListener('pointerup', endDrag);
        canvas.addEventListener('pointercancel', endDrag);

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('mygame') || isTypingTarget(e)) return;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
            if (e.code === 'KeyP') { togglePause(); return; }
            keys[e.code] = true;
            if ((e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat) {
                if (phase === 'play') triggerDash();
                else if (phase === 'design' || phase === 'gameover') start();
            }
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });

        // ---------------- Command bar wiring (DOM under the canvas) ----------------
        function submitCommandFromInput() {
            const inp = el('mygame-command-input');
            const text = inp ? String(inp.value || '') : '';
            if (!text.trim()) return;
            const ok = runCommand(text);
            if (ok && inp) { try { inp.value = ''; inp.focus(); } catch (_) {} }
            if (phase === 'design') draw();
        }
        const runBtn = el('mygame-run-btn');
        if (runBtn && typeof runBtn.addEventListener === 'function') runBtn.addEventListener('click', submitCommandFromInput);
        const cmdInput = el('mygame-command-input');
        if (cmdInput && typeof cmdInput.addEventListener === 'function') {
            cmdInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitCommandFromInput(); });
        }
        try {
            const chips = document.querySelectorAll('.mygame-cmd-chip');
            if (chips && typeof chips.forEach === 'function') {
                chips.forEach(chip => {
                    if (chip && typeof chip.addEventListener === 'function') {
                        chip.addEventListener('click', () => {
                            const cmd = chip.getAttribute ? chip.getAttribute('data-cmd') : '';
                            if (cmd) {
                                runCommand(cmd);
                                if (phase === 'design') draw();
                            }
                        });
                    }
                });
            }
        } catch (_) {}
        const saveBtn = el('mygame-save-btn');
        if (saveBtn && typeof saveBtn.addEventListener === 'function') {
            saveBtn.addEventListener('click', () => { saveConfig(true); logCmdOnly('💾 Saved your game on this device!'); safeSfx('coin'); if (phase === 'design') draw(); });
        }
        const resetBtn = el('mygame-reset-btn');
        if (resetBtn && typeof resetBtn.addEventListener === 'function') {
            resetBtn.addEventListener('click', () => {
                resetWorld();
                logCmdOnly('🌌 Blank again — nothing here. Try: add hero cat');
                updateHud('🌌 Blank world — give commands to build your game!');
                if (phase === 'design') draw();
            });
        }
        loadConfig();
        logCmdOnly('✨ Welcome to the Game Maker! Your world starts EMPTY.');
        logCmdOnly('👇 Type a command: add hero cat');

        // ---------------- Test/debug hook ----------------
        global.__getMyGameState = () => ({
            active, paused, phase, won,
            score: Math.floor(score), hearts, collected, totalToCollect,
            timeLeft: Math.round(timeLeft * 10) / 10, timer: cfg.timer, speed: cfg.speed,
            theme: cfg.theme, gameName: cfg.gameName,
            hasHero: heroPlaced,
            heroPos: { x: Math.round(heroPos.x), y: Math.round(heroPos.y) },
            character: { name: cfg.charName, shape: cfg.charShape, color: cfg.charColor, accessory: cfg.charAccessory, face: cfg.charFace },
            worldCoins: worldCoins.length,
            worldStars: worldCoins.filter(c => c.kind === 'star').length,
            worldHazards: worldHazards.length,
            playCoins: playCoins.map(c => ({ x: Math.round(c.x), y: Math.round(c.y), kind: c.kind })),
            playHazards: playHazards.map(h => ({ x: Math.round(h.x), y: Math.round(h.y) })),
            commandLog: commandLog.map(l => l.text),
            lastCommandOk: commandLog.length ? commandLog[commandLog.length - 1].ok : null,
            best,
            _testStep(dt) { update(dt); draw(); },
            _testTeleport(x, y) { player.x = x; player.y = y; player.invuln = 0; },
            _testClearHazards() { playHazards = []; worldHazards = []; },
            _testCommand(text) { const ok = runCommand(text); draw(); return ok; },
            _testSetConfig(c) { cfg = sanitizeCfg(c, cfg); return Object.assign({}, cfg); },
            _testStartPlay() { const ok = startPlay(); draw(); return ok; },
            _testBackToDesign() { goDesign(); },
            _testForceTimeUp() { timeLeft = 0; update(0); draw(); },
            _testSave() { return saveConfig(true); },
            _testLoad() { loadConfig(); draw(); return Object.assign({}, cfg); },
            _testReset() { resetWorld(); draw(); return Object.assign({}, cfg); }
        });
        global.__runMyGameCommand = (t) => runCommand(t);
        global.__startMyGame = () => start();
        global.__saveMyGame = () => saveConfig(false);

        registerGame('mygame', {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); setPauseBtn('mygame', false); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initMyGameMaker);
        else initMyGameMaker();
    }
})(typeof window !== 'undefined' ? window : globalThis);
