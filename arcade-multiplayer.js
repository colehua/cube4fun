// =============================================================================
// 🌐 CUBE4FUN UNIFIED MULTIPLAYER & JOINING SYSTEM (Battle...-Identical!)
// Gives EVERY game in Cube4Fun the EXACT same Host / Join Room Code lobby as
// ⚔️ Battle... — Set Code -> Live Joined Players List -> Auto-Start when Full!
// - Supports:
//   1. Native Online 2P Games (registerOnline2P): Log Balance, Pong, Soccer,
//      Air Hockey, Tug of War, Volleyball, Sumo, Tennis, Dodgeball, Connect 4,
//      Checkers — full real-time Host/Guest gameplay + Same-Device 2P + 1P CPU!
//   2. Multiplayer buttons/lobby appear ONLY on genuine 2P adapter games
//      above (plus bespoke Battle.../Red Light lobbies). Solo-only games get
//      no Host / Join button at all — multiplayer only where it fits!
// - Collision-free per-slot Firestore REST (cube4fun-eefe2) + BroadcastChannel
//   + localStorage fallback, ordered PATCH queue, and live CubeAccounts name sync!
// =============================================================================
(function (global) {
    'use strict';

    const ROOM_COLLECTION = 'arcade_rooms';
    const LOCAL_PREFIX = 'cube_join_room_v1_';
    const CUSTOM_NAME_KEY = 'cube_battle_player_name_v1';
    const BC_NAME = 'cube4fun_join_v1';
    const MAX_NAME_LEN = 20;

    const TEAM_META = [
        { slot: 0, field: 'hostJson', label: 'BLUE',   emoji: '🔵', color: '#38bdf8' },
        { slot: 1, field: 'p2Json',   label: 'RED',    emoji: '🔴', color: '#fb7185' },
        { slot: 2, field: 'p3Json',   label: 'GREEN',  emoji: '🟢', color: '#4ade80' },
        { slot: 3, field: 'p4Json',   label: 'PURPLE', emoji: '🟣', color: '#c084fc' },
        // only for games with rooms for more than four (maxPlayers)
        { slot: 4, field: 'p5Json',   label: 'ORANGE', emoji: '🟠', color: '#fb923c' },
        { slot: 5, field: 'p6Json',   label: 'YELLOW', emoji: '🟡', color: '#facc15' },
        { slot: 6, field: 'p7Json',   label: 'PINK',   emoji: '🌸', color: '#f472b6' },
        { slot: 7, field: 'p8Json',   label: 'CYAN',   emoji: '🧊', color: '#22d3ee' },
        { slot: 8, field: 'p9Json',   label: 'WHITE',  emoji: '⚪', color: '#f1f5f9' },
        { slot: 9, field: 'p10Json',  label: 'LIME',   emoji: '🍏', color: '#a3e635' }
    ];
    const GUEST_FIELDS = TEAM_META.slice(1).map((t) => t.field);

    const myClientId = 'cj_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36);
    let bc = null;
    try { if (typeof BroadcastChannel === 'function') bc = new BroadcastChannel(BC_NAME); } catch (_) {}

    const online2PAdapters = Object.create(null);
    const cloudWriteQueue = Object.create(null);

    // Active lobby / room state
    const S = {
        open: false,
        gameId: '',
        gameTitle: '',
        gameDesc: '',
        mode: 'score',       // 'online2p' | 'score'
        allowMultiCount: true,
        maxPlayers: 4,       // a game can ask for more (up to 10)
        lastDue: {},         // when did we send and ask the last time
        turn: 0,
        uiView: 'home',      // home | host_setup | host_waiting | join_setup | join_waiting | playing
        role: 'none',        // none | host | guest
        mySlot: 0,
        selectedPlayerCount: 2,
        targetPlayers: 2,
        roomCode: '',
        roomSessionId: '',
        myName: 'Player',
        myAvatar: '🎮',
        lastJoinHeartbeatTs: 0,
        userEditedName: false,
        lastAutoFilledName: '',
        lastTrackedAccountKey: '',
        roster: [],          // [{ slot, clientId, name }]
        kickedIds: [],
        lastError: '',
        matchId: '',
        rematchVotes: 0,
        myWantRematchId: '',
        asks: 0,             // how often a friend asked for a new round
        heardAsks: {},       // slot -> the last question that the host heard
        endedId: '',         // the match whose end picture is on the screen, and since when
        endedAt: 0,
        starting: false,
        liveScores: {},      // slot -> { score, alive, ts }
        pollTimer: null,
        syncTimer: null,
        scoreTimer: null,
        pollBusy: false,
        gone: [],            // slots of friends who quit while the match runs
        news: {},            // slot -> when did we hear something new
        ending: '',          // the match that ends because nobody else is left
        lastHostSnap: null,
        mountedHostEl: null,
        activePanelEl: null
    };

    // -------------------------------------------------------------------------
    // Name, Code & Firebase Helpers (100% consistent with Battle...)
    // -------------------------------------------------------------------------
    function getFirebaseProject() {
        return (global.CUBE_FIREBASE_CONFIG && global.CUBE_FIREBASE_CONFIG.projectId) || 'cube4fun-eefe2';
    }

    function cleanPlayerName(raw) {
        return String(raw || '').trim().replace(/\s+/g, ' ').slice(0, MAX_NAME_LEN);
    }

    function isGenericPlayerName(name) {
        const low = cleanPlayerName(name).toLowerCase();
        return !low || low === 'player' || low === 'player 1' || low === 'player 2' || low === 'host' || low === 'guest' || low === 'racer';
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

    function sanitizeCode(raw) {
        return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
    }

    function sanitizePlayerCount(n, allowMulti) {
        if (!allowMulti) return 2;
        return Math.max(2, Math.min(S.maxPlayers || 4, Math.floor(Number(n) || 2)));
    }

    function safeSfx(kind) {
        try {
            if (global.ExtraArcadeGames && global.ExtraArcadeGames.helpers && typeof global.ExtraArcadeGames.helpers.safeSfx === 'function') {
                global.ExtraArcadeGames.helpers.safeSfx(kind);
                return;
            }
            if (typeof global.playSfx === 'function') global.playSfx(kind);
        } catch (_) {}
    }

    function safeAudio() {
        try {
            if (global.ExtraArcadeGames && global.ExtraArcadeGames.helpers && typeof global.ExtraArcadeGames.helpers.safeAudio === 'function') {
                global.ExtraArcadeGames.helpers.safeAudio();
                return;
            }
            if (typeof global.getAudioContext === 'function') global.getAudioContext();
        } catch (_) {}
    }

    function showNotice(msg, icon) {
        try {
            if (typeof global.showToast === 'function') global.showToast(msg, icon || '👥');
        } catch (_) {}
    }

    // -------------------------------------------------------------------------
    // Collision-Free Multi-Slot Transport (Firestore + BroadcastChannel + Local)
    // -------------------------------------------------------------------------
    function roomKey(gameId, code) {
        return `${String(gameId || 'game').replace(/[^a-z0-9_-]/gi, '')}_${code}`;
    }

    function roomDocUrl(gameId, code, maskFields, slotSuffix) {
        const docId = 'room_' + roomKey(gameId, code) + (slotSuffix ? ('__' + slotSuffix) : '');
        let u = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(getFirebaseProject())}/databases/(default)/documents/${ROOM_COLLECTION}/${encodeURIComponent(docId)}`;
        if (maskFields && maskFields.length) {
            u += '?' + maskFields.map(f => `updateMask.fieldPaths=${encodeURIComponent(f)}`).join('&');
        }
        return u;
    }

    function readLocalRoom(gameId, code) {
        try {
            const raw = localStorage.getItem(LOCAL_PREFIX + roomKey(gameId, code));
            return raw ? JSON.parse(raw) : null;
        } catch (_) { return null; }
    }

    function writeLocalRoomField(gameId, code, fieldName, objVal) {
        const k = roomKey(gameId, code);
        const cur = readLocalRoom(gameId, code) || {};
        cur[fieldName] = objVal;
        cur.updatedAt = Date.now();
        try { localStorage.setItem(LOCAL_PREFIX + k, JSON.stringify(cur)); } catch (_) {}
        if (bc) {
            try { bc.postMessage({ type: 'cj_field', gameId, code, fieldName, objVal, from: myClientId }); } catch (_) {}
        }
    }

    function cloudRetryDelayMs(res, attempt) {
        // Respect Retry-After (seconds) when Firestore sends it on a 429 quota
        // response, capped so lobby creation can never hang forever.
        try {
            const ra = res && res.headers && typeof res.headers.get === 'function' ? res.headers.get('Retry-After') : null;
            const secs = Number(ra);
            if (ra && Number.isFinite(secs) && secs >= 0) return Math.min(8000, Math.max(300, secs * 1000));
        } catch (_) {}
        return [350, 900, 2000, 4000][Math.min(attempt, 3)];
    }

    // Returns a Promise<boolean>: true only when the PATCH really landed in
    // Firestore (or local-only mode with no fetch). Creation/join writes MUST
    // check this — a silently dropped PATCH used to show the Host a "LIVE"
    // room that no other device could ever find ("code not found" on join).
    async function flushCloudFieldQueue(qKey) {
        const q = cloudWriteQueue[qKey];
        if (!q) return true;
        if (q.busy) {
            // A drain is already running and will pick up q.pending; wait for
            // it so awaited writes report the real result instead of instant ok.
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
                    const strVal = JSON.stringify(next.objVal);
                    const slotSuffix = next.liveSlotDoc && next.fieldName !== 'hostJson' ? next.fieldName : '';
                    const fieldsObj = { [next.fieldName]: { stringValue: strVal } };
                    const maskFields = [next.fieldName];
                    // Avoid writing shared updatedAt during live gameplay ticks so Host & Guests never contend on Firestore!
                    if (!next.liveSlotDoc) {
                        fieldsObj.updatedAt = { integerValue: String(Date.now()) };
                        maskFields.push('updatedAt');
                    }
                    const payload = { fields: fieldsObj };
                    // Live ticks are superseded by the next tick, so 2 quick
                    // tries; lobby/join writes get patient backed-off retries
                    // (429 quota/network blips must not silently lose a room).
                    const maxAttempts = next.liveSlotDoc ? 2 : 4;
                    let ok = false;
                    for (let attempt = 0; attempt < maxAttempts; attempt++) {
                        try {
                            const res = await fetch(roomDocUrl(next.gameId, next.code, maskFields, slotSuffix), {
                                method: 'PATCH',
                                keepalive: Boolean(next.objVal && (next.objVal.left || next.objVal.status === 'closed')), // it leaves also when the page closes
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify(payload)
                            });
                            if (res && res.ok) { ok = true; break; }
                            if (attempt < maxAttempts - 1) await new Promise(r => setTimeout(r, cloudRetryDelayMs(res, attempt)));
                        } catch (_) {
                            if (attempt < maxAttempts - 1) await new Promise(r => setTimeout(r, cloudRetryDelayMs(null, attempt)));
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

    function writeCloudField(gameId, code, fieldName, objVal, opts) {
        if (!gameId || !code) return Promise.resolve(false);
        writeLocalRoomField(gameId, code, fieldName, objVal);
        const liveSlotDoc = Boolean(opts && opts.liveSlotDoc);
        const qKey = gameId + '|' + code + '|' + fieldName + (liveSlotDoc ? '|live' : '');
        if (!cloudWriteQueue[qKey]) cloudWriteQueue[qKey] = { busy: false, pending: null, drainPromise: null, lastOk: true };
        cloudWriteQueue[qKey].pending = { gameId, code, fieldName, objVal, liveSlotDoc };
        return flushCloudFieldQueue(qKey);
    }

    // The last word of a player ("I quit") must win. A live message that is still on its way could arrive after it, so it is said once more
    async function writeLastWord(gameId, code, fieldName, objVal) {
        const live = cloudWriteQueue[gameId + '|' + code + '|' + fieldName + '|live'], first = writeCloudField(gameId, code, fieldName, objVal);
        if (!live || !live.drainPromise) return first;
        live.pending = null;
        try { await live.drainPromise; await first; } catch (_) {}
        return writeCloudField(gameId, code, fieldName, objVal);
    }

    // Who closes the page cannot wait in a line: the good-bye goes out at once and into its own field, so no late message can cover it
    function sayBye(gameId, code, slot) {
        if (typeof fetch !== 'function' || !S.roomSessionId) return; const f = `bye${slot}Json`;
        try { Promise.resolve(fetch(roomDocUrl(gameId, code, [f]), { method: 'PATCH', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { [f]: { stringValue: JSON.stringify({ s: S.roomSessionId, id: myClientId, name: S.myName }) } } }) })).catch(() => {}); } catch (_) {}
    }

    // Status-aware cloud read: 'ok' | 'missing' (404) | 'transient' (429/5xx/
    // network — room may exist, we just could not ask) | 'offline' (no fetch).
    // Conflating transient with missing is what made guests report a live
    // room as "not found" whenever Firestore was busy or out of quota.
    async function fetchCloudDocWithStatus(gameId, code, slotSuffix) {
        if (typeof fetch !== 'function') return { fields: null, status: 'offline' };
        try {
            const res = await fetch(roomDocUrl(gameId, code, null, slotSuffix), { method: 'GET', cache: 'no-store' });
            if (!res || !res.ok) return { fields: null, status: res && res.status === 404 ? 'missing' : 'transient' };
            const doc = await res.json();
            return { fields: (doc && doc.fields) || null, status: 'ok' };
        } catch (_) {
            return { fields: null, status: 'transient' };
        }
    }

    async function fetchCloudDocFields(gameId, code, slotSuffix) {
        const r = await fetchCloudDocWithStatus(gameId, code, slotSuffix);
        return r.fields;
    }

    async function readRoomWithStatus(gameId, code) {
        const local = readLocalRoom(gameId, code);
        const allFields = TEAM_META.map((t) => t.field);
        let cloudStatus = 'offline';
        if (typeof fetch === 'function') {
            try {
                // During live gameplay, Host & multi-guest rooms also read each Guest's dedicated zero-contention slot doc in parallel!
                const wantGuestSlotDocs = S.uiView === 'playing' && S.roomCode === code && S.gameId === gameId;
                const guestFieldsToRead = [];
                if (wantGuestSlotDocs && (S.role === 'host' || S.mode === 'score')) {
                    const maxSlot = Math.max(2, Math.min(TEAM_META.length, S.roster.length || S.targetPlayers || 2));
                    const big = S.role === 'host' && S.roster.length > 4 && S.mode === 'online2p' ? online2PAdapters[gameId] : null; S.turn++;
                    for (let s = 1; s < maxSlot; s++) {
                        if (S.role === 'guest' && s === S.mySlot) continue;
                        if (big && (S.gone.includes(s) || ((S.turn + s) % 3 && typeof big.calm === 'function' && big.calm(s)))) continue; // somebody who stands still: every third time is enough
                        if (TEAM_META[s]) guestFieldsToRead.push(TEAM_META[s].field);
                    }
                }
                const skipBase = wantGuestSlotDocs && S.role === 'host' && S.roster.length > 4 && S.turn % 4 !== 1; // the room paper only says who quits
                const [base, ...slotFieldDocs] = await Promise.all([
                    skipBase ? { fields: null, status: 'ok' } : fetchCloudDocWithStatus(gameId, code, ''),
                    ...guestFieldsToRead.map(fn => fetchCloudDocWithStatus(gameId, code, fn).then(r => r.fields))
                ]);
                cloudStatus = base.status;
                const baseFields = base.fields;
                if (baseFields || slotFieldDocs.some(Boolean)) {
                    const f = baseFields || {};
                    const parsed = { updatedAt: Number((f.updatedAt && f.updatedAt.integerValue) || 0) };
                    for (const fn of allFields) {
                        let cloudVal = null;
                        if (f[fn] && f[fn].stringValue) {
                            try { cloudVal = JSON.parse(f[fn].stringValue); } catch (_) {}
                        }
                        const slotIdx = guestFieldsToRead.indexOf(fn);
                        if (slotIdx >= 0 && slotFieldDocs[slotIdx] && slotFieldDocs[slotIdx][fn] && slotFieldDocs[slotIdx][fn].stringValue) {
                            try {
                                const liveVal = JSON.parse(slotFieldDocs[slotIdx][fn].stringValue);
                                const owner = S.roster.find((r) => TEAM_META[r.slot] && TEAM_META[r.slot].field === fn), rank = (v) => (v ? (owner && v.clientId === owner.clientId ? 1e15 : 0) + (Number(v.ts) || 0) : -1);
                                if (rank(liveVal) >= rank(cloudVal)) cloudVal = liveVal; // the friend who sits there now, then the newest
                            } catch (_) {}
                        }
                        const locVal = (local && local[fn]) || null;
                        // When Firestore returns a live value, trust cloudVal over stale localStorage so cross-device clock skew or old sessions never mask a real join or match start!
                        parsed[fn] = cloudVal || locVal;
                    }
                    parsed.bye = []; for (let s = 0; s < TEAM_META.length; s++) { const v = f[`bye${s}Json`]; if (v && v.stringValue) try { parsed.bye.push(JSON.parse(v.stringValue)); } catch (_) {} }
                    return { room: parsed, cloudStatus };
                }
            } catch (_) {}
        }
        return { room: local, cloudStatus };
    }

    async function readRoom(gameId, code) {
        return (await readRoomWithStatus(gameId, code)).room;
    }

    // Proof another device can find this room: a pure cloud GET shows our
    // hostJson (matching code + session). In local-only mode (no fetch)
    // localStorage IS the transport, so the local hostJson is the proof.
    async function confirmHostRoomInCloud(code, sessionId) {
        if (typeof fetch !== 'function') {
            const local = readLocalRoom(S.gameId, code);
            return Boolean(local && local.hostJson && local.hostJson.code === code
                && (!sessionId || !local.hostJson.sessionId || local.hostJson.sessionId === sessionId));
        }
        for (let attempt = 0; attempt < 3; attempt++) {
            const r = await fetchCloudDocWithStatus(S.gameId, code, '');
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

    // -------------------------------------------------------------------------
    // Styles & Reusable Battle...-Identical DOM Overlay + Live Scoreboard Bar
    // -------------------------------------------------------------------------
    function ensureStyles() {
        if (typeof document === 'undefined' || document.getElementById('cube-join-styles')) return;
        const st = document.createElement('style');
        st.id = 'cube-join-styles';
        st.textContent = `
            .battle-lobby-overlay[hidden],
            .battle-card [hidden],
            .cube-join-modal[hidden] {
                display: none !important;
            }
            .cube-join-modal {
                position: fixed;
                inset: 0;
                z-index: 9800;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: max(14px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) max(14px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left));
                background: radial-gradient(circle at center, rgba(15, 23, 42, 0.88), rgba(2, 6, 23, 0.94));
                backdrop-filter: blur(6px);
                -webkit-backdrop-filter: blur(6px);
                overflow-y: auto;
            }
            .cube-join-modal.stage-embedded {
                position: absolute;
                z-index: 25;
                padding: 12px;
                backdrop-filter: none;
                -webkit-backdrop-filter: none;
            }
            .cube-join-bezel-btn {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                padding: 4px 10px;
                min-height: 28px;
                border-radius: 999px;
                border: 1.5px solid rgba(56, 189, 248, 0.72);
                background: linear-gradient(135deg, #2563eb, #0284c7);
                color: #ffffff;
                font-family: 'DynaPuff', 'Outfit', sans-serif;
                font-size: 0.74rem;
                font-weight: 800;
                letter-spacing: 0.02em;
                cursor: pointer;
                white-space: nowrap;
                box-shadow: 0 2px 8px rgba(2, 132, 199, 0.35);
                transition: transform 0.12s ease, filter 0.14s ease;
            }
            .cube-join-bezel-btn:hover { filter: brightness(1.12); transform: translateY(-1px); }
            .cube-join-bezel-btn:active { transform: scale(0.95); }
            .cube-join-bezel-btn.is-live {
                background: linear-gradient(135deg, #16a34a, #0d9488);
                border-color: #86efac;
                box-shadow: 0 0 12px rgba(34, 197, 94, 0.5);
            }
            .cube-join-bezel-btn.is-local2p {
                background: linear-gradient(135deg, #7c3aed, #2563eb);
                border-color: #c4b5fd;
            }
            .cube-join-bezel-btn.is-quit, .deck-pause-btn.is-quit, .fs-quit.is-quit {
                background: linear-gradient(135deg, #dc2626, #991b1b) !important;
                border: 1.5px solid #fca5a5 !important;
                color: #ffffff !important;
                box-shadow: 0 0 10px rgba(239, 68, 68, 0.55) !important;
            }
            .cube-join-bezel-btn.is-quit.is-asking, .deck-pause-btn.is-quit.is-asking, .fs-quit.is-quit.is-asking {
                background: linear-gradient(135deg, #fde047, #f59e0b) !important;
                border-color: #ffffff !important;
                color: #1f2937 !important;
                animation: cjAsk 0.45s ease-in-out infinite alternate;
            }
            @keyframes cjAsk { to { filter: brightness(1.18); transform: scale(1.07); } }
            .cube-join-code-copy {
                cursor: pointer;
            }
            .battle-mode-pill.cj-num { min-inline-size: 34px; padding: 6px 4px; }
            #cj-players-row:has(.cj-num) { gap: 5px; }
            .battle-roster-list.cj-many { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px; }
            .cj-many .battle-roster-row { padding: 3px 8px; font-size: 0.74rem; gap: 4px; }
            .cj-many .battle-roster-left { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
            .cj-code-row {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
                flex-wrap: wrap;
                margin: 8px 0 10px;
            }
            .cj-code-row .battle-code-badge {
                margin: 0;
            }
            .cj-copy-btn {
                border: 1.5px solid rgba(56, 189, 248, 0.7);
                background: rgba(15, 23, 42, 0.92);
                color: #bae6fd;
                border-radius: 10px;
                padding: 8px 12px;
                font-family: 'DynaPuff', 'Outfit', sans-serif;
                font-size: 0.8rem;
                font-weight: 800;
                cursor: pointer;
                transition: transform 0.12s ease, background 0.15s ease, color 0.15s ease;
            }
            .cj-copy-btn:hover { background: rgba(30, 64, 175, 0.55); color: #ffffff; transform: translateY(-1px); }
            .cj-copy-btn.copied {
                background: linear-gradient(135deg, #16a34a, #22c55e);
                border-color: #bbf7d0;
                color: #ffffff;
            }
            .cj-live-dot {
                display: inline-block;
                width: 8px;
                height: 8px;
                border-radius: 50%;
                background: #4ade80;
                box-shadow: 0 0 8px rgba(74, 222, 128, 0.9);
                margin-right: 5px;
                vertical-align: middle;
                animation: cjLivePulse 1.4s ease-in-out infinite;
            }
            @keyframes cjLivePulse {
                0%, 100% { opacity: 1; transform: scale(1); }
                50% { opacity: 0.45; transform: scale(0.8); }
            }
        `;
        document.head.appendChild(st);
    }

    function ensureOverlayDOM() {
        if (typeof document === 'undefined') return null;
        ensureStyles();
        let ov = document.getElementById('cube-join-overlay');
        if (ov) return ov;

        ov = document.createElement('div');
        ov.id = 'cube-join-overlay';
        ov.className = 'cube-join-modal';
        ov.hidden = true;
        ov.innerHTML = `
            <div class="battle-card" role="dialog" aria-modal="true" aria-labelledby="cj-title">
                <h3 id="cj-title">👥 Host / Join</h3>
                <div id="cj-view-home">
                    <p id="cj-home-desc">Set a code, watch players join the list, and auto-start when full!</p>
                    <label for="cj-name-input" class="cc-sr-only">Your player name</label>
                    <input id="cj-name-input" type="text" class="battle-input battle-input-name" placeholder="Your Name (e.g. coleh)" maxlength="20" autocomplete="off">
                    <div class="battle-btn-row">
                        <button id="btn-cj-host" type="button" class="battle-btn battle-btn-host">👑 Host (2P–4P)</button>
                        <button id="btn-cj-join" type="button" class="battle-btn battle-btn-join">🤝 Join (2P–4P)</button>
                    </div>
                    <div id="cj-bot-section" class="battle-mode-section" hidden>
                        <div id="cj-bot-label" class="battle-mode-label">🤖 Bot Mode (Play vs Bot):</div>
                        <div id="cj-bot-row" class="battle-mode-row"></div>
                    </div>
                    <div id="cj-alt-section" class="battle-mode-section">
                        <div id="cj-alt-label" class="battle-mode-label">🎮 Or Play Without a Code:</div>
                        <div id="cj-alt-row" class="battle-mode-row">
                            <button id="btn-cj-local2p" type="button" class="battle-mode-pill bot-medium" hidden>🖥️ Same-Device 2P</button>
                            <button id="btn-cj-solo" type="button" class="battle-mode-pill bot-easy">🤖 Play Solo</button>
                        </div>
                    </div>
                </div>
                <div id="cj-view-host-setup" hidden>
                    <p id="cj-host-setup-desc">Pick <strong>Players (2P / 3P / 4P)</strong> &amp; code — match starts automatically when full!</p>
                    <div id="cj-players-row" class="battle-mode-row" role="radiogroup" aria-label="Player count" style="margin-bottom: 6px;">
                        <button id="btn-cj-players-2" type="button" class="battle-mode-pill players-pill active" aria-pressed="true">👥 2 Players</button>
                        <button id="btn-cj-players-3" type="button" class="battle-mode-pill players-pill" aria-pressed="false">👥 3 Players</button>
                        <button id="btn-cj-players-4" type="button" class="battle-mode-pill players-pill" aria-pressed="false">👥 4 Players</button>
                        ${[5, 6, 7, 8, 9, 10].map((c) => `<button id="btn-cj-players-${c}" type="button" class="battle-mode-pill players-pill" aria-pressed="false" hidden>${c}</button>`).join('')}
                    </div>
                    <p id="cj-host-count-note" class="battle-mode-desc">2 Players • Auto-starts as soon as all players join!</p>
                    <div class="battle-input-stack" style="margin-top: 6px;">
                        <label for="cj-host-name-input" class="cc-sr-only">Your player name</label>
                        <input id="cj-host-name-input" type="text" class="battle-input battle-input-name" placeholder="Your Name (e.g. Daddy)" maxlength="20" autocomplete="off">
                        <label for="cj-host-code-input" class="cc-sr-only">Set room code</label>
                        <input id="cj-host-code-input" type="text" class="battle-input" placeholder="e.g. CUBE99" maxlength="12" autocomplete="off">
                    </div>
                    <div class="battle-btn-row">
                        <button id="btn-cj-set-code" type="button" class="battle-btn battle-btn-host">✅ Set Code</button>
                        <button id="btn-cj-random-code" type="button" class="battle-btn" style="min-inline-size:96px;">🎲 Random</button>
                        <button id="btn-cj-host-back" type="button" class="battle-btn" style="min-inline-size:84px;">← Back</button>
                    </div>
                </div>
                <div id="cj-view-host-wait" hidden>
                    <p id="cj-host-wait-label">Room is live! Give this code to the other players:</p>
                    <div class="cj-code-row">
                        <div id="cj-active-code-display" class="battle-code-badge cube-join-code-copy" title="Click to copy code">----</div>
                        <button id="btn-cj-copy-code" type="button" class="cj-copy-btn" title="Copy room code">📋 Copy</button>
                    </div>
                    <div class="battle-roster-box">
                        <div class="battle-roster-head">
                            <span><span class="cj-live-dot" aria-hidden="true"></span>👥 Joined Players</span>
                            <span id="cj-host-roster-count">1 / 2 • Auto-starts when full!</span>
                        </div>
                        <div id="cj-joined-list" class="battle-roster-list"></div>
                    </div>
                    <div class="battle-btn-row">
                        <button id="btn-cj-host-start-now" type="button" class="battle-btn battle-btn-yes" style="min-block-size:38px; font-size:0.85rem;" hidden>🚀 Start Now</button>
                        <button id="btn-cj-host-cancel" type="button" class="battle-btn" style="min-block-size:38px; font-size:0.85rem;">Cancel Room</button>
                    </div>
                </div>
                <div id="cj-view-join-setup" hidden>
                    <p>Enter your name and the Host's exact code, then press <strong>Join</strong>!</p>
                    <div class="battle-input-stack">
                        <label for="cj-join-name-input" class="cc-sr-only">Your player name</label>
                        <input id="cj-join-name-input" type="text" class="battle-input battle-input-name" placeholder="Your Name (e.g. coleh)" maxlength="20" autocomplete="off">
                        <label for="cj-join-code-input" class="cc-sr-only">Enter host room code</label>
                        <input id="cj-join-code-input" type="text" class="battle-input" placeholder="TYPE CODE..." maxlength="12" autocomplete="off">
                    </div>
                    <div class="battle-btn-row">
                        <button id="btn-cj-join-submit" type="button" class="battle-btn battle-btn-join">🚀 Join</button>
                        <button id="btn-cj-join-back" type="button" class="battle-btn" style="min-inline-size:84px;">← Back</button>
                    </div>
                </div>
                <div id="cj-view-join-wait" hidden>
                    <p id="cj-join-wait-msg" style="color:#bae6fd; font-weight:800;">✅ Joined room! Waiting for remaining players — auto-starts when full!</p>
                    <div class="battle-roster-box">
                        <div class="battle-roster-head">
                            <span><span class="cj-live-dot" aria-hidden="true"></span>👥 Players In Room</span>
                            <span id="cj-join-roster-count">Waiting...</span>
                        </div>
                        <div id="cj-join-roster-list" class="battle-roster-list"></div>
                    </div>
                    <div class="battle-btn-row">
                        <button id="btn-cj-try-other" type="button" class="battle-btn" style="min-block-size:38px; font-size:0.85rem;">Try Another Code</button>
                        <button id="btn-cj-join-leave" type="button" class="battle-btn" style="min-block-size:38px; font-size:0.85rem;">← Leave</button>
                    </div>
                </div>
                <div id="cj-lobby-error" class="battle-error" hidden></div>
            </div>
        `;
        document.body.appendChild(ov);

        // Wire overlay controls safely
        const byId = (id) => document.getElementById(id);
        const on = (id, ev, fn) => { const el = byId(id); if (el) el.addEventListener(ev, fn); };
        const onNameEdit = (e) => {
            const val = e.target.value;
            S.userEditedName = true;
            syncBothNameInputs(val, e.target);
            const clean = cleanPlayerName(val);
            if (clean) { S.myName = clean; saveCustomNameIfGuest(clean); }
        };
        on('cj-name-input', 'input', onNameEdit);
        on('cj-host-name-input', 'input', onNameEdit);
        on('cj-join-name-input', 'input', onNameEdit);
        on('cj-host-name-input', 'keydown', (e) => {
            if (e.key === 'Enter') { const c = byId('cj-host-code-input'); if (c) c.focus(); }
        });
        on('cj-join-name-input', 'keydown', (e) => {
            if (e.key === 'Enter') { const c = byId('cj-join-code-input'); if (c) c.focus(); }
        });
        const autoUpperCode = (e) => {
            if (!e || !e.target) return;
            const cleaned = sanitizeCode(e.target.value);
            if (e.target.value !== cleaned) e.target.value = cleaned;
        };
        on('cj-host-code-input', 'input', autoUpperCode);
        on('cj-join-code-input', 'input', autoUpperCode);
        on('cj-host-code-input', 'keydown', (e) => { if (e.key === 'Enter') CubeJoin.setHostCode(); });
        on('cj-join-code-input', 'keydown', (e) => { if (e.key === 'Enter') CubeJoin.sendJoinRequest(); });

        on('btn-cj-host', 'click', () => CubeJoin.openHostSetup());
        on('btn-cj-join', 'click', () => CubeJoin.openJoinSetup());
        on('btn-cj-local2p', 'click', () => CubeJoin.startLocal2P());
        on('btn-cj-solo', 'click', () => CubeJoin.closeAndSolo());
        on('btn-cj-players-2', 'click', () => CubeJoin.selectPlayerCount(2));
        on('btn-cj-players-3', 'click', () => CubeJoin.selectPlayerCount(3));
        for (let c = 4; c <= TEAM_META.length; c++) on('btn-cj-players-' + c, 'click', () => CubeJoin.selectPlayerCount(c));
        on('btn-cj-set-code', 'click', () => CubeJoin.setHostCode());
        on('btn-cj-random-code', 'click', () => CubeJoin.randomHostCode());
        on('btn-cj-host-back', 'click', () => CubeJoin.openHomeView());
        on('btn-cj-host-start-now', 'click', () => CubeJoin.forceStartNow());
        on('btn-cj-host-cancel', 'click', () => CubeJoin.leaveRoom(true));
        on('btn-cj-join-submit', 'click', () => CubeJoin.sendJoinRequest());
        on('btn-cj-join-back', 'click', () => CubeJoin.openHomeView());
        on('btn-cj-try-other', 'click', () => CubeJoin.openJoinSetup());
        on('btn-cj-join-leave', 'click', () => CubeJoin.leaveRoom(true));

        const copyRoomCodeNow = () => {
            if (!S.roomCode) return;
            try {
                if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(S.roomCode).catch(() => {});
                }
            } catch (_) {}
            const copyBtn = byId('btn-cj-copy-code');
            if (copyBtn) {
                copyBtn.textContent = '✅ Copied!';
                copyBtn.classList.add('copied');
                setTimeout(() => {
                    copyBtn.textContent = '📋 Copy';
                    copyBtn.classList.remove('copied');
                }, 1500);
            }
            safeSfx('click');
            showNotice(`Copied room code "${S.roomCode}"!`, '📋');
        };
        on('cj-active-code-display', 'click', copyRoomCodeNow);
        on('btn-cj-copy-code', 'click', copyRoomCodeNow);

        ov.addEventListener('click', (e) => {
            if (e.target === ov && S.uiView === 'home' && S.role === 'none') {
                CubeJoin.closeOverlayOnly();
            }
        });
        if (typeof global.addEventListener === 'function') {
            global.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && S.open && S.uiView === 'home' && S.role === 'none') {
                    CubeJoin.closeOverlayOnly();
                }
            });
        }

        return ov;
    }

    // Top floating room-code/player-name bar intentionally removed so it never blocks game toolbars or HUD controls.
    function renderLiveBar() {
        if (typeof document === 'undefined') return;
        const staleBar = document.getElementById('cube-join-livebar');
        if (staleBar && typeof staleBar.remove === 'function') staleBar.remove();
    }

    function getNameInputs() {
        if (typeof document === 'undefined') return [];
        return [
            document.getElementById('cj-name-input'),
            document.getElementById('cj-host-name-input'),
            document.getElementById('cj-join-name-input')
        ].filter(Boolean);
    }

    function syncBothNameInputs(val, sourceEl) {
        for (const inp of getNameInputs()) {
            if (inp !== sourceEl) inp.value = val;
        }
    }

    function syncNameInputsFromAccount(force) {
        const accKey = getSignedInAccountKey();
        const accName = getSignedInAccountName();
        if (accKey !== S.lastTrackedAccountKey) {
            S.lastTrackedAccountKey = accKey;
            S.userEditedName = false;
            force = true;
        }
        const preferred = accName || readSavedCustomName();
        let existingTyped = '';
        for (const inp of getNameInputs()) {
            const cur = cleanPlayerName(inp.value);
            if (cur) existingTyped = existingTyped || cur;
            const isStaleAuto = !cur || cur === S.lastAutoFilledName || (accName && isGenericPlayerName(cur));
            if (preferred && (force || !S.userEditedName || isStaleAuto)) {
                inp.value = preferred;
            } else if (force && !preferred && isStaleAuto && cur === S.lastAutoFilledName) {
                inp.value = '';
            }
        }
        S.lastAutoFilledName = preferred;
        S.myName = preferred || existingTyped || 'Player';
        S.myAvatar = getMyAvatarEmoji();
    }

    function resolvePlayerName(preferredEl, fallback) {
        const accName = getSignedInAccountName();
        const candidates = [
            preferredEl ? cleanPlayerName(preferredEl.value) : '',
            ...getNameInputs().map(inp => cleanPlayerName(inp.value))
        ];
        for (const val of candidates) {
            if (!val) continue;
            if (!S.userEditedName && accName && isGenericPlayerName(val)) continue;
            return val;
        }
        return accName || readSavedCustomName() || fallback || '';
    }

    // -------------------------------------------------------------------------
    // Resolve Game Info, Live Score Reading & Game Auto-Start (for ALL Games!)
    // -------------------------------------------------------------------------
    function resolveEffectiveGameId(panelGameId) {
        if (panelGameId === 'mega200' && global.MegaArcade200 && typeof global.MegaArcade200.getCurrentId === 'function') {
            return global.MegaArcade200.getCurrentId() || 'mega200';
        }
        return panelGameId;
    }

    // Multiplayer is only for games that are genuinely good for it: native
    // online2P adapters with real shared gameplay. Solo/score-race games
    // get no Host / Join button and no lobby.
    function isMultiplayerGoodGame(rawGameId) {
        const gid = resolveEffectiveGameId(rawGameId);
        return Boolean(online2PAdapters[gid] || online2PAdapters[rawGameId]);
    }

    function getPanelForGame(gameId) {
        if (typeof document === 'undefined') return null;
        const direct = document.getElementById('panel-' + gameId);
        if (direct) return direct;
        if (global.MegaArcade200 && typeof global.MegaArcade200.has === 'function' && global.MegaArcade200.has(gameId)) {
            return document.getElementById('panel-mega200');
        }
        return null;
    }

    function getGameTitleFromPanel(gameId) {
        const adapter = online2PAdapters[gameId];
        if (adapter && adapter.title) return adapter.title;
        const panel = getPanelForGame(gameId);
        if (panel && typeof panel.querySelector === 'function') {
            const h2 = panel.querySelector('.game-title-text');
            if (h2) {
                const clone = h2.cloneNode(true);
                if (clone.querySelectorAll) {
                    clone.querySelectorAll('.badge-best').forEach(b => b.remove());
                }
                const txt = String(clone.textContent || '').trim().replace(/\s+/g, ' ');
                if (txt) return txt;
            }
        }
        return '🎮 ' + gameId;
    }

    function readLiveScoreForGame(gameId) {
        if (typeof document === 'undefined') return 0;
        const panel = getPanelForGame(gameId);
        const candidates = [
            document.getElementById(gameId + '-score'),
            (panel && typeof panel.querySelector === 'function') ? panel.querySelector('[id$="-score"]') : null,
            (panel && typeof panel.querySelector === 'function') ? panel.querySelector('.game-score-display span span') : null
        ].filter(Boolean);
        for (const el of candidates) {
            const m = String(el.textContent || '').replace(/,/g, '').match(/-?\d+/);
            if (m) return Number(m[0]) || 0;
        }
        return 0;
    }

    function triggerGameStartForScoreRoom(gameId) {
        try {
            if (global.MegaArcade200 && typeof global.MegaArcade200.has === 'function' && global.MegaArcade200.has(gameId)) {
                if (typeof global.MegaArcade200.start === 'function') { global.MegaArcade200.start(); return; }
            }
            if (global.ExtraArcadeGames && typeof global.ExtraArcadeGames.start === 'function' && global.ExtraArcadeGames.games && global.ExtraArcadeGames.games[gameId]) {
                global.ExtraArcadeGames.start(gameId);
                return;
            }
            const panel = getPanelForGame(gameId);
            if (panel && typeof panel.querySelector === 'function') {
                const startBtn = panel.querySelector('.switch-bezel-start-btn, [id$="-start"]');
                if (startBtn && typeof startBtn.click === 'function') {
                    startBtn.click();
                    return;
                }
            }
        } catch (_) {}
    }

    // -------------------------------------------------------------------------
    // Lobby Rendering (Exact Battle... Layout & Copy!)
    // -------------------------------------------------------------------------
    function renderRosterInto(containerId, countId, isHostView) {
        const listEl = document.getElementById(containerId);
        const countEl = document.getElementById(countId);
        const count = S.targetPlayers;
        if (countEl) countEl.textContent = `${S.roster.length} / ${count} • Auto-starts when full!`;
        if (!listEl) return;
        listEl.replaceChildren();
        if (listEl.classList) listEl.classList.toggle('cj-many', count > 4);

        for (let s = 0; s < count; s++) {
            const tm = TEAM_META[s] || TEAM_META[0];
            const entry = S.roster.find(r => r.slot === s);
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
                    kickBtn.addEventListener('click', () => CubeJoin.kickSlot(s));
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

    // 🚪 QUIT: while you play with friends, the Host / Join button is a red QUIT button. The first tap asks, the second tap quits.
    // Battle and Red Light have their own rooms, they use the same button (CubeJoin.ownRoom)
    const QUIT_MS = 4000, ownRooms = Object.create(null), ask = { id: '', at: 0, timer: null }, hints = new Map();
    const asking = (id) => ask.id === id && Date.now() - ask.at < QUIT_MS;
    const roomLive = (id) => (ownRooms[id] ? Boolean(ownRooms[id].live()) : Boolean(id && S.uiView === 'playing' && S.roomCode && S.gameId === id));
    const liveId = () => (S.uiView === 'playing' && S.roomCode ? S.gameId : Object.keys(ownRooms).find(roomLive) || '');
    function forgetAsk() { if (ask.timer) clearTimeout(ask.timer); ask.id = ''; ask.timer = null; }
    function dressQuit(btn, id, live) {
        if (!btn || !btn.classList) return;
        const a = live && asking(id); if (!hints.has(btn)) hints.set(btn, btn.title || '');
        btn.classList.toggle('is-quit', live); btn.classList.toggle('is-asking', a);
        btn.title = live ? 'Quit: stop playing with your friends (tap two times)' : hints.get(btn);
        if (live) btn.textContent = a ? '❓ SURE?' : '🚪 QUIT';
    }

    function syncBezelButtonBadges() {
        if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return;
        document.querySelectorAll('.cube-join-bezel-btn').forEach((btn) => {
            const gid = btn.getAttribute('data-cj-game') || '';
            const effId = resolveEffectiveGameId(gid);
            const isLive = Boolean(gid && S.uiView === 'playing' && S.roomCode && (S.gameId === gid || S.gameId === effId));
            const isLocal2P = Boolean(!isLive && global.Cube2P && global.Cube2P.isEnabled(gid));
            btn.classList.toggle('is-live', isLive);
            btn.classList.toggle('is-local2p', isLocal2P);
            dressQuit(btn, S.gameId, isLive);
            if (!isLive) btn.textContent = isLocal2P ? '🏠 Host / Join (2P)' : '🏠 Host / Join';
        });
        for (const id of Object.keys(ownRooms)) {
            const r = ownRooms[id], btn = document.getElementById(r.button), on = roomLive(id); if (!btn) continue;
            dressQuit(btn, id, on); if (!on) btn.textContent = r.words;
        }
        const now = liveId(); dressQuit(document.getElementById('btn-fs-quit'), now, Boolean(now)); // the corner of the big view
        if (document.body && document.body.classList && document.body.classList.toggle) document.body.classList.toggle('cj-live', Boolean(now));
    }

    function mountOverlayContainer(ov, adapter) {
        if (!ov || typeof document === 'undefined') return;
        const panel = getPanelForGame(S.gameId);
        const stage = (adapter && adapter.embedInStage && panel && typeof panel.querySelector === 'function') ? panel.querySelector('.battle-stage-wrap') : null;
        if (stage) {
            if (ov.parentElement !== stage) stage.appendChild(ov);
            ov.classList.add('stage-embedded');
        } else {
            if (ov.parentElement !== document.body && document.body) document.body.appendChild(ov);
            ov.classList.remove('stage-embedded');
        }
    }

    function syncLobbyUI() {
        const ov = ensureOverlayDOM();
        if (!ov) { syncBezelButtonBadges(); return; }

        const adapter = online2PAdapters[S.gameId];
        mountOverlayContainer(ov, adapter);

        ov.hidden = !S.open || S.uiView === 'playing';
        const byId = (id) => document.getElementById(id);
        const show = (id, on) => { const el = byId(id); if (el) el.hidden = !on; };

        show('cj-view-home', S.uiView === 'home');
        show('cj-view-host-setup', S.uiView === 'host_setup');
        show('cj-view-host-wait', S.uiView === 'host_waiting');
        show('cj-view-join-setup', S.uiView === 'join_setup');
        show('cj-view-join-wait', S.uiView === 'join_waiting');

        const titleEl = byId('cj-title');
        if (titleEl) titleEl.textContent = S.gameTitle || '👥 Host / Join';

        const descEl = byId('cj-home-desc');
        if (descEl) descEl.textContent = S.gameDesc || 'Set a code, watch players join the list, and auto-start when full!';

        const tag = S.allowMultiCount ? `2P–${S.maxPlayers}P` : '2P';
        const hostBtn = byId('btn-cj-host');
        const joinBtn = byId('btn-cj-join');
        if (hostBtn) hostBtn.textContent = `👑 Host (${tag})`;
        if (joinBtn) joinBtn.textContent = `🤝 Join (${tag})`;

        const botSec = byId('cj-bot-section');
        const botRow = byId('cj-bot-row');
        const botLbl = byId('cj-bot-label');
        const hasBots = Boolean(adapter && Array.isArray(adapter.botModes) && adapter.botModes.length > 0);
        if (botSec) botSec.hidden = !hasBots;
        if (hasBots && botRow) {
            if (botLbl && adapter.botLabel) botLbl.textContent = adapter.botLabel;
            botRow.replaceChildren();
            for (const bm of adapter.botModes) {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'battle-mode-pill ' + (bm.cls || 'bot-easy');
                b.textContent = bm.label;
                b.addEventListener('click', () => CubeJoin.startBotMode(bm.id));
                botRow.appendChild(b);
            }
        }

        const local2PBtn = byId('btn-cj-local2p');
        const soloBtn = byId('btn-cj-solo');
        const altLabel = byId('cj-alt-label');
        const altSec = byId('cj-alt-section');
        if (adapter) {
            if (local2PBtn) local2PBtn.hidden = !adapter.allowLocal2P;
            if (soloBtn) {
                soloBtn.hidden = !adapter.allowSolo;
                soloBtn.textContent = adapter.soloLabel || '🤖 1P vs CPU';
            }
            if (altSec) altSec.hidden = (!adapter.allowLocal2P && !adapter.allowSolo);
            if (altLabel) {
                altLabel.textContent = adapter.allowSolo
                    ? '🎮 Or Play Local / vs Robot:'
                    : '🖥️ Or Play Same-Device 2P:';
            }
        } else {
            if (altSec) altSec.hidden = false;
            if (local2PBtn) local2PBtn.hidden = true;
            if (soloBtn) {
                soloBtn.hidden = false;
                soloBtn.textContent = '🎮 Play Solo';
            }
            if (altLabel) altLabel.textContent = '🎮 Or Play Solo:';
        }

        const playersRow = byId('cj-players-row');
        if (playersRow) playersRow.hidden = !S.allowMultiCount;
        const hostSetupDesc = byId('cj-host-setup-desc');
        if (hostSetupDesc) {
            hostSetupDesc.innerHTML = S.allowMultiCount
                ? (S.maxPlayers > 4 ? `How many players? <strong>2 to ${S.maxPlayers}</strong>. Then set a code — the match starts when everybody is here!` : 'Pick <strong>Players (2P / 3P / 4P)</strong> &amp; code — match starts automatically when full!')
                : 'Pick your room code and press <strong>Set Code</strong> — match auto-starts as soon as Player 2 joins!';
        }

        for (let c = 2; c <= TEAM_META.length; c++) {
            const btn = byId('btn-cj-players-' + c);
            if (btn) {
                const on = S.selectedPlayerCount === c, few = S.maxPlayers < 5;
                btn.hidden = c > S.maxPlayers;
                btn.textContent = few ? `👥 ${c} Players` : String(c);
                btn.classList.toggle('cj-num', !few);
                btn.classList.toggle('active', on);
                btn.setAttribute('aria-pressed', on ? 'true' : 'false');
            }
        }
        const countNote = byId('cj-host-count-note');
        if (countNote) {
            countNote.textContent = S.mode === 'online2p'
                ? (S.allowMultiCount
                    ? `👥 ${S.selectedPlayerCount} Players Online • Real friends replace bots in the same arena • Auto-starts at ${S.selectedPlayerCount}/${S.selectedPlayerCount}!`
                    : '👥 2 Players Online • Host = 🔵 P1, Joiner = 🔴 P2 • Auto-starts at 2/2!')
                : `👥 ${S.selectedPlayerCount} Players • Live synced room scoreboard • Auto-starts at ${S.selectedPlayerCount}/${S.selectedPlayerCount}!`;
        }

        const waitLbl = byId('cj-host-wait-label');
        if (waitLbl && S.uiView === 'host_waiting') {
            waitLbl.textContent = `Room live (${S.targetPlayers}P)! Share this code — auto-starts at ${S.targetPlayers}/${S.targetPlayers}:`;
        }
        const codeBadge = byId('cj-active-code-display');
        if (codeBadge) codeBadge.textContent = S.roomCode || '----';

        const errEl = byId('cj-lobby-error');
        if (errEl) {
            errEl.textContent = S.lastError;
            errEl.hidden = !S.lastError;
        }

        if (S.uiView === 'host_waiting') {
            renderRosterInto('cj-joined-list', 'cj-host-roster-count', true);
            const startNowBtn = byId('btn-cj-host-start-now');
            if (startNowBtn) startNowBtn.hidden = !(S.roster.length >= 2 && S.roster.length < S.targetPlayers);
        }

        if (S.uiView === 'join_waiting') {
            const joinWaitMsg = byId('cj-join-wait-msg');
            if (joinWaitMsg) {
                joinWaitMsg.textContent = S.lastError || `✅ Joined Room "${S.roomCode}" (${S.targetPlayers}P)! Auto-starts as soon as all ${S.targetPlayers} players join...`;
            }
            renderRosterInto('cj-join-roster-list', 'cj-join-roster-count', false);
        }

        syncBezelButtonBadges();
        renderLiveBar();
    }

    // -------------------------------------------------------------------------
    // Match Lifecycle & Live Polling / Sync Loops
    // -------------------------------------------------------------------------
    function stopTimers() {
        if (S.pollTimer) { clearInterval(S.pollTimer); S.pollTimer = null; }
        if (S.syncTimer) { clearInterval(S.syncTimer); S.syncTimer = null; }
        if (S.scoreTimer) { clearInterval(S.scoreTimer); S.scoreTimer = null; }
        S.pollBusy = false;
    }

    function packHostWaitingState() {
        return {
            ts: Date.now(),
            status: 'waiting',
            gameId: S.gameId,
            code: S.roomCode,
            sessionId: S.roomSessionId,
            targetPlayers: S.targetPlayers,
            matchId: '',
            hostId: myClientId,
            hostName: S.myName,
            roster: S.roster.map(r => ({ slot: r.slot, clientId: r.clientId, name: r.name, avatar: r.avatar || '' })),
            kickedIds: S.kickedIds.slice(-12)
        };
    }

    function packHostPlayingState() {
        const adapter = online2PAdapters[S.gameId];
        let gameState = null;
        if (S.mode === 'online2p' && adapter && typeof adapter.packHostState === 'function') {
            try { gameState = adapter.packHostState(); } catch (_) { gameState = null; }
        }
        return {
            ts: Date.now(),
            status: 'playing',
            gameId: S.gameId,
            code: S.roomCode,
            sessionId: S.roomSessionId,
            targetPlayers: S.roster.length,
            matchId: S.matchId,
            hostId: myClientId,
            hostName: S.myName,
            roster: S.roster.map(r => ({ slot: r.slot, clientId: r.clientId, name: r.name, avatar: r.avatar || '' })),
            kickedIds: S.kickedIds.slice(-12),
            hostScore: S.mode === 'score' ? readLiveScoreForGame(S.gameId) : 0,
            gone: S.gone.slice(),
            gameState
        };
    }

    function packGuestPlayingState() {
        const adapter = online2PAdapters[S.gameId];
        const guestInput = (S.mode === 'online2p' && adapter && typeof adapter.packGuestInput === 'function')
            ? adapter.packGuestInput(S.mySlot)
            : null;
        return {
            ts: Date.now(),
            clientId: myClientId,
            slot: S.mySlot,
            name: S.myName,
            avatar: S.myAvatar || getMyAvatarEmoji(),
            matchId: S.matchId,
            score: S.mode === 'score' ? readLiveScoreForGame(S.gameId) : 0,
            guestInput,
            wantRematchId: S.myWantRematchId,
            asks: S.asks
        };
    }

    function hostRebuildRosterFromRoom(room) {
        const next = [{ slot: 0, clientId: myClientId, name: S.myName, avatar: S.myAvatar || getMyAvatarEmoji() }];
        const seenIds = new Set([myClientId]);
        for (let s = 1; s < S.targetPlayers; s++) {
            const g = room[TEAM_META[s].field];
            if (!g || !g.clientId || g.left) continue;
            if (S.kickedIds.includes(g.clientId)) continue;
            if (seenIds.has(g.clientId)) continue;
            // Ignore slots left over from a previous room session; NEVER drop a matching-session join due to cross-device clock skew!
            if (g.sessionId && S.roomSessionId && g.sessionId !== S.roomSessionId) continue;
            seenIds.add(g.clientId);
            next.push({ slot: s, clientId: g.clientId, name: cleanPlayerName(g.name) || `Player ${s + 1}`, avatar: String(g.avatar || '').slice(0, 8) });
        }
        return next;
    }

    // ---- Somebody quits
    // Is the game of this room still running? (false = its end picture is on the screen)
    function gameRuns(gid) {
        try {
            const g = global.ExtraArcadeGames && global.ExtraArcadeGames.registry && global.ExtraArcadeGames.registry[gid];
            if (g && typeof g.isActive === 'function') return Boolean(g.isActive());
            if (gid === 'pong' && typeof global.__getPongState === 'function') return Boolean(global.__getPongState().active);
        } catch (_) {}
        return true;
    }
    const slotName = (slot) => (S.roster.find((r) => r.slot === slot) || {}).name || (slot ? `Player ${slot + 1}` : 'The host');
    // Nobody is left to play with. A game that still runs stops now, an end picture ("You win!") stays for some seconds
    function endRoom(name, now) {
        const match = S.matchId, adapter = online2PAdapters[S.gameId] || {}, stop = () => { if (S.uiView === 'playing' && S.matchId === match) CubeJoin.leaveRoom(false, { why: 'left', name }); };
        if (S.ending === match && !now) return; S.ending = match; safeSfx('pause');
        if (now || gameRuns(S.gameId)) { stop(); showNotice(`${name} quit. ${adapter.afterQuit || 'The game is over.'}`, '🚪'); return; }
        showNotice(`${name} quit.`, '🚪'); if (typeof setTimeout === 'function') setTimeout(stop, 6000);
    }
    // A friend quits: with enough players left the game goes on (a robot or nobody takes the place), else it stops for all. true = it is over
    function friendLeft(slot) {
        if (!S.gone.includes(slot)) {
            S.gone.push(slot); const adapter = online2PAdapters[S.gameId] || {}, name = slotName(slot), left = S.roster.filter((r) => !S.gone.includes(r.slot)).length;
            if (left < 2 && !adapter.aloneOk) { endRoom(name); return S.uiView !== 'playing'; }
            if (typeof adapter.onPeerLeft === 'function') { try { adapter.onPeerLeft(slot, name); } catch (_) {} }
            safeSfx('pause'); showNotice(`${name} quit. ${left > 1 ? `The game goes on with ${left} players.` : 'You can play on.'}`, '🚪');
        }
        return false;
    }
    // No news from somebody for 12 seconds: say it one time. Who does not want to wait can quit
    function heard(slot, ts) {
        const now = Date.now(), n = S.news[slot] || (S.news[slot] = { ts: 0, at: now, told: false });
        if (ts && ts !== n.ts) { n.ts = ts; n.at = now; n.told = false; return; }
        if (n.told || now - n.at < 12000 || (online2PAdapters[S.gameId] || {}).aloneOk || !gameRuns(S.gameId)) return;
        n.told = true; showNotice(`No news from ${slotName(slot)}. You can wait, or tap QUIT.`, '📡');
    }

    function beginJoinedMatch(asRole, activeRoster, matchId) {
        S.role = asRole;
        S.roster = (Array.isArray(activeRoster) && activeRoster.length >= 2)
            ? activeRoster.map(r => Object.assign({}, r))
            : S.roster.slice();
        if (asRole === 'host') {
            S.roster = S.roster.slice().sort((a, b) => a.slot - b.slot).map((r, i) => Object.assign({}, r, { slot: i })); // no empty place between two players
            S.mySlot = 0;
        } else {
            const mine = S.roster.find(r => r.clientId === myClientId);
            if (mine) S.mySlot = mine.slot;
        }
        S.targetPlayers = S.roster.length;
        S.matchId = matchId || ('m_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6));
        S.uiView = 'playing';
        S.open = false;
        S.lastError = '';
        S.rematchVotes = 0;
        S.myWantRematchId = ''; S.asks = 0; S.askedAt = 0; S.heardAsks = {};
        S.gone = []; S.news = {}; S.ending = ''; forgetAsk();
        S.liveScores = {};
        for (const r of S.roster) S.liveScores[r.slot] = { score: 0, ts: Date.now() };

        syncLobbyUI();
        safeSfx('fanfare');

        const peer = S.roster.find(r => r.slot !== S.mySlot) || { name: 'Player 2' };
        const matchCtx = {
            gameId: S.gameId,
            role: S.role,
            mySlot: S.mySlot,
            slot: S.mySlot,
            code: S.roomCode,
            matchId: S.matchId,
            myName: S.myName,
            peerName: peer.name,
            roster: S.roster.slice()
        };

        const adapter = online2PAdapters[S.gameId];
        S.starting = true;
        try {
            if (S.mode === 'online2p' && adapter && typeof adapter.onStartMatch === 'function') {
                adapter.onStartMatch(matchCtx);
            } else {
                triggerGameStartForScoreRoom(S.gameId);
            }
        } catch (err) {
            try { console.error('[CubeJoin] onStartMatch error:', err); } catch (_) {}
        }
        S.starting = false;

        // Start fast, zero-contention match polling & state sync!
        stopTimers();
        const pollMs = (S.mode === 'online2p' && adapter && typeof adapter.pollMs === 'number')
            ? adapter.pollMs
            : (S.mode === 'online2p' ? 95 : 420);
        const syncMs = (S.mode === 'online2p' && adapter && typeof adapter.syncMs === 'number')
            ? adapter.syncMs
            : (S.mode === 'online2p' ? 95 : 450);

        S.pollTimer = setInterval(pollRoomTick, pollMs);
        S.syncTimer = setInterval(() => {
            if (S.uiView !== 'playing' || !S.roomCode || !due('sendEvery')) return;
            if (S.role === 'host') {
                if (S.mode === 'score') {
                    S.liveScores[0] = { score: readLiveScoreForGame(S.gameId), ts: Date.now() };
                    renderLiveBar();
                }
                writeCloudField(S.gameId, S.roomCode, 'hostJson', packHostPlayingState(), { liveSlotDoc: true });
            } else if (S.role === 'guest') {
                const field = TEAM_META[S.mySlot] ? TEAM_META[S.mySlot].field : 'p2Json';
                if (S.mode === 'score') {
                    S.liveScores[S.mySlot] = { score: readLiveScoreForGame(S.gameId), ts: Date.now() };
                    renderLiveBar();
                }
                writeCloudField(S.gameId, S.roomCode, field, packGuestPlayingState(), { liveSlotDoc: true });
            }
        }, syncMs);

        // Push initial state immediately (hostJson on base room doc so Guest transitions out of join_waiting, guest live slot doc!)
        if (S.role === 'host') {
            writeCloudField(S.gameId, S.roomCode, 'hostJson', packHostPlayingState());
        } else {
            const field = TEAM_META[S.mySlot] ? TEAM_META[S.mySlot].field : 'p2Json';
            writeCloudField(S.gameId, S.roomCode, field, packGuestPlayingState(), { liveSlotDoc: true });
        }
    }

    function applyIncomingRoom(room) {
        if (!room || !S.roomCode) return;
        const h = room.hostJson;

        // 1) Host Waiting Room -> live joined list & AUTO-START when full!
        if (S.role === 'host' && S.uiView === 'host_waiting') {
            const prevSig = S.roster.map(r => `${r.slot}:${r.clientId}:${r.name}`).join('|');
            S.roster = hostRebuildRosterFromRoom(room);
            const nextSig = S.roster.map(r => `${r.slot}:${r.clientId}:${r.name}`).join('|');

            if (nextSig !== prevSig) {
                safeSfx('upgrade');
                const newest = S.roster[S.roster.length - 1];
                if (newest && newest.slot > 0) {
                    showNotice(`${newest.name} joined ${S.gameTitle} (${S.roster.length}/${S.targetPlayers})!`, '👥');
                }
                syncLobbyUI();
            }
            if (S.roster.length >= S.targetPlayers) {
                beginJoinedMatch('host', S.roster, '');
                return;
            }
            if (nextSig !== prevSig) {
                writeCloudField(S.gameId, S.roomCode, 'hostJson', packHostWaitingState());
            }
            return;
        }

        // 2) Guest Waiting Room -> live joined list & AUTO-START when Host starts!
        if (S.role === 'guest' && S.uiView === 'join_waiting') {
            if (!h) return;
            if (h.status === 'closed') {
                S.lastError = '❌ Host closed this room.';
                safeSfx('bonk');
                stopTimers();
                S.role = 'none';
                S.roomCode = '';
                S.roomSessionId = '';
                S.uiView = 'join_setup';
                syncLobbyUI();
                return;
            }
            if (Array.isArray(h.kickedIds) && h.kickedIds.includes(myClientId)) {
                S.lastError = '❌ You were removed from this room by the Host.';
                safeSfx('bonk');
                stopTimers();
                syncLobbyUI();
                return;
            }
            if (h.sessionId && !S.roomSessionId) S.roomSessionId = h.sessionId;
            if (h.targetPlayers) S.targetPlayers = sanitizePlayerCount(h.targetPlayers, S.allowMultiCount);
            if (Array.isArray(h.roster)) {
                S.roster = h.roster.slice();
                const myEntry = S.roster.find(r => r.clientId === myClientId);
                if (myEntry) {
                    S.mySlot = myEntry.slot;
                } else if (h.status === 'waiting') {
                    const taken = new Set(S.roster.map(r => r.slot));
                    const free = [];
                    for (let s = 1; s < S.targetPlayers; s++) if (!taken.has(s)) free.push(s);
                    // In a big room many friends come at the same moment: keep the own place while it is free, else take any free one
                    const freeSlot = !free.length ? -1 : S.targetPlayers < 5 ? free[0] : free.includes(S.mySlot) ? S.mySlot : free[Math.floor(Math.random() * free.length)];
                    if (freeSlot > 0 && freeSlot !== S.mySlot) {
                        S.mySlot = freeSlot;
                        writeCloudField(S.gameId, S.roomCode, TEAM_META[S.mySlot].field, {
                            ts: Date.now(), sessionId: S.roomSessionId, clientId: myClientId, slot: S.mySlot, name: S.myName, avatar: S.myAvatar || getMyAvatarEmoji(), matchId: ''
                        });
                    }
                    if (S.mySlot > 0 && !taken.has(S.mySlot)) {
                        S.roster.push({ slot: S.mySlot, clientId: myClientId, name: S.myName, avatar: S.myAvatar || getMyAvatarEmoji() });
                        S.roster.sort((a, b) => a.slot - b.slot);
                    }
                }
            }
            // Heartbeat: refresh our slot every 2s while waiting so the Host always sees us quickly even after a network blip.
            const hbNow = Date.now();
            if (S.mySlot > 0 && (hbNow - (S.lastJoinHeartbeatTs || 0)) >= 2000) {
                S.lastJoinHeartbeatTs = hbNow;
                writeCloudField(S.gameId, S.roomCode, TEAM_META[S.mySlot].field, {
                    ts: hbNow, sessionId: S.roomSessionId, clientId: myClientId, slot: S.mySlot, name: S.myName, avatar: S.myAvatar || getMyAvatarEmoji(), matchId: ''
                });
            }
            if (h.status === 'playing' && h.matchId) {
                const myEntry = Array.isArray(h.roster)
                    ? (h.roster.find(r => r.clientId === myClientId) || h.roster.find(r => r.slot === S.mySlot))
                    : null;
                if (myEntry) {
                    S.mySlot = myEntry.slot;
                    beginJoinedMatch('guest', h.roster, h.matchId);
                    applyIncomingRoom(room);
                    return;
                }
            }
            syncLobbyUI();
            return;
        }

        // 3) Live Playing Match Sync
        if (S.uiView === 'playing') {
            const adapter = online2PAdapters[S.gameId], byes = (room.bye || []).filter((b) => b && b.s && b.s === S.roomSessionId && b.id !== myClientId);
            if (S.role === 'host') {
                for (const b of byes) { const r = S.roster.find((q) => q.slot > 0 && q.clientId === b.id && !S.gone.includes(q.slot)); if (r && friendLeft(r.slot)) return; }
                let rematchVotes = 0;
                for (let s = 1; s < S.roster.length; s++) {
                    const g = room[TEAM_META[s].field], who = S.roster.find((r) => r.slot === s);
                    if (S.gone.includes(s)) continue;
                    if (g && g.left && who && g.clientId === who.clientId) { if (friendLeft(s)) return; continue; }
                    if (!g || g.left) continue;
                    heard(s, g.ts);
                    if (g.wantRematchId && g.wantRematchId === S.matchId) {
                        rematchVotes++; const n = Number(g.asks) || 1;
                        if (S.heardAsks[s] !== n) { S.heardAsks[s] = n; showNotice(`${slotName(s)} wants to play again! Press START for a new round.`, '🔔'); safeSfx('tick'); }
                    }
                    if (S.mode === 'score' && typeof g.score === 'number') {
                        S.liveScores[s] = { score: g.score, ts: g.ts || Date.now() };
                    }
                    if (S.mode === 'online2p' && (s === 1 || (adapter && adapter.allowMultiCount)) && g.guestInput && adapter && typeof adapter.applyGuestInput === 'function') {
                        if (!g.matchId || g.matchId === S.matchId) {
                            adapter.applyGuestInput(g.guestInput, s);
                        }
                    }
                }
                S.rematchVotes = rematchVotes;
                renderLiveBar();
            } else if (S.role === 'guest' && h) {
                const bye = byes.find((b) => b.id === (S.roster.find((r) => r.slot === 0) || {}).clientId);
                if (h.status === 'closed' || bye) { endRoom((bye || h).name || slotName(0)); return; }
                heard(0, h.ts);
                if (Array.isArray(h.gone) && h.matchId === S.matchId) for (const s of h.gone) if (s !== S.mySlot) friendLeft(s);
                // Host triggered Rematch!
                if (h.status === 'playing' && h.matchId && h.matchId !== S.matchId) {
                    beginJoinedMatch('guest', h.roster || S.roster, h.matchId);
                    if (h.gameState && S.mode === 'online2p' && adapter && typeof adapter.applyHostState === 'function') {
                        adapter.applyHostState(h.gameState, S.mySlot);
                    }
                    return;
                }
                if (S.mode === 'score') {
                    if (typeof h.hostScore === 'number') S.liveScores[0] = { score: h.hostScore, ts: h.ts || Date.now() };
                    for (let s = 1; s < S.roster.length; s++) {
                        if (s === S.mySlot) continue;
                        const peer = room[TEAM_META[s].field];
                        if (peer && typeof peer.score === 'number') S.liveScores[s] = { score: peer.score, ts: peer.ts || Date.now() };
                    }
                    renderLiveBar();
                } else if (S.mode === 'online2p' && h.gameState && adapter && typeof adapter.applyHostState === 'function') {
                    adapter.applyHostState(h.gameState, S.mySlot);
                }
            }
        }
    }

    // A game can say how many milliseconds between two messages are enough at this moment: sendEvery(role, players), askEvery(role, players).
    // So a big room, or a player who only stands and waits, does not use up the free data of the day
    function due(what) {
        const a = online2PAdapters[S.gameId], f = S.mode === 'online2p' && a && a[what], now = Date.now(); let ms = 0; if (typeof f === 'function') { try { ms = Number(f(S.role, S.roster.length)) || 0; } catch (_) {} }
        if (ms > 0 && now - (S.lastDue[what] || 0) < ms - 20 && now >= (S.lastDue[what] || 0)) return false; S.lastDue[what] = now; return true;
    }

    async function pollRoomTick() {
        if (!S.roomCode || !S.gameId || S.pollBusy || (S.uiView === 'playing' && !due('askEvery'))) return;
        S.pollBusy = true;
        try {
            const gid = S.gameId, code = S.roomCode, room = await readRoom(gid, code);
            if (S.gameId === gid && S.roomCode === code) applyIncomingRoom(room); // you may have quit while the answer was on its way
        } finally {
            S.pollBusy = false;
        }
    }

    if (bc) {
        bc.onmessage = (ev) => {
            const msg = ev && ev.data;
            if (!msg || msg.type !== 'cj_field' || msg.from === myClientId) return;
            if (!S.roomCode || msg.gameId !== S.gameId || msg.code !== S.roomCode) return;
            const local = readLocalRoom(S.gameId, S.roomCode) || {};
            local[msg.fieldName] = msg.objVal;
            try { localStorage.setItem(LOCAL_PREFIX + roomKey(S.gameId, S.roomCode), JSON.stringify(local)); } catch (_) {}
            applyIncomingRoom(local);
        };
    }

    // -------------------------------------------------------------------------
    // Public CubeJoin API (100% matching BattleActions flow!)
    // -------------------------------------------------------------------------
    const CubeJoin = {
        registerOnline2P(gameId, adapter) {
            if (!gameId || !adapter) return;
            online2PAdapters[gameId] = Object.assign({
                title: '',
                desc: 'Online 2-Player Match! Set a code, watch Player 2 join, and auto-start at 2/2!',
                allowSolo: true,
                allowLocal2P: true,
                allowMultiCount: false
            }, adapter);
            const panel = getPanelForGame(gameId);
            if (panel && panel.id && typeof panel.querySelector === 'function') { ensureStyles(); CubeJoin.mountGameButton(panel); }
            syncBezelButtonBadges();
        },

        isOnlineActive(gameId) {
            return Boolean(S.uiView === 'playing' && S.roomCode && S.gameId === gameId && S.mode === 'online2p');
        },

        getRole(gameId) {
            return CubeJoin.isOnlineActive(gameId) ? S.role : 'none';
        },

        getSlot(gameId) {
            return CubeJoin.isOnlineActive(gameId) ? S.mySlot : 0;
        },

        getSession(gameId) {
            if (gameId && S.gameId !== gameId) return null;
            if (S.uiView !== 'playing' || !S.roomCode) return null;
            return {
                gameId: S.gameId,
                role: S.role,
                mySlot: S.mySlot,
                code: S.roomCode,
                matchId: S.matchId,
                myName: S.myName,
                roster: S.roster.slice(),
                mode: S.mode
            };
        },

        pushNow(gameId) {
            if (!S.roomCode || S.uiView !== 'playing' || (gameId && S.gameId !== gameId)) return;
            if (S.role === 'host') {
                writeCloudField(S.gameId, S.roomCode, 'hostJson', packHostPlayingState(), { liveSlotDoc: true });
            } else if (S.role === 'guest') {
                const field = TEAM_META[S.mySlot] ? TEAM_META[S.mySlot].field : 'p2Json';
                writeCloudField(S.gameId, S.roomCode, field, packGuestPlayingState(), { liveSlotDoc: true });
            }
        },

        openLobby(rawGameId, atOnce) {
            if (rawGameId === 'battle' && global.BattleActions && typeof global.BattleActions.openHome === 'function') {
                global.BattleActions.openHome();
                return;
            }
            if (rawGameId === 'redlight' && global.RedlightMulti && typeof global.RedlightMulti.openHome === 'function') {
                global.RedlightMulti.openHome();
                return;
            }
            const gameId = resolveEffectiveGameId(rawGameId);
            if (!gameId) return;
            if (!isMultiplayerGoodGame(gameId)) {
                showNotice('🎮 This game is solo-only — multiplayer is only for true 2-Player games!', '🚫');
                return;
            }

            // If switching to a different game while in a room, leave old room cleanly
            if (S.roomCode && S.gameId && S.gameId !== gameId) {
                CubeJoin.leaveRoom(false);
            }
            // While a match runs this button is the QUIT button. (A "Lobby" button on an end picture goes to the lobby at once)
            if (S.roomCode && S.gameId === gameId && S.uiView === 'playing') {
                if (atOnce) CubeJoin.leaveRoom(true, { why: 'lobby' }); else CubeJoin.quitTap(gameId);
                return;
            }

            safeAudio();
            const adapter = online2PAdapters[gameId] || null;
            S.gameId = gameId;
            S.mode = adapter ? 'online2p' : 'score';
            S.allowMultiCount = adapter ? Boolean(adapter.allowMultiCount) : true;
            S.maxPlayers = Math.max(2, Math.min(TEAM_META.length, (adapter && adapter.maxPlayers) || 4));
            S.gameTitle = getGameTitleFromPanel(gameId);
            S.gameDesc = adapter
                ? adapter.desc
                : `2P–4P Room Battle! Set a code, watch friends join the list, and auto-start ${S.gameTitle} together with a live scoreboard!`;
            S.selectedPlayerCount = sanitizePlayerCount(S.selectedPlayerCount, S.allowMultiCount);
            S.targetPlayers = S.selectedPlayerCount;
            S.lastError = '';
            S.open = true;
            if (S.role === 'none') S.uiView = 'home';

            ensureOverlayDOM();
            syncNameInputsFromAccount(false);
            syncLobbyUI();
        },

        closeOverlayOnly() {
            S.open = false;
            syncLobbyUI();
        },

        openHomeView() {
            if (S.roomCode) {
                CubeJoin.leaveRoom(true);
                return;
            }
            S.role = 'none';
            S.lastError = '';
            S.uiView = 'home';
            syncLobbyUI();
        },

        selectPlayerCount(n) {
            S.selectedPlayerCount = sanitizePlayerCount(n, S.allowMultiCount);
            S.targetPlayers = S.selectedPlayerCount;
            safeSfx('tick');
            syncLobbyUI();
        },

        openHostSetup() {
            safeAudio();
            syncNameInputsFromAccount(false);
            const nameInp = document.getElementById('cj-name-input');
            const hostNameInp = document.getElementById('cj-host-name-input');
            const resolved = resolvePlayerName(hostNameInp || nameInp, '');
            if (hostNameInp) hostNameInp.value = resolved;
            S.myName = resolved || 'Host';
            if (!isGenericPlayerName(S.myName)) saveCustomNameIfGuest(S.myName);
            S.role = 'host';
            S.mySlot = 0;
            S.lastError = '';
            S.roster = [];
            S.kickedIds = [];
            S.targetPlayers = sanitizePlayerCount(S.selectedPlayerCount, S.allowMultiCount);
            S.uiView = 'host_setup';
            syncLobbyUI();
            const codeInp = document.getElementById('cj-host-code-input');
            if (!resolved && hostNameInp) hostNameInp.focus();
            else if (codeInp) codeInp.focus();
        },

        randomHostCode() {
            const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
            let c = '';
            for (let i = 0; i < 5; i++) c += chars[Math.floor(Math.random() * chars.length)];
            const codeInp = document.getElementById('cj-host-code-input');
            if (codeInp) codeInp.value = c;
            safeSfx('tick');
        },

        async setHostCode(explicitCode, explicitName) {
            safeAudio();
            const hostNameInp = document.getElementById('cj-host-name-input');
            const nameInp = document.getElementById('cj-name-input');
            const resolvedName = explicitName !== undefined
                ? cleanPlayerName(explicitName)
                : resolvePlayerName(hostNameInp || nameInp, 'Host');
            S.myName = resolvedName || 'Host';
            if (!isGenericPlayerName(S.myName)) {
                syncBothNameInputs(S.myName, null);
                saveCustomNameIfGuest(S.myName);
            }
            const codeInp = document.getElementById('cj-host-code-input');
            const clean = sanitizeCode(explicitCode !== undefined ? explicitCode : (codeInp ? codeInp.value : ''));
            if (clean.length < 2) {
                S.lastError = '⚠️ Please type a code with at least 2 letters or numbers!';
                syncLobbyUI();
                return false;
            }
            if (codeInp) codeInp.value = clean;
            S.roomCode = clean;
            S.roomSessionId = 's_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
            S.role = 'host';
            S.mySlot = 0;
            S.targetPlayers = sanitizePlayerCount(S.selectedPlayerCount, S.allowMultiCount);
            S.lastError = '';
            S.kickedIds = [];
            S.roster = [{ slot: 0, clientId: myClientId, name: S.myName, avatar: getMyAvatarEmoji() }];

            try { localStorage.removeItem(LOCAL_PREFIX + roomKey(S.gameId, S.roomCode)); } catch (_) {}
            // Save hostJson FIRST and prove it landed in the cloud before the
            // Host is ever shown as LIVE. Previously the guest fields were
            // cleared first and hostJson last with every failure swallowed, so
            // a 429/network blip left a phantom "live" room on the Host screen
            // that every other device correctly reported as not found.
            S.lastError = '☁️ Saving room to the cloud…';
            syncLobbyUI();
            const hostSaved = await writeCloudField(S.gameId, S.roomCode, 'hostJson', packHostWaitingState());
            const confirmed = hostSaved ? await confirmHostRoomInCloud(S.roomCode, S.roomSessionId) : false;
            if (!confirmed) {
                S.uiView = 'host_setup';
                S.lastError = '⚠️ Could not save this room to the cloud — check your internet (Firestore may be busy or out of quota, wait a few seconds), then press "Set Code" again. Do NOT share the code yet: players can only find a room that is really saved!';
                safeSfx('bonk');
                syncLobbyUI();
                return false;
            }
            for (const fn of GUEST_FIELDS.slice(0, Math.max(3, S.targetPlayers - 1))) {
                await writeCloudField(S.gameId, S.roomCode, fn, { clientId: '', sessionId: S.roomSessionId, ts: Date.now() });
            }
            S.uiView = 'host_waiting';
            S.lastError = '';
            safeSfx('score');
            syncLobbyUI();
            stopTimers();
            S.pollTimer = setInterval(pollRoomTick, 300);
            return true;
        },

        async kickSlot(slotIdx) {
            if (S.role !== 'host' || S.uiView !== 'host_waiting' || slotIdx <= 0) return;
            const target = S.roster.find(r => r.slot === slotIdx);
            if (!target) return;
            S.kickedIds.push(target.clientId);
            S.roster = S.roster.filter(r => r.slot !== slotIdx);
            await writeCloudField(S.gameId, S.roomCode, TEAM_META[slotIdx].field, { clientId: '', ts: Date.now() });
            await writeCloudField(S.gameId, S.roomCode, 'hostJson', packHostWaitingState());
            safeSfx('bonk');
            syncLobbyUI();
        },

        async forceStartNow() {
            if (S.role !== 'host' || S.uiView !== 'host_waiting' || S.roster.length < 2) return;
            S.targetPlayers = S.roster.length;
            beginJoinedMatch('host', S.roster, '');
        },

        openJoinSetup() {
            safeAudio();
            syncNameInputsFromAccount(false);
            const homeNameInp = document.getElementById('cj-name-input');
            const joinNameInp = document.getElementById('cj-join-name-input');
            const resolved = resolvePlayerName(homeNameInp, '');
            if (joinNameInp) joinNameInp.value = resolved;
            S.myName = resolved || 'Player 2';
            if (S.roomCode && S.role === 'guest') {
                const field = TEAM_META[S.mySlot] ? TEAM_META[S.mySlot].field : 'p2Json';
                writeCloudField(S.gameId, S.roomCode, field, { left: true, clientId: myClientId, ts: Date.now() });
                S.roomCode = '';
                stopTimers();
            }
            S.role = 'guest';
            S.lastError = '';
            S.roster = [];
            S.uiView = 'join_setup';
            syncLobbyUI();
            const codeInp = document.getElementById('cj-join-code-input');
            if (!resolved && joinNameInp) joinNameInp.focus();
            else if (codeInp) codeInp.focus();
        },

        async sendJoinRequest(explicitCode, explicitName) {
            safeAudio();
            const joinNameInp = document.getElementById('cj-join-name-input');
            const resolvedName = explicitName !== undefined
                ? cleanPlayerName(explicitName)
                : resolvePlayerName(joinNameInp, '');
            if (!resolvedName) {
                S.lastError = '⚠️ Please type your player name first!';
                syncLobbyUI();
                if (joinNameInp) joinNameInp.focus();
                return false;
            }
            S.myName = resolvedName;
            syncBothNameInputs(S.myName, null);
            saveCustomNameIfGuest(S.myName);

            const codeInp = document.getElementById('cj-join-code-input');
            const clean = sanitizeCode(explicitCode !== undefined ? explicitCode : (codeInp ? codeInp.value : ''));
            if (clean.length < 2) {
                S.lastError = '⚠️ Please type the Host\'s room code first!';
                syncLobbyUI();
                if (codeInp) codeInp.focus();
                return false;
            }
            if (codeInp) codeInp.value = clean;
            S.roomCode = clean;
            S.role = 'guest';
            S.lastError = '';

            // Look the room up patiently: the Host may still be saving it
            // right now, and a 429/network blip must not be misreported as
            // "no such code" when the Host did everything right.
            let existing = null;
            let cloudStatus = 'offline';
            const joinRetryDelays = [0, 700, 1400, 2400];
            for (let attempt = 0; attempt < joinRetryDelays.length; attempt++) {
                if (attempt > 0) {
                    if (S.roomCode !== clean || S.role !== 'guest') return false;
                    S.lastError = `🔎 Looking for room "${clean}"… make sure the Host pressed "Set Code" in this exact same game!`;
                    syncLobbyUI();
                    await new Promise(r => setTimeout(r, joinRetryDelays[attempt]));
                    if (S.roomCode !== clean || S.role !== 'guest') return false;
                }
                const res = await readRoomWithStatus(S.gameId, clean);
                existing = res.room;
                cloudStatus = res.cloudStatus;
                if (existing && existing.hostJson && existing.hostJson.code === clean) break;
            }
            if (!existing || !existing.hostJson || existing.hostJson.code !== clean) {
                S.lastError = cloudStatus === 'transient'
                    ? '❌ Could not reach the room server — Firestore may be busy right now. Check your internet, keep the Host\'s room open, wait a few seconds, then tap Join again!'
                    : `❌ Room "${clean}" not found! Ask the Host to press "Set Code" first — in this exact same game.`;
                S.roomCode = '';
                safeSfx('bonk');
                syncLobbyUI();
                return false;
            }
            const h = existing.hostJson;
            if (h.status === 'closed') {
                S.lastError = `❌ Room "${S.roomCode}" was closed by the Host!`;
                S.roomCode = '';
                safeSfx('bonk');
                syncLobbyUI();
                return false;
            }
            if (h.status === 'playing' || h.status === 'finished') {
                S.lastError = `❌ Room "${S.roomCode}" already started! Ask Host for a new room.`;
                S.roomCode = '';
                safeSfx('bonk');
                syncLobbyUI();
                return false;
            }

            S.targetPlayers = sanitizePlayerCount(h.targetPlayers || 2, S.allowMultiCount);
            S.roomSessionId = h.sessionId || '';
            const now = Date.now();
            const existingRoster = Array.isArray(h.roster) ? h.roster : [{ slot: 0, clientId: h.hostId, name: h.hostName || 'Host' }];

            let chosenSlot = -1; const freeSlots = [];
            for (let s = 1; s < S.targetPlayers; s++) {
                const slotObj = existing[TEAM_META[s].field];
                const inHostRoster = existingRoster.find(r => r.slot === s);
                if (inHostRoster && inHostRoster.clientId === myClientId) { chosenSlot = s; break; }
                if (slotObj && slotObj.clientId === myClientId && !slotObj.left && (!S.roomSessionId || !slotObj.sessionId || slotObj.sessionId === S.roomSessionId)) { chosenSlot = s; break; }
                const slotSameSession = !S.roomSessionId || !slotObj || !slotObj.sessionId || slotObj.sessionId === S.roomSessionId;
                const occupiedByOther = (inHostRoster && inHostRoster.clientId !== myClientId) ||
                    (slotSameSession && slotObj && slotObj.clientId && !slotObj.left && Math.abs(now - (slotObj.ts || 0)) < 60000);
                if (!occupiedByOther) { if (S.targetPlayers < 5) { chosenSlot = s; break; } freeSlots.push(s); }
            }
            if (chosenSlot < 0 && freeSlots.length) chosenSlot = freeSlots[Math.floor(Math.random() * freeSlots.length)];
            if (chosenSlot < 0) {
                S.lastError = `❌ Room "${S.roomCode}" is already full (${S.targetPlayers}/${S.targetPlayers} players)!`;
                S.roomCode = '';
                S.roomSessionId = '';
                safeSfx('bonk');
                syncLobbyUI();
                return false;
            }

            S.mySlot = chosenSlot;
            S.myAvatar = getMyAvatarEmoji();
            S.roster = existingRoster.filter(r => r.slot !== chosenSlot)
                .concat([{ slot: chosenSlot, clientId: myClientId, name: S.myName, avatar: S.myAvatar }])
                .sort((a, b) => a.slot - b.slot);
            S.uiView = 'join_waiting';
            syncLobbyUI();

            const slotSaved = await writeCloudField(S.gameId, S.roomCode, TEAM_META[chosenSlot].field, {
                ts: Date.now(),
                sessionId: S.roomSessionId,
                clientId: myClientId,
                slot: chosenSlot,
                name: S.myName,
                avatar: S.myAvatar,
                matchId: ''
            });
            if (slotSaved === false && typeof fetch === 'function') {
                S.lastError = '❌ Could not reach the room server — your join was not saved. Wait a few seconds and tap Join again!';
                S.uiView = 'join_setup';
                S.roomCode = '';
                safeSfx('bonk');
                syncLobbyUI();
                return false;
            }
            S.lastJoinHeartbeatTs = Date.now();
            safeSfx('score');
            stopTimers();
            S.pollTimer = setInterval(pollRoomTick, 260);
            return true;
        },

        startBotMode(diff) {
            const gid = S.gameId;
            CubeJoin.leaveRoom(false);
            const adapter = online2PAdapters[gid];
            if (adapter && typeof adapter.onBotMode === 'function') {
                adapter.onBotMode(diff || 'easy');
            }
            syncBezelButtonBadges();
        },

        startLocal2P() {
            const gid = S.gameId;
            CubeJoin.leaveRoom(false);
            const adapter = online2PAdapters[gid];
            if (global.Cube2P && typeof global.Cube2P.setEnabled === 'function' && gid !== 'logbalance') {
                global.Cube2P.setEnabled(gid, true);
            }
            if (adapter && typeof adapter.onLocal2P === 'function') {
                adapter.onLocal2P();
            }
            syncBezelButtonBadges();
        },

        closeAndSolo() {
            const gid = S.gameId;
            CubeJoin.leaveRoom(false);
            const adapter = online2PAdapters[gid];
            if (adapter) {
                if (global.Cube2P && typeof global.Cube2P.setEnabled === 'function') {
                    global.Cube2P.setEnabled(gid, false);
                }
                if (typeof adapter.onSolo === 'function') adapter.onSolo();
            }
            syncBezelButtonBadges();
        },

        // The game is over: every game asks here for the words under "YOU WON". So the room knows it, and a tap that still belongs to the old round does not start the next one
        over(id) {
            if (S.uiView === 'playing' && S.gameId === id && S.endedId !== S.matchId) { S.endedId = S.matchId; S.endedAt = Date.now(); }
            return 'Tap or press START to play again!';
        },
        // START or a tap after the end, asked by the game before it starts: true = friends are here, the room does it (the host starts for all, a friend asks the host)
        again(id) {
            if (S.starting || S.uiView !== 'playing' || S.gameId !== id || S.role === 'none') return false;
            if (global.event && global.event.repeat) return true; // a key that is still held down
            CubeJoin.rematch(); return S.uiView === 'playing'; // nobody is here any more: the player starts alone
        },

        rematch() {
            if (S.uiView !== 'playing' || !S.roomCode || (S.endedId === S.matchId && Date.now() - S.endedAt < 1200)) return;
            if (S.ending === S.matchId) { endRoom(S.role === 'host' ? slotName(S.gone[S.gone.length - 1]) : slotName(0), true); return; } // nobody is here any more
            if (S.role === 'host') {
                beginJoinedMatch('host', S.roster.filter((r) => !S.gone.includes(r.slot)), '');
            } else if (S.role === 'guest') {
                if (Date.now() - (S.askedAt || 0) < 4000) return;
                S.myWantRematchId = S.matchId; S.asks++; S.askedAt = Date.now();
                const field = TEAM_META[S.mySlot] ? TEAM_META[S.mySlot].field : 'p2Json';
                writeCloudField(S.gameId, S.roomCode, field, packGuestPlayingState());
                showNotice(`${slotName(0)} hears that you want to play again. Please wait!`, '🔔');
                renderLiveBar();
            }
        },

        // 🚪 The QUIT button of a running match: the first tap asks, the second tap quits. false = no match runs there
        quitTap(id) {
            if (!roomLive(id)) return false;
            if (!asking(id)) {
                forgetAsk(); ask.id = id; ask.at = Date.now();
                if (typeof setTimeout === 'function') ask.timer = setTimeout(() => { forgetAsk(); syncBezelButtonBadges(); }, QUIT_MS + 30);
                safeSfx('tick'); showNotice('Do you want to quit? Then tap SURE?', '🚪'); syncBezelButtonBadges(); return true;
            }
            if (Date.now() - ask.at < 350) return true; // a double tap by accident does not quit
            forgetAsk(); const own = ownRooms[id], adapter = online2PAdapters[id];
            if (own) own.quit(); else CubeJoin.leaveRoom(false, { why: 'quit' });
            if (!own && adapter && typeof adapter.onQuit === 'function') { try { adapter.onQuit(); } catch (_) {} }
            safeSfx('pause'); showNotice('You quit the game.', '🚪'); syncBezelButtonBadges(); return true;
        },
        quitHere() { const id = liveId(); return id ? CubeJoin.quitTap(id) : false; },
        // A game with its own rooms: { button: id of its lobby button, words: its text, live(): do I play with friends?, quit() }
        ownRoom(id, o) { ownRooms[id] = o; ensureStyles(); syncBezelButtonBadges(); },
        syncButtons: () => syncBezelButtonBadges(),

        leaveRoom(reopenHome, info) {
            if (S.uiView === 'playing' && S.roomCode && S.role !== 'none') sayBye(S.gameId, S.roomCode, S.mySlot);
            const prevGame = S.gameId;
            const prevRole = S.role;
            const prevCode = S.roomCode;
            const prevSlot = S.mySlot;
            const wasPlaying = S.uiView === 'playing';
            stopTimers();

            if (prevCode && prevGame) {
                if (prevRole === 'host') {
                    writeLastWord(prevGame, prevCode, 'hostJson', { status: 'closed', code: prevCode, name: S.myName, ts: Date.now() });
                } else if (prevRole === 'guest' && prevSlot > 0 && TEAM_META[prevSlot]) {
                    writeLastWord(prevGame, prevCode, TEAM_META[prevSlot].field, { left: true, clientId: myClientId, name: S.myName, ts: Date.now() + 1 });
                }
            }

            S.role = 'none';
            S.mySlot = 0;
            S.roomCode = '';
            S.roster = [];
            S.kickedIds = [];
            S.gone = []; S.news = {}; S.ending = ''; forgetAsk();
            S.lastError = '';
            S.matchId = '';
            S.rematchVotes = 0;
            S.myWantRematchId = '';
            S.liveScores = {};
            S.uiView = 'home';
            S.open = Boolean(reopenHome);

            if (wasPlaying && prevGame && online2PAdapters[prevGame] && typeof online2PAdapters[prevGame].onStopMatch === 'function') {
                try { online2PAdapters[prevGame].onStopMatch(info || {}); } catch (_) {}
            }
            syncLobbyUI();
        },

        mountAllGameButtons() {
            if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return;
            ensureStyles();
            const panels = document.querySelectorAll('.game-panel[id^="panel-"]');
            panels.forEach((panel) => CubeJoin.mountGameButton(panel));
            syncBezelButtonBadges();
        },

        // The code of the games comes in packs, some time after the page. A game that brings its online part later gets its button at that moment
        mountGameButton(panel) {
            const gid = panel.id.replace(/^panel-/, ''), packs = global.GamePacks;
            // Skip non-game video panel & games with their own dedicated bezel button (battle, redlight)
            if (!gid || gid === 'cinema' || gid === 'battle' || gid === 'redlight') return;
            // Multiplayer only where it fits: remove/hide the button on
            // solo-only games (no native 2P adapter).
            const existingJoinBtn = panel.querySelector('.cube-join-bezel-btn');
            if (!isMultiplayerGoodGame(gid)) {
                if (existingJoinBtn && !(packs && packs.packOf && packs.packOf[gid] && !packs.ready(gid))) existingJoinBtn.remove(); // (its code is not here yet: wait)
                return;
            }
            if (existingJoinBtn) return;

            const host = panel.querySelector('.switch-bezel-center')
                || panel.querySelector('.hopper-direct-toolbar-group')
                || panel.querySelector('.switch-bezel-right')
                || panel.querySelector('.switch-bezel-bar');
            if (!host) return;

            // Remove legacy Cube2P toggle button if present (replaced by unified Host / Join button!)
            const old2P = panel.querySelector('#btn-2p-' + gid);
            if (old2P) old2P.remove();

            const btn = document.createElement('button');
            btn.id = 'btn-cj-' + gid;
            btn.type = 'button';
            btn.className = 'cube-join-bezel-btn';
            btn.setAttribute('data-cj-game', gid);
            btn.title = 'Host or Join with a Room Code (same as Battle...!)';
            btn.textContent = '🏠 Host / Join';
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                CubeJoin.openLobby(gid);
            });

            const firstBtn = host.querySelector('button');
            if (firstBtn) host.insertBefore(btn, firstBtn);
            else host.appendChild(btn);
        },

        getState() {
            return {
                open: S.open,
                gameId: S.gameId,
                mode: S.mode,
                uiView: S.uiView,
                role: S.role,
                mySlot: S.mySlot,
                targetPlayers: S.targetPlayers,
                roomCode: S.roomCode,
                myName: S.myName,
                roster: S.roster.slice(),
                matchId: S.matchId,
                lastError: S.lastError,
                clientId: myClientId,
                registeredOnline2P: Object.keys(online2PAdapters)
            };
        },

        _pollNow: pollRoomTick,
        _applyRoom: applyIncomingRoom
    };

    if (global.CubeAccounts && typeof global.CubeAccounts.onChange === 'function') {
        global.CubeAccounts.onChange(() => syncNameInputsFromAccount(false));
    }

    // Auto-leave cleanly if user switches to a different game tab
    if (typeof document !== 'undefined') {
        const initMount = () => {
            CubeJoin.mountAllGameButtons();
            // Wrap switchGame so switching away leaves any active room cleanly
            if (typeof global.switchGame === 'function' && !global.switchGame._cjWrapped) {
                const origSwitch = global.switchGame;
                const wrapped = function (gameId) {
                    const effNext = resolveEffectiveGameId(gameId);
                    if (S.roomCode && S.gameId && S.gameId !== effNext) {
                        CubeJoin.leaveRoom(false);
                    } else if (S.open && S.gameId && S.gameId !== effNext) {
                        CubeJoin.closeOverlayOnly();
                    }
                    const res = origSwitch.apply(this, arguments);
                    syncBezelButtonBadges();
                    return res;
                };
                wrapped._cjWrapped = true;
                global.switchGame = wrapped;
            }
        };
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initMount);
        else setTimeout(initMount, 0);
        // Re-run once window loads so late-registered game packs are synced
        if (typeof global.addEventListener === 'function') {
            global.addEventListener('load', () => { CubeJoin.mountAllGameButtons(); syncBezelButtonBadges(); });
            // Who closes the page has quit, too: the friends hear it at once
            global.addEventListener('pagehide', () => { if (S.roomCode) CubeJoin.leaveRoom(false, { why: 'closed' }); for (const id of Object.keys(ownRooms)) if (roomLive(id)) ownRooms[id].quit(); });
        }
    }

    global.CubeJoin = CubeJoin;
})(typeof window !== 'undefined' ? window : globalThis);
