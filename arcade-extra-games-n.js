// =============================================================================
// ⚔️ BATTLE... (GAME #187) — 3D MULTIPLAYER COVER-SHOOTER ARENA!
// - 7 Shots to KO every player (MAX_HP = 7, BULLET_DMG = 1, 7-segment HP bars)
// - 100% Symmetric Host vs Joiner fairness (60 FPS shooter-side hit detection,
//   ordered cloud writes, smooth remote velocity tracking, zero stale seq drops)
// - 2-Player Modes: Normal, Hard (5 start shots + 5 scattered arena bullets),
//   Insane (Hard + Big Robot Boss shooting both players — kill Boss FIRST!)
// - Robot Mode Difficulties: Easy (Red side), Medium (roams full arena & stronger),
//   Hard (same 5-shot + 5-scattered-bullets race as 2P Hard), Insane (Co-op Boss -> PvP)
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
        const LOCAL_PREFIX = 'cube_battle_room_v3_';
        const CUSTOM_NAME_KEY = 'cube_battle_player_name_v1';
        const MAX_NAME_LEN = 20;
        const FIREBASE_PROJECT = (global.CUBE_FIREBASE_CONFIG && global.CUBE_FIREBASE_CONFIG.projectId) || 'cube4fun-eefe2';

        // Arena geometry (clean top HUD clearance y = 0..56)
        const ARENA = { x0: 26, y0: 58, x1: W - 26, y1: H - 26 };
        const MID_X = (ARENA.x0 + ARENA.x1) * 0.5;
        const MID_Y = (ARENA.y0 + ARENA.y1) * 0.5;
        const SPAWN_P1 = { x: 92, y: MID_Y };
        const SPAWN_P2 = { x: W - 92, y: MID_Y };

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

        const BOSS_MAX_HP = 10;          // Insane Big Robot Boss HP (must die first!)
        const BOSS_RAD = 26;
        const BOSS_SPD = 88;
        const BOSS_BULLET_SPD = 420;
        const BOSS_FIRE_COOLDOWN = 1.02;

        // 7 Symmetrical Solid 3D Tactical Cover Walls (Mirrored Left Blue vs Right Red)
        const WALLS = [
            { id: 'b_top', x: 214, y: 162, w: 30, h: 90, zH: 56, team: 'blue' },
            { id: 'b_bot', x: 214, y: 350, w: 30, h: 90, zH: 56, team: 'blue' },
            { id: 'c_mid', x: MID_X, y: MID_Y, w: 34, h: 94, zH: 62, team: 'mid' },
            { id: 'c_top', x: MID_X, y: 118, w: 94, h: 24, zH: 46, team: 'mid' },
            { id: 'c_bot', x: MID_X, y: 394, w: 94, h: 24, zH: 46, team: 'mid' },
            { id: 'r_top', x: W - 214, y: 162, w: 30, h: 90, zH: 56, team: 'red' },
            { id: 'r_bot', x: W - 214, y: 350, w: 30, h: 90, zH: 56, team: 'red' }
        ];

        // Boss patrol loop through open center lanes (guaranteed clear of all 7 walls)
        const BOSS_WAYPOINTS = [
            { x: MID_X, y: 169 },
            { x: 478, y: MID_Y },
            { x: MID_X, y: 343 },
            { x: 302, y: MID_Y }
        ];

        // Symmetrical wall-free 5-bullet scatter templates (100% equidistant from Host & Guest!)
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
                desc: '⚔️ Normal: 7 shots to KO, unlimited ammo, fair equal Host vs Joiner!'
            },
            hard: {
                label: 'HARD',
                badge: '🔥 HARD',
                desc: '🔥 Hard: Only 5 shots each (7 to KO) — race to steal 5 scattered arena bullets!'
            },
            insane: {
                label: 'INSANE',
                badge: '💀 INSANE',
                desc: '💀 Insane: Hard Mode + BIG ROBOT BOSS shooting BOTH players — kill Boss FIRST!'
            }
        };

        // On-canvas mobile / touch controls + end-screen buttons
        const DPAD_CX = 82, DPAD_CY = H - 80, DPAD_R = 48;
        const FIRE_BTN = { x: W - 74, y: H - 68, r: 44 };
        const REMATCH_BTN = { x: W * 0.5 - 148, y: H * 0.5 + 56, w: 146, h: 42 };
        const LOBBY_BTN = { x: W * 0.5 + 14, y: H * 0.5 + 56, w: 134, h: 42 };

        const myClientId = 'p_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36);
        let bc = null;
        try { if (typeof BroadcastChannel !== 'undefined') bc = new BroadcastChannel('cube4fun_battle_v3'); } catch (_) {}

        // Lobby & Match State
        let uiView = 'home';        // home | host_setup | host_waiting | join_setup | join_waiting | playing
        let role = 'none';          // none | host | guest | bot
        let selectedHostMode = 'normal'; // normal | hard | insane
        let gameMode = 'normal';    // active match mode: normal | hard | insane
        let botDiff = 'easy';       // easy | medium | hard | insane
        let roomCode = '';
        let myName = 'Player';
        let opponentName = 'Rival';
        let userEditedName = false;
        let lastAutoFilledName = '';
        let lastTrackedAccountKey = '';
        let pendingReq = null;      // { id, name, ts }
        let reqHandledId = '';
        let guestReqSeq = 0;
        let activeGuestReqId = '';
        let lastLobbyError = '';
        let wins = readBestScore(BEST_KEY);

        let currentMatchId = '';
        let awardedMatchId = '';
        let guestWantsRematch = false;

        let active = false, paused = false, raf = null, lastTs = 0;
        let pollTimer = null, syncAccum = 0, animT = 0;
        let ammoDropTimer = 0;
        let phaseSeq = 1;           // Increments when Insane Boss dies -> resets PvP ammo phase cleanly
        let lastSeenPhaseSeq = 1;
        let pickupSeq = 0;
        let scatterWave = 0;
        let bossBulletSeq = 0;

        function isAmmoLimitedMode() {
            return gameMode === 'hard' || gameMode === 'insane';
        }

        function isInsaneMode() {
            return gameMode === 'insane';
        }

        function makeFighter(x, y, ang) {
            const startAmmo = isAmmoLimitedMode() ? HARD_START_AMMO : Infinity;
            return {
                x, y, vx: 0, vy: 0, ang,
                hp: MAX_HP, hpTrail: MAX_HP, maxHp: MAX_HP,
                baseAmmo: isAmmoLimitedMode() ? HARD_START_AMMO : 0,
                shotsFired: 0,
                pickupsEarned: 0,
                ammo: startAmmo,
                fireCd: 0, recoil: 0, muzzleT: 0, hitFlash: 0, walkPhase: 0,
                emptyFlash: 0
            };
        }

        function makeBoss() {
            return {
                x: MID_X, y: 169, vx: 0, vy: 0, ang: Math.PI * 0.5,
                hp: BOSS_MAX_HP, hpTrail: BOSS_MAX_HP, maxHp: BOSS_MAX_HP,
                alive: true, fireCd: 1.35, salvoCount: 0, wpIdx: 1,
                recoil: 0, muzzleT: 0, hitFlash: 0, walkPhase: 0
            };
        }

        function isBossAlive() {
            return Boolean(boss && boss.alive && boss.hp > 0);
        }

        let p1 = makeFighter(SPAWN_P1.x, SPAWN_P1.y, 0);
        let p2 = makeFighter(SPAWN_P2.x, SPAWN_P2.y, Math.PI);
        let boss = null;
        let pickups = [];
        let myBullets = [];      // Local client's own live 60 FPS bullets (never overwritten!)
        let remoteBullets = [];  // Peer's synced bullets rendered & advanced smoothly
        let bossBullets = [];    // Insane mode Boss plasma bolts (owner: 3)
        let sparks = [], popups = [], wallHits = [], shells = [];
        let matchWinner = '', matchWinnerRole = '';
        let startBanner = { text: '', life: 0 };

        // Smooth 60 FPS remote target interpolation (fixes host-vs-guest trailing lag!)
        let remoteTarget = { x: 0, y: 0, vx: 0, vy: 0, ang: 0, receivedAt: 0, valid: false };
        let bossTarget = { x: MID_X, y: 169, ang: 0, receivedAt: 0, valid: false };

        // Sequenced symmetric network claims (reset cleanly on EVERY match!)
        let guestHitSeq = 0, lastSeenGuestHitSeq = 0;
        let guestRecentHits = [];
        let guestPickupSeq = 0, lastSeenGuestPickupSeq = 0;
        let guestRecentPickups = [];
        let guestBossSelfHits = [];
        const seenBossHitBids = new Set();       // Guest local dedup for boss bolts
        const appliedGuestBossBids = new Set();  // Host dedup for guest boss hits
        let hostEventSeq = 0, lastSeenHostEventSeq = 0;
        let hostRecentEvents = [];
        let guestWantRematchId = '';
        let myBulletIdSeq = 0;

        // Bot AI state (for Medium/Hard/Insane roaming & flanking)
        let botRoamAngle = 0;
        let botStrafeSign = 1;
        let botStrafeTimer = 0;

        // Input state
        const keys = Object.create(null);
        let dpadPtr = { id: null, dx: 0, dy: 0 };
        let fireHeld = false, firePtrId = null;
        let mouseWorld = { x: MID_X, y: MID_Y, active: false, lastMoveTs: 0 };

        // Ordered non-overlapping Firestore PATCH queue per field
        const cloudWriteQueue = Object.create(null);

        // ---------------------------------------------------------------------
        // Helpers & Ordered Networking (Firestore REST updateMask + BroadcastChannel)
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
                if (force || !userEditedName || isStaleAuto) {
                    inp.value = preferred;
                }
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

        async function flushCloudFieldQueue(qKey) {
            const q = cloudWriteQueue[qKey];
            if (!q || q.busy) return;
            q.busy = true;
            try {
                while (q.pending) {
                    const next = q.pending;
                    q.pending = null;
                    try {
                        const payload = {
                            fields: {
                                [next.fieldName]: { stringValue: JSON.stringify(next.objVal) },
                                updatedAt: { integerValue: String(Date.now()) }
                            }
                        };
                        await fetch(roomDocUrl(next.code, [next.fieldName, 'updatedAt']), {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(payload)
                        });
                    } catch (_) {}
                }
            } finally {
                q.busy = false;
            }
        }

        function writeCloudField(code, fieldName, objVal) {
            writeLocalRoomField(code, fieldName, objVal);
            const qKey = code + '|' + fieldName;
            if (!cloudWriteQueue[qKey]) cloudWriteQueue[qKey] = { busy: false, pending: null };
            cloudWriteQueue[qKey].pending = { code, fieldName, objVal };
            return flushCloudFieldQueue(qKey);
        }

        async function readRoom(code) {
            const local = readLocalRoom(code);
            try {
                const res = await fetch(roomDocUrl(code), { method: 'GET' });
                if (res.ok) {
                    const doc = await res.json();
                    const f = (doc && doc.fields) || {};
                    const parsed = {
                        hostJson: f.hostJson && f.hostJson.stringValue ? JSON.parse(f.hostJson.stringValue) : (local && local.hostJson) || null,
                        guestJson: f.guestJson && f.guestJson.stringValue ? JSON.parse(f.guestJson.stringValue) : (local && local.guestJson) || null,
                        updatedAt: Number((f.updatedAt && f.updatedAt.integerValue) || 0)
                    };
                    if (local && local.hostJson && (!parsed.hostJson || (local.hostJson.ts || 0) > (parsed.hostJson.ts || 0))) {
                        parsed.hostJson = local.hostJson;
                    }
                    if (local && local.guestJson && (!parsed.guestJson || (local.guestJson.ts || 0) > (parsed.guestJson.ts || 0))) {
                        parsed.guestJson = local.guestJson;
                    }
                    return parsed;
                }
            } catch (_) {}
            return local;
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

        // Exact continuous segment-vs-AABB slab intersection across all 7 walls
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
            if (len2 < 1e-6) {
                return Math.hypot(cx - x0, cy - y0) <= rad ? { t: 0, x: x0, y: y0 } : null;
            }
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

        // Exact topological 3D painter sort for Tilted-Arena camera (zero wall overlap bugs!)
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
            if (!isAmmoLimitedMode()) {
                pl.ammo = Infinity;
                return;
            }
            pl.ammo = Math.max(0, pl.baseAmmo + pl.pickupsEarned - pl.shotsFired);
        }

        function resetAmmoForPhase() {
            if (isAmmoLimitedMode()) {
                for (const pl of [p1, p2]) {
                    pl.baseAmmo = HARD_START_AMMO;
                    pl.shotsFired = 0;
                    pl.pickupsEarned = 0;
                    pl.ammo = HARD_START_AMMO;
                }
            } else {
                for (const pl of [p1, p2]) {
                    pl.baseAmmo = 0;
                    pl.shotsFired = 0;
                    pl.pickupsEarned = 0;
                    pl.ammo = Infinity;
                }
            }
        }

        // ---------------------------------------------------------------------
        // HUD & Lobby UI
        // ---------------------------------------------------------------------
        function getHostDisplayName() { return role === 'guest' ? opponentName : myName; }
        function getGuestDisplayName() { return role === 'guest' ? myName : opponentName; }

        function getModeBadgeText() {
            if (role === 'bot') {
                if (botDiff === 'medium') return '🤖 MEDIUM BOT';
                if (botDiff === 'hard') return '🔴 HARD BOT';
                if (botDiff === 'insane') return '💀 INSANE BOT';
                return '🟢 EASY BOT';
            }
            const m = MODE_META[gameMode] || MODE_META.normal;
            if (role === 'host') return `👑 HOST • ${m.label}`;
            if (role === 'guest') return `🤝 GUEST • ${m.label}`;
            return 'LOBBY';
        }

        function updateHud() {
            const me = role === 'guest' ? p2 : p1;
            const foe = role === 'guest' ? p1 : p2;
            const ammoSuffix = (uiView === 'playing' && isAmmoLimitedMode()) ? ` • 🔫${me.ammo}` : '';
            setElText('battle-score', uiView === 'playing' ? `${Math.max(0, me.hp)} / ${MAX_HP}${ammoSuffix}` : `${MAX_HP} / ${MAX_HP}`);
            setElText('battle-stat2', getModeBadgeText());
            setElText('battle-stat3', uiView === 'playing' ? `${Math.max(0, foe.hp)} / ${MAX_HP}` : `${MAX_HP} / ${MAX_HP}`);
            setElText('battle-best', wins);
        }

        function updateHostModeButtonsUI() {
            const modes = ['normal', 'hard', 'insane'];
            for (const m of modes) {
                const btn = document.getElementById('btn-battle-mode-' + m);
                if (btn) {
                    const on = selectedHostMode === m;
                    btn.classList.toggle('active', on);
                    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
                }
            }
            const descEl = document.getElementById('battle-host-mode-desc');
            if (descEl) descEl.textContent = (MODE_META[selectedHostMode] || MODE_META.normal).desc;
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

            updateHostModeButtonsUI();

            const waitModeLbl = document.getElementById('battle-host-wait-mode-label');
            if (waitModeLbl && uiView === 'host_waiting') {
                const m = MODE_META[selectedHostMode] || MODE_META.normal;
                waitModeLbl.textContent = `Room live (${m.badge})! Give this code to the other player:`;
            }

            const codeBadge = document.getElementById('battle-active-code-display');
            if (codeBadge) codeBadge.textContent = roomCode || '----';

            const errEl = document.getElementById('battle-lobby-error');
            if (errEl) {
                errEl.textContent = lastLobbyError;
                errEl.hidden = !lastLobbyError;
            }

            const reqCard = document.getElementById('battle-request-card');
            const reqText = document.getElementById('battle-request-text');
            const reqSub = document.getElementById('battle-request-sub');
            const waitHint = document.getElementById('battle-host-wait-hint');
            if (reqCard) {
                const hasReq = uiView === 'host_waiting' && Boolean(pendingReq);
                reqCard.hidden = !hasReq;
                if (waitHint) waitHint.hidden = hasReq;
                if (hasReq && reqText) {
                    const senderName = cleanPlayerName(pendingReq.name) || 'Player 2';
                    reqText.replaceChildren();
                    reqText.append('🔔 ');
                    const nameBadge = document.createElement('span');
                    nameBadge.className = 'battle-req-player';
                    nameBadge.textContent = `"${senderName}"`;
                    reqText.append(nameBadge, ' has sent a request');
                    if (reqSub) {
                        const m = MODE_META[selectedHostMode] || MODE_META.normal;
                        reqSub.textContent = `Allow ${senderName} to join Room "${roomCode}" (${m.badge})?`;
                    }
                }
            }

            const joinWaitMsg = document.getElementById('battle-join-wait-msg');
            if (joinWaitMsg && uiView === 'join_waiting') {
                const m = MODE_META[gameMode] || MODE_META.normal;
                joinWaitMsg.textContent = lastLobbyError || `⏳ "${myName}" has sent a request to join Room "${roomCode}" (${m.badge})! Waiting for Host to press YES or NO...`;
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

        function recordHostEvent(x, y, kind, dmg, extraText) {
            hostEventSeq++;
            const ev = { id: hostEventSeq, x: Math.round(x), y: Math.round(y), kind, dmg: dmg || 0, text: extraText || '' };
            hostRecentEvents.push(ev);
            if (hostRecentEvents.length > 10) hostRecentEvents.shift();
            playHitVisual(ev);
        }

        function playHitVisual(ev) {
            if (ev.kind === 'wall') {
                spawnSparks(ev.x, ev.y, '#fde047', 6, 21);
                spawnSparks(ev.x, ev.y, '#94a3b8', 4, 21);
                wallHits.push({ x: ev.x, y: ev.y, life: 3.2 });
                if (wallHits.length > 24) wallHits.shift();
                safeSfx('tick');
            } else if (ev.kind === 'p1' || ev.kind === 'p2') {
                const col = ev.kind === 'p1' ? '#38bdf8' : '#ef4444';
                spawnSparks(ev.x, ev.y, col, 12, 24);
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
        // Match Start, Phase Transitions, Packing, Sync & Victory (+200 Coins!)
        // ---------------------------------------------------------------------
        function resetMatchArena(matchId, modeOverride) {
            if (modeOverride) gameMode = sanitizeGameMode(modeOverride);
            currentMatchId = matchId || ('m_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6));
            phaseSeq = 1;
            lastSeenPhaseSeq = 1;
            pickupSeq = 0;
            scatterWave = 0;
            bossBulletSeq = 0;
            ammoDropTimer = 0;

            p1 = makeFighter(SPAWN_P1.x, SPAWN_P1.y, 0);
            p2 = makeFighter(SPAWN_P2.x, SPAWN_P2.y, Math.PI);
            boss = isInsaneMode() ? makeBoss() : null;
            pickups = [];
            myBullets = [];
            remoteBullets = [];
            bossBullets = [];
            sparks = []; popups = []; wallHits = []; shells = [];
            matchWinner = ''; matchWinnerRole = '';
            guestWantsRematch = false;
            guestWantRematchId = '';

            // Reset ALL sequence counters cleanly so rematches/new guests NEVER drop hits or pickups!
            guestHitSeq = 0; lastSeenGuestHitSeq = 0; guestRecentHits = [];
            guestPickupSeq = 0; lastSeenGuestPickupSeq = 0; guestRecentPickups = [];
            guestBossSelfHits = [];
            seenBossHitBids.clear();
            appliedGuestBossBids.clear();
            hostEventSeq = 0; lastSeenHostEventSeq = 0; hostRecentEvents = [];

            remoteTarget = { x: role === 'guest' ? p1.x : p2.x, y: role === 'guest' ? p1.y : p2.y, vx: 0, vy: 0, ang: role === 'guest' ? 0 : Math.PI, receivedAt: performance.now(), valid: false };
            bossTarget = { x: MID_X, y: 169, ang: Math.PI * 0.5, receivedAt: performance.now(), valid: false };

            if (isAmmoLimitedMode() && role !== 'guest') {
                spawnScatteredBullets('');
            }

            if (gameMode === 'insane') {
                startBanner = { text: '💀 INSANE MODE! KILL THE BIG BOSS FIRST • 5 SHOTS + 5 BULLETS!', life: 3.0 };
            } else if (gameMode === 'hard') {
                startBanner = { text: '🔥 HARD MODE! ONLY 5 SHOTS • STEAL THE 5 ARENA BULLETS (7 TO KO)!', life: 2.8 };
            } else {
                startBanner = { text: '⚔️ 7 SHOTS TO KO • HIDE BEHIND WALLS • WIN +200 💰!', life: 2.4 };
            }
        }

        function handleBossDefeatedAuthoritative() {
            if (!boss || !boss.alive) return;
            boss.alive = false;
            boss.hp = 0;
            bossBullets = [];
            phaseSeq++;
            lastSeenPhaseSeq = phaseSeq;
            recordHostEvent(boss.x, boss.y, 'boss_ko', 0);
            resetAmmoForPhase();
            spawnScatteredBullets('💥 BOSS DESTROYED! NOW FIGHT EACH OTHER! • 5 SHOTS + 5 BULLETS!');
            setElText('battle-status', '💥 MEGA ROBOT BOSS DESTROYED! PvP UNLOCKED — grab bullets & get 7 hits to win +200 💰!');
            if (role === 'host') {
                writeCloudField(roomCode, 'hostJson', packHostState());
            }
        }

        function beginBattleArena(asRole, oppName, matchId, modeOverride) {
            role = asRole;
            opponentName = oppName || (asRole === 'bot' ? 'CyberBot' : 'Player');
            if (modeOverride) gameMode = sanitizeGameMode(modeOverride);
            uiView = 'playing';
            lastLobbyError = '';
            pendingReq = null;
            resetMatchArena(matchId, gameMode);
            if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames('battle');
            if (Extra && typeof Extra.pauseAll === 'function') Extra.pauseAll('battle');
            active = true; paused = false;
            fireHeld = false;
            syncLobbyUI();
            const modeTag = (MODE_META[gameMode] || MODE_META.normal).badge;
            setElText('battle-status', `${modeTag} • ${getHostDisplayName()} (Blue) vs ${getGuestDisplayName()} (Red) • 7 shots to KO • Win +${WIN_COINS} 💰!`);
            safeSfx('fanfare');
            if (role === 'host' || role === 'guest') startPolling(105);
            else stopPolling();
            if (role === 'guest') {
                writeCloudField(roomCode, 'guestJson', packGuestState());
            }
            if (raf) cancelAnimationFrame(raf);
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function packHostState() {
            return {
                ts: Date.now(),
                status: matchWinnerRole ? 'finished' : 'playing',
                code: roomCode,
                gameMode: gameMode,
                matchId: currentMatchId,
                phaseSeq: phaseSeq,
                hostId: myClientId,
                hostName: myName,
                guestName: opponentName,
                decision: 'yes',
                reqIdHandled: reqHandledId,
                winnerRole: matchWinnerRole,
                winnerName: matchWinner,
                p1: {
                    x: Math.round(p1.x), y: Math.round(p1.y),
                    vx: Math.round(p1.vx), vy: Math.round(p1.vy),
                    ang: Number(p1.ang.toFixed(2)),
                    hp: p1.hp,
                    ammo: isAmmoLimitedMode() ? p1.ammo : -1,
                    recoil: Number(p1.recoil.toFixed(2)),
                    muzzleT: Number(p1.muzzleT.toFixed(2)),
                    hitFlash: Number(p1.hitFlash.toFixed(2))
                },
                p2Hp: p2.hp,
                p2HitFlash: Number(p2.hitFlash.toFixed(2)),
                p2PickupsEarned: p2.pickupsEarned,
                p2BaseAmmo: p2.baseAmmo,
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
                bossBullets: isBossAlive() ? bossBullets.slice(0, 16).map(b => ({
                    bid: b.bid, x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy)
                })) : [],
                events: hostRecentEvents.slice(-8)
            };
        }

        function packGuestState() {
            return {
                ts: Date.now(),
                req: { id: activeGuestReqId || myClientId, name: myName, ts: Date.now() },
                matchId: currentMatchId,
                phaseSeq: lastSeenPhaseSeq,
                x: Math.round(p2.x),
                y: Math.round(p2.y),
                vx: Math.round(p2.vx),
                vy: Math.round(p2.vy),
                ang: Number(p2.ang.toFixed(2)),
                shotsFired: p2.shotsFired,
                recoil: Number(p2.recoil.toFixed(2)),
                muzzleT: Number(p2.muzzleT.toFixed(2)),
                p2Bullets: myBullets.slice(0, 14).map(b => ({
                    id: b.id, x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy)
                })),
                hitClaims: guestRecentHits.slice(-10),
                pickupClaims: guestRecentPickups.slice(-8),
                bossSelfHits: guestBossSelfHits.slice(-8),
                wantRematchId: guestWantRematchId
            };
        }

        function applyIncomingRoom(room) {
            if (!room) return;
            const h = room.hostJson;
            const g = room.guestJson;

            // 1) Host waiting for a Join Request!
            if (role === 'host' && uiView === 'host_waiting') {
                if (g && g.req && g.req.id && g.req.id !== reqHandledId) {
                    const incomingName = cleanPlayerName(g.req.name) || 'Player 2';
                    if (!pendingReq || pendingReq.id !== g.req.id || pendingReq.name !== incomingName) {
                        pendingReq = { id: g.req.id, name: incomingName, ts: g.req.ts || Date.now() };
                        safeSfx('upgrade');
                        setElText('battle-status', `🔔 "${pendingReq.name}" has sent a request to join Room "${roomCode}"! Press YES or NO!`);
                        if (typeof global.showToast === 'function') {
                            try { global.showToast(`"${pendingReq.name}" has sent a request to join Battle...!`, '🔔'); } catch (_) {}
                        }
                        syncLobbyUI();
                    }
                }
                return;
            }

            // 2) Guest waiting for Host's YES or NO!
            if (role === 'guest' && uiView === 'join_waiting') {
                if (h && h.gameMode) gameMode = sanitizeGameMode(h.gameMode);
                if (h && h.reqIdHandled === activeGuestReqId) {
                    if (h.decision === 'yes' && (h.status === 'playing' || h.status === 'finished')) {
                        beginBattleArena('guest', h.hostName || 'Host', h.matchId, h.gameMode || gameMode);
                        applyIncomingRoom(room);
                    } else if (h.decision === 'no') {
                        lastLobbyError = '❌ Host pressed NO — your join request was declined.';
                        safeSfx('bonk');
                        stopPolling();
                        setElText('battle-status', lastLobbyError);
                        syncLobbyUI();
                    }
                }
                return;
            }

            // 3) Live Match & Rematch Sync!
            if (uiView === 'playing') {
                if (role === 'host' && g) {
                    if (g.wantRematchId && g.wantRematchId === currentMatchId && matchWinnerRole) {
                        guestWantsRematch = true;
                        draw();
                    }
                    if (!matchWinnerRole && (!g.matchId || g.matchId === currentMatchId)) {
                        if (typeof g.x === 'number' && typeof g.y === 'number') {
                            const safePos = resolveWallCollision(g.x, g.y, PLAYER_RAD);
                            remoteTarget = {
                                x: safePos.x,
                                y: safePos.y,
                                vx: Number(g.vx) || 0,
                                vy: Number(g.vy) || 0,
                                ang: typeof g.ang === 'number' ? g.ang : p2.ang,
                                receivedAt: performance.now(),
                                valid: true
                            };
                        }
                        if (typeof g.recoil === 'number') p2.recoil = Math.max(p2.recoil, g.recoil);
                        if (typeof g.muzzleT === 'number') p2.muzzleT = Math.max(p2.muzzleT, g.muzzleT);

                        // Sync Guest's phase-scoped shot counter so p2.ammo stays 100% exact!
                        if (typeof g.shotsFired === 'number' && (!g.phaseSeq || g.phaseSeq === phaseSeq)) {
                            p2.shotsFired = Math.max(p2.shotsFired, Math.floor(g.shotsFired));
                            recomputeFighterAmmo(p2);
                        }

                        // Sync Guest's active visual bullets (so Host sees & dodges them smoothly!)
                        if (Array.isArray(g.p2Bullets)) {
                            remoteBullets = g.p2Bullets.map(b => ({
                                id: b.id, x: b.x, y: b.y, vx: b.vx, vy: b.vy, owner: 2, life: 1.0
                            }));
                        }

                        // Process Guest's pickup claims fairly!
                        if (Array.isArray(g.pickupClaims) && isAmmoLimitedMode()) {
                            for (const pc of g.pickupClaims) {
                                if (pc && pc.seq && pc.seq > lastSeenGuestPickupSeq) {
                                    lastSeenGuestPickupSeq = pc.seq;
                                    const pk = pickups.find(item => item.id === pc.pickupId && item.active);
                                    if (pk) {
                                        pk.active = false;
                                        p2.pickupsEarned++;
                                        recomputeFighterAmmo(p2);
                                        recordHostEvent(pk.x, pk.y, 'pickup', 1);
                                    }
                                }
                            }
                        }

                        // Process Guest's symmetric shooter-side hit claims!
                        let p1KillTs = 0;
                        if (Array.isArray(g.hitClaims)) {
                            for (const hc of g.hitClaims) {
                                if (!hc || !hc.id || hc.id <= lastSeenGuestHitSeq) continue;
                                lastSeenGuestHitSeq = hc.id;
                                if (hc.target === 'boss' && isBossAlive()) {
                                    boss.hp = Math.max(0, boss.hp - BULLET_DMG);
                                    boss.hitFlash = 0.18;
                                    recordHostEvent(boss.x, boss.y, 'boss', BULLET_DMG);
                                    if (boss.hp <= 0) handleBossDefeatedAuthoritative();
                                } else if (hc.target === 'p1') {
                                    if (isBossAlive()) {
                                        recordHostEvent(p1.x, p1.y, 'boss_shield', 0);
                                    } else if (p1.hp > 0) {
                                        p1.hp = Math.max(0, p1.hp - BULLET_DMG);
                                        p1.hitFlash = 0.18;
                                        recordHostEvent(p1.x, p1.y, 'p1', BULLET_DMG);
                                        if (p1.hp <= 0) p1KillTs = hc.ts || Date.now();
                                    }
                                }
                            }
                        }

                        // Process Guest's self-reported Boss plasma bolt hits (symmetric dodge fairness!)
                        if (Array.isArray(g.bossSelfHits) && isBossAlive()) {
                            for (const bh of g.bossSelfHits) {
                                if (!bh || !bh.bid || appliedGuestBossBids.has(bh.bid)) continue;
                                appliedGuestBossBids.add(bh.bid);
                                if (p2.hp > 0) {
                                    p2.hp = Math.max(0, p2.hp - BULLET_DMG);
                                    p2.hitFlash = 0.18;
                                    recordHostEvent(p2.x, p2.y, 'p2', BULLET_DMG);
                                }
                            }
                        }

                        checkMatchElimination(p1KillTs, 0);
                    }
                } else if (role === 'guest' && h) {
                    // Auto-sync Rematch if Host started a brand new matchId!
                    if (h.matchId && h.matchId !== currentMatchId && h.status === 'playing' && !h.winnerRole) {
                        beginBattleArena('guest', h.hostName || opponentName, h.matchId, h.gameMode || gameMode);
                        return;
                    }
                    if (h.gameMode) gameMode = sanitizeGameMode(h.gameMode);

                    // Phase transition sync (e.g. Insane Boss killed -> Phase 2 PvP with 5 shots!)
                    if (typeof h.phaseSeq === 'number' && h.phaseSeq > lastSeenPhaseSeq) {
                        lastSeenPhaseSeq = h.phaseSeq;
                        phaseSeq = h.phaseSeq;
                        p2.baseAmmo = HARD_START_AMMO;
                        p2.shotsFired = 0;
                        p2.pickupsEarned = 0;
                        recomputeFighterAmmo(p2);
                        bossBullets = [];
                        startBanner = { text: '💥 BOSS DESTROYED! NOW FIGHT EACH OTHER! • 5 SHOTS + 5 BULLETS!', life: 3.0 };
                        setElText('battle-status', '💥 MEGA ROBOT BOSS DESTROYED! PvP UNLOCKED — get 7 hits to win +200 💰!');
                    }

                    if (h.p1) {
                        remoteTarget = {
                            x: h.p1.x,
                            y: h.p1.y,
                            vx: Number(h.p1.vx) || 0,
                            vy: Number(h.p1.vy) || 0,
                            ang: h.p1.ang,
                            receivedAt: performance.now(),
                            valid: true
                        };
                        p1.hp = h.p1.hp;
                        if (isAmmoLimitedMode() && typeof h.p1.ammo === 'number' && h.p1.ammo >= 0) p1.ammo = h.p1.ammo;
                        if (typeof h.p1.recoil === 'number') p1.recoil = Math.max(p1.recoil, h.p1.recoil);
                        if (typeof h.p1.muzzleT === 'number') p1.muzzleT = Math.max(p1.muzzleT, h.p1.muzzleT);
                        if (typeof h.p1.hitFlash === 'number') p1.hitFlash = Math.max(p1.hitFlash, h.p1.hitFlash);
                    }
                    if (typeof h.p2Hp === 'number') p2.hp = h.p2Hp;
                    if (typeof h.p2HitFlash === 'number') p2.hitFlash = Math.max(p2.hitFlash, h.p2HitFlash);
                    if (isAmmoLimitedMode() && typeof h.p2PickupsEarned === 'number' && h.phaseSeq === lastSeenPhaseSeq) {
                        p2.baseAmmo = typeof h.p2BaseAmmo === 'number' ? h.p2BaseAmmo : HARD_START_AMMO;
                        p2.pickupsEarned = Math.max(p2.pickupsEarned, h.p2PickupsEarned);
                        recomputeFighterAmmo(p2);
                    }

                    // Sync Host's active visual bullets (NEVER overwrites Guest's own myBullets!)
                    if (Array.isArray(h.p1Bullets)) {
                        remoteBullets = h.p1Bullets.map(b => ({
                            id: b.id, x: b.x, y: b.y, vx: b.vx, vy: b.vy, owner: 1, life: 1.0
                        }));
                    }

                    // Sync Scattered Bullet Pickups
                    if (Array.isArray(h.pickups) && isAmmoLimitedMode()) {
                        const prevMap = new Map(pickups.map(pk => [pk.id, pk]));
                        pickups = h.pickups.map(pk => {
                            const prev = prevMap.get(pk.id);
                            const isActive = Boolean(pk.active) && !(prev && prev.claiming);
                            return {
                                id: pk.id,
                                x: pk.x,
                                y: pk.y,
                                active: isActive,
                                claiming: prev ? prev.claiming : false,
                                pulse: prev ? prev.pulse : (pk.id * 1.1)
                            };
                        });
                    }

                    // Sync Big Robot Boss & Boss plasma bolts
                    if (h.boss) {
                        if (!boss) boss = makeBoss();
                        bossTarget = { x: h.boss.x, y: h.boss.y, ang: h.boss.ang, receivedAt: performance.now(), valid: true };
                        boss.hp = h.boss.hp;
                        boss.maxHp = h.boss.maxHp || BOSS_MAX_HP;
                        boss.alive = Boolean(h.boss.alive);
                        if (typeof h.boss.recoil === 'number') boss.recoil = Math.max(boss.recoil, h.boss.recoil);
                        if (typeof h.boss.muzzleT === 'number') boss.muzzleT = Math.max(boss.muzzleT, h.boss.muzzleT);
                        if (typeof h.boss.hitFlash === 'number') boss.hitFlash = Math.max(boss.hitFlash, h.boss.hitFlash);
                    }
                    if (Array.isArray(h.bossBullets)) {
                        bossBullets = h.bossBullets
                            .filter(b => !seenBossHitBids.has(b.bid))
                            .map(b => ({ bid: b.bid, x: b.x, y: b.y, vx: b.vx, vy: b.vy, owner: 3, life: 1.4 }));
                    }

                    if (Array.isArray(h.events)) {
                        for (const ev of h.events) {
                            if (ev && ev.id && ev.id > lastSeenHostEventSeq) {
                                lastSeenHostEventSeq = ev.id;
                                // Avoid double visual on Guest's own hits against p1/boss which Guest already showed locally
                                if (ev.kind !== 'p1' && ev.kind !== 'boss') {
                                    playHitVisual(ev);
                                }
                            }
                        }
                    }

                    if (h.winnerRole && !matchWinnerRole) {
                        finishMatch(h.winnerRole, h.winnerName || (h.winnerRole === 'host' ? opponentName : myName));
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
                active = false; paused = false; fireHeld = false;
                if (raf) cancelAnimationFrame(raf);
                stopPolling();
                role = 'none'; roomCode = ''; pendingReq = null; reqHandledId = ''; lastLobbyError = '';
                matchWinner = ''; matchWinnerRole = '';
                boss = null; pickups = []; myBullets = []; remoteBullets = []; bossBullets = [];
                uiView = 'home';
                syncNameInputsFromAccount(false);
                setElText('battle-status', '⚔️ Battle... 3D! 7 shots to KO • Host/Join 2P (Normal/Hard/Insane) or Robot Mode (Easy/Medium/Hard/Insane)!');
                syncLobbyUI();
                draw();
            },
            selectHostMode(mode) {
                selectedHostMode = sanitizeGameMode(mode);
                gameMode = selectedHostMode;
                safeSfx('tick');
                updateHostModeButtonsUI();
            },
            openHostSetup() {
                safeAudio();
                syncNameInputsFromAccount(false);
                const nameInp = document.getElementById('battle-name-input');
                myName = resolvePlayerName(nameInp, 'Host');
                if (!isGenericPlayerName(myName)) saveCustomNameIfGuest(myName);
                role = 'host'; lastLobbyError = ''; pendingReq = null; reqHandledId = '';
                gameMode = selectedHostMode;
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
                role = 'host';
                gameMode = selectedHostMode;
                lastLobbyError = '';
                pendingReq = null;
                reqHandledId = '';
                uiView = 'host_waiting';
                try { localStorage.removeItem(LOCAL_PREFIX + roomCode); } catch (_) {}
                await writeCloudField(roomCode, 'guestJson', { req: null, ts: Date.now() });
                await writeCloudField(roomCode, 'hostJson', {
                    ts: Date.now(),
                    status: 'waiting',
                    code: roomCode,
                    gameMode: selectedHostMode,
                    matchId: '',
                    hostId: myClientId,
                    hostName: myName,
                    decision: '',
                    reqIdHandled: ''
                });
                safeSfx('score');
                const m = MODE_META[selectedHostMode] || MODE_META.normal;
                setElText('battle-status', `📡 Room "${roomCode}" (${m.badge}) is LIVE! Waiting for a player to join...`);
                syncLobbyUI();
                startPolling(350);
            },
            openJoinSetup() {
                safeAudio();
                syncNameInputsFromAccount(false);
                const homeNameInp = document.getElementById('battle-name-input');
                const joinNameInp = document.getElementById('battle-join-name-input');
                const resolved = resolvePlayerName(homeNameInp, '');
                if (joinNameInp) joinNameInp.value = resolved;
                myName = resolved || 'Player 2';
                role = 'guest'; lastLobbyError = '';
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
                    lastLobbyError = '⚠️ Please type your player name first so the Host knows who sent the request!';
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
                const existing = await readRoom(roomCode);
                if (!existing || !existing.hostJson || existing.hostJson.code !== roomCode) {
                    lastLobbyError = `❌ Room "${roomCode}" not found! Ask the Host to press "Set Code" first.`;
                    safeSfx('bonk');
                    syncLobbyUI();
                    return;
                }
                gameMode = sanitizeGameMode(existing.hostJson.gameMode);
                uiView = 'join_waiting';
                activeGuestReqId = myClientId + '_' + (++guestReqSeq) + '_' + Date.now().toString(36);
                syncLobbyUI();
                await writeCloudField(roomCode, 'guestJson', {
                    ts: Date.now(),
                    req: { id: activeGuestReqId, name: myName, ts: Date.now() },
                    matchId: '',
                    x: SPAWN_P2.x, y: SPAWN_P2.y, vx: 0, vy: 0, ang: Math.PI,
                    p2Bullets: [], hitClaims: [], pickupClaims: [], bossSelfHits: []
                });
                safeSfx('score');
                const m = MODE_META[gameMode] || MODE_META.normal;
                setElText('battle-status', `⏳ "${myName}" requested to join Room "${roomCode}" (${m.badge})! Waiting for Host...`);
                startPolling(350);
            },
            async acceptJoin() {
                if (role !== 'host' || !pendingReq) return;
                safeAudio();
                const req = pendingReq;
                reqHandledId = req.id;
                opponentName = req.name;
                pendingReq = null;
                beginBattleArena('host', opponentName, '', selectedHostMode);
                await writeCloudField(roomCode, 'hostJson', packHostState());
            },
            async declineJoin() {
                if (role !== 'host' || !pendingReq) return;
                safeAudio();
                const req = pendingReq;
                reqHandledId = req.id;
                pendingReq = null;
                await writeCloudField(roomCode, 'hostJson', {
                    ts: Date.now(),
                    status: 'waiting',
                    code: roomCode,
                    gameMode: selectedHostMode,
                    matchId: '',
                    hostId: myClientId,
                    hostName: myName,
                    decision: 'no',
                    reqIdHandled: req.id
                });
                safeSfx('bonk');
                setElText('battle-status', `❌ Declined "${req.name}". Still waiting in Room "${roomCode}" for another player...`);
                syncLobbyUI();
            },
            startSoloBot(difficulty) {
                safeAudio();
                const diff = (difficulty === 'medium' || difficulty === 'hard' || difficulty === 'insane') ? difficulty : 'easy';
                botDiff = diff;
                const mode = diff === 'hard' ? 'hard' : (diff === 'insane' ? 'insane' : 'normal');
                const botNames = {
                    easy: 'EasyBot',
                    medium: 'MediumBot',
                    hard: 'HardBot',
                    insane: 'InsaneBot'
                };
                syncNameInputsFromAccount(false);
                const nameInp = document.getElementById('battle-name-input');
                myName = resolvePlayerName(nameInp, 'Player');
                if (!isGenericPlayerName(myName)) saveCustomNameIfGuest(myName);
                roomCode = 'BOT';
                beginBattleArena('bot', botNames[diff], '', mode);
            },
            rematch() {
                if (role === 'bot') {
                    BattleActions.startSoloBot(botDiff);
                } else if (role === 'host') {
                    beginBattleArena('host', opponentName, '', gameMode);
                    writeCloudField(roomCode, 'hostJson', packHostState());
                } else if (role === 'guest') {
                    guestWantRematchId = currentMatchId;
                    writeCloudField(roomCode, 'guestJson', packGuestState());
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
        function spawnLocalBullet(shooter, ownerNum, ang, targetArr) {
            const prevAng = shooter.ang;
            shooter.ang = ang;
            const muz = getGunMuzzle(shooter);
            shooter.ang = prevAng;
            const muzzleWall = raySegmentWallHit(shooter.x, shooter.y, muz.x, muz.y, 2);
            if (muzzleWall) {
                if (role === 'host' || role === 'bot') recordHostEvent(muzzleWall.x, muzzleWall.y, 'wall', 0);
                else playHitVisual({ x: muzzleWall.x, y: muzzleWall.y, kind: 'wall' });
                return false;
            }
            targetArr.push({
                id: ++myBulletIdSeq,
                x: muz.x, y: muz.y,
                vx: Math.cos(ang) * BULLET_SPD,
                vy: Math.sin(ang) * BULLET_SPD,
                owner: ownerNum,
                life: 1.8
            });
            safeSfx('laser');
            return true;
        }

        function fireMine(forcedAng) {
            if (!active || paused || matchWinnerRole) return;
            const me = role === 'guest' ? p2 : p1;
            const foe = role === 'guest' ? p1 : p2;
            if (me.fireCd > 0) return;

            // Enforce Hard / Insane 5-shot ammo pool!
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
                ang = Math.atan2(foe.y - me.y, foe.x - me.x);
            }
            me.ang = ang;
            me.recoil = 1.0;
            me.muzzleT = 0.085;
            spawnShell(me);

            if (isAmmoLimitedMode()) {
                me.shotsFired++;
                recomputeFighterAmmo(me);
            }

            const ownerNum = role === 'guest' ? 2 : 1;
            spawnLocalBullet(me, ownerNum, ang, myBullets);

            // Instant broadcast for both Host AND Guest -> identical 0ms responsiveness!
            if (role === 'guest') {
                writeCloudField(roomCode, 'guestJson', packGuestState());
            } else if (role === 'host') {
                writeCloudField(roomCode, 'hostJson', packHostState());
            }
            updateHud();
        }

        function checkMatchElimination(p1KillTs, p2KillTs) {
            if (matchWinnerRole) return false;
            if (p1.hp > 0 && p2.hp > 0) return false;
            let wRole = '';
            if (p2.hp <= 0 && p1.hp > 0) {
                wRole = 'host';
            } else if (p1.hp <= 0 && p2.hp > 0) {
                wRole = (role === 'bot') ? 'bot' : 'guest';
            } else {
                // Rare simultaneous KO: earliest kill timestamp wins fairly
                wRole = (p1KillTs > 0 && (p2KillTs === 0 || p1KillTs < p2KillTs))
                    ? ((role === 'bot') ? 'bot' : 'guest')
                    : 'host';
            }
            const wName = wRole === 'host' ? getHostDisplayName() : getGuestDisplayName();
            matchWinnerRole = wRole;
            matchWinner = wName;
            if (role === 'host') {
                writeCloudField(roomCode, 'hostJson', packHostState());
            }
            finishMatch(wRole, wName);
            return true;
        }

        function finishMatch(winnerRole, winnerName) {
            matchWinnerRole = winnerRole;
            matchWinner = winnerName;
            active = false;
            fireHeld = false;
            if (raf) cancelAnimationFrame(raf);

            const iWon = (role === 'guest') ? (winnerRole === 'guest') : (winnerRole === 'host');
            const loserName = (winnerRole === 'host') ? getGuestDisplayName() : getHostDisplayName();
            const defeated = (winnerRole === 'host') ? p2 : p1;
            spawnSparks(defeated.x, defeated.y, winnerRole === 'host' ? '#ef4444' : '#38bdf8', 26, 22);
            spawnSparks(defeated.x, defeated.y, '#fde047', 16, 26);

            if (iWon) {
                if (awardedMatchId !== currentMatchId) {
                    awardedMatchId = currentMatchId;
                    wins++;
                    saveBestScore(BEST_KEY, wins, 'battle-best');
                    safeCoins(WIN_COINS, 'Battle... Winner!', 'battle', false);
                }
                safeConfetti(45);
                safeSfx('fanfare');
                setElText('battle-status', `🏆 YOU WIN! Eliminated ${loserName} and earned +${WIN_COINS} 💰 Coins!`);
            } else {
                safeSfx('crash');
                setElText('battle-status', `💀 ${winnerName} WINS! Winner earned +${WIN_COINS} 💰 Coins. Press Rematch!`);
            }
            updateHud();
            draw();
        }

        // ---------------------------------------------------------------------
        // Big Robot Boss AI (Insane Mode — shoots at BOTH players!)
        // ---------------------------------------------------------------------
        function spawnBossBolt(ang, sideSign) {
            const fx = Math.cos(ang), fy = Math.sin(ang);
            const sx = -fy * (16 * sideSign), sy = fx * (16 * sideSign);
            const mx = boss.x + sx + fx * 26;
            const my = boss.y + sy + fy * 26;
            const muzzleWall = raySegmentWallHit(boss.x, boss.y, mx, my, 2);
            if (muzzleWall) {
                recordHostEvent(muzzleWall.x, muzzleWall.y, 'wall', 0);
                return;
            }
            bossBullets.push({
                bid: ++bossBulletSeq,
                x: mx, y: my,
                vx: fx * BOSS_BULLET_SPD,
                vy: fy * BOSS_BULLET_SPD,
                owner: 3,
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

            // Host & Bot authoritative Boss patrol + twin-cannon shooting at BOTH players!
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

            // Aim toward next target player
            const nextTarget = (boss.salvoCount % 2 === 0) ? p1 : p2;
            boss.ang = Math.atan2(nextTarget.y - boss.y, nextTarget.x - boss.x);

            if (boss.fireCd <= 0) {
                boss.fireCd = BOSS_FIRE_COOLDOWN;
                boss.salvoCount++;
                boss.recoil = 1.0;
                boss.muzzleT = 0.11;

                const angP1 = Math.atan2(p1.y - boss.y, p1.x - boss.x);
                const angP2 = Math.atan2(p2.y - boss.y, p2.x - boss.x);

                if (boss.salvoCount % 3 === 0) {
                    // Dual-target barrage: fires at BOTH players simultaneously!
                    spawnBossBolt(angP1 + (Math.random() - 0.5) * 0.06, -1);
                    spawnBossBolt(angP2 + (Math.random() - 0.5) * 0.06, 1);
                } else {
                    // Alternating focus between P1 and P2 (prefers clear LOS if one is hidden, otherwise strict alternation)
                    const los1 = !getShieldingWall(boss.x, boss.y, p1.x, p1.y);
                    const los2 = !getShieldingWall(boss.x, boss.y, p2.x, p2.y);
                    let shootP1 = (boss.salvoCount % 2 === 1);
                    if (shootP1 && !los1 && los2) shootP1 = false;
                    else if (!shootP1 && !los2 && los1) shootP1 = true;
                    const aimA = shootP1 ? angP1 : angP2;
                    boss.ang = aimA;
                    spawnBossBolt(aimA + (Math.random() - 0.5) * 0.06, shootP1 ? -1 : 1);
                }
            }
        }

        // ---------------------------------------------------------------------
        // Smart Robot Mode AI (Easy / Medium / Hard / Insane)
        // ---------------------------------------------------------------------
        function updateBotAI(dt) {
            botStrafeTimer -= dt;
            if (botStrafeTimer <= 0) {
                botStrafeTimer = 1.2 + Math.random() * 1.4;
                botStrafeSign = Math.random() < 0.5 ? -1 : 1;
            }
            botRoamAngle += dt * 1.15;

            const isEasy = botDiff === 'easy';
            const isMedium = botDiff === 'medium';
            const isHard = botDiff === 'hard';
            const isInsane = botDiff === 'insane';

            // Target selection: in Insane mode while Boss is alive, shoot Boss first!
            const combatTarget = (isInsane && isBossAlive()) ? boss : p1;
            const blocked = Boolean(getShieldingWall(combatTarget.x, combatTarget.y, p2.x, p2.y));

            if (isEasy) {
                // Classic Easy Bot: stays on its Red side!
                let targetX = W - 135;
                let targetY = MID_Y + Math.sin(animT * 1.45) * 145;
                if (p2.hp <= 3 && Math.sin(animT * 2.2) > -0.1) {
                    const shelter = p1.y < MID_Y ? WALLS[5] : WALLS[6];
                    targetX = shelter.x + 38;
                    targetY = shelter.y;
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
                    const spread = (Math.random() - 0.5) * 0.12;
                    spawnLocalBullet(p2, 2, p2.ang + spread, remoteBullets);
                }
                return;
            }

            // MEDIUM, HARD, INSANE: Can step out from its side across the ENTIRE arena & is stronger!
            const botSpeed = isMedium ? 204 : 214;
            const botFireCd = isMedium ? 0.38 : 0.35;
            const botSpread = isMedium ? 0.042 : 0.032;

            // 1) In Hard / Insane mode, actively hunt & steal scattered arena bullets before the player!
            let desiredX = combatTarget.x;
            let desiredY = combatTarget.y;
            let chasingPickup = false;

            if (isAmmoLimitedMode()) {
                recomputeFighterAmmo(p2);
                const activePks = pickups.filter(pk => pk.active);
                if (activePks.length > 0 && (p2.ammo <= 2 || (p2.ammo < MAX_HP && activePks.length > 0))) {
                    // Pick closest active pickup (extra priority when empty or player is close to stealing it!)
                    let bestPk = null, bestScore = Infinity;
                    for (const pk of activePks) {
                        const dBot = Math.hypot(pk.x - p2.x, pk.y - p2.y);
                        const dPl = Math.hypot(pk.x - p1.x, pk.y - p1.y);
                        const urgency = (p2.ammo === 0) ? 0.55 : (dPl < dBot + 70 ? 0.78 : 1.0);
                        const sc = dBot * urgency;
                        if (sc < bestScore) { bestScore = sc; bestPk = pk; }
                    }
                    if (bestPk && (p2.ammo <= 1 || bestScore < 320)) {
                        desiredX = bestPk.x;
                        desiredY = bestPk.y;
                        chasingPickup = true;
                    }
                }
            }

            if (!chasingPickup) {
                const distToTarget = Math.hypot(combatTarget.x - p2.x, combatTarget.y - p2.y);
                if (blocked) {
                    // Flank aggressively around cover walls — crossing right into Blue side!
                    const flankAng = Math.atan2(combatTarget.y - p2.y, combatTarget.x - p2.x) + botStrafeSign * 0.92;
                    desiredX = p2.x + Math.cos(flankAng) * 140;
                    desiredY = p2.y + Math.sin(flankAng) * 140;
                    // Nudge vertically past center cover if directly behind a wall
                    if (Math.abs(desiredX - p2.x) < 25) desiredY += botStrafeSign * 90;
                } else if (distToTarget > 230) {
                    // Advance across the midline into player's side while strafing!
                    const toAng = Math.atan2(combatTarget.y - p2.y, combatTarget.x - p2.x);
                    const strafeAng = toAng + botStrafeSign * 0.42;
                    desiredX = p2.x + Math.cos(strafeAng) * 150;
                    desiredY = p2.y + Math.sin(strafeAng) * 150;
                } else if (distToTarget < 110) {
                    // Maintain smart tactical skirmish spacing
                    const awayAng = Math.atan2(p2.y - combatTarget.y, p2.x - combatTarget.x) + botStrafeSign * 0.55;
                    desiredX = p2.x + Math.cos(awayAng) * 120;
                    desiredY = p2.y + Math.sin(awayAng) * 120;
                } else {
                    // Dynamic strafe circle around target across whole arena
                    const orbitAng = Math.atan2(combatTarget.y - p2.y, combatTarget.x - p2.x) + botStrafeSign * (Math.PI * 0.48);
                    desiredX = p2.x + Math.cos(orbitAng) * 120;
                    desiredY = p2.y + Math.sin(orbitAng) * 120;
                }
            }

            // 2) Active Bullet Dodging (sidesteps incoming player & boss shots!)
            let dodgeX = 0, dodgeY = 0;
            const threats = myBullets.concat(bossBullets);
            for (const b of threats) {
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
            mvX = mvX / mvL + dodgeX;
            mvY = mvY / mvL + dodgeY;
            const finL = Math.hypot(mvX, mvY);
            if (finL > 0.05) {
                const nx = p2.x + (mvX / finL) * botSpeed * dt;
                const ny = p2.y + (mvY / finL) * botSpeed * dt;
                const bm = resolveWallCollision(nx, ny, PLAYER_RAD);
                const moved = Math.hypot(bm.x - p2.x, bm.y - p2.y);
                p2.vx = (bm.x - p2.x) / dt;
                p2.vy = (bm.y - p2.y) / dt;
                p2.x = bm.x; p2.y = bm.y;
                if (moved > 0.3) p2.walkPhase += moved * 0.14;
                // If wedged on a wall, flip strafe side immediately
                if (moved < botSpeed * dt * 0.25) botStrafeSign *= -1;
            }

            // 3) Predictive lead aiming & disciplined firing (never wastes limited ammo into walls!)
            const tDist = Math.hypot(combatTarget.x - p2.x, combatTarget.y - p2.y);
            const leadT = Math.min(0.28, tDist / BULLET_SPD);
            const leadX = combatTarget.x + (combatTarget.vx || 0) * leadT * 0.65;
            const leadY = combatTarget.y + (combatTarget.vy || 0) * leadT * 0.65;
            p2.ang = Math.atan2(leadY - p2.y, leadX - p2.x);

            const canFireAmmo = !isAmmoLimitedMode() || p2.ammo > 0;
            if (p2.fireCd <= 0 && !blocked && canFireAmmo) {
                const aimAng = p2.ang + (Math.random() - 0.5) * botSpread;
                // Verify shot won't immediately hit a wall right in front of muzzle
                const testMuz = getGunMuzzle(p2);
                if (!raySegmentWallHit(p2.x, p2.y, testMuz.x, testMuz.y, 2)) {
                    p2.fireCd = botFireCd;
                    p2.recoil = 1.0; p2.muzzleT = 0.085;
                    spawnShell(p2);
                    if (isAmmoLimitedMode()) {
                        p2.shotsFired++;
                        recomputeFighterAmmo(p2);
                    }
                    spawnLocalBullet(p2, 2, aimAng, remoteBullets);
                }
            }
        }

        // ---------------------------------------------------------------------
        // Simulation Tick
        // ---------------------------------------------------------------------
        function update(dt) {
            animT += dt;
            if (startBanner.life > 0) startBanner.life = Math.max(0, startBanner.life - dt);

            for (const pl of [p1, p2]) {
                if (pl.fireCd > 0) pl.fireCd = Math.max(0, pl.fireCd - dt);
                if (pl.recoil > 0) pl.recoil = Math.max(0, pl.recoil - dt * 6.5);
                if (pl.muzzleT > 0) pl.muzzleT = Math.max(0, pl.muzzleT - dt);
                if (pl.hitFlash > 0) pl.hitFlash = Math.max(0, pl.hitFlash - dt);
                if (pl.emptyFlash > 0) pl.emptyFlash = Math.max(0, pl.emptyFlash - dt);
                if (pl.hpTrail > pl.hp) pl.hpTrail = Math.max(pl.hp, pl.hpTrail - dt * 3.8);
                else pl.hpTrail = pl.hp;
            }

            // Local player movement (WASD / Arrows / D-Pad — IDENTICAL speed for Host & Guest!)
            let mx = 0, my = 0;
            if (keys.KeyD || keys.ArrowRight) mx += 1;
            if (keys.KeyA || keys.ArrowLeft) mx -= 1;
            if (keys.KeyS || keys.ArrowDown) my += 1;
            if (keys.KeyW || keys.ArrowUp) my -= 1;
            if (dpadPtr.id !== null) { mx += dpadPtr.dx; my += dpadPtr.dy; }

            const me = role === 'guest' ? p2 : p1;
            const foe = role === 'guest' ? p1 : p2;
            const ml = Math.hypot(mx, my);
            if (ml > 0.05) {
                const nx = me.x + (mx / Math.max(1, ml)) * PLAYER_SPD * dt;
                const ny = me.y + (my / Math.max(1, ml)) * PLAYER_SPD * dt;
                const mv = resolveWallCollision(nx, ny, PLAYER_RAD);
                const moved = Math.hypot(mv.x - me.x, mv.y - me.y);
                me.vx = (mv.x - me.x) / dt;
                me.vy = (mv.y - me.y) / dt;
                me.x = mv.x; me.y = mv.y;
                if (moved > 0.3) me.walkPhase += moved * 0.14;
            } else {
                me.vx = 0; me.vy = 0;
            }

            // Smooth 60 FPS tracking of remote opponent in 2P (zero sluggish multi-poll lag!)
            if ((role === 'host' || role === 'guest') && remoteTarget.valid) {
                const extrap = Math.min(0.065, Math.max(0, (performance.now() - remoteTarget.receivedAt) / 1000));
                const pred = resolveWallCollision(
                    remoteTarget.x + remoteTarget.vx * extrap,
                    remoteTarget.y + remoteTarget.vy * extrap,
                    PLAYER_RAD
                );
                const alpha = 1 - Math.exp(-22 * dt);
                const prevX = foe.x, prevY = foe.y;
                foe.x += (pred.x - foe.x) * alpha;
                foe.y += (pred.y - foe.y) * alpha;
                foe.vx = remoteTarget.vx;
                foe.vy = remoteTarget.vy;
                foe.ang = remoteTarget.ang;
                const stepDist = Math.hypot(foe.x - prevX, foe.y - prevY);
                if (stepDist > 0.3) foe.walkPhase += stepDist * 0.14;
            }

            // Smooth Aiming: mouse cursor on PC, Boss/opponent auto-track on touch/keyboard
            if (mouseWorld.active && (performance.now() - mouseWorld.lastMoveTs) < 8000) {
                me.ang = Math.atan2(mouseWorld.y - me.y, mouseWorld.x - me.x);
            } else if (isBossAlive()) {
                me.ang = Math.atan2(boss.y - me.y, boss.x - me.x);
            } else {
                me.ang = Math.atan2(foe.y - me.y, foe.x - me.x);
            }

            if (keys.Space || fireHeld) fireMine();

            // Update Robot AI (solo Bot mode)
            if (role === 'bot') {
                updateBotAI(dt);
            }

            // Update Big Robot Boss (Insane mode)
            if (boss) {
                updateBoss(dt);
            }

            // Update Scattered Arena Bullet Pickups (Hard & Insane modes!)
            if (isAmmoLimitedMode()) {
                let anyActive = false;
                for (const pk of pickups) {
                    pk.pulse += dt * 4.2;
                    if (!pk.active) continue;
                    anyActive = true;

                    if (role === 'host' || role === 'bot') {
                        const d1 = Math.hypot(p1.x - pk.x, p1.y - pk.y);
                        const d2 = Math.hypot(p2.x - pk.x, p2.y - pk.y);
                        const hit1 = d1 <= PLAYER_RAD + PICKUP_RAD;
                        const hit2 = d2 <= PLAYER_RAD + PICKUP_RAD;
                        if (hit1 || hit2) {
                            // Fair distance tie-breaker if both touch on the same tick!
                            const picker = (hit1 && (!hit2 || d1 <= d2)) ? p1 : p2;
                            pk.active = false;
                            picker.pickupsEarned++;
                            recomputeFighterAmmo(picker);
                            recordHostEvent(pk.x, pk.y, 'pickup', 1);
                            if (role === 'host') writeCloudField(roomCode, 'hostJson', packHostState());
                        }
                    } else if (role === 'guest') {
                        // Guest claims pickup immediately on contact with zero lag!
                        if (!pk.claiming && Math.hypot(p2.x - pk.x, p2.y - pk.y) <= PLAYER_RAD + PICKUP_RAD) {
                            pk.claiming = true;
                            pk.active = false;
                            guestPickupSeq++;
                            guestRecentPickups.push({ seq: guestPickupSeq, pickupId: pk.id, ts: Date.now() });
                            if (guestRecentPickups.length > 8) guestRecentPickups.shift();
                            playHitVisual({ x: pk.x, y: pk.y, kind: 'pickup' });
                            writeCloudField(roomCode, 'guestJson', packGuestState());
                        }
                    }
                }

                // Anti-deadlock safeguard: ONLY if ALL 5 scattered bullets are gone AND both players have 0 ammo
                // AND no player bullets are still flying -> scatter 5 fresh bullets so matches never freeze!
                if ((role === 'host' || role === 'bot') && !anyActive) {
                    recomputeFighterAmmo(p1);
                    recomputeFighterAmmo(p2);
                    const totalAmmo = p1.ammo + p2.ammo;
                    const playerShotsFlying = myBullets.length + remoteBullets.length;
                    if (totalAmmo <= 0 && playerShotsFlying === 0) {
                        ammoDropTimer += dt;
                        const waitSec = isBossAlive() ? 0.9 : 1.25;
                        if (ammoDropTimer >= waitSec) {
                            spawnScatteredBullets('⚡ AMMO DROP! 5 NEW BULLETS SCATTERED AROUND ARENA!');
                            if (role === 'host') writeCloudField(roomCode, 'hostJson', packHostState());
                        }
                    } else {
                        ammoDropTimer = 0;
                    }
                }
            }

            // -----------------------------------------------------------------
            // 1) LOCAL PLAYER'S OWN BULLETS (`myBullets`) — 60 FPS Symmetric Hit Detection!
            // -----------------------------------------------------------------
            let p2KillTs = 0;
            for (let i = myBullets.length - 1; i >= 0; i--) {
                const b = myBullets[i];
                const oldX = b.x, oldY = b.y;
                b.life -= dt;
                b.x += b.vx * dt;
                b.y += b.vy * dt;

                const wallHit = raySegmentWallHit(oldX, oldY, b.x, b.y, 3);
                const outOfBounds = b.x < ARENA.x0 || b.x > ARENA.x1 || b.y < ARENA.y0 || b.y > ARENA.y1;
                const bossHit = isBossAlive() ? raySegmentCircleHit(oldX, oldY, b.x, b.y, boss.x, boss.y, BOSS_RAD + 4) : null;
                const foeHit = raySegmentCircleHit(oldX, oldY, b.x, b.y, foe.x, foe.y, PLAYER_RAD + 5);

                // Earliest hit along the continuous ray wins (walls ALWAYS shield you!)
                let firstKind = '', firstT = 2, hitPt = null;
                if (wallHit && wallHit.t < firstT) { firstT = wallHit.t; firstKind = 'wall'; hitPt = wallHit; }
                if (bossHit && bossHit.t < firstT) { firstT = bossHit.t; firstKind = 'boss'; hitPt = bossHit; }
                if (foeHit && foeHit.t < firstT) { firstT = foeHit.t; firstKind = 'foe'; hitPt = foeHit; }

                if (firstKind === 'wall') {
                    if (role === 'host' || role === 'bot') recordHostEvent(hitPt.x, hitPt.y, 'wall', 0);
                    else playHitVisual({ x: hitPt.x, y: hitPt.y, kind: 'wall' });
                    myBullets.splice(i, 1);
                    continue;
                }

                if (firstKind === 'boss') {
                    myBullets.splice(i, 1);
                    if (role === 'host' || role === 'bot') {
                        boss.hp = Math.max(0, boss.hp - BULLET_DMG);
                        boss.hitFlash = 0.18;
                        recordHostEvent(boss.x, boss.y, 'boss', BULLET_DMG);
                        if (boss.hp <= 0) handleBossDefeatedAuthoritative();
                    } else {
                        // Guest reports Boss hit immediately to Host + instant crisp local feedback!
                        guestHitSeq++;
                        guestRecentHits.push({ id: guestHitSeq, target: 'boss', dmg: BULLET_DMG, x: Math.round(boss.x), y: Math.round(boss.y), ts: Date.now() });
                        if (guestRecentHits.length > 10) guestRecentHits.shift();
                        boss.hitFlash = 0.18;
                        playHitVisual({ x: boss.x, y: boss.y, kind: 'boss', dmg: BULLET_DMG });
                        writeCloudField(roomCode, 'guestJson', packGuestState());
                    }
                    continue;
                }

                if (firstKind === 'foe') {
                    myBullets.splice(i, 1);
                    if (isBossAlive()) {
                        // Insane Mode Phase 1: PvP damage is LOCKED until Boss dies!
                        if (role === 'host' || role === 'bot') recordHostEvent(foe.x, foe.y, 'boss_shield', 0);
                        else playHitVisual({ x: foe.x, y: foe.y, kind: 'boss_shield' });
                        continue;
                    }
                    if (role === 'host' || role === 'bot') {
                        p2.hp = Math.max(0, p2.hp - BULLET_DMG);
                        p2.hitFlash = 0.18;
                        recordHostEvent(p2.x, p2.y, 'p2', BULLET_DMG);
                        if (p2.hp <= 0) p2KillTs = Date.now();
                    } else {
                        // Guest registers its own clean 0ms hit on Host (p1) & sends immediately!
                        guestHitSeq++;
                        guestRecentHits.push({ id: guestHitSeq, target: 'p1', dmg: BULLET_DMG, x: Math.round(p1.x), y: Math.round(p1.y), ts: Date.now() });
                        if (guestRecentHits.length > 10) guestRecentHits.shift();
                        p1.hitFlash = 0.18;
                        playHitVisual({ x: p1.x, y: p1.y, kind: 'p1', dmg: BULLET_DMG });
                        writeCloudField(roomCode, 'guestJson', packGuestState());
                    }
                    continue;
                }

                if (b.life <= 0 || outOfBounds) {
                    if (outOfBounds) {
                        const cx = Math.max(ARENA.x0, Math.min(ARENA.x1, b.x));
                        const cy = Math.max(ARENA.y0, Math.min(ARENA.y1, b.y));
                        if (role === 'host' || role === 'bot') recordHostEvent(cx, cy, 'wall', 0);
                        else playHitVisual({ x: cx, y: cy, kind: 'wall' });
                    }
                    myBullets.splice(i, 1);
                }
            }

            // -----------------------------------------------------------------
            // 2) OPPONENT'S BULLETS (`remoteBullets`) — Bot authoritative; 2P visual dodge preview
            // -----------------------------------------------------------------
            let p1KillTs = 0;
            for (let i = remoteBullets.length - 1; i >= 0; i--) {
                const b = remoteBullets[i];
                const oldX = b.x, oldY = b.y;
                b.life -= dt;
                b.x += b.vx * dt;
                b.y += b.vy * dt;

                const wallHit = raySegmentWallHit(oldX, oldY, b.x, b.y, 3);
                const outOfBounds = b.x < ARENA.x0 || b.x > ARENA.x1 || b.y < ARENA.y0 || b.y > ARENA.y1;

                if (role === 'bot') {
                    // Bot bullets hit Boss (while alive) OR P1 (once Boss dead)!
                    const bossHit = isBossAlive() ? raySegmentCircleHit(oldX, oldY, b.x, b.y, boss.x, boss.y, BOSS_RAD + 4) : null;
                    const p1Hit = raySegmentCircleHit(oldX, oldY, b.x, b.y, p1.x, p1.y, PLAYER_RAD + 5);
                    let firstKind = '', firstT = 2, hitPt = null;
                    if (wallHit && wallHit.t < firstT) { firstT = wallHit.t; firstKind = 'wall'; hitPt = wallHit; }
                    if (bossHit && bossHit.t < firstT) { firstT = bossHit.t; firstKind = 'boss'; hitPt = bossHit; }
                    if (p1Hit && p1Hit.t < firstT) { firstT = p1Hit.t; firstKind = 'p1'; hitPt = p1Hit; }

                    if (firstKind === 'wall') {
                        recordHostEvent(hitPt.x, hitPt.y, 'wall', 0);
                        remoteBullets.splice(i, 1);
                        continue;
                    }
                    if (firstKind === 'boss') {
                        remoteBullets.splice(i, 1);
                        boss.hp = Math.max(0, boss.hp - BULLET_DMG);
                        boss.hitFlash = 0.18;
                        recordHostEvent(boss.x, boss.y, 'boss', BULLET_DMG);
                        if (boss.hp <= 0) handleBossDefeatedAuthoritative();
                        continue;
                    }
                    if (firstKind === 'p1') {
                        remoteBullets.splice(i, 1);
                        if (isBossAlive()) {
                            recordHostEvent(p1.x, p1.y, 'boss_shield', 0);
                            continue;
                        }
                        p1.hp = Math.max(0, p1.hp - BULLET_DMG);
                        p1.hitFlash = 0.18;
                        recordHostEvent(p1.x, p1.y, 'p1', BULLET_DMG);
                        if (p1.hp <= 0) p1KillTs = Date.now();
                        continue;
                    }
                } else if (wallHit) {
                    remoteBullets.splice(i, 1);
                    continue;
                }

                if (b.life <= 0 || outOfBounds) {
                    remoteBullets.splice(i, 1);
                }
            }

            // -----------------------------------------------------------------
            // 3) INSANE BIG ROBOT BOSS PLASMA BOLTS (`bossBullets`)
            //    Symmetric dodge fairness: Host checks P1 locally, Guest checks P2 locally!
            // -----------------------------------------------------------------
            for (let i = bossBullets.length - 1; i >= 0; i--) {
                const b = bossBullets[i];
                const oldX = b.x, oldY = b.y;
                b.life -= dt;
                b.x += b.vx * dt;
                b.y += b.vy * dt;

                const wallHit = raySegmentWallHit(oldX, oldY, b.x, b.y, 3);
                const outOfBounds = b.x < ARENA.x0 || b.x > ARENA.x1 || b.y < ARENA.y0 || b.y > ARENA.y1;

                if (role === 'bot') {
                    const hit1 = raySegmentCircleHit(oldX, oldY, b.x, b.y, p1.x, p1.y, PLAYER_RAD + 5);
                    const hit2 = raySegmentCircleHit(oldX, oldY, b.x, b.y, p2.x, p2.y, PLAYER_RAD + 5);
                    let fk = '', ft = 2, pt = null;
                    if (wallHit && wallHit.t < ft) { ft = wallHit.t; fk = 'wall'; pt = wallHit; }
                    if (hit1 && hit1.t < ft) { ft = hit1.t; fk = 'p1'; pt = hit1; }
                    if (hit2 && hit2.t < ft) { ft = hit2.t; fk = 'p2'; pt = hit2; }
                    if (fk === 'wall') { recordHostEvent(pt.x, pt.y, 'wall', 0); bossBullets.splice(i, 1); continue; }
                    if (fk === 'p1') {
                        bossBullets.splice(i, 1);
                        p1.hp = Math.max(0, p1.hp - BULLET_DMG); p1.hitFlash = 0.18;
                        recordHostEvent(p1.x, p1.y, 'p1', BULLET_DMG);
                        if (p1.hp <= 0) p1KillTs = Date.now();
                        continue;
                    }
                    if (fk === 'p2') {
                        bossBullets.splice(i, 1);
                        p2.hp = Math.max(0, p2.hp - BULLET_DMG); p2.hitFlash = 0.18;
                        recordHostEvent(p2.x, p2.y, 'p2', BULLET_DMG);
                        if (p2.hp <= 0) p2KillTs = Date.now();
                        continue;
                    }
                } else if (role === 'host') {
                    const hit1 = raySegmentCircleHit(oldX, oldY, b.x, b.y, p1.x, p1.y, PLAYER_RAD + 5);
                    if (wallHit && (!hit1 || wallHit.t <= hit1.t)) {
                        recordHostEvent(wallHit.x, wallHit.y, 'wall', 0);
                        bossBullets.splice(i, 1);
                        continue;
                    }
                    if (hit1) {
                        bossBullets.splice(i, 1);
                        p1.hp = Math.max(0, p1.hp - BULLET_DMG); p1.hitFlash = 0.18;
                        recordHostEvent(p1.x, p1.y, 'p1', BULLET_DMG);
                        if (p1.hp <= 0) p1KillTs = Date.now();
                        continue;
                    }
                } else if (role === 'guest') {
                    const hit2 = raySegmentCircleHit(oldX, oldY, b.x, b.y, p2.x, p2.y, PLAYER_RAD + 5);
                    if (wallHit && (!hit2 || wallHit.t <= hit2.t)) {
                        bossBullets.splice(i, 1);
                        continue;
                    }
                    if (hit2 && !seenBossHitBids.has(b.bid)) {
                        seenBossHitBids.add(b.bid);
                        bossBullets.splice(i, 1);
                        p2.hitFlash = 0.18;
                        playHitVisual({ x: p2.x, y: p2.y, kind: 'p2', dmg: BULLET_DMG });
                        guestBossSelfHits.push({ bid: b.bid, x: Math.round(p2.x), y: Math.round(p2.y), ts: Date.now() });
                        if (guestBossSelfHits.length > 8) guestBossSelfHits.shift();
                        writeCloudField(roomCode, 'guestJson', packGuestState());
                        continue;
                    }
                }

                if (b.life <= 0 || outOfBounds) {
                    bossBullets.splice(i, 1);
                }
            }

            if ((role === 'host' || role === 'bot') && checkMatchElimination(p1KillTs, p2KillTs)) {
                return;
            }

            // Particles, shells, wall scorches & damage popups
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

            // Equal symmetric network heartbeat (~10Hz) for BOTH Host & Guest!
            if (role === 'host' || role === 'guest') {
                syncAccum += dt;
                if (syncAccum >= 0.095) {
                    syncAccum = 0;
                    if (role === 'host') writeCloudField(roomCode, 'hostJson', packHostState());
                    else writeCloudField(roomCode, 'guestJson', packGuestState());
                }
            }
            updateHud();
        }

        // ---------------------------------------------------------------------
        // 3D & 2D Rendering (7-Segment HP Bars, Ammo Pickups, Big Robot Boss!)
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
                top: '#475569',
                front: C3.shade(bodyCol, 0.88),
                side: C3.shade(bodyCol, 0.65),
                stroke: 'rgba(15, 23, 42, 0.85)',
                lw: 1.4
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
                ctx.save();
                ctx.strokeStyle = isShieldingMe ? '#e0f2fe' : accent;
                ctx.lineWidth = isShieldingMe ? 2.5 : 1.6;
                ctx.setLineDash([5, 4]);
                ctx.beginPath(); ctx.moveTo(aPt.x, aPt.y); ctx.lineTo(bPt.x, bPt.y); ctx.stroke();
                ctx.restore();
            }
        }

        function draw3DAmmoPickup(C3, cam, pk) {
            const bob = 7 + Math.sin(pk.pulse) * 4.5;
            C3.drawShadow(ctx, cam, pk.x, pk.y, 13, 10, 0.36);

            // Pulsing golden ground beacon ring
            const gp = cam.project(pk.x, pk.y, 1.0);
            const ringR = (13 + Math.sin(pk.pulse * 1.3) * 3);
            ctx.save();
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
            ctx.lineWidth = 2.1;
            ctx.beginPath();
            ctx.ellipse(gp.x, gp.y, ringR * gp.sx, ringR * gp.sy, 0, 0, Math.PI * 2);
            ctx.stroke();

            // 3D golden ammo casing & copper tip
            C3.drawBox(ctx, cam, pk.x - 6, pk.y - 6, pk.x + 6, pk.y + 6, bob, bob + 14, '#f59e0b', {
                top: '#fef08a', front: '#eab308', side: '#b45309', stroke: '#451a03', lw: 1.3
            });
            C3.drawBox(ctx, cam, pk.x - 4, pk.y - 4, pk.x + 4, pk.y + 4, bob + 14, bob + 20, '#fb923c', {
                top: '#ffffff', front: '#f97316', side: '#c2410c', stroke: '#451a03', lw: 1.1
            });

            // Floating "+1" badge above pickup
            const lp = cam.project(pk.x, pk.y, bob + 28);
            ctx.font = '900 11px DynaPuff, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#020617';
            ctx.fillText('🔫 +1', lp.x + 1, lp.y + 1);
            ctx.fillStyle = '#fde047';
            ctx.fillText('🔫 +1', lp.x, lp.y);
            ctx.restore();
        }

        function draw3DBigBoss(C3, cam) {
            if (!boss || !boss.alive) return;
            const flash = boss.hitFlash > 0;
            const bob = Math.abs(Math.sin(boss.walkPhase)) * 2.5;
            const fx = Math.cos(boss.ang), fy = Math.sin(boss.ang);
            const sx = -fy, sy = fx;

            // Ground shadow & crimson danger aura ring
            C3.drawShadow(ctx, cam, boss.x, boss.y, 28, 22, 0.55);
            const gp = cam.project(boss.x, boss.y, 1.0);
            ctx.save();
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
            ctx.lineWidth = 3;
            ctx.setLineDash([7, 5]);
            ctx.beginPath();
            ctx.ellipse(gp.x, gp.y, (31 + Math.sin(animT * 5) * 2.5) * gp.sx, (28 + Math.sin(animT * 5) * 2.5) * gp.sy, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();

            // Heavy Mech Legs
            const stride = Math.sin(boss.walkPhase) * 6;
            const lfX = boss.x + sx * 10 + fx * stride, lfY = boss.y + sy * 10 + fy * stride;
            const rfX = boss.x - sx * 10 - fx * stride, rfY = boss.y - sy * 10 - fy * stride;
            C3.drawBox(ctx, cam, lfX - 6, lfY - 6, lfX + 6, lfY + 6, 0, 16, '#1e293b', { top: '#475569', stroke: '#020617' });
            C3.drawBox(ctx, cam, rfX - 6, rfY - 6, rfX + 6, rfY + 6, 0, 16, '#1e293b', { top: '#475569', stroke: '#020617' });

            // Massive Armored Mech Torso
            C3.drawBox(ctx, cam, boss.x - 19, boss.y - 16, boss.x + 19, boss.y + 16, 16 + bob, 46 + bob, flash ? '#ffffff' : '#334155', {
                top: flash ? '#ffffff' : '#64748b',
                front: flash ? '#ffffff' : '#1e293b',
                side: flash ? '#e2e8f0' : '#0f172a',
                stroke: '#dc2626', lw: 1.8
            });

            // Glowing Reactor Core on chest
            const corePt = cam.project(boss.x + fx * 15, boss.y + fy * 15, 31 + bob);
            ctx.save();
            ctx.fillStyle = '#f97316';
            ctx.beginPath(); ctx.arc(corePt.x, corePt.y, (6.5 + Math.sin(animT * 9) * 1.4) * corePt.s, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.arc(corePt.x, corePt.y, 3.2 * corePt.s, 0, Math.PI * 2); ctx.fill();
            ctx.restore();

            // Big Cube Mech Head + Crimson Horns!
            C3.drawRubikCube3D(ctx, cam, boss.x, boss.y, 46 + bob, 25, {
                height: 22, shadow: false,
                topColors: ['#991b1b', '#f97316', '#991b1b', '#ef4444', '#fde047', '#ef4444', '#991b1b', '#f97316', '#991b1b'],
                frontColors: ['#1e293b', '#ef4444', '#1e293b', '#ef4444', '#fde047', '#ef4444', '#1e293b', '#ef4444', '#1e293b']
            });
            // Twin Horns on Boss head
            C3.drawBox(ctx, cam, boss.x - 14, boss.y - 4, boss.x - 9, boss.y + 4, 68 + bob, 78 + bob, '#dc2626', { top: '#fde047', stroke: '#450a0a' });
            C3.drawBox(ctx, cam, boss.x + 9, boss.y - 4, boss.x + 14, boss.y + 4, 68 + bob, 78 + bob, '#dc2626', { top: '#fde047', stroke: '#450a0a' });

            // Twin Shoulder Plasma Cannons (left & right!)
            const rec = boss.recoil * 6;
            for (const sideSign of [-1, 1]) {
                const bx0 = boss.x + sx * (17 * sideSign) - fx * (4 + rec);
                const by0 = boss.y + sy * (17 * sideSign) - fy * (4 + rec);
                const bx1 = boss.x + sx * (17 * sideSign) + fx * (32 - rec);
                const by1 = boss.y + sy * (17 * sideSign) + fy * (32 - rec);
                const p0 = cam.project(bx0, by0, 36 + bob);
                const p1p = cam.project(bx1, by1, 36 + bob);
                ctx.save();
                ctx.lineCap = 'round';
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 9 * p1p.s;
                ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1p.x, p1p.y); ctx.stroke();
                ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4.2 * p1p.s;
                ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1p.x, p1p.y); ctx.stroke();
                if (boss.muzzleT > 0) {
                    ctx.fillStyle = '#fde047';
                    ctx.beginPath(); ctx.arc(p1p.x, p1p.y, 10 * p1p.s, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath(); ctx.arc(p1p.x, p1p.y, 4.5 * p1p.s, 0, Math.PI * 2); ctx.fill();
                }
                ctx.restore();
            }

            // Overhead Boss HP Bar
            const lp = cam.project(boss.x, boss.y, 88 + bob);
            const bw = 96, bh = 11;
            const bx = lp.x - bw * 0.5, by = lp.y - 10;
            const pct = Math.max(0, boss.hp / boss.maxHp);
            ctx.save();
            ctx.fillStyle = 'rgba(2, 6, 23, 0.92)';
            ctx.beginPath(); ctx.roundRect(bx - 2, by - 2, bw + 4, bh + 4, 5); ctx.fill();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.6; ctx.stroke();
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.roundRect(bx, by, bw * pct, bh, 3); ctx.fill();
            ctx.font = '900 11.5px DynaPuff, sans-serif'; ctx.textAlign = 'center';
            ctx.fillStyle = '#020617'; ctx.fillText(`🤖 BOSS ${boss.hp}/${boss.maxHp}`, lp.x + 1, by - 5);
            ctx.fillStyle = '#fde047'; ctx.fillText(`🤖 BOSS ${boss.hp}/${boss.maxHp}`, lp.x, by - 6);
            ctx.restore();
        }

        function draw3DSoldier(C3, cam, pl, isP1, name, isMe) {
            const isMedBot = !isP1 && role === 'bot' && botDiff === 'medium';
            const isHardBot = !isP1 && role === 'bot' && (botDiff === 'hard' || botDiff === 'insane');
            const teamMain = isP1 ? '#2563eb' : (isMedBot ? '#d97706' : (isHardBot ? '#991b1b' : '#dc2626'));
            const teamLight = isP1 ? '#38bdf8' : (isMedBot ? '#fbbf24' : (isHardBot ? '#f97316' : '#fb7185'));
            const teamDark = isP1 ? '#1e3a8a' : (isMedBot ? '#78350f' : '#7f1d1d');
            const flash = pl.hitFlash > 0;
            const alive = pl.hp > 0;

            C3.drawShadow(ctx, cam, pl.x, pl.y, 17, 13, 0.42);
            const gp = cam.project(pl.x, pl.y, 0.8);
            ctx.save();
            ctx.strokeStyle = isMe ? '#fde047' : teamLight;
            ctx.lineWidth = isMe ? 2.4 : 1.5;
            if (isMe) ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.ellipse(gp.x, gp.y, 19 * gp.sx, 18 * gp.sy, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();

            if (!alive) {
                C3.drawBox(ctx, cam, pl.x - 14, pl.y - 10, pl.x + 14, pl.y + 10, 0, 8, teamDark, { top: teamMain, stroke: '#020617' });
                const kp = cam.project(pl.x, pl.y, 26);
                ctx.fillStyle = '#f87171'; ctx.font = '900 14px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText('💀 KO!', kp.x, kp.y);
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
                top: flash ? '#ffffff' : teamLight,
                front: flash ? '#ffffff' : teamMain,
                side: flash ? '#e2e8f0' : teamDark,
                stroke: '#020617', lw: 1.3
            });

            const headCol = flash ? '#ffffff' : teamLight;
            C3.drawRubikCube3D(ctx, cam, pl.x, pl.y, 27 + bob, 17, {
                height: 15, shadow: false,
                topColors: [headCol, '#ffffff', headCol, '#fde047', headCol, '#fde047', headCol, '#ffffff', headCol],
                frontColors: [headCol, '#0f172a', headCol, '#0f172a', '#fde047', '#0f172a', headCol, '#ffffff', headCol]
            });

            const eyeL = cam.project(pl.x + fx * 8.5 + sx * 3.5, pl.y + fy * 8.5 + sy * 3.5, 35 + bob);
            const eyeR = cam.project(pl.x + fx * 8.5 - sx * 3.5, pl.y + fy * 8.5 - sy * 3.5, 35 + bob);
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.arc(eyeL.x, eyeL.y, 2.2 * eyeL.s, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(eyeR.x, eyeR.y, 2.2 * eyeR.s, 0, Math.PI * 2); ctx.fill();

            // Detailed 3D Tactical Rifle / Gun with recoil!
            const rec = pl.recoil * 5;
            const gunZ = 21 + bob;
            const gxBase = pl.x + sx * 6.5 - fx * (4 + rec);
            const gyBase = pl.y + sy * 6.5 - fy * (4 + rec);
            const gxMid = pl.x + sx * 6.5 + fx * (15 - rec);
            const gyMid = pl.y + sy * 6.5 + fy * (15 - rec);
            const gxTip = pl.x + sx * 6.5 + fx * (28 - rec);
            const gyTip = pl.y + sy * 6.5 + fy * (28 - rec);

            const pStock = cam.project(gxBase, gyBase, gunZ - 1);
            const pRecv = cam.project(gxMid, gyMid, gunZ + 1);
            const pTip = cam.project(gxTip, gyTip, gunZ + 1);
            const pRail0 = cam.project(pl.x + sx * 6.5 + fx * (3 - rec), pl.y + sy * 6.5 + fy * (3 - rec), gunZ + 4);
            const pRail1 = cam.project(pl.x + sx * 6.5 + fx * (18 - rec), pl.y + sy * 6.5 + fy * (18 - rec), gunZ + 4);

            ctx.save();
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 7.5 * pRecv.s;
            ctx.beginPath(); ctx.moveTo(pStock.x, pStock.y); ctx.lineTo(pRecv.x, pRecv.y); ctx.stroke();
            ctx.strokeStyle = '#475569'; ctx.lineWidth = 4.6 * pRecv.s;
            ctx.beginPath(); ctx.moveTo(pStock.x, pStock.y); ctx.lineTo(pRecv.x, pRecv.y); ctx.stroke();
            ctx.strokeStyle = '#020617'; ctx.lineWidth = 4.8 * pTip.s;
            ctx.beginPath(); ctx.moveTo(pRecv.x, pRecv.y); ctx.lineTo(pTip.x, pTip.y); ctx.stroke();
            ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.4 * pTip.s;
            ctx.beginPath(); ctx.moveTo(pRecv.x, pRecv.y); ctx.lineTo(pTip.x, pTip.y); ctx.stroke();
            ctx.strokeStyle = teamLight; ctx.lineWidth = 2.2 * pRecv.s;
            ctx.beginPath(); ctx.moveTo(pRail0.x, pRail0.y); ctx.lineTo(pRail1.x, pRail1.y); ctx.stroke();

            if (pl.muzzleT > 0) {
                const fr = (11 + Math.random() * 5) * pTip.s;
                ctx.fillStyle = '#fde047';
                ctx.beginPath();
                for (let k = 0; k < 8; k++) {
                    const a = (k * Math.PI) / 4;
                    const rr = k % 2 === 0 ? fr : fr * 0.42;
                    const px = pTip.x + Math.cos(a) * rr, py = pTip.y + Math.sin(a) * rr;
                    if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
                }
                ctx.closePath(); ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(pTip.x, pTip.y, fr * 0.35, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();

            // Floating 3D 7-Segment Overhead Health Bar + Name + Ammo badge!
            const lp = cam.project(pl.x, pl.y, 55 + bob);
            const bw = 66, bh = 9;
            const bx = lp.x - bw * 0.5, by = lp.y - 10;
            const pct = Math.max(0, pl.hp / pl.maxHp);
            const trailPct = Math.max(0, pl.hpTrail / pl.maxHp);

            ctx.save();
            ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
            ctx.beginPath(); ctx.roundRect(bx - 2, by - 2, bw + 4, bh + 4, 5); ctx.fill();
            ctx.strokeStyle = isMe ? '#fde047' : 'rgba(148,163,184,0.65)'; ctx.lineWidth = 1.2; ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.roundRect(bx, by, bw * trailPct, bh, 3); ctx.fill();
            ctx.fillStyle = hpColor(pct);
            ctx.beginPath(); ctx.roundRect(bx, by, bw * pct, bh, 3); ctx.fill();
            // 7 shot segment ticks
            ctx.strokeStyle = 'rgba(2, 6, 23, 0.72)'; ctx.lineWidth = 1;
            for (let s = 1; s < MAX_HP; s++) {
                const tx = bx + (bw / MAX_HP) * s;
                ctx.beginPath(); ctx.moveTo(tx, by); ctx.lineTo(tx, by + bh); ctx.stroke();
            }

            ctx.font = '800 11px Outfit, sans-serif'; ctx.textAlign = 'center';
            const ammoTag = isAmmoLimitedMode() ? ` 🔫${pl.ammo}` : '';
            const label = (isMe ? `${name} (YOU)` : name) + ammoTag;
            ctx.fillStyle = '#020617'; ctx.fillText(label, lp.x + 1, by - 5);
            ctx.fillStyle = isMe ? '#fde047' : '#ffffff'; ctx.fillText(label, lp.x, by - 6);
            ctx.restore();
        }

        function drawLaserSight(C3, cam, me, foe, use3D) {
            if (!active || matchWinnerRole || me.hp <= 0) return;
            const muz = getGunMuzzle(me);
            const maxLen = 720;
            const endX = muz.x + Math.cos(me.ang) * maxLen;
            const endY = muz.y + Math.sin(me.ang) * maxLen;

            let hitX = endX, hitY = endY, blockedByWall = false;
            const wHit = raySegmentWallHit(me.x, me.y, endX, endY, 2);
            const bHit = isBossAlive() ? raySegmentCircleHit(me.x, me.y, endX, endY, boss.x, boss.y, BOSS_RAD + 3) : null;
            const pHit = foe.hp > 0 ? raySegmentCircleHit(me.x, me.y, endX, endY, foe.x, foe.y, PLAYER_RAD + 4) : null;

            let bestT = 2, bestKind = '';
            if (wHit && wHit.t < bestT) { bestT = wHit.t; bestKind = 'wall'; hitX = wHit.x; hitY = wHit.y; }
            if (bHit && bHit.t < bestT) { bestT = bHit.t; bestKind = 'boss'; hitX = bHit.x; hitY = bHit.y; }
            if (pHit && pHit.t < bestT) { bestT = pHit.t; bestKind = 'foe'; hitX = pHit.x; hitY = pHit.y; }

            if (bestKind === 'wall') {
                blockedByWall = true;
            } else if (!bestKind) {
                const tMin = Math.min(
                    Math.cos(me.ang) > 1e-4 ? (ARENA.x1 - muz.x) / Math.cos(me.ang) : (Math.cos(me.ang) < -1e-4 ? (ARENA.x0 - muz.x) / Math.cos(me.ang) : maxLen),
                    Math.sin(me.ang) > 1e-4 ? (ARENA.y1 - muz.y) / Math.sin(me.ang) : (Math.sin(me.ang) < -1e-4 ? (ARENA.y0 - muz.y) / Math.sin(me.ang) : maxLen),
                    maxLen
                );
                const d = Math.max(0, tMin);
                hitX = muz.x + Math.cos(me.ang) * d;
                hitY = muz.y + Math.sin(me.ang) * d;
            }

            const a = use3D ? cam.project(muz.x, muz.y, 21) : { x: muz.x, y: muz.y };
            const b = use3D ? cam.project(hitX, hitY, 21) : { x: hitX, y: hitY };
            ctx.save();
            ctx.strokeStyle = blockedByWall ? 'rgba(248, 113, 113, 0.36)' : (bestKind === 'boss' ? 'rgba(251, 146, 60, 0.6)' : 'rgba(56, 189, 248, 0.42)');
            ctx.lineWidth = 1.6;
            ctx.setLineDash([6, 6]);
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = blockedByWall ? '#f87171' : (bestKind === 'boss' ? '#fb923c' : '#38bdf8');
            ctx.beginPath(); ctx.arc(b.x, b.y, 3.6, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        function drawSegmentedHpBar(x, y, w, h, hp, trail, maxHp, borderCol, alignRight) {
            const pct = Math.max(0, hp / maxHp);
            const tPct = Math.max(0, trail / maxHp);
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.fill();
            const tw = Math.max(0, (w - 4) * tPct);
            const fw = Math.max(0, (w - 4) * pct);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.roundRect(alignRight ? (x + w - 2 - tw) : (x + 2), y + 2, tw, h - 4, 4);
            ctx.fill();
            ctx.fillStyle = hpColor(pct);
            ctx.beginPath();
            ctx.roundRect(alignRight ? (x + w - 2 - fw) : (x + 2), y + 2, fw, h - 4, 4);
            ctx.fill();
            // 7 shot segment dividers
            ctx.strokeStyle = 'rgba(2, 6, 23, 0.72)'; ctx.lineWidth = 1.3;
            for (let s = 1; s < maxHp; s++) {
                const tx = x + 2 + ((w - 4) / maxHp) * s;
                ctx.beginPath(); ctx.moveTo(tx, y + 2); ctx.lineTo(tx, y + h - 2); ctx.stroke();
            }
            ctx.strokeStyle = borderCol; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.stroke();
        }

        function drawTopHealthBarsHUD(inCover) {
            const hName = getHostDisplayName();
            const gName = getGuestDisplayName();
            const barW = 240, barH = 18;
            const yTop = 8;

            ctx.save();
            ctx.fillStyle = 'rgba(2, 6, 23, 0.86)';
            ctx.fillRect(0, 0, W, 54);
            ctx.strokeStyle = isBossAlive() ? 'rgba(239, 68, 68, 0.5)' : 'rgba(56, 189, 248, 0.28)';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(0, 54); ctx.lineTo(W, 54); ctx.stroke();

            // LEFT: BLUE SIDE (HOST)
            const lx = 14;
            const p1AmmoStr = isAmmoLimitedMode() ? ` • 🔫${p1.ammo}` : '';
            ctx.fillStyle = '#38bdf8'; ctx.font = '900 12px Outfit, sans-serif'; ctx.textAlign = 'left';
            ctx.fillText(`🔵 ${hName}${role !== 'guest' ? ' (YOU)' : ''}`, lx, yTop + 10);
            ctx.fillStyle = (isAmmoLimitedMode() && p1.ammo === 0) ? '#fb923c' : '#e2e8f0';
            ctx.textAlign = 'right';
            ctx.fillText(`${p1.hp}/${MAX_HP} HP${p1AmmoStr}`, lx + barW, yTop + 10);
            drawSegmentedHpBar(lx, yTop + 15, barW, barH, p1.hp, p1.hpTrail, p1.maxHp, '#38bdf8', false);

            // RIGHT: RED SIDE (GUEST / BOT)
            const rx = W - 14 - barW;
            const p2AmmoStr = isAmmoLimitedMode() ? `🔫${p2.ammo} • ` : '';
            ctx.fillStyle = (isAmmoLimitedMode() && p2.ammo === 0) ? '#fb923c' : '#e2e8f0';
            ctx.font = '900 12px Outfit, sans-serif'; ctx.textAlign = 'left';
            ctx.fillText(`${p2AmmoStr}${p2.hp}/${MAX_HP} HP`, rx, yTop + 10);
            ctx.fillStyle = '#fb7185'; ctx.textAlign = 'right';
            ctx.fillText(`${gName}${role === 'guest' ? ' (YOU)' : ''} 🔴`, rx + barW, yTop + 10);
            drawSegmentedHpBar(rx, yTop + 15, barW, barH, p2.hp, p2.hpTrail, p2.maxHp, '#fb7185', true);

            // CENTER: BOSS BAR (Insane Phase 1) OR MODE + COVER/PRIZE BADGE
            ctx.textAlign = 'center';
            if (isBossAlive()) {
                const bbw = 186, bbh = 12, bbx = W * 0.5 - bbw * 0.5, bby = 28;
                ctx.fillStyle = '#fb923c'; ctx.font = '900 11.5px DynaPuff, sans-serif';
                ctx.fillText(`🤖 KILL BOSS FIRST! ${boss.hp}/${boss.maxHp}`, W * 0.5, 20);
                ctx.fillStyle = '#0f172a';
                ctx.beginPath(); ctx.roundRect(bbx, bby, bbw, bbh, 5); ctx.fill();
                ctx.fillStyle = '#ef4444';
                ctx.beginPath(); ctx.roundRect(bbx + 1.5, bby + 1.5, Math.max(0, (bbw - 3) * (boss.hp / boss.maxHp)), bbh - 3, 4); ctx.fill();
                ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(bbx, bby, bbw, bbh, 5); ctx.stroke();
            } else {
                const m = MODE_META[gameMode] || MODE_META.normal;
                ctx.fillStyle = '#fde047'; ctx.font = '900 13.5px DynaPuff, sans-serif';
                ctx.fillText(m.badge, W * 0.5, 21);
                if (inCover && active && !matchWinnerRole) {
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
            ctx.restore();
        }

        function drawVictoryOverlay() {
            const iWon = (role === 'guest') ? (matchWinnerRole === 'guest') : (matchWinnerRole === 'host');
            const loserName = (matchWinnerRole === 'host') ? getGuestDisplayName() : getHostDisplayName();
            ctx.save();
            ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
            ctx.fillRect(0, 54, W, H - 54);

            const cw = 460, ch = 228;
            const cx = (W - cw) * 0.5, cy = (H - ch) * 0.5 + 16;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
            ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, 18); ctx.fill();
            ctx.strokeStyle = iWon ? '#4ade80' : '#f87171'; ctx.lineWidth = 3; ctx.stroke();

            ctx.textAlign = 'center';
            ctx.fillStyle = iWon ? '#4ade80' : '#f87171';
            ctx.font = '900 30px DynaPuff, sans-serif';
            ctx.fillText(iWon ? `🏆 YOU WIN!` : `💀 ${matchWinner.toUpperCase()} WINS!`, W * 0.5, cy + 48);

            ctx.fillStyle = '#fde047';
            ctx.font = '900 20px DynaPuff, sans-serif';
            ctx.fillText(iWon ? `💰 +${WIN_COINS} COINS ADDED TO YOUR BANK!` : `Winner took +${WIN_COINS} 💰 Coins!`, W * 0.5, cy + 84);

            ctx.fillStyle = '#cbd5e1';
            ctx.font = '700 14px Outfit, sans-serif';
            ctx.fillText(`${matchWinner} eliminated ${loserName}!`, W * 0.5, cy + 114);

            if (guestWantsRematch && role === 'host') {
                ctx.fillStyle = '#38bdf8';
                ctx.font = '800 13px Outfit, sans-serif';
                ctx.fillText(`🔔 ${opponentName} wants a Rematch! Press Rematch!`, W * 0.5, cy + 138);
            } else if (role === 'guest' && guestWantRematchId === currentMatchId) {
                ctx.fillStyle = '#38bdf8';
                ctx.font = '800 13px Outfit, sans-serif';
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

            const glowL = ctx.createRadialGradient(80, 68, 10, 80, 68, 260);
            glowL.addColorStop(0, 'rgba(56, 189, 248, 0.22)'); glowL.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = glowL; ctx.fillRect(0, 0, W * 0.5, H);
            const glowR = ctx.createRadialGradient(W - 80, 68, 10, W - 80, 68, 260);
            glowR.addColorStop(0, 'rgba(248, 113, 113, 0.22)'); glowR.addColorStop(1, 'rgba(248, 113, 113, 0)');
            ctx.fillStyle = glowR; ctx.fillRect(W * 0.5, 0, W * 0.5, H);

            const me = role === 'guest' ? p2 : p1;
            const foe = role === 'guest' ? p1 : p2;
            const shieldSource = isBossAlive() ? boss : foe;
            const shieldWall = (uiView === 'playing' && !matchWinnerRole) ? getShieldingWall(shieldSource.x, shieldSource.y, me.x, me.y) : null;
            const allBullets = myBullets.concat(remoteBullets, bossBullets);

            if (use3D) {
                const cam = getCam();
                C3.drawBox(ctx, cam, ARENA.x0, ARENA.y0, ARENA.x1, ARENA.y1, -24, 0, '#0f172a', {
                    top: '#111d36', front: '#070e20', side: '#050b19', stroke: isInsaneMode() ? '#f43f5e' : '#38bdf8', lw: 1.8
                });

                const bZone = [
                    cam.project(ARENA.x0 + 4, ARENA.y0 + 4, 0.4),
                    cam.project(196, ARENA.y0 + 4, 0.4),
                    cam.project(196, ARENA.y1 - 4, 0.4),
                    cam.project(ARENA.x0 + 4, ARENA.y1 - 4, 0.4)
                ];
                C3.drawQuad(ctx, bZone, 'rgba(37, 99, 235, 0.20)', 'rgba(56, 189, 248, 0.40)', 1.2);

                const rZone = [
                    cam.project(W - 196, ARENA.y0 + 4, 0.4),
                    cam.project(ARENA.x1 - 4, ARENA.y0 + 4, 0.4),
                    cam.project(ARENA.x1 - 4, ARENA.y1 - 4, 0.4),
                    cam.project(W - 196, ARENA.y1 - 4, 0.4)
                ];
                C3.drawQuad(ctx, rZone, 'rgba(220, 38, 38, 0.20)', 'rgba(248, 113, 113, 0.40)', 1.2);

                ctx.save();
                ctx.strokeStyle = 'rgba(148, 163, 184, 0.13)'; ctx.lineWidth = 1;
                for (let x = ARENA.x0 + 48; x < ARENA.x1; x += 48) {
                    const a = cam.project(x, ARENA.y0, 0.5), b = cam.project(x, ARENA.y1, 0.5);
                    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
                }
                for (let y = ARENA.y0 + 48; y < ARENA.y1; y += 48) {
                    const a = cam.project(ARENA.x0, y, 0.5), b = cam.project(ARENA.x1, y, 0.5);
                    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
                }
                const m0 = cam.project(MID_X, ARENA.y0 + 4, 0.6), m1 = cam.project(MID_X, ARENA.y1 - 4, 0.6);
                ctx.strokeStyle = 'rgba(250, 204, 21, 0.42)'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]);
                ctx.beginPath(); ctx.moveTo(m0.x, m0.y); ctx.lineTo(m1.x, m1.y); ctx.stroke();
                ctx.setLineDash([]);

                const bTxt = cam.project(108, ARENA.y0 + 30, 0.8);
                const rTxt = cam.project(W - 108, ARENA.y0 + 30, 0.8);
                ctx.font = '900 11px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillStyle = 'rgba(125, 211, 252, 0.62)'; ctx.fillText('BLUE SIDE', bTxt.x, bTxt.y);
                ctx.fillStyle = 'rgba(253, 164, 175, 0.62)'; ctx.fillText('RED SIDE', rTxt.x, rTxt.y);
                ctx.restore();

                C3.drawBox(ctx, cam, ARENA.x0 - 8, ARENA.y0 - 10, ARENA.x1 + 8, ARENA.y0, 0, 22, '#1e293b', { top: '#475569', front: '#334155', stroke: '#0f172a' });
                C3.drawBox(ctx, cam, ARENA.x0 - 10, ARENA.y0, ARENA.x0, ARENA.y1, 0, 18, '#1e3a8a', { top: '#38bdf8', front: '#1d4ed8', stroke: '#0f172a' });
                C3.drawBox(ctx, cam, ARENA.x1, ARENA.y0, ARENA.x1 + 10, ARENA.y1, 0, 18, '#7f1d1d', { top: '#fb7185', front: '#dc2626', stroke: '#0f172a' });

                drawLaserSight(C3, cam, me, foe, true);

                for (const sh of shells) {
                    const sp = cam.project(sh.x, sh.y, sh.z);
                    ctx.fillStyle = '#fbbf24'; ctx.fillRect(sp.x - 1.5, sp.y - 1.5, 3, 2);
                }

                // Exact Topological 3D Depth Sort of Walls, Pickups, Boss, Soldiers & Bullets!
                const ents = [];
                for (const wall of WALLS) {
                    ents.push({
                        kind: 'wall', wall,
                        x0: wall.x - wall.w * 0.5, x1: wall.x + wall.w * 0.5,
                        y0: wall.y - wall.h * 0.5, y1: wall.y + wall.h * 0.5,
                        cx: wall.x, cy: wall.y
                    });
                }
                for (const pk of pickups) {
                    if (!pk.active) continue;
                    ents.push({
                        kind: 'pickup', pk,
                        x0: pk.x - 10, x1: pk.x + 10, y0: pk.y - 10, y1: pk.y + 10, cx: pk.x, cy: pk.y
                    });
                }
                if (isBossAlive()) {
                    ents.push({
                        kind: 'boss',
                        x0: boss.x - 22, x1: boss.x + 22, y0: boss.y - 20, y1: boss.y + 20, cx: boss.x, cy: boss.y
                    });
                }
                ents.push({
                    kind: 'p', p: p1, isP1: true, name: getHostDisplayName(), isMe: role !== 'guest',
                    x0: p1.x - 14, x1: p1.x + 14, y0: p1.y - 12, y1: p1.y + 12, cx: p1.x, cy: p1.y
                });
                ents.push({
                    kind: 'p', p: p2, isP1: false, name: getGuestDisplayName(), isMe: role === 'guest',
                    x0: p2.x - 14, x1: p2.x + 14, y0: p2.y - 12, y1: p2.y + 12, cx: p2.x, cy: p2.y
                });
                for (const b of allBullets) {
                    ents.push({
                        kind: 'b', b,
                        x0: b.x - 4, x1: b.x + 4, y0: b.y - 4, y1: b.y + 4, cx: b.x, cy: b.y
                    });
                }

                const ordered = topoSort3D(ents, cam.cx);
                for (const e of ordered) {
                    if (e.kind === 'wall') {
                        draw3DWall(C3, cam, e.wall, shieldWall === e.wall);
                    } else if (e.kind === 'pickup') {
                        draw3DAmmoPickup(C3, cam, e.pk);
                    } else if (e.kind === 'boss') {
                        draw3DBigBoss(C3, cam);
                    } else if (e.kind === 'p') {
                        draw3DSoldier(C3, cam, e.p, e.isP1, e.name, e.isMe);
                    } else {
                        const b = e.b;
                        const isBossBolt = b.owner === 3;
                        const sh = cam.project(b.x, b.y, 0.8);
                        ctx.fillStyle = 'rgba(2, 6, 23, 0.35)';
                        ctx.beginPath(); ctx.arc(sh.x, sh.y, (isBossBolt ? 5 : 3.2) * sh.s, 0, Math.PI * 2); ctx.fill();

                        const bZ = isBossBolt ? 32 : 21;
                        const bHead = cam.project(b.x, b.y, bZ);
                        const bTail = cam.project(b.x - b.vx * 0.036, b.y - b.vy * 0.036, bZ);
                        ctx.save();
                        ctx.lineCap = 'round';
                        ctx.strokeStyle = isBossBolt ? '#f97316' : (b.owner === 1 ? '#38bdf8' : '#fb7185');
                        ctx.lineWidth = (isBossBolt ? 8.5 : 5.5) * bHead.s;
                        ctx.beginPath(); ctx.moveTo(bTail.x, bTail.y); ctx.lineTo(bHead.x, bHead.y); ctx.stroke();
                        ctx.strokeStyle = isBossBolt ? '#fef08a' : '#ffffff';
                        ctx.lineWidth = (isBossBolt ? 3.5 : 2.2) * bHead.s;
                        ctx.beginPath(); ctx.moveTo(bTail.x, bTail.y); ctx.lineTo(bHead.x, bHead.y); ctx.stroke();
                        ctx.restore();
                    }
                }

                for (const wh of wallHits) {
                    const wp = cam.project(wh.x, wh.y, 21);
                    ctx.fillStyle = `rgba(253, 224, 71, ${Math.min(0.8, wh.life * 0.25)})`;
                    ctx.beginPath(); ctx.arc(wp.x, wp.y, 3.2 * wp.s, 0, Math.PI * 2); ctx.fill();
                }
                for (const s of sparks) {
                    const sp = cam.project(s.x, s.y, s.z);
                    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
                    ctx.fillStyle = s.col;
                    ctx.fillRect(sp.x - 2.5, sp.y - 2.5, 5, 5);
                }
                ctx.globalAlpha = 1;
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
                // Clean 2D Top-Down Tactical Mode
                ctx.fillStyle = '#0f172a'; ctx.fillRect(ARENA.x0, ARENA.y0, ARENA.x1 - ARENA.x0, ARENA.y1 - ARENA.y0);
                ctx.fillStyle = 'rgba(37,99,235,0.18)'; ctx.fillRect(ARENA.x0, ARENA.y0, 170, ARENA.y1 - ARENA.y0);
                ctx.fillStyle = 'rgba(220,38,38,0.18)'; ctx.fillRect(ARENA.x1 - 170, ARENA.y0, 170, ARENA.y1 - ARENA.y0);
                ctx.strokeStyle = isInsaneMode() ? '#f43f5e' : '#38bdf8'; ctx.lineWidth = 3;
                ctx.strokeRect(ARENA.x0, ARENA.y0, ARENA.x1 - ARENA.x0, ARENA.y1 - ARENA.y0);
                drawLaserSight(null, null, me, foe, false);
                for (const wall of WALLS) {
                    ctx.fillStyle = shieldWall === wall ? '#0284c7' : '#475569';
                    ctx.fillRect(wall.x - wall.w * 0.5, wall.y - wall.h * 0.5, wall.w, wall.h);
                    ctx.strokeStyle = shieldWall === wall ? '#67e8f9' : '#94a3b8'; ctx.lineWidth = 2;
                    ctx.strokeRect(wall.x - wall.w * 0.5, wall.y - wall.h * 0.5, wall.w, wall.h);
                }
                for (const pk of pickups) {
                    if (!pk.active) continue;
                    ctx.fillStyle = '#fde047';
                    ctx.beginPath(); ctx.arc(pk.x, pk.y, 9, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = '#b45309'; ctx.lineWidth = 2; ctx.stroke();
                    ctx.fillStyle = '#020617'; ctx.font = '900 10px Outfit, sans-serif'; ctx.textAlign = 'center';
                    ctx.fillText('+1', pk.x, pk.y + 3.5);
                }
                if (isBossAlive()) {
                    ctx.fillStyle = '#dc2626';
                    ctx.beginPath(); ctx.arc(boss.x, boss.y, BOSS_RAD, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3; ctx.stroke();
                    ctx.fillStyle = '#020617'; ctx.fillRect(boss.x - 32, boss.y - 38, 64, 8);
                    ctx.fillStyle = '#ef4444'; ctx.fillRect(boss.x - 31, boss.y - 37, (boss.hp / boss.maxHp) * 62, 6);
                }
                for (const item of [{ p: p1, col: '#38bdf8' }, { p: p2, col: '#ef4444' }]) {
                    const pl = item.p;
                    ctx.fillStyle = item.col; ctx.beginPath(); ctx.arc(pl.x, pl.y, 15, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 5;
                    ctx.beginPath(); ctx.moveTo(pl.x, pl.y); ctx.lineTo(pl.x + Math.cos(pl.ang) * 24, pl.y + Math.sin(pl.ang) * 24); ctx.stroke();
                    ctx.fillStyle = '#020617'; ctx.fillRect(pl.x - 24, pl.y - 26, 48, 7);
                    ctx.fillStyle = hpColor(pl.hp / pl.maxHp); ctx.fillRect(pl.x - 23, pl.y - 25, Math.max(0, (pl.hp / pl.maxHp) * 46), 5);
                }
                for (const b of allBullets) {
                    ctx.fillStyle = b.owner === 3 ? '#f97316' : (b.owner === 1 ? '#38bdf8' : '#fb7185');
                    ctx.beginPath(); ctx.arc(b.x, b.y, b.owner === 3 ? 6.5 : 4.5, 0, Math.PI * 2); ctx.fill();
                }
            }

            // Always-Visible Top Health Bars + Touch Controls during Play!
            if (uiView === 'playing') {
                drawTopHealthBarsHUD(Boolean(shieldWall));

                if (!matchWinnerRole) {
                    ctx.save();
                    // Left virtual D-Pad
                    ctx.fillStyle = 'rgba(15,23,42,0.72)'; ctx.strokeStyle = 'rgba(148,163,184,0.8)'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.arc(DPAD_CX, DPAD_CY, DPAD_R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#f8fafc'; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText('▲', DPAD_CX, DPAD_CY - 30); ctx.fillText('▼', DPAD_CX, DPAD_CY + 30);
                    ctx.fillText('◀', DPAD_CX - 30, DPAD_CY); ctx.fillText('▶', DPAD_CX + 30, DPAD_CY);
                    ctx.fillStyle = '#38bdf8';
                    ctx.beginPath(); ctx.arc(DPAD_CX + dpadPtr.dx * 19, DPAD_CY + dpadPtr.dy * 19, 13, 0, Math.PI * 2); ctx.fill();

                    // Right Shoot / Fire Button (shows remaining bullets in Hard/Insane!)
                    const outOfAmmo = isAmmoLimitedMode() && me.ammo <= 0;
                    ctx.fillStyle = outOfAmmo
                        ? 'rgba(71, 85, 105, 0.88)'
                        : (fireHeld ? 'rgba(220, 38, 38, 0.96)' : 'rgba(239, 68, 68, 0.86)');
                    ctx.strokeStyle = outOfAmmo ? '#fb923c' : '#fde047'; ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.arc(FIRE_BTN.x, FIRE_BTN.y, FIRE_BTN.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#ffffff'; ctx.font = '900 12.5px DynaPuff, sans-serif';
                    if (isAmmoLimitedMode()) {
                        ctx.fillText(outOfAmmo ? 'EMPTY!' : '🔫 SHOOT', FIRE_BTN.x, FIRE_BTN.y - 8);
                        ctx.fillStyle = outOfAmmo ? '#fb923c' : '#fde047';
                        ctx.font = '900 13px Outfit, sans-serif';
                        ctx.fillText(`${me.ammo} LEFT`, FIRE_BTN.x, FIRE_BTN.y + 11);
                    } else {
                        ctx.fillText('🔫 SHOOT', FIRE_BTN.x, FIRE_BTN.y);
                    }
                    ctx.restore();
                }
            }

            if (startBanner.life > 0 && !matchWinnerRole && !overlayTitle) {
                ctx.save();
                ctx.fillStyle = 'rgba(15,23,42,0.90)';
                ctx.beginPath(); ctx.roundRect(W * 0.5 - 275, 62, 550, 32, 10); ctx.fill();
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.5; ctx.stroke();
                ctx.fillStyle = '#fde047'; ctx.font = '900 13px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(startBanner.text, W * 0.5, 83);
                ctx.restore();
            }

            if (matchWinnerRole && uiView === 'playing') {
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

            if (matchWinnerRole) {
                if (pt.x >= LOBBY_BTN.x && pt.x <= LOBBY_BTN.x + LOBBY_BTN.w && pt.y >= LOBBY_BTN.y && pt.y <= LOBBY_BTN.y + LOBBY_BTN.h) {
                    BattleActions.openHome();
                    return;
                }
                if (pt.x >= REMATCH_BTN.x && pt.x <= REMATCH_BTN.x + REMATCH_BTN.w && pt.y >= REMATCH_BTN.y && pt.y <= REMATCH_BTN.y + REMATCH_BTN.h) {
                    BattleActions.rematch();
                    return;
                }
                BattleActions.rematch();
                return;
            }
            if (paused) { togglePauseBattle(); return; }

            if (Math.hypot(pt.x - FIRE_BTN.x, pt.y - FIRE_BTN.y) <= FIRE_BTN.r + 14) {
                fireHeld = true; firePtrId = e.pointerId;
                if (e.pointerType === 'touch') mouseWorld.active = false;
                try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
                fireMine();
                return;
            }
            if (Math.hypot(pt.x - DPAD_CX, pt.y - DPAD_CY) <= DPAD_R + 24) {
                const dx = pt.x - DPAD_CX, dy = pt.y - DPAD_CY, d = Math.hypot(dx, dy);
                dpadPtr = { id: e.pointerId, dx: d > 5 ? dx / Math.max(d, 26) : 0, dy: d > 5 ? dy / Math.max(d, 26) : 0 };
                try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
                return;
            }
            const wpt = screenToArenaWorld(pt);
            const me = role === 'guest' ? p2 : p1;
            const clickAng = Math.atan2(wpt.y - me.y, wpt.x - me.x);
            if (e.pointerType !== 'touch') {
                mouseWorld = { x: wpt.x, y: wpt.y, active: true, lastMoveTs: performance.now() };
            }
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
            if (clean) {
                myName = clean;
                saveCustomNameIfGuest(clean);
            }
        };
        if (homeNameInp) homeNameInp.addEventListener('input', onNameEdited);
        if (joinNameInp) {
            joinNameInp.addEventListener('input', onNameEdited);
            joinNameInp.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    const codeInp = document.getElementById('battle-join-code-input');
                    if (codeInp) codeInp.focus();
                }
            });
        }

        if (global.CubeAccounts && typeof global.CubeAccounts.onChange === 'function') {
            global.CubeAccounts.onChange(() => {
                syncNameInputsFromAccount(false);
            });
        }

        const hostInp = document.getElementById('battle-host-code-input');
        if (hostInp) hostInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') BattleActions.setHostCode(); });
        const joinInp = document.getElementById('battle-join-code-input');
        if (joinInp) joinInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') BattleActions.sendJoinRequest(); });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('battle') || isTypingTarget(e)) return;
            if (uiView !== 'playing') return;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
            if (e.code === 'KeyP') { togglePauseBattle(); return; }
            if (matchWinnerRole && (e.code === 'Space' || e.code === 'Enter')) { BattleActions.rematch(); return; }
            keys[e.code] = true;
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });

        global.BattleActions = BattleActions;
        global.__getBattleState = () => ({
            uiView, role, gameMode, botDiff, roomCode, myName, opponentName, pendingReq, lastLobbyError, active,
            matchId: currentMatchId, matchWinner, matchWinnerRole, winCoins: WIN_COINS,
            maxHp: MAX_HP, bulletDmg: BULLET_DMG,
            wallCount: WALLS.length,
            p1: { x: Math.round(p1.x), y: Math.round(p1.y), hp: p1.hp, maxHp: p1.maxHp, ammo: isAmmoLimitedMode() ? p1.ammo : Infinity },
            p2: { x: Math.round(p2.x), y: Math.round(p2.y), hp: p2.hp, maxHp: p2.maxHp, ammo: isAmmoLimitedMode() ? p2.ammo : Infinity },
            boss: boss ? { x: Math.round(boss.x), y: Math.round(boss.y), hp: boss.hp, maxHp: boss.maxHp, alive: boss.alive } : null,
            pickups: pickups.map(pk => ({ id: pk.id, x: pk.x, y: pk.y, active: pk.active })),
            activePickupCount: pickups.filter(pk => pk.active).length,
            inCover: Boolean(getShieldingWall(role === 'guest' ? p1.x : p2.x, role === 'guest' ? p1.y : p2.y, role === 'guest' ? p2.x : p1.x, role === 'guest' ? p2.y : p1.y)),
            myBulletCount: myBullets.length,
            remoteBulletCount: remoteBullets.length,
            bossBulletCount: bossBullets.length
        });
        global.__battleTestFire = (ang) => fireMine(ang);
        global.__battleTestStep = (dt) => { if (active && !paused) update(dt || 0.016); };
        global.__battleTestSetPos = (which, x, y) => {
            const t = which === 'p2' ? p2 : (which === 'boss' ? boss : p1);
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
