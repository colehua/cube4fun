// =============================================================================
// 🛠️ MAKE YOUR GAME (GAME #191) — NATURAL-LANGUAGE COMMAND GAME MAKER!
// Starts with NOTHING (blank world). Just type what you want in plain English,
// like chatting with an assistant:
//   "make me a red dragon with a crown and wings in lava with 6 coins, 2 bosses,
//    5 hearts, and let me shoot fireballs!"
//   "add 5 stars and 3 ghosts, make enemies chase me, timer 2 minutes, play"
//   "make a cool space platformer"  ·  "undo"  ·  "save"  ·  "reset"
// SAFETY: strict whitelist parser only — no eval/code execution exists.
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
        const JUMP_BTN = { x: W - 124, y: H - 64, w: 110, h: 48 };
        const SHOOT_BTN = { x: W - 246, y: H - 64, w: 112, h: 48 };

        const THEMES = ['blank', 'sky', 'space', 'candy', 'lava', 'forest', 'ocean', 'desert', 'snow', 'night', 'rainbow', 'jungle'];
        const SHAPES = ['cube', 'circle', 'cat', 'dog', 'robot', 'star', 'rocket', 'dragon', 'ninja', 'dino', 'ghost', 'unicorn', 'alien', 'car', 'duck', 'frog', 'penguin', 'panda', 'bunny', 'shark', 'wolf', 'fox', 'poop', 'pizza', 'wizard', 'knight', 'pirate'];
        const ACCESSORIES = ['none', 'crown', 'hat', 'antenna', 'bow', 'cape', 'glasses', 'sword', 'wings', 'halo'];
        const FACES = ['happy', 'wink', 'sleepy', 'silly', 'cool', 'angry'];
        const WEAPONS = ['none', 'laser', 'fireball', 'star'];
        const ENEMY_KINDS = ['bomb', 'monster', 'ghost', 'dragon', 'boss', 'alien', 'robot', 'zombie', 'spider', 'duck', 'shark', 'creeper', 'skeleton', 'slime', 'poop', 'frog', 'dino', 'wolf', 'bat', 'snake', 'clown', 'vampire', 'pirate', 'custom'];
        const COLLECT_KINDS = ['coin', 'star', 'gem', 'heart', 'boost'];

        // Rich icon catalog so users can summon almost ANY creature, monster, hero, or background prop!
        const THING_EMOJIS = {
            duck: '🦆', ducks: '🦆', poop: '💩', poo: '💩', shark: '🦈', frog: '🐸',
            penguin: '🐧', panda: '🐼', bunny: '🐰', rabbit: '🐰', fox: '🦊', bear: '🐻',
            lion: '🦁', tiger: '🐯', wolf: '🐺', monkey: '🐵', pig: '🐷', cow: '🐮',
            chicken: '🐔', bee: '🐝', octopus: '🐙', whale: '🐳', crab: '🦀', snake: '🐍',
            turtle: '🐢', bat: '🦇', owl: '🦉', eagle: '🦅', fish: '🐟', dolphin: '🐬',
            cat: '🐱', dog: '🐶', dragon: '🐉', dino: '🦖', unicorn: '🦄', alien: '👽',
            ghost: '👻', robot: '🤖', zombie: '🧟', spider: '🕷️', monster: '👾', boss: '👹',
            creeper: '🧨', skeleton: '💀', skull: '💀', clown: '🤡', wizard: '🧙', knight: '🛡️',
            pirate: '🏴‍☠️', vampire: '🧛', ninja: '🥷', slime: '🟢', pumpkin: '🎃', snowman: '⛄',
            pizza: '🍕', burger: '🍔', taco: '🌮', donut: '🍩', cake: '🎂', banana: '🍌',
            apple: '🍎', cookie: '🍪', icecream: '🍦', candy: '🍬', watermelon: '🍉',
            toilet: '🚽', volcano: '🌋', castle: '🏰', house: '🏠', tree: '🌳', palm: '🌴',
            cactus: '🌵', flower: '🌸', sun: '☀️', moon: '🌙', cloud: '☁️', clouds: '☁️',
            rainbow: '🌈', lightning: '⚡', fire: '🔥', mountain: '⛰️', mountains: '⛰️',
            island: '🏝️', ufo: '🛸', rocket: '🚀', meteor: '☄️', planet: '🪐', star: '⭐',
            stars: '✨', crown: '👑', trophy: '🏆', diamond: '💎', chest: '🧰', gift: '🎁',
            balloon: '🎈', soccer: '⚽', basketball: '🏀', guitar: '🎸', car: '🏎️', truck: '🚚',
            train: '🚂', boat: '⛵', plane: '✈️', cube: '🧊', rubik: '🧊', heart: '❤️', bomb: '💣'
        };

        const COLOR_NAMES = {
            red: '#ef4444', blue: '#3b82f6', green: '#22c55e', purple: '#a855f7',
            pink: '#ec4899', yellow: '#eab308', orange: '#f97316', black: '#111827',
            white: '#ffffff', cyan: '#06b6d4', teal: '#14b8a6', gold: '#facc15',
            silver: '#cbd5e1', brown: '#92400e', lime: '#84cc16', magenta: '#d946ef'
        };
        const THEME_STYLE = {
            blank:   { top: '#0f172a', bot: '#1e293b', ground: '#334155', hazard: '💣', blank: true },
            sky:     { top: '#0284c7', bot: '#bae6fd', ground: '#22c55e', hazard: '💣' },
            space:   { top: '#070b1e', bot: '#312e81', ground: '#475569', hazard: '☄️' },
            candy:   { top: '#f472b6', bot: '#fdf2f8', ground: '#f9a8d4', hazard: '👾' },
            lava:    { top: '#7c2d12', bot: '#431407', ground: '#b91c1c', hazard: '🌋' },
            forest:  { top: '#14532d', bot: '#dcfce7', ground: '#166534', hazard: '🕷️' },
            ocean:   { top: '#0369a1', bot: '#0c4a6e', ground: '#ca8a04', hazard: '🦈' },
            desert:  { top: '#f59e0b', bot: '#fef3c7', ground: '#d97706', hazard: '🦂' },
            snow:    { top: '#38bdf8', bot: '#f0f9ff', ground: '#e2e8f0', hazard: '⛄' },
            night:   { top: '#020617', bot: '#1e1b4b', ground: '#1e293b', hazard: '👻' },
            rainbow: { top: '#ec4899', bot: '#38bdf8', ground: '#a855f7', hazard: '👾' },
            jungle:  { top: '#064e3b', bot: '#86efac', ground: '#15803d', hazard: '🐍' }
        };
        const ENEMY_ICON = {
            bomb: '', monster: '👾', ghost: '👻', dragon: '🐉', boss: '👹',
            alien: '👽', robot: '🤖', zombie: '🧟', spider: '🕷️',
            duck: '🦆', shark: '🦈', creeper: '🧨', skeleton: '💀', slime: '🟢',
            poop: '💩', frog: '🐸', dino: '🦖', wolf: '🐺', bat: '🦇',
            snake: '🐍', clown: '🤡', vampire: '🧛', pirate: '🏴‍☠️', custom: '👾'
        };
        const COLLECT_ICON = { coin: '🪙', star: '⭐', gem: '💎', heart: '❤️', boost: '⚡' };
        const WORD_NUMS = {
            a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5,
            six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20
        };
        const DEFAULT_CFG = {
            gameName: 'My Game', theme: 'blank', speed: 230, timer: 60,
            charName: 'Hero', charShape: 'cube', charColor: '#38bdf8', charAccessory: 'crown', charFace: 'happy',
            heroScale: 1.0, maxHearts: 3, weapon: 'none', gravity: false,
            doodleJump: false, jumpButton: false, shootButton: false,
            enemyChase: false, enemySpeed: 1.0, invincible: false, magnet: false
        };

        let cfg = Object.assign({}, DEFAULT_CFG);
        let active = false, paused = false, raf = null, lastTs = 0;
        let phase = 'design'; // design | play | gameover
        let best = readBestScore(BEST_KEY);
        // The built world — EMPTY at first (start with nothing!)
        let heroPlaced = false;
        let heroPos = { x: W / 2, y: H - 130 };
        let worldCoins = [];     // {x,y,kind:'coin'|'star'|'gem'|'heart'|'boost',phase}
        let worldHazards = [];   // {x,y,vx,vy,phase,kind,boss,hp,icon,label}
        let worldPlatforms = []; // {x,y,w,h,kind:'normal'|'bounce'|'moving'|'spring',vx}
        let worldPortals = [];   // {x,y,col}
        let worldChests = [];    // {x,y,opened,loot,phase}
        let worldBgProps = [];   // {x,y,kind,icon,label,scale}
        let commandLog = [];
        let undoStack = [];
        // Play-session copies
        let score = 0, hearts = 3, timeLeft = cfg.timer, animT = 0;
        let collected = 0, totalToCollect = 0, won = false, coinsAwarded = false;
        let player = { x: W / 2, y: H - 110, vy: 0, onGround: false, jumpsLeft: 2, r: 22, invuln: 0, dashCd: 0, dashT: 0, shootCd: 0, boostT: 0, portalCd: 0, facingX: 1, facingY: 0, moving: false };
        let playCoins = [], playHazards = [], playChests = [], playPlatforms = [], playBullets = [], sparks = [], popups = [];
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

        // Whitelist sanitizer — the safety wall. Unknown keys/values never survive.
        function sanitizeCfg(input, base) {
            const out = Object.assign({}, base || DEFAULT_CFG);
            if (!input || typeof input !== 'object') return out;
            if (typeof input.gameName === 'string' && input.gameName.trim()) out.gameName = input.gameName.trim().slice(0, 28);
            if (THEMES.includes(input.theme)) out.theme = input.theme;
            if (SHAPES.includes(input.charShape)) out.charShape = input.charShape;
            if (ACCESSORIES.includes(input.charAccessory)) out.charAccessory = input.charAccessory;
            if (FACES.includes(input.charFace)) out.charFace = input.charFace;
            if (WEAPONS.includes(input.weapon)) out.weapon = input.weapon;
            const sp = parseInt(input.speed, 10);
            if (Number.isFinite(sp)) out.speed = clamp(sp, 110, 420);
            const tm = parseInt(input.timer, 10);
            if (Number.isFinite(tm)) out.timer = clamp(tm, 10, 300);
            if (typeof input.charName === 'string' && input.charName.trim()) out.charName = input.charName.trim().slice(0, 18);
            if (typeof input.charColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(input.charColor.trim())) out.charColor = input.charColor.trim();
            const sc = Number(input.heroScale);
            if (Number.isFinite(sc)) out.heroScale = clamp(sc, 0.65, 1.75);
            const mh = parseInt(input.maxHearts, 10);
            if (Number.isFinite(mh)) out.maxHearts = clamp(mh, 1, 10);
            const esp = Number(input.enemySpeed);
            if (Number.isFinite(esp)) out.enemySpeed = clamp(esp, 0.35, 2.2);
            if (typeof input.gravity === 'boolean') out.gravity = input.gravity;
            if (typeof input.doodleJump === 'boolean') out.doodleJump = input.doodleJump;
            if (typeof input.jumpButton === 'boolean') out.jumpButton = input.jumpButton;
            if (typeof input.shootButton === 'boolean') out.shootButton = input.shootButton;
            if (typeof input.enemyChase === 'boolean') out.enemyChase = input.enemyChase;
            if (typeof input.invincible === 'boolean') out.invincible = input.invincible;
            if (typeof input.magnet === 'boolean') out.magnet = input.magnet;
            return out;
        }
        function sanitizeWorld(w) {
            const pos = (p, dx, dy) => ({
                x: clamp(Number(p && p.x) || dx, 24, W - 24),
                y: clamp(Number(p && p.y) || dy, 70, H - 24)
            });
            const coins = (w && Array.isArray(w.coins) ? w.coins : []).slice(0, 80).map((c, i) => {
                const p = pos(c, 100 + (i * 67) % (W - 200), 150 + (i * 53) % 200);
                const kind = COLLECT_KINDS.includes(c && c.kind) ? c.kind : 'coin';
                return { x: p.x, y: p.y, kind, phase: Number(c && c.phase) || 0 };
            });
            const hazards = (w && Array.isArray(w.hazards) ? w.hazards : []).slice(0, 25).map((hz, i) => {
                const p = pos(hz, 120 + (i * 89) % (W - 240), 140 + (i * 61) % 180);
                const kind = ENEMY_KINDS.includes(hz && hz.kind) ? hz.kind : 'bomb';
                const boss = !!(hz && (hz.boss || kind === 'boss'));
                return {
                    x: p.x, y: p.y,
                    vx: Number.isFinite(Number(hz && hz.vx)) ? Number(hz.vx) : 80,
                    vy: Number.isFinite(Number(hz && hz.vy)) ? Number(hz.vy) : 60,
                    phase: Number(hz && hz.phase) || 0,
                    kind, boss,
                    hp: clamp(parseInt(hz && hz.hp, 10) || (boss ? 5 : 1), 1, 20),
                    icon: (hz && typeof hz.icon === 'string' && hz.icon.length <= 6) ? hz.icon : (ENEMY_ICON[kind] || ''),
                    label: (hz && typeof hz.label === 'string') ? hz.label.slice(0, 20) : ''
                };
            });
            const platKinds = ['normal', 'bounce', 'moving', 'spring'];
            const platforms = (w && Array.isArray(w.platforms) ? w.platforms : []).slice(0, 18).map((pl, i) => ({
                x: clamp(Number(pl && pl.x) || (90 + (i * 140) % (W - 240)), 24, W - 110),
                y: clamp(Number(pl && pl.y) || (200 + (i % 3) * 68), 80, GROUND_Y - 36),
                w: clamp(Number(pl && pl.w) || 120, 60, 260),
                h: 18,
                kind: platKinds.includes(pl && pl.kind) ? pl.kind : 'normal',
                vx: Number.isFinite(Number(pl && pl.vx)) ? clamp(Number(pl.vx), -180, 180) : 0
            }));
            const portals = (w && Array.isArray(w.portals) ? w.portals : []).slice(0, 6).map((pt, i) => ({
                x: clamp(Number(pt && pt.x) || (i % 2 === 0 ? 90 : W - 90), 46, W - 46),
                y: clamp(Number(pt && pt.y) || (160 + (i * 70) % 180), 90, GROUND_Y - 40),
                col: (pt && typeof pt.col === 'string' && /^#[0-9a-fA-F]{6}$/.test(pt.col)) ? pt.col : (i % 2 === 0 ? '#38bdf8' : '#c084fc')
            }));
            const chests = (w && Array.isArray(w.chests) ? w.chests : []).slice(0, 14).map((ch, i) => {
                const p = pos(ch, 120 + (i * 117) % (W - 240), GROUND_Y - 26);
                return { x: p.x, y: p.y, opened: false, loot: (ch && typeof ch.loot === 'string') ? ch.loot : 'gold', phase: Number(ch && ch.phase) || 0 };
            });
            const bgProps = (w && Array.isArray(w.bgProps) ? w.bgProps : []).slice(0, 16).map((bp, i) => ({
                x: clamp(Number(bp && bp.x) || (W * 0.5 + ((i % 3) - 1) * 180), 40, W - 40),
                y: clamp(Number(bp && bp.y) || (135 + (i % 3) * 65), 60, GROUND_Y - 40),
                kind: (bp && typeof bp.kind === 'string') ? bp.kind.slice(0, 18) : 'custom',
                icon: (bp && typeof bp.icon === 'string' && bp.icon.length <= 6) ? bp.icon : '✨',
                label: (bp && typeof bp.label === 'string') ? bp.label.slice(0, 20) : '',
                scale: clamp(Number(bp && bp.scale) || 1.0, 0.5, 2.2)
            }));
            return {
                heroPlaced: !!(w && w.heroPlaced),
                heroPos: pos(w && w.heroPos, W / 2, H - 130),
                coins, hazards, platforms, portals, chests, bgProps
            };
        }
        function snapshotState() {
            return JSON.parse(JSON.stringify({
                cfg, heroPlaced, heroPos, worldCoins, worldHazards, worldPlatforms, worldPortals, worldChests, worldBgProps
            }));
        }
        function pushUndo() {
            undoStack.push(snapshotState());
            if (undoStack.length > 25) undoStack.shift();
        }
        function restoreSnapshot(snap) {
            if (!snap) return false;
            cfg = sanitizeCfg(snap.cfg, DEFAULT_CFG);
            const w = sanitizeWorld({
                heroPlaced: snap.heroPlaced, heroPos: snap.heroPos,
                coins: snap.worldCoins, hazards: snap.worldHazards,
                platforms: snap.worldPlatforms, portals: snap.worldPortals,
                chests: snap.worldChests, bgProps: snap.worldBgProps
            });
            heroPlaced = w.heroPlaced; heroPos = w.heroPos;
            worldCoins = w.coins; worldHazards = w.hazards;
            worldPlatforms = w.platforms; worldPortals = w.portals;
            worldChests = w.chests; worldBgProps = w.bgProps;
            return true;
        }
        function saveConfig(silent) {
            const data = {
                cfg,
                world: { heroPlaced, heroPos, coins: worldCoins, hazards: worldHazards, platforms: worldPlatforms, portals: worldPortals, chests: worldChests, bgProps: worldBgProps }
            };
            try { localStorage.setItem(CONFIG_KEY, JSON.stringify(data)); } catch (_) {}
            if (!silent) logCmdOnly(`💾 Saved “${cfg.gameName}” on this device!`);
            return data;
        }
        function loadConfig() {
            try {
                const raw = localStorage.getItem(CONFIG_KEY);
                if (raw) {
                    const data = JSON.parse(raw);
                    cfg = sanitizeCfg(data && data.cfg ? data.cfg : data, DEFAULT_CFG);
                    const w = sanitizeWorld(data && data.world ? data.world : null);
                    heroPlaced = w.heroPlaced; heroPos = w.heroPos;
                    worldCoins = w.coins; worldHazards = w.hazards;
                    worldPlatforms = w.platforms; worldPortals = w.portals;
                    worldChests = w.chests; worldBgProps = w.bgProps;
                }
            } catch (_) {}
            return cfg;
        }
        function resetWorld() {
            cfg = Object.assign({}, DEFAULT_CFG);
            heroPlaced = false;
            heroPos = { x: W / 2, y: H - 130 };
            worldCoins = []; worldHazards = []; worldPlatforms = []; worldPortals = []; worldChests = []; worldBgProps = [];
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
            if (commandLog.length > 50) commandLog.shift();
            renderLog();
        }
        function updateHud(msg) {
            setElText('mygame-score', Math.floor(score));
            const modeTag = cfg.gravity ? '🦘 Platformer' : (cfg.weapon !== 'none' ? `🔫 ${cfg.weapon}` : (cfg.theme === 'blank' ? '🌌 Blank' : `🎨 ${cfg.theme}`));
            setElText('mygame-level', `${modeTag} • ⏱${cfg.timer}s`);
            setElText('mygame-hp', cfg.invincible ? '🛡️∞' : `❤️×${phase === 'play' ? hearts : cfg.maxHearts}`);
            setElText('mygame-best', best);
            if (msg !== undefined) setElText('mygame-status', msg);
        }

        // ---------------- Spawning world pieces ----------------
        function spawnCoin(kind) {
            if (worldCoins.length >= 80) return false;
            for (let tries = 0; tries < 22; tries++) {
                const x = 50 + Math.random() * (W - 100);
                const y = 92 + Math.random() * (GROUND_Y - 126);
                const clearOfCoins = worldCoins.every(c => Math.hypot(x - c.x, y - c.y) > 34);
                if (clearOfCoins && (!heroPlaced || Math.hypot(x - heroPos.x, y - heroPos.y) > 76)) {
                    worldCoins.push({ x, y, kind: COLLECT_KINDS.includes(kind) ? kind : 'coin', phase: Math.random() * 7 });
                    return true;
                }
            }
            worldCoins.push({ x: 90 + Math.random() * (W - 180), y: 145 + Math.random() * 140, kind: COLLECT_KINDS.includes(kind) ? kind : 'coin', phase: 0 });
            return true;
        }
        function spawnHazard(kind, isBoss, customIcon, customLabel) {
            if (worldHazards.length >= 25) return false;
            const k = ENEMY_KINDS.includes(kind) ? kind : (isBoss ? 'boss' : (customIcon || customLabel ? 'custom' : 'bomb'));
            const boss = !!(isBoss || k === 'boss');
            const ang = Math.random() * Math.PI * 2;
            const spd = boss ? 55 : (70 + Math.random() * 55);
            let x = 100 + Math.random() * (W - 200);
            let y = 105 + Math.random() * 185;
            if (heroPlaced && Math.hypot(x - heroPos.x, y - heroPos.y) < 110) {
                x = heroPos.x < W / 2 ? W - 120 : 120;
            }
            worldHazards.push({
                x, y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd * 0.85,
                phase: Math.random() * 7,
                kind: k, boss, hp: boss ? 5 : 1,
                icon: customIcon || ENEMY_ICON[k] || '',
                label: customLabel || ''
            });
            return true;
        }
        function spawnPlatform(kind) {
            if (worldPlatforms.length >= 18) return false;
            const idx = worldPlatforms.length;
            const pKind = kind || (cfg.doodleJump ? 'bounce' : 'normal');
            const row = idx % 5;
            const x = clamp(55 + ((idx * 179 + 60) % (W - 200)), 36, W - 140);
            const y = cfg.doodleJump
                ? clamp(GROUND_Y - 56 - idx * 48, 86, GROUND_Y - 46)
                : (GROUND_Y - 78 - (row % 3) * 72);
            worldPlatforms.push({
                x, y,
                w: cfg.doodleJump ? 108 : 130,
                h: 18,
                kind: pKind,
                vx: pKind === 'moving' ? (idx % 2 === 0 ? 75 : -75) : 0
            });
            return true;
        }
        function spawnDoodleJumpPlatforms() {
            cfg.doodleJump = true;
            cfg.gravity = true;
            worldPlatforms = [];
            const layout = [
                { x: W / 2 - 58, y: GROUND_Y - 58, kind: 'bounce' },
                { x: 130,        y: GROUND_Y - 110, kind: 'bounce' },
                { x: W - 245,    y: GROUND_Y - 158, kind: 'spring' },
                { x: W / 2 - 60, y: GROUND_Y - 210, kind: 'moving' },
                { x: 115,        y: GROUND_Y - 262, kind: 'bounce' },
                { x: W - 235,    y: GROUND_Y - 310, kind: 'spring' },
                { x: W / 2 - 54, y: GROUND_Y - 355, kind: 'moving' }
            ];
            for (const p of layout) {
                worldPlatforms.push({
                    x: p.x, y: p.y, w: 112, h: 18,
                    kind: p.kind, vx: p.kind === 'moving' ? 88 : 0
                });
            }
        }
        function spawnChest() {
            if (worldChests.length >= 14) return false;
            const loots = ['gold', 'gems', 'hearts', 'boost'];
            const idx = worldChests.length;
            let x = clamp(90 + ((idx * 157 + 70) % (W - 180)), 56, W - 56);
            let y = cfg.gravity ? (GROUND_Y - 26) : clamp(135 + ((idx * 83) % (GROUND_Y - 190)), 96, GROUND_Y - 34);
            if (heroPlaced && Math.hypot(x - heroPos.x, y - heroPos.y) < 76) {
                x = heroPos.x < W / 2 ? clamp(heroPos.x + 150, 56, W - 56) : clamp(heroPos.x - 150, 56, W - 56);
            }
            worldChests.push({ x, y, opened: false, loot: loots[idx % loots.length], phase: Math.random() * 6 });
            return true;
        }
        function spawnBgProp(kind, icon, label, scale) {
            if (worldBgProps.length >= 16) worldBgProps.shift();
            const idx = worldBgProps.length;
            const slots = [
                { x: W * 0.5, y: 185 }, { x: W * 0.24, y: 155 }, { x: W * 0.76, y: 155 },
                { x: W * 0.36, y: 245 }, { x: W * 0.64, y: 245 }, { x: W * 0.16, y: 255 }, { x: W * 0.84, y: 255 }
            ];
            const sl = slots[idx % slots.length];
            worldBgProps.push({
                x: sl.x, y: sl.y,
                kind: String(kind || 'custom').slice(0, 18),
                icon: icon || THING_EMOJIS[kind] || '✨',
                label: String(label || kind || '').slice(0, 20),
                scale: clamp(scale || 1.25, 0.7, 2.1)
            });
            return true;
        }
        function spawnPortalPair() {
            if (worldPortals.length >= 6) return false;
            const idx = worldPortals.length;
            worldPortals.push({
                x: idx % 2 === 0 ? 78 : W - 78,
                y: clamp(140 + Math.floor(idx / 2) * 110, 95, GROUND_Y - 50),
                col: idx % 2 === 0 ? '#38bdf8' : '#c084fc'
            });
            if (worldPortals.length % 2 === 1 && worldPortals.length < 6) {
                worldPortals.push({
                    x: W - 78,
                    y: clamp(140 + Math.floor(idx / 2) * 110, 95, GROUND_Y - 50),
                    col: '#c084fc'
                });
            }
            return true;
        }
        function spawnSparks(x, y, col, count) {
            for (let i = 0; i < (count || 10); i++) {
                const a = Math.random() * Math.PI * 2;
                const sp = 50 + Math.random() * 140;
                sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, col, life: 0.45 });
            }
        }

        // ---------------- Natural Language Helpers (Safe Whitelist + Typo Tolerance) ----------------
        function editDist1(a, b) {
            if (a === b) return 0;
            if (Math.abs(a.length - b.length) > 1) return 2;
            // Allow single adjacent transposition (e.g., "cions" -> "coins", "dragno" -> "dragon")
            if (a.length === b.length) {
                let diffs = [];
                for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) diffs.push(k);
                if (diffs.length === 1) return 1;
                if (diffs.length === 2 && diffs[1] === diffs[0] + 1 && a[diffs[0]] === b[diffs[1]] && a[diffs[1]] === b[diffs[0]]) return 1;
                return 2;
            }
            let i = 0, j = 0, diff = 0;
            while (i < a.length && j < b.length) {
                if (a[i] === b[j]) { i++; j++; continue; }
                diff++;
                if (diff > 1) return 2;
                if (a.length > b.length) i++;
                else j++;
            }
            if (i < a.length || j < b.length) diff++;
            return diff;
        }
        const VOCAB_SYNONYMS = {
            // shapes
            kitty: 'cat', kitten: 'cat', puppy: 'dog', doggy: 'dog', bot: 'robot', mech: 'robot',
            dinosaur: 'dino', trex: 'dino', spaceship: 'rocket', ship: 'rocket', ufo: 'alien',
            spooky: 'ghost', pony: 'unicorn', horse: 'unicorn', racecar: 'car', truck: 'car',
            box: 'cube', square: 'cube', ball: 'circle', orb: 'circle',
            // themes
            underwater: 'ocean', sea: 'ocean', water: 'ocean', beach: 'desert', sand: 'desert',
            winter: 'snow', ice: 'snow', icy: 'snow', arctic: 'snow', volcano: 'lava', fire: 'lava',
            city: 'night', dark: 'night', midnight: 'night', woods: 'forest', trees: 'forest',
            galaxy: 'space', stars: 'stars', clouds: 'sky', sunny: 'sky',
            // accessories
            sunglasses: 'glasses', shades: 'glasses', blade: 'sword', saber: 'sword',
            cloak: 'cape', cap: 'hat', wizardhat: 'hat', angel: 'halo',
            // pieces / enemies
            baddie: 'enemy', baddies: 'enemies', badguy: 'enemy', badguys: 'enemies',
            villain: 'enemy', villains: 'enemies', spike: 'enemy', spikes: 'enemies',
            monsters: 'monster', ghosts: 'ghost', dragons: 'dragon', bosses: 'boss',
            aliens: 'alien', robots: 'robot', zombies: 'zombie', spiders: 'spider',
            ducks: 'duck', sharks: 'shark', creepers: 'creeper', skeletons: 'skeleton',
            slimes: 'slime', frogs: 'frog', wolves: 'wolf', bats: 'bat', snakes: 'snake',
            clowns: 'clown', vampires: 'vampire', pirates: 'pirate', penguins: 'penguin',
            pandas: 'panda', bunnies: 'bunny', rabbits: 'bunny', foxes: 'fox',
            chests: 'chest', treasure: 'chest', treasures: 'chest', loot: 'chest',
            gems: 'gem', diamond: 'gem', diamonds: 'gem', jewel: 'gem', jewels: 'gem',
            powerup: 'boost', powerups: 'boost', lightning: 'boost',
            platforms: 'platform', wall: 'platform', walls: 'platform', block: 'platform', blocks: 'platform',
            portals: 'portal', teleporter: 'portal',
            // weapons / mechanics
            lasers: 'laser', lazer: 'laser', lazers: 'laser', blaster: 'laser', gun: 'laser', shoot: 'shoot', shooter: 'shoot',
            fireballs: 'fireball', flame: 'fireball', flames: 'fireball',
            platformer: 'gravity', jumping: 'gravity', bounce: 'gravity',
            lives: 'hearts', life: 'hearts', health: 'hearts', hp: 'hearts',
            // common short typos
            cions: 'coins', cion: 'coin', heros: 'hero', robt: 'robot', spedd: 'speed',
            harts: 'hearts', hart: 'heart', enimy: 'enemy', enimies: 'enemies',
            dragno: 'dragon', firball: 'fireball', firballs: 'fireball',
            purpel: 'purple', gren: 'green', yelow: 'yellow', orang: 'orange',
            tresure: 'chest', chets: 'chest', backgound: 'background', bakground: 'background',
            doodel: 'doodle', charater: 'hero', charcter: 'hero',
            // verbs / adjectives
            bigger: 'big', huge: 'giant', enormous: 'giant', mega: 'giant',
            smaller: 'small', tiny: 'small', mini: 'small', little: 'small',
            superfast: 'turbo', quicker: 'faster', quick: 'fast',
            follow: 'chase', chasing: 'chase', hunt: 'chase',
            world: 'theme', map: 'theme', backdrop: 'background',
            colour: 'color', paint: 'color',
            character: 'hero', player: 'hero', guy: 'hero', avatar: 'hero',
            godmode: 'invincible', immortal: 'invincible',
            secs: 'seconds', sec: 'seconds', mins: 'minutes', min: 'minutes'
        };
        const FUZZY_WORDS = [
            ...THEMES, ...SHAPES, ...ACCESSORIES, ...FACES, ...WEAPONS, ...ENEMY_KINDS,
            ...Object.keys(COLOR_NAMES), ...Object.keys(THING_EMOJIS),
            'hero', 'coin', 'coins', 'star', 'stars', 'gem', 'heart', 'hearts', 'boost',
            'chest', 'button', 'buttons', 'jump', 'doodle', 'background',
            'enemy', 'enemies', 'hazard', 'hazards', 'platform', 'portal', 'magnet',
            'theme', 'speed', 'fast', 'faster', 'slow', 'slower', 'normal', 'turbo',
            'timer', 'minutes', 'seconds', 'color', 'name', 'title', 'rename',
            'move', 'left', 'right', 'up', 'down', 'remove', 'clear', 'delete',
            'play', 'start', 'save', 'reset', 'undo', 'help', 'shoot', 'gravity',
            'fly', 'chase', 'giant', 'small', 'invincible', 'peaceful', 'size'
        ];
        const NO_FUZZY_WORDS = new Set([
            'game', 'games', 'make', 'made', 'have', 'give', 'take', 'want', 'with', 'some', 'more',
            'less', 'like', 'good', 'nice', 'into', 'from', 'that', 'this', 'here', 'there', 'when',
            'then', 'also', 'just', 'very', 'please', 'build', 'create', 'place', 'change', 'turn',
            'mode', 'time', 'back', 'stop', 'done', 'best', 'epic', 'awesome', 'super', 'really',
            'where', 'what', 'could', 'would', 'should', 'evil', 'other', 'every', 'website', 'site'
        ]);
        function normalizeWord(rawWord) {
            const w = rawWord.toLowerCase().replace(/^[^a-z0-9#]+|[^a-z0-9]+$/g, '');
            if (!w) return '';
            if (/^#[0-9a-f]{6}$/.test(w) || /^\d+$/.test(w) || /^x\d+$/.test(w)) return w;
            if (VOCAB_SYNONYMS[w]) return VOCAB_SYNONYMS[w];
            if (FUZZY_WORDS.includes(w) || WORD_NUMS[w] !== undefined || NO_FUZZY_WORDS.has(w)) return w;
            if (w.length >= 5) {
                for (const target of FUZZY_WORDS) {
                    if (target.length >= 5 && editDist1(w, target) === 1) return target;
                }
            }
            return w;
        }
        function isDangerousCommand(lower) {
            return /(delete|destroy|hack|erase|wipe|change|edit|break|drop)\s+(the\s+)?(website|site|server|database|other\s+games|code|page|html|browser|computer)|<\s*script|javascript:|eval\s*\(|document\.|window\.|localstorage\./i.test(lower);
        }

        // Split natural sentences like "make a red cat with a crown and 5 coins, add 2 monsters in space, and play"
        function splitNaturalClauses(text) {
            const topParts = text.split(/[;!\n]+|\.(?=\s|$)/).map(s => s.trim()).filter(Boolean);
            const out = [];
            for (const part of topParts) {
                // Split on commas or ", and " or " and then " or " then " or " also " or " and "
                // EXCEPT keep "name X" / "title X" intact
                if (/^(?:rename|hero\s+name|game\s+name|call\s+(?:it|the\s+game|hero)|title)\b/i.test(part)) {
                    out.push(part);
                    continue;
                }
                const sub = part.split(/\s*,\s*(?:and\s+|then\s+|also\s+)?|\s+(?:and\s+then|then|and\s+also|also|plus)\s+|\s+and\s+/i)
                    .map(s => s.trim()).filter(Boolean);
                for (const s of sub) out.push(s);
            }
            return out;
        }

        // Auto-build a complete themed playable game when the user asks "make me a cool space game" / "surprise me"
        function autoBuildFullGame(tokens, rawText) {
            pushUndo();
            const wantedTheme = tokens.find(t => THEMES.includes(t) && t !== 'blank');
            const themesPool = ['space', 'lava', 'candy', 'forest', 'ocean', 'night', 'rainbow', 'snow', 'sky', 'jungle'];
            cfg.theme = wantedTheme || themesPool[Math.floor(Math.random() * themesPool.length)];
            const wantedShape = tokens.find(t => SHAPES.includes(t));
            const shapeByTheme = {
                space: 'rocket', lava: 'dragon', candy: 'unicorn', forest: 'cat',
                ocean: 'circle', night: 'ninja', rainbow: 'star', snow: 'dino',
                sky: 'cat', desert: 'car', jungle: 'dino'
            };
            cfg.charShape = wantedShape || shapeByTheme[cfg.theme] || 'cat';
            const colTok = tokens.find(t => COLOR_NAMES[t]);
            cfg.charColor = colTok ? COLOR_NAMES[colTok] : (cfg.theme === 'lava' ? '#ef4444' : cfg.theme === 'candy' ? '#ec4899' : '#38bdf8');
            cfg.charAccessory = tokens.find(t => ACCESSORIES.includes(t) && t !== 'none') || (cfg.charShape === 'dragon' ? 'wings' : 'crown');
            cfg.gravity = tokens.includes('gravity');
            cfg.weapon = tokens.includes('fireball') ? 'fireball' : (tokens.includes('laser') || tokens.includes('shoot') || cfg.theme === 'space' ? 'laser' : (cfg.charShape === 'dragon' ? 'fireball' : 'none'));
            cfg.maxHearts = 5;
            cfg.timer = 90;
            cfg.speed = 260;
            cfg.gameName = `${cfg.theme[0].toUpperCase() + cfg.theme.slice(1)} ${cfg.charShape[0].toUpperCase() + cfg.charShape.slice(1)}`;
            heroPlaced = true;
            heroPos = { x: W / 2, y: GROUND_Y - 56 };
            worldCoins = []; worldHazards = []; worldPlatforms = []; worldPortals = [];
            for (let i = 0; i < 6; i++) spawnCoin('coin');
            for (let i = 0; i < 2; i++) spawnCoin('star');
            spawnCoin('gem');
            const enemyKind = tokens.find(t => ENEMY_KINDS.includes(t)) || (cfg.theme === 'night' ? 'ghost' : cfg.theme === 'space' ? 'alien' : cfg.theme === 'lava' ? 'dragon' : 'monster');
            const hasBoss = tokens.includes('boss');
            for (let i = 0; i < (hasBoss ? 2 : 3); i++) spawnHazard(enemyKind, false);
            if (hasBoss) spawnHazard('boss', true);
            if (cfg.gravity) { for (let i = 0; i < 4; i++) spawnPlatform(); }
            saveConfig(true);
            void rawText;
            return `✨ Built “${cfg.gameName}” (${cfg.theme} world, ${cfg.charShape} hero, 9 collectibles, ${worldHazards.length} enemies${cfg.weapon !== 'none' ? ', ' + cfg.weapon + ' blaster' : ''}${cfg.gravity ? ', platformer jumps' : ''})! Press ▶ PLAY or type play!`;
        }

        // ---------------- THE NATURAL-LANGUAGE COMMAND PARSER (whitelist only) ----------------
        function runCommand(raw) {
            const text = String(raw == null ? '' : raw).trim();
            if (!text) return false;
            const lowerAll = text.toLowerCase();
            const say = (msg, ok) => {
                commandLog.push({ text: `▸ ${text} → ${msg}`, ok: !!ok });
                if (commandLog.length > 50) commandLog.shift();
                renderLog();
                updateHud(msg);
                if (phase === 'design') draw();
                return !!ok;
            };

            // 1. Absolute safety wall (cannot touch website, other games, or execute code)
            if (isDangerousCommand(lowerAll)) {
                return say('🛡️ Nice try! Commands can only build YOUR game — never change the website or other games.', false);
            }

            // 2. Explicit single-word / full-sentence meta commands before splitting
            if (/^(help|commands|\?|what can i (say|type|do))/.test(lowerAll)) {
                return say('💬 Talk naturally! Examples: "make me a red dragon with wings and a crown in lava with 6 coins, 2 ghosts, and shoot fireballs" • "add 5 stars" • "make a cool space game" • "platformer mode" • "give me 5 hearts" • "add a boss" • "undo" • "save" • "play" • "reset"', true);
            }
            if (/^(undo|go back|oops|take that back)$/.test(lowerAll)) {
                if (!undoStack.length) return say('↩️ Nothing to undo yet!', false);
                restoreSnapshot(undoStack.pop());
                return say('↩️ Undid your last change!', true);
            }
            if (/^(reset|clear all|clear everything|start over|new game|blank|erase everything|delete everything)$/.test(lowerAll)) {
                pushUndo();
                resetWorld();
                return say('🌌 Blank again — nothing here. Just tell me what to build!', true);
            }

            // 3. Split multi-clause conversational input into clauses
            const clauses = splitNaturalClauses(text);
            if (clauses.length > 1) {
                const results = [];
                let anyOk = false;
                let anyBad = false;
                for (const cl of clauses) {
                    const r = executeClause(cl, true);
                    if (r.ok) { anyOk = true; results.push(r.msg); }
                    else { anyBad = true; }
                }
                if (anyOk) {
                    const joined = results.join(' • ');
                    return say(joined, !anyBad || results.length >= 2);
                }
                return say(`🤔 I didn't understand “${text}”. Try: "make a red cat with 5 coins in space" or "add hero cat"`, false);
            }
            const single = executeClause(clauses[0] || text, false);
            return say(single.msg, single.ok);
        }

        // Executes ONE clause (which itself can combine hero + color + accessory + theme + count!)
        function executeClause(clauseText, isPartOfMulti) {
            const text = String(clauseText || '').trim();
            const lower = text.toLowerCase();
            const rawWords = text.split(/\s+/).filter(Boolean);
            const rawLower = rawWords.map(w => w.toLowerCase().replace(/^[^a-z0-9#]+|[^a-z0-9]+$/g, '')).filter(Boolean);
            const tokens = rawWords.map(normalizeWord).filter(Boolean);
            const has = (...ws) => ws.some(w => tokens.includes(w) || rawLower.includes(w));

            const extractCount = (fallback) => {
                const xTok = tokens.map(t => t.match(/^x(\d+)$/)).find(Boolean);
                if (xTok) return clamp(parseInt(xTok[1], 10) || 1, 1, 20);
                const numTok = tokens.find(t => /^\d+$/.test(t));
                if (numTok) return clamp(parseInt(numTok, 10) || 1, 1, 20);
                const wNum = tokens.find(t => WORD_NUMS[t] !== undefined && t !== 'a' && t !== 'an');
                if (wNum) return clamp(WORD_NUMS[wNum], 1, 20);
                return fallback !== undefined ? fallback : 1;
            };

            // Whole-game builder ("make a cool space platformer game", "build me a dragon boss game", "surprise me")
            if (/surprise me|random game|auto build|(?:make|build|create|give me)\s+(?:me\s+)?(?:a\s+|an\s+)?(?:(?:[a-z]+\s+){0,5})?game\b/i.test(lower) && !has('name', 'title', 'save', 'start', 'play', 'reset', 'new')) {
                return { ok: true, msg: autoBuildFullGame(tokens, text) };
            }

            // Play / Start
            if (lower === 'play' || lower === 'start' || lower === 'start game' || lower === 'run' || lower === 'go' || lower === 'begin' ||
                has('play') || /\b(start the game|start playing|let me play|lets play|let's play|test it|try it)\b/.test(lower)) {
                if (!heroPlaced) return { ok: false, msg: '🧍 Add a hero first! Try: add hero cat' };
                startPlay();
                return { ok: true, msg: `▶ Playing “${cfg.gameName}”!` };
            }

            // Save
            if (lower === 'save' || /\bsave(\s+my|\s+the)?\s+game\b/.test(lower) || lower === 'save it') {
                saveConfig(true);
                return { ok: true, msg: '💾 Saved your game on this device!' };
            }

            // Rename game / title
            if (/\b(game\s+name|title|call\s+the\s+game|name\s+the\s+game|rename\s+the\s+game)\b/i.test(lower)) {
                const m = text.match(/(?:game\s+name|title|call\s+the\s+game|name\s+the\s+game|rename\s+the\s+game)\s+(?:to\s+|is\s+)?(.+)/i);
                const nm = m ? m[1].replace(/^["'“]|["'”]$/g, '').trim().slice(0, 28) : '';
                if (nm) { pushUndo(); cfg.gameName = nm; return { ok: true, msg: `🏷️ Game titled “${nm}”!` }; }
            }

            // Rename hero
            if ((lower.startsWith('rename') || has('name') || /\bcall\s+(?:me|hero|him|her|it)\b/.test(lower)) && !/\bgame\s+name\b/.test(lower)) {
                const m = text.match(/(?:hero\s+name|rename(?:\s+hero)?|name(?:\s+hero|\s+me)?|call\s+(?:me|hero|him|her|it))\s+(?:to\s+|is\s+)?(.+)/i);
                let nm = m ? m[1].replace(/^["'“]|["'”]$/g, '').trim().slice(0, 16) : '';
                if (!nm) {
                    const ni = rawWords.findIndex(w => w.toLowerCase() === 'name');
                    if (ni >= 0) nm = rawWords.slice(ni + 1).join(' ').trim().slice(0, 16);
                }
                if (nm) {
                    pushUndo();
                    cfg.charName = nm;
                    if (!heroPlaced) heroPlaced = true;
                    return { ok: true, msg: `✨ Hero named ${nm}!` };
                }
                return { ok: false, msg: '✨ Try: hero name Rex' };
            }

            // Remove / Clear / Delete specific pieces
            if (has('remove', 'clear', 'delete', 'erase') && !/\bwebsite\b/.test(lower)) {
                pushUndo();
                const all = has('all', 'every', 'coins', 'stars', 'enemies', 'hazards', 'monsters', 'ghosts', 'platforms', 'portals', 'gems', 'chests', 'background');
                if (has('button', 'buttons') && has('jump')) { cfg.jumpButton = false; return { ok: true, msg: '🦘 Jump button removed!' }; }
                if (has('button', 'buttons') && has('shoot')) { cfg.shootButton = false; return { ok: true, msg: '🔥 Shoot button removed!' }; }
                if (has('chest')) {
                    if (all || rawLower.includes('chests')) worldChests = [];
                    else worldChests.pop();
                    return { ok: true, msg: '🧰 Treasure chests removed!' };
                }
                if (has('background')) {
                    worldBgProps = [];
                    if (cfg.theme !== 'blank' && !rawLower.some(w => THING_EMOJIS[w])) cfg.theme = 'blank';
                    return { ok: true, msg: '🖼️ Background cleared!' };
                }
                if (has('coin', 'coins')) {
                    if (all || rawLower.includes('coins')) worldCoins = worldCoins.filter(c => c.kind !== 'coin');
                    else worldCoins.pop();
                    return { ok: true, msg: '🪙 Coins removed!' };
                }
                if (has('star', 'stars')) {
                    if (all || rawLower.includes('stars')) worldCoins = worldCoins.filter(c => c.kind !== 'star');
                    else { const i = worldCoins.map(c => c.kind).lastIndexOf('star'); if (i >= 0) worldCoins.splice(i, 1); }
                    return { ok: true, msg: '⭐ Stars removed!' };
                }
                if (has('gem')) {
                    worldCoins = worldCoins.filter(c => c.kind !== 'gem');
                    return { ok: true, msg: '💎 Gems removed!' };
                }
                if (has('enemy', 'enemies', 'hazard', 'hazards', ...ENEMY_KINDS)) {
                    if (all || rawLower.includes('enemies') || rawLower.includes('hazards')) worldHazards = [];
                    else worldHazards.pop();
                    return { ok: true, msg: '💣 Enemies removed!' };
                }
                if (has('platform') || has('doodle')) { worldPlatforms = []; cfg.doodleJump = false; return { ok: true, msg: '🧱 Platforms cleared!' }; }
                if (has('portal')) { worldPortals = []; return { ok: true, msg: '🌀 Portals cleared!' }; }
                if (has('weapon', 'laser', 'fireball', 'shoot')) { cfg.weapon = 'none'; cfg.shootButton = false; return { ok: true, msg: '🔫 Blaster removed!' }; }
                if (has('gravity')) { cfg.gravity = false; cfg.doodleJump = false; return { ok: true, msg: '🪶 Gravity OFF (free movement)!' }; }
                if (has('accessory', ...ACCESSORIES)) { cfg.charAccessory = 'none'; return { ok: true, msg: '👑 Accessory removed!' }; }
                if (has('hero')) {
                    heroPlaced = false;
                    if (phase === 'play') phase = 'design';
                    return { ok: true, msg: '🧍 Character deleted!' };
                }
                undoStack.pop();
                return { ok: false, msg: '🗑️ Try: delete the character • remove coin • clear enemies • clear background' };
            }

            // Check explicit bad theme request ("theme evil") before compound parsing!
            const themeTok = tokens.find(t => THEMES.includes(t));
            if ((rawLower[0] === 'theme' || lower.startsWith('set theme')) && !themeTok) {
                return { ok: false, msg: `🎨 Themes: ${THEMES.join(', ')} — try: theme space` };
            }

            // Now apply ALL recognized attributes/pieces inside this single clause!
            // Example: "make me a giant red dragon with wings in lava" applies shape + color + size + accessory + theme all at once!
            const changes = [];
            const snapBefore = snapshotState();

            // 0) Custom background props! ("i want a poop in the background", "put a volcano in the background", "background ducks")
            const mentionsBg = has('background') || /\b(in|on|as)\s+the\s+background\b|\bbehind\b/.test(lower);
            let handledAsBgProp = false;
            if (mentionsBg) {
                const bgStop = new Set(['i', 'want', 'wanted', 'would', 'like', 'a', 'an', 'the', 'to', 'be', 'in', 'on', 'as', 'put', 'add', 'make', 'have', 'with', 'some', 'my', 'type', 'of', 'any', 'background', 'backdrop', 'theme', 'behind', 'please', 'giant', 'big', 'small', 'cute', 'funny', 'cool', 'there', 'will']);
                const bgThingTok = rawLower.find(w => THING_EMOJIS[w] && !THEMES.includes(w))
                    || tokens.find(t => THING_EMOJIS[t] && !THEMES.includes(t))
                    || rawLower.find(w => w.length >= 3 && /^[a-z]+$/.test(w) && !bgStop.has(w) && !THEMES.includes(w) && !WORD_NUMS[w]);
                if (bgThingTok) {
                    const countBg = clamp(extractCount(1), 1, 6);
                    const icon = THING_EMOJIS[bgThingTok] || THING_EMOJIS[normalizeWord(bgThingTok)] || '🖼️';
                    const pretty = bgThingTok[0].toUpperCase() + bgThingTok.slice(1);
                    const scale = has('giant', 'big') ? 1.75 : (has('small') ? 0.9 : 1.35);
                    for (let i = 0; i < countBg; i++) spawnBgProp(bgThingTok, icon, pretty, scale);
                    changes.push(`${icon} Added ${countBg > 1 ? countBg + ' ' : ''}${pretty} in the background`);
                    handledAsBgProp = true;
                } else if (themeTok) {
                    cfg.theme = themeTok;
                    changes.push(`🌈 Background → ${themeTok}`);
                    handledAsBgProp = true;
                }
            }

            // A) Theme (explicit or "in space" / "in lava" / "sky world")
            if (!handledAsBgProp && themeTok && (has('theme', 'in', 'into', 'make', 'set', 'change', 'turn') || tokens.length === 1)) {
                cfg.theme = themeTok;
                changes.push(`🌈 Theme → ${themeTok}`);
            }

            // A2) Jump Button / Shoot Button ("add a jump button", "add shoot button")
            if (has('button', 'buttons') && has('jump', 'gravity')) {
                cfg.jumpButton = true;
                cfg.gravity = true;
                changes.push('🦘 Added on-screen JUMP button (tap/click to jump!)');
            }
            if (has('button', 'buttons') && has('shoot', 'laser', 'fireball')) {
                cfg.shootButton = true;
                if (cfg.weapon === 'none') cfg.weapon = has('fireball') ? 'fireball' : 'laser';
                changes.push('🔥 Added on-screen SHOOT button!');
            }

            // A3) Doodle Jump Platforms ("add platforms like in doodle jump", "doodle jump", "bouncy platforms")
            const wantsDoodle = has('doodle') || /\bdoodle\s*jump\b|\bbounc(?:y|ing)\s+platforms?\b|\bjump\s+platforms?\b/.test(lower);
            if (wantsDoodle) {
                spawnDoodleJumpPlatforms();
                changes.push('🪜 Added Doodle Jump bouncy & moving platforms! (Auto-bounce + screen wrap)');
            }

            // B) Timer ("timer 90", "set timer to 2 minutes", "make it 120 seconds")
            if (has('timer', 'minutes', 'seconds') && !has('enemy', 'enemies', 'coin', 'coins')) {
                const nRaw = parseInt((tokens.find(t => /^\d+$/.test(t)) || ''), 10);
                const wRaw = tokens.find(t => WORD_NUMS[t] !== undefined && t !== 'a' && t !== 'an');
                const baseNum = Number.isFinite(nRaw) ? nRaw : (wRaw ? WORD_NUMS[wRaw] : NaN);
                const isMin = has('minutes') || rawLower.includes('minute');
                const n = (Number.isFinite(baseNum) && isMin) ? baseNum * 60 : baseNum;
                if (Number.isFinite(n) && n >= 10 && n <= 300) {
                    cfg.timer = n;
                    changes.push(`⏱️ Timer → ${n}s`);
                } else if (has('timer')) {
                    return { ok: false, msg: '⏱️ Try: timer 90 — or: set timer to 2 minutes (10–300s)' };
                }
            }

            // C) Speed (hero speed vs enemy speed)
            if (has('speed', 'fast', 'faster', 'slow', 'slower', 'turbo', 'normal')) {
                const forEnemy = has('enemy', 'enemies', 'hazard', 'hazards', ...ENEMY_KINDS);
                if (forEnemy) {
                    if (has('fast', 'faster', 'turbo')) { cfg.enemySpeed = 1.65; changes.push('💨 Enemies faster!'); }
                    else if (has('slow', 'slower')) { cfg.enemySpeed = 0.55; changes.push('🐢 Enemies slower!'); }
                    else if (has('normal')) { cfg.enemySpeed = 1.0; changes.push('🎚️ Enemy speed normal'); }
                } else {
                    if (has('fast', 'faster', 'turbo')) { cfg.speed = 320; changes.push('⚡ Speed → 320 (fast)'); }
                    else if (has('slow', 'slower')) { cfg.speed = 150; changes.push('🐢 Speed → 150 (slow)'); }
                    else if (has('normal')) { cfg.speed = 230; changes.push('🎚️ Speed → 230 (normal)'); }
                    else if (has('speed') && tokens.length <= 2) {
                        return { ok: false, msg: '🎚️ Try: speed fast / speed slow / speed normal' };
                    }
                }
            }

            // D) Hearts / Invincible / Peaceful / Magnet / Chase / Gravity / Fly / Weapons
            if (has('hearts') && !has('add') || (has('hearts') && extractCount(0) >= 1 && !/\badd\s+(?:a\s+)?heart\b/.test(lower))) {
                const n = clamp(extractCount(5), 1, 10);
                cfg.maxHearts = n;
                hearts = n;
                changes.push(`❤️ Hearts → ${n}`);
            }
            if (has('invincible') || /\b(cant die|can't die|no damage|never die)\b/.test(lower)) {
                cfg.invincible = !has('off', 'no');
                changes.push(cfg.invincible ? '🛡️ Invincible ON!' : '🛡️ Invincible OFF');
            }
            if (has('peaceful') || /\bno enemies\b/.test(lower)) {
                worldHazards = [];
                changes.push('🕊️ Peaceful mode (0 enemies)');
            }
            if (has('magnet')) {
                cfg.magnet = !has('off', 'no');
                changes.push(cfg.magnet ? '🧲 Coin Magnet ON!' : '🧲 Coin Magnet OFF');
            }
            if (has('chase')) {
                cfg.enemyChase = !has('off', 'no', 'stop');
                changes.push(cfg.enemyChase ? '👀 Enemies chase you!' : '👀 Enemies bounce freely');
            }
            if ((has('gravity') || (has('jump') && !has('button', 'buttons') && !wantsDoodle)) && !has('button', 'buttons') && !wantsDoodle) {
                cfg.gravity = !has('off', 'no');
                if (cfg.gravity && worldPlatforms.length === 0) { spawnPlatform(); spawnPlatform(); spawnPlatform(); }
                changes.push(cfg.gravity ? '🦘 Platformer Gravity ON! (Space/W to jump)' : '🪶 Gravity OFF');
            }
            if (has('fly') || /\blet me fly\b/.test(lower)) {
                cfg.gravity = false;
                cfg.speed = Math.max(cfg.speed, 280);
                changes.push('🕊️ Free-Fly movement ON!');
            }
            if (has('shoot', 'laser', 'fireball') || (has('star') && has('shoot'))) {
                const wp = has('fireball') ? 'fireball' : (has('star') && has('shoot') ? 'star' : 'laser');
                cfg.weapon = wp;
                if (!heroPlaced) heroPlaced = true;
                changes.push(`🔫 ${wp === 'fireball' ? 'Fireball' : wp === 'star' ? 'Star' : 'Laser'} Shooter ON! (Space/F to fire)`);
            }

            // E) Hero Size
            if (has('giant', 'big', 'small', 'size')) {
                if (has('giant')) { cfg.heroScale = 1.55; if (!heroPlaced) heroPlaced = true; changes.push('🦖 Hero size → GIANT'); }
                else if (has('big')) { cfg.heroScale = 1.32; if (!heroPlaced) heroPlaced = true; changes.push('📏 Hero size → BIG'); }
                else if (has('small')) { cfg.heroScale = 0.72; if (!heroPlaced) heroPlaced = true; changes.push('🔍 Hero size → SMALL'); }
                else if (has('normal')) { cfg.heroScale = 1.0; changes.push('📏 Hero size → normal'); }
            }

            // F) Hero Color
            const hexTok = (text.match(/#[0-9a-fA-F]{6}/) || [])[0];
            const colorTok = tokens.find(t => COLOR_NAMES[t]);
            if (hexTok || colorTok) {
                const col = hexTok || COLOR_NAMES[colorTok];
                cfg.charColor = col;
                if (!heroPlaced) heroPlaced = true;
                changes.push(`🎨 Color → ${colorTok || col}`);
            } else if (has('color') && !changes.length) {
                return { ok: false, msg: '🎨 Colors: red blue green purple pink yellow orange cyan gold black white — try: hero color red' };
            }

            // G) Accessory
            const accTok = ACCESSORIES.find(a => a !== 'none' && tokens.includes(a));
            if (accTok) {
                cfg.charAccessory = accTok;
                if (!heroPlaced) heroPlaced = true;
                changes.push(`👑 Accessory → ${accTok}`);
            } else if (has('accessory') && !changes.length) {
                return { ok: false, msg: `👑 Accessories: ${ACCESSORIES.join(', ')}` };
            }

            // H) Face
            const faceTok = FACES.find(f => tokens.includes(f));
            if (faceTok) {
                cfg.charFace = faceTok;
                if (!heroPlaced) heroPlaced = true;
                changes.push(`😀 Face → ${faceTok}`);
            } else if (has('face') && !changes.length) {
                return { ok: false, msg: `😀 Faces: ${FACES.join(', ')}` };
            }

            // I) Move hero
            if (has('move') || (has('hero') && has('left', 'right', 'up', 'down') && !has('add'))) {
                if (!heroPlaced) return { ok: false, msg: '🧍 Add a hero first! Try: add hero cat' };
                const step = 48;
                if (has('left')) heroPos.x = clamp(heroPos.x - step, 30, W - 30);
                if (has('right')) heroPos.x = clamp(heroPos.x + step, 30, W - 30);
                if (has('up')) heroPos.y = clamp(heroPos.y - step, 80, H - 30);
                if (has('down')) heroPos.y = clamp(heroPos.y + step, 80, H - 30);
                changes.push(`🧍 Hero moved ${has('left') ? 'left' : has('right') ? 'right' : has('up') ? 'up' : 'down'}`);
            }

            // J) Hero Shape / Add Hero (skipped if this clause was placing a background prop or a monster!)
            const numCount = extractCount(0);
            const explicitPluralEnemy = rawLower.some(w => ['enemies', 'hazards', 'monsters', 'ghosts', 'dragons', 'bosses', 'aliens', 'robots', 'zombies', 'spiders', 'ducks', 'sharks', 'creepers', 'skeletons'].includes(w));
            const explicitEnemyWord = has('enemy', 'enemies', 'hazard', 'hazards', 'boss', 'monster', 'zombie', 'spider', 'creeper', 'skeleton');
            const shapeTok = tokens.find(t => SHAPES.includes(t));
            const specificEnemyTok = tokens.find(t => ENEMY_KINDS.includes(t) && t !== 'monster' && t !== 'boss' && t !== 'bomb' && t !== 'custom');
            const enemyTok = specificEnemyTok || tokens.find(t => ENEMY_KINDS.includes(t));
            const isHeroIntent = !handledAsBgProp && !explicitEnemyWord && (
                has('hero', 'me', 'am', 'be', 'become') ||
                (shapeTok && shapeTok !== 'star' && !explicitPluralEnemy && numCount <= 1)
            );
            if (isHeroIntent && (shapeTok || has('hero')) && !has('move') && !(has('coin', 'coins', 'star', 'stars') && !shapeTok && !has('hero'))) {
                const wasPlaced = heroPlaced;
                heroPlaced = true;
                if (!wasPlaced) heroPos = { x: W / 2, y: H - 130 };
                if (shapeTok) cfg.charShape = shapeTok;
                if (!changes.some(c => c.includes('Hero'))) {
                    changes.push(`🧍 Hero: ${cfg.charName} the ${cfg.charShape}`);
                }
            }

            // K) Add Enemies / Monsters / Bosses (supports "make a duck monster", "add 3 shark enemies", ANY "<noun> monster"!)
            const wantsEnemy = !handledAsBgProp && (
                explicitEnemyWord ||
                (enemyTok && (explicitPluralEnemy || numCount >= 2 || (!isHeroIntent && has('add', 'spawn', 'put', 'make', 'create', 'give', 'there', 'are', 'with'))))
            );
            if (wantsEnemy && !has('speed', 'fast', 'faster', 'slow', 'slower', 'chase', 'peaceful')) {
                const n = extractCount(1);
                const isBoss = enemyTok === 'boss' || has('boss');
                // Look for a creature word right before monster/enemy/boss (e.g. "duck monster", "banana monster", "penguin boss")
                const modStop = new Set(['a', 'an', 'the', 'some', 'my', 'make', 'add', 'spawn', 'put', 'create', 'give', 'me', 'with', 'new', 'big', 'giant', 'small', 'fast', 'slow', 'evil', 'scary', 'red', 'blue', 'green', 'purple', 'yellow', 'orange', 'pink', 'black', 'white']);
                let customNoun = specificEnemyTok || '';
                if (!customNoun) {
                    const mIdx = rawLower.findIndex(w => /^(monster|monsters|enemy|enemies|boss|bosses|villain|villains|creature|creatures|baddie|baddies)$/.test(w));
                    if (mIdx > 0) {
                        const prev = rawLower[mIdx - 1];
                        if (prev && /^[a-z]+$/.test(prev) && !modStop.has(prev) && !WORD_NUMS[prev]) {
                            customNoun = prev.endsWith('s') && THING_EMOJIS[prev.slice(0, -1)] ? prev.slice(0, -1) : prev;
                        }
                    }
                    if (!customNoun) {
                        const anyThing = rawLower.find(w => THING_EMOJIS[w] && !['monster', 'boss', 'bomb', 'star', 'coin', 'heart', 'chest', 'crown'].includes(w));
                        if (anyThing) customNoun = anyThing;
                    }
                }
                const eKind = (customNoun && ENEMY_KINDS.includes(customNoun)) ? customNoun : (customNoun ? 'custom' : (enemyTok || 'bomb'));
                const eIcon = (customNoun && (THING_EMOJIS[customNoun] || THING_EMOJIS[normalizeWord(customNoun)])) || ENEMY_ICON[eKind] || '👾';
                const prettyNoun = customNoun ? (customNoun[0].toUpperCase() + customNoun.slice(1)) : '';
                const eLabel = prettyNoun ? (isBoss ? `${prettyNoun} Boss` : `${prettyNoun} Monster`) : (isBoss ? 'Boss' : '');
                const actualN = isBoss ? Math.min(n, 5) : n;
                for (let i = 0; i < actualN; i++) spawnHazard(eKind, isBoss, eIcon, eLabel);
                const desc = eLabel || (eKind === 'bomb' ? (actualN > 1 ? 'enemies' : 'enemy') : eKind);
                changes.push(`${eIcon || '💣'} Added ${actualN} ${desc}${actualN > 1 && !desc.endsWith('s') ? 's' : ''}`);
            }

            // L) Add Collectibles & Treasure Chests!
            if (has('chest') && !handledAsBgProp) {
                const n = clamp(extractCount(rawLower.includes('chests') || rawLower.includes('treasures') ? 3 : 1), 1, 10);
                for (let i = 0; i < n; i++) spawnChest();
                changes.push(`🧰 Added ${n} treasure chest${n > 1 ? 's' : ''}`);
            }
            if (has('coin', 'coins')) {
                const n = extractCount(1);
                for (let i = 0; i < n; i++) spawnCoin('coin');
                changes.push(`🪙 Added ${n} coin${n > 1 ? 's' : ''}`);
            }
            if (has('star', 'stars') && !handledAsBgProp && !has('shoot') && !(isHeroIntent && tokens.includes('star') && !rawLower.includes('stars') && numCount === 0)) {
                const n = extractCount(1);
                for (let i = 0; i < n; i++) spawnCoin('star');
                changes.push(`⭐ Added ${n} star${n > 1 ? 's' : ''}`);
            }
            if (has('gem')) {
                const n = extractCount(1);
                for (let i = 0; i < n; i++) spawnCoin('gem');
                changes.push(`💎 Added ${n} gem${n > 1 ? 's' : ''}`);
            }
            if (has('boost')) {
                const n = extractCount(1);
                for (let i = 0; i < n; i++) spawnCoin('boost');
                changes.push(`⚡ Added ${n} speed boost${n > 1 ? 's' : ''}`);
            }
            if (/\b(add|spawn|put|place)\s+(?:\d+\s+|a\s+)?hearts?\b/.test(lower)) {
                const n = extractCount(1);
                for (let i = 0; i < n; i++) spawnCoin('heart');
                changes.push(`❤️ Added ${n} heart pickup${n > 1 ? 's' : ''}`);
            }

            // M) Add Platforms / Portals
            if (has('platform') && !wantsDoodle) {
                const n = clamp(extractCount(isPartOfMulti ? 2 : 1), 1, 8);
                for (let i = 0; i < n; i++) spawnPlatform();
                changes.push(`🧱 Added ${n} platform${n > 1 ? 's' : ''}`);
            }
            if (has('portal')) {
                spawnPortalPair();
                changes.push('🌀 Added teleport portals!');
            }

            if (changes.length > 0) {
                undoStack.push(snapBefore);
                if (undoStack.length > 25) undoStack.shift();
                return { ok: true, msg: changes.join(' • ') + '!' };
            }
            return { ok: false, msg: `🤔 I didn't understand “${text}”. Try: "make a red dragon with 5 coins in lava" or "add hero cat"` };
        }

        // ---------------- Character designer (14 shapes + 9 accessories + 6 faces) ----------------
        function drawCharacter(cx, cy, size, c, bounce) {
            const s = size * (c.heroScale || 1.0);
            const bob = bounce ? Math.sin(animT * 5) * s * 0.06 : 0;
            const y = cy + bob;
            ctx.save();
            // Ground shadow
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.52, s * 0.42, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();

            // Back accessories (cape / wings)
            if (c.charAccessory === 'cape') {
                ctx.fillStyle = '#dc2626';
                ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = Math.max(1.5, s * 0.04);
                ctx.beginPath();
                ctx.moveTo(cx - s * 0.3, y - s * 0.12);
                ctx.lineTo(cx - s * 0.62, y + s * 0.46 + Math.sin(animT * 8) * s * 0.05);
                ctx.lineTo(cx + s * 0.62, y + s * 0.46 - Math.sin(animT * 8) * s * 0.05);
                ctx.lineTo(cx + s * 0.3, y - s * 0.12);
                ctx.closePath(); ctx.fill(); ctx.stroke();
            } else if (c.charAccessory === 'wings') {
                const flap = Math.sin(animT * 10) * s * 0.12;
                ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = Math.max(1.5, s * 0.04);
                for (const dir of [-1, 1]) {
                    ctx.beginPath();
                    ctx.moveTo(cx + dir * s * 0.3, y);
                    ctx.quadraticCurveTo(cx + dir * s * 0.85, y - s * 0.45 + flap, cx + dir * s * 0.72, y + s * 0.12);
                    ctx.closePath(); ctx.fill(); ctx.stroke();
                }
            }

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
                } else if (c.charFace === 'angry') {
                    ctx.beginPath(); ctx.arc(cx - s * 0.18, eyeY + s * 0.02, s * 0.055, 0, Math.PI * 2); ctx.fill();
                    ctx.beginPath(); ctx.arc(cx + s * 0.18, eyeY + s * 0.02, s * 0.055, 0, Math.PI * 2); ctx.fill();
                    ctx.lineWidth = Math.max(2, s * 0.055);
                    ctx.beginPath(); ctx.moveTo(cx - s * 0.28, eyeY - s * 0.1); ctx.lineTo(cx - s * 0.08, eyeY - s * 0.03); ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(cx + s * 0.28, eyeY - s * 0.1); ctx.lineTo(cx + s * 0.08, eyeY - s * 0.03); ctx.stroke();
                    ctx.beginPath(); ctx.arc(cx, y + s * 0.24, s * 0.14, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
                } else if (c.charFace === 'cool') {
                    ctx.fillStyle = '#0f172a';
                    rRect(ctx, cx - s * 0.34, eyeY - s * 0.08, s * 0.28, s * 0.16, 4); ctx.fill();
                    rRect(ctx, cx + s * 0.06, eyeY - s * 0.08, s * 0.28, s * 0.16, 4); ctx.fill();
                    ctx.fillRect(cx - s * 0.06, eyeY - s * 0.03, s * 0.12, s * 0.05);
                    ctx.lineWidth = Math.max(2, s * 0.05);
                    ctx.beginPath(); ctx.arc(cx, y + s * 0.09, s * 0.17, 0.18 * Math.PI, 0.82 * Math.PI); ctx.stroke();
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
            } else if (c.charShape === 'dog') {
                ctx.fillStyle = col;
                ctx.beginPath(); ctx.ellipse(cx - s * 0.46, y + s * 0.04, s * 0.16, s * 0.3, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.ellipse(cx + s * 0.46, y + s * 0.04, s * 0.16, s * 0.3, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.arc(cx, y, s * 0.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                face();
                ctx.fillStyle = '#0f172a';
                ctx.beginPath(); ctx.ellipse(cx, y + s * 0.06, s * 0.09, s * 0.06, 0, 0, Math.PI * 2); ctx.fill();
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
            } else if (c.charShape === 'dragon') {
                // Horns & bat wings + dragon snout
                ctx.fillStyle = '#facc15';
                ctx.beginPath(); ctx.moveTo(cx - s * 0.28, y - s * 0.35); ctx.lineTo(cx - s * 0.42, y - s * 0.65); ctx.lineTo(cx - s * 0.12, y - s * 0.42); ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(cx + s * 0.28, y - s * 0.35); ctx.lineTo(cx + s * 0.42, y - s * 0.65); ctx.lineTo(cx + s * 0.12, y - s * 0.42); ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.fillStyle = col;
                rRect(ctx, cx - s * 0.44, y - s * 0.42, s * 0.88, s * 0.82, s * 0.22); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fde68a';
                ctx.beginPath(); ctx.ellipse(cx, y + s * 0.22, s * 0.26, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();
                face();
            } else if (c.charShape === 'ninja') {
                ctx.fillStyle = '#111827';
                ctx.beginPath(); ctx.arc(cx, y, s * 0.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = col;
                ctx.fillRect(cx - s * 0.45, y - s * 0.22, s * 0.9, s * 0.12); // headband
                ctx.fillStyle = '#fde68a';
                rRect(ctx, cx - s * 0.32, eyeY - s * 0.09, s * 0.64, s * 0.18, 6); ctx.fill();
                ctx.fillStyle = '#0f172a';
                ctx.beginPath(); ctx.arc(cx - s * 0.15, eyeY, s * 0.055, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.arc(cx + s * 0.15, eyeY, s * 0.055, 0, Math.PI * 2); ctx.fill();
            } else if (c.charShape === 'dino') {
                ctx.fillStyle = '#facc15';
                for (let k = -1; k <= 1; k++) {
                    ctx.beginPath(); ctx.moveTo(cx + k * s * 0.18 - s * 0.08, y - s * 0.38); ctx.lineTo(cx + k * s * 0.18, y - s * 0.62); ctx.lineTo(cx + k * s * 0.18 + s * 0.08, y - s * 0.38); ctx.closePath(); ctx.fill(); ctx.stroke();
                }
                ctx.fillStyle = col;
                rRect(ctx, cx - s * 0.44, y - s * 0.4, s * 0.88, s * 0.82, s * 0.2); ctx.fill(); ctx.stroke();
                face();
            } else if (c.charShape === 'ghost') {
                ctx.fillStyle = col;
                ctx.beginPath();
                ctx.arc(cx, y - s * 0.06, s * 0.42, Math.PI, 0);
                ctx.lineTo(cx + s * 0.42, y + s * 0.4);
                ctx.lineTo(cx + s * 0.2, y + s * 0.28); ctx.lineTo(cx, y + s * 0.42);
                ctx.lineTo(cx - s * 0.2, y + s * 0.28); ctx.lineTo(cx - s * 0.42, y + s * 0.4);
                ctx.closePath(); ctx.fill(); ctx.stroke();
                face();
            } else if (c.charShape === 'unicorn') {
                ctx.fillStyle = '#facc15';
                ctx.beginPath(); ctx.moveTo(cx - s * 0.1, y - s * 0.4); ctx.lineTo(cx, y - s * 0.78); ctx.lineTo(cx + s * 0.1, y - s * 0.4); ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.fillStyle = col;
                ctx.beginPath(); ctx.arc(cx, y, s * 0.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                face();
            } else if (c.charShape === 'alien') {
                ctx.fillStyle = col;
                ctx.beginPath(); ctx.ellipse(cx, y, s * 0.42, s * 0.48, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#0f172a';
                ctx.beginPath(); ctx.ellipse(cx - s * 0.17, eyeY, s * 0.11, s * 0.15, -0.2, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.ellipse(cx + s * 0.17, eyeY, s * 0.11, s * 0.15, 0.2, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(cx - s * 0.14, eyeY - s * 0.04, s * 0.035, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.arc(cx + s * 0.2, eyeY - s * 0.04, s * 0.035, 0, Math.PI * 2); ctx.fill();
            } else if (c.charShape === 'car') {
                ctx.fillStyle = col;
                rRect(ctx, cx - s * 0.52, y - s * 0.06, s * 1.04, s * 0.36, 8); ctx.fill(); ctx.stroke();
                rRect(ctx, cx - s * 0.3, y - s * 0.36, s * 0.6, s * 0.32, 8); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#bae6fd';
                rRect(ctx, cx - s * 0.22, y - s * 0.28, s * 0.44, s * 0.18, 4); ctx.fill();
                ctx.fillStyle = '#0f172a';
                ctx.beginPath(); ctx.arc(cx - s * 0.3, y + s * 0.32, s * 0.14, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.arc(cx + s * 0.3, y + s * 0.32, s * 0.14, 0, Math.PI * 2); ctx.fill();
            } else if (c.charShape === 'duck') {
                // Cute Cartoon Duck Hero!
                ctx.fillStyle = col === '#38bdf8' ? '#facc15' : col;
                ctx.beginPath(); ctx.ellipse(cx - s * 0.04, y + s * 0.12, s * 0.44, s * 0.34, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.arc(cx + s * 0.14, y - s * 0.22, s * 0.30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                // Orange duck bill
                ctx.fillStyle = '#f97316';
                ctx.beginPath(); ctx.ellipse(cx + s * 0.45, y - s * 0.18, s * 0.18, s * 0.09, 0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                // Eye & wing
                ctx.fillStyle = '#0f172a';
                ctx.beginPath(); ctx.arc(cx + s * 0.24, y - s * 0.28, s * 0.055, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = 'rgba(255,255,255,0.28)';
                ctx.beginPath(); ctx.ellipse(cx - s * 0.12, y + s * 0.14, s * 0.24, s * 0.14, -0.2, 0, Math.PI * 2); ctx.fill();
            } else if (THING_EMOJIS[c.charShape] && !['cube', 'circle', 'cat', 'dog', 'robot', 'star', 'rocket', 'dragon', 'ninja', 'dino', 'ghost', 'unicorn', 'alien', 'car'].includes(c.charShape)) {
                ctx.fillStyle = col;
                ctx.beginPath(); ctx.arc(cx, y, s * 0.44, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.font = `${Math.round(s * 0.78)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(THING_EMOJIS[c.charShape], cx, y + s * 0.04);
            } else {
                ctx.fillStyle = col;
                rRect(ctx, cx - s * 0.42, y - s * 0.42, s * 0.84, s * 0.84, s * 0.12); ctx.fill(); ctx.stroke();
                ctx.fillStyle = 'rgba(255,255,255,0.25)';
                rRect(ctx, cx - s * 0.42, y - s * 0.42, s * 0.84, s * 0.24, s * 0.12); ctx.fill();
                face();
            }

            // Front/top accessories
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
                ctx.beginPath(); ctx.moveTo(cx, topY + s * 0.08); ctx.lineTo(cx - s * 0.34, topY - s * 0.08); ctx.lineTo(cx - s * 0.34, topY + s * 0.22); ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(cx, topY + s * 0.08); ctx.lineTo(cx + s * 0.34, topY - s * 0.08); ctx.lineTo(cx + s * 0.34, topY + s * 0.22); ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.arc(cx, topY + s * 0.08, s * 0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            } else if (c.charAccessory === 'glasses') {
                ctx.fillStyle = '#0f172a';
                rRect(ctx, cx - s * 0.36, eyeY - s * 0.08, s * 0.3, s * 0.16, 4); ctx.fill();
                rRect(ctx, cx + s * 0.06, eyeY - s * 0.08, s * 0.3, s * 0.16, 4); ctx.fill();
                ctx.fillRect(cx - s * 0.06, eyeY - s * 0.02, s * 0.12, s * 0.04);
            } else if (c.charAccessory === 'sword') {
                ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = Math.max(3, s * 0.09);
                ctx.beginPath(); ctx.moveTo(cx + s * 0.44, y + s * 0.16); ctx.lineTo(cx + s * 0.72, y - s * 0.36); ctx.stroke();
                ctx.strokeStyle = '#facc15'; ctx.lineWidth = Math.max(3, s * 0.07);
                ctx.beginPath(); ctx.moveTo(cx + s * 0.36, y + s * 0.04); ctx.lineTo(cx + s * 0.56, y + s * 0.14); ctx.stroke();
            } else if (c.charAccessory === 'halo') {
                ctx.strokeStyle = '#facc15'; ctx.lineWidth = Math.max(2.5, s * 0.06);
                ctx.beginPath(); ctx.ellipse(cx, topY - s * 0.14, s * 0.32, s * 0.09, 0, 0, Math.PI * 2); ctx.stroke();
            }
            ctx.restore();
        }

        // ---------------- Play the built world ----------------
        function themeOf() { return THEME_STYLE[cfg.theme] || THEME_STYLE.blank; }
        function ensureLoop() { if (!raf) { lastTs = performance.now(); raf = requestAnimationFrame(loop); } }
        function startPlay() {
            if (!heroPlaced) {
                updateHud('🧍 Nothing to play yet — tell me what to build! Try: add hero cat');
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
            score = 0; hearts = cfg.maxHearts; collected = 0; won = false; coinsAwarded = false;
            timeLeft = cfg.timer;
            player = {
                x: heroPos.x, y: cfg.gravity ? Math.min(heroPos.y, GROUND_Y - 24) : heroPos.y,
                vy: 0, onGround: false, jumpsLeft: 2, r: Math.round(22 * (cfg.heroScale || 1)),
                invuln: 0, dashCd: 0, dashT: 0, shootCd: 0, boostT: 0, portalCd: 0,
                facingX: 1, facingY: 0, moving: false
            };
            playCoins = worldCoins.map(c => Object.assign({}, c));
            playChests = worldChests.map(ch => Object.assign({}, ch, { opened: false }));
            playPlatforms = worldPlatforms.map(pl => Object.assign({}, pl));
            totalToCollect = playCoins.filter(c => c.kind !== 'heart' && c.kind !== 'boost').length + playChests.length;
            playHazards = worldHazards.map(h => ({
                x: h.x, y: h.y,
                vx: Number.isFinite(Number(h.vx)) ? Number(h.vx) : 80,
                vy: Number.isFinite(Number(h.vy)) ? Number(h.vy) : 60,
                phase: h.phase || 0, kind: h.kind || 'bomb', boss: !!h.boss, hp: h.hp || (h.boss ? 5 : 1),
                icon: h.icon || '', label: h.label || ''
            }));
            for (const hz of playHazards) {
                if (Math.hypot(hz.x - player.x, hz.y - player.y) < 95) {
                    hz.x = clamp(hz.x + 180, 40, W - 40);
                    if (Math.hypot(hz.x - player.x, hz.y - player.y) < 95) hz.x = clamp(player.x < W / 2 ? W - 90 : 90, 40, W - 40);
                }
            }
            playBullets = []; sparks = []; popups = []; dragPt = null;
            setPauseBtn('mygame', false);
            safeSfx('fanfare');
            const hint = cfg.weapon !== 'none' ? ' • Space/F to shoot!' : (cfg.gravity ? ' • Space/W to jump!' : ' • Space to dash!');
            updateHud(`▶ “${cfg.gameName}” — ${cfg.charName} starts! Collect ${totalToCollect} thing${totalToCollect === 1 ? '' : 's'}${hint}`);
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
            updateHud(won ? `🏆 YOU WIN “${cfg.gameName}”! Score ${score} — type more commands to upgrade!` : `💥 Game over! Score ${score} — tweak your world below!`);
        }
        function triggerJump() {
            if (phase !== 'play' || paused) return;
            if (!cfg.gravity) cfg.gravity = true;
            if (player.onGround || player.jumpsLeft > 0) {
                player.vy = cfg.doodleJump ? -510 : -455;
                player.onGround = false;
                player.jumpsLeft = Math.max(0, (player.jumpsLeft || 1) - 1);
                spawnSparks(player.x, player.y + player.r, '#4ade80', 8);
                safeSfx('jump');
            }
        }
        function triggerAction() {
            if (phase !== 'play' || paused) return;
            if (cfg.weapon !== 'none' && player.shootCd <= 0) {
                let dx = player.facingX, dy = player.facingY;
                if (playHazards.length) {
                    let bestH = null, bestD = Infinity;
                    for (const h of playHazards) {
                        const d = Math.hypot(h.x - player.x, h.y - player.y);
                        if (d < bestD) { bestD = d; bestH = h; }
                    }
                    if (bestH && bestD > 1) { dx = (bestH.x - player.x) / bestD; dy = (bestH.y - player.y) / bestD; }
                }
                const len = Math.hypot(dx, dy) || 1;
                playBullets.push({ x: player.x, y: player.y, vx: (dx / len) * 460, vy: (dy / len) * 460, kind: cfg.weapon, life: 1.5 });
                player.shootCd = 0.24;
                playTone(cfg.weapon === 'fireball' ? 280 : 720, 0.09, 'sawtooth', 0.11);
                if (!cfg.gravity) return;
            }
            if (cfg.gravity && (player.onGround || player.jumpsLeft > 0)) {
                triggerJump();
                return;
            }
            if (player.dashCd <= 0) {
                player.dashT = 0.22;
                player.dashCd = 1.0;
                safeSfx('jump');
            }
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
            if (player.shootCd > 0) player.shootCd = Math.max(0, player.shootCd - dt);
            if (player.boostT > 0) player.boostT = Math.max(0, player.boostT - dt);
            if (player.portalCd > 0) player.portalCd = Math.max(0, player.portalCd - dt);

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
            const spd = cfg.speed * (player.dashT > 0 ? 1.8 : 1) * (player.boostT > 0 ? 1.45 : 1);
            if (Math.hypot(mx, my) > 0.1) { player.facingX = mx; player.facingY = my; }

            // Move any moving Doodle Jump platforms
            for (const pl of playPlatforms) {
                if (pl.vx) {
                    pl.x += pl.vx * dt;
                    if (pl.x < 24) { pl.x = 24; pl.vx = Math.abs(pl.vx); }
                    if (pl.x + pl.w > W - 24) { pl.x = W - 24 - pl.w; pl.vx = -Math.abs(pl.vx); }
                }
            }

            if (cfg.gravity) {
                player.moving = Math.abs(mx) > 0.05;
                player.x += clamp(mx, -1, 1) * spd * dt;
                if (cfg.doodleJump) {
                    if (player.x < -player.r) player.x = W + player.r;
                    else if (player.x > W + player.r) player.x = -player.r;
                } else {
                    player.x = clamp(player.x, player.r + 4, W - player.r - 4);
                }
                if (my < -0.35 && player.onGround) { triggerJump(); }
                const prevBottom = player.y + player.r;
                player.vy = Math.min(640, player.vy + 1050 * dt);
                player.y += player.vy * dt;
                player.onGround = false;
                if (player.y + player.r >= GROUND_Y) {
                    player.y = GROUND_Y - player.r;
                    if (cfg.doodleJump) {
                        player.vy = -510;
                        player.jumpsLeft = 2;
                        safeSfx('jump');
                    } else {
                        player.vy = 0;
                        player.onGround = true;
                        player.jumpsLeft = 2;
                    }
                }
                for (const pl of playPlatforms) {
                    if (player.vy >= 0 && player.x + player.r * 0.65 > pl.x && player.x - player.r * 0.65 < pl.x + pl.w &&
                        prevBottom <= pl.y + 10 && player.y + player.r >= pl.y) {
                        player.y = pl.y - player.r;
                        player.jumpsLeft = 2;
                        if (cfg.doodleJump || pl.kind === 'bounce' || pl.kind === 'spring') {
                            const superJump = pl.kind === 'spring';
                            player.vy = superJump ? -660 : -510;
                            score += superJump ? 15 : 5;
                            spawnSparks(player.x, pl.y, superJump ? '#fde047' : '#4ade80', superJump ? 12 : 6);
                            playTone(superJump ? 860 : 540, 0.09, 'triangle', 0.11);
                        } else {
                            player.vy = 0;
                            player.onGround = true;
                        }
                    }
                }
                player.y = Math.max(66, player.y);
            } else {
                const mLen = Math.hypot(mx, my);
                player.moving = mLen > 0.05;
                if (player.moving) {
                    player.x = clamp(player.x + (mx / Math.max(1, mLen)) * spd * dt, player.r + 4, W - player.r - 4);
                    player.y = clamp(player.y + (my / Math.max(1, mLen)) * spd * dt, 66, GROUND_Y - 6);
                }
            }

            // Treasure Chests!
            for (const ch of playChests) {
                if (ch.opened) continue;
                if (Math.hypot(player.x - ch.x, player.y - ch.y) < player.r + 24) {
                    ch.opened = true;
                    collected++;
                    score += 50;
                    if (ch.loot === 'hearts') {
                        hearts = Math.min(cfg.maxHearts + 2, hearts + 1);
                        popups.push({ x: ch.x, y: ch.y - 26, text: '🧰 TREASURE! +50 & +1❤️', col: '#fde047', life: 0.95 });
                    } else if (ch.loot === 'boost') {
                        player.boostT = 5.0;
                        popups.push({ x: ch.x, y: ch.y - 26, text: '🧰 TREASURE! +50 & ⚡BOOST', col: '#fde047', life: 0.95 });
                    } else {
                        score += 25;
                        popups.push({ x: ch.x, y: ch.y - 26, text: '🧰 GOLD TREASURE! +75 💰', col: '#fde047', life: 0.95 });
                    }
                    spawnSparks(ch.x, ch.y, '#facc15', 18);
                    safeSfx('fanfare');
                    playTone(880, 0.14, 'triangle', 0.14);
                    if (totalToCollect > 0 && collected >= totalToCollect) { endGame(true); return; }
                }
            }

            // Portals
            if (worldPortals.length >= 2 && player.portalCd <= 0) {
                for (let pi = 0; pi < worldPortals.length; pi++) {
                    const p = worldPortals[pi];
                    if (Math.hypot(player.x - p.x, player.y - p.y) < player.r + 18) {
                        const dest = worldPortals[(pi + 1) % worldPortals.length];
                        player.x = dest.x; player.y = dest.y; player.portalCd = 1.0;
                        spawnSparks(dest.x, dest.y, '#c084fc', 14);
                        safeSfx('jump');
                        break;
                    }
                }
            }

            // Collectibles (with optional coin magnet!)
            for (let i = playCoins.length - 1; i >= 0; i--) {
                const c = playCoins[i];
                const dist = Math.hypot(player.x - c.x, player.y - c.y);
                if (cfg.magnet && dist < 170 && dist > 1) {
                    c.x += ((player.x - c.x) / dist) * 230 * dt;
                    c.y += ((player.y - c.y) / dist) * 230 * dt;
                }
                if (dist < player.r + 20) {
                    playCoins.splice(i, 1);
                    if (c.kind === 'heart') {
                        hearts = Math.min(cfg.maxHearts + 2, hearts + 1);
                        popups.push({ x: c.x, y: c.y - 24, text: '❤️ +1 HEART', col: '#fb7185', life: 0.7 });
                    } else if (c.kind === 'boost') {
                        player.boostT = 5.0;
                        popups.push({ x: c.x, y: c.y - 24, text: '⚡ SPEED BOOST!', col: '#38bdf8', life: 0.7 });
                    } else {
                        collected++;
                        const val = c.kind === 'gem' ? 25 : (c.kind === 'star' ? 15 : 10);
                        score += val;
                        popups.push({ x: c.x, y: c.y - 24, text: `${COLLECT_ICON[c.kind] || '🪙'} +${val}`, col: '#fde047', life: 0.7 });
                    }
                    spawnSparks(c.x, c.y, '#fde047', 10);
                    safeSfx('coin');
                    playTone(740, 0.1, 'triangle', 0.12);
                    if (totalToCollect > 0 && collected >= totalToCollect) { endGame(true); return; }
                }
            }

            // Player projectiles
            for (let bi = playBullets.length - 1; bi >= 0; bi--) {
                const b = playBullets[bi];
                b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt;
                if (b.life <= 0 || b.x < 0 || b.x > W || b.y < 52 || b.y > GROUND_Y) { playBullets.splice(bi, 1); continue; }
                for (let hi = playHazards.length - 1; hi >= 0; hi--) {
                    const hz = playHazards[hi];
                    const hr = hz.boss ? 34 : 22;
                    if (Math.hypot(b.x - hz.x, b.y - hz.y) < hr + 10) {
                        playBullets.splice(bi, 1);
                        hz.hp = (hz.hp || 1) - 1;
                        spawnSparks(hz.x, hz.y, '#f97316', 12);
                        if (hz.hp <= 0) {
                            const pts = hz.boss ? 100 : 25;
                            score += pts;
                            popups.push({ x: hz.x, y: hz.y - 24, text: `💥 +${pts}`, col: '#fb923c', life: 0.8 });
                            playHazards.splice(hi, 1);
                            safeSfx('coin');
                            if (totalToCollect === 0 && playHazards.length === 0) { endGame(true); return; }
                        } else {
                            popups.push({ x: hz.x, y: hz.y - 24, text: `🔥 HP ${hz.hp}`, col: '#fde047', life: 0.5 });
                        }
                        break;
                    }
                }
            }

            // Hazards bounce or chase
            for (const hz of playHazards) {
                const em = cfg.enemySpeed || 1.0;
                if (cfg.enemyChase) {
                    const dx = player.x - hz.x, dy = player.y - hz.y, d = Math.hypot(dx, dy) || 1;
                    const cSpd = (hz.boss ? 72 : 95) * em;
                    hz.x += (dx / d) * cSpd * dt;
                    hz.y += (dy / d) * cSpd * dt;
                } else {
                    hz.x += hz.vx * em * dt; hz.y += hz.vy * em * dt;
                }
                if (hz.x < 36) { hz.x = 36; hz.vx = Math.abs(hz.vx); }
                if (hz.x > W - 36) { hz.x = W - 36; hz.vx = -Math.abs(hz.vx); }
                if (hz.y < 76) { hz.y = 76; hz.vy = Math.abs(hz.vy); }
                if (hz.y > GROUND_Y - 20) { hz.y = GROUND_Y - 20; hz.vy = -Math.abs(hz.vy); }
                const hr = hz.boss ? 32 : 20;
                if (!cfg.invincible && player.invuln <= 0 && Math.hypot(player.x - hz.x, player.y - hz.y) < player.r + hr) {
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
        function drawBgProps() {
            if (!worldBgProps.length) return;
            ctx.save();
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            for (const bp of worldBgProps) {
                const sz = Math.round(92 * (bp.scale || 1.2));
                ctx.save();
                ctx.globalAlpha = 0.88;
                ctx.fillStyle = 'rgba(255,255,255,0.09)';
                ctx.beginPath(); ctx.arc(bp.x, bp.y, sz * 0.56, 0, Math.PI * 2); ctx.fill();
                ctx.font = `${sz}px sans-serif`;
                ctx.fillText(bp.icon || '✨', bp.x, bp.y + Math.sin(animT * 1.8 + bp.x) * 4);
                ctx.restore();
            }
            ctx.restore();
        }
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
                drawBgProps();
                return;
            }
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, t.top); g.addColorStop(1, t.bot);
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, W, H);
            if (cfg.theme === 'space' || cfg.theme === 'night') {
                ctx.fillStyle = 'rgba(255,255,255,0.85)';
                for (let i = 0; i < 42; i++) ctx.fillRect((i * 97 + 13) % W, (i * 53 + 7) % (H * 0.72), 2, 2);
            } else if (cfg.theme === 'ocean') {
                ctx.strokeStyle = 'rgba(186,230,253,0.45)'; ctx.lineWidth = 1.5;
                for (let i = 0; i < 14; i++) {
                    const bx = (i * 83 + 25) % W;
                    const by = ((H - ((animT * 30 + i * 47) % (H - 80))));
                    ctx.beginPath(); ctx.arc(bx, by, 4 + (i % 4) * 2, 0, Math.PI * 2); ctx.stroke();
                }
            } else if (cfg.theme === 'snow') {
                ctx.fillStyle = 'rgba(255,255,255,0.85)';
                for (let i = 0; i < 28; i++) {
                    ctx.beginPath(); ctx.arc((i * 71 + animT * 18) % W, (i * 41 + animT * 32) % GROUND_Y, 2.5, 0, Math.PI * 2); ctx.fill();
                }
            } else if (cfg.theme === 'rainbow') {
                const cols = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7'];
                cols.forEach((rc, i) => {
                    ctx.strokeStyle = rc; ctx.lineWidth = 8; ctx.globalAlpha = 0.25;
                    ctx.beginPath(); ctx.arc(W / 2, GROUND_Y, 320 - i * 16, Math.PI, 0); ctx.stroke();
                });
                ctx.globalAlpha = 1;
            }
            ctx.fillStyle = t.ground;
            ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
            ctx.fillStyle = 'rgba(255,255,255,0.25)';
            ctx.fillRect(0, GROUND_Y, W, 4);
            drawBgProps();
        }
        function drawActionButtons() {
            if (!cfg.jumpButton && !cfg.shootButton) return;
            ctx.save();
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            if (cfg.jumpButton) {
                ctx.fillStyle = 'rgba(22, 163, 74, 0.92)';
                rRect(ctx, JUMP_BTN.x, JUMP_BTN.y, JUMP_BTN.w, JUMP_BTN.h, 14); ctx.fill();
                ctx.strokeStyle = '#86efac'; ctx.lineWidth = 2.5; ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.font = '900 16px Outfit, sans-serif';
                ctx.fillText('🦘 JUMP', JUMP_BTN.x + JUMP_BTN.w / 2, JUMP_BTN.y + JUMP_BTN.h / 2);
            }
            if (cfg.shootButton) {
                ctx.fillStyle = 'rgba(234, 88, 12, 0.92)';
                rRect(ctx, SHOOT_BTN.x, SHOOT_BTN.y, SHOOT_BTN.w, SHOOT_BTN.h, 14); ctx.fill();
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5; ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.font = '900 16px Outfit, sans-serif';
                ctx.fillText('🔥 SHOOT', SHOOT_BTN.x + SHOOT_BTN.w / 2, SHOOT_BTN.y + SHOOT_BTN.h / 2);
            }
            ctx.restore();
        }
        function drawWorldPieces(coins, hazards, chests, platforms) {
            ctx.save();
            const plats = platforms || worldPlatforms;
            // Platforms (Classic / Doodle Jump Bouncy Green / Moving Blue / Spring Gold!)
            for (const pl of plats) {
                const isSpring = pl.kind === 'spring';
                const isMoving = pl.kind === 'moving';
                const isBounce = pl.kind === 'bounce' || cfg.doodleJump;
                ctx.fillStyle = isSpring ? '#eab308' : isMoving ? '#0284c7' : (isBounce ? '#22c55e' : '#475569');
                rRect(ctx, pl.x, pl.y, pl.w, pl.h, isBounce ? 9 : 6); ctx.fill();
                ctx.strokeStyle = isSpring ? '#fef08a' : isMoving ? '#7dd3fc' : (isBounce ? '#86efac' : '#94a3b8');
                ctx.lineWidth = 2; ctx.stroke();
                ctx.fillStyle = 'rgba(255,255,255,0.28)';
                ctx.fillRect(pl.x + 5, pl.y + 2, pl.w - 10, 4);
                if (isSpring) {
                    ctx.fillStyle = '#dc2626';
                    rRect(ctx, pl.x + pl.w / 2 - 14, pl.y - 7, 28, 7, 3); ctx.fill();
                }
            }
            // Portals
            for (const pt of worldPortals) {
                ctx.save();
                ctx.strokeStyle = pt.col; ctx.lineWidth = 4;
                ctx.beginPath(); ctx.arc(pt.x, pt.y, 18 + Math.sin(animT * 6) * 2.5, 0, Math.PI * 2); ctx.stroke();
                ctx.fillStyle = 'rgba(192,132,252,0.28)'; ctx.fill();
                ctx.restore();
            }
            // Treasure Chests!
            const chList = chests || worldChests;
            for (const ch of chList) {
                ctx.save();
                const bob = ch.opened ? 0 : Math.sin(animT * 3.5 + (ch.phase || 0)) * 2.5;
                const cy = ch.y + bob;
                // Wooden chest body with gold bands
                ctx.fillStyle = ch.opened ? '#78350f' : '#92400e';
                rRect(ctx, ch.x - 20, cy - 14, 40, 28, 6); ctx.fill();
                ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.5; ctx.stroke();
                // Lid seam + golden clasp
                ctx.fillStyle = '#facc15';
                ctx.fillRect(ch.x - 19, cy - 3, 38, 4);
                ctx.fillRect(ch.x - 5, cy - 6, 10, 10);
                if (ch.opened) {
                    ctx.fillStyle = '#fef08a';
                    ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'center';
                    ctx.fillText('✨ OPEN', ch.x, cy - 22);
                } else {
                    ctx.fillStyle = '#fef08a';
                    ctx.font = '14px sans-serif'; ctx.textAlign = 'center';
                    ctx.fillText('✨', ch.x + 18, cy - 16);
                }
                ctx.restore();
            }
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.font = '28px sans-serif';
            for (const c of coins) {
                const bob = Math.sin(animT * 4 + (c.phase || 0)) * 4;
                ctx.fillText(COLLECT_ICON[c.kind] || '🪙', c.x, c.y + bob);
            }
            for (const hz of hazards) {
                const icon = hz.icon || ENEMY_ICON[hz.kind] || themeOf().hazard;
                const hy = hz.y + Math.sin(animT * 5 + (hz.phase || 0)) * 3;
                if (hz.label && !hz.boss) {
                    // Red monster aura ring so Duck Monster / custom monsters look unmistakably fierce!
                    ctx.fillStyle = 'rgba(239, 68, 68, 0.24)';
                    ctx.beginPath(); ctx.arc(hz.x, hy, 22, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2; ctx.stroke();
                }
                ctx.font = hz.boss ? '50px sans-serif' : '34px sans-serif';
                ctx.fillText(icon, hz.x, hy);
                if (hz.boss) {
                    ctx.font = '900 11px Outfit, sans-serif'; ctx.fillStyle = '#fde047';
                    ctx.fillText(`${hz.label || 'BOSS'} ❤️${hz.hp || 5}`, hz.x, hz.y - 34);
                } else if (hz.label) {
                    ctx.font = '800 10px Outfit, sans-serif'; ctx.fillStyle = '#fca5a5';
                    ctx.fillText(hz.label, hz.x, hy - 25);
                }
            }
            ctx.restore();
        }
        function drawDesign() {
            drawThemeBG();
            drawWorldPieces(worldCoins, worldHazards, worldChests, worldPlatforms);
            drawActionButtons();
            ctx.save();
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            if (!heroPlaced && !worldCoins.length && !worldHazards.length && !worldPlatforms.length && !worldPortals.length && !worldChests.length && !worldBgProps.length && !cfg.jumpButton && !cfg.shootButton) {
                ctx.fillStyle = '#e2e8f0';
                ctx.font = '900 30px DynaPuff, Outfit, sans-serif';
                ctx.fillText('✨ Blank world — nothing here yet!', W / 2, 182);
                ctx.font = '800 16px Outfit, sans-serif'; ctx.fillStyle = '#fde047';
                ctx.fillText('Just type what you want below (like chatting with an AI!):', W / 2, 224);
                ctx.font = '800 14px Outfit, sans-serif'; ctx.fillStyle = '#cbd5e1';
                ctx.fillText('“make me a red dragon with wings in lava with 6 coins and shoot fireballs”', W / 2, 256);
                ctx.fillStyle = '#7dd3fc';
                ctx.fillText('or: add hero cat  •  add 5 coins  •  make a cool space game  •  play', W / 2, 284);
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
                    ctx.fillText(cfg.charName, heroPos.x, heroPos.y - 62 * (cfg.heroScale || 1));
                    ctx.shadowBlur = 0;
                    ctx.fillStyle = '#16a34a';
                    rRect(ctx, PLAY_BTN.x, PLAY_BTN.y, PLAY_BTN.w, PLAY_BTN.h, 14); ctx.fill();
                    ctx.strokeStyle = '#86efac'; ctx.lineWidth = 3; ctx.stroke();
                    ctx.fillStyle = '#ffffff';
                    ctx.font = '900 20px Outfit, sans-serif';
                    ctx.fillText('▶ PLAY MY GAME!', PLAY_BTN.x + PLAY_BTN.w / 2, PLAY_BTN.y + PLAY_BTN.h / 2);
                } else {
                    ctx.font = '800 14px Outfit, sans-serif'; ctx.fillStyle = '#fde047';
                    ctx.fillText('👇 Type below — start with: add hero cat', W / 2, H - 30);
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
            ctx.font = '15px sans-serif'; ctx.fillStyle = '#fff';
            ctx.fillText(cfg.invincible ? '🛡️ INVINCIBLE' : ('❤️'.repeat(Math.min(5, Math.max(0, hearts))) + (hearts > 5 ? `+${hearts - 5}` : '')), W - 92, 27);
            ctx.restore();
            drawWorldPieces(playCoins, playHazards, playChests, playPlatforms);
            drawActionButtons();
            ctx.save();
            // Projectiles
            for (const b of playBullets) {
                ctx.fillStyle = b.kind === 'fireball' ? '#f97316' : (b.kind === 'star' ? '#facc15' : '#38bdf8');
                ctx.beginPath(); ctx.arc(b.x, b.y, b.kind === 'fireball' ? 9 : 6, 0, Math.PI * 2); ctx.fill();
            }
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
            ctx.fillText(cfg.charName, player.x, player.y - 40 * (cfg.heroScale || 1));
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
            ctx.fillText(won ? `${cfg.charName} beat your game! +30💰` : `${cfg.charName} collected ${collected}/${totalToCollect} — tell the maker what to tweak below!`, W / 2, 232);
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
        function renderIdle() { phase = 'design'; draw(); }
        function start() {
            if (!heroPlaced) {
                active = true; paused = false;
                pauseOthers('mygame');
                setPauseBtn('mygame', false);
                phase = 'design';
                updateHud('🧍 Nothing to play yet — type what you want below! Try: make a cool space game');
                logCmdOnly('🧍 Tell me what game to build! Try: add hero cat — or: make a cool space game');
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
            updateHud(`🛠️ Building “${cfg.gameName}” — chat any command below, then ▶ PLAY!`);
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
                    updateHud('👇 Type anything below like chatting with an AI — then tap ▶ PLAY!');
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
                if (cfg.jumpButton && inRect(pt, JUMP_BTN)) { triggerJump(); return; }
                if (cfg.shootButton && inRect(pt, SHOOT_BTN)) { triggerAction(); return; }
                dragPt = { x: pt.x, y: pt.y };
                if (cfg.weapon !== 'none') triggerAction();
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
            if ((e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyF') && !e.repeat) {
                if (phase === 'play') triggerAction();
                else if (e.code !== 'KeyF' && (phase === 'design' || phase === 'gameover')) start();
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
                            if (cmd) { runCommand(cmd); if (phase === 'design') draw(); }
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
                pushUndo();
                resetWorld();
                logCmdOnly('🌌 Blank again — nothing here. Tell me what to build!');
                updateHud('🌌 Blank world — type any command below to build your game!');
                if (phase === 'design') draw();
            });
        }
        loadConfig();
        logCmdOnly('✨ Welcome to the Game Maker! Your world starts EMPTY.');
        logCmdOnly('💬 Type naturally like chatting with an AI — e.g. "make me a red dragon with wings in lava with 6 coins and shoot fireballs"');

        // ---------------- Test/debug hook ----------------
        global.__getMyGameState = () => ({
            active, paused, phase, won,
            score: Math.floor(score), hearts, maxHearts: cfg.maxHearts, collected, totalToCollect,
            timeLeft: Math.round(timeLeft * 10) / 10, timer: cfg.timer, speed: cfg.speed,
            theme: cfg.theme, gameName: cfg.gameName,
            weapon: cfg.weapon, gravity: cfg.gravity, doodleJump: cfg.doodleJump, jumpButton: cfg.jumpButton, shootButton: cfg.shootButton,
            enemyChase: cfg.enemyChase, invincible: cfg.invincible, magnet: cfg.magnet,
            hasHero: heroPlaced,
            heroPos: { x: Math.round(heroPos.x), y: Math.round(heroPos.y) },
            character: { name: cfg.charName, shape: cfg.charShape, color: cfg.charColor, accessory: cfg.charAccessory, face: cfg.charFace, scale: cfg.heroScale },
            worldCoins: worldCoins.length,
            worldStars: worldCoins.filter(c => c.kind === 'star').length,
            worldHazards: worldHazards.length,
            worldHazardDetails: worldHazards.map(h => ({ kind: h.kind, icon: h.icon, label: h.label, boss: h.boss })),
            worldPlatforms: worldPlatforms.length,
            worldPortals: worldPortals.length,
            worldChests: worldChests.length,
            worldBgProps: worldBgProps.map(b => ({ kind: b.kind, icon: b.icon, label: b.label })),
            playCoins: playCoins.map(c => ({ x: Math.round(c.x), y: Math.round(c.y), kind: c.kind })),
            playChests: playChests.map(c => ({ x: Math.round(c.x), y: Math.round(c.y), opened: c.opened })),
            playHazards: playHazards.map(h => ({ x: Math.round(h.x), y: Math.round(h.y), kind: h.kind, icon: h.icon, label: h.label, hp: h.hp })),
            playBullets: playBullets.length,
            commandLog: commandLog.map(l => l.text),
            lastCommandOk: commandLog.length ? commandLog[commandLog.length - 1].ok : null,
            best,
            _testStep(dt) { update(dt); draw(); },
            _testTeleport(x, y) { player.x = x; player.y = y; player.invuln = 0; },
            _testClearHazards() { playHazards = []; worldHazards = []; },
            _testTriggerAction() { triggerAction(); draw(); },
            _testTriggerJump() { triggerJump(); draw(); },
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
