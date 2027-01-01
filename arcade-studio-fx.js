/* Cube4Fun Studio Light
 * Makes the drawing of every arcade game more real: painted places instead of a black background, grass, wood, water,
 * sand, stone and cloth on big areas, round balls, boxes with light and shadow, and emojis with depth.
 * It works inside the 2D drawing calls, so no game has to know about it. Every picture is made once and then only copied.
 * If a device is too slow, it does less by itself. localStorage 'cube_studio_fx' = '0' turns it off.
 */
(function (global) {
    'use strict';
    if (typeof document === 'undefined' || typeof global.HTMLCanvasElement === 'undefined') return;
    const proto = global.HTMLCanvasElement.prototype;
    if (!proto || typeof proto.getContext !== 'function' || proto.__cubeStudio) return;

    // Which painted place stands behind which game (only where the game itself has a nearly black background)
    const PLACE = {
        space: 'runner space slither asteroids orbitsling gravity alien turret polarity td tank floorislava ufoabduct dodge circle obby mega200 stackjump',
        castle: 'breaker bossrush wizard parking', arena: 'hockey pong soccer dodgeball brawl battle curling sumo', wood: 'billiards knife fruit darts burger sushi claw lemonade',
        gym: 'dunk volleyball tennis bowling pentathlon ddakji', woods: 'ninja', none: 'mech coverrun', night: 'climb catch balloon flappy bmx boomerang farm railswitch heli archery draw', dungeon: 'bomber vampire zombie shadowmaze brawler digdug miner pacmaze mazeescape snakeio snake rope',
        lab: 'jetpack laser alchemylab sub pipes logbalance mygame', city: 'sniper skate holeio trainescape tower', stage: 'rhythm pinball plinko piano beatmaker glassbridge mingle clicker dalgona squidfinal redlight marbles', dojo: 'karate gladiator boxing whip',
        desk: 'tetris crush blocks memory mine connect4 battleship checkers mahjong sudoku nonogram wordle mintdetective untangle colorsort suika bubble stuff bestdrawing 2048 simon pairs'
    };
    const placeOf = Object.create(null);
    for (const p of Object.keys(PLACE)) for (const id of PLACE[p].split(' ')) placeOf[id] = p;
    // Games that already paint everything in detail, and pictures that are read back or drawn by the player
    const LEAVE = /^(circle|sumo|gladiator|dodgeball|brawler|tennis|boxing|skate|bmx|surf|jetski|trainescape|floorislava|mech|railswitch|coverrun|stuff|obby|battleship|squidfinal|mingle|pentathlon|ddakji|dalgona|glassbridge|gravity|stackjump|snakeio|draw|claw|polarity|orbitsling|alchemylab|memory|mahjong|parking|hopper)$|cubecraft|pvz|cinema|preview|face|outfit|skin|avatar|thumb|chart|confetti|overlay/;
    const ONLY_PLACE = /^(draw|bestdrawing)$/;

    let level = 2; // 2 = everything, 1 = no materials and no soft shadows, 0 = off
    try { if (global.localStorage && global.localStorage.getItem('cube_studio_fx') === '0') level = 0; } catch (_) {}
    let quiet = 0; // more than 0 while this file paints its own pictures

    // ---------------------------------------------------------------- small helpers
    const newCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    function dice(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    // Soft noise that repeats without a seam: cells x cells hills on a picture of n x n
    function hills(n, cells, seed, octaves = 4) {
        const out = new Float32Array(n * n); let amp = 0.5, sum = 0;
        for (let o = 0; o < octaves; o++) {
            const c = cells << o, rnd = dice(seed + o * 977), grid = new Float32Array(c * c); for (let i = 0; i < grid.length; i++) grid[i] = rnd();
            for (let y = 0; y < n; y++) {
                const v = y / n * c, y0 = Math.floor(v), fy = v - y0, sy = fy * fy * (3 - 2 * fy), a = (y0 % c) * c, b = ((y0 + 1) % c) * c;
                for (let x = 0; x < n; x++) {
                    const u = x / n * c, x0 = Math.floor(u), fx = u - x0, sx = fx * fx * (3 - 2 * fx), p = x0 % c, q = (x0 + 1) % c;
                    const top = grid[a + p] + (grid[a + q] - grid[a + p]) * sx, low = grid[b + p] + (grid[b + q] - grid[b + p]) * sx;
                    out[y * n + x] += (top + (low - top) * sy) * amp;
                }
            }
            sum += amp; amp *= 0.5;
        }
        for (let i = 0; i < out.length; i++) out[i] /= sum;
        return out;
    }
    // A picture out of numbers: dot(x, y, i) gives [r, g, b, a]
    function pixels(n, m, dot) {
        const c = newCanvas(n, m), g = c.getContext('2d'), im = g.createImageData(n, m), d = im.data;
        for (let y = 0, i = 0; y < m; y++) for (let x = 0; x < n; x++, i++) { const p = dot(x, y, i); d[i * 4] = p[0]; d[i * 4 + 1] = p[1]; d[i * 4 + 2] = p[2]; d[i * 4 + 3] = p[3]; }
        g.putImageData(im, 0, 0);
        return c;
    }
    const memo = Object.create(null);
    function once(key, make) {
        if (memo[key] !== undefined) return memo[key];
        quiet++;
        try { memo[key] = make() || null; } catch (_) { memo[key] = null; } finally { quiet--; }
        return memo[key];
    }

    // ---------------------------------------------------------------- materials: light and dark spots that lie on top of the colour of the game
    const N = 256, shade = (v) => (v > 0 ? [255, 255, 255, Math.min(150, v * 255)] : [0, 0, 0, Math.min(170, -v * 255)]);
    const MATERIAL = {
        grass() {
            const c = newCanvas(N, N), g = c.getContext('2d'), r = dice(5), big = hills(N, 3, 11, 3);
            g.drawImage(pixels(N, N, (x, y, i) => shade((big[i] - 0.5) * 0.55)), 0, 0);
            for (let k = 0; k < 2600; k++) {
                const x = r() * N, y = r() * N, h = 3 + r() * 6, a = (r() - 0.5) * 3.4; g.strokeStyle = r() < 0.5 ? `rgba(255,255,190,${0.05 + r() * 0.15})` : `rgba(0,20,0,${0.07 + r() * 0.17})`; g.lineWidth = 0.8 + r() * 0.7;
                for (const ox of x < 8 ? [0, N] : [0]) for (const oy of y < 10 ? [0, N] : [0]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + a, y + oy - h); g.stroke(); }
            }
            return c;
        },
        wood() { const a = hills(N, 2, 21, 4), f = hills(N, 64, 22, 1); return pixels(N, N, (x, y, i) => { const ring = Math.sin((y / N * 6 + a[(y * N) + ((x >> 2) % N)] * 2.6) * 6.283), line = f[y * N + ((x >> 3) % N)] - 0.5, gap = y % 64 < 2 ? -0.42 : y % 64 === 2 ? 0.12 : 0; return shade(ring * 0.075 + line * 0.24 + gap); }); },
        water() { const a = hills(N, 5, 31, 3), b = hills(N, 7, 32, 3); return pixels(N, N, (x, y, i) => { const w = 1 - Math.abs(a[i] - b[i]) * 7, v = Math.max(0, w); return shade(v * v * v * 0.24 + (a[i] - 0.5) * 0.28); }); },
        stone() { const a = hills(N, 6, 41, 4), f = hills(N, 128, 42, 1), k = hills(N, 5, 43, 3); return pixels(N, N, (x, y, i) => shade((a[i] - 0.5) * 0.48 + (f[i] - 0.5) * 0.20 - (Math.abs(k[i] - 0.5) < 0.006 ? 0.22 : 0))); },
        sand() { const a = hills(N, 4, 51, 3), f = hills(N, 128, 52, 1); return pixels(N, N, (x, y, i) => shade(Math.sin((y / N * 9 + a[i] * 3.2) * 6.283) * 0.055 + (f[i] - 0.5) * 0.30 + (a[i] - 0.5) * 0.22)); },
        cloth() { const a = hills(N, 3, 61, 3); return pixels(N, N, (x, y, i) => shade((a[i] - 0.5) * 0.34 + ((x >> 1) + (y >> 1) & 1 ? 0.035 : -0.035) + ((x + y) % 8 < 1 ? -0.05 : 0))); },
        snow() { const a = hills(N, 3, 71, 4), r = dice(72); return pixels(N, N, (x, y, i) => { const d = a[i] - 0.52; return r() < 0.004 ? [255, 255, 255, 230] : d < 0 ? [96, 142, 200, Math.min(74, -d * 330)] : [255, 255, 255, d * 200]; }); },
        clouds() { const a = hills(N, 3, 81, 5); return pixels(N, N, (x, y, i) => { const v = clamp((a[i] - 0.52) * 4.2, 0, 1); return [255, 255, 255, v * v * 165]; }); }
    };
    // clouds that get thinner to the bottom, so that no edge is seen
    MATERIAL.sky = () => { const a = hills(N, 3, 81, 5); return pixels(N, N, (x, y, i) => { const v = clamp((a[i] - 0.52) * 4.2, 0, 1), t = clamp((1 - y / N) * 1.9, 0, 1) * clamp(y / N * 14, 0, 1); return [255, 255, 255, v * v * 175 * t]; }); };
    const material = (name) => once('m:' + name, MATERIAL[name]);

    // ---------------------------------------------------------------- light on small things
    const ballLight = () => once('ball', () => pixels(96, 96, (x, y) => {
        const u = (x + 0.5) / 48 - 1, v = (y + 0.5) / 48 - 1, r = Math.hypot(u, v); if (r > 1) return [0, 0, 0, 0];
        const z = Math.sqrt(1 - r * r), l = u * -0.48 + v * -0.62 + z * 0.62, shine = Math.pow(clamp(u * -0.36 + v * -0.47 + z * 0.80, 0, 1), 26), edge = r > 0.95 ? (1 - r) / 0.05 : 1;
        if (shine > 0.10) return [255, 255, 255, (0.16 + shine * 0.70) * 255 * edge];
        return l > 0.56 ? [255, 255, 255, (l - 0.56) * 0.55 * 255 * edge] : [0, 0, 20, clamp((0.56 - l) * 0.52, 0, 0.60) * 255 * edge];
    }));
    const softShadow = () => once('shadow', () => pixels(64, 64, (x, y) => { const r = Math.hypot(x - 31.5, y - 31.5) / 31.5, a = clamp(1 - r, 0, 1); return [0, 0, 10, a * a * (3 - 2 * a) * 150]; }));
    const boxLight = () => once('box', () => pixels(48, 48, (x, y) => {
        const d = Math.min(x, y, 47 - x, 47 - y), t = y / 47; let v = 0.11 - t * 0.24;
        if (y < 3) v += 0.24; else if (x < 3) v += 0.16; if (y > 44) v -= 0.20; else if (x > 44) v -= 0.17;
        return shade(v + (d > 6 && y > 6 && y < 20 ? 0.03 : 0));
    }));

    // ---------------------------------------------------------------- the painted places
    const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
    function glow(g, x, y, r, col, a) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, rgb(col, a)); q.addColorStop(0.4, rgb(col, a * 0.42)); q.addColorStop(1, rgb(col, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    function lay(g, name, W, H, alpha, scale = 1) { const m = material(name); if (!m) return; g.save(); g.globalAlpha = alpha; for (let y = 0; y < H; y += N * scale) for (let x = 0; x < W; x += N * scale) g.drawImage(m, x, y, N * scale, N * scale); g.restore(); }
    function wash(g, W, H, stops) { const q = g.createLinearGradient(0, 0, 0, H); for (const [t, c] of stops) q.addColorStop(t, rgb(c)); g.fillStyle = q; g.fillRect(0, 0, W, H); }
    function edges(g, W, H, a) { const q = g.createRadialGradient(W / 2, H * 0.46, Math.min(W, H) * 0.34, W / 2, H / 2, Math.hypot(W, H) * 0.56); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, `rgba(0,0,4,${a})`); g.fillStyle = q; g.fillRect(0, 0, W, H); }
    function beam(g, x0, x1, w0, w1, H, col, a) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, rgb(col, a)); q.addColorStop(1, rgb(col, 0)); g.fillStyle = q; g.beginPath(); g.moveTo(x0 - w0, 0); g.lineTo(x0 + w0, 0); g.lineTo(x1 + w1, H); g.lineTo(x1 - w1, H); g.closePath(); g.fill(); }
    function stars(g, W, H, n, r, low = 1) { for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H * low, s = r(); g.fillStyle = s > 0.86 ? 'rgba(255,226,190,0.95)' : s > 0.7 ? 'rgba(170,205,255,0.95)' : `rgba(255,255,255,${0.25 + s * 0.6})`; const d = s > 0.97 ? 2 : s > 0.85 ? 1.4 : 0.9; g.fillRect(x, y, d, d); if (s > 0.975) glow(g, x + 1, y + 1, 9, [190, 215, 255], 0.5); } }
    function planks(g, W, H, high, tones, seed) { // boards that lie side by side
        const r = dice(seed); for (let y = 0; y < H; y += high) for (let x = -r() * 220; x < W;) { const w = 150 + r() * 190, t = tones[Math.floor(r() * tones.length)], k = 0.86 + r() * 0.24; g.fillStyle = rgb([t[0] * k, t[1] * k, t[2] * k]); g.fillRect(x, y, w - 1.5, high - 1.5); g.fillStyle = 'rgba(255,235,200,0.10)'; g.fillRect(x, y, w - 1.5, 1.4); x += w; }
    }
    function people(g, W, y0, y1, r, dim) { // rows of people far away
        for (let y = y0, row = 0; y < y1; y += 9, row++) for (let x = (row % 2) * 5 - 4; x < W + 6; x += 10) { const j = r(), k = (0.45 + (y - y0) / Math.max(1, y1 - y0) * 0.55) * dim, c = [[210, 60, 60], [60, 110, 210], [230, 200, 80], [70, 170, 110], [200, 200, 215], [150, 80, 180]][Math.floor(j * 6)]; g.fillStyle = rgb([c[0] * k, c[1] * k, c[2] * k]); g.fillRect(x + j * 2 - 3.4, y + 3.4, 7, 7); g.fillStyle = rgb([222 * k, (150 + j * 50) * k, (110 + j * 60) * k]); g.beginPath(); g.arc(x + j * 2, y + 1.4, 2.7, 0, 6.29); g.fill(); }
    }
    function bricks(g, W, H, bw, bh, tone, seed) {
        const r = dice(seed); g.fillStyle = rgb([tone[0] * 0.35, tone[1] * 0.35, tone[2] * 0.35]); g.fillRect(0, 0, W, H);
        for (let y = 0, row = 0; y < H; y += bh, row++) for (let x = row % 2 ? -bw / 2 : 0; x < W; x += bw) { const k = 0.66 + r() * 0.5; g.fillStyle = rgb([tone[0] * k, tone[1] * k, tone[2] * k]); g.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3); g.fillStyle = 'rgba(255,255,255,0.09)'; g.fillRect(x + 1.5, y + 1.5, bw - 3, 2); g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x + 1.5, y + bh - 4, bw - 3, 2.5); }
        lay(g, 'stone', W, H, 0.75);
    }
    function forest(g, W, H, y, high, col, r, step) { g.fillStyle = rgb(col); for (let x = -20; x < W + 20; x += step * (0.6 + r() * 0.8)) { const h = high * (0.6 + r() * 0.6), w = h * 0.30; for (let k = 0; k < 4; k++) { const t = k / 4; g.beginPath(); g.moveTo(x - w * (0.35 + t * 0.65), y - h * (0.72 - t * 0.72)); g.lineTo(x, y - h * (1 - t * 0.62)); g.lineTo(x + w * (0.35 + t * 0.65), y - h * (0.72 - t * 0.72)); g.closePath(); g.fill(); } g.fillRect(x - 1.5, y - h * 0.1, 3, h * 0.1 + 2); } g.fillRect(0, y - 1, W, H - y + 2); }
    const PAINT = {
        space(g, W, H) {
            const n = 200, a = hills(n, 3, 301, 5), b = hills(n, 4, 302, 4), c = hills(n, 6, 303, 3), r = dice(7);
            const neb = pixels(n, n, (x, y, i) => { const p = clamp((a[i] - 0.42) * 2.6, 0, 1), q = clamp((b[i] - 0.46) * 2.8, 0, 1), d = clamp((c[i] - 0.36) * 2.2, 0.25, 1); return [(8 + p * 92 + q * 26) * d, (9 + p * 26 + q * 62) * d, (24 + p * 96 + q * 108) * d, 255]; });
            g.drawImage(neb, 0, 0, W, H); stars(g, W, H, Math.round(W * H / 1500), r);
            const px = W * 0.86, py = H * 0.20, R = Math.min(W, H) * 0.115; glow(g, px, py, R * 2.1, [90, 150, 255], 0.30); // a planet with clouds
            g.save(); g.beginPath(); g.arc(px, py, R, 0, 6.29); g.clip(); g.fillStyle = '#2d5a9c'; g.fillRect(px - R, py - R, R * 2, R * 2); g.globalAlpha = 0.9; const m = material('clouds'); if (m) g.drawImage(m, px - R, py - R, R * 2, R * 2); g.globalAlpha = 1;
            const q = g.createRadialGradient(px - R * 0.5, py - R * 0.5, R * 0.2, px - R * 0.2, py - R * 0.2, R * 1.5); q.addColorStop(0, 'rgba(255,255,255,0.18)'); q.addColorStop(0.5, 'rgba(0,0,10,0.25)'); q.addColorStop(1, 'rgba(0,0,8,0.92)'); g.fillStyle = q; g.fillRect(px - R, py - R, R * 2, R * 2); g.restore();
        },
        castle(g, W, H) {
            bricks(g, W, H, 58, 30, [86, 84, 100], 12);
            for (const x of [0.12, 0.5, 0.88]) { const w = Math.min(46, W * 0.07), h = H * 0.30, y = H * 0.16; g.fillStyle = '#0c1024'; g.beginPath(); g.moveTo(W * x - w / 2, y + h); g.lineTo(W * x - w / 2, y + w / 2); g.arc(W * x, y + w / 2, w / 2, Math.PI, 0); g.lineTo(W * x + w / 2, y + h); g.closePath(); g.fill(); g.strokeStyle = 'rgba(150,148,170,0.55)'; g.lineWidth = 4; g.stroke(); glow(g, W * x, y + h * 0.4, h * 0.9, [90, 120, 220], 0.22); }
            for (const x of [0.31, 0.69]) { glow(g, W * x, H * 0.34, H * 0.42, [255, 150, 50], 0.50); g.fillStyle = '#3a2a1c'; g.fillRect(W * x - 3, H * 0.36, 6, 26); g.fillStyle = '#ffd36b'; g.beginPath(); g.moveTo(W * x - 6, H * 0.36); g.quadraticCurveTo(W * x - 5, H * 0.31, W * x, H * 0.285); g.quadraticCurveTo(W * x + 6, H * 0.32, W * x + 6, H * 0.36); g.closePath(); g.fill(); }
            g.fillStyle = 'rgba(4,4,14,0.46)'; g.fillRect(0, 0, W, H); edges(g, W, H, 0.72);
        },
        arena(g, W, H) {
            wash(g, W, H, [[0, [16, 20, 44]], [0.34, [24, 30, 62]], [1, [14, 18, 36]]]); const r = dice(31); people(g, W, H * 0.05, H * 0.30, r, 0.42);
            g.fillStyle = 'rgba(8,12,30,0.92)'; g.fillRect(0, H * 0.31, W, H * 0.055); g.fillStyle = 'rgba(120,190,255,0.45)'; g.fillRect(0, H * 0.31, W, 1.5);
            const q = g.createLinearGradient(0, H * 0.36, 0, H); q.addColorStop(0, 'rgba(58,72,112,0.95)'); q.addColorStop(1, 'rgba(18,22,44,0.95)'); g.fillStyle = q; g.fillRect(0, H * 0.365, W, H); lay(g, 'stone', W, H, 0.35);
            for (const [x, t] of [[0.16, 0.36], [0.38, 0.46], [0.62, 0.54], [0.84, 0.64]]) { beam(g, W * x, W * t, 5, W * 0.13, H, [180, 210, 255], 0.16); g.fillStyle = '#e9f3ff'; g.fillRect(W * x - 12, 0, 24, 5); glow(g, W * x, 3, 44, [200, 225, 255], 0.7); }
            edges(g, W, H, 0.62);
        },
        wood(g, W, H) { planks(g, W, H, 54, [[92, 56, 32], [104, 66, 38], [82, 50, 30], [98, 60, 34]], 9); lay(g, 'wood', W, H, 1); glow(g, W * 0.5, H * 0.30, Math.max(W, H) * 0.62, [255, 196, 120], 0.24); g.fillStyle = 'rgba(10,4,0,0.34)'; g.fillRect(0, 0, W, H); edges(g, W, H, 0.74); },
        gym(g, W, H) {
            wash(g, W, H * 0.62, [[0, [34, 38, 58]], [1, [62, 66, 92]]]); const r = dice(77), f = H * 0.62; people(g, W, H * 0.24, f - 26, r, 0.50);
            g.fillStyle = 'rgba(20,26,52,0.95)'; g.fillRect(0, f - 24, W, 24); g.fillStyle = 'rgba(255,255,255,0.10)'; for (let x = 8; x < W; x += 92) g.fillRect(x, f - 19, 78, 13);
            for (let i = 0; i < 14; i++) { const y0 = f + (H - f) * Math.pow(i / 14, 1.5), y1 = f + (H - f) * Math.pow((i + 1) / 14, 1.5), k = 0.52 + i * 0.026 + (i % 2) * 0.05; g.fillStyle = rgb([176 * k, 116 * k, 62 * k]); g.fillRect(0, y0, W, y1 - y0 + 1); g.fillStyle = 'rgba(40,16,0,0.35)'; g.fillRect(0, y0, W, 1); }
            for (const x of [0.2, 0.5, 0.8]) { g.fillStyle = '#fff7e0'; g.fillRect(W * x - 26, 6, 52, 6); beam(g, W * x, W * x, 26, W * 0.17, H, [255, 240, 205], 0.15); glow(g, W * x, H * 0.82, W * 0.12, [255, 235, 200], 0.20); }
            g.fillStyle = 'rgba(4,6,18,0.30)'; g.fillRect(0, 0, W, H); edges(g, W, H, 0.55);
        },
        woods(g, W, H) { PAINT.night(g, W, H, true); },
        night(g, W, H, noMoon) {
            wash(g, W, H, [[0, [7, 10, 32]], [0.55, [24, 32, 78]], [0.8, [58, 52, 104]], [1, [30, 28, 62]]]); const r = dice(15); stars(g, W, H, Math.round(W * H / 2100), r, 0.62);
            const x = W * 0.79, y = H * 0.19, R = Math.min(W, H) * 0.065; if (!noMoon) { glow(g, x, y, R * 4.6, [180, 200, 255], 0.36); g.fillStyle = '#eef0fb'; g.beginPath(); g.arc(x, y, R, 0, 6.29); g.fill(); g.fillStyle = 'rgba(150,155,185,0.45)'; } if (!noMoon) for (const [a, b, c] of [[-0.3, -0.2, 0.22], [0.3, 0.1, 0.17], [-0.1, 0.4, 0.14], [0.15, -0.45, 0.11]]) { g.beginPath(); g.arc(x + a * R, y + b * R, c * R, 0, 6.29); g.fill(); }
            const m = material('clouds'); if (m) { g.globalAlpha = 0.16; g.drawImage(m, 0, H * 0.10, W, H * 0.44); g.globalAlpha = 1; }
            for (const [base, amp, col, seed] of [[0.70, 0.13, [38, 40, 88], 3], [0.78, 0.09, [27, 31, 68], 5]]) { g.fillStyle = rgb(col); g.beginPath(); g.moveTo(0, H); for (let q = 0; q <= W; q += 8) g.lineTo(q, H * (base - amp * (0.5 + 0.5 * Math.sin(q / W * 6 + seed)) * (0.6 + 0.4 * Math.sin(q / W * 17 + seed * 2)))); g.lineTo(W, H); g.closePath(); g.fill(); }
            forest(g, W, H, H * 0.88, H * 0.17, [15, 22, 46], r, 26); forest(g, W, H, H * 0.985, H * 0.21, [7, 11, 26], r, 38); edges(g, W, H, 0.42);
        },
        dungeon(g, W, H) {
            const r = dice(21); g.fillStyle = '#12131c'; g.fillRect(0, 0, W, H); const s = 62;
            for (let y = 0; y < H; y += s) for (let x = 0; x < W; x += s) { const k = 0.72 + r() * 0.45, c = r() < 0.18 ? [50, 66, 56] : [58, 60, 76]; g.fillStyle = rgb([c[0] * k, c[1] * k, c[2] * k]); g.fillRect(x + 1.5, y + 1.5, s - 3, s - 3); g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(x + 1.5, y + 1.5, s - 3, 2.5); g.fillRect(x + 1.5, y + 1.5, 2, s - 3); g.fillStyle = 'rgba(0,0,0,0.32)'; g.fillRect(x + 1.5, y + s - 5, s - 3, 3.5); }
            lay(g, 'stone', W, H, 0.95); for (const [x, y] of [[0.08, 0.12], [0.92, 0.14], [0.1, 0.9], [0.9, 0.88]]) glow(g, W * x, H * y, Math.min(W, H) * 0.46, [255, 150, 60], 0.26); g.fillStyle = 'rgba(3,4,12,0.38)'; g.fillRect(0, 0, W, H); edges(g, W, H, 0.5);
        },
        lab(g, W, H) {
            wash(g, W, H, [[0, [30, 40, 56]], [1, [17, 23, 36]]]); const r = dice(44), s = 96;
            for (let y = 0; y < H; y += s) for (let x = 0; x < W; x += s) { const k = r(); g.fillStyle = `rgba(120,150,180,${0.05 + k * 0.08})`; g.fillRect(x + 2, y + 2, s - 4, s - 4); g.fillStyle = 'rgba(200,225,255,0.12)'; g.fillRect(x + 2, y + 2, s - 4, 1.5); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 2, y + s - 4, s - 4, 2); g.fillStyle = 'rgba(190,210,230,0.28)'; for (const [a, b] of [[8, 8], [s - 10, 8], [8, s - 10], [s - 10, s - 10]]) g.fillRect(x + a, y + b, 2.5, 2.5); if (k > 0.80) { g.fillStyle = 'rgba(0,0,0,0.35)'; for (let q = 0; q < 6; q++) g.fillRect(x + 22, y + 26 + q * 8, s - 44, 4); } else if (k < 0.10) { const c = [[70, 240, 170], [90, 190, 255], [255, 180, 70]][Math.floor(r() * 3)]; g.fillStyle = rgb(c, 0.85); g.fillRect(x + 20, y + 20, 5, 5); glow(g, x + 22, y + 22, 24, c, 0.45); } }
            lay(g, 'stone', W, H, 0.30); for (const y of [0.33, 0.66]) { const q = H * y; g.fillStyle = 'rgba(8,12,20,0.8)'; g.fillRect(0, q - 5, W, 10); g.fillStyle = 'rgba(120,200,255,0.35)'; g.fillRect(0, q - 1, W, 1.6); } glow(g, W * 0.5, 0, W * 0.5, [140, 200, 255], 0.20); edges(g, W, H, 0.6);
        },
        city(g, W, H) {
            wash(g, W, H, [[0, [8, 10, 30]], [0.55, [34, 30, 74]], [0.82, [96, 62, 104]], [1, [40, 32, 60]]]); const r = dice(63); stars(g, W, H, Math.round(W * H / 4200), r, 0.4); glow(g, W * 0.24, H * 0.18, H * 0.30, [210, 220, 255], 0.28); g.fillStyle = '#eceffa'; g.beginPath(); g.arc(W * 0.24, H * 0.18, H * 0.045, 0, 6.29); g.fill();
            for (const [dim, low, high, wide] of [[0.62, 0.30, 0.58, 40], [0.36, 0.16, 0.44, 58]]) for (let x = -10; x < W;) { const w = wide * (0.7 + r() * 0.8), h = H * (low + r() * (high - low)), y = H - h; g.fillStyle = rgb([44 * dim, 46 * dim, 82 * dim]); g.fillRect(x, y, w - 3, h); g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(x, y, 3, h); for (let q = y + 8; q < H - 6; q += 11) for (let p = x + 6; p < x + w - 10; p += 9) { const k = r(); if (k < 0.36) { g.fillStyle = k < 0.05 ? 'rgba(150,210,255,0.75)' : `rgba(255,${200 + k * 80 | 0},120,${(0.35 + k) * dim * 1.4})`; g.fillRect(p, q, 4, 5.5); } } if (r() < 0.3) { g.fillStyle = 'rgba(255,60,60,0.9)'; g.fillRect(x + w / 2, y - 9, 2, 2); g.fillStyle = rgb([40 * dim, 42 * dim, 70 * dim]); g.fillRect(x + w / 2, y - 7, 1.6, 7); } x += w; }
            const q = g.createLinearGradient(0, H * 0.6, 0, H); q.addColorStop(0, 'rgba(130,90,140,0)'); q.addColorStop(1, 'rgba(110,80,130,0.30)'); g.fillStyle = q; g.fillRect(0, H * 0.6, W, H * 0.4); edges(g, W, H, 0.4);
        },
        stage(g, W, H) {
            wash(g, W, H, [[0, [26, 8, 40]], [0.72, [44, 14, 62]], [1, [18, 8, 30]]]); for (let x = 0; x < W; x += 26) { const q = g.createLinearGradient(x, 0, x + 26, 0); q.addColorStop(0, 'rgba(0,0,0,0.38)'); q.addColorStop(0.45, 'rgba(210,90,190,0.13)'); q.addColorStop(1, 'rgba(0,0,0,0.38)'); g.fillStyle = q; g.fillRect(x, 0, 26, H * 0.8); }
            const q = g.createLinearGradient(0, H * 0.8, 0, H); q.addColorStop(0, 'rgba(70,46,84,1)'); q.addColorStop(1, 'rgba(24,16,36,1)'); g.fillStyle = q; g.fillRect(0, H * 0.8, W, H * 0.2); lay(g, 'wood', W, H, 0.35);
            for (const [x, t, c] of [[0.12, 0.34, [255, 90, 170]], [0.36, 0.58, [90, 180, 255]], [0.64, 0.42, [255, 205, 90]], [0.88, 0.66, [150, 110, 255]]]) { beam(g, W * x, W * t, 4, W * 0.11, H * 0.94, c, 0.22); glow(g, W * x, 2, 40, c, 0.8); glow(g, W * t, H * 0.90, W * 0.10, c, 0.22); }
            const r = dice(91); for (let i = 0; i < 26; i++) glow(g, r() * W, r() * H * 0.8, 6 + r() * 16, [255, 210, 240], 0.10 + r() * 0.10); edges(g, W, H, 0.58);
        },
        dojo(g, W, H) {
            const f = H * 0.66; wash(g, W, f, [[0, [58, 40, 28]], [1, [96, 72, 50]]]); const w = Math.max(70, W / 8);
            for (let x = 0; x < W; x += w) { g.fillStyle = 'rgba(238,222,190,0.30)'; g.fillRect(x + 6, H * 0.10, w - 12, f - H * 0.14); g.fillStyle = 'rgba(48,28,16,0.9)'; for (let k = 0; k <= 3; k++) g.fillRect(x + 6 + k * (w - 14) / 3, H * 0.10, 2.4, f - H * 0.14); for (let k = 0; k <= 4; k++) g.fillRect(x + 6, H * 0.10 + k * (f - H * 0.14) / 4, w - 12, 2.4); g.fillRect(x - 2, 0, 6, f); }
            for (let y = 0; y < 4; y++) { const y0 = f + (H - f) * Math.pow(y / 4, 1.4), y1 = f + (H - f) * Math.pow((y + 1) / 4, 1.4); for (let x = -(y % 2) * w; x < W; x += w * 2) { g.fillStyle = y % 2 ? 'rgb(112,110,64)' : 'rgb(122,118,70)'; g.fillRect(x + 1, y0, w * 2 - 2, y1 - y0 - 2); g.fillStyle = 'rgba(30,40,20,0.9)'; g.fillRect(x, y0, 3, y1 - y0); } } lay(g, 'cloth', W, H, 0.5);
            for (const x of [0.2, 0.8]) { glow(g, W * x, H * 0.16, H * 0.34, [255, 170, 80], 0.42); g.fillStyle = '#e8593a'; g.beginPath(); g.ellipse(W * x, H * 0.14, 17, 21, 0, 0, 6.29); g.fill(); g.fillStyle = 'rgba(255,220,140,0.55)'; g.beginPath(); g.ellipse(W * x, H * 0.145, 9, 14, 0, 0, 6.29); g.fill(); } g.fillStyle = 'rgba(8,4,2,0.40)'; g.fillRect(0, 0, W, H); edges(g, W, H, 0.62);
        },
        desk(g, W, H) { planks(g, W, H, 88, [[52, 36, 34], [58, 40, 36], [46, 32, 32]], 19); lay(g, 'wood', W, H, 0.9); glow(g, W * 0.42, H * 0.22, Math.max(W, H) * 0.66, [255, 206, 150], 0.26); g.fillStyle = 'rgba(8,8,26,0.40)'; g.fillRect(0, 0, W, H); edges(g, W, H, 0.70); }
    };
    // At half the work: big places are painted at no more than 900 pixels
    function place(name, W, H) { const k = Math.min(1, 900 / Math.max(W, H)), w = Math.round(W * k), h = Math.round(H * k); return once(`p:${name}:${w}x${h}`, () => { const c = newCanvas(w, h); PAINT[name](c.getContext('2d'), w, h); return c; }); }

    // ---------------------------------------------------------------- colours of the game
    const known = new Map();
    function look(style) { // [r, g, b, a, brightness] of a colour or of a gradient made by a game
        if (typeof style !== 'string') return (style && style.__look) || null;
        let v = known.get(style);
        if (v === undefined) {
            v = null; let m;
            if (style[0] === '#') { const h = style.length < 6 ? style.slice(1).replace(/./g, '$&$&') : style.slice(1); v = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), h.length > 6 ? parseInt(h.slice(6, 8), 16) / 255 : 1]; }
            else if ((m = style.match(/^rgba?\(([^)]+)\)/))) { const p = m[1].split(/[\s,/]+/).map(parseFloat); v = [p[0], p[1], p[2], p[3] === undefined ? 1 : p[3]]; }
            if (v && !v.every(Number.isFinite)) v = null;
            if (v) v.push((v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11) / 255);
            if (known.size > 3000) known.clear();
            known.set(style, v);
        }
        return v;
    }
    function materialFor(c, water) {
        const [r, g, b, , l] = c, hi = Math.max(r, g, b), lo = Math.min(r, g, b), s = hi ? (hi - lo) / hi : 0;
        if (l > 0.86 && s < 0.18) return 'snow';
        if (s < 0.24) return 'stone';
        if (g >= r * 1.12 && g >= b * 1.05) return 'grass';
        if (b >= r && b >= g * 0.9) return water ? 'water' : 'stone';
        if (r > g && g >= b) return l > 0.62 ? 'sand' : r > 210 && g < 130 ? 'sand' : 'wood';
        return 'cloth';
    }

    // ---------------------------------------------------------------- the drawing calls
    const WET = /jetski|pirate|pirateship|sub|fish|surf|battleship/, SKY = /archery|angry|siegecatapult|volleyball|jump|obby|logbalance|snowboard|heli|burger/;
    const FLOOR = /marbles|pizza|curling|ski$|redlight|clicker|dalgona|squidfinal|golf|billiards|bowling|tennis|f1|stuff/;
    const isPicture = /^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|[\u200d\ufe0f\u20e3])+$/u;
    const emojis = new Map();
    function emojiPicture(font, size, text, ink) { // the emoji once with a shadow and with light from above left
        const key = font + '|' + text + '|' + ink; let e = emojis.get(key);
        if (e === undefined) {
            quiet++; e = null;
            try {
                const k = 2, w = Math.ceil(size * (1.3 * Math.min(4, Math.ceil(text.length / 2)) + 1.2)), h = Math.ceil(size * 2.2), one = newCanvas(w * k, h * k), g = one.getContext('2d');
                g.scale(k, k); g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink; g.fillText(text, w / 2, h / 2);
                g.globalCompositeOperation = 'source-atop'; const q = g.createLinearGradient(w / 2 - size * 0.35, h / 2 - size * 0.5, w / 2 + size * 0.35, h / 2 + size * 0.5); q.addColorStop(0, 'rgba(255,255,255,0.30)'); q.addColorStop(0.42, 'rgba(255,255,255,0)'); q.addColorStop(0.62, 'rgba(0,0,20,0)'); q.addColorStop(1, 'rgba(0,0,20,0.32)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
                const all = newCanvas(w * k, h * k), a = all.getContext('2d'); a.shadowColor = 'rgba(0,0,12,0.50)'; a.shadowBlur = size * 0.16 * k; a.shadowOffsetX = size * 0.05 * k; a.shadowOffsetY = size * 0.10 * k; a.drawImage(one, 0, 0);
                e = { all, w, h };
            } catch (_) { e = null; } finally { quiet--; }
            if (emojis.size > 360) emojis.clear();
            emojis.set(key, e);
        }
        return e;
    }

    function studio(ctx, canvas, id) {
        const raw = {}; for (const k of ['fill', 'fillRect', 'fillText', 'beginPath', 'moveTo', 'lineTo', 'arc', 'ellipse', 'rect', 'roundRect', 'closePath', 'quadraticCurveTo', 'bezierCurveTo', 'arcTo', 'drawImage', 'createLinearGradient', 'createRadialGradient', 'getTransform']) raw[k] = typeof ctx[k] === 'function' ? ctx[k].bind(ctx) : null;
        if (!raw.getTransform || !raw.fill) return;
        const only = ONLY_PLACE.test(id), wet = WET.test(id), sky = SKY.test(id), patterns = Object.create(null);
        let kind = 0, parts = 0, X0 = 0, Y0 = 0, X1 = 0, Y1 = 0, full = false; // the path so far: 1 = one circle, 2 = one box, 3 = something else
        let frame = -1, work = 0, lookAgain = 0, hidden = false;
        const reset = () => { kind = 0; parts = 0; X0 = Y0 = 1e9; X1 = Y1 = -1e9; full = false; };
        const grow = (x, y) => { if (x < X0) X0 = x; if (x > X1) X1 = x; if (y < Y0) Y0 = y; if (y > Y1) Y1 = y; };
        reset();
        ctx.beginPath = () => { reset(); raw.beginPath(); };
        ctx.moveTo = (x, y) => { if (parts) kind = 3; grow(x, y); raw.moveTo(x, y); };
        ctx.lineTo = (x, y) => { kind = 3; parts++; grow(x, y); raw.lineTo(x, y); };
        ctx.quadraticCurveTo = (a, b, x, y) => { kind = 3; parts++; grow(x, y); raw.quadraticCurveTo(a, b, x, y); };
        ctx.bezierCurveTo = (a, b, c, d, x, y) => { kind = 3; parts++; grow(x, y); raw.bezierCurveTo(a, b, c, d, x, y); };
        if (raw.arcTo) ctx.arcTo = (a, b, c, d, r) => { kind = 3; parts++; grow(a, b); raw.arcTo(a, b, c, d, r); };
        const round = (x, y, rx, ry, a, b) => { kind = parts === 0 && Math.abs(b - a) > 6.2 ? 1 : 3; parts++; grow(x - rx, y - ry); grow(x + rx, y + ry); };
        ctx.arc = (x, y, r, a, b, c) => { round(x, y, r, r, a, b); raw.arc(x, y, r, a, b, c); };
        ctx.ellipse = (x, y, rx, ry, turn, a, b, c) => { round(x, y, rx, ry, a, b); if (turn) kind = 3; raw.ellipse(x, y, rx, ry, turn, a, b, c); };
        ctx.rect = (x, y, w, h) => { kind = parts === 0 ? 2 : 3; parts++; grow(x, y); grow(x + w, y + h); raw.rect(x, y, w, h); };
        if (raw.roundRect) ctx.roundRect = (x, y, w, h, r) => { kind = parts === 0 ? 2 : 3; parts++; grow(x, y); grow(x + w, y + h); raw.roundRect(x, y, w, h, r); };
        // remember what colour a gradient has on the whole
        const watch = (q, round) => {
            if (!q || quiet) return q; const add = q.addColorStop, sum = [0, 0, 0, 0]; let n = 0, clear = 1;
            q.addColorStop = function (t, c) { add.call(q, t, c); const v = look(c); if (v) { n++; for (let i = 0; i < 3; i++) sum[i] += v[i]; clear = Math.min(clear, v[3]); const m = [sum[0] / n, sum[1] / n, sum[2] / n, clear]; m.push((m[0] * 0.3 + m[1] * 0.59 + m[2] * 0.11) / 255); m.push(true); try { q[round ? '__far' : '__look'] = m; } catch (_) {} } };
            return q;
        };
        ctx.createLinearGradient = (a, b, c, d) => watch(raw.createLinearGradient(a, b, c, d));
        ctx.createRadialGradient = (a, b, c, d, e, f) => watch(raw.createRadialGradient(a, b, c, d, e, f), true);

        const pattern = (name) => { if (patterns[name] === undefined) { const m = material(name); let p = null; try { p = m ? ctx.createPattern(m, 'repeat') : null; } catch (_) { p = null; } patterns[name] = p; } return patterns[name]; };
        function may() { // is light wanted for this drawing call?
            if (level === 0 || quiet || beat < 2 || (global.Look3D && global.Look3D.busy)) return false; // while the page loads, more than 100 hidden games draw their first picture
            if (beat >= lookAgain) { lookAgain = beat + 20; hidden = canvas.offsetWidth === 0; }
            if (hidden) return false;
            if (frame !== beat) { frame = beat; work = 0; }
            if (work > (level === 2 ? 950 : 420)) return false;
            return ctx.globalCompositeOperation === 'source-over' && ctx.globalAlpha > 0.72;
        }
        // paints something of ours and puts everything back as it was
        function extra(paint) {
            work++; allWork++;
            const style = ctx.fillStyle, blur = ctx.shadowBlur, col = ctx.shadowColor;
            if (blur) { ctx.shadowBlur = 0; ctx.shadowColor = 'rgba(0,0,0,0)'; }
            try { paint(); } catch (_) {}
            ctx.fillStyle = style; if (blur) { ctx.shadowBlur = blur; ctx.shadowColor = col; }
        }
        const covers = (x, y, w, h) => { const W = canvas.width, H = canvas.height, m = raw.getTransform(); if (Math.abs(m.b) > 0.02 || Math.abs(m.c) > 0.02) return null; const a = m.a * x + m.e, b = m.d * y + m.f, c = m.a * w, d = m.d * h; return { top: b / H, all: a <= 1 && b <= 1 && a + c >= W - 1 && b + d >= H - 1, share: Math.abs(c * d) / (W * H), k: Math.abs(m.a) }; };
        const veil = (x, y, w, h) => { const q = raw.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, 'rgba(255,255,255,0.13)'); q.addColorStop(0.35, 'rgba(255,255,255,0.02)'); q.addColorStop(1, 'rgba(0,0,16,0.24)'); return q; };
        const bevel = (x, y, w, h, pale) => { const q = raw.createLinearGradient(x, y, x + Math.min(w * 0.22, h * 0.3 * Math.min(1, h / w)), y + h), k = pale ? 0.35 : 1; q.addColorStop(0, `rgba(255,255,255,${0.36 * k})`); q.addColorStop(0.2, `rgba(255,255,255,${0.14 * k})`); q.addColorStop(0.55, `rgba(0,0,16,${0.02 * k})`); q.addColorStop(1, `rgba(0,0,20,${0.34 * k})`); return q; };
        const bigEnough = (w, h) => w > 6 && h > 6;
        // after the game has painted a shape: material on a big one, light on a small one. again() paints the same shape once more
        function dress(c, x, y, w, h, again, isRect, isBall, isPanel) {
            if (!bigEnough(w, h)) return;
            const s = covers(x, y, w, h), share = s ? s.share : (w * h) / (canvas.width * canvas.height);
            if (s && s.all) return backdrop(c);
            if (only) return;
            if (share > 0.045 || (share > 0.02 && Math.min(w, h) * (s ? s.k : 1) > 90 && !isPanel)) {
                if (level < 2) return;
                const card = c[4] > 0.72 && share < 0.4 && (isPanel || (c[4] > 0.86 && share < 0.16) || (isRect && w < canvas.width * 0.8)), wide = isRect && share > 0.02 && s && w * s.k > canvas.width * 0.9;
                if (card) { extra(() => { ctx.fillStyle = bevel(x, y, w, h, true); again(); }); return; } // paper stays clean
                const high = s ? s.top : 1, air = ((c[5] && !FLOOR.test(id)) || (c[2] > c[0] * 1.05 && c[2] > 90 && c[2] >= c[1] * 0.95)) && high < 0.3 && (wide || (isRect && share > 0.08 && w * s.k > canvas.width * 0.45 && c[2] > 90)) && (!wet || share < 0.35);
                extra(() => {
                    if (air) raw.drawImage(material('sky'), x, y, w, h); else if (c[4] > 0.05) { const p = pattern(materialFor(c, wet)); if (p) { ctx.fillStyle = p; const a = ctx.globalAlpha; ctx.globalAlpha = a * (c[4] < 0.16 ? 0.42 : c[4] < 0.3 ? 0.66 : 0.9); again(); ctx.globalAlpha = a; } }
                    if (isBall) raw.drawImage(softBall(), x, y, w, h); else if (!wide) { ctx.fillStyle = veil(x, y, w, h); again(); }
                });
                return;
            }
            if (c[4] < 0.045) return;
            if (isBall) { if (c[4] > 0.115) extra(() => raw.drawImage(ballLight(), x, y, w, h)); return; }
            extra(() => { if (isRect && c[4] < 0.8) { const a = ctx.globalAlpha; if (c[4] < 0.3) ctx.globalAlpha = a * 0.6; raw.drawImage(boxLight(), x, y, w, h); ctx.globalAlpha = a; } else { ctx.fillStyle = bevel(x, y, w, h, c[4] > 0.8); again(); } });
        }
        const softBall = () => once('softball', () => pixels(128, 128, (x, y) => { const u = (x + 0.5) / 64 - 1, v = (y + 0.5) / 64 - 1, r = Math.hypot(u, v); if (r > 0.995) return [0, 0, 0, 0]; const l = u * -0.4 + v * -0.6; return shade(l * 0.16 - Math.pow(r, 8) * 0.18); }));
        // the game has painted its whole background
        function backdrop(c) {
            const W = canvas.width, H = canvas.height, name = placeOf[id], dark = c[4] < 0.17, air = c[5] && (!wet || c[0] > c[2]) && !FLOOR.test(id); if (name === 'none') return;
            const over = (draw) => extra(() => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); try { draw(); } finally { ctx.restore(); } });
            if (dark) { const p = place(name || 'space', W, H); if (p) over(() => raw.drawImage(p, 0, 0, W, H)); return; }
            if (level < 2 || only) return;
            const blue = c[2] >= c[0] && c[2] > 110;
            if (air || (blue && !wet && sky)) { const m = material('sky'); if (m) over(() => { const go = (elapsedNow() * 0.006) % W; ctx.globalAlpha = blue ? 0.85 : 0.42; raw.drawImage(m, go - W, 0, W, H * 0.62); raw.drawImage(m, go, 0, W, H * 0.62); }); return; }
            const p = pattern(materialFor(c, wet)); if (p) over(() => { ctx.globalAlpha = 0.8; ctx.fillStyle = p; raw.fillRect(0, 0, W, H); });
        }
        ctx.fillRect = (x, y, w, h) => {
            raw.fillRect(x, y, w, h);
            if (!(w > 6 && h > 6) || !may()) return;
            const c = look(ctx.fillStyle); if (!c) { const far = ctx.fillStyle && ctx.fillStyle.__far, s = far && far[3] > 0.96 && covers(x, y, w, h); if (s && s.all) backdrop(far); return; } if (c[3] < 0.96) return;
            dress(c, x, y, w, h, () => raw.fillRect(x, y, w, h), true, false);
        };
        ctx.fill = (a, b) => {
            const plain = a === undefined || typeof a === 'string';
            if (!plain || !kind || !bigEnough(X1 - X0, Y1 - Y0) || !may()) return a === undefined ? raw.fill() : b === undefined ? raw.fill(a) : raw.fill(a, b);
            const c = look(ctx.fillStyle), x = X0, y = Y0, w = X1 - X0, h = Y1 - Y0;
            if (!c || c[3] < 0.96) return a === undefined ? raw.fill() : raw.fill(a);
            if (level === 2 && kind !== 3 && !only && c[4] > 0.10 && w > 12 && h > 12 && w * h < canvas.width * canvas.height * 0.03) extra(() => { const g = ctx.globalAlpha; ctx.globalAlpha = g * 0.75; raw.drawImage(softShadow(), x - w * 0.12, y - h * 0.02, w * 1.34, h * 1.34); ctx.globalAlpha = g; });
            const again = a === undefined ? raw.fill : () => raw.fill(a);
            again(); dress(c, x, y, w, h, again, false, kind === 1, kind === 2);
        };
        ctx.fillText = (text, x, y, max) => {
            const t = typeof text === 'string' ? text : String(text);
            if (max === undefined && t.length < 9 && !only && level > 0 && !quiet && t.charCodeAt(0) > 0x2000 && isPicture.test(t) && may()) {
                const c = look(ctx.fillStyle), font = ctx.font, size = parseFloat((/([\d.]+)px/.exec(font) || [0, 0])[1]);
                if (size >= 13 && size <= 170 && (!c || c[3] > 0.96) && !ctx.shadowBlur) {
                    const e = emojiPicture(font, size, t, typeof ctx.fillStyle === 'string' ? ctx.fillStyle : '#ffffff'), m = e && ctx.measureText(t);
                    if (e && m && m.width > 0) { // the middle of the picture goes where the middle of the text would be
                        const al = ctx.textAlign, ba = ctx.textBaseline, cx = al === 'center' ? x : al === 'right' || al === 'end' ? x - m.width / 2 : x + m.width / 2; let cy = y;
                        if (ba !== 'middle') { const up = m.actualBoundingBoxAscent, down = m.actualBoundingBoxDescent; ctx.textBaseline = 'middle'; const q = ctx.measureText(t); ctx.textBaseline = ba; if (![up, down, q.actualBoundingBoxAscent, q.actualBoundingBoxDescent].every(Number.isFinite)) return raw.fillText(t, x, y); cy = y + (down - up) / 2 - (q.actualBoundingBoxDescent - q.actualBoundingBoxAscent) / 2; }
                        work++; allWork++; raw.drawImage(e.all, cx - e.w / 2, cy - e.h / 2, e.w, e.h); return;
                    }
                }
            }
            return max === undefined ? raw.fillText(t, x, y) : raw.fillText(t, x, y, max);
        };
    }

    // ---------------------------------------------------------------- the clock: counts pictures and does less on a slow device
    let beat = 0, allWork = 0, last = 0, slow = 0, seen = 0;
    const elapsedNow = () => (global.performance && global.performance.now ? global.performance.now() : 0);
    function studioClock(now) {
        beat++;
        const dt = now - last; last = now;
        if (allWork > 40 && dt > 0 && dt < 400 && !document.hidden) { seen++; if (dt > 34) slow++; if (seen >= 150) { if (slow > 75 && level > 0) level--; seen = slow = 0; } }
        allWork = 0;
        global.requestAnimationFrame(studioClock);
    }
    if (typeof global.requestAnimationFrame === 'function') global.requestAnimationFrame(studioClock);

    const older = proto.getContext;
    proto.getContext = function (type, attrs) {
        const ctx = older.call(this, type, attrs);
        try {
            if (ctx && !quiet && type === '2d' && !ctx.__studio && level > 0) {
                const m = /^(?:canvas-(.+)|(gm[23]-canvas|cosmic-arena-canvas))$/.exec(this.id || '');
                if (m && !LEAVE.test(m[1] || m[2])) { Object.defineProperty(ctx, '__studio', { value: true }); studio(ctx, this, m[1] || m[2]); }
            }
        } catch (_) {}
        return ctx;
    };
    proto.__cubeStudio = true;
    global.CubeStudio = { version: 1, level: () => level, setLevel(n) { level = clamp(n | 0, 0, 2); try { global.localStorage.setItem('cube_studio_fx', level ? '1' : '0'); } catch (_) {} return level; }, places: Object.keys(PAINT), materials: Object.keys(MATERIAL), placeOf: (id) => placeOf[id] || 'space', _place: place, _material: material };
})(typeof window !== 'undefined' ? window : globalThis);
