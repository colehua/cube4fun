// =========================================================================
// ❤️🕒 CUBE ARCADE — LIKED GAMES & PLAY HISTORY MODULE
// Shared across Game Mode 1 (games.html — all 203 games) and
// Game Mode 2 (game-mode2.html — all 6 games).
// Persists in localStorage and syncs across devices via CubeAccounts.
// =========================================================================
(function (global) {
    'use strict';

    const LIKES_KEY = 'cube_arcade_liked_games';
    const HISTORY_KEY = 'cube_arcade_play_history';
    const LABELS_CACHE_KEY = 'cube_arcade_game_labels_cache_v1';
    const MAX_HISTORY = 100;
    const EXCLUDED_IDS = new Set(['', 'cinema', 'mega200']);

    const GM2_META = {
        'gm2:orbit': { id: 'gm2:orbit', label: '🌅 Neon Orbit', isGm2: true },
        'gm2:prism': { id: 'gm2:prism', label: '💎 Prism Breaker DX', isGm2: true },
        'gm2:stack3d': { id: 'gm2:stack3d', label: '🧊 Hyper Stack 3D', isGm2: true },
        'gm2:skyhop': { id: 'gm2:skyhop', label: '☁️ Sky Hopper', isGm2: true },
        'gm2:vortex': { id: 'gm2:vortex', label: '🌌 Gravity Vortex', isGm2: true },
        'gm2:lumina': { id: 'gm2:lumina', label: '✨ Lumina Match', isGm2: true }
    };

    const GM3_META = {
        'gm3:vaultlaser': { id: 'gm3:vaultlaser', label: '💰 Vault Heist Laser', isGm3: true },
        'gm3:cyberpin': { id: 'gm3:cyberpin', label: '⚡ Cyber Pinball Blitz', isGm3: true },
        'gm3:dragonraid': { id: 'gm3:dragonraid', label: '🐉 Dragon Sky Raid', isGm3: true },
        'gm3:driftapex': { id: 'gm3:driftapex', label: '🏎️ Neon Drift Apex', isGm3: true },
        'gm3:crystaldrop': { id: 'gm3:crystaldrop', label: '💎 Crystal Merge Drop', isGm3: true },
        'gm3:shadowarena': { id: 'gm3:shadowarena', label: '⚔️ Shadow Blade Arena', isGm3: true }
    };

    const metaCatalog = Object.create(null);
    let pageMode = 'games'; // 'games' | 'gm2' | 'gm3'
    let lastRecordedGameId = '';
    let lastRecordedAt = 0;
    let historySaveTimer = null;
    let clearConfirmTimer = null;
    let clearConfirmArmed = false;
    let likedSearchQuery = '';
    let currentGm2Id = 'orbit';
    let currentGm3Id = 'vaultlaser';
    let initialized = false;

    function safeGetItem(key) {
        try {
            return global.localStorage ? global.localStorage.getItem(key) : null;
        } catch (_) {
            return null;
        }
    }

    function safeSetItem(key, val) {
        try {
            if (global.localStorage) global.localStorage.setItem(key, String(val));
        } catch (_) {}
    }

    function saveAccountProgress(immediate) {
        try {
            if (typeof global.CubeAccounts === 'undefined' || typeof global.CubeAccounts.saveActiveProgress !== 'function') {
                return;
            }
            if (immediate) {
                if (historySaveTimer) {
                    clearTimeout(historySaveTimer);
                    historySaveTimer = null;
                }
                global.CubeAccounts.saveActiveProgress();
                return;
            }
            if (historySaveTimer) return;
            historySaveTimer = setTimeout(function () {
                historySaveTimer = null;
                try {
                    if (typeof global.CubeAccounts !== 'undefined' && typeof global.CubeAccounts.saveActiveProgress === 'function') {
                        global.CubeAccounts.saveActiveProgress();
                    }
                } catch (_) {}
            }, 900);
        } catch (_) {}
    }

    function triggerHaptic(kind) {
        try {
            if (global.CubePlatform && typeof global.CubePlatform.haptic === 'function') {
                global.CubePlatform.haptic(kind || 'light');
            }
        } catch (_) {}
    }

    function safeSfx(type) {
        try {
            if (typeof global.playSfx === 'function') global.playSfx(type);
        } catch (_) {}
    }

    function safeToast(msg, icon) {
        try {
            if (typeof global.showToast === 'function') global.showToast(msg, icon);
        } catch (_) {}
    }

    // -----------------------------------------------------------------
    // Game ID resolution & metadata catalog (all 200 GM1 + 6 GM2 games)
    // -----------------------------------------------------------------
    function resolveGameId(rawId) {
        const id = String(rawId || '').trim();
        if (!id) return '';
        if (id === 'mega200' || id === '__mega200__') {
            try {
                if (global.MegaArcade200 && typeof global.MegaArcade200.current === 'function') {
                    const cur = global.MegaArcade200.current();
                    if (cur && cur.id) return String(cur.id);
                }
            } catch (_) {}
            return '';
        }
        if (EXCLUDED_IDS.has(id)) return '';
        return id;
    }

    function readLabelsCache() {
        try {
            const p = JSON.parse(safeGetItem(LABELS_CACHE_KEY) || '{}');
            return (p && typeof p === 'object') ? p : {};
        } catch (_) {
            return {};
        }
    }

    function writeLabelsCacheEntry(id, label) {
        if (!id || !label) return;
        const cache = readLabelsCache();
        if (cache[id] === label) return;
        cache[id] = label;
        safeSetItem(LABELS_CACHE_KEY, JSON.stringify(cache));
    }

    function prettifyFallbackName(id) {
        const clean = String(id || '').replace(/^gm[23]:/, '').replace(/^m_/, '').replace(/[_-]+/g, ' ').trim();
        if (!clean) return 'Arcade Game';
        return '🎮 ' + clean.replace(/\b\w/g, function (c) { return c.toUpperCase(); });
    }

    function stripBadgesFromText(el) {
        if (!el) return '';
        const clone = el.cloneNode(true);
        if (clone.querySelectorAll) {
            clone.querySelectorAll('.badge-best, .badge-new-auto, .game-like-btn, .lh-picker-heart').forEach(function (n) {
                n.remove();
            });
        }
        return String(clone.textContent || '').replace(/\s+/g, ' ').trim();
    }

    function rebuildMetaCatalog() {
        Object.keys(GM2_META).forEach(function (k) {
            metaCatalog[k] = GM2_META[k];
        });
        Object.keys(GM3_META).forEach(function (k) {
            metaCatalog[k] = GM3_META[k];
        });

        const cached = readLabelsCache();
        Object.keys(cached).forEach(function (k) {
            if (!metaCatalog[k] && cached[k]) {
                metaCatalog[k] = { id: k, label: String(cached[k]), isGm2: k.startsWith('gm2:'), isGm3: k.startsWith('gm3:') };
            }
        });

        if (typeof global.MEGA_200_GAMES !== 'undefined' && Array.isArray(global.MEGA_200_GAMES)) {
            for (let i = 0; i < global.MEGA_200_GAMES.length; i++) {
                const g = global.MEGA_200_GAMES[i];
                if (!g || !g.id) continue;
                metaCatalog[g.id] = {
                    id: g.id,
                    label: ((g.icon ? g.icon + ' ' : '') + (g.name || g.id)).trim(),
                    isGm2: false
                };
            }
        }

        if (typeof document !== 'undefined') {
            const pickerBtns = document.querySelectorAll('#games-picker-dialog .games-picker-item');
            for (let i = 0; i < pickerBtns.length; i++) {
                const btn = pickerBtns[i];
                const oc = btn.getAttribute('onclick') || '';
                const m = oc.match(/pickGameFromDialog\('([^']+)'\)/);
                const id = btn.getAttribute('data-game-id') || (m ? m[1] : '');
                if (!id || EXCLUDED_IDS.has(id)) continue;
                const firstSpan = btn.querySelector('span');
                const label = stripBadgesFromText(firstSpan || btn);
                if (label) {
                    metaCatalog[id] = { id: id, label: label, isGm2: false };
                }
            }

            const tabBtns = document.querySelectorAll('#arcade-game-tabs .game-tab-btn');
            for (let i = 0; i < tabBtns.length; i++) {
                const btn = tabBtns[i];
                const oc = btn.getAttribute('onclick') || '';
                const m = oc.match(/switchGame\('([^']+)'\)/);
                const id = m ? m[1] : '';
                if (!id || EXCLUDED_IDS.has(id) || metaCatalog[id]) continue;
                const label = stripBadgesFromText(btn);
                if (label) {
                    metaCatalog[id] = { id: id, label: label, isGm2: false };
                }
            }
        }
    }

    function getGameMeta(rawId) {
        const id = resolveGameId(rawId);
        if (!id) return { id: '', label: 'Arcade Game', isGm2: false };
        if (!metaCatalog[id]) {
            rebuildMetaCatalog();
        }
        if (metaCatalog[id]) return metaCatalog[id];
        if (typeof document !== 'undefined') {
            const h2 = document.querySelector('#panel-' + id + ' .game-title-text');
            if (h2) {
                const label = stripBadgesFromText(h2).split('•')[0].trim();
                if (label) {
                    metaCatalog[id] = { id: id, label: label, isGm2: false };
                    return metaCatalog[id];
                }
            }
        }
        return { id: id, label: prettifyFallbackName(id), isGm2: id.startsWith('gm2:'), isGm3: id.startsWith('gm3:') };
    }

    function getPlainGameName(label) {
        // Strip leading emoji/variation selectors for clean spoken labels
        const stripped = String(label || '').replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\u20E3\s]+/u, '').trim();
        return stripped || String(label || 'game').trim();
    }

    // -----------------------------------------------------------------
    // Likes Persistence (signed timestamp map for conflict-free sync)
    // -----------------------------------------------------------------
    function readLikesMap() {
        const out = Object.create(null);
        const raw = safeGetItem(LIKES_KEY);
        if (!raw) return out;
        try {
            const p = JSON.parse(raw);
            if (Array.isArray(p)) {
                for (let i = 0; i < p.length; i++) {
                    const id = resolveGameId(p[i]);
                    if (id) out[id] = i + 1;
                }
            } else if (p && typeof p === 'object') {
                const ks = Object.keys(p);
                for (let i = 0; i < ks.length; i++) {
                    const id = resolveGameId(ks[i]);
                    const v = Number(p[ks[i]]);
                    if (id && Number.isFinite(v) && v !== 0) out[id] = Math.trunc(v);
                }
            }
        } catch (_) {}
        return out;
    }

    function writeLikesMap(map) {
        safeSetItem(LIKES_KEY, JSON.stringify(map));
        saveAccountProgress(true);
    }

    function isLiked(rawId) {
        const id = resolveGameId(rawId);
        if (!id) return false;
        const map = readLikesMap();
        return (map[id] || 0) > 0;
    }

    function getLikedItems() {
        const map = readLikesMap();
        const items = [];
        const keys = Object.keys(map);
        for (let i = 0; i < keys.length; i++) {
            const id = keys[i];
            const ts = map[id];
            if (ts > 0 && !EXCLUDED_IDS.has(id)) {
                const meta = getGameMeta(id);
                items.push({
                    id: id,
                    likedAt: ts,
                    label: meta.label,
                    isGm2: !!meta.isGm2,
                    isGm3: !!meta.isGm3
                });
            }
        }
        items.sort(function (a, b) { return b.likedAt - a.likedAt; });
        return items;
    }

    function getLikedIds() {
        return getLikedItems().map(function (it) { return it.id; });
    }

    function setLiked(rawId, nextState, opts) {
        const id = resolveGameId(rawId);
        if (!id) return false;
        const o = opts || {};
        const map = readLikesMap();
        const now = Math.max(Date.now(), Math.abs(map[id] || 0) + 1);
        const liked = Boolean(nextState);
        map[id] = liked ? now : -now;
        const meta = getGameMeta(id);
        if (meta && meta.label) writeLabelsCacheEntry(id, meta.label);
        writeLikesMap(map);

        if (!o.silent) {
            triggerHaptic(liked ? 'medium' : 'light');
            safeSfx(liked ? 'coin' : 'pause');
            safeToast(
                liked ? ('Liked ' + meta.label + '!') : ('Removed ' + meta.label + ' from Liked Games'),
                liked ? '❤️' : '🤍'
            );
        }
        syncAllUI(id, liked);
        return liked;
    }

    function toggleLike(rawId, opts) {
        const id = resolveGameId(rawId);
        if (!id) return false;
        return setLiked(id, !isLiked(id), opts);
    }

    // -----------------------------------------------------------------
    // History Persistence ({ clearedAt, items: [{ id, lastPlayedAt, plays }] })
    // -----------------------------------------------------------------
    function readHistoryStore() {
        const raw = safeGetItem(HISTORY_KEY);
        let clearedAt = 0;
        let items = [];
        if (raw) {
            try {
                const p = JSON.parse(raw);
                if (Array.isArray(p)) {
                    items = p;
                } else if (p && typeof p === 'object') {
                    clearedAt = Math.max(0, Math.floor(Number(p.clearedAt) || 0));
                    if (Array.isArray(p.items)) items = p.items;
                }
            } catch (_) {}
        }
        const clean = [];
        const seen = Object.create(null);
        for (let i = 0; i < items.length; i++) {
            const it = items[i];
            if (!it || typeof it !== 'object') continue;
            const id = resolveGameId(it.id);
            const ts = Math.max(0, Math.floor(Number(it.lastPlayedAt) || 0));
            const plays = Math.max(1, Math.floor(Number(it.plays) || 1));
            if (!id || ts <= clearedAt || seen[id]) continue;
            seen[id] = true;
            clean.push({ id: id, lastPlayedAt: ts, plays: plays });
        }
        clean.sort(function (a, b) { return b.lastPlayedAt - a.lastPlayedAt; });
        return { clearedAt: clearedAt, items: clean.slice(0, MAX_HISTORY) };
    }

    function writeHistoryStore(store, immediate) {
        safeSetItem(HISTORY_KEY, JSON.stringify({
            clearedAt: store.clearedAt || 0,
            items: (store.items || []).slice(0, MAX_HISTORY)
        }));
        saveAccountProgress(Boolean(immediate));
    }

    function recordPlay(rawId, opts) {
        const id = resolveGameId(rawId);
        if (!id) return null;
        try { if (global.GameHome && global.GameHome.count) global.GameHome.count(id, 'play'); } catch (_) {} // for the popular games on the home screen
        const o = opts || {};
        const now = Number.isFinite(o.now) ? Math.floor(o.now) : Date.now();
        const store = readHistoryStore();
        const idx = store.items.findIndex(function (it) { return it.id === id; });
        const existing = idx >= 0 ? store.items[idx] : null;

        // Avoid redundant writes on rapid taps in the exact same game
        if (existing && idx === 0 && id === lastRecordedGameId && (now - lastRecordedAt) < 2500 && !o.force) {
            return existing;
        }

        const shouldBumpPlays = !existing
            || id !== lastRecordedGameId
            || (o.explicitStart && (now - existing.lastPlayedAt) >= 3000)
            || (now - existing.lastPlayedAt) >= 120000;

        const nextEntry = {
            id: id,
            lastPlayedAt: Math.max(now, (store.clearedAt || 0) + 1),
            plays: existing ? (existing.plays + (shouldBumpPlays ? 1 : 0)) : 1
        };

        if (idx >= 0) store.items.splice(idx, 1);
        store.items.unshift(nextEntry);
        if (store.items.length > MAX_HISTORY) store.items.length = MAX_HISTORY;

        lastRecordedGameId = id;
        lastRecordedAt = now;

        const meta = getGameMeta(id);
        if (meta && meta.label) writeLabelsCacheEntry(id, meta.label);
        writeHistoryStore(store, Boolean(o.immediate));
        syncAllUI();
        return nextEntry;
    }

    function getHistory() {
        const store = readHistoryStore();
        return store.items.map(function (it) {
            const meta = getGameMeta(it.id);
            return {
                id: it.id,
                lastPlayedAt: it.lastPlayedAt,
                plays: it.plays,
                label: meta.label,
                isGm2: !!meta.isGm2,
                isGm3: !!meta.isGm3
            };
        });
    }

    function clearHistory() {
        const now = Date.now();
        lastRecordedGameId = '';
        lastRecordedAt = 0;
        writeHistoryStore({ clearedAt: now, items: [] }, true);
        safeSfx('pause');
        safeToast('Play history cleared.', '🗑️');
        syncAllUI();
    }

    function formatPlayedAgo(ts, nowMs) {
        const now = Number.isFinite(nowMs) ? nowMs : Date.now();
        const diffSec = Math.max(0, Math.floor((now - ts) / 1000));
        if (diffSec < 45) return 'Just now';
        const diffMin = Math.floor(diffSec / 60);
        if (diffMin < 60) return diffMin + 'm ago';
        const diffHr = Math.floor(diffMin / 60);
        if (diffHr < 24) return diffHr + 'h ago';
        const diffDay = Math.floor(diffHr / 24);
        if (diffDay < 7) return diffDay + 'd ago';
        try {
            return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(ts));
        } catch (_) {
            return new Date(ts).toISOString().slice(0, 10);
        }
    }

    // -----------------------------------------------------------------
    // SVG Heart Helper & Styling
    // -----------------------------------------------------------------
    function createHeartSvg() {
        const ns = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('class', 'lh-heart-svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        const path = document.createElementNS(ns, 'path');
        path.setAttribute('d', 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z');
        svg.appendChild(path);
        return svg;
    }

    function ensureStyles() {
        if (typeof document === 'undefined' || document.getElementById('cube-likes-history-css')) return;
        const st = document.createElement('style');
        st.id = 'cube-likes-history-css';
        st.textContent = `
            /* Prevent page scroll behind modal dialogs (modern-web-guidance: dialog) */
            dialog:modal {
                overscroll-behavior: contain;
            }
            dialog::backdrop {
                overflow: hidden;
                overscroll-behavior: contain;
            }

            /* Top Tabs Bar Quick Actions Wrapper (responsive wrap on phones) */
            .game-tabs-quick-actions {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                flex: 0 0 auto;
                flex-wrap: nowrap;
            }
            .game-tabs-liked-btn {
                border-color: rgba(244, 63, 94, 0.65) !important;
                background: linear-gradient(135deg, rgba(244, 63, 94, 0.24), rgba(219, 39, 119, 0.2)) !important;
                color: #ffe4e6 !important;
            }
            .game-tabs-liked-btn:hover {
                background: linear-gradient(135deg, rgba(244, 63, 94, 0.42), rgba(219, 39, 119, 0.36)) !important;
                border-color: #fda4af !important;
                color: #ffffff !important;
            }
            .game-tabs-history-btn {
                border-color: rgba(168, 85, 247, 0.62) !important;
                background: linear-gradient(135deg, rgba(139, 92, 246, 0.24), rgba(59, 130, 246, 0.2)) !important;
                color: #ede9fe !important;
            }
            .game-tabs-history-btn:hover {
                background: linear-gradient(135deg, rgba(139, 92, 246, 0.42), rgba(59, 130, 246, 0.36)) !important;
                border-color: #c4b5fd !important;
                color: #ffffff !important;
            }
            .tabs-count-pill {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                min-width: 18px;
                height: 18px;
                padding: 0 5px;
                border-radius: 999px;
                background: rgba(2, 6, 23, 0.55);
                border: 1px solid rgba(255, 255, 255, 0.22);
                font-family: 'Outfit', sans-serif;
                font-size: 0.78em;
                font-weight: 800;
                line-height: 1;
                color: #ffffff;
            }
            @media (max-width: 920px) {
                .game-tabs-shell {
                    flex-wrap: wrap;
                }
                .game-tabs-quick-actions {
                    width: 100%;
                    justify-content: center;
                    flex-wrap: wrap;
                    padding-top: 2px;
                }
            }

            /* In-Game Bezel Like Toggle Button (in every single game!) */
            .game-like-btn {
                position: relative;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 4px;
                min-height: 25px;
                padding: 3px 9px;
                border-radius: 999px;
                border: 1.5px solid rgba(251, 113, 133, 0.58);
                background: rgba(30, 41, 59, 0.92);
                color: #fda4af;
                font-family: 'DynaPuff', 'Outfit', sans-serif;
                font-size: 0.72em;
                font-weight: 800;
                line-height: 1;
                cursor: pointer;
                white-space: nowrap;
                user-select: none;
                -webkit-user-select: none;
                touch-action: manipulation;
                transition: transform 0.14s ease, background 0.18s ease, border-color 0.18s ease, color 0.18s ease, box-shadow 0.18s ease;
            }
            .game-like-btn:hover {
                border-color: #fb7185;
                background: rgba(244, 63, 94, 0.22);
                color: #ffffff;
                transform: translateY(-1px);
            }
            .game-like-btn:active {
                transform: scale(0.93);
            }
            .game-like-btn:focus-visible,
            .lh-heart-btn:focus-visible,
            .lh-game-play-btn:focus-visible,
            .lh-history-play-btn:focus-visible,
            .game-tabs-liked-btn:focus-visible,
            .game-tabs-history-btn:focus-visible {
                outline: 3px solid #fde047;
                outline-offset: 2px;
            }
            .game-like-btn[aria-pressed="true"],
            .game-like-btn.is-liked {
                border-color: #fecdd3;
                background: linear-gradient(135deg, #f43f5e 0%, #db2777 100%);
                color: #ffffff;
                box-shadow: 0 0 12px rgba(244, 63, 94, 0.55);
            }
            .lh-heart-svg {
                width: 14px;
                height: 14px;
                display: block;
                flex-shrink: 0;
                fill: none;
                stroke: currentColor;
                stroke-width: 2.2;
                stroke-linejoin: round;
                transition: transform 0.2s ease, fill 0.16s ease;
            }
            .game-like-btn[aria-pressed="true"] .lh-heart-svg,
            .game-like-btn.is-liked .lh-heart-svg,
            .lh-heart-btn[aria-pressed="true"] .lh-heart-svg,
            .lh-heart-btn.is-liked .lh-heart-svg {
                fill: currentColor;
                stroke: currentColor;
            }
            @keyframes lhHeartPop {
                0% { transform: scale(1); }
                45% { transform: scale(1.38); }
                100% { transform: scale(1); }
            }
            .lh-pop .lh-heart-svg {
                animation: lhHeartPop 0.32s ease-out;
            }
            @media (prefers-reduced-motion: reduce) {
                .lh-pop .lh-heart-svg { animation: none; }
            }
            @media (pointer: coarse) {
                .game-like-btn::after {
                    content: "";
                    position: absolute;
                    inset: -8px -4px;
                }
            }
            @media (max-width: 640px) {
                .game-like-btn .like-btn-text {
                    display: none;
                }
                .game-like-btn {
                    padding: 3px 7px;
                }
            }
            @media (forced-colors: active) {
                .game-like-btn[aria-pressed="true"],
                .lh-heart-btn[aria-pressed="true"] {
                    outline: 3px solid Highlight;
                }
            }

            .hopper-right-actions {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                flex-shrink: 0;
            }

            /* Picker subtle heart indicator via CSS so DOM textContent stays untouched */
            .games-picker-item.is-liked-picker > span:first-child::after {
                content: " ❤️";
                font-size: 0.85em;
            }

            /* Liked Games & History Dialogs (self-contained across Game Mode 1 & 2) */
            dialog.lh-modal-dialog {
                width: min(740px, 94vw);
                max-height: 84dvh;
                padding: 0;
                border: 2px solid rgba(251, 113, 133, 0.7);
                border-radius: 20px;
                background: #0f172a;
                color: #f8fafc;
                box-shadow: 0 24px 60px rgba(0, 0, 0, 0.82);
                overflow: auto;
                font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
            }
            dialog#history-games-dialog.lh-modal-dialog {
                border-color: rgba(168, 85, 247, 0.72);
            }
            dialog.lh-modal-dialog::backdrop {
                background: rgba(2, 6, 23, 0.78);
                backdrop-filter: blur(4px);
            }
            .lh-modal-head {
                display: flex;
                justify-content: space-between;
                align-items: center;
                flex-wrap: wrap;
                gap: 10px;
                padding: 14px 18px;
                border-bottom: 1px solid rgba(148, 163, 184, 0.22);
                position: sticky;
                top: 0;
                background: #0f172a;
                z-index: 2;
            }
            .lh-modal-body {
                padding: 14px 18px 18px;
                display: flex;
                flex-direction: column;
                gap: 12px;
            }
            .lh-close-btn {
                border-radius: 999px;
                padding: 5px 12px;
                min-height: 32px;
                font-size: 0.82rem;
                font-weight: 800;
                font-family: 'DynaPuff', 'Outfit', sans-serif;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 4px;
                color: #e2e8f0;
                background: rgba(30, 41, 59, 0.92);
                border: 1.5px solid rgba(148, 163, 184, 0.55);
                transition: background 0.14s ease, border-color 0.14s ease, transform 0.12s ease;
                user-select: none;
                touch-action: manipulation;
            }
            .lh-close-btn:hover {
                background: rgba(51, 65, 85, 0.96);
                border-color: #38bdf8;
                color: #ffffff;
            }
            .lh-close-btn:focus-visible {
                outline: 3px solid #fde047;
                outline-offset: 2px;
            }
            .lh-browse-btn {
                border-radius: 999px;
                padding: 8px 16px;
                min-height: 38px;
                border: 1.5px solid #7dd3fc;
                background: linear-gradient(135deg, #0284c7, #2563eb);
                color: #ffffff;
                font-family: 'DynaPuff', 'Outfit', sans-serif;
                font-size: 0.88rem;
                font-weight: 800;
                cursor: pointer;
            }
            .lh-browse-btn:hover {
                filter: brightness(1.08);
            }
            .lh-dialog-title {
                margin: 0;
                font-family: 'DynaPuff', cursive;
                font-size: 1.2rem;
                color: #fda4af;
                display: inline-flex;
                align-items: center;
                gap: 6px;
            }
            #history-games-dialog .lh-dialog-title {
                color: #c4b5fd;
            }
            .lh-dialog-sub {
                margin: 0;
                font-size: 0.86rem;
                color: #cbd5e1;
                line-height: 1.4;
            }
            .lh-search-input {
                flex: 1 1 180px;
                max-width: 300px;
                padding: 7px 13px;
                border-radius: 999px;
                border: 1.5px solid rgba(251, 113, 133, 0.55);
                background: rgba(15, 23, 42, 0.92);
                color: #f8fafc;
                font-family: 'Outfit', sans-serif;
                font-size: max(1rem, 0.9em);
                outline: none;
            }
            .lh-search-input:focus-visible {
                border-color: #fde047;
                box-shadow: 0 0 0 2px rgba(253, 224, 71, 0.35);
            }
            .lh-games-grid {
                list-style: none;
                margin: 0;
                padding: 0;
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(255px, 1fr));
                gap: 9px;
            }
            .lh-history-list {
                list-style: none;
                margin: 0;
                padding: 0;
                display: flex;
                flex-direction: column;
                gap: 8px;
            }
            .lh-card {
                display: flex;
                align-items: stretch;
                gap: 6px;
                border-radius: 12px;
                border: 1px solid rgba(148, 163, 184, 0.28);
                background: rgba(30, 41, 59, 0.88);
                overflow: hidden;
                transition: border-color 0.15s ease, background 0.15s ease;
            }
            .lh-card:hover {
                border-color: #38bdf8;
                background: rgba(30, 41, 59, 0.98);
            }
            .lh-game-play-btn,
            .lh-history-play-btn {
                flex: 1 1 auto;
                min-width: 0;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 10px 12px;
                border: 0;
                background: transparent;
                color: #f8fafc;
                font-family: 'DynaPuff', 'Outfit', sans-serif;
                font-size: 0.9rem;
                font-weight: 700;
                text-align: left;
                cursor: pointer;
            }
            .lh-history-play-btn {
                align-items: center;
            }
            .lh-card-main {
                display: flex;
                flex-direction: column;
                gap: 2px;
                min-width: 0;
            }
            .lh-card-name {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                flex-wrap: wrap;
                word-break: break-word;
            }
            .lh-card-meta {
                font-family: 'Outfit', sans-serif;
                font-size: 0.76rem;
                font-weight: 600;
                color: #94a3b8;
            }
            .lh-play-tag {
                flex: 0 0 auto;
                font-family: 'Outfit', sans-serif;
                font-size: 0.74rem;
                font-weight: 800;
                padding: 3px 8px;
                border-radius: 999px;
                background: rgba(56, 189, 248, 0.18);
                border: 1px solid rgba(56, 189, 248, 0.45);
                color: #7dd3fc;
                white-space: nowrap;
            }
            .lh-gm2-tag {
                font-family: 'Outfit', sans-serif;
                font-size: 0.66rem;
                font-weight: 800;
                padding: 2px 6px;
                border-radius: 999px;
                background: rgba(34, 197, 94, 0.2);
                border: 1px solid rgba(74, 222, 128, 0.55);
                color: #86efac;
                white-space: nowrap;
            }
            .lh-gm3-tag {
                font-family: 'Outfit', sans-serif;
                font-size: 0.66rem;
                font-weight: 800;
                padding: 2px 6px;
                border-radius: 999px;
                background: rgba(251, 191, 36, 0.2);
                border: 1px solid rgba(253, 224, 71, 0.65);
                color: #fde047;
                white-space: nowrap;
            }
            .lh-heart-btn {
                flex: 0 0 auto;
                min-width: 44px;
                min-height: 44px;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                border: 0;
                border-left: 1px solid rgba(148, 163, 184, 0.22);
                background: rgba(15, 23, 42, 0.55);
                color: #94a3b8;
                cursor: pointer;
                transition: background 0.16s ease, color 0.16s ease;
            }
            .lh-heart-btn:hover {
                background: rgba(244, 63, 94, 0.22);
                color: #fda4af;
            }
            .lh-heart-btn[aria-pressed="true"],
            .lh-heart-btn.is-liked {
                color: #fb7185;
                background: rgba(244, 63, 94, 0.16);
            }
            .lh-heart-btn .lh-heart-svg {
                width: 18px;
                height: 18px;
            }
            .lh-unlike-btn {
                flex: 0 0 auto;
                min-height: 44px;
                padding: 0 12px;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 5px;
                border: 0;
                border-left: 1px solid rgba(244, 63, 94, 0.35);
                background: rgba(244, 63, 94, 0.16);
                color: #fda4af;
                font-family: 'Outfit', sans-serif;
                font-size: 0.8rem;
                font-weight: 800;
                white-space: nowrap;
                cursor: pointer;
                touch-action: manipulation;
                transition: background 0.16s ease, color 0.16s ease;
            }
            .lh-unlike-btn:hover,
            .lh-unlike-btn:focus-visible {
                background: #e11d48;
                color: #ffffff;
                outline: none;
            }
            .lh-empty-box {
                padding: 26px 18px;
                border-radius: 14px;
                border: 1.5px dashed rgba(148, 163, 184, 0.35);
                background: rgba(15, 23, 42, 0.6);
                text-align: center;
                color: #cbd5e1;
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 10px;
            }
            .lh-empty-icon {
                font-size: 2rem;
                line-height: 1;
            }
            .lh-empty-title {
                font-family: 'DynaPuff', cursive;
                font-size: 1.05rem;
                color: #f8fafc;
                font-weight: 800;
            }
            .lh-empty-desc {
                margin: 0;
                max-width: 380px;
                font-size: 0.88rem;
                color: #94a3b8;
                line-height: 1.45;
            }
            .lh-clear-btn {
                border-color: rgba(248, 113, 113, 0.55) !important;
                color: #fca5a5 !important;
            }
            .lh-clear-btn.is-armed {
                background: #dc2626 !important;
                border-color: #fecaca !important;
                color: #ffffff !important;
            }
            .lh-head-actions {
                display: inline-flex;
                align-items: center;
                gap: 8px;
                flex-wrap: wrap;
            }
        `;
        document.head.appendChild(st);
    }

    // -----------------------------------------------------------------
    // Light-dismiss Safari fallback + returnValue cleanup for dialogs
    // -----------------------------------------------------------------
    function attachDialogBehavior(dlg) {
        if (!dlg || dlg.dataset.lhDialogBound === '1') return;
        dlg.dataset.lhDialogBound = '1';

        dlg.addEventListener('close', function () {
            try { dlg.returnValue = ''; } catch (_) {}
            disarmClearConfirm();
        });

        if (typeof HTMLDialogElement === 'undefined' || !('closedBy' in HTMLDialogElement.prototype)) {
            const outside = function (e) {
                const r = dlg.getBoundingClientRect();
                return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
            };
            let pressedOutside = false;
            dlg.addEventListener('pointerdown', function (e) {
                pressedOutside = outside(e);
            });
            dlg.addEventListener('pointerup', function (e) {
                if (pressedOutside && outside(e) && dlg.open && typeof dlg.close === 'function') {
                    dlg.close();
                }
            });
        }
    }

    function openModalDialog(dlg) {
        if (!dlg) return;
        attachDialogBehavior(dlg);
        if (typeof dlg.showModal === 'function') {
            if (!dlg.open) dlg.showModal();
        } else {
            dlg.setAttribute('open', '');
        }
    }

    // -----------------------------------------------------------------
    // Mount In-Game Like Buttons into EVERY Game Panel (games.html)
    // -----------------------------------------------------------------
    function updateSingleLikeButton(btn, gameId, triggerPop) {
        if (!btn) return;
        const resolved = resolveGameId(gameId);
        const liked = resolved ? isLiked(resolved) : false;
        const meta = getGameMeta(resolved);
        const plainName = getPlainGameName(meta.label);

        btn.setAttribute('aria-pressed', liked ? 'true' : 'false');
        btn.setAttribute('aria-label', 'Like ' + plainName);
        btn.title = liked ? ('Unlike ' + meta.label) : ('Like ' + meta.label);
        btn.classList.toggle('is-liked', liked);

        if (triggerPop && liked) {
            btn.classList.remove('lh-pop');
            // Force reflow so rapid re-likes replay the animation
            void btn.offsetWidth;
            btn.classList.add('lh-pop');
        }
    }

    function buildBezelLikeButton(panelGameId) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'game-like-btn';
        btn.id = 'btn-like-' + panelGameId;
        btn.setAttribute('data-like-game-id', panelGameId === 'mega200' ? '__mega200__' : panelGameId);
        btn.appendChild(createHeartSvg());
        const txt = document.createElement('span');
        txt.className = 'like-btn-text';
        txt.textContent = 'Like';
        btn.appendChild(txt);

        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            const targetId = btn.getAttribute('data-like-game-id');
            toggleLike(targetId);
        });
        updateSingleLikeButton(btn, btn.getAttribute('data-like-game-id'), false);
        return btn;
    }

    function mountAllGameLikeButtons() {
        if (typeof document === 'undefined') return 0;
        ensureStyles();
        rebuildMetaCatalog();
        const panels = document.querySelectorAll('.game-panel[id^="panel-"]');
        let mounted = 0;

        for (let i = 0; i < panels.length; i++) {
            const panel = panels[i];
            const panelId = panel.id.slice('panel-'.length);
            if (!panelId || panelId === 'cinema') continue;

            const existing = document.getElementById('btn-like-' + panelId);
            if (existing) {
                updateSingleLikeButton(existing, existing.getAttribute('data-like-game-id'), false);
                mounted++;
                continue;
            }

            const btn = buildBezelLikeButton(panelId);

            const bezelRight = panel.querySelector('.switch-bezel-right');
            if (bezelRight) {
                const fsBtn = bezelRight.querySelector('.switch-fullscreen-btn');
                if (fsBtn) bezelRight.insertBefore(btn, fsBtn);
                else bezelRight.appendChild(btn);
                mounted++;
                continue;
            }

            // Cube Hopper uses .hopper-direct-toolbar instead of .switch-bezel-bar
            const hopperBar = panel.querySelector('.hopper-direct-toolbar');
            if (hopperBar) {
                let rightWrap = hopperBar.querySelector('.hopper-right-actions');
                const fsBtn = hopperBar.querySelector('.switch-fullscreen-btn');
                if (!rightWrap) {
                    rightWrap = document.createElement('div');
                    rightWrap.className = 'hopper-right-actions';
                    if (fsBtn && fsBtn.parentNode === hopperBar) {
                        hopperBar.insertBefore(rightWrap, fsBtn);
                        rightWrap.appendChild(btn);
                        rightWrap.appendChild(fsBtn);
                    } else {
                        rightWrap.appendChild(btn);
                        hopperBar.appendChild(rightWrap);
                    }
                } else {
                    rightWrap.insertBefore(btn, rightWrap.firstChild);
                }
                mounted++;
                continue;
            }

            // Fallback: place in .game-header-bar
            const headerBar = panel.querySelector('.game-header-bar');
            if (headerBar) {
                headerBar.appendChild(btn);
                mounted++;
            }
        }
        return mounted;
    }

    function syncMegaLikeButton(megaGameId) {
        if (typeof document === 'undefined') return;
        const btn = document.getElementById('btn-like-mega200');
        if (!btn) return;
        const target = megaGameId || '__mega200__';
        updateSingleLikeButton(btn, target, false);
    }

    function syncGm2LikeButton(gm2GameId) {
        if (gm2GameId) currentGm2Id = String(gm2GameId).replace(/^gm2:/, '');
        if (typeof document === 'undefined') return;
        const btn = document.getElementById('gm2-like-btn');
        if (!btn) return;
        const fullId = 'gm2:' + currentGm2Id;
        btn.setAttribute('data-like-game-id', fullId);
        updateSingleLikeButton(btn, fullId, false);
    }

    function syncGm3LikeButton(gm3GameId) {
        if (gm3GameId) currentGm3Id = String(gm3GameId).replace(/^gm3:/, '');
        if (typeof document === 'undefined') return;
        const btn = document.getElementById('gm3-like-btn');
        if (!btn) return;
        const fullId = 'gm3:' + currentGm3Id;
        btn.setAttribute('data-like-game-id', fullId);
        updateSingleLikeButton(btn, fullId, false);
    }

    // -----------------------------------------------------------------
    // Render Liked Games & Play History Dialogs
    // -----------------------------------------------------------------
    function playFromList(gameId, sourceDialogId) {
        const resolved = resolveGameId(gameId);
        if (!resolved) return;
        if (typeof document !== 'undefined' && sourceDialogId) {
            const dlg = document.getElementById(sourceDialogId);
            if (dlg && dlg.open && typeof dlg.close === 'function') dlg.close();
        }
        if (resolved.startsWith('gm2:')) {
            const subId = resolved.slice(4);
            if (pageMode === 'gm2' && global.GameMode2 && typeof global.GameMode2.selectGame === 'function') {
                global.GameMode2.selectGame(subId, false);
            } else {
                global.location.href = 'game-mode2.html?game=' + encodeURIComponent(subId);
            }
            return;
        }
        if (resolved.startsWith('gm3:')) {
            const subId = resolved.slice(4);
            if (pageMode === 'gm3' && global.GameMode3 && typeof global.GameMode3.selectGame === 'function') {
                global.GameMode3.selectGame(subId, false);
            } else {
                global.location.href = 'game-mode3.html?game=' + encodeURIComponent(subId);
            }
            return;
        }
        if (pageMode !== 'games') {
            global.location.href = 'games.html?game=' + encodeURIComponent(resolved);
            return;
        }
        if (typeof global.switchGame === 'function') {
            global.switchGame(resolved);
        }
    }

    function renderLikedDialog() {
        if (typeof document === 'undefined') return;
        const listEl = document.getElementById('liked-games-list');
        const countEl = document.getElementById('liked-dialog-count');
        const emptyEl = document.getElementById('liked-games-empty');
        const searchEl = document.getElementById('liked-games-search');
        if (!listEl) return;

        const allLiked = getLikedItems();
        if (countEl) countEl.textContent = String(allLiked.length);
        if (searchEl) searchEl.style.display = allLiked.length >= 4 ? '' : 'none';

        const q = String(likedSearchQuery || '').trim().toLowerCase();
        const filtered = q
            ? allLiked.filter(function (it) {
                return (it.label + ' ' + it.id).toLowerCase().includes(q);
            })
            : allLiked;

        const frag = document.createDocumentFragment();
        for (let i = 0; i < filtered.length; i++) {
            const item = filtered[i];
            const li = document.createElement('li');
            li.className = 'lh-card';

            const playBtn = document.createElement('button');
            playBtn.type = 'button';
            playBtn.className = 'lh-game-play-btn';
            playBtn.addEventListener('click', function () {
                playFromList(item.id, 'liked-games-dialog');
            });

            const main = document.createElement('span');
            main.className = 'lh-card-main';
            const nameRow = document.createElement('span');
            nameRow.className = 'lh-card-name';
            nameRow.textContent = item.label;
            if (item.isGm2) {
                const gm2Badge = document.createElement('span');
                gm2Badge.className = 'lh-gm2-tag';
                gm2Badge.textContent = 'GM2';
                nameRow.appendChild(gm2Badge);
            } else if (item.isGm3) {
                const gm3Badge = document.createElement('span');
                gm3Badge.className = 'lh-gm3-tag';
                gm3Badge.textContent = 'GM3';
                nameRow.appendChild(gm3Badge);
            }
            main.appendChild(nameRow);

            const playTag = document.createElement('span');
            playTag.className = 'lh-play-tag';
            playTag.textContent = '▶ Play';
            playBtn.append(main, playTag);

            const unlikeBtn = document.createElement('button');
            unlikeBtn.type = 'button';
            unlikeBtn.className = 'lh-unlike-btn';
            unlikeBtn.setAttribute('data-unlike-game-id', item.id);
            unlikeBtn.setAttribute('aria-label', 'Unlike ' + getPlainGameName(item.label));
            unlikeBtn.title = 'Unlike ' + item.label;
            unlikeBtn.textContent = '💔 Unlike';
            unlikeBtn.addEventListener('click', function () {
                setLiked(item.id, false);
            });

            li.append(playBtn, unlikeBtn);
            frag.appendChild(li);
        }

        listEl.replaceChildren(frag);
        if (emptyEl) {
            if (allLiked.length === 0) {
                emptyEl.hidden = false;
                const titleEl = emptyEl.querySelector('.lh-empty-title');
                const descEl = emptyEl.querySelector('.lh-empty-desc');
                if (titleEl) titleEl.textContent = 'No liked games yet!';
                if (descEl) descEl.textContent = 'Press the Like button inside any game to save your favorites here.';
            } else if (filtered.length === 0) {
                emptyEl.hidden = false;
                const titleEl = emptyEl.querySelector('.lh-empty-title');
                const descEl = emptyEl.querySelector('.lh-empty-desc');
                if (titleEl) titleEl.textContent = 'No matching liked games';
                if (descEl) descEl.textContent = 'Try another search word or clear the search box.';
            } else {
                emptyEl.hidden = true;
            }
        }
    }

    function disarmClearConfirm() {
        clearConfirmArmed = false;
        if (clearConfirmTimer) {
            clearTimeout(clearConfirmTimer);
            clearConfirmTimer = null;
        }
        if (typeof document === 'undefined') return;
        const btn = document.getElementById('btn-clear-history');
        if (btn) {
            btn.classList.remove('is-armed');
            btn.textContent = '🗑️ Clear';
        }
    }

    function handleClearHistoryClick() {
        const items = getHistory();
        if (items.length === 0) return;
        if (!clearConfirmArmed) {
            clearConfirmArmed = true;
            const btn = document.getElementById('btn-clear-history');
            if (btn) {
                btn.classList.add('is-armed');
                btn.textContent = '⚠️ Tap Again to Clear';
            }
            if (clearConfirmTimer) clearTimeout(clearConfirmTimer);
            clearConfirmTimer = setTimeout(disarmClearConfirm, 4500);
            return;
        }
        disarmClearConfirm();
        clearHistory();
    }

    function renderHistoryDialog() {
        if (typeof document === 'undefined') return;
        const listEl = document.getElementById('history-games-list');
        const countEl = document.getElementById('history-dialog-count');
        const emptyEl = document.getElementById('history-games-empty');
        const clearBtn = document.getElementById('btn-clear-history');
        if (!listEl) return;

        const items = getHistory();
        const now = Date.now();
        if (countEl) countEl.textContent = String(items.length);
        if (clearBtn) clearBtn.style.display = items.length > 0 ? '' : 'none';

        const frag = document.createDocumentFragment();
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            const liked = isLiked(item.id);

            const li = document.createElement('li');
            li.className = 'lh-card';

            const playBtn = document.createElement('button');
            playBtn.type = 'button';
            playBtn.className = 'lh-history-play-btn';
            playBtn.addEventListener('click', function () {
                playFromList(item.id, 'history-games-dialog');
            });

            const main = document.createElement('span');
            main.className = 'lh-card-main';

            const nameRow = document.createElement('span');
            nameRow.className = 'lh-card-name';
            nameRow.textContent = item.label;
            if (item.isGm2) {
                const gm2Badge = document.createElement('span');
                gm2Badge.className = 'lh-gm2-tag';
                gm2Badge.textContent = 'GM2';
                nameRow.appendChild(gm2Badge);
            } else if (item.isGm3) {
                const gm3Badge = document.createElement('span');
                gm3Badge.className = 'lh-gm3-tag';
                gm3Badge.textContent = 'GM3';
                nameRow.appendChild(gm3Badge);
            }

            const metaRow = document.createElement('span');
            metaRow.className = 'lh-card-meta';
            const playWord = item.plays === 1 ? '1 play' : (item.plays + ' plays');
            metaRow.textContent = formatPlayedAgo(item.lastPlayedAt, now) + ' • ' + playWord;

            main.append(nameRow, metaRow);

            const playTag = document.createElement('span');
            playTag.className = 'lh-play-tag';
            playTag.textContent = '▶ Play';
            playBtn.append(main, playTag);

            const heartBtn = document.createElement('button');
            heartBtn.type = 'button';
            heartBtn.className = 'lh-heart-btn' + (liked ? ' is-liked' : '');
            heartBtn.setAttribute('aria-pressed', liked ? 'true' : 'false');
            heartBtn.setAttribute('aria-label', 'Like ' + getPlainGameName(item.label));
            heartBtn.title = liked ? ('Unlike ' + item.label) : ('Like ' + item.label);
            heartBtn.appendChild(createHeartSvg());
            heartBtn.addEventListener('click', function () {
                toggleLike(item.id);
            });

            li.append(playBtn, heartBtn);
            frag.appendChild(li);
        }

        listEl.replaceChildren(frag);
        if (emptyEl) emptyEl.hidden = items.length > 0;
    }

    function openLikedDialog() {
        if (typeof document === 'undefined') return;
        rebuildMetaCatalog();
        likedSearchQuery = '';
        const searchEl = document.getElementById('liked-games-search');
        if (searchEl) searchEl.value = '';
        renderLikedDialog();
        const dlg = document.getElementById('liked-games-dialog');
        openModalDialog(dlg);
    }

    function openHistoryDialog() {
        if (typeof document === 'undefined') return;
        rebuildMetaCatalog();
        disarmClearConfirm();
        renderHistoryDialog();
        const dlg = document.getElementById('history-games-dialog');
        openModalDialog(dlg);
    }

    function filterLikedDialog(val) {
        likedSearchQuery = String(val || '');
        renderLikedDialog();
    }

    function syncPickerHeartBadges() {
        if (typeof document === 'undefined') return;
        const map = readLikesMap();
        const items = document.querySelectorAll('#games-picker-dialog .games-picker-item');
        for (let i = 0; i < items.length; i++) {
            const btn = items[i];
            const oc = btn.getAttribute('onclick') || '';
            const m = oc.match(/pickGameFromDialog\('([^']+)'\)/);
            const id = btn.getAttribute('data-game-id') || (m ? m[1] : '');
            if (!id) continue;
            const liked = (map[id] || 0) > 0;
            btn.classList.toggle('is-liked-picker', liked);
        }
    }

    function syncAllUI(poppedGameId, poppedLiked) {
        if (typeof document === 'undefined') return;
        const likedCount = getLikedIds().length;
        const histCount = readHistoryStore().items.length;

        const likedBadge = document.getElementById('liked-games-count-badge');
        if (likedBadge) likedBadge.textContent = String(likedCount);
        const histBadge = document.getElementById('history-games-count-badge');
        if (histBadge) histBadge.textContent = String(histCount);

        const gm2LikedBadge = document.getElementById('gm2-liked-count');
        if (gm2LikedBadge) gm2LikedBadge.textContent = String(likedCount);
        const gm2HistBadge = document.getElementById('gm2-history-count');
        if (gm2HistBadge) gm2HistBadge.textContent = String(histCount);

        const gm3LikedBadge = document.getElementById('gm3-liked-count');
        if (gm3LikedBadge) gm3LikedBadge.textContent = String(likedCount);
        const gm3HistBadge = document.getElementById('gm3-history-count');
        if (gm3HistBadge) gm3HistBadge.textContent = String(histCount);

        const btns = document.querySelectorAll('.game-like-btn[data-like-game-id]');
        for (let i = 0; i < btns.length; i++) {
            const btn = btns[i];
            const rawAttr = btn.getAttribute('data-like-game-id');
            const resolved = resolveGameId(rawAttr);
            const shouldPop = Boolean(poppedLiked && poppedGameId && resolved === poppedGameId);
            updateSingleLikeButton(btn, rawAttr, shouldPop);
        }

        if (pageMode === 'gm2') {
            syncGm2LikeButton(currentGm2Id);
        } else if (pageMode === 'gm3') {
            syncGm3LikeButton(currentGm3Id);
        } else {
            syncPickerHeartBadges();
        }

        const likedDlg = document.getElementById('liked-games-dialog');
        if (likedDlg && likedDlg.open) renderLikedDialog();
        const histDlg = document.getElementById('history-games-dialog');
        if (histDlg && histDlg.open) renderHistoryDialog();
    }

    // -----------------------------------------------------------------
    // Automatic Play Detection (all 203 games in games.html!)
    // -----------------------------------------------------------------
    function getActiveGameIdOnGamesPage() {
        if (typeof document === 'undefined') return '';
        const activePanel = document.querySelector('.game-panel.active[id^="panel-"]');
        if (!activePanel) return '';
        const panelId = activePanel.id.slice('panel-'.length);
        return resolveGameId(panelId);
    }

    function isAnyBlockingModalOpen() {
        if (typeof document === 'undefined') return false;
        if (document.querySelector('dialog[open]')) return true;
        if (document.querySelector('.upgrade-modal.open, .account-modal.open')) return true;
        return false;
    }

    function attachGamesPagePlayDetectors() {
        if (typeof document === 'undefined') return;

        // 1. Wrap ExtraArcadeGames.start(id) for all 114+ extra games
        if (global.ExtraArcadeGames && typeof global.ExtraArcadeGames.start === 'function' && !global.ExtraArcadeGames._lhWrapped) {
            const origStart = global.ExtraArcadeGames.start;
            global.ExtraArcadeGames.start = function (id) {
                recordPlay(id, { explicitStart: true });
                return origStart.apply(this, arguments);
            };
            global.ExtraArcadeGames._lhWrapped = true;
        }

        // 2. Capture-phase pointerdown inside .game-stage-card (catches canvas taps, START buttons, 2048, Simon, Whack, Pairs, Reflex, Blitz, MyGame, etc.)
        const stage = document.querySelector('.game-stage-card');
        if (stage && !stage.dataset.lhPlayBound) {
            stage.dataset.lhPlayBound = '1';
            stage.addEventListener('pointerdown', function (e) {
                const target = e && e.target;
                if (!target || typeof target.closest !== 'function') return;
                const panel = target.closest('.game-panel.active[id^="panel-"]');
                if (!panel) return;
                const panelId = panel.id.slice('panel-'.length);
                if (panelId === 'cinema') return;

                // Ignore utility/chrome controls that do not start or play the game
                if (target.closest('.game-like-btn, .switch-fullscreen-btn, .deck-pause-btn, [id$="-pause"], .switch-power-led-link, .btn-3d-toggle, .btn-2p-toggle, #panel-mega200 .cc-toolbar, dialog')) {
                    return;
                }

                const isStartControl = Boolean(target.closest('.switch-bezel-start-btn, .switch-bezel-restart-btn, .switch-top-start-btn, .switch-top-restart-btn, [id$="-start"], #btn-mygame-play'));
                const isPlaySurface = isStartControl || Boolean(target.closest(
                    'canvas, .runner-joy-btn, .switch-square-btn, .joycon button, .board-2048-stage, .grid-2048, .simon-btn, .simon-grid, .whack-hole, .whack-grid, .pairs-card, .pairs-grid, .memory-card, .reflex-pad, .reflex-stage, .blitz-btn, .pizza-tray-bar, .pvz-seed-bar, .cc-hotbar, .mobile-controls, #mygame-cmd-run, #bestdrawing-star-ranker, .switch-screen-unit button, .hopper-direct-stage button'
                ));
                if (!isPlaySurface) return;

                const resolved = resolveGameId(panelId);
                if (resolved) {
                    recordPlay(resolved, { explicitStart: isStartControl });
                }
            }, true);
        }

        // 3. Keyboard gameplay detection (WASD / Arrows / Space / Enter inside active game)
        if (!global._lhKeyPlayBound) {
            global._lhKeyPlayBound = true;
            global.addEventListener('keydown', function (e) {
                if (!e || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
                if (isAnyBlockingModalOpen()) return;
                const t = e.target;
                const tag = t && t.tagName ? t.tagName.toUpperCase() : '';
                if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
                if (t && typeof t.closest === 'function' && t.closest('.game-tabs-shell, .arcade-nav, .arcade-audio-strip, .game-like-btn, .switch-fullscreen-btn, dialog')) {
                    return;
                }
                const playCodes = ['Space', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'];
                if (!playCodes.includes(e.code)) return;
                const activeId = getActiveGameIdOnGamesPage();
                if (activeId) {
                    recordPlay(activeId, { explicitStart: e.code === 'Space' || e.code === 'Enter' });
                }
            }, true);
        }
    }

    function applyInitialQueryGame() {
        try {
            if (typeof global.location === 'undefined' || !global.location.search) return;
            const params = new URLSearchParams(global.location.search);
            const target = String(params.get('game') || '').trim();
            if (!target) return;
            if (pageMode === 'gm2') {
                const subId = target.replace(/^gm2:/, '');
                if (global.GameMode2 && typeof global.GameMode2.selectGame === 'function' && global.GameMode2.games && global.GameMode2.games.includes(subId)) {
                    global.GameMode2.selectGame(subId, false);
                }
            } else if (pageMode === 'gm3') {
                const subId = target.replace(/^gm3:/, '');
                if (global.GameMode3 && typeof global.GameMode3.selectGame === 'function' && global.GameMode3.games && global.GameMode3.games.includes(subId)) {
                    global.GameMode3.selectGame(subId, false);
                }
            } else if (typeof global.switchGame === 'function') {
                const hasPanel = Boolean(document.getElementById('panel-' + target));
                const hasMega = Boolean(global.MegaArcade200 && typeof global.MegaArcade200.has === 'function' && global.MegaArcade200.has(target)) || (Array.isArray(global.MEGA_200_GAMES) && global.MEGA_200_GAMES.some((g) => g.id === target));
                if (hasPanel || hasMega) {
                    global.switchGame(target);
                }
            }
        } catch (_) {}
    }

    function initGamesPage() {
        pageMode = 'games';
        ensureStyles();
        rebuildMetaCatalog();
        mountAllGameLikeButtons();
        attachGamesPagePlayDetectors();

        const likedDlg = document.getElementById('liked-games-dialog');
        const histDlg = document.getElementById('history-games-dialog');
        if (likedDlg) attachDialogBehavior(likedDlg);
        if (histDlg) attachDialogBehavior(histDlg);

        const clearBtn = document.getElementById('btn-clear-history');
        if (clearBtn && !clearBtn.dataset.lhBound) {
            clearBtn.dataset.lhBound = '1';
            clearBtn.addEventListener('click', handleClearHistoryClick);
        }

        if (!initialized) {
            initialized = true;
            if (typeof global.addEventListener === 'function') {
                global.addEventListener('storage', function (e) {
                    if (!e || !e.key || e.key === LIKES_KEY || e.key === HISTORY_KEY) {
                        syncAllUI();
                    }
                });
            }
        }

        syncAllUI();
        applyInitialQueryGame();
    }

    function initGameMode2Page(initialGameId) {
        pageMode = 'gm2';
        if (initialGameId) currentGm2Id = String(initialGameId).replace(/^gm2:/, '');
        ensureStyles();
        rebuildMetaCatalog();

        const likeBtn = document.getElementById('gm2-like-btn');
        if (likeBtn && !likeBtn.dataset.lhBound) {
            likeBtn.dataset.lhBound = '1';
            likeBtn.replaceChildren(createHeartSvg());
            const txt = document.createElement('span');
            txt.className = 'like-btn-text';
            txt.textContent = 'Like';
            likeBtn.appendChild(txt);
            likeBtn.addEventListener('click', function () {
                toggleLike('gm2:' + currentGm2Id);
            });
        }

        const likedBtn = document.getElementById('gm2-liked-btn');
        if (likedBtn && !likedBtn.dataset.lhBound) {
            likedBtn.dataset.lhBound = '1';
            likedBtn.addEventListener('click', openLikedDialog);
        }
        const histBtn = document.getElementById('gm2-history-btn');
        if (histBtn && !histBtn.dataset.lhBound) {
            histBtn.dataset.lhBound = '1';
            histBtn.addEventListener('click', openHistoryDialog);
        }
        const clearBtn = document.getElementById('btn-clear-history');
        if (clearBtn && !clearBtn.dataset.lhBound) {
            clearBtn.dataset.lhBound = '1';
            clearBtn.addEventListener('click', handleClearHistoryClick);
        }

        const likedDlg = document.getElementById('liked-games-dialog');
        const histDlg = document.getElementById('history-games-dialog');
        if (likedDlg) attachDialogBehavior(likedDlg);
        if (histDlg) attachDialogBehavior(histDlg);

        if (!initialized) {
            initialized = true;
            if (typeof global.addEventListener === 'function') {
                global.addEventListener('storage', function (e) {
                    if (!e || !e.key || e.key === LIKES_KEY || e.key === HISTORY_KEY) {
                        syncAllUI();
                    }
                });
            }
        }

        syncGm2LikeButton(currentGm2Id);
        syncAllUI();
        applyInitialQueryGame();
    }

    function initGameMode3Page(initialGameId) {
        pageMode = 'gm3';
        if (initialGameId) currentGm3Id = String(initialGameId).replace(/^gm3:/, '');
        ensureStyles();
        rebuildMetaCatalog();

        const likeBtn = document.getElementById('gm3-like-btn');
        if (likeBtn && !likeBtn.dataset.lhBound) {
            likeBtn.dataset.lhBound = '1';
            likeBtn.replaceChildren(createHeartSvg());
            const txt = document.createElement('span');
            txt.className = 'like-btn-text';
            txt.textContent = 'Like';
            likeBtn.appendChild(txt);
            likeBtn.addEventListener('click', function () {
                toggleLike('gm3:' + currentGm3Id);
            });
        }

        const likedBtn = document.getElementById('gm3-liked-btn');
        if (likedBtn && !likedBtn.dataset.lhBound) {
            likedBtn.dataset.lhBound = '1';
            likedBtn.addEventListener('click', openLikedDialog);
        }
        const histBtn = document.getElementById('gm3-history-btn');
        if (histBtn && !histBtn.dataset.lhBound) {
            histBtn.dataset.lhBound = '1';
            histBtn.addEventListener('click', openHistoryDialog);
        }
        const clearBtn = document.getElementById('btn-clear-history');
        if (clearBtn && !clearBtn.dataset.lhBound) {
            clearBtn.dataset.lhBound = '1';
            clearBtn.addEventListener('click', handleClearHistoryClick);
        }

        const likedDlg = document.getElementById('liked-games-dialog');
        const histDlg = document.getElementById('history-games-dialog');
        if (likedDlg) attachDialogBehavior(likedDlg);
        if (histDlg) attachDialogBehavior(histDlg);

        if (!initialized) {
            initialized = true;
            if (typeof global.addEventListener === 'function') {
                global.addEventListener('storage', function (e) {
                    if (!e || !e.key || e.key === LIKES_KEY || e.key === HISTORY_KEY) {
                        syncAllUI();
                    }
                });
            }
        }

        syncGm3LikeButton(currentGm3Id);
        syncAllUI();
        applyInitialQueryGame();
    }

    global.CubeLikesHistory = {
        LIKES_KEY: LIKES_KEY,
        HISTORY_KEY: HISTORY_KEY,
        isLiked: isLiked,
        setLiked: setLiked,
        toggleLike: toggleLike,
        getLikedIds: getLikedIds,
        getLikedItems: getLikedItems,
        recordPlay: recordPlay,
        getHistory: getHistory,
        clearHistory: clearHistory,
        formatPlayedAgo: formatPlayedAgo,
        getGameMeta: getGameMeta,
        mountAllGameLikeButtons: mountAllGameLikeButtons,
        syncMegaLikeButton: syncMegaLikeButton,
        syncGm2LikeButton: syncGm2LikeButton,
        syncGm3LikeButton: syncGm3LikeButton,
        syncAllUI: syncAllUI,
        openLikedDialog: openLikedDialog,
        openHistoryDialog: openHistoryDialog,
        filterLikedDialog: filterLikedDialog,
        playFromList: playFromList,
        initGamesPage: initGamesPage,
        initGameMode2Page: initGameMode2Page,
        initGameMode3Page: initGameMode3Page
    };

    // Convenience global handlers matching existing games.html onclick style
    global.openLikedGamesDialog = openLikedDialog;
    global.openHistoryGamesDialog = openHistoryDialog;
    global.filterLikedGamesDialog = filterLikedDialog;
})(typeof window !== 'undefined' ? window : globalThis);
