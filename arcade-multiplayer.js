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
        { slot: 3, field: 'p4Json',   label: 'PURPLE', emoji: '🟣', color: '#c084fc' }
    ];
    const GUEST_FIELDS = ['p2Json', 'p3Json', 'p4Json'];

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
        uiView: 'home',      // home | host_setup | host_waiting | join_setup | join_waiting | playing
        role: 'none',        // none | host | guest
        mySlot: 0,
        selectedPlayerCount: 2,
        targetPlayers: 2,
        roomCode: '',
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
        liveScores: {},      // slot -> { score, alive, ts }
        pollTimer: null,
        syncTimer: null,
        scoreTimer: null,
        pollBusy: false,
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
        const v = Math.floor(Number(n) || 2);
        return v === 4 ? 4 : (v === 3 ? 3 : 2);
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

    function roomDocUrl(gameId, code, maskFields) {
        const docId = 'room_' + roomKey(gameId, code);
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

    async function flushCloudFieldQueue(qKey) {
        const q = cloudWriteQueue[qKey];
        if (!q || q.busy) return;
        q.busy = true;
        try {
            while (q.pending) {
                const next = q.pending;
                q.pending = null;
                if (typeof fetch !== 'function') continue;
                try {
                    const payload = {
                        fields: {
                            [next.fieldName]: { stringValue: JSON.stringify(next.objVal) },
                            updatedAt: { integerValue: String(Date.now()) }
                        }
                    };
                    await fetch(roomDocUrl(next.gameId, next.code, [next.fieldName, 'updatedAt']), {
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

    function writeCloudField(gameId, code, fieldName, objVal) {
        if (!gameId || !code) return Promise.resolve();
        writeLocalRoomField(gameId, code, fieldName, objVal);
        const qKey = gameId + '|' + code + '|' + fieldName;
        if (!cloudWriteQueue[qKey]) cloudWriteQueue[qKey] = { busy: false, pending: null };
        cloudWriteQueue[qKey].pending = { gameId, code, fieldName, objVal };
        return flushCloudFieldQueue(qKey);
    }

    async function readRoom(gameId, code) {
        const local = readLocalRoom(gameId, code);
        const allFields = ['hostJson', 'p2Json', 'p3Json', 'p4Json'];
        if (typeof fetch === 'function') {
            try {
                const res = await fetch(roomDocUrl(gameId, code), { method: 'GET', cache: 'no-store' });
                if (res.ok) {
                    const doc = await res.json();
                    const f = (doc && doc.fields) || {};
                    const parsed = { updatedAt: Number((f.updatedAt && f.updatedAt.integerValue) || 0) };
                    for (const fn of allFields) {
                        let cloudVal = null;
                        if (f[fn] && f[fn].stringValue) {
                            try { cloudVal = JSON.parse(f[fn].stringValue); } catch (_) {}
                        }
                        const locVal = (local && local[fn]) || null;
                        // Cross-device clock skew must not let this device's
                        // empty slot-clear hide a guest's cloud join.
                        const locIsEmptyClear = !!(locVal && !locVal.clientId && !locVal.left);
                        if (locVal && !locIsEmptyClear && (!cloudVal || (locVal.ts || 0) > (cloudVal.ts || 0))) {
                            parsed[fn] = locVal;
                        } else {
                            parsed[fn] = cloudVal || locVal;
                        }
                    }
                    return parsed;
                }
            } catch (_) {}
        }
        return local;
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
            .cube-join-modal[hidden],
            .cube-join-livebar[hidden] {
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
            .cube-join-livebar {
                position: fixed;
                top: max(10px, env(safe-area-inset-top));
                left: 50%;
                transform: translateX(-50%);
                z-index: 9700;
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: center;
                gap: 8px;
                max-width: min(94vw, 760px);
                padding: 7px 12px;
                border-radius: 14px;
                background: rgba(15, 23, 42, 0.94);
                border: 2px solid rgba(56, 189, 248, 0.75);
                box-shadow: 0 8px 28px rgba(0, 0, 0, 0.55);
                color: #f8fafc;
                font-family: 'Outfit', sans-serif;
                font-size: 0.82rem;
                font-weight: 800;
            }
            .cube-join-livebar-code {
                padding: 2px 8px;
                border-radius: 8px;
                background: rgba(56, 189, 248, 0.18);
                border: 1px dashed #38bdf8;
                color: #fde047;
                font-family: 'Outfit', monospace;
                letter-spacing: 0.08em;
            }
            .cube-join-livebar-players {
                display: inline-flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 6px;
            }
            .cube-join-livebar-chip {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                padding: 3px 8px;
                border-radius: 999px;
                background: rgba(30, 41, 59, 0.9);
                border: 1px solid rgba(148, 163, 184, 0.45);
                font-size: 0.78rem;
            }
            .cube-join-livebar-chip.is-me {
                border-color: #fde047;
                color: #fef08a;
            }
            .cube-join-livebar-btn {
                border: 1.5px solid rgba(148, 163, 184, 0.55);
                background: rgba(30, 41, 59, 0.95);
                color: #ffffff;
                border-radius: 9px;
                padding: 4px 10px;
                font-family: 'DynaPuff', 'Outfit', sans-serif;
                font-size: 0.76rem;
                font-weight: 800;
                cursor: pointer;
            }
            .cube-join-livebar-btn.rematch {
                background: linear-gradient(135deg, #16a34a, #22c55e);
                border-color: #bbf7d0;
            }
            .cube-join-livebar-btn.leave {
                background: rgba(220, 38, 38, 0.35);
                border-color: #f87171;
                color: #fecaca;
            }
            .cube-join-code-copy {
                cursor: pointer;
            }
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
                    </div>
                    <p id="cj-host-count-note" class="battle-mode-desc">2 Players • Auto-starts as soon as all players join!</p>
                    <label for="cj-host-code-input" class="cc-sr-only">Set room code</label>
                    <input id="cj-host-code-input" type="text" class="battle-input" placeholder="e.g. CUBE99" maxlength="12" autocomplete="off" style="margin-top: 6px;">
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
        on('cj-join-name-input', 'input', onNameEdit);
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
        on('btn-cj-players-4', 'click', () => CubeJoin.selectPlayerCount(4));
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

    function ensureLiveBarDOM() {
        if (typeof document === 'undefined') return null;
        ensureStyles();
        let bar = document.getElementById('cube-join-livebar');
        if (bar) return bar;
        bar = document.createElement('div');
        bar.id = 'cube-join-livebar';
        bar.className = 'cube-join-livebar';
        bar.hidden = true;
        bar.innerHTML = `
            <span class="cj-live-dot" aria-hidden="true" title="Live sync active"></span>
            <span id="cj-livebar-game">🌐 ROOM</span>
            <span id="cj-livebar-code" class="cube-join-livebar-code" title="Click to copy code" style="cursor:pointer;">----</span>
            <span id="cj-livebar-players" class="cube-join-livebar-players"></span>
            <button id="btn-cj-live-rematch" type="button" class="cube-join-livebar-btn rematch">🔄 Rematch</button>
            <button id="btn-cj-live-leave" type="button" class="cube-join-livebar-btn leave">🚪 Leave</button>
        `;
        document.body.appendChild(bar);
        const liveCodeEl = document.getElementById('cj-livebar-code');
        if (liveCodeEl) {
            liveCodeEl.addEventListener('click', () => {
                if (!S.roomCode) return;
                try {
                    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(S.roomCode).catch(() => {});
                    }
                } catch (_) {}
                showNotice(`Copied room code "${S.roomCode}"!`, '📋');
            });
        }
        const rmBtn = document.getElementById('btn-cj-live-rematch');
        if (rmBtn) rmBtn.addEventListener('click', () => CubeJoin.rematch());
        const lvBtn = document.getElementById('btn-cj-live-leave');
        if (lvBtn) lvBtn.addEventListener('click', () => CubeJoin.leaveRoom(false));
        return bar;
    }

    function getNameInputs() {
        if (typeof document === 'undefined') return [];
        return [
            document.getElementById('cj-name-input'),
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
        for (const inp of getNameInputs()) {
            const cur = cleanPlayerName(inp.value);
            const isStaleAuto = !cur || cur === S.lastAutoFilledName || (accName && isGenericPlayerName(cur));
            if (force || !S.userEditedName || isStaleAuto) inp.value = preferred;
        }
        S.lastAutoFilledName = preferred;
        S.myName = preferred || 'Player';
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

    function syncBezelButtonBadges() {
        if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return;
        document.querySelectorAll('.cube-join-bezel-btn').forEach((btn) => {
            const gid = btn.getAttribute('data-cj-game') || '';
            const effId = resolveEffectiveGameId(gid);
            const isLive = S.uiView === 'playing' && S.roomCode && (S.gameId === gid || S.gameId === effId);
            const isLocal2P = Boolean(!isLive && global.Cube2P && global.Cube2P.isEnabled(gid));
            btn.classList.toggle('is-live', isLive);
            btn.classList.toggle('is-local2p', isLocal2P);
            if (isLive) {
                btn.textContent = `🌐 ${S.roomCode} • Host / Join`;
            } else if (isLocal2P) {
                btn.textContent = '🏠 Host / Join (2P)';
            } else {
                btn.textContent = '🏠 Host / Join';
            }
        });
    }

    function renderLiveBar() {
        const bar = ensureLiveBarDOM();
        if (!bar) return;
        const show = S.uiView === 'playing' && Boolean(S.roomCode) && S.role !== 'none';
        bar.hidden = !show;
        if (!show) return;

        const gameEl = document.getElementById('cj-livebar-game');
        const codeEl = document.getElementById('cj-livebar-code');
        const playersEl = document.getElementById('cj-livebar-players');
        const rematchBtn = document.getElementById('btn-cj-live-rematch');

        if (gameEl) gameEl.textContent = `${S.gameTitle}`;
        if (codeEl) codeEl.textContent = S.roomCode;
        if (rematchBtn) {
            if (S.role === 'host') {
                rematchBtn.textContent = S.rematchVotes > 0 ? `🔄 Rematch (${S.rematchVotes}🔔)` : '🔄 Rematch';
                rematchBtn.hidden = false;
            } else {
                rematchBtn.textContent = S.myWantRematchId === S.matchId ? '⏳ Rematch Sent' : '🔄 Rematch';
                rematchBtn.hidden = false;
            }
        }
        if (playersEl) {
            playersEl.replaceChildren();
            const entries = S.roster.map((r) => {
                const scObj = S.liveScores[r.slot];
                return {
                    slot: r.slot,
                    name: r.name,
                    avatar: r.avatar || '',
                    isMe: r.clientId === myClientId,
                    score: scObj && typeof scObj.score === 'number' ? scObj.score : null
                };
            });
            if (S.mode === 'score') {
                entries.sort((a, b) => (b.score || 0) - (a.score || 0));
            }
            const medals = ['🥇', '🥈', '🥉', ''];
            entries.forEach((entry, idx) => {
                const tm = TEAM_META[entry.slot] || TEAM_META[0];
                const chip = document.createElement('span');
                chip.className = 'cube-join-livebar-chip' + (entry.isMe ? ' is-me' : '');
                const scoreTxt = S.mode === 'score' && entry.score !== null ? ` • ${entry.score}` : '';
                const rankTxt = S.mode === 'score' && entries.length >= 2 ? (medals[idx] ? medals[idx] + ' ' : '') : '';
                chip.textContent = `${rankTxt}${entry.avatar || tm.emoji} ${entry.name}${entry.isMe ? ' (YOU)' : ''}${scoreTxt}`;
                playersEl.appendChild(chip);
            });
        }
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

        const tag = S.allowMultiCount ? '2P–4P' : '2P';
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
                ? 'Pick <strong>Players (2P / 3P / 4P)</strong> &amp; code — match starts automatically when full!'
                : 'Pick your room code and press <strong>Set Code</strong> — match auto-starts as soon as Player 2 joins!';
        }

        for (const c of [2, 3, 4]) {
            const btn = byId('btn-cj-players-' + c);
            if (btn) {
                const on = S.selectedPlayerCount === c;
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
        const gameState = (S.mode === 'online2p' && adapter && typeof adapter.packHostState === 'function')
            ? adapter.packHostState()
            : null;
        return {
            ts: Date.now(),
            status: 'playing',
            gameId: S.gameId,
            code: S.roomCode,
            targetPlayers: S.roster.length,
            matchId: S.matchId,
            hostId: myClientId,
            hostName: S.myName,
            roster: S.roster.map(r => ({ slot: r.slot, clientId: r.clientId, name: r.name, avatar: r.avatar || '' })),
            kickedIds: S.kickedIds.slice(-12),
            hostScore: S.mode === 'score' ? readLiveScoreForGame(S.gameId) : 0,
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
            wantRematchId: S.myWantRematchId
        };
    }

    function hostRebuildRosterFromRoom(room) {
        const next = [{ slot: 0, clientId: myClientId, name: S.myName, avatar: S.myAvatar || getMyAvatarEmoji() }];
        const seenIds = new Set([myClientId]);
        const now = Date.now();
        for (let s = 1; s < S.targetPlayers; s++) {
            const g = room[TEAM_META[s].field];
            if (!g || !g.clientId || g.left) continue;
            if (S.kickedIds.includes(g.clientId)) continue;
            if (seenIds.has(g.clientId)) continue;
            // Guests heartbeat their slot while waiting (see join_waiting
            // branch), so 10 minutes of silence means they really left. The
            // old 2-minute expiry made waiting friends silently vanish.
            if (g.ts && (now - g.ts) > 600000) continue;
            seenIds.add(g.clientId);
            next.push({ slot: s, clientId: g.clientId, name: cleanPlayerName(g.name) || `Player ${s + 1}`, avatar: String(g.avatar || '').slice(0, 8) });
        }
        return next;
    }

    function beginJoinedMatch(asRole, activeRoster, matchId) {
        S.role = asRole;
        S.roster = (Array.isArray(activeRoster) && activeRoster.length >= 2)
            ? activeRoster.map(r => Object.assign({}, r))
            : S.roster.slice();
        if (asRole === 'host') {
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
        S.myWantRematchId = '';
        S.liveScores = {};
        for (const r of S.roster) S.liveScores[r.slot] = { score: 0, ts: Date.now() };

        syncLobbyUI();
        safeSfx('fanfare');

        const peer = S.roster.find(r => r.slot !== S.mySlot) || { name: 'Player 2' };
        const matchCtx = {
            gameId: S.gameId,
            role: S.role,
            mySlot: S.mySlot,
            code: S.roomCode,
            matchId: S.matchId,
            myName: S.myName,
            peerName: peer.name,
            roster: S.roster.slice()
        };

        const adapter = online2PAdapters[S.gameId];
        if (S.mode === 'online2p' && adapter && typeof adapter.onStartMatch === 'function') {
            adapter.onStartMatch(matchCtx);
        } else {
            triggerGameStartForScoreRoom(S.gameId);
        }

        // Start fast match polling & state sync!
        stopTimers();
        const pollMs = S.mode === 'online2p' ? 95 : 420;
        const syncMs = S.mode === 'online2p' ? 95 : 450;

        S.pollTimer = setInterval(pollRoomTick, pollMs);
        S.syncTimer = setInterval(() => {
            if (S.uiView !== 'playing' || !S.roomCode) return;
            if (S.role === 'host') {
                if (S.mode === 'score') {
                    S.liveScores[0] = { score: readLiveScoreForGame(S.gameId), ts: Date.now() };
                    renderLiveBar();
                }
                writeCloudField(S.gameId, S.roomCode, 'hostJson', packHostPlayingState());
            } else if (S.role === 'guest') {
                const field = TEAM_META[S.mySlot] ? TEAM_META[S.mySlot].field : 'p2Json';
                if (S.mode === 'score') {
                    S.liveScores[S.mySlot] = { score: readLiveScoreForGame(S.gameId), ts: Date.now() };
                    renderLiveBar();
                }
                writeCloudField(S.gameId, S.roomCode, field, packGuestPlayingState());
            }
        }, syncMs);

        // Push initial state immediately
        if (S.role === 'host') {
            writeCloudField(S.gameId, S.roomCode, 'hostJson', packHostPlayingState());
        } else {
            const field = TEAM_META[S.mySlot] ? TEAM_META[S.mySlot].field : 'p2Json';
            writeCloudField(S.gameId, S.roomCode, field, packGuestPlayingState());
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
                if (S.roster.length >= S.targetPlayers) {
                    beginJoinedMatch('host', S.roster, '');
                    return;
                }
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
            if (h.targetPlayers) S.targetPlayers = sanitizePlayerCount(h.targetPlayers, S.allowMultiCount);
            if (Array.isArray(h.roster)) {
                S.roster = h.roster.slice();
                const myEntry = S.roster.find(r => r.clientId === myClientId);
                if (myEntry) {
                    S.mySlot = myEntry.slot;
                } else if (h.status === 'waiting') {
                    const taken = new Set(S.roster.map(r => r.slot));
                    let freeSlot = -1;
                    for (let s = 1; s < S.targetPlayers; s++) {
                        if (!taken.has(s)) { freeSlot = s; break; }
                    }
                    if (freeSlot > 0 && freeSlot !== S.mySlot) {
                        S.mySlot = freeSlot;
                        writeCloudField(S.gameId, S.roomCode, TEAM_META[S.mySlot].field, {
                            ts: Date.now(), clientId: myClientId, slot: S.mySlot, name: S.myName, avatar: S.myAvatar || getMyAvatarEmoji(), matchId: ''
                        });
                    }
                }
            }
            // Heartbeat: refresh our slot every few seconds while waiting so
            // the Host never expires us as "gone" just because their lobby
            // sat open a while (you stay visible to each other in any game).
            const hbNow = Date.now();
            if (S.mySlot > 0 && (hbNow - (S.lastJoinHeartbeatTs || 0)) >= 4000) {
                S.lastJoinHeartbeatTs = hbNow;
                writeCloudField(S.gameId, S.roomCode, TEAM_META[S.mySlot].field, {
                    ts: hbNow, clientId: myClientId, slot: S.mySlot, name: S.myName, avatar: S.myAvatar || getMyAvatarEmoji(), matchId: ''
                });
            }
            if (h.status === 'playing' && h.matchId) {
                const myEntry = Array.isArray(h.roster) ? h.roster.find(r => r.clientId === myClientId) : null;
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
            const adapter = online2PAdapters[S.gameId];
            if (S.role === 'host') {
                let rematchVotes = 0;
                for (let s = 1; s < S.roster.length; s++) {
                    const g = room[TEAM_META[s].field];
                    if (!g || g.left) continue;
                    if (g.wantRematchId && g.wantRematchId === S.matchId) rematchVotes++;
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
                if (h.status === 'closed') {
                    showNotice('Host left the room.', '🚪');
                    CubeJoin.leaveRoom(false);
                    return;
                }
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

    async function pollRoomTick() {
        if (!S.roomCode || !S.gameId || S.pollBusy) return;
        S.pollBusy = true;
        try {
            const room = await readRoom(S.gameId, S.roomCode);
            applyIncomingRoom(room);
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
                writeCloudField(S.gameId, S.roomCode, 'hostJson', packHostPlayingState());
            } else if (S.role === 'guest') {
                const field = TEAM_META[S.mySlot] ? TEAM_META[S.mySlot].field : 'p2Json';
                writeCloudField(S.gameId, S.roomCode, field, packGuestPlayingState());
            }
        },

        openLobby(rawGameId) {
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
            // If already playing this game in a room, return to Lobby (leave room cleanly)
            if (S.roomCode && S.gameId === gameId && S.uiView === 'playing') {
                CubeJoin.leaveRoom(true);
                return;
            }

            safeAudio();
            const adapter = online2PAdapters[gameId] || null;
            S.gameId = gameId;
            S.mode = adapter ? 'online2p' : 'score';
            S.allowMultiCount = adapter ? Boolean(adapter.allowMultiCount) : true;
            S.gameTitle = getGameTitleFromPanel(gameId);
            S.gameDesc = adapter
                ? adapter.desc
                : `2P–4P Room Battle! Set a code, watch friends join the list, and auto-start ${S.gameTitle} together with a live scoreboard!`;
            S.selectedPlayerCount = S.allowMultiCount ? S.selectedPlayerCount : 2;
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
            S.myName = resolvePlayerName(nameInp, 'Host');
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
            if (codeInp) codeInp.focus();
        },

        randomHostCode() {
            const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
            let c = '';
            for (let i = 0; i < 5; i++) c += chars[Math.floor(Math.random() * chars.length)];
            const codeInp = document.getElementById('cj-host-code-input');
            if (codeInp) codeInp.value = c;
            safeSfx('tick');
        },

        async setHostCode(explicitCode) {
            safeAudio();
            const nameInp = document.getElementById('cj-name-input');
            S.myName = resolvePlayerName(nameInp, 'Host');
            if (!isGenericPlayerName(S.myName)) saveCustomNameIfGuest(S.myName);
            const codeInp = document.getElementById('cj-host-code-input');
            const clean = sanitizeCode(explicitCode !== undefined ? explicitCode : (codeInp ? codeInp.value : ''));
            if (clean.length < 2) {
                S.lastError = '⚠️ Please type a code with at least 2 letters or numbers!';
                syncLobbyUI();
                return false;
            }
            if (codeInp) codeInp.value = clean;
            S.roomCode = clean;
            S.role = 'host';
            S.mySlot = 0;
            S.targetPlayers = sanitizePlayerCount(S.selectedPlayerCount, S.allowMultiCount);
            S.lastError = '';
            S.kickedIds = [];
            S.roster = [{ slot: 0, clientId: myClientId, name: S.myName, avatar: getMyAvatarEmoji() }];
            S.uiView = 'host_waiting';

            try { localStorage.removeItem(LOCAL_PREFIX + roomKey(S.gameId, S.roomCode)); } catch (_) {}
            for (const fn of GUEST_FIELDS) {
                await writeCloudField(S.gameId, S.roomCode, fn, { clientId: '', ts: Date.now() });
            }
            await writeCloudField(S.gameId, S.roomCode, 'hostJson', packHostWaitingState());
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

            const existing = await readRoom(S.gameId, S.roomCode);
            if (!existing || !existing.hostJson || existing.hostJson.code !== S.roomCode) {
                S.lastError = `❌ Room "${S.roomCode}" not found! Ask the Host to press "Set Code" first.`;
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
            const now = Date.now();
            const existingRoster = Array.isArray(h.roster) ? h.roster : [{ slot: 0, clientId: h.hostId, name: h.hostName || 'Host' }];

            let chosenSlot = -1;
            for (let s = 1; s < S.targetPlayers; s++) {
                const slotObj = existing[TEAM_META[s].field];
                const inHostRoster = existingRoster.find(r => r.slot === s);
                if (inHostRoster && inHostRoster.clientId === myClientId) { chosenSlot = s; break; }
                if (slotObj && slotObj.clientId === myClientId && !slotObj.left) { chosenSlot = s; break; }
                const occupiedByOther = (inHostRoster && inHostRoster.clientId !== myClientId) ||
                    (slotObj && slotObj.clientId && !slotObj.left && (now - (slotObj.ts || 0)) < 60000);
                if (!occupiedByOther) { chosenSlot = s; break; }
            }
            if (chosenSlot < 0) {
                S.lastError = `❌ Room "${S.roomCode}" is already full (${S.targetPlayers}/${S.targetPlayers} players)!`;
                S.roomCode = '';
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

            await writeCloudField(S.gameId, S.roomCode, TEAM_META[chosenSlot].field, {
                ts: Date.now(),
                clientId: myClientId,
                slot: chosenSlot,
                name: S.myName,
                avatar: S.myAvatar,
                matchId: ''
            });
            S.lastJoinHeartbeatTs = Date.now();
            safeSfx('score');
            stopTimers();
            S.pollTimer = setInterval(pollRoomTick, 280);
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

        rematch() {
            if (S.uiView !== 'playing' || !S.roomCode) return;
            if (S.role === 'host') {
                beginJoinedMatch('host', S.roster, '');
            } else if (S.role === 'guest') {
                S.myWantRematchId = S.matchId;
                const field = TEAM_META[S.mySlot] ? TEAM_META[S.mySlot].field : 'p2Json';
                writeCloudField(S.gameId, S.roomCode, field, packGuestPlayingState());
                showNotice('Rematch requested! Waiting for Host...', '🔔');
                renderLiveBar();
            }
        },

        leaveRoom(reopenHome) {
            const prevGame = S.gameId;
            const prevRole = S.role;
            const prevCode = S.roomCode;
            const prevSlot = S.mySlot;
            const wasPlaying = S.uiView === 'playing';
            stopTimers();

            if (prevCode && prevGame) {
                if (prevRole === 'host') {
                    writeCloudField(prevGame, prevCode, 'hostJson', { status: 'closed', code: prevCode, ts: Date.now() });
                } else if (prevRole === 'guest' && prevSlot > 0 && TEAM_META[prevSlot]) {
                    writeCloudField(prevGame, prevCode, TEAM_META[prevSlot].field, { left: true, clientId: myClientId, ts: Date.now() });
                }
            }

            S.role = 'none';
            S.mySlot = 0;
            S.roomCode = '';
            S.roster = [];
            S.kickedIds = [];
            S.lastError = '';
            S.matchId = '';
            S.rematchVotes = 0;
            S.myWantRematchId = '';
            S.liveScores = {};
            S.uiView = 'home';
            S.open = Boolean(reopenHome);

            if (wasPlaying && prevGame && online2PAdapters[prevGame] && typeof online2PAdapters[prevGame].onStopMatch === 'function') {
                try { online2PAdapters[prevGame].onStopMatch(); } catch (_) {}
            }
            syncLobbyUI();
        },

        mountAllGameButtons() {
            if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return;
            ensureStyles();
            const panels = document.querySelectorAll('.game-panel[id^="panel-"]');
            panels.forEach((panel) => {
                const gid = panel.id.replace(/^panel-/, '');
                // Skip non-game video panel & games with their own dedicated bezel button (battle, redlight)
                if (!gid || gid === 'cinema' || gid === 'battle' || gid === 'redlight') return;
                // Multiplayer only where it fits: remove/hide the button on
                // solo-only games (no native 2P adapter).
                const existingJoinBtn = panel.querySelector('.cube-join-bezel-btn');
                if (!isMultiplayerGoodGame(gid)) {
                    if (existingJoinBtn) existingJoinBtn.remove();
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
            });
            syncBezelButtonBadges();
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
        }
    }

    global.CubeJoin = CubeJoin;
})(typeof window !== 'undefined' ? window : globalThis);
