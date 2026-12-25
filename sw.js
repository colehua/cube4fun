// =========================================================================
// 🧊 LEARN CUBE 4 FUN — iOS & PWA OFFLINE SERVICE WORKER
// Network-First for HTML/JS/CSS (always fresh when online, works offline),
// Stale-While-Revalidate for icons/static UI, and safe bypass for .mp4
// Range streams & cross-origin APIs (Firebase, WCA, YouTube, Fonts).
// =========================================================================

const CACHE_NAME = 'cube4fun-app-v230';

const APP_SHELL_URLS = [
    './',
    './index.html',
    './games.html',
    './game-mode2.html',
    './game-mode2-engine.js',
    './game-mode3.html',
    './game-mode3-engine.js',
    './timer.html',
    './practice-speed.html',
    './play.html',
    './cube-solving-machine.html',
    './tutorial-3x3.html',
    './tutorial-2x2.html',
    './algorithms.html',
    './trainer.html',
    './challenges.html',
    './guide.html',
    './notation.html',
    './news.html',
    './news-feed.js',
    './news-feed.json',
    './blog.html',
    './rocket-vault.html',
    './secret.html',
    './offline.html',
    './theme.css',
    './theme.js',
    './home-cube.js',
    './play-cube.js',
    './cube-video.js',
    './case-pics.js',
    './case-cube-1.png',
    './zbll-data.js',
    './zbls-data.js',
    './site-lang.js',
    './mobile-bridge.js',
    './arcade-accounts.js',
    './arcade-admin.js',
    './arcade-block3d.js',
    './arcade-3d-fx.js',
    './arcade-multiplayer.js',
    './arcade-likes-history.js',
    './game-home.js',
    './arcade-face-net.js',
    './cubecraft-books.js',
    './arcade-extra-games-a.js',
    './arcade-extra-games-b.js',
    './arcade-extra-games-c.js',
    './arcade-extra-games-d.js',
    './arcade-extra-games-e.js',
    './arcade-extra-games-f.js',
    './arcade-extra-games-g.js',
    './arcade-extra-games-h.js',
    './arcade-extra-games-i.js',
    './arcade-extra-games-j.js',
    './arcade-extra-games-k.js',
    './arcade-extra-games-l.js',
    './arcade-extra-games-m.js',
    './arcade-extra-games-n.js',
    './arcade-extra-games-o.js',
    './arcade-extra-games-p.js',
    './arcade-extra-games-q.js',
    './arcade-extra-games-r.js',
    './arcade-extra-games-s.js',
    './arcade-extra-games-t.js',
    './arcade-extra-games-v.js',
    './arcade-extra-games-x.js',
    './arcade-extra-games-y.js',
    './arcade-mini3d.js',
    './arcade-extra-games-u.js',
    './arcade-extra-games-w.js',
    './arcade-realism-fx.js',
    './arcade-studio-fx.js',
    './arcade-props.js',
    './arcade-props-5.png',
    './arcade-mega-200-catalog.js',
    './arcade-mega-200-engines-a.js',
    './arcade-mega-200-engines-b.js',
    './gangnam-music.js',
    './cube-solver-engine.js',
    './cube-solver-worker.js',
    './cube-scan-colours.js',
    './cube-scanner.js',
    './db-config.js',
    './manifest.webmanifest',
    './icon.svg',
    './icon-192.png',
    './icon-512.png',
    './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            // Best-effort per-asset precache so one slow file never aborts install
            return Promise.allSettled(
                APP_SHELL_URLS.map((url) =>
                    cache.add(new Request(url, { cache: 'reload' })).catch(() => {})
                )
            );
        }).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys
                    .filter((key) => key.startsWith('cube4fun-app-') && key !== CACHE_NAME)
                    .map((key) => caches.delete(key))
            )
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (!req || req.method !== 'GET') return;

    // Never intercept media Range requests (iOS Safari MP4 playback relies on HTTP 206 Range!)
    if (req.headers && req.headers.has('range')) return;

    let url;
    try {
        url = new URL(req.url);
    } catch (_) {
        return;
    }

    // Only handle same-origin app assets; let Firebase, WCA API, YouTube, Fonts go straight to network
    if (url.origin !== self.location.origin) return;

    const path = url.pathname.toLowerCase();
    // Skip large videos and PowerPoint files so iPhone storage stays light and streaming stays fast
    if (path.endsWith('.mp4') || path.endsWith('.pptx') || path.endsWith('.webm')) return;

    const isNavigation = req.mode === 'navigate' || path.endsWith('.html') || path.endsWith('/');
    const isCodeAsset = path.endsWith('.js') || path.endsWith('.css') || path.endsWith('.webmanifest') || path.endsWith('.json') || path.endsWith('.txt') || path.endsWith('.vtt');

    if (isNavigation || isCodeAsset) {
        // Network-First: fresh updates immediately when online, seamless cached app when offline
        event.respondWith(
            fetch(req)
                .then((res) => {
                    if (res && res.ok && res.type === 'basic') {
                        const copy = res.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
                    }
                    return res;
                })
                .catch(async () => {
                    const cached = await caches.match(req, { ignoreSearch: true });
                    if (cached) return cached;
                    if (isNavigation) {
                        const offlineFallback = await caches.match('./offline.html');
                        if (offlineFallback) return offlineFallback;
                    }
                    return new Response('Offline — reconnect to load this resource.', {
                        status: 503,
                        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
                    });
                })
        );
        return;
    }

    // Stale-While-Revalidate for icons and small static images
    event.respondWith(
        // The same address with the same ?v= only: an old picture must never stand in for a new one
        caches.match(req).then((cached) => {
            const netFetch = fetch(req)
                .then((res) => {
                    if (res && res.ok && res.type === 'basic') {
                        const copy = res.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
                    }
                    return res;
                })
                .catch(async () => cached || (await caches.match(req, { ignoreSearch: true })) || Response.error());
            return cached || netFetch;
        })
    );
});
