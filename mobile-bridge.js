/* ============================================================================
   CUBE4FUN MOBILE PLATFORM BRIDGE (iOS App Store & Android Google Play Ready)
   Zero-dependency runtime adapter so the exact same HTML5/Canvas codebase runs
   smoothly on Web, iPhone Home Screen PWA, iOS Capacitor (WKWebView), and
   Android Capacitor / Trusted Web Activity (Google Play).
   ============================================================================ */
(function () {
    'use strict';

    function detectCapacitor() {
        try {
            return typeof window !== 'undefined' && window.Capacitor && typeof window.Capacitor === 'object'
                ? window.Capacitor
                : null;
        } catch (_) {
            return null;
        }
    }

    function isNativePlatform() {
        const cap = detectCapacitor();
        if (cap && typeof cap.isNativePlatform === 'function') {
            try { return Boolean(cap.isNativePlatform()); } catch (_) {}
        }
        if (typeof window !== 'undefined' && window.cordova) return true;
        const proto = (typeof location !== 'undefined' && location.protocol) || '';
        return proto === 'capacitor:' || proto === 'ionic:' || proto === 'app:';
    }

    function getPlatformName() {
        const cap = detectCapacitor();
        if (isNativePlatform()) {
            const p = cap && typeof cap.getPlatform === 'function' ? String(cap.getPlatform()).toLowerCase() : '';
            if (p === 'ios') return 'ios-native';
            if (p === 'android') return 'android-native';
            return /iphone|ipad|ipod/i.test(navigator.userAgent || '') ? 'ios-native' : 'android-native';
        }
        const standalone = (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
            || (typeof navigator !== 'undefined' && navigator.standalone === true);
        return standalone ? 'pwa-standalone' : 'web';
    }

    function shouldRegisterServiceWorker() {
        // Native iOS/Android wrappers serve bundled assets directly; never layer a Service Worker over them.
        if (isNativePlatform()) return false;
        if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return false;
        const proto = location.protocol;
        const host = location.hostname;
        return proto === 'https:' || host === 'localhost' || host === '127.0.0.1';
    }

    function getPlugin(name) {
        const cap = detectCapacitor();
        return (cap && cap.Plugins && cap.Plugins[name]) ? cap.Plugins[name] : null;
    }

    function haptic(style) {
        const mode = style || 'light';
        try {
            const haptics = getPlugin('Haptics');
            if (haptics) {
                if (mode === 'success' || mode === 'warning' || mode === 'error') {
                    if (typeof haptics.notification === 'function') {
                        haptics.notification({ type: mode.toUpperCase() }).catch(() => {});
                        return;
                    }
                }
                if (typeof haptics.impact === 'function') {
                    const map = { light: 'LIGHT', medium: 'MEDIUM', heavy: 'HEAVY' };
                    haptics.impact({ style: map[mode] || 'LIGHT' }).catch(() => {});
                    return;
                }
            }
            if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                const ms = mode === 'heavy' || mode === 'error' ? 28 : (mode === 'medium' || mode === 'success' ? 16 : 8);
                navigator.vibrate(ms);
            }
        } catch (_) {}
    }

    function openExternal(url) {
        const clean = String(url || '').trim();
        if (!clean) return;
        try {
            const browser = getPlugin('Browser');
            if (isNativePlatform() && browser && typeof browser.open === 'function') {
                browser.open({ url: clean }).catch(() => window.open(clean, '_blank', 'noopener,noreferrer'));
                return;
            }
        } catch (_) {}
        window.open(clean, '_blank', 'noopener,noreferrer');
    }

    // Native-safe storage mirror: in Capacitor iOS WKWebView, mirroring critical progress keys
    // into Capacitor Preferences protects data from OS web-cache sweeps.
    const CRITICAL_KEYS = new Set([
        'cube_arcade_coins',
        'cube_arcade_coin_ledger',
        'cube_arcade_upgrades',
        'cube_arcade_admin_pw_hash',
        'cube_arcade_active_account_v1'
    ]);

    function mirrorToNativePrefs(key, value) {
        if (!isNativePlatform() || !CRITICAL_KEYS.has(key)) return;
        try {
            const prefs = getPlugin('Preferences');
            if (!prefs) return;
            if (value === null || value === undefined) {
                if (typeof prefs.remove === 'function') prefs.remove({ key }).catch(() => {});
            } else if (typeof prefs.set === 'function') {
                prefs.set({ key, value: String(value) }).catch(() => {});
            }
        } catch (_) {}
    }

    async function hydrateFromNativePrefs() {
        if (!isNativePlatform()) return;
        try {
            const prefs = getPlugin('Preferences');
            if (!prefs || typeof prefs.get !== 'function') return;
            for (const key of CRITICAL_KEYS) {
                if (localStorage.getItem(key) === null) {
                    const res = await prefs.get({ key });
                    if (res && typeof res.value === 'string') {
                        localStorage.setItem(key, res.value);
                    }
                }
            }
        } catch (_) {}
    }

    const pauseListeners = [];
    const resumeListeners = [];
    const backListeners = [];

    function onAppLifecycle(handlers) {
        if (!handlers || typeof handlers !== 'object') return;
        if (typeof handlers.onPause === 'function') pauseListeners.push(handlers.onPause);
        if (typeof handlers.onResume === 'function') resumeListeners.push(handlers.onResume);
        if (typeof handlers.onBack === 'function') backListeners.push(handlers.onBack);
    }

    document.addEventListener('visibilitychange', () => {
        const list = document.hidden ? pauseListeners : resumeListeners;
        list.forEach((fn) => { try { fn(); } catch (_) {} });
    });

    if (isNativePlatform()) {
        document.documentElement.classList.add('c4f-native-app', 'c4f-' + getPlatformName());
        hydrateFromNativePrefs();
        try {
            const appPlugin = getPlugin('App');
            if (appPlugin && typeof appPlugin.addListener === 'function') {
                appPlugin.addListener('appStateChange', (state) => {
                    const list = state && state.isActive ? resumeListeners : pauseListeners;
                    list.forEach((fn) => { try { fn(); } catch (_) {} });
                });
                appPlugin.addListener('backButton', (ev) => {
                    for (let i = backListeners.length - 1; i >= 0; i--) {
                        try {
                            if (backListeners[i](ev) === true) return;
                        } catch (_) {}
                    }
                    if (window.history.length > 1) window.history.back();
                });
            }
        } catch (_) {}
    }

    window.CubePlatform = {
        platform: getPlatformName(),
        isNative: isNativePlatform,
        shouldRegisterServiceWorker,
        haptic,
        openExternal,
        mirrorToNativePrefs,
        hydrateFromNativePrefs,
        onAppLifecycle
    };
})();
