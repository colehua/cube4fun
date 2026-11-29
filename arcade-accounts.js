(function (global) {
    'use strict';

    const ACCOUNTS_STORE_KEY = 'cube_arcade_accounts_v1';
    const ACTIVE_ACCOUNT_KEY = 'cube_arcade_active_account_v1';
    const GUEST_BACKUP_KEY = 'cube_arcade_guest_backup_v1';
    const DEFAULT_FIREBASE_PROJECT_ID = 'cube4fun-eefe2';
    const CLOUD_COLLECTION = 'arcade_accounts';
    const CLOUD_TIMEOUT_MS = 9000;
    const CLOUD_DEBOUNCE_MS = 1400;
    const MIN_PASSWORD_LEN = 4;
    const MAX_PASSWORD_LEN = 64;
    const HASH_ROUNDS = 256;

    const AVATARS = ['😎', '🦊', '🚀', '👑', '🤖', '🐉', '🦄', '⚡'];

    const DEFAULT_UPGRADES_JSON = JSON.stringify({
        dash: 0,
        magnet: 0,
        blaster: 0,
        shield: 0,
        multiplier: 0,
        doubleJump: 0,
        cubeSkin: 'default',
        switchSkin: 'neon',
        unlockedCubeSkins: ['default'],
        unlockedSwitchSkins: ['neon']
    });

    // Every per-player progress key shared across Switch Arcade (games.html) & Secret Rocket Vault (rocket-vault.html)
    const PROFILE_DEFAULTS = {
        cube_arcade_coins: '100',
        cube_arcade_xp: '0',
        cube_arcade_upgrades: DEFAULT_UPGRADES_JSON,
        cube_runner_best: '0',
        cube_snake_best: '3',
        cube_breaker_best: '0',
        cube_space_best: '0',
        cube_2048_best: '0',
        cube_simon_best: '0',
        cube_reflex_best: '0.00',
        cube_blitz_best: '0',
        cube_stacker_best: '0',
        cube_whack_best: '0',
        cube_flappy_best: '0',
        cube_pairs_best: '--',
        cube_pong_best: '0',
        cube_catch_best: '0',
        cube_hopper_best: '0',
        cube_hopper_skin: '3x3',
        cube_hopper_unlocked_skins: '["3x3"]',
        cube_bubble_best: '0',
        cube_dunk_best: '0',
        cube_dodge_best: '0',
        cube_rocket_vault_best: '0',
        cube_vault_finder_claimed: null,
        cube_vault_daily_date: null,
        cube_vault_cole_claimed: null
    };

    const PROFILE_KEYS = Object.keys(PROFILE_DEFAULTS);
    const changeListeners = [];
    const memoryStorage = Object.create(null);
    const pendingPushTimers = Object.create(null);

    let cloudState = 'idle'; // 'idle' | 'syncing' | 'synced' | 'offline'
    let lastCloudSyncAt = 0;
    let cloudDirectoryCache = [];
    let cloudDirectoryFetchedAt = 0;
    const CLOUD_DIRECTORY_TTL_MS = 10000;

    // ----------------------------------------------------------
    // Deterministic FIPS 180-4 SHA-256 Password Hashing (HTTPS, HTTP & file://)
    // ----------------------------------------------------------
    const SHA256_K = [
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];

    function utf8Bytes(str) {
        if (typeof TextEncoder !== 'undefined') {
            return Array.from(new TextEncoder().encode(String(str)));
        }
        const s = unescape(encodeURIComponent(String(str)));
        const out = [];
        for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
        return out;
    }

    function sha256Hex(message) {
        const bytes = utf8Bytes(message);
        const bitLen = bytes.length * 8;
        bytes.push(0x80);
        while ((bytes.length % 64) !== 56) bytes.push(0);
        const hi = Math.floor(bitLen / 0x100000000);
        const lo = bitLen >>> 0;
        bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
        bytes.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);

        let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
        let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
        const w = new Array(64);

        for (let off = 0; off < bytes.length; off += 64) {
            for (let i = 0; i < 16; i++) {
                const j = off + i * 4;
                w[i] = ((bytes[j] << 24) | (bytes[j + 1] << 16) | (bytes[j + 2] << 8) | bytes[j + 3]) >>> 0;
            }
            for (let i = 16; i < 64; i++) {
                const w15 = w[i - 15], w2 = w[i - 2];
                const s0 = ((w15 >>> 7) | (w15 << 25)) ^ ((w15 >>> 18) | (w15 << 14)) ^ (w15 >>> 3);
                const s1 = ((w2 >>> 17) | (w2 << 15)) ^ ((w2 >>> 19) | (w2 << 13)) ^ (w2 >>> 10);
                w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
            }
            let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
            for (let i = 0; i < 64; i++) {
                const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
                const ch = (e & f) ^ ((~e) & g);
                const t1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
                const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
                const maj = (a & b) ^ (a & c) ^ (b & c);
                const t2 = (S0 + maj) >>> 0;
                h = g; g = f; f = e; e = (d + t1) >>> 0;
                d = c; c = b; b = a; a = (t1 + t2) >>> 0;
            }
            h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
            h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
        }
        return [h0, h1, h2, h3, h4, h5, h6, h7].map(function (v) {
            return v.toString(16).padStart(8, '0');
        }).join('');
    }

    function generatePasswordSalt() {
        try {
            if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
                const buf = new Uint8Array(12);
                crypto.getRandomValues(buf);
                let hex = '';
                for (let i = 0; i < buf.length; i++) hex += buf[i].toString(16).padStart(2, '0');
                return hex;
            }
        } catch (e) {}
        return sha256Hex(String(Date.now()) + ':' + String(Math.random()) + ':' + String(Math.random())).slice(0, 24);
    }

    function hashPassword(password, salt) {
        const cleanPass = String(password || '');
        const cleanSalt = String(salt || '');
        let digest = sha256Hex('cube4fun_pw_v2|' + cleanSalt + '|' + cleanPass);
        for (let i = 0; i < HASH_ROUNDS; i++) {
            digest = sha256Hex(digest + '|' + cleanSalt + '|' + i);
        }
        return digest;
    }

    function constantTimeEqual(a, b) {
        const sa = String(a || '');
        const sb = String(b || '');
        if (!sa || sa.length !== sb.length) return false;
        let diff = 0;
        for (let i = 0; i < sa.length; i++) {
            diff |= (sa.charCodeAt(i) ^ sb.charCodeAt(i));
        }
        return diff === 0;
    }

    function validateNewPassword(rawPassword) {
        const pw = String(rawPassword || '');
        if (!pw || !pw.trim()) {
            return { ok: false, error: 'Please create a password for your account!' };
        }
        if (pw.length < MIN_PASSWORD_LEN) {
            return { ok: false, error: 'Password must be at least ' + MIN_PASSWORD_LEN + ' characters long.' };
        }
        if (pw.length > MAX_PASSWORD_LEN) {
            return { ok: false, error: 'Password must be ' + MAX_PASSWORD_LEN + ' characters or fewer.' };
        }
        return { ok: true, password: pw };
    }

    function sanitizePasswordHint(rawHint) {
        return String(rawHint || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    }

    function accountHasPassword(acc) {
        return !!(acc && acc.passwordHash && acc.passwordSalt);
    }

    function verifyAccountPassword(acc, rawPassword) {
        if (!accountHasPassword(acc)) return true;
        const candidate = hashPassword(String(rawPassword || ''), acc.passwordSalt);
        return constantTimeEqual(candidate, acc.passwordHash);
    }

    // ----------------------------------------------------------
    // Safe Storage Helpers (with in-memory fallback if storage is blocked)
    // ----------------------------------------------------------
    function safeGet(key) {
        try {
            const val = localStorage.getItem(key);
            if (val !== null) {
                memoryStorage[key] = val;
                return val;
            }
            return Object.prototype.hasOwnProperty.call(memoryStorage, key) ? memoryStorage[key] : null;
        } catch (e) {
            return Object.prototype.hasOwnProperty.call(memoryStorage, key) ? memoryStorage[key] : null;
        }
    }

    function safeSet(key, val) {
        const str = String(val);
        memoryStorage[key] = str;
        try {
            localStorage.setItem(key, str);
            return true;
        } catch (e) {
            return false;
        }
    }

    function safeRemove(key) {
        delete memoryStorage[key];
        try {
            localStorage.removeItem(key);
            return true;
        } catch (e) {
            return false;
        }
    }

    function readAccountsMap() {
        try {
            const raw = safeGet(ACCOUNTS_STORE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                    return parsed;
                }
            }
        } catch (e) {}
        return {};
    }

    function writeAccountsMap(map) {
        try {
            safeSet(ACCOUNTS_STORE_KEY, JSON.stringify(map));
        } catch (e) {}
    }

    function normalizeDisplayName(rawName) {
        return String(rawName || '').trim().replace(/\s+/g, ' ');
    }

    function toAccountKey(rawName) {
        return normalizeDisplayName(rawName).toLowerCase();
    }

    function createFreshProfileData() {
        const copy = {};
        for (let i = 0; i < PROFILE_KEYS.length; i++) {
            const k = PROFILE_KEYS[i];
            copy[k] = PROFILE_DEFAULTS[k];
        }
        return copy;
    }

    function normalizeProfileData(src) {
        const clean = {};
        const obj = (src && typeof src === 'object') ? src : {};
        for (let i = 0; i < PROFILE_KEYS.length; i++) {
            const k = PROFILE_KEYS[i];
            const val = Object.prototype.hasOwnProperty.call(obj, k) ? obj[k] : PROFILE_DEFAULTS[k];
            clean[k] = (val === null || val === undefined) ? null : String(val);
        }
        return clean;
    }

    function snapshotCurrentStorage() {
        const snap = {};
        for (let i = 0; i < PROFILE_KEYS.length; i++) {
            const k = PROFILE_KEYS[i];
            const val = safeGet(k);
            snap[k] = val !== null ? val : PROFILE_DEFAULTS[k];
        }
        return snap;
    }

    function snapshotsEqual(a, b) {
        const left = a || {};
        const right = b || {};
        for (let i = 0; i < PROFILE_KEYS.length; i++) {
            const k = PROFILE_KEYS[i];
            const lv = Object.prototype.hasOwnProperty.call(left, k) ? left[k] : PROFILE_DEFAULTS[k];
            const rv = Object.prototype.hasOwnProperty.call(right, k) ? right[k] : PROFILE_DEFAULTS[k];
            const ln = (lv === null || lv === undefined) ? null : String(lv);
            const rn = (rv === null || rv === undefined) ? null : String(rv);
            if (ln !== rn) return false;
        }
        return true;
    }

    function hasNonDefaultProgress(data) {
        return !snapshotsEqual(data || {}, PROFILE_DEFAULTS);
    }

    function applySnapshotToStorage(data) {
        const src = normalizeProfileData(data);
        for (let i = 0; i < PROFILE_KEYS.length; i++) {
            const k = PROFILE_KEYS[i];
            const val = src[k];
            if (val === null || val === undefined) {
                safeRemove(k);
            } else {
                safeSet(k, String(val));
            }
        }
    }

    function getActiveAccountKey() {
        const key = safeGet(ACTIVE_ACCOUNT_KEY) || '';
        if (!key) return '';
        const map = readAccountsMap();
        if (!map[key]) {
            safeRemove(ACTIVE_ACCOUNT_KEY);
            return '';
        }
        return key;
    }

    function getActiveAccount() {
        const key = getActiveAccountKey();
        if (!key) return null;
        const map = readAccountsMap();
        return map[key] || null;
    }

    // ----------------------------------------------------------
    // Firebase Firestore REST Cloud Sync (Cross-Device Database)
    // ----------------------------------------------------------
    function getFirebaseProjectId() {
        try {
            if (global.CUBE_FIREBASE_CONFIG && global.CUBE_FIREBASE_CONFIG.projectId) {
                return String(global.CUBE_FIREBASE_CONFIG.projectId);
            }
        } catch (e) {}
        return DEFAULT_FIREBASE_PROJECT_ID;
    }

    function isCloudSupported() {
        return typeof fetch === 'function' && !!getFirebaseProjectId();
    }

    function toCloudDocId(key) {
        const k = String(key || '').toLowerCase();
        if (/^[a-z0-9][a-z0-9_-]{0,40}$/.test(k)) {
            return 'acct_s_' + k;
        }
        let hex = '';
        for (let i = 0; i < k.length; i++) {
            hex += k.charCodeAt(i).toString(16).padStart(4, '0');
        }
        return 'acct_h_' + hex;
    }

    function getCloudDocUrl(key) {
        const projectId = getFirebaseProjectId();
        return 'https://firestore.googleapis.com/v1/projects/' +
            encodeURIComponent(projectId) +
            '/databases/(default)/documents/' +
            CLOUD_COLLECTION + '/' +
            encodeURIComponent(toCloudDocId(key));
    }

    function buildTimeoutSignal(ms) {
        if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
            return AbortSignal.timeout(ms);
        }
        return undefined;
    }

    async function fetchWithRetry(url, makeInit, retries) {
        const maxAttempts = (retries || 1) + 1;
        let lastErr = null;
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            try {
                const res = await fetch(url, makeInit());
                if (res.status >= 500 && attempt < maxAttempts - 1) {
                    await new Promise(function (r) { setTimeout(r, 450 * (attempt + 1)); });
                    continue;
                }
                return res;
            } catch (err) {
                lastErr = err;
                if (attempt < maxAttempts - 1) {
                    await new Promise(function (r) { setTimeout(r, 450 * (attempt + 1)); });
                }
            }
        }
        throw lastErr || new Error('Network error');
    }

    const MAX_AVATAR_PHOTO_CHARS = 90000;

    function sanitizeAvatarPhoto(raw) {
        if (typeof raw !== 'string') return '';
        const trimmed = raw.trim();
        if (!trimmed || trimmed.length > MAX_AVATAR_PHOTO_CHARS) return '';
        if (!/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) return '';
        return trimmed;
    }

    function cropDrawToAvatarDataUrl(source, srcW, srcH, size, mirror) {
        const targetSize = size || 128;
        const canvas = document.createElement('canvas');
        canvas.width = targetSize;
        canvas.height = targetSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) return { ok: false, error: 'Canvas is not available on this browser.' };
        const side = Math.min(srcW, srcH);
        const sx = Math.max(0, Math.floor((srcW - side) / 2));
        const sy = Math.max(0, Math.floor((srcH - side) / 2));
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, targetSize, targetSize);
        if (mirror) {
            ctx.save();
            ctx.translate(targetSize, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(source, sx, sy, side, side, 0, 0, targetSize, targetSize);
            ctx.restore();
        } else {
            ctx.drawImage(source, sx, sy, side, side, 0, 0, targetSize, targetSize);
        }
        let dataUrl = canvas.toDataURL('image/jpeg', 0.84);
        if (dataUrl.length > 48000) {
            dataUrl = canvas.toDataURL('image/jpeg', 0.68);
        }
        const safe = sanitizeAvatarPhoto(dataUrl);
        if (!safe) return { ok: false, error: 'Photo could not be processed. Try another image.' };
        return { ok: true, dataUrl: safe };
    }

    async function processImageFileToAvatar(file, size) {
        if (!file) return { ok: false, error: 'No photo selected.' };
        if (file.type && !file.type.startsWith('image/')) {
            return { ok: false, error: 'Please pick an image file (JPG, PNG, HEIC, or WebP).' };
        }
        try {
            if (typeof createImageBitmap === 'function') {
                const bmp = await createImageBitmap(file);
                try {
                    return cropDrawToAvatarDataUrl(bmp, bmp.width, bmp.height, size || 128, false);
                } finally {
                    if (typeof bmp.close === 'function') bmp.close();
                }
            }
        } catch (e) {}
        return new Promise(function (resolve) {
            const reader = new FileReader();
            reader.onerror = function () {
                resolve({ ok: false, error: 'Could not read that photo. Please try again.' });
            };
            reader.onload = function () {
                const img = new Image();
                img.onerror = function () {
                    resolve({ ok: false, error: 'That image format could not be loaded.' });
                };
                img.onload = function () {
                    resolve(cropDrawToAvatarDataUrl(img, img.naturalWidth || img.width, img.naturalHeight || img.height, size || 128, false));
                };
                img.src = String(reader.result || '');
            };
            reader.readAsDataURL(file);
        });
    }

    function captureVideoToAvatar(videoEl, size, mirror) {
        if (!videoEl || !videoEl.videoWidth || !videoEl.videoHeight) {
            return { ok: false, error: 'Camera is still warming up — wait a moment and tap Snap again!' };
        }
        return cropDrawToAvatarDataUrl(videoEl, videoEl.videoWidth, videoEl.videoHeight, size || 128, mirror !== false);
    }

    function serializeAccountToFirestore(account) {
        const createdAt = Math.floor(Number(account.createdAt) || Date.now());
        const lastPlayedAt = Math.floor(Number(account.lastPlayedAt) || Date.now());
        const passwordUpdatedAt = Math.floor(Number(account.passwordUpdatedAt) || 0);
        const photo = sanitizeAvatarPhoto(account.avatarPhoto);
        const pwHash = String(account.passwordHash || '');
        const pwSalt = String(account.passwordSalt || '');
        const pwHint = sanitizePasswordHint(account.passwordHint);
        const hasPw = !!(pwHash && pwSalt);
        return {
            fields: {
                id: { stringValue: String(account.id || '') },
                name: { stringValue: String(account.name || '') },
                avatar: { stringValue: String(account.avatar || AVATARS[0]) },
                avatarPhoto: { stringValue: photo },
                passwordHash: { stringValue: pwHash },
                passwordSalt: { stringValue: pwSalt },
                passwordHint: { stringValue: pwHint },
                hasPassword: { booleanValue: hasPw },
                passwordUpdatedAt: { integerValue: String(passwordUpdatedAt) },
                createdAt: { integerValue: String(createdAt) },
                lastPlayedAt: { integerValue: String(lastPlayedAt) },
                dataJson: { stringValue: JSON.stringify(normalizeProfileData(account.data)) }
            }
        };
    }

    function parseAccountFromFirestore(doc, fallbackKey) {
        if (!doc || !doc.fields) return null;
        const f = doc.fields;
        const id = (f.id && f.id.stringValue) ? String(f.id.stringValue).toLowerCase() : String(fallbackKey || '').toLowerCase();
        const name = (f.name && f.name.stringValue) ? normalizeDisplayName(f.name.stringValue) : id;
        if (!id || !name) return null;
        const rawAvatar = (f.avatar && f.avatar.stringValue) ? String(f.avatar.stringValue) : AVATARS[0];
        const avatar = AVATARS.includes(rawAvatar) ? rawAvatar : AVATARS[0];
        const avatarPhoto = (f.avatarPhoto && f.avatarPhoto.stringValue) ? sanitizeAvatarPhoto(f.avatarPhoto.stringValue) : '';
        const passwordHash = (f.passwordHash && f.passwordHash.stringValue) ? String(f.passwordHash.stringValue) : '';
        const passwordSalt = (f.passwordSalt && f.passwordSalt.stringValue) ? String(f.passwordSalt.stringValue) : '';
        const passwordHint = (f.passwordHint && f.passwordHint.stringValue) ? sanitizePasswordHint(f.passwordHint.stringValue) : '';
        const hasPassword = !!(passwordHash && passwordSalt);
        const passwordUpdatedAt = Number((f.passwordUpdatedAt && (f.passwordUpdatedAt.integerValue || f.passwordUpdatedAt.doubleValue)) || 0) || 0;
        const createdAt = Number((f.createdAt && (f.createdAt.integerValue || f.createdAt.doubleValue)) || Date.now()) || Date.now();
        const lastPlayedAt = Number((f.lastPlayedAt && (f.lastPlayedAt.integerValue || f.lastPlayedAt.doubleValue)) || createdAt) || createdAt;
        let parsedData = null;
        if (f.dataJson && f.dataJson.stringValue) {
            try {
                parsedData = JSON.parse(f.dataJson.stringValue);
            } catch (e) {}
        }
        return {
            id: id,
            name: name,
            avatar: avatar,
            avatarPhoto: avatarPhoto,
            passwordHash: passwordHash,
            passwordSalt: passwordSalt,
            passwordHint: passwordHint,
            hasPassword: hasPassword,
            passwordUpdatedAt: passwordUpdatedAt,
            createdAt: createdAt,
            lastPlayedAt: lastPlayedAt,
            data: normalizeProfileData(parsedData),
            cloudSynced: true
        };
    }

    function mergeCredentials(winnerAcc, otherAcc) {
        if (!winnerAcc) return otherAcc;
        if (!otherAcc) return winnerAcc;
        const wHas = accountHasPassword(winnerAcc);
        const oHas = accountHasPassword(otherAcc);
        if (!wHas && oHas) {
            return Object.assign({}, winnerAcc, {
                passwordHash: otherAcc.passwordHash,
                passwordSalt: otherAcc.passwordSalt,
                passwordHint: otherAcc.passwordHint || '',
                hasPassword: true,
                passwordUpdatedAt: Number(otherAcc.passwordUpdatedAt) || Date.now()
            });
        }
        if (wHas && oHas) {
            const wTs = Number(winnerAcc.passwordUpdatedAt) || 0;
            const oTs = Number(otherAcc.passwordUpdatedAt) || 0;
            if (oTs > wTs) {
                return Object.assign({}, winnerAcc, {
                    passwordHash: otherAcc.passwordHash,
                    passwordSalt: otherAcc.passwordSalt,
                    passwordHint: otherAcc.passwordHint || '',
                    hasPassword: true,
                    passwordUpdatedAt: oTs
                });
            }
        }
        return winnerAcc;
    }

    async function fetchCloudAccount(key) {
        if (!isCloudSupported()) {
            return { ok: false, offline: true, found: false, account: null };
        }
        try {
            const res = await fetchWithRetry(getCloudDocUrl(key), function () {
                const reqInit = { method: 'GET', cache: 'no-store' };
                const sig = buildTimeoutSignal(CLOUD_TIMEOUT_MS);
                if (sig) reqInit.signal = sig;
                return reqInit;
            }, 1);
            if (res.status === 404) {
                cloudState = 'synced';
                lastCloudSyncAt = Date.now();
                return { ok: true, found: false, account: null };
            }
            if (!res.ok) {
                cloudState = 'offline';
                return { ok: false, offline: true, found: false, account: null, status: res.status };
            }
            const doc = await res.json();
            const acc = parseAccountFromFirestore(doc, key);
            cloudState = 'synced';
            lastCloudSyncAt = Date.now();
            return { ok: true, found: !!acc, account: acc };
        } catch (err) {
            const timedOut = !!(err && (err.name === 'TimeoutError' || err.name === 'AbortError'));
            cloudState = 'offline';
            return { ok: false, offline: true, timedOut: timedOut, found: false, account: null };
        }
    }

    async function pushCloudAccount(account, options) {
        const opts = options || {};
        if (!isCloudSupported() || !account || !account.id) {
            return { ok: false, offline: true };
        }
        try {
            const serialized = JSON.stringify(serializeAccountToFirestore(account));
            const makeInit = function () {
                const reqInit = {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: serialized
                };
                if (opts.keepalive) {
                    reqInit.keepalive = true;
                } else {
                    const sig = buildTimeoutSignal(CLOUD_TIMEOUT_MS);
                    if (sig) reqInit.signal = sig;
                }
                return reqInit;
            };
            const res = opts.keepalive
                ? await fetch(getCloudDocUrl(account.id), makeInit())
                : await fetchWithRetry(getCloudDocUrl(account.id), makeInit, 1);
            if (!res.ok) {
                cloudState = 'offline';
                return { ok: false, offline: true, status: res.status };
            }
            cloudState = 'synced';
            lastCloudSyncAt = Date.now();
            const map = readAccountsMap();
            if (map[account.id]) {
                map[account.id].cloudSynced = true;
                writeAccountsMap(map);
            }
            const syncedCopy = Object.assign({}, account, { cloudSynced: true });
            const idx = cloudDirectoryCache.findIndex(function (item) { return item && item.id === account.id; });
            if (idx >= 0) {
                cloudDirectoryCache[idx] = syncedCopy;
            } else {
                cloudDirectoryCache.push(syncedCopy);
            }
            return { ok: true };
        } catch (err) {
            cloudState = 'offline';
            return { ok: false, offline: true };
        }
    }

    function scheduleCloudPush(key, delayMs) {
        if (!key || !isCloudSupported()) return;
        if (pendingPushTimers[key]) {
            clearTimeout(pendingPushTimers[key]);
        }
        const wait = typeof delayMs === 'number' ? delayMs : CLOUD_DEBOUNCE_MS;
        pendingPushTimers[key] = setTimeout(function () {
            delete pendingPushTimers[key];
            const map = readAccountsMap();
            if (map[key]) {
                pushCloudAccount(map[key]);
            }
        }, wait);
    }

    function flushPendingPush(key, keepalive) {
        if (!key) return;
        if (pendingPushTimers[key]) {
            clearTimeout(pendingPushTimers[key]);
            delete pendingPushTimers[key];
        }
        const map = readAccountsMap();
        if (map[key]) {
            pushCloudAccount(map[key], { keepalive: !!keepalive });
        }
    }

    function pickPreferredAccount(localAcc, cloudAcc) {
        if (!localAcc) return { winner: 'cloud', account: cloudAcc };
        if (!cloudAcc) return { winner: 'local', account: localAcc };

        const localHasProgress = hasNonDefaultProgress(localAcc.data);
        const cloudHasProgress = hasNonDefaultProgress(cloudAcc.data);

        if (localHasProgress && !cloudHasProgress) {
            return { winner: 'local', account: mergeCredentials(localAcc, cloudAcc) };
        }
        if (cloudHasProgress && !localHasProgress) {
            return { winner: 'cloud', account: mergeCredentials(cloudAcc, localAcc) };
        }

        const localTs = Number(localAcc.lastPlayedAt) || 0;
        const cloudTs = Number(cloudAcc.lastPlayedAt) || 0;
        if (cloudTs > localTs) {
            return { winner: 'cloud', account: mergeCredentials(cloudAcc, localAcc) };
        }
        if (localTs > cloudTs) {
            return { winner: 'local', account: mergeCredentials(localAcc, cloudAcc) };
        }

        const localXP = parseInt((localAcc.data && localAcc.data.cube_arcade_xp) || '0', 10) || 0;
        const cloudXP = parseInt((cloudAcc.data && cloudAcc.data.cube_arcade_xp) || '0', 10) || 0;
        if (cloudXP > localXP) return { winner: 'cloud', account: mergeCredentials(cloudAcc, localAcc) };
        if (localXP > cloudXP) return { winner: 'local', account: mergeCredentials(localAcc, cloudAcc) };
        return { winner: 'cloud', account: mergeCredentials(cloudAcc, localAcc) };
    }

    // ----------------------------------------------------------
    // Core Local + Cloud Progress Management
    // ----------------------------------------------------------
    function saveActiveProgress(options) {
        const opts = options || {};
        const snap = snapshotCurrentStorage();
        const activeKey = getActiveAccountKey();
        if (activeKey) {
            const map = readAccountsMap();
            if (map[activeKey]) {
                const changed = !snapshotsEqual(map[activeKey].data || {}, snap);
                if (changed || opts.forceTouch) {
                    map[activeKey].data = snap;
                    map[activeKey].lastPlayedAt = Date.now();
                    writeAccountsMap(map);
                    if (opts.keepalive) {
                        flushPendingPush(activeKey, true);
                    } else if (opts.immediate) {
                        flushPendingPush(activeKey, false);
                    } else {
                        scheduleCloudPush(activeKey);
                    }
                } else if (opts.keepalive && (pendingPushTimers[activeKey] || !map[activeKey].cloudSynced)) {
                    flushPendingPush(activeKey, true);
                }
                return changed;
            }
        }
        try {
            safeSet(GUEST_BACKUP_KEY, JSON.stringify(snap));
        } catch (e) {}
        return false;
    }

    function notifyChange(account, reason) {
        for (let i = 0; i < changeListeners.length; i++) {
            try {
                changeListeners[i](account, reason);
            } catch (e) {}
        }
    }

    function createAccount(rawName, avatar, options) {
        const opts = options || {};
        const cleanName = normalizeDisplayName(rawName);
        if (!cleanName) {
            return { ok: false, error: 'Please type a name for your new account!' };
        }
        if (cleanName.length > 20) {
            return { ok: false, error: 'Account name must be 20 characters or fewer.' };
        }
        const key = cleanName.toLowerCase();
        if (key === 'guest') {
            return { ok: false, error: '"Guest" is reserved. Pick your own player name!' };
        }

        const pwCheck = validateNewPassword(opts.password);
        if (!pwCheck.ok) {
            return pwCheck;
        }

        const map = readAccountsMap();
        if (map[key]) {
            return {
                ok: false,
                duplicate: true,
                existingName: map[key].name,
                error: 'Account "' + map[key].name + '" already exists! Use Sign In to play on it.'
            };
        }

        const outgoingKey = getActiveAccountKey();
        const wasGuest = !outgoingKey;
        saveActiveProgress({ immediate: true });

        const chosenAvatar = AVATARS.includes(avatar) ? avatar : AVATARS[0];
        const chosenPhoto = sanitizeAvatarPhoto(opts.avatarPhoto);
        const initialData = (wasGuest && opts.importGuest)
            ? snapshotCurrentStorage()
            : createFreshProfileData();

        const now = Date.now();
        const salt = generatePasswordSalt();
        const pwHash = hashPassword(pwCheck.password, salt);
        const pwHint = sanitizePasswordHint(opts.passwordHint);

        const account = {
            id: key,
            name: cleanName,
            avatar: chosenAvatar,
            avatarPhoto: chosenPhoto,
            passwordSalt: salt,
            passwordHash: pwHash,
            passwordHint: pwHint,
            hasPassword: true,
            passwordUpdatedAt: now,
            createdAt: now,
            lastPlayedAt: now,
            data: initialData,
            cloudSynced: false
        };

        const updatedMap = readAccountsMap();
        updatedMap[key] = account;
        writeAccountsMap(updatedMap);

        safeSet(ACTIVE_ACCOUNT_KEY, key);
        applySnapshotToStorage(initialData);
        notifyChange(account, 'create');

        if (!opts.skipCloudPush) {
            pushCloudAccount(account);
        }

        return { ok: true, account: account };
    }

    async function createAccountAsync(rawName, avatar, options) {
        const opts = options || {};
        const cleanName = normalizeDisplayName(rawName);
        if (!cleanName) {
            return { ok: false, error: 'Please type a name for your new account!' };
        }
        if (cleanName.length > 20) {
            return { ok: false, error: 'Account name must be 20 characters or fewer.' };
        }
        const key = cleanName.toLowerCase();
        if (key === 'guest') {
            return { ok: false, error: '"Guest" is reserved. Pick your own player name!' };
        }

        const pwCheck = validateNewPassword(opts.password);
        if (!pwCheck.ok) {
            return pwCheck;
        }

        const localMap = readAccountsMap();
        if (localMap[key]) {
            return {
                ok: false,
                duplicate: true,
                existingName: localMap[key].name,
                error: 'Account "' + localMap[key].name + '" already exists! Click "Sign In" to play on it.'
            };
        }

        // Check cloud database first so we never overwrite an existing player's account
        cloudState = 'syncing';
        const cloudCheck = await fetchCloudAccount(key);
        if (cloudCheck.ok && cloudCheck.found && cloudCheck.account) {
            const updatedMap = readAccountsMap();
            updatedMap[key] = cloudCheck.account;
            writeAccountsMap(updatedMap);
            return {
                ok: false,
                duplicate: true,
                cloudExists: true,
                existingName: cloudCheck.account.name,
                error: 'Account "' + cloudCheck.account.name + '" already exists in the cloud database! Click "Sign In" to unlock it.'
            };
        }

        const created = createAccount(cleanName, avatar, Object.assign({}, opts, { skipCloudPush: true }));
        if (!created.ok) return created;

        const pushRes = await pushCloudAccount(created.account);
        created.cloudSynced = !!pushRes.ok;
        if (pushRes.ok) {
            created.account.cloudSynced = true;
            // Bust directory TTL so any immediate search reflects the brand-new account
            cloudDirectoryFetchedAt = Date.now();
        }
        return created;
    }

    function signInByName(rawName, rawPassword, options) {
        const opts = options || {};
        const cleanName = normalizeDisplayName(rawName);
        if (!cleanName) {
            return { ok: false, error: 'Please type your account name to sign in!' };
        }
        const key = cleanName.toLowerCase();
        if (key === 'guest') {
            return signOutToGuest();
        }

        const map = readAccountsMap();
        const target = map[key];
        if (!target) {
            return {
                ok: false,
                notFound: true,
                typedName: cleanName,
                error: 'No account named "' + cleanName + '" found yet. Click "Make Account" to create it!'
            };
        }

        const currentKey = getActiveAccountKey();
        if (currentKey === key && !opts.forceVerify) {
            saveActiveProgress({ immediate: true });
            return { ok: true, account: target, alreadyActive: true };
        }

        if (accountHasPassword(target)) {
            if (!String(rawPassword || '')) {
                return {
                    ok: false,
                    needsPassword: true,
                    accountName: target.name,
                    passwordHint: target.passwordHint || '',
                    error: 'Enter the password for "' + target.name + '" to sign in!'
                };
            }
            if (!verifyAccountPassword(target, rawPassword)) {
                return {
                    ok: false,
                    wrongPassword: true,
                    accountName: target.name,
                    passwordHint: target.passwordHint || '',
                    error: 'Wrong password for "' + target.name + '"! Try again.'
                };
            }
        } else if (opts.setNewPassword) {
            const pwCheck = validateNewPassword(opts.setNewPassword);
            if (!pwCheck.ok) return pwCheck;
            const salt = generatePasswordSalt();
            target.passwordSalt = salt;
            target.passwordHash = hashPassword(pwCheck.password, salt);
            target.passwordHint = sanitizePasswordHint(opts.passwordHint);
            target.hasPassword = true;
            target.passwordUpdatedAt = Date.now();
        } else {
            return {
                ok: false,
                needsPasswordSetup: true,
                accountName: target.name,
                avatar: target.avatar || AVATARS[0],
                avatarPhoto: sanitizeAvatarPhoto(target.avatarPhoto),
                error: '"' + target.name + '" was created before passwords! Set a password now to protect your account and sign in.'
            };
        }

        saveActiveProgress({ immediate: true });

        const freshMap = readAccountsMap();
        freshMap[key] = target;
        writeAccountsMap(freshMap);

        safeSet(ACTIVE_ACCOUNT_KEY, key);
        applySnapshotToStorage(target.data);
        notifyChange(target, 'signin');

        return { ok: true, account: target };
    }

    async function signInByNameAsync(rawName, rawPassword, options) {
        const opts = options || {};
        const cleanName = normalizeDisplayName(rawName);
        if (!cleanName) {
            return { ok: false, error: 'Please type your account name to sign in!' };
        }
        const key = cleanName.toLowerCase();
        if (key === 'guest') {
            const guestRes = signOutToGuest();
            guestRes.source = 'guest';
            return guestRes;
        }

        const currentKey = getActiveAccountKey();
        if (currentKey) {
            saveActiveProgress({ immediate: true });
        }

        const mapBefore = readAccountsMap();
        const localAcc = mapBefore[key] || null;

        cloudState = 'syncing';
        const cloudRes = await fetchCloudAccount(key);
        const cloudAcc = (cloudRes.ok && cloudRes.found) ? cloudRes.account : null;

        if (!localAcc && !cloudAcc) {
            if (!cloudRes.ok) {
                return {
                    ok: false,
                    notFound: true,
                    offline: true,
                    typedName: cleanName,
                    error: 'Could not reach the cloud database right now, and "' + cleanName + '" is not saved on this device yet.'
                };
            }
            return {
                ok: false,
                notFound: true,
                typedName: cleanName,
                error: 'No account named "' + cleanName + '" found in the cloud database or on this device. Click "Make Account" to create it!'
            };
        }

        let chosen = null;
        let source = 'local';
        let needsCloudUpload = false;

        if (localAcc && cloudAcc) {
            const picked = pickPreferredAccount(localAcc, cloudAcc);
            chosen = picked.account;
            source = picked.winner === 'cloud' ? 'cloud' : 'merged';
            needsCloudUpload = picked.winner === 'local' && (
                !snapshotsEqual(localAcc.data, cloudAcc.data) ||
                sanitizeAvatarPhoto(localAcc.avatarPhoto) !== sanitizeAvatarPhoto(cloudAcc.avatarPhoto) ||
                localAcc.avatar !== cloudAcc.avatar ||
                accountHasPassword(chosen) !== accountHasPassword(cloudAcc)
            );
        } else if (cloudAcc) {
            chosen = cloudAcc;
            source = 'cloud';
        } else {
            chosen = localAcc;
            source = cloudRes.ok ? 'local-uploaded' : 'local';
            needsCloudUpload = !!cloudRes.ok;
        }

        // Verify password against authoritative merged account (cloud credentials always win if present)
        const alreadyActive = (currentKey === key);
        let passwordJustSet = false;
        if (!alreadyActive || opts.forceVerify) {
            if (accountHasPassword(chosen)) {
                if (!String(rawPassword || '')) {
                    return {
                        ok: false,
                        needsPassword: true,
                        accountName: chosen.name,
                        avatar: chosen.avatar || AVATARS[0],
                        avatarPhoto: sanitizeAvatarPhoto(chosen.avatarPhoto),
                        passwordHint: chosen.passwordHint || '',
                        error: 'Enter the password for "' + chosen.name + '" to sign in!'
                    };
                }
                if (!verifyAccountPassword(chosen, rawPassword)) {
                    return {
                        ok: false,
                        wrongPassword: true,
                        accountName: chosen.name,
                        passwordHint: chosen.passwordHint || '',
                        error: 'Wrong password for "' + chosen.name + '"! Please try again.'
                    };
                }
            } else if (opts.setNewPassword) {
                const pwCheck = validateNewPassword(opts.setNewPassword);
                if (!pwCheck.ok) return pwCheck;
                const salt = generatePasswordSalt();
                chosen = Object.assign({}, chosen, {
                    passwordSalt: salt,
                    passwordHash: hashPassword(pwCheck.password, salt),
                    passwordHint: sanitizePasswordHint(opts.passwordHint),
                    hasPassword: true,
                    passwordUpdatedAt: Date.now()
                });
                needsCloudUpload = true;
                passwordJustSet = true;
            } else {
                return {
                    ok: false,
                    needsPasswordSetup: true,
                    accountName: chosen.name,
                    avatar: chosen.avatar || AVATARS[0],
                    avatarPhoto: sanitizeAvatarPhoto(chosen.avatarPhoto),
                    error: '"' + chosen.name + '" does not have a password yet! Set a password below to protect your account and sign in.'
                };
            }
        }

        if (!currentKey) {
            saveActiveProgress();
        }

        const freshMap = readAccountsMap();
        freshMap[key] = Object.assign({}, chosen, {
            id: key,
            avatarPhoto: sanitizeAvatarPhoto(chosen.avatarPhoto),
            hasPassword: accountHasPassword(chosen),
            data: normalizeProfileData(chosen.data),
            cloudSynced: chosen.cloudSynced || !!cloudAcc
        });
        writeAccountsMap(freshMap);

        safeSet(ACTIVE_ACCOUNT_KEY, key);
        applySnapshotToStorage(freshMap[key].data);

        if (needsCloudUpload) {
            const up = await pushCloudAccount(freshMap[key]);
            if (up.ok) freshMap[key].cloudSynced = true;
        }

        notifyChange(freshMap[key], alreadyActive ? 'cloud-sync' : 'signin');

        return {
            ok: true,
            account: freshMap[key],
            source: source,
            alreadyActive: alreadyActive,
            passwordJustSet: passwordJustSet,
            offline: !cloudRes.ok
        };
    }

    async function updateActivePasswordAsync(currentPassword, newPassword, newHint) {
        const key = getActiveAccountKey();
        if (!key) {
            return { ok: false, error: 'Sign in to an account first to set or change your password!' };
        }
        saveActiveProgress();
        const map = readAccountsMap();
        const localAcc = map[key];
        if (!localAcc) return { ok: false, error: 'Active account not found.' };

        // Check cloud first so we verify against latest password if updated on another device
        const cloudRes = await fetchCloudAccount(key);
        const authoritative = (cloudRes.ok && cloudRes.found && cloudRes.account)
            ? mergeCredentials(localAcc, cloudRes.account)
            : localAcc;

        if (accountHasPassword(authoritative)) {
            if (!String(currentPassword || '')) {
                return { ok: false, error: 'Enter your current password first.' };
            }
            if (!verifyAccountPassword(authoritative, currentPassword)) {
                return { ok: false, error: 'Current password is wrong! Try again.' };
            }
        }

        const pwCheck = validateNewPassword(newPassword);
        if (!pwCheck.ok) return pwCheck;

        const now = Date.now();
        const salt = generatePasswordSalt();
        const updated = Object.assign({}, authoritative, {
            passwordSalt: salt,
            passwordHash: hashPassword(pwCheck.password, salt),
            passwordHint: sanitizePasswordHint(newHint),
            hasPassword: true,
            passwordUpdatedAt: now,
            lastPlayedAt: now
        });

        const freshMap = readAccountsMap();
        freshMap[key] = updated;
        writeAccountsMap(freshMap);

        const pushRes = await pushCloudAccount(updated);
        notifyChange(updated, 'password');
        return {
            ok: true,
            account: updated,
            cloudSynced: !!pushRes.ok
        };
    }

    function signOutToGuest() {
        const currentKey = getActiveAccountKey();
        if (!currentKey) {
            return { ok: true, account: null, alreadyActive: true };
        }

        saveActiveProgress({ immediate: true });
        safeRemove(ACTIVE_ACCOUNT_KEY);

        let guestData = null;
        try {
            const raw = safeGet(GUEST_BACKUP_KEY);
            if (raw) guestData = JSON.parse(raw);
        } catch (e) {}

        applySnapshotToStorage(guestData || createFreshProfileData());
        notifyChange(null, 'signout');
        return { ok: true, account: null };
    }

    function deleteAccount(rawName) {
        const key = toAccountKey(rawName);
        if (!key) return { ok: false, error: 'Invalid account.' };
        const map = readAccountsMap();
        if (!map[key]) return { ok: false, error: 'Account not found.' };

        const removedName = map[key].name;
        const wasActive = getActiveAccountKey() === key;
        if (wasActive) {
            saveActiveProgress({ immediate: true });
        }
        const freshMap = readAccountsMap();
        delete freshMap[key];
        writeAccountsMap(freshMap);

        if (wasActive) {
            safeRemove(ACTIVE_ACCOUNT_KEY);
            let guestData = null;
            try {
                const raw = safeGet(GUEST_BACKUP_KEY);
                if (raw) guestData = JSON.parse(raw);
            } catch (e) {}
            applySnapshotToStorage(guestData || createFreshProfileData());
            notifyChange(null, 'delete');
        }
        return { ok: true, removedName: removedName, wasActive: wasActive };
    }

    async function syncAllWithCloud() {
        if (!isCloudSupported()) return { ok: false, offline: true };
        const map = readAccountsMap();
        const keys = Object.keys(map);
        if (keys.length === 0) {
            cloudState = 'synced';
            return { ok: true, syncedCount: 0 };
        }

        cloudState = 'syncing';
        const activeKey = getActiveAccountKey();
        let activeUpdatedFromCloud = false;
        let syncedCount = 0;

        for (let i = 0; i < keys.length; i++) {
            const key = keys[i];
            const currentMap = readAccountsMap();
            const localAcc = currentMap[key];
            if (!localAcc) continue;

            if (key === activeKey) {
                saveActiveProgress();
            }
            const refreshedLocal = readAccountsMap()[key];
            if (!refreshedLocal) continue;

            const cloudRes = await fetchCloudAccount(key);
            if (!cloudRes.ok) {
                continue;
            }
            if (!cloudRes.found || !cloudRes.account) {
                const up = await pushCloudAccount(refreshedLocal);
                if (up.ok) syncedCount++;
                continue;
            }

            const picked = pickPreferredAccount(refreshedLocal, cloudRes.account);
            const localPhoto = sanitizeAvatarPhoto(refreshedLocal.avatarPhoto);
            const cloudPhoto = sanitizeAvatarPhoto(cloudRes.account.avatarPhoto);
            if (picked.winner === 'cloud') {
                const mergedAcc = picked.account;
                const changed = !snapshotsEqual(refreshedLocal.data, mergedAcc.data) ||
                    refreshedLocal.avatar !== mergedAcc.avatar ||
                    localPhoto !== cloudPhoto ||
                    refreshedLocal.name !== mergedAcc.name ||
                    accountHasPassword(refreshedLocal) !== accountHasPassword(mergedAcc);
                const nextMap = readAccountsMap();
                nextMap[key] = Object.assign({}, mergedAcc, { id: key, avatarPhoto: cloudPhoto, cloudSynced: true });
                writeAccountsMap(nextMap);
                if (key === getActiveAccountKey() && changed) {
                    applySnapshotToStorage(nextMap[key].data);
                    activeUpdatedFromCloud = true;
                }
                syncedCount++;
            } else {
                const mergedAcc = picked.account;
                const differs = !snapshotsEqual(mergedAcc.data, cloudRes.account.data) ||
                    mergedAcc.avatar !== cloudRes.account.avatar ||
                    localPhoto !== cloudPhoto ||
                    mergedAcc.name !== cloudRes.account.name ||
                    mergedAcc.passwordHash !== cloudRes.account.passwordHash;
                const nextMap = readAccountsMap();
                nextMap[key] = mergedAcc;
                writeAccountsMap(nextMap);
                if (differs || !refreshedLocal.cloudSynced) {
                    const up = await pushCloudAccount(mergedAcc);
                    if (up.ok) syncedCount++;
                } else {
                    syncedCount++;
                }
            }
        }

        if (activeUpdatedFromCloud) {
            notifyChange(getActiveAccount(), 'cloud-sync');
        }
        return { ok: cloudState === 'synced', syncedCount: syncedCount, activeUpdated: activeUpdatedFromCloud };
    }

    async function syncActiveNow() {
        const activeKey = getActiveAccountKey();
        if (!activeKey) return syncAllWithCloud();
        saveActiveProgress();
        return syncAllWithCloud();
    }

    function getCloudStatus() {
        return {
            enabled: isCloudSupported(),
            state: cloudState,
            lastSyncedAt: lastCloudSyncAt
        };
    }

    function updateActiveAvatar(avatarEmoji, avatarPhoto) {
        const key = getActiveAccountKey();
        if (!key) {
            return { ok: false, error: 'Sign in to an account first to save your avatar!' };
        }
        saveActiveProgress();
        const map = readAccountsMap();
        const acc = map[key];
        if (!acc) return { ok: false, error: 'Active account not found.' };
        if (avatarEmoji && AVATARS.includes(avatarEmoji)) {
            acc.avatar = avatarEmoji;
        }
        if (avatarPhoto !== undefined) {
            acc.avatarPhoto = avatarPhoto ? sanitizeAvatarPhoto(avatarPhoto) : '';
        }
        acc.lastPlayedAt = Date.now();
        map[key] = acc;
        writeAccountsMap(map);
        notifyChange(acc, 'avatar');
        pushCloudAccount(acc);
        return { ok: true, account: acc };
    }

    async function updateActiveAvatarAsync(avatarEmoji, avatarPhoto) {
        const res = updateActiveAvatar(avatarEmoji, avatarPhoto);
        if (!res.ok) return res;
        const pushRes = await pushCloudAccount(res.account);
        res.cloudSynced = !!pushRes.ok;
        if (pushRes.ok) res.account.cloudSynced = true;
        return res;
    }

    function getCloudCollectionUrl(pageToken) {
        const projectId = getFirebaseProjectId();
        let url = 'https://firestore.googleapis.com/v1/projects/' +
            encodeURIComponent(projectId) +
            '/databases/(default)/documents/' +
            CLOUD_COLLECTION + '?pageSize=300';
        if (pageToken) {
            url += '&pageToken=' + encodeURIComponent(pageToken);
        }
        return url;
    }

    function toAccountSummary(acc, isActive, isLocal, liveSnap) {
        const d = (isActive && liveSnap) ? liveSnap : (acc.data || {});
        return {
            id: acc.id,
            name: acc.name || acc.id,
            avatar: acc.avatar || '😎',
            avatarPhoto: sanitizeAvatarPhoto(acc.avatarPhoto),
            hasPassword: accountHasPassword(acc),
            passwordHint: sanitizePasswordHint(acc.passwordHint),
            isActive: !!isActive,
            isLocal: !!isLocal,
            isCloud: !!acc.cloudSynced,
            cloudSynced: !!acc.cloudSynced,
            lastPlayedAt: Number(acc.lastPlayedAt || acc.createdAt || 0) || 0,
            coins: parseInt(d.cube_arcade_coins || '100', 10) || 0,
            xp: parseInt(d.cube_arcade_xp || '0', 10) || 0,
            runnerBest: parseInt(d.cube_runner_best || '0', 10) || 0,
            vaultBest: parseInt(d.cube_rocket_vault_best || '0', 10) || 0
        };
    }

    async function listCloudAccounts(options) {
        const opts = options || {};
        if (!isCloudSupported()) {
            return { ok: false, offline: true, accounts: cloudDirectoryCache.slice() };
        }
        const now = Date.now();
        if (!opts.force && cloudDirectoryFetchedAt > 0 && (now - cloudDirectoryFetchedAt) < CLOUD_DIRECTORY_TTL_MS) {
            return { ok: true, offline: false, cached: true, accounts: cloudDirectoryCache.slice() };
        }
        try {
            const collected = [];
            let pageToken = '';
            for (let page = 0; page < 10; page++) {
                const res = await fetchWithRetry(getCloudCollectionUrl(pageToken), function () {
                    const reqInit = { method: 'GET', cache: 'no-store' };
                    const sig = buildTimeoutSignal(CLOUD_TIMEOUT_MS);
                    if (sig) reqInit.signal = sig;
                    return reqInit;
                }, 1);
                if (!res.ok) {
                    cloudState = 'offline';
                    return { ok: false, offline: true, accounts: cloudDirectoryCache.slice(), status: res.status };
                }
                const payload = await res.json();
                const docs = Array.isArray(payload.documents) ? payload.documents : [];
                for (let i = 0; i < docs.length; i++) {
                    const parsed = parseAccountFromFirestore(docs[i], '');
                    if (parsed) {
                        collected.push(parsed);
                    }
                }
                if (!payload.nextPageToken) break;
                pageToken = payload.nextPageToken;
            }
            cloudDirectoryCache = collected;
            cloudDirectoryFetchedAt = Date.now();
            cloudState = 'synced';
            lastCloudSyncAt = cloudDirectoryFetchedAt;
            return { ok: true, offline: false, accounts: collected.slice() };
        } catch (err) {
            cloudState = 'offline';
            return { ok: false, offline: true, accounts: cloudDirectoryCache.slice() };
        }
    }

    function mergeAndFilterAccounts(rawQuery, cloudAccounts) {
        const cleanQuery = normalizeDisplayName(rawQuery);
        const q = cleanQuery.toLowerCase();
        const activeKey = getActiveAccountKey();
        const liveSnap = snapshotCurrentStorage();
        const localMap = readAccountsMap();
        const byId = Object.create(null);

        const localKeys = Object.keys(localMap);
        for (let i = 0; i < localKeys.length; i++) {
            const k = localKeys[i];
            const acc = localMap[k];
            if (!acc) continue;
            byId[k] = toAccountSummary(
                Object.assign({}, acc, { id: acc.id || k }),
                k === activeKey,
                true,
                liveSnap
            );
        }

        const list = Array.isArray(cloudAccounts) ? cloudAccounts : cloudDirectoryCache;
        for (let i = 0; i < list.length; i++) {
            const c = list[i];
            if (!c || !c.id) continue;
            const k = String(c.id).toLowerCase();
            const existing = byId[k];
            const cSum = toAccountSummary(c, k === activeKey, !!existing, liveSnap);
            cSum.isCloud = true;
            cSum.cloudSynced = true;
            if (!existing) {
                byId[k] = cSum;
            } else if (k === activeKey) {
                existing.isCloud = true;
                existing.cloudSynced = true;
                existing.hasPassword = existing.hasPassword || cSum.hasPassword;
                if (!existing.passwordHint && cSum.passwordHint) existing.passwordHint = cSum.passwordHint;
                if (!existing.avatarPhoto && cSum.avatarPhoto) existing.avatarPhoto = cSum.avatarPhoto;
            } else if (cSum.lastPlayedAt >= existing.lastPlayedAt) {
                cSum.isLocal = true;
                cSum.hasPassword = cSum.hasPassword || existing.hasPassword;
                if (!cSum.passwordHint && existing.passwordHint) cSum.passwordHint = existing.passwordHint;
                if (!cSum.avatarPhoto && existing.avatarPhoto) cSum.avatarPhoto = existing.avatarPhoto;
                byId[k] = cSum;
            } else {
                existing.isCloud = true;
                existing.cloudSynced = true;
                existing.hasPassword = existing.hasPassword || cSum.hasPassword;
                if (!existing.passwordHint && cSum.passwordHint) existing.passwordHint = cSum.passwordHint;
            }
        }

        let merged = Object.keys(byId).map(function (k) { return byId[k]; });
        if (q) {
            merged = merged.filter(function (item) {
                const nm = String(item.name || '').toLowerCase();
                const id = String(item.id || '').toLowerCase();
                return nm.includes(q) || id.includes(q);
            });
        }

        const compare = function (a, b) {
            if (q) {
                const aExact = a.id === q || a.name.toLowerCase() === q;
                const bExact = b.id === q || b.name.toLowerCase() === q;
                if (aExact && !bExact) return -1;
                if (!aExact && bExact) return 1;
                const aStarts = a.name.toLowerCase().startsWith(q);
                const bStarts = b.name.toLowerCase().startsWith(q);
                if (aStarts && !bStarts) return -1;
                if (!aStarts && bStarts) return 1;
            }
            if (a.isActive && !b.isActive) return -1;
            if (!a.isActive && b.isActive) return 1;
            return b.lastPlayedAt - a.lastPlayedAt;
        };

        return typeof merged.toSorted === 'function' ? merged.toSorted(compare) : merged.sort(compare);
    }

    async function searchAccountsAsync(rawQuery, options) {
        const opts = options || {};
        const cleanQuery = normalizeDisplayName(rawQuery);
        const q = cleanQuery.toLowerCase();
        const dirRes = await listCloudAccounts({ force: !!opts.force });
        let cloudList = dirRes.accounts || [];

        if (q && q !== 'guest' && !cloudList.some(function (a) { return a.id === q; })) {
            const direct = await fetchCloudAccount(q);
            if (direct.ok && direct.found && direct.account) {
                cloudList = cloudList.concat([direct.account]);
                if (!cloudDirectoryCache.some(function (a) { return a.id === direct.account.id; })) {
                    cloudDirectoryCache.push(direct.account);
                }
            }
        }

        const accounts = mergeAndFilterAccounts(cleanQuery, cloudList);
        return {
            ok: true,
            query: cleanQuery,
            accounts: accounts,
            totalCloudCount: cloudList.length,
            offline: !!dirRes.offline
        };
    }

    function getAccountPreviewByName(rawName) {
        const key = toAccountKey(rawName);
        if (!key) return null;
        const list = mergeAndFilterAccounts(key, cloudDirectoryCache);
        return list.find(function (a) { return a.id === key; }) || null;
    }

    function getCachedCloudDirectory() {
        return cloudDirectoryCache.slice();
    }

    function listAccounts() {
        return mergeAndFilterAccounts('', []);
    }

    function onChange(cb) {
        if (typeof cb === 'function') {
            changeListeners.push(cb);
        }
    }

    saveActiveProgress();

    if (typeof window !== 'undefined' && window.addEventListener) {
        window.addEventListener('pagehide', function () {
            saveActiveProgress({ keepalive: true });
        });
        window.addEventListener('beforeunload', function () {
            saveActiveProgress({ keepalive: true });
        });
        window.addEventListener('storage', function (e) {
            if (!e || !e.key) return;
            if (e.key === ACCOUNTS_STORE_KEY || e.key === ACTIVE_ACCOUNT_KEY || PROFILE_KEYS.includes(e.key)) {
                notifyChange(getActiveAccount(), 'storage-sync');
            }
        });
    }
    if (typeof document !== 'undefined' && document.addEventListener) {
        document.addEventListener('visibilitychange', function () {
            if (document.hidden) {
                saveActiveProgress({ keepalive: true });
            } else {
                syncAllWithCloud();
            }
        });
    }

    if (typeof setTimeout === 'function' && isCloudSupported()) {
        setTimeout(function () {
            syncAllWithCloud();
        }, 350);
    }

    global.CubeAccounts = {
        AVATARS: AVATARS,
        MIN_PASSWORD_LEN: MIN_PASSWORD_LEN,
        PROFILE_KEYS: PROFILE_KEYS,
        PROFILE_DEFAULTS: PROFILE_DEFAULTS,
        getFirebaseProjectId: getFirebaseProjectId,
        getActiveAccount: getActiveAccount,
        getActiveAccountKey: getActiveAccountKey,
        accountHasPassword: accountHasPassword,
        saveActiveProgress: saveActiveProgress,
        createAccount: createAccount,
        createAccountAsync: createAccountAsync,
        signInByName: signInByName,
        signInByNameAsync: signInByNameAsync,
        updateActivePasswordAsync: updateActivePasswordAsync,
        signOutToGuest: signOutToGuest,
        deleteAccount: deleteAccount,
        updateActiveAvatar: updateActiveAvatar,
        updateActiveAvatarAsync: updateActiveAvatarAsync,
        processImageFileToAvatar: processImageFileToAvatar,
        captureVideoToAvatar: captureVideoToAvatar,
        sanitizeAvatarPhoto: sanitizeAvatarPhoto,
        listAccounts: listAccounts,
        listCloudAccounts: listCloudAccounts,
        searchAccountsAsync: searchAccountsAsync,
        mergeAndFilterAccounts: mergeAndFilterAccounts,
        getAccountPreviewByName: getAccountPreviewByName,
        getCachedCloudDirectory: getCachedCloudDirectory,
        syncAllWithCloud: syncAllWithCloud,
        syncActiveNow: syncActiveNow,
        getCloudStatus: getCloudStatus,
        sha256Hex: sha256Hex,
        onChange: onChange
    };
})(typeof window !== 'undefined' ? window : globalThis);
