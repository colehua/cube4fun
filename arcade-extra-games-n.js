// =============================================================================
// ⚔️ BATTLE... (GAME #187) — 3D MULTIPLAYER COVER-SHOOTER ARENA!
// Host -> Set Code -> Guest Joins with Code -> Host YES / NO Approval ->
// Opposite Sides (Blue vs Red), Solid 3D Tactical Walls (Hide from Shots!),
// 3D Guns with Laser Sight & Recoil, Overhead + Top Health Bars,
// Kill Opponent to Win +200 💰 Coins!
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
        const LOCAL_PREFIX = 'cube_battle_room_v2_';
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
        const MAX_HP = 100;
        const BULLET_DMG = 20;      // 5 clean hits = 100 HP knockout!
        const BULLET_SPD = 580;
        const WIN_COINS = 200;      // Exact winner coin prize!
        const FIRE_COOLDOWN = 0.25;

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

        // On-canvas mobile / touch controls + end-screen buttons
        const DPAD_CX = 82, DPAD_CY = H - 80, DPAD_R = 48;
        const FIRE_BTN = { x: W - 74, y: H - 68, r: 44 };
        const REMATCH_BTN = { x: W * 0.5 - 148, y: H * 0.5 + 56, w: 146, h: 42 };
        const LOBBY_BTN = { x: W * 0.5 + 14, y: H * 0.5 + 56, w: 134, h: 42 };

        const myClientId = 'p_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36);
        let bc = null;
        try { if (typeof BroadcastChannel !== 'undefined') bc = new BroadcastChannel('cube4fun_battle_v2'); } catch (_) {}

        // Lobby & Match State
        let uiView = 'home'; // home | host_setup | host_waiting | join_setup | join_waiting | playing
        let role = 'none';   // none | host | guest | bot
        let roomCode = '';
        let myName = 'Player';
        let opponentName = 'Rival';
        let userEditedName = false;
        let lastAutoFilledName = '';
        let lastTrackedAccountKey = '';
        let pendingReq = null; // { id, name, ts }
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

        function makeFighter(x, y, ang) {
            return {
                x, y, ang,
                hp: MAX_HP, hpTrail: MAX_HP, maxHp: MAX_HP,
                fireCd: 0, recoil: 0, muzzleT: 0, hitFlash: 0, walkPhase: 0
            };
        }

        let p1 = makeFighter(SPAWN_P1.x, SPAWN_P1.y, 0);
        let p2 = makeFighter(SPAWN_P2.x, SPAWN_P2.y, Math.PI);
        let bullets = [], sparks = [], popups = [], wallHits = [], shells = [];
        let matchWinner = '', matchWinnerRole = '';
        let startBanner = { text: '', life: 0 };

        // Network shot & event sequence counters
        let guestShotSeq = 0, lastSeenGuestShotSeq = 0;
        let guestRecentShots = [];
        let hostEventSeq = 0, lastSeenHostEventSeq = 0;
        let hostRecentEvents = [];
        let guestWantRematchId = '';

        // Input state
        const keys = Object.create(null);
        let dpadPtr = { id: null, dx: 0, dy: 0 };
        let fireHeld = false, firePtrId = null;
        let mouseWorld = { x: MID_X, y: MID_Y, active: false, lastMoveTs: 0 };

        // ---------------------------------------------------------------------
        // Helpers & Networking (Firestore REST updateMask + BroadcastChannel)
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

        async function writeCloudField(code, fieldName, objVal) {
            writeLocalRoomField(code, fieldName, objVal);
            try {
                const payload = {
                    fields: {
                        [fieldName]: { stringValue: JSON.stringify(objVal) },
                        updatedAt: { integerValue: String(Date.now()) }
                    }
                };
                await fetch(roomDocUrl(code, [fieldName, 'updatedAt']), {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
            } catch (_) {}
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

        function raySegmentPlayerHit(x0, y0, x1, y1, px, py, rad) {
            const dx = x1 - x0, dy = y1 - y0;
            const len2 = dx * dx + dy * dy;
            if (len2 < 1e-6) {
                return Math.hypot(px - x0, py - y0) <= rad ? { t: 0, x: x0, y: y0 } : null;
            }
            const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / len2));
            const cx = x0 + dx * t, cy = y0 + dy * t;
            if (Math.hypot(px - cx, py - cy) <= rad) return { t, x: cx, y: cy };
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
                    let dir = 0; // 1 => a before b, -1 => b before a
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
        // HUD & Lobby UI
        // ---------------------------------------------------------------------
        function getHostDisplayName() { return role === 'guest' ? opponentName : myName; }
        function getGuestDisplayName() { return role === 'guest' ? myName : opponentName; }

        function updateHud() {
            const me = role === 'guest' ? p2 : p1;
            const foe = role === 'guest' ? p1 : p2;
            setElText('battle-score', uiView === 'playing' ? `${Math.max(0, me.hp)} / ${MAX_HP}` : `${MAX_HP} / ${MAX_HP}`);
            setElText('battle-stat2', role === 'host' ? `👑 HOST (${roomCode})` : (role === 'guest' ? `🤝 GUEST (${roomCode})` : (role === 'bot' ? '🤖 VS BOT' : 'LOBBY')));
            setElText('battle-stat3', uiView === 'playing' ? `${Math.max(0, foe.hp)} / ${MAX_HP}` : `${MAX_HP} / ${MAX_HP}`);
            setElText('battle-best', wins);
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
                        reqSub.textContent = `Allow ${senderName} to join Room "${roomCode}"?`;
                    }
                }
            }

            const joinWaitMsg = document.getElementById('battle-join-wait-msg');
            if (joinWaitMsg && uiView === 'join_waiting') {
                joinWaitMsg.textContent = lastLobbyError || `⏳ "${myName}" has sent a request to join Room "${roomCode}"! Waiting for Host to press YES or NO...`;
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
            popups.push({ x, y, z: 46, text, col, life: 0.85, maxLife: 0.85 });
        }

        function recordHostEvent(x, y, kind, dmg) {
            hostEventSeq++;
            const ev = { id: hostEventSeq, x: Math.round(x), y: Math.round(y), kind, dmg: dmg || 0 };
            hostRecentEvents.push(ev);
            if (hostRecentEvents.length > 8) hostRecentEvents.shift();
            playHitVisual(ev);
        }

        function playHitVisual(ev) {
            if (ev.kind === 'wall') {
                spawnSparks(ev.x, ev.y, '#fde047', 7, 21);
                spawnSparks(ev.x, ev.y, '#94a3b8', 5, 21);
                wallHits.push({ x: ev.x, y: ev.y, life: 3.5 });
                if (wallHits.length > 24) wallHits.shift();
                safeSfx('tick');
            } else if (ev.kind === 'p1' || ev.kind === 'p2') {
                const col = ev.kind === 'p1' ? '#38bdf8' : '#ef4444';
                spawnSparks(ev.x, ev.y, col, 12, 24);
                spawnSparks(ev.x, ev.y, '#ffffff', 6, 24);
                addPopup(ev.x, ev.y, `-${ev.dmg || BULLET_DMG}`, '#fde047');
                safeSfx('bonk');
            }
        }

        // ---------------------------------------------------------------------
        // Match Start, Packing, Sync & Victory (+200 Coins!)
        // ---------------------------------------------------------------------
        function resetMatchArena(matchId) {
            currentMatchId = matchId || ('m_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6));
            p1 = makeFighter(SPAWN_P1.x, SPAWN_P1.y, 0);
            p2 = makeFighter(SPAWN_P2.x, SPAWN_P2.y, Math.PI);
            bullets = []; sparks = []; popups = []; wallHits = []; shells = [];
            matchWinner = ''; matchWinnerRole = '';
            guestWantsRematch = false;
            guestWantRematchId = '';
            guestRecentShots = [];
            hostRecentEvents = [];
            lastSeenHostEventSeq = 0;
            startBanner = { text: '⚔️ HIDE BEHIND WALLS • SHOOT TO WIN +200 💰!', life: 2.4 };
        }

        function beginBattleArena(asRole, oppName, matchId) {
            role = asRole;
            opponentName = oppName || (asRole === 'bot' ? 'CyberBot' : 'Player');
            uiView = 'playing';
            lastLobbyError = '';
            pendingReq = null;
            resetMatchArena(matchId);
            if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames('battle');
            if (Extra && typeof Extra.pauseAll === 'function') Extra.pauseAll('battle');
            active = true; paused = false;
            fireHeld = false;
            syncLobbyUI();
            setElText('battle-status', `⚔️ 3D BATTLE! ${getHostDisplayName()} (Blue Side) vs ${getGuestDisplayName()} (Red Side) • Hide behind walls & shoot to win +200 💰!`);
            safeSfx('fanfare');
            if (role === 'host' || role === 'guest') startPolling(140);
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
                matchId: currentMatchId,
                hostId: myClientId,
                hostName: myName,
                guestName: opponentName,
                decision: 'yes',
                reqIdHandled: reqHandledId,
                winnerRole: matchWinnerRole,
                winnerName: matchWinner,
                p1: {
                    x: Math.round(p1.x), y: Math.round(p1.y), ang: Number(p1.ang.toFixed(2)),
                    hp: p1.hp, recoil: Number(p1.recoil.toFixed(2)), muzzleT: Number(p1.muzzleT.toFixed(2)), hitFlash: Number(p1.hitFlash.toFixed(2))
                },
                p2Hp: p2.hp,
                p2HitFlash: Number(p2.hitFlash.toFixed(2)),
                bullets: bullets.slice(0, 22).map(b => ({
                    x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy), owner: b.owner
                })),
                events: hostRecentEvents.slice(-6)
            };
        }

        function packGuestState() {
            return {
                ts: Date.now(),
                req: { id: activeGuestReqId || myClientId, name: myName, ts: Date.now() },
                matchId: currentMatchId,
                x: Math.round(p2.x),
                y: Math.round(p2.y),
                ang: Number(p2.ang.toFixed(2)),
                recoil: Number(p2.recoil.toFixed(2)),
                muzzleT: Number(p2.muzzleT.toFixed(2)),
                recentShots: guestRecentShots.slice(-6),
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
                if (h && h.reqIdHandled === activeGuestReqId) {
                    if (h.decision === 'yes' && (h.status === 'playing' || h.status === 'finished')) {
                        beginBattleArena('guest', h.hostName || 'Host', h.matchId);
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
                            const stepDist = Math.hypot(safePos.x - p2.x, safePos.y - p2.y);
                            if (stepDist > 1.5) p2.walkPhase += Math.min(1.2, stepDist * 0.08);
                            p2.x += (safePos.x - p2.x) * 0.58;
                            p2.y += (safePos.y - p2.y) * 0.58;
                        }
                        if (typeof g.ang === 'number') p2.ang = g.ang;
                        if (typeof g.recoil === 'number') p2.recoil = Math.max(p2.recoil, g.recoil);
                        if (typeof g.muzzleT === 'number') p2.muzzleT = Math.max(p2.muzzleT, g.muzzleT);

                        const shots = Array.isArray(g.recentShots) ? g.recentShots : (g.shot ? [g.shot] : []);
                        for (const sh of shots) {
                            if (sh && sh.seq && sh.seq > lastSeenGuestShotSeq) {
                                lastSeenGuestShotSeq = sh.seq;
                                p2.recoil = 1; p2.muzzleT = 0.08;
                                if (typeof sh.x === 'number' && typeof sh.y === 'number' && Math.hypot(sh.x - p2.x, sh.y - p2.y) <= 95) {
                                    const peek = resolveWallCollision(sh.x, sh.y, PLAYER_RAD);
                                    p2.x = peek.x; p2.y = peek.y;
                                }
                                spawnShell(p2);
                                spawnBulletAuthoritative(p2, 2, sh.ang);
                            }
                        }
                    }
                } else if (role === 'guest' && h) {
                    // Auto-sync Rematch if Host started a brand new matchId!
                    if (h.matchId && h.matchId !== currentMatchId && h.status === 'playing' && !h.winnerRole) {
                        beginBattleArena('guest', h.hostName || opponentName, h.matchId);
                        return;
                    }
                    if (h.p1) {
                        const d1 = Math.hypot(h.p1.x - p1.x, h.p1.y - p1.y);
                        if (d1 > 1.5) p1.walkPhase += Math.min(1.2, d1 * 0.08);
                        p1.x += (h.p1.x - p1.x) * 0.58;
                        p1.y += (h.p1.y - p1.y) * 0.58;
                        p1.ang = h.p1.ang;
                        p1.hp = h.p1.hp;
                        if (typeof h.p1.recoil === 'number') p1.recoil = Math.max(p1.recoil, h.p1.recoil);
                        if (typeof h.p1.muzzleT === 'number') p1.muzzleT = Math.max(p1.muzzleT, h.p1.muzzleT);
                        if (typeof h.p1.hitFlash === 'number') p1.hitFlash = Math.max(p1.hitFlash, h.p1.hitFlash);
                    }
                    if (typeof h.p2Hp === 'number') p2.hp = h.p2Hp;
                    if (typeof h.p2HitFlash === 'number') p2.hitFlash = Math.max(p2.hitFlash, h.p2HitFlash);
                    if (Array.isArray(h.bullets)) {
                        bullets = h.bullets.map(b => ({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, owner: b.owner, life: 1.0 }));
                    }
                    if (Array.isArray(h.events)) {
                        for (const ev of h.events) {
                            if (ev && ev.id && ev.id > lastSeenHostEventSeq) {
                                lastSeenHostEventSeq = ev.id;
                                playHitVisual(ev);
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
                uiView = 'home';
                syncNameInputsFromAccount(false);
                setElText('battle-status', '⚔️ Battle... 3D Multiplayer! Press HOST to create a room code or JOIN to enter a friend\'s code!');
                syncLobbyUI();
                draw();
            },
            openHostSetup() {
                safeAudio();
                syncNameInputsFromAccount(false);
                const nameInp = document.getElementById('battle-name-input');
                myName = resolvePlayerName(nameInp, 'Host');
                if (!isGenericPlayerName(myName)) saveCustomNameIfGuest(myName);
                role = 'host'; lastLobbyError = ''; pendingReq = null; reqHandledId = '';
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
                    matchId: '',
                    hostId: myClientId,
                    hostName: myName,
                    decision: '',
                    reqIdHandled: ''
                });
                safeSfx('score');
                setElText('battle-status', `📡 Room Code "${roomCode}" is LIVE! Waiting for a player to join...`);
                syncLobbyUI();
                startPolling(400);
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
                uiView = 'join_waiting';
                activeGuestReqId = myClientId + '_' + (++guestReqSeq) + '_' + Date.now().toString(36);
                syncLobbyUI();
                await writeCloudField(roomCode, 'guestJson', {
                    ts: Date.now(),
                    req: { id: activeGuestReqId, name: myName, ts: Date.now() },
                    matchId: '',
                    x: SPAWN_P2.x, y: SPAWN_P2.y, ang: Math.PI, recentShots: []
                });
                safeSfx('score');
                setElText('battle-status', `⏳ "${myName}" has sent a request to join Room "${roomCode}"! Waiting for Host to press YES or NO...`);
                startPolling(400);
            },
            async acceptJoin() {
                if (role !== 'host' || !pendingReq) return;
                safeAudio();
                const req = pendingReq;
                reqHandledId = req.id;
                opponentName = req.name;
                pendingReq = null;
                beginBattleArena('host', opponentName);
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
            startSoloBot() {
                safeAudio();
                syncNameInputsFromAccount(false);
                const nameInp = document.getElementById('battle-name-input');
                myName = resolvePlayerName(nameInp, 'Player');
                if (!isGenericPlayerName(myName)) saveCustomNameIfGuest(myName);
                roomCode = 'BOT';
                beginBattleArena('bot', 'CyberBot');
            },
            rematch() {
                if (role === 'bot') {
                    beginBattleArena('bot', 'CyberBot');
                } else if (role === 'host') {
                    beginBattleArena('host', opponentName);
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
        // Shooting, Wall Blocking & Knockout Victory (+200 Coins!)
        // ---------------------------------------------------------------------
        function spawnBulletAuthoritative(shooter, ownerNum, ang) {
            const prevAng = shooter.ang;
            shooter.ang = ang;
            const muz = getGunMuzzle(shooter);
            shooter.ang = prevAng;
            // Strict muzzle clearance check: NEVER shoot through a wall you're hugging!
            const muzzleWall = raySegmentWallHit(shooter.x, shooter.y, muz.x, muz.y, 2);
            if (muzzleWall) {
                recordHostEvent(muzzleWall.x, muzzleWall.y, 'wall', 0);
                return;
            }
            bullets.push({
                x: muz.x, y: muz.y,
                vx: Math.cos(ang) * BULLET_SPD,
                vy: Math.sin(ang) * BULLET_SPD,
                owner: ownerNum, life: 1.8
            });
            safeSfx('laser');
        }

        function fireMine(forcedAng) {
            if (!active || paused || matchWinnerRole) return;
            const me = role === 'guest' ? p2 : p1;
            const foe = role === 'guest' ? p1 : p2;
            if (me.fireCd > 0) return;
            me.fireCd = FIRE_COOLDOWN;

            let ang;
            if (typeof forcedAng === 'number') {
                ang = forcedAng;
            } else if (mouseWorld.active) {
                ang = Math.atan2(mouseWorld.y - me.y, mouseWorld.x - me.x);
            } else {
                ang = Math.atan2(foe.y - me.y, foe.x - me.x);
            }
            me.ang = ang;
            me.recoil = 1.0;
            me.muzzleT = 0.085;
            spawnShell(me);

            if (role === 'guest') {
                guestShotSeq++;
                const sh = { seq: guestShotSeq, x: Math.round(me.x), y: Math.round(me.y), ang: Number(ang.toFixed(3)) };
                guestRecentShots.push(sh);
                if (guestRecentShots.length > 6) guestRecentShots.shift();
                // Instant local tracer preview (Host snapshot seamlessly replaces it!)
                const muz = getGunMuzzle(me);
                if (!raySegmentWallHit(me.x, me.y, muz.x, muz.y, 2)) {
                    bullets.push({ x: muz.x, y: muz.y, vx: Math.cos(ang) * BULLET_SPD, vy: Math.sin(ang) * BULLET_SPD, owner: 2, life: 0.35 });
                } else {
                    playHitVisual({ x: muz.x, y: muz.y, kind: 'wall' });
                }
                writeCloudField(roomCode, 'guestJson', packGuestState());
                safeSfx('laser');
            } else {
                spawnBulletAuthoritative(me, 1, ang);
            }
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
                if (pl.hpTrail > pl.hp) pl.hpTrail = Math.max(pl.hp, pl.hpTrail - dt * 52);
                else pl.hpTrail = pl.hp;
            }

            // Local player movement (WASD / Arrows / D-Pad)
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
                const spd = 235;
                const nx = me.x + (mx / Math.max(1, ml)) * spd * dt;
                const ny = me.y + (my / Math.max(1, ml)) * spd * dt;
                const mv = resolveWallCollision(nx, ny, PLAYER_RAD);
                const moved = Math.hypot(mv.x - me.x, mv.y - me.y);
                me.x = mv.x; me.y = mv.y;
                if (moved > 0.3) me.walkPhase += moved * 0.14;
            }

            // Smooth Aiming: mouse cursor on PC, opponent-tracking on touch/keyboard
            if (mouseWorld.active && (performance.now() - mouseWorld.lastMoveTs) < 8000) {
                me.ang = Math.atan2(mouseWorld.y - me.y, mouseWorld.x - me.x);
            } else {
                me.ang = Math.atan2(foe.y - me.y, foe.x - me.x);
            }

            if (keys.Space || fireHeld) fireMine();

            // Smart Tactical Cover Bot AI (Practice vs Bot)
            if (role === 'bot') {
                const blocked = Boolean(getShieldingWall(p1.x, p1.y, p2.x, p2.y));
                let targetX = W - 135;
                let targetY = MID_Y + Math.sin(animT * 1.45) * 145;
                // Duck behind a Red cover wall if hurt or right after shooting!
                if (p2.hp <= 40 && Math.sin(animT * 2.2) > -0.1) {
                    const shelter = p1.y < MID_Y ? WALLS[5] : WALLS[6];
                    targetX = shelter.x + 38;
                    targetY = shelter.y;
                } else if (blocked) {
                    // Strafe vertically to peek around the blocking wall!
                    targetX = W - 165;
                    targetY = p1.y < MID_Y ? 90 : (H - 72);
                }
                const bdx = targetX - p2.x, bdy = targetY - p2.y, bd = Math.hypot(bdx, bdy) || 1;
                if (bd > 8) {
                    const bm = resolveWallCollision(p2.x + (bdx / bd) * 150 * dt, p2.y + (bdy / bd) * 150 * dt, PLAYER_RAD);
                    const bMoved = Math.hypot(bm.x - p2.x, bm.y - p2.y);
                    p2.x = bm.x; p2.y = bm.y;
                    if (bMoved > 0.3) p2.walkPhase += bMoved * 0.14;
                }
                p2.ang = Math.atan2(p1.y - p2.y, p1.x - p2.x);
                if (p2.fireCd <= 0 && !blocked) {
                    p2.fireCd = 0.68;
                    p2.recoil = 1.0; p2.muzzleT = 0.085;
                    spawnShell(p2);
                    const spread = (Math.random() - 0.5) * 0.12;
                    spawnBulletAuthoritative(p2, 2, p2.ang + spread);
                }
            }

            // Bullet Physics (Host & Bot authoritative; Guest smooth local prediction)
            for (let i = bullets.length - 1; i >= 0; i--) {
                const b = bullets[i];
                const oldX = b.x, oldY = b.y;
                b.life -= dt;
                b.x += b.vx * dt;
                b.y += b.vy * dt;

                // Continuous wall & arena boundary check (zero tunneling!)
                const wallHit = raySegmentWallHit(oldX, oldY, b.x, b.y, 3);
                const outOfBounds = b.x < ARENA.x0 || b.x > ARENA.x1 || b.y < ARENA.y0 || b.y > ARENA.y1;

                if (role === 'host' || role === 'bot') {
                    const target = b.owner === 1 ? p2 : p1;
                    const pHit = raySegmentPlayerHit(oldX, oldY, b.x, b.y, target.x, target.y, PLAYER_RAD + 5);

                    // Whichever hits FIRST along the segment wins — hiding behind a wall protects you!
                    if (wallHit && (!pHit || wallHit.t <= pHit.t)) {
                        recordHostEvent(wallHit.x, wallHit.y, 'wall', 0);
                        bullets.splice(i, 1);
                        continue;
                    }
                    if (pHit) {
                        bullets.splice(i, 1);
                        target.hp = Math.max(0, target.hp - BULLET_DMG);
                        target.hitFlash = 0.18;
                        recordHostEvent(target.x, target.y, b.owner === 1 ? 'p2' : 'p1', BULLET_DMG);

                        if (target.hp <= 0) {
                            const wRole = b.owner === 1 ? 'host' : (role === 'bot' ? 'bot' : 'guest');
                            const wName = wRole === 'host' ? getHostDisplayName() : getGuestDisplayName();
                            matchWinnerRole = wRole;
                            matchWinner = wName;
                            if (role === 'host') {
                                writeCloudField(roomCode, 'hostJson', packHostState());
                            }
                            finishMatch(wRole, wName);
                            return;
                        }
                        continue;
                    }
                } else if (wallHit) {
                    bullets.splice(i, 1);
                    continue;
                }

                if (b.life <= 0 || outOfBounds) {
                    if (outOfBounds && (role === 'host' || role === 'bot')) {
                        const cx = Math.max(ARENA.x0, Math.min(ARENA.x1, b.x));
                        const cy = Math.max(ARENA.y0, Math.min(ARENA.y1, b.y));
                        recordHostEvent(cx, cy, 'wall', 0);
                    }
                    bullets.splice(i, 1);
                }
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

            // Network sync heartbeat (~9Hz Firestore + instant local BroadcastChannel)
            if (role === 'host' || role === 'guest') {
                syncAccum += dt;
                if (syncAccum >= 0.11) {
                    syncAccum = 0;
                    if (role === 'host') writeCloudField(roomCode, 'hostJson', packHostState());
                    else writeCloudField(roomCode, 'guestJson', packGuestState());
                }
            }
            updateHud();
        }

        // ---------------------------------------------------------------------
        // 3D & 2D Rendering (Crisp 3D Tactical Walls, 3D Soldiers with Guns,
        // Laser Sight, Overhead + Top Health Bars, Victory Screen!)
        // ---------------------------------------------------------------------
        function hpColor(pct) {
            if (pct > 0.55) return '#22c55e';
            if (pct > 0.25) return '#facc15';
            return '#ef4444';
        }

        function draw3DWall(C3, cam, wall, isShieldingMe) {
            const x0 = wall.x - wall.w * 0.5, x1 = wall.x + wall.w * 0.5;
            const y0 = wall.y - wall.h * 0.5, y1 = wall.y + wall.h * 0.5;
            // Soft cast floor shadow behind/beside wall
            const sh0 = cam.project(x0 - 6, y0 - 4, 0.4);
            const sh1 = cam.project(x1 + 10, y0 - 4, 0.4);
            const sh2 = cam.project(x1 + 10, y1 + 8, 0.4);
            const sh3 = cam.project(x0 - 6, y1 + 8, 0.4);
            C3.drawQuad(ctx, [sh0, sh1, sh2, sh3], 'rgba(2, 6, 23, 0.44)', null);

            const accent = wall.team === 'blue' ? '#38bdf8' : (wall.team === 'red' ? '#f87171' : '#facc15');
            const bodyCol = wall.team === 'blue' ? '#334155' : (wall.team === 'red' ? '#3f2e38' : '#3b4252');
            const topCol = wall.team === 'blue' ? '#64748b' : (wall.team === 'red' ? '#6b4c58' : '#71717a');

            // Main concrete/steel bunker block
            C3.drawBox(ctx, cam, x0, y0, x1, y1, 0, wall.zH - 5, bodyCol, {
                top: '#475569',
                front: C3.shade(bodyCol, 0.88),
                side: C3.shade(bodyCol, 0.65),
                stroke: 'rgba(15, 23, 42, 0.85)',
                lw: 1.4
            });

            // Armored top cap with team / cover accent glow!
            const capPts = C3.drawBox(ctx, cam, x0 - 1.5, y0 - 1.5, x1 + 1.5, y1 + 1.5, wall.zH - 5, wall.zH, topCol, {
                top: isShieldingMe ? '#0ea5e9' : topCol,
                front: isShieldingMe ? '#38bdf8' : accent,
                side: C3.shade(accent, 0.72),
                stroke: isShieldingMe ? '#67e8f9' : '#0f172a',
                lw: isShieldingMe ? 2 : 1.2
            });

            // Tactical center stripe along the wall's long top axis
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

        function draw3DSoldier(C3, cam, pl, isP1, name, isMe) {
            const teamMain = isP1 ? '#2563eb' : '#dc2626';
            const teamLight = isP1 ? '#38bdf8' : '#fb7185';
            const teamDark = isP1 ? '#1e3a8a' : '#7f1d1d';
            const flash = pl.hitFlash > 0;
            const alive = pl.hp > 0;

            // Ground shadow & tactical team ring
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
                // Knocked out marker on ground
                C3.drawBox(ctx, cam, pl.x - 14, pl.y - 10, pl.x + 14, pl.y + 10, 0, 8, teamDark, { top: teamMain, stroke: '#020617' });
                const kp = cam.project(pl.x, pl.y, 26);
                ctx.fillStyle = '#f87171'; ctx.font = '900 14px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText('💀 KO!', kp.x, kp.y);
                return;
            }

            // Animated 3D Boots / Legs
            const stride = Math.sin(pl.walkPhase) * 4.5;
            const fx = Math.cos(pl.ang), fy = Math.sin(pl.ang);
            const sx = -fy, sy = fx;
            const lFootX = pl.x + sx * 5 + fx * stride, lFootY = pl.y + sy * 5 + fy * stride;
            const rFootX = pl.x - sx * 5 - fx * stride, rFootY = pl.y - sy * 5 - fy * stride;
            C3.drawBox(ctx, cam, lFootX - 4, lFootY - 4, lFootX + 4, lFootY + 4, 0, 10, '#1e293b', { top: '#334155', stroke: '#020617' });
            C3.drawBox(ctx, cam, rFootX - 4, rFootY - 4, rFootX + 4, rFootY + 4, 0, 10, '#1e293b', { top: '#334155', stroke: '#020617' });

            // 3D Armored Torso
            const bob = Math.abs(Math.sin(pl.walkPhase)) * 1.8;
            C3.drawBox(ctx, cam, pl.x - 10, pl.y - 8, pl.x + 10, pl.y + 8, 10 + bob, 27 + bob, flash ? '#ffffff' : teamMain, {
                top: flash ? '#ffffff' : teamLight,
                front: flash ? '#ffffff' : teamMain,
                side: flash ? '#e2e8f0' : teamDark,
                stroke: '#020617', lw: 1.3
            });

            // 3D Rubik's Cube Head!
            const headCol = flash ? '#ffffff' : teamLight;
            C3.drawRubikCube3D(ctx, cam, pl.x, pl.y, 27 + bob, 17, {
                height: 15, shadow: false,
                topColors: [headCol, '#ffffff', headCol, '#fde047', headCol, '#fde047', headCol, '#ffffff', headCol],
                frontColors: [headCol, '#0f172a', headCol, '#0f172a', '#fde047', '#0f172a', headCol, '#ffffff', headCol]
            });

            // Directional glowing visor eyes on head facing pl.ang
            const eyeL = cam.project(pl.x + fx * 8.5 + sx * 3.5, pl.y + fy * 8.5 + sy * 3.5, 35 + bob);
            const eyeR = cam.project(pl.x + fx * 8.5 - sx * 3.5, pl.y + fy * 8.5 - sy * 3.5, 35 + bob);
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.arc(eyeL.x, eyeL.y, 2.2 * eyeL.s, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(eyeR.x, eyeR.y, 2.2 * eyeR.s, 0, Math.PI * 2); ctx.fill();

            // Detailed 3D Tactical Rifle / Gun held on right side with recoil!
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
            // Gun stock + heavy receiver body
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 7.5 * pRecv.s;
            ctx.beginPath(); ctx.moveTo(pStock.x, pStock.y); ctx.lineTo(pRecv.x, pRecv.y); ctx.stroke();
            ctx.strokeStyle = '#475569'; ctx.lineWidth = 4.6 * pRecv.s;
            ctx.beginPath(); ctx.moveTo(pStock.x, pStock.y); ctx.lineTo(pRecv.x, pRecv.y); ctx.stroke();
            // Extended metal gun barrel
            ctx.strokeStyle = '#020617'; ctx.lineWidth = 4.8 * pTip.s;
            ctx.beginPath(); ctx.moveTo(pRecv.x, pRecv.y); ctx.lineTo(pTip.x, pTip.y); ctx.stroke();
            ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.4 * pTip.s;
            ctx.beginPath(); ctx.moveTo(pRecv.x, pRecv.y); ctx.lineTo(pTip.x, pTip.y); ctx.stroke();
            // Glowing team energy rail / scope on top of rifle
            ctx.strokeStyle = teamLight; ctx.lineWidth = 2.2 * pRecv.s;
            ctx.beginPath(); ctx.moveTo(pRail0.x, pRail0.y); ctx.lineTo(pRail1.x, pRail1.y); ctx.stroke();

            // Bright 3D Star Muzzle Flash when firing!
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

            // Floating 3D Overhead Health Bar + Player Name!
            const lp = cam.project(pl.x, pl.y, 55 + bob);
            const bw = 62, bh = 9;
            const bx = lp.x - bw * 0.5, by = lp.y - 10;
            const pct = Math.max(0, pl.hp / pl.maxHp);
            const trailPct = Math.max(0, pl.hpTrail / pl.maxHp);

            ctx.save();
            ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
            ctx.beginPath(); ctx.roundRect(bx - 2, by - 2, bw + 4, bh + 4, 5); ctx.fill();
            ctx.strokeStyle = isMe ? '#fde047' : 'rgba(148,163,184,0.65)'; ctx.lineWidth = 1.2; ctx.stroke();
            // White damage drain trail
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.roundRect(bx, by, bw * trailPct, bh, 3); ctx.fill();
            // Vibrant color-coded HP fill
            ctx.fillStyle = hpColor(pct);
            ctx.beginPath(); ctx.roundRect(bx, by, bw * pct, bh, 3); ctx.fill();
            // Crisp Name Tag above HP bar
            ctx.font = '800 11px Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillStyle = '#020617';
            const label = isMe ? `${name} (YOU)` : name;
            ctx.fillText(label, lp.x + 1, by - 5);
            ctx.fillStyle = isMe ? '#fde047' : '#ffffff';
            ctx.fillText(label, lp.x, by - 6);
            ctx.restore();
        }

        function drawLaserSight(C3, cam, me, foe, use3D) {
            if (!active || matchWinnerRole || me.hp <= 0) return;
            const muz = getGunMuzzle(me);
            const maxLen = 720;
            const endX = muz.x + Math.cos(me.ang) * maxLen;
            const endY = muz.y + Math.sin(me.ang) * maxLen;

            // Stop at arena edge, wall, or opponent!
            let hitX = endX, hitY = endY, blockedByWall = false;
            const wHit = raySegmentWallHit(me.x, me.y, endX, endY, 2);
            const pHit = foe.hp > 0 ? raySegmentPlayerHit(me.x, me.y, endX, endY, foe.x, foe.y, PLAYER_RAD + 4) : null;
            if (wHit && (!pHit || wHit.t <= pHit.t)) {
                hitX = wHit.x; hitY = wHit.y; blockedByWall = true;
            } else if (pHit) {
                hitX = pHit.x; hitY = pHit.y;
            } else {
                // Clamp to arena bounds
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
            ctx.strokeStyle = blockedByWall ? 'rgba(248, 113, 113, 0.36)' : 'rgba(56, 189, 248, 0.42)';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([6, 6]);
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            ctx.setLineDash([]);
            // Glowing laser target dot!
            ctx.fillStyle = blockedByWall ? '#f87171' : '#38bdf8';
            ctx.beginPath(); ctx.arc(b.x, b.y, 3.6, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        function drawTopHealthBarsHUD(inCover) {
            const hName = getHostDisplayName();
            const gName = getGuestDisplayName();
            const barW = 242, barH = 18;
            const yTop = 10;

            ctx.save();
            // Top bar glass backdrop
            ctx.fillStyle = 'rgba(2, 6, 23, 0.84)';
            ctx.fillRect(0, 0, W, 52);
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(0, 52); ctx.lineTo(W, 52); ctx.stroke();

            // LEFT: BLUE SIDE (HOST) HEALTH BAR
            const lx = 16;
            const p1Pct = Math.max(0, p1.hp / p1.maxHp);
            const p1Trail = Math.max(0, p1.hpTrail / p1.maxHp);
            ctx.fillStyle = '#38bdf8'; ctx.font = '900 12px Outfit, sans-serif'; ctx.textAlign = 'left';
            ctx.fillText(`🔵 ${hName}${role !== 'guest' ? ' (YOU)' : ''}`, lx, yTop + 10);
            ctx.fillStyle = '#e2e8f0'; ctx.textAlign = 'right';
            ctx.fillText(`${p1.hp} / ${MAX_HP} HP`, lx + barW, yTop + 10);

            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.roundRect(lx, yTop + 15, barW, barH, 6); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.roundRect(lx + 2, yTop + 17, Math.max(0, (barW - 4) * p1Trail), barH - 4, 4); ctx.fill();
            ctx.fillStyle = hpColor(p1Pct);
            ctx.beginPath(); ctx.roundRect(lx + 2, yTop + 17, Math.max(0, (barW - 4) * p1Pct), barH - 4, 4); ctx.fill();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(lx, yTop + 15, barW, barH, 6); ctx.stroke();

            // RIGHT: RED SIDE (GUEST / BOT) HEALTH BAR
            const rx = W - 16 - barW;
            const p2Pct = Math.max(0, p2.hp / p2.maxHp);
            const p2Trail = Math.max(0, p2.hpTrail / p2.maxHp);
            ctx.fillStyle = '#e2e8f0'; ctx.font = '900 12px Outfit, sans-serif'; ctx.textAlign = 'left';
            ctx.fillText(`${p2.hp} / ${MAX_HP} HP`, rx, yTop + 10);
            ctx.fillStyle = '#fb7185'; ctx.textAlign = 'right';
            ctx.fillText(`${gName}${role === 'guest' ? ' (YOU)' : ''} 🔴`, rx + barW, yTop + 10);

            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.roundRect(rx, yTop + 15, barW, barH, 6); ctx.fill();
            const t2W = Math.max(0, (barW - 4) * p2Trail);
            const f2W = Math.max(0, (barW - 4) * p2Pct);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.roundRect(rx + barW - 2 - t2W, yTop + 17, t2W, barH - 4, 4); ctx.fill();
            ctx.fillStyle = hpColor(p2Pct);
            ctx.beginPath(); ctx.roundRect(rx + barW - 2 - f2W, yTop + 17, f2W, barH - 4, 4); ctx.fill();
            ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(rx, yTop + 15, barW, barH, 6); ctx.stroke();

            // CENTER: VS + COVER STATUS / PRIZE BADGE
            ctx.textAlign = 'center';
            ctx.fillStyle = '#fde047'; ctx.font = '900 15px DynaPuff, sans-serif';
            ctx.fillText('⚔️ VS', W * 0.5, 22);
            if (inCover && active && !matchWinnerRole) {
                ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
                ctx.beginPath(); ctx.roundRect(W * 0.5 - 64, 28, 128, 18, 9); ctx.fill();
                ctx.strokeStyle = '#34d399'; ctx.lineWidth = 1.2; ctx.stroke();
                ctx.fillStyle = '#6ee7b7'; ctx.font = '800 10.5px Outfit, sans-serif';
                ctx.fillText('🛡️ HIDDEN IN COVER', W * 0.5, 40.5);
            } else {
                ctx.fillStyle = '#cbd5e1'; ctx.font = '800 10.5px Outfit, sans-serif';
                ctx.fillText(`WIN = +${WIN_COINS} 💰`, W * 0.5, 40.5);
            }
            ctx.restore();
        }

        function drawVictoryOverlay() {
            const iWon = (role === 'guest') ? (matchWinnerRole === 'guest') : (matchWinnerRole === 'host');
            const loserName = (matchWinnerRole === 'host') ? getGuestDisplayName() : getHostDisplayName();
            ctx.save();
            ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
            ctx.fillRect(0, 52, W, H - 52);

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

            // Rematch Button
            ctx.fillStyle = '#16a34a';
            ctx.beginPath(); ctx.roundRect(REMATCH_BTN.x, REMATCH_BTN.y, REMATCH_BTN.w, REMATCH_BTN.h, 11); ctx.fill();
            ctx.strokeStyle = '#86efac'; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.font = '900 15px DynaPuff, sans-serif'; ctx.textBaseline = 'middle';
            ctx.fillText('🔄 REMATCH', REMATCH_BTN.x + REMATCH_BTN.w * 0.5, REMATCH_BTN.y + REMATCH_BTN.h * 0.5);

            // Lobby Button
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

            // Atmospheric 3D Arena Sky Backdrop
            const sky = ctx.createLinearGradient(0, 0, 0, H);
            sky.addColorStop(0, '#04091a');
            sky.addColorStop(0.45, '#0b1733');
            sky.addColorStop(1, '#050b18');
            ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

            // Subtle Blue vs Red stadium corner spotlights
            const glowL = ctx.createRadialGradient(80, 68, 10, 80, 68, 260);
            glowL.addColorStop(0, 'rgba(56, 189, 248, 0.22)'); glowL.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = glowL; ctx.fillRect(0, 0, W * 0.5, H);
            const glowR = ctx.createRadialGradient(W - 80, 68, 10, W - 80, 68, 260);
            glowR.addColorStop(0, 'rgba(248, 113, 113, 0.22)'); glowR.addColorStop(1, 'rgba(248, 113, 113, 0)');
            ctx.fillStyle = glowR; ctx.fillRect(W * 0.5, 0, W * 0.5, H);

            const me = role === 'guest' ? p2 : p1;
            const foe = role === 'guest' ? p1 : p2;
            const shieldWall = (uiView === 'playing' && !matchWinnerRole) ? getShieldingWall(foe.x, foe.y, me.x, me.y) : null;

            if (use3D) {
                const cam = getCam();
                // 3D Arena Raised Floor Slab
                C3.drawBox(ctx, cam, ARENA.x0, ARENA.y0, ARENA.x1, ARENA.y1, -24, 0, '#0f172a', {
                    top: '#111d36', front: '#070e20', side: '#050b19', stroke: '#38bdf8', lw: 1.8
                });

                // Left Blue Base & Right Red Base Floor Zones!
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

                // Perspective Tactical Floor Grid + Center Line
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
                // Center dashed divider line
                const m0 = cam.project(MID_X, ARENA.y0 + 4, 0.6), m1 = cam.project(MID_X, ARENA.y1 - 4, 0.6);
                ctx.strokeStyle = 'rgba(250, 204, 21, 0.42)'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]);
                ctx.beginPath(); ctx.moveTo(m0.x, m0.y); ctx.lineTo(m1.x, m1.y); ctx.stroke();
                ctx.setLineDash([]);

                // Painted side stencils on the 3D floor (clear of bottom D-pad & Shoot buttons!)
                const bTxt = cam.project(108, ARENA.y0 + 30, 0.8);
                const rTxt = cam.project(W - 108, ARENA.y0 + 30, 0.8);
                ctx.font = '900 11px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillStyle = 'rgba(125, 211, 252, 0.62)'; ctx.fillText('BLUE SIDE', bTxt.x, bTxt.y);
                ctx.fillStyle = 'rgba(253, 164, 175, 0.62)'; ctx.fillText('RED SIDE', rTxt.x, rTxt.y);
                ctx.restore();

                // Back & Side 3D Perimeter Parapet Walls
                C3.drawBox(ctx, cam, ARENA.x0 - 8, ARENA.y0 - 10, ARENA.x1 + 8, ARENA.y0, 0, 22, '#1e293b', { top: '#475569', front: '#334155', stroke: '#0f172a' });
                C3.drawBox(ctx, cam, ARENA.x0 - 10, ARENA.y0, ARENA.x0, ARENA.y1, 0, 18, '#1e3a8a', { top: '#38bdf8', front: '#1d4ed8', stroke: '#0f172a' });
                C3.drawBox(ctx, cam, ARENA.x1, ARENA.y0, ARENA.x1 + 10, ARENA.y1, 0, 18, '#7f1d1d', { top: '#fb7185', front: '#dc2626', stroke: '#0f172a' });

                // Tactical Laser Aim Sight (stops at walls!)
                drawLaserSight(C3, cam, me, foe, true);

                // Brass shell casings on floor
                for (const sh of shells) {
                    const sp = cam.project(sh.x, sh.y, sh.z);
                    ctx.fillStyle = '#fbbf24'; ctx.fillRect(sp.x - 1.5, sp.y - 1.5, 3, 2);
                }

                // Exact Topological 3D Depth Sort of Walls, Soldiers & Bullets!
                const ents = [];
                for (const wall of WALLS) {
                    ents.push({
                        kind: 'wall', wall,
                        x0: wall.x - wall.w * 0.5, x1: wall.x + wall.w * 0.5,
                        y0: wall.y - wall.h * 0.5, y1: wall.y + wall.h * 0.5,
                        cx: wall.x, cy: wall.y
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
                for (const b of bullets) {
                    ents.push({
                        kind: 'b', b,
                        x0: b.x - 4, x1: b.x + 4, y0: b.y - 4, y1: b.y + 4, cx: b.x, cy: b.y
                    });
                }

                const ordered = topoSort3D(ents, cam.cx);
                for (const e of ordered) {
                    if (e.kind === 'wall') {
                        draw3DWall(C3, cam, e.wall, shieldWall === e.wall);
                    } else if (e.kind === 'p') {
                        draw3DSoldier(C3, cam, e.p, e.isP1, e.name, e.isMe);
                    } else {
                        const b = e.b;
                        // Ground shadow + bright 3D glowing tracer streak at gun height z = 21
                        const sh = cam.project(b.x, b.y, 0.8);
                        ctx.fillStyle = 'rgba(2, 6, 23, 0.35)';
                        ctx.beginPath(); ctx.arc(sh.x, sh.y, 3.2 * sh.s, 0, Math.PI * 2); ctx.fill();

                        const bHead = cam.project(b.x, b.y, 21);
                        const bTail = cam.project(b.x - b.vx * 0.036, b.y - b.vy * 0.036, 21);
                        ctx.save();
                        ctx.lineCap = 'round';
                        ctx.strokeStyle = b.owner === 1 ? '#38bdf8' : '#fb7185';
                        ctx.lineWidth = 5.5 * bHead.s;
                        ctx.beginPath(); ctx.moveTo(bTail.x, bTail.y); ctx.lineTo(bHead.x, bHead.y); ctx.stroke();
                        ctx.strokeStyle = '#ffffff';
                        ctx.lineWidth = 2.2 * bHead.s;
                        ctx.beginPath(); ctx.moveTo(bTail.x, bTail.y); ctx.lineTo(bHead.x, bHead.y); ctx.stroke();
                        ctx.restore();
                    }
                }

                // Wall bullet scorch marks & sparks & floating damage numbers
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
                    ctx.font = '900 16px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                    ctx.fillStyle = '#020617'; ctx.fillText(pop.text, pp.x + 1.5, pp.y + 1.5);
                    ctx.fillStyle = pop.col; ctx.fillText(pop.text, pp.x, pp.y);
                    ctx.restore();
                }
            } else {
                // Clean 2D Top-Down Tactical Mode
                ctx.fillStyle = '#0f172a'; ctx.fillRect(ARENA.x0, ARENA.y0, ARENA.x1 - ARENA.x0, ARENA.y1 - ARENA.y0);
                ctx.fillStyle = 'rgba(37,99,235,0.18)'; ctx.fillRect(ARENA.x0, ARENA.y0, 170, ARENA.y1 - ARENA.y0);
                ctx.fillStyle = 'rgba(220,38,38,0.18)'; ctx.fillRect(ARENA.x1 - 170, ARENA.y0, 170, ARENA.y1 - ARENA.y0);
                ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3; ctx.strokeRect(ARENA.x0, ARENA.y0, ARENA.x1 - ARENA.x0, ARENA.y1 - ARENA.y0);
                drawLaserSight(null, null, me, foe, false);
                for (const wall of WALLS) {
                    ctx.fillStyle = shieldWall === wall ? '#0284c7' : '#475569';
                    ctx.fillRect(wall.x - wall.w * 0.5, wall.y - wall.h * 0.5, wall.w, wall.h);
                    ctx.strokeStyle = shieldWall === wall ? '#67e8f9' : '#94a3b8'; ctx.lineWidth = 2;
                    ctx.strokeRect(wall.x - wall.w * 0.5, wall.y - wall.h * 0.5, wall.w, wall.h);
                }
                for (const item of [{ p: p1, col: '#38bdf8', name: getHostDisplayName() }, { p: p2, col: '#ef4444', name: getGuestDisplayName() }]) {
                    const pl = item.p;
                    ctx.fillStyle = item.col; ctx.beginPath(); ctx.arc(pl.x, pl.y, 15, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 5;
                    ctx.beginPath(); ctx.moveTo(pl.x, pl.y); ctx.lineTo(pl.x + Math.cos(pl.ang) * 24, pl.y + Math.sin(pl.ang) * 24); ctx.stroke();
                    ctx.fillStyle = '#020617'; ctx.fillRect(pl.x - 24, pl.y - 26, 48, 7);
                    ctx.fillStyle = hpColor(pl.hp / pl.maxHp); ctx.fillRect(pl.x - 23, pl.y - 25, Math.max(0, (pl.hp / pl.maxHp) * 46), 5);
                }
                for (const b of bullets) {
                    ctx.fillStyle = b.owner === 1 ? '#38bdf8' : '#fb7185';
                    ctx.beginPath(); ctx.arc(b.x, b.y, 4.5, 0, Math.PI * 2); ctx.fill();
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

                    // Right Shoot / Fire Button
                    ctx.fillStyle = fireHeld ? 'rgba(220, 38, 38, 0.96)' : 'rgba(239, 68, 68, 0.86)';
                    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.arc(FIRE_BTN.x, FIRE_BTN.y, FIRE_BTN.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#ffffff'; ctx.font = '900 13px DynaPuff, sans-serif';
                    ctx.fillText('🔫 SHOOT', FIRE_BTN.x, FIRE_BTN.y);
                    ctx.restore();
                }
            }

            if (startBanner.life > 0 && !matchWinnerRole && !overlayTitle) {
                ctx.save();
                ctx.fillStyle = 'rgba(15,23,42,0.88)';
                ctx.beginPath(); ctx.roundRect(W * 0.5 - 230, 62, 460, 32, 10); ctx.fill();
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.5; ctx.stroke();
                ctx.fillStyle = '#fde047'; ctx.font = '900 14px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(startBanner.text, W * 0.5, 83);
                ctx.restore();
            }

            if (matchWinnerRole && uiView === 'playing') {
                drawVictoryOverlay();
            } else if (overlayTitle) {
                ctx.save();
                ctx.fillStyle = 'rgba(2, 6, 23, 0.72)'; ctx.fillRect(0, 52, W, H - 52);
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

            // Fire Button (auto-aims enemy unless mouse aim active on desktop)
            if (Math.hypot(pt.x - FIRE_BTN.x, pt.y - FIRE_BTN.y) <= FIRE_BTN.r + 14) {
                fireHeld = true; firePtrId = e.pointerId;
                if (e.pointerType === 'touch') mouseWorld.active = false;
                try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
                fireMine();
                return;
            }
            // D-Pad movement
            if (Math.hypot(pt.x - DPAD_CX, pt.y - DPAD_CY) <= DPAD_R + 24) {
                const dx = pt.x - DPAD_CX, dy = pt.y - DPAD_CY, d = Math.hypot(dx, dy);
                dpadPtr = { id: e.pointerId, dx: d > 5 ? dx / Math.max(d, 26) : 0, dy: d > 5 ? dy / Math.max(d, 26) : 0 };
                try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
                return;
            }
            // Tap / Click anywhere on the 3D battlefield -> Aim right there and Shoot!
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

        // Keep Home & Join name inputs synced, support Enter keys, and auto-sync signed-in account name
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

        // Allow pressing Enter inside the room code inputs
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
            uiView, role, roomCode, myName, opponentName, pendingReq, lastLobbyError, active,
            matchId: currentMatchId, matchWinner, matchWinnerRole, winCoins: WIN_COINS,
            wallCount: WALLS.length,
            p1: { x: Math.round(p1.x), y: Math.round(p1.y), hp: p1.hp, maxHp: p1.maxHp },
            p2: { x: Math.round(p2.x), y: Math.round(p2.y), hp: p2.hp, maxHp: p2.maxHp },
            inCover: Boolean(getShieldingWall(role === 'guest' ? p1.x : p2.x, role === 'guest' ? p1.y : p2.y, role === 'guest' ? p2.x : p1.x, role === 'guest' ? p2.y : p1.y)),
            bulletCount: bullets.length
        });
        global.__battleTestFire = (ang) => fireMine(ang);
        global.__battleTestSetPos = (which, x, y) => {
            const t = which === 'p2' ? p2 : p1;
            const mv = resolveWallCollision(x, y, PLAYER_RAD);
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
