// =============================================================================
// 🛠️ MAKE YOUR GAME (GAME #191) — GAME MAKER STUDIO!
// Press START to play YOUR game with YOUR design. Design your character
// (shape, color, face, accessory, name) and your game (template, theme,
// speed, timer, hazards, target) with the Maker Controls under the canvas.
//
// SAFETY PROMISE: this maker can ONLY change your own saved game design
// (stored in this browser under cube_maker_config_v1). It can NEVER change
// the website, other games, or any code — there is no code editing at all,
// only whitelisted settings (templates/themes/shapes/speeds/...).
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

        const TEMPLATES = ['collector', 'dodger', 'runner'];
        const THEMES = ['sky', 'space', 'candy', 'lava', 'forest'];
        const SHAPES = ['cube', 'circle', 'cat', 'robot', 'star', 'rocket'];
        const ACCESSORIES = ['none', 'crown', 'hat', 'antenna', 'bow'];
        const FACES = ['happy', 'wink', 'sleepy', 'silly'];
        const SPEEDS = [150, 230, 320];
        const TIMERS = [30, 45, 60];
        const HAZARD_COUNTS = [2, 4, 7];
        const TARGETS = [5, 10, 20, 30];
        const THEME_STYLE = {
            sky:    { top: '#0284c7', bot: '#bae6fd', ground: '#22c55e', hazard: '💣' },
            space:  { top: '#0f172a', bot: '#312e81', ground: '#475569', hazard: '☄️' },
            candy:  { top: '#f472b6', bot: '#fdf2f8', ground: '#f9a8d4', hazard: '👾' },
            lava:   { top: '#7c2d12', bot: '#431407', ground: '#b91c1c', hazard: '🌋' },
            forest: { top: '#14532d', bot: '#dcfce7', ground: '#166534', hazard: '🕷️' }
        };
        const TEMPLATE_COLLECT = { collector: '🪙', runner: '⭐', dodger: '' };
        const TEMPLATE_NAMES = { collector: '🪙 Coin Catcher', dodger: '💣 Hazard Dodger', runner: '⭐ Star Runner' };

        const DEFAULT_CFG = {
            gameName: 'My Awesome Game',
            template: 'collector',
            theme: 'sky',
            speed: 230,
            timer: 45,
            hazards: 4,
            target: 10,
            charName: 'Hero',
            charShape: 'cube',
            charColor: '#38bdf8',
            charAccessory: 'crown',
            charFace: 'happy'
        };

        let cfg = Object.assign({}, DEFAULT_CFG);
        let active = false, paused = false, raf = null, lastTs = 0;
        let phase = 'design'; // design | play | gameover
        let best = readBestScore(BEST_KEY);
        let score = 0, hearts = 3, timeLeft = DEFAULT_CFG.timer, elapsed = 0, animT = 0;
        let collected = 0, won = false, coinsAwarded = false;
        let player = { x: W / 2, y: H - 110, r: 22, invuln: 0, dashCd: 0, dashT: 0, moving: false };
        let collectibles = [], hazards = [], sparks = [], popups = [];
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
        function el(id) {
            try { return document.getElementById(id); } catch (_) { return null; }
        }
        function elVal(id) {
            const e = el(id);
            return e ? String(e.value || '').trim() : '';
        }
        function pickNum(v, allowed, fallback) {
            const n = parseInt(v, 10);
            return allowed.includes(n) ? n : fallback;
        }
        // Whitelist-sanitize any config (DOM, saved JSON, or test input).
        // THIS is the safety wall: unknown keys/values can never do anything.
        function sanitizeCfg(input, base) {
            const out = Object.assign({}, base || DEFAULT_CFG);
            if (!input || typeof input !== 'object') return out;
            if (typeof input.gameName === 'string' && input.gameName.trim()) out.gameName = input.gameName.trim().slice(0, 24);
            if (TEMPLATES.includes(input.template)) out.template = input.template;
            if (THEMES.includes(input.theme)) out.theme = input.theme;
            if (SHAPES.includes(input.charShape)) out.charShape = input.charShape;
            if (ACCESSORIES.includes(input.charAccessory)) out.charAccessory = input.charAccessory;
            if (FACES.includes(input.charFace)) out.charFace = input.charFace;
            out.speed = pickNum(input.speed, SPEEDS, out.speed);
            out.timer = pickNum(input.timer, TIMERS, out.timer);
            out.hazards = pickNum(input.hazards, HAZARD_COUNTS, out.hazards);
            out.target = pickNum(input.target, TARGETS, out.target);
            if (typeof input.charName === 'string' && input.charName.trim()) out.charName = input.charName.trim().slice(0, 16);
            if (typeof input.charColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(input.charColor.trim())) out.charColor = input.charColor.trim();
            return out;
        }
        function readDOMConfig() {
            const fromDOM = {
                gameName: elVal('mygame-name'),
                template: elVal('mygame-template'),
                theme: elVal('mygame-theme'),
                speed: elVal('mygame-speed'),
                timer: elVal('mygame-timer'),
                hazards: elVal('mygame-hazards'),
                target: elVal('mygame-target'),
                charName: elVal('mygame-char-name'),
                charShape: elVal('mygame-char-shape'),
                charColor: elVal('mygame-char-color'),
                charAccessory: elVal('mygame-char-accessory'),
                charFace: elVal('mygame-char-face')
            };
            cfg = sanitizeCfg(fromDOM, cfg);
            return cfg;
        }
        function applyCfgToDOM() {
            const set = (id, v) => { const e = el(id); if (e) { try { e.value = String(v); } catch (_) {} } };
            set('mygame-name', cfg.gameName);
            set('mygame-template', cfg.template);
            set('mygame-theme', cfg.theme);
            set('mygame-speed', cfg.speed);
            set('mygame-timer', cfg.timer);
            set('mygame-hazards', cfg.hazards);
            set('mygame-target', cfg.target);
            set('mygame-char-name', cfg.charName);
            set('mygame-char-shape', cfg.charShape);
            set('mygame-char-color', cfg.charColor);
            set('mygame-char-accessory', cfg.charAccessory);
            set('mygame-char-face', cfg.charFace);
        }
        function saveConfig(silent) {
            readDOMConfig();
            try { localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg)); } catch (_) {}
            if (!silent) updateHud(`💾 Saved “${cfg.gameName}”! Your character ${cfg.charName} is ready — press ▶ START to play!`);
            return cfg;
        }
        function loadConfig() {
            try {
                const raw = localStorage.getItem(CONFIG_KEY);
                if (raw) cfg = sanitizeCfg(JSON.parse(raw), DEFAULT_CFG);
            } catch (_) {}
            applyCfgToDOM();
            return cfg;
        }
        function resetConfig() {
            cfg = Object.assign({}, DEFAULT_CFG);
            applyCfgToDOM();
            try { localStorage.removeItem(CONFIG_KEY); } catch (_) {}
            return cfg;
        }

        function updateHud(msg) {
            setElText('mygame-score', Math.floor(score));
            setElText('mygame-level', `${TEMPLATE_NAMES[cfg.template] || ''} • ⏱${cfg.timer}s`);
            setElText('mygame-hp', `❤️×${hearts}`);
            setElText('mygame-best', best);
            if (msg !== undefined) setElText('mygame-status', msg);
        }

        // ---------------- Character designer (procedural) ----------------
        function drawCharacter(cx, cy, size, c, bounce) {
            const s = size;
            const bob = bounce ? Math.sin(animT * 5) * s * 0.06 : 0;
            const y = cy + bob;
            ctx.save();
            // shadow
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
                } else { // happy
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
                // ears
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
                ctx.beginPath(); ctx.moveTo(cx, y - s * 0.32); ctx.lineTo(cx, y - s * 0.5); ctx.stroke();
                ctx.fillStyle = '#facc15';
                ctx.beginPath(); ctx.arc(cx, y - s * 0.55, s * 0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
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
                // flame first (behind body)
                const fl = s * (0.22 + Math.abs(Math.sin(animT * 9)) * 0.12);
                ctx.fillStyle = '#f97316';
                ctx.beginPath();
                ctx.moveTo(cx - s * 0.18, y + s * 0.34); ctx.lineTo(cx, y + s * 0.34 + fl); ctx.lineTo(cx + s * 0.18, y + s * 0.34); ctx.closePath(); ctx.fill();
                ctx.fillStyle = '#facc15';
                ctx.beginPath();
                ctx.moveTo(cx - s * 0.1, y + s * 0.34); ctx.lineTo(cx, y + s * 0.34 + fl * 0.55); ctx.lineTo(cx + s * 0.1, y + s * 0.34); ctx.closePath(); ctx.fill();
                // fins
                ctx.fillStyle = '#ef4444';
                ctx.beginPath(); ctx.moveTo(cx - s * 0.28, y + s * 0.12); ctx.lineTo(cx - s * 0.48, y + s * 0.4); ctx.lineTo(cx - s * 0.24, y + s * 0.36); ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(cx + s * 0.28, y + s * 0.12); ctx.lineTo(cx + s * 0.48, y + s * 0.4); ctx.lineTo(cx + s * 0.24, y + s * 0.36); ctx.closePath(); ctx.fill(); ctx.stroke();
                // body
                ctx.fillStyle = col;
                ctx.beginPath();
                ctx.moveTo(cx, y - s * 0.58);
                ctx.quadraticCurveTo(cx + s * 0.34, y - s * 0.2, cx + s * 0.3, y + s * 0.36);
                ctx.lineTo(cx - s * 0.3, y + s * 0.36);
                ctx.quadraticCurveTo(cx - s * 0.34, y - s * 0.2, cx, y - s * 0.58);
                ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#bae6fd';
                ctx.beginPath(); ctx.arc(cx, y - s * 0.08, s * 0.16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#0f172a';
                ctx.beginPath(); ctx.arc(cx - s * 0.05, y - s * 0.1, s * 0.03, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.arc(cx + s * 0.05, y - s * 0.1, s * 0.03, 0, Math.PI * 2); ctx.fill();
            } else { // cube (default)
                ctx.fillStyle = col;
                rRect(ctx, cx - s * 0.42, y - s * 0.42, s * 0.84, s * 0.84, s * 0.12); ctx.fill(); ctx.stroke();
                // top sheen
                ctx.fillStyle = 'rgba(255,255,255,0.25)';
                rRect(ctx, cx - s * 0.42, y - s * 0.42, s * 0.84, s * 0.24, s * 0.12); ctx.fill();
                face();
            }
            // ---- Accessory (on top of everything) ----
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
                ctx.fillStyle = '#facc15'; ctx.fillRect(cx - s * 0.26, topY - s * 0.02, s * 0.52, s * 0.07);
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

        // ---------------- Playable generated game ----------------
        function themeOf() { return THEME_STYLE[cfg.theme] || THEME_STYLE.sky; }
        function spawnCollectible() {
            const margin = 60;
            for (let tries = 0; tries < 20; tries++) {
                const x = margin + Math.random() * (W - margin * 2);
                const y = 90 + Math.random() * (GROUND_Y - 140);
                if (Math.hypot(x - player.x, y - player.y) > 90) {
                    collectibles.push({ x, y, phase: Math.random() * Math.PI * 2, vx: cfg.template === 'runner' ? (Math.random() < 0.5 ? -1 : 1) * 40 : 0 });
                    return;
                }
            }
            collectibles.push({ x: margin + Math.random() * (W - margin * 2), y: 140, phase: 0, vx: 0 });
        }
        function spawnHazard(initial) {
            const side = Math.random();
            let h;
            if (cfg.template === 'dodger') {
                h = { x: 50 + Math.random() * (W - 100), y: initial ? Math.random() * (H * 0.5) : -30, vx: (Math.random() - 0.5) * 90, vy: cfg.speed * 0.55 + Math.random() * 50, phase: Math.random() * 7 };
            } else if (cfg.template === 'runner') {
                h = { x: side < 0.5 ? -30 : W + 30, y: 120 + Math.random() * (GROUND_Y - 220), vx: (side < 0.5 ? 1 : -1) * (110 + Math.random() * 70), vy: 0, phase: Math.random() * 7 };
            } else {
                const ang = Math.random() * Math.PI * 2;
                h = { x: 90 + Math.random() * (W - 180), y: 110 + Math.random() * (GROUND_Y - 200), vx: Math.cos(ang) * 90, vy: Math.sin(ang) * 75, phase: Math.random() * 7 };
            }
            hazards.push(h);
        }
        function spawnSparks(x, y, col, count) {
            for (let i = 0; i < (count || 10); i++) {
                const a = Math.random() * Math.PI * 2;
                const sp = 50 + Math.random() * 140;
                sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, col, life: 0.45 });
            }
        }
        function startPlay(cfgOverride) {
            safeAudio();
            if (cfgOverride) cfg = sanitizeCfg(cfgOverride, cfg);
            else readDOMConfig();
            saveConfig(true);
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('mygame');
            active = true; paused = false;
            phase = 'play';
            score = 0; hearts = 3; collected = 0; won = false; coinsAwarded = false;
            timeLeft = cfg.timer; elapsed = 0;
            player = { x: W / 2, y: H - 110, r: 22, invuln: 0, dashCd: 0, dashT: 0, moving: false };
            collectibles = []; hazards = []; sparks = []; popups = [];
            dragPt = null;
            setPauseBtn('mygame', false);
            const want = cfg.template === 'dodger' ? 0 : 5;
            for (let i = 0; i < want; i++) spawnCollectible();
            for (let i = 0; i < cfg.hazards; i++) spawnHazard(true);
            safeSfx('fanfare');
            const goalTxt = cfg.template === 'dodger'
                ? `Survive ${cfg.timer}s with all ❤️!`
                : `Collect ${cfg.target} ${TEMPLATE_COLLECT[cfg.template]} before time runs out!`;
            updateHud(`🛠️ “${cfg.gameName}” — ${cfg.charName} starts! ${goalTxt} WASD/drag to move, Space = dash!`);
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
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
            updateHud(won ? `🏆 YOU WIN “${cfg.gameName}”! Score ${score} — design a harder one below!` : `💥 Game over in “${cfg.gameName}”! Score ${score} — tweak your design and try again!`);
        }
        function triggerDash() {
            if (phase !== 'play' || paused || player.dashCd > 0) return;
            player.dashT = 0.22;
            player.dashCd = 1.0;
            safeSfx('jump');
        }
        function update(dt) {
            animT += dt;
            if (phase !== 'play') {
                for (let i = sparks.length - 1; i >= 0; i--) { sparks[i].life -= dt; sparks[i].x += sparks[i].vx * dt; sparks[i].y += sparks[i].vy * dt; if (sparks[i].life <= 0) sparks.splice(i, 1); }
                for (let i = popups.length - 1; i >= 0; i--) { popups[i].life -= dt; popups[i].y -= 26 * dt; if (popups[i].life <= 0) popups.splice(i, 1); }
                return;
            }
            elapsed += dt;
            timeLeft -= dt;
            if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
            if (player.dashCd > 0) player.dashCd = Math.max(0, player.dashCd - dt);
            if (player.dashT > 0) player.dashT = Math.max(0, player.dashT - dt);
            // Movement: keys + drag-to-move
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
            // Collectibles
            if (cfg.template !== 'dodger') {
                for (let i = collectibles.length - 1; i >= 0; i--) {
                    const c = collectibles[i];
                    if (c.vx) {
                        c.x += c.vx * dt;
                        if (c.x < 40) { c.x = 40; c.vx = Math.abs(c.vx); }
                        if (c.x > W - 40) { c.x = W - 40; c.vx = -Math.abs(c.vx); }
                    }
                    if (Math.hypot(player.x - c.x, player.y - c.y) < player.r + 20) {
                        collectibles.splice(i, 1);
                        collected++;
                        score += cfg.template === 'runner' ? 15 : 10;
                        spawnSparks(c.x, c.y, cfg.template === 'runner' ? '#fde047' : '#facc15', 10);
                        popups.push({ x: c.x, y: c.y - 24, text: cfg.template === 'runner' ? '⭐ +15' : '🪙 +10', col: '#fde047', life: 0.7 });
                        safeSfx('coin');
                        playTone(740, 0.1, 'triangle', 0.12);
                        spawnCollectible();
                        if (collected >= cfg.target) { endGame(true); return; }
                    }
                }
            } else {
                score += dt * 5; // survival trickle for dodging
            }
            // Hazards
            for (const hz of hazards) {
                if (cfg.template === 'dodger') {
                    hz.y += hz.vy * dt * (1 + elapsed * 0.004);
                    hz.x += Math.sin(animT * 2 + hz.phase) * 50 * dt;
                    if (hz.x < 30) hz.x = 30; if (hz.x > W - 30) hz.x = W - 30;
                    if (hz.y > H + 30) {
                        hz.y = -30;
                        hz.x = 50 + Math.random() * (W - 100);
                        score += 5;
                        popups.push({ x: hz.x, y: 70, text: '➕5 dodge!', col: '#86efac', life: 0.5 });
                    }
                } else if (cfg.template === 'runner') {
                    hz.x += hz.vx * dt;
                    if (hz.x < -40) hz.x = W + 30;
                    if (hz.x > W + 40) hz.x = -30;
                } else {
                    hz.x += hz.vx * dt; hz.y += hz.vy * dt;
                    if (hz.x < 36) { hz.x = 36; hz.vx = Math.abs(hz.vx); }
                    if (hz.x > W - 36) { hz.x = W - 36; hz.vx = -Math.abs(hz.vx); }
                    if (hz.y < 76) { hz.y = 76; hz.vy = Math.abs(hz.vy); }
                    if (hz.y > GROUND_Y - 20) { hz.y = GROUND_Y - 20; hz.vy = -Math.abs(hz.vy); }
                }
                if (player.invuln <= 0 && Math.hypot(player.x - hz.x, player.y - hz.y) < player.r + 20) {
                    hearts--;
                    player.invuln = 1.3;
                    score = Math.max(0, score - 30);
                    spawnSparks(player.x, player.y, '#f87171', 14);
                    popups.push({ x: player.x, y: player.y - 30, text: '💥 OUCH! -30', col: '#f87171', life: 0.8 });
                    safeSfx('crash');
                    playTone(160, 0.25, 'sawtooth', 0.15);
                    if (hearts <= 0) { endGame(false); return; }
                    updateHud(`💥 Ouch! ${hearts} ❤️ left! Dodge the ${themeOf().hazard} hazards!`);
                }
            }
            for (let i = sparks.length - 1; i >= 0; i--) { sparks[i].life -= dt; sparks[i].x += sparks[i].vx * dt; sparks[i].y += sparks[i].vy * dt; if (sparks[i].life <= 0) sparks.splice(i, 1); }
            for (let i = popups.length - 1; i >= 0; i--) { popups[i].life -= dt; popups[i].y -= 26 * dt; if (popups[i].life <= 0) popups.splice(i, 1); }
            if (timeLeft <= 0) {
                endGame(cfg.template === 'dodger' ? true : collected >= cfg.target);
                return;
            }
            updateHud();
        }

        // ---------------- Drawing ----------------
        function drawThemeBG() {
            const t = themeOf();
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, t.top); g.addColorStop(1, t.bot);
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, W, H);
            if (cfg.theme === 'space') {
                ctx.fillStyle = 'rgba(255,255,255,0.8)';
                for (let i = 0; i < 40; i++) {
                    const sx = (i * 97 + 13) % W, sy = (i * 53 + 7) % (H * 0.7);
                    ctx.fillRect(sx, sy, 2, 2);
                }
            }
            ctx.fillStyle = t.ground;
            ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
            ctx.fillStyle = 'rgba(255,255,255,0.25)';
            ctx.fillRect(0, GROUND_Y, W, 4);
        }
        function drawTopStripPlay() {
            ctx.save();
            ctx.fillStyle = 'rgba(12,18,38,0.88)';
            ctx.fillRect(0, 0, W, 52);
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillStyle = '#fff';
            ctx.font = '900 15px Outfit, sans-serif';
            const goal = cfg.template === 'dodger' ? `Survive! ⭐${Math.floor(score)}` : `${TEMPLATE_COLLECT[cfg.template]} ${collected}/${cfg.target}  ⭐${Math.floor(score)}`;
            ctx.fillText(goal, 190, 27);
            ctx.fillStyle = timeLeft <= 10 ? '#f87171' : '#fde047';
            ctx.font = '900 17px Outfit, sans-serif';
            ctx.fillText(`⏱ ${Math.max(0, Math.ceil(timeLeft))}s`, W / 2 + 40, 27);
            ctx.font = '16px sans-serif'; ctx.fillStyle = '#fff';
            ctx.fillText('❤️'.repeat(Math.max(0, hearts)) + '🤍'.repeat(Math.max(0, 3 - hearts)), W - 90, 27);
            ctx.restore();
        }
        function drawDesignPreview() {
            drawThemeBG();
            // Demo collectibles scattered (static-ish positions)
            if (cfg.template !== 'dodger') {
                ctx.font = '28px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                const demo = [[110, 150], [220, 110], [650, 130], [580, 210], [150, 300]];
                for (let i = 0; i < demo.length; i++) {
                    const bob = Math.sin(animT * 3 + i) * 5;
                    ctx.fillText(TEMPLATE_COLLECT[cfg.template], demo[i][0], demo[i][1] + bob);
                }
            }
            ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            for (let i = 0; i < Math.min(3, cfg.hazards); i++) {
                ctx.fillText(themeOf().hazard, 90 + i * 70, 110 + Math.sin(animT * 2 + i) * 6);
            }
            // Big hero
            drawCharacter(W / 2, 255, 120, cfg, true);
            ctx.fillStyle = '#ffffff';
            ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 6;
            ctx.font = '900 26px DynaPuff, Outfit, sans-serif';
            ctx.fillText(cfg.gameName, W / 2, 86);
            ctx.font = '900 17px Outfit, sans-serif'; ctx.fillStyle = '#fde047';
            ctx.fillText(`${cfg.charName} • ${TEMPLATE_NAMES[cfg.template]}`, W / 2, 160);
            ctx.shadowBlur = 0;
            ctx.font = '800 13px Outfit, sans-serif'; ctx.fillStyle = '#ffffff';
            ctx.fillText('👇 Design your hero + game below, then press ▶ START to play YOUR game!', W / 2, H - 26);
        }
        function drawPlay() {
            drawThemeBG();
            drawTopStripPlay();
            // Collectibles
            if (cfg.template !== 'dodger') {
                ctx.font = '28px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                for (const c of collectibles) {
                    const bob = Math.sin(animT * 4 + c.phase) * 4;
                    ctx.fillText(TEMPLATE_COLLECT[cfg.template], c.x, c.y + bob);
                }
            }
            // Hazards
            ctx.font = '34px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            for (const hz of hazards) ctx.fillText(themeOf().hazard, hz.x, hz.y + Math.sin(animT * 5 + hz.phase) * 3);
            // Sparks / popups
            for (const s of sparks) { ctx.fillStyle = s.col; ctx.fillRect(s.x - 2, s.y - 2, 4, 4); }
            ctx.font = '900 14px Outfit, sans-serif';
            for (const p of popups) { ctx.fillStyle = p.col; ctx.fillText(p.text, p.x, p.y); }
            // Drag indicator
            if (dragPt) {
                ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;
                ctx.setLineDash([6, 6]);
                ctx.beginPath(); ctx.arc(dragPt.x, dragPt.y, 26, 0, Math.PI * 2); ctx.stroke();
                ctx.setLineDash([]);
            }
            // Invuln blink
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
            ctx.fillText(won ? `${cfg.charName} did it! +30💰` : `${cfg.charName} collected ${collected} — tweak your design below!`, W / 2, 232);
            for (const b of [{ id: 'again', x: 180, y: 268, w: 190, h: 48, label: '🔁 PLAY AGAIN' }, { id: 'design', x: 410, y: 268, w: 190, h: 48, label: '🛠️ DESIGN' }]) {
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
            if (phase === 'design') drawDesignPreview();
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
        function start() { startPlay(); }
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
            updateHud(`🛠️ Designing “${cfg.gameName}” — change anything below, then ▶ START to play it!`);
        }

        // ---------------- Pointer / keyboard ----------------
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            const pt = getCanvasPoint(canvas, e);
            if (paused) { togglePause(); return; }
            if (phase === 'design') {
                if (!active) {
                    // Tapping the preview stage starts the loop in design mode
                    active = true; paused = false;
                    pauseOthers('mygame');
                    setPauseBtn('mygame', false);
                    lastTs = performance.now();
                    raf = requestAnimationFrame(loop);
                }
                startPlay();
                return;
            }
            if (phase === 'gameover') {
                const again = { x: 180, y: 268, w: 190, h: 48 };
                const design = { x: 410, y: 268, w: 190, h: 48 };
                const inR = (r) => pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h;
                if (inR(again)) { startPlay(); return; }
                if (inR(design)) { goDesign(); return; }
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
                else if (phase === 'design' || phase === 'gameover') startPlay();
            }
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });

        // ---------------- Maker Controls (DOM under the canvas) ----------------
        const CONTROL_IDS = ['mygame-name', 'mygame-template', 'mygame-theme', 'mygame-speed', 'mygame-timer', 'mygame-hazards', 'mygame-target', 'mygame-char-name', 'mygame-char-shape', 'mygame-char-color', 'mygame-char-accessory', 'mygame-char-face'];
        for (const id of CONTROL_IDS) {
            const elm = el(id);
            if (elm && typeof elm.addEventListener === 'function') {
                elm.addEventListener('change', () => {
                    readDOMConfig();
                    saveConfig(true); // auto-save design (this device only)
                    if (phase === 'design') draw();
                    updateHud(`🛠️ “${cfg.gameName}” — ${cfg.charName} the ${cfg.charShape} • ${TEMPLATE_NAMES[cfg.template]} • press ▶ START to play!`);
                });
                if (typeof elm.addEventListener === 'function') elm.addEventListener('input', () => {
                    readDOMConfig();
                    if (phase === 'design') draw();
                });
            }
        }
        const saveBtn = el('mygame-save-btn');
        if (saveBtn && typeof saveBtn.addEventListener === 'function') {
            saveBtn.addEventListener('click', () => { saveConfig(false); safeSfx('coin'); if (phase === 'design') draw(); });
        }
        const resetBtn = el('mygame-reset-btn');
        if (resetBtn && typeof resetBtn.addEventListener === 'function') {
            resetBtn.addEventListener('click', () => { resetConfig(); updateHud('↺ Design reset to defaults — press ▶ START to play!'); if (phase === 'design') draw(); });
        }
        loadConfig();

        // ---------------- Test/debug hook ----------------
        global.__getMyGameState = () => ({
            active, paused, phase, won,
            score: Math.floor(score), hearts, collected,
            timeLeft: Math.round(timeLeft * 10) / 10, timer: cfg.timer, target: cfg.target,
            template: cfg.template, theme: cfg.theme, speed: cfg.speed, hazardCount: hazards.length,
            gameName: cfg.gameName,
            character: { name: cfg.charName, shape: cfg.charShape, color: cfg.charColor, accessory: cfg.charAccessory, face: cfg.charFace },
            player: { x: Math.round(player.x), y: Math.round(player.y) },
            collectibles: collectibles.map(c => ({ x: Math.round(c.x), y: Math.round(c.y) })),
            best,
            _testStep(dt) { update(dt); draw(); },
            _testTeleport(x, y) { player.x = x; player.y = y; player.invuln = 0; },
            _testSetConfig(c) { cfg = sanitizeCfg(c, cfg); applyCfgToDOM(); return Object.assign({}, cfg); },
            _testStartPlay(c) { startPlay(c); draw(); },
            _testForceTimeUp() { timeLeft = 0; update(0); draw(); },
            _testSave() { return saveConfig(true); },
            _testLoad() { loadConfig(); draw(); return Object.assign({}, cfg); },
            _testReset() { resetConfig(); draw(); return Object.assign({}, cfg); }
        });
        global.__startMyGame = () => startPlay();
        global.__saveMyGame = () => saveConfig(false);
        global.__resetMyGame = () => resetConfig();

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
