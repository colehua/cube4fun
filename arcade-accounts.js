(function (global) {
    'use strict';

    // Coins have no limit. The stored amount is a text of digits: normal amounts are counted as numbers,
    // giant ones digit by digit, so not one coin gets lost.
    const COIN_NAMES = ['thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion', 'nonillion', 'decillion'];
    const CubeCoins = {
        MOST_DIGITS: 10000, // longer texts would only make the browser slow
        // any amount as a text of digits, or null when it is no amount
        digits: function (v) {
            if (typeof v === 'number') {
                if (!Number.isFinite(v)) return null;
                if (v < 1e21) return String(Math.max(0, Math.floor(v)));
                return typeof BigInt === 'function' ? BigInt(v).toString() : v.toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 0 });
            }
            const t = String(v === null || v === undefined ? '' : v).trim();
            if (/^\d+$/.test(t)) return t.replace(/^0+(?=\d)/, '');
            return t && Number.isFinite(Number(t)) ? CubeCoins.digits(Math.max(0, Number(t))) : null;
        },
        // as a number, to compare it with a price
        num: function (v) { return Math.min(Number.MAX_VALUE, Number(CubeCoins.digits(v) || 0)); },
        // a number while it is exact, a text of digits after that (to compare two amounts)
        exact: function (v) { const t = CubeCoins.digits(v); return t === null ? 100 : t.length <= 15 ? Number(t) : t; },
        // have + plus - minus, exact and never below 0
        sum: function (have, plus, minus) {
            const t = [have, plus, minus].map(function (v) { return CubeCoins.digits(v) || '0'; });
            if (t.every(function (d) { return d.length <= 15; })) return String(Math.max(0, Number(t[0]) + Number(t[1]) - Number(t[2])));
            if (typeof BigInt !== 'function') return CubeCoins.digits(Math.max(0, CubeCoins.num(t[0]) - CubeCoins.num(t[2]) + CubeCoins.num(t[1])));
            const r = BigInt(t[0]) + BigInt(t[1]) - BigInt(t[2]);
            return r > BigInt(0) ? r.toString() : '0';
        },
        // for small places: 1234567, then 1.23 quadrillion, then 1.23×10^45
        show: function (v) {
            const t = CubeCoins.digits(v);
            if (t === null) return String(v);
            if (t.length <= 12) return t;
            const k = Math.floor((t.length - 1) / 3), cut = t.length - k * 3, name = COIN_NAMES[k - 1];
            return name ? t.slice(0, cut) + '.' + t.slice(cut, cut + 2) + ' ' + name : t[0] + '.' + t.slice(1, 3) + '×10^' + (t.length - 1);
        },
        // for big places: 1,234,567,890,123,456
        full: function (v) {
            const t = CubeCoins.digits(v);
            if (t === null) return String(v);
            if (t.length > 120) return CubeCoins.show(t) + ' (' + t.length + ' digits)';
            return t.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        }
    };
    global.CubeCoins = CubeCoins;

    const ACCOUNTS_STORE_KEY = 'cube_arcade_accounts_v1';
    const ACTIVE_ACCOUNT_KEY = 'cube_arcade_active_account_v1';
    const GUEST_BACKUP_KEY = 'cube_arcade_guest_backup_v1';
    const DEFAULT_FIREBASE_PROJECT_ID = 'cube4fun-eefe2';
    const CLOUD_COLLECTION = 'arcade_accounts';
    const CLOUD_TIMEOUT_MS = 9000;
    const CLOUD_DEBOUNCE_MS = 400;

    // Minimal fetchLater() polyfill (modern-web-guidance: full-session-analytics)
    // Used as a crash/tab-close safety net for dirty progress PATCHes (<64KB) in Firefox/Safari.
    if (typeof global.fetchLater !== 'function' && typeof document !== 'undefined') {
        global.fetchLater = function fetchLater(url, init) {
            const opts = init || {};
            let timeoutHandle;
            let activated = false;

            function sendNow() {
                if (!(opts.signal && opts.signal.aborted)) {
                    try {
                        if (
                            (typeof Request !== 'undefined' && 'keepalive' in Request.prototype) ||
                            opts.method !== 'POST' ||
                            opts.headers
                        ) {
                            fetch(url, Object.assign({}, opts, { keepalive: true })).catch(function () {});
                            activated = true;
                        } else if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
                            activated = navigator.sendBeacon(url, opts.body);
                        }
                    } catch (e) {}
                }
                destroy();
            }

            function destroy() {
                document.removeEventListener('visibilitychange', sendNow);
                clearTimeout(timeoutHandle);
            }

            if (document.visibilityState === 'hidden') {
                if (typeof queueMicrotask === 'function') queueMicrotask(sendNow);
                else setTimeout(sendNow, 0);
            } else {
                document.addEventListener('visibilitychange', sendNow);
                if (typeof opts.activateAfter === 'number' && opts.activateAfter >= 0) {
                    timeoutHandle = setTimeout(sendNow, opts.activateAfter);
                }
            }

            if (opts.signal) {
                opts.signal.addEventListener('abort', destroy);
            }

            return {
                get activated() {
                    return activated;
                }
            };
        };
    }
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
        slowmo: 0,
        lucky: 0,
        revive: 0,
        drone: 0,
        fever: 0,
        stomp: 0,
        powerupsEnabled: true,
        disabledUpgrades: [],
        cubeSkin: 'default',
        switchSkin: 'neon',
        unlockedCubeSkins: ['default'],
        unlockedSwitchSkins: ['neon']
    });

    // Every per-player progress key shared across Switch Arcade (games.html) & Secret Rocket Vault (rocket-vault.html)
    const PROFILE_DEFAULTS = {
        cube_arcade_coins: '100',
        cube_arcade_coin_ledger: '{}',
        cube_arcade_xp: '0',
        cube_arcade_upgrades: DEFAULT_UPGRADES_JSON,
        cube_arcade_admin_pw_hash: '',
        cube_arcade_liked_games: '{}',
        cube_arcade_play_history: '{"clearedAt":0,"items":[]}',
        cube_cinema_quiz_claimed: '[]',
        cube_cinema_watched: '[]',
        cube_runner_best: '0',
        cube_snake_best: '3',
        cube_breaker_best: '0',
        cube_space_best: '0',
        cube_2048_best: '0',
        cube_simon_best: '0',
        cube_reflex_best: '0.00',
        cube_blitz_best: '0',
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
        cube_balloon_best: '0',
        cube_tetris_best: '0',
        cube_racer_best: '0',
        cube_pvz_best: '0',
        cube_pvz_vase_best: '0',
        cube_pvz_vase_all_best: '0',
        cube_pvz_level: '1',
        cube_pvz_loadout: '',
        cube_garden_save: '', // Cube a Garden: beds, seeds, basket and garden coins
        cube_pvz_zombies: '',
        cube_crush_best: '0',
        cube_jump_best: '0',
        cube_golf_best: '0',
        cube_fish_best: '0',
        cube_pizza_best: '0',
        cube_archery_best: '0',
        cube_circle_best: '0',
        cube_obby_best: '0',
        cube_obby_stage_best: '0', // the last stage that is open
        cube_obby_win_best: '0',
        cube_obby_fast_ms: '0', // the fastest time from stage 1 to the end, in milliseconds
        cube_total_prize_best: '0', // 1 = the prize of the giant goal of all players is paid
        cube_smashfest_level_best: '0', // the last level that is open
        cube_smashfest_stars: '', // one digit for every level
        cube_bonk_own: '', // Bonk the Dummy: the gadgets that were bought
        cube_bonk_level_best: '0', // the dummy that waits for you
        cube_slither_best: '0',
        cube_redlight_best: '0',
        cube_tank_best: '0',
        cube_td_best: '0',
        cube_soccer_best: '0',
        cube_hockey_best: '0',
        cube_pinball_best: '0',
        cube_bowling_best: '0',
        cube_knife_best: '0',
        cube_miner_best: '0',
        cube_clicker_best: '0',
        cube_dalgona_best: '0',
        cube_marbles_best: '0',
        cube_glassbridge_best: '0',
        cube_squidfinal_best: '0',
        cube_mingle_best: '0',
        cube_pentathlon_best: '0',
        cube_ddakji_best: '0',
        cube_suika_best: '0',
        cube_parking_best: '0',
        cube_rhythm_best: '0',
        cube_asteroids_best: '0',
        cube_holeio_best: '0',
        cube_digdug_best: '0',
        cube_pacmaze_best: '0',
        cube_volleyball_best: '0',
        cube_plinko_best: '0',
        cube_jetski_best: '0',
        cube_colorsort_best: '0',
        cube_dragon_best: '0',
        cube_smashfest_best: '0',
        cube_brawl_best: '0',
        cube_vampire_best: '0',
        cube_angry_best: '0',
        cube_jetpack_best: '0',
        cube_fruit_best: '0',
        cube_billiards_best: '0',
        cube_sub_best: '0',
        cube_climb_best: '0',
        cube_laser_best: '0',
        cube_sumo_best: '0',
        cube_whip_best: '0',
        cube_baseball_best: '0',
        cube_boxing_best: '0',
        cube_skate_best: '0',
        cube_ski_best: '0',
        cube_surf_best: '0',
        cube_tennis_best: '0',
        cube_bmx_best: '0',
        cube_f1_best: '0',
        cube_darts_best: '0',
        cube_karate_best: '0',
        cube_curling_best: '0',
        cube_dodgeball_best: '0',
        cube_mech_best: '0',
        cube_sniper_best: '0',
        cube_zombie_best: '0',
        cube_heli_best: '0',
        cube_wizard_best: '0',
        cube_pirate_best: '0',
        cube_ninja_best: '0',
        cube_bomber_best: '0',
        cube_turret_best: '0',
        cube_brawler_best: '0',
        cube_gladiator_best: '0',
        cube_alien_best: '0',
        cube_mine_best: '0',
        cube_connect4_best: '0',
        cube_battleship_best: '0',
        cube_checkers_best: '0',
        cube_memory_best: '0',
        cube_pipes_best: '0',
        cube_blocks_best: '0',
        cube_wordle_best: '0',
        cube_stuff_best: '0',
        cube_bestdrawing_best: '0',
        cube_mygame_best: '0',
        cube_polarity_best: '0',
        cube_shadowmaze_best: '0',
        cube_beatmaker_best: '0',
        cube_orbitsling_best: '0',
        cube_railswitch_best: '0',
        cube_alchemylab_best: '0',
        cube_mintdetective_best: '0',
        cube_untangle_best: '0',
        cube_gobblox_best: '0',
        cube_gobblox_easy_best: '0',
        cube_gobblox_normal_best: '0',
        cube_gobblox_hard_best: '0',
        cube_bonkdummy_best: '0',
        cube_hideseek_best: '0',
        cube_hideseek_tell_best: '0', // Hide and Seek: "tell the seeker", 1 = bought
        cube_tycoon_best: '0',
        cube_tycoon_save: '', // Cube Tycoon: the one factory of the time before the worlds
        cube_tycoon_worlds: '', // Cube Tycoon: all worlds with their names, factories, cash, stars and gear; perks and codes
        cube_jumper_best: '0',
        cube_jumper_save: '', // Cube Jumper: strength, wins, gear, pets, roads
        cube_craft_books: '', // the giant library: the page where you are in every book
        cube_books_done: '', // puzzles and tricks that are solved
        cube_books_way: '', // books where you choose the way: ends that you found, and your bag
        cube_books_mine: '', // your own stories
        cube_gobblox_gun_best: '0', // the cube gun of Gobblox Escape, 1 = bought
        cube_cubegarden_best: '0',
        cube_boomerang_best: '0',
        cube_mahjong_best: '0',
        cube_sudoku_best: '0',
        cube_nonogram_best: '0',
        cube_tower_best: '0',
        cube_burger_best: '0',
        cube_sushi_best: '0',
        cube_lemonade_best: '0',
        cube_farm_best: '0',
        cube_claw_best: '0',
        cube_gravity_best: '0',
        cube_snakeio_best: '0',
        cube_piano_best: '0',
        cube_rope_best: '0',
        cube_stackjump_best: '0',
        cube_draw_best: '0',
        cube_bossrush_best: '0',
        cube_mazeescape_best: '0',
        cube_cubecraft_best: '0',
        cube_coverrun_best: '0',
        cube_trainescape_best: '0',
        cube_floorislava_best: '0',
        cube_siegecatapult_best: '0',
        cube_ufoabduct_best: '0',
        cube_pirateship_best: '0',
        cube_snowboard_best: '0',
        cube_battle_best: '0',
        cube_battle_guns: '{}',
        cube_logbalance_best: '0',
        cube_mega200_bests: '{}',
        cube_game_stars: '{}',
        cube_gm2_orbit_best: '0',
        cube_gm2_prism_best: '0',
        cube_gm2_stack3d_best: '0',
        cube_gm2_skyhop_best: '0',
        cube_gm2_vortex_best: '0',
        cube_gm2_lumina_best: '0',
        cube_gm3_vaultlaser_best: '0',
        cube_gm3_cyberpin_best: '0',
        cube_gm3_dragonraid_best: '0',
        cube_gm3_driftapex_best: '0',
        cube_gm3_crystaldrop_best: '0',
        cube_gm3_shadowarena_best: '0',
        cube_rocket_vault_best: '0',
        cube_vault_finder_claimed: null,
        cube_vault_daily_date: null,
        cube_vault_cole_claimed: null,
        cube_cubecraft_op_owned: null,
        cube_cubecraft_realistic_owned: null,
        cube_cubecraft_starter_owned: null
    };

    const PROFILE_KEYS = Object.keys(PROFILE_DEFAULTS);
    const changeListeners = [];
    const sessionConflictListeners = [];
    const memoryStorage = Object.create(null);
    const pendingPushTimers = Object.create(null);
    const hasSyncedCloudSinceBoot = Object.create(null);
    const inFlightSyncByKey = Object.create(null);
    const fetchLaterControllers = Object.create(null);

    const TAB_SESSION_KEY = 'cube_arcade_tab_session_id_v1';
    const LOCAL_PRESENCE_KEY = 'cube_arcade_local_presence_v1';
    const PRESENCE_CHANNEL_NAME = 'cube4fun_arcade_presence_v1';
    const SESSION_TTL_MS = 90000;
    const HEARTBEAT_INTERVAL_MS = 10000;
    const MAX_TRACKED_SESSIONS = 8;

    let cloudState = 'idle'; // 'idle' | 'syncing' | 'synced' | 'offline'
    let lastCloudSyncAt = 0;
    let cloudDirectoryCache = [];
    let cloudDirectoryFetchedAt = 0;
    const CLOUD_DIRECTORY_TTL_MS = 10000;

    function createTabSessionId() {
        try {
            if (typeof sessionStorage !== 'undefined') {
                const existing = sessionStorage.getItem(TAB_SESSION_KEY);
                if (existing && /^s_[a-z0-9_]{6,48}$/i.test(existing)) {
                    return existing;
                }
            }
        } catch (e) {}
        let rand = '';
        try {
            if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
                const buf = new Uint8Array(8);
                crypto.getRandomValues(buf);
                for (let i = 0; i < buf.length; i++) rand += buf[i].toString(16).padStart(2, '0');
            }
        } catch (e) {}
        if (!rand) {
            rand = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);
        }
        const id = 's_' + Date.now().toString(36) + '_' + rand.slice(0, 12);
        try {
            if (typeof sessionStorage !== 'undefined') {
                sessionStorage.setItem(TAB_SESSION_KEY, id);
            }
        } catch (e) {}
        return id;
    }

    const SESSION_ID = createTabSessionId();
    const knownRemoteSessionsByKey = Object.create(null);
    const broadcastPeersByKey = Object.create(null);
    let sessionConflictState = {
        active: false,
        accountId: '',
        accountName: '',
        otherCount: 0,
        message: '',
        detectedAt: 0
    };
    let userDismissedForAccount = '';
    let lastAnnouncedSignature = '';
    let priorFocusBeforeBanner = null;
    let presenceHeartbeatTimer = null;
    let presenceInFlight = null;
    let lastFocusPresenceCheckAt = 0;
    let presenceChannel = null;
    let modalObserverAttached = false;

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
    const MAX_FACE_SIGNATURE_CHARS = 4096;
    const CURRENT_FACE_SIG_VERSION = 4;
    const FACE_MATCH_THRESHOLD = 0.60; // tightened from 0.54: a different person's face (e.g. a parent's) must NOT pass
    let activeFocusGrid = null; // ⭕ enrolled circled-focus grid applied to the next verification extractions
    function focusGridOfSignature(sigStr) {
        const clean = sanitizeFaceSignature(sigStr);
        if (!clean) return null;
        try { const o = JSON.parse(clean); return (Array.isArray(o.focus) && o.focus.length === 64) ? o.focus : null; } catch (e) { return null; }
    }
    const FACE_IDENTIFY_MARGIN = 0.03;
    // Live/photo verification retries the face crop at small offsets and zooms
    // and keeps the best score, so sitting a little closer, farther, or
    // off-center does not fail a scan that would pass perfectly framed.
    const FACE_CROP_VARIANTS = [
        {},
        { dx: 0.06 }, { dx: -0.06 }, { dy: 0.06 }, { dy: -0.06 },
        { dx: 0.11 }, { dx: -0.11 }, { dy: 0.10 }, { dy: -0.10 },
        { zoom: 0.80 }, { zoom: 0.90 }, { zoom: 1.12 }, { zoom: 1.24 },
        { dx: 0.07, dy: 0.06 }, { dx: -0.07, dy: -0.06 }
    ];

    function sanitizeAvatarPhoto(raw) {
        if (typeof raw !== 'string') return '';
        const trimmed = raw.trim();
        if (!trimmed || trimmed.length > MAX_AVATAR_PHOTO_CHARS) return '';
        if (!/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) return '';
        return trimmed;
    }

    function sanitizeFaceSignature(raw) {
        if (!raw) return '';
        let obj = raw;
        if (typeof raw === 'string') {
            const trimmed = raw.trim();
            if (!trimmed || trimmed.length > MAX_FACE_SIGNATURE_CHARS) return '';
            try { obj = JSON.parse(trimmed); } catch (e) { return ''; }
        }
        if (!obj || typeof obj !== 'object' || (obj.v !== 1 && obj.v !== 2 && obj.v !== 3 && obj.v !== 4)) return '';
        if (!Array.isArray(obj.lum) || obj.lum.length !== 64) return '';
        if (!Array.isArray(obj.hog) || obj.hog.length !== 64) return '';
        if (!Array.isArray(obj.chr) || obj.chr.length !== 32) return '';
        const clean = {
            v: obj.v,
            lum: obj.lum.map(function (n) { return Math.max(-400, Math.min(400, Math.round(Number(n) || 0))); }),
            hog: obj.hog.map(function (n) { return Math.max(0, Math.min(1000, Math.round(Number(n) || 0))); }),
            chr: obj.chr.map(function (n) { return Math.max(-400, Math.min(400, Math.round(Number(n) || 0))); }),
            std: Math.max(0, Math.min(255, Math.round(Number(obj.std) || 0))),
            skin: Math.max(0, Math.min(100, Math.round(Number(obj.skin) || 0)))
        };
        if (obj.v >= 3) {
            if (!Array.isArray(obj.eye) || obj.eye.length !== 12) return '';
            if (!Array.isArray(obj.moles) || obj.moles.length !== 32) return '';
            clean.eye = obj.eye.map(function (n) { return Math.max(-500, Math.min(500, Math.round(Number(n) || 0))); });
            clean.moles = obj.moles.map(function (n) { return Math.max(0, Math.min(1000, Math.round(Number(n) || 0))); });
        }
        if (obj.v >= 4) {
            if (!Array.isArray(obj.hair) || obj.hair.length !== 6) return '';
            if (!Array.isArray(obj.profile) || obj.profile.length !== 6) return '';
            if (!Array.isArray(obj.perm) || obj.perm.length !== 8) return '';
            clean.hair = obj.hair.map(function (n) { return Math.max(-500, Math.min(500, Math.round(Number(n) || 0))); });
            clean.profile = obj.profile.map(function (n) { return Math.max(-500, Math.min(500, Math.round(Number(n) || 0))); });
            clean.perm = obj.perm.map(function (n) { return Math.max(-500, Math.min(500, Math.round(Number(n) || 0))); });
        }
        // ⭕ User-circled focus parts (8x8 grid over the face crop) — optional on any v3+ signature;
        // when present, extraction + scoring focus ONLY on the circled cells.
        if (Array.isArray(obj.focus) && obj.focus.length === 64) {
            clean.focus = obj.focus.map(function (n) { return Number(n) ? 1 : 0; });
        }
        // 🤳 128 numbers of the face network (arcade-face-net.js): much safer than the patterns above
        if (Array.isArray(obj.net) && obj.net.length === 128 && obj.net.every(function (n) { return typeof n === 'number' && isFinite(n) && Math.abs(n) <= 1000; })) {
            clean.net = obj.net.map(function (n) { return Math.round(n); });
        }
        const out = JSON.stringify(clean);
        return out.length <= MAX_FACE_SIGNATURE_CHARS ? out : '';
    }

    function accountHasFaceScan(acc) {
        if (!acc || !acc.faceScanRequired) return false;
        return !!(sanitizeAvatarPhoto(acc.facePhoto) || sanitizeFaceSignature(acc.faceSignature));
    }

    // v4 signatures make recognition easier & more accurate for the real owner by
    // combining permanent facial traits + requested personal descriptors:
    // - Background is 100% masked out of the oval (room changes never break login).
    // - Permanent mid-face core (`lum`, `hog`, `chr`) + permanent facial structure
    //   landmarks that never disappear (`perm`: brow bridge, eye depth, nose bridge,
    //   cheekbone geometry, permanent marks).
    // - Permanent Eye Color (`eye`: white-balance normalized left/right iris color).
    // - Permanent Mole / Beauty Mark map (`moles`, matched with shift tolerance).
    // - Crown Hair Color (`hair`: sampled cleanly inside the top head oval).
    // - Natural Boy / Girl facial presentation profile cues (`profile`).
    function extractFaceSignatureFromRGBA(rgba, size, opts) {
        const version = (opts && opts.legacy)
            ? 1
            : ((opts && (opts.version === 1 || opts.version === 2 || opts.version === 3)) ? opts.version : CURRENT_FACE_SIG_VERSION);
        const legacy = version === 1;
        const isV3 = version >= 3;
        const isV4 = version >= 4;
        const N = size || 48;
        if (!rgba || rgba.length < N * N * 4) {
            return { ok: false, error: 'Could not read face pixels.' };
        }
        const rawR = new Float32Array(N * N);
        const rawG = new Float32Array(N * N);
        const rawB = new Float32Array(N * N);
        const rawLum = new Float32Array(N * N);
        const rawCb = new Float32Array(N * N);
        const rawCr = new Float32Array(N * N);
        const mask = new Uint8Array(N * N);
        const cx = (N - 1) * 0.5;
        const cy = (N - 1) * 0.5;
        const rx = N * 0.44;
        const ry = N * 0.47;
        // Immutable mid-face core (eyes + brow bridge + nose bridge + upper cheeks):
        // strictly excludes room background, top/side hair (y < 0.25*N), and
        // upper-lip mustache/beard/chin (y >= 0.65*N).
        const coreYMin = Math.floor(N * 0.25);      // 12 on 48x48
        const coreYMax = Math.floor(N * 0.646);     // 31 (exclusive -> rows 12..30)
        const coreCy = (coreYMin + coreYMax - 1) * 0.5;
        const coreRx = N * 0.36;
        const coreRy = (coreYMax - coreYMin) * 0.62;
        const coreXMin = isV3 ? Math.max(0, Math.floor(cx - coreRx)) : 0;
        const coreXMax = isV3 ? Math.min(N, Math.ceil(cx + coreRx)) : N;
        const focusSpanX = Math.max(1, coreXMax - coreXMin);
        const focusSpanY = Math.max(1, coreYMax - coreYMin);
        // ⭕ Circled-focus mask (optional): only cells the user circled at enrollment count.
        // The 8x8 grid is indexed over the same core region as lumGrid, so UI circles map 1:1
        // onto the focused cells. Falls back to the full core if <80 pixels are circled.
        const focusGrid = (isV3 && opts && Array.isArray(opts.focusGrid) && opts.focusGrid.length === 64)
            ? opts.focusGrid.map(function (n) { return Number(n) ? 1 : 0; }) : null;
        const focusCellOn = function (x, y) {
            if (!focusGrid) return false;
            const gx = Math.max(0, Math.min(7, Math.floor(((x - coreXMin) / focusSpanX) * 8)));
            const gy = Math.max(0, Math.min(7, Math.floor(((y - coreYMin) / focusSpanY) * 8)));
            return focusGrid[gy * 8 + gx] === 1;
        };
        let useFocus = false;
        if (focusGrid) {
            let fc = 0;
            for (let y2 = coreYMin; y2 < coreYMax; y2++) {
                const cdy2 = (y2 - coreCy) / coreRy;
                for (let x2 = 0; x2 < N; x2++) {
                    const cdx2 = (x2 - cx) / coreRx;
                    if (cdx2 * cdx2 + cdy2 * cdy2 <= 1.0 && focusCellOn(x2, y2)) fc++;
                }
            }
            useFocus = fc >= 80;
        }

        let count = 0;
        let sumY = 0;
        let skinCount = 0;

        for (let y = 0; y < N; y++) {
            const dy = (y - cy) / ry;
            const cdy = (y - coreCy) / coreRy;
            for (let x = 0; x < N; x++) {
                const dx = (x - cx) / rx;
                const cdx = (x - cx) / coreRx;
                const idx = y * N + x;
                const p = idx * 4;
                const r = rgba[p];
                const g = rgba[p + 1];
                const b = rgba[p + 2];
                const lum = 0.299 * r + 0.587 * g + 0.114 * b;
                const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
                const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
                rawR[idx] = r;
                rawG[idx] = g;
                rawB[idx] = b;
                rawLum[idx] = lum;
                rawCb[idx] = cb;
                rawCr[idx] = cr;
                const inRegion = isV3
                    ? (y >= coreYMin && y < coreYMax && (cdx * cdx + cdy * cdy <= 1.0) && (!useFocus || focusCellOn(x, y)))
                    : (dx * dx + dy * dy <= 1.0);
                if (inRegion) {
                    mask[idx] = 1;
                    sumY += lum;
                    count++;
                    if (cb >= 72 && cb <= 135 && cr >= 128 && cr <= 180) {
                        skinCount++;
                    }
                }
            }
        }
        if (count < 80) return { ok: false, error: 'Face frame is too small.' };
        let meanY = sumY / count;
        let varY = 0;
        for (let i = 0; i < N * N; i++) {
            if (mask[i]) {
                const d = rawLum[i] - meanY;
                varY += d * d;
            }
        }
        let stdY = Math.sqrt(varY / count);
        if (stdY < 4) {
            return { ok: false, error: 'No face visible — uncover the camera and face the light!' };
        }

        // Low-light lift computed strictly over masked core pixels so dim rooms
        // produce the exact same signature as bright rooms without background/hair bias.
        if (stdY < 45) {
            const liftScale = Math.min(4, 45 / stdY);
            const liftOffset = 110 - meanY * liftScale;
            for (let i = 0; i < N * N; i++) {
                rawLum[i] = Math.max(0, Math.min(255, rawLum[i] * liftScale + liftOffset));
                rawCb[i] = Math.max(0, Math.min(255, 128 + (rawCb[i] - 128) * liftScale));
                rawCr[i] = Math.max(0, Math.min(255, 128 + (rawCr[i] - 128) * liftScale));
                rawR[i] = Math.max(0, Math.min(255, rawR[i] * liftScale));
                rawG[i] = Math.max(0, Math.min(255, rawG[i] * liftScale));
                rawB[i] = Math.max(0, Math.min(255, rawB[i] * liftScale));
            }
            meanY = 110;
            stdY = 45;
        }

        // Light 3x3 box blur for shift tolerance. In v3, blur ONLY averages pixels
        // inside coreMask so hair/mustache/background borders NEVER bleed inward!
        const smooth = new Float32Array(N * N);
        for (let y = 0; y < N; y++) {
            for (let x = 0; x < N; x++) {
                const idx0 = y * N + x;
                if (isV3 && !mask[idx0]) { smooth[idx0] = meanY; continue; }
                let s = 0, c = 0;
                for (let oy = -1; oy <= 1; oy++) {
                    const yy = y + oy;
                    if (yy < 0 || yy >= N) continue;
                    for (let ox = -1; ox <= 1; ox++) {
                        const xx = x + ox;
                        if (xx < 0 || xx >= N) continue;
                        const nIdx = yy * N + xx;
                        if (isV3 && !mask[nIdx]) continue;
                        s += rawLum[nIdx];
                        c++;
                    }
                }
                smooth[idx0] = s / (c || 1);
            }
        }

        // 1) 8x8 illumination-normalized luminance grid (64 dims).
        // In v3, maps the immutable mid-face core (coreYMin..coreYMax, coreX) cleanly
        // across all 8x8 cells for high spatial resolution on eyes, nose & cheeks!
        const lumGrid = new Array(64).fill(0);
        const gridYMin = isV3 ? coreYMin : 0;
        const gridYMax = isV3 ? coreYMax : N;
        const cellW8 = (coreXMax - coreXMin) / 8;
        const cellH8 = (gridYMax - gridYMin) / 8;
        for (let gy = 0; gy < 8; gy++) {
            for (let gx = 0; gx < 8; gx++) {
                let s = 0, c = 0;
                const y0 = Math.floor(gridYMin + gy * cellH8), y1 = Math.max(y0 + 1, Math.floor(gridYMin + (gy + 1) * cellH8));
                const x0 = Math.floor(coreXMin + gx * cellW8), x1 = Math.max(x0 + 1, Math.floor(coreXMin + (gx + 1) * cellW8));
                for (let y = y0; y < Math.min(N, y1); y++) {
                    for (let x = x0; x < Math.min(N, x1); x++) {
                        const idx = y * N + x;
                        if (!legacy && !mask[idx]) continue;
                        s += (smooth[idx] - meanY) / stdY;
                        c++;
                    }
                }
                lumGrid[gy * 8 + gx] = c ? Math.max(-400, Math.min(400, Math.round((s / c) * 100))) : 0;
            }
        }

        // 2) 4x4 x 4-bin edge orientation histogram (64 dims) + gradient energy check
        // In v3, gradients only use inside-mask neighbors so hair/mustache boundaries never leak!
        const hog = new Float32Array(64);
        const cellW4 = (coreXMax - coreXMin) / 4;
        const cellH4 = (gridYMax - gridYMin) / 4;
        let gradEnergy = 0;
        let gradCount = 0;
        for (let y = 1; y < N - 1; y++) {
            const cy4 = Math.max(0, Math.min(3, Math.floor((y - gridYMin) / (cellH4 || 1))));
            for (let x = 1; x < N - 1; x++) {
                const idx = y * N + x;
                if (!mask[idx]) continue;
                const lVal = (!isV3 || mask[idx - 1]) ? smooth[idx - 1] : smooth[idx];
                const rVal = (!isV3 || mask[idx + 1]) ? smooth[idx + 1] : smooth[idx];
                const uVal = (!isV3 || mask[idx - N]) ? smooth[idx - N] : smooth[idx];
                const dVal = (!isV3 || mask[idx + N]) ? smooth[idx + N] : smooth[idx];
                const gxVal = rVal - lVal;
                const gyVal = dVal - uVal;
                const mag = Math.hypot(gxVal, gyVal);
                gradEnergy += mag;
                gradCount++;
                let ang = Math.atan2(gyVal, gxVal);
                if (ang < 0) ang += Math.PI;
                const bin = Math.min(3, Math.floor((ang / Math.PI) * 4));
                const cx4 = Math.max(0, Math.min(3, Math.floor((x - coreXMin) / (cellW4 || 1))));
                hog[(cy4 * 4 + cx4) * 4 + bin] += mag;
            }
        }
        const avgGrad = gradEnergy / (gradCount || 1);
        if (avgGrad < 2.0) {
            return { ok: false, error: 'Face looks blurry or blank — center your face clearly inside the oval!' };
        }
        let hogNorm = 0;
        for (let i = 0; i < 64; i++) hogNorm += hog[i] * hog[i];
        hogNorm = Math.sqrt(hogNorm) || 1;
        const hogOut = new Array(64);
        for (let i = 0; i < 64; i++) {
            hogOut[i] = Math.max(0, Math.min(1000, Math.round((hog[i] / hogNorm) * 1000)));
        }

        // 3) 4x4 zero-mean chromaticity grid (Cb, Cr -> 32 dims)
        let meanCb = 0, meanCr = 0;
        for (let i = 0; i < N * N; i++) {
            if (mask[i]) { meanCb += rawCb[i]; meanCr += rawCr[i]; }
        }
        meanCb /= count;
        meanCr /= count;
        const chrOut = new Array(32).fill(0);
        for (let gy = 0; gy < 4; gy++) {
            for (let gx = 0; gx < 4; gx++) {
                let sCb = 0, sCr = 0, c = 0;
                const y0 = Math.floor(gridYMin + gy * cellH4), y1 = Math.max(y0 + 1, Math.floor(gridYMin + (gy + 1) * cellH4));
                const x0 = Math.floor(coreXMin + gx * cellW4), x1 = Math.max(x0 + 1, Math.floor(coreXMin + (gx + 1) * cellW4));
                for (let y = y0; y < Math.min(N, y1); y++) {
                    for (let x = x0; x < Math.min(N, x1); x++) {
                        const idx = y * N + x;
                        if (!legacy && !mask[idx]) continue;
                        sCb += (rawCb[idx] - meanCb);
                        sCr += (rawCr[idx] - meanCr);
                        c++;
                    }
                }
                const outIdx = (gy * 4 + gx) * 2;
                chrOut[outIdx] = c ? Math.max(-400, Math.min(400, Math.round((sCb / c) * 10))) : 0;
                chrOut[outIdx + 1] = c ? Math.max(-400, Math.min(400, Math.round((sCr / c) * 10))) : 0;
            }
        }

        const sigObj = {
            v: version,
            lum: lumGrid,
            hog: hogOut,
            chr: chrOut,
            std: Math.round(stdY),
            skin: Math.round((skinCount / count) * 100)
        };
        if (useFocus) sigObj.focus = focusGrid.slice(); // ⭕ remember the circled parts so scans focus identically

        if (isV3) {
            // 4) Permanent Eye Color Signature (12 dims: 6 per eye — Left + Right iris chroma
            // relative to core skin white-balance so lighting shifts don't fool eye color!)
            const eyeOut = new Array(12).fill(0);
            const eyeBoxes = [
                { x0: Math.floor(N * 0.23), x1: Math.ceil(N * 0.44), y0: Math.floor(N * 0.30), y1: Math.ceil(N * 0.48) },
                { x0: Math.floor(N * 0.56), x1: Math.ceil(N * 0.77), y0: Math.floor(N * 0.30), y1: Math.ceil(N * 0.48) }
            ];
            let skinMeanR = 0, skinMeanG = 0, skinMeanB = 0, skinLumSum = 0, skinN = 0;
            for (let y = coreYMin; y < coreYMax; y++) {
                for (let x = coreXMin; x < coreXMax; x++) {
                    const idx = y * N + x;
                    if (!mask[idx]) continue;
                    if (rawLum[idx] >= meanY - 0.15 * stdY) {
                        skinMeanR += rawR[idx]; skinMeanG += rawG[idx]; skinMeanB += rawB[idx];
                        skinLumSum += rawLum[idx]; skinN++;
                    }
                }
            }
            if (skinN > 0) { skinMeanR /= skinN; skinMeanG /= skinN; skinMeanB /= skinN; skinLumSum /= skinN; }
            else { skinMeanR = meanY; skinMeanG = meanY; skinMeanB = meanY; skinLumSum = meanY; }
            const skinChromaNorm = Math.max(20, skinMeanR + skinMeanG + skinMeanB);
            const skinRn = skinMeanR / skinChromaNorm, skinGn = skinMeanG / skinChromaNorm, skinBn = skinMeanB / skinChromaNorm;

            for (let ei = 0; ei < 2; ei++) {
                const box = eyeBoxes[ei];
                const pix = [];
                for (let y = box.y0; y < box.y1; y++) {
                    for (let x = box.x0; x < box.x1; x++) {
                        const idx = y * N + x;
                        if (mask[idx]) pix.push(idx);
                    }
                }
                pix.sort(function (a, b) { return rawLum[a] - rawLum[b]; });
                // Sample darkest ~38% of eye ROI (the iris/pupil ring, excluding bright skin/sclera)
                const takeN = Math.max(4, Math.floor(pix.length * 0.38));
                let sCb = 0, sCr = 0, sR = 0, sG = 0, sB = 0, sL = 0;
                for (let k = 0; k < takeN && k < pix.length; k++) {
                    const idx = pix[k];
                    sCb += rawCb[idx] - meanCb;
                    sCr += rawCr[idx] - meanCr;
                    sR += rawR[idx]; sG += rawG[idx]; sB += rawB[idx]; sL += rawLum[idx];
                }
                const denom = Math.max(1, Math.min(takeN, pix.length));
                const mR = sR / denom, mG = sG / denom, mB = sB / denom, mL = sL / denom;
                const rgbSum = Math.max(12, mR + mG + mB);
                const base = ei * 6;
                eyeOut[base + 0] = Math.max(-500, Math.min(500, Math.round((sCb / denom) * 10)));
                eyeOut[base + 1] = Math.max(-500, Math.min(500, Math.round((sCr / denom) * 10)));
                eyeOut[base + 2] = Math.max(-500, Math.min(500, Math.round(((mR / rgbSum) - skinRn) * 1000)));
                eyeOut[base + 3] = Math.max(-500, Math.min(500, Math.round(((mG / rgbSum) - skinGn) * 1000)));
                eyeOut[base + 4] = Math.max(-500, Math.min(500, Math.round(((mB / rgbSum) - skinBn) * 1000)));
                eyeOut[base + 5] = Math.max(-500, Math.min(500, Math.round(((skinLumSum - mL) / (stdY || 1)) * 100)));
            }
            sigObj.eye = eyeOut;

            // 5) Permanent Mid-Face Mole / Beauty Mark / Freckle Map (8x4 = 32 dims)
            // Measures localized dark skin spots relative to each pixel's 5x5 skin
            // neighborhood (strictly inside coreMask, excluding both eye sockets).
            const leftEyeCx = N * 0.335, rightEyeCx = N * 0.665, eyeCy = N * 0.385, eyeExclR = N * 0.105;
            const moleMap = new Array(32).fill(0);
            const mCellW = (coreXMax - coreXMin) / 8;
            const mCellH = (coreYMax - coreYMin) / 4;
            for (let gy = 0; gy < 4; gy++) {
                for (let gx = 0; gx < 8; gx++) {
                    const y0 = Math.floor(coreYMin + gy * mCellH), y1 = Math.max(y0 + 1, Math.floor(coreYMin + (gy + 1) * mCellH));
                    const x0 = Math.floor(coreXMin + gx * mCellW), x1 = Math.max(x0 + 1, Math.floor(coreXMin + (gx + 1) * mCellW));
                    let maxDip = 0;
                    for (let y = y0; y < Math.min(N, y1); y++) {
                        for (let x = x0; x < Math.min(N, x1); x++) {
                            const idx = y * N + x;
                            if (!mask[idx]) continue;
                            if (Math.hypot(x - leftEyeCx, y - eyeCy) < eyeExclR || Math.hypot(x - rightEyeCx, y - eyeCy) < eyeExclR) continue;
                            // Ring neighborhood mean (radius 2..3 inside coreMask, excluding eyes)
                            let nSum = 0, nCnt = 0;
                            for (let oy = -2; oy <= 2; oy++) {
                                const yy = y + oy;
                                if (yy < coreYMin || yy >= coreYMax) continue;
                                for (let ox = -2; ox <= 2; ox++) {
                                    if (Math.abs(ox) <= 1 && Math.abs(oy) <= 1) continue;
                                    const xx = x + ox;
                                    if (xx < coreXMin || xx >= coreXMax) continue;
                                    const ni = yy * N + xx;
                                    if (!mask[ni]) continue;
                                    if (Math.hypot(xx - leftEyeCx, yy - eyeCy) < eyeExclR || Math.hypot(xx - rightEyeCx, yy - eyeCy) < eyeExclR) continue;
                                    nSum += rawLum[ni];
                                    nCnt++;
                                }
                            }
                            if (nCnt >= 4) {
                                const localMean = nSum / nCnt;
                                const dip = (localMean - rawLum[idx]) / (stdY || 1);
                                if (dip > 0.55 && dip > maxDip) maxDip = dip;
                            }
                        }
                    }
                    moleMap[gy * 8 + gx] = maxDip > 0 ? Math.min(1000, Math.round((maxDip - 0.55) * 350)) : 0;
                }
            }
            sigObj.moles = moleMap;

            if (isV4) {
                // 6) Crown Hair Color Signature (6 dims) — sampled strictly inside the
                // upper head oval (y = 0..0.24*N, dx^2 + dy^2 <= 1) so room background is ignored.
                let hR = 0, hG = 0, hB = 0, hL = 0, hCb = 0, hCr = 0, hCnt = 0;
                const hairYMax = Math.max(4, Math.floor(N * 0.25));
                for (let y = 0; y < hairYMax; y++) {
                    const dy = (y - cy) / ry;
                    for (let x = 0; x < N; x++) {
                        const dx = (x - cx) / rx;
                        if (dx * dx + dy * dy > 1.0) continue;
                        const idx = y * N + x;
                        hR += rawR[idx]; hG += rawG[idx]; hB += rawB[idx];
                        hL += rawLum[idx]; hCb += rawCb[idx]; hCr += rawCr[idx];
                        hCnt++;
                    }
                }
                const hd = Math.max(1, hCnt);
                const hmR = hR / hd, hmG = hG / hd, hmB = hB / hd, hmL = hL / hd;
                const hSum = Math.max(12, hmR + hmG + hmB);
                sigObj.hair = [
                    Math.max(-500, Math.min(500, Math.round(((hmR / hSum) - skinRn) * 1000))),
                    Math.max(-500, Math.min(500, Math.round(((hmG / hSum) - skinGn) * 1000))),
                    Math.max(-500, Math.min(500, Math.round(((hmB / hSum) - skinBn) * 1000))),
                    Math.max(-500, Math.min(500, Math.round(((skinLumSum - hmL) / (stdY || 1)) * 100))),
                    Math.max(-500, Math.min(500, Math.round(((hCb / hd) - meanCb) * 10))),
                    Math.max(-500, Math.min(500, Math.round(((hCr / hd) - meanCr) * 10)))
                ];

                // 7) Natural Boy / Girl Facial Profile Cues (6 dims) — brow thickness,
                // cheekbone-to-jaw contour, lower-face angularity vs softness, lip chroma contrast.
                const boxMean = (x0f, x1f, y0f, y1f, arr) => {
                    let s = 0, c = 0;
                    const x0 = Math.max(0, Math.floor(N * x0f)), x1 = Math.min(N, Math.ceil(N * x1f));
                    const y0 = Math.max(0, Math.floor(N * y0f)), y1 = Math.min(N, Math.ceil(N * y1f));
                    for (let y = y0; y < y1; y++) {
                        const dy = (y - cy) / ry;
                        for (let x = x0; x < x1; x++) {
                            const dx = (x - cx) / rx;
                            if (dx * dx + dy * dy > 1.0) continue;
                            s += arr[y * N + x]; c++;
                        }
                    }
                    return c ? (s / c) : 0;
                };
                const boxGrad = (x0f, x1f, y0f, y1f) => {
                    let s = 0, c = 0;
                    const x0 = Math.max(1, Math.floor(N * x0f)), x1 = Math.min(N - 1, Math.ceil(N * x1f));
                    const y0 = Math.max(1, Math.floor(N * y0f)), y1 = Math.min(N - 1, Math.ceil(N * y1f));
                    for (let y = y0; y < y1; y++) {
                        for (let x = x0; x < x1; x++) {
                            const idx = y * N + x;
                            s += Math.hypot(rawLum[idx + 1] - rawLum[idx - 1], rawLum[idx + N] - rawLum[idx - N]);
                            c++;
                        }
                    }
                    return c ? (s / c) : 0;
                };
                const browDark = (skinLumSum - boxMean(0.24, 0.76, 0.25, 0.33, rawLum)) / (stdY || 1);
                const browGrad = boxGrad(0.24, 0.76, 0.25, 0.34) / (stdY || 1);
                const jawGrad = boxGrad(0.22, 0.78, 0.72, 0.88) / (stdY || 1);
                const cheekGrad = boxGrad(0.18, 0.82, 0.48, 0.64) / (stdY || 1);
                const lipCr = boxMean(0.36, 0.64, 0.66, 0.76, rawCr) - meanCr;
                const lipDark = (skinLumSum - boxMean(0.36, 0.64, 0.66, 0.76, rawLum)) / (stdY || 1);
                sigObj.profile = [
                    Math.max(-500, Math.min(500, Math.round(browDark * 120))),
                    Math.max(-500, Math.min(500, Math.round(browGrad * 90))),
                    Math.max(-500, Math.min(500, Math.round(jawGrad * 90))),
                    Math.max(-500, Math.min(500, Math.round((jawGrad - cheekGrad) * 110))),
                    Math.max(-500, Math.min(500, Math.round(lipCr * 16))),
                    Math.max(-500, Math.min(500, Math.round(lipDark * 120)))
                ];

                // 8) Permanent Facial Parts That Never Disappear (8 dims):
                // nose-bridge height/contrast, inter-ocular depth, left/right eye-cheek
                // bone symmetry, brow-arch gap, and permanent mole/birthmark peak energy.
                const noseLum = (boxMean(0.44, 0.56, 0.36, 0.58, rawLum) - meanY) / (stdY || 1);
                const lCheekLum = (boxMean(0.20, 0.38, 0.48, 0.62, rawLum) - meanY) / (stdY || 1);
                const rCheekLum = (boxMean(0.62, 0.80, 0.48, 0.62, rawLum) - meanY) / (stdY || 1);
                const interEyeLum = (boxMean(0.43, 0.57, 0.32, 0.44, rawLum) - meanY) / (stdY || 1);
                const lEyeLum = (boxMean(0.24, 0.42, 0.33, 0.45, rawLum) - meanY) / (stdY || 1);
                const rEyeLum = (boxMean(0.58, 0.76, 0.33, 0.45, rawLum) - meanY) / (stdY || 1);
                const noseGrad = boxGrad(0.42, 0.58, 0.36, 0.58) / (stdY || 1);
                let molePeak = 0;
                for (let mi = 0; mi < 32; mi++) if (moleMap[mi] > molePeak) molePeak = moleMap[mi];
                sigObj.perm = [
                    Math.max(-500, Math.min(500, Math.round(noseLum * 140))),
                    Math.max(-500, Math.min(500, Math.round(interEyeLum * 140))),
                    Math.max(-500, Math.min(500, Math.round((lCheekLum + rCheekLum) * 90))),
                    Math.max(-500, Math.min(500, Math.round(Math.abs(lCheekLum - rCheekLum) * 160))),
                    Math.max(-500, Math.min(500, Math.round((interEyeLum - (lEyeLum + rEyeLum) * 0.5) * 140))),
                    Math.max(-500, Math.min(500, Math.round(noseGrad * 100))),
                    Math.max(-500, Math.min(500, Math.round((noseLum - (lCheekLum + rCheekLum) * 0.5) * 140))),
                    Math.max(-500, Math.min(500, Math.round(molePeak * 0.5)))
                ];
            }
        }
        return { ok: true, signature: JSON.stringify(sigObj), data: sigObj };
    }

    // variant (optional): { dx, dy, zoom, legacy } offsets are fractions of
    // the square side; zoom < 1 crops tighter, zoom > 1 wider. The default
    // variant is the enrollment crop, so enroll/live stay directly comparable.
    function extractFaceSignatureFromSource(source, srcW, srcH, mirror, variant) {
        if (!source || !srcW || !srcH) {
            return { ok: false, error: 'Camera or image not ready yet.' };
        }
        const N = 48;
        const canvas = document.createElement('canvas');
        canvas.width = N;
        canvas.height = N;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return { ok: false, error: 'Canvas not available on this browser.' };
        const side = Math.min(srcW, srcH);
        const sqX = Math.max(0, (srcW - side) * 0.5);
        const sqY = Math.max(0, (srcH - side) * 0.5);
        // Focus on the central face oval crop inside the square frame
        let cropW = side * 0.72;
        let cropH = side * 0.82;
        const zoom = variant && variant.zoom ? variant.zoom : 1;
        cropW *= zoom;
        cropH *= zoom;
        let cropX = sqX + side * 0.14 + (side * (0.72 - 0.72 * zoom)) / 2 + (variant && variant.dx ? variant.dx * side : 0);
        let cropY = sqY + side * 0.08 + (side * (0.82 - 0.82 * zoom)) / 2 + (variant && variant.dy ? variant.dy * side : 0);
        cropX = Math.max(0, Math.min(srcW - cropW, cropX));
        cropY = Math.max(0, Math.min(srcH - cropH, cropY));
        ctx.imageSmoothingEnabled = true;
        if (mirror) {
            ctx.save();
            ctx.translate(N, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(source, cropX, cropY, cropW, cropH, 0, 0, N, N);
            ctx.restore();
        } else {
            ctx.drawImage(source, cropX, cropY, cropW, cropH, 0, 0, N, N);
        }
        const imgData = ctx.getImageData(0, 0, N, N);
        const extractOpts = variant && variant.legacy
            ? { legacy: true, version: 1 }
            : (variant && variant.version ? { version: variant.version } : {});
        const fg = (variant && variant.focus) || activeFocusGrid;
        if (fg) extractOpts.focusGrid = fg;
        return extractFaceSignatureFromRGBA(imgData.data, N, extractOpts);
    }

    function faceSignatureVersion(sig) {
        const clean = sanitizeFaceSignature(sig);
        if (!clean) return 0;
        try { return JSON.parse(clean).v || 0; } catch (e) { return 0; }
    }

    // Extract every framing variant that extracts cleanly. Live checks run
    // this once per tick and keep the best-scoring variant per account.
    function extractFaceVariantSignatures(source, srcW, srcH, mirror, versionOrLegacy) {
        const ver = versionOrLegacy === true ? 1 : (typeof versionOrLegacy === 'number' ? versionOrLegacy : CURRENT_FACE_SIG_VERSION);
        const out = [];
        for (let i = 0; i < FACE_CROP_VARIANTS.length; i++) {
            const variant = Object.assign({}, FACE_CROP_VARIANTS[i], { version: ver, legacy: ver === 1 });
            const res = extractFaceSignatureFromSource(source, srcW, srcH, mirror, variant);
            if (res.ok) out.push(res.signature);
        }
        return out;
    }

    function extractFaceSignatureFromCanvas(canvasEl) {
        if (!canvasEl || !canvasEl.width || !canvasEl.height) {
            return { ok: false, error: 'Invalid face canvas.' };
        }
        return extractFaceSignatureFromSource(canvasEl, canvasEl.width, canvasEl.height, false);
    }

    function extractFaceSignatureFromDataUrl(dataUrl) {
        const clean = sanitizeAvatarPhoto(dataUrl);
        if (!clean) return Promise.resolve({ ok: false, error: 'No valid face photo saved.' });
        return new Promise(function (resolve) {
            const img = new Image();
            img.onerror = function () { resolve({ ok: false, error: 'Could not decode saved face photo.' }); };
            img.onload = function () {
                resolve(extractFaceSignatureFromSource(img, img.naturalWidth || img.width, img.naturalHeight || img.height, false));
            };
            img.src = clean;
        });
    }

    function pearsonCorr(a, b) {
        const n = Math.min(a.length, b.length);
        if (!n) return 0;
        let ma = 0, mb = 0;
        for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; }
        ma /= n; mb /= n;
        let num = 0, da = 0, db = 0;
        for (let i = 0; i < n; i++) {
            const xa = a[i] - ma;
            const xb = b[i] - mb;
            num += xa * xb;
            da += xa * xa;
            db += xb * xb;
        }
        const den = Math.sqrt(da * db);
        return den > 1e-6 ? (num / den) : 0;
    }

    function mirrorFaceSignatureObj(sig) {
        const lum = new Array(64);
        for (let y = 0; y < 8; y++) {
            for (let x = 0; x < 8; x++) {
                lum[y * 8 + x] = sig.lum[y * 8 + (7 - x)];
            }
        }
        const hog = new Array(64);
        const binMap = [0, 3, 2, 1];
        for (let y = 0; y < 4; y++) {
            for (let x = 0; x < 4; x++) {
                const dstBase = (y * 4 + x) * 4;
                const srcBase = (y * 4 + (3 - x)) * 4;
                for (let b = 0; b < 4; b++) {
                    hog[dstBase + b] = sig.hog[srcBase + binMap[b]];
                }
            }
        }
        const chr = new Array(32);
        for (let y = 0; y < 4; y++) {
            for (let x = 0; x < 4; x++) {
                const dstBase = (y * 4 + x) * 2;
                const srcBase = (y * 4 + (3 - x)) * 2;
                chr[dstBase] = sig.chr[srcBase];
                chr[dstBase + 1] = sig.chr[srcBase + 1];
            }
        }
        const out = { v: sig.v, lum: lum, hog: hog, chr: chr, std: sig.std, skin: sig.skin };
        if (Array.isArray(sig.eye) && sig.eye.length === 12) {
            out.eye = sig.eye.slice(6, 12).concat(sig.eye.slice(0, 6));
        }
        if (Array.isArray(sig.moles) && sig.moles.length === 32) {
            const moles = new Array(32);
            for (let y = 0; y < 4; y++) {
                for (let x = 0; x < 8; x++) {
                    moles[y * 8 + x] = sig.moles[y * 8 + (7 - x)];
                }
            }
            out.moles = moles;
        }
        if (Array.isArray(sig.focus) && sig.focus.length === 64) {
            const focus = new Array(64);
            for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) focus[y * 8 + x] = sig.focus[y * 8 + (7 - x)];
            out.focus = focus;
        }
        if (Array.isArray(sig.hair) && sig.hair.length === 6) out.hair = sig.hair.slice();
        if (Array.isArray(sig.profile) && sig.profile.length === 6) out.profile = sig.profile.slice();
        if (Array.isArray(sig.perm) && sig.perm.length === 8) out.perm = sig.perm.slice();
        return out;
    }

    function describeFaceTraits(sigOrStr) {
        let obj = sigOrStr;
        if (typeof sigOrStr === 'string') {
            try { obj = JSON.parse(sigOrStr); } catch (_) { obj = null; }
        }
        if (!obj || typeof obj !== 'object') return null;
        let eyeLabel = 'Balanced Eyes';
        if (Array.isArray(obj.eye) && obj.eye.length === 12) {
            const dR = (obj.eye[2] + obj.eye[8]) * 0.5;
            const dG = (obj.eye[3] + obj.eye[9]) * 0.5;
            const dB = (obj.eye[4] + obj.eye[10]) * 0.5;
            const dark = (obj.eye[5] + obj.eye[11]) * 0.5;
            if (dB > 45 && dB > dR) eyeLabel = 'Blue / Cool Eyes';
            else if (dG > 30 && dG >= dR) eyeLabel = 'Green / Hazel Eyes';
            else if (dark > 110) eyeLabel = 'Dark Brown / Black Eyes';
            else eyeLabel = 'Brown / Amber Eyes';
        }
        let hairLabel = 'Natural Hair';
        if (Array.isArray(obj.hair) && obj.hair.length === 6) {
            const [hr, hg, hb, hDark] = obj.hair;
            if (hDark > 125) hairLabel = 'Black / Dark Hair';
            else if (hDark < 30 && hr > -20 && hg > -20) hairLabel = 'Blonde / Light Hair';
            else if (hr > 55 && hr > hb + 40) hairLabel = 'Red / Auburn Hair';
            else hairLabel = 'Brown Hair';
        }
        let moleCount = 0;
        if (Array.isArray(obj.moles)) {
            for (let i = 0; i < obj.moles.length; i++) if (obj.moles[i] > 140) moleCount++;
        }
        let profileHint = 'Balanced Profile';
        if (Array.isArray(obj.profile) && obj.profile.length === 6) {
            const browJaw = obj.profile[0] + obj.profile[1] + obj.profile[2];
            const lipSoft = obj.profile[4] * 1.4 - obj.profile[3] * 0.4;
            profileHint = (browJaw - lipSoft) >= 120 ? 'Boy / Strong-Brow Profile' : 'Girl / Soft-Contour Profile';
        }
        return {
            version: obj.v || 1,
            eyeLabel: eyeLabel,
            hairLabel: hairLabel,
            moleCount: moleCount,
            profileHint: profileHint,
            permanentTracked: Array.isArray(obj.perm) && obj.perm.length === 8
        };
    }

    function scoreFacePair(a, b) {
        const clamp01 = function (v) { return Math.max(0, Math.min(1, v)); };
        let rLum = clamp01(pearsonCorr(a.lum, b.lum));
        if (Array.isArray(a.focus) || Array.isArray(b.focus)) {
            // ⭕ Focused signatures: correlate luminance only over circled cells (both sides)
            const fa = [], fb = [];
            for (let i = 0; i < 64 && i < a.lum.length && i < b.lum.length; i++) {
                if ((!Array.isArray(a.focus) || a.focus[i]) && (!Array.isArray(b.focus) || b.focus[i])) { fa.push(a.lum[i]); fb.push(b.lum[i]); }
            }
            if (fa.length >= 8) rLum = clamp01(pearsonCorr(fa, fb));
        }
        const rHog = clamp01(pearsonCorr(a.hog, b.hog));
        const rChr = clamp01(pearsonCorr(a.chr, b.chr));
        const vecSim = function (va, vb, scale) {
            let diff = 0;
            const n = Math.min(va.length, vb.length);
            for (let i = 0; i < n; i++) diff += Math.abs(va[i] - vb[i]);
            const rDist = clamp01(1 - (diff / Math.max(1, n)) / scale);
            const rCorr = clamp01(pearsonCorr(va, vb));
            return 0.65 * rDist + 0.35 * rCorr;
        };
        if (a.v >= 3 && b.v >= 3 && Array.isArray(a.eye) && Array.isArray(b.eye) && Array.isArray(a.moles) && Array.isArray(b.moles)) {
            const rEye = vecSim(a.eye, b.eye, 195);

            // Shift-tolerant permanent mole/freckle spatial map (checks 3x3 neighbor cells so a tiny head shift still matches!)
            let sumA = 0, sumB = 0, softInter = 0;
            for (let i = 0; i < 32; i++) { sumA += a.moles[i]; sumB += b.moles[i]; }
            let rMole;
            if (sumA < 80 && sumB < 80) {
                rMole = 0.92;
            } else if (sumA < 80 || sumB < 80) {
                const strength = Math.max(sumA, sumB);
                rMole = clamp01(0.75 - Math.min(0.65, strength / 800));
            } else {
                for (let y = 0; y < 4; y++) {
                    for (let x = 0; x < 8; x++) {
                        const va = a.moles[y * 8 + x];
                        if (va <= 0) continue;
                        let bestB = 0;
                        for (let oy = -1; oy <= 1; oy++) {
                            const yy = y + oy;
                            if (yy < 0 || yy >= 4) continue;
                            for (let ox = -1; ox <= 1; ox++) {
                                const xx = x + ox;
                                if (xx < 0 || xx >= 8) continue;
                                const vb = b.moles[yy * 8 + xx] * ((ox === 0 && oy === 0) ? 1.0 : 0.85);
                                if (vb > bestB) bestB = vb;
                            }
                        }
                        softInter += Math.min(va, bestB);
                    }
                }
                const dice = (2 * softInter) / (sumA + sumB);
                const corrM = clamp01(pearsonCorr(a.moles, b.moles));
                rMole = clamp01(0.62 * dice + 0.38 * corrM);
            }
            if (a.v >= 4 && b.v >= 4 && Array.isArray(a.hair) && Array.isArray(b.hair) && Array.isArray(a.profile) && Array.isArray(b.profile) && Array.isArray(a.perm) && Array.isArray(b.perm)) {
                const rHair = vecSim(a.hair, b.hair, 220);
                const rProfile = vecSim(a.profile, b.profile, 185);
                const rPerm = vecSim(a.perm, b.perm, 175);
                return 0.24 * rLum + 0.15 * rHog + 0.06 * rChr + 0.15 * rEye + 0.12 * rMole + 0.10 * rHair + 0.08 * rProfile + 0.10 * rPerm;
            }
            return 0.34 * rLum + 0.26 * rHog + 0.10 * rChr + 0.18 * rEye + 0.12 * rMole;
        }
        return 0.45 * rLum + 0.35 * rHog + 0.20 * rChr;
    }

    function compareFaceSignatures(sigAInput, sigBInput) {
        const cleanA = sanitizeFaceSignature(sigAInput);
        const cleanB = sanitizeFaceSignature(sigBInput);
        if (!cleanA || !cleanB) {
            return { ok: false, matched: false, score: 0, percent: 0, threshold: FACE_MATCH_THRESHOLD, error: 'Face data missing or invalid.' };
        }
        const a = JSON.parse(cleanA);
        const b = JSON.parse(cleanB);
        const directScore = scoreFacePair(a, b);
        const mirrorScore = scoreFacePair(a, mirrorFaceSignatureObj(b));
        const best = Math.max(directScore, mirrorScore);
        const percent = Math.round(best * 100);
        return {
            ok: true,
            matched: best >= FACE_MATCH_THRESHOLD,
            score: best,
            percent: percent,
            threshold: FACE_MATCH_THRESHOLD
        };
    }

    function captureVideoToFaceEnrollment(videoEl, mirror, focusGrid) {
        if (!videoEl || !videoEl.videoWidth || !videoEl.videoHeight) {
            return { ok: false, error: 'Camera is still warming up — wait a moment and try again!' };
        }
        const shouldMirror = mirror !== false;
        const sigRes = extractFaceSignatureFromSource(videoEl, videoEl.videoWidth, videoEl.videoHeight, shouldMirror, focusGrid ? { focus: focusGrid } : null);
        if (!sigRes.ok) return sigRes;
        const photoRes = cropDrawToAvatarDataUrl(videoEl, videoEl.videoWidth, videoEl.videoHeight, 128, shouldMirror);
        if (!photoRes.ok) return photoRes;
        return { ok: true, dataUrl: photoRes.dataUrl, signature: sigRes.signature };
    }

    async function processImageFileToFaceEnrollment(file) {
        const photoRes = await processImageFileToAvatar(file, 128);
        if (!photoRes.ok) return photoRes;
        const sigRes = await extractFaceSignatureFromDataUrl(photoRes.dataUrl);
        if (!sigRes.ok) return sigRes;
        const N = faceNet();
        if (N && await N.load()) {
            const img = await loadFaceImage(photoRes.dataUrl), seen = img ? await N.read(img, img.naturalWidth || img.width, img.naturalHeight || img.height, false) : { off: true };
            if (seen.ok) { const sig = JSON.parse(sigRes.signature); sig.net = N.pack(seen.net); return { ok: true, dataUrl: photoRes.dataUrl, signature: sanitizeFaceSignature(sig) }; }
            if (!seen.off) return { ok: false, error: seen.error };
        }
        return { ok: true, dataUrl: photoRes.dataUrl, signature: sigRes.signature };
    }

    // ---- 🤳 The face network. Every function here gives null when it cannot be used; then the old patterns decide
    const faceNet = function () { return global.CubeFaceNet || null; };
    const facePhotoNets = Object.create(null); // saved picture -> its numbers (accounts from before the network)
    async function faceNetOfAccount(faceSignature, facePhoto) {
        const N = faceNet(), clean = sanitizeFaceSignature(faceSignature);
        if (!N) return null;
        if (clean) { const net = JSON.parse(clean).net; if (N.valid(net)) return N.unpack(net); }
        const photo = sanitizeAvatarPhoto(facePhoto);
        if (!photo) return null;
        if (facePhotoNets[photo] === undefined) {
            const img = await loadFaceImage(photo), seen = img ? await N.read(img, img.naturalWidth || img.width, img.naturalHeight || img.height, false) : { ok: false };
            if (seen.off) return null;
            facePhotoNets[photo] = seen.ok ? seen.net : null;
        }
        return facePhotoNets[photo];
    }
    function loadFaceImage(url) {
        return new Promise(function (resolve) { const img = new Image(); img.onload = function () { resolve(img); }; img.onerror = function () { resolve(null); }; img.src = url; });
    }
    // Who is in the picture? list = accounts. { result } or { result, rest: accounts without a readable saved face } or null
    async function faceNetMatch(source, w, h, mirror, list) {
        const N = faceNet();
        if (!N || !(await N.load())) return null;
        const known = [], rest = [];
        for (let i = 0; i < list.length; i++) { const net = await faceNetOfAccount(list[i].faceSignature, list[i].facePhoto); if (net) known.push({ account: list[i], net: net }); else rest.push(list[i]); }
        if (!known.length) return null;
        const live = await N.read(source, w, h, mirror);
        if (live.off) return null;
        const base = { ok: false, matched: false, ambiguous: false, score: 0, percent: 0, threshold: FACE_MATCH_THRESHOLD, account: null, error: '' };
        if (!live.ok) return { result: Object.assign(base, { error: live.error }), rest: [] };
        known.forEach(function (k) { k.far = N.distance(k.net, live.net); });
        known.sort(function (a, b) { return a.far - b.far; });
        const best = known[0], second = known[1], close = best.far <= N.LIMIT, ambiguous = Boolean(close && second && second.far <= N.LIMIT && second.far - best.far < 0.04);
        return { rest: close ? [] : rest, result: Object.assign(base, { ok: true, matched: close && !ambiguous, ambiguous: ambiguous, score: close ? N.score(best.far) : Math.min(0.59, N.score(best.far)), percent: N.percent(best.far), account: close && !ambiguous ? best.account : null, bestCandidate: best.account,
            error: ambiguous ? 'Two saved faces look almost the same. Type your account name first!' : '' }) };
    }
    // Saving a face: five looks in about two seconds make one good average. tell(done, all, hint) shows how far it is
    async function enrollVideoFaceAsync(videoEl, mirror, focusGrid, tell) {
        const N = faceNet(), LOOKS = 5, say = typeof tell === 'function' ? tell : function () {};
        const basic = captureVideoToFaceEnrollment(videoEl, mirror, focusGrid);
        if (!basic.ok || !N || !(await N.load())) return basic;
        const looks = []; let photo = basic, hint = '', sure = 0;
        for (let i = 0; i < 14 && looks.length < LOOKS; i++) {
            if (!videoEl.videoWidth) return { ok: false, error: 'The camera stopped. Open it again!' };
            const seen = await N.read(videoEl, videoEl.videoWidth, videoEl.videoHeight, mirror !== false);
            if (seen.off) return basic;
            if (seen.ok) { looks.push(seen.net); if (seen.sure > sure) { const p = captureVideoToFaceEnrollment(videoEl, mirror, focusGrid); if (p.ok) { photo = p; sure = seen.sure; } } }
            hint = seen.ok ? '' : seen.error; say(looks.length, LOOKS, hint); await N.later(160);
        }
        if (looks.length < 3) return { ok: false, error: hint || 'I could not see your face well. Try again with more light!' };
        const sig = JSON.parse(photo.signature); sig.net = N.pack(N.average(looks));
        return { ok: true, dataUrl: photo.dataUrl, signature: sanitizeFaceSignature(sig), looks: looks.length };
    }

    // Reference signature for matching: a current (v3) stored signature wins;
    // legacy v1/v2 signatures are re-derived from the saved face photo so old
    // enrollments auto-upgrade to v3 (background/hair/mustache-free + eye color + moles).
    // Only when no photo exists does a legacy signature survive.
    async function resolveReferenceSignature(faceSignature, facePhoto) {
        const stored = sanitizeFaceSignature(faceSignature);
        if (faceSignatureVersion(stored) >= CURRENT_FACE_SIG_VERSION) return stored;
        if (facePhoto) {
            const derived = await extractFaceSignatureFromDataUrl(facePhoto);
            if (derived.ok) return derived.signature;
        }
        return stored;
    }

    function bestFaceComparison(refSig, liveSignatures) {
        let best = null;
        const list = Array.isArray(liveSignatures) ? liveSignatures : [];
        for (let i = 0; i < list.length; i++) {
            const cmp = compareFaceSignatures(refSig, list[i]);
            if (cmp.ok && (!best || cmp.score > best.score)) best = cmp;
        }
        return best || { ok: false, matched: false, score: 0, percent: 0, threshold: FACE_MATCH_THRESHOLD, error: 'Face data missing or invalid.' };
    }

    function extractFaceVariantSignaturesFromDataUrl(dataUrl, versionOrLegacy) {
        const clean = sanitizeAvatarPhoto(dataUrl);
        if (!clean) return Promise.resolve([]);
        return new Promise(function (resolve) {
            const img = new Image();
            img.onerror = function () { resolve([]); };
            img.onload = function () {
                resolve(extractFaceVariantSignatures(img, img.naturalWidth || img.width, img.naturalHeight || img.height, false, versionOrLegacy));
            };
            img.src = clean;
        });
    }

    async function verifyLiveVideoFace(videoEl, targetFaceSignature, targetFacePhoto, mirror) {
        if (!videoEl || !videoEl.videoWidth || !videoEl.videoHeight) {
            return { ok: false, matched: false, score: 0, percent: 0, error: 'Camera is warming up...' };
        }
        const byNet = await faceNetMatch(videoEl, videoEl.videoWidth, videoEl.videoHeight, mirror !== false, [{ faceSignature: targetFaceSignature, facePhoto: targetFacePhoto }]);
        if (byNet) return Object.assign(byNet.result, { account: null });
        const refSig = await resolveReferenceSignature(targetFaceSignature, targetFacePhoto);
        if (!refSig) {
            return { ok: false, matched: false, score: 0, percent: 0, error: 'No reference face picture saved on this account.' };
        }
        const targetVer = faceSignatureVersion(refSig) || CURRENT_FACE_SIG_VERSION;
        activeFocusGrid = focusGridOfSignature(refSig); // ⭕ scan only the parts circled at enrollment
        const liveSigs = extractFaceVariantSignatures(videoEl, videoEl.videoWidth, videoEl.videoHeight, mirror !== false, targetVer);
        if (!liveSigs.length) {
            const first = extractFaceSignatureFromSource(videoEl, videoEl.videoWidth, videoEl.videoHeight, mirror !== false, { version: targetVer, legacy: targetVer === 1 });
            activeFocusGrid = null;
            return { ok: false, matched: false, score: 0, percent: 0, error: first.ok ? 'Could not read face clearly — center your face in the oval!' : first.error };
        }
        activeFocusGrid = null;
        return bestFaceComparison(refSig, liveSigs);
    }

    async function faceNetMatchFile(file, list) {
        if (!faceNet() || !(await faceNet().load())) return null;
        const photo = await processImageFileToAvatar(file, 256), img = photo.ok ? await loadFaceImage(photo.dataUrl) : null;
        return img ? faceNetMatch(img, img.naturalWidth || img.width, img.naturalHeight || img.height, false, list) : null;
    }

    async function verifyImageFileFace(file, targetFaceSignature, targetFacePhoto) {
        const byNet = await faceNetMatchFile(file, [{ faceSignature: targetFaceSignature, facePhoto: targetFacePhoto }]);
        if (byNet) return Object.assign(byNet.result, { account: null });
        const refSig = await resolveReferenceSignature(targetFaceSignature, targetFacePhoto);
        if (!refSig) {
            return { ok: false, matched: false, score: 0, percent: 0, error: 'No reference face picture saved on this account.' };
        }
        activeFocusGrid = focusGridOfSignature(refSig); // ⭕ photo verification focuses on the enrolled circles too
        const candRes = await processImageFileToFaceEnrollment(file);
        if (!candRes.ok) {
            activeFocusGrid = null;
            return { ok: false, matched: false, score: 0, percent: 0, error: candRes.error };
        }
        const targetVer = faceSignatureVersion(refSig) || CURRENT_FACE_SIG_VERSION;
        const liveSigs = await extractFaceVariantSignaturesFromDataUrl(candRes.dataUrl, targetVer);
        activeFocusGrid = null;
        if (!liveSigs.length) return compareFaceSignatures(refSig, candRes.signature);
        return bestFaceComparison(refSig, liveSigs);
    }

    async function resolveCandidateSignature(cand) {
        if (!cand) return '';
        const sig = await resolveReferenceSignature(cand._resolvedFaceSignature || cand.faceSignature, cand.facePhoto);
        if (sig) cand._resolvedFaceSignature = sig;
        return sig;
    }

    function matchFaceAgainstCandidates(liveSignature, candidates) {
        const cleanLive = sanitizeFaceSignature(liveSignature);
        if (!cleanLive) {
            return { ok: false, matched: false, score: 0, percent: 0, threshold: FACE_MATCH_THRESHOLD, account: null, error: 'Could not read face clearly — center your face in the oval!' };
        }
        const list = Array.isArray(candidates) ? candidates : [];
        if (list.length === 0) {
            return { ok: false, matched: false, score: 0, percent: 0, threshold: FACE_MATCH_THRESHOLD, account: null, error: 'No accounts with Face ID saved yet.' };
        }
        const scored = [];
        for (let i = 0; i < list.length; i++) {
            const cand = list[i];
            const refSig = sanitizeFaceSignature(cand && (cand._resolvedFaceSignature || cand.faceSignature));
            if (!refSig) continue;
            const cmp = compareFaceSignatures(refSig, cleanLive);
            if (cmp.ok) {
                scored.push({ candidate: cand, score: cmp.score, percent: cmp.percent });
            }
        }
        if (scored.length === 0) {
            return { ok: false, matched: false, score: 0, percent: 0, threshold: FACE_MATCH_THRESHOLD, account: null, error: 'No valid Face ID signatures found.' };
        }
        scored.sort(function (a, b) { return b.score - a.score; });
        const best = scored[0];
        const second = scored.length > 1 ? scored[1] : null;
        const meetsThreshold = best.score >= FACE_MATCH_THRESHOLD;
        const ambiguous = !!(meetsThreshold && second && second.score >= FACE_MATCH_THRESHOLD && (best.score - second.score) < FACE_IDENTIFY_MARGIN);
        const matched = meetsThreshold && !ambiguous;
        return {
            ok: true,
            matched: matched,
            ambiguous: ambiguous,
            score: best.score,
            percent: best.percent,
            threshold: FACE_MATCH_THRESHOLD,
            account: matched ? best.candidate : null,
            bestCandidate: best.candidate,
            error: ambiguous ? 'Multiple faces look close — hold steady in brighter light or type your account name!' : ''
        };
    }

    // Same scoring/ambiguity rules as matchFaceAgainstCandidates, but each
    // candidate is scored against every live framing variant (and legacy
    // variants when that candidate only has a v1 signature).
    function matchFaceAgainstLiveVariants(liveByVersion, candidates) {
        const scored = [];
        for (let i = 0; i < candidates.length; i++) {
            const cand = candidates[i];
            const refSig = sanitizeFaceSignature(cand && (cand._resolvedFaceSignature || cand.faceSignature));
            if (!refSig) continue;
            const ver = faceSignatureVersion(refSig) || CURRENT_FACE_SIG_VERSION;
            const list = liveByVersion[ver] || liveByVersion[CURRENT_FACE_SIG_VERSION];
            const cmp = bestFaceComparison(refSig, list || []);
            if (cmp.ok) {
                scored.push({ candidate: cand, score: cmp.score, percent: cmp.percent });
            }
        }
        if (scored.length === 0) {
            return { ok: false, matched: false, score: 0, percent: 0, threshold: FACE_MATCH_THRESHOLD, account: null, error: 'No valid Face ID signatures found.' };
        }
        scored.sort(function (a, b) { return b.score - a.score; });
        const best = scored[0];
        const second = scored.length > 1 ? scored[1] : null;
        const meetsThreshold = best.score >= FACE_MATCH_THRESHOLD;
        const ambiguous = !!(meetsThreshold && second && second.score >= FACE_MATCH_THRESHOLD && (best.score - second.score) < FACE_IDENTIFY_MARGIN);
        const matched = meetsThreshold && !ambiguous;
        return {
            ok: true,
            matched: matched,
            ambiguous: ambiguous,
            score: best.score,
            percent: best.percent,
            threshold: FACE_MATCH_THRESHOLD,
            account: matched ? best.candidate : null,
            bestCandidate: best.candidate,
            error: ambiguous ? 'Multiple faces look close — hold steady in brighter light or type your account name!' : ''
        };
    }

    async function resolveReadyFaceCandidates(candidates) {
        const list = Array.isArray(candidates) ? candidates : [];
        const ready = [];
        for (let i = 0; i < list.length; i++) {
            const sig = await resolveCandidateSignature(list[i]);
            if (sig) ready.push(list[i]);
        }
        return ready;
    }

    async function identifyLiveVideoFace(videoEl, candidates, mirror) {
        if (!videoEl || !videoEl.videoWidth || !videoEl.videoHeight) {
            return { ok: false, matched: false, score: 0, percent: 0, account: null, error: 'Camera is warming up...' };
        }
        const byNet = await faceNetMatch(videoEl, videoEl.videoWidth, videoEl.videoHeight, mirror !== false, Array.isArray(candidates) ? candidates : []);
        if (byNet && !byNet.rest.length) return byNet.result;
        if (byNet) candidates = byNet.rest; // only accounts whose saved picture shows no clear face
        const ready = await resolveReadyFaceCandidates(candidates);
        if (ready.length === 0) {
            return { ok: false, matched: false, score: 0, percent: 0, account: null, error: 'No accounts with Face ID saved yet.' };
        }
        const shouldMirror = mirror !== false;
        const hasV1 = ready.some(function (cand) { return faceSignatureVersion(cand._resolvedFaceSignature) === 1; });
        const hasV2 = ready.some(function (cand) { return faceSignatureVersion(cand._resolvedFaceSignature) === 2; });
        const hasV3 = ready.some(function (cand) { return faceSignatureVersion(cand._resolvedFaceSignature) === 3; });
        const liveByVersion = {
            1: hasV1 ? extractFaceVariantSignatures(videoEl, videoEl.videoWidth, videoEl.videoHeight, shouldMirror, 1) : [],
            2: hasV2 ? extractFaceVariantSignatures(videoEl, videoEl.videoWidth, videoEl.videoHeight, shouldMirror, 2) : [],
            3: hasV3 ? extractFaceVariantSignatures(videoEl, videoEl.videoWidth, videoEl.videoHeight, shouldMirror, 3) : [],
            4: extractFaceVariantSignatures(videoEl, videoEl.videoWidth, videoEl.videoHeight, shouldMirror, 4)
        };
        if (!liveByVersion[1].length && !liveByVersion[2].length && !liveByVersion[3].length && !liveByVersion[4].length) {
            const first = extractFaceSignatureFromSource(videoEl, videoEl.videoWidth, videoEl.videoHeight, shouldMirror);
            return { ok: false, matched: false, score: 0, percent: 0, account: null, error: first.ok ? 'Could not read face clearly — center your face in the oval!' : first.error };
        }
        return matchFaceAgainstLiveVariants(liveByVersion, ready);
    }

    async function identifyImageFileFace(file, candidates) {
        const byNet = await faceNetMatchFile(file, Array.isArray(candidates) ? candidates : []);
        if (byNet && !byNet.rest.length) return byNet.result;
        if (byNet) candidates = byNet.rest;
        const ready = await resolveReadyFaceCandidates(candidates);
        if (ready.length === 0) {
            return { ok: false, matched: false, score: 0, percent: 0, account: null, error: 'No accounts with Face ID saved yet.' };
        }
        const candRes = await processImageFileToFaceEnrollment(file);
        if (!candRes.ok) {
            return { ok: false, matched: false, score: 0, percent: 0, account: null, error: candRes.error };
        }
        const hasV1 = ready.some(function (cand) { return faceSignatureVersion(cand._resolvedFaceSignature) === 1; });
        const hasV2 = ready.some(function (cand) { return faceSignatureVersion(cand._resolvedFaceSignature) === 2; });
        const hasV3 = ready.some(function (cand) { return faceSignatureVersion(cand._resolvedFaceSignature) === 3; });
        const liveByVersion = {
            1: hasV1 ? await extractFaceVariantSignaturesFromDataUrl(candRes.dataUrl, 1) : [],
            2: hasV2 ? await extractFaceVariantSignaturesFromDataUrl(candRes.dataUrl, 2) : [],
            3: hasV3 ? await extractFaceVariantSignaturesFromDataUrl(candRes.dataUrl, 3) : [],
            4: await extractFaceVariantSignaturesFromDataUrl(candRes.dataUrl, 4)
        };
        return matchFaceAgainstLiveVariants(liveByVersion, ready);
    }

    async function listFaceEnrolledAccountsAsync(optionalName, options) {
        const opts = options || {};
        const cleanName = normalizeDisplayName(optionalName);
        const key = cleanName ? cleanName.toLowerCase() : '';
        const byId = Object.create(null);

        function addCandidate(acc) {
            if (!acc || !accountHasFaceScan(acc)) return;
            const k = String(acc.id || acc.name || '').toLowerCase();
            if (!k) return;
            const existing = byId[k];
            const incomingTs = Number(acc.faceUpdatedAt || acc.lastPlayedAt || 0) || 0;
            const existingTs = existing ? (Number(existing.faceUpdatedAt || existing.lastPlayedAt || 0) || 0) : -1;
            if (!existing || incomingTs >= existingTs) {
                byId[k] = {
                    id: k,
                    name: acc.name || k,
                    avatar: acc.avatar || AVATARS[0],
                    avatarPhoto: sanitizeAvatarPhoto(acc.avatarPhoto),
                    facePhoto: sanitizeAvatarPhoto(acc.facePhoto),
                    faceSignature: sanitizeFaceSignature(acc.faceSignature),
                    faceUpdatedAt: incomingTs,
                    lastPlayedAt: Number(acc.lastPlayedAt || 0) || 0
                };
            }
        }

        const localMap = readAccountsMap();
        if (key && key !== 'guest') {
            if (localMap[key]) addCandidate(localMap[key]);
            if (isCloudSupported()) {
                const fetched = await fetchCloudAccount(key);
                if (fetched.ok && fetched.found && fetched.account) {
                    addCandidate(fetched.account);
                }
            }
        } else {
            const localKeys = Object.keys(localMap);
            for (let i = 0; i < localKeys.length; i++) {
                addCandidate(localMap[localKeys[i]]);
            }
            if (isCloudSupported()) {
                const dirRes = await listCloudAccounts({ force: !!opts.force });
                const cloudList = dirRes.accounts || [];
                for (let i = 0; i < cloudList.length; i++) {
                    addCandidate(cloudList[i]);
                }
            }
        }

        const out = Object.keys(byId).map(function (k) { return byId[k]; });
        out.sort(function (a, b) { return (b.lastPlayedAt || 0) - (a.lastPlayedAt || 0); });
        return { ok: true, accounts: out };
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

    function parseActiveSessions(raw, nowMs) {
        const now = Number.isFinite(nowMs) ? nowMs : Date.now();
        let arr = [];
        if (typeof raw === 'string' && raw.trim()) {
            try {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) arr = parsed;
            } catch (e) {}
        } else if (Array.isArray(raw)) {
            arr = raw;
        }
        const byId = Object.create(null);
        for (let i = 0; i < arr.length; i++) {
            const item = arr[i];
            if (!item || typeof item !== 'object') continue;
            const sid = typeof item.id === 'string' ? item.id.trim() : '';
            const seenAt = Number(item.seenAt);
            if (!sid || sid.length > 64 || !Number.isFinite(seenAt)) continue;
            if ((now - seenAt) >= SESSION_TTL_MS) continue;
            if ((seenAt - now) > 300000) continue;
            if (!byId[sid] || seenAt > byId[sid]) {
                byId[sid] = Math.floor(seenAt);
            }
        }
        return Object.keys(byId).map(function (sid) {
            return { id: sid, seenAt: byId[sid] };
        }).sort(function (a, b) {
            return b.seenAt - a.seenAt;
        }).slice(0, MAX_TRACKED_SESSIONS);
    }

    function mergeActiveSessions(baseList, extraList, myId, mode, nowMs) {
        const now = Number.isFinite(nowMs) ? nowMs : Date.now();
        const combined = parseActiveSessions((baseList || []).concat(extraList || []), now);
        const byId = Object.create(null);
        for (let i = 0; i < combined.length; i++) {
            byId[combined[i].id] = combined[i].seenAt;
        }
        if (myId) {
            if (mode === 'leave') {
                delete byId[myId];
            } else if (mode === 'heartbeat') {
                byId[myId] = Math.floor(now);
            }
        }
        return Object.keys(byId).map(function (sid) {
            return { id: sid, seenAt: byId[sid] };
        }).sort(function (a, b) {
            return b.seenAt - a.seenAt;
        }).slice(0, MAX_TRACKED_SESSIONS);
    }

    // A number, or a text of digits when the amount is too big to be an exact number
    function getCoinsFromData(data) {
        return CubeCoins.exact(data && data.cube_arcade_coins);
    }
    const isAmount = function (v) { return Number.isFinite(v) || (typeof v === 'string' && /^\d+$/.test(v)); };

    function getXpFromData(data) {
        const raw = data && data.cube_arcade_xp;
        const n = parseInt(String(raw || '0'), 10);
        return Number.isFinite(n) ? Math.max(0, n) : 0;
    }

    function serializeProfileDataWithMeta(account, updatedAtMs) {
        const clean = normalizeProfileData(account && account.data);
        const syncRev = Math.max(0, Math.floor(Number(account && account.syncRev) || 0));
        const coinsRev = Math.max(0, Math.floor(Number(account && account.coinsRev) || 0));
        const payload = Object.assign({}, clean, {
            _syncMeta: {
                rev: syncRev,
                coinsRev: coinsRev,
                updatedAt: Math.floor(Number(updatedAtMs) || Date.now())
            }
        });
        return JSON.stringify(payload);
    }

    function serializeProgressPatchToFirestore(account, options) {
        const opts = options || {};
        const now = Date.now();
        const lastPlayedAt = Math.floor(Number(account.lastPlayedAt) || now);
        const key = String(account.id || '').toLowerCase();
        const isCurrentActive = key && key === getActiveAccountKey();
        const mode = opts.excludeSelfSession ? 'leave' : (isCurrentActive ? 'heartbeat' : 'preserve');
        const mergedSessions = mergeActiveSessions(
            knownRemoteSessionsByKey[key] || [],
            account.activeSessions || [],
            SESSION_ID,
            mode,
            now
        );
        if (key) {
            knownRemoteSessionsByKey[key] = mergedSessions;
        }
        return {
            fields: {
                lastPlayedAt: { integerValue: String(lastPlayedAt) },
                dataJson: { stringValue: serializeProfileDataWithMeta(account, lastPlayedAt) },
                activeSessionsJson: { stringValue: JSON.stringify(mergedSessions) }
            }
        };
    }

    function serializeAccountToFirestore(account, options) {
        const opts = options || {};
        const now = Date.now();
        const createdAt = Math.floor(Number(account.createdAt) || now);
        const lastPlayedAt = Math.floor(Number(account.lastPlayedAt) || now);
        const passwordUpdatedAt = Math.floor(Number(account.passwordUpdatedAt) || 0);
        const faceUpdatedAt = Math.floor(Number(account.faceUpdatedAt) || 0);
        const photo = sanitizeAvatarPhoto(account.avatarPhoto);
        const facePhoto = sanitizeAvatarPhoto(account.facePhoto);
        const faceSignature = sanitizeFaceSignature(account.faceSignature);
        const faceScanRequired = !!(account.faceScanRequired && (facePhoto || faceSignature));
        const pwHash = String(account.passwordHash || '');
        const pwSalt = String(account.passwordSalt || '');
        const pwHint = sanitizePasswordHint(account.passwordHint);
        const hasPw = !!(pwHash && pwSalt);
        const key = String(account.id || '').toLowerCase();
        const isCurrentActive = key && key === getActiveAccountKey();
        const mode = opts.excludeSelfSession ? 'leave' : (isCurrentActive ? 'heartbeat' : 'preserve');
        const mergedSessions = mergeActiveSessions(
            knownRemoteSessionsByKey[key] || [],
            account.activeSessions || [],
            SESSION_ID,
            mode,
            now
        );
        if (key) {
            knownRemoteSessionsByKey[key] = mergedSessions;
        }
        return {
            fields: {
                id: { stringValue: String(account.id || '') },
                name: { stringValue: String(account.name || '') },
                avatar: { stringValue: String(account.avatar || AVATARS[0]) },
                avatarPhoto: { stringValue: photo },
                facePhoto: { stringValue: facePhoto },
                faceSignature: { stringValue: faceSignature },
                faceScanRequired: { booleanValue: faceScanRequired },
                faceUpdatedAt: { integerValue: String(faceUpdatedAt) },
                passwordHash: { stringValue: pwHash },
                passwordSalt: { stringValue: pwSalt },
                passwordHint: { stringValue: pwHint },
                hasPassword: { booleanValue: hasPw },
                passwordUpdatedAt: { integerValue: String(passwordUpdatedAt) },
                createdAt: { integerValue: String(createdAt) },
                lastPlayedAt: { integerValue: String(lastPlayedAt) },
                dataJson: { stringValue: serializeProfileDataWithMeta(account, lastPlayedAt) },
                activeSessionsJson: { stringValue: JSON.stringify(mergedSessions) }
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
        const facePhoto = (f.facePhoto && f.facePhoto.stringValue) ? sanitizeAvatarPhoto(f.facePhoto.stringValue) : '';
        const faceSignature = (f.faceSignature && f.faceSignature.stringValue) ? sanitizeFaceSignature(f.faceSignature.stringValue) : '';
        const faceScanRequired = !!(f.faceScanRequired && f.faceScanRequired.booleanValue && (facePhoto || faceSignature));
        const faceUpdatedAt = Number((f.faceUpdatedAt && (f.faceUpdatedAt.integerValue || f.faceUpdatedAt.doubleValue)) || 0) || 0;
        const passwordHash = (f.passwordHash && f.passwordHash.stringValue) ? String(f.passwordHash.stringValue) : '';
        const passwordSalt = (f.passwordSalt && f.passwordSalt.stringValue) ? String(f.passwordSalt.stringValue) : '';
        const passwordHint = (f.passwordHint && f.passwordHint.stringValue) ? sanitizePasswordHint(f.passwordHint.stringValue) : '';
        const hasPassword = !!(passwordHash && passwordSalt);
        const passwordUpdatedAt = Number((f.passwordUpdatedAt && (f.passwordUpdatedAt.integerValue || f.passwordUpdatedAt.doubleValue)) || 0) || 0;
        const createdAt = Number((f.createdAt && (f.createdAt.integerValue || f.createdAt.doubleValue)) || Date.now()) || Date.now();
        const lastPlayedAt = Number((f.lastPlayedAt && (f.lastPlayedAt.integerValue || f.lastPlayedAt.doubleValue)) || createdAt) || createdAt;
        let parsedData = null;
        let syncMeta = null;
        if (f.dataJson && f.dataJson.stringValue) {
            try {
                parsedData = JSON.parse(f.dataJson.stringValue);
                if (parsedData && typeof parsedData === 'object' && parsedData._syncMeta && typeof parsedData._syncMeta === 'object') {
                    syncMeta = parsedData._syncMeta;
                }
            } catch (e) {}
        }
        const cleanData = normalizeProfileData(parsedData);
        const syncRev = Math.max(0, Math.floor(Number(syncMeta && syncMeta.rev) || 0));
        const coinsRev = Math.max(0, Math.floor(Number(syncMeta && syncMeta.coinsRev) || 0));
        const serverUpdateMs = doc.updateTime ? (Date.parse(doc.updateTime) || 0) : 0;
        const activeSessions = parseActiveSessions(
            (f.activeSessionsJson && f.activeSessionsJson.stringValue) ? f.activeSessionsJson.stringValue : [],
            Date.now()
        );
        knownRemoteSessionsByKey[id] = activeSessions;
        return {
            id: id,
            name: name,
            avatar: avatar,
            avatarPhoto: avatarPhoto,
            facePhoto: facePhoto,
            faceSignature: faceSignature,
            faceScanRequired: faceScanRequired,
            faceUpdatedAt: faceUpdatedAt,
            passwordHash: passwordHash,
            passwordSalt: passwordSalt,
            passwordHint: passwordHint,
            hasPassword: hasPassword,
            passwordUpdatedAt: passwordUpdatedAt,
            createdAt: createdAt,
            lastPlayedAt: lastPlayedAt,
            serverUpdateMs: serverUpdateMs,
            syncRev: syncRev,
            coinsRev: coinsRev,
            syncedCloudRev: syncRev,
            syncedBaseCoins: getCoinsFromData(cleanData),
            syncedBaseXP: getXpFromData(cleanData),
            localDirty: false,
            data: cleanData,
            activeSessions: activeSessions,
            cloudSynced: true
        };
    }

    function mergeCredentials(winnerAcc, otherAcc) {
        if (!winnerAcc) return otherAcc;
        if (!otherAcc) return winnerAcc;
        let merged = winnerAcc;
        const wHas = accountHasPassword(winnerAcc);
        const oHas = accountHasPassword(otherAcc);
        if (!wHas && oHas) {
            merged = Object.assign({}, merged, {
                passwordHash: otherAcc.passwordHash,
                passwordSalt: otherAcc.passwordSalt,
                passwordHint: otherAcc.passwordHint || '',
                hasPassword: true,
                passwordUpdatedAt: Number(otherAcc.passwordUpdatedAt) || Date.now()
            });
        } else if (wHas && oHas) {
            const wTs = Number(winnerAcc.passwordUpdatedAt) || 0;
            const oTs = Number(otherAcc.passwordUpdatedAt) || 0;
            if (oTs > wTs) {
                merged = Object.assign({}, merged, {
                    passwordHash: otherAcc.passwordHash,
                    passwordSalt: otherAcc.passwordSalt,
                    passwordHint: otherAcc.passwordHint || '',
                    hasPassword: true,
                    passwordUpdatedAt: oTs
                });
            }
        }
        const wFaceTs = Number(winnerAcc.faceUpdatedAt) || 0;
        const oFaceTs = Number(otherAcc.faceUpdatedAt) || 0;
        const wHasFace = !!(sanitizeAvatarPhoto(winnerAcc.facePhoto) || sanitizeFaceSignature(winnerAcc.faceSignature));
        const oHasFace = !!(sanitizeAvatarPhoto(otherAcc.facePhoto) || sanitizeFaceSignature(otherAcc.faceSignature));
        if ((oFaceTs > wFaceTs) || (!wHasFace && oHasFace && wFaceTs === 0)) {
            merged = Object.assign({}, merged, {
                facePhoto: sanitizeAvatarPhoto(otherAcc.facePhoto),
                faceSignature: sanitizeFaceSignature(otherAcc.faceSignature),
                faceScanRequired: !!(otherAcc.faceScanRequired && oHasFace),
                faceUpdatedAt: oFaceTs
            });
        }
        return merged;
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

    function getCloudProgressPatchUrl(key) {
        return getCloudDocUrl(key) +
            '?updateMask.fieldPaths=dataJson&updateMask.fieldPaths=lastPlayedAt&updateMask.fieldPaths=activeSessionsJson';
    }

    function cancelDeferredProgressBackup(key) {
        const normKey = String(key || '').toLowerCase();
        if (!normKey) return;
        const ctrl = fetchLaterControllers[normKey];
        if (ctrl) {
            try { ctrl.abort(); } catch (e) {}
            delete fetchLaterControllers[normKey];
        }
    }

    function queueDeferredProgressBackup(account) {
        if (!account || !account.id || !isCloudSupported()) return;
        const key = String(account.id).toLowerCase();
        // Only queue lightweight progress patch via fetchLater once doc exists in cloud and boot sync finished
        if (!account.cloudSynced || !hasSyncedCloudSinceBoot[key] || !account.localDirty) return;
        if (typeof global.fetchLater !== 'function') return;
        cancelDeferredProgressBackup(key);
        try {
            const payload = JSON.stringify(serializeProgressPatchToFirestore(account, { excludeSelfSession: true }));
            // Stay safely under the 64KB browser quota for fetchLater/keepalive
            if (payload.length > 56000) return;
            const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
            if (ctrl) fetchLaterControllers[key] = ctrl;
            const init = {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: payload
            };
            if (ctrl) init.signal = ctrl.signal;
            global.fetchLater(getCloudProgressPatchUrl(key), init);
        } catch (e) {
            // Quota or unsupported environment — live fetch retry still handles sync
        }
    }

    async function pushCloudAccount(account, options) {
        const opts = options || {};
        if (!isCloudSupported() || !account || !account.id) {
            return { ok: false, offline: true };
        }
        const key = String(account.id).toLowerCase();
        const useProgressPatch = !!(opts.progressOnly && account.cloudSynced);
        const url = useProgressPatch ? getCloudProgressPatchUrl(key) : getCloudDocUrl(key);
        const pushedRev = Math.max(0, Math.floor(Number(account.syncRev) || 0));
        const pushedCoins = getCoinsFromData(account.data);
        const pushedXP = getXpFromData(account.data);
        try {
            const serialized = JSON.stringify(
                useProgressPatch
                    ? serializeProgressPatchToFirestore(account, opts)
                    : serializeAccountToFirestore(account, opts)
            );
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
                ? await fetch(url, makeInit())
                : await fetchWithRetry(url, makeInit, 1);
            if (!res.ok) {
                cloudState = 'offline';
                return { ok: false, offline: true, status: res.status };
            }
            let serverUpdateMs = Date.now();
            if (!opts.keepalive) {
                try {
                    const docJson = await res.json();
                    if (docJson && docJson.updateTime) {
                        serverUpdateMs = Date.parse(docJson.updateTime) || serverUpdateMs;
                    }
                } catch (e) {}
            }
            cloudState = 'synced';
            lastCloudSyncAt = Date.now();
            hasSyncedCloudSinceBoot[key] = true;
            const map = readAccountsMap();
            if (map[key]) {
                map[key].cloudSynced = true;
                map[key].serverUpdateMs = serverUpdateMs;
                const currentRev = Math.max(0, Math.floor(Number(map[key].syncRev) || 0));
                if (currentRev <= pushedRev) {
                    map[key].localDirty = false;
                    map[key].syncedCloudRev = pushedRev;
                    map[key].syncedBaseCoins = pushedCoins;
                    map[key].syncedBaseXP = pushedXP;
                    cancelDeferredProgressBackup(key);
                }
                writeAccountsMap(map);
            } else {
                cancelDeferredProgressBackup(key);
            }
            const syncedCopy = Object.assign({}, account, {
                cloudSynced: true,
                localDirty: false,
                syncedCloudRev: pushedRev,
                syncedBaseCoins: pushedCoins,
                syncedBaseXP: pushedXP,
                serverUpdateMs: serverUpdateMs
            });
            const idx = cloudDirectoryCache.findIndex(function (item) { return item && item.id === key; });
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

    async function patchCloudSessions(key, sessions, options) {
        const opts = options || {};
        const normKey = String(key || '').toLowerCase();
        if (!normKey || !isCloudSupported()) {
            return { ok: false, offline: true };
        }
        const pruned = parseActiveSessions(sessions || [], Date.now());
        knownRemoteSessionsByKey[normKey] = pruned;
        const url = getCloudDocUrl(normKey) + '?updateMask.fieldPaths=activeSessionsJson';
        const body = JSON.stringify({
            fields: {
                activeSessionsJson: { stringValue: JSON.stringify(pruned) }
            }
        });
        try {
            const reqInit = {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: body
            };
            if (opts.keepalive) {
                reqInit.keepalive = true;
            } else {
                const sig = buildTimeoutSignal(CLOUD_TIMEOUT_MS);
                if (sig) reqInit.signal = sig;
            }
            const res = await fetch(url, reqInit);
            if (!res.ok) {
                return { ok: false, status: res.status };
            }
            return { ok: true, sessions: pruned };
        } catch (err) {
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
            pushAccountSafely(key, { progressOnly: true });
        }, wait);
    }

    function flushPendingPush(key, keepalive, extraOpts) {
        if (!key) return;
        if (pendingPushTimers[key]) {
            clearTimeout(pendingPushTimers[key]);
            delete pendingPushTimers[key];
        }
        const opts = Object.assign({ keepalive: !!keepalive, progressOnly: true }, extraOpts || {});
        if (keepalive) {
            const map = readAccountsMap();
            const acc = map[key];
            // Never fire a keepalive overwrite from an un-synced stale tab!
            if (acc && (hasSyncedCloudSinceBoot[key] || !acc.cloudSynced) && (acc.localDirty || !acc.cloudSynced)) {
                cancelDeferredProgressBackup(key);
                pushCloudAccount(acc, opts);
            }
            return;
        }
        pushAccountSafely(key, opts);
    }

    async function pushAccountSafely(key, opts) {
        const normKey = String(key || '').toLowerCase();
        if (!normKey || !isCloudSupported()) return { ok: false, offline: true };
        const map = readAccountsMap();
        const localAcc = map[normKey];
        if (!localAcc) return { ok: false, offline: true };
        // Invariant: if this existing cloud account hasn't reconciled with cloud yet since boot,
        // fetch & merge first so a stale device NEVER overwrites fresher cloud coins!
        if (localAcc.cloudSynced && !hasSyncedCloudSinceBoot[normKey]) {
            return syncSingleAccountWithCloud(normKey);
        }
        return pushCloudAccount(localAcc, opts || { progressOnly: true });
    }

    // ----------------------------------------------------------
    // Concurrent Same-Account Detection (Cross-Device + Multi-Tab)
    // ----------------------------------------------------------
    function readLocalPresenceMap() {
        const now = Date.now();
        let raw = null;
        try {
            const txt = safeGet(LOCAL_PRESENCE_KEY);
            if (txt) raw = JSON.parse(txt);
        } catch (e) {}
        const clean = Object.create(null);
        if (raw && typeof raw === 'object') {
            const keys = Object.keys(raw);
            for (let i = 0; i < keys.length; i++) {
                const k = String(keys[i] || '').toLowerCase();
                if (!k) continue;
                const pruned = parseActiveSessions(raw[keys[i]], now);
                if (pruned.length > 0) clean[k] = pruned;
            }
        }
        return clean;
    }

    function writeLocalPresenceMap(map) {
        try {
            safeSet(LOCAL_PRESENCE_KEY, JSON.stringify(map || {}));
        } catch (e) {}
    }

    function touchLocalPresence(accountKey) {
        const key = String(accountKey || '').toLowerCase();
        if (!key) return;
        const now = Date.now();
        const map = readLocalPresenceMap();
        // Remove our session from any other account key first
        const keys = Object.keys(map);
        for (let i = 0; i < keys.length; i++) {
            const k = keys[i];
            if (k !== key) {
                const next = mergeActiveSessions(map[k], [], SESSION_ID, 'leave', now);
                if (next.length > 0) map[k] = next;
                else delete map[k];
            }
        }
        map[key] = mergeActiveSessions(map[key] || [], [], SESSION_ID, 'heartbeat', now);
        writeLocalPresenceMap(map);
    }

    function removeLocalPresence(accountKey) {
        const key = String(accountKey || '').toLowerCase();
        const now = Date.now();
        const map = readLocalPresenceMap();
        if (key) {
            if (map[key]) {
                const next = mergeActiveSessions(map[key], [], SESSION_ID, 'leave', now);
                if (next.length > 0) map[key] = next;
                else delete map[key];
            }
            if (broadcastPeersByKey[key]) {
                delete broadcastPeersByKey[key][SESSION_ID];
            }
        } else {
            const keys = Object.keys(map);
            for (let i = 0; i < keys.length; i++) {
                const k = keys[i];
                const next = mergeActiveSessions(map[k], [], SESSION_ID, 'leave', now);
                if (next.length > 0) map[k] = next;
                else delete map[k];
            }
        }
        writeLocalPresenceMap(map);
    }

    function getOtherLocalSessionIds(accountKey) {
        const key = String(accountKey || '').toLowerCase();
        if (!key) return [];
        const now = Date.now();
        const ids = Object.create(null);
        const map = readLocalPresenceMap();
        const localList = map[key] || [];
        for (let i = 0; i < localList.length; i++) {
            if (localList[i].id && localList[i].id !== SESSION_ID) {
                ids[localList[i].id] = true;
            }
        }
        const peers = broadcastPeersByKey[key];
        if (peers) {
            const pIds = Object.keys(peers);
            for (let i = 0; i < pIds.length; i++) {
                const pid = pIds[i];
                if (pid === SESSION_ID) continue;
                if ((now - peers[pid]) < SESSION_TTL_MS) {
                    ids[pid] = true;
                } else {
                    delete peers[pid];
                }
            }
        }
        return Object.keys(ids);
    }

    function postPresenceMessage(type, accountKey) {
        if (!presenceChannel || !accountKey) return;
        try {
            presenceChannel.postMessage({
                type: type,
                accountId: String(accountKey).toLowerCase(),
                sessionId: SESSION_ID,
                ts: Date.now()
            });
        } catch (e) {}
    }

    function recomputeConflictFromKnownSources(accountKey, accountName, extraCloudSessions) {
        const key = String(accountKey || '').toLowerCase();
        if (!key) {
            setSessionConflictState('', '', 0);
            return getSessionConflict();
        }
        const now = Date.now();
        const otherSet = Object.create(null);
        const localOthers = getOtherLocalSessionIds(key);
        for (let i = 0; i < localOthers.length; i++) {
            otherSet[localOthers[i]] = true;
        }
        const cloudSessions = parseActiveSessions(
            extraCloudSessions !== undefined ? extraCloudSessions : (knownRemoteSessionsByKey[key] || []),
            now
        );
        for (let i = 0; i < cloudSessions.length; i++) {
            if (cloudSessions[i].id && cloudSessions[i].id !== SESSION_ID) {
                otherSet[cloudSessions[i].id] = true;
            }
        }
        const otherCount = Object.keys(otherSet).length;
        setSessionConflictState(key, accountName || key, otherCount);
        return getSessionConflict();
    }

    function getSessionConflict() {
        return {
            active: !!sessionConflictState.active,
            accountId: sessionConflictState.accountId,
            accountName: sessionConflictState.accountName,
            otherCount: sessionConflictState.otherCount,
            message: sessionConflictState.message,
            detectedAt: sessionConflictState.detectedAt
        };
    }

    function notifySessionConflictListeners() {
        const snap = getSessionConflict();
        for (let i = 0; i < sessionConflictListeners.length; i++) {
            try {
                sessionConflictListeners[i](snap);
            } catch (e) {}
        }
    }

    function setSessionConflictState(accountId, accountName, otherCount) {
        const normId = String(accountId || '').toLowerCase();
        const cleanName = String(accountName || normId || '');
        const count = Math.max(0, Number(otherCount) || 0);
        const active = !!(normId && count > 0);
        const message = active
            ? 'Somebody else is using the same account ("' + cleanName + '")!'
            : '';

        const prevActive = sessionConflictState.active;
        const prevAccount = sessionConflictState.accountId;
        const prevCount = sessionConflictState.otherCount;

        if (!active || (prevAccount && prevAccount !== normId)) {
            userDismissedForAccount = '';
            lastAnnouncedSignature = '';
        }

        sessionConflictState = {
            active: active,
            accountId: active ? normId : '',
            accountName: active ? cleanName : '',
            otherCount: active ? count : 0,
            message: message,
            detectedAt: active ? (prevActive && prevAccount === normId ? sessionConflictState.detectedAt : Date.now()) : 0
        };

        renderSessionConflictUI();

        if (prevActive !== sessionConflictState.active ||
            prevAccount !== sessionConflictState.accountId ||
            prevCount !== sessionConflictState.otherCount) {
            notifySessionConflictListeners();
        }
    }

    function supportsNativePopover() {
        try {
            return typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');
        } catch (e) {
            return false;
        }
    }

    function isBlockingModalOpen() {
        if (typeof document === 'undefined') return false;
        return !!document.querySelector('dialog[open], #account-modal.open, #vault-account-modal.open, #upgrade-shop-modal.open');
    }

    function ensureSessionConflictStyles() {
        if (typeof document === 'undefined' || !document.head) return;
        if (document.getElementById('arcade-session-conflict-styles')) return;
        const style = document.createElement('style');
        style.id = 'arcade-session-conflict-styles';
        style.textContent = [
            '.arcade-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0;}',
            '.arcade-conflict-banner{position:fixed;inset:14px 12px auto 12px;margin:0 auto;width:min(560px,calc(100vw - 24px));max-width:calc(100vw - 24px);box-sizing:border-box;padding:13px 16px;border-radius:16px;border:2px solid #f59e0b;background:linear-gradient(135deg,#450a0a 0%,#78350f 100%);color:#ffffff;box-shadow:0 16px 40px rgba(0,0,0,0.72),0 0 24px rgba(245,158,11,0.52);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;line-height:1.4;z-index:99999;opacity:0;transform:translateY(-10px);transition:opacity 0.22s ease,transform 0.22s ease,display 0.22s ease,overlay 0.22s ease;transition-behavior:allow-discrete;}',
            '.arcade-conflict-banner:is(:popover-open,.is-open){display:flex;align-items:flex-start;justify-content:space-between;gap:12px;opacity:1;transform:translateY(0);}',
            '@starting-style{.arcade-conflict-banner:is(:popover-open,.is-open){opacity:0;transform:translateY(-10px);}}',
            '@supports not selector(:popover-open){.arcade-conflict-banner:not(.is-open){display:none;}}',
            '.arcade-conflict-body{min-width:0;flex:1 1 auto;overflow-wrap:anywhere;}',
            '.arcade-conflict-title{font-weight:900;font-size:1rem;color:#fef3c7;margin:0 0 3px 0;letter-spacing:0.2px;}',
            '.arcade-conflict-detail{font-size:0.88rem;color:#ffffff;margin:0;opacity:0.95;}',
            '.arcade-conflict-close{flex:0 0 auto;min-width:36px;min-height:36px;border-radius:10px;border:1.5px solid rgba(254,243,199,0.55);background:rgba(15,23,42,0.5);color:#ffffff;font-weight:900;font-size:1rem;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:4px 8px;}',
            '.arcade-conflict-close:hover,.arcade-conflict-close:focus-visible{background:rgba(245,158,11,0.32);outline:2px solid #fde047;outline-offset:2px;}',
            '.arcade-conflict-pill{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;border:1.5px solid #f59e0b;background:linear-gradient(135deg,#7f1d1d 0%,#b45309 100%);color:#ffffff;font-family:inherit;font-size:0.82rem;font-weight:800;cursor:pointer;box-shadow:0 0 12px rgba(245,158,11,0.45);max-width:100%;}',
            '.arcade-conflict-pill[hidden]{display:none !important;}',
            '.arcade-conflict-pill:hover,.arcade-conflict-pill:focus-visible{filter:brightness(1.12);outline:2px solid #fde047;outline-offset:2px;}',
            '.arcade-conflict-pill-floating{position:fixed;right:14px;bottom:14px;z-index:99990;}',
            '.arcade-modal-conflict-inline{margin:4px 0 8px 0;padding:10px 12px;border-radius:12px;border:1.5px solid #f59e0b;background:linear-gradient(135deg,rgba(127,29,29,0.92),rgba(146,64,14,0.92));color:#fef3c7;font-size:0.88rem;font-weight:700;line-height:1.35;}',
            '.arcade-modal-conflict-inline[hidden]{display:none !important;}',
            '@media (max-width:420px){.arcade-conflict-banner{padding:11px 12px;}.arcade-conflict-title{font-size:0.94rem;}.arcade-conflict-detail{font-size:0.82rem;}}',
            '@media (prefers-reduced-motion:reduce){.arcade-conflict-banner{transition:none;transform:none;}}'
        ].join('\n');
        document.head.appendChild(style);
    }

    function ensureSessionConflictDOM() {
        if (typeof document === 'undefined' || !document.body) return null;
        ensureSessionConflictStyles();

        let region = document.getElementById('arcade-notifications-region');
        if (!region) {
            region = document.createElement('div');
            region.id = 'arcade-notifications-region';
            region.setAttribute('role', 'region');
            region.setAttribute('aria-label', 'Notifications');

            const srHeading = document.createElement('p');
            srHeading.className = 'arcade-sr-only';
            srHeading.textContent = 'Screen reader announcements';

            const srLive = document.createElement('div');
            srLive.id = 'arcade-sr-announcer';
            srLive.className = 'arcade-sr-only';
            srLive.setAttribute('aria-live', 'assertive');

            const banner = document.createElement('div');
            banner.id = 'arcade-session-conflict-banner';
            banner.className = 'arcade-conflict-banner';
            banner.setAttribute('role', 'alert');
            const hasPopover = supportsNativePopover();
            if (hasPopover) {
                banner.setAttribute('popover', 'manual');
            }

            const bodyWrap = document.createElement('div');
            bodyWrap.className = 'arcade-conflict-body';

            const titleEl = document.createElement('div');
            titleEl.id = 'arcade-conflict-title';
            titleEl.className = 'arcade-conflict-title';
            titleEl.textContent = '⚠️ Somebody else is using the same account!';

            const detailEl = document.createElement('p');
            detailEl.id = 'arcade-conflict-detail';
            detailEl.className = 'arcade-conflict-detail';

            bodyWrap.appendChild(titleEl);
            bodyWrap.appendChild(detailEl);

            const closeBtn = document.createElement('button');
            closeBtn.id = 'arcade-conflict-close-btn';
            closeBtn.type = 'button';
            closeBtn.className = 'arcade-conflict-close';
            closeBtn.setAttribute('aria-label', 'Close warning');
            closeBtn.title = 'Close warning';
            closeBtn.textContent = '✕';
            if (hasPopover) {
                closeBtn.setAttribute('popovertarget', 'arcade-session-conflict-banner');
                closeBtn.setAttribute('popovertargetaction', 'hide');
            }

            const handleDismiss = function (fromUser) {
                if (fromUser && sessionConflictState.accountId) {
                    userDismissedForAccount = sessionConflictState.accountId;
                }
                const wasFocusInside = banner.contains(document.activeElement);
                banner.classList.remove('is-open');
                if (hasPopover) {
                    try {
                        if (banner.matches(':popover-open')) banner.hidePopover();
                    } catch (e) {}
                }
                if (wasFocusInside && priorFocusBeforeBanner && typeof priorFocusBeforeBanner.focus === 'function' && document.contains(priorFocusBeforeBanner)) {
                    try { priorFocusBeforeBanner.focus(); } catch (e) {}
                }
            };

            closeBtn.addEventListener('click', function () {
                handleDismiss(true);
            });
            if (hasPopover) {
                banner.addEventListener('toggle', function (ev) {
                    if (ev && ev.newState === 'closed') {
                        banner.classList.remove('is-open');
                    }
                });
            }

            banner.appendChild(bodyWrap);
            banner.appendChild(closeBtn);

            region.appendChild(srHeading);
            region.appendChild(srLive);
            region.appendChild(banner);
            document.body.appendChild(region);
        }

        // Secondary persistent indicator (so status stays visible even if user closes the top-layer banner)
        let pill = document.getElementById('arcade-session-conflict-pill');
        if (!pill) {
            pill = document.createElement('button');
            pill.id = 'arcade-session-conflict-pill';
            pill.type = 'button';
            pill.className = 'arcade-conflict-pill';
            pill.hidden = true;
            pill.title = 'Somebody else is using this account — click for details';
            pill.textContent = '⚠️ Account in use elsewhere';
            pill.addEventListener('click', function () {
                userDismissedForAccount = '';
                renderSessionConflictUI();
            });
            const anchorBtn = document.getElementById('btn-open-account') || document.getElementById('btn-vault-account');
            if (anchorBtn && anchorBtn.parentNode) {
                anchorBtn.parentNode.insertBefore(pill, anchorBtn.nextSibling);
            } else {
                pill.classList.add('arcade-conflict-pill-floating');
                document.body.appendChild(pill);
            }
        }

        // Inline modal alert (surfaces inside open account modal without popping a toast behind a modal)
        const modalCard = document.querySelector('#account-modal .account-modal, #vault-account-modal .vault-account-modal');
        if (modalCard && !document.getElementById('arcade-modal-conflict-inline')) {
            const inlineEl = document.createElement('div');
            inlineEl.id = 'arcade-modal-conflict-inline';
            inlineEl.className = 'arcade-modal-conflict-inline';
            inlineEl.setAttribute('role', 'alert');
            inlineEl.hidden = true;
            const header = modalCard.firstElementChild;
            if (header && header.nextSibling) {
                modalCard.insertBefore(inlineEl, header.nextSibling);
            } else {
                modalCard.appendChild(inlineEl);
            }
        }

        if (!modalObserverAttached && typeof MutationObserver === 'function') {
            modalObserverAttached = true;
            const obs = new MutationObserver(function () {
                if (sessionConflictState.active && !isBlockingModalOpen()) {
                    renderSessionConflictUI();
                }
            });
            ['account-modal', 'vault-account-modal', 'upgrade-shop-modal'].forEach(function (mid) {
                const mEl = document.getElementById(mid);
                if (mEl) obs.observe(mEl, { attributes: true, attributeFilter: ['class', 'open'] });
            });
            document.addEventListener('close', function () {
                if (sessionConflictState.active && !isBlockingModalOpen()) {
                    renderSessionConflictUI();
                }
            }, true);
        }

        return {
            region: region,
            banner: document.getElementById('arcade-session-conflict-banner'),
            titleEl: document.getElementById('arcade-conflict-title'),
            detailEl: document.getElementById('arcade-conflict-detail'),
            srLive: document.getElementById('arcade-sr-announcer'),
            pill: document.getElementById('arcade-session-conflict-pill'),
            inlineEl: document.getElementById('arcade-modal-conflict-inline')
        };
    }

    function announceConflictMessage(text) {
        if (!text || typeof document === 'undefined') return;
        try {
            if (typeof document.ariaNotify === 'function') {
                document.ariaNotify(text, { priority: 'high' });
                return;
            }
        } catch (e) {}
        const srLive = document.getElementById('arcade-sr-announcer');
        if (srLive) {
            srLive.textContent = '';
            setTimeout(function () {
                if (srLive) srLive.textContent = text;
            }, 30);
        }
    }

    function renderSessionConflictUI() {
        if (typeof document === 'undefined' || !document.body) return;
        const ui = ensureSessionConflictDOM();
        if (!ui || !ui.banner) return;

        const hasPopover = supportsNativePopover();
        const active = !!sessionConflictState.active;
        const accName = sessionConflictState.accountName || sessionConflictState.accountId;
        const detailText = active
            ? 'Another device or tab is signed into "' + accName + '" right now. Playing at the same time may overwrite your coins or scores.'
            : '';
        const visibleText = active
            ? 'Somebody else is using the same account! ' + detailText
            : '';

        if (ui.detailEl) ui.detailEl.textContent = detailText;
        if (ui.pill) {
            ui.pill.hidden = !active;
            if (active) {
                ui.pill.textContent = '⚠️ Somebody else is using "' + accName + '"';
            }
        }
        if (ui.inlineEl) {
            ui.inlineEl.hidden = !active;
            if (active) {
                ui.inlineEl.textContent = '⚠️ Somebody else is using the same account ("' + accName + '") right now!';
            }
        }

        const shouldShowBanner = active &&
            userDismissedForAccount !== sessionConflictState.accountId &&
            !isBlockingModalOpen();

        if (shouldShowBanner) {
            const alreadyOpen = hasPopover
                ? (function () { try { return ui.banner.matches(':popover-open'); } catch (e) { return ui.banner.classList.contains('is-open'); } })()
                : ui.banner.classList.contains('is-open');
            if (!alreadyOpen) {
                priorFocusBeforeBanner = document.activeElement;
                ui.banner.classList.add('is-open');
                if (hasPopover) {
                    try { ui.banner.showPopover(); } catch (e) {}
                }
            }
            const sig = sessionConflictState.accountId + '|' + sessionConflictState.otherCount;
            if (sig !== lastAnnouncedSignature) {
                lastAnnouncedSignature = sig;
                announceConflictMessage(visibleText);
            }
        } else {
            ui.banner.classList.remove('is-open');
            if (hasPopover) {
                try {
                    if (ui.banner.matches(':popover-open')) ui.banner.hidePopover();
                } catch (e) {}
            }
        }
    }

    function leaveAccountSession(accountKey, options) {
        const opts = options || {};
        const key = String(accountKey || '').toLowerCase();
        if (!key) return;
        const now = Date.now();
        removeLocalPresence(key);
        postPresenceMessage('leave', key);
        const remaining = mergeActiveSessions(knownRemoteSessionsByKey[key] || [], [], SESSION_ID, 'leave', now);
        knownRemoteSessionsByKey[key] = remaining;
        if (!opts.skipCloudPatch && isCloudSupported()) {
            patchCloudSessions(key, remaining, { keepalive: !!opts.keepalive });
        }
        if (sessionConflictState.accountId === key) {
            setSessionConflictState('', '', 0);
        }
    }

    async function checkSessionPresenceNow(options) {
        const opts = options || {};
        const activeKey = getActiveAccountKey();
        if (!activeKey) {
            setSessionConflictState('', '', 0);
            return getSessionConflict();
        }
        const activeAcc = getActiveAccount();
        const activeName = activeAcc ? activeAcc.name : activeKey;

        touchLocalPresence(activeKey);
        postPresenceMessage('hello', activeKey);

        if (opts.localOnly || !isCloudSupported()) {
            return recomputeConflictFromKnownSources(activeKey, activeName);
        }

        if (presenceInFlight) {
            return presenceInFlight;
        }

        presenceInFlight = (async function () {
            try {
                const cloudRes = await fetchCloudAccount(activeKey);
                if (getActiveAccountKey() !== activeKey) {
                    return getSessionConflict();
                }
                const now = Date.now();
                if (cloudRes.ok && cloudRes.found && cloudRes.account) {
                    const syncOutcome = await applyFetchedCloudAccount(activeKey, cloudRes.account, { notifyIfActive: true });
                    const cloudSessions = parseActiveSessions(cloudRes.account.activeSessions || [], now);
                    const freshAcc = getActiveAccount();
                    const conflict = recomputeConflictFromKnownSources(activeKey, freshAcc ? freshAcc.name : activeName, cloudSessions);
                    if (!syncOutcome || !syncOutcome.pushed) {
                        const merged = mergeActiveSessions(cloudSessions, [], SESSION_ID, 'heartbeat', now);
                        await patchCloudSessions(activeKey, merged);
                    }
                    return conflict;
                }
                return recomputeConflictFromKnownSources(activeKey, activeName);
            } finally {
                presenceInFlight = null;
            }
        })();

        return presenceInFlight;
    }

    function stopPresenceHeartbeat() {
        if (presenceHeartbeatTimer) {
            clearInterval(presenceHeartbeatTimer);
            presenceHeartbeatTimer = null;
        }
    }

    function startPresenceHeartbeat() {
        if (presenceHeartbeatTimer || typeof setInterval !== 'function') return;
        presenceHeartbeatTimer = setInterval(function () {
            if (typeof document !== 'undefined' && document.hidden) return;
            const key = getActiveAccountKey();
            if (!key) {
                stopPresenceHeartbeat();
                setSessionConflictState('', '', 0);
                return;
            }
            checkSessionPresenceNow();
        }, HEARTBEAT_INTERVAL_MS);
    }

    function initPresenceChannel() {
        if (presenceChannel || typeof BroadcastChannel !== 'function') return;
        try {
            presenceChannel = new BroadcastChannel(PRESENCE_CHANNEL_NAME);
            presenceChannel.onmessage = function (ev) {
                const msg = ev && ev.data;
                if (!msg || !msg.accountId || !msg.sessionId || msg.sessionId === SESSION_ID) return;
                const key = String(msg.accountId).toLowerCase();
                const sid = String(msg.sessionId);
                const now = Date.now();
                if (!broadcastPeersByKey[key]) broadcastPeersByKey[key] = Object.create(null);

                const activeKey = getActiveAccountKey();
                const activeAcc = getActiveAccount();

                if (msg.type === 'hello' || msg.type === 'pong') {
                    broadcastPeersByKey[key][sid] = now;
                    if (activeKey === key) {
                        if (msg.type === 'hello') {
                            postPresenceMessage('pong', activeKey);
                        }
                        recomputeConflictFromKnownSources(activeKey, activeAcc ? activeAcc.name : activeKey);
                    }
                } else if (msg.type === 'leave') {
                    delete broadcastPeersByKey[key][sid];
                    // Also remove that departing peer from cached remote sessions so clearing is instant
                    if (knownRemoteSessionsByKey[key]) {
                        knownRemoteSessionsByKey[key] = knownRemoteSessionsByKey[key].filter(function (s) {
                            return s && s.id !== sid;
                        });
                    }
                    if (activeKey === key) {
                        recomputeConflictFromKnownSources(activeKey, activeAcc ? activeAcc.name : activeKey);
                    }
                }
            };
        } catch (e) {}
    }

    function onSessionConflict(cb) {
        if (typeof cb === 'function') {
            sessionConflictListeners.push(cb);
        }
    }

    // The guns of Battle...: bought on one computer, there on every computer. The gun in the hand stays as it is here
    function mergeBattleGuns(aRaw, bRaw) {
        const read = function (raw) { try { const o = JSON.parse(raw || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
        const a = read(aRaw), b = read(bRaw), own = [];
        (Array.isArray(a.own) ? a.own : []).concat(Array.isArray(b.own) ? b.own : []).forEach(function (id) { if (own.indexOf(id) < 0) own.push(id); });
        return own.length ? JSON.stringify({ own: own, use: a.use || b.use || own[0] }) : '{}';
    }

    function mergeJsonArrayUnion(aRaw, bRaw) {
        const out = [];
        const seen = Object.create(null);
        [aRaw, bRaw].forEach(function (raw) {
            let arr = [];
            try {
                const parsed = JSON.parse(raw || '[]');
                if (Array.isArray(parsed)) arr = parsed;
            } catch (e) {}
            for (let i = 0; i < arr.length; i++) {
                const s = String(arr[i]);
                if (!seen[s]) { seen[s] = true; out.push(arr[i]); }
            }
        });
        return JSON.stringify(out);
    }

    function mergeCoinLedgers(localRaw, cloudRaw) {
        let a = {}, b = {};
        try { const p = JSON.parse(localRaw || '{}'); if (p && typeof p === 'object') a = p; } catch (e) {}
        try { const p = JSON.parse(cloudRaw || '{}'); if (p && typeof p === 'object') b = p; } catch (e) {}
        const merged = {};
        const keys = Object.keys(a).concat(Object.keys(b));
        for (let i = 0; i < keys.length; i++) {
            const k = keys[i];
            const av = parseInt(a[k] || '0', 10) || 0;
            const bv = parseInt(b[k] || '0', 10) || 0;
            merged[k] = Math.max(av, bv);
        }
        return JSON.stringify(merged);
    }

    function mergeArcadeUpgrades(localRaw, cloudRaw) {
        let a = {}, b = {};
        try { const p = JSON.parse(localRaw || DEFAULT_UPGRADES_JSON); if (p && typeof p === 'object') a = p; } catch (e) {}
        try { const p = JSON.parse(cloudRaw || DEFAULT_UPGRADES_JSON); if (p && typeof p === 'object') b = p; } catch (e) {}
        const numKeys = ['dash', 'magnet', 'blaster', 'shield', 'multiplier', 'doubleJump', 'slowmo', 'lucky', 'revive', 'drone', 'fever', 'stomp'];
        const merged = Object.assign({}, b, a);
        for (let i = 0; i < numKeys.length; i++) {
            const nk = numKeys[i];
            merged[nk] = Math.max(Number(a[nk]) || 0, Number(b[nk]) || 0);
        }
        if (typeof a.powerupsEnabled === 'boolean') merged.powerupsEnabled = a.powerupsEnabled;
        else if (typeof b.powerupsEnabled === 'boolean') merged.powerupsEnabled = b.powerupsEnabled;
        else merged.powerupsEnabled = true;
        merged.disabledUpgrades = Array.isArray(a.disabledUpgrades) ? a.disabledUpgrades.slice() : (Array.isArray(b.disabledUpgrades) ? b.disabledUpgrades.slice() : []);
        const uniq = function (l1, l2, fallback) {
            const seen = Object.create(null);
            const res = [];
            (Array.isArray(l1) ? l1 : [fallback]).concat(Array.isArray(l2) ? l2 : [fallback]).forEach(function (v) {
                const s = String(v || fallback);
                if (!seen[s]) { seen[s] = true; res.push(s); }
            });
            return res;
        };
        merged.unlockedCubeSkins = uniq(a.unlockedCubeSkins, b.unlockedCubeSkins, 'default');
        merged.unlockedSwitchSkins = uniq(a.unlockedSwitchSkins, b.unlockedSwitchSkins, 'neon');
        merged.cubeSkin = a.cubeSkin || b.cubeSkin || 'default';
        merged.switchSkin = a.switchSkin || b.switchSkin || 'neon';
        return JSON.stringify(merged);
    }

    function mergeLikedGames(localRaw, cloudRaw) {
        const parseMap = function (raw) {
            const out = Object.create(null);
            try {
                const p = JSON.parse(raw || '{}');
                if (Array.isArray(p)) {
                    for (let i = 0; i < p.length; i++) {
                        const id = String(p[i] || '').trim();
                        if (id) out[id] = i + 1;
                    }
                } else if (p && typeof p === 'object') {
                    const ks = Object.keys(p);
                    for (let i = 0; i < ks.length; i++) {
                        const id = String(ks[i] || '').trim();
                        const v = Number(p[ks[i]]);
                        if (id && Number.isFinite(v) && v !== 0) out[id] = Math.trunc(v);
                    }
                }
            } catch (e) {}
            return out;
        };
        const a = parseMap(localRaw);
        const b = parseMap(cloudRaw);
        const merged = {};
        const keys = Object.keys(a).concat(Object.keys(b));
        for (let i = 0; i < keys.length; i++) {
            const k = keys[i];
            if (k in merged) continue;
            const av = a[k] || 0;
            const bv = b[k] || 0;
            merged[k] = (Math.abs(av) >= Math.abs(bv)) ? av : bv;
        }
        return JSON.stringify(merged);
    }

    function mergePlayHistory(localRaw, cloudRaw) {
        const parseHist = function (raw) {
            let clearedAt = 0;
            let items = [];
            try {
                const p = JSON.parse(raw || '{"clearedAt":0,"items":[]}');
                if (Array.isArray(p)) {
                    items = p;
                } else if (p && typeof p === 'object') {
                    clearedAt = Math.max(0, Math.floor(Number(p.clearedAt) || 0));
                    if (Array.isArray(p.items)) items = p.items;
                }
            } catch (e) {}
            return { clearedAt: clearedAt, items: items };
        };
        const a = parseHist(localRaw);
        const b = parseHist(cloudRaw);
        const clearedAt = Math.max(a.clearedAt, b.clearedAt);
        const byId = Object.create(null);
        const ingest = function (list) {
            for (let i = 0; i < list.length; i++) {
                const it = list[i];
                if (!it || typeof it !== 'object') continue;
                const id = String(it.id || '').trim();
                const ts = Math.max(0, Math.floor(Number(it.lastPlayedAt) || 0));
                const plays = Math.max(1, Math.floor(Number(it.plays) || 1));
                if (!id || ts <= clearedAt) continue;
                if (!byId[id]) {
                    byId[id] = { id: id, lastPlayedAt: ts, plays: plays };
                } else {
                    byId[id].lastPlayedAt = Math.max(byId[id].lastPlayedAt, ts);
                    byId[id].plays = Math.max(byId[id].plays, plays);
                }
            }
        };
        ingest(a.items);
        ingest(b.items);
        const mergedItems = Object.keys(byId).map(function (k) { return byId[k]; })
            .sort(function (x, y) { return y.lastPlayedAt - x.lastPlayedAt; })
            .slice(0, 100);
        return JSON.stringify({ clearedAt: clearedAt, items: mergedItems });
    }

    function mergeProfileDataWithBase(localData, cloudData, baseCoins, baseXP) {
        const l = normalizeProfileData(localData);
        const c = normalizeProfileData(cloudData);
        const merged = Object.assign({}, c);

        const localCoins = getCoinsFromData(l);
        const cloudCoins = getCoinsFromData(c);
        merged.cube_arcade_coins = isAmount(baseCoins)
            ? CubeCoins.sum(cloudCoins, localCoins, baseCoins)
            : String(CubeCoins.num(localCoins) > CubeCoins.num(cloudCoins) ? localCoins : cloudCoins);

        const localXP = getXpFromData(l);
        const cloudXP = getXpFromData(c);
        const xpDelta = Number.isFinite(baseXP) ? Math.max(0, localXP - baseXP) : 0;
        merged.cube_arcade_xp = String(Math.max(cloudXP, localXP, cloudXP + xpDelta));

        merged.cube_arcade_coin_ledger = mergeCoinLedgers(l.cube_arcade_coin_ledger, c.cube_arcade_coin_ledger);
        merged.cube_mega200_bests = mergeCoinLedgers(l.cube_mega200_bests, c.cube_mega200_bests);
        merged.cube_game_stars = mergeCoinLedgers(l.cube_game_stars, c.cube_game_stars);
        merged.cube_arcade_upgrades = mergeArcadeUpgrades(l.cube_arcade_upgrades, c.cube_arcade_upgrades);
        merged.cube_arcade_liked_games = mergeLikedGames(l.cube_arcade_liked_games, c.cube_arcade_liked_games);
        merged.cube_arcade_play_history = mergePlayHistory(l.cube_arcade_play_history, c.cube_arcade_play_history);
        merged.cube_cinema_quiz_claimed = mergeJsonArrayUnion(l.cube_cinema_quiz_claimed, c.cube_cinema_quiz_claimed);
        merged.cube_cinema_watched = mergeJsonArrayUnion(l.cube_cinema_watched, c.cube_cinema_watched);
        merged.cube_hopper_unlocked_skins = mergeJsonArrayUnion(l.cube_hopper_unlocked_skins, c.cube_hopper_unlocked_skins);
        merged.cube_battle_guns = mergeBattleGuns(l.cube_battle_guns, c.cube_battle_guns);
        merged.cube_hopper_skin = l.cube_hopper_skin || c.cube_hopper_skin || '3x3';
        merged.cube_arcade_admin_pw_hash = (function (la, ca) {
            const parseRec = function (raw) {
                try {
                    const obj = raw ? JSON.parse(raw) : null;
                    return (obj && typeof obj === 'object' && obj.hash && obj.salt) ? obj : null;
                } catch (_) { return null; }
            };
            const lr = parseRec(la);
            const cr = parseRec(ca);
            if (lr && cr) return (Number(lr.updatedAt || 0) >= Number(cr.updatedAt || 0)) ? la : ca;
            return lr ? la : (cr ? ca : '');
        })(l.cube_arcade_admin_pw_hash, c.cube_arcade_admin_pw_hash);

        for (let i = 0; i < PROFILE_KEYS.length; i++) {
            const k = PROFILE_KEYS[i];
            if (k === 'cube_arcade_coins' || k === 'cube_arcade_xp' || k === 'cube_arcade_coin_ledger' || k === 'cube_mega200_bests' || k === 'cube_game_stars' || k === 'cube_battle_guns' ||
                k === 'cube_arcade_upgrades' || k === 'cube_arcade_admin_pw_hash' || k === 'cube_arcade_liked_games' || k === 'cube_arcade_play_history' ||
                k === 'cube_cinema_quiz_claimed' || k === 'cube_cinema_watched' ||
                k === 'cube_hopper_unlocked_skins' || k === 'cube_hopper_skin') {
                continue;
            }
            if (k === 'cube_pairs_best') {
                const ln = parseInt(l[k] || '', 10);
                const cn = parseInt(c[k] || '', 10);
                if (Number.isFinite(ln) && Number.isFinite(cn)) merged[k] = String(Math.min(ln, cn));
                else if (Number.isFinite(ln)) merged[k] = String(ln);
                else if (Number.isFinite(cn)) merged[k] = String(cn);
                else merged[k] = '--';
            } else if (k === 'cube_reflex_best') {
                const lf = parseFloat(l[k] || '0') || 0;
                const cf = parseFloat(c[k] || '0') || 0;
                merged[k] = Math.max(lf, cf).toFixed(2);
            } else if (k === 'cube_pvz_zombies' || k === 'cube_bonk_own') { // every zombie found, every gadget bought on any device
                merged[k] = [...new Set(`${l[k] || ''},${c[k] || ''}`.split(',').filter(Boolean))].join(',');
            } else if (k === 'cube_smashfest_stars') { // the most stars of every level
                const a = l[k] || '', b = c[k] || ''; merged[k] = Array.from({ length: Math.max(a.length, b.length) }, (_, i) => String(Math.max(Number(a[i]) || 0, Number(b[i]) || 0))).join('');
            } else if (k === 'cube_pvz_loadout') {
                merged[k] = l[k] || c[k] || '';
            } else if (k === 'cube_garden_save') { // the garden that was played last; things bought with arcade coins are never lost
                const open = (s) => { try { const o = JSON.parse(s || 'null'); return o && typeof o === 'object' ? o : null; } catch (_) { return null; } }, lg = open(l[k]), cg = open(c[k]);
                if (lg && cg) { const best = (Number(lg.t) || 0) >= (Number(cg.t) || 0) ? lg : cg; merged[k] = JSON.stringify({ ...best, own: { ...(lg.own || {}), ...(cg.own || {}) } }); } else merged[k] = lg ? l[k] : cg ? c[k] : '';
            } else if (k === 'cube_tycoon_save') { // the bigger factory stays (the newer one if both are the same, or after "start again from zero"); perks and codes of both stay
                const open = (s) => { try { const o = JSON.parse(s || 'null'); return o && typeof o === 'object' ? o : null; } catch (_) { return null; } }, a = open(l[k]), b = open(c[k]);
                if (a && b) {
                    const size = (s) => (Number(s.s) || 0) * 67 + (Number(s.n) || 0), time = (s) => Number(s.t) || 0, [newer, older] = time(a) >= time(b) ? [a, b] : [b, a], both = (q) => [...new Set([a, b].flatMap((s) => (Array.isArray(s[q]) ? s[q] : [])))];
                    merged[k] = JSON.stringify({ ...(size(newer) >= size(older) || (Number(newer.z) || 0) > time(older) ? newer : older), k: both('k'), d: both('d') });
                } else merged[k] = a ? l[k] : b ? c[k] : '';
            } else if (/^cube_(craft_books|books_(done|way|mine))$/.test(k)) { // the library: the page that is farther, every solved puzzle, every end that was found, every own story
                const open = (s) => { try { const o = JSON.parse(s || 'null'); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (_) { return null; } }, a = open(l[k]), b = open(c[k]), list = (v) => (Array.isArray(v) ? v : []);
                const bits = (p, q) => { p = String(p || ''); q = String(q || ''); return Array.from({ length: Math.max(p.length, q.length) }, (_, i) => ((parseInt(p[i], 16) || 0) | (parseInt(q[i], 16) || 0)).toString(16)).join(''); };
                const one = (p, q) => (k === 'cube_craft_books' ? Math.max(Number(p) || 0, Number(q) || 0) : k === 'cube_books_done' ? bits(p, q) : k === 'cube_books_mine' ? p || q : { ...(list(p && p.trail).length >= list(q && q.trail).length ? p : q), ends: [...new Set([...list(p && p.ends), ...list(q && q.ends)])] });
                if (a && b) { const o = { ...b }; for (const id of Object.keys(a)) o[id] = id in b ? one(a[id], b[id]) : a[id]; merged[k] = JSON.stringify(o); } else merged[k] = a ? l[k] : b ? c[k] : '';
            } else if (k === 'cube_jumper_save') { // the cubie that came farther stays: golden starts, the very end, open roads, things jumped over, all wins; then the newer one
                const open = (s) => { try { const o = JSON.parse(s || 'null'); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (_) { return null; } }, a = open(l[k]), b = open(c[k]), far = (o) => ['gold', 'end', 'open', 'far', 'all', 'last'].map((q) => Number(o[q]) || 0);
                if (a && b) { const p = far(a), q = far(b), i = p.findIndex((v, n) => v !== q[n]); merged[k] = i < 0 || p[i] > q[i] ? l[k] : c[k]; } else merged[k] = a ? l[k] : b ? c[k] : '';
            } else if (k === 'cube_tycoon_worlds') { // all worlds of both stay: of each world the bigger factory and the newest name. A deleted world stays deleted
                const open = (s) => { try { const o = JSON.parse(s || 'null'); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (_) { return null; } }, a = open(l[k]), b = open(c[k]);
                if (a && b) {
                    const part = (o, q) => (o[q] && typeof o[q] === 'object' && !Array.isArray(o[q]) ? o[q] : {}), num = (v) => Number(v) || 0, size = (s) => num(s.s) * 5000 + num(s.n), best = (p, q) => { if (!p || !q) return p || q || null; const [n, o] = num(p.t) >= num(q.t) ? [p, q] : [q, p]; return size(n) >= size(o) || num(n.z) > num(o.t) ? n : o; };
                    const x = { ...part(b, 'x'), ...part(a, 'x') }, w = {}, u = part(a, 'w'), v = part(b, 'w'), g = part(a, 'g'), h = part(b, 'g'), both = (q) => [...new Set([g, h].flatMap((s) => (Array.isArray(s[q]) ? s[q] : [])))], last = (id) => Math.max(num(w[id].m), w[id].s ? num(w[id].s.t) : 0);
                    for (const id of new Set([...Object.keys(u), ...Object.keys(v)])) { const p = u[id], q = v[id]; if (!x[id] && (p || q)) w[id] = p && q ? { ...(num(p.r) >= num(q.r) ? p : q), s: best(p.s, q.s) } : p || q; }
                    merged[k] = JSON.stringify({ v: 1, a: [a.a, b.a].filter((id) => w[id]).sort((p, q) => last(q) - last(p))[0] || '', w, x, g: { k: both('k'), d: both('d'), h: Math.max(num(g.h), num(h.h)) } });
                } else merged[k] = a ? l[k] : b ? c[k] : '';
            } else if (k === 'cube_vault_finder_claimed' || k === 'cube_vault_cole_claimed' || k === 'cube_cubecraft_op_owned' || k === 'cube_cubecraft_realistic_owned' || k === 'cube_cubecraft_starter_owned') {
                merged[k] = (l[k] === '1' || c[k] === '1') ? '1' : null;
            } else if (k === 'cube_vault_daily_date') {
                const ld = l[k] || '';
                const cd = c[k] || '';
                merged[k] = (ld || cd) ? (ld >= cd ? ld : cd) : null;
            } else if (k === 'cube_obby_fast_ms') { // a time: the smaller one is the better one, 0 = none yet
                const a = parseInt(l[k] || '0', 10) || 0, b = parseInt(c[k] || '0', 10) || 0; merged[k] = String(a > 0 && b > 0 ? Math.min(a, b) : Math.max(a, b));
            } else if (k.endsWith('_best') || k === 'cube_pvz_level') {
                const ln = parseInt(l[k] || '0', 10) || 0;
                const cn = parseInt(c[k] || '0', 10) || 0;
                merged[k] = String(Math.max(ln, cn));
            }
        }
        return normalizeProfileData(merged);
    }

    function pickPreferredAccount(localAcc, cloudAcc) {
        if (!localAcc) return { winner: 'cloud', account: cloudAcc };
        if (!cloudAcc) return { winner: 'local', account: localAcc };

        const localHasProgress = hasNonDefaultProgress(localAcc.data);
        const cloudHasProgress = hasNonDefaultProgress(cloudAcc.data);

        // If brand-new local offline account has progress and cloud is completely default
        if (localHasProgress && !cloudHasProgress && !localAcc.cloudSynced) {
            return { winner: 'local', account: mergeCredentials(localAcc, cloudAcc) };
        }
        if (cloudHasProgress && !localHasProgress && !localAcc.localDirty) {
            return { winner: 'cloud', account: mergeCredentials(cloudAcc, localAcc) };
        }

        const localDirty = !!localAcc.localDirty;
        const localRev = Math.max(0, Math.floor(Number(localAcc.syncRev) || 0));
        const cloudRev = Math.max(0, Math.floor(Number(cloudAcc.syncRev) || 0));
        const syncedCloudRev = Math.max(0, Math.floor(Number(localAcc.syncedCloudRev) || 0));
        const localCoins = getCoinsFromData(localAcc.data);
        const cloudCoins = getCoinsFromData(cloudAcc.data);
        const sameData = snapshotsEqual(localAcc.data, cloudAcc.data);

        // CASE 1: This device has NO unsynced local edits -> Cloud ALWAYS wins!
        // Completely immune to device clock skew!
        if (!localDirty) {
            if (cloudRev > localRev || !sameData) {
                return { winner: 'cloud', account: mergeCredentials(cloudAcc, localAcc) };
            }
            return { winner: 'cloud', account: mergeCredentials(cloudAcc, localAcc) };
        }

        // CASE 2: This device HAS unsynced local edits (localDirty === true)
        const cloudAdvanced = (cloudRev > syncedCloudRev) ||
            (isAmount(localAcc.syncedBaseCoins) && cloudCoins !== localAcc.syncedBaseCoins) ||
            (cloudRev === 0 && !isAmount(localAcc.syncedBaseCoins) && !sameData);

        if (!cloudAdvanced) {
            // Only this device changed since last sync -> local wins cleanly!
            const nextRev = Math.max(localRev, cloudRev + 1);
            return {
                winner: 'local',
                account: Object.assign({}, mergeCredentials(localAcc, cloudAcc), {
                    syncRev: nextRev,
                    cloudSynced: true
                })
            };
        }

        // CASE 3: Concurrent edits on BOTH devices -> Delta-safe merge so neither device loses money!
        const baseCoins = isAmount(localAcc.syncedBaseCoins) ? localAcc.syncedBaseCoins : undefined;
        const baseXP = Number.isFinite(localAcc.syncedBaseXP) ? localAcc.syncedBaseXP : undefined;
        const mergedData = mergeProfileDataWithBase(localAcc.data, cloudAcc.data, baseCoins, baseXP);
        const nextRev = Math.max(localRev, cloudRev) + 1;
        const baseAcc = mergeCredentials(cloudAcc, localAcc);
        return {
            winner: 'merged',
            account: Object.assign({}, baseAcc, {
                id: localAcc.id || cloudAcc.id,
                avatar: localAcc.avatar || cloudAcc.avatar,
                avatarPhoto: sanitizeAvatarPhoto(localAcc.avatarPhoto) || sanitizeAvatarPhoto(cloudAcc.avatarPhoto),
                lastPlayedAt: Math.max(Number(localAcc.lastPlayedAt) || 0, Number(cloudAcc.lastPlayedAt) || 0, Date.now()),
                syncRev: nextRev,
                coinsRev: Math.max(Number(localAcc.coinsRev) || 0, Number(cloudAcc.coinsRev) || 0) + 1,
                syncedCloudRev: cloudRev,
                syncedBaseCoins: cloudCoins,
                syncedBaseXP: getXpFromData(cloudAcc.data),
                localDirty: true,
                cloudSynced: true,
                data: mergedData
            })
        };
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
                const acc = map[activeKey];
                const prevData = acc.data || {};
                const changed = !snapshotsEqual(prevData, snap);
                const pushExtra = opts.excludeSelfSession ? { excludeSelfSession: true } : null;
                if (changed || opts.forceTouch) {
                    const prevCoins = getCoinsFromData(prevData);
                    const nextCoins = getCoinsFromData(snap);
                    // Preserve pre-mutation baseline so concurrent cross-device merges compute exact delta!
                    if (!acc.localDirty) {
                        acc.syncedBaseCoins = prevCoins;
                        acc.syncedBaseXP = getXpFromData(prevData);
                        acc.syncedCloudRev = Math.max(0, Math.floor(Number(acc.syncedCloudRev !== undefined ? acc.syncedCloudRev : acc.syncRev) || 0));
                    }
                    acc.data = snap;
                    acc.lastPlayedAt = Date.now();
                    acc.syncRev = Math.max(0, Math.floor(Number(acc.syncRev) || 0)) + 1;
                    if (nextCoins !== prevCoins) {
                        acc.coinsRev = Math.max(0, Math.floor(Number(acc.coinsRev) || 0)) + 1;
                    }
                    acc.localDirty = true;
                    writeAccountsMap(map);
                    queueDeferredProgressBackup(acc);
                    if (!opts.skipPush) {
                        if (opts.keepalive) {
                            flushPendingPush(activeKey, true, pushExtra);
                        } else if (opts.immediate) {
                            flushPendingPush(activeKey, false, pushExtra);
                        } else {
                            scheduleCloudPush(activeKey);
                        }
                    }
                } else if (opts.keepalive && (pendingPushTimers[activeKey] || acc.localDirty || !acc.cloudSynced)) {
                    flushPendingPush(activeKey, true, pushExtra);
                } else if (opts.immediate && (acc.localDirty || !acc.cloudSynced)) {
                    flushPendingPush(activeKey, false, pushExtra);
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
        if (outgoingKey) {
            saveActiveProgress({ immediate: true, excludeSelfSession: true });
            leaveAccountSession(outgoingKey);
        } else {
            saveActiveProgress({ immediate: true });
        }

        const chosenAvatar = AVATARS.includes(avatar) ? avatar : AVATARS[0];
        const chosenPhoto = sanitizeAvatarPhoto(opts.avatarPhoto);
        const chosenFacePhoto = sanitizeAvatarPhoto(opts.facePhoto);
        const chosenFaceSig = sanitizeFaceSignature(opts.faceSignature);
        const faceRequired = !!(chosenFacePhoto || chosenFaceSig) && opts.faceScanRequired !== false;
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
            facePhoto: chosenFacePhoto,
            faceSignature: chosenFaceSig,
            faceScanRequired: faceRequired,
            faceUpdatedAt: (chosenFacePhoto || chosenFaceSig) ? now : 0,
            passwordSalt: salt,
            passwordHash: pwHash,
            passwordHint: pwHint,
            hasPassword: true,
            passwordUpdatedAt: now,
            createdAt: now,
            lastPlayedAt: now,
            syncRev: 1,
            coinsRev: 1,
            syncedCloudRev: 0,
            syncedBaseCoins: getCoinsFromData(initialData),
            syncedBaseXP: getXpFromData(initialData),
            localDirty: true,
            data: initialData,
            cloudSynced: false
        };

        const updatedMap = readAccountsMap();
        updatedMap[key] = account;
        writeAccountsMap(updatedMap);

        safeSet(ACTIVE_ACCOUNT_KEY, key);
        applySnapshotToStorage(initialData);
        touchLocalPresence(key);
        postPresenceMessage('hello', key);
        setSessionConflictState('', '', 0);
        startPresenceHeartbeat();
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

        // Both factors are always required for Face Scan accounts: a correct
        // password AND a verified face scan. There is no passwordless path.
        {
            if (accountHasPassword(target)) {
                if (!String(rawPassword || '')) {
                    return {
                        ok: false,
                        needsPassword: true,
                        accountName: target.name,
                        passwordHint: target.passwordHint || '',
                        error: 'Enter the password for "' + target.name + '" to sign in! Password + face scan are both required.'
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

            if (accountHasFaceScan(target) && !opts.faceVerified) {
                return {
                    ok: false,
                    needsFaceScan: true,
                    accountName: target.name,
                    avatar: target.avatar || AVATARS[0],
                    avatarPhoto: sanitizeAvatarPhoto(target.avatarPhoto),
                    facePhoto: sanitizeAvatarPhoto(target.facePhoto),
                    faceSignature: sanitizeFaceSignature(target.faceSignature),
                    error: '🔒 Password accepted! 🤳 Now scan your face to finish signing in to "' + target.name + '" — both are required!'
                };
            }
        }

        if (currentKey && currentKey !== key) {
            saveActiveProgress({ immediate: true, excludeSelfSession: true });
            leaveAccountSession(currentKey);
        } else {
            saveActiveProgress({ immediate: true });
        }

        const freshMap = readAccountsMap();
        freshMap[key] = target;
        writeAccountsMap(freshMap);

        safeSet(ACTIVE_ACCOUNT_KEY, key);
        applySnapshotToStorage(target.data);
        touchLocalPresence(key);
        postPresenceMessage('hello', key);
        recomputeConflictFromKnownSources(key, target.name);
        startPresenceHeartbeat();
        notifyChange(target, 'signin');

        return {
            ok: true,
            account: target,
            sessionConflict: sessionConflictState.active,
            otherSessionCount: sessionConflictState.otherCount,
            sessionConflictMessage: sessionConflictState.message
        };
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
        if (currentKey && currentKey !== key) {
            saveActiveProgress({ immediate: true });
        } else if (currentKey === key) {
            // Snapshot any unsaved local changes without overwriting cloud before we fetch & reconcile!
            saveActiveProgress({ skipPush: true });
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
            needsCloudUpload = (picked.winner === 'local' || picked.winner === 'merged') && (
                !snapshotsEqual(chosen.data, cloudAcc.data) ||
                sanitizeAvatarPhoto(chosen.avatarPhoto) !== sanitizeAvatarPhoto(cloudAcc.avatarPhoto) ||
                chosen.avatar !== cloudAcc.avatar ||
                accountHasPassword(chosen) !== accountHasPassword(cloudAcc) ||
                sanitizeAvatarPhoto(chosen.facePhoto) !== sanitizeAvatarPhoto(cloudAcc.facePhoto) ||
                accountHasFaceScan(chosen) !== accountHasFaceScan(cloudAcc)
            );
        } else if (cloudAcc) {
            chosen = cloudAcc;
            source = 'cloud';
        } else {
            chosen = localAcc;
            source = cloudRes.ok ? 'local-uploaded' : 'local';
            needsCloudUpload = !!cloudRes.ok;
        }

        // Verify password AND face scan against authoritative merged account
        // (cloud credentials always win if present). Both are required for
        // Face Scan accounts; there is no passwordless sign-in path.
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
                        error: 'Enter the password for "' + chosen.name + '" to sign in! Password + face scan are both required.'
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

            if (accountHasFaceScan(chosen) && !opts.faceVerified) {
                return {
                    ok: false,
                    needsFaceScan: true,
                    accountName: chosen.name,
                    avatar: chosen.avatar || AVATARS[0],
                    avatarPhoto: sanitizeAvatarPhoto(chosen.avatarPhoto),
                    facePhoto: sanitizeAvatarPhoto(chosen.facePhoto),
                    faceSignature: sanitizeFaceSignature(chosen.faceSignature),
                    error: '🔒 Password accepted! 🤳 Now scan your face to finish signing in to "' + chosen.name + '" — both are required!'
                };
            }
        }

        if (!currentKey) {
            saveActiveProgress();
        } else if (currentKey !== key) {
            saveActiveProgress({ immediate: true, excludeSelfSession: true });
            leaveAccountSession(currentKey);
        }

        const normalizedChosenData = normalizeProfileData(chosen.data);
        const adoptedFromCloud = !needsCloudUpload && !!cloudAcc;
        const freshMap = readAccountsMap();
        freshMap[key] = Object.assign({}, chosen, {
            id: key,
            avatarPhoto: sanitizeAvatarPhoto(chosen.avatarPhoto),
            hasPassword: accountHasPassword(chosen),
            data: normalizedChosenData,
            syncRev: Math.max(0, Math.floor(Number(chosen.syncRev) || 0)),
            coinsRev: Math.max(0, Math.floor(Number(chosen.coinsRev) || 0)),
            syncedCloudRev: cloudAcc ? Math.max(0, Math.floor(Number(cloudAcc.syncRev) || 0)) : Math.max(0, Math.floor(Number(chosen.syncedCloudRev) || 0)),
            syncedBaseCoins: adoptedFromCloud ? getCoinsFromData(normalizedChosenData) : (cloudAcc ? getCoinsFromData(cloudAcc.data) : getCoinsFromData(normalizedChosenData)),
            syncedBaseXP: adoptedFromCloud ? getXpFromData(normalizedChosenData) : (cloudAcc ? getXpFromData(cloudAcc.data) : getXpFromData(normalizedChosenData)),
            localDirty: !!needsCloudUpload,
            cloudSynced: chosen.cloudSynced || !!cloudAcc
        });
        writeAccountsMap(freshMap);
        if (cloudRes.ok) {
            hasSyncedCloudSinceBoot[key] = true;
        }

        safeSet(ACTIVE_ACCOUNT_KEY, key);
        applySnapshotToStorage(freshMap[key].data);

        const nowMs = Date.now();
        const cloudSessions = cloudAcc ? parseActiveSessions(cloudAcc.activeSessions || [], nowMs) : [];
        touchLocalPresence(key);
        postPresenceMessage('hello', key);

        if (needsCloudUpload) {
            const up = await pushCloudAccount(freshMap[key]);
            if (up.ok) freshMap[key].cloudSynced = true;
        } else if (cloudRes.ok && cloudAcc) {
            const mergedSessions = mergeActiveSessions(cloudSessions, [], SESSION_ID, 'heartbeat', nowMs);
            await patchCloudSessions(key, mergedSessions);
        }

        const conflict = recomputeConflictFromKnownSources(key, freshMap[key].name, cloudSessions);
        startPresenceHeartbeat();
        notifyChange(freshMap[key], alreadyActive ? 'cloud-sync' : 'signin');

        return {
            ok: true,
            account: freshMap[key],
            source: source,
            alreadyActive: alreadyActive,
            passwordJustSet: passwordJustSet,
            offline: !cloudRes.ok,
            sessionConflict: conflict.active,
            otherSessionCount: conflict.otherCount,
            sessionConflictMessage: conflict.message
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

    async function changePasswordByNameAsync(rawName, currentPassword, newPassword, newHint) {
        const cleanName = normalizeDisplayName(rawName);
        if (!cleanName) {
            return { ok: false, error: 'Type your account name first!' };
        }
        const key = cleanName.toLowerCase();
        if (key === 'guest') {
            return { ok: false, error: 'Guest does not have a password. Sign in or pick an account!' };
        }
        if (getActiveAccountKey() === key) {
            return updateActivePasswordAsync(currentPassword, newPassword, newHint);
        }
        const localMap = readAccountsMap();
        const localAcc = localMap[key] || null;
        const cloudRes = await fetchCloudAccount(key);
        const cloudAcc = (cloudRes.ok && cloudRes.found) ? cloudRes.account : null;
        if (!localAcc && !cloudAcc) {
            return { ok: false, error: 'No account named "' + cleanName + '" was found.' };
        }
        const authoritative = (localAcc && cloudAcc)
            ? mergeCredentials(pickPreferredAccount(localAcc, cloudAcc).account, cloudAcc)
            : (cloudAcc || localAcc);

        if (accountHasPassword(authoritative)) {
            if (!String(currentPassword || '')) {
                return { ok: false, error: 'Enter your current password for "' + authoritative.name + '" first.' };
            }
            if (!verifyAccountPassword(authoritative, currentPassword)) {
                return { ok: false, error: 'Current password is wrong for "' + authoritative.name + '"! Try again.' };
            }
        }
        const pwCheck = validateNewPassword(newPassword);
        if (!pwCheck.ok) return pwCheck;

        const now = Date.now();
        const salt = generatePasswordSalt();
        const updated = Object.assign({}, authoritative, {
            id: key,
            passwordSalt: salt,
            passwordHash: hashPassword(pwCheck.password, salt),
            passwordHint: sanitizePasswordHint(newHint !== undefined ? newHint : authoritative.passwordHint),
            hasPassword: true,
            passwordUpdatedAt: now,
            lastPlayedAt: now
        });

        const freshMap = readAccountsMap();
        freshMap[key] = updated;
        writeAccountsMap(freshMap);

        const pushRes = await pushCloudAccount(updated);
        return {
            ok: true,
            account: updated,
            cloudSynced: !!pushRes.ok
        };
    }

    async function updateActiveFaceIdAsync(facePhoto, faceSignature, faceScanRequired) {
        const key = getActiveAccountKey();
        if (!key) {
            return { ok: false, error: 'Sign in to an account first to set up your Face Picture!' };
        }
        saveActiveProgress();
        const map = readAccountsMap();
        const acc = map[key];
        if (!acc) return { ok: false, error: 'Active account not found.' };

        const cleanPhoto = facePhoto === null ? '' : (facePhoto !== undefined ? sanitizeAvatarPhoto(facePhoto) : sanitizeAvatarPhoto(acc.facePhoto));
        let cleanSig = faceSignature === null ? '' : (faceSignature !== undefined ? sanitizeFaceSignature(faceSignature) : sanitizeFaceSignature(acc.faceSignature));
        if (cleanPhoto && !cleanSig) {
            const derived = await extractFaceSignatureFromDataUrl(cleanPhoto);
            if (derived.ok) cleanSig = derived.signature;
        }
        const hasFace = !!(cleanPhoto || cleanSig);
        const reqScan = hasFace ? (faceScanRequired !== undefined ? !!faceScanRequired : true) : false;

        const now = Date.now();
        const updated = Object.assign({}, acc, {
            facePhoto: cleanPhoto,
            faceSignature: cleanSig,
            faceScanRequired: reqScan,
            faceUpdatedAt: now,
            lastPlayedAt: now
        });
        const freshMap = readAccountsMap();
        freshMap[key] = updated;
        writeAccountsMap(freshMap);
        notifyChange(updated, 'face-id');
        const pushRes = await pushCloudAccount(updated);
        if (pushRes.ok) updated.cloudSynced = true;
        return {
            ok: true,
            account: updated,
            cloudSynced: !!pushRes.ok
        };
    }

    function signOutToGuest() {
        const currentKey = getActiveAccountKey();
        if (!currentKey) {
            stopPresenceHeartbeat();
            setSessionConflictState('', '', 0);
            return { ok: true, account: null, alreadyActive: true };
        }

        const changed = saveActiveProgress({ immediate: true, excludeSelfSession: true });
        leaveAccountSession(currentKey, { skipCloudPatch: changed });
        stopPresenceHeartbeat();
        safeRemove(ACTIVE_ACCOUNT_KEY);

        let guestData = null;
        try {
            const raw = safeGet(GUEST_BACKUP_KEY);
            if (raw) guestData = JSON.parse(raw);
        } catch (e) {}

        applySnapshotToStorage(guestData || createFreshProfileData());
        setSessionConflictState('', '', 0);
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
            const changed = saveActiveProgress({ immediate: true, excludeSelfSession: true });
            leaveAccountSession(key, { skipCloudPatch: changed });
            stopPresenceHeartbeat();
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
            setSessionConflictState('', '', 0);
            notifyChange(null, 'delete');
        }
        return { ok: true, removedName: removedName, wasActive: wasActive };
    }

    async function deleteAccountCloud(rawName) {
        const key = toAccountKey(rawName);
        if (!key || key === 'guest') return { ok: false, error: 'Invalid account.' };
        const mapBefore = readAccountsMap();
        const localAcc = mapBefore[key];
        const cachedAcc = cloudDirectoryCache.find(function (a) {
            return a && toAccountKey(a.id || a.name) === key;
        });
        if (!localAcc && !cachedAcc) {
            return { ok: false, notFound: true, error: 'Account not found.' };
        }
        const removedName = (localAcc && localAcc.name) || (cachedAcc && cachedAcc.name) || normalizeDisplayName(rawName);
        const wasActive = getActiveAccountKey() === key;

        // Cancel every queued local sync first so a PATCH cannot recreate the doc after DELETE.
        cancelDeferredProgressBackup(key);
        if (pendingPushTimers[key]) {
            clearTimeout(pendingPushTimers[key]);
            delete pendingPushTimers[key];
        }
        delete hasSyncedCloudSinceBoot[key];

        let cloudDeleted = false, cloudStatus = 0, cloudError = '';
        if (isCloudSupported()) {
            try {
                const makeInit = function () {
                    const reqInit = { method: 'DELETE', cache: 'no-store' };
                    const sig = buildTimeoutSignal(CLOUD_TIMEOUT_MS);
                    if (sig) reqInit.signal = sig;
                    return reqInit;
                };
                const res = await fetchWithRetry(getCloudDocUrl(key), makeInit, 1);
                cloudStatus = res.status;
                if (res.ok || res.status === 404) {
                    cloudDeleted = true;
                } else {
                    cloudError = 'Cloud delete failed (HTTP ' + res.status + ')';
                }
            } catch (err) {
                cloudError = 'Cloud delete failed (network error)';
            }
        }

        // Remove the local record (works even for cloud-only accounts listed in the directory).
        const freshMap = readAccountsMap();
        delete freshMap[key];
        writeAccountsMap(freshMap);
        cloudDirectoryCache = cloudDirectoryCache.filter(function (a) {
            return !(a && toAccountKey(a.id || a.name) === key);
        });
        cloudDirectoryFetchedAt = 0;

        if (wasActive) {
            leaveAccountSession(key, { skipCloudPatch: true });
            stopPresenceHeartbeat();
            safeRemove(ACTIVE_ACCOUNT_KEY);
            let guestData = null;
            try {
                const raw = safeGet(GUEST_BACKUP_KEY);
                if (raw) guestData = JSON.parse(raw);
            } catch (e) {}
            applySnapshotToStorage(guestData || createFreshProfileData());
            setSessionConflictState('', '', 0);
            notifyChange(null, 'delete');
        }

        if (!localAcc && !cloudDeleted) {
            return { ok: false, removedName: removedName, wasActive: wasActive, cloudDeleted: false, cloudError: cloudError };
        }
        return {
            ok: true,
            removedName: removedName,
            wasActive: wasActive,
            localDeleted: !!localAcc,
            cloudDeleted: cloudDeleted,
            cloudStatus: cloudStatus,
            cloudError: cloudError
        };
    }

    // 🏆 TOP 3 RICHEST PLAYERS — rank every local + cloud account by coins.
    function getCoinLeaderboard(limit) {
        const n = Math.max(1, Math.min(50, Math.floor(Number(limit) || 3)));
        const all = mergeAndFilterAccounts('', cloudDirectoryCache.slice());
        const sorted = all.slice().sort(function (a, b) {
            const coinDiff = (Number(b.coins) || 0) - (Number(a.coins) || 0);
            if (coinDiff !== 0) return coinDiff;
            const xpDiff = (Number(b.xp) || 0) - (Number(a.xp) || 0);
            if (xpDiff !== 0) return xpDiff;
            return String(a.name || '').localeCompare(String(b.name || ''));
        });
        return sorted.slice(0, n).map(function (a, i) {
            return {
                place: i + 1,
                id: a.id,
                name: a.name,
                avatar: a.avatar || '😎',
                avatarPhoto: a.avatarPhoto || '',
                coins: Number(a.coins) || 0,
                xp: Number(a.xp) || 0,
                isActive: !!a.isActive,
                isCloud: !!a.isCloud
            };
        });
    }


    async function applyFetchedCloudAccount(key, cloudAcc, options) {
        const opts = options || {};
        const normKey = String(key || '').toLowerCase();
        if (!normKey || !cloudAcc) return { ok: false, updatedActive: false, pushed: false };

        if (normKey === getActiveAccountKey()) {
            // Capture any unsaved localStorage changes without pushing before reconcile
            saveActiveProgress({ skipPush: true });
        }
        const currentMap = readAccountsMap();
        const refreshedLocal = currentMap[normKey];
        if (!refreshedLocal) {
            hasSyncedCloudSinceBoot[normKey] = true;
            return { ok: true, updatedActive: false, pushed: false };
        }

        const picked = pickPreferredAccount(refreshedLocal, cloudAcc);
        const localPhoto = sanitizeAvatarPhoto(refreshedLocal.avatarPhoto);
        const cloudPhoto = sanitizeAvatarPhoto(cloudAcc.avatarPhoto);
        let updatedActive = false;
        let pushed = false;

        if (picked.winner === 'cloud') {
            const mergedAcc = picked.account;
            const cleanData = normalizeProfileData(mergedAcc.data);
            const changed = !snapshotsEqual(refreshedLocal.data, cleanData) ||
                refreshedLocal.avatar !== mergedAcc.avatar ||
                localPhoto !== cloudPhoto ||
                refreshedLocal.name !== mergedAcc.name ||
                accountHasPassword(refreshedLocal) !== accountHasPassword(mergedAcc) ||
                sanitizeAvatarPhoto(refreshedLocal.facePhoto) !== sanitizeAvatarPhoto(mergedAcc.facePhoto) ||
                accountHasFaceScan(refreshedLocal) !== accountHasFaceScan(mergedAcc);
            const nextMap = readAccountsMap();
            nextMap[normKey] = Object.assign({}, mergedAcc, {
                id: normKey,
                avatarPhoto: cloudPhoto,
                data: cleanData,
                syncRev: Math.max(0, Math.floor(Number(cloudAcc.syncRev) || 0)),
                coinsRev: Math.max(0, Math.floor(Number(cloudAcc.coinsRev) || 0)),
                syncedCloudRev: Math.max(0, Math.floor(Number(cloudAcc.syncRev) || 0)),
                syncedBaseCoins: getCoinsFromData(cleanData),
                syncedBaseXP: getXpFromData(cleanData),
                localDirty: false,
                cloudSynced: true
            });
            writeAccountsMap(nextMap);
            hasSyncedCloudSinceBoot[normKey] = true;
            cancelDeferredProgressBackup(normKey);
            if (normKey === getActiveAccountKey() && changed) {
                applySnapshotToStorage(cleanData);
                updatedActive = true;
                if (opts.notifyIfActive) {
                    notifyChange(nextMap[normKey], 'cloud-sync');
                }
            }
            return { ok: true, updatedActive: updatedActive, pushed: false };
        }

        const mergedAcc = picked.account;
        const cleanMergedData = normalizeProfileData(mergedAcc.data);
        const localChangedByMerge = !snapshotsEqual(refreshedLocal.data, cleanMergedData);
        const differsFromCloud = !snapshotsEqual(cleanMergedData, cloudAcc.data) ||
            mergedAcc.avatar !== cloudAcc.avatar ||
            sanitizeAvatarPhoto(mergedAcc.avatarPhoto) !== cloudPhoto ||
            mergedAcc.name !== cloudAcc.name ||
            mergedAcc.passwordHash !== cloudAcc.passwordHash ||
            sanitizeAvatarPhoto(mergedAcc.facePhoto) !== sanitizeAvatarPhoto(cloudAcc.facePhoto) ||
            accountHasFaceScan(mergedAcc) !== accountHasFaceScan(cloudAcc);
        const metadataChanged = mergedAcc.avatar !== cloudAcc.avatar ||
            sanitizeAvatarPhoto(mergedAcc.avatarPhoto) !== cloudPhoto ||
            mergedAcc.name !== cloudAcc.name ||
            mergedAcc.passwordHash !== cloudAcc.passwordHash ||
            sanitizeAvatarPhoto(mergedAcc.facePhoto) !== sanitizeAvatarPhoto(cloudAcc.facePhoto) ||
            accountHasFaceScan(mergedAcc) !== accountHasFaceScan(cloudAcc) ||
            !refreshedLocal.cloudSynced;

        const nextMap = readAccountsMap();
        nextMap[normKey] = Object.assign({}, mergedAcc, {
            id: normKey,
            data: cleanMergedData,
            cloudSynced: true
        });
        writeAccountsMap(nextMap);
        hasSyncedCloudSinceBoot[normKey] = true;

        if (normKey === getActiveAccountKey() && localChangedByMerge) {
            applySnapshotToStorage(cleanMergedData);
            updatedActive = true;
            if (opts.notifyIfActive) {
                notifyChange(nextMap[normKey], 'cloud-sync');
            }
        }

        if (differsFromCloud || !refreshedLocal.cloudSynced) {
            const up = await pushCloudAccount(nextMap[normKey], { progressOnly: !metadataChanged });
            pushed = !!up.ok;
            return { ok: !!up.ok, updatedActive: updatedActive, pushed: pushed };
        }
        nextMap[normKey].localDirty = false;
        nextMap[normKey].syncedCloudRev = Math.max(0, Math.floor(Number(cloudAcc.syncRev) || 0));
        nextMap[normKey].syncedBaseCoins = getCoinsFromData(cleanMergedData);
        nextMap[normKey].syncedBaseXP = getXpFromData(cleanMergedData);
        writeAccountsMap(nextMap);
        cancelDeferredProgressBackup(normKey);
        return { ok: true, updatedActive: updatedActive, pushed: false };
    }

    async function syncSingleAccountWithCloud(key, options) {
        const opts = options || {};
        const normKey = String(key || '').toLowerCase();
        if (!normKey || !isCloudSupported()) return { ok: false, offline: true };
        if (inFlightSyncByKey[normKey]) return inFlightSyncByKey[normKey];

        const task = (async function () {
            if (normKey === getActiveAccountKey()) {
                saveActiveProgress({ skipPush: true });
            }
            const refreshedLocal = readAccountsMap()[normKey];
            if (!refreshedLocal) return { ok: true, updatedActive: false, pushed: false };

            const cloudRes = await fetchCloudAccount(normKey);
            if (!cloudRes.ok) {
                return { ok: false, offline: true, updatedActive: false, pushed: false };
            }
            if (!cloudRes.found || !cloudRes.account) {
                const up = await pushCloudAccount(refreshedLocal, { progressOnly: false });
                if (up.ok) hasSyncedCloudSinceBoot[normKey] = true;
                return { ok: !!up.ok, updatedActive: false, pushed: !!up.ok };
            }
            return applyFetchedCloudAccount(normKey, cloudRes.account, opts);
        })();

        inFlightSyncByKey[normKey] = task;
        try {
            return await task;
        } finally {
            if (inFlightSyncByKey[normKey] === task) {
                delete inFlightSyncByKey[normKey];
            }
        }
    }

    async function syncAllWithCloud() {
        if (!isCloudSupported()) return { ok: false, offline: true };
        const map = readAccountsMap();
        const activeKey = getActiveAccountKey();
        // Always prioritize syncing the active account FIRST so coins update immediately!
        const keys = Object.keys(map).sort(function (a, b) {
            if (a === activeKey) return -1;
            if (b === activeKey) return 1;
            return 0;
        });
        if (keys.length === 0) {
            cloudState = 'synced';
            return { ok: true, syncedCount: 0 };
        }

        cloudState = 'syncing';
        let activeUpdatedFromCloud = false;
        let syncedCount = 0;

        for (let i = 0; i < keys.length; i++) {
            const key = keys[i];
            const res = await syncSingleAccountWithCloud(key, { notifyIfActive: false });
            if (res && res.ok) {
                syncedCount++;
                if (res.updatedActive) activeUpdatedFromCloud = true;
            }
        }

        if (activeUpdatedFromCloud) {
            notifyChange(getActiveAccount(), 'cloud-sync');
        }
        const postActiveKey = getActiveAccountKey();
        if (postActiveKey) {
            startPresenceHeartbeat();
            await checkSessionPresenceNow();
        } else {
            stopPresenceHeartbeat();
            setSessionConflictState('', '', 0);
        }
        return { ok: cloudState === 'synced', syncedCount: syncedCount, activeUpdated: activeUpdatedFromCloud };
    }

    async function syncActiveNow() {
        const activeKey = getActiveAccountKey();
        if (!activeKey) return syncAllWithCloud();
        const res = await syncSingleAccountWithCloud(activeKey, { notifyIfActive: true });
        return {
            ok: !!(res && res.ok),
            syncedCount: (res && res.ok) ? 1 : 0,
            activeUpdated: !!(res && res.updatedActive)
        };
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
            facePhoto: sanitizeAvatarPhoto(acc.facePhoto),
            hasFaceScan: accountHasFaceScan(acc),
            hasPassword: accountHasPassword(acc),
            passwordHint: sanitizePasswordHint(acc.passwordHint),
            isActive: !!isActive,
            isLocal: !!isLocal,
            isCloud: !!acc.cloudSynced,
            cloudSynced: !!acc.cloudSynced,
            lastPlayedAt: Number(acc.lastPlayedAt || acc.createdAt || 0) || 0,
            coins: CubeCoins.num(getCoinsFromData(d)),
            digits: CubeCoins.digits(getCoinsFromData(d)) || '0', // the same, exact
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

    // All coins of all players of the world: every account once (this device knows its own players best), and you, when you play without an account
    async function totalCoins(options) {
        const res = await listCloudAccounts(options || {}), list = mergeAndFilterAccounts('', res.accounts), guest = !getActiveAccountKey();
        let total = '0';
        for (let i = 0; i < list.length; i++) total = CubeCoins.sum(total, list[i].digits, 0);
        if (guest) total = CubeCoins.sum(total, CubeCoins.digits(safeGet('cube_arcade_coins')) || '0', 0);
        return { total: total, players: list.length + (guest ? 1 : 0), offline: !res.ok };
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
                existing.hasFaceScan = existing.hasFaceScan || cSum.hasFaceScan;
                if (!existing.facePhoto && cSum.facePhoto) existing.facePhoto = cSum.facePhoto;
                if (!existing.passwordHint && cSum.passwordHint) existing.passwordHint = cSum.passwordHint;
                if (!existing.avatarPhoto && cSum.avatarPhoto) existing.avatarPhoto = cSum.avatarPhoto;
            } else if (cSum.lastPlayedAt >= existing.lastPlayedAt) {
                cSum.isLocal = true;
                cSum.hasPassword = cSum.hasPassword || existing.hasPassword;
                cSum.hasFaceScan = cSum.hasFaceScan || existing.hasFaceScan;
                if (!cSum.facePhoto && existing.facePhoto) cSum.facePhoto = existing.facePhoto;
                if (!cSum.passwordHint && existing.passwordHint) cSum.passwordHint = existing.passwordHint;
                if (!cSum.avatarPhoto && existing.avatarPhoto) cSum.avatarPhoto = existing.avatarPhoto;
                byId[k] = cSum;
            } else {
                existing.isCloud = true;
                existing.cloudSynced = true;
                existing.hasPassword = existing.hasPassword || cSum.hasPassword;
                existing.hasFaceScan = existing.hasFaceScan || cSum.hasFaceScan;
                if (!existing.facePhoto && cSum.facePhoto) existing.facePhoto = cSum.facePhoto;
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

    // Only snapshot Guest storage on boot — NEVER mark a signed-in account dirty before initial cloud pull!
    if (!getActiveAccountKey()) {
        saveActiveProgress();
    }
    initPresenceChannel();

    let lastDepartureAt = 0;
    function handlePageDeparture() {
        const now = Date.now();
        if ((now - lastDepartureAt) < 1200) return;
        lastDepartureAt = now;
        const activeKey = getActiveAccountKey();
        const changed = saveActiveProgress({ keepalive: true, excludeSelfSession: true });
        if (activeKey) {
            leaveAccountSession(activeKey, { keepalive: true, skipCloudPatch: changed });
        }
    }

    if (typeof window !== 'undefined' && window.addEventListener) {
        window.addEventListener('pagehide', handlePageDeparture);
        window.addEventListener('online', function () {
            syncAllWithCloud();
        });
        window.addEventListener('focus', function () {
            const now = Date.now();
            if (getActiveAccountKey() && (now - lastFocusPresenceCheckAt) > 2500) {
                lastFocusPresenceCheckAt = now;
                checkSessionPresenceNow();
            }
        });
        window.addEventListener('storage', function (e) {
            if (!e || !e.key) return;
            if (e.key === LOCAL_PRESENCE_KEY) {
                if (getActiveAccountKey()) {
                    checkSessionPresenceNow({ localOnly: true });
                }
                return;
            }
            if (e.key === ACCOUNTS_STORE_KEY || e.key === ACTIVE_ACCOUNT_KEY || PROFILE_KEYS.includes(e.key)) {
                notifyChange(getActiveAccount(), 'storage-sync');
                if (getActiveAccountKey()) {
                    startPresenceHeartbeat();
                    checkSessionPresenceNow({ localOnly: true });
                } else {
                    stopPresenceHeartbeat();
                    setSessionConflictState('', '', 0);
                }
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
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', function () {
                renderSessionConflictUI();
                if (getActiveAccountKey()) {
                    touchLocalPresence(getActiveAccountKey());
                    postPresenceMessage('hello', getActiveAccountKey());
                    startPresenceHeartbeat();
                }
            });
        } else {
            renderSessionConflictUI();
            if (getActiveAccountKey()) {
                touchLocalPresence(getActiveAccountKey());
                postPresenceMessage('hello', getActiveAccountKey());
                startPresenceHeartbeat();
            }
        }
    }

    if (typeof setTimeout === 'function' && isCloudSupported()) {
        setTimeout(function () {
            syncAllWithCloud();
        }, 0);
    }

    async function setExactCoinsAdmin(amount) {
        const clean = CubeCoins.digits(amount); // no limit: as many digits as you like
        if (clean === null) return 0;
        const activeKey = getActiveAccountKey();
        if (activeKey && !hasSyncedCloudSinceBoot[activeKey] && isCloudSupported()) {
            try { await syncActiveNow(); } catch (_) {}
        }
        safeSet('cube_arcade_coins', clean);
        if (global.CubePlatform && typeof global.CubePlatform.mirrorToNativePrefs === 'function') {
            global.CubePlatform.mirrorToNativePrefs('cube_arcade_coins', clean);
        }
        if (activeKey) {
            saveActiveProgress({ immediate: true });
            notifyChange(getActiveAccount(), 'admin_coins');
        }
        return clean;
    }

    async function setAdminPasswordRecord(recordJson) {
        const clean = String(recordJson || '');
        const activeKey = getActiveAccountKey();
        if (activeKey && !hasSyncedCloudSinceBoot[activeKey] && isCloudSupported()) {
            try { await syncActiveNow(); } catch (_) {}
        }
        safeSet('cube_arcade_admin_pw_hash', clean);
        if (global.CubePlatform && typeof global.CubePlatform.mirrorToNativePrefs === 'function') {
            global.CubePlatform.mirrorToNativePrefs('cube_arcade_admin_pw_hash', clean);
        }
        if (activeKey) {
            saveActiveProgress({ immediate: true });
            notifyChange(getActiveAccount(), 'admin_password');
        }
        return true;
    }

    global.CubeAccounts = {
        AVATARS: AVATARS,
        MIN_PASSWORD_LEN: MIN_PASSWORD_LEN,
        PROFILE_KEYS: PROFILE_KEYS,
        PROFILE_DEFAULTS: PROFILE_DEFAULTS,
        getFirebaseProjectId: getFirebaseProjectId,
        getSessionId: function () { return SESSION_ID; },
        getSessionConflict: getSessionConflict,
        checkSessionPresenceNow: checkSessionPresenceNow,
        refreshSessionConflictUI: renderSessionConflictUI,
        onSessionConflict: onSessionConflict,
        getActiveAccount: getActiveAccount,
        totalCoins: totalCoins,
        getActiveAccountKey: getActiveAccountKey,
        accountHasPassword: accountHasPassword,
        accountHasFaceScan: accountHasFaceScan,
        FACE_MATCH_THRESHOLD: FACE_MATCH_THRESHOLD,
        saveActiveProgress: saveActiveProgress,
        createAccount: createAccount,
        createAccountAsync: createAccountAsync,
        signInByName: signInByName,
        signInByNameAsync: signInByNameAsync,
        updateActivePasswordAsync: updateActivePasswordAsync,
        changePasswordByNameAsync: changePasswordByNameAsync,
        updateActiveFaceIdAsync: updateActiveFaceIdAsync,
        extractFaceSignatureFromRGBA: extractFaceSignatureFromRGBA,
        extractFaceSignatureFromCanvas: extractFaceSignatureFromCanvas,
        extractFaceSignatureFromDataUrl: extractFaceSignatureFromDataUrl,
        captureVideoToFaceEnrollment: captureVideoToFaceEnrollment,
        enrollVideoFaceAsync: enrollVideoFaceAsync,
        processImageFileToFaceEnrollment: processImageFileToFaceEnrollment,
        compareFaceSignatures: compareFaceSignatures,
        describeFaceTraits: describeFaceTraits,
        matchFaceAgainstCandidates: matchFaceAgainstCandidates,
        verifyLiveVideoFace: verifyLiveVideoFace,
        verifyImageFileFace: verifyImageFileFace,
        identifyLiveVideoFace: identifyLiveVideoFace,
        identifyImageFileFace: identifyImageFileFace,
        listFaceEnrolledAccountsAsync: listFaceEnrolledAccountsAsync,
        sanitizeFaceSignature: sanitizeFaceSignature,
        signOutToGuest: signOutToGuest,
        deleteAccount: deleteAccount,
        deleteAccountCloud: deleteAccountCloud,
        getCoinLeaderboard: getCoinLeaderboard,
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
        setExactCoinsAdmin: setExactCoinsAdmin,
        setAdminPasswordRecord: setAdminPasswordRecord,
        hashPassword: hashPassword,
        constantTimeEqual: constantTimeEqual,
        sha256Hex: sha256Hex,
        onChange: onChange
    };
})(typeof window !== 'undefined' ? window : globalThis);
