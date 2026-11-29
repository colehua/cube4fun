(function (global) {
    'use strict';

    const ACCOUNTS_STORE_KEY = 'cube_arcade_accounts_v1';
    const ACTIVE_ACCOUNT_KEY = 'cube_arcade_active_account_v1';
    const GUEST_BACKUP_KEY = 'cube_arcade_guest_backup_v1';
    const DEFAULT_FIREBASE_PROJECT_ID = 'cube4fun-eefe2';
    const CLOUD_COLLECTION = 'arcade_accounts';
    const CLOUD_TIMEOUT_MS = 6500;
    const CLOUD_DEBOUNCE_MS = 1400;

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
    const CLOUD_DIRECTORY_TTL_MS = 15000;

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
    // Firebase Firestore REST Cloud Sync (Cross-Device Accounts)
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
        } catch (e) {
            // Fall through to FileReader + HTMLImageElement fallback
        }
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
        const photo = sanitizeAvatarPhoto(account.avatarPhoto);
        return {
            fields: {
                id: { stringValue: String(account.id || '') },
                name: { stringValue: String(account.name || '') },
                avatar: { stringValue: String(account.avatar || AVATARS[0]) },
                avatarPhoto: { stringValue: photo },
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
            createdAt: createdAt,
            lastPlayedAt: lastPlayedAt,
            data: normalizeProfileData(parsedData),
            cloudSynced: true
        };
    }

    async function fetchCloudAccount(key) {
        if (!isCloudSupported()) {
            return { ok: false, offline: true, found: false, account: null };
        }
        try {
            const reqInit = { method: 'GET', cache: 'no-store' };
            const sig = buildTimeoutSignal(CLOUD_TIMEOUT_MS);
            if (sig) reqInit.signal = sig;
            const res = await fetch(getCloudDocUrl(key), reqInit);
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
            const reqInit = {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(serializeAccountToFirestore(account))
            };
            if (opts.keepalive) {
                reqInit.keepalive = true;
            } else {
                const sig = buildTimeoutSignal(CLOUD_TIMEOUT_MS);
                if (sig) reqInit.signal = sig;
            }
            const res = await fetch(getCloudDocUrl(account.id), reqInit);
            if (!res.ok) {
                cloudState = 'offline';
                return { ok: false, offline: true, status: res.status };
            }
            cloudState = 'synced';
            lastCloudSyncAt = Date.now();
            // Mark local cache as cloudSynced & keep cloud directory cache fresh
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

        // Guard against a fresh/untouched profile overwriting real earned progress
        if (localHasProgress && !cloudHasProgress) {
            return { winner: 'local', account: localAcc };
        }
        if (cloudHasProgress && !localHasProgress) {
            return { winner: 'cloud', account: cloudAcc };
        }

        const localTs = Number(localAcc.lastPlayedAt) || 0;
        const cloudTs = Number(cloudAcc.lastPlayedAt) || 0;
        if (cloudTs > localTs) {
            return { winner: 'cloud', account: cloudAcc };
        }
        if (localTs > cloudTs) {
            return { winner: 'local', account: localAcc };
        }

        // Exact tie: prefer higher XP or coins
        const localXP = parseInt((localAcc.data && localAcc.data.cube_arcade_xp) || '0', 10) || 0;
        const cloudXP = parseInt((cloudAcc.data && cloudAcc.data.cube_arcade_xp) || '0', 10) || 0;
        if (cloudXP > localXP) return { winner: 'cloud', account: cloudAcc };
        if (localXP > cloudXP) return { winner: 'local', account: localAcc };
        return { winner: 'cloud', account: cloudAcc };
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
        // Always persist outgoing player's latest progress first!
        saveActiveProgress({ immediate: true });

        const chosenAvatar = AVATARS.includes(avatar) ? avatar : AVATARS[0];
        const chosenPhoto = sanitizeAvatarPhoto(opts.avatarPhoto);
        const initialData = (wasGuest && opts.importGuest)
            ? snapshotCurrentStorage()
            : createFreshProfileData();

        const now = Date.now();
        const account = {
            id: key,
            name: cleanName,
            avatar: chosenAvatar,
            avatarPhoto: chosenPhoto,
            createdAt: now,
            lastPlayedAt: now,
            data: initialData,
            cloudSynced: false
        };

        // Re-read map after saveActiveProgress in case outgoing account updated it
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

        const localMap = readAccountsMap();
        if (localMap[key]) {
            return {
                ok: false,
                duplicate: true,
                existingName: localMap[key].name,
                error: 'Account "' + localMap[key].name + '" already exists! Click "Sign In" to play on it.'
            };
        }

        // Check cloud first so we never overwrite an existing player's cloud progress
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
                error: 'Account "' + cloudCheck.account.name + '" already exists in the cloud! Click "Sign In" to load your saved progress.'
            };
        }

        const created = createAccount(cleanName, avatar, Object.assign({}, opts, { skipCloudPush: true }));
        if (!created.ok) return created;

        const pushRes = await pushCloudAccount(created.account);
        created.cloudSynced = !!pushRes.ok;
        if (pushRes.ok) {
            created.account.cloudSynced = true;
        }
        return created;
    }

    function signInByName(rawName) {
        const cleanName = normalizeDisplayName(rawName);
        if (!cleanName) {
            return { ok: false, error: 'Please type your account name to sign in!' };
        }
        const key = cleanName.toLowerCase();
        if (key === 'guest') {
            return signOutToGuest();
        }

        const map = readAccountsMap();
        if (!map[key]) {
            return {
                ok: false,
                notFound: true,
                typedName: cleanName,
                error: 'No account named "' + cleanName + '" found yet. Click "Make Account" to create it!'
            };
        }

        const currentKey = getActiveAccountKey();
        if (currentKey === key) {
            saveActiveProgress({ immediate: true });
            return { ok: true, account: map[key], alreadyActive: true };
        }

        // Persist outgoing player's latest progress before switching!
        saveActiveProgress({ immediate: true });

        const freshMap = readAccountsMap();
        const target = freshMap[key];
        writeAccountsMap(freshMap);

        safeSet(ACTIVE_ACCOUNT_KEY, key);
        applySnapshotToStorage(target.data);
        notifyChange(target, 'signin');

        return { ok: true, account: target };
    }

    async function signInByNameAsync(rawName) {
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

        // Flush outgoing player's latest progress before checking/switching
        const currentKey = getActiveAccountKey();
        if (currentKey) {
            saveActiveProgress({ immediate: true });
        }

        const mapBefore = readAccountsMap();
        const localAcc = mapBefore[key] || null;

        cloudState = 'syncing';
        const cloudRes = await fetchCloudAccount(key);
        const cloudAcc = (cloudRes.ok && cloudRes.found) ? cloudRes.account : null;

        // Neither local nor cloud has this account
        if (!localAcc && !cloudAcc) {
            if (!cloudRes.ok) {
                return {
                    ok: false,
                    notFound: true,
                    offline: true,
                    typedName: cleanName,
                    error: 'Could not reach cloud accounts right now, and "' + cleanName + '" is not saved on this device yet.'
                };
            }
            return {
                ok: false,
                notFound: true,
                typedName: cleanName,
                error: 'No account named "' + cleanName + '" found in the cloud or on this device. Click "Make Account" to create it (or open Game Mode once on the old device to sync it)!'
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
                localAcc.avatar !== cloudAcc.avatar
            );
        } else if (cloudAcc) {
            chosen = cloudAcc;
            source = 'cloud';
        } else {
            chosen = localAcc;
            source = cloudRes.ok ? 'local-uploaded' : 'local';
            needsCloudUpload = !!cloudRes.ok;
        }

        // Persist outgoing guest backup if switching from guest
        if (!currentKey) {
            saveActiveProgress();
        }

        const freshMap = readAccountsMap();
        freshMap[key] = Object.assign({}, chosen, {
            id: key,
            avatarPhoto: sanitizeAvatarPhoto(chosen.avatarPhoto),
            data: normalizeProfileData(chosen.data),
            cloudSynced: chosen.cloudSynced || !!cloudAcc
        });
        writeAccountsMap(freshMap);

        const alreadyActive = (currentKey === key);
        safeSet(ACTIVE_ACCOUNT_KEY, key);
        applySnapshotToStorage(freshMap[key].data);

        if (needsCloudUpload) {
            pushCloudAccount(freshMap[key]);
        }

        notifyChange(freshMap[key], alreadyActive ? 'cloud-sync' : 'signin');

        return {
            ok: true,
            account: freshMap[key],
            source: source,
            alreadyActive: alreadyActive,
            offline: !cloudRes.ok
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
            // Push latest progress to cloud backup before removing from this device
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

            // If this is the active account, compare against live storage first (without bumping timestamp unless changed)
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
                // Local-only legacy account -> upload automatically to cloud!
                const up = await pushCloudAccount(refreshedLocal);
                if (up.ok) syncedCount++;
                continue;
            }

            const picked = pickPreferredAccount(refreshedLocal, cloudRes.account);
            const localPhoto = sanitizeAvatarPhoto(refreshedLocal.avatarPhoto);
            const cloudPhoto = sanitizeAvatarPhoto(cloudRes.account.avatarPhoto);
            if (picked.winner === 'cloud') {
                const changed = !snapshotsEqual(refreshedLocal.data, cloudRes.account.data) ||
                    refreshedLocal.avatar !== cloudRes.account.avatar ||
                    localPhoto !== cloudPhoto ||
                    refreshedLocal.name !== cloudRes.account.name;
                const nextMap = readAccountsMap();
                nextMap[key] = Object.assign({}, cloudRes.account, { id: key, avatarPhoto: cloudPhoto, cloudSynced: true });
                writeAccountsMap(nextMap);
                if (key === getActiveAccountKey() && changed) {
                    applySnapshotToStorage(nextMap[key].data);
                    activeUpdatedFromCloud = true;
                }
                syncedCount++;
            } else {
                const differs = !snapshotsEqual(refreshedLocal.data, cloudRes.account.data) ||
                    refreshedLocal.avatar !== cloudRes.account.avatar ||
                    localPhoto !== cloudPhoto ||
                    refreshedLocal.name !== cloudRes.account.name;
                if (differs || !refreshedLocal.cloudSynced) {
                    const up = await pushCloudAccount(refreshedLocal);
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
            CLOUD_COLLECTION + '?pageSize=100';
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
            for (let page = 0; page < 3; page++) {
                const reqInit = { method: 'GET', cache: 'no-store' };
                const sig = buildTimeoutSignal(CLOUD_TIMEOUT_MS);
                if (sig) reqInit.signal = sig;
                const res = await fetch(getCloudCollectionUrl(pageToken), reqInit);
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

        // 1. Add all local accounts first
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

        // 2. Merge cloud accounts (deduplicate by id, keeping freshest stats & photo)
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
                if (!existing.avatarPhoto && cSum.avatarPhoto) existing.avatarPhoto = cSum.avatarPhoto;
            } else if (cSum.lastPlayedAt >= existing.lastPlayedAt) {
                cSum.isLocal = true;
                if (!cSum.avatarPhoto && existing.avatarPhoto) cSum.avatarPhoto = existing.avatarPhoto;
                byId[k] = cSum;
            } else {
                existing.isCloud = true;
                existing.cloudSynced = true;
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

        // If user typed a specific name not in the cached list yet, check direct doc lookup too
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

    // Save current snapshot cleanly on load (only updates timestamp if data actually changed!)
    saveActiveProgress();

    // Flush active progress to local + cloud reliably on tab exit / hide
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
                // When returning to tab, refresh from cloud in case user played on another device
                syncAllWithCloud();
            }
        });
    }

    // Kick off non-blocking background cloud sync shortly after page loads
    if (typeof setTimeout === 'function' && isCloudSupported()) {
        setTimeout(function () {
            syncAllWithCloud();
        }, 350);
    }

    global.CubeAccounts = {
        AVATARS: AVATARS,
        PROFILE_KEYS: PROFILE_KEYS,
        PROFILE_DEFAULTS: PROFILE_DEFAULTS,
        getActiveAccount: getActiveAccount,
        getActiveAccountKey: getActiveAccountKey,
        saveActiveProgress: saveActiveProgress,
        createAccount: createAccount,
        createAccountAsync: createAccountAsync,
        signInByName: signInByName,
        signInByNameAsync: signInByNameAsync,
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
        getCachedCloudDirectory: getCachedCloudDirectory,
        syncAllWithCloud: syncAllWithCloud,
        syncActiveNow: syncActiveNow,
        getCloudStatus: getCloudStatus,
        onChange: onChange
    };
})(typeof window !== 'undefined' ? window : globalThis);
