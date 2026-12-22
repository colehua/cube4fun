// =============================================================================
// ⚔️ BATTLE... (GAME #187) — 2P / 3P / 4P 3D MULTIPLAYER COVER-SHOOTER ARENA!
// - 2-Player, 3-Player & 4-Player Rooms: Set Code -> Live Joined Players List ->
//   Auto-Starts the moment target player count joins!
// - 7 Shots to KO every player (MAX_HP = 7, BULLET_DMG = 1, 7-segment HP bars)
// - 100% Symmetric Fairness across all 2/3/4 players (per-slot Firestore fields
//   hostJson/p2Json/p3Json/p4Json, 60 FPS shooter-side hit detection, ordered
//   PATCH queues, smooth 60 FPS velocity tracking, zero stale seq drops)
// - Modes: Normal, Hard (5 start shots + 5 scattered arena bullets), Insane
//   (Hard + Big Robot Boss shooting ALL players — kill Boss FIRST!)
// - Robot Mode: Easy, Medium (roams full arena & stronger), Hard, Insane
// Dual Transport: Google Firestore REST (cross-device) + BroadcastChannel (local)
// =============================================================================
(function (global) {
    'use strict';

    function initBattleGame() {
        const Extra = global.ExtraArcadeGames;
        const H_API = Extra && Extra.helpers;
        const canvas = document.getElementById('canvas-battle');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx || !H_API) return;

        const {
            safeAudio, safeSfx, safeCoins, safeConfetti,
            readBestScore, saveBestScore, setElText, isPanelActive,
            isTypingTarget, getCanvasPoint, registerGame
        } = H_API;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_battle_best';
        const ROOM_COLLECTION = 'battle_rooms';
        const LOCAL_PREFIX = 'cube_battle_room_v4_';
        const CUSTOM_NAME_KEY = 'cube_battle_player_name_v1';
        const MAX_NAME_LEN = 20;
        const FIREBASE_PROJECT = (global.CUBE_FIREBASE_CONFIG && global.CUBE_FIREBASE_CONFIG.projectId) || 'cube4fun-eefe2';

        // Arena geometry (clean top HUD clearance y = 0..56)
        const ARENA = { x0: 26, y0: 58, x1: W - 26, y1: H - 26 };
        const MID_X = (ARENA.x0 + ARENA.x1) * 0.5;
        const MID_Y = (ARENA.y0 + ARENA.y1) * 0.5;

        const PLAYER_RAD = 16;
        const PLAYER_SPD = 235;
        const MAX_HP = 7;                // Exact 7 shots to eliminate a player!
        const BULLET_DMG = 1;
        const BULLET_SPD = 580;
        const WIN_COINS = 200;           // Exact winner coin prize!
        const FIRE_COOLDOWN = 0.25;

        const HARD_START_AMMO = 5;       // Hard & Insane start with only 5 shots
        const SCATTER_BULLET_COUNT = 5;  // 5 bullets scattered around the arena
        const PICKUP_RAD = 21;

        const BOSS_RAD = 26;
        const BOSS_SPD = 88;
        const BOSS_BULLET_SPD = 420;
        const BOSS_FIRE_COOLDOWN = 1.0;

        // 4 Distinct Team Palettes & Dedicated Per-Slot Firestore Fields (ZERO write collisions!)
        const TEAM_META = [
            { slot: 0, field: 'hostJson', label: 'BLUE', emoji: '🔵', main: '#2563eb', light: '#38bdf8', dark: '#1e3a8a', bullet: '#38bdf8' },
            { slot: 1, field: 'p2Json',   label: 'RED',  emoji: '🔴', main: '#dc2626', light: '#fb7185', dark: '#7f1d1d', bullet: '#fb7185' },
            { slot: 2, field: 'p3Json',   label: 'GREEN',emoji: '🟢', main: '#16a34a', light: '#4ade80', dark: '#14532d', bullet: '#4ade80' },
            { slot: 3, field: 'p4Json',   label: 'PURPLE',emoji: '🟣', main: '#9333ea', light: '#c084fc', dark: '#581c87', bullet: '#c084fc' }
        ];
        const GUEST_FIELDS = ['p2Json', 'p3Json', 'p4Json'];

        function getSpawnsForCount(count) {
            if (count === 3) {
                return [
                    { x: 92, y: 126, ang: 0.32 },
                    { x: W - 92, y: 126, ang: Math.PI - 0.32 },
                    { x: MID_X, y: H - 46, ang: -Math.PI * 0.5 }
                ];
            }
            if (count >= 4) {
                return [
                    { x: 92, y: 118, ang: 0.38 },
                    { x: W - 92, y: 118, ang: Math.PI - 0.38 },
                    { x: 92, y: H - 62, ang: -0.38 },
                    { x: W - 92, y: H - 62, ang: -(Math.PI - 0.38) }
                ];
            }
            return [
                { x: 92, y: MID_Y, ang: 0 },
                { x: W - 92, y: MID_Y, ang: Math.PI }
            ];
        }

        function getBossMaxHpForCount(count) {
            if (count >= 4) return 18;
            if (count === 3) return 14;
            return 10;
        }

        // 8 Symmetrical Tactical Cover-Wall Layouts — shifts to a fresh layout EVERY round!
        const WALL_LAYOUTS = [
            {
                name: 'CLASSIC BUNKER',
                walls: [
                    { id: 'b_top', x: 214, y: 162, w: 30, h: 90, zH: 56, team: 'blue' },
                    { id: 'b_bot', x: 214, y: 350, w: 30, h: 90, zH: 56, team: 'blue' },
                    { id: 'c_mid', x: MID_X, y: MID_Y, w: 34, h: 94, zH: 62, team: 'mid' },
                    { id: 'c_top', x: MID_X, y: 118, w: 94, h: 24, zH: 46, team: 'mid' },
                    { id: 'c_bot', x: MID_X, y: 394, w: 94, h: 24, zH: 46, team: 'mid' },
                    { id: 'r_top', x: W - 214, y: 162, w: 30, h: 90, zH: 56, team: 'red' },
                    { id: 'r_bot', x: W - 214, y: 350, w: 30, h: 90, zH: 56, team: 'red' }
                ]
            },
            {
                name: 'FORTRESS CORRIDORS',
                walls: [
                    { id: 'b_top', x: 222, y: 152, w: 94, h: 26, zH: 52, team: 'blue' },
                    { id: 'b_bot', x: 222, y: 360, w: 94, h: 26, zH: 52, team: 'blue' },
                    { id: 'c_l',   x: 326, y: MID_Y, w: 26, h: 102, zH: 60, team: 'mid' },
                    { id: 'c_r',   x: W - 326, y: MID_Y, w: 26, h: 102, zH: 60, team: 'mid' },
                    { id: 'c_bot', x: MID_X, y: 386, w: 108, h: 24, zH: 48, team: 'mid' },
                    { id: 'r_top', x: W - 222, y: 152, w: 94, h: 26, zH: 52, team: 'red' },
                    { id: 'r_bot', x: W - 222, y: 360, w: 94, h: 26, zH: 52, team: 'red' }
                ]
            },
            {
                name: 'DIAMOND CITADEL',
                walls: [
                    { id: 'b_mid', x: 188, y: MID_Y, w: 28, h: 106, zH: 56, team: 'blue' },
                    { id: 'b_top', x: 296, y: 156, w: 72, h: 26, zH: 50, team: 'blue' },
                    { id: 'b_bot', x: 296, y: 356, w: 72, h: 26, zH: 50, team: 'blue' },
                    { id: 'c_mid', x: MID_X, y: MID_Y, w: 48, h: 48, zH: 64, team: 'mid' },
                    { id: 'r_top', x: W - 296, y: 156, w: 72, h: 26, zH: 50, team: 'red' },
                    { id: 'r_bot', x: W - 296, y: 356, w: 72, h: 26, zH: 50, team: 'red' },
                    { id: 'r_mid', x: W - 188, y: MID_Y, w: 28, h: 106, zH: 56, team: 'red' }
                ]
            },
            {
                name: 'SNIPER ALLEY',
                walls: [
                    { id: 'b_top', x: 196, y: 178, w: 28, h: 78, zH: 56, team: 'blue' },
                    { id: 'b_bot', x: 274, y: 334, w: 28, h: 82, zH: 58, team: 'blue' },
                    { id: 'c_top', x: MID_X, y: 108, w: 132, h: 24, zH: 48, team: 'mid' },
                    { id: 'c_bot', x: MID_X, y: 396, w: 132, h: 24, zH: 48, team: 'mid' },
                    { id: 'r_top', x: W - 196, y: 178, w: 28, h: 78, zH: 56, team: 'red' },
                    { id: 'r_bot', x: W - 274, y: 334, w: 28, h: 82, zH: 58, team: 'red' }
                ]
            },
            {
                name: 'FOUR TOWERS',
                walls: [
                    { id: 'b_top', x: 244, y: 162, w: 54, h: 54, zH: 62, team: 'blue' },
                    { id: 'b_bot', x: 244, y: 350, w: 54, h: 54, zH: 62, team: 'blue' },
                    { id: 'b_mid', x: 178, y: MID_Y, w: 24, h: 66, zH: 48, team: 'blue' },
                    { id: 'c_mid', x: MID_X, y: MID_Y, w: 112, h: 26, zH: 54, team: 'mid' },
                    { id: 'r_mid', x: W - 178, y: MID_Y, w: 24, h: 66, zH: 48, team: 'red' },
                    { id: 'r_top', x: W - 244, y: 162, w: 54, h: 54, zH: 62, team: 'red' },
                    { id: 'r_bot', x: W - 244, y: 350, w: 54, h: 54, zH: 62, team: 'red' }
                ]
            },
            {
                name: 'CHECKERBOARD MAZE',
                walls: [
                    { id: 'b_top', x: 204, y: 150, w: 44, h: 48, zH: 56, team: 'blue' },
                    { id: 'b_mid', x: 288, y: MID_Y, w: 34, h: 78, zH: 58, team: 'blue' },
                    { id: 'b_bot', x: 204, y: 362, w: 44, h: 48, zH: 56, team: 'blue' },
                    { id: 'c_top', x: MID_X, y: 112, w: 80, h: 24, zH: 46, team: 'mid' },
                    { id: 'c_bot', x: MID_X, y: 388, w: 80, h: 24, zH: 46, team: 'mid' },
                    { id: 'r_mid', x: W - 288, y: MID_Y, w: 34, h: 78, zH: 58, team: 'red' },
                    { id: 'r_top', x: W - 204, y: 150, w: 44, h: 48, zH: 56, team: 'red' },
                    { id: 'r_bot', x: W - 204, y: 362, w: 44, h: 48, zH: 56, team: 'red' }
                ]
            },
            {
                name: 'TWIN BRIDGES',
                walls: [
                    { id: 'b_top', x: 226, y: 204, w: 84, h: 24, zH: 52, team: 'blue' },
                    { id: 'b_bot', x: 226, y: 308, w: 84, h: 24, zH: 52, team: 'blue' },
                    { id: 'c_mid', x: MID_X, y: MID_Y, w: 32, h: 112, zH: 62, team: 'mid' },
                    { id: 'c_top', x: MID_X, y: 106, w: 84, h: 22, zH: 46, team: 'mid' },
                    { id: 'c_bot', x: MID_X, y: 400, w: 84, h: 22, zH: 46, team: 'mid' },
                    { id: 'r_top', x: W - 226, y: 204, w: 84, h: 24, zH: 52, team: 'red' },
                    { id: 'r_bot', x: W - 226, y: 308, w: 84, h: 24, zH: 52, team: 'red' }
                ]
            },
            {
                name: 'CROSSFIRE ARENA',
                walls: [
                    { id: 'b_mid', x: 192, y: MID_Y, w: 26, h: 90, zH: 56, team: 'blue' },
                    { id: 'b_top', x: 286, y: 146, w: 30, h: 72, zH: 54, team: 'blue' },
                    { id: 'b_bot', x: 286, y: 366, w: 30, h: 72, zH: 54, team: 'blue' },
                    { id: 'c_mid', x: MID_X, y: MID_Y, w: 84, h: 28, zH: 60, team: 'mid' },
                    { id: 'r_top', x: W - 286, y: 146, w: 30, h: 72, zH: 54, team: 'red' },
                    { id: 'r_bot', x: W - 286, y: 366, w: 30, h: 72, zH: 54, team: 'red' },
                    { id: 'r_mid', x: W - 192, y: MID_Y, w: 26, h: 90, zH: 56, team: 'red' }
                ]
            }
        ];

        let currentWallLayoutIdx = -1;
        let currentWallLayoutName = WALL_LAYOUTS[0].name;
        let currentWallSeed = 1;
        let WALLS = WALL_LAYOUTS[0].walls.map(w => Object.assign({}, w));

        function hashMatchSeed(str) {
            let h = 2166136261 >>> 0;
            const s = String(str || 'battle');
            for (let i = 0; i < s.length; i++) {
                h ^= s.charCodeAt(i);
                h = Math.imul(h, 16777619) >>> 0;
            }
            return (h % 999999) + 1;
        }

        function applyRoundWalls(layoutIdx, seedNum) {
            const idx = ((Math.floor(Number(layoutIdx)) % WALL_LAYOUTS.length) + WALL_LAYOUTS.length) % WALL_LAYOUTS.length;
            const seed = Math.max(1, Math.floor(Number(seedNum) || 1));
            const tpl = WALL_LAYOUTS[idx];
            currentWallLayoutIdx = idx;
            currentWallLayoutName = tpl.name;
            currentWallSeed = seed;

            // Deterministic symmetrical micro-shift so every round's walls shift cleanly while staying 100% fair!
            let rng = seed >>> 0;
            const nextR = () => { rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0; return (rng / 4294967296); };
            const dxSide = Math.round((nextR() - 0.5) * 20);   // -10..+10 px
            const dyTopBot = Math.round((nextR() - 0.5) * 16); // -8..+8 px
            const dyMid = Math.round((nextR() - 0.5) * 18);    // -9..+9 px

            const clampWall = (w) => {
                const padX = w.w * 0.5 + 14;
                const padY = w.h * 0.5 + 14;
                w.x = Math.round(Math.max(ARENA.x0 + padX + 95, Math.min(ARENA.x1 - padX - 95, w.x)));
                w.y = Math.round(Math.max(ARENA.y0 + padY + 14, Math.min(ARENA.y1 - padY - 14, w.y)));
                return w;
            };

            WALLS = tpl.walls.map((orig) => {
                const w = Object.assign({}, orig);
                if (w.team === 'blue') {
                    w.x += dxSide;
                    w.y += (w.y < MID_Y - 10 ? dyTopBot : (w.y > MID_Y + 10 ? -dyTopBot : dyMid));
                } else if (w.team === 'red') {
                    // Exact mirror of blue side around MID_X!
                    w.x -= dxSide;
                    w.y += (w.y < MID_Y - 10 ? dyTopBot : (w.y > MID_Y + 10 ? -dyTopBot : dyMid));
                } else if (w.team === 'mid') {
                    if (Math.abs(w.x - MID_X) < 4) {
                        w.y += (w.y < MID_Y - 10 ? dyTopBot : (w.y > MID_Y + 10 ? -dyTopBot : dyMid));
                    } else {
                        w.x += (w.x < MID_X ? dxSide : -dxSide);
                        w.y += dyMid;
                    }
                }
                return clampWall(w);
            });
        }

        function pickNextRoundWallLayout() {
            const total = WALL_LAYOUTS.length;
            let nextIdx;
            if (currentWallLayoutIdx < 0) {
                nextIdx = Math.floor(Math.random() * total);
            } else {
                // Guarantee a DIFFERENT wall layout every single round!
                nextIdx = (currentWallLayoutIdx + 1 + Math.floor(Math.random() * (total - 1))) % total;
            }
            const nextSeed = Math.floor(Math.random() * 999999) + 1;
            return { idx: nextIdx, seed: nextSeed };
        }

        const BOSS_WAYPOINTS = [
            { x: MID_X, y: 169 },
            { x: 478, y: MID_Y },
            { x: MID_X, y: 343 },
            { x: 302, y: MID_Y }
        ];

        const SCATTER_TEMPLATES = [
            [
                { x: MID_X, y: 82 },
                { x: MID_X, y: 430 },
                { x: 302, y: MID_Y },
                { x: 478, y: MID_Y },
                { x: MID_X, y: 343 }
            ],
            [
                { x: MID_X, y: 82 },
                { x: MID_X, y: 430 },
                { x: 302, y: 168 },
                { x: 478, y: 168 },
                { x: MID_X, y: 343 }
            ],
            [
                { x: MID_X, y: 82 },
                { x: MID_X, y: 430 },
                { x: 302, y: 344 },
                { x: 478, y: 344 },
                { x: MID_X, y: 169 }
            ]
        ];

        const MODE_META = {
            normal: {
                label: 'NORMAL',
                badge: '⚔️ NORMAL',
                desc: '⚔️ Normal: 7 shots to KO, unlimited ammo, fair equal players!'
            },
            hard: {
                label: 'HARD',
                badge: '🔥 HARD',
                desc: '🔥 Hard: Only 5 shots each (7 to KO) — race to steal 5 scattered arena bullets!'
            },
            insane: {
                label: 'INSANE',
                badge: '💀 INSANE',
                desc: '💀 Insane: Hard Mode + BIG ROBOT BOSS shooting ALL players — kill Boss FIRST!'
            }
        };

        // On-canvas mobile / touch controls + end-screen buttons
        const DPAD_CX = 82, DPAD_CY = H - 80, DPAD_R = 48;
        const FIRE_BTN = { x: W - 74, y: H - 68, r: 44 };
        const REMATCH_BTN = { x: W * 0.5 - 148, y: H * 0.5 + 56, w: 146, h: 42 };
        const LOBBY_BTN = { x: W * 0.5 + 14, y: H * 0.5 + 56, w: 134, h: 42 };

        const myClientId = 'p_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36);
        let bc = null;
        try { if (typeof BroadcastChannel !== 'undefined') bc = new BroadcastChannel('cube4fun_battle_v4'); } catch (_) {}

        // Lobby & Match State
        let uiView = 'home';             // home | host_setup | host_waiting | join_setup | join_waiting | playing
        let role = 'none';               // none | host | guest | bot
        let mySlot = 0;                  // 0=Host/P1, 1=P2, 2=P3, 3=P4
        let selectedPlayerCount = 2;     // 2 | 3 | 4
        let targetPlayers = 2;           // active room's player target (2 | 3 | 4)
        let selectedHostMode = 'normal'; // normal | hard | insane
        let gameMode = 'normal';
        let botDiff = 'easy';            // easy | medium | hard | insane
        let roomCode = '';
        let roomSessionId = '';
        let myName = 'Player';
        let userEditedName = false;
        let lastAutoFilledName = '';
        let lastTrackedAccountKey = '';
        let roster = [];                 // [{ slot, clientId, name }]
        let kickedIds = [];              // clientIds kicked by Host in this room
        let lastJoinHeartbeatTs = 0;     // guest waiting-room heartbeat (keeps the join from expiring host-side)
        let lastLobbyError = '';
        let wins = readBestScore(BEST_KEY);

        let currentMatchId = '';
        let awardedMatchId = '';
        let guestWantsRematchCount = 0;

        let active = false, paused = false, raf = null, lastTs = 0;
        let pollTimer = null, syncAccum = 0, animT = 0;
        let ammoDropTimer = 0;
        let phaseSeq = 1, lastSeenPhaseSeq = 1;
        let pickupSeq = 0, scatterWave = 0, bossBulletSeq = 0;

        function isAmmoLimitedMode() { return gameMode === 'hard' || gameMode === 'insane'; }
        function isInsaneMode() { return gameMode === 'insane'; }

        function makeFighter(slot, x, y, ang, name, clientId) {
            const startAmmo = isAmmoLimitedMode() ? HARD_START_AMMO : Infinity;
            return {
                slot,
                clientId: clientId || ('slot_' + slot),
                name: name || `Player ${slot + 1}`,
                x, y, vx: 0, vy: 0, ang,
                hp: MAX_HP, hpTrail: MAX_HP, maxHp: MAX_HP,
                baseAmmo: isAmmoLimitedMode() ? HARD_START_AMMO : 0,
                shotsFired: 0,
                pickupsEarned: 0,
                ammo: startAmmo,
                fireCd: 0, recoil: 0, muzzleT: 0, hitFlash: 0, walkPhase: 0,
                emptyFlash: 0,
                eliminatedAt: 0
            };
        }

        function makeBoss(playerCount) {
            const hp = getBossMaxHpForCount(playerCount || players.length || 2);
            return {
                x: MID_X, y: 169, vx: 0, vy: 0, ang: Math.PI * 0.5,
                hp, hpTrail: hp, maxHp: hp,
                alive: true, fireCd: 1.35, salvoCount: 0, wpIdx: 1,
                recoil: 0, muzzleT: 0, hitFlash: 0, walkPhase: 0
            };
        }

        function isBossAlive() { return Boolean(boss && boss.alive && boss.hp > 0); }

        let players = [
            makeFighter(0, 92, MID_Y, 0, 'Player 1', myClientId),
            makeFighter(1, W - 92, MID_Y, Math.PI, 'Player 2', 'bot')
        ];
        let boss = null;
        let pickups = [];
        let myBullets = [];
        let remoteBulletsBySlot = [[], [], [], []];
        let bossBullets = [];
        let sparks = [], popups = [], wallHits = [], shells = [];
        let matchWinner = '', matchWinnerSlot = -1, matchWinnerRole = '';
        let startBanner = { text: '', life: 0 };

        // Smooth 60 FPS remote targets per slot (0..3)
        let remoteTargets = [null, null, null, null];
        let bossTarget = { x: MID_X, y: 169, ang: Math.PI * 0.5, receivedAt: 0, valid: false };

        // Sequenced symmetric network claims (reset cleanly on EVERY match!)
        let myHitSeq = 0, myRecentHits = [];
        let myPickupSeq = 0, myRecentPickups = [];
        let myBossSelfHits = [];
        let lastSeenHitSeqBySlot = [0, 0, 0, 0];
        let lastSeenPickupSeqBySlot = [0, 0, 0, 0];
        const seenBossHitBids = new Set();
        const appliedBossBidsBySlot = [new Set(), new Set(), new Set(), new Set()];
        let hostEventSeq = 0, lastSeenHostEventSeq = 0, hostRecentEvents = [];
        let myWantRematchId = '';
        let myBulletIdSeq = 0;

        // Bot AI state
        let botRoamAngle = 0, botStrafeSign = 1, botStrafeTimer = 0;

        // Input state
        const keys = Object.create(null);
        let dpadPtr = { id: null, dx: 0, dy: 0 };
        let fireHeld = false, firePtrId = null;
        let mouseWorld = { x: MID_X, y: MID_Y, active: false, lastMoveTs: 0 };

        const cloudWriteQueue = Object.create(null);

        function getMe() { return players[mySlot] || players[0]; }
        function getNearestAliveEnemy(fromSlot) {
            const me = players[fromSlot] || players[0];
            let best = null, bestD = Infinity;
            for (const pl of players) {
                if (pl.slot === fromSlot || pl.hp <= 0) continue;
                const d = Math.hypot(pl.x - me.x, pl.y - me.y);
                if (d < bestD) { bestD = d; best = pl; }
            }
            return best;
        }

        // ---------------------------------------------------------------------
        // Helpers & Ordered Multi-Slot Networking
        // ---------------------------------------------------------------------
        function cleanPlayerName(raw) {
            return String(raw || '').trim().replace(/\s+/g, ' ').slice(0, MAX_NAME_LEN);
        }

        function isGenericPlayerName(name) {
            const low = cleanPlayerName(name).toLowerCase();
            return !low || low === 'player' || low === 'player 1' || low === 'player 2' || low === 'host' || low === 'guest' || low === 'rival';
        }

        function getSignedInAccountKey() {
            try {
                if (global.CubeAccounts && typeof global.CubeAccounts.getActiveAccountKey === 'function') {
                    return String(global.CubeAccounts.getActiveAccountKey() || '');
                }
            } catch (_) {}
            return '';
        }

        function getMyAvatarEmoji() {
            try {
                if (global.CubeAccounts && typeof global.CubeAccounts.getActiveAccount === 'function') {
                    const acc = global.CubeAccounts.getActiveAccount();
                    if (acc && acc.avatar) return String(acc.avatar).slice(0, 8);
                }
            } catch (_) {}
            return '🎮';
        }

        function getSignedInAccountName() {
            try {
                if (global.CubeAccounts && typeof global.CubeAccounts.getActiveAccount === 'function') {
                    const acc = global.CubeAccounts.getActiveAccount();
                    if (acc && acc.name) return cleanPlayerName(acc.name);
                }
            } catch (_) {}
            return '';
        }

        function readSavedCustomName() {
            try { return cleanPlayerName(localStorage.getItem(CUSTOM_NAME_KEY) || ''); } catch (_) { return ''; }
        }

        function saveCustomNameIfGuest(name) {
            if (getSignedInAccountName()) return;
            const clean = cleanPlayerName(name);
            if (!clean || isGenericPlayerName(clean)) return;
            try { localStorage.setItem(CUSTOM_NAME_KEY, clean); } catch (_) {}
        }

        function getNameInputs() {
            return [
                document.getElementById('battle-name-input'),
                document.getElementById('battle-join-name-input')
            ].filter(Boolean);
        }

        function syncBothNameInputs(val, sourceEl) {
            for (const inp of getNameInputs()) {
                if (inp !== sourceEl) inp.value = val;
            }
        }

        function syncNameInputsFromAccount(force = false) {
            const accKey = getSignedInAccountKey();
            const accName = getSignedInAccountName();
            if (accKey !== lastTrackedAccountKey) {
                lastTrackedAccountKey = accKey;
                userEditedName = false;
                force = true;
            }
            const preferred = accName || readSavedCustomName();
            for (const inp of getNameInputs()) {
                const cur = cleanPlayerName(inp.value);
                const isStaleAuto = !cur || cur === lastAutoFilledName || (accName && isGenericPlayerName(cur));
                if (force || !userEditedName || isStaleAuto) inp.value = preferred;
            }
            lastAutoFilledName = preferred;
            myName = preferred || 'Player';
        }

        function resolvePlayerName(preferredEl, fallback = '') {
            const accName = getSignedInAccountName();
            const candidates = [
                preferredEl ? cleanPlayerName(preferredEl.value) : '',
                ...getNameInputs().map(inp => cleanPlayerName(inp.value))
            ];
            for (const val of candidates) {
                if (!val) continue;
                if (!userEditedName && accName && isGenericPlayerName(val)) continue;
                return val;
            }
            return accName || readSavedCustomName() || fallback;
        }

        function sanitizeCode(raw) {
            return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
        }

        function sanitizeGameMode(raw) {
            return (raw === 'hard' || raw === 'insane') ? raw : 'normal';
        }

        function sanitizePlayerCount(n) {
            const v = Math.floor(Number(n) || 2);
            return v === 4 ? 4 : (v === 3 ? 3 : 2);
        }

        function roomDocUrl(code, maskFields) {
            let u = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIREBASE_PROJECT)}/databases/(default)/documents/${ROOM_COLLECTION}/room_${encodeURIComponent(code)}`;
            if (maskFields && maskFields.length) {
                u += '?' + maskFields.map(f => `updateMask.fieldPaths=${encodeURIComponent(f)}`).join('&');
            }
            return u;
        }

        function readLocalRoom(code) {
            try {
                const raw = localStorage.getItem(LOCAL_PREFIX + code);
                return raw ? JSON.parse(raw) : null;
            } catch (_) { return null; }
        }

        function writeLocalRoomField(code, fieldName, objVal) {
            const cur = readLocalRoom(code) || {};
            cur[fieldName] = objVal;
            cur.updatedAt = Date.now();
            try { localStorage.setItem(LOCAL_PREFIX + code, JSON.stringify(cur)); } catch (_) {}
            if (bc) {
                try { bc.postMessage({ type: 'room_field', code, fieldName, objVal, from: myClientId }); } catch (_) {}
            }
        }

        function cloudRetryDelayMs(res, attempt) {
            // Respect Retry-After (seconds) on a Firestore 429 quota response,
            // capped so lobby creation can never hang forever.
            try {
                const ra = res && res.headers && typeof res.headers.get === 'function' ? res.headers.get('Retry-After') : null;
                const secs = Number(ra);
                if (ra && Number.isFinite(secs) && secs >= 0) return Math.min(8000, Math.max(300, secs * 1000));
            } catch (_) {}
            return [350, 900, 2000][Math.min(attempt, 2)];
        }

        // Returns Promise<boolean>: true only when the PATCH really landed in
        // Firestore (or local-only mode with no fetch). Room creation MUST
        // check this — a silently dropped PATCH used to show a "LIVE" room
        // on the Host screen that no other device could ever find.
        async function flushCloudFieldQueue(qKey) {
            const q = cloudWriteQueue[qKey];
            if (!q) return true;
            if (q.busy) {
                if (q.drainPromise) { try { await q.drainPromise; } catch (_) {} }
                return q.lastOk !== false;
            }
            q.busy = true;
            q.drainPromise = (async () => {
                let lastOk = true;
                try {
                    while (q.pending) {
                        const next = q.pending;
                        q.pending = null;
                        if (typeof fetch !== 'function') { q.lastOk = true; lastOk = true; continue; }
                        const payload = {
                            fields: {
                                [next.fieldName]: { stringValue: JSON.stringify(next.objVal) },
                                updatedAt: { integerValue: String(Date.now()) }
                            }
                        };
                        // Retry with backoff on a failed/thrown PATCH instead
                        // of dropping the write silently (a dropped guest join
                        // used to look exactly like "joined" on the guest
                        // device, and a dropped hostJson looked LIVE to Host).
                        let ok = false;
                        for (let attempt = 0; attempt < 4; attempt++) {
                            try {
                                const res = await fetch(roomDocUrl(next.code, [next.fieldName, 'updatedAt']), {
                                    method: 'PATCH',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify(payload)
                                });
                                if (res && res.ok) { ok = true; break; }
                                if (attempt < 3) await new Promise(r => setTimeout(r, cloudRetryDelayMs(res, attempt)));
                            } catch (_) {
                                if (attempt < 3) await new Promise(r => setTimeout(r, cloudRetryDelayMs(null, attempt)));
                            }
                        }
                        q.lastOk = ok;
                        lastOk = ok;
                    }
                } finally {
                    q.busy = false;
                    q.drainPromise = null;
                }
                return lastOk;
            })();
            return q.drainPromise;
        }

        function writeCloudField(code, fieldName, objVal) {
            writeLocalRoomField(code, fieldName, objVal);
            const qKey = code + '|' + fieldName;
            if (!cloudWriteQueue[qKey]) cloudWriteQueue[qKey] = { busy: false, pending: null, drainPromise: null, lastOk: true };
            cloudWriteQueue[qKey].pending = { code, fieldName, objVal };
            return flushCloudFieldQueue(qKey);
        }

        // Status-aware cloud read: 'ok' | 'missing' (404) | 'transient'
        // (429/5xx/network — room may exist, we just could not ask) |
        // 'offline' (no fetch). Conflating transient with missing made
        // guests report a live room as "not found" when Firestore was busy.
        async function fetchCloudDocWithStatus(code) {
            if (typeof fetch !== 'function') return { fields: null, status: 'offline' };
            try {
                const res = await fetch(roomDocUrl(code), { method: 'GET', cache: 'no-store' });
                if (!res || !res.ok) return { fields: null, status: res && res.status === 404 ? 'missing' : 'transient' };
                const doc = await res.json();
                return { fields: (doc && doc.fields) || null, status: 'ok' };
            } catch (_) {
                return { fields: null, status: 'transient' };
            }
        }

        async function readRoomWithStatus(code) {
            const local = readLocalRoom(code);
            const allFields = ['hostJson', 'p2Json', 'p3Json', 'p4Json'];
            let cloudStatus = 'offline';
            if (typeof fetch === 'function') {
                try {
                    const r = await fetchCloudDocWithStatus(code);
                    cloudStatus = r.status;
                    if (r.fields) {
                        const f = r.fields;
                        const parsed = { updatedAt: Number((f.updatedAt && f.updatedAt.integerValue) || 0) };
                        for (const fn of allFields) {
                            let cloudVal = null;
                            if (f[fn] && f[fn].stringValue) {
                                try { cloudVal = JSON.parse(f[fn].stringValue); } catch (_) {}
                            }
                            const locVal = (local && local[fn]) || null;
                            // Trust live Firestore cloudVal over stale localStorage so cross-device clock skew never hides a guest join or host start!
                            parsed[fn] = cloudVal || locVal;
                        }
                        return { room: parsed, cloudStatus };
                    }
                } catch (_) {}
            }
            return { room: local, cloudStatus };
        }

        async function readRoom(code) {
            return (await readRoomWithStatus(code)).room;
        }

        // Proof another device can find this room: a pure cloud GET shows
        // our hostJson (matching code + session). Local-only mode: the
        // local hostJson is the proof (localStorage IS the transport).
        async function confirmHostRoomInCloud(code, sessionId) {
            if (typeof fetch !== 'function') {
                const local = readLocalRoom(code);
                return Boolean(local && local.hostJson && local.hostJson.code === code
                    && (!sessionId || !local.hostJson.sessionId || local.hostJson.sessionId === sessionId));
            }
            for (let attempt = 0; attempt < 3; attempt++) {
                const r = await fetchCloudDocWithStatus(code);
                if (r.status === 'ok' && r.fields && r.fields.hostJson && r.fields.hostJson.stringValue) {
                    try {
                        const h = JSON.parse(r.fields.hostJson.stringValue);
                        if (h && h.code === code && (!sessionId || !h.sessionId || h.sessionId === sessionId)) return true;
                    } catch (_) {}
                }
                if (attempt < 2) await new Promise(res => setTimeout(res, 500 + attempt * 700));
            }
            return false;
        }

        // ---------------------------------------------------------------------
        // 3D Camera & Exact Wall Geometry / Collision / Line-of-Sight
        // ---------------------------------------------------------------------
        function getCam() {
            const C3 = global.Cube3D;
            return C3 ? C3.makeTiltedCam(W, H, {
                cx: MID_X, cy: MID_Y, halfW: W * 0.5, halfH: H * 0.5,
                screenCx: W * 0.5, screenCy: H * 0.545,
                depthBase: 2.85, tiltStrength: 0.62,
                scaleX: 0.91, tiltY: 0.77, heightScale: 0.95
            }) : null;
        }

        function resolveWallCollision(x, y, rad) {
            let rx = Math.max(ARENA.x0 + rad, Math.min(ARENA.x1 - rad, x));
            let ry = Math.max(ARENA.y0 + rad, Math.min(ARENA.y1 - rad, y));
            for (let pass = 0; pass < 2; pass++) {
                for (const wall of WALLS) {
                    const hw = wall.w * 0.5 + rad, hh = wall.h * 0.5 + rad;
                    const dx = rx - wall.x, dy = ry - wall.y;
                    if (Math.abs(dx) < hw && Math.abs(dy) < hh) {
                        const ox = hw - Math.abs(dx), oy = hh - Math.abs(dy);
                        if (ox < oy) rx += dx < 0 ? -ox : ox;
                        else ry += dy < 0 ? -oy : oy;
                    }
                }
                rx = Math.max(ARENA.x0 + rad, Math.min(ARENA.x1 - rad, rx));
                ry = Math.max(ARENA.y0 + rad, Math.min(ARENA.y1 - rad, ry));
            }
            return { x: rx, y: ry };
        }

        function raySegmentWallHit(x0, y0, x1, y1, pad = 0) {
            const dx = x1 - x0, dy = y1 - y0;
            let best = null;
            for (const wall of WALLS) {
                const minX = wall.x - wall.w * 0.5 - pad;
                const maxX = wall.x + wall.w * 0.5 + pad;
                const minY = wall.y - wall.h * 0.5 - pad;
                const maxY = wall.y + wall.h * 0.5 + pad;

                let tmin = 0, tmax = 1, nx = 0, ny = 0;
                if (Math.abs(dx) < 1e-6) {
                    if (x0 < minX || x0 > maxX) continue;
                } else {
                    const inv = 1 / dx;
                    let t1 = (minX - x0) * inv, t2 = (maxX - x0) * inv;
                    let sx = -1;
                    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; sx = 1; }
                    if (t1 > tmin) { tmin = t1; nx = sx; ny = 0; }
                    if (t2 < tmax) tmax = t2;
                    if (tmin > tmax) continue;
                }

                if (Math.abs(dy) < 1e-6) {
                    if (y0 < minY || y0 > maxY) continue;
                } else {
                    const inv = 1 / dy;
                    let t1 = (minY - y0) * inv, t2 = (maxY - y0) * inv;
                    let sy = -1;
                    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; sy = 1; }
                    if (t1 > tmin) { tmin = t1; nx = 0; ny = sy; }
                    if (t2 < tmax) tmax = t2;
                    if (tmin > tmax) continue;
                }

                if (tmin >= 0 && tmin <= 1 && (!best || tmin < best.t)) {
                    best = { t: tmin, x: x0 + dx * tmin, y: y0 + dy * tmin, wall, nx, ny };
                }
            }
            return best;
        }

        function raySegmentCircleHit(x0, y0, x1, y1, cx, cy, rad) {
            const dx = x1 - x0, dy = y1 - y0;
            const len2 = dx * dx + dy * dy;
            if (len2 < 1e-6) return Math.hypot(cx - x0, cy - y0) <= rad ? { t: 0, x: x0, y: y0 } : null;
            const t = Math.max(0, Math.min(1, ((cx - x0) * dx + (cy - y0) * dy) / len2));
            const px = x0 + dx * t, py = y0 + dy * t;
            if (Math.hypot(cx - px, cy - py) <= rad) return { t, x: px, y: py };
            return null;
        }

        function getShieldingWall(fromX, fromY, toX, toY) {
            const hit = raySegmentWallHit(fromX, fromY, toX, toY, 2);
            return hit ? hit.wall : null;
        }

        function getGunMuzzle(pl) {
            const fx = Math.cos(pl.ang), fy = Math.sin(pl.ang);
            const sx = -fy * 6, sy = fx * 6;
            const reach = 27 - pl.recoil * 5;
            return { x: pl.x + sx + fx * reach, y: pl.y + sy + fy * reach };
        }

        function topoSort3D(items, camCx) {
            const n = items.length;
            if (n <= 1) return items;
            const adj = Array.from({ length: n }, () => []);
            const indeg = new Int32Array(n);

            for (let i = 0; i < n; i++) {
                const a = items[i];
                for (let j = i + 1; j < n; j++) {
                    const b = items[j];
                    let dir = 0;
                    if (a.y1 <= b.y0 + 0.5) dir = 1;
                    else if (b.y1 <= a.y0 + 0.5) dir = -1;
                    else if (a.x1 <= b.x0 + 0.5 || b.x1 <= a.x0 + 0.5) {
                        const da = Math.abs(a.cx - camCx), db = Math.abs(b.cx - camCx);
                        if (Math.abs(da - db) > 0.5) dir = da > db ? 1 : -1;
                        else dir = a.cy <= b.cy ? 1 : -1;
                    } else {
                        dir = a.cy <= b.cy ? 1 : -1;
                    }
                    if (dir > 0) { adj[i].push(j); indeg[j]++; }
                    else if (dir < 0) { adj[j].push(i); indeg[i]++; }
                }
            }

            const out = [];
            const used = new Uint8Array(n);
            for (let step = 0; step < n; step++) {
                let pick = -1;
                for (let i = 0; i < n; i++) {
                    if (!used[i] && indeg[i] === 0) {
                        if (pick === -1 || items[i].cy < items[pick].cy) pick = i;
                    }
                }
                if (pick === -1) {
                    for (let i = 0; i < n; i++) {
                        if (!used[i] && (pick === -1 || items[i].cy < items[pick].cy)) pick = i;
                    }
                }
                used[pick] = 1;
                out.push(items[pick]);
                for (const nxt of adj[pick]) indeg[nxt]--;
            }
            return out;
        }

        // ---------------------------------------------------------------------
        // Scattered Arena Bullet Pickups (Hard & Insane Modes)
        // ---------------------------------------------------------------------
        function spawnScatteredBullets(bannerMsg) {
            const tpl = SCATTER_TEMPLATES[scatterWave % SCATTER_TEMPLATES.length];
            scatterWave++;
            pickups = [];
            for (let i = 0; i < SCATTER_BULLET_COUNT; i++) {
                const pt = tpl[i];
                const safe = resolveWallCollision(pt.x, pt.y, 16);
                pickups.push({
                    id: ++pickupSeq,
                    x: Math.round(safe.x),
                    y: Math.round(safe.y),
                    active: true,
                    claiming: false,
                    pulse: i * 1.15
                });
            }
            ammoDropTimer = 0;
            if (bannerMsg) {
                startBanner = { text: bannerMsg, life: 2.3 };
                safeSfx('upgrade');
            }
        }

        function recomputeFighterAmmo(pl) {
            if (!isAmmoLimitedMode()) { pl.ammo = Infinity; return; }
            pl.ammo = Math.max(0, pl.baseAmmo + pl.pickupsEarned - pl.shotsFired);
        }

        function resetAmmoForPhase() {
            for (const pl of players) {
                if (isAmmoLimitedMode()) {
                    pl.baseAmmo = HARD_START_AMMO;
                    pl.shotsFired = 0;
                    pl.pickupsEarned = 0;
                    pl.ammo = HARD_START_AMMO;
                } else {
                    pl.baseAmmo = 0;
                    pl.shotsFired = 0;
                    pl.pickupsEarned = 0;
                    pl.ammo = Infinity;
                }
            }
        }

        // ---------------------------------------------------------------------
        // HUD & Lobby Roster UI
        // ---------------------------------------------------------------------
        function getModeBadgeText() {
            if (role === 'bot') {
                if (botDiff === 'medium') return '🤖 MEDIUM BOT';
                if (botDiff === 'hard') return '🔴 HARD BOT';
                if (botDiff === 'insane') return '💀 INSANE BOT';
                return '🟢 EASY BOT';
            }
            const m = MODE_META[gameMode] || MODE_META.normal;
            const pTag = `${targetPlayers}P`;
            if (role === 'host') return `👑 HOST ${pTag} • ${m.label}`;
            if (role === 'guest') return `🤝 P${mySlot + 1} (${pTag}) • ${m.label}`;
            return 'LOBBY';
        }

        function updateHud() {
            const me = getMe();
            const aliveFoes = players.filter(p => p.slot !== mySlot && p.hp > 0);
            const ammoSuffix = (uiView === 'playing' && isAmmoLimitedMode()) ? ` • 🔫${me.ammo}` : '';
            setElText('battle-score', uiView === 'playing' ? `${Math.max(0, me.hp)} / ${MAX_HP}${ammoSuffix}` : `${MAX_HP} / ${MAX_HP}`);
            setElText('battle-stat2', getModeBadgeText());
            if (uiView === 'playing') {
                if (players.length > 2) {
                    setElText('battle-stat3', `${aliveFoes.length} ALIVE`);
                } else {
                    const foe = players[mySlot === 0 ? 1 : 0];
                    setElText('battle-stat3', `${Math.max(0, foe ? foe.hp : 0)} / ${MAX_HP}`);
                }
            } else {
                setElText('battle-stat3', `${MAX_HP} / ${MAX_HP}`);
            }
            setElText('battle-best', wins);
        }

        function updateHostSetupButtonsUI() {
            for (const c of [2, 3, 4]) {
                const btn = document.getElementById('btn-battle-players-' + c);
                if (btn) {
                    const on = selectedPlayerCount === c;
                    btn.classList.toggle('active', on);
                    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
                }
            }
            for (const m of ['normal', 'hard', 'insane']) {
                const btn = document.getElementById('btn-battle-mode-' + m);
                if (btn) {
                    const on = selectedHostMode === m;
                    btn.classList.toggle('active', on);
                    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
                }
            }
            const descEl = document.getElementById('battle-host-mode-desc');
            if (descEl) {
                const base = (MODE_META[selectedHostMode] || MODE_META.normal).desc;
                descEl.textContent = `${selectedPlayerCount}P • ${base}`;
            }
        }

        function renderRosterInto(containerId, countId, isHostView) {
            const listEl = document.getElementById(containerId);
            const countEl = document.getElementById(countId);
            const count = targetPlayers;
            if (countEl) {
                countEl.textContent = `${roster.length} / ${count} • Auto-starts when full!`;
            }
            if (!listEl) return;
            listEl.replaceChildren();
            for (let s = 0; s < count; s++) {
                const tm = TEAM_META[s] || TEAM_META[0];
                const entry = roster.find(r => r.slot === s);
                const row = document.createElement('div');
                row.className = 'battle-roster-row' + (entry ? ' filled' : '');

                const left = document.createElement('span');
                left.className = 'battle-roster-left';
                if (entry) {
                    const isSelf = entry.clientId === myClientId;
                    const hostTag = s === 0 ? ' (Host)' : '';
                    const youTag = isSelf ? ' (YOU)' : '';
                    left.textContent = `${entry.avatar || ''} ${tm.emoji} P${s + 1}: ${entry.name}${hostTag}${youTag}`.trim();
                } else {
                    left.textContent = `${tm.emoji} Slot ${s + 1}: Waiting for player...`;
                }
                row.appendChild(left);

                if (entry) {
                    if (isHostView && s > 0) {
                        const kickBtn = document.createElement('button');
                        kickBtn.type = 'button';
                        kickBtn.className = 'battle-roster-kick';
                        kickBtn.textContent = '✖ Kick';
                        kickBtn.addEventListener('click', () => BattleActions.kickSlot(s));
                        row.appendChild(kickBtn);
                    } else {
                        const ok = document.createElement('span');
                        ok.style.color = '#4ade80';
                        ok.textContent = '✓ Joined';
                        row.appendChild(ok);
                    }
                } else {
                    const wait = document.createElement('span');
                    wait.textContent = '⏳';
                    row.appendChild(wait);
                }
                listEl.appendChild(row);
            }
        }

        function syncLobbyUI() {
            const box = document.getElementById('battle-lobby-overlay');
            if (!box) return;
            box.style.display = (uiView === 'playing') ? 'none' : 'flex';

            const show = (id, on) => { const el = document.getElementById(id); if (el) el.hidden = !on; };
            show('battle-view-home', uiView === 'home');
            show('battle-view-host-setup', uiView === 'host_setup');
            show('battle-view-host-wait', uiView === 'host_waiting');
            show('battle-view-join-setup', uiView === 'join_setup');
            show('battle-view-join-wait', uiView === 'join_waiting');

            updateHostSetupButtonsUI();

            const waitModeLbl = document.getElementById('battle-host-wait-mode-label');
            if (waitModeLbl && uiView === 'host_waiting') {
                const m = MODE_META[selectedHostMode] || MODE_META.normal;
                waitModeLbl.textContent = `Room live (${targetPlayers}P • ${m.badge})! Share this code — auto-starts at ${targetPlayers}/${targetPlayers}:`;
            }

            const codeBadge = document.getElementById('battle-active-code-display');
            if (codeBadge) codeBadge.textContent = roomCode || '----';

            const errEl = document.getElementById('battle-lobby-error');
            if (errEl) {
                errEl.textContent = lastLobbyError;
                errEl.hidden = !lastLobbyError;
            }

            if (uiView === 'host_waiting') {
                renderRosterInto('battle-joined-list', 'battle-host-roster-count', true);
                const startNowBtn = document.getElementById('btn-battle-host-start-now');
                if (startNowBtn) startNowBtn.hidden = !(roster.length >= 2 && roster.length < targetPlayers);
            }

            if (uiView === 'join_waiting') {
                const m = MODE_META[gameMode] || MODE_META.normal;
                const joinWaitMsg = document.getElementById('battle-join-wait-msg');
                if (joinWaitMsg) {
                    joinWaitMsg.textContent = lastLobbyError || `✅ Joined Room "${roomCode}" (${targetPlayers}P • ${m.badge})! Auto-starts as soon as all ${targetPlayers} players join...`;
                }
                renderRosterInto('battle-join-roster-list', 'battle-join-roster-count', false);
            }
            updateHud();
        }

        function stopPolling() {
            if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
        }

        function startPolling(ms) {
            stopPolling();
            pollTimer = setInterval(pollRoomTick, ms);
        }

        function spawnSparks(x, y, col, n = 8, z = 21) {
            for (let i = 0; i < n; i++) {
                const a = Math.random() * Math.PI * 2, s = 70 + Math.random() * 170;
                sparks.push({ x, y, z: z + (Math.random() - 0.5) * 8, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: 30 + Math.random() * 80, col, life: 0.34, maxLife: 0.34 });
            }
        }

        function spawnShell(pl) {
            const sideA = pl.ang + Math.PI * 0.5 + (Math.random() - 0.5) * 0.5;
            const spd = 45 + Math.random() * 45;
            shells.push({ x: pl.x, y: pl.y, z: 22, vx: Math.cos(sideA) * spd, vy: Math.sin(sideA) * spd, vz: 55 + Math.random() * 35, life: 0.55 });
        }

        function addPopup(x, y, text, col = '#fde047') {
            popups.push({ x, y, z: 46, text, col, life: 0.88, maxLife: 0.88 });
        }

        function recordHostEvent(x, y, kind, dmg, slotIdx) {
            hostEventSeq++;
            const ev = { id: hostEventSeq, x: Math.round(x), y: Math.round(y), kind, dmg: dmg || 0, slot: slotIdx === undefined ? -1 : slotIdx };
            hostRecentEvents.push(ev);
            if (hostRecentEvents.length > 12) hostRecentEvents.shift();
            playHitVisual(ev);
        }

        function playHitVisual(ev) {
            if (ev.kind === 'wall') {
                spawnSparks(ev.x, ev.y, '#fde047', 6, 21);
                spawnSparks(ev.x, ev.y, '#94a3b8', 4, 21);
                wallHits.push({ x: ev.x, y: ev.y, life: 3.2 });
                if (wallHits.length > 24) wallHits.shift();
                safeSfx('tick');
            } else if (ev.kind === 'hit') {
                const tm = TEAM_META[ev.slot] || TEAM_META[0];
                spawnSparks(ev.x, ev.y, tm.light, 12, 24);
                spawnSparks(ev.x, ev.y, '#ffffff', 5, 24);
                addPopup(ev.x, ev.y, `-${ev.dmg || BULLET_DMG}`, '#fde047');
                safeSfx('bonk');
            } else if (ev.kind === 'boss') {
                spawnSparks(ev.x, ev.y, '#fb923c', 12, 34);
                spawnSparks(ev.x, ev.y, '#fde047', 6, 34);
                addPopup(ev.x, ev.y, `-${ev.dmg || BULLET_DMG} 🤖`, '#fb923c');
                safeSfx('bonk');
            } else if (ev.kind === 'boss_ko') {
                spawnSparks(ev.x, ev.y, '#ef4444', 28, 34);
                spawnSparks(ev.x, ev.y, '#fde047', 24, 40);
                spawnSparks(ev.x, ev.y, '#38bdf8', 18, 28);
                addPopup(ev.x, ev.y, '💥 BOSS DESTROYED!', '#4ade80');
                safeSfx('fanfare');
            } else if (ev.kind === 'pickup') {
                spawnSparks(ev.x, ev.y, '#fde047', 12, 16);
                addPopup(ev.x, ev.y, '+1 🔫', '#fde047');
                safeSfx('coin');
            } else if (ev.kind === 'boss_shield') {
                spawnSparks(ev.x, ev.y, '#a855f7', 8, 24);
                addPopup(ev.x, ev.y, '🛡️ KILL BOSS FIRST!', '#e879f9');
                safeSfx('tick');
            }
        }

        // ---------------------------------------------------------------------
        // Match Start, Phase Transitions, Packing & Multi-Slot Sync
        // ---------------------------------------------------------------------
        function resetMatchArena(activeRoster, matchId, modeOverride, playerCountOverride, wallLayoutOverride, wallSeedOverride) {
            if (modeOverride) gameMode = sanitizeGameMode(modeOverride);
            const rList = (Array.isArray(activeRoster) && activeRoster.length >= 2) ? activeRoster.slice(0, 4) : roster.slice(0, 4);
            const count = sanitizePlayerCount(playerCountOverride || rList.length || 2);
            targetPlayers = count;
            currentMatchId = matchId || ('m_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6));

            // Shift arena walls to a brand-new layout EVERY round (synced identically across Host & Guests)!
            if (typeof wallLayoutOverride === 'number' && !Number.isNaN(wallLayoutOverride)) {
                applyRoundWalls(wallLayoutOverride, wallSeedOverride || hashMatchSeed(currentMatchId));
            } else if (role === 'guest' && matchId) {
                const hSeed = hashMatchSeed(currentMatchId);
                applyRoundWalls(hSeed % WALL_LAYOUTS.length, hSeed);
            } else {
                const nextWalls = pickNextRoundWallLayout();
                applyRoundWalls(nextWalls.idx, nextWalls.seed);
            }

            phaseSeq = 1;
            lastSeenPhaseSeq = 1;
            pickupSeq = 0;
            scatterWave = 0;
            bossBulletSeq = 0;
            ammoDropTimer = 0;

            const spawns = getSpawnsForCount(count);
            players = [];
            for (let s = 0; s < count; s++) {
                const entry = rList.find(r => r.slot === s) || rList[s] || { slot: s, name: `Player ${s + 1}`, clientId: 'slot_' + s };
                const sp = spawns[s] || spawns[0];
                const safeSp = resolveWallCollision(sp.x, sp.y, PLAYER_RAD + 2);
                players.push(makeFighter(s, safeSp.x, safeSp.y, sp.ang, entry.name, entry.clientId));
            }
            boss = isInsaneMode() ? makeBoss(count) : null;
            if (boss) {
                const safeBoss = resolveWallCollision(boss.x, boss.y, BOSS_RAD + 2);
                boss.x = safeBoss.x; boss.y = safeBoss.y;
            }
            pickups = [];
            myBullets = [];
            remoteBulletsBySlot = [[], [], [], []];
            bossBullets = [];
            sparks = []; popups = []; wallHits = []; shells = [];
            matchWinner = ''; matchWinnerSlot = -1; matchWinnerRole = '';
            guestWantsRematchCount = 0;
            myWantRematchId = '';

            // Reset ALL sequence counters cleanly!
            myHitSeq = 0; myRecentHits = [];
            myPickupSeq = 0; myRecentPickups = [];
            myBossSelfHits = [];
            lastSeenHitSeqBySlot = [0, 0, 0, 0];
            lastSeenPickupSeqBySlot = [0, 0, 0, 0];
            seenBossHitBids.clear();
            for (const st of appliedBossBidsBySlot) st.clear();
            hostEventSeq = 0; lastSeenHostEventSeq = 0; hostRecentEvents = [];

            remoteTargets = players.map(pl => ({ x: pl.x, y: pl.y, vx: 0, vy: 0, ang: pl.ang, receivedAt: performance.now(), valid: false }));
            bossTarget = { x: boss ? boss.x : MID_X, y: boss ? boss.y : 169, ang: Math.PI * 0.5, receivedAt: performance.now(), valid: false };

            if (isAmmoLimitedMode() && role !== 'guest') {
                spawnScatteredBullets('');
            }

            if (gameMode === 'insane') {
                startBanner = { text: `💀 ${count}P INSANE • 🗺️ ${currentWallLayoutName} • KILL BOSS FIRST!`, life: 3.0 };
            } else if (gameMode === 'hard') {
                startBanner = { text: `🔥 ${count}P HARD • 🗺️ ${currentWallLayoutName} • 5 SHOTS + 5 BULLETS!`, life: 2.8 };
            } else {
                startBanner = { text: `⚔️ ${count}P BATTLE • 🗺️ ${currentWallLayoutName} • 7 SHOTS TO KO!`, life: 2.6 };
            }
        }

        function handleBossDefeatedAuthoritative() {
            if (!boss || !boss.alive) return;
            boss.alive = false;
            boss.hp = 0;
            bossBullets = [];
            phaseSeq++;
            lastSeenPhaseSeq = phaseSeq;
            recordHostEvent(boss.x, boss.y, 'boss_ko', 0, -1);
            resetAmmoForPhase();
            spawnScatteredBullets('💥 BOSS DESTROYED! NOW FIGHT EACH OTHER! • 5 SHOTS + 5 BULLETS!');
            setElText('battle-status', '💥 MEGA ROBOT BOSS DESTROYED! PvP UNLOCKED — last survivor wins +200 💰!');
            if (role === 'host') writeCloudField(roomCode, 'hostJson', packHostState());
        }

        function beginBattleArena(asRole, activeRoster, matchId, modeOverride, playerCountOverride, wallLayoutOverride, wallSeedOverride) {
            role = asRole;
            roster = (Array.isArray(activeRoster) && activeRoster.length >= 2) ? activeRoster.map(r => Object.assign({}, r)) : roster;
            if (asRole === 'host' || asRole === 'bot') {
                mySlot = 0;
            } else {
                const mine = roster.find(r => r.clientId === myClientId);
                if (mine) mySlot = mine.slot;
            }
            if (modeOverride) gameMode = sanitizeGameMode(modeOverride);
            uiView = 'playing';
            lastLobbyError = '';
            resetMatchArena(roster, matchId, gameMode, playerCountOverride || roster.length, wallLayoutOverride, wallSeedOverride);
            if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames('battle');
            if (Extra && typeof Extra.pauseAll === 'function') Extra.pauseAll('battle');
            active = true; paused = false;
            fireHeld = false;
            syncLobbyUI();
            const modeTag = (MODE_META[gameMode] || MODE_META.normal).badge;
            const namesLine = players.map(p => `${TEAM_META[p.slot].emoji} ${p.name}`).join(' vs ');
            setElText('battle-status', `${modeTag} (${players.length}P • 🗺️ ${currentWallLayoutName}) • ${namesLine} • 7 shots to KO • Win +${WIN_COINS} 💰!`);
            safeSfx('fanfare');
            if (role === 'host' || role === 'guest') startPolling(105);
            else stopPolling();
            if (role === 'guest') {
                const field = TEAM_META[mySlot] ? TEAM_META[mySlot].field : 'p2Json';
                writeCloudField(roomCode, field, packGuestState());
            }
            if (raf) cancelAnimationFrame(raf);
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function packHostWaitingState() {
            return {
                ts: Date.now(),
                status: 'waiting',
                code: roomCode,
                sessionId: roomSessionId,
                gameMode: selectedHostMode,
                targetPlayers: targetPlayers,
                matchId: '',
                hostId: myClientId,
                hostName: myName,
                roster: roster.map(r => ({ slot: r.slot, clientId: r.clientId, name: r.name, avatar: r.avatar || '' })),
                kickedIds: kickedIds.slice(-12)
            };
        }

        function packHostState() {
            return {
                ts: Date.now(),
                status: matchWinnerSlot >= 0 ? 'finished' : 'playing',
                code: roomCode,
                sessionId: roomSessionId,
                gameMode: gameMode,
                targetPlayers: players.length,
                matchId: currentMatchId,
                wallLayoutIdx: currentWallLayoutIdx,
                wallSeed: currentWallSeed,
                phaseSeq: phaseSeq,
                hostId: myClientId,
                hostName: myName,
                roster: players.map(pl => ({ slot: pl.slot, clientId: pl.clientId, name: pl.name, avatar: (roster.find(r => r.slot === pl.slot) || {}).avatar || '' })),
                kickedIds: kickedIds.slice(-12),
                winnerSlot: matchWinnerSlot,
                winnerRole: matchWinnerRole,
                winnerName: matchWinner,
                players: players.map(pl => ({
                    slot: pl.slot,
                    name: pl.name,
                    clientId: pl.clientId,
                    x: Math.round(pl.x), y: Math.round(pl.y),
                    vx: Math.round(pl.vx), vy: Math.round(pl.vy),
                    ang: Number(pl.ang.toFixed(2)),
                    hp: pl.hp,
                    ammo: isAmmoLimitedMode() ? pl.ammo : -1,
                    pickupsEarned: pl.pickupsEarned,
                    baseAmmo: pl.baseAmmo,
                    recoil: Number(pl.recoil.toFixed(2)),
                    muzzleT: Number(pl.muzzleT.toFixed(2)),
                    hitFlash: Number(pl.hitFlash.toFixed(2))
                })),
                p1Bullets: myBullets.slice(0, 14).map(b => ({
                    id: b.id, x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy)
                })),
                pickups: isAmmoLimitedMode() ? pickups.map(pk => ({
                    id: pk.id, x: pk.x, y: pk.y, active: pk.active ? 1 : 0
                })) : [],
                boss: boss ? {
                    x: Math.round(boss.x), y: Math.round(boss.y),
                    ang: Number(boss.ang.toFixed(2)),
                    hp: boss.hp, maxHp: boss.maxHp,
                    alive: boss.alive ? 1 : 0,
                    recoil: Number(boss.recoil.toFixed(2)),
                    muzzleT: Number(boss.muzzleT.toFixed(2)),
                    hitFlash: Number(boss.hitFlash.toFixed(2))
                } : null,
                bossBullets: isBossAlive() ? bossBullets.slice(0, 18).map(b => ({
                    bid: b.bid, x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy)
                })) : [],
                events: hostRecentEvents.slice(-10)
            };
        }

        function packGuestState() {
            const me = getMe();
            return {
                ts: Date.now(),
                clientId: myClientId,
                slot: mySlot,
                name: myName,
                matchId: currentMatchId,
                phaseSeq: lastSeenPhaseSeq,
                x: Math.round(me.x),
                y: Math.round(me.y),
                vx: Math.round(me.vx),
                vy: Math.round(me.vy),
                ang: Number(me.ang.toFixed(2)),
                shotsFired: me.shotsFired,
                recoil: Number(me.recoil.toFixed(2)),
                muzzleT: Number(me.muzzleT.toFixed(2)),
                bullets: myBullets.slice(0, 14).map(b => ({
                    id: b.id, x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy)
                })),
                hitClaims: myRecentHits.slice(-10),
                pickupClaims: myRecentPickups.slice(-8),
                bossSelfHits: myBossSelfHits.slice(-8),
                wantRematchId: myWantRematchId
            };
        }

        function hostRebuildRosterFromRoom(room) {
            const next = [{ slot: 0, clientId: myClientId, name: myName, avatar: getMyAvatarEmoji() }];
            const seenIds = new Set([myClientId]);
            const now = Date.now();
            for (let s = 1; s < targetPlayers; s++) {
                const g = room[TEAM_META[s].field];
                if (!g || !g.clientId || g.left) continue;
                if (kickedIds.includes(g.clientId)) continue;
                if (seenIds.has(g.clientId)) continue;
                // Ignore stale slots from old sessions; never reject a valid join due to cross-device clock skew!
                if (g.sessionId && roomSessionId && g.sessionId !== roomSessionId) continue;
                seenIds.add(g.clientId);
                next.push({ slot: s, clientId: g.clientId, name: cleanPlayerName(g.name) || `Player ${s + 1}`, avatar: String(g.avatar || '').slice(0, 8) });
            }
            return next;
        }

        function applyIncomingRoom(room) {
            if (!room) return;
            const h = room.hostJson;

            // 1) Host Waiting Room -> Show live Joined Players List & AUTO-START when full!
            if (role === 'host' && uiView === 'host_waiting') {
                const prevSig = roster.map(r => `${r.slot}:${r.clientId}:${r.name}`).join('|');
                roster = hostRebuildRosterFromRoom(room);
                const nextSig = roster.map(r => `${r.slot}:${r.clientId}:${r.name}`).join('|');

                if (nextSig !== prevSig) {
                    safeSfx('upgrade');
                    const newest = roster[roster.length - 1];
                    if (newest && newest.slot > 0 && typeof global.showToast === 'function') {
                        try { global.showToast(`${newest.name} joined Battle... (${roster.length}/${targetPlayers})!`, '👥'); } catch (_) {}
                    }
                    syncLobbyUI();
                }
                if (roster.length >= targetPlayers) {
                    // AUTO-START as soon as all set players have joined!
                    beginBattleArena('host', roster, '', selectedHostMode, targetPlayers);
                    writeCloudField(roomCode, 'hostJson', packHostState());
                    return;
                }
                if (nextSig !== prevSig) {
                    writeCloudField(roomCode, 'hostJson', packHostWaitingState());
                }
                return;
            }

            // 2) Guest Waiting Room -> Show live Joined Players List & AUTO-START when Host starts!
            if (role === 'guest' && uiView === 'join_waiting') {
                if (!h) return;
                if (h.status === 'closed') {
                    lastLobbyError = '❌ Host closed this room.';
                    safeSfx('bonk');
                    stopPolling();
                    role = 'none';
                    roomCode = '';
                    uiView = 'join_setup';
                    syncLobbyUI();
                    return;
                }
                if (Array.isArray(h.kickedIds) && h.kickedIds.includes(myClientId)) {
                    lastLobbyError = '❌ You were removed from this room by the Host.';
                    safeSfx('bonk');
                    stopPolling();
                    syncLobbyUI();
                    return;
                }
                if (h.gameMode) gameMode = sanitizeGameMode(h.gameMode);
                if (h.targetPlayers) targetPlayers = sanitizePlayerCount(h.targetPlayers);
                if (Array.isArray(h.roster)) {
                    roster = h.roster.slice();
                    // Resolve rare simultaneous slot collision: if Host gave our slot to someone else, claim next open slot!
                    const myEntry = roster.find(r => r.clientId === myClientId);
                    if (myEntry) {
                        mySlot = myEntry.slot;
                    } else if (h.status === 'waiting') {
                        const takenSlots = new Set(roster.map(r => r.slot));
                        let freeSlot = -1;
                        for (let s = 1; s < targetPlayers; s++) {
                            if (!takenSlots.has(s)) { freeSlot = s; break; }
                        }
                        if (freeSlot > 0 && freeSlot !== mySlot) {
                            mySlot = freeSlot;
                            writeCloudField(roomCode, TEAM_META[mySlot].field, {
                                ts: Date.now(), sessionId: roomSessionId, clientId: myClientId, slot: mySlot, name: myName, avatar: getMyAvatarEmoji(),
                                matchId: '', bullets: [], hitClaims: [], pickupClaims: [], bossSelfHits: []
                            });
                        }
                    }
                }
                // Heartbeat: refresh our slot every 2s while waiting so the Host always sees us quickly.
                const hbNow = Date.now();
                if (mySlot > 0 && TEAM_META[mySlot] && (hbNow - lastJoinHeartbeatTs) >= 2000) {
                    lastJoinHeartbeatTs = hbNow;
                    writeCloudField(roomCode, TEAM_META[mySlot].field, {
                        ts: hbNow, sessionId: roomSessionId, clientId: myClientId, slot: mySlot, name: myName, avatar: getMyAvatarEmoji(),
                        matchId: '', bullets: [], hitClaims: [], pickupClaims: [], bossSelfHits: []
                    });
                }
                if (h.status === 'playing' || h.status === 'finished') {
                    const myEntry = Array.isArray(h.roster)
                        ? (h.roster.find(r => r.clientId === myClientId) || h.roster.find(r => r.slot === mySlot))
                        : null;
                    if (myEntry) {
                        mySlot = myEntry.slot;
                        beginBattleArena('guest', h.roster, h.matchId, h.gameMode || gameMode, h.targetPlayers || h.roster.length, h.wallLayoutIdx, h.wallSeed);
                        applyIncomingRoom(room);
                        return;
                    }
                }
                syncLobbyUI();
                return;
            }

            // 3) Live Match & Rematch Sync across ALL 2 / 3 / 4 Players!
            if (uiView === 'playing') {
                if (role === 'host') {
                    let rematchVotes = 0;
                    for (let s = 1; s < players.length; s++) {
                        const g = room[TEAM_META[s].field];
                        const pl = players[s];
                        if (!g || !pl) continue;
                        if (g.wantRematchId && g.wantRematchId === currentMatchId && matchWinnerSlot >= 0) rematchVotes++;
                        if (matchWinnerSlot >= 0) continue;
                        if (g.matchId && g.matchId !== currentMatchId) continue;

                        if (typeof g.x === 'number' && typeof g.y === 'number') {
                            const safePos = resolveWallCollision(g.x, g.y, PLAYER_RAD);
                            remoteTargets[s] = {
                                x: safePos.x, y: safePos.y,
                                vx: Number(g.vx) || 0, vy: Number(g.vy) || 0,
                                ang: typeof g.ang === 'number' ? g.ang : pl.ang,
                                receivedAt: performance.now(), valid: true
                            };
                        }
                        if (typeof g.recoil === 'number') pl.recoil = Math.max(pl.recoil, g.recoil);
                        if (typeof g.muzzleT === 'number') pl.muzzleT = Math.max(pl.muzzleT, g.muzzleT);

                        if (typeof g.shotsFired === 'number' && (!g.phaseSeq || g.phaseSeq === phaseSeq)) {
                            pl.shotsFired = Math.max(pl.shotsFired, Math.floor(g.shotsFired));
                            recomputeFighterAmmo(pl);
                        }

                        if (Array.isArray(g.bullets)) {
                            remoteBulletsBySlot[s] = g.bullets.map(b => ({
                                id: b.id, x: b.x, y: b.y, vx: b.vx, vy: b.vy, ownerSlot: s, life: 1.0
                            }));
                        }

                        if (Array.isArray(g.pickupClaims) && isAmmoLimitedMode() && pl.hp > 0) {
                            for (const pc of g.pickupClaims) {
                                if (pc && pc.seq && pc.seq > lastSeenPickupSeqBySlot[s]) {
                                    lastSeenPickupSeqBySlot[s] = pc.seq;
                                    const pk = pickups.find(item => item.id === pc.pickupId && item.active);
                                    if (pk) {
                                        pk.active = false;
                                        pl.pickupsEarned++;
                                        recomputeFighterAmmo(pl);
                                        recordHostEvent(pk.x, pk.y, 'pickup', 1, s);
                                    }
                                }
                            }
                        }

                        if (Array.isArray(g.hitClaims)) {
                            for (const hc of g.hitClaims) {
                                if (!hc || !hc.id || hc.id <= lastSeenHitSeqBySlot[s]) continue;
                                lastSeenHitSeqBySlot[s] = hc.id;
                                if (hc.targetSlot === -1 && isBossAlive()) {
                                    boss.hp = Math.max(0, boss.hp - BULLET_DMG);
                                    boss.hitFlash = 0.18;
                                    recordHostEvent(boss.x, boss.y, 'boss', BULLET_DMG, -1);
                                    if (boss.hp <= 0) handleBossDefeatedAuthoritative();
                                } else if (typeof hc.targetSlot === 'number' && hc.targetSlot >= 0 && hc.targetSlot < players.length && hc.targetSlot !== s) {
                                    const victim = players[hc.targetSlot];
                                    if (!victim) continue;
                                    if (isBossAlive()) {
                                        recordHostEvent(victim.x, victim.y, 'boss_shield', 0, victim.slot);
                                    } else if (victim.hp > 0) {
                                        victim.hp = Math.max(0, victim.hp - BULLET_DMG);
                                        victim.hitFlash = 0.18;
                                        if (victim.hp <= 0) victim.eliminatedAt = hc.ts || Date.now();
                                        recordHostEvent(victim.x, victim.y, 'hit', BULLET_DMG, victim.slot);
                                    }
                                }
                            }
                        }

                        if (Array.isArray(g.bossSelfHits) && isBossAlive()) {
                            for (const bh of g.bossSelfHits) {
                                if (!bh || !bh.bid || appliedBossBidsBySlot[s].has(bh.bid)) continue;
                                appliedBossBidsBySlot[s].add(bh.bid);
                                if (pl.hp > 0) {
                                    pl.hp = Math.max(0, pl.hp - BULLET_DMG);
                                    pl.hitFlash = 0.18;
                                    if (pl.hp <= 0) pl.eliminatedAt = bh.ts || Date.now();
                                    recordHostEvent(pl.x, pl.y, 'hit', BULLET_DMG, s);
                                }
                            }
                        }
                    }
                    guestWantsRematchCount = rematchVotes;
                    if (matchWinnerSlot >= 0) {
                        if (rematchVotes > 0) draw();
                    } else {
                        checkMatchElimination();
                    }
                } else if (role === 'guest' && h) {
                    if (h.matchId && h.matchId !== currentMatchId && h.status === 'playing' && h.winnerSlot < 0) {
                        beginBattleArena('guest', h.roster || roster, h.matchId, h.gameMode || gameMode, h.targetPlayers || players.length, h.wallLayoutIdx, h.wallSeed);
                        return;
                    }
                    if (typeof h.wallLayoutIdx === 'number' && (h.wallLayoutIdx !== currentWallLayoutIdx || (typeof h.wallSeed === 'number' && h.wallSeed !== currentWallSeed))) {
                        applyRoundWalls(h.wallLayoutIdx, h.wallSeed || hashMatchSeed(currentMatchId));
                    }
                    if (h.gameMode) gameMode = sanitizeGameMode(h.gameMode);

                    if (typeof h.phaseSeq === 'number' && h.phaseSeq > lastSeenPhaseSeq) {
                        lastSeenPhaseSeq = h.phaseSeq;
                        phaseSeq = h.phaseSeq;
                        const me = getMe();
                        me.baseAmmo = HARD_START_AMMO;
                        me.shotsFired = 0;
                        me.pickupsEarned = 0;
                        recomputeFighterAmmo(me);
                        bossBullets = [];
                        startBanner = { text: '💥 BOSS DESTROYED! NOW FIGHT EACH OTHER! • 5 SHOTS + 5 BULLETS!', life: 3.0 };
                        setElText('battle-status', '💥 MEGA ROBOT BOSS DESTROYED! PvP UNLOCKED — last survivor wins +200 💰!');
                    }

                    if (Array.isArray(h.players)) {
                        for (const sp of h.players) {
                            const pl = players[sp.slot];
                            if (!pl) continue;
                            pl.hp = sp.hp;
                            if (typeof sp.hitFlash === 'number') pl.hitFlash = Math.max(pl.hitFlash, sp.hitFlash);
                            if (sp.slot === mySlot) {
                                if (isAmmoLimitedMode() && h.phaseSeq === lastSeenPhaseSeq) {
                                    pl.baseAmmo = typeof sp.baseAmmo === 'number' ? sp.baseAmmo : HARD_START_AMMO;
                                    pl.pickupsEarned = Math.max(pl.pickupsEarned, Number(sp.pickupsEarned) || 0);
                                    recomputeFighterAmmo(pl);
                                }
                            } else {
                                remoteTargets[sp.slot] = {
                                    x: sp.x, y: sp.y,
                                    vx: Number(sp.vx) || 0, vy: Number(sp.vy) || 0,
                                    ang: sp.ang, receivedAt: performance.now(), valid: true
                                };
                                if (isAmmoLimitedMode() && typeof sp.ammo === 'number' && sp.ammo >= 0) pl.ammo = sp.ammo;
                                if (typeof sp.recoil === 'number') pl.recoil = Math.max(pl.recoil, sp.recoil);
                                if (typeof sp.muzzleT === 'number') pl.muzzleT = Math.max(pl.muzzleT, sp.muzzleT);
                            }
                        }
                    }

                    // Sync all OTHER players' visual bullets (never overwrites myBullets!)
                    if (Array.isArray(h.p1Bullets)) {
                        remoteBulletsBySlot[0] = h.p1Bullets.map(b => ({ id: b.id, x: b.x, y: b.y, vx: b.vx, vy: b.vy, ownerSlot: 0, life: 1.0 }));
                    }
                    for (let s = 1; s < players.length; s++) {
                        if (s === mySlot) continue;
                        const peerG = room[TEAM_META[s].field];
                        if (peerG && Array.isArray(peerG.bullets)) {
                            remoteBulletsBySlot[s] = peerG.bullets.map(b => ({ id: b.id, x: b.x, y: b.y, vx: b.vx, vy: b.vy, ownerSlot: s, life: 1.0 }));
                        }
                    }

                    if (Array.isArray(h.pickups) && isAmmoLimitedMode()) {
                        const prevMap = new Map(pickups.map(pk => [pk.id, pk]));
                        pickups = h.pickups.map(pk => {
                            const prev = prevMap.get(pk.id);
                            return {
                                id: pk.id, x: pk.x, y: pk.y,
                                active: Boolean(pk.active) && !(prev && prev.claiming),
                                claiming: prev ? prev.claiming : false,
                                pulse: prev ? prev.pulse : (pk.id * 1.1)
                            };
                        });
                    }

                    if (h.boss) {
                        if (!boss) boss = makeBoss(players.length);
                        bossTarget = { x: h.boss.x, y: h.boss.y, ang: h.boss.ang, receivedAt: performance.now(), valid: true };
                        boss.hp = h.boss.hp;
                        boss.maxHp = h.boss.maxHp || boss.maxHp;
                        boss.alive = Boolean(h.boss.alive);
                        if (typeof h.boss.recoil === 'number') boss.recoil = Math.max(boss.recoil, h.boss.recoil);
                        if (typeof h.boss.muzzleT === 'number') boss.muzzleT = Math.max(boss.muzzleT, h.boss.muzzleT);
                        if (typeof h.boss.hitFlash === 'number') boss.hitFlash = Math.max(boss.hitFlash, h.boss.hitFlash);
                    }
                    if (Array.isArray(h.bossBullets)) {
                        bossBullets = h.bossBullets
                            .filter(b => !seenBossHitBids.has(b.bid))
                            .map(b => ({ bid: b.bid, x: b.x, y: b.y, vx: b.vx, vy: b.vy, ownerSlot: -1, life: 1.4 }));
                    }

                    if (Array.isArray(h.events)) {
                        for (const ev of h.events) {
                            if (ev && ev.id && ev.id > lastSeenHostEventSeq) {
                                lastSeenHostEventSeq = ev.id;
                                playHitVisual(ev);
                            }
                        }
                    }

                    if (typeof h.winnerSlot === 'number' && h.winnerSlot >= 0 && matchWinnerSlot < 0) {
                        finishMatch(h.winnerSlot, h.winnerName || (players[h.winnerSlot] ? players[h.winnerSlot].name : 'Winner'));
                    }
                    updateHud();
                }
            }
        }

        async function pollRoomTick() {
            if (!roomCode) return;
            const room = await readRoom(roomCode);
            applyIncomingRoom(room);
        }

        if (bc) {
            bc.onmessage = (ev) => {
                const msg = ev.data;
                if (!msg || msg.from === myClientId || msg.code !== roomCode) return;
                const local = readLocalRoom(roomCode) || {};
                local[msg.fieldName] = msg.objVal;
                try { localStorage.setItem(LOCAL_PREFIX + roomCode, JSON.stringify(local)); } catch (_) {}
                applyIncomingRoom(local);
            };
        }

        // ---------------------------------------------------------------------
        // Public Lobby Actions (exposed on window.BattleActions)
        // ---------------------------------------------------------------------
        const BattleActions = {
            openHome() {
                const prevRole = role, prevCode = roomCode, prevSlot = mySlot, prevView = uiView;
                active = false; paused = false; fireHeld = false;
                if (raf) cancelAnimationFrame(raf);
                stopPolling();
                if (prevRole === 'host' && prevCode && (prevView === 'host_waiting' || prevView === 'playing')) {
                    writeCloudField(prevCode, 'hostJson', { status: 'closed', code: prevCode, ts: Date.now() });
                } else if (prevRole === 'guest' && prevCode && prevSlot > 0 && TEAM_META[prevSlot]) {
                    writeCloudField(prevCode, TEAM_META[prevSlot].field, { left: true, clientId: myClientId, ts: Date.now() });
                }
                role = 'none'; mySlot = 0; roomCode = ''; roster = []; kickedIds = []; lastLobbyError = '';
                matchWinner = ''; matchWinnerSlot = -1; matchWinnerRole = '';
                boss = null; pickups = []; myBullets = []; remoteBulletsBySlot = [[], [], [], []]; bossBullets = [];
                uiView = 'home';
                syncNameInputsFromAccount(false);
                setElText('battle-status', '⚔️ Battle... 3D! 2P / 3P / 4P Auto-Start Rooms • 7 shots to KO • Normal, Hard & Insane Boss Mode!');
                syncLobbyUI();
                draw();
            },
            selectPlayerCount(n) {
                selectedPlayerCount = sanitizePlayerCount(n);
                targetPlayers = selectedPlayerCount;
                safeSfx('tick');
                updateHostSetupButtonsUI();
            },
            selectHostMode(mode) {
                selectedHostMode = sanitizeGameMode(mode);
                gameMode = selectedHostMode;
                safeSfx('tick');
                updateHostSetupButtonsUI();
            },
            openHostSetup() {
                safeAudio();
                syncNameInputsFromAccount(false);
                const nameInp = document.getElementById('battle-name-input');
                myName = resolvePlayerName(nameInp, 'Host');
                if (!isGenericPlayerName(myName)) saveCustomNameIfGuest(myName);
                role = 'host'; mySlot = 0; lastLobbyError = ''; roster = []; kickedIds = [];
                gameMode = selectedHostMode;
                targetPlayers = selectedPlayerCount;
                uiView = 'host_setup';
                syncLobbyUI();
                const codeInp = document.getElementById('battle-host-code-input');
                if (codeInp) codeInp.focus();
            },
            randomHostCode() {
                const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
                let c = '';
                for (let i = 0; i < 5; i++) c += chars[Math.floor(Math.random() * chars.length)];
                const codeInp = document.getElementById('battle-host-code-input');
                if (codeInp) codeInp.value = c;
            },
            async setHostCode() {
                safeAudio();
                const nameInp = document.getElementById('battle-name-input');
                myName = resolvePlayerName(nameInp, 'Host');
                if (!isGenericPlayerName(myName)) saveCustomNameIfGuest(myName);
                const codeInp = document.getElementById('battle-host-code-input');
                const clean = sanitizeCode(codeInp ? codeInp.value : '');
                if (clean.length < 2) {
                    lastLobbyError = '⚠️ Please type a code with at least 2 letters or numbers!';
                    syncLobbyUI();
                    return;
                }
                roomCode = clean;
                roomSessionId = 'bs_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
                role = 'host';
                mySlot = 0;
                gameMode = selectedHostMode;
                targetPlayers = selectedPlayerCount;
                lastLobbyError = '';
                kickedIds = [];
                roster = [{ slot: 0, clientId: myClientId, name: myName, avatar: getMyAvatarEmoji() }];
                try { localStorage.removeItem(LOCAL_PREFIX + roomCode); } catch (_) {}
                // Save hostJson FIRST and prove it landed in the cloud before
                // ever claiming LIVE. Previously the guest fields were cleared
                // first and hostJson last with every failure swallowed, so a
                // 429/network blip left a phantom "live" room on the Host
                // screen that every other device reported as not found.
                lastLobbyError = '☁️ Saving room to the cloud…';
                syncLobbyUI();
                const hostSaved = await writeCloudField(roomCode, 'hostJson', packHostWaitingState());
                const confirmed = hostSaved ? await confirmHostRoomInCloud(roomCode, roomSessionId) : false;
                if (!confirmed) {
                    uiView = 'host_setup';
                    lastLobbyError = '⚠️ Could not save this room to the cloud — check your internet (Firestore may be busy or out of quota, wait a few seconds), then press "Set Code" again. Do NOT share the code yet: players can only find a room that is really saved!';
                    safeSfx('bonk');
                    syncLobbyUI();
                    return false;
                }
                for (const fn of GUEST_FIELDS) {
                    await writeCloudField(roomCode, fn, { clientId: '', sessionId: roomSessionId, ts: Date.now() });
                }
                uiView = 'host_waiting';
                lastLobbyError = '';
                safeSfx('score');
                const m = MODE_META[selectedHostMode] || MODE_META.normal;
                setElText('battle-status', `📡 Room "${roomCode}" (${targetPlayers}P • ${m.badge}) is LIVE! Auto-starts as soon as ${targetPlayers} players join!`);
                syncLobbyUI();
                startPolling(300);
                return true;
            },
            async kickSlot(slotIdx) {
                if (role !== 'host' || uiView !== 'host_waiting' || slotIdx <= 0) return;
                const target = roster.find(r => r.slot === slotIdx);
                if (!target) return;
                kickedIds.push(target.clientId);
                roster = roster.filter(r => r.slot !== slotIdx);
                await writeCloudField(roomCode, TEAM_META[slotIdx].field, { clientId: '', ts: Date.now() });
                await writeCloudField(roomCode, 'hostJson', packHostWaitingState());
                safeSfx('bonk');
                syncLobbyUI();
            },
            async forceStartNow() {
                if (role !== 'host' || uiView !== 'host_waiting' || roster.length < 2) return;
                targetPlayers = roster.length;
                beginBattleArena('host', roster, '', selectedHostMode, roster.length);
                await writeCloudField(roomCode, 'hostJson', packHostState());
            },
            openJoinSetup() {
                safeAudio();
                syncNameInputsFromAccount(false);
                const homeNameInp = document.getElementById('battle-name-input');
                const joinNameInp = document.getElementById('battle-join-name-input');
                const resolved = resolvePlayerName(homeNameInp, '');
                if (joinNameInp) joinNameInp.value = resolved;
                myName = resolved || 'Player 2';
                role = 'guest'; lastLobbyError = ''; roster = [];
                uiView = 'join_setup';
                syncLobbyUI();
                const codeInp = document.getElementById('battle-join-code-input');
                if (!resolved && joinNameInp) joinNameInp.focus();
                else if (codeInp) codeInp.focus();
            },
            async sendJoinRequest() {
                safeAudio();
                const joinNameInp = document.getElementById('battle-join-name-input');
                const resolvedName = resolvePlayerName(joinNameInp, '');
                if (!resolvedName) {
                    lastLobbyError = '⚠️ Please type your player name first!';
                    syncLobbyUI();
                    if (joinNameInp) joinNameInp.focus();
                    return;
                }
                myName = resolvedName;
                syncBothNameInputs(myName, null);
                saveCustomNameIfGuest(myName);

                const codeInp = document.getElementById('battle-join-code-input');
                const clean = sanitizeCode(codeInp ? codeInp.value : '');
                if (clean.length < 2) {
                    lastLobbyError = '⚠️ Please type the Host\'s room code first!';
                    syncLobbyUI();
                    if (codeInp) codeInp.focus();
                    return;
                }
                roomCode = clean;
                role = 'guest';
                lastLobbyError = '';
                // Look the room up patiently: the Host may still be saving it
                // right now, and a 429/network blip must not be misreported
                // as "no such code" when the Host did everything right.
                let existing = null;
                let cloudStatus = 'offline';
                const joinRetryDelays = [0, 700, 1400, 2400];
                for (let attempt = 0; attempt < joinRetryDelays.length; attempt++) {
                    if (attempt > 0) {
                        if (roomCode !== clean || role !== 'guest') return;
                        lastLobbyError = `🔎 Looking for room "${clean}"… make sure the Host pressed "Set Code" first!`;
                        syncLobbyUI();
                        await new Promise(r => setTimeout(r, joinRetryDelays[attempt]));
                        if (roomCode !== clean || role !== 'guest') return;
                    }
                    const res = await readRoomWithStatus(roomCode);
                    existing = res.room;
                    cloudStatus = res.cloudStatus;
                    if (existing && existing.hostJson && existing.hostJson.code === clean) break;
                }
                if (!existing || !existing.hostJson || existing.hostJson.code !== roomCode) {
                    lastLobbyError = cloudStatus === 'transient'
                        ? '❌ Could not reach the room server — Firestore may be busy right now. Check your internet, keep the Host\'s room open, wait a few seconds, then tap Join again!'
                        : `❌ Room "${roomCode}" not found! Ask the Host to press "Set Code" first.`;
                    safeSfx('bonk');
                    syncLobbyUI();
                    return;
                }
                const h = existing.hostJson;
                if (h.status === 'closed') {
                    lastLobbyError = `❌ Room "${roomCode}" was closed by the Host!`;
                    safeSfx('bonk');
                    syncLobbyUI();
                    return;
                }
                if (h.status === 'playing' || h.status === 'finished') {
                    lastLobbyError = `❌ Room "${roomCode}" already started! Ask Host for a new room.`;
                    safeSfx('bonk');
                    syncLobbyUI();
                    return;
                }
                gameMode = sanitizeGameMode(h.gameMode);
                targetPlayers = sanitizePlayerCount(h.targetPlayers || 2);
                roomSessionId = h.sessionId || '';
                const now = Date.now();
                const existingRoster = Array.isArray(h.roster) ? h.roster : [{ slot: 0, clientId: h.hostId, name: h.hostName || 'Host' }];

                // Pick the first open slot (1 .. targetPlayers - 1)
                let chosenSlot = -1;
                for (let s = 1; s < targetPlayers; s++) {
                    const slotObj = existing[TEAM_META[s].field];
                    const inHostRoster = existingRoster.find(r => r.slot === s);
                    if (inHostRoster && inHostRoster.clientId === myClientId) { chosenSlot = s; break; }
                    if (slotObj && slotObj.clientId === myClientId && !slotObj.left && (!roomSessionId || !slotObj.sessionId || slotObj.sessionId === roomSessionId)) { chosenSlot = s; break; }
                    const slotSameSession = !roomSessionId || !slotObj || !slotObj.sessionId || slotObj.sessionId === roomSessionId;
                    const occupiedByOther = (inHostRoster && inHostRoster.clientId !== myClientId) ||
                        (slotSameSession && slotObj && slotObj.clientId && !slotObj.left && Math.abs(now - (slotObj.ts || 0)) < 60000);
                    if (!occupiedByOther) { chosenSlot = s; break; }
                }
                if (chosenSlot < 0) {
                    lastLobbyError = `❌ Room "${roomCode}" is already full (${targetPlayers}/${targetPlayers} players)!`;
                    safeSfx('bonk');
                    syncLobbyUI();
                    return;
                }

                mySlot = chosenSlot;
                roster = existingRoster.filter(r => r.slot !== chosenSlot).concat([{ slot: chosenSlot, clientId: myClientId, name: myName, avatar: getMyAvatarEmoji() }]).sort((a, b) => a.slot - b.slot);
                uiView = 'join_waiting';
                syncLobbyUI();

                await writeCloudField(roomCode, TEAM_META[chosenSlot].field, {
                    ts: Date.now(),
                    sessionId: roomSessionId,
                    clientId: myClientId,
                    slot: chosenSlot,
                    name: myName,
                    avatar: getMyAvatarEmoji(),
                    matchId: '',
                    bullets: [], hitClaims: [], pickupClaims: [], bossSelfHits: []
                });
                lastJoinHeartbeatTs = Date.now();
                // Confirm the join actually landed in the cloud before saying
                // "joined" — otherwise a failed PATCH looks joined here while
                // the Host waits forever for a request that never arrived.
                if (typeof fetch === 'function') {
                    let confirmed = false;
                    for (let attempt = 0; attempt < 2 && !confirmed; attempt++) {
                        try {
                            const res = await fetch(roomDocUrl(roomCode), { method: 'GET', cache: 'no-store' });
                            if (res && res.ok) {
                                const doc = await res.json();
                                const f = (doc && doc.fields) || {};
                                const raw = f[TEAM_META[chosenSlot].field];
                                if (raw && raw.stringValue) {
                                    const cloudSlot = JSON.parse(raw.stringValue);
                                    confirmed = !!(cloudSlot && cloudSlot.clientId === myClientId);
                                }
                            }
                        } catch (_) {}
                        if (!confirmed && attempt === 0) {
                            await writeCloudField(roomCode, TEAM_META[chosenSlot].field, {
                                ts: Date.now(), sessionId: roomSessionId, clientId: myClientId, slot: chosenSlot, name: myName, avatar: getMyAvatarEmoji(),
                                matchId: '', bullets: [], hitClaims: [], pickupClaims: [], bossSelfHits: []
                            });
                        }
                    }
                    if (!confirmed) {
                        lastLobbyError = '❌ Could not reach the room server — check your connection and the Host is online, then tap Join again!';
                        safeSfx('bonk');
                        uiView = 'join_setup';
                        syncLobbyUI();
                        return;
                    }
                }
                safeSfx('score');
                const m = MODE_META[gameMode] || MODE_META.normal;
                setElText('battle-status', `✅ "${myName}" joined Room "${roomCode}" (${roster.length}/${targetPlayers} • ${m.badge})! Auto-starts when full!`);
                startPolling(280);
            },
            startSoloBot(difficulty) {
                safeAudio();
                const diff = (difficulty === 'medium' || difficulty === 'hard' || difficulty === 'insane') ? difficulty : 'easy';
                botDiff = diff;
                const mode = diff === 'hard' ? 'hard' : (diff === 'insane' ? 'insane' : 'normal');
                const botNames = { easy: 'EasyBot', medium: 'MediumBot', hard: 'HardBot', insane: 'InsaneBot' };
                syncNameInputsFromAccount(false);
                const nameInp = document.getElementById('battle-name-input');
                myName = resolvePlayerName(nameInp, 'Player');
                if (!isGenericPlayerName(myName)) saveCustomNameIfGuest(myName);
                roomCode = 'BOT';
                targetPlayers = 2;
                const botRoster = [
                    { slot: 0, clientId: myClientId, name: myName },
                    { slot: 1, clientId: 'bot_1', name: botNames[diff] }
                ];
                beginBattleArena('bot', botRoster, '', mode, 2);
            },
            rematch() {
                if (role === 'bot') {
                    BattleActions.startSoloBot(botDiff);
                } else if (role === 'host') {
                    beginBattleArena('host', roster, '', gameMode, players.length);
                    writeCloudField(roomCode, 'hostJson', packHostState());
                } else if (role === 'guest') {
                    myWantRematchId = currentMatchId;
                    writeCloudField(roomCode, TEAM_META[mySlot].field, packGuestState());
                    setElText('battle-status', '🔔 Rematch requested! Waiting for Host to press Rematch...');
                    draw();
                } else {
                    BattleActions.openHome();
                }
            }
        };

        // ---------------------------------------------------------------------
        // Shooting, Wall Blocking & Fair Knockout Victory (+200 Coins!)
        // ---------------------------------------------------------------------
        function spawnLocalBullet(shooter, ownerSlot, ang, targetArr) {
            const prevAng = shooter.ang;
            shooter.ang = ang;
            const muz = getGunMuzzle(shooter);
            shooter.ang = prevAng;
            const muzzleWall = raySegmentWallHit(shooter.x, shooter.y, muz.x, muz.y, 2);
            if (muzzleWall) {
                if (role === 'host' || role === 'bot') recordHostEvent(muzzleWall.x, muzzleWall.y, 'wall', 0, -1);
                else playHitVisual({ x: muzzleWall.x, y: muzzleWall.y, kind: 'wall' });
                return false;
            }
            targetArr.push({
                id: ++myBulletIdSeq,
                x: muz.x, y: muz.y,
                vx: Math.cos(ang) * BULLET_SPD,
                vy: Math.sin(ang) * BULLET_SPD,
                ownerSlot,
                life: 1.8
            });
            safeSfx('laser');
            return true;
        }

        function fireMine(forcedAng) {
            if (!active || paused || matchWinnerSlot >= 0) return;
            const me = getMe();
            if (!me || me.hp <= 0 || me.fireCd > 0) return;

            if (isAmmoLimitedMode()) {
                recomputeFighterAmmo(me);
                if (me.ammo <= 0) {
                    me.fireCd = 0.28;
                    me.emptyFlash = 0.45;
                    addPopup(me.x, me.y, 'NO AMMO! GET BULLETS!', '#fb923c');
                    safeSfx('tick');
                    return;
                }
            }

            me.fireCd = FIRE_COOLDOWN;

            let ang;
            if (typeof forcedAng === 'number') {
                ang = forcedAng;
            } else if (mouseWorld.active) {
                ang = Math.atan2(mouseWorld.y - me.y, mouseWorld.x - me.x);
            } else if (isBossAlive()) {
                ang = Math.atan2(boss.y - me.y, boss.x - me.x);
            } else {
                const foe = getNearestAliveEnemy(mySlot);
                ang = foe ? Math.atan2(foe.y - me.y, foe.x - me.x) : me.ang;
            }
            me.ang = ang;
            me.recoil = 1.0;
            me.muzzleT = 0.085;
            spawnShell(me);

            if (isAmmoLimitedMode()) {
                me.shotsFired++;
                recomputeFighterAmmo(me);
            }

            spawnLocalBullet(me, mySlot, ang, myBullets);

            if (role === 'guest') {
                writeCloudField(roomCode, TEAM_META[mySlot].field, packGuestState());
            } else if (role === 'host') {
                writeCloudField(roomCode, 'hostJson', packHostState());
            }
            updateHud();
        }

        function checkMatchElimination() {
            if (matchWinnerSlot >= 0) return false;
            const alive = players.filter(pl => pl.hp > 0);
            if (alive.length > 1) return false;
            let winner = alive[0];
            if (!winner) {
                // Rare simultaneous KO: last player eliminated wins fairly
                winner = players.slice().sort((a, b) => (b.eliminatedAt || 0) - (a.eliminatedAt || 0))[0] || players[0];
            }
            const wSlot = winner.slot;
            const wRole = wSlot === 0 ? 'host' : (role === 'bot' ? 'bot' : 'guest');
            matchWinnerSlot = wSlot;
            matchWinnerRole = wRole;
            matchWinner = winner.name;
            if (role === 'host') writeCloudField(roomCode, 'hostJson', packHostState());
            finishMatch(wSlot, winner.name);
            return true;
        }

        function finishMatch(winnerSlot, winnerName) {
            matchWinnerSlot = winnerSlot;
            matchWinnerRole = winnerSlot === 0 ? 'host' : (role === 'bot' ? 'bot' : 'guest');
            matchWinner = winnerName;
            active = false;
            fireHeld = false;
            if (raf) cancelAnimationFrame(raf);

            const iWon = (mySlot === winnerSlot);
            for (const pl of players) {
                if (pl.slot !== winnerSlot) {
                    spawnSparks(pl.x, pl.y, (TEAM_META[pl.slot] || TEAM_META[1]).light, 16, 22);
                }
            }

            if (iWon) {
                if (awardedMatchId !== currentMatchId) {
                    awardedMatchId = currentMatchId;
                    wins++;
                    saveBestScore(BEST_KEY, wins, 'battle-best');
                    safeCoins(WIN_COINS, 'Battle... Winner!', 'battle', false);
                }
                safeConfetti(48);
                safeSfx('fanfare');
                setElText('battle-status', `🏆 YOU WIN (${players.length}P)! Last survivor standing — earned +${WIN_COINS} 💰 Coins!`);
            } else {
                safeSfx('crash');
                setElText('battle-status', `💀 ${winnerName} WINS! Winner earned +${WIN_COINS} 💰 Coins. Press Rematch!`);
            }
            updateHud();
            draw();
        }

        // ---------------------------------------------------------------------
        // Big Robot Boss AI (Insane Mode — shoots at ALL alive players!)
        // ---------------------------------------------------------------------
        function spawnBossBolt(ang, sideSign) {
            const fx = Math.cos(ang), fy = Math.sin(ang);
            const sx = -fy * (16 * sideSign), sy = fx * (16 * sideSign);
            const mx = boss.x + sx + fx * 26;
            const my = boss.y + sy + fy * 26;
            const muzzleWall = raySegmentWallHit(boss.x, boss.y, mx, my, 2);
            if (muzzleWall) {
                recordHostEvent(muzzleWall.x, muzzleWall.y, 'wall', 0, -1);
                return;
            }
            bossBullets.push({
                bid: ++bossBulletSeq,
                x: mx, y: my,
                vx: fx * BOSS_BULLET_SPD,
                vy: fy * BOSS_BULLET_SPD,
                ownerSlot: -1,
                life: 2.3
            });
            safeSfx('laser');
        }

        function updateBoss(dt) {
            if (!isBossAlive()) return;
            if (boss.fireCd > 0) boss.fireCd = Math.max(0, boss.fireCd - dt);
            if (boss.recoil > 0) boss.recoil = Math.max(0, boss.recoil - dt * 5.2);
            if (boss.muzzleT > 0) boss.muzzleT = Math.max(0, boss.muzzleT - dt);
            if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - dt);
            if (boss.hpTrail > boss.hp) boss.hpTrail = Math.max(boss.hp, boss.hpTrail - dt * 4.5);
            else boss.hpTrail = boss.hp;

            if (role === 'guest') {
                if (bossTarget.valid) {
                    const alpha = 1 - Math.exp(-16 * dt);
                    const prevX = boss.x, prevY = boss.y;
                    boss.x += (bossTarget.x - boss.x) * alpha;
                    boss.y += (bossTarget.y - boss.y) * alpha;
                    boss.ang = bossTarget.ang;
                    const mv = Math.hypot(boss.x - prevX, boss.y - prevY);
                    if (mv > 0.2) boss.walkPhase += mv * 0.1;
                }
                return;
            }

            const wp = BOSS_WAYPOINTS[boss.wpIdx % BOSS_WAYPOINTS.length];
            const dx = wp.x - boss.x, dy = wp.y - boss.y, d = Math.hypot(dx, dy);
            if (d < 14) {
                boss.wpIdx = (boss.wpIdx + 1) % BOSS_WAYPOINTS.length;
            } else {
                const mv = resolveWallCollision(boss.x + (dx / d) * BOSS_SPD * dt, boss.y + (dy / d) * BOSS_SPD * dt, BOSS_RAD);
                const moved = Math.hypot(mv.x - boss.x, mv.y - boss.y);
                boss.x = mv.x; boss.y = mv.y;
                if (moved > 0.2) boss.walkPhase += moved * 0.1;
            }

            const alivePlayers = players.filter(pl => pl.hp > 0);
            if (!alivePlayers.length) return;
            const primary = alivePlayers[boss.salvoCount % alivePlayers.length];
            boss.ang = Math.atan2(primary.y - boss.y, primary.x - boss.x);

            if (boss.fireCd <= 0) {
                boss.fireCd = BOSS_FIRE_COOLDOWN;
                boss.salvoCount++;
                boss.recoil = 1.0;
                boss.muzzleT = 0.11;

                if (boss.salvoCount % 3 === 0) {
                    // Multi-player barrage: shoots at ALL alive players!
                    for (let i = 0; i < alivePlayers.length; i++) {
                        const t = alivePlayers[i];
                        const a = Math.atan2(t.y - boss.y, t.x - boss.x) + (Math.random() - 0.5) * 0.06;
                        spawnBossBolt(a, i % 2 === 0 ? -1 : 1);
                    }
                } else {
                    const pick = alivePlayers[boss.salvoCount % alivePlayers.length];
                    const a = Math.atan2(pick.y - boss.y, pick.x - boss.x);
                    boss.ang = a;
                    spawnBossBolt(a + (Math.random() - 0.5) * 0.06, boss.salvoCount % 2 === 0 ? 1 : -1);
                }
            }
        }

        // ---------------------------------------------------------------------
        // Smart Robot Mode AI (Easy / Medium / Hard / Insane)
        // ---------------------------------------------------------------------
        function updateBotAI(dt) {
            const p1 = players[0], p2 = players[1];
            if (!p1 || !p2 || p2.hp <= 0) return;

            botStrafeTimer -= dt;
            if (botStrafeTimer <= 0) {
                botStrafeTimer = 1.2 + Math.random() * 1.4;
                botStrafeSign = Math.random() < 0.5 ? -1 : 1;
            }
            botRoamAngle += dt * 1.15;

            const isEasy = botDiff === 'easy';
            const isMedium = botDiff === 'medium';
            const isInsane = botDiff === 'insane';

            const combatTarget = (isInsane && isBossAlive()) ? boss : p1;
            const blocked = Boolean(getShieldingWall(combatTarget.x, combatTarget.y, p2.x, p2.y));

            if (isEasy) {
                let targetX = W - 135;
                let targetY = MID_Y + Math.sin(animT * 1.45) * 145;
                if (p2.hp <= 3 && Math.sin(animT * 2.2) > -0.1) {
                    const redWalls = WALLS.filter(w => w.x >= MID_X);
                    const shelter = redWalls.length
                        ? redWalls.reduce((bestW, w) => (!bestW || Math.abs(w.y - (p1.y < MID_Y ? 160 : 350)) < Math.abs(bestW.y - (p1.y < MID_Y ? 160 : 350)) ? w : bestW), null)
                        : WALLS[0];
                    if (shelter) {
                        targetX = shelter.x + shelter.w * 0.5 + 24;
                        targetY = shelter.y;
                    }
                } else if (blocked) {
                    targetX = W - 165;
                    targetY = p1.y < MID_Y ? 90 : (H - 72);
                }
                targetX = Math.max(MID_X + 60, targetX);
                const bdx = targetX - p2.x, bdy = targetY - p2.y, bd = Math.hypot(bdx, bdy) || 1;
                if (bd > 8) {
                    const bm = resolveWallCollision(p2.x + (bdx / bd) * 150 * dt, p2.y + (bdy / bd) * 150 * dt, PLAYER_RAD);
                    const bMoved = Math.hypot(bm.x - p2.x, bm.y - p2.y);
                    p2.vx = (bm.x - p2.x) / dt; p2.vy = (bm.y - p2.y) / dt;
                    p2.x = bm.x; p2.y = bm.y;
                    if (bMoved > 0.3) p2.walkPhase += bMoved * 0.14;
                }
                p2.ang = Math.atan2(p1.y - p2.y, p1.x - p2.x);
                if (p2.fireCd <= 0 && !blocked) {
                    p2.fireCd = 0.68;
                    p2.recoil = 1.0; p2.muzzleT = 0.085;
                    spawnShell(p2);
                    spawnLocalBullet(p2, 1, p2.ang + (Math.random() - 0.5) * 0.12, remoteBulletsBySlot[1]);
                }
                return;
            }

            // MEDIUM, HARD, INSANE: Roams full arena (steps out from its side!) & is stronger!
            const botSpeed = isMedium ? 204 : 214;
            const botFireCd = isMedium ? 0.38 : 0.35;
            const botSpread = isMedium ? 0.042 : 0.032;

            let desiredX = combatTarget.x;
            let desiredY = combatTarget.y;
            let chasingPickup = false;

            if (isAmmoLimitedMode()) {
                recomputeFighterAmmo(p2);
                const activePks = pickups.filter(pk => pk.active);
                if (activePks.length > 0 && (p2.ammo <= 2 || p2.ammo < MAX_HP)) {
                    let bestPk = null, bestScore = Infinity;
                    for (const pk of activePks) {
                        const dBot = Math.hypot(pk.x - p2.x, pk.y - p2.y);
                        const dPl = Math.hypot(pk.x - p1.x, pk.y - p1.y);
                        const urgency = (p2.ammo === 0) ? 0.55 : (dPl < dBot + 70 ? 0.78 : 1.0);
                        const sc = dBot * urgency;
                        if (sc < bestScore) { bestScore = sc; bestPk = pk; }
                    }
                    if (bestPk && (p2.ammo <= 1 || bestScore < 320)) {
                        desiredX = bestPk.x; desiredY = bestPk.y;
                        chasingPickup = true;
                    }
                }
            }

            if (!chasingPickup) {
                const distToTarget = Math.hypot(combatTarget.x - p2.x, combatTarget.y - p2.y);
                if (blocked) {
                    const flankAng = Math.atan2(combatTarget.y - p2.y, combatTarget.x - p2.x) + botStrafeSign * 0.92;
                    desiredX = p2.x + Math.cos(flankAng) * 140;
                    desiredY = p2.y + Math.sin(flankAng) * 140;
                    if (Math.abs(desiredX - p2.x) < 25) desiredY += botStrafeSign * 90;
                } else if (distToTarget > 230) {
                    const toAng = Math.atan2(combatTarget.y - p2.y, combatTarget.x - p2.x) + botStrafeSign * 0.42;
                    desiredX = p2.x + Math.cos(toAng) * 150;
                    desiredY = p2.y + Math.sin(toAng) * 150;
                } else if (distToTarget < 110) {
                    const awayAng = Math.atan2(p2.y - combatTarget.y, p2.x - combatTarget.x) + botStrafeSign * 0.55;
                    desiredX = p2.x + Math.cos(awayAng) * 120;
                    desiredY = p2.y + Math.sin(awayAng) * 120;
                } else {
                    const orbitAng = Math.atan2(combatTarget.y - p2.y, combatTarget.x - p2.x) + botStrafeSign * (Math.PI * 0.48);
                    desiredX = p2.x + Math.cos(orbitAng) * 120;
                    desiredY = p2.y + Math.sin(orbitAng) * 120;
                }
            }

            let dodgeX = 0, dodgeY = 0;
            for (const b of myBullets.concat(bossBullets)) {
                const bx = p2.x - b.x, by = p2.y - b.y;
                const bDist = Math.hypot(bx, by);
                if (bDist > 180 || bDist < 4) continue;
                const bSpd = Math.hypot(b.vx, b.vy) || 1;
                const dot = (bx * b.vx + by * b.vy) / (bDist * bSpd);
                if (dot > 0.72) {
                    const perpX = -b.vy / bSpd, perpY = b.vx / bSpd;
                    const side = (bx * perpX + by * perpY) >= 0 ? 1 : -1;
                    dodgeX += perpX * side * 1.45;
                    dodgeY += perpY * side * 1.45;
                }
            }

            let mvX = desiredX - p2.x, mvY = desiredY - p2.y;
            const mvL = Math.hypot(mvX, mvY) || 1;
            mvX = mvX / mvL + dodgeX; mvY = mvY / mvL + dodgeY;
            const finL = Math.hypot(mvX, mvY);
            if (finL > 0.05) {
                const bm = resolveWallCollision(p2.x + (mvX / finL) * botSpeed * dt, p2.y + (mvY / finL) * botSpeed * dt, PLAYER_RAD);
                const moved = Math.hypot(bm.x - p2.x, bm.y - p2.y);
                p2.vx = (bm.x - p2.x) / dt; p2.vy = (bm.y - p2.y) / dt;
                p2.x = bm.x; p2.y = bm.y;
                if (moved > 0.3) p2.walkPhase += moved * 0.14;
                if (moved < botSpeed * dt * 0.25) botStrafeSign *= -1;
            }

            const tDist = Math.hypot(combatTarget.x - p2.x, combatTarget.y - p2.y);
            const leadT = Math.min(0.28, tDist / BULLET_SPD);
            const leadX = combatTarget.x + (combatTarget.vx || 0) * leadT * 0.65;
            const leadY = combatTarget.y + (combatTarget.vy || 0) * leadT * 0.65;
            p2.ang = Math.atan2(leadY - p2.y, leadX - p2.x);

            const canFireAmmo = !isAmmoLimitedMode() || p2.ammo > 0;
            if (p2.fireCd <= 0 && !blocked && canFireAmmo) {
                const aimAng = p2.ang + (Math.random() - 0.5) * botSpread;
                const testMuz = getGunMuzzle(p2);
                if (!raySegmentWallHit(p2.x, p2.y, testMuz.x, testMuz.y, 2)) {
                    p2.fireCd = botFireCd;
                    p2.recoil = 1.0; p2.muzzleT = 0.085;
                    spawnShell(p2);
                    if (isAmmoLimitedMode()) { p2.shotsFired++; recomputeFighterAmmo(p2); }
                    spawnLocalBullet(p2, 1, aimAng, remoteBulletsBySlot[1]);
                }
            }
        }

        // ---------------------------------------------------------------------
        // Simulation Tick
        // ---------------------------------------------------------------------
        function update(dt) {
            animT += dt;
            if (startBanner.life > 0) startBanner.life = Math.max(0, startBanner.life - dt);

            for (const pl of players) {
                if (pl.fireCd > 0) pl.fireCd = Math.max(0, pl.fireCd - dt);
                if (pl.recoil > 0) pl.recoil = Math.max(0, pl.recoil - dt * 6.5);
                if (pl.muzzleT > 0) pl.muzzleT = Math.max(0, pl.muzzleT - dt);
                if (pl.hitFlash > 0) pl.hitFlash = Math.max(0, pl.hitFlash - dt);
                if (pl.emptyFlash > 0) pl.emptyFlash = Math.max(0, pl.emptyFlash - dt);
                if (pl.hpTrail > pl.hp) pl.hpTrail = Math.max(pl.hp, pl.hpTrail - dt * 3.8);
                else pl.hpTrail = pl.hp;
            }

            // Local player movement (if alive!)
            const me = getMe();
            if (me && me.hp > 0) {
                let mx = 0, my = 0;
                if (keys.KeyD || keys.ArrowRight) mx += 1;
                if (keys.KeyA || keys.ArrowLeft) mx -= 1;
                if (keys.KeyS || keys.ArrowDown) my += 1;
                if (keys.KeyW || keys.ArrowUp) my -= 1;
                if (dpadPtr.id !== null) { mx += dpadPtr.dx; my += dpadPtr.dy; }

                const ml = Math.hypot(mx, my);
                if (ml > 0.05) {
                    const mv = resolveWallCollision(
                        me.x + (mx / Math.max(1, ml)) * PLAYER_SPD * dt,
                        me.y + (my / Math.max(1, ml)) * PLAYER_SPD * dt,
                        PLAYER_RAD
                    );
                    const moved = Math.hypot(mv.x - me.x, mv.y - me.y);
                    me.vx = (mv.x - me.x) / dt; me.vy = (mv.y - me.y) / dt;
                    me.x = mv.x; me.y = mv.y;
                    if (moved > 0.3) me.walkPhase += moved * 0.14;
                } else {
                    me.vx = 0; me.vy = 0;
                }

                if (mouseWorld.active && (performance.now() - mouseWorld.lastMoveTs) < 8000) {
                    me.ang = Math.atan2(mouseWorld.y - me.y, mouseWorld.x - me.x);
                } else if (isBossAlive()) {
                    me.ang = Math.atan2(boss.y - me.y, boss.x - me.x);
                } else {
                    const nearest = getNearestAliveEnemy(mySlot);
                    if (nearest) me.ang = Math.atan2(nearest.y - me.y, nearest.x - me.x);
                }

                if (keys.Space || fireHeld) fireMine();
            }

            // Smooth 60 FPS remote tracking for ALL other players!
            if (role === 'host' || role === 'guest') {
                for (let s = 0; s < players.length; s++) {
                    if (s === mySlot) continue;
                    const rt = remoteTargets[s];
                    const pl = players[s];
                    if (!rt || !rt.valid || !pl) continue;
                    const extrap = Math.min(0.065, Math.max(0, (performance.now() - rt.receivedAt) / 1000));
                    const pred = resolveWallCollision(rt.x + rt.vx * extrap, rt.y + rt.vy * extrap, PLAYER_RAD);
                    const alpha = 1 - Math.exp(-22 * dt);
                    const prevX = pl.x, prevY = pl.y;
                    pl.x += (pred.x - pl.x) * alpha;
                    pl.y += (pred.y - pl.y) * alpha;
                    pl.vx = rt.vx; pl.vy = rt.vy; pl.ang = rt.ang;
                    const stepDist = Math.hypot(pl.x - prevX, pl.y - prevY);
                    if (stepDist > 0.3) pl.walkPhase += stepDist * 0.14;
                }
            }

            if (role === 'bot') updateBotAI(dt);
            if (boss) updateBoss(dt);

            // Scattered Arena Bullet Pickups (Hard & Insane across 2P / 3P / 4P!)
            if (isAmmoLimitedMode()) {
                let anyActive = false;
                for (const pk of pickups) {
                    pk.pulse += dt * 4.2;
                    if (!pk.active) continue;
                    anyActive = true;

                    if (role === 'host' || role === 'bot') {
                        // Closest alive player within pickup radius wins fairly!
                        let bestPl = null, bestD = PLAYER_RAD + PICKUP_RAD;
                        for (const pl of players) {
                            if (pl.hp <= 0) continue;
                            const d = Math.hypot(pl.x - pk.x, pl.y - pk.y);
                            if (d <= bestD) { bestD = d; bestPl = pl; }
                        }
                        if (bestPl) {
                            pk.active = false;
                            bestPl.pickupsEarned++;
                            recomputeFighterAmmo(bestPl);
                            recordHostEvent(pk.x, pk.y, 'pickup', 1, bestPl.slot);
                            if (role === 'host') writeCloudField(roomCode, 'hostJson', packHostState());
                        }
                    } else if (role === 'guest' && me && me.hp > 0) {
                        if (!pk.claiming && Math.hypot(me.x - pk.x, me.y - pk.y) <= PLAYER_RAD + PICKUP_RAD) {
                            pk.claiming = true;
                            pk.active = false;
                            myPickupSeq++;
                            myRecentPickups.push({ seq: myPickupSeq, pickupId: pk.id, ts: Date.now() });
                            if (myRecentPickups.length > 8) myRecentPickups.shift();
                            playHitVisual({ x: pk.x, y: pk.y, kind: 'pickup' });
                            writeCloudField(roomCode, TEAM_META[mySlot].field, packGuestState());
                        }
                    }
                }

                // Anti-deadlock drop if ALL 5 pickups are gone AND all alive players hit 0 ammo!
                if ((role === 'host' || role === 'bot') && !anyActive) {
                    let totalAliveAmmo = 0;
                    for (const pl of players) {
                        if (pl.hp > 0) { recomputeFighterAmmo(pl); totalAliveAmmo += pl.ammo; }
                    }
                    let flyingShots = myBullets.length;
                    for (const arr of remoteBulletsBySlot) flyingShots += arr.length;
                    if (totalAliveAmmo <= 0 && flyingShots === 0) {
                        ammoDropTimer += dt;
                        if (ammoDropTimer >= (isBossAlive() ? 0.9 : 1.25)) {
                            spawnScatteredBullets('⚡ AMMO DROP! 5 NEW BULLETS SCATTERED AROUND ARENA!');
                            if (role === 'host') writeCloudField(roomCode, 'hostJson', packHostState());
                        }
                    } else {
                        ammoDropTimer = 0;
                    }
                }
            }

            // 1) LOCAL PLAYER'S OWN BULLETS (Symmetric 60 FPS Hit Detection vs Walls, Boss & ALL Enemies!)
            for (let i = myBullets.length - 1; i >= 0; i--) {
                const b = myBullets[i];
                const oldX = b.x, oldY = b.y;
                b.life -= dt;
                b.x += b.vx * dt; b.y += b.vy * dt;

                const wallHit = raySegmentWallHit(oldX, oldY, b.x, b.y, 3);
                const outOfBounds = b.x < ARENA.x0 || b.x > ARENA.x1 || b.y < ARENA.y0 || b.y > ARENA.y1;
                const bossHit = isBossAlive() ? raySegmentCircleHit(oldX, oldY, b.x, b.y, boss.x, boss.y, BOSS_RAD + 4) : null;

                let firstKind = '', firstT = 2, hitPt = null, hitVictim = null;
                if (wallHit && wallHit.t < firstT) { firstT = wallHit.t; firstKind = 'wall'; hitPt = wallHit; }
                if (bossHit && bossHit.t < firstT) { firstT = bossHit.t; firstKind = 'boss'; hitPt = bossHit; }
                for (const pl of players) {
                    if (pl.slot === mySlot || pl.hp <= 0) continue;
                    const pHit = raySegmentCircleHit(oldX, oldY, b.x, b.y, pl.x, pl.y, PLAYER_RAD + 5);
                    if (pHit && pHit.t < firstT) { firstT = pHit.t; firstKind = 'player'; hitPt = pHit; hitVictim = pl; }
                }

                if (firstKind === 'wall') {
                    if (role === 'host' || role === 'bot') recordHostEvent(hitPt.x, hitPt.y, 'wall', 0, -1);
                    else playHitVisual({ x: hitPt.x, y: hitPt.y, kind: 'wall' });
                    myBullets.splice(i, 1);
                    continue;
                }
                if (firstKind === 'boss') {
                    myBullets.splice(i, 1);
                    if (role === 'host' || role === 'bot') {
                        boss.hp = Math.max(0, boss.hp - BULLET_DMG);
                        boss.hitFlash = 0.18;
                        recordHostEvent(boss.x, boss.y, 'boss', BULLET_DMG, -1);
                        if (boss.hp <= 0) handleBossDefeatedAuthoritative();
                    } else {
                        myHitSeq++;
                        myRecentHits.push({ id: myHitSeq, targetSlot: -1, dmg: BULLET_DMG, x: Math.round(boss.x), y: Math.round(boss.y), ts: Date.now() });
                        if (myRecentHits.length > 10) myRecentHits.shift();
                        boss.hitFlash = 0.18;
                        playHitVisual({ x: boss.x, y: boss.y, kind: 'boss', dmg: BULLET_DMG });
                        writeCloudField(roomCode, TEAM_META[mySlot].field, packGuestState());
                    }
                    continue;
                }
                if (firstKind === 'player' && hitVictim) {
                    myBullets.splice(i, 1);
                    if (isBossAlive()) {
                        if (role === 'host' || role === 'bot') recordHostEvent(hitVictim.x, hitVictim.y, 'boss_shield', 0, hitVictim.slot);
                        else playHitVisual({ x: hitVictim.x, y: hitVictim.y, kind: 'boss_shield' });
                        continue;
                    }
                    if (role === 'host' || role === 'bot') {
                        hitVictim.hp = Math.max(0, hitVictim.hp - BULLET_DMG);
                        hitVictim.hitFlash = 0.18;
                        if (hitVictim.hp <= 0) hitVictim.eliminatedAt = Date.now();
                        recordHostEvent(hitVictim.x, hitVictim.y, 'hit', BULLET_DMG, hitVictim.slot);
                    } else {
                        myHitSeq++;
                        myRecentHits.push({ id: myHitSeq, targetSlot: hitVictim.slot, dmg: BULLET_DMG, x: Math.round(hitVictim.x), y: Math.round(hitVictim.y), ts: Date.now() });
                        if (myRecentHits.length > 10) myRecentHits.shift();
                        hitVictim.hitFlash = 0.18;
                        playHitVisual({ x: hitVictim.x, y: hitVictim.y, kind: 'hit', dmg: BULLET_DMG, slot: hitVictim.slot });
                        writeCloudField(roomCode, TEAM_META[mySlot].field, packGuestState());
                    }
                    continue;
                }
                if (b.life <= 0 || outOfBounds) myBullets.splice(i, 1);
            }

            // 2) REMOTE / BOT BULLETS
            for (let s = 0; s < 4; s++) {
                const arr = remoteBulletsBySlot[s];
                for (let i = arr.length - 1; i >= 0; i--) {
                    const b = arr[i];
                    const oldX = b.x, oldY = b.y;
                    b.life -= dt;
                    b.x += b.vx * dt; b.y += b.vy * dt;
                    const wallHit = raySegmentWallHit(oldX, oldY, b.x, b.y, 3);
                    const outOfBounds = b.x < ARENA.x0 || b.x > ARENA.x1 || b.y < ARENA.y0 || b.y > ARENA.y1;

                    if (role === 'bot' && s === 1) {
                        const p1 = players[0];
                        const bossHit = isBossAlive() ? raySegmentCircleHit(oldX, oldY, b.x, b.y, boss.x, boss.y, BOSS_RAD + 4) : null;
                        const p1Hit = p1 && p1.hp > 0 ? raySegmentCircleHit(oldX, oldY, b.x, b.y, p1.x, p1.y, PLAYER_RAD + 5) : null;
                        let fk = '', ft = 2, pt = null;
                        if (wallHit && wallHit.t < ft) { ft = wallHit.t; fk = 'wall'; pt = wallHit; }
                        if (bossHit && bossHit.t < ft) { ft = bossHit.t; fk = 'boss'; pt = bossHit; }
                        if (p1Hit && p1Hit.t < ft) { ft = p1Hit.t; fk = 'p1'; pt = p1Hit; }
                        if (fk === 'wall') { recordHostEvent(pt.x, pt.y, 'wall', 0, -1); arr.splice(i, 1); continue; }
                        if (fk === 'boss') {
                            arr.splice(i, 1);
                            boss.hp = Math.max(0, boss.hp - BULLET_DMG); boss.hitFlash = 0.18;
                            recordHostEvent(boss.x, boss.y, 'boss', BULLET_DMG, -1);
                            if (boss.hp <= 0) handleBossDefeatedAuthoritative();
                            continue;
                        }
                        if (fk === 'p1') {
                            arr.splice(i, 1);
                            if (isBossAlive()) { recordHostEvent(p1.x, p1.y, 'boss_shield', 0, 0); continue; }
                            p1.hp = Math.max(0, p1.hp - BULLET_DMG); p1.hitFlash = 0.18;
                            if (p1.hp <= 0) p1.eliminatedAt = Date.now();
                            recordHostEvent(p1.x, p1.y, 'hit', BULLET_DMG, 0);
                            continue;
                        }
                    } else if (wallHit) {
                        arr.splice(i, 1); continue;
                    }
                    if (b.life <= 0 || outOfBounds) arr.splice(i, 1);
                }
            }

            // 3) INSANE BIG ROBOT BOSS PLASMA BOLTS (Symmetric self-dodge check for every player!)
            for (let i = bossBullets.length - 1; i >= 0; i--) {
                const b = bossBullets[i];
                const oldX = b.x, oldY = b.y;
                b.life -= dt;
                b.x += b.vx * dt; b.y += b.vy * dt;
                const wallHit = raySegmentWallHit(oldX, oldY, b.x, b.y, 3);
                const outOfBounds = b.x < ARENA.x0 || b.x > ARENA.x1 || b.y < ARENA.y0 || b.y > ARENA.y1;

                if (role === 'bot') {
                    let fk = '', ft = 2, hitPl = null, pt = null;
                    if (wallHit && wallHit.t < ft) { ft = wallHit.t; fk = 'wall'; pt = wallHit; }
                    for (const pl of players) {
                        if (pl.hp <= 0) continue;
                        const h = raySegmentCircleHit(oldX, oldY, b.x, b.y, pl.x, pl.y, PLAYER_RAD + 5);
                        if (h && h.t < ft) { ft = h.t; fk = 'pl'; hitPl = pl; }
                    }
                    if (fk === 'wall') { recordHostEvent(pt.x, pt.y, 'wall', 0, -1); bossBullets.splice(i, 1); continue; }
                    if (fk === 'pl' && hitPl) {
                        bossBullets.splice(i, 1);
                        hitPl.hp = Math.max(0, hitPl.hp - BULLET_DMG); hitPl.hitFlash = 0.18;
                        if (hitPl.hp <= 0) hitPl.eliminatedAt = Date.now();
                        recordHostEvent(hitPl.x, hitPl.y, 'hit', BULLET_DMG, hitPl.slot);
                        continue;
                    }
                } else if (role === 'host') {
                    const hitMe = me.hp > 0 ? raySegmentCircleHit(oldX, oldY, b.x, b.y, me.x, me.y, PLAYER_RAD + 5) : null;
                    if (wallHit && (!hitMe || wallHit.t <= hitMe.t)) { recordHostEvent(wallHit.x, wallHit.y, 'wall', 0, -1); bossBullets.splice(i, 1); continue; }
                    if (hitMe) {
                        bossBullets.splice(i, 1);
                        me.hp = Math.max(0, me.hp - BULLET_DMG); me.hitFlash = 0.18;
                        if (me.hp <= 0) me.eliminatedAt = Date.now();
                        recordHostEvent(me.x, me.y, 'hit', BULLET_DMG, 0);
                        continue;
                    }
                } else if (role === 'guest') {
                    const hitMe = me && me.hp > 0 ? raySegmentCircleHit(oldX, oldY, b.x, b.y, me.x, me.y, PLAYER_RAD + 5) : null;
                    if (wallHit && (!hitMe || wallHit.t <= hitMe.t)) { bossBullets.splice(i, 1); continue; }
                    if (hitMe && !seenBossHitBids.has(b.bid)) {
                        seenBossHitBids.add(b.bid);
                        bossBullets.splice(i, 1);
                        me.hitFlash = 0.18;
                        playHitVisual({ x: me.x, y: me.y, kind: 'hit', dmg: BULLET_DMG, slot: mySlot });
                        myBossSelfHits.push({ bid: b.bid, x: Math.round(me.x), y: Math.round(me.y), ts: Date.now() });
                        if (myBossSelfHits.length > 8) myBossSelfHits.shift();
                        writeCloudField(roomCode, TEAM_META[mySlot].field, packGuestState());
                        continue;
                    }
                }
                if (b.life <= 0 || outOfBounds) bossBullets.splice(i, 1);
            }

            if ((role === 'host' || role === 'bot') && checkMatchElimination()) return;

            // Particles, shells, scorches & popups
            for (let i = sparks.length - 1; i >= 0; i--) {
                const s = sparks[i];
                s.x += s.vx * dt; s.y += s.vy * dt; s.z = Math.max(1, s.z + s.vz * dt); s.vz -= 220 * dt; s.life -= dt;
                if (s.life <= 0) sparks.splice(i, 1);
            }
            for (let i = shells.length - 1; i >= 0; i--) {
                const sh = shells[i];
                sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.z = Math.max(1, sh.z + sh.vz * dt); sh.vz -= 260 * dt; sh.life -= dt;
                if (sh.life <= 0) shells.splice(i, 1);
            }
            for (let i = popups.length - 1; i >= 0; i--) {
                const p = popups[i];
                p.z += 28 * dt; p.life -= dt;
                if (p.life <= 0) popups.splice(i, 1);
            }
            for (let i = wallHits.length - 1; i >= 0; i--) {
                wallHits[i].life -= dt;
                if (wallHits[i].life <= 0) wallHits.splice(i, 1);
            }

            // Symmetric ~10Hz heartbeat for every player!
            if (role === 'host' || role === 'guest') {
                syncAccum += dt;
                if (syncAccum >= 0.095) {
                    syncAccum = 0;
                    if (role === 'host') writeCloudField(roomCode, 'hostJson', packHostState());
                    else writeCloudField(roomCode, TEAM_META[mySlot].field, packGuestState());
                }
            }
            updateHud();
        }

        // ---------------------------------------------------------------------
        // 3D & 2D Rendering (2P/3P/4P Teams, 7-Segment HP, Pickups & Big Boss!)
        // ---------------------------------------------------------------------
        function hpColor(pct) {
            if (pct > 0.55) return '#22c55e';
            if (pct > 0.25) return '#facc15';
            return '#ef4444';
        }

        function draw3DWall(C3, cam, wall, isShieldingMe) {
            const x0 = wall.x - wall.w * 0.5, x1 = wall.x + wall.w * 0.5;
            const y0 = wall.y - wall.h * 0.5, y1 = wall.y + wall.h * 0.5;
            const sh0 = cam.project(x0 - 6, y0 - 4, 0.4);
            const sh1 = cam.project(x1 + 10, y0 - 4, 0.4);
            const sh2 = cam.project(x1 + 10, y1 + 8, 0.4);
            const sh3 = cam.project(x0 - 6, y1 + 8, 0.4);
            C3.drawQuad(ctx, [sh0, sh1, sh2, sh3], 'rgba(2, 6, 23, 0.44)', null);

            const accent = wall.team === 'blue' ? '#38bdf8' : (wall.team === 'red' ? '#f87171' : '#facc15');
            const bodyCol = wall.team === 'blue' ? '#334155' : (wall.team === 'red' ? '#3f2e38' : '#3b4252');
            const topCol = wall.team === 'blue' ? '#64748b' : (wall.team === 'red' ? '#6b4c58' : '#71717a');

            C3.drawBox(ctx, cam, x0, y0, x1, y1, 0, wall.zH - 5, bodyCol, {
                top: '#475569', front: C3.shade(bodyCol, 0.88), side: C3.shade(bodyCol, 0.65),
                stroke: 'rgba(15, 23, 42, 0.85)', lw: 1.4
            });
            const capPts = C3.drawBox(ctx, cam, x0 - 1.5, y0 - 1.5, x1 + 1.5, y1 + 1.5, wall.zH - 5, wall.zH, topCol, {
                top: isShieldingMe ? '#0ea5e9' : topCol,
                front: isShieldingMe ? '#38bdf8' : accent,
                side: C3.shade(accent, 0.72),
                stroke: isShieldingMe ? '#67e8f9' : '#0f172a',
                lw: isShieldingMe ? 2 : 1.2
            });

            if (capPts && capPts.tBL) {
                const aPt = wall.w >= wall.h
                    ? { x: (capPts.tBL.x + capPts.tFL.x) * 0.5, y: (capPts.tBL.y + capPts.tFL.y) * 0.5 }
                    : { x: (capPts.tBL.x + capPts.tBR.x) * 0.5, y: (capPts.tBL.y + capPts.tBR.y) * 0.5 };
                const bPt = wall.w >= wall.h
                    ? { x: (capPts.tBR.x + capPts.tFR.x) * 0.5, y: (capPts.tBR.y + capPts.tFR.y) * 0.5 }
                    : { x: (capPts.tFL.x + capPts.tFR.x) * 0.5, y: (capPts.tFL.y + capPts.tFR.y) * 0.5 };
                C3.drawLine(ctx, aPt.x, aPt.y, bPt.x, bPt.y, isShieldingMe ? '#e0f2fe' : accent, isShieldingMe ? 2.5 : 1.6);
            }
        }

        function draw3DAmmoPickup(C3, cam, pk, labelQueue) {
            const bob = 7 + Math.sin(pk.pulse) * 4.5;
            C3.drawShadow(ctx, cam, pk.x, pk.y, 13, 10, 0.36);
            const gp = cam.project(pk.x, pk.y, 1.0);
            const ringR = 13 + Math.sin(pk.pulse * 1.3) * 3;
            C3.drawEllipse(ctx, gp.x, gp.y, ringR * gp.sx, ringR * gp.sy, null, 'rgba(250, 204, 21, 0.85)', 2.1);

            C3.drawBox(ctx, cam, pk.x - 6, pk.y - 6, pk.x + 6, pk.y + 6, bob, bob + 14, '#f59e0b', {
                top: '#fef08a', front: '#eab308', side: '#b45309', stroke: '#451a03', lw: 1.3
            });
            C3.drawBox(ctx, cam, pk.x - 4, pk.y - 4, pk.x + 4, pk.y + 4, bob + 14, bob + 20, '#fb923c', {
                top: '#ffffff', front: '#f97316', side: '#c2410c', stroke: '#451a03', lw: 1.1
            });

            const lp = cam.project(pk.x, pk.y, bob + 28);
            if (labelQueue) labelQueue.push({ kind: 'ammo', lp });
        }

        function draw3DBigBoss(C3, cam, labelQueue) {
            if (!boss || !boss.alive) return;
            const flash = boss.hitFlash > 0;
            const bob = Math.abs(Math.sin(boss.walkPhase)) * 2.5;
            const fx = Math.cos(boss.ang), fy = Math.sin(boss.ang);
            const sx = -fy, sy = fx;

            C3.drawShadow(ctx, cam, boss.x, boss.y, 28, 22, 0.55);
            const gp = cam.project(boss.x, boss.y, 1.0);
            C3.drawEllipse(ctx, gp.x, gp.y, (31 + Math.sin(animT * 5) * 2.5) * gp.sx, (28 + Math.sin(animT * 5) * 2.5) * gp.sy, null, 'rgba(239, 68, 68, 0.85)', 3);

            const stride = Math.sin(boss.walkPhase) * 6;
            const lfX = boss.x + sx * 10 + fx * stride, lfY = boss.y + sy * 10 + fy * stride;
            const rfX = boss.x - sx * 10 - fx * stride, rfY = boss.y - sy * 10 - fy * stride;
            C3.drawBox(ctx, cam, lfX - 6, lfY - 6, lfX + 6, lfY + 6, 0, 16, '#1e293b', { top: '#475569', stroke: '#020617' });
            C3.drawBox(ctx, cam, rfX - 6, rfY - 6, rfX + 6, rfY + 6, 0, 16, '#1e293b', { top: '#475569', stroke: '#020617' });

            C3.drawBox(ctx, cam, boss.x - 19, boss.y - 16, boss.x + 19, boss.y + 16, 16 + bob, 46 + bob, flash ? '#ffffff' : '#334155', {
                top: flash ? '#ffffff' : '#64748b', front: flash ? '#ffffff' : '#1e293b', side: flash ? '#e2e8f0' : '#0f172a',
                stroke: '#dc2626', lw: 1.8
            });

            const corePt = cam.project(boss.x + fx * 15, boss.y + fy * 15, 31 + bob);
            const cr1 = (6.5 + Math.sin(animT * 9) * 1.4) * corePt.s;
            C3.drawEllipse(ctx, corePt.x, corePt.y, cr1, cr1, '#f97316', null);
            C3.drawEllipse(ctx, corePt.x, corePt.y, 3.2 * corePt.s, 3.2 * corePt.s, '#fef08a', null);

            C3.drawRubikCube3D(ctx, cam, boss.x, boss.y, 46 + bob, 25, {
                height: 22, shadow: false,
                topColors: ['#991b1b', '#f97316', '#991b1b', '#ef4444', '#fde047', '#ef4444', '#991b1b', '#f97316', '#991b1b'],
                frontColors: ['#1e293b', '#ef4444', '#1e293b', '#ef4444', '#fde047', '#ef4444', '#1e293b', '#ef4444', '#1e293b']
            });
            C3.drawBox(ctx, cam, boss.x - 14, boss.y - 4, boss.x - 9, boss.y + 4, 68 + bob, 78 + bob, '#dc2626', { top: '#fde047', stroke: '#450a0a' });
            C3.drawBox(ctx, cam, boss.x + 9, boss.y - 4, boss.x + 14, boss.y + 4, 68 + bob, 78 + bob, '#dc2626', { top: '#fde047', stroke: '#450a0a' });

            const rec = boss.recoil * 6;
            for (const sideSign of [-1, 1]) {
                const bx0 = boss.x + sx * (17 * sideSign) - fx * (4 + rec);
                const by0 = boss.y + sy * (17 * sideSign) - fy * (4 + rec);
                const bx1 = boss.x + sx * (17 * sideSign) + fx * (32 - rec);
                const by1 = boss.y + sy * (17 * sideSign) + fy * (32 - rec);
                const p0 = cam.project(bx0, by0, 36 + bob);
                const p1p = cam.project(bx1, by1, 36 + bob);
                C3.drawLine(ctx, p0.x, p0.y, p1p.x, p1p.y, '#0f172a', 9 * p1p.s);
                C3.drawLine(ctx, p0.x, p0.y, p1p.x, p1p.y, '#ef4444', 4.2 * p1p.s);
                if (boss.muzzleT > 0) {
                    C3.drawEllipse(ctx, p1p.x, p1p.y, 10 * p1p.s, 10 * p1p.s, '#fde047', null);
                    C3.drawEllipse(ctx, p1p.x, p1p.y, 4.5 * p1p.s, 4.5 * p1p.s, '#ffffff', null);
                }
            }

            if (labelQueue) labelQueue.push({ kind: 'boss', lp: cam.project(boss.x, boss.y, 88 + bob) });
        }

        function draw3DSoldier(C3, cam, pl, isMe, labelQueue) {
            const tm = TEAM_META[pl.slot] || TEAM_META[0];
            const isMedBot = pl.slot === 1 && role === 'bot' && botDiff === 'medium';
            const isHardBot = pl.slot === 1 && role === 'bot' && (botDiff === 'hard' || botDiff === 'insane');
            const teamMain = isMedBot ? '#d97706' : (isHardBot ? '#991b1b' : tm.main);
            const teamLight = isMedBot ? '#fbbf24' : (isHardBot ? '#f97316' : tm.light);
            const teamDark = isMedBot ? '#78350f' : tm.dark;
            const flash = pl.hitFlash > 0;
            const alive = pl.hp > 0;

            C3.drawShadow(ctx, cam, pl.x, pl.y, 17, 13, 0.42);
            const gp = cam.project(pl.x, pl.y, 0.8);
            C3.drawEllipse(ctx, gp.x, gp.y, 19 * gp.sx, 18 * gp.sy, null, isMe ? '#fde047' : teamLight, isMe ? 2.4 : 1.5);

            if (!alive) {
                C3.drawBox(ctx, cam, pl.x - 14, pl.y - 10, pl.x + 14, pl.y + 10, 0, 8, teamDark, { top: teamMain, stroke: '#020617' });
                if (labelQueue) labelQueue.push({ kind: 'ko', kp: cam.project(pl.x, pl.y, 26), pl });
                return;
            }

            const stride = Math.sin(pl.walkPhase) * 4.5;
            const fx = Math.cos(pl.ang), fy = Math.sin(pl.ang);
            const sx = -fy, sy = fx;
            const lFootX = pl.x + sx * 5 + fx * stride, lFootY = pl.y + sy * 5 + fy * stride;
            const rFootX = pl.x - sx * 5 - fx * stride, rFootY = pl.y - sy * 5 - fy * stride;
            C3.drawBox(ctx, cam, lFootX - 4, lFootY - 4, lFootX + 4, lFootY + 4, 0, 10, '#1e293b', { top: '#334155', stroke: '#020617' });
            C3.drawBox(ctx, cam, rFootX - 4, rFootY - 4, rFootX + 4, rFootY + 4, 0, 10, '#1e293b', { top: '#334155', stroke: '#020617' });

            const bob = Math.abs(Math.sin(pl.walkPhase)) * 1.8;
            C3.drawBox(ctx, cam, pl.x - 10, pl.y - 8, pl.x + 10, pl.y + 8, 10 + bob, 27 + bob, flash ? '#ffffff' : teamMain, {
                top: flash ? '#ffffff' : teamLight, front: flash ? '#ffffff' : teamMain, side: flash ? '#e2e8f0' : teamDark,
                stroke: '#020617', lw: 1.3
            });

            const headCol = flash ? '#ffffff' : teamLight;
            C3.drawRubikCube3D(ctx, cam, pl.x, pl.y, 27 + bob, 17, {
                useSkin: isMe && !flash,
                height: 15, shadow: false,
                topColors: [headCol, '#ffffff', headCol, '#fde047', headCol, '#fde047', headCol, '#ffffff', headCol],
                frontColors: [headCol, '#0f172a', headCol, '#0f172a', '#fde047', '#0f172a', headCol, '#ffffff', headCol]
            });

            const eyeL = cam.project(pl.x + fx * 8.5 + sx * 3.5, pl.y + fy * 8.5 + sy * 3.5, 35 + bob);
            const eyeR = cam.project(pl.x + fx * 8.5 - sx * 3.5, pl.y + fy * 8.5 - sy * 3.5, 35 + bob);
            C3.drawEllipse(ctx, eyeL.x, eyeL.y, 2.2 * eyeL.s, 2.2 * eyeL.s, '#fef08a', null);
            C3.drawEllipse(ctx, eyeR.x, eyeR.y, 2.2 * eyeR.s, 2.2 * eyeR.s, '#fef08a', null);

            const rec = pl.recoil * 5, gunZ = 21 + bob;
            const pStock = cam.project(pl.x + sx * 6.5 - fx * (4 + rec), pl.y + sy * 6.5 - fy * (4 + rec), gunZ - 1);
            const pRecv = cam.project(pl.x + sx * 6.5 + fx * (15 - rec), pl.y + sy * 6.5 + fy * (15 - rec), gunZ + 1);
            const pTip = cam.project(pl.x + sx * 6.5 + fx * (28 - rec), pl.y + sy * 6.5 + fy * (28 - rec), gunZ + 1);
            const pRail0 = cam.project(pl.x + sx * 6.5 + fx * (3 - rec), pl.y + sy * 6.5 + fy * (3 - rec), gunZ + 4);
            const pRail1 = cam.project(pl.x + sx * 6.5 + fx * (18 - rec), pl.y + sy * 6.5 + fy * (18 - rec), gunZ + 4);

            C3.drawLine(ctx, pStock.x, pStock.y, pRecv.x, pRecv.y, '#0f172a', 7.5 * pRecv.s);
            C3.drawLine(ctx, pStock.x, pStock.y, pRecv.x, pRecv.y, '#475569', 4.6 * pRecv.s);
            C3.drawLine(ctx, pRecv.x, pRecv.y, pTip.x, pTip.y, '#020617', 4.8 * pTip.s);
            C3.drawLine(ctx, pRecv.x, pRecv.y, pTip.x, pTip.y, '#cbd5e1', 2.4 * pTip.s);
            C3.drawLine(ctx, pRail0.x, pRail0.y, pRail1.x, pRail1.y, teamLight, 2.2 * pRecv.s);

            if (pl.muzzleT > 0) {
                const fr = (11 + Math.random() * 5) * pTip.s;
                C3.drawEllipse(ctx, pTip.x, pTip.y, fr * 0.8, fr * 0.8, '#fde047', null);
                C3.drawEllipse(ctx, pTip.x, pTip.y, fr * 0.35, fr * 0.35, '#ffffff', null);
            }

            if (labelQueue) labelQueue.push({ kind: 'soldier', lp: cam.project(pl.x, pl.y, 55 + bob), pl, isMe, teamLight });
        }

        function drawLaserSight(C3, cam, me, use3D) {
            if (!active || matchWinnerSlot >= 0 || !me || me.hp <= 0) return;
            const muz = getGunMuzzle(me);
            const maxLen = 720;
            const endX = muz.x + Math.cos(me.ang) * maxLen;
            const endY = muz.y + Math.sin(me.ang) * maxLen;

            let hitX = endX, hitY = endY, bestT = 2, bestKind = '';
            const wHit = raySegmentWallHit(me.x, me.y, endX, endY, 2);
            if (wHit && wHit.t < bestT) { bestT = wHit.t; bestKind = 'wall'; hitX = wHit.x; hitY = wHit.y; }
            if (isBossAlive()) {
                const bHit = raySegmentCircleHit(me.x, me.y, endX, endY, boss.x, boss.y, BOSS_RAD + 3);
                if (bHit && bHit.t < bestT) { bestT = bHit.t; bestKind = 'boss'; hitX = bHit.x; hitY = bHit.y; }
            }
            for (const pl of players) {
                if (pl.slot === mySlot || pl.hp <= 0) continue;
                const pHit = raySegmentCircleHit(me.x, me.y, endX, endY, pl.x, pl.y, PLAYER_RAD + 4);
                if (pHit && pHit.t < bestT) { bestT = pHit.t; bestKind = 'foe'; hitX = pHit.x; hitY = pHit.y; }
            }
            if (!bestKind) {
                const tMin = Math.min(
                    Math.cos(me.ang) > 1e-4 ? (ARENA.x1 - muz.x) / Math.cos(me.ang) : (Math.cos(me.ang) < -1e-4 ? (ARENA.x0 - muz.x) / Math.cos(me.ang) : maxLen),
                    Math.sin(me.ang) > 1e-4 ? (ARENA.y1 - muz.y) / Math.sin(me.ang) : (Math.sin(me.ang) < -1e-4 ? (ARENA.y0 - muz.y) / Math.sin(me.ang) : maxLen),
                    maxLen
                );
                const d = Math.max(0, tMin);
                hitX = muz.x + Math.cos(me.ang) * d; hitY = muz.y + Math.sin(me.ang) * d;
            }
            const a = use3D ? cam.project(muz.x, muz.y, 21) : { x: muz.x, y: muz.y };
            const b = use3D ? cam.project(hitX, hitY, 21) : { x: hitX, y: hitY };
            ctx.save();
            ctx.strokeStyle = bestKind === 'wall' ? 'rgba(248, 113, 113, 0.36)' : (bestKind === 'boss' ? 'rgba(251, 146, 60, 0.6)' : 'rgba(56, 189, 248, 0.42)');
            ctx.lineWidth = 1.6; ctx.setLineDash([6, 6]);
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = bestKind === 'wall' ? '#f87171' : (bestKind === 'boss' ? '#fb923c' : '#38bdf8');
            ctx.beginPath(); ctx.arc(b.x, b.y, 3.6, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        function drawSegmentedHpBar(x, y, w, h, hp, trail, maxHp, borderCol, alignRight) {
            const pct = Math.max(0, hp / maxHp), tPct = Math.max(0, trail / maxHp);
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.roundRect(x, y, w, h, 5); ctx.fill();
            const tw = Math.max(0, (w - 4) * tPct), fw = Math.max(0, (w - 4) * pct);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.roundRect(alignRight ? (x + w - 2 - tw) : (x + 2), y + 2, tw, h - 4, 3); ctx.fill();
            ctx.fillStyle = hpColor(pct);
            ctx.beginPath(); ctx.roundRect(alignRight ? (x + w - 2 - fw) : (x + 2), y + 2, fw, h - 4, 3); ctx.fill();
            ctx.strokeStyle = 'rgba(2, 6, 23, 0.72)'; ctx.lineWidth = 1.2;
            for (let s = 1; s < maxHp; s++) {
                const tx = x + 2 + ((w - 4) / maxHp) * s;
                ctx.beginPath(); ctx.moveTo(tx, y + 2); ctx.lineTo(tx, y + h - 2); ctx.stroke();
            }
            ctx.strokeStyle = borderCol; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.roundRect(x, y, w, h, 5); ctx.stroke();
        }

        function drawTopHealthBarsHUD(inCover) {
            ctx.save();
            ctx.fillStyle = 'rgba(2, 6, 23, 0.86)';
            ctx.fillRect(0, 0, W, 54);
            ctx.strokeStyle = isBossAlive() ? 'rgba(239, 68, 68, 0.5)' : 'rgba(56, 189, 248, 0.28)';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(0, 54); ctx.lineTo(W, 54); ctx.stroke();

            if (players.length === 2) {
                const p1 = players[0], p2 = players[1];
                const barW = 240, barH = 18, yTop = 8;
                const lx = 14;
                const p1AmmoStr = isAmmoLimitedMode() ? ` • 🔫${p1.ammo}` : '';
                ctx.fillStyle = '#38bdf8'; ctx.font = '900 12px Outfit, sans-serif'; ctx.textAlign = 'left';
                ctx.fillText(`🔵 ${p1.name}${mySlot === 0 ? ' (YOU)' : ''}`, lx, yTop + 10);
                ctx.fillStyle = (isAmmoLimitedMode() && p1.ammo === 0) ? '#fb923c' : '#e2e8f0';
                ctx.textAlign = 'right';
                ctx.fillText(`${p1.hp}/${MAX_HP} HP${p1AmmoStr}`, lx + barW, yTop + 10);
                drawSegmentedHpBar(lx, yTop + 15, barW, barH, p1.hp, p1.hpTrail, p1.maxHp, '#38bdf8', false);

                const rx = W - 14 - barW;
                const p2AmmoStr = isAmmoLimitedMode() ? `🔫${p2.ammo} • ` : '';
                ctx.fillStyle = (isAmmoLimitedMode() && p2.ammo === 0) ? '#fb923c' : '#e2e8f0';
                ctx.textAlign = 'left';
                ctx.fillText(`${p2AmmoStr}${p2.hp}/${MAX_HP} HP`, rx, yTop + 10);
                ctx.fillStyle = '#fb7185'; ctx.textAlign = 'right';
                ctx.fillText(`${p2.name}${mySlot === 1 ? ' (YOU)' : ''} 🔴`, rx + barW, yTop + 10);
                drawSegmentedHpBar(rx, yTop + 15, barW, barH, p2.hp, p2.hpTrail, p2.maxHp, '#fb7185', true);

                ctx.textAlign = 'center';
                if (isBossAlive()) {
                    const bbw = 186, bbh = 12, bbx = W * 0.5 - bbw * 0.5, bby = 28;
                    ctx.fillStyle = '#fb923c'; ctx.font = '900 11.5px DynaPuff, sans-serif';
                    ctx.fillText(`🤖 KILL BOSS FIRST! ${boss.hp}/${boss.maxHp}`, W * 0.5, 20);
                    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(bbx, bby, bbw, bbh, 5); ctx.fill();
                    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.roundRect(bbx + 1.5, bby + 1.5, Math.max(0, (bbw - 3) * (boss.hp / boss.maxHp)), bbh - 3, 4); ctx.fill();
                    ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.roundRect(bbx, bby, bbw, bbh, 5); ctx.stroke();
                } else {
                    const m = MODE_META[gameMode] || MODE_META.normal;
                    ctx.fillStyle = '#fde047'; ctx.font = '900 13.5px DynaPuff, sans-serif';
                    ctx.fillText(m.badge, W * 0.5, 21);
                    if (inCover && active && matchWinnerSlot < 0) {
                        ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
                        ctx.beginPath(); ctx.roundRect(W * 0.5 - 64, 28, 128, 18, 9); ctx.fill();
                        ctx.strokeStyle = '#34d399'; ctx.lineWidth = 1.2; ctx.stroke();
                        ctx.fillStyle = '#6ee7b7'; ctx.font = '800 10.5px Outfit, sans-serif';
                        ctx.fillText('🛡️ HIDDEN IN COVER', W * 0.5, 40.5);
                    } else if (isAmmoLimitedMode()) {
                        const leftPks = pickups.filter(pk => pk.active).length;
                        ctx.fillStyle = '#fde047'; ctx.font = '800 10.5px Outfit, sans-serif';
                        ctx.fillText(`🔫 ARENA BULLETS: ${leftPks}`, W * 0.5, 40.5);
                    } else {
                        ctx.fillStyle = '#cbd5e1'; ctx.font = '800 10.5px Outfit, sans-serif';
                        ctx.fillText(`7 HITS = +${WIN_COINS} 💰`, W * 0.5, 40.5);
                    }
                }
            } else {
                // 3-Player & 4-Player Clean Multi-Bar Top HUD!
                const n = players.length;
                const pad = 12, gap = 10;
                const cardW = (W - pad * 2 - gap * (n - 1)) / n;
                for (let i = 0; i < n; i++) {
                    const pl = players[i];
                    const tm = TEAM_META[i] || TEAM_META[0];
                    const x = pad + i * (cardW + gap);
                    const ammoStr = isAmmoLimitedMode() ? ` 🔫${pl.ammo}` : '';
                    ctx.fillStyle = pl.hp > 0 ? tm.light : '#64748b';
                    ctx.font = '900 11px Outfit, sans-serif'; ctx.textAlign = 'left';
                    const shortName = pl.name.slice(0, 10) + (i === mySlot ? '★' : '');
                    ctx.fillText(`${tm.emoji} ${shortName}`, x, 18);
                    ctx.fillStyle = pl.hp > 0 ? '#e2e8f0' : '#f87171';
                    ctx.textAlign = 'right';
                    ctx.fillText(pl.hp > 0 ? `${pl.hp}/${MAX_HP}${ammoStr}` : '💀 KO', x + cardW, 18);
                    drawSegmentedHpBar(x, 24, cardW, 18, pl.hp, pl.hpTrail, pl.maxHp, i === mySlot ? '#fde047' : tm.light, false);
                }
                if (isBossAlive()) {
                    const bbw = 260, bbh = 16, bbx = W * 0.5 - bbw * 0.5, bby = 60;
                    ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
                    ctx.beginPath(); ctx.roundRect(bbx - 6, bby - 3, bbw + 12, bbh + 6, 8); ctx.fill();
                    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.6; ctx.stroke();
                    ctx.fillStyle = '#ef4444';
                    ctx.beginPath(); ctx.roundRect(bbx, bby, bbw * Math.max(0, boss.hp / boss.maxHp), bbh, 5); ctx.fill();
                    ctx.fillStyle = '#ffffff'; ctx.font = '900 11px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                    ctx.fillText(`🤖 KILL BOSS FIRST! ${boss.hp}/${boss.maxHp} HP`, W * 0.5, bby + 12);
                }
            }
            ctx.restore();
        }

        function drawVictoryOverlay() {
            const iWon = (mySlot === matchWinnerSlot);
            const tm = TEAM_META[matchWinnerSlot] || TEAM_META[0];
            ctx.save();
            ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
            ctx.fillRect(0, 54, W, H - 54);

            const cw = 460, ch = 228, cx = (W - cw) * 0.5, cy = (H - ch) * 0.5 + 16;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
            ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, 18); ctx.fill();
            ctx.strokeStyle = iWon ? '#4ade80' : '#f87171'; ctx.lineWidth = 3; ctx.stroke();

            ctx.textAlign = 'center';
            ctx.fillStyle = iWon ? '#4ade80' : '#f87171';
            ctx.font = '900 28px DynaPuff, sans-serif';
            ctx.fillText(iWon ? `🏆 YOU WIN!` : `💀 ${tm.emoji} ${matchWinner.toUpperCase()} WINS!`, W * 0.5, cy + 48);

            ctx.fillStyle = '#fde047'; ctx.font = '900 19px DynaPuff, sans-serif';
            ctx.fillText(iWon ? `💰 +${WIN_COINS} COINS ADDED TO YOUR BANK!` : `Winner took +${WIN_COINS} 💰 Coins!`, W * 0.5, cy + 84);

            ctx.fillStyle = '#cbd5e1'; ctx.font = '700 14px Outfit, sans-serif';
            ctx.fillText(`${matchWinner} was the last survivor in ${players.length}P Battle!`, W * 0.5, cy + 114);

            if (guestWantsRematchCount > 0 && role === 'host') {
                ctx.fillStyle = '#38bdf8'; ctx.font = '800 13px Outfit, sans-serif';
                ctx.fillText(`🔔 ${guestWantsRematchCount} player(s) want a Rematch! Press Rematch!`, W * 0.5, cy + 138);
            } else if (role === 'guest' && myWantRematchId === currentMatchId) {
                ctx.fillStyle = '#38bdf8'; ctx.font = '800 13px Outfit, sans-serif';
                ctx.fillText(`⏳ Waiting for Host to press Rematch...`, W * 0.5, cy + 138);
            }

            ctx.fillStyle = '#16a34a';
            ctx.beginPath(); ctx.roundRect(REMATCH_BTN.x, REMATCH_BTN.y, REMATCH_BTN.w, REMATCH_BTN.h, 11); ctx.fill();
            ctx.strokeStyle = '#86efac'; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.font = '900 15px DynaPuff, sans-serif'; ctx.textBaseline = 'middle';
            ctx.fillText('🔄 REMATCH', REMATCH_BTN.x + REMATCH_BTN.w * 0.5, REMATCH_BTN.y + REMATCH_BTN.h * 0.5);

            ctx.fillStyle = '#334155';
            ctx.beginPath(); ctx.roundRect(LOBBY_BTN.x, LOBBY_BTN.y, LOBBY_BTN.w, LOBBY_BTN.h, 11); ctx.fill();
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.fillText('🏠 LOBBY', LOBBY_BTN.x + LOBBY_BTN.w * 0.5, LOBBY_BTN.y + LOBBY_BTN.h * 0.5);
            ctx.restore();
        }

        function draw(overlayTitle = '', overlaySub = '') {
            const C3 = global.Cube3D;
            const use3D = Boolean(C3 && C3.isEnabled('battle'));

            const sky = ctx.createLinearGradient(0, 0, 0, H);
            sky.addColorStop(0, isInsaneMode() ? '#140519' : '#04091a');
            sky.addColorStop(0.45, isInsaneMode() ? '#1d0d2c' : '#0b1733');
            sky.addColorStop(1, '#050b18');
            ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

            const me = getMe();
            const nearestFoe = getNearestAliveEnemy(mySlot);
            const shieldSrc = isBossAlive() ? boss : nearestFoe;
            const shieldWall = (uiView === 'playing' && matchWinnerSlot < 0 && me && me.hp > 0 && shieldSrc)
                ? getShieldingWall(shieldSrc.x, shieldSrc.y, me.x, me.y)
                : null;

            const allBullets = myBullets.concat(bossBullets);
            for (const arr of remoteBulletsBySlot) for (const b of arr) allBullets.push(b);

            if (use3D) {
                const GPU = global.CubeGPU;
                const cam = getCam();
                if (GPU && GPU.beginScene) GPU.beginScene(ctx, W, H);
                C3.drawBox(ctx, cam, ARENA.x0, ARENA.y0, ARENA.x1, ARENA.y1, -24, 0, '#0f172a', {
                    top: '#111d36', front: '#070e20', side: '#050b19', stroke: isInsaneMode() ? '#f43f5e' : '#38bdf8', lw: 1.8
                });

                const bZone = [cam.project(ARENA.x0 + 4, ARENA.y0 + 4, 0.4), cam.project(196, ARENA.y0 + 4, 0.4), cam.project(196, ARENA.y1 - 4, 0.4), cam.project(ARENA.x0 + 4, ARENA.y1 - 4, 0.4)];
                C3.drawQuad(ctx, bZone, 'rgba(37, 99, 235, 0.16)', 'rgba(56, 189, 248, 0.35)', 1.2);
                const rZone = [cam.project(W - 196, ARENA.y0 + 4, 0.4), cam.project(ARENA.x1 - 4, ARENA.y0 + 4, 0.4), cam.project(ARENA.x1 - 4, ARENA.y1 - 4, 0.4), cam.project(W - 196, ARENA.y1 - 4, 0.4)];
                C3.drawQuad(ctx, rZone, 'rgba(220, 38, 38, 0.16)', 'rgba(248, 113, 113, 0.35)', 1.2);

                for (let x = ARENA.x0 + 48; x < ARENA.x1; x += 48) {
                    const a = cam.project(x, ARENA.y0, 0.5), b = cam.project(x, ARENA.y1, 0.5);
                    C3.drawLine(ctx, a.x, a.y, b.x, b.y, 'rgba(148, 163, 184, 0.13)', 1);
                }
                for (let y = ARENA.y0 + 48; y < ARENA.y1; y += 48) {
                    const a = cam.project(ARENA.x0, y, 0.5), b = cam.project(ARENA.x1, y, 0.5);
                    C3.drawLine(ctx, a.x, a.y, b.x, b.y, 'rgba(148, 163, 184, 0.13)', 1);
                }
                const m0 = cam.project(MID_X, ARENA.y0 + 4, 0.6), m1 = cam.project(MID_X, ARENA.y1 - 4, 0.6);
                C3.drawLine(ctx, m0.x, m0.y, m1.x, m1.y, 'rgba(250, 204, 21, 0.42)', 2);

                C3.drawBox(ctx, cam, ARENA.x0 - 8, ARENA.y0 - 10, ARENA.x1 + 8, ARENA.y0, 0, 22, '#1e293b', { top: '#475569', front: '#334155', stroke: '#0f172a' });
                C3.drawBox(ctx, cam, ARENA.x0 - 10, ARENA.y0, ARENA.x0, ARENA.y1, 0, 18, '#1e3a8a', { top: '#38bdf8', front: '#1d4ed8', stroke: '#0f172a' });
                C3.drawBox(ctx, cam, ARENA.x1, ARENA.y0, ARENA.x1 + 10, ARENA.y1, 0, 18, '#7f1d1d', { top: '#fb7185', front: '#dc2626', stroke: '#0f172a' });

                for (const sh of shells) {
                    const sp = cam.project(sh.x, sh.y, sh.z);
                    C3.drawRect(ctx, sp.x - 1.5, sp.y - 1.5, 3, 2, '#fbbf24', null);
                }

                const ents = [];
                for (const wall of WALLS) {
                    ents.push({ kind: 'wall', wall, x0: wall.x - wall.w * 0.5, x1: wall.x + wall.w * 0.5, y0: wall.y - wall.h * 0.5, y1: wall.y + wall.h * 0.5, cx: wall.x, cy: wall.y });
                }
                for (const pk of pickups) {
                    if (!pk.active) continue;
                    ents.push({ kind: 'pickup', pk, x0: pk.x - 10, x1: pk.x + 10, y0: pk.y - 10, y1: pk.y + 10, cx: pk.x, cy: pk.y });
                }
                if (isBossAlive()) {
                    ents.push({ kind: 'boss', x0: boss.x - 22, x1: boss.x + 22, y0: boss.y - 20, y1: boss.y + 20, cx: boss.x, cy: boss.y });
                }
                for (const pl of players) {
                    ents.push({ kind: 'p', p: pl, isMe: pl.slot === mySlot, x0: pl.x - 14, x1: pl.x + 14, y0: pl.y - 12, y1: pl.y + 12, cx: pl.x, cy: pl.y });
                }
                for (const b of allBullets) {
                    ents.push({ kind: 'b', b, x0: b.x - 4, x1: b.x + 4, y0: b.y - 4, y1: b.y + 4, cx: b.x, cy: b.y });
                }

                const labelQueue = [];
                const ordered = topoSort3D(ents, cam.cx);
                for (const e of ordered) {
                    if (e.kind === 'wall') draw3DWall(C3, cam, e.wall, shieldWall === e.wall);
                    else if (e.kind === 'pickup') draw3DAmmoPickup(C3, cam, e.pk, labelQueue);
                    else if (e.kind === 'boss') draw3DBigBoss(C3, cam, labelQueue);
                    else if (e.kind === 'p') draw3DSoldier(C3, cam, e.p, e.isMe, labelQueue);
                    else {
                        const b = e.b;
                        const isBossBolt = b.ownerSlot === -1;
                        const sh = cam.project(b.x, b.y, 0.8);
                        const sr = (isBossBolt ? 5 : 3.2) * sh.s;
                        C3.drawEllipse(ctx, sh.x, sh.y, sr, sr, 'rgba(2, 6, 23, 0.35)', null);
                        const bZ = isBossBolt ? 32 : 21;
                        const bHead = cam.project(b.x, b.y, bZ);
                        const bTail = cam.project(b.x - b.vx * 0.036, b.y - b.vy * 0.036, bZ);
                        const col = isBossBolt ? '#f97316' : (TEAM_META[b.ownerSlot] || TEAM_META[0]).bullet;
                        C3.drawLine(ctx, bTail.x, bTail.y, bHead.x, bHead.y, col, (isBossBolt ? 8.5 : 5.5) * bHead.s);
                        C3.drawLine(ctx, bTail.x, bTail.y, bHead.x, bHead.y, isBossBolt ? '#fef08a' : '#ffffff', (isBossBolt ? 3.5 : 2.2) * bHead.s);
                    }
                }

                for (const wh of wallHits) {
                    const wp = cam.project(wh.x, wh.y, 21);
                    const wr = 3.2 * wp.s;
                    C3.drawEllipse(ctx, wp.x, wp.y, wr, wr, `rgba(253, 224, 71, ${Math.min(0.8, wh.life * 0.25).toFixed(2)})`, null);
                }
                for (const s of sparks) {
                    const sp = cam.project(s.x, s.y, s.z);
                    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
                    C3.drawRect(ctx, sp.x - 2.5, sp.y - 2.5, 5, 5, s.col, null);
                }
                ctx.globalAlpha = 1;
                // ⚡ Flush entire 3D Battle arena, walls, Boss, Soldiers, bullets & sparks on WebGL GPU in 1 draw call!
                if (GPU && GPU.endScene) GPU.endScene(ctx);

                drawLaserSight(C3, cam, me, true);
                // Draw crisp 2D overhead health bars & labels on top of GPU 3D scene
                for (const lq of labelQueue) {
                    if (lq.kind === 'ammo') {
                        ctx.save();
                        ctx.font = '900 11px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                        ctx.fillStyle = '#020617'; ctx.fillText('🔫 +1', lq.lp.x + 1, lq.lp.y + 1);
                        ctx.fillStyle = '#fde047'; ctx.fillText('🔫 +1', lq.lp.x, lq.lp.y);
                        ctx.restore();
                    } else if (lq.kind === 'boss') {
                        const bw = 96, bh = 11, bx = lq.lp.x - bw * 0.5, by = lq.lp.y - 10;
                        const pct = Math.max(0, boss.hp / boss.maxHp);
                        ctx.save();
                        ctx.fillStyle = 'rgba(2, 6, 23, 0.92)';
                        ctx.beginPath(); ctx.roundRect(bx - 2, by - 2, bw + 4, bh + 4, 5); ctx.fill();
                        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.6; ctx.stroke();
                        ctx.fillStyle = '#ef4444';
                        ctx.beginPath(); ctx.roundRect(bx, by, bw * pct, bh, 3); ctx.fill();
                        ctx.font = '900 11.5px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                        ctx.fillStyle = '#020617'; ctx.fillText(`🤖 BOSS ${boss.hp}/${boss.maxHp}`, lq.lp.x + 1, by - 5);
                        ctx.fillStyle = '#fde047'; ctx.fillText(`🤖 BOSS ${boss.hp}/${boss.maxHp}`, lq.lp.x, by - 6);
                        ctx.restore();
                    } else if (lq.kind === 'ko') {
                        ctx.fillStyle = '#f87171'; ctx.font = '900 13px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                        ctx.fillText(`💀 ${lq.pl.name} KO`, lq.kp.x, lq.kp.y);
                    } else if (lq.kind === 'soldier') {
                        const pl = lq.pl, lp = lq.lp, isMe = lq.isMe, teamLight = lq.teamLight;
                        const bw = 66, bh = 9, bx = lp.x - bw * 0.5, by = lp.y - 10;
                        const pct = Math.max(0, pl.hp / pl.maxHp), trailPct = Math.max(0, pl.hpTrail / pl.maxHp);
                        ctx.save();
                        ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
                        ctx.beginPath(); ctx.roundRect(bx - 2, by - 2, bw + 4, bh + 4, 5); ctx.fill();
                        ctx.strokeStyle = isMe ? '#fde047' : teamLight; ctx.lineWidth = 1.2; ctx.stroke();
                        ctx.fillStyle = '#ffffff';
                        ctx.beginPath(); ctx.roundRect(bx, by, bw * trailPct, bh, 3); ctx.fill();
                        ctx.fillStyle = hpColor(pct);
                        ctx.beginPath(); ctx.roundRect(bx, by, bw * pct, bh, 3); ctx.fill();
                        ctx.strokeStyle = 'rgba(2, 6, 23, 0.72)'; ctx.lineWidth = 1;
                        for (let s = 1; s < MAX_HP; s++) {
                            const tx = bx + (bw / MAX_HP) * s;
                            ctx.beginPath(); ctx.moveTo(tx, by); ctx.lineTo(tx, by + bh); ctx.stroke();
                        }
                        ctx.font = '800 11px Outfit, sans-serif'; ctx.textAlign = 'center';
                        const ammoTag = isAmmoLimitedMode() ? ` 🔫${pl.ammo}` : '';
                        const label = (isMe ? `${pl.name} (YOU)` : pl.name) + ammoTag;
                        ctx.fillStyle = '#020617'; ctx.fillText(label, lp.x + 1, by - 5);
                        ctx.fillStyle = isMe ? '#fde047' : '#ffffff'; ctx.fillText(label, lp.x, by - 6);
                        ctx.restore();
                    }
                }
                for (const pop of popups) {
                    const pp = cam.project(pop.x, pop.y, pop.z);
                    ctx.save();
                    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
                    ctx.font = '900 15px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                    ctx.fillStyle = '#020617'; ctx.fillText(pop.text, pp.x + 1.5, pp.y + 1.5);
                    ctx.fillStyle = pop.col; ctx.fillText(pop.text, pp.x, pp.y);
                    ctx.restore();
                }
            } else {
                // Clean 2D Top-Down Mode
                ctx.fillStyle = '#0f172a'; ctx.fillRect(ARENA.x0, ARENA.y0, ARENA.x1 - ARENA.x0, ARENA.y1 - ARENA.y0);
                ctx.strokeStyle = isInsaneMode() ? '#f43f5e' : '#38bdf8'; ctx.lineWidth = 3;
                ctx.strokeRect(ARENA.x0, ARENA.y0, ARENA.x1 - ARENA.x0, ARENA.y1 - ARENA.y0);
                drawLaserSight(null, null, me, false);
                for (const wall of WALLS) {
                    ctx.fillStyle = shieldWall === wall ? '#0284c7' : '#475569';
                    ctx.fillRect(wall.x - wall.w * 0.5, wall.y - wall.h * 0.5, wall.w, wall.h);
                    ctx.strokeStyle = shieldWall === wall ? '#67e8f9' : '#94a3b8'; ctx.lineWidth = 2;
                    ctx.strokeRect(wall.x - wall.w * 0.5, wall.y - wall.h * 0.5, wall.w, wall.h);
                }
                for (const pk of pickups) {
                    if (!pk.active) continue;
                    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(pk.x, pk.y, 9, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = '#b45309'; ctx.lineWidth = 2; ctx.stroke();
                }
                if (isBossAlive()) {
                    ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(boss.x, boss.y, BOSS_RAD, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3; ctx.stroke();
                }
                for (const pl of players) {
                    const tm = TEAM_META[pl.slot] || TEAM_META[0];
                    if (pl.hp <= 0) continue;
                    ctx.fillStyle = tm.light; ctx.beginPath(); ctx.arc(pl.x, pl.y, 15, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 5;
                    ctx.beginPath(); ctx.moveTo(pl.x, pl.y); ctx.lineTo(pl.x + Math.cos(pl.ang) * 24, pl.y + Math.sin(pl.ang) * 24); ctx.stroke();
                    ctx.fillStyle = '#020617'; ctx.fillRect(pl.x - 24, pl.y - 26, 48, 7);
                    ctx.fillStyle = hpColor(pl.hp / pl.maxHp); ctx.fillRect(pl.x - 23, pl.y - 25, Math.max(0, (pl.hp / pl.maxHp) * 46), 5);
                }
                for (const b of allBullets) {
                    ctx.fillStyle = b.ownerSlot === -1 ? '#f97316' : (TEAM_META[b.ownerSlot] || TEAM_META[0]).bullet;
                    ctx.beginPath(); ctx.arc(b.x, b.y, b.ownerSlot === -1 ? 6.5 : 4.5, 0, Math.PI * 2); ctx.fill();
                }
            }

            if (uiView === 'playing') {
                drawTopHealthBarsHUD(Boolean(shieldWall));
                if (matchWinnerSlot < 0 && me && me.hp > 0) {
                    ctx.save();
                    ctx.fillStyle = 'rgba(15,23,42,0.72)'; ctx.strokeStyle = 'rgba(148,163,184,0.8)'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.arc(DPAD_CX, DPAD_CY, DPAD_R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#f8fafc'; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText('▲', DPAD_CX, DPAD_CY - 30); ctx.fillText('▼', DPAD_CX, DPAD_CY + 30);
                    ctx.fillText('◀', DPAD_CX - 30, DPAD_CY); ctx.fillText('▶', DPAD_CX + 30, DPAD_CY);
                    ctx.fillStyle = '#38bdf8';
                    ctx.beginPath(); ctx.arc(DPAD_CX + dpadPtr.dx * 19, DPAD_CY + dpadPtr.dy * 19, 13, 0, Math.PI * 2); ctx.fill();

                    const outOfAmmo = isAmmoLimitedMode() && me.ammo <= 0;
                    ctx.fillStyle = outOfAmmo ? 'rgba(71, 85, 105, 0.88)' : (fireHeld ? 'rgba(220, 38, 38, 0.96)' : 'rgba(239, 68, 68, 0.86)');
                    ctx.strokeStyle = outOfAmmo ? '#fb923c' : '#fde047'; ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.arc(FIRE_BTN.x, FIRE_BTN.y, FIRE_BTN.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#ffffff'; ctx.font = '900 12.5px DynaPuff, sans-serif';
                    if (isAmmoLimitedMode()) {
                        ctx.fillText(outOfAmmo ? 'EMPTY!' : '🔫 SHOOT', FIRE_BTN.x, FIRE_BTN.y - 8);
                        ctx.fillStyle = outOfAmmo ? '#fb923c' : '#fde047'; ctx.font = '900 13px Outfit, sans-serif';
                        ctx.fillText(`${me.ammo} LEFT`, FIRE_BTN.x, FIRE_BTN.y + 11);
                    } else {
                        ctx.fillText('🔫 SHOOT', FIRE_BTN.x, FIRE_BTN.y);
                    }
                    ctx.restore();
                } else if (matchWinnerSlot < 0 && me && me.hp <= 0) {
                    ctx.save();
                    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
                    ctx.beginPath(); ctx.roundRect(W * 0.5 - 165, H - 56, 330, 36, 12); ctx.fill();
                    ctx.strokeStyle = '#f87171'; ctx.lineWidth = 1.6; ctx.stroke();
                    ctx.fillStyle = '#fecaca'; ctx.font = '900 13px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                    ctx.fillText('💀 YOU WERE ELIMINATED — SPECTATING SURVIVORS...', W * 0.5, H - 34);
                    ctx.restore();
                }
            }

            if (startBanner.life > 0 && matchWinnerSlot < 0 && !overlayTitle) {
                const by = (players.length > 2 && isBossAlive()) ? 84 : 62;
                ctx.save();
                ctx.fillStyle = 'rgba(15,23,42,0.90)';
                ctx.beginPath(); ctx.roundRect(W * 0.5 - 275, by, 550, 32, 10); ctx.fill();
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.5; ctx.stroke();
                ctx.fillStyle = '#fde047'; ctx.font = '900 13px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(startBanner.text, W * 0.5, by + 21);
                ctx.restore();
            }

            if (matchWinnerSlot >= 0 && uiView === 'playing') {
                drawVictoryOverlay();
            } else if (overlayTitle) {
                ctx.save();
                ctx.fillStyle = 'rgba(2, 6, 23, 0.72)'; ctx.fillRect(0, 54, W, H - 54);
                ctx.fillStyle = '#fde047'; ctx.font = '900 28px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(overlayTitle, W * 0.5, H * 0.5 - 8);
                ctx.fillStyle = '#cbd5e1'; ctx.font = '700 15px Outfit, sans-serif';
                ctx.fillText(overlaySub, W * 0.5, H * 0.5 + 24);
                ctx.restore();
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

        function togglePauseBattle() {
            if (!active) return;
            paused = !paused;
            const pb = document.getElementById('btn-battle-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pb) { pb.classList.add('paused'); pb.textContent = '▶ Resume'; }
                draw('⏸️ BATTLE... PAUSED', 'Press P or Resume to continue!');
            } else {
                if (pb) { pb.classList.remove('paused'); pb.textContent = '⏸️ Pause'; }
                lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }

        function screenToArenaWorld(pt) {
            const C3 = global.Cube3D;
            if (C3 && C3.isEnabled('battle')) {
                const cam = getCam();
                if (cam) return cam.unproject(pt.x, pt.y);
            }
            return { x: pt.x, y: pt.y };
        }

        // ---------------------------------------------------------------------
        // Pointer & Keyboard Controls
        // ---------------------------------------------------------------------
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (uiView !== 'playing') return;
            const pt = getCanvasPoint(canvas, e);

            if (matchWinnerSlot >= 0) {
                if (pt.x >= LOBBY_BTN.x && pt.x <= LOBBY_BTN.x + LOBBY_BTN.w && pt.y >= LOBBY_BTN.y && pt.y <= LOBBY_BTN.y + LOBBY_BTN.h) {
                    BattleActions.openHome(); return;
                }
                BattleActions.rematch(); return;
            }
            if (paused) { togglePauseBattle(); return; }

            if (Math.hypot(pt.x - FIRE_BTN.x, pt.y - FIRE_BTN.y) <= FIRE_BTN.r + 14) {
                fireHeld = true; firePtrId = e.pointerId;
                if (e.pointerType === 'touch') mouseWorld.active = false;
                try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
                fireMine(); return;
            }
            if (Math.hypot(pt.x - DPAD_CX, pt.y - DPAD_CY) <= DPAD_R + 24) {
                const dx = pt.x - DPAD_CX, dy = pt.y - DPAD_CY, d = Math.hypot(dx, dy);
                dpadPtr = { id: e.pointerId, dx: d > 5 ? dx / Math.max(d, 26) : 0, dy: d > 5 ? dy / Math.max(d, 26) : 0 };
                try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
                return;
            }
            const wpt = screenToArenaWorld(pt);
            const me = getMe();
            const clickAng = Math.atan2(wpt.y - me.y, wpt.x - me.x);
            if (e.pointerType !== 'touch') mouseWorld = { x: wpt.x, y: wpt.y, active: true, lastMoveTs: performance.now() };
            fireMine(clickAng);
        });

        canvas.addEventListener('pointermove', (e) => {
            if (uiView !== 'playing' || !active || paused) return;
            const pt = getCanvasPoint(canvas, e);
            if (dpadPtr.id === e.pointerId) {
                dpadPtr.dx = Math.max(-1, Math.min(1, (pt.x - DPAD_CX) / 36));
                dpadPtr.dy = Math.max(-1, Math.min(1, (pt.y - DPAD_CY) / 36));
                return;
            }
            if (e.pointerType === 'mouse') {
                const wpt = screenToArenaWorld(pt);
                mouseWorld = { x: wpt.x, y: wpt.y, active: true, lastMoveTs: performance.now() };
            }
        });

        const endBattlePtr = (e) => {
            if (dpadPtr.id === e.pointerId) dpadPtr = { id: null, dx: 0, dy: 0 };
            if (firePtrId === e.pointerId) { fireHeld = false; firePtrId = null; }
        };
        canvas.addEventListener('pointerup', endBattlePtr);
        canvas.addEventListener('pointercancel', endBattlePtr);

        const homeNameInp = document.getElementById('battle-name-input');
        const joinNameInp = document.getElementById('battle-join-name-input');
        const onNameEdited = (e) => {
            const val = e.target.value;
            userEditedName = true;
            syncBothNameInputs(val, e.target);
            const clean = cleanPlayerName(val);
            if (clean) { myName = clean; saveCustomNameIfGuest(clean); }
        };
        if (homeNameInp) homeNameInp.addEventListener('input', onNameEdited);
        if (joinNameInp) {
            joinNameInp.addEventListener('input', onNameEdited);
            joinNameInp.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') { const codeInp = document.getElementById('battle-join-code-input'); if (codeInp) codeInp.focus(); }
            });
        }
        if (global.CubeAccounts && typeof global.CubeAccounts.onChange === 'function') {
            global.CubeAccounts.onChange(() => { syncNameInputsFromAccount(false); });
        }

        const hostInp = document.getElementById('battle-host-code-input');
        if (hostInp) hostInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') BattleActions.setHostCode(); });
        const joinInp = document.getElementById('battle-join-code-input');
        if (joinInp) joinInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') BattleActions.sendJoinRequest(); });
        const activeCodeBadge = document.getElementById('battle-active-code-display');
        if (activeCodeBadge) {
            activeCodeBadge.style.cursor = 'pointer';
            activeCodeBadge.title = 'Click to copy room code';
            activeCodeBadge.addEventListener('click', () => {
                if (!roomCode) return;
                try {
                    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(roomCode).catch(() => {});
                    }
                } catch (_) {}
                if (typeof global.showToast === 'function') global.showToast(`Copied room code "${roomCode}"!`, '📋');
            });
        }

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('battle') || isTypingTarget(e)) return;
            if (uiView !== 'playing') return;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
            if (e.code === 'KeyP') { togglePauseBattle(); return; }
            if (matchWinnerSlot >= 0 && (e.code === 'Space' || e.code === 'Enter')) { BattleActions.rematch(); return; }
            keys[e.code] = true;
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });

        global.BattleActions = BattleActions;
        global.__getBattleState = () => {
            const p1 = players[0], p2 = players[1];
            return {
                uiView, role, mySlot, targetPlayers, gameMode, botDiff, roomCode, myName, lastLobbyError, active,
                roster: roster.slice(),
                matchId: currentMatchId, matchWinner, matchWinnerSlot, matchWinnerRole, winCoins: WIN_COINS,
                maxHp: MAX_HP, bulletDmg: BULLET_DMG,
                wallCount: WALLS.length,
                wallLayoutIdx: currentWallLayoutIdx,
                wallLayoutName: currentWallLayoutName,
                wallSeed: currentWallSeed,
                walls: WALLS.map(w => ({ id: w.id, x: Math.round(w.x), y: Math.round(w.y), w: w.w, h: w.h })),
                players: players.map(pl => ({
                    slot: pl.slot, name: pl.name, x: Math.round(pl.x), y: Math.round(pl.y),
                    hp: pl.hp, maxHp: pl.maxHp, ammo: isAmmoLimitedMode() ? pl.ammo : Infinity
                })),
                p1: p1 ? { x: Math.round(p1.x), y: Math.round(p1.y), hp: p1.hp, maxHp: p1.maxHp, ammo: isAmmoLimitedMode() ? p1.ammo : Infinity } : null,
                p2: p2 ? { x: Math.round(p2.x), y: Math.round(p2.y), hp: p2.hp, maxHp: p2.maxHp, ammo: isAmmoLimitedMode() ? p2.ammo : Infinity } : null,
                boss: boss ? { x: Math.round(boss.x), y: Math.round(boss.y), hp: boss.hp, maxHp: boss.maxHp, alive: boss.alive } : null,
                pickups: pickups.map(pk => ({ id: pk.id, x: pk.x, y: pk.y, active: pk.active })),
                activePickupCount: pickups.filter(pk => pk.active).length,
                myBulletCount: myBullets.length,
                bossBulletCount: bossBullets.length
            };
        };
        global.__battleTestFire = (ang) => fireMine(ang);
        global.__battleTestStep = (dt) => { if (active && !paused) update(dt || 0.016); };
        global.__battleTestSetPos = (which, x, y) => {
            let t = null;
            if (which === 'boss') t = boss;
            else if (typeof which === 'number') t = players[which];
            else if (which === 'p1') t = players[0];
            else if (which === 'p2') t = players[1];
            else if (which === 'p3') t = players[2];
            else if (which === 'p4') t = players[3];
            if (!t) return;
            const mv = resolveWallCollision(x, y, which === 'boss' ? BOSS_RAD : PLAYER_RAD);
            t.x = mv.x; t.y = mv.y;
        };

        if (global.Cube3D) global.Cube3D.mountToggle('battle', () => { draw(); });
        registerGame('battle', {
            start: () => BattleActions.openHome(),
            togglePause: togglePauseBattle,
            stop() { active = false; paused = false; fireHeld = false; if (raf) cancelAnimationFrame(raf); stopPolling(); },
            isActive: () => active,
            isPaused: () => paused,
            renderIdle: () => BattleActions.openHome(),
            reloadBest() { wins = readBestScore(BEST_KEY); updateHud(); }
        });

        BattleActions.openHome();
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initBattleGame);
        else initBattleGame();
    }
})(typeof window !== 'undefined' ? window : globalThis);
