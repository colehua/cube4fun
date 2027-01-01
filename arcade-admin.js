/* ============================================================================
   CUBE4FUN ADMIN LOGIN, COIN EDITOR & PASSWORD MANAGER (arcade-admin.js)
   - One admin password for the whole site: games, comments, blog, news and timer.
     The password itself stands nowhere, only a salted PBKDF2 hash of it (600,000 rounds, so guessing is slow)
   - Unlocked Admin Panel lets you set coins to ANY whole number, there is no limit
     and syncs immediately across Game Mode 1, Game Mode 2, Rocket Vault, & Cloud
   - Built-in "Change Admin Password" button & form (persists locally + cloud sync)
   - Uses native <dialog closedby="any"> + accessible <form> patterns
   ============================================================================ */
(function () {
    'use strict';

    const ADMIN_PW_STORAGE_KEY = 'cube_arcade_admin_pw_hash';
    const ADMIN_PW_DEVICE_KEY = 'cube_arcade_admin_pw_hash_device';
    const ADMIN_SESSION_KEY = 'cube_admin_unlocked_v2';
    const LOGIN_FLAG = 'cube4fun_admin_logged_in', LOGIN_STAMP = 'cube4fun_admin_stamp'; // the login of the pages (comments, blog, news, timer)
    const COINS_KEY = 'cube_arcade_coins';
    const DEFAULT_RECORD = { v: 2, salt: 'c4f_adm_b348c3bbccce0d0c672c6a195fefbf9e', hash: '8457823e692342c4c84a2641344ee5daec94c9c40bbc46dbe59e09097460f527', updatedAt: 1798828550119 };
    const SLOW_ROUNDS = 600000;
    const HASH_ROUNDS = 400; // records of older versions

    // Fallback pure-JS SHA-256 (identical to arcade-accounts.js) in case loaded standalone
    function fallbackSha256Hex(message) {
        if (typeof window !== 'undefined' && window.CubeAccounts && typeof window.CubeAccounts.sha256Hex === 'function') {
            return window.CubeAccounts.sha256Hex(message);
        }
        const utf8 = unescape(encodeURIComponent(String(message || '')));
        const bytes = [];
        for (let i = 0; i < utf8.length; i++) bytes.push(utf8.charCodeAt(i));
        const bitLen = bytes.length * 8;
        bytes.push(0x80);
        while ((bytes.length % 64) !== 56) bytes.push(0);
        const hi = Math.floor(bitLen / 0x100000000);
        const lo = bitLen >>> 0;
        bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
        bytes.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
        const K = [
            0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
            0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
            0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
            0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
            0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
            0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
            0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
            0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
        ];
        let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
        let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
        const w = new Array(64);
        for (let off = 0; off < bytes.length; off += 64) {
            for (let i = 0; i < 16; i++) {
                w[i] = ((bytes[off + i * 4] << 24) | (bytes[off + i * 4 + 1] << 16) | (bytes[off + i * 4 + 2] << 8) | bytes[off + i * 4 + 3]) >>> 0;
            }
            for (let i = 16; i < 64; i++) {
                const s0 = (((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3)) >>> 0;
                const s1 = (((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10)) >>> 0;
                w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
            }
            let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
            for (let i = 0; i < 64; i++) {
                const S1 = (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) >>> 0;
                const ch = ((e & f) ^ ((~e) & g)) >>> 0;
                const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
                const S0 = (((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) >>> 0;
                const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
                const t2 = (S0 + maj) >>> 0;
                h = g; g = f; f = e; e = (d + t1) >>> 0;
                d = c; c = b; b = a; a = (t1 + t2) >>> 0;
            }
            h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
            h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
        }
        return [h0, h1, h2, h3, h4, h5, h6, h7].map(n => n.toString(16).padStart(8, '0')).join('');
    }

    function hashAdminPassword(password, salt) {
        const cleanPw = String(password || '').trim();
        const cleanSalt = String(salt || '');
        let digest = fallbackSha256Hex('cube4fun_admin_v1|' + cleanSalt + '|' + cleanPw);
        for (let i = 0; i < HASH_ROUNDS; i++) {
            digest = fallbackSha256Hex(digest + '|' + cleanSalt + '|' + i);
        }
        return digest;
    }

    async function slowHash(password, salt) {
        const sub = window.crypto && window.crypto.subtle;
        if (!sub) throw new Error('This page has no safe connection');
        const bytes = (t) => new TextEncoder().encode(t), key = await sub.importKey('raw', bytes(String(password || '').trim()), 'PBKDF2', false, ['deriveBits']);
        const bits = await sub.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes('cube4fun_admin_v2|' + salt), iterations: SLOW_ROUNDS }, key, 256);
        return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('');
    }

    function safeEqual(a, b) {
        if (window.CubeAccounts && typeof window.CubeAccounts.constantTimeEqual === 'function') {
            return window.CubeAccounts.constantTimeEqual(a, b);
        }
        const sa = String(a || '');
        const sb = String(b || '');
        if (sa.length !== sb.length) return false;
        let diff = 0;
        for (let i = 0; i < sa.length; i++) diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
        return diff === 0;
    }

    function randomSalt() {
        const arr = new Uint8Array(12);
        if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
            window.crypto.getRandomValues(arr);
        } else {
            for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
        }
        return 'c4f_adm_' + Array.from(arr, b => b.toString(16).padStart(2, '0')).join('');
    }

    function parseRecord(raw) {
        try {
            const parsed = raw ? JSON.parse(raw) : null;
            if (parsed && typeof parsed.salt === 'string' && typeof parsed.hash === 'string' && parsed.hash.length === 64) {
                return parsed;
            }
        } catch (_) {}
        return null;
    }

    function getActivePasswordRecord() {
        const accRec = parseRecord(localStorage.getItem(ADMIN_PW_STORAGE_KEY));
        const devRec = parseRecord(localStorage.getItem(ADMIN_PW_DEVICE_KEY));
        // The newest password counts: a password that was saved before this one is over
        return [accRec, devRec].reduce((best, rec) => (rec && Number(rec.updatedAt || 0) > Number(best.updatedAt || 0) ? rec : best), DEFAULT_RECORD);
    }

    async function verifyAdminPassword(candidate) {
        const clean = String(candidate || '').trim();
        if (!clean) return false;
        const rec = getActivePasswordRecord();
        const attempt = rec.v === 2 ? await slowHash(clean, rec.salt) : hashAdminPassword(clean, rec.salt);
        return safeEqual(attempt, rec.hash);
    }

    // The login of the pages: it ends when the password changes
    const loginStamp = () => getActivePasswordRecord().hash.slice(0, 20);
    function rememberLogin() { localStorage.setItem(LOGIN_FLAG, 'true'); localStorage.setItem(LOGIN_STAMP, loginStamp()); }
    function forgetLogin() { localStorage.removeItem(LOGIN_FLAG); localStorage.removeItem(LOGIN_STAMP); }
    function isLoggedIn() { try { return localStorage.getItem(LOGIN_FLAG) === 'true' && localStorage.getItem(LOGIN_STAMP) === loginStamp(); } catch (_) { return false; } }

    async function saveNewAdminPassword(newPassword) {
        const clean = String(newPassword || '').trim();
        if (!clean) return false;
        const salt = randomSalt();
        const hash = await slowHash(clean, salt);
        const recJson = JSON.stringify({ v: 2, salt, hash, updatedAt: Math.max(Date.now(), DEFAULT_RECORD.updatedAt + 1) });
        localStorage.setItem(ADMIN_PW_STORAGE_KEY, recJson);
        localStorage.setItem(ADMIN_PW_DEVICE_KEY, recJson);
        if (window.CubePlatform && typeof window.CubePlatform.mirrorToNativePrefs === 'function') {
            window.CubePlatform.mirrorToNativePrefs(ADMIN_PW_STORAGE_KEY, recJson);
        }
        if (window.CubeAccounts && typeof window.CubeAccounts.setAdminPasswordRecord === 'function') {
            await window.CubeAccounts.setAdminPasswordRecord(recJson);
        }
        return true;
    }

    function isUnlocked() {
        try {
            return sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
        } catch (_) {
            return false;
        }
    }

    function setUnlocked(flag) {
        try {
            if (flag) sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
            else sessionStorage.removeItem(ADMIN_SESSION_KEY);
        } catch (_) {}
    }

    function readCurrentCoins() {
        return window.CubeCoins.digits(localStorage.getItem(COINS_KEY)) || '100';
    }

    // Any whole number, as long as you like. Spaces, commas and points between the digits are fine.
    function parseCoinsInput(raw) {
        const cleaned = String(raw || '').replace(/[\s,._'’]/g, '');
        return /^\d+$/.test(cleaned) && cleaned.length <= window.CubeCoins.MOST_DIGITS ? window.CubeCoins.digits(cleaned) : null;
    }

    async function applyExactCoins(amount) {
        const clean = window.CubeCoins.digits(amount) || '0';
        if (window.CubeAccounts && typeof window.CubeAccounts.setExactCoinsAdmin === 'function') {
            await window.CubeAccounts.setExactCoinsAdmin(clean);
        } else {
            localStorage.setItem(COINS_KEY, clean);
            if (window.CubePlatform && typeof window.CubePlatform.mirrorToNativePrefs === 'function') {
                window.CubePlatform.mirrorToNativePrefs(COINS_KEY, clean);
            }
        }
        // Immediately refresh every page's coin displays without reload
        try { if (typeof window.renderArcadeCoinDisplays === 'function') window.renderArcadeCoinDisplays(); } catch (_) {}
        try { if (typeof window.syncWalletUI === 'function') window.syncWalletUI(); } catch (_) {}
        try {
            const gm2Val = document.getElementById('gm2-coins-val');
            if (gm2Val) gm2Val.textContent = window.CubeCoins.show(clean);
        } catch (_) {}
        try {
            window.dispatchEvent(new CustomEvent('cube-admin-coins-changed', { detail: { coins: clean } }));
        } catch (_) {}
        if (window.CubePlatform && typeof window.CubePlatform.haptic === 'function') {
            window.CubePlatform.haptic('success');
        }
        return clean;
    }

    let stylesInjected = false;
    function injectStyles() {
        if (stylesInjected) return;
        stylesInjected = true;
        const st = document.createElement('style');
        st.id = 'cube-admin-styles';
        st.textContent = `
            dialog.cube-admin-dialog:modal {
                overscroll-behavior: contain;
            }
            dialog.cube-admin-dialog::backdrop {
                background: rgba(2, 6, 23, 0.78);
                backdrop-filter: blur(8px);
                -webkit-backdrop-filter: blur(8px);
                overflow: hidden;
                overscroll-behavior: contain;
            }
            dialog.cube-admin-dialog {
                width: min(460px, 94vw);
                max-height: 90dvh;
                padding: 0;
                border: 1.5px solid rgba(56, 189, 248, 0.4);
                border-radius: 24px;
                background: linear-gradient(160deg, #0c1428 0%, #090f1f 100%);
                color: #f8fafc;
                box-shadow: 0 28px 70px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(255, 255, 255, 0.08) inset;
                font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Outfit", "Segoe UI", sans-serif;
                overflow-y: auto;
            }
            dialog.cube-admin-dialog[open] {
                display: block;
            }
            .c4f-adm-wrap {
                padding: 20px 22px 22px;
            }
            .c4f-adm-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
                padding-bottom: 12px;
                border-bottom: 1px solid rgba(255, 255, 255, 0.1);
                margin-bottom: 16px;
            }
            .c4f-adm-title {
                margin: 0;
                font-size: 1.25rem;
                font-weight: 800;
                letter-spacing: -0.015em;
                color: #ffffff;
                display: flex;
                align-items: center;
                gap: 8px;
            }
            .c4f-adm-close {
                width: 40px;
                height: 40px;
                border-radius: 50%;
                border: 1px solid rgba(255, 255, 255, 0.18);
                background: rgba(255, 255, 255, 0.08);
                color: #f8fafc;
                font-size: 1.1rem;
                font-weight: 800;
                cursor: pointer;
                flex-shrink: 0;
            }
            .c4f-adm-close:hover,
            .c4f-adm-close:focus-visible {
                background: rgba(255, 255, 255, 0.18);
                outline: 2.5px solid #fde047;
                outline-offset: 2px;
            }
            .c4f-adm-field {
                display: flex;
                flex-direction: column;
                gap: 6px;
                margin-block-end: 16px;
            }
            .c4f-adm-label-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
            }
            .c4f-adm-field label {
                font-size: 0.92rem;
                font-weight: 700;
                color: #e2e8f0;
            }
            .c4f-adm-input {
                width: 100%;
                min-height: 48px;
                padding: 10px 14px;
                border-radius: 14px;
                border: 1.5px solid rgba(148, 163, 184, 0.42);
                background: rgba(15, 23, 42, 0.92);
                color: #ffffff;
                font: inherit;
                font-size: max(1rem, 1em);
                box-sizing: border-box;
                user-select: text;
                -webkit-user-select: text;
            }
            .c4f-adm-input:focus-visible {
                outline: 3px solid #fde047;
                outline-offset: 2px;
                border-color: #38bdf8;
            }
            .c4f-adm-input[aria-invalid="true"] {
                border-color: #fb7185;
                box-shadow: 0 0 0 2px rgba(244, 63, 94, 0.25);
            }
            .c4f-adm-eye {
                min-height: 34px;
                padding: 4px 10px;
                border-radius: 999px;
                border: 1px solid rgba(255, 255, 255, 0.18);
                background: rgba(255, 255, 255, 0.08);
                color: #cbd5e1;
                font: inherit;
                font-size: 0.8rem;
                font-weight: 700;
                cursor: pointer;
            }
            .c4f-adm-eye:focus-visible {
                outline: 2.5px solid #fde047;
                outline-offset: 2px;
            }
            .c4f-adm-btn {
                width: 100%;
                min-height: 48px;
                padding: 11px 16px;
                border-radius: 14px;
                border: none;
                background: linear-gradient(135deg, #22c55e, #0ea5e9);
                color: #ffffff;
                font: inherit;
                font-size: 1rem;
                font-weight: 800;
                cursor: pointer;
                box-shadow: 0 8px 22px rgba(14, 165, 233, 0.32);
            }
            .c4f-adm-btn:hover { filter: brightness(1.08); }
            .c4f-adm-btn:focus-visible { outline: 3px solid #fde047; outline-offset: 2px; }
            .c4f-adm-btn-sec {
                min-height: 44px;
                padding: 9px 14px;
                border-radius: 12px;
                border: 1px solid rgba(255, 255, 255, 0.18);
                background: rgba(255, 255, 255, 0.08);
                color: #e2e8f0;
                font: inherit;
                font-size: 0.9rem;
                font-weight: 700;
                cursor: pointer;
            }
            .c4f-adm-btn-sec:hover { background: rgba(255, 255, 255, 0.16); }
            .c4f-adm-btn-sec:focus-visible { outline: 2.5px solid #fde047; outline-offset: 2px; }
            .c4f-adm-status {
                min-height: 22px;
                font-size: 0.88rem;
                font-weight: 700;
                margin: 8px 0 12px;
                color: #cbd5e1;
            }
            .c4f-adm-status { overflow-wrap: anywhere; }
            .c4f-adm-status.err { color: #fda4af; }
            .c4f-adm-status.ok { color: #86efac; }
            .c4f-adm-banner {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                padding: 10px 12px;
                border-radius: 14px;
                background: rgba(34, 197, 94, 0.14);
                border: 1px solid rgba(74, 222, 128, 0.38);
                margin-bottom: 14px;
            }
            .c4f-adm-banner-text {
                font-size: 0.9rem;
                font-weight: 800;
                color: #86efac;
            }
            .c4f-adm-current {
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 4px 12px;
                padding: 12px 14px;
                border-radius: 14px;
                background: rgba(251, 191, 36, 0.12);
                border: 1px solid rgba(251, 191, 36, 0.35);
                margin-bottom: 14px;
            }
            .c4f-adm-current .lbl { font-size: 0.84rem; color: #fde68a; font-weight: 700; }
            .c4f-adm-current .val { font-size: 1.3rem; color: #fef08a; font-weight: 900; font-variant-numeric: tabular-nums; min-width: 0; margin-left: auto; text-align: right; overflow-wrap: anywhere; }
            .c4f-adm-presets {
                display: flex;
                flex-wrap: wrap;
                gap: 7px;
                margin: 0 0 14px;
            }
            .c4f-adm-chip {
                min-height: 38px;
                padding: 6px 11px;
                border-radius: 999px;
                border: 1px solid rgba(56, 189, 248, 0.38);
                background: rgba(56, 189, 248, 0.12);
                color: #bae6fd;
                font: inherit;
                font-size: 0.82rem;
                font-weight: 800;
                cursor: pointer;
            }
            .c4f-adm-chip:hover { background: rgba(56, 189, 248, 0.24); }
            .c4f-adm-chip:focus-visible { outline: 2.5px solid #fde047; outline-offset: 2px; }
            .c4f-adm-divider {
                border: 0;
                border-top: 1px solid rgba(255, 255, 255, 0.1);
                margin: 16px 0;
            }
            .c4f-adm-row {
                display: flex;
                gap: 8px;
                flex-wrap: wrap;
            }
            .c4f-adm-row > button { flex: 1; }
            .c4f-adm-vh {
                position: absolute;
                clip-path: inset(50%);
                overflow: hidden;
                width: 1px;
                height: 1px;
                margin: -1px;
                padding: 0;
                border: 0;
                white-space: nowrap;
            }
            .c4f-adm-subcard {
                margin-top: 12px;
                padding: 14px;
                border-radius: 16px;
                background: rgba(15, 23, 42, 0.72);
                border: 1px solid rgba(167, 139, 250, 0.36);
            }
            .c4f-adm-hint {
                font-size: 0.82rem;
                color: #94a3b8;
                margin: 0;
            }
            dialog.cube-admin-dialog [hidden] { display: none !important; }
        `;
        document.head.appendChild(st);
    }

    let dialogEl = null;

    function buildDialog() {
        if (dialogEl) return dialogEl;
        injectStyles();

        const dlg = document.createElement('dialog');
        dlg.id = 'cube-admin-dialog';
        dlg.className = 'cube-admin-dialog';
        dlg.setAttribute('closedby', 'any');
        dlg.setAttribute('aria-labelledby', 'cube-admin-title');

        dlg.innerHTML = `
            <div class="c4f-adm-wrap">
                <div class="c4f-adm-header">
                    <h1 id="cube-admin-title" class="c4f-adm-title">🔐 Admin Coin Control</h1>
                    <form method="dialog" style="margin:0;">
                        <button type="submit" value="close" class="c4f-adm-close" aria-label="Close Admin dialog">✕</button>
                    </form>
                </div>

                <!-- LOGIN VIEW -->
                <div id="cube-admin-login-view">
                    <form id="cube-admin-login-form" method="post" novalidate>
                        <input type="text" name="username" value="cube4fun-admin" autocomplete="username" class="c4f-adm-vh" tabindex="-1" aria-hidden="true" readonly>
                        <div class="c4f-adm-field">
                            <div class="c4f-adm-label-row">
                                <label for="cube-admin-pw-input">Admin Password</label>
                                <button type="button" id="cube-admin-pw-toggle" class="c4f-adm-eye" aria-pressed="false" aria-label="Show admin password" aria-describedby="cube-admin-pw-warn">👁️ Show</button>
                            </div>
                            <span id="cube-admin-pw-warn" class="c4f-adm-vh">Warning: this displays the password on screen.</span>
                            <input id="cube-admin-pw-input" name="admin_password" type="password" class="c4f-adm-input" autocomplete="current-password" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="done" aria-describedby="cube-admin-login-msg" required autofocus>
                            <p class="c4f-adm-hint">Enter the Admin Password to unlock unlimited coin editing and password settings.</p>
                        </div>
                        <div id="cube-admin-login-msg" class="c4f-adm-status" role="status" aria-live="polite"></div>
                        <button type="submit" class="c4f-adm-btn">🔓 Unlock Admin Panel</button>
                    </form>
                </div>

                <!-- UNLOCKED ADMIN PANEL -->
                <div id="cube-admin-unlocked-view" hidden>
                    <div class="c4f-adm-banner">
                        <span class="c4f-adm-banner-text">🔓 Admin Mode Unlocked</span>
                        <button type="button" id="cube-admin-lock-btn" class="c4f-adm-btn-sec" style="min-height:36px;padding:5px 12px;font-size:0.82rem;">🔒 Lock</button>
                    </div>

                    <div class="c4f-adm-current">
                        <span class="lbl">Current Account Coins</span>
                        <span class="val" id="cube-admin-current-coins">💰 100</span>
                    </div>

                    <form id="cube-admin-coins-form" method="post" novalidate>
                        <div class="c4f-adm-field">
                            <label for="cube-admin-coins-input">Set Coins to Any Number (no limit!)</label>
                            <input id="cube-admin-coins-input" name="admin_coins" type="text" inputmode="numeric" class="c4f-adm-input" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="done" placeholder="Example: 50000" aria-describedby="cube-admin-coins-msg" required>
                        </div>

                        <div class="c4f-adm-presets" role="group" aria-label="Quick coin presets">
                            <button type="button" class="c4f-adm-chip" data-add="1000">+1,000</button>
                            <button type="button" class="c4f-adm-chip" data-add="10000">+10,000</button>
                            <button type="button" class="c4f-adm-chip" data-add="100000">+100,000</button>
                            <button type="button" class="c4f-adm-chip" data-set="1000000">1,000,000</button>
                            <button type="button" class="c4f-adm-chip" data-set="1000000000000">1 trillion</button>
                            <button type="button" class="c4f-adm-chip" data-set="0">Set 0</button>
                        </div>

                        <div id="cube-admin-coins-msg" class="c4f-adm-status" role="status" aria-live="polite"></div>
                        <button type="submit" class="c4f-adm-btn">✅ Set Coins Now</button>
                    </form>

                    <hr class="c4f-adm-divider">

                    <button type="button" id="cube-admin-changepw-toggle" class="c4f-adm-btn-sec" style="width:100%;" aria-expanded="false" aria-controls="cube-admin-changepw-panel">🔑 Change Admin Password</button>

                    <div id="cube-admin-changepw-panel" class="c4f-adm-subcard" hidden>
                        <form id="cube-admin-changepw-form" method="post" novalidate>
                            <input type="text" name="username" value="cube4fun-admin" autocomplete="username" class="c4f-adm-vh" tabindex="-1" aria-hidden="true" readonly>
                            <div class="c4f-adm-field">
                                <div class="c4f-adm-label-row">
                                    <label for="cube-admin-newpw">New Admin Password</label>
                                    <button type="button" id="cube-admin-newpw-toggle" class="c4f-adm-eye" aria-pressed="false" aria-label="Show new password">👁️ Show</button>
                                </div>
                                <input id="cube-admin-newpw" name="new_admin_password" type="password" class="c4f-adm-input" autocomplete="new-password" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="next" aria-describedby="cube-admin-changepw-msg" required>
                            </div>
                            <div class="c4f-adm-field">
                                <label for="cube-admin-confirmpw">Confirm New Password</label>
                                <input id="cube-admin-confirmpw" name="confirm_admin_password" type="password" class="c4f-adm-input" autocomplete="new-password" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="done" aria-describedby="cube-admin-changepw-msg" required>
                            </div>
                            <div id="cube-admin-changepw-msg" class="c4f-adm-status" role="status" aria-live="polite"></div>
                            <div class="c4f-adm-row">
                                <button type="button" id="cube-admin-changepw-cancel" class="c4f-adm-btn-sec">Cancel</button>
                                <button type="submit" class="c4f-adm-btn" style="background:linear-gradient(135deg,#8b5cf6,#ec4899);">💾 Save Password</button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(dlg);
        dialogEl = dlg;

        // Feature-detected Safari light-dismiss fallback (modern-web-guidance: dialog)
        if (typeof HTMLDialogElement === 'undefined' || !('closedBy' in HTMLDialogElement.prototype)) {
            const outside = (e) => {
                const r = dlg.getBoundingClientRect();
                return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
            };
            let pressedOutside = false;
            dlg.addEventListener('pointerdown', (e) => { pressedOutside = outside(e); });
            dlg.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e)) dlg.close(); });
        }

        dlg.addEventListener('close', () => {
            dlg.returnValue = '';
        });

        const loginView = dlg.querySelector('#cube-admin-login-view');
        const unlockedView = dlg.querySelector('#cube-admin-unlocked-view');
        const loginForm = dlg.querySelector('#cube-admin-login-form');
        const pwInput = dlg.querySelector('#cube-admin-pw-input');
        const pwToggle = dlg.querySelector('#cube-admin-pw-toggle');
        const loginMsg = dlg.querySelector('#cube-admin-login-msg');
        const lockBtn = dlg.querySelector('#cube-admin-lock-btn');
        const curCoinsEl = dlg.querySelector('#cube-admin-current-coins');
        const coinsForm = dlg.querySelector('#cube-admin-coins-form');
        const coinsInput = dlg.querySelector('#cube-admin-coins-input');
        const coinsMsg = dlg.querySelector('#cube-admin-coins-msg');
        const changePwToggle = dlg.querySelector('#cube-admin-changepw-toggle');
        const changePwPanel = dlg.querySelector('#cube-admin-changepw-panel');
        const changePwForm = dlg.querySelector('#cube-admin-changepw-form');
        const newPwInput = dlg.querySelector('#cube-admin-newpw');
        const confirmPwInput = dlg.querySelector('#cube-admin-confirmpw');
        const newPwToggle = dlg.querySelector('#cube-admin-newpw-toggle');
        const changePwMsg = dlg.querySelector('#cube-admin-changepw-msg');
        const changePwCancel = dlg.querySelector('#cube-admin-changepw-cancel');

        function setMsg(el, text, cls) {
            el.textContent = text || '';
            el.className = 'c4f-adm-status' + (cls ? ' ' + cls : '');
        }

        function refreshCoinsReadout() {
            const c = readCurrentCoins();
            curCoinsEl.textContent = '💰 ' + window.CubeCoins.full(c);
        }

        function syncViews() {
            const open = isUnlocked();
            loginView.hidden = open;
            unlockedView.hidden = !open;
            if (open) {
                refreshCoinsReadout();
                coinsInput.value = String(readCurrentCoins());
                setMsg(coinsMsg, '', '');
            } else {
                pwInput.value = '';
                pwInput.removeAttribute('aria-invalid');
                setMsg(loginMsg, '', '');
                changePwPanel.hidden = true;
                changePwToggle.setAttribute('aria-expanded', 'false');
            }
        }

        pwToggle.addEventListener('click', () => {
            const show = pwInput.type === 'password';
            pwInput.type = show ? 'text' : 'password';
            pwToggle.setAttribute('aria-pressed', show ? 'true' : 'false');
            pwToggle.textContent = show ? '🙈 Hide' : '👁️ Show';
        });

        newPwToggle.addEventListener('click', () => {
            const show = newPwInput.type === 'password';
            newPwInput.type = show ? 'text' : 'password';
            confirmPwInput.type = show ? 'text' : 'password';
            newPwToggle.setAttribute('aria-pressed', show ? 'true' : 'false');
            newPwToggle.textContent = show ? '🙈 Hide' : '👁️ Show';
        });

        pwInput.addEventListener('input', () => {
            pwInput.removeAttribute('aria-invalid');
            if (loginMsg.classList.contains('err')) setMsg(loginMsg, '', '');
        });

        coinsInput.addEventListener('input', () => {
            coinsInput.removeAttribute('aria-invalid');
            if (coinsMsg.classList.contains('err')) setMsg(coinsMsg, '', '');
        });

        [newPwInput, confirmPwInput].forEach((inp) => {
            inp.addEventListener('input', () => {
                inp.removeAttribute('aria-invalid');
                if (changePwMsg.classList.contains('err')) setMsg(changePwMsg, '', '');
            });
        });

        // Login submission
        let checking = false;
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (checking) return;
            checking = true; setMsg(loginMsg, '⏳ One moment...', '');
            let right = false, trouble = '';
            try { right = await verifyAdminPassword(pwInput.value); } catch (err) { trouble = '❌ ' + err.message + '. Open the website with https.'; }
            checking = false;
            if (right) {
                setUnlocked(true);
                if (window.CubePlatform && typeof window.CubePlatform.haptic === 'function') {
                    window.CubePlatform.haptic('success');
                }
                syncViews();
                coinsInput.focus();
                coinsInput.select();
            } else {
                pwInput.setAttribute('aria-invalid', 'true');
                setMsg(loginMsg, trouble || '❌ Incorrect Admin Password. Please try again.', 'err');
                if (window.CubePlatform && typeof window.CubePlatform.haptic === 'function') {
                    window.CubePlatform.haptic('error');
                }
                pwInput.focus();
                pwInput.select();
            }
        });

        // Lock / Log out
        lockBtn.addEventListener('click', () => {
            setUnlocked(false);
            syncViews();
            pwInput.focus();
        });

        // Quick Coin Presets
        dlg.querySelectorAll('.c4f-adm-chip').forEach((btn) => {
            btn.addEventListener('click', async () => {
                if (!isUnlocked()) return;
                let target;
                if (btn.hasAttribute('data-add')) {
                    target = window.CubeCoins.sum(readCurrentCoins(), btn.getAttribute('data-add'));
                } else {
                    target = btn.getAttribute('data-set');
                }
                const saved = await applyExactCoins(target);
                coinsInput.value = String(saved);
                refreshCoinsReadout();
                setMsg(coinsMsg, `✅ Coins updated to ${window.CubeCoins.full(saved)} 💰!`, 'ok');
            });
        });

        // Exact Coin Form Submit
        coinsForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!isUnlocked()) return;
            const parsed = parseCoinsInput(coinsInput.value);
            if (parsed === null) {
                coinsInput.setAttribute('aria-invalid', 'true');
                setMsg(coinsMsg, /^[\d\s,._'’]+$/.test(coinsInput.value) && /\d/.test(coinsInput.value) ? '❌ That number has more than 10,000 digits. Please make it a little shorter.' : '❌ Type a whole number, only digits. It can be as big as you like!', 'err');
                coinsInput.focus();
                return;
            }
            const saved = await applyExactCoins(parsed);
            coinsInput.value = String(saved);
            refreshCoinsReadout();
            setMsg(coinsMsg, `✅ Coins set to ${window.CubeCoins.full(saved)} 💰 & synced!`, 'ok');
        });

        // Toggle Change Password panel
        changePwToggle.addEventListener('click', () => {
            const opening = changePwPanel.hidden;
            changePwPanel.hidden = !opening;
            changePwToggle.setAttribute('aria-expanded', opening ? 'true' : 'false');
            setMsg(changePwMsg, '', '');
            if (opening) {
                newPwInput.value = '';
                confirmPwInput.value = '';
                newPwInput.focus();
            }
        });

        changePwCancel.addEventListener('click', () => {
            changePwPanel.hidden = true;
            changePwToggle.setAttribute('aria-expanded', 'false');
            newPwInput.value = '';
            confirmPwInput.value = '';
            setMsg(changePwMsg, '', '');
            changePwToggle.focus();
        });

        // Change Password Submit
        changePwForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!isUnlocked()) return;
            const p1 = String(newPwInput.value || '').trim();
            const p2 = String(confirmPwInput.value || '').trim();
            if (!p1) {
                newPwInput.setAttribute('aria-invalid', 'true');
                setMsg(changePwMsg, '❌ Enter a new password (at least 1 character).', 'err');
                newPwInput.focus();
                return;
            }
            if (p1 !== p2) {
                confirmPwInput.setAttribute('aria-invalid', 'true');
                setMsg(changePwMsg, '❌ Passwords do not match. Re-type to confirm.', 'err');
                confirmPwInput.focus();
                return;
            }
            await saveNewAdminPassword(p1);
            newPwInput.value = '';
            confirmPwInput.value = '';
            newPwInput.type = 'password';
            confirmPwInput.type = 'password';
            newPwToggle.setAttribute('aria-pressed', 'false');
            newPwToggle.textContent = '👁️ Show';
            setMsg(changePwMsg, '✅ Admin password changed! Use your new password next time.', 'ok');
            if (window.CubePlatform && typeof window.CubePlatform.haptic === 'function') {
                window.CubePlatform.haptic('success');
            }
        });

        if (window.CubePlatform && typeof window.CubePlatform.onAppLifecycle === 'function') {
            window.CubePlatform.onAppLifecycle({
                onBack() {
                    if (dlg.open) {
                        dlg.close();
                        return true;
                    }
                    return false;
                }
            });
        }

        dlg._syncViews = syncViews;
        return dlg;
    }

    function openAdminModal() {
        const dlg = buildDialog();
        dlg._syncViews();
        if (!dlg.open) {
            dlg.showModal();
        }
        if (isUnlocked()) {
            const inp = dlg.querySelector('#cube-admin-coins-input');
            if (inp) { inp.focus(); inp.select(); }
        } else {
            const pw = dlg.querySelector('#cube-admin-pw-input');
            if (pw) pw.focus();
        }
    }

    window.CubeAdmin = {
        open: openAdminModal,
        isUnlocked,
        lock() { setUnlocked(false); if (dialogEl && dialogEl._syncViews) dialogEl._syncViews(); },
        verifyPassword: verifyAdminPassword,
        loggedIn: isLoggedIn,
        remember: rememberLogin,
        forget: forgetLogin,
        changePassword: saveNewAdminPassword,
        setCoins: applyExactCoins
    };
})();
