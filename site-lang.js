// =========================================================================
// 🌐 LEARN CUBE 4 FUN — SITE-WIDE PERSISTENT LANGUAGE ENGINE
// Persists the language selected on the main page (index.html / news.html)
// across EVERY page on the site — including all secret pages (secret.html,
// rocket-vault.html, games.html, game-mode2.html, game-mode3.html) and all
// tutorials/tools — using localStorage + googtrans cookies + on-demand
// Google Translate with reliable combo sync and hidden Google banner UI.
// =========================================================================
(function (global) {
    'use strict';

    if (global.CubeSiteLang && global.CubeSiteLang.__initialized) return;

    const LANG_STORAGE_KEY = 'cube4fun_lang';
    const SUPPORTED_LANGS = ['en', 'zh-CN', 'fr', 'es', 'ja', 'ko', 'de'];
    const INCLUDED_LANGS_STR = SUPPORTED_LANGS.join(',');

    let googleTranslateScriptRequested = false;
    let translateElementCreated = false;
    let comboPollTimer = null;

    function normalizeLang(raw) {
        if (!raw || typeof raw !== 'string') return 'en';
        const trimmed = raw.trim();
        if (SUPPORTED_LANGS.includes(trimmed)) return trimmed;
        const lower = trimmed.toLowerCase();
        for (const code of SUPPORTED_LANGS) {
            if (code.toLowerCase() === lower) return code;
        }
        return 'en';
    }

    function readGoogTransCookie() {
        try {
            if (typeof document === 'undefined' || !document.cookie) return '';
            const m = document.cookie.match(/(?:^|;\s*)googtrans=([^;]*)/);
            return m ? decodeURIComponent(m[1]) : '';
        } catch (_) {
            return '';
        }
    }

    function readSavedLang() {
        try {
            const stored = global.localStorage ? global.localStorage.getItem(LANG_STORAGE_KEY) : null;
            if (stored && stored.trim()) return normalizeLang(stored);
        } catch (_) {}
        const ck = readGoogTransCookie();
        if (ck && ck.startsWith('/en/')) {
            return normalizeLang(ck.slice(4));
        }
        return 'en';
    }

    function saveLangToStorage(lang) {
        try {
            if (global.localStorage) global.localStorage.setItem(LANG_STORAGE_KEY, lang);
        } catch (_) {}
    }

    function getCookiePaths() {
        const paths = ['/'];
        try {
            const pathname = (global.location && global.location.pathname) ? String(global.location.pathname) : '/';
            const dir = pathname.replace(/\/[^/]*$/, '');
            if (dir && dir !== '/') {
                paths.push(dir);
                paths.push(dir + '/');
            }
        } catch (_) {}
        return Array.from(new Set(paths));
    }

    function writeGoogTransCookies(lang) {
        if (typeof document === 'undefined') return;
        const host = (global.location && global.location.hostname) ? String(global.location.hostname) : '';
        const hasDotHost = host && host.includes('.') && !/^\d+\.\d+\.\d+\.\d+$/.test(host);
        const paths = getCookiePaths();

        // Clear any stale cookies on all matching paths/domains first
        for (const p of paths) {
            try { document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=' + p + ';'; } catch (_) {}
            if (host) {
                try { document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; domain=' + host + '; path=' + p + ';'; } catch (_) {}
                if (hasDotHost) {
                    try { document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; domain=.' + host + '; path=' + p + ';'; } catch (_) {}
                }
            }
        }

        if (lang !== 'en') {
            const cookieVal = '/en/' + lang;
            try { document.cookie = 'googtrans=' + cookieVal + '; path=/; SameSite=Lax;'; } catch (_) {}
            if (host) {
                try { document.cookie = 'googtrans=' + cookieVal + '; domain=' + host + '; path=/; SameSite=Lax;'; } catch (_) {}
                if (hasDotHost) {
                    try { document.cookie = 'googtrans=' + cookieVal + '; domain=.' + host + '; path=/; SameSite=Lax;'; } catch (_) {}
                }
            }
        }
    }

    function ensureTranslateCSS() {
        if (typeof document === 'undefined' || !document.head) return;
        if (document.getElementById('c4f-site-lang-style')) return;
        const st = document.createElement('style');
        st.id = 'c4f-site-lang-style';
        st.textContent = [
            '.goog-te-banner-frame.skiptranslate,',
            '.goog-te-banner-frame,',
            'iframe.goog-te-banner-frame,',
            'iframe.skiptranslate,',
            '.VIpgJd-ZVi9od-ORHb-OEVmcd,',
            '#goog-gt-tt,',
            '.goog-te-balloon-frame,',
            '.VIpgJd-ZVi9od-aZ2wEe-wOHMyf { display: none !important; }',
            'body { top: 0px !important; }',
            '.goog-text-highlight { background: none !important; box-shadow: none !important; }'
        ].join('\n');
        document.head.appendChild(st);
    }

    function ensureTranslateContainer() {
        if (typeof document === 'undefined' || !document.body) return null;
        let el = document.getElementById('google_translate_element');
        if (!el) {
            el = document.createElement('div');
            el.id = 'google_translate_element';
            el.className = 'skiptranslate notranslate';
            el.setAttribute('translate', 'no');
            el.setAttribute('aria-hidden', 'true');
            el.style.display = 'none';
            document.body.appendChild(el);
        }
        return el;
    }

    function protectNonTranslatableControls() {
        if (typeof document === 'undefined') return;
        const sel = document.getElementById('cube-lang-select');
        if (sel) {
            if (sel.classList && typeof sel.classList.add === 'function') sel.classList.add('notranslate');
            if (typeof sel.setAttribute === 'function') sel.setAttribute('translate', 'no');
        }
    }

    function syncLangDropdown(lang) {
        if (typeof document === 'undefined') return;
        const sel = document.getElementById('cube-lang-select');
        if (sel && sel.value !== lang) {
            sel.value = lang;
        }
    }

    function stopComboPoll() {
        if (comboPollTimer) {
            clearInterval(comboPollTimer);
            comboPollTimer = null;
        }
    }

    function driveGoogleCombo(lang) {
        if (typeof document === 'undefined' || typeof document.querySelector !== 'function') return false;
        const combo = document.querySelector('.goog-te-combo');
        if (!combo) return false;
        if (combo.value !== lang) {
            combo.value = lang;
            combo.dispatchEvent(new Event('change'));
        }
        return true;
    }

    function scheduleComboSync(lang) {
        stopComboPoll();
        if (driveGoogleCombo(lang)) return;
        let attempts = 0;
        comboPollTimer = setInterval(() => {
            attempts++;
            if (driveGoogleCombo(lang) || attempts >= 30) {
                stopComboPoll();
            }
        }, 200);
    }

    function loadGoogleTranslateOnDemand() {
        if (typeof document === 'undefined') return;
        ensureTranslateCSS();
        ensureTranslateContainer();
        if (googleTranslateScriptRequested) return;
        if (typeof document.querySelector === 'function' && document.querySelector('script[src*="translate_a/element.js"]')) {
            googleTranslateScriptRequested = true;
            return;
        }
        googleTranslateScriptRequested = true;
        const s = document.createElement('script');
        s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
        s.async = true;
        (document.body || document.head).appendChild(s);
    }

    global.googleTranslateElementInit = function () {
        ensureTranslateCSS();
        ensureTranslateContainer();
        if (!translateElementCreated && global.google && global.google.translate && global.google.translate.TranslateElement) {
            translateElementCreated = true;
            new global.google.translate.TranslateElement({
                pageLanguage: 'en',
                includedLanguages: INCLUDED_LANGS_STR,
                autoDisplay: false
            }, 'google_translate_element');
        }
        const target = readSavedLang();
        if (target !== 'en') {
            scheduleComboSync(target);
        }
    };

    function changeLanguage(rawLang) {
        if (!rawLang) return;
        const lang = normalizeLang(rawLang);
        saveLangToStorage(lang);
        syncLangDropdown(lang);
        writeGoogTransCookies(lang);

        if (lang !== 'en') {
            ensureTranslateCSS();
            if (driveGoogleCombo(lang)) return;
            loadGoogleTranslateOnDemand();
            scheduleComboSync(lang);
        } else {
            stopComboPoll();
            if (driveGoogleCombo('en')) return;
            const isTranslated = Boolean(
                typeof document !== 'undefined' &&
                document.documentElement &&
                document.documentElement.classList &&
                (document.documentElement.classList.contains('translated-ltr') || document.documentElement.classList.contains('translated-rtl'))
            );
            if (isTranslated && global.location && typeof global.location.reload === 'function') {
                global.location.reload();
            }
        }
    }

    function initSiteLanguage() {
        const savedLang = readSavedLang();
        protectNonTranslatableControls();
        syncLangDropdown(savedLang);
        const ck = readGoogTransCookie();
        if (savedLang !== 'en') {
            const expected = '/en/' + savedLang;
            if (ck !== expected) {
                writeGoogTransCookies(savedLang);
            }
            loadGoogleTranslateOnDemand();
            scheduleComboSync(savedLang);
        } else if (ck && ck !== '/en/en') {
            writeGoogTransCookies('en');
        }
        return savedLang;
    }

    // Set cookie synchronously as early as possible so Google Translate sees it right away on any page!
    try {
        const earlyLang = readSavedLang();
        if (earlyLang !== 'en') {
            ensureTranslateCSS();
            const ck = readGoogTransCookie();
            if (ck !== '/en/' + earlyLang) {
                writeGoogTransCookies(earlyLang);
            }
        }
    } catch (_) {}

    global.changeLanguage = changeLanguage;
    global.CubeSiteLang = {
        __initialized: true,
        STORAGE_KEY: LANG_STORAGE_KEY,
        SUPPORTED_LANGS: SUPPORTED_LANGS.slice(),
        getLanguage: readSavedLang,
        changeLanguage,
        init: initSiteLanguage
    };

    if (typeof global.addEventListener === 'function') {
        global.addEventListener('storage', (e) => {
            if (e && (e.key === LANG_STORAGE_KEY || e.key === null)) {
                const next = readSavedLang();
                syncLangDropdown(next);
                writeGoogTransCookies(next);
                if (next !== 'en') {
                    loadGoogleTranslateOnDemand();
                    scheduleComboSync(next);
                } else {
                    driveGoogleCombo('en');
                }
            }
        });
        global.addEventListener('pageshow', (e) => {
            if (e && e.persisted) initSiteLanguage();
        });
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initSiteLanguage);
        } else {
            initSiteLanguage();
        }
    }
})(typeof window !== 'undefined' ? window : globalThis);
