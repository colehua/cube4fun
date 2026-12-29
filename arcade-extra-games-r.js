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

        const THEMES = ['blank', 'sky', 'space', 'candy', 'lava', 'forest', 'ocean', 'desert', 'snow', 'night', 'rainbow', 'jungle', 'haunted', 'pixel', 'sunset', 'cyber'];
        const SHAPES = ['cube', 'circle', 'cat', 'dog', 'robot', 'star', 'rocket', 'dragon', 'ninja', 'dino', 'ghost', 'unicorn', 'alien', 'car', 'duck', 'frog', 'penguin', 'panda', 'bunny', 'shark', 'wolf', 'fox', 'poop', 'pizza', 'wizard', 'knight', 'pirate'];
        const ACCESSORIES = ['none', 'crown', 'hat', 'antenna', 'bow', 'cape', 'glasses', 'sword', 'wings', 'halo'];
        const FACES = ['happy', 'wink', 'sleepy', 'silly', 'cool', 'angry'];
        const WEAPONS = ['none', 'laser', 'fireball', 'star'];
        const ENEMY_KINDS = ['bomb', 'monster', 'ghost', 'dragon', 'boss', 'alien', 'robot', 'zombie', 'spider', 'duck', 'shark', 'creeper', 'skeleton', 'slime', 'poop', 'frog', 'dino', 'wolf', 'bat', 'snake', 'clown', 'vampire', 'pirate', 'custom'];
        const COLLECT_KINDS = ['coin', 'star', 'gem', 'heart', 'boost'];
        const ZONE_KINDS = ['lava', 'spikes', 'water', 'ice', 'mud', 'wall', 'bounce', 'heal', 'conveyor'];
        const WEATHER_KINDS = ['none', 'rain', 'snow', 'storm', 'wind', 'fire', 'stars', 'dark'];
        const AI_KINDS = ['default', 'chase', 'bounce', 'patrol', 'jump', 'flee', 'orbit', 'still'];
        const WIN_MODES = ['auto', 'collect', 'score', 'goal', 'boss', 'survive', 'killall'];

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
            train: '🚂', boat: '⛵', plane: '✈️', cube: '🧊', rubik: '🧊', heart: '❤️', bomb: '💣',
            godzilla: '🦖', kraken: '🦑', squid: '🦑', demon: '😈', devil: '😈', reaper: '☠️',
            mummy: '🧟', werewolf: '🐺', witch: '🧙', fairy: '🧚', angel: '👼', genie: '🧞',
            flag: '🏁', key: '🔑', door: '🚪', shield: '🛡️', potion: '🧪', crystal: '🔮',
            sword: '⚔️', laser: '⚡', fireball: '🔥', spike: '🔺', lava: '🌋', ice: '🧊',
            water: '💧', mushroom: '🍄', gem: '💎', coin: '🪙', spiderweb: '🕸️', coffin: '⚰️',
            gravestone: '🪦', tombstone: '🪦', eye: '👁️', eyes: '👀', mech: '🤖', titan: '🤖'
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
            jungle:  { top: '#064e3b', bot: '#86efac', ground: '#15803d', hazard: '🐍' },
            haunted: { top: '#0b0314', bot: '#2e1065', ground: '#1f1633', hazard: '👻' },
            pixel:   { top: '#1d4ed8', bot: '#60a5fa', ground: '#16a34a', hazard: '👾', pixel: true },
            sunset:  { top: '#7e22ce', bot: '#fb923c', ground: '#92400e', hazard: '🦇' },
            cyber:   { top: '#020617', bot: '#0f172a', ground: '#0e7490', hazard: '🤖', pixel: true }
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
            zero: 0, none: 0, a: 1, an: 1, once: 1, one: 1, two: 2, twice: 2, pair: 2, couple: 2,
            three: 3, thrice: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
            eleven: 11, twelve: 12, dozen: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
            seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, twentyfive: 25, thirty: 30,
            forty: 40, fifty: 50, sixty: 60, hundred: 100
        };
        const DEFAULT_CFG = {
            gameName: 'My Game', theme: 'blank', speed: 230, timer: 60,
            charName: 'Hero', charShape: 'cube', charColor: '#38bdf8', charAccessory: 'crown', charFace: 'happy',
            heroScale: 1.0, maxHearts: 3, weapon: 'none', gravity: false,
            doodleJump: false, jumpButton: false, shootButton: false,
            enemyChase: false, enemySpeed: 1.0, invincible: false, magnet: false,
            weather: 'none', gravityStrength: 1.0, jumpPower: 1.0, maxJumps: 2,
            bulletDamage: 1, rapidFire: false, multiShot: 1, stomp: false,
            startShields: 0, scoreGoal: 0, winMode: 'auto', endless: false,
            coinValue: 10, starValue: 15, gemValue: 25, respawnOnHit: false,
            floorIsLava: false
        };

        let cfg = Object.assign({}, DEFAULT_CFG);
        let active = false, paused = false, raf = null, lastTs = 0;
        let phase = 'design'; // design | play | gameover
        let best = readBestScore(BEST_KEY);
        // The built world — EMPTY at first (start with nothing!)
        let heroPlaced = false;
        let heroPos = { x: W / 2, y: H - 130 };
        let worldCoins = [];     // {x,y,kind:'coin'|'star'|'gem'|'heart'|'boost',phase}
        let worldHazards = [];   // {x,y,vx,vy,phase,kind,boss,hp,icon,label,color,scale,damage,speed,ai,shoots,shootCd,homeX,homeY}
        let worldPlatforms = []; // {x,y,w,h,kind:'normal'|'bounce'|'moving'|'spring',vx}
        let worldPortals = [];   // {x,y,col}
        let worldChests = [];    // {x,y,opened,loot,phase}
        let worldBgProps = [];   // {x,y,kind,icon,label,scale}
        let worldZones = [];     // {x,y,w,h,kind,dir}
        let worldPets = [];      // {x,y,kind,icon,label,behavior:'follow'|'collect'|'shoot'}
        let worldGoal = null;    // {x,y,icon}
        let worldRules = [];     // {trigger,target,value,action,actionTarget,actionValue,text,cooldown}
        let worldSpawners = [];  // {kind,category,count,interval,mode:'random'|'rain'}
        let commandLog = [];
        let undoStack = [];
        let redoStack = [];
        let cmdHistory = [];
        let cmdHistIdx = -1;
        // Play-session copies
        let score = 0, hearts = 3, shields = 0, timeLeft = cfg.timer, animT = 0;
        let collected = 0, totalToCollect = 0, won = false, coinsAwarded = false;
        let enemiesFrozenT = 0, speedMultT = 0, scoreMultT = 0, tempInvulnT = 0, lightningFlash = 0;
        let player = { x: W / 2, y: H - 110, vx: 0, vy: 0, onGround: false, jumpsLeft: 2, r: 22, invuln: 0, dashCd: 0, dashT: 0, shootCd: 0, boostT: 0, portalCd: 0, facingX: 1, facingY: 0, moving: false };
        let playCoins = [], playHazards = [], playChests = [], playPlatforms = [], playBullets = [], playEnemyBullets = [], playPets = [], playRules = [], playSpawners = [], sparks = [], popups = [];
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
            if (WEATHER_KINDS.includes(input.weather)) out.weather = input.weather;
            const gs = Number(input.gravityStrength);
            if (Number.isFinite(gs)) out.gravityStrength = clamp(gs, 0.2, 2.5);
            const jp = Number(input.jumpPower);
            if (Number.isFinite(jp)) out.jumpPower = clamp(jp, 0.5, 2.0);
            const mj = parseInt(input.maxJumps, 10);
            if (Number.isFinite(mj)) out.maxJumps = clamp(mj, 1, 99);
            const bd = parseInt(input.bulletDamage, 10);
            if (Number.isFinite(bd)) out.bulletDamage = clamp(bd, 1, 50);
            if (typeof input.rapidFire === 'boolean') out.rapidFire = input.rapidFire;
            const ms = parseInt(input.multiShot, 10);
            if (Number.isFinite(ms)) out.multiShot = clamp(ms, 1, 5);
            if (typeof input.stomp === 'boolean') out.stomp = input.stomp;
            const ss = parseInt(input.startShields, 10);
            if (Number.isFinite(ss)) out.startShields = clamp(ss, 0, 10);
            const sg = parseInt(input.scoreGoal, 10);
            if (Number.isFinite(sg)) out.scoreGoal = clamp(sg, 0, 10000);
            if (WIN_MODES.includes(input.winMode)) out.winMode = input.winMode;
            if (typeof input.endless === 'boolean') out.endless = input.endless;
            const cv = parseInt(input.coinValue, 10);
            if (Number.isFinite(cv)) out.coinValue = clamp(cv, 1, 500);
            const sv = parseInt(input.starValue, 10);
            if (Number.isFinite(sv)) out.starValue = clamp(sv, 1, 500);
            const gv = parseInt(input.gemValue, 10);
            if (Number.isFinite(gv)) out.gemValue = clamp(gv, 1, 500);
            if (typeof input.respawnOnHit === 'boolean') out.respawnOnHit = input.respawnOnHit;
            if (typeof input.floorIsLava === 'boolean') out.floorIsLava = input.floorIsLava;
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
            const hazards = (w && Array.isArray(w.hazards) ? w.hazards : []).slice(0, 35).map((hz, i) => {
                const p = pos(hz, 120 + (i * 89) % (W - 240), 140 + (i * 61) % 180);
                const kind = ENEMY_KINDS.includes(hz && hz.kind) ? hz.kind : 'bomb';
                const boss = !!(hz && (hz.boss || kind === 'boss'));
                const hp = clamp(parseInt(hz && hz.hp, 10) || (boss ? 5 : 1), 1, 500);
                return {
                    x: p.x, y: p.y,
                    vx: Number.isFinite(Number(hz && hz.vx)) ? Number(hz.vx) : 80,
                    vy: Number.isFinite(Number(hz && hz.vy)) ? Number(hz.vy) : 60,
                    phase: Number(hz && hz.phase) || 0,
                    kind, boss, hp, maxHp: Math.max(hp, clamp(parseInt(hz && hz.maxHp, 10) || hp, 1, 500)),
                    icon: (hz && typeof hz.icon === 'string' && hz.icon.length <= 6) ? hz.icon : (ENEMY_ICON[kind] || ''),
                    label: (hz && typeof hz.label === 'string') ? hz.label.slice(0, 20) : '',
                    color: (hz && typeof hz.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(hz.color)) ? hz.color : '',
                    scale: clamp(Number(hz && hz.scale) || (boss ? 1.0 : 1.0), 0.55, 2.4),
                    damage: clamp(parseInt(hz && hz.damage, 10) || 1, 1, 5),
                    speed: clamp(Number(hz && hz.speed) || 1.0, 0.25, 3.0),
                    ai: AI_KINDS.includes(hz && hz.ai) ? hz.ai : 'default',
                    shoots: WEAPONS.includes(hz && hz.shoots) ? hz.shoots : 'none',
                    shootCd: clamp(Number(hz && hz.shootCd) || (1.4 + (i % 3) * 0.4), 0.5, 6.0),
                    homeX: p.x, homeY: p.y
                };
            });
            const platKinds = ['normal', 'bounce', 'moving', 'spring'];
            const platforms = (w && Array.isArray(w.platforms) ? w.platforms : []).slice(0, 24).map((pl, i) => ({
                x: clamp(Number(pl && pl.x) || (90 + (i * 140) % (W - 240)), 24, W - 80),
                y: clamp(Number(pl && pl.y) || (200 + (i % 3) * 68), 80, GROUND_Y - 30),
                w: clamp(Number(pl && pl.w) || 120, 60, 280),
                h: 18,
                kind: platKinds.includes(pl && pl.kind) ? pl.kind : 'normal',
                vx: Number.isFinite(Number(pl && pl.vx)) ? clamp(Number(pl.vx), -220, 220) : 0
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
            const zones = (w && Array.isArray(w.zones) ? w.zones : []).slice(0, 18).map((z, i) => ({
                x: clamp(Number(z && z.x) || (120 + (i * 120) % (W - 240)), 0, W - 24),
                y: clamp(Number(z && z.y) || (GROUND_Y - 24), 56, H - 16),
                w: clamp(Number(z && z.w) || 96, 20, W),
                h: clamp(Number(z && z.h) || 24, 14, H - 60),
                kind: ZONE_KINDS.includes(z && z.kind) ? z.kind : 'lava',
                dir: Number(z && z.dir) < 0 ? -1 : 1
            }));
            const petBehs = ['follow', 'collect', 'shoot'];
            const pets = (w && Array.isArray(w.pets) ? w.pets : []).slice(0, 6).map((pt, i) => {
                const p = pos(pt, W / 2 - 55 - i * 32, H - 120);
                return {
                    x: p.x, y: p.y,
                    kind: (pt && typeof pt.kind === 'string') ? pt.kind.slice(0, 16) : 'dog',
                    icon: (pt && typeof pt.icon === 'string' && pt.icon.length <= 6) ? pt.icon : '🐶',
                    label: (pt && typeof pt.label === 'string') ? pt.label.slice(0, 18) : 'Pet',
                    behavior: petBehs.includes(pt && pt.behavior) ? pt.behavior : 'follow'
                };
            });
            const goal = (w && w.goal && typeof w.goal === 'object') ? {
                x: clamp(Number(w.goal.x) || (W - 72), 40, W - 40),
                y: clamp(Number(w.goal.y) || 120, 76, GROUND_Y - 24),
                icon: (typeof w.goal.icon === 'string' && w.goal.icon.length <= 6) ? w.goal.icon : '🏁'
            } : null;
            const validTriggers = ['touch', 'collect', 'defeat', 'score', 'jump', 'shoot', 'hurt', 'time', 'every', 'collect_count', 'killall'];
            const validActions = ['win', 'lose', 'score', 'heal', 'damage', 'boost', 'shield', 'invincible', 'grow', 'shrink', 'jump', 'respawn', 'spawn', 'rain', 'freeze', 'enemy_fast', 'enemy_slow', 'chase', 'confetti', 'theme', 'say', 'shoot', 'double_score'];
            const rules = (w && Array.isArray(w.rules) ? w.rules : []).slice(0, 16).filter(r => r && validTriggers.includes(r.trigger) && validActions.includes(r.action)).map(r => ({
                trigger: r.trigger,
                target: typeof r.target === 'string' ? r.target.slice(0, 20) : '',
                value: clamp(Number(r.value) || 0, 0, 10000),
                action: r.action,
                actionTarget: typeof r.actionTarget === 'string' ? r.actionTarget.slice(0, 20) : '',
                actionValue: clamp(Number(r.actionValue) || 1, -1000, 1000),
                text: typeof r.text === 'string' ? r.text.slice(0, 40) : '',
                cooldown: clamp(Number(r.cooldown) || 0.35, 0.1, 30)
            }));
            const spawners = (w && Array.isArray(w.spawners) ? w.spawners : []).slice(0, 8).map(sp => ({
                kind: (sp && typeof sp.kind === 'string') ? sp.kind.slice(0, 18) : 'coin',
                category: (sp && sp.category === 'enemy') ? 'enemy' : 'collect',
                count: clamp(parseInt(sp && sp.count, 10) || 1, 1, 5),
                interval: clamp(Number(sp && sp.interval) || 3.0, 0.4, 30),
                mode: (sp && sp.mode === 'rain') ? 'rain' : 'random'
            }));
            return {
                heroPlaced: !!(w && w.heroPlaced),
                heroPos: pos(w && w.heroPos, W / 2, H - 130),
                coins, hazards, platforms, portals, chests, bgProps, zones, pets, goal, rules, spawners
            };
        }
        function snapshotState() {
            return JSON.parse(JSON.stringify({
                cfg, heroPlaced, heroPos, worldCoins, worldHazards, worldPlatforms, worldPortals, worldChests, worldBgProps,
                worldZones, worldPets, worldGoal, worldRules, worldSpawners
            }));
        }
        let _inBatchUndo = false;
        function pushUndo() {
            if (_inBatchUndo) return;
            undoStack.push(snapshotState());
            if (undoStack.length > 30) undoStack.shift();
            redoStack = [];
        }
        function restoreSnapshot(snap) {
            if (!snap) return false;
            cfg = sanitizeCfg(snap.cfg, DEFAULT_CFG);
            const w = sanitizeWorld({
                heroPlaced: snap.heroPlaced, heroPos: snap.heroPos,
                coins: snap.worldCoins, hazards: snap.worldHazards,
                platforms: snap.worldPlatforms, portals: snap.worldPortals,
                chests: snap.worldChests, bgProps: snap.worldBgProps,
                zones: snap.worldZones, pets: snap.worldPets, goal: snap.worldGoal,
                rules: snap.worldRules, spawners: snap.worldSpawners
            });
            heroPlaced = w.heroPlaced; heroPos = w.heroPos;
            worldCoins = w.coins; worldHazards = w.hazards;
            worldPlatforms = w.platforms; worldPortals = w.portals;
            worldChests = w.chests; worldBgProps = w.bgProps;
            worldZones = w.zones; worldPets = w.pets; worldGoal = w.goal;
            worldRules = w.rules; worldSpawners = w.spawners;
            return true;
        }
        function saveConfig(silent) {
            const data = {
                cfg,
                world: {
                    heroPlaced, heroPos, coins: worldCoins, hazards: worldHazards,
                    platforms: worldPlatforms, portals: worldPortals, chests: worldChests, bgProps: worldBgProps,
                    zones: worldZones, pets: worldPets, goal: worldGoal, rules: worldRules, spawners: worldSpawners
                }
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
                    worldZones = w.zones; worldPets = w.pets; worldGoal = w.goal;
                    worldRules = w.rules; worldSpawners = w.spawners;
                }
            } catch (_) {}
            return cfg;
        }
        function resetWorld() {
            cfg = Object.assign({}, DEFAULT_CFG);
            heroPlaced = false;
            heroPos = { x: W / 2, y: H - 130 };
            worldCoins = []; worldHazards = []; worldPlatforms = []; worldPortals = []; worldChests = []; worldBgProps = [];
            worldZones = []; worldPets = []; worldGoal = null; worldRules = []; worldSpawners = [];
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

        // ---------------- Spatial placement & formation helpers ----------------
        function resolveAnchorPoint(lower) {
            const coordM = lower.match(/\b(?:at\s+)?(?:x\s*[:=]?\s*)?(\d{2,3})\s*(?:,\s*|\s+y\s*[:=]?\s*|\s+by\s+)(\d{2,3})\b/);
            if (coordM) {
                return { x: clamp(parseInt(coordM[1], 10), 40, W - 40), y: clamp(parseInt(coordM[2], 10), 80, GROUND_Y - 24), explicit: true };
            }
            let x = null, y = null;
            if (/\b(top\s*left|upper\s*left)\b/.test(lower)) { x = 110; y = 120; }
            else if (/\b(top\s*right|upper\s*right)\b/.test(lower)) { x = W - 110; y = 120; }
            else if (/\b(bottom\s*left|lower\s*left)\b/.test(lower)) { x = 110; y = GROUND_Y - 48; }
            else if (/\b(bottom\s*right|lower\s*right)\b/.test(lower)) { x = W - 110; y = GROUND_Y - 48; }
            else if (/\b(center|middle)\b/.test(lower)) { x = W / 2; y = (70 + GROUND_Y) / 2; }
            else {
                if (/\b(on the left|to the left|left side|at the left)\b/.test(lower)) x = 120;
                else if (/\b(on the right|to the right|right side|at the right)\b/.test(lower)) x = W - 120;
                if (/\b(at the top|on the top|in the sky|up high|top)\b/.test(lower)) y = 118;
                else if (/\b(on the ground|on the floor|at the bottom|bottom)\b/.test(lower)) y = GROUND_Y - 30;
            }
            const refHero = heroPlaced ? heroPos : { x: W / 2, y: H - 130 };
            const refBoss = worldHazards.find(h => h.boss) || worldHazards[worldHazards.length - 1];
            const refChest = worldChests[worldChests.length - 1];
            const refPlat = worldPlatforms[worldPlatforms.length - 1];
            const refObj = /\b(boss)\b/.test(lower) && refBoss ? refBoss
                : /\b(chest)\b/.test(lower) && refChest ? refChest
                : /\b(the platform|that platform)\b/.test(lower) && refPlat ? { x: refPlat.x + refPlat.w / 2, y: refPlat.y }
                : refHero;
            if (/\b(above|over|on top of)\s+(?:the\s+|my\s+)?(hero|me|player|boss|enemy|chest|platform)\b/.test(lower)) {
                return { x: clamp(refObj.x, 40, W - 40), y: clamp(refObj.y - 68, 80, GROUND_Y - 24), explicit: true };
            }
            if (/\b(below|under|underneath)\s+(?:the\s+|my\s+)?(hero|me|player|boss|enemy|chest|platform)\b/.test(lower)) {
                return { x: clamp(refObj.x, 40, W - 40), y: clamp(refObj.y + 68, 80, GROUND_Y - 24), explicit: true };
            }
            if (/\b(next to|beside|near|by)\s+(?:the\s+|my\s+)?(hero|me|player|boss|enemy|chest|platform)\b/.test(lower)) {
                return { x: clamp(refObj.x + 84, 40, W - 40), y: clamp(refObj.y, 80, GROUND_Y - 24), explicit: true };
            }
            if (/\baround\s+(?:the\s+|my\s+)?(hero|me|player|boss|enemy|chest)\b/.test(lower)) {
                return { x: clamp(refObj.x, 80, W - 80), y: clamp(refObj.y, 110, GROUND_Y - 60), explicit: true, around: true };
            }
            if (x !== null || y !== null) {
                return { x: x !== null ? x : W / 2, y: y !== null ? y : (70 + GROUND_Y) / 2, explicit: true };
            }
            return null;
        }
        function generateFormationPoints(lower, count, anchor) {
            const n = Math.max(1, count);
            const cx = anchor ? anchor.x : W / 2;
            const cy = anchor ? anchor.y : 225;
            if (/\bon\s+(?:every|each|all)\s+platforms?\b/.test(lower) && worldPlatforms.length) {
                return worldPlatforms.map(pl => ({ x: clamp(pl.x + pl.w / 2, 36, W - 36), y: clamp(pl.y - 24, 78, GROUND_Y - 24) }));
            }
            const gridM = lower.match(/\b(\d)\s*[x×]\s*(\d)\b/);
            if (gridM || /\bin a (?:grid|square)\b/.test(lower)) {
                const cols = gridM ? clamp(parseInt(gridM[1], 10), 1, 8) : Math.ceil(Math.sqrt(n));
                const rows = gridM ? clamp(parseInt(gridM[2], 10), 1, 6) : Math.ceil(n / cols);
                const pts = [];
                const sx = Math.min(68, (W - 180) / Math.max(1, cols - 1 || 1));
                const sy = Math.min(58, (GROUND_Y - 160) / Math.max(1, rows - 1 || 1));
                for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
                    if (!gridM && pts.length >= n) break;
                    pts.push({ x: clamp(cx + (c - (cols - 1) / 2) * sx, 44, W - 44), y: clamp(cy + (r - (rows - 1) / 2) * sy, 86, GROUND_Y - 30) });
                }
                return pts;
            }
            if (/\b(?:in a |in )?(?:circle|ring)\b/.test(lower) || (anchor && anchor.around)) {
                const rad = clamp(65 + n * 6, 70, 150);
                return Array.from({ length: n }, (_, i) => {
                    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
                    return { x: clamp(cx + Math.cos(a) * rad, 40, W - 40), y: clamp(cy + Math.sin(a) * rad * 0.72, 82, GROUND_Y - 28) };
                });
            }
            if (/\b(?:in a |in )?(?:arc|rainbow|semicircle)\b/.test(lower)) {
                const rad = clamp(120 + n * 10, 120, 240);
                return Array.from({ length: n }, (_, i) => {
                    const t = n === 1 ? 0.5 : i / (n - 1);
                    const a = Math.PI + t * Math.PI;
                    return { x: clamp(cx + Math.cos(a) * rad, 44, W - 44), y: clamp(cy + 60 + Math.sin(a) * rad * 0.6, 84, GROUND_Y - 28) };
                });
            }
            if (/\b(?:in a |in )?(?:row|line|horizontal)\b/.test(lower)) {
                const span = Math.min(W - 140, Math.max(80, (n - 1) * 58));
                return Array.from({ length: n }, (_, i) => ({
                    x: clamp(cx - span / 2 + (n === 1 ? span / 2 : (i / (n - 1)) * span), 42, W - 42),
                    y: clamp(cy, 84, GROUND_Y - 28)
                }));
            }
            if (/\b(?:in a |in )?(?:column|stack|vertical)\b/.test(lower)) {
                const span = Math.min(GROUND_Y - 130, Math.max(60, (n - 1) * 48));
                return Array.from({ length: n }, (_, i) => ({
                    x: clamp(cx, 44, W - 44),
                    y: clamp(cy - span / 2 + (n === 1 ? span / 2 : (i / (n - 1)) * span), 84, GROUND_Y - 28)
                }));
            }
            if (/\b(?:in |like )?(?:stairs|staircase|diagonal)\b/.test(lower)) {
                const spanX = Math.min(W - 180, Math.max(120, (n - 1) * 78));
                const spanY = Math.min(GROUND_Y - 150, Math.max(90, (n - 1) * 44));
                return Array.from({ length: n }, (_, i) => {
                    const t = n === 1 ? 0.5 : i / (n - 1);
                    return { x: clamp(cx - spanX / 2 + t * spanX, 48, W - 48), y: clamp(GROUND_Y - 64 - t * spanY, 88, GROUND_Y - 32) };
                });
            }
            if (/\b(?:in a |in )?(?:triangle|pyramid)\b/.test(lower)) {
                const pts = [];
                let row = 0;
                while (pts.length < n) {
                    const cols = row + 1;
                    for (let c = 0; c < cols && pts.length < n; c++) {
                        pts.push({ x: clamp(cx + (c - (cols - 1) / 2) * 54, 44, W - 44), y: clamp(120 + row * 48, 84, GROUND_Y - 28) });
                    }
                    row++;
                }
                return pts;
            }
            if (/\b(?:around the (?:edge|edges|border|screen|walls))\b/.test(lower)) {
                const pts = [];
                for (let i = 0; i < n; i++) {
                    const t = i / n;
                    if (t < 0.25) pts.push({ x: 48 + (t * 4) * (W - 96), y: 86 });
                    else if (t < 0.5) pts.push({ x: W - 48, y: 86 + ((t - 0.25) * 4) * (GROUND_Y - 118) });
                    else if (t < 0.75) pts.push({ x: W - 48 - ((t - 0.5) * 4) * (W - 96), y: GROUND_Y - 32 });
                    else pts.push({ x: 48, y: GROUND_Y - 32 - ((t - 0.75) * 4) * (GROUND_Y - 118) });
                }
                return pts;
            }
            if (anchor && anchor.explicit) {
                return Array.from({ length: n }, (_, i) => ({
                    x: clamp(cx + (n > 1 ? (i - (n - 1) / 2) * 42 : 0), 38, W - 38),
                    y: clamp(cy, 80, GROUND_Y - 26)
                }));
            }
            return null;
        }

        // ---------------- Spawning world pieces ----------------
        function spawnCoin(kind, px, py) {
            if (worldCoins.length >= 80) return false;
            const k = COLLECT_KINDS.includes(kind) ? kind : 'coin';
            if (Number.isFinite(px) && Number.isFinite(py)) {
                worldCoins.push({ x: clamp(px, 32, W - 32), y: clamp(py, 76, GROUND_Y - 22), kind: k, phase: Math.random() * 7 });
                return true;
            }
            for (let tries = 0; tries < 22; tries++) {
                const x = 50 + Math.random() * (W - 100);
                const y = 92 + Math.random() * (GROUND_Y - 126);
                const clearOfCoins = worldCoins.every(c => Math.hypot(x - c.x, y - c.y) > 34);
                const clearOfGoal = !worldGoal || Math.hypot(x - worldGoal.x, y - worldGoal.y) > 80;
                if (clearOfCoins && clearOfGoal && (!heroPlaced || Math.hypot(x - heroPos.x, y - heroPos.y) > 76)) {
                    worldCoins.push({ x, y, kind: k, phase: Math.random() * 7 });
                    return true;
                }
            }
            for (let tries = 0; tries < 22; tries++) {
                const x = 90 + Math.random() * (W - 180);
                const y = 145 + Math.random() * 140;
                if (!worldGoal || Math.hypot(x - worldGoal.x, y - worldGoal.y) > 80) {
                    worldCoins.push({ x, y, kind: k, phase: 0 });
                    return true;
                }
            }
            worldCoins.push({ x: W / 2, y: 190, kind: k, phase: 0 });
            return true;
        }
        function spawnHazard(kind, isBoss, customIcon, customLabel, opts) {
            if (worldHazards.length >= 35) return false;
            const o = opts || {};
            const k = ENEMY_KINDS.includes(kind) ? kind : (isBoss ? 'boss' : (customIcon || customLabel ? 'custom' : 'bomb'));
            const boss = !!(isBoss || k === 'boss');
            const ang = Math.random() * Math.PI * 2;
            const spd = boss ? 55 : (70 + Math.random() * 55);
            let x = Number.isFinite(o.x) ? clamp(o.x, 38, W - 38) : (100 + Math.random() * (W - 200));
            let y = Number.isFinite(o.y) ? clamp(o.y, 78, GROUND_Y - 24) : (105 + Math.random() * 185);
            if (!Number.isFinite(o.x) && heroPlaced && Math.hypot(x - heroPos.x, y - heroPos.y) < 110) {
                x = heroPos.x < W / 2 ? W - 120 : 120;
            }
            const hp = clamp(parseInt(o.hp, 10) || (boss ? 5 : 1), 1, 500);
            worldHazards.push({
                x, y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd * 0.85,
                phase: Math.random() * 7,
                kind: k, boss, hp, maxHp: hp,
                icon: customIcon || ENEMY_ICON[k] || '',
                label: (customLabel || '').slice(0, 20),
                color: (typeof o.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(o.color)) ? o.color : '',
                scale: clamp(Number(o.scale) || 1.0, 0.55, 2.4),
                damage: clamp(parseInt(o.damage, 10) || 1, 1, 5),
                speed: clamp(Number(o.speed) || 1.0, 0.25, 3.0),
                ai: AI_KINDS.includes(o.ai) ? o.ai : 'default',
                shoots: WEAPONS.includes(o.shoots) ? o.shoots : 'none',
                shootCd: 1.4,
                homeX: x, homeY: y
            });
            return true;
        }
        function spawnPlatform(kind, px, py, pw) {
            if (worldPlatforms.length >= 24) return false;
            const idx = worldPlatforms.length;
            const pKind = kind || (cfg.doodleJump ? 'bounce' : 'normal');
            const w = clamp(Number(pw) || (cfg.doodleJump ? 108 : 130), 60, 280);
            const row = idx % 5;
            const x = Number.isFinite(px) ? clamp(px - w / 2, 24, W - w - 24) : clamp(55 + ((idx * 179 + 60) % (W - 200)), 36, W - 140);
            const y = Number.isFinite(py) ? clamp(py, 80, GROUND_Y - 30) : (cfg.doodleJump
                ? clamp(GROUND_Y - 56 - idx * 48, 86, GROUND_Y - 46)
                : (GROUND_Y - 78 - (row % 3) * 72));
            worldPlatforms.push({
                x, y, w, h: 18, kind: pKind,
                vx: pKind === 'moving' ? (idx % 2 === 0 ? 80 : -80) : 0
            });
            return true;
        }
        function spawnZone(kind, x, y, w, h, dir) {
            if (worldZones.length >= 18) return false;
            const k = ZONE_KINDS.includes(kind) ? kind : 'lava';
            const zw = clamp(Number(w) || (k === 'wall' ? 32 : 110), 20, W);
            const zh = clamp(Number(h) || (k === 'wall' ? 120 : (k === 'water' ? 68 : 22)), 14, H - 60);
            const zx = Number.isFinite(x) ? clamp(x - zw / 2, 0, W - zw) : clamp(80 + (worldZones.length * 145) % (W - zw - 120), 24, W - zw - 24);
            const zy = Number.isFinite(y) ? clamp(y - zh / 2, 56, GROUND_Y - zh + 4) : (k === 'wall' ? GROUND_Y - zh : GROUND_Y - zh);
            worldZones.push({ x: zx, y: zy, w: zw, h: zh, kind: k, dir: dir < 0 ? -1 : 1 });
            return true;
        }
        function spawnPet(kind, icon, label, behavior) {
            if (worldPets.length >= 6) return false;
            const idx = worldPets.length;
            const px = clamp((heroPlaced ? heroPos.x : W / 2) - 52 - idx * 30, 36, W - 36);
            const py = clamp((heroPlaced ? heroPos.y : H - 130) + (idx % 2 === 0 ? -18 : 18), 80, GROUND_Y - 26);
            worldPets.push({ x: px, y: py, kind: String(kind || 'dog').slice(0, 16), icon: icon || '🐶', label: String(label || 'Pet').slice(0, 18), behavior: behavior || 'follow' });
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
            underwater: 'ocean', sea: 'ocean', beach: 'desert', sand: 'desert',
            winter: 'snow', icy: 'snow', arctic: 'snow', volcano: 'lava',
            city: 'night', midnight: 'night', woods: 'forest',
            galaxy: 'space', stars: 'stars', sunny: 'sky',
            spookyworld: 'haunted', horror: 'haunted', retro: 'pixel', cyberpunk: 'cyber', neon: 'cyber',
            // accessories
            sunglasses: 'glasses', shades: 'glasses', blade: 'sword', saber: 'sword',
            cloak: 'cape', cap: 'hat', wizardhat: 'hat', angel: 'halo',
            // pieces / enemies
            baddie: 'enemy', baddies: 'enemies', badguy: 'enemy', badguys: 'enemies',
            villain: 'enemy', villains: 'enemies',
            monsters: 'monster', ghosts: 'ghost', dragons: 'dragon', bosses: 'boss',
            aliens: 'alien', robots: 'robot', zombies: 'zombie', spiders: 'spider',
            ducks: 'duck', sharks: 'shark', creepers: 'creeper', skeletons: 'skeleton',
            slimes: 'slime', frogs: 'frog', wolves: 'wolf', bats: 'bat', snakes: 'snake',
            clowns: 'clown', vampires: 'vampire', pirates: 'pirate', penguins: 'penguin',
            pandas: 'panda', bunnies: 'bunny', rabbits: 'bunny', foxes: 'fox',
            chests: 'chest', treasure: 'chest', treasures: 'chest', loot: 'chest',
            gems: 'gem', diamond: 'gem', diamonds: 'gem', jewel: 'gem', jewels: 'gem',
            powerup: 'boost', powerups: 'boost', lightning: 'boost',
            platforms: 'platform', block: 'platform', blocks: 'platform',
            portals: 'portal', teleporter: 'portal', teleporters: 'portal',
            // weapons / mechanics
            lasers: 'laser', lazer: 'laser', lazers: 'laser', blaster: 'laser', gun: 'laser', shoot: 'shoot', shooter: 'shoot',
            fireballs: 'fireball', flame: 'fireball', flames: 'fireball',
            platformer: 'gravity', jumping: 'gravity',
            lives: 'hearts', life: 'hearts', health: 'hearts',
            // common short typos
            cions: 'coins', cion: 'coin', heros: 'hero', robt: 'robot', spedd: 'speed',
            harts: 'hearts', hart: 'heart', enimy: 'enemy', enimies: 'enemies',
            dragno: 'dragon', firball: 'fireball', firballs: 'fireball',
            purpel: 'purple', gren: 'green', yelow: 'yellow', orang: 'orange',
            tresure: 'chest', chets: 'chest', backgound: 'background', bakground: 'background',
            doodel: 'doodle', charater: 'hero', charcter: 'hero', platfrom: 'platform', platfroms: 'platform',
            // verbs / adjectives
            bigger: 'big', huge: 'giant', enormous: 'giant', mega: 'giant', massive: 'giant',
            smaller: 'small', tiny: 'small', mini: 'small', little: 'small',
            superfast: 'turbo', quicker: 'faster', quick: 'fast',
            follow: 'chase', chasing: 'chase', follows: 'chase', hunt: 'chase', chases: 'chase',
            world: 'theme', map: 'theme', backdrop: 'background',
            colour: 'color', paint: 'color',
            character: 'hero', player: 'hero', guy: 'hero', avatar: 'hero',
            godmode: 'invincible', immortal: 'invincible',
            secs: 'seconds', sec: 'seconds', mins: 'minutes', min: 'minutes',
            pts: 'points', trampolines: 'trampoline', pads: 'pad', walls: 'wall',
            pets: 'pet', companions: 'pet', companion: 'pet', ally: 'pet', allies: 'pet', friend: 'pet'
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
            'mode', 'time', 'times', 'back', 'stop', 'done', 'best', 'epic', 'awesome', 'super', 'really',
            'where', 'what', 'could', 'would', 'should', 'evil', 'other', 'every', 'website', 'site',
            'stairs', 'staircase', 'rings', 'kings', 'later', 'fight', 'light', 'might', 'sight',
            'clean', 'smart', 'mouse', 'plant', 'plans', 'trail', 'grown', 'spend', 'pocket', 'sandy',
            'apply', 'touch', 'reach', 'reaches', 'score', 'while', 'until', 'after', 'before', 'above',
            'below', 'under', 'around', 'between', 'inside', 'repeat', 'twice', 'spawn', 'floor', 'ground',
            'storm', 'shield', 'shields', 'bounce', 'bouncy', 'bouncing', 'dodge', 'catch', 'collect',
            'collects', 'survive', 'defeat', 'destroy', 'moving', 'spring', 'secret', 'freeze', 'power',
            'damage', 'health', 'winner', 'loser', 'points', 'point', 'worth', 'final', 'level', 'stage',
            'first', 'second', 'third', 'front', 'center', 'middle', 'corner', 'bottom', 'lower', 'upper',
            'higher', 'strong', 'double', 'triple', 'single', 'always', 'never', 'unless', 'except',
            'replace', 'rename', 'scatter', 'shuffle', 'spread', 'clone', 'duplicate', 'wider', 'short',
            'taller', 'heavy', 'float', 'climb', 'slide', 'pixel', 'haunted', 'castle', 'horror', 'spooky',
            'friendly', 'helper', 'patrol', 'orbit', 'still', 'frozen', 'shoots', 'rapid', 'spread',
            'stomp', 'endless', 'infinite', 'respawn', 'trampoline', 'conveyor', 'spikes', 'spike',
            'water', 'trees', 'clouds', 'weather', 'rainy', 'windy', 'snowy', 'stormy', 'rules', 'spawner',
            'spawners', 'finish', 'column', 'diagonal', 'pyramid', 'triangle', 'border', 'edges', 'screen',
            'pause', 'resume', 'restart', 'replay', 'design', 'pretty', 'named', 'called', 'deals', 'deal',
            'about', 'their', 'which', 'through', 'across', 'toward', 'towards', 'against', 'without'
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
            return /(delete|destroy|hack|erase|wipe|change|edit|modify|overwrite|corrupt|break|drop)\s+(the\s+)?(website|site|server|database|other\s+games|code|page|html|browser|computer)|<\s*script|javascript:|eval\s*\(|function\s*\(|fetch\s*\(|import\s*\(|alert\s*\(|document\s*[.\[]|window\s*[.\[]|localstorage\.|innerhtml|onerror\s*=|__proto__|constructor\b/i.test(lower);
        }

        // Split natural sentences while preserving if/when...then rules, repeat N times, and "rename/title"
        function splitNaturalClauses(text) {
            const topParts = text.split(/[;!\n]+|\.(?=\s|$)/).map(s => s.trim()).filter(Boolean);
            const out = [];
            for (const part of topParts) {
                if (/^(?:rename|hero\s+name|game\s+name|call\s+(?:it|the\s+game|hero)|title|when|if|whenever|every\s+(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+seconds?|repeat\s+)/i.test(part)) {
                    // For if/when/every rules, keep the whole rule intact up to ";", ".", or " also "
                    const subR = /^(?:when|if|whenever)\b/i.test(part)
                        ? part.split(/\s+and\s+also\s+|\s+also\s+/i).map(s => s.trim()).filter(Boolean)
                        : [part];
                    for (const sr of subR) out.push(sr);
                    continue;
                }
                // Protect "between A and B" and relative "that ... and ..." from splitting inside an enemy description
                const protectedStr = part
                    .replace(/\bbetween\s+([a-z0-9]+)\s+and\s+([a-z0-9]+)\b/gi, 'between $1 __AND__ $2')
                    .replace(/\b(that|who)\s+((?:shoot|shoots|chase|chases|bounce|bounces|jump|jumps|patrol|patrols|orbit|orbits|flee|flees|collect|collects)\b[^,;.]*?)\s+and\s+((?:shoot|shoots|chase|chases|bounce|bounces|jump|jumps|patrol|patrols|orbit|orbits|flee|flees|collect|collects|has|have|deals?)\b)/gi, '$1 $2 __AND__ $3');
                const sub = protectedStr.split(/\s*,\s*(?:and\s+|then\s+|also\s+)?|\s+(?:and\s+then|then|and\s+also|also|plus)\s+|\s+and\s+/i)
                    .map(s => s.replace(/__AND__/g, 'and').trim()).filter(Boolean);
                // Further split trailing "with <N> <things>" when it starts a brand-new counted group (e.g. "add 5 coins with 2 ghosts")
                for (const s of sub) {
                    const withParts = s.split(/\s+with\s+(?=(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|a\s+(?:boss|chest|goal|flag|portal|pet|zombie|ghost|dragon|lava|spike|wall|moving|bouncy|spring)|an\s+enemy|some\s+|no\s+))/i);
                    for (let wi = 0; wi < withParts.length; wi++) {
                        const wp = withParts[wi].trim();
                        if (!wp) continue;
                        // Keep "with 20 hp" / "with 5 hearts" / "with 2 damage" / "with wings" attached to the entity!
                        if (wi > 0 && /^(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:hp|health|damage|dmg|speed|points?)\b/i.test(wp)) {
                            out[out.length - 1] += ' with ' + wp;
                        } else if (wi > 0 && /^(?:a\s+|an\s+)?(?:crown|hat|antenna|bow|cape|glasses|sword|wings|halo)\b/i.test(wp)) {
                            out[out.length - 1] += ' with ' + wp;
                        } else {
                            out.push(wp);
                        }
                    }
                }
            }
            return out;
        }

        function parseRuleAction(actText) {
            const a = actText.trim().toLowerCase();
            const numM = a.match(/\b(\d+)\b/);
            const num = numM ? parseInt(numM[1], 10) : null;
            if (/\b(i win|you win|win the game|win)\b/.test(a)) return { action: 'win', desc: 'WIN' };
            if (/\b(i lose|you lose|game over|die|lose the game|lose)\b/.test(a) && !/\b(point|score|heart|life|hp)\b/.test(a)) return { action: 'lose', desc: 'LOSE' };
            if (/\b(double\s+(?:score|points)|2x\s+(?:score|points))\b/.test(a)) return { action: 'double_score', actionValue: num || 6, desc: `2x points (${num || 6}s)` };
            if (/\b(lose|minus|subtract|take)\s+(?:\d+\s+)?(points?|score)\b/.test(a)) return { action: 'score', actionValue: -(num || 25), desc: `-${num || 25} pts` };
            if (/\b(add|give|gain|get|plus|\+|earn)\s*(?:\d+\s*)?(points?|score)\b|\b\d+\s+(?:points?|score)\b/.test(a)) return { action: 'score', actionValue: num || 50, desc: `+${num || 50} pts` };
            if (/\b(lose|take|minus|hurt|damage)\b.*\b(heart|hearts|life|lives|damage|dmg)\b|\bdamage\s+\d+\b|\blose\s+\d+\s+heart/.test(a)) return { action: 'damage', actionValue: num || 1, desc: `-${num || 1} heart` };
            if (/\b(heal|gain|add|get|give|restore)\b.*\b(heart|hearts|life|lives|hp|health)\b|\bheal\b/.test(a)) return { action: 'heal', actionValue: num || 1, desc: `+${num || 1} heart` };
            if (/\b(speed\s*boost|boost|go fast|faster|sprint|turbo)\b/.test(a) && !/\b(enem|monster|boss|zombie|ghost)\b/.test(a)) return { action: 'boost', actionValue: num || 4, desc: `speed boost (${num || 4}s)` };
            if (/\b(shield)\b/.test(a)) return { action: 'shield', actionValue: num || 1, desc: `+${num || 1} shield` };
            if (/\b(invincible|god\s*mode|immortal|no damage)\b/.test(a)) return { action: 'invincible', actionValue: num || 4, desc: `invincible (${num || 4}s)` };
            if (/\b(grow|get bigger|bigger|giant)\b/.test(a)) return { action: 'grow', actionValue: 1, desc: 'grow hero' };
            if (/\b(shrink|get smaller|smaller|tiny)\b/.test(a)) return { action: 'shrink', actionValue: 1, desc: 'shrink hero' };
            if (/\b(respawn|reset position|go back to start|teleport home)\b/.test(a)) return { action: 'respawn', desc: 'respawn hero' };
            if (/\b(freeze|stop|stun)\b/.test(a)) return { action: 'freeze', actionValue: num || 3, desc: `freeze enemies (${num || 3}s)` };
            if (/\b(enem|monster|boss|zombie|ghost).*(faster|speed up|angry|turbo)\b/.test(a)) return { action: 'enemy_fast', desc: 'enemies faster' };
            if (/\b(enem|monster|boss|zombie|ghost).*(slower|slow down)\b/.test(a)) return { action: 'enemy_slow', desc: 'enemies slower' };
            if (/\b(chase)\b/.test(a)) return { action: 'chase', desc: 'enemies chase' };
            if (/\b(confetti|celebrate|party|fireworks)\b/.test(a)) return { action: 'confetti', desc: 'confetti' };
            if (/\b(say|show|popup|display)\s+["'“]?([^"'”]+)["'”]?$/i.test(actText.trim())) {
                const sm = actText.trim().match(/\b(?:say|show|popup|display)\s+["'“]?([^"'”]+)["'”]?$/i);
                const msg = sm ? sm[1].trim().slice(0, 36) : 'Nice!';
                return { action: 'say', text: msg, desc: `say "${msg}"` };
            }
            const themeM = THEMES.find(th => new RegExp(`\\b${th}\\b`).test(a));
            if (themeM && /\b(theme|world|background|sky|turn|change|make)\b/.test(a)) return { action: 'theme', actionTarget: themeM, desc: `theme ${themeM}` };
            if (/\b(rain|drop from sky|fall from sky)\b/.test(a)) {
                const k = [...COLLECT_KINDS, ...ENEMY_KINDS, 'fireball'].find(x => new RegExp(`\\b${x}s?\\b`).test(a)) || 'coin';
                return { action: 'rain', actionTarget: k, actionValue: clamp(num || 3, 1, 8), desc: `rain ${num || 3} ${k}s` };
            }
            if (/\b(spawn|add|summon|drop|create|make)\b/.test(a)) {
                const k = [...ENEMY_KINDS, ...COLLECT_KINDS].find(x => new RegExp(`\\b${x}s?\\b`).test(a)) || 'coin';
                return { action: 'spawn', actionTarget: k, actionValue: clamp(num || 1, 1, 6), desc: `spawn ${num || 1} ${k}` };
            }
            if (/\b(shoot|fire|blast)\b/.test(a)) {
                const wp = a.includes('fireball') ? 'fireball' : (a.includes('star') ? 'star' : 'laser');
                return { action: 'shoot', actionTarget: wp, desc: `shoot ${wp}` };
            }
            if (/\b(jump|bounce|hop)\b/.test(a)) return { action: 'jump', desc: 'jump' };
            return null;
        }

        function tryParseRuleClause(text) {
            let m = text.match(/^(?:when|if|whenever)\s+(.+?)(?:\s*,?\s*then\s+|\s*,\s*|\s*->\s*)(.+)$/i);
            if (!m) {
                m = text.match(/^(?:when|if|whenever)\s+(.+?)\s+((?:give|add|gain|earn|lose|minus|win|die|heal|damage|hurt|spawn|summon|drop|rain|freeze|stop|stun|shoot|fire|jump|bounce|respawn|grow|shrink|say|show|popup|display|make|turn|change|set|confetti|celebrate|i\s+win|you\s+win|i\s+lose|game\s+over|speed\s*boost|double\s+points|double\s+score|2x\s+points)\b.+)$/i);
            }
            if (!m) return null;
            const cond = m[1].trim().toLowerCase();
            const act = parseRuleAction(m[2]);
            if (!act) return null;
            let rule = null, condDesc = '';
            const numM = cond.match(/\b(\d+)\b/);
            const num = numM ? parseInt(numM[1], 10) : 0;
            if (/\b(score|points?)\b/.test(cond) && num > 0) {
                rule = { trigger: 'score', target: '', value: num };
                condDesc = `score >= ${num}`;
            } else if (/\b(defeat|kill|destroy|beat)\b.*\b(all\s+enemies|every\s+enemy|everyone)\b/.test(cond)) {
                rule = { trigger: 'killall', target: '', value: 0 };
                condDesc = 'all enemies defeated';
            } else if (/\b(defeat|kill|destroy|beat)\b/.test(cond)) {
                const tgt = cond.includes('boss') ? 'boss' : (ENEMY_KINDS.find(k => new RegExp(`\\b${k}s?\\b`).test(cond)) || 'enemy');
                rule = { trigger: 'defeat', target: tgt, value: 0 };
                condDesc = `defeat ${tgt}`;
            } else if (/\b(collect|get|grab|have)\s+(\d+)\s+(coins?|stars?|gems?)\b/.test(cond)) {
                const cm = cond.match(/\b(\d+)\s+(coin|star|gem)/);
                rule = { trigger: 'collect_count', target: cm[2], value: parseInt(cm[1], 10) };
                condDesc = `collect ${cm[1]} ${cm[2]}s`;
            } else if (/\b(touch|hit|collect|grab|eat|get|reach|pick up|step on|open)\b/.test(cond)) {
                const tgt = cond.includes('boss') ? 'boss'
                    : (/\b(flag|goal|finish)\b/.test(cond) ? 'goal'
                    : (/\b(chest|treasure)\b/.test(cond) ? 'chest'
                    : (/\b(portal)\b/.test(cond) ? 'portal'
                    : (/\b(lava|spikes?|water|ice|mud|heal|bounce)\b/.test(cond) ? cond.match(/\b(lava|spike|water|ice|mud|heal|bounce)\b/)[1].replace(/^spike$/, 'spikes')
                    : (COLLECT_KINDS.find(k => new RegExp(`\\b${k}s?\\b`).test(cond))
                    || ENEMY_KINDS.find(k => new RegExp(`\\b${k}s?\\b`).test(cond))
                    || (/\b(enemy|enemies|hazard|monster)\b/.test(cond) ? 'enemy' : ''))))));
                if (tgt) {
                    const isCol = COLLECT_KINDS.includes(tgt);
                    rule = { trigger: isCol ? 'collect' : 'touch', target: tgt, value: 0 };
                    condDesc = `${rule.trigger} ${tgt}`;
                }
            } else if (/\b(jump)\b/.test(cond)) {
                rule = { trigger: 'jump', target: '', value: 0 }; condDesc = 'jump';
            } else if (/\b(shoot|fire)\b/.test(cond)) {
                rule = { trigger: 'shoot', target: '', value: 0 }; condDesc = 'shoot';
            } else if (/\b(hurt|damaged|take damage|hit)\b/.test(cond)) {
                rule = { trigger: 'hurt', target: '', value: 0 }; condDesc = 'hurt';
            } else if (/\b(time|timer|seconds?)\b/.test(cond) && num > 0) {
                rule = { trigger: 'time', target: '', value: num }; condDesc = `time <= ${num}s`;
            }
            if (!rule) return null;
            const full = Object.assign({ trigger: 'touch', target: '', value: 0, action: 'score', actionTarget: '', actionValue: 1, text: '', cooldown: 0.35 }, rule, act);
            delete full.desc;
            if (worldRules.length >= 16) worldRules.shift();
            worldRules.push(full);
            return `⚙️ Rule: IF ${condDesc} → ${act.desc}`;
        }

        function tryParseSpawnerClause(text) {
            const lower = text.toLowerCase();
            // "rain coins", "rain fireballs every 2 seconds", "make it rain stars"
            const rainM = lower.match(/\b(?:make it )?rain\s+(?:(\d+|a|an|one|two|three|four|five)\s+)?([a-z]+)(?:\s+every\s+(\d+(?:\.\d+)?)\s*s(?:ec(?:ond)?s?)?)?/);
            if (rainM) {
                const rawKind = rainM[2];
                const isWeather = rawKind === 'from' || rawKind === 'hard' || rawKind === 'forever' || rawKind === 'outside' || rawKind === 'every' || rawKind === 'in';
                const kind = COLLECT_KINDS.find(k => rawKind === k || rawKind === k + 's')
                    || ENEMY_KINDS.find(k => rawKind === k || rawKind === k + 's')
                    || (rawKind === 'fireballs' || rawKind === 'fireball' ? 'fireball' : null);
                if (kind && !isWeather) {
                    const cnt = rainM[1] ? clamp(WORD_NUMS[rainM[1]] || parseInt(rainM[1], 10) || 1, 1, 5) : 1;
                    const interval = rainM[3] ? clamp(parseFloat(rainM[3]), 0.5, 20) : 1.4;
                    const isEnemy = ENEMY_KINDS.includes(kind) || kind === 'fireball';
                    if (worldSpawners.length >= 8) worldSpawners.shift();
                    worldSpawners.push({ kind: kind === 'fireball' ? 'bomb' : kind, category: isEnemy ? 'enemy' : 'collect', count: cnt, interval, mode: 'rain' });
                    return `🌧️ Raining ${kind}s every ${interval}s!`;
                }
            }
            // "spawn 2 zombies every 5 seconds" / "every 4 seconds spawn a coin"
            const evM = lower.match(/(?:(?:spawn|add|drop|summon|create)\s+(?:(\d+|a|an|one|two|three|four|five)\s+)?([a-z]+)\s+every\s+(\d+(?:\.\d+)?)\s*(?:s|sec|secs|second|seconds)\b|every\s+(\d+(?:\.\d+)?)\s*(?:s|sec|secs|second|seconds)\s+(?:spawn|add|drop|summon|create)\s+(?:(\d+|a|an|one|two|three|four|five)\s+)?([a-z]+))/);
            if (evM) {
                const cntRaw = evM[1] || evM[5] || '1';
                const kRaw = evM[2] || evM[6] || 'coin';
                const intRaw = evM[3] || evM[4] || '3';
                const normK = VOCAB_SYNONYMS[kRaw] || (kRaw.endsWith('s') ? kRaw.slice(0, -1) : kRaw);
                const isCol = COLLECT_KINDS.includes(normK);
                const isEn = ENEMY_KINDS.includes(normK) || normK === 'enemy' || normK === 'monster';
                if (isCol || isEn) {
                    const cnt = clamp(WORD_NUMS[cntRaw] || parseInt(cntRaw, 10) || 1, 1, 5);
                    const interval = clamp(parseFloat(intRaw), 0.5, 30);
                    const kind = normK === 'enemy' ? 'monster' : normK;
                    if (worldSpawners.length >= 8) worldSpawners.shift();
                    worldSpawners.push({ kind, category: isEn ? 'enemy' : 'collect', count: cnt, interval, mode: 'random' });
                    return `⏱️ Spawner: ${cnt} ${kind}${cnt > 1 ? 's' : ''} every ${interval}s!`;
                }
            }
            return null;
        }

        // Auto-build a complete themed playable game when the user asks "make me a cool space game" / "surprise me"
        function autoBuildFullGame(tokens, rawText) {
            pushUndo();
            const lower = String(rawText || '').toLowerCase();
            const wantedTheme = tokens.find(t => THEMES.includes(t) && t !== 'blank');
            const themesPool = ['space', 'lava', 'candy', 'forest', 'ocean', 'night', 'rainbow', 'snow', 'sky', 'jungle', 'haunted', 'pixel', 'sunset', 'cyber'];
            cfg.theme = wantedTheme || (/\b(haunted|horror|spooky|ghost|zombie)\b/.test(lower) ? 'haunted' : (/\b(cyber|robot|laser)\b/.test(lower) ? 'cyber' : themesPool[Math.floor(Math.random() * themesPool.length)]));
            const wantedShape = tokens.find(t => SHAPES.includes(t));
            const shapeByTheme = {
                space: 'rocket', lava: 'dragon', candy: 'unicorn', forest: 'cat',
                ocean: 'circle', night: 'ninja', rainbow: 'star', snow: 'dino',
                sky: 'cat', desert: 'car', jungle: 'dino', haunted: 'wizard', pixel: 'knight', sunset: 'dragon', cyber: 'robot'
            };
            cfg.charShape = wantedShape || shapeByTheme[cfg.theme] || 'cat';
            const colTok = tokens.find(t => COLOR_NAMES[t]);
            cfg.charColor = colTok ? COLOR_NAMES[colTok] : (cfg.theme === 'lava' ? '#ef4444' : cfg.theme === 'candy' ? '#ec4899' : '#38bdf8');
            cfg.charAccessory = tokens.find(t => ACCESSORIES.includes(t) && t !== 'none') || (cfg.charShape === 'dragon' ? 'wings' : 'crown');
            const isDoodle = /\bdoodle\b/.test(lower);
            const isObby = /\b(obby|parkour|floor is lava)\b/.test(lower);
            const isBossRush = /\bboss\s*rush\b/.test(lower);
            const isSurvival = /\b(surviv|wave|zombie|dodge|endless)\b/.test(lower);
            const isPeaceful = /\b(peaceful|cozy|relax|no enemies)\b/.test(lower);
            const isHard = /\b(hard|extreme|insane|nightmare|impossible)\b/.test(lower);
            const isEasy = /\b(easy|simple|chill)\b/.test(lower);
            cfg.gravity = isDoodle || isObby || tokens.includes('gravity') || /\bplatformer\b/.test(lower);
            cfg.doodleJump = isDoodle;
            cfg.jumpButton = cfg.gravity;
            cfg.floorIsLava = /\bfloor is lava\b/.test(lower) || isObby;
            cfg.weapon = isPeaceful ? 'none' : (tokens.includes('fireball') ? 'fireball' : (tokens.includes('laser') || tokens.includes('shoot') || isBossRush || isSurvival || cfg.theme === 'space' || cfg.theme === 'cyber' ? 'laser' : (cfg.charShape === 'dragon' ? 'fireball' : 'none')));
            cfg.shootButton = cfg.weapon !== 'none';
            cfg.maxHearts = isHard ? 3 : (isEasy ? 8 : 5);
            cfg.timer = isSurvival ? 90 : 90;
            cfg.speed = isHard ? 280 : 260;
            cfg.enemySpeed = isHard ? 1.55 : (isEasy ? 0.65 : 1.0);
            cfg.enemyChase = isSurvival || /\bchase\b/.test(lower);
            cfg.weather = cfg.theme === 'haunted' ? 'storm' : (cfg.theme === 'snow' ? 'snow' : 'none');
            cfg.gameName = `${cfg.theme[0].toUpperCase() + cfg.theme.slice(1)} ${cfg.charShape[0].toUpperCase() + cfg.charShape.slice(1)}`;
            heroPlaced = true;
            heroPos = { x: isObby ? 90 : W / 2, y: isObby ? GROUND_Y - 120 : GROUND_Y - 56 };
            worldCoins = []; worldHazards = []; worldPlatforms = []; worldPortals = []; worldChests = []; worldBgProps = [];
            worldZones = []; worldPets = []; worldGoal = null; worldRules = []; worldSpawners = [];
            for (let i = 0; i < 6; i++) spawnCoin('coin');
            for (let i = 0; i < 2; i++) spawnCoin('star');
            spawnCoin('gem');
            const enemyKind = tokens.find(t => ENEMY_KINDS.includes(t)) || (cfg.theme === 'night' || cfg.theme === 'haunted' ? 'ghost' : cfg.theme === 'space' ? 'alien' : cfg.theme === 'lava' ? 'dragon' : 'monster');
            const hasBoss = tokens.includes('boss') || isBossRush;
            if (!isPeaceful) {
                if (isBossRush) {
                    spawnHazard('dragon', true, '🐉', 'Dragon Boss', { hp: 12, shoots: 'fireball' });
                    spawnHazard('boss', true, '👹', 'Mega Boss', { hp: 15, ai: 'chase' });
                    worldCoins = [];
                } else {
                    for (let i = 0; i < (hasBoss ? 2 : (isHard ? 4 : 3)); i++) spawnHazard(enemyKind, false);
                    if (hasBoss) spawnHazard('boss', true, '👹', 'Boss', { hp: isHard ? 12 : 6, shoots: isHard ? 'fireball' : 'none' });
                }
                if (isSurvival) worldSpawners.push({ kind: enemyKind, category: 'enemy', count: 1, interval: isHard ? 3.5 : 5.5, mode: 'random' });
            }
            if (isDoodle) {
                spawnDoodleJumpPlatforms();
            } else if (isObby) {
                spawnPlatform('normal', 100, GROUND_Y - 68, 120);
                spawnPlatform('bounce', 260, GROUND_Y - 120, 100);
                spawnPlatform('moving', 430, GROUND_Y - 180, 110);
                spawnPlatform('spring', 560, GROUND_Y - 220, 100);
                spawnPlatform('normal', 680, GROUND_Y - 290, 120);
                worldGoal = { x: 685, y: GROUND_Y - 324, icon: '🏁' };
            } else if (cfg.gravity) {
                for (let i = 0; i < 4; i++) spawnPlatform();
            }
            saveConfig(true);
            return `✨ Built “${cfg.gameName}” (${cfg.theme} world, ${cfg.charShape} hero, ${worldCoins.length} collectibles, ${worldHazards.length} enemies${cfg.weapon !== 'none' ? ', ' + cfg.weapon + ' blaster' : ''}${cfg.gravity ? ', platformer jumps' : ''}${cfg.floorIsLava ? ', lava floor' : ''})! Press ▶ PLAY or type play!`;
        }

        // ---------------- THE NATURAL-LANGUAGE COMMAND PARSER (whitelist only) ----------------
        function runCommand(raw) {
            const text = String(raw == null ? '' : raw).trim();
            if (!text) return false;
            const lowerAll = text.toLowerCase();
            if (cmdHistory[cmdHistory.length - 1] !== text) {
                cmdHistory.push(text);
                if (cmdHistory.length > 40) cmdHistory.shift();
            }
            cmdHistIdx = cmdHistory.length;
            const say = (msg, ok) => {
                commandLog.push({ text: `▸ ${text} → ${msg}`, ok: !!ok });
                if (commandLog.length > 60) commandLog.shift();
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
                return say('💬 Try complex commands! • Rules: "when I touch a coin give 50 points", "if score reaches 200 win" • Spawners: "spawn 2 zombies every 5 seconds", "rain stars" • Layouts: "add 8 coins in a circle", "put a coin on every platform", "add a 3x3 grid of gems" • Entities: "add a giant red dragon boss with 20 hp that shoots fireballs and chases me", "make all enemies slower", "turn coins into gems" • Arena: "floor is lava", "add a finish flag at top right", "add a pet dog that collects coins", "storm weather", "double jump", "stomp enemies" • Also: repeat 3 times, undo, redo, save, play, reset!', true);
            }
            if (/^(undo|go back|oops|take that back)$/.test(lowerAll)) {
                if (!undoStack.length) return say('↩️ Nothing to undo yet!', false);
                redoStack.push(snapshotState());
                restoreSnapshot(undoStack.pop());
                return say('↩️ Undid your last change!', true);
            }
            if (/^(redo|undo undo)$/.test(lowerAll)) {
                if (!redoStack.length) return say('↪️ Nothing to redo!', false);
                undoStack.push(snapshotState());
                restoreSnapshot(redoStack.pop());
                return say('↪️ Redid that change!', true);
            }
            if (/^(stop|edit|design|build|back to design)$/.test(lowerAll)) {
                goDesign();
                return say('🛠️ Back in Design mode!', true);
            }
            if (/^(pause|pause game)$/.test(lowerAll)) {
                if (active && !paused) togglePause();
                return say('⏸️ Paused!', true);
            }
            if (/^(resume|unpause)$/.test(lowerAll)) {
                if (active && paused) togglePause();
                return say('▶ Resumed!', true);
            }
            if (/^(restart|replay|try again)$/.test(lowerAll)) {
                if (!heroPlaced) return say('🧍 Add a hero first!', false);
                startPlay();
                return say('🔄 Restarted!', true);
            }
            if (/^(reset|clear all|clear everything|start over|new game|blank|erase everything|delete everything)$/.test(lowerAll)) {
                pushUndo();
                resetWorld();
                return say('🌌 Blank again — nothing here. Just tell me what to build!', true);
            }

            // 3. Expand "repeat N times <body...>"
            let workText = text;
            const repM = text.match(/^(?:repeat|do)\s+(\d+|once|twice|thrice|one|two|three|four|five|six|seven|eight|nine|ten)\s+times?\s*[:,-]?\s*(.+)$/i);
            if (repM) {
                const reps = clamp(WORD_NUMS[repM[1].toLowerCase()] || parseInt(repM[1], 10) || 1, 1, 10);
                workText = Array.from({ length: reps }, () => repM[2]).join('; ');
            }

            // 4. Split multi-clause conversational input into clauses (single undo snapshot per prompt!)
            const clauses = splitNaturalClauses(workText);
            if (clauses.length > 1) {
                const batchSnap = snapshotState();
                const results = [];
                let anyOk = false;
                let anyBad = false;
                const badClauses = [];
                let wantsPlayAtEnd = false;
                _inBatchUndo = true;
                try {
                    for (const cl of clauses) {
                        if (/^(?:play|start|start game|start the game|start playing|let(?:'| )?s play|let me play|run|go|begin)$/i.test(cl.trim())) {
                            wantsPlayAtEnd = true;
                            continue;
                        }
                        const r = executeClause(cl, true);
                        if (r.ok) { anyOk = true; results.push(r.msg); }
                        else { anyBad = true; badClauses.push(cl); }
                    }
                } finally {
                    _inBatchUndo = false;
                }
                if (anyOk) {
                    undoStack.push(batchSnap);
                    if (undoStack.length > 30) undoStack.shift();
                    redoStack = [];
                    if (wantsPlayAtEnd && heroPlaced) {
                        startPlay();
                        results.push(`▶ Playing “${cfg.gameName}”!`);
                    }
                    const joined = results.join(' • ') + (badClauses.length && results.length < 2 ? ` (skipped: ${badClauses[0]})` : '');
                    return say(joined, !anyBad || results.length >= 2);
                }
                if (wantsPlayAtEnd) {
                    if (!heroPlaced) return say('🧍 Add a hero first! Try: add hero cat', false);
                    startPlay();
                    return say(`▶ Playing “${cfg.gameName}”!`, true);
                }
                return say(`🤔 I didn't understand “${text}”. Try: "make a red cat with 5 coins in space" or "add hero cat"`, false);
            }
            const single = executeClause(clauses[0] || workText, false);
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
                if (xTok) return clamp(parseInt(xTok[1], 10) || 1, 1, 40);
                // Ignore coordinates like "at 200, 300" and "3x3" and "20 hp" when picking entity count
                const cleaned = lower
                    .replace(/\b(?:at\s+)?(?:x\s*[:=]?\s*)?\d{2,3}\s*(?:,\s*|\s+y\s*[:=]?\s*|\s+by\s+)\d{2,3}\b/g, '')
                    .replace(/\b\d+\s*[x×]\s*\d+\b/g, '')
                    .replace(/\b\d+\s*(?:hp|health|damage|dmg|points?|pts?|seconds?|secs?|minutes?|mins?|px|percent|%)\b/g, '')
                    .replace(/\b(?:speed|timer|gravity|score|worth)\s+(?:to\s+|of\s+|at\s+)?\d+\b/g, '');
                const numM = cleaned.match(/\b(\d+)\b/);
                if (numM) return clamp(parseInt(numM[1], 10) || 1, 1, 40);
                const wNum = cleaned.split(/\s+/).find(t => WORD_NUMS[t] !== undefined && t !== 'a' && t !== 'an' && WORD_NUMS[t] > 0);
                if (wNum) return clamp(WORD_NUMS[wNum], 1, 40);
                return fallback !== undefined ? fallback : 1;
            };
            const hasExplicitCount = () => {
                const cleaned = lower
                    .replace(/\b(?:at\s+)?(?:x\s*[:=]?\s*)?\d{2,3}\s*(?:,\s*|\s+y\s*[:=]?\s*|\s+by\s+)\d{2,3}\b/g, '')
                    .replace(/\b\d+\s*(?:hp|health|damage|dmg|points?|pts?|seconds?|secs?|minutes?|mins?|px)\b/g, '')
                    .replace(/\b(?:speed|timer|gravity|score|worth)\s+(?:to\s+|of\s+|at\s+)?\d+\b/g, '');
                return /\b\d+\b/.test(cleaned) || cleaned.split(/\s+/).some(t => WORD_NUMS[t] !== undefined && t !== 'a' && t !== 'an' && WORD_NUMS[t] > 0);
            };

            // 0a) Conditional rule clause ("when/if ... then ...")
            if (/^(?:when|if|whenever)\b/i.test(text)) {
                const snapR = snapshotState();
                const rMsg = tryParseRuleClause(text);
                if (rMsg) {
                    if (!_inBatchUndo) { undoStack.push(snapR); redoStack = []; }
                    return { ok: true, msg: rMsg };
                }
            }

            // 0b) Spawner / rain clause ("spawn 2 zombies every 5 seconds", "rain stars")
            const snapSp = snapshotState();
            const spMsg = tryParseSpawnerClause(text);
            if (spMsg) {
                if (!_inBatchUndo) { undoStack.push(snapSp); redoStack = []; }
                return { ok: true, msg: spMsg };
            }

            // 0c) Inline meta commands inside multi-clause prompts
            if (/^(undo|redo|stop|edit|design)$/.test(lower)) {
                if (lower === 'undo' && undoStack.length) { redoStack.push(snapshotState()); restoreSnapshot(undoStack.pop()); return { ok: true, msg: '↩️ Undid' }; }
                if (lower === 'redo' && redoStack.length) { undoStack.push(snapshotState()); restoreSnapshot(redoStack.pop()); return { ok: true, msg: '↪️ Redid' }; }
                if (lower === 'stop' || lower === 'edit' || lower === 'design') { goDesign(); return { ok: true, msg: '🛠️ Design mode' }; }
            }

            // 0d) Repeat inside a sub-clause
            const subRepM = text.match(/^(?:repeat|do)\s+(\d+|once|twice|thrice|one|two|three|four|five|six|seven|eight|nine|ten)\s+times?\s*[:,-]?\s*(.+)$/i);
            if (subRepM) {
                const reps = clamp(WORD_NUMS[subRepM[1].toLowerCase()] || parseInt(subRepM[1], 10) || 1, 1, 10);
                const snapLoop = snapshotState();
                const prevBatch = _inBatchUndo;
                _inBatchUndo = true;
                let okCnt = 0, lastMsg = '';
                try {
                    for (let i = 0; i < reps; i++) {
                        const r = executeClause(subRepM[2], true);
                        if (r.ok) { okCnt++; lastMsg = r.msg; }
                    }
                } finally { _inBatchUndo = prevBatch; }
                if (okCnt > 0) {
                    if (!_inBatchUndo) { undoStack.push(snapLoop); redoStack = []; }
                    return { ok: true, msg: `🔁 ×${okCnt}: ${lastMsg}` };
                }
            }

            // Whole-game builder ("make a cool space platformer game", "build me a dragon boss game", "surprise me")
            if (/surprise me|random game|auto build|(?:make|build|create|give me)\s+(?:me\s+)?(?:a\s+|an\s+)?(?:(?:[a-z0-9-]+\s+){0,6})?game\b/i.test(lower) && !has('name', 'title', 'save', 'start', 'play', 'reset', 'new', 'win', 'lose', 'over')) {
                return { ok: true, msg: autoBuildFullGame(tokens, text) };
            }

            // Play / Start (avoid hijacking "let me play as a cat" or "play button")
            const isPlayAs = /\bplay\s+as\b|\bplay\s+button\b/.test(lower);
            if (!isPlayAs && (lower === 'play' || lower === 'start' || lower === 'start game' || lower === 'run' || lower === 'go' || lower === 'begin' ||
                /^(?:please\s+)?(?:let(?:'| )?s|let me|now|go|start|begin|run)\s+(?:play|playing|start(?:ing)?(?:\s+the)?\s+game|the\s+game|test\s+it|try\s+it)$/.test(lower) ||
                /\b(start the game|start playing|let me play|lets play|let's play|play the game|play my game|test it|try it)\b/.test(lower))) {
                if (!heroPlaced) return { ok: false, msg: '🧍 Add a hero first! Try: add hero cat' };
                startPlay();
                return { ok: true, msg: `▶ Playing “${cfg.gameName}”!` };
            }

            // Save / Load
            if (lower === 'save' || /\bsave(\s+my|\s+the)?\s+game\b/.test(lower) || lower === 'save it') {
                saveConfig(true);
                return { ok: true, msg: '💾 Saved your game on this device!' };
            }
            if (lower === 'load' || /\bload(\s+my|\s+the)?\s+game\b/.test(lower)) {
                loadConfig();
                return { ok: true, msg: `📂 Loaded “${cfg.gameName}”!` };
            }

            // Rename game / title
            if (/\b(game\s+name|title|call\s+the\s+game|name\s+the\s+game|rename\s+the\s+game)\b/i.test(lower)) {
                const m = text.match(/(?:game\s+name|title|call\s+the\s+game|name\s+the\s+game|rename\s+the\s+game)\s+(?:to\s+|is\s+)?(.+)/i);
                const nm = m ? m[1].replace(/^["'“]|["'”]$/g, '').trim().slice(0, 28) : '';
                if (nm) { pushUndo(); cfg.gameName = nm; return { ok: true, msg: `🏷️ Game titled “${nm}”!` }; }
            }

            // Rename boss / enemy
            const renBossM = text.match(/\b(?:rename|name|call)\s+(?:the\s+)?boss\s+(?:to\s+|is\s+)?["'“]?([^"'”]+)["'”]?$/i);
            if (renBossM) {
                const b = worldHazards.find(h => h.boss);
                if (b) {
                    pushUndo();
                    b.label = renBossM[1].trim().slice(0, 20);
                    return { ok: true, msg: `👹 Boss named “${b.label}”!` };
                }
            }

            // Rename hero (skip if spawning/modifying an entity with "named X")
            if (!/\b(add|spawn|put|place)\b/.test(lower) && !/\b(boss|enemy|enemies|monster|pet)\b/.test(lower) &&
                (lower.startsWith('rename') || has('name') || /\bcall\s+(?:me|hero|him|her|it)\b/.test(lower)) && !/\bgame\s+name\b/.test(lower)) {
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

            // Replace / turn A into B ("turn all coins into gems", "replace bombs with ghosts")
            const repObjM = lower.match(/\b(?:turn|replace|change|convert|swap)\s+(?:all\s+|every\s+|the\s+)?([a-z]+)\s+(?:into|with|to|for)\s+(?:a\s+|an\s+)?([a-z]+)\b/);
            if (repObjM) {
                const src = VOCAB_SYNONYMS[repObjM[1]] || (repObjM[1].endsWith('s') ? repObjM[1].slice(0, -1) : repObjM[1]);
                const dst = VOCAB_SYNONYMS[repObjM[2]] || (repObjM[2].endsWith('s') ? repObjM[2].slice(0, -1) : repObjM[2]);
                if (COLLECT_KINDS.includes(src) && COLLECT_KINDS.includes(dst) && src !== dst) {
                    let cnt = 0;
                    pushUndo();
                    for (const c of worldCoins) { if (c.kind === src) { c.kind = dst; cnt++; } }
                    if (cnt > 0) return { ok: true, msg: `✨ Turned ${cnt} ${src}s into ${dst}s!` };
                }
                if ((ENEMY_KINDS.includes(src) || src === 'enemy') && (ENEMY_KINDS.includes(dst) || THING_EMOJIS[dst])) {
                    let cnt = 0;
                    pushUndo();
                    for (const h of worldHazards) {
                        if (src === 'enemy' || h.kind === src || (src === 'boss' && h.boss)) {
                            h.kind = ENEMY_KINDS.includes(dst) ? dst : 'custom';
                            h.icon = THING_EMOJIS[dst] || ENEMY_ICON[h.kind] || '👾';
                            h.label = dst[0].toUpperCase() + dst.slice(1);
                            cnt++;
                        }
                    }
                    if (cnt > 0) return { ok: true, msg: `✨ Replaced ${cnt} ${src}(s) with ${dst}s!` };
                }
                const platKinds = ['normal', 'bounce', 'moving', 'spring'];
                const dstPlat = dst === 'bouncy' ? 'bounce' : dst;
                if (src === 'platform' && platKinds.includes(dstPlat) && worldPlatforms.length) {
                    pushUndo();
                    for (const pl of worldPlatforms) { pl.kind = dstPlat; pl.vx = dstPlat === 'moving' ? 85 : 0; }
                    return { ok: true, msg: `🧱 Turned all platforms into ${dstPlat}!` };
                }
            }

            // Scatter / Shuffle / Spread out
            if (/\b(scatter|shuffle|spread out|randomize positions?)\b/.test(lower)) {
                pushUndo();
                let cnt = 0;
                const doAll = !has('coin', 'coins', 'star', 'stars', 'enemy', 'enemies', 'platform');
                if (doAll || has('coin', 'coins', 'star', 'stars', 'gem')) {
                    for (const c of worldCoins) { c.x = 50 + Math.random() * (W - 100); c.y = 92 + Math.random() * (GROUND_Y - 126); cnt++; }
                }
                if (doAll || has('enemy', 'enemies', 'hazard', 'boss')) {
                    for (const h of worldHazards) { h.x = 80 + Math.random() * (W - 160); h.y = 100 + Math.random() * 200; h.homeX = h.x; h.homeY = h.y; cnt++; }
                }
                if (cnt > 0) return { ok: true, msg: `🎲 Scattered ${cnt} objects!` };
            }

            // Clone / Duplicate / Copy
            if (/\b(clone|duplicate|copy)\b/.test(lower)) {
                pushUndo();
                let added = 0;
                if (has('boss')) {
                    const bosses = worldHazards.filter(h => h.boss);
                    for (const b of bosses) if (worldHazards.length < 35) { worldHazards.push(Object.assign({}, b, { x: clamp(b.x + 80, 44, W - 44) })); added++; }
                } else if (has('enemy', 'enemies', 'monster')) {
                    const snapH = worldHazards.slice();
                    for (const h of snapH) if (worldHazards.length < 35) { worldHazards.push(Object.assign({}, h, { x: clamp(h.x + 60, 44, W - 44), y: clamp(h.y + 30, 80, GROUND_Y - 30) })); added++; }
                } else if (has('coin', 'coins', 'star', 'stars', 'gem')) {
                    const snapC = worldCoins.slice();
                    for (const c of snapC) if (worldCoins.length < 80) { worldCoins.push(Object.assign({}, c, { x: clamp(c.x + 40, 36, W - 36) })); added++; }
                }
                if (added > 0) return { ok: true, msg: `🧬 Cloned +${added}!` };
            }

            // Remove / Clear / Delete specific pieces
            if (has('remove', 'clear', 'delete', 'erase') && !/\bwebsite\b/.test(lower)) {
                pushUndo();
                const all = has('all', 'every');
                const expN = hasExplicitCount() ? extractCount(1) : 0;
                if (has('rules', 'rule')) { worldRules = []; return { ok: true, msg: '⚙️ Rules cleared!' }; }
                if (has('spawner', 'spawners')) { worldSpawners = []; return { ok: true, msg: '⏱️ Spawners cleared!' }; }
                if (has('weather', 'rain', 'snow', 'storm', 'wind') && !has('theme')) { cfg.weather = 'none'; return { ok: true, msg: '☀️ Weather cleared!' }; }
                if (has('log')) { commandLog = []; return { ok: true, msg: '🧹 Log cleared!' }; }
                if (has('goal', 'flag', 'finish')) { worldGoal = null; return { ok: true, msg: '🏁 Goal removed!' }; }
                if (has('pet')) { worldPets = all || rawLower.includes('pets') ? [] : worldPets.slice(0, -1); return { ok: true, msg: '🐾 Pet removed!' }; }
                if (/\b(lava floor|floor is lava)\b/.test(lower)) { cfg.floorIsLava = false; return { ok: true, msg: '🌋 Lava floor removed!' }; }
                const zKindRem = ZONE_KINDS.find(z => rawLower.includes(z) || rawLower.includes(z + 's') || (z === 'spikes' && rawLower.includes('spike')));
                if (zKindRem && (worldZones.length || (zKindRem === 'lava' && cfg.floorIsLava))) {
                    if (zKindRem === 'lava' && cfg.floorIsLava) cfg.floorIsLava = false;
                    worldZones = (all || !expN) ? worldZones.filter(z => z.kind !== zKindRem) : worldZones;
                    return { ok: true, msg: `🧱 Removed ${zKindRem}!` };
                }
                if (has('button', 'buttons') && has('jump')) { cfg.jumpButton = false; return { ok: true, msg: '🦘 Jump button removed!' }; }
                if (has('button', 'buttons') && has('shoot')) { cfg.shootButton = false; return { ok: true, msg: '🔥 Shoot button removed!' }; }
                if (has('chest')) {
                    if (expN > 0) worldChests.splice(Math.max(0, worldChests.length - expN), expN);
                    else if (all || rawLower.includes('chests')) worldChests = [];
                    else worldChests.pop();
                    return { ok: true, msg: '🧰 Treasure chests removed!' };
                }
                if (has('background')) {
                    const specificBg = rawLower.find(w => THING_EMOJIS[w]);
                    if (specificBg) worldBgProps = worldBgProps.filter(b => b.kind !== specificBg && b.icon !== THING_EMOJIS[specificBg]);
                    else { worldBgProps = []; if (cfg.theme !== 'blank') cfg.theme = 'blank'; }
                    return { ok: true, msg: '🖼️ Background cleared!' };
                }
                if (has('coin', 'coins')) {
                    if (expN > 0) {
                        for (let r = 0; r < expN; r++) {
                            const idx = worldCoins.map(c => c.kind).lastIndexOf('coin');
                            if (idx >= 0) worldCoins.splice(idx, 1); else break;
                        }
                    } else if (all || rawLower.includes('coins')) worldCoins = worldCoins.filter(c => c.kind !== 'coin');
                    else worldCoins.pop();
                    return { ok: true, msg: '🪙 Coins removed!' };
                }
                if (has('star', 'stars')) {
                    if (expN > 0) {
                        for (let r = 0; r < expN; r++) { const i = worldCoins.map(c => c.kind).lastIndexOf('star'); if (i >= 0) worldCoins.splice(i, 1); }
                    } else if (all || rawLower.includes('stars')) worldCoins = worldCoins.filter(c => c.kind !== 'star');
                    else { const i = worldCoins.map(c => c.kind).lastIndexOf('star'); if (i >= 0) worldCoins.splice(i, 1); }
                    return { ok: true, msg: '⭐ Stars removed!' };
                }
                if (has('gem', 'heart', 'boost') && !has('hearts')) {
                    const ck = has('gem') ? 'gem' : (has('boost') ? 'boost' : 'heart');
                    if (expN > 0) { for (let r = 0; r < expN; r++) { const i = worldCoins.map(c => c.kind).lastIndexOf(ck); if (i >= 0) worldCoins.splice(i, 1); } }
                    else worldCoins = worldCoins.filter(c => c.kind !== ck);
                    return { ok: true, msg: `${COLLECT_ICON[ck]} Removed ${ck}s!` };
                }
                if (has('enemy', 'enemies', 'hazard', 'hazards', ...ENEMY_KINDS)) {
                    const specE = ENEMY_KINDS.find(k => k !== 'boss' && (tokens.includes(k) || rawLower.includes(k + 's')));
                    if (has('boss') && !rawLower.includes('enemies')) {
                        worldHazards = (all || rawLower.includes('bosses')) ? worldHazards.filter(h => !h.boss) : worldHazards.filter((_, i, a) => i !== a.map(x => x.boss).lastIndexOf(true));
                    } else if (specE && !rawLower.includes('enemies')) {
                        if (expN > 0) { for (let r = 0; r < expN; r++) { const i = worldHazards.map(h => h.kind).lastIndexOf(specE); if (i >= 0) worldHazards.splice(i, 1); } }
                        else if (all || rawLower.some(w => w === specE + 's')) worldHazards = worldHazards.filter(h => h.kind !== specE);
                        else { const i = worldHazards.map(h => h.kind).lastIndexOf(specE); if (i >= 0) worldHazards.splice(i, 1); }
                    } else if (expN > 0) {
                        worldHazards.splice(Math.max(0, worldHazards.length - expN), expN);
                    } else if (all || rawLower.includes('enemies') || rawLower.includes('hazards')) worldHazards = [];
                    else worldHazards.pop();
                    return { ok: true, msg: '💣 Enemies removed!' };
                }
                if (has('platform') || has('doodle')) {
                    if (expN > 0) worldPlatforms.splice(Math.max(0, worldPlatforms.length - expN), expN);
                    else { worldPlatforms = []; cfg.doodleJump = false; }
                    return { ok: true, msg: '🧱 Platforms cleared!' };
                }
                if (has('portal')) { worldPortals = []; return { ok: true, msg: '🌀 Portals cleared!' }; }
                if (has('weapon', 'laser', 'fireball', 'shoot')) { cfg.weapon = 'none'; cfg.shootButton = false; return { ok: true, msg: '🔫 Blaster removed!' }; }
                if (has('gravity')) { cfg.gravity = false; cfg.doodleJump = false; return { ok: true, msg: '🪶 Gravity OFF (free movement)!' }; }
                if (has('accessory', ...ACCESSORIES)) { cfg.charAccessory = 'none'; return { ok: true, msg: '👑 Accessory removed!' }; }
                if (has('hero')) {
                    heroPlaced = false;
                    if (phase === 'play') phase = 'design';
                    return { ok: true, msg: '🧍 Character deleted!' };
                }
                if (!_inBatchUndo) undoStack.pop();
                return { ok: false, msg: '🗑️ Try: delete the character • remove 2 coins • remove ghosts • clear rules' };
            }

            // Modify existing enemies / boss / platforms ("make all enemies giant red and shoot fireballs", "make the boss 50 hp")
            const isModifyExisting = /\b(?:make|set|change|turn)\s+(?:all\s+(?:the\s+)?|every\s+|the\s+)(?:enemies|hazards|monsters|boss|bosses|ghosts|zombies|dragons|platforms)\b/.test(lower);
            if (isModifyExisting && !/\b(into|with)\s+(?:a\s+)?(?:coin|star|gem)\b/.test(lower)) {
                if (/\bplatforms?\b/.test(lower) && worldPlatforms.length) {
                    pushUndo();
                    const pMods = [];
                    for (const pl of worldPlatforms) {
                        if (/\b(wide|wider|big|bigger|long|longer)\b/.test(lower)) pl.w = clamp(pl.w + 50, 80, 280);
                        if (/\b(narrow|smaller|tiny|short)\b/.test(lower)) pl.w = clamp(pl.w - 40, 60, 280);
                        if (/\bmoving\b/.test(lower)) { pl.kind = 'moving'; pl.vx = pl.vx || 85; }
                        else if (/\bspring\b/.test(lower)) { pl.kind = 'spring'; pl.vx = 0; }
                        else if (/\b(bounce|bouncy|bouncing)\b/.test(lower)) { pl.kind = 'bounce'; pl.vx = 0; }
                        else if (/\bnormal|still|stop\b/.test(lower)) { pl.kind = 'normal'; pl.vx = 0; }
                    }
                    if (/\bwide|wider|big/.test(lower)) pMods.push('wider');
                    if (/\bmoving/.test(lower)) pMods.push('moving');
                    if (/\bspring/.test(lower)) pMods.push('spring');
                    if (/\bbounc/.test(lower)) pMods.push('bouncy');
                    if (/\bnormal|still|stop/.test(lower)) pMods.push('still');
                    if (pMods.length) return { ok: true, msg: `🧱 Platforms → ${pMods.join(', ')}!` };
                }
                if (worldHazards.length) {
                    const onlyBoss = /\bthe\s+boss\b|\bbosses\b/.test(lower);
                    const specKind = ENEMY_KINDS.find(k => k !== 'boss' && (tokens.includes(k) || rawLower.includes(k + 's')));
                    const targets = worldHazards.filter(h => onlyBoss ? h.boss : (specKind ? h.kind === specKind : true));
                    if (targets.length) {
                        const hpM = lower.match(/\b(\d+)\s*(?:hp|health)\b|\b(?:hp|health)\s+(?:to\s+)?(\d+)\b/);
                        const dmgM = lower.match(/\b(\d+)\s*(?:damage|dmg)\b/);
                        const colTokM = tokens.find(t => COLOR_NAMES[t]);
                        const hexM = (text.match(/#[0-9a-fA-F]{6}/) || [])[0];
                        const mods = [];
                        pushUndo();
                        for (const h of targets) {
                            if (hpM) { const v = clamp(parseInt(hpM[1] || hpM[2], 10), 1, 500); h.hp = v; h.maxHp = v; }
                            if (dmgM) h.damage = clamp(parseInt(dmgM[1], 10), 1, 5);
                            if (hexM || colTokM) h.color = hexM || COLOR_NAMES[colTokM];
                            if (has('giant')) h.scale = 1.65;
                            else if (has('big')) h.scale = 1.32;
                            else if (has('small')) h.scale = 0.72;
                            else if (has('size') && has('normal')) h.scale = 1.0;
                            if (has('fast', 'faster', 'turbo')) h.speed = clamp((h.speed || 1) * 1.45, 0.4, 3.0);
                            else if (has('slow', 'slower')) h.speed = clamp((h.speed || 1) * 0.65, 0.25, 3.0);
                            else if (/\bnormal\s+speed\b/.test(lower)) h.speed = 1.0;
                            if (/\bchase/.test(lower)) h.ai = 'chase';
                            else if (/\bpatrol\b/.test(lower)) h.ai = 'patrol';
                            else if (/\borbit\b/.test(lower)) h.ai = 'orbit';
                            else if (/\bflee|run away\b/.test(lower)) h.ai = 'flee';
                            else if (/\bjump|hop\b/.test(lower)) h.ai = 'jump';
                            else if (/\bstill|freeze|frozen|stop moving\b/.test(lower)) h.ai = 'still';
                            else if (/\bbounce\b/.test(lower)) h.ai = 'bounce';
                            if (/\b(shoot|shoots|fire|spit|throw)\b/.test(lower)) {
                                h.shoots = lower.includes('fireball') ? 'fireball' : (lower.includes('star') ? 'star' : 'laser');
                            }
                            const nmM = text.match(/\b(?:named|called)\s+["'“]?([a-zA-Z0-9 _-]{1,18})["'”]?$/i);
                            if (nmM) h.label = nmM[1].trim();
                        }
                        if (hpM) mods.push(`${hpM[1] || hpM[2]} HP`);
                        if (dmgM) mods.push(`${dmgM[1]} dmg`);
                        if (hexM || colTokM) mods.push(colTokM || hexM);
                        if (has('giant', 'big', 'small')) mods.push(has('giant') ? 'giant' : (has('big') ? 'big' : 'small'));
                        if (has('fast', 'faster', 'turbo')) { mods.push('faster'); cfg.enemySpeed = Math.max(cfg.enemySpeed, 1.45); }
                        if (has('slow', 'slower')) { mods.push('slower'); cfg.enemySpeed = Math.min(cfg.enemySpeed, 0.65); }
                        if (/\b(chase|patrol|orbit|flee|jump|still|freeze|bounce)\b/.test(lower)) mods.push(targets[0].ai);
                        if (/\b(shoot|shoots|fire)\b/.test(lower)) mods.push(`shoots ${targets[0].shoots}`);
                        if (mods.length) return { ok: true, msg: `👾 Updated ${targets.length} ${onlyBoss ? 'boss' : (specKind || 'enemy')}(s): ${mods.join(', ')}!` };
                    }
                }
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

            const anchorPt = resolveAnchorPoint(lower);
            const isZoneFloorLava = /\b(floor is lava|lava floor|make the floor lava|lava ground)\b/.test(lower);
            const wantsZoneOnly = !has('theme') && (isZoneFloorLava || (
                (has('add', 'spawn', 'put', 'place', 'create') && /\b(lava|spikes?|water|ice|mud|wall|walls|bounce pad|trampoline|heal pad|healing zone|conveyor|arena border|walls around)\b/.test(lower)) ||
                (has('make') && /\b(lava\s+(?:pool|pit|zone|floor|hazard)|spikes?|water\s+(?:pool|zone)|ice\s+(?:patch|floor|zone)|mud\s+(?:pit|zone)|wall|walls|bounce pad|trampoline|heal pad|healing zone|conveyor|arena border|walls around)\b/.test(lower))
            ));
            const wantsPet = /\b(pet|companion|ally|friendly)\b/.test(lower) && has('add', 'spawn', 'put', 'place', 'make', 'create', 'give', 'want');
            const wantsGoal = /\b(goal|finish line|finish flag|victory flag|win flag|\bflag\b)\b/.test(lower) && !has('background');

            // 0z) Weather ("rainy", "storm weather", "make it snow", "darkness/flashlight", "windy")
            if (/\bweather\b|\b(stormy?|windy?|rainy?|snowy?|darkness|flashlight|make it snow|make it rain|turn on rain|turn on snow|turn on storm)\b/.test(lower) && !/\brain\s+(?:coins?|stars?|gems?|enemies|zombies|fireballs?)\b/.test(lower)) {
                const wKind = /\bstorm/.test(lower) ? 'storm'
                    : (/\brain/.test(lower) ? 'rain'
                    : (/\bsnow/.test(lower) ? 'snow'
                    : (/\bwind/.test(lower) ? 'wind'
                    : (/\b(dark|flashlight|nightmare)\b/.test(lower) ? 'dark'
                    : (/\b(fire|embers|ash)\b/.test(lower) ? 'fire'
                    : (/\b(stars|meteor)\b/.test(lower) ? 'stars'
                    : (/\b(clear|none|off|sunny)\b/.test(lower) ? 'none' : '')))))));
                if (wKind) {
                    cfg.weather = wKind;
                    changes.push(`🌦️ Weather → ${wKind}`);
                }
            }

            // A) Theme (explicit or "in space" / "in lava" / "sky world") — skip if placing a lava/water/ice zone!
            if (!handledAsBgProp && !wantsZoneOnly && themeTok && (has('theme', 'in', 'into', 'make', 'set', 'change', 'turn') || tokens.length === 1)) {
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

            // B) Timer ("timer 90", "set timer to 2 minutes", "make it 120 seconds", "no timer" / "endless")
            if (/\b(no timer|endless|infinite time|unlimited time|disable timer|timer off)\b/.test(lower)) {
                cfg.endless = true;
                changes.push('♾️ Endless mode (no timer)!');
            } else if (has('timer', 'minutes', 'seconds') && !has('enemy', 'enemies', 'coin', 'coins', 'every')) {
                const nRaw = parseInt((tokens.find(t => /^\d+$/.test(t)) || ''), 10);
                const wRaw = tokens.find(t => WORD_NUMS[t] !== undefined && t !== 'a' && t !== 'an');
                const baseNum = Number.isFinite(nRaw) ? nRaw : (wRaw ? WORD_NUMS[wRaw] : NaN);
                const isMin = has('minutes') || rawLower.includes('minute');
                const n = (Number.isFinite(baseNum) && isMin) ? baseNum * 60 : baseNum;
                if (Number.isFinite(n) && n >= 10 && n <= 300) {
                    cfg.timer = n;
                    cfg.endless = false;
                    changes.push(`⏱️ Timer → ${n}s`);
                } else if (has('timer')) {
                    return { ok: false, msg: '⏱️ Try: timer 90 — or: set timer to 2 minutes (10–300s)' };
                }
            }

            // C) Speed (hero speed vs enemy speed, incl. exact numbers like "speed 380")
            if (has('speed', 'fast', 'faster', 'slow', 'slower', 'turbo', 'normal') && !has('add', 'spawn', 'put', 'place')) {
                const forEnemy = has('enemy', 'enemies', 'hazard', 'hazards', ...ENEMY_KINDS);
                const exactSpM = lower.match(/\bspeed\s+(?:to\s+|=\s*)?(\d+(?:\.\d+)?)\b/);
                if (forEnemy) {
                    if (exactSpM) {
                        const v = parseFloat(exactSpM[1]);
                        cfg.enemySpeed = clamp(v > 10 ? v / 100 : v, 0.35, 2.5);
                        changes.push(`💨 Enemy speed → ${cfg.enemySpeed.toFixed(1)}×`);
                    } else if (has('fast', 'faster', 'turbo')) { cfg.enemySpeed = 1.65; changes.push('💨 Enemies faster!'); }
                    else if (has('slow', 'slower')) { cfg.enemySpeed = 0.55; changes.push('🐢 Enemies slower!'); }
                    else if (has('normal')) { cfg.enemySpeed = 1.0; changes.push('🎚️ Enemy speed normal'); }
                } else {
                    if (exactSpM) {
                        cfg.speed = clamp(parseInt(exactSpM[1], 10), 110, 420);
                        changes.push(`⚡ Speed → ${cfg.speed}`);
                    } else if (has('fast', 'faster', 'turbo')) { cfg.speed = 320; changes.push('⚡ Speed → 320 (fast)'); }
                    else if (has('slow', 'slower')) { cfg.speed = 150; changes.push('🐢 Speed → 150 (slow)'); }
                    else if (has('normal')) { cfg.speed = 230; changes.push('🎚️ Speed → 230 (normal)'); }
                    else if (has('speed') && tokens.length <= 2) {
                        return { ok: false, msg: '🎚️ Try: speed fast / speed slow / speed normal / speed 380' };
                    }
                }
            }

            // D) Hearts / Invincible / Peaceful / Magnet / Chase / Gravity / Fly / Weapons / Physics / Win modes
            const wantsHeartPickup = /\b(add|spawn|put|place)\s+(?:(?:\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten)\s+)?hearts?\b/.test(lower);
            const wantsEnemyHere = !handledAsBgProp && !wantsPet && (
                has('enemy', 'enemies', 'hazard', 'hazards', 'boss', 'monster', 'zombie', 'spider', 'creeper', 'skeleton') ||
                (tokens.some(t => ENEMY_KINDS.includes(t)) && (rawLower.some(w => ['enemies', 'hazards', 'monsters', 'ghosts', 'dragons', 'bosses', 'aliens', 'robots', 'zombies', 'spiders', 'ducks', 'sharks', 'creepers', 'skeletons'].includes(w)) || extractCount(0) >= 2))
            );
            if (!wantsHeartPickup && !wantsEnemyHere && has('hearts') && (extractCount(0) >= 1 || /\b(give me|set|max|start with)\b/.test(lower))) {
                const n = clamp(extractCount(5), 1, 10);
                cfg.maxHearts = n;
                hearts = n;
                changes.push(`❤️ Hearts → ${n}`);
            }
            if (has('invincible') || /\b(cant die|can't die|no damage|never die|god mode)\b/.test(lower)) {
                const isExplicitOff = /\b(invincible|god mode|immortal)\s+off\b|\bnot invincible\b|\bturn off invincible\b|\bno invincib/.test(lower);
                cfg.invincible = !isExplicitOff;
                changes.push(cfg.invincible ? '🛡️ Invincible ON!' : '🛡️ Invincible OFF');
            }
            if (/\bshields?\b/.test(lower) && !has('remove', 'clear', 'delete')) {
                const sn = clamp(extractCount(1), 1, 10);
                cfg.startShields = sn;
                changes.push(`🛡️ Start with ${sn} shield${sn > 1 ? 's' : ''}!`);
            }
            if (has('peaceful') || /\bno enemies\b/.test(lower)) {
                worldHazards = [];
                changes.push('🕊️ Peaceful mode (0 enemies)');
            }
            if (has('magnet')) {
                cfg.magnet = !has('off', 'no');
                changes.push(cfg.magnet ? '🧲 Coin Magnet ON!' : '🧲 Coin Magnet OFF');
            }
            if (has('chase') && !wantsEnemyHere && !wantsPet) {
                cfg.enemyChase = !has('off', 'no', 'stop');
                changes.push(cfg.enemyChase ? '👀 Enemies chase you!' : '👀 Enemies bounce freely');
            }
            // Jump count & jump power & gravity strength
            if (/\b(triple jump|3 jumps?)\b/.test(lower)) { cfg.maxJumps = 3; cfg.gravity = true; changes.push('🦘 Triple Jump ON!'); }
            else if (/\b(double jump|2 jumps?)\b/.test(lower)) { cfg.maxJumps = 2; cfg.gravity = true; changes.push('🦘 Double Jump ON!'); }
            else if (/\b(single jump|1 jump|one jump)\b/.test(lower)) { cfg.maxJumps = 1; cfg.gravity = true; changes.push('🦘 Single Jump ON!'); }
            else if (/\b(infinite jumps?|unlimited jumps?|multi jump)\b/.test(lower)) { cfg.maxJumps = 99; cfg.gravity = true; changes.push('🦘 Infinite Jump ON!'); }
            if (/\b(super jump|mega jump|high jump|higher jump)\b/.test(lower)) { cfg.jumpPower = 1.45; cfg.gravity = true; changes.push('🚀 Super Jump ON!'); }
            else if (/\b(low jump|short jump)\b/.test(lower)) { cfg.jumpPower = 0.72; cfg.gravity = true; changes.push('🦘 Low Jump ON!'); }
            if (/\b(low gravity|moon gravity|floaty gravity|light gravity)\b/.test(lower)) { cfg.gravity = true; cfg.gravityStrength = 0.45; changes.push('🌙 Moon Gravity ON!'); }
            else if (/\b(high gravity|heavy gravity|strong gravity)\b/.test(lower)) { cfg.gravity = true; cfg.gravityStrength = 1.65; changes.push('🪨 Heavy Gravity ON!'); }
            else if (/\b(zero gravity|no gravity)\b/.test(lower)) { cfg.gravity = false; changes.push('🪶 Zero Gravity (free-fly)!'); }
            else if ((has('gravity') || (has('jump') && !has('button', 'buttons') && !wantsDoodle && !/\b(double|triple|single|infinite|super|mega|high|low|short)\s+jump/.test(lower))) && !has('button', 'buttons') && !wantsDoodle && !wantsEnemyHere) {
                cfg.gravity = !has('off', 'no');
                if (cfg.gravity && worldPlatforms.length === 0) { spawnPlatform(); spawnPlatform(); spawnPlatform(); }
                changes.push(cfg.gravity ? '🦘 Platformer Gravity ON! (Space/W to jump)' : '🪶 Gravity OFF');
            }
            if (/\bstomp\b|\bmario style\b|\bjump on enemies\b/.test(lower)) {
                cfg.stomp = true; cfg.gravity = true;
                changes.push('👟 Stomp Enemies ON! (Jump on heads to defeat them)');
            }
            if (/\brespawn on hit\b/.test(lower)) { cfg.respawnOnHit = true; changes.push('🔄 Respawn on hit ON!'); }
            if ((has('fly') || /\blet me fly\b/.test(lower)) && !wantsEnemyHere) {
                cfg.gravity = false;
                cfg.speed = Math.max(cfg.speed, 280);
                changes.push('🕊️ Free-Fly movement ON!');
            }
            if (!wantsEnemyHere && !wantsPet && (has('shoot', 'laser', 'fireball') || (has('star') && has('shoot')) || /\b(rapid fire|triple shot|spread shot|multi shot)\b/.test(lower))) {
                const wp = has('fireball') ? 'fireball' : (has('star') && has('shoot') ? 'star' : (cfg.weapon !== 'none' && !has('laser') ? cfg.weapon : 'laser'));
                cfg.weapon = wp;
                if (/\brapid fire\b|\bfast shoot/.test(lower)) cfg.rapidFire = true;
                if (/\b(triple shot|3 shot|spread shot)\b/.test(lower)) cfg.multiShot = 3;
                else if (/\bdouble shot|2 shot\b/.test(lower)) cfg.multiShot = 2;
                const bdM = lower.match(/\b(\d+)\s*(?:damage|dmg)\b|\bdamage\s+(\d+)\b/);
                if (bdM) cfg.bulletDamage = clamp(parseInt(bdM[1] || bdM[2], 10), 1, 50);
                else if (/\bone\s*shot|insta\s*kill\b/.test(lower)) cfg.bulletDamage = 50;
                if (!heroPlaced) heroPlaced = true;
                changes.push(`🔫 ${wp === 'fireball' ? 'Fireball' : wp === 'star' ? 'Star' : 'Laser'}${cfg.multiShot > 1 ? ' ×' + cfg.multiShot : ''}${cfg.rapidFire ? ' Rapid' : ''} ON!`);
            }
            // Score goal & win modes & point values
            const sgM = lower.match(/\b(?:win at|win when score|first to|score goal|reach)\s+(?:score\s+)?(\d+)\s*(?:points?|score|pts?)?\b/);
            if (sgM && /\b(win|score|point|pts|goal)\b/.test(lower)) {
                cfg.scoreGoal = clamp(parseInt(sgM[1], 10), 10, 10000);
                cfg.winMode = 'score';
                changes.push(`🏆 Win at ${cfg.scoreGoal} points!`);
            }
            if (/\b(defeat|kill|beat)\s+(?:the\s+)?boss\s+to\s+win\b/.test(lower)) { cfg.winMode = 'boss'; changes.push('🏆 Win by defeating the boss!'); }
            else if (/\b(defeat|kill|beat)\s+(?:all\s+)?enemies\s+to\s+win\b/.test(lower)) { cfg.winMode = 'killall'; changes.push('🏆 Win by defeating all enemies!'); }
            else if (/\b(survive)\s+to\s+win\b/.test(lower)) { cfg.winMode = 'survive'; changes.push('🏆 Win by surviving the timer!'); }
            const worthM = lower.match(/\b(coins?|stars?|gems?)\s+(?:are\s+)?worth\s+(\d+)/);
            if (worthM) {
                const v = clamp(parseInt(worthM[2], 10), 1, 500);
                if (worthM[1].startsWith('coin')) cfg.coinValue = v;
                else if (worthM[1].startsWith('star')) cfg.starValue = v;
                else cfg.gemValue = v;
                changes.push(`💰 ${worthM[1]} worth ${v} pts!`);
            }

            // E) Hero Size (guarded against background props & enemy spawns!)
            if (!handledAsBgProp && !wantsEnemyHere && !wantsPet && has('giant', 'big', 'small', 'size')) {
                if (has('giant')) { cfg.heroScale = 1.55; if (!heroPlaced) heroPlaced = true; changes.push('🦖 Hero size → GIANT'); }
                else if (has('big')) { cfg.heroScale = 1.32; if (!heroPlaced) heroPlaced = true; changes.push('📏 Hero size → BIG'); }
                else if (has('small')) { cfg.heroScale = 0.72; if (!heroPlaced) heroPlaced = true; changes.push('🔍 Hero size → SMALL'); }
                else if (has('normal')) { cfg.heroScale = 1.0; changes.push('📏 Hero size → normal'); }
            }

            // F) Hero Color (guarded against background props & enemy spawns!)
            const hexTok = (text.match(/#[0-9a-fA-F]{6}/) || [])[0];
            const colorTok = tokens.find(t => COLOR_NAMES[t]);
            if (!handledAsBgProp && !wantsEnemyHere && !wantsPet && (hexTok || colorTok)) {
                const col = hexTok || COLOR_NAMES[colorTok];
                cfg.charColor = col;
                if (!heroPlaced) heroPlaced = true;
                changes.push(`🎨 Color → ${colorTok || col}`);
            } else if (!handledAsBgProp && !wantsEnemyHere && has('color') && !changes.length) {
                return { ok: false, msg: '🎨 Colors: red blue green purple pink yellow orange cyan gold black white — try: hero color red' };
            }

            // G) Accessory (guarded against background props!)
            const accTok = ACCESSORIES.find(a => a !== 'none' && tokens.includes(a));
            if (!handledAsBgProp && !wantsEnemyHere && accTok) {
                cfg.charAccessory = accTok;
                if (!heroPlaced) heroPlaced = true;
                changes.push(`👑 Accessory → ${accTok}`);
            } else if (!handledAsBgProp && has('accessory') && !changes.length) {
                return { ok: false, msg: `👑 Accessories: ${ACCESSORIES.join(', ')}` };
            }

            // H) Face (guarded against background props!)
            const faceTok = FACES.find(f => tokens.includes(f));
            if (!handledAsBgProp && !wantsEnemyHere && faceTok) {
                cfg.charFace = faceTok;
                if (!heroPlaced) heroPlaced = true;
                changes.push(`😀 Face → ${faceTok}`);
            } else if (!handledAsBgProp && has('face') && !changes.length) {
                return { ok: false, msg: `😀 Faces: ${FACES.join(', ')}` };
            }

            // I) Move hero (supports "move hero left 120", "move hero to top right", "move hero to 200, 300")
            if (has('move') || (has('hero') && has('left', 'right', 'up', 'down') && !has('add', 'spawn', 'put', 'place'))) {
                if (!heroPlaced) return { ok: false, msg: '🧍 Add a hero first! Try: add hero cat' };
                const distM = lower.match(/\b(?:left|right|up|down)\s+(\d+)\b|\b(\d+)\s*(?:px|pixels?|steps?)\b/);
                const step = distM ? clamp(parseInt(distM[1] || distM[2], 10), 10, 500) : 48;
                if (anchorPt && anchorPt.explicit && !/\bmove\s+(?:hero\s+)?(?:left|right|up|down)\s*$/.test(lower)) {
                    heroPos.x = clamp(anchorPt.x, 30, W - 30);
                    heroPos.y = clamp(anchorPt.y, 80, H - 30);
                    changes.push(`🧍 Hero moved to (${Math.round(heroPos.x)}, ${Math.round(heroPos.y)})`);
                } else {
                    if (has('left')) heroPos.x = clamp(heroPos.x - step, 30, W - 30);
                    if (has('right')) heroPos.x = clamp(heroPos.x + step, 30, W - 30);
                    if (has('up')) heroPos.y = clamp(heroPos.y - step, 80, H - 30);
                    if (has('down')) heroPos.y = clamp(heroPos.y + step, 80, H - 30);
                    changes.push(`🧍 Hero moved ${has('left') ? 'left' : has('right') ? 'right' : has('up') ? 'up' : 'down'}`);
                }
            }

            // J0) Pets / Allies ("add a pet dog that collects coins", "add a friendly dragon that shoots")
            if (wantsPet) {
                const petKind = SHAPES.find(s => tokens.includes(s) && s !== 'pet')
                    || rawLower.find(w => THING_EMOJIS[w] && !['pet', 'hero', 'coin', 'star'].includes(w))
                    || 'dog';
                const petIcon = THING_EMOJIS[petKind] || '🐶';
                const beh = /\b(collect|collects|grab|pick|fetch)\b/.test(lower) ? 'collect'
                    : (/\b(shoot|shoots|attack|fight|defend|laser|fireball)\b/.test(lower) ? 'shoot' : 'follow');
                const nmM = text.match(/\b(?:named|called)\s+["'“]?([a-zA-Z0-9 _-]{1,16})["'”]?/i);
                const lbl = nmM ? nmM[1].trim() : `Pet ${petKind[0].toUpperCase() + petKind.slice(1)}`;
                if (spawnPet(petKind, petIcon, lbl, beh)) changes.push(`${petIcon} Added ${lbl} (${beh}s)!`);
            }

            // J1) Goal / Flag ("add a finish flag at top right", "reach the flag to win")
            if (wantsGoal) {
                const gx = anchorPt ? anchorPt.x : W - 78;
                const gy = anchorPt ? anchorPt.y : 124;
                worldGoal = { x: clamp(gx, 40, W - 40), y: clamp(gy, 78, GROUND_Y - 26), icon: '🏁' };
                if (/\bto win\b/.test(lower)) cfg.winMode = 'goal';
                changes.push(`🏁 Added finish flag at (${Math.round(worldGoal.x)}, ${Math.round(worldGoal.y)})!`);
            }

            // J2) Arena Zones ("floor is lava", "add spikes", "add 3 bounce pads", "add a wall", "add ice", "add water", "walls around the edge")
            if (wantsZoneOnly) {
                if (isZoneFloorLava) {
                    cfg.floorIsLava = true;
                    if (worldPlatforms.length === 0) { spawnPlatform('normal', 160, GROUND_Y - 70, 130); spawnPlatform('bounce', 380, GROUND_Y - 120, 120); spawnPlatform('normal', 600, GROUND_Y - 90, 130); }
                    changes.push('🌋 Floor is LAVA!');
                } else if (/\b(arena border|walls around)\b/.test(lower)) {
                    spawnZone('wall', 14, (56 + GROUND_Y) / 2, 24, GROUND_Y - 56);
                    spawnZone('wall', W - 14, (56 + GROUND_Y) / 2, 24, GROUND_Y - 56);
                    spawnZone('wall', W / 2, 68, W - 48, 22);
                    changes.push('🧱 Added arena border walls!');
                } else {
                    const zk = /\blava\b/.test(lower) ? 'lava'
                        : (/\bspikes?\b/.test(lower) ? 'spikes'
                        : (/\bwater\b/.test(lower) ? 'water'
                        : (/\bice\b/.test(lower) ? 'ice'
                        : (/\bmud\b/.test(lower) ? 'mud'
                        : (/\b(bounce pad|trampoline)\b/.test(lower) ? 'bounce'
                        : (/\bheal/.test(lower) ? 'heal'
                        : (/\bconveyor\b/.test(lower) ? 'conveyor' : 'wall')))))));
                    const n = clamp(extractCount(1), 1, 8);
                    const pts = generateFormationPoints(lower, n, anchorPt);
                    const dir = /\bleft\b/.test(lower) ? -1 : 1;
                    for (let i = 0; i < (pts ? pts.length : n); i++) {
                        const p = pts ? pts[i] : null;
                        spawnZone(zk, p ? p.x : undefined, p ? p.y : undefined, undefined, undefined, dir);
                    }
                    changes.push(`🧱 Added ${pts ? pts.length : n} ${zk} zone${(pts ? pts.length : n) > 1 ? 's' : ''}!`);
                }
            }

            // J) Hero Shape / Add Hero (skipped if this clause was placing a background prop, pet, or monster!)
            const numCount = extractCount(0);
            const explicitPluralEnemy = rawLower.some(w => ['enemies', 'hazards', 'monsters', 'ghosts', 'dragons', 'bosses', 'aliens', 'robots', 'zombies', 'spiders', 'ducks', 'sharks', 'creepers', 'skeletons'].includes(w));
            const explicitEnemyWord = has('enemy', 'enemies', 'hazard', 'hazards', 'boss', 'monster', 'zombie', 'spider', 'creeper', 'skeleton');
            const shapeTok = tokens.find(t => SHAPES.includes(t));
            const specificEnemyTok = tokens.find(t => ENEMY_KINDS.includes(t) && t !== 'monster' && t !== 'boss' && t !== 'bomb' && t !== 'custom');
            const enemyTok = specificEnemyTok || tokens.find(t => ENEMY_KINDS.includes(t));
            const isHeroIntent = !handledAsBgProp && !wantsPet && !wantsZoneOnly && !explicitEnemyWord && (
                has('hero', 'me', 'am', 'be', 'become') || isPlayAs ||
                (shapeTok && shapeTok !== 'star' && !explicitPluralEnemy && numCount <= 1)
            );
            if (isHeroIntent && (shapeTok || has('hero')) && !has('move') && !(has('coin', 'coins', 'star', 'stars') && !shapeTok && !has('hero'))) {
                const wasPlaced = heroPlaced;
                heroPlaced = true;
                if (anchorPt && anchorPt.explicit) heroPos = { x: clamp(anchorPt.x, 30, W - 30), y: clamp(anchorPt.y, 80, H - 30) };
                else if (!wasPlaced) heroPos = { x: W / 2, y: H - 130 };
                if (shapeTok) cfg.charShape = shapeTok;
                if (!changes.some(c => c.includes('Hero'))) {
                    changes.push(`🧍 Hero: ${cfg.charName} the ${cfg.charShape}`);
                }
            }

            // K) Add Enemies / Monsters / Bosses (supports per-entity HP, damage, color, scale, speed, AI, shooting, formations & ANY "<noun> monster"!)
            const wantsEnemy = !handledAsBgProp && !wantsPet && !wantsZoneOnly && (
                explicitEnemyWord ||
                (enemyTok && (explicitPluralEnemy || numCount >= 2 || (!isHeroIntent && has('add', 'spawn', 'put', 'make', 'create', 'give', 'there', 'are', 'with'))))
            );
            const isPureSpeedOrChaseMod = !has('add', 'spawn', 'put', 'place', 'create') && !isBossWord(lower) && has('speed', 'fast', 'faster', 'slow', 'slower', 'chase', 'peaceful');
            function isBossWord(s) { return /\bboss\b/.test(s); }
            if (wantsEnemy && !isPureSpeedOrChaseMod) {
                const n = extractCount(1);
                const isBoss = enemyTok === 'boss' || has('boss');
                const modStop = new Set(['a', 'an', 'the', 'some', 'my', 'make', 'add', 'spawn', 'put', 'create', 'give', 'me', 'with', 'new', 'big', 'giant', 'small', 'fast', 'slow', 'evil', 'scary', 'red', 'blue', 'green', 'purple', 'yellow', 'orange', 'pink', 'black', 'white', 'chasing', 'shooting', 'flying', 'super', 'mega']);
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
                        const anyThing = rawLower.find(w => THING_EMOJIS[w] && !['monster', 'boss', 'bomb', 'star', 'coin', 'heart', 'chest', 'crown', 'fireball', 'laser'].includes(w));
                        if (anyThing) customNoun = anyThing;
                    }
                }
                const eKind = (customNoun && ENEMY_KINDS.includes(customNoun)) ? customNoun : (customNoun ? 'custom' : (enemyTok || 'bomb'));
                const eIcon = (customNoun && (THING_EMOJIS[customNoun] || THING_EMOJIS[normalizeWord(customNoun)])) || ENEMY_ICON[eKind] || '👾';
                const prettyNoun = customNoun ? (customNoun[0].toUpperCase() + customNoun.slice(1)) : '';
                const namedM = text.match(/\b(?:named|called)\s+["'“]?([a-zA-Z0-9 _-]{1,18})["'”]?/i);
                const eLabel = namedM ? namedM[1].trim() : (prettyNoun ? (isBoss ? `${prettyNoun} Boss` : `${prettyNoun} Monster`) : (isBoss ? 'Boss' : ''));
                const hpM = lower.match(/\b(\d+)\s*(?:hp|health)\b|\b(?:hp|health)\s+(?:of\s+)?(\d+)\b/);
                const dmgM = lower.match(/\b(\d+)\s*(?:damage|dmg)\b/);
                const eOpts = {
                    hp: hpM ? parseInt(hpM[1] || hpM[2], 10) : (isBoss ? 5 : 1),
                    damage: dmgM ? parseInt(dmgM[1], 10) : 1,
                    color: hexTok || (colorTok ? COLOR_NAMES[colorTok] : ''),
                    scale: has('giant') ? 1.55 : (has('big') ? 1.28 : (has('small') ? 0.72 : 1.0)),
                    speed: has('fast', 'faster', 'turbo') ? 1.55 : (has('slow', 'slower') ? 0.6 : 1.0),
                    ai: /\bchase/.test(lower) ? 'chase'
                        : (/\bpatrol\b/.test(lower) ? 'patrol'
                        : (/\borbit\b/.test(lower) ? 'orbit'
                        : (/\bflee|run away\b/.test(lower) ? 'flee'
                        : (/\bjump|hop\b/.test(lower) ? 'jump'
                        : (/\bstill|stationary|freeze\b/.test(lower) ? 'still' : 'default'))))),
                    shoots: /\b(shoot|shoots|fire|spit|throw)\b/.test(lower)
                        ? (lower.includes('fireball') ? 'fireball' : (lower.includes('star') ? 'star' : 'laser'))
                        : 'none'
                };
                const actualN = isBoss ? Math.min(n, 5) : n;
                const pts = generateFormationPoints(lower, actualN, anchorPt);
                const countToSpawn = pts ? Math.min(pts.length, isBoss ? 5 : 20) : actualN;
                for (let i = 0; i < countToSpawn; i++) {
                    const p = pts ? pts[i] : null;
                    spawnHazard(eKind, isBoss, eIcon, eLabel, Object.assign({}, eOpts, p ? { x: p.x, y: p.y } : {}));
                }
                const desc = eLabel || (eKind === 'bomb' ? (countToSpawn > 1 ? 'enemies' : 'enemy') : eKind);
                const extras = [];
                if (hpM) extras.push(`${eOpts.hp} HP`);
                if (eOpts.ai !== 'default') extras.push(eOpts.ai);
                if (eOpts.shoots !== 'none') extras.push(`shoots ${eOpts.shoots}`);
                changes.push(`${eIcon || '💣'} Added ${countToSpawn} ${desc}${countToSpawn > 1 && !desc.endsWith('s') ? 's' : ''}${extras.length ? ' (' + extras.join(', ') + ')' : ''}`);
            }

            // L) Add Collectibles & Treasure Chests (with spatial formations!)
            const spawnColGroup = (kind, fallbackN) => {
                const n = clamp(extractCount(fallbackN), 1, 40);
                const pts = generateFormationPoints(lower, n, anchorPt);
                if (pts) {
                    let added = 0;
                    for (const p of pts) if (spawnCoin(kind, p.x, p.y)) added++;
                    return added;
                }
                let added = 0;
                for (let i = 0; i < n; i++) if (spawnCoin(kind)) added++;
                return added;
            };
            if (has('chest') && !handledAsBgProp) {
                const n = clamp(extractCount(rawLower.includes('chests') || rawLower.includes('treasures') ? 3 : 1), 1, 10);
                for (let i = 0; i < n; i++) spawnChest();
                changes.push(`🧰 Added ${n} treasure chest${n > 1 ? 's' : ''}`);
            }
            if (has('coin', 'coins') && !wantsPet && !worthM) {
                const n = spawnColGroup('coin', 1);
                changes.push(`🪙 Added ${n} coin${n > 1 ? 's' : ''}`);
            }
            if (has('star', 'stars') && !handledAsBgProp && !has('shoot') && !worthM && !(isHeroIntent && tokens.includes('star') && !rawLower.includes('stars') && numCount === 0)) {
                const n = spawnColGroup('star', 1);
                changes.push(`⭐ Added ${n} star${n > 1 ? 's' : ''}`);
            }
            if (has('gem') && !worthM) {
                const n = spawnColGroup('gem', 1);
                changes.push(`💎 Added ${n} gem${n > 1 ? 's' : ''}`);
            }
            if (has('boost')) {
                const n = spawnColGroup('boost', 1);
                changes.push(`⚡ Added ${n} speed boost${n > 1 ? 's' : ''}`);
            }
            if (wantsHeartPickup) {
                const n = spawnColGroup('heart', 1);
                changes.push(`❤️ Added ${n} heart pickup${n > 1 ? 's' : ''}`);
            }

            // M) Add Platforms / Portals (supports moving/bounce/spring/wide + formations!)
            if (has('platform') && !wantsDoodle && !/\bon\s+(?:every|each|all)\s+platforms?\b/.test(lower)) {
                const pKind = /\bmoving\b/.test(lower) ? 'moving'
                    : (/\bspring\b/.test(lower) ? 'spring'
                    : (/\b(bounce|bouncy|bouncing)\b/.test(lower) ? 'bounce' : 'normal'));
                const pw = /\b(wide|big|long|giant)\b/.test(lower) ? 190 : (/\b(small|tiny|short|narrow)\b/.test(lower) ? 80 : undefined);
                const n = clamp(extractCount(isPartOfMulti ? 2 : 1), 1, 10);
                const pts = generateFormationPoints(lower, n, anchorPt);
                const cnt = pts ? pts.length : n;
                for (let i = 0; i < cnt; i++) {
                    const p = pts ? pts[i] : null;
                    spawnPlatform(pKind, p ? p.x : undefined, p ? p.y : undefined, pw);
                }
                changes.push(`🧱 Added ${cnt} ${pKind !== 'normal' ? pKind + ' ' : ''}platform${cnt > 1 ? 's' : ''}`);
            }
            if (has('portal')) {
                spawnPortalPair();
                changes.push('🌀 Added teleport portals!');
            }

            if (changes.length > 0) {
                if (!_inBatchUndo) {
                    undoStack.push(snapBefore);
                    if (undoStack.length > 30) undoStack.shift();
                    redoStack = [];
                }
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
            score = 0; hearts = cfg.maxHearts; shields = cfg.startShields || 0; collected = 0; won = false; coinsAwarded = false;
            enemiesFrozenT = 0; scoreMultT = 0; tempInvulnT = 0; lightningFlash = 0;
            timeLeft = cfg.endless ? 9999 : cfg.timer;
            player = {
                x: heroPos.x, y: cfg.gravity ? Math.min(heroPos.y, GROUND_Y - 24) : heroPos.y,
                vx: 0, vy: 0, onGround: false, jumpsLeft: cfg.maxJumps || 2, r: Math.round(22 * (cfg.heroScale || 1)),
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
                phase: h.phase || 0, kind: h.kind || 'bomb', boss: !!h.boss,
                hp: h.hp || (h.boss ? 5 : 1), maxHp: h.maxHp || h.hp || (h.boss ? 5 : 1),
                icon: h.icon || '', label: h.label || '',
                color: h.color || '', scale: h.scale || 1.0, damage: h.damage || 1,
                speed: h.speed || 1.0, ai: h.ai || 'default', shoots: h.shoots || 'none',
                shootCd: 1.0 + Math.random() * 0.8, homeX: h.x, homeY: h.y
            }));
            for (const hz of playHazards) {
                if (Math.hypot(hz.x - player.x, hz.y - player.y) < 95) {
                    hz.x = clamp(hz.x + 180, 40, W - 40);
                    if (Math.hypot(hz.x - player.x, hz.y - player.y) < 95) hz.x = clamp(player.x < W / 2 ? W - 90 : 90, 40, W - 40);
                }
            }
            playPets = worldPets.map(p => Object.assign({}, p, { shootCd: 1.2 }));
            playRules = worldRules.map(r => Object.assign({}, r, { cd: 0, firedOnce: false }));
            playSpawners = worldSpawners.map(s => Object.assign({}, s, { timer: Math.min(1.0, s.interval) }));
            playBullets = []; playEnemyBullets = []; sparks = []; popups = []; dragPt = null;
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
        function fireRules(trigger, target, val) {
            if (phase !== 'play' || !playRules.length) return;
            for (const r of playRules) {
                if (r.cd > 0) continue;
                if (r.trigger !== trigger) continue;
                if (trigger === 'score' || trigger === 'collect_count') {
                    if (r.firedOnce) continue;
                    if (Number(val || 0) < r.value) continue;
                    r.firedOnce = true;
                } else if (trigger === 'time') {
                    if (r.firedOnce || Number(val || 0) > r.value) continue;
                    r.firedOnce = true;
                } else if (r.target && target && r.target !== target && !(r.target === 'enemy' && (ENEMY_KINDS.includes(target) || target === 'boss'))) {
                    continue;
                }
                r.cd = r.cooldown || 0.35;
                if (r.action === 'win') { endGame(true); return; }
                if (r.action === 'lose') { endGame(false); return; }
                if (r.action === 'score') {
                    const delta = Math.round((r.actionValue || 50) * (scoreMultT > 0 && r.actionValue > 0 ? 2 : 1));
                    score = Math.max(0, score + delta);
                    popups.push({ x: player.x, y: player.y - 36, text: `${delta >= 0 ? '+' : ''}${delta} PTS!`, col: delta >= 0 ? '#fde047' : '#f87171', life: 0.9 });
                } else if (r.action === 'double_score') {
                    scoreMultT = Math.max(scoreMultT, r.actionValue || 6);
                    popups.push({ x: player.x, y: player.y - 36, text: '✨ 2X POINTS!', col: '#fde047', life: 0.9 });
                } else if (r.action === 'heal') {
                    hearts = Math.min(cfg.maxHearts + 5, hearts + (r.actionValue || 1));
                    popups.push({ x: player.x, y: player.y - 36, text: `❤️ +${r.actionValue || 1}`, col: '#fb7185', life: 0.8 });
                } else if (r.action === 'damage') {
                    hurtHero(r.actionValue || 1);
                } else if (r.action === 'boost') {
                    player.boostT = Math.max(player.boostT, r.actionValue || 4);
                    popups.push({ x: player.x, y: player.y - 36, text: '⚡ BOOST!', col: '#38bdf8', life: 0.8 });
                } else if (r.action === 'shield') {
                    shields = Math.min(10, shields + (r.actionValue || 1));
                    popups.push({ x: player.x, y: player.y - 36, text: '🛡️ +SHIELD', col: '#38bdf8', life: 0.8 });
                } else if (r.action === 'invincible') {
                    tempInvulnT = Math.max(tempInvulnT, r.actionValue || 4);
                    popups.push({ x: player.x, y: player.y - 36, text: '🛡️ INVINCIBLE!', col: '#fde047', life: 0.9 });
                } else if (r.action === 'grow') {
                    player.r = clamp(Math.round(player.r * 1.25), 14, 48);
                } else if (r.action === 'shrink') {
                    player.r = clamp(Math.round(player.r * 0.8), 14, 48);
                } else if (r.action === 'jump') {
                    player.vy = -480 * (cfg.jumpPower || 1);
                } else if (r.action === 'respawn') {
                    player.x = heroPos.x; player.y = heroPos.y; player.vy = 0; player.invuln = 1.0;
                } else if (r.action === 'freeze') {
                    enemiesFrozenT = Math.max(enemiesFrozenT, r.actionValue || 3);
                    popups.push({ x: W / 2, y: 90, text: '❄️ ENEMIES FROZEN!', col: '#7dd3fc', life: 1.0 });
                } else if (r.action === 'enemy_fast') {
                    cfg.enemySpeed = clamp(cfg.enemySpeed + 0.3, 0.3, 3.0);
                } else if (r.action === 'enemy_slow') {
                    cfg.enemySpeed = clamp(cfg.enemySpeed - 0.25, 0.3, 3.0);
                } else if (r.action === 'chase') {
                    cfg.enemyChase = true;
                } else if (r.action === 'confetti') {
                    safeConfetti(22);
                } else if (r.action === 'theme' && THEMES.includes(r.actionTarget)) {
                    cfg.theme = r.actionTarget;
                } else if (r.action === 'say' && r.text) {
                    popups.push({ x: player.x, y: player.y - 42, text: r.text, col: '#ffffff', life: 1.4 });
                } else if (r.action === 'shoot') {
                    firePlayerProjectile(r.actionTarget || 'star');
                } else if (r.action === 'spawn' || r.action === 'rain') {
                    const cnt = clamp(r.actionValue || 1, 1, 6);
                    const isRain = r.action === 'rain';
                    const k = r.actionTarget || 'coin';
                    for (let i = 0; i < cnt; i++) {
                        if (COLLECT_KINDS.includes(k) && playCoins.length < 90) {
                            playCoins.push({ x: 50 + Math.random() * (W - 100), y: isRain ? 68 : 96 + Math.random() * 240, vy: isRain ? 130 : 0, kind: k, phase: Math.random() * 6 });
                        } else if (playHazards.length < 40) {
                            const isB = k === 'boss';
                            const ek = ENEMY_KINDS.includes(k) ? k : 'monster';
                            playHazards.push({ x: 60 + Math.random() * (W - 120), y: isRain ? 72 : 100 + Math.random() * 180, vx: isRain ? 0 : 80, vy: isRain ? 170 : 60, phase: 0, kind: ek, boss: isB, hp: isB ? 5 : 1, maxHp: isB ? 5 : 1, icon: ENEMY_ICON[ek] || '👾', label: '', color: '', scale: 1, damage: 1, speed: 1, ai: 'default', shoots: 'none', shootCd: 1.6 });
                        }
                    }
                }
            }
        }
        function hurtHero(dmg) {
            if (cfg.invincible || tempInvulnT > 0 || player.invuln > 0) return;
            if (shields > 0) {
                shields--;
                player.invuln = 1.0;
                spawnSparks(player.x, player.y, '#38bdf8', 16);
                popups.push({ x: player.x, y: player.y - 30, text: `🛡️ SHIELD BLOCKED! (${shields})`, col: '#38bdf8', life: 0.9 });
                return;
            }
            hearts -= Math.max(1, dmg || 1);
            player.invuln = 1.25;
            score = Math.max(0, score - 30);
            spawnSparks(player.x, player.y, '#f87171', 14);
            popups.push({ x: player.x, y: player.y - 30, text: `💥 OUCH! -${Math.max(1, dmg || 1)}❤️`, col: '#f87171', life: 0.8 });
            safeSfx('crash');
            playTone(160, 0.25, 'sawtooth', 0.15);
            if (cfg.respawnOnHit) { player.x = heroPos.x; player.y = heroPos.y; player.vy = 0; }
            fireRules('hurt', '', 1);
            if (hearts <= 0) { endGame(false); return; }
            updateHud(`💥 Ouch! ${hearts} ❤️ left!`);
        }
        function firePlayerProjectile(weaponKind, ox, oy) {
            const sx = Number.isFinite(ox) ? ox : player.x;
            const sy = Number.isFinite(oy) ? oy : player.y;
            let dx = player.facingX, dy = player.facingY;
            if (playHazards.length) {
                let bestH = null, bestD = Infinity;
                for (const h of playHazards) {
                    const d = Math.hypot(h.x - sx, h.y - sy);
                    if (d < bestD) { bestD = d; bestH = h; }
                }
                if (bestH && bestD > 1) { dx = (bestH.x - sx) / bestD; dy = (bestH.y - sy) / bestD; }
            }
            const baseAng = Math.atan2(dy || 0, dx || 1);
            const shots = clamp(cfg.multiShot || 1, 1, 5);
            for (let i = 0; i < shots; i++) {
                const off = shots === 1 ? 0 : (i - (shots - 1) / 2) * 0.22;
                playBullets.push({ x: sx, y: sy, vx: Math.cos(baseAng + off) * 460, vy: Math.sin(baseAng + off) * 460, kind: weaponKind || cfg.weapon || 'laser', dmg: cfg.bulletDamage || 1, life: 1.5 });
            }
        }
        function checkWinConditions() {
            if (phase !== 'play') return false;
            if (cfg.scoreGoal > 0 && score >= cfg.scoreGoal) { endGame(true); return true; }
            if (cfg.winMode === 'boss' && worldHazards.some(h => h.boss) && !playHazards.some(h => h.boss)) { endGame(true); return true; }
            if (cfg.winMode === 'killall' && worldHazards.length > 0 && playHazards.length === 0) { endGame(true); return true; }
            if (cfg.winMode === 'auto' || cfg.winMode === 'collect') {
                if (totalToCollect > 0 && collected >= totalToCollect && !worldGoal) { endGame(true); return true; }
                if (totalToCollect > 0 && collected >= totalToCollect && cfg.winMode === 'collect') { endGame(true); return true; }
                if (totalToCollect === 0 && worldHazards.length > 0 && playHazards.length === 0 && !worldGoal && cfg.scoreGoal === 0) { endGame(true); return true; }
            }
            return false;
        }
        function triggerJump() {
            if (phase !== 'play' || paused) return;
            if (!cfg.gravity) cfg.gravity = true;
            if (player.onGround || player.jumpsLeft > 0) {
                player.vy = (cfg.doodleJump ? -510 : -455) * (cfg.jumpPower || 1);
                player.onGround = false;
                player.jumpsLeft = Math.max(0, (player.jumpsLeft || 1) - 1);
                spawnSparks(player.x, player.y + player.r, '#4ade80', 8);
                safeSfx('jump');
                fireRules('jump', '', 1);
            }
        }
        function triggerAction() {
            if (phase !== 'play' || paused) return;
            if (cfg.weapon !== 'none' && player.shootCd <= 0) {
                firePlayerProjectile(cfg.weapon);
                player.shootCd = cfg.rapidFire ? 0.1 : 0.24;
                playTone(cfg.weapon === 'fireball' ? 280 : 720, 0.09, 'sawtooth', 0.11);
                fireRules('shoot', '', 1);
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
            if (!cfg.endless) timeLeft -= dt;
            if (enemiesFrozenT > 0) enemiesFrozenT = Math.max(0, enemiesFrozenT - dt);
            if (scoreMultT > 0) scoreMultT = Math.max(0, scoreMultT - dt);
            if (tempInvulnT > 0) tempInvulnT = Math.max(0, tempInvulnT - dt);
            if (lightningFlash > 0) lightningFlash = Math.max(0, lightningFlash - dt * 2.5);
            if (cfg.weather === 'storm' && Math.random() < dt * 0.18) lightningFlash = 0.7;
            for (const r of playRules) if (r.cd > 0) r.cd = Math.max(0, r.cd - dt);
            if (!cfg.endless) fireRules('time', '', timeLeft);
            for (const sp of playSpawners) {
                sp.timer -= dt;
                if (sp.timer <= 0) {
                    sp.timer = sp.interval;
                    const isRain = sp.mode === 'rain';
                    for (let i = 0; i < sp.count; i++) {
                        if (sp.category === 'collect' && playCoins.length < 90) {
                            playCoins.push({ x: 48 + Math.random() * (W - 96), y: isRain ? 68 : 96 + Math.random() * 240, vy: isRain ? 135 : 0, kind: COLLECT_KINDS.includes(sp.kind) ? sp.kind : 'coin', phase: Math.random() * 6 });
                        } else if (sp.category === 'enemy' && playHazards.length < 40) {
                            const isB = sp.kind === 'boss';
                            const ek = ENEMY_KINDS.includes(sp.kind) ? sp.kind : 'monster';
                            playHazards.push({ x: 56 + Math.random() * (W - 112), y: isRain ? 72 : 100 + Math.random() * 180, vx: isRain ? 0 : (Math.random() < 0.5 ? -85 : 85), vy: isRain ? 175 : 65, phase: 0, kind: ek, boss: isB, hp: isB ? 5 : 1, maxHp: isB ? 5 : 1, icon: ENEMY_ICON[ek] || '👾', label: '', color: '', scale: 1, damage: 1, speed: 1, ai: 'default', shoots: 'none', shootCd: 1.8 });
                        }
                    }
                }
            }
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

            const windPush = cfg.weather === 'wind' ? 0.35 : 0;
            const prevPx = player.x, prevPy = player.y;
            if (cfg.gravity) {
                player.moving = Math.abs(mx) > 0.05;
                player.x += clamp(mx + windPush, -1.2, 1.2) * spd * dt;
                if (cfg.doodleJump) {
                    if (player.x < -player.r) player.x = W + player.r;
                    else if (player.x > W + player.r) player.x = -player.r;
                } else {
                    player.x = clamp(player.x, player.r + 4, W - player.r - 4);
                }
                if (my < -0.35 && player.onGround) { triggerJump(); }
                const prevBottom = player.y + player.r;
                player.vy = Math.min(720, player.vy + 1050 * (cfg.gravityStrength || 1) * dt);
                player.y += player.vy * dt;
                player.onGround = false;
                if (player.y + player.r >= GROUND_Y) {
                    player.y = GROUND_Y - player.r;
                    if (cfg.floorIsLava) {
                        hurtHero(1);
                        fireRules('touch', 'lava', 1);
                        player.vy = -440 * (cfg.jumpPower || 1);
                        player.jumpsLeft = cfg.maxJumps || 2;
                    } else if (cfg.doodleJump) {
                        player.vy = -510 * (cfg.jumpPower || 1);
                        player.jumpsLeft = cfg.maxJumps || 2;
                        safeSfx('jump');
                    } else {
                        player.vy = 0;
                        player.onGround = true;
                        player.jumpsLeft = cfg.maxJumps || 2;
                    }
                }
                for (const pl of playPlatforms) {
                    if (player.vy >= 0 && player.x + player.r * 0.65 > pl.x && player.x - player.r * 0.65 < pl.x + pl.w &&
                        prevBottom <= pl.y + 10 && player.y + player.r >= pl.y) {
                        player.y = pl.y - player.r;
                        player.jumpsLeft = cfg.maxJumps || 2;
                        if (cfg.doodleJump || pl.kind === 'bounce' || pl.kind === 'spring') {
                            const superJump = pl.kind === 'spring';
                            player.vy = (superJump ? -660 : -510) * (cfg.jumpPower || 1);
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
                if (player.moving || windPush) {
                    player.x = clamp(player.x + ((mx / Math.max(1, mLen)) + windPush) * spd * dt, player.r + 4, W - player.r - 4);
                    player.y = clamp(player.y + (my / Math.max(1, mLen)) * spd * dt, 66, GROUND_Y - 6);
                }
                if (cfg.floorIsLava && player.y + player.r >= GROUND_Y - 10) {
                    hurtHero(1);
                    fireRules('touch', 'lava', 1);
                }
            }
            for (const z of worldZones) {
                const hit = player.x + player.r * 0.8 > z.x && player.x - player.r * 0.8 < z.x + z.w && player.y + player.r * 0.8 > z.y && player.y - player.r * 0.8 < z.y + z.h;
                if (!hit) continue;
                if (z.kind === 'wall') { player.x = prevPx; player.y = prevPy; player.vy = 0; }
                else if (z.kind === 'lava' || z.kind === 'spikes') { hurtHero(1); fireRules('touch', z.kind, 1); if (cfg.gravity) player.vy = -380; }
                else if (z.kind === 'bounce') { player.vy = -580 * (cfg.jumpPower || 1); if (!cfg.gravity) player.y = clamp(player.y - 36, 66, GROUND_Y - 6); fireRules('touch', 'bounce', 1); }
                else if (z.kind === 'heal') { if (hearts < cfg.maxHearts && Math.random() < dt * 2) hearts++; fireRules('touch', 'heal', 1); }
                else if (z.kind === 'conveyor') { player.x = clamp(player.x + (z.dir || 1) * 140 * dt, player.r + 4, W - player.r - 4); }
                else if (z.kind === 'water') { if (cfg.gravity) player.vy = Math.min(player.vy, 90); fireRules('touch', 'water', 1); }
                else if (z.kind === 'mud') { player.x = prevPx + (player.x - prevPx) * 0.45; }
                else if (z.kind === 'ice') { player.x = clamp(player.x + (player.x - prevPx) * 0.35, player.r + 4, W - player.r - 4); fireRules('touch', 'ice', 1); }
            }
            if (worldGoal && Math.hypot(player.x - worldGoal.x, player.y - worldGoal.y) < player.r + 24) {
                fireRules('touch', 'goal', 1);
                if (phase === 'play' && (cfg.winMode === 'goal' || cfg.winMode === 'auto')) { endGame(true); return; }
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
                    fireRules('touch', 'chest', 1);
                    fireRules('score', '', score);
                    if (checkWinConditions()) return;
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
                if (c.vy) {
                    c.y += c.vy * dt;
                    if (c.y > GROUND_Y - 12) { playCoins.splice(i, 1); continue; }
                }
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
                        const baseVal = c.kind === 'gem' ? (cfg.gemValue || 25) : (c.kind === 'star' ? (cfg.starValue || 15) : (cfg.coinValue || 10));
                        const val = scoreMultT > 0 ? baseVal * 2 : baseVal;
                        score += val;
                        popups.push({ x: c.x, y: c.y - 24, text: `${COLLECT_ICON[c.kind] || '🪙'} +${val}`, col: '#fde047', life: 0.7 });
                    }
                    spawnSparks(c.x, c.y, '#fde047', 10);
                    safeSfx('coin');
                    playTone(740, 0.1, 'triangle', 0.12);
                    fireRules('collect', c.kind, 1);
                    fireRules('collect_count', c.kind, collected);
                    fireRules('score', '', score);
                    if (checkWinConditions()) return;
                }
            }

            // Player projectiles
            for (let bi = playBullets.length - 1; bi >= 0; bi--) {
                const b = playBullets[bi];
                b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt;
                if (b.life <= 0 || b.x < 0 || b.x > W || b.y < 52 || b.y > GROUND_Y) { playBullets.splice(bi, 1); continue; }
                for (let hi = playHazards.length - 1; hi >= 0; hi--) {
                    const hz = playHazards[hi];
                    const hr = (hz.boss ? 34 : 22) * (hz.scale || 1);
                    if (Math.hypot(b.x - hz.x, b.y - hz.y) < hr + 10) {
                        playBullets.splice(bi, 1);
                        hz.hp = (hz.hp || 1) - (b.dmg || cfg.bulletDamage || 1);
                        spawnSparks(hz.x, hz.y, '#f97316', 12);
                        if (hz.hp <= 0) {
                            const pts = (hz.boss ? 100 : 25) * (scoreMultT > 0 ? 2 : 1);
                            score += pts;
                            popups.push({ x: hz.x, y: hz.y - 24, text: `💥 +${pts}`, col: '#fb923c', life: 0.8 });
                            playHazards.splice(hi, 1);
                            safeSfx('coin');
                            fireRules('defeat', hz.boss ? 'boss' : hz.kind, 1);
                            if (playHazards.length === 0) fireRules('killall', '', 1);
                            fireRules('score', '', score);
                            if (checkWinConditions()) return;
                        } else {
                            popups.push({ x: hz.x, y: hz.y - 24, text: `🔥 HP ${hz.hp}`, col: '#fde047', life: 0.5 });
                        }
                        break;
                    }
                }
            }

            // Friendly pets
            for (const pet of playPets) {
                let tx = player.x - 46, ty = player.y - 10;
                if (pet.behavior === 'collect' && playCoins.length) {
                    const nc = playCoins[0]; tx = nc.x; ty = nc.y;
                    if (Math.hypot(pet.x - nc.x, pet.y - nc.y) < 28) {
                        playCoins.splice(0, 1);
                        collected++; score += (cfg.coinValue || 10);
                        spawnSparks(nc.x, nc.y, '#fde047', 8);
                        if (checkWinConditions()) return;
                    }
                }
                const pdx = tx - pet.x, pdy = ty - pet.y, pd = Math.hypot(pdx, pdy) || 1;
                if (pd > 10) { pet.x += (pdx / pd) * 185 * dt; pet.y += (pdy / pd) * 185 * dt; }
                if (pet.behavior === 'shoot' && playHazards.length) {
                    pet.shootCd -= dt;
                    if (pet.shootCd <= 0) { pet.shootCd = 1.4; firePlayerProjectile('star', pet.x, pet.y); }
                }
            }

            // Enemy projectiles
            for (let ei = playEnemyBullets.length - 1; ei >= 0; ei--) {
                const eb = playEnemyBullets[ei];
                eb.life -= dt; eb.x += eb.vx * dt; eb.y += eb.vy * dt;
                if (eb.life <= 0 || eb.x < 0 || eb.x > W || eb.y < 52 || eb.y > GROUND_Y) { playEnemyBullets.splice(ei, 1); continue; }
                if (Math.hypot(eb.x - player.x, eb.y - player.y) < player.r + 8) {
                    playEnemyBullets.splice(ei, 1);
                    hurtHero(1);
                }
            }

            // Hazards AI (bounce, chase, patrol, jump, flee, orbit, still) + enemy shooting + stomp
            for (let hi = playHazards.length - 1; hi >= 0; hi--) {
                const hz = playHazards[hi];
                const em = (cfg.enemySpeed || 1.0) * (hz.speed || 1.0);
                const ai = hz.ai === 'default' ? (cfg.enemyChase ? 'chase' : 'bounce') : hz.ai;
                if (enemiesFrozenT <= 0 && ai !== 'still') {
                    if (ai === 'chase' || ai === 'flee') {
                        const dx = player.x - hz.x, dy = player.y - hz.y, d = Math.hypot(dx, dy) || 1;
                        const dir = ai === 'flee' ? -1 : 1;
                        const cSpd = (hz.boss ? 72 : 95) * em;
                        hz.x += (dx / d) * cSpd * dir * dt;
                        hz.y += (dy / d) * cSpd * dir * dt;
                    } else if (ai === 'patrol') {
                        hz.x += (hz.vx || 85) * em * dt;
                        if (Math.abs(hz.x - (hz.homeX || W / 2)) > 120) hz.vx = -(hz.vx || 85);
                    } else if (ai === 'orbit') {
                        hz.phase = (hz.phase || 0) + dt * 1.8 * em;
                        hz.x = clamp((hz.homeX || W / 2) + Math.cos(hz.phase) * 75, 36, W - 36);
                        hz.y = clamp((hz.homeY || 200) + Math.sin(hz.phase) * 55, 76, GROUND_Y - 24);
                    } else if (ai === 'jump') {
                        hz.x += (hz.vx || 70) * em * dt;
                        hz.vy = (hz.vy || 0) + 680 * dt;
                        hz.y += hz.vy * dt;
                        if (hz.y >= GROUND_Y - 24) { hz.y = GROUND_Y - 24; hz.vy = -340 * em; }
                    } else {
                        hz.x += hz.vx * em * dt; hz.y += hz.vy * em * dt;
                    }
                    if (hz.shoots && hz.shoots !== 'none') {
                        hz.shootCd -= dt;
                        if (hz.shootCd <= 0) {
                            hz.shootCd = hz.boss ? 1.5 : 2.2;
                            const sdx = player.x - hz.x, sdy = player.y - hz.y, sd = Math.hypot(sdx, sdy) || 1;
                            playEnemyBullets.push({ x: hz.x, y: hz.y, vx: (sdx / sd) * 210, vy: (sdy / sd) * 210, kind: hz.shoots, life: 3.0 });
                        }
                    }
                }
                if (hz.x < 36) { hz.x = 36; hz.vx = Math.abs(hz.vx); }
                if (hz.x > W - 36) { hz.x = W - 36; hz.vx = -Math.abs(hz.vx); }
                if (hz.y < 76) { hz.y = 76; hz.vy = Math.abs(hz.vy); }
                if (hz.y > GROUND_Y - 20) { hz.y = GROUND_Y - 20; hz.vy = -Math.abs(hz.vy); }
                const hr = (hz.boss ? 32 : 20) * (hz.scale || 1);
                if (Math.hypot(player.x - hz.x, player.y - hz.y) < player.r + hr) {
                    if (cfg.stomp && player.vy > 40 && player.y < hz.y - hr * 0.25) {
                        player.vy = -420 * (cfg.jumpPower || 1);
                        hz.hp = (hz.hp || 1) - 1;
                        if (hz.hp <= 0) {
                            score += hz.boss ? 100 : 25;
                            playHazards.splice(hi, 1);
                            fireRules('defeat', hz.boss ? 'boss' : hz.kind, 1);
                            if (playHazards.length === 0) fireRules('killall', '', 1);
                            if (checkWinConditions()) return;
                        }
                    } else {
                        fireRules('touch', hz.boss ? 'boss' : hz.kind, 1);
                        hurtHero(hz.damage || 1);
                        if (phase !== 'play') return;
                    }
                }
            }
            updateFx(dt);
            if (!cfg.endless && timeLeft <= 0) {
                endGame(cfg.winMode === 'survive' ? hearts > 0 : (totalToCollect === 0 ? hearts > 0 : collected >= totalToCollect));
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
            if (cfg.theme === 'space' || cfg.theme === 'night' || cfg.theme === 'haunted') {
                ctx.fillStyle = cfg.theme === 'haunted' ? 'rgba(216,180,254,0.65)' : 'rgba(255,255,255,0.85)';
                for (let i = 0; i < 42; i++) ctx.fillRect((i * 97 + 13) % W, (i * 53 + 7) % (H * 0.72), 2, 2);
                if (cfg.theme === 'haunted') {
                    ctx.fillStyle = 'rgba(254,240,138,0.85)';
                    ctx.beginPath(); ctx.arc(W - 96, 108, 34, 0, Math.PI * 2); ctx.fill();
                }
            } else if (cfg.theme === 'pixel' || cfg.theme === 'cyber') {
                ctx.strokeStyle = cfg.theme === 'cyber' ? 'rgba(34,211,238,0.18)' : 'rgba(255,255,255,0.14)';
                ctx.lineWidth = 1;
                for (let x = 0; x <= W; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, GROUND_Y); ctx.stroke(); }
                for (let y = 0; y <= GROUND_Y; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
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
            ctx.fillStyle = cfg.floorIsLava ? '#dc2626' : t.ground;
            ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
            if (cfg.floorIsLava) {
                ctx.fillStyle = '#f97316';
                for (let x = 0; x < W; x += 36) {
                    ctx.beginPath(); ctx.arc(x + ((animT * 30) % 36), GROUND_Y + 6 + Math.sin(animT * 5 + x) * 3, 12, 0, Math.PI * 2); ctx.fill();
                }
            }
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
            // Arena zones
            const zColors = { lava: '#ea580c', spikes: '#dc2626', water: 'rgba(14,165,233,0.55)', ice: '#bae6fd', mud: '#78350f', wall: '#64748b', bounce: '#22c55e', heal: '#4ade80', conveyor: '#facc15' };
            for (const z of worldZones) {
                ctx.fillStyle = zColors[z.kind] || '#64748b';
                rRect(ctx, z.x, z.y, z.w, z.h, 5); ctx.fill();
                ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
                if (z.kind === 'spikes') {
                    ctx.fillStyle = '#fef2f2';
                    const cnt = Math.max(2, Math.floor(z.w / 14));
                    for (let i = 0; i < cnt; i++) {
                        const sx = z.x + i * (z.w / cnt);
                        ctx.beginPath(); ctx.moveTo(sx, z.y + z.h); ctx.lineTo(sx + z.w / (cnt * 2), z.y - 4); ctx.lineTo(sx + z.w / cnt, z.y + z.h); ctx.fill();
                    }
                }
            }
            // Goal flag
            if (worldGoal) {
                ctx.save();
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillStyle = 'rgba(250,204,21,0.25)';
                ctx.beginPath(); ctx.arc(worldGoal.x, worldGoal.y, 24 + Math.sin(animT * 5) * 3, 0, Math.PI * 2); ctx.fill();
                ctx.font = '36px sans-serif';
                ctx.fillText(worldGoal.icon || '🏁', worldGoal.x, worldGoal.y);
                ctx.restore();
            }
            // Friendly pets
            const petList = phase === 'play' ? playPets : worldPets;
            for (const pt of petList) {
                ctx.save();
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillStyle = 'rgba(74,222,128,0.25)';
                ctx.beginPath(); ctx.arc(pt.x, pt.y, 18, 0, Math.PI * 2); ctx.fill();
                ctx.font = '26px sans-serif';
                ctx.fillText(pt.icon || '🐶', pt.x, pt.y + Math.sin(animT * 6 + pt.x) * 3);
                ctx.restore();
            }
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
                const sc = hz.scale || 1.0;
                const hy = hz.y + Math.sin(animT * 5 + (hz.phase || 0)) * 3;
                if (hz.color || (hz.label && !hz.boss) || enemiesFrozenT > 0) {
                    const ringCol = enemiesFrozenT > 0 ? '#7dd3fc' : (hz.color || '#ef4444');
                    ctx.fillStyle = enemiesFrozenT > 0 ? 'rgba(125,211,252,0.3)' : 'rgba(239, 68, 68, 0.24)';
                    ctx.beginPath(); ctx.arc(hz.x, hy, (hz.boss ? 34 : 22) * sc, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = ringCol; ctx.lineWidth = 2.5; ctx.stroke();
                }
                ctx.font = `${Math.round((hz.boss ? 50 : 34) * sc)}px sans-serif`;
                ctx.fillText(icon, hz.x, hy);
                if (hz.boss) {
                    ctx.font = '900 11px Outfit, sans-serif'; ctx.fillStyle = '#fde047';
                    ctx.fillText(`${hz.label || 'BOSS'} ❤️${hz.hp || 5}`, hz.x, hz.y - 34 * sc);
                } else if (hz.label || (hz.hp && hz.hp > 1)) {
                    ctx.font = '800 10px Outfit, sans-serif'; ctx.fillStyle = '#fca5a5';
                    ctx.fillText(`${hz.label || ''}${hz.hp > 1 ? ` ❤️${hz.hp}` : ''}`.trim(), hz.x, hy - 25 * sc);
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
            if (!heroPlaced && !worldCoins.length && !worldHazards.length && !worldPlatforms.length && !worldPortals.length && !worldChests.length && !worldBgProps.length && !worldZones.length && !worldPets.length && !worldGoal && !worldRules.length && !worldSpawners.length && !cfg.jumpButton && !cfg.shootButton) {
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
            ctx.fillText(cfg.endless ? '♾️' : `⏱ ${Math.max(0, Math.ceil(timeLeft))}s`, W / 2 + 60, 27);
            ctx.font = '15px sans-serif'; ctx.fillStyle = '#fff';
            ctx.fillText(cfg.invincible ? '🛡️ INVINCIBLE' : ((shields > 0 ? `🛡️×${shields} ` : '') + '❤️'.repeat(Math.min(5, Math.max(0, hearts))) + (hearts > 5 ? `+${hearts - 5}` : '')), W - 102, 27);
            ctx.restore();
            drawWorldPieces(playCoins, playHazards, playChests, playPlatforms);
            drawActionButtons();
            ctx.save();
            // Projectiles
            for (const b of playBullets) {
                ctx.fillStyle = b.kind === 'fireball' ? '#f97316' : (b.kind === 'star' ? '#facc15' : '#38bdf8');
                ctx.beginPath(); ctx.arc(b.x, b.y, b.kind === 'fireball' ? 9 : 6, 0, Math.PI * 2); ctx.fill();
            }
            for (const eb of playEnemyBullets) {
                ctx.fillStyle = '#ef4444';
                ctx.beginPath(); ctx.arc(eb.x, eb.y, 7, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.5; ctx.stroke();
            }
            // Weather overlay (rain, snow, storm, wind, fire, stars, dark flashlight)
            if (cfg.weather === 'rain' || cfg.weather === 'storm') {
                ctx.strokeStyle = 'rgba(125,211,252,0.55)'; ctx.lineWidth = 1.5;
                for (let i = 0; i < 40; i++) {
                    const rx = (i * 61 + animT * 120) % W, ry = 52 + ((i * 37 + animT * 420) % (H - 52));
                    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 14); ctx.stroke();
                }
                if (lightningFlash > 0) { ctx.fillStyle = `rgba(255,255,255,${lightningFlash * 0.4})`; ctx.fillRect(0, 52, W, H - 52); }
            } else if (cfg.weather === 'snow') {
                ctx.fillStyle = 'rgba(255,255,255,0.85)';
                for (let i = 0; i < 36; i++) { ctx.beginPath(); ctx.arc((i * 53 + animT * 24) % W, 52 + ((i * 29 + animT * 65) % (H - 52)), 2.5, 0, Math.PI * 2); ctx.fill(); }
            } else if (cfg.weather === 'fire') {
                ctx.fillStyle = 'rgba(251,146,60,0.8)';
                for (let i = 0; i < 28; i++) { ctx.beginPath(); ctx.arc((i * 73 + animT * 30) % W, 52 + ((H - ((i * 41 + animT * 110) % (H - 52))) % (H - 52)), 2.8, 0, Math.PI * 2); ctx.fill(); }
            } else if (cfg.weather === 'dark') {
                ctx.fillStyle = 'rgba(2,6,23,0.72)';
                ctx.fillRect(0, 52, W, H - 52);
                ctx.fillStyle = 'rgba(254,240,138,0.16)';
                ctx.beginPath(); ctx.arc(player.x, player.y, 130, 0, Math.PI * 2); ctx.fill();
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
            cmdInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') { submitCommandFromInput(); }
                else if (e.key === 'ArrowUp' && cmdHistory.length) {
                    if (e.preventDefault) e.preventDefault();
                    cmdHistIdx = Math.max(0, cmdHistIdx - 1);
                    cmdInput.value = cmdHistory[cmdHistIdx] || '';
                } else if (e.key === 'ArrowDown' && cmdHistory.length) {
                    if (e.preventDefault) e.preventDefault();
                    cmdHistIdx = Math.min(cmdHistory.length, cmdHistIdx + 1);
                    cmdInput.value = cmdHistory[cmdHistIdx] || '';
                }
            });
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
            worldZones: worldZones.map(z => ({ kind: z.kind, x: Math.round(z.x), y: Math.round(z.y) })),
            worldPets: worldPets.map(p => ({ kind: p.kind, icon: p.icon, behavior: p.behavior })),
            worldGoal: worldGoal ? { x: Math.round(worldGoal.x), y: Math.round(worldGoal.y) } : null,
            worldRules: worldRules.slice(),
            worldSpawners: worldSpawners.slice(),
            weather: cfg.weather, floorIsLava: cfg.floorIsLava, scoreGoal: cfg.scoreGoal, winMode: cfg.winMode,
            endless: cfg.endless, maxJumps: cfg.maxJumps, stomp: cfg.stomp, shields, startShields: cfg.startShields,
            bulletDamage: cfg.bulletDamage, multiShot: cfg.multiShot, rapidFire: cfg.rapidFire,
            worldCoinPositions: worldCoins.map(c => ({ x: Math.round(c.x), y: Math.round(c.y), kind: c.kind })),
            worldHazardFull: worldHazards.map(h => ({ kind: h.kind, boss: h.boss, hp: h.hp, color: h.color, scale: h.scale, ai: h.ai, shoots: h.shoots, label: h.label })),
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
        if (isPanelActive('mygame')) renderIdle();
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initMyGameMaker);
        else initMyGameMaker();
    }
})(typeof window !== 'undefined' ? window : globalThis);
