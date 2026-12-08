// =============================================================================
// ⚔️ BATTLE... (GAME #187) — REAL CROSS-DEVICE MULTIPLAYER 3D ARENA!
// Host -> Type Code -> Press "Set Code" -> Guest Presses Join & Types Code ->
// Host Sees Request ("A player wants to join!") with YES / NO Buttons ->
// Press YES -> Both Players Spawn Together on the Live 3D / 2D Battle Arena!
// Dual Transport: Google Firestore REST (cross-device) + BroadcastChannel (instant local)!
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
            isTypingTarget, getCanvasPoint, drawOverlay, drawMiniCubie,
            registerGame
        } = H_API;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_battle_best';
        const ROOM_COLLECTION = 'battle_rooms';
        const LOCAL_PREFIX = 'cube_battle_room_v1_';
        const FIREBASE_PROJECT = (global.CUBE_FIREBASE_CONFIG && global.CUBE_FIREBASE_CONFIG.projectId) || 'cube4fun-eefe2';

        const DPAD_CX = 82, DPAD_CY = H - 82, DPAD_R = 50;
        const FIRE_BTN = { x: W - 74, y: H - 64, r: 44 };
        const PILLARS = [
            { x: 245, y: 155, w: 68, h: 52 },
            { x: 535, y: 155, w: 68, h: 52 },
            { x: 245, y: 325, w: 68, h: 52 },
            { x: 535, y: 325, w: 68, h: 52 }
        ];

        const myClientId = 'p_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36);
        let bc = null;
        try { if (typeof BroadcastChannel !== 'undefined') bc = new BroadcastChannel('cube4fun_battle_v1'); } catch (_) {}

        // Lobby & Match State
        let uiView = 'home'; // home | host_setup | host_waiting | join_setup | join_waiting | playing
        let role = 'none';   // none | host | guest | bot
        let roomCode = '';
        let myName = 'Player';
        let opponentName = 'Rival';
        let pendingReq = null; // { id, name, ts }
        let reqHandledId = '';
        let activeGuestReqId = '';
        let lastLobbyError = '';
        let wins = readBestScore(BEST_KEY);

        let active = false, paused = false, raf = null, lastTs = 0;
        let pollTimer = null, syncAccum = 0, animT = 0;
        let p1 = { x: 115, y: H / 2, ang: 0, hp: 5, maxHp: 5, fireCd: 0, invuln: 0, rounds: 0, rapidT: 0 };
        let p2 = { x: W - 115, y: H / 2, ang: Math.PI, hp: 5, maxHp: 5, fireCd: 0, invuln: 0, rounds: 0, rapidT: 0 };
        let bullets = [], sparks = [], powerups = [];
        let matchWinner = '', roundBanner = { text: '', life: 0 };
        let guestShotSeq = 0, lastSeenGuestShotSeq = 0;
        let pendingGuestShot = null;

        const keys = Object.create(null);
        let dpadPtr = { id: null, dx: 0, dy: 0 };
        let aimPt = { x: W / 2, y: H / 2 };

        function defaultPlayerName(fallback) {
            try {
                if (global.CubeAccounts && typeof global.CubeAccounts.getActiveAccount === 'function') {
                    const acc = global.CubeAccounts.getActiveAccount();
                    if (acc && acc.name) return String(acc.name).slice(0, 14);
                }
            } catch (_) {}
            return fallback;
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
                    // Prefer fresher local mirror if BroadcastChannel/same-device just updated it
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

        function getCam() {
            const C3 = global.Cube3D;
            return C3 ? C3.makeTiltedCam(W, H, {
                screenCy: H * 0.54, depthBase: 2.95, tiltStrength: 0.56,
                scaleX: 0.88, tiltY: 0.74, heightScale: 0.90
            }) : null;
        }

        function updateHud() {
            setElText('battle-score', `${p1.rounds} - ${p2.rounds}`);
            setElText('battle-stat2', role === 'host' ? `👑 HOST (${roomCode})` : (role === 'guest' ? `🤝 GUEST (${roomCode})` : (role === 'bot' ? '🤖 VS BOT' : 'LOBBY')));
            const myHp = role === 'guest' ? p2.hp : p1.hp;
            setElText('battle-stat3', myHp > 0 ? '❤️'.repeat(myHp) : '💀');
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
            if (reqCard) {
                const hasReq = uiView === 'host_waiting' && Boolean(pendingReq);
                reqCard.hidden = !hasReq;
                if (hasReq && reqText) {
                    reqText.textContent = `🔔 ${pendingReq.name} wants to join Room "${roomCode}"! Allow them in?`;
                }
            }

            const joinWaitMsg = document.getElementById('battle-join-wait-msg');
            if (joinWaitMsg && uiView === 'join_waiting') {
                joinWaitMsg.textContent = lastLobbyError || `⏳ Request sent to Host for Room "${roomCode}"! Waiting for Host to press YES or NO...`;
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

        function resetRoundPositions() {
            p1.x = 108; p1.y = H / 2; p1.ang = 0; p1.hp = 5; p1.fireCd = 0; p1.invuln = 0.7; p1.rapidT = 0;
            p2.x = W - 108; p2.y = H / 2; p2.ang = Math.PI; p2.hp = 5; p2.fireCd = 0; p2.invuln = 0.7; p2.rapidT = 0;
            bullets = []; sparks = [];
            powerups = [{ x: W / 2, y: 110, kind: 'rapid', active: true }, { x: W / 2, y: H - 110, kind: 'heal', active: true }];
        }

        function beginBattleArena(asRole, oppName) {
            role = asRole;
            opponentName = oppName || (asRole === 'bot' ? 'CyberBot' : 'Player');
            uiView = 'playing';
            lastLobbyError = '';
            pendingReq = null;
            matchWinner = '';
            p1.rounds = 0; p2.rounds = 0;
            resetRoundPositions();
            roundBanner = { text: '⚔️ BATTLE START! FIRST TO 2 ROUNDS!', life: 2.0 };
            if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames('battle');
            if (Extra && typeof Extra.pauseAll === 'function') Extra.pauseAll('battle');
            active = true; paused = false;
            syncLobbyUI();
            setElText('battle-status', `⚔️ BATTLE LIVE! ${role === 'host' ? myName : opponentName} (Blue) vs ${role === 'guest' ? myName : opponentName} (Red) • Move & Shoot!`);
            safeSfx('fanfare');
            if (role === 'host' || role === 'guest') startPolling(160);
            else stopPolling();
            if (raf) cancelAnimationFrame(raf);
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function packHostState() {
            return {
                ts: Date.now(),
                status: 'playing',
                code: roomCode,
                hostId: myClientId,
                hostName: myName,
                guestName: opponentName,
                decision: 'yes',
                reqIdHandled: reqHandledId,
                p1: { x: Math.round(p1.x), y: Math.round(p1.y), ang: Number(p1.ang.toFixed(2)), hp: p1.hp, rounds: p1.rounds },
                p2Hp: p2.hp,
                p2Rounds: p2.rounds,
                bullets: bullets.slice(0, 18).map(b => ({ x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy), owner: b.owner })),
                powerups: powerups.map(pw => ({ x: pw.x, y: pw.y, kind: pw.kind, active: pw.active })),
                matchWinner
            };
        }

        function packGuestState() {
            return {
                ts: Date.now(),
                req: { id: activeGuestReqId || myClientId, name: myName, ts: Date.now() },
                x: Math.round(p2.x),
                y: Math.round(p2.y),
                ang: Number(p2.ang.toFixed(2)),
                shot: pendingGuestShot
            };
        }

        function applyIncomingRoom(room) {
            if (!room) return;
            const h = room.hostJson;
            const g = room.guestJson;

            // 1) Host waiting for a Join Request!
            if (role === 'host' && uiView === 'host_waiting') {
                if (g && g.req && g.req.id && g.req.id !== reqHandledId) {
                    if (!pendingReq || pendingReq.id !== g.req.id) {
                        pendingReq = { id: g.req.id, name: String(g.req.name || 'Player 2').slice(0, 14), ts: g.req.ts || Date.now() };
                        safeSfx('upgrade');
                        setElText('battle-status', `🔔 ${pendingReq.name} wants to join Room ${roomCode}! Press YES or NO!`);
                        syncLobbyUI();
                    }
                }
                return;
            }

            // 2) Guest waiting for Host's YES or NO!
            if (role === 'guest' && uiView === 'join_waiting') {
                if (h && h.reqIdHandled === activeGuestReqId) {
                    if (h.decision === 'yes' && h.status === 'playing') {
                        beginBattleArena('guest', h.hostName || 'Host');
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

            // 3) Live Match Sync!
            if (uiView === 'playing') {
                if (role === 'host' && g) {
                    if (typeof g.x === 'number') p2.x += (g.x - p2.x) * 0.55;
                    if (typeof g.y === 'number') p2.y += (g.y - p2.y) * 0.55;
                    if (typeof g.ang === 'number') p2.ang = g.ang;
                    if (g.shot && g.shot.seq && g.shot.seq > lastSeenGuestShotSeq) {
                        lastSeenGuestShotSeq = g.shot.seq;
                        bullets.push({
                            x: g.shot.x, y: g.shot.y,
                            vx: Math.cos(g.shot.ang) * 440,
                            vy: Math.sin(g.shot.ang) * 440,
                            owner: 2, life: 1.6
                        });
                        safeSfx('laser');
                    }
                } else if (role === 'guest' && h) {
                    if (h.p1) {
                        p1.x += (h.p1.x - p1.x) * 0.55;
                        p1.y += (h.p1.y - p1.y) * 0.55;
                        p1.ang = h.p1.ang;
                        p1.hp = h.p1.hp;
                        p1.rounds = h.p1.rounds;
                    }
                    if (typeof h.p2Hp === 'number') p2.hp = h.p2Hp;
                    if (typeof h.p2Rounds === 'number') p2.rounds = h.p2Rounds;
                    if (Array.isArray(h.bullets)) {
                        bullets = h.bullets.map(b => ({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, owner: b.owner, life: 1.0 }));
                    }
                    if (Array.isArray(h.powerups)) powerups = h.powerups;
                    if (h.matchWinner && !matchWinner) {
                        finishMatch(h.matchWinner);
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

        // Public Lobby Actions (exposed on window.BattleActions)
        const BattleActions = {
            openHome() {
                active = false; paused = false;
                if (raf) cancelAnimationFrame(raf);
                stopPolling();
                role = 'none'; roomCode = ''; pendingReq = null; reqHandledId = ''; lastLobbyError = '';
                uiView = 'home';
                const nameInp = document.getElementById('battle-name-input');
                if (nameInp && !nameInp.value.trim()) nameInp.value = defaultPlayerName('Player');
                setElText('battle-status', '⚔️ Battle... Multiplayer! Press HOST to create a room code or JOIN to enter a friend\'s code!');
                syncLobbyUI();
                draw();
            },
            openHostSetup() {
                safeAudio();
                const nameInp = document.getElementById('battle-name-input');
                myName = (nameInp && nameInp.value.trim()) ? nameInp.value.trim().slice(0, 14) : defaultPlayerName('Host');
                role = 'host'; lastLobbyError = ''; pendingReq = null; reqHandledId = '';
                uiView = 'host_setup';
                syncLobbyUI();
                const codeInp = document.getElementById('battle-host-code-input');
                if (codeInp) { codeInp.focus(); }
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
                // Clear stale local guest request for fresh room
                try { localStorage.removeItem(LOCAL_PREFIX + roomCode); } catch (_) {}
                await writeCloudField(roomCode, 'guestJson', { req: null, ts: Date.now() });
                await writeCloudField(roomCode, 'hostJson', {
                    ts: Date.now(),
                    status: 'waiting',
                    code: roomCode,
                    hostId: myClientId,
                    hostName: myName,
                    decision: '',
                    reqIdHandled: ''
                });
                safeSfx('score');
                setElText('battle-status', `📡 Room Code "${roomCode}" is LIVE! Waiting for a player to join...`);
                syncLobbyUI();
                startPolling(420);
            },
            openJoinSetup() {
                safeAudio();
                const nameInp = document.getElementById('battle-name-input');
                myName = (nameInp && nameInp.value.trim()) ? nameInp.value.trim().slice(0, 14) : defaultPlayerName('Player 2');
                role = 'guest'; lastLobbyError = '';
                uiView = 'join_setup';
                syncLobbyUI();
                const codeInp = document.getElementById('battle-join-code-input');
                if (codeInp) { codeInp.focus(); }
            },
            async sendJoinRequest() {
                safeAudio();
                const codeInp = document.getElementById('battle-join-code-input');
                const clean = sanitizeCode(codeInp ? codeInp.value : '');
                if (clean.length < 2) {
                    lastLobbyError = '⚠️ Please type the Host\'s room code first!';
                    syncLobbyUI();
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
                activeGuestReqId = myClientId + '_' + Date.now().toString(36);
                syncLobbyUI();
                await writeCloudField(roomCode, 'guestJson', {
                    ts: Date.now(),
                    req: { id: activeGuestReqId, name: myName, ts: Date.now() },
                    x: W - 108, y: H / 2, ang: Math.PI, shot: null
                });
                safeSfx('score');
                setElText('battle-status', `⏳ Join request sent to Host for Room "${roomCode}"! Waiting for Host to press YES or NO...`);
                startPolling(420);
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
                    hostId: myClientId,
                    hostName: myName,
                    decision: 'no',
                    reqIdHandled: req.id
                });
                safeSfx('bonk');
                setElText('battle-status', `❌ Declined ${req.name}. Still waiting in Room "${roomCode}" for another player...`);
                syncLobbyUI();
            },
            startSoloBot() {
                safeAudio();
                const nameInp = document.getElementById('battle-name-input');
                myName = (nameInp && nameInp.value.trim()) ? nameInp.value.trim().slice(0, 14) : defaultPlayerName('Player');
                roomCode = 'BOT';
                beginBattleArena('bot', 'CyberBot');
            },
            rematch() {
                if (role === 'bot') beginBattleArena('bot', 'CyberBot');
                else if (role === 'host') { beginBattleArena('host', opponentName); writeCloudField(roomCode, 'hostJson', packHostState()); }
                else BattleActions.openHome();
            }
        };

        function resolvePillarCollision(x, y, rad) {
            let rx = Math.max(24 + rad, Math.min(W - 24 - rad, x));
            let ry = Math.max(28 + rad, Math.min(H - 28 - rad, y));
            for (const pil of PILLARS) {
                const hw = pil.w * 0.5 + rad, hh = pil.h * 0.5 + rad;
                const dx = rx - pil.x, dy = ry - pil.y;
                if (Math.abs(dx) < hw && Math.abs(dy) < hh) {
                    if (hw - Math.abs(dx) < hh - Math.abs(dy)) rx += dx < 0 ? -(hw - Math.abs(dx)) : (hw - Math.abs(dx));
                    else ry += dy < 0 ? -(hh - Math.abs(dy)) : (hh - Math.abs(dy));
                }
            }
            return { x: rx, y: ry };
        }

        function bulletHitsPillar(bx, by) {
            for (const pil of PILLARS) {
                if (Math.abs(bx - pil.x) <= pil.w * 0.5 + 4 && Math.abs(by - pil.y) <= pil.h * 0.5 + 4) return true;
            }
            return false;
        }

        function spawnSparks(x, y, col, n = 8) {
            for (let i = 0; i < n; i++) {
                const a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 140;
                sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, col, life: 0.35 });
            }
        }

        function fireMine() {
            if (!active || paused || matchWinner) return;
            const me = role === 'guest' ? p2 : p1;
            const foe = role === 'guest' ? p1 : p2;
            if (me.fireCd > 0) return;
            me.fireCd = me.rapidT > 0 ? 0.16 : 0.30;
            const ang = Math.atan2(foe.y - me.y, foe.x - me.x);
            me.ang = ang;
            if (role === 'guest') {
                guestShotSeq++;
                pendingGuestShot = { seq: guestShotSeq, x: Math.round(me.x), y: Math.round(me.y), ang: Number(ang.toFixed(2)) };
                writeCloudField(roomCode, 'guestJson', packGuestState());
                safeSfx('laser');
            } else {
                bullets.push({ x: me.x + Math.cos(ang) * 20, y: me.y + Math.sin(ang) * 20, vx: Math.cos(ang) * 440, vy: Math.sin(ang) * 440, owner: 1, life: 1.6 });
                safeSfx('laser');
            }
        }

        function finishMatch(winnerName) {
            matchWinner = winnerName;
            active = false;
            if (raf) cancelAnimationFrame(raf);
            const iWon = (role === 'guest' ? winnerName === myName : winnerName === myName);
            if (iWon) {
                wins++;
                saveBestScore(BEST_KEY, wins, 'battle-best');
                safeCoins(50, 'Battle... Victory!', 'battle', false);
                safeConfetti(32);
                safeSfx('fanfare');
            } else {
                safeCoins(15, 'Battle... Match!', 'battle', false);
                safeSfx('crash');
            }
            updateHud();
            draw(`🏆 ${winnerName.toUpperCase()} WINS!`, `Final Score: ${p1.rounds} - ${p2.rounds} • Tap screen to Rematch or press Lobby!`, iWon ? '#4ade80' : '#f87171');
        }

        function update(dt) {
            animT += dt;
            if (roundBanner.life > 0) roundBanner.life = Math.max(0, roundBanner.life - dt);
            if (p1.fireCd > 0) p1.fireCd = Math.max(0, p1.fireCd - dt);
            if (p2.fireCd > 0) p2.fireCd = Math.max(0, p2.fireCd - dt);
            if (p1.invuln > 0) p1.invuln = Math.max(0, p1.invuln - dt);
            if (p2.invuln > 0) p2.invuln = Math.max(0, p2.invuln - dt);
            if (p1.rapidT > 0) p1.rapidT = Math.max(0, p1.rapidT - dt);
            if (p2.rapidT > 0) p2.rapidT = Math.max(0, p2.rapidT - dt);

            // Local player movement
            let mx = 0, my = 0;
            if (keys.KeyD || keys.ArrowRight) mx += 1;
            if (keys.KeyA || keys.ArrowLeft) mx -= 1;
            if (keys.KeyS || keys.ArrowDown) my += 1;
            if (keys.KeyW || keys.ArrowUp) my -= 1;
            if (dpadPtr.id !== null) { mx += dpadPtr.dx; my += dpadPtr.dy; }
            const ml = Math.hypot(mx, my);
            const me = role === 'guest' ? p2 : p1;
            const foe = role === 'guest' ? p1 : p2;
            if (ml > 0.05) {
                const spd = 235;
                const mv = resolvePillarCollision(me.x + (mx / Math.max(1, ml)) * spd * dt, me.y + (my / Math.max(1, ml)) * spd * dt, 18);
                me.x = mv.x; me.y = mv.y;
            }
            me.ang = Math.atan2(foe.y - me.y, foe.x - me.x);
            if (keys.Space) fireMine();

            // Bot AI if playing Practice vs Bot
            if (role === 'bot') {
                const wantX = p1.x > W / 2 ? 150 : W - 150;
                const wantY = H / 2 + Math.sin(animT * 1.9) * 145;
                const bdx = wantX - p2.x, bdy = wantY - p2.y, bd = Math.hypot(bdx, bdy) || 1;
                const bm = resolvePillarCollision(p2.x + (bdx / bd) * 155 * dt, p2.y + (bdy / bd) * 155 * dt, 18);
                p2.x = bm.x; p2.y = bm.y;
                p2.ang = Math.atan2(p1.y - p2.y, p1.x - p2.x);
                if (p2.fireCd <= 0) {
                    p2.fireCd = 0.72;
                    bullets.push({ x: p2.x + Math.cos(p2.ang) * 20, y: p2.y + Math.sin(p2.ang) * 20, vx: Math.cos(p2.ang) * 380, vy: Math.sin(p2.ang) * 380, owner: 2, life: 1.6 });
                    safeSfx('laser');
                }
            }

            // Host (or Bot mode) runs authoritative bullets, cover blocks, power-ups & round wins!
            if (role === 'host' || role === 'bot') {
                for (const pw of powerups) {
                    if (!pw.active) continue;
                    for (const pl of [p1, p2]) {
                        if (Math.hypot(pl.x - pw.x, pl.y - pw.y) < 28) {
                            pw.active = false;
                            if (pw.kind === 'heal') pl.hp = Math.min(pl.maxHp, pl.hp + 2);
                            else pl.rapidT = 4.5;
                            safeSfx('upgrade');
                        }
                    }
                }
                for (let i = bullets.length - 1; i >= 0; i--) {
                    const b = bullets[i];
                    b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt;
                    if (b.life <= 0 || b.x < 16 || b.x > W - 16 || b.y < 16 || b.y > H - 16 || bulletHitsPillar(b.x, b.y)) {
                        spawnSparks(b.x, b.y, '#38bdf8', 5);
                        bullets.splice(i, 1);
                        continue;
                    }
                    const target = b.owner === 1 ? p2 : p1;
                    if (target.invuln <= 0 && Math.hypot(b.x - target.x, b.y - target.y) < 22) {
                        bullets.splice(i, 1);
                        target.hp--; target.invuln = 0.35;
                        spawnSparks(target.x, target.y, b.owner === 1 ? '#38bdf8' : '#ef4444', 10);
                        safeSfx('bonk');
                        if (target.hp <= 0) {
                            if (b.owner === 1) p1.rounds++; else p2.rounds++;
                            if (p1.rounds >= 2 || p2.rounds >= 2) {
                                const wName = p1.rounds >= 2 ? myName : opponentName;
                                if (role === 'host') writeCloudField(roomCode, 'hostJson', Object.assign(packHostState(), { matchWinner: wName }));
                                finishMatch(wName);
                                return;
                            } else {
                                roundBanner = { text: b.owner === 1 ? `🔵 ${myName} TAKES THE ROUND!` : `🔴 ${opponentName} TAKES THE ROUND!`, life: 1.8 };
                                resetRoundPositions();
                            }
                        }
                    }
                }
            }

            for (let i = sparks.length - 1; i >= 0; i--) {
                const s = sparks[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
                if (s.life <= 0) sparks.splice(i, 1);
            }

            // Network sync heartbeat (~8Hz cloud + instant local BroadcastChannel)
            if (role === 'host' || role === 'guest') {
                syncAccum += dt;
                if (syncAccum >= 0.13) {
                    syncAccum = 0;
                    if (role === 'host') writeCloudField(roomCode, 'hostJson', packHostState());
                    else writeCloudField(roomCode, 'guestJson', packGuestState());
                }
            }
            updateHud();
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#fde047') {
            const C3 = global.Cube3D;
            const use3D = Boolean(C3 && C3.isEnabled('battle'));
            ctx.fillStyle = '#060c1f'; ctx.fillRect(0, 0, W, H);

            if (use3D) {
                const cam = getCam();
                // 3D Cyber Battle Arena Slab + Glowing Grid
                C3.drawBox(ctx, cam, 18, 22, W - 18, H - 18, -22, 0, '#0f172a', { top: '#0c1b36', front: '#060d1f', stroke: '#38bdf8', lw: 2 });
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)'; ctx.lineWidth = 1;
                for (let x = 60; x < W - 40; x += 60) {
                    const a = cam.project(x, 22, 0.5), b = cam.project(x, H - 18, 0.5);
                    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
                }
                for (let y = 60; y < H - 40; y += 60) {
                    const a = cam.project(18, y, 0.5), b = cam.project(W - 18, y, 0.5);
                    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
                }

                // Painter-sort 3D Cover Pillars, Powerups, Fighters & Bullets!
                const ents = [];
                for (const pil of PILLARS) ents.push({ kind: 'pil', y: pil.y, pil });
                for (const pw of powerups) if (pw.active) ents.push({ kind: 'pw', y: pw.y, pw });
                ents.push({ kind: 'p', y: p1.y, p: p1, isP1: true, name: role === 'guest' ? opponentName : myName });
                ents.push({ kind: 'p', y: p2.y, p: p2, isP1: false, name: role === 'guest' ? myName : opponentName });
                for (const b of bullets) ents.push({ kind: 'b', y: b.y, b });
                ents.sort((a, b) => a.y - b.y);

                for (const e of ents) {
                    if (e.kind === 'pil') {
                        const pil = e.pil;
                        C3.drawBox(ctx, cam, pil.x - pil.w / 2, pil.y - pil.h / 2, pil.x + pil.w / 2, pil.y + pil.h / 2, 0, 42, '#334155', { top: '#64748b', stroke: '#38bdf8' });
                    } else if (e.kind === 'pw') {
                        const pp = cam.project(e.pw.x, e.pw.y, 18 + Math.sin(animT * 5) * 5);
                        ctx.font = '20px sans-serif'; ctx.textAlign = 'center';
                        ctx.fillText(e.pw.kind === 'heal' ? '❤️' : '⚡', pp.x, pp.y);
                    } else if (e.kind === 'p') {
                        const pl = e.p;
                        const col = e.isP1 ? '#38bdf8' : '#ef4444';
                        C3.drawRubikCube3D(ctx, cam, pl.x, pl.y, 0, 28, {
                            topColors: [col, '#ffffff', col, '#fde047', col, '#fde047', col, '#ffffff', col],
                            frontColors: [col, '#fde047', col, '#ffffff', col, '#ffffff', col, '#fde047', col]
                        });
                        // Blaster barrel
                        const g0 = cam.project(pl.x, pl.y, 14);
                        const g1 = cam.project(pl.x + Math.cos(pl.ang) * 26, pl.y + Math.sin(pl.ang) * 26, 14);
                        ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 4;
                        ctx.beginPath(); ctx.moveTo(g0.x, g0.y); ctx.lineTo(g1.x, g1.y); ctx.stroke();
                        // Name & HP bar above 3D Fighter!
                        const lp = cam.project(pl.x, pl.y, 38);
                        ctx.fillStyle = '#0f172a'; ctx.fillRect(lp.x - 24, lp.y - 12, 48, 7);
                        ctx.fillStyle = col; ctx.fillRect(lp.x - 23, lp.y - 11, Math.max(0, (pl.hp / pl.maxHp) * 46), 5);
                        ctx.fillStyle = '#ffffff'; ctx.font = '800 11px Outfit, sans-serif'; ctx.textAlign = 'center';
                        ctx.fillText(e.name, lp.x, lp.y - 16);
                    } else {
                        const bp = cam.project(e.b.x, e.b.y, 14);
                        ctx.fillStyle = e.b.owner === 1 ? '#38bdf8' : '#fb7185';
                        ctx.beginPath(); ctx.arc(bp.x, bp.y, 6 * bp.s, 0, Math.PI * 2); ctx.fill();
                    }
                }
                for (const s of sparks) {
                    const sp = cam.project(s.x, s.y, 14);
                    ctx.fillStyle = s.col; ctx.fillRect(sp.x - 2.5, sp.y - 2.5, 5, 5);
                }
            } else {
                ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4; ctx.strokeRect(18, 22, W - 36, H - 40);
                for (const pil of PILLARS) { ctx.fillStyle = '#475569'; ctx.fillRect(pil.x - pil.w / 2, pil.y - pil.h / 2, pil.w, pil.h); }
                for (const pw of powerups) if (pw.active) { ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(pw.kind === 'heal' ? '❤️' : '⚡', pw.x, pw.y + 6); }
                drawMiniCubie(ctx, p1.x, p1.y, 28, { stroke: '#38bdf8' });
                drawMiniCubie(ctx, p2.x, p2.y, 28, { stroke: '#ef4444' });
                for (const b of bullets) { ctx.fillStyle = b.owner === 1 ? '#38bdf8' : '#ef4444'; ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, Math.PI * 2); ctx.fill(); }
            }

            // Always-Visible On-Canvas Movement Pad + Fire Button while playing!
            if (uiView === 'playing') {
                ctx.save();
                ctx.fillStyle = 'rgba(15,23,42,0.72)'; ctx.strokeStyle = 'rgba(148,163,184,0.8)'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(DPAD_CX, DPAD_CY, DPAD_R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#f8fafc'; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('▲', DPAD_CX, DPAD_CY - 31); ctx.fillText('▼', DPAD_CX, DPAD_CY + 31);
                ctx.fillText('◀', DPAD_CX - 31, DPAD_CY); ctx.fillText('▶', DPAD_CX + 31, DPAD_CY);
                ctx.fillStyle = '#38bdf8';
                ctx.beginPath(); ctx.arc(DPAD_CX + dpadPtr.dx * 20, DPAD_CY + dpadPtr.dy * 20, 14, 0, Math.PI * 2); ctx.fill();

                ctx.fillStyle = 'rgba(239, 68, 68, 0.88)'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(FIRE_BTN.x, FIRE_BTN.y, FIRE_BTN.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.font = '900 13px DynaPuff, sans-serif';
                ctx.fillText('🔥 FIRE', FIRE_BTN.x, FIRE_BTN.y);
                ctx.restore();
            }

            if (roundBanner.life > 0 && !overlayTitle) {
                ctx.save();
                ctx.fillStyle = 'rgba(15,23,42,0.88)'; ctx.beginPath(); ctx.roundRect(W / 2 - 210, 14, 420, 36, 12); ctx.fill();
                ctx.fillStyle = '#fde047'; ctx.font = '900 16px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(roundBanner.text, W / 2, 38);
                ctx.restore();
            }
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
        }

        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
            lastTs = ts; update(dt); if (!active) return; draw(); raf = requestAnimationFrame(loop);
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

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (uiView !== 'playing') return;
            if (matchWinner) { BattleActions.rematch(); return; }
            if (paused) { togglePauseBattle(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (Math.hypot(pt.x - FIRE_BTN.x, pt.y - FIRE_BTN.y) <= FIRE_BTN.r + 12) { fireMine(); return; }
            if (Math.hypot(pt.x - DPAD_CX, pt.y - DPAD_CY) <= DPAD_R + 22) {
                const dx = pt.x - DPAD_CX, dy = pt.y - DPAD_CY, d = Math.hypot(dx, dy);
                dpadPtr = { id: e.pointerId, dx: d > 6 ? dx / Math.max(d, 26) : 0, dy: d > 6 ? dy / Math.max(d, 26) : 0 };
                try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
                return;
            }
            aimPt = pt;
            fireMine();
        });
        canvas.addEventListener('pointermove', (e) => {
            if (dpadPtr.id !== e.pointerId || !active || paused) return;
            const pt = getCanvasPoint(canvas, e);
            dpadPtr.dx = Math.max(-1, Math.min(1, (pt.x - DPAD_CX) / 36));
            dpadPtr.dy = Math.max(-1, Math.min(1, (pt.y - DPAD_CY) / 36));
        });
        const endBattlePtr = (e) => { if (dpadPtr.id === e.pointerId) dpadPtr = { id: null, dx: 0, dy: 0 }; };
        canvas.addEventListener('pointerup', endBattlePtr);
        canvas.addEventListener('pointercancel', endBattlePtr);

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('battle') || isTypingTarget(e)) return;
            if (uiView !== 'playing') return;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
            if (e.code === 'KeyP') { togglePauseBattle(); return; }
            if (matchWinner && (e.code === 'Space' || e.code === 'Enter')) { BattleActions.rematch(); return; }
            keys[e.code] = true;
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });

        global.BattleActions = BattleActions;
        global.__getBattleState = () => ({
            uiView, role, roomCode, myName, opponentName, pendingReq, lastLobbyError, active, matchWinner,
            p1: { x: Math.round(p1.x), y: Math.round(p1.y), hp: p1.hp, rounds: p1.rounds },
            p2: { x: Math.round(p2.x), y: Math.round(p2.y), hp: p2.hp, rounds: p2.rounds }
        });

        if (global.Cube3D) global.Cube3D.mountToggle('battle', () => { draw(); });
        registerGame('battle', {
            start: () => BattleActions.openHome(),
            togglePause: togglePauseBattle,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); stopPolling(); },
            isActive: () => active,
            isPaused: () => paused,
            renderIdle: () => BattleActions.openHome(),
            reloadBest() { wins = readBestScore(BEST_KEY); updateHud(); }
        });

        // Initial render
        BattleActions.openHome();
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initBattleGame);
        else initBattleGame();
    }
})(typeof window !== 'undefined' ? window : globalThis);
