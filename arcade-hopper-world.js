/* Cube Hopper: the real looking world
 * Trains, tree logs, river, rails, grass and road. The pictures were rendered from 3D models (media/hopper/*.webp: trains, river, ground).
 * The rules of the game stay in games.html; this file draws one picture of the world and makes the sounds of the trains.
 * HopperWorld.ready() is false until the pictures are there: then the game draws its simple shapes.
 */
(function (global) {
    'use strict';
    if (typeof document === 'undefined' || global.HopperWorld) return;
    const T = /*TABLE*/{"expcar":[0,0,604,210,294,173.2],"steam":[0,212,640,200,318,163.5],"diesel":[0,414,604,183,294,146.5],"exphead":[606,414,604,183,294,146.5],"coach":[0,599,604,183,294,146.5],"container0":[606,599,604,183,294,146.5],"container1":[0,784,604,183,294,146.5],"container2":[606,784,604,183,294,146.5],"tank0":[0,969,604,183,294,146.5],"tank1":[606,969,604,183,294,146.5],"boxcar0":[0,1154,604,183,294,146.5],"boxcar1":[606,1154,604,183,294,146.5],"coal0":[0,1339,604,183,294,146.5],"caboose":[606,1339,604,183,294,146.5],"post":[0,0,124,195,54,171.9],"log0":[126,0,592,171,288,126.9],"log1":[0,197,592,171,288,126.9],"log2":[594,197,592,171,288,126.9],"log3":[0,370,592,171,288,126.9],"arm":[594,370,304,24,44.0,12.0],"grass0":[0,0,768,115],"grass1":[0,117,768,115],"road":[0,234,768,115],"rail":[0,351,792,115],"water":[0,468,768,115],"glint":[0,585,768,115],"bankfar":[0,702,768,33],"banknear":[0,737,768,24],"kerb":[0,763,768,15],"foam0":[0,780,570,42],"foam1":[0,824,570,42]}/*END*/;
    const W = 640, H = 420, ROW = 44, PPU = 3, TILE = 256, X0 = -215, X1 = 855, SPAN = X1 - X0, SP = 2.4; // X0..X1 = the part of the world that can be seen at the top
    const DIR = 'media/hopper/', FILES = { trains: DIR + 'trains.webp?v=1', river: DIR + 'river.webp?v=1', ground: DIR + 'ground.webp?v=1' };
    const img = {}, strips = {};
    let state = 0, onReady = [];
    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), TAU = Math.PI * 2;
    const dice = (a, b) => { let t = (a * 374761393 + b * 668265263) | 0; t = Math.imul(t ^ (t >>> 13), 1274126177); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
    const newCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };

    // ---------------------------------------------------------------- pictures
    function load(done) {
        if (done) { if (state === 2) { done(); return; } onReady.push(done); }
        if (state || !T.diesel || typeof global.Image !== 'function') return;
        state = 1; let left = 0;
        for (const [name, src] of Object.entries(FILES)) {
            left++; let tries = 0; // a picture that does not come gets three more tries
            const get = () => {
                const im = new global.Image(); im.decoding = 'async';
                im.onload = () => { img[name] = im; if (!--left) { try { build(); state = 2; } catch (_) { state = 3; } if (state === 2) for (const f of onReady.splice(0)) f(); } };
                im.onerror = () => { if (++tries > 3) state = 3; else global.setTimeout(get, 1500 * tries); }; im.src = src;
            };
            get();
        }
    }
    // Long pictures of each lane, so that one lane needs only a few copies
    function build() {
        for (const n of ['grass0', 'grass1', 'road', 'rail', 'water', 'glint', 'bankfar', 'banknear', 'kerb']) {
            const [x, y, w, h] = T[n], tile = n === 'rail' ? 264 : TILE, hh = Math.max(8, Math.round(h * SP / PPU)), c = newCanvas((SPAN + tile) * SP, hh), g = c.getContext('2d');
            for (let u = 0; u < SPAN + tile; u += tile) g.drawImage(img.ground, x, y + 0.5, w - (n === 'rail' ? 0 : 0.5), h - 1, u * SP, 0, tile * SP + 0.6, hh);
            strips[n] = { c, tile, h: hh };
        }
        const puff = newCanvas(64, 64), p = puff.getContext('2d'), q = p.createRadialGradient(32, 32, 2, 32, 32, 31);
        q.addColorStop(0, 'rgba(255,255,255,0.85)'); q.addColorStop(0.45, 'rgba(250,250,252,0.45)'); q.addColorStop(1, 'rgba(240,242,246,0)'); p.fillStyle = q; p.fillRect(0, 0, 64, 64); strips.puff = puff;
        const dark = newCanvas(64, 64), d = dark.getContext('2d'), e = d.createRadialGradient(32, 32, 2, 32, 32, 31);
        e.addColorStop(0, 'rgba(70,72,78,0.62)'); e.addColorStop(0.5, 'rgba(96,98,104,0.30)'); e.addColorStop(1, 'rgba(120,122,128,0)'); d.fillStyle = e; d.fillRect(0, 0, 64, 64); strips.dark = dark;
        const red = newCanvas(64, 64), r = red.getContext('2d'), f = r.createRadialGradient(32, 32, 1, 32, 32, 31);
        f.addColorStop(0, 'rgba(255,236,220,1)'); f.addColorStop(0.16, 'rgba(255,70,60,0.95)'); f.addColorStop(0.42, 'rgba(255,30,40,0.40)'); f.addColorStop(1, 'rgba(255,20,30,0)'); r.fillStyle = f; r.fillRect(0, 0, 64, 64); strips.red = red;
        const warm = newCanvas(64, 64), a = warm.getContext('2d'), b = a.createRadialGradient(32, 32, 1, 32, 32, 31);
        b.addColorStop(0, 'rgba(255,252,235,1)'); b.addColorStop(0.2, 'rgba(255,240,190,0.75)'); b.addColorStop(1, 'rgba(255,225,150,0)'); a.fillStyle = b; a.fillRect(0, 0, 64, 64); strips.warm = warm;
    }

    // ---------------------------------------------------------------- trains
    // Every train: its wagons from the front to the back (a minus turns the wagon round), speed, sound
    const TRAINS = [
        { name: 'freight', cars: ['diesel', 'container0', 'tank0', 'coal0', 'boxcar0', 'container1', 'caboose'], speed: 9.6, smoke: 'dark', stack: [-20, 42], horn: 'horn' },
        { name: 'express', cars: ['exphead', 'expcar', 'expcar', 'expcar', '-exphead'], speed: 15.5, horn: 'high' },
        { name: 'steam', cars: ['steam', 'coach', 'coach', 'coach', 'coach'], speed: 8.2, smoke: 'puff', stack: [81, 53], horn: 'whistle' },
        { name: 'cargo', cars: ['diesel', 'boxcar1', 'container2', 'tank1', 'coal0', 'container0', 'caboose'], speed: 9.6, smoke: 'dark', stack: [-20, 42], horn: 'horn' }
    ];
    const HALF = { diesel: 91, steam: 99, exphead: 90, expcar: 90.5, coach: 78, caboose: 52 }, half = (n) => HALF[n.replace('-', '')] || 75;
    const LEAD = { steam: [100, 96], exphead: [90.5, 88.5] }; // back and front of an engine that is not even
    for (const t of TRAINS) t.length = t.cars.reduce((s, n) => s + half(n) * 2, 0);
    const trainOf = (lane) => TRAINS[(lane.trainKind || 0) % TRAINS.length];

    // ---------------------------------------------------------------- the camera
    const FLAT = { sx: 1, project: (x, y, z = 0) => ({ x, y: y - z * 0.82, s: 1 }) };
    let cam = FLAT, U = 1, ctx = null; // U = one unit of the models on the screen (times the size of the lane)
    function sprite(sheet, name, x, y, z, o = {}) {
        const t = T[name]; if (!t) return; const p = cam.project(x, y, z), k = p.s * U / PPU * (o.size || 1);
        if (o.flip || o.turn) { ctx.save(); ctx.translate(p.x, p.y); if (o.turn) ctx.rotate(o.turn); if (o.flip) ctx.scale(-1, 1); ctx.drawImage(img[sheet], t[0], t[1], t[2], t[3], -t[4] * k, -t[5] * k, t[2] * k, t[3] * k); ctx.restore(); }
        else ctx.drawImage(img[sheet], t[0], t[1], t[2], t[3], p.x - t[4] * k, p.y - t[5] * k, t[2] * k, t[3] * k);
    }
    // One lane of ground, cut in a few slices because things far away are smaller. y0 = far side, y1 = near side
    let pix = 1;
    const edge = (y) => Math.round(y * pix) / pix;
    function strip(name, y0, y1, shift, n, z = 0) {
        const s = strips[name], from = (((shift % s.tile) + s.tile) % s.tile) * SP; let a = cam.project(0, y0, z);
        for (let j = 0; j < n; j++) {
            const b = cam.project(0, y0 + (y1 - y0) * (j + 1) / n, z), top = edge(a.y), bot = edge(b.y);
            if (bot > 0 && top < H && bot > top) { const m = (a.s + b.s) / 2 * (cam.sx || 1); ctx.drawImage(s.c, from, s.h * j / n, SPAN * SP, s.h / n, W / 2 + (X0 - W / 2) * m, top, SPAN * m, bot - top); }
            a = b;
        }
    }
    // Something flat that stands or lies along a lane: picture height in units
    function rim(name, y, units, up, shift) {
        const s = strips[name], from = (((shift % s.tile) + s.tile) % s.tile) * SP, p = cam.project(0, y, 0), m = p.s * (cam.sx || 1), h = units * p.s * U;
        ctx.drawImage(s.c, from, 0, SPAN * SP, s.h, W / 2 + (X0 - W / 2) * m, edge(p.y - (up ? h : 0)), SPAN * m, h);
    }
    function band(y0, y1, x0, x1, fill) { const a = cam.project(x0, y0), b = cam.project(x1, y0), c = cam.project(x1, y1), d = cam.project(x0, y1); ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill(); }

    // ---------------------------------------------------------------- smoke, leaves
    const puffs = []; let lastFrame = 0;
    function smoke(kind, row, x, z, vx, big) { if (puffs.length < 90) puffs.push({ kind, row, x, z, vx, vz: 0.9 + Math.random() * 0.7, r: 5 * big, grow: 0.42 * big, life: 1, fade: 0.011 + Math.random() * 0.006 }); }
    function drawPuffs(row, camRow, base, step) {
        for (let i = puffs.length - 1; i >= 0; i--) {
            const p = puffs[i]; if (p.row !== row) continue;
            if (step) { p.x += p.vx * step; p.vx *= 0.95; p.z += p.vz * step; p.vz *= 0.985; p.r += p.grow * step; p.life -= p.fade * step; }
            if (p.life <= 0) { puffs.splice(i, 1); continue; }
            const q = cam.project(p.x, base - (row - camRow) * ROW, p.z), r = p.r * q.s * U; ctx.globalAlpha = Math.min(1, p.life * 1.25) * 0.9; ctx.drawImage(strips[p.kind], q.x - r, q.y - r, r * 2, r * 2);
        }
        ctx.globalAlpha = 1;
    }

    // ---------------------------------------------------------------- the picture
    const GRASS = { kind: 'safe', trees: [], cars: [], logs: [], coinCol: -1, powerup: null, out: true };
    const HEIGHT = { safe: 0, road: 0, train: 1.5, river: 15.5 };
    let heroZ = 0;
    // S: { flat, cam, camRow, frame, active, laneAt(row), player: {x, row}, lift, hero(ctx, x, y, scale, groundY), shield, prop (CubeProps), cols, colW, sparks }
    function draw(c, S) {
        ctx = c; cam = S.flat ? FLAT : S.cam; if (!S.flat && !cam.sx) cam.sx = cam.scaleX || 0.9; U = cam.sx || 1; pix = S.pixels || 1;
        const step = S.frame === lastFrame ? 0 : clamp(S.frame - lastFrame, 0, 3); lastFrame = S.frame;
        const base = H - 56, camRow = S.camRow, first = Math.floor(camRow) - 2, last = Math.floor(camRow) + (S.flat ? 10 : 15), yOf = (r) => base - (r - camRow) * ROW, laneAt = (r) => (r < 0 ? GRASS : S.laneAt(r));
        ctx.imageSmoothingEnabled = true; ctx.fillStyle = '#3f6a2c'; ctx.fillRect(0, 0, W, H);
        // 1. the ground
        for (let r = last; r >= first; r--) {
            const l = laneAt(r), y = yOf(r), y0 = y - ROW / 2, y1 = y + ROW / 2, shift = dice(r, 3) * 256, far = laneAt(r + 1), near = laneAt(r - 1);
            if (l.kind === 'safe') { strip(r & 1 ? 'grass1' : 'grass0', y0, y1, shift, 4); if (r & 1) band(y0, y1, X0, X1, 'rgba(12,40,8,0.10)'); }
            else if (l.kind === 'river') {
                l.flow = (l.flow || dice(r, 9) * 256) - (l.speed || 0) * step; strip('water', y0, y1, l.flow, 4); ctx.globalAlpha = 0.55; strip('glint', y0, y1, l.flow * 1.35 + S.frame * 0.12, 3); ctx.globalAlpha = 1;
                if (far.kind !== 'river') { band(y0, y0 + 17, X0, X1, 'rgba(4,22,30,0.28)'); rim('bankfar', y0, 11, false, shift); }
                if (near.kind !== 'river') rim('banknear', y1, 7, true, shift + 90);
            } else if (l.kind === 'train') { strip('rail', y0, y1, shift, 7); if (l.trainWarn > 0 || l.trainActive) band(y0 + 9, y1 - 9, X0, X1, `rgba(255,40,40,${S.frame % 22 < 11 ? 0.10 : 0.03})`); }
            else {
                strip('road', y0, y1, shift, 4);
                if (far.kind === 'road') { for (let x = X0 + (r % 2) * 26; x < X1; x += 52) band(y0 - 1, y0 + 1, x, x + 26, 'rgba(238,238,226,0.72)'); }
                else { band(y0 + 6, y0 + 7.8, X0, X1, 'rgba(238,238,226,0.70)'); if (far.kind === 'safe') rim('kerb', y0, 4.4, false, shift); }
                if (near.kind !== 'road') { band(y1 - 6.4, y1 - 4.6, X0, X1, 'rgba(238,238,226,0.70)'); if (near.kind === 'safe') rim('kerb', y1, 2.6, true, shift); }
                if (l.policeLane && (l.policeWarn > 0 || l.policeActive)) { const f = Math.floor(S.frame / 6) % 2; band(y0, y1, X0, W / 2, f ? 'rgba(255,40,60,0.26)' : 'rgba(50,120,255,0.26)'); band(y0, y1, W / 2, X1, f ? 'rgba(50,120,255,0.26)' : 'rgba(255,40,60,0.26)'); }
            }
        }
        // 2. everything that stands on the ground, from far to near
        const P = S.player, Prop = S.prop, py = base - (P.row - camRow) * ROW; let heroDone = false;
        const pr = Math.round(P.row), want = HEIGHT[laneAt(pr).kind] || 0; heroZ += (want - heroZ) * (step ? 0.34 : 1);
        const hero = () => { heroDone = true; const sink = P.log ? (P.log.dip || 0) : 0, g = cam.project(P.x, py, heroZ - sink), a = cam.project(P.x, py, heroZ - sink + S.lift); S.hero(ctx, a.x, a.y, a.s, g.x, g.y); };
        for (let r = last; r >= first; r--) {
            const l = laneAt(r), y = yOf(r), py0 = cam.project(0, y, 0); if (py0.y < -70 || py0.y > H + 60) { if (!heroDone && r <= pr) hero(); continue; }
            if (l.kind === 'river') logs(l, y, r, S, step);
            if (l.kind === 'train') posts(l, y, r, S);
            if (l.kind === 'safe') {
                for (let k = -5; k < S.cols + 5; k++) { // trees: the ones in the way and the wood beside the field
                    const inside = k >= 0 && k < S.cols; if (inside ? !l.trees.includes(k) : dice(r * 31 + 7, k) > (k === -1 || k === S.cols ? 0.62 : 0.8)) continue;
                    const v = dice(r, k + 40), x = (k + 0.5) * S.colW + (inside ? 0 : (v - 0.5) * 34), yy = y + (inside ? 2 : (dice(k, r) - 0.5) * 14), what = !inside && v > 0.72 ? 'bushes' : (r + k) % 3 ? 'tree' : 'pine', q = cam.project(x, yy, 0), s = (what === 'bushes' ? 46 : inside ? 66 : 62 + v * 26) * q.s; if (q.x < -s || q.x > W + s) continue;
                    ctx.fillStyle = 'rgba(8,24,6,0.30)'; ctx.beginPath(); ctx.ellipse(q.x + s * 0.10, q.y + s * 0.01, s * 0.40, s * 0.12, 0, 0, TAU); ctx.fill(); if (Prop) Prop.draw(ctx, what, q.x, q.y - s * (what === 'bushes' ? 0.26 : 0.43), s);
                }
            }
            if (l.coinCol >= 0 && Prop) { const x = (l.coinCol + 0.5) * S.colW, g = cam.project(x, y, 0), a = cam.project(x, y, 15 + Math.sin(S.frame * 0.09 + r) * 2.6); ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(g.x, g.y, 9 * g.s, 3.4 * g.s, 0, 0, TAU); ctx.fill(); Prop.draw(ctx, 'coin', a.x, a.y, 25 * a.s, { sx: Math.cos(S.frame * 0.07 + r) * 0.45 + 0.55 }); }
            if (l.powerup) S.power(ctx, l.powerup.type, cam.project((l.powerup.col + 0.5) * S.colW, y, 0), cam.project((l.powerup.col + 0.5) * S.colW, y, 16 + Math.sin(S.frame * 0.1 + r) * 2.4));
            if (l.cars) for (const car of l.cars) { const a = cam.project(car.x, y + 9, 0), b = cam.project(car.x + car.w, y + 9, 0), wd = b.x - a.x, big = car.style === 'truck', ht = (big ? 47 : 36) * a.s; if (b.x < -20 || a.x > W + 20) continue; ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.beginPath(); ctx.ellipse((a.x + b.x) / 2 + 2, a.y + 1, wd * 0.52, 5.6 * a.s, 0, 0, TAU); ctx.fill(); if (Prop) Prop.fit(ctx, big ? 'truck' : 'carside', (a.x + b.x) / 2, a.y - ht / 2 + 2, wd, ht, { colors: [car.color, '#eef2f8'], flip: l.speed < 0 }); }
            if (l.policeActive) police(l, y, S);
            if (l.kind === 'train' && l.trainActive) train(l, y, r, S, step);
            if (l.kind === 'train') { drawPuffs(r, camRow, base, step); gates(l, y, S, step); }
            if (!heroDone && r <= pr) hero();
        }
        if (!heroDone) hero();
        for (const s of S.sparks) { const q = cam.project(s.x, s.y, 14), k = Math.max(1.4, 2.8 * q.s * Math.min(1, s.life / 9)); ctx.fillStyle = s.color; ctx.beginPath(); ctx.arc(q.x, q.y, k, 0, TAU); ctx.fill(); }
        // 3. air and light
        if (!S.flat) { const g = ctx.createLinearGradient(0, 0, 0, 130); g.addColorStop(0, 'rgba(206,228,246,0.62)'); g.addColorStop(0.45, 'rgba(206,228,246,0.22)'); g.addColorStop(1, 'rgba(206,228,246,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 130); }
    }
    // Tree logs: they swim up and down, turn a bit, go down when you land on them
    function logs(l, y, r, S, step) {
        for (let i = 0; i < l.logs.length; i++) {
            const g = l.logs[i]; if (g.look === undefined) { g.look = Math.floor(dice(r * 7 + 1, i) * 4); g.t0 = dice(r, i + 70) * 6; g.dip = 0; g.dv = 0; }
            const on = S.player.log === g; if (step) { g.dv += ((on ? 3.2 : 0) - g.dip) * 0.10 * step; g.dv *= 0.84; g.dip += g.dv * step; }
            const x = g.x + g.w / 2, p = cam.project(x, y, 0), hw = 100 * p.s * U; if (p.x < -hw || p.x > W + hw) continue;
            const t = S.frame * 0.043 + g.t0, z = Math.sin(t) * 1.0 - g.dip, turn = Math.sin(t * 0.7 + 1) * 0.007, n = 'log' + g.look, s = p.s * U, f = T['foam' + (Math.floor(S.frame / 26 + i) % 2)], wide = 194 * (1 + 0.012 * Math.sin(t * 1.6)) * s, high = 25 * s;
            ctx.fillStyle = 'rgba(3,20,28,0.34)'; ctx.beginPath(); ctx.ellipse(p.x + 3 * s, p.y + 6 * s, 90 * s, 9 * s, 0, 0, TAU); ctx.fill();
            // mirror picture in the water
            const m = T[n], k = s / PPU, low = p.y + 9.5 * s; ctx.save(); ctx.beginPath(); ctx.rect(0, low, W, 13 * s); ctx.clip(); ctx.globalAlpha = 0.20; ctx.translate(p.x, low); ctx.scale(1, -0.6); ctx.drawImage(img.river, m[0], m[1], m[2], m[3], -m[4] * k, -(m[5] * k + 9.5 * s), m[2] * k, m[3] * k); ctx.restore();
            ctx.globalAlpha = 0.80; ctx.drawImage(img.ground, f[0], f[1], f[2], f[3], p.x - wide / 2, p.y - high * 0.46, wide, high); ctx.globalAlpha = 1;
            sprite('river', n, x, y, z, { turn });
            ctx.globalAlpha = 0.62; ctx.drawImage(img.ground, f[0], f[1] + f[3] * 0.56, f[2], f[3] * 0.44, p.x - wide * 0.49, p.y + 5.2 * s, wide * 0.98, high * 0.36); ctx.globalAlpha = 1;
            if (on && g.dv > 0.10) { ctx.strokeStyle = 'rgba(236,248,255,0.55)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, wide * (0.5 + g.dip * 0.02), high * (0.55 + g.dip * 0.06), 0, 0, TAU); ctx.stroke(); }
        }
    }
    // Crossing: posts behind the track, gates before it
    function posts(l, y, r, S) {
        const alarm = l.trainWarn > 0 || l.trainActive, blink = S.frame % 30 < 15;
        for (const s of [-1, 1]) {
            const x = s < 0 ? 9 : W - 9, yy = y - 17; sprite('river', 'post', x, yy, 0, { flip: s > 0, size: 0.94 });
            if (alarm) { ctx.globalCompositeOperation = 'lighter'; const q = cam.project(x + (blink ? -7 : 7), yy, 0), k = q.s * U * 0.94, cy = q.y - 36 * 0.81 * k - 1.2 * k; ctx.drawImage(strips.red, q.x - 15 * k, cy - 15 * k, 30 * k, 30 * k); ctx.globalCompositeOperation = 'source-over'; }
        }
    }
    function gates(l, y, S, step) {
        const alarm = l.trainWarn > 0 || l.trainActive; l.gate = clamp((l.gate || 0) + (alarm ? 0.030 : -0.022) * step, 0, 1); const e = l.gate * l.gate * (3 - 2 * l.gate), up = (1 - e) * 1.36;
        for (const s of [-1, 1]) { const x = s < 0 ? 9 : W - 9; sprite('river', 'arm', x, y + 19, 13, { flip: s > 0, turn: s * up, size: 0.86 }); const q = cam.project(x, y + 19, 0), k = q.s * U; ctx.fillStyle = '#5b626d'; ctx.fillRect(q.x - 2.2 * k, q.y - 13 * k, 4.4 * k, 13.5 * k); ctx.fillStyle = '#8b939f'; ctx.fillRect(q.x - 2.2 * k, q.y - 13 * k, 1.5 * k, 13.5 * k); }
    }
    function police(l, y, S) {
        const a = cam.project(l.policeX, y + 9, 0), b = cam.project(l.policeX + 78, y + 9, 0), ht = 36 * a.s, mx = (a.x + b.x) / 2, flip = Math.floor(S.frame / 3) % 2 === 0;
        ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.beginPath(); ctx.ellipse(mx, a.y + 1, (b.x - a.x) * 0.52, 5.6 * a.s, 0, 0, TAU); ctx.fill();
        if (S.prop) S.prop.fit(ctx, 'carside', mx, a.y - ht / 2 + 2, b.x - a.x, ht, { colors: ['#22345c'], flip: l.policeDir < 0 });
        for (const s of [-1, 1]) { ctx.fillStyle = (s > 0) === flip ? '#ff3b4e' : '#38bdf8'; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 14; ctx.fillRect(mx + (s < 0 ? -9 : 1) * a.s, a.y - ht - 2 * a.s, 8 * a.s, 5 * a.s); } ctx.shadowBlur = 0;
    }
    function train(l, y, r, S, step) {
        const t = trainOf(l), d = l.trainDir > 0 ? 1 : -1, shake = Math.sin(S.frame * 1.9) * 0.25; let front = d > 0 ? l.trainX + t.length : l.trainX; const list = [];
        for (let i = 0; i < t.cars.length; i++) { const n = t.cars[i], back = n[0] === '-', name = back ? n.slice(1) : n, hl = half(n), mid = front - d * hl; front -= d * hl * 2; list.push([name, mid, (d < 0) !== back, i]); }
        // the light of the lamps on the track
        const nose = d > 0 ? l.trainX + t.length : l.trainX, e = cam.project(nose + d * 6, y, 16), far = cam.project(nose + d * 150, y, 0), g = ctx.createLinearGradient(e.x, 0, far.x, 0); g.addColorStop(0, 'rgba(255,244,200,0.42)'); g.addColorStop(1, 'rgba(255,244,200,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(e.x, e.y - 3 * e.s); ctx.lineTo(far.x, far.y - 34 * e.s); ctx.lineTo(far.x, far.y + 12 * e.s); ctx.lineTo(e.x, e.y + 5 * e.s); ctx.closePath(); ctx.fill();
        if (d > 0) list.reverse(); // the shadow of a wagon must lie under the next one
        for (const [name, mid, flip, i] of list) {
            const off = LEAD[name] ? (LEAD[name][0] - LEAD[name][1]) / 2 * (flip ? -1 : 1) : 0, p = cam.project(mid, y, 0); if (p.x < -170 || p.x > W + 170) continue;
            sprite('trains', name, mid + off, y, 0.3 + (i ? shake * (i % 2 ? 1 : -1) : shake * 0.5), { flip });
        }
        ctx.globalCompositeOperation = 'lighter'; const q = 15 * e.s; ctx.drawImage(strips.warm, e.x - q, e.y - q, q * 2, q * 2); ctx.globalCompositeOperation = 'source-over';
        if (t.smoke && step) { const sx = nose - d * (half(t.cars[0]) - t.stack[0] * 1); l.puffT = (l.puffT || 0) + step; const every = t.smoke === 'puff' ? 3 : 4; if (l.puffT >= every && sx > X0 && sx < X1) { l.puffT = 0; smoke(t.smoke, r, sx, t.stack[1], d * t.speed * 0.45, t.smoke === 'puff' ? 1.7 : 1); } }
    }

    // ---------------------------------------------------------------- sounds of the trains
    const tone = (a, type, f, t, len, vol, to) => { const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.linearRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.05, len * 0.2)); g.gain.setValueAtTime(vol, t + len * 0.75); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + len + 0.02); return o; };
    function noise(a, t, len, vol, freq, type = 'lowpass') { const n = Math.floor(a.sampleRate * len), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + len * 0.25); g.gain.linearRampToValueAtTime(vol * 0.9, t + len * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + len); s.connect(f); f.connect(g); g.connect(a.destination); s.start(t); s.stop(t + len); }
    function sound(a, what, lane) {
        if (!a || !a.createOscillator) return;
        try {
            const t = a.currentTime + 0.01;
            if (what === 'bell') { for (let k = 0; k < 6; k++) for (const [f, v] of [[1244, 0.06], [1866, 0.03], [2960, 0.012]]) { const o = a.createOscillator(), g = a.createGain(), at = t + k * 0.29; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.0005, at + 0.27); o.connect(g); g.connect(a.destination); o.start(at); o.stop(at + 0.28); } return; }
            if (what === 'splash') { noise(a, t, 0.5, 0.22, 1500, 'bandpass'); tone(a, 'sine', 320, t, 0.22, 0.10, 90); return; }
            if (what === 'wood') { tone(a, 'triangle', 190, t, 0.09, 0.16, 120); noise(a, t, 0.06, 0.08, 900); return; }
            const T0 = trainOf(lane || {}), len = Math.min(4.2, (T0.length + 700) / T0.speed / 60);
            if (T0.horn === 'whistle') { for (const f of [698, 880, 1047]) { tone(a, 'triangle', f * 0.97, t, 0.34, 0.05, f); tone(a, 'triangle', f, t + 0.46, 0.85, 0.055, f * 0.985); } noise(a, t, 1.3, 0.03, 2600, 'highpass'); for (let k = 0; k * 0.24 < len; k++) noise(a, t + 0.3 + k * 0.24, 0.17, 0.10, 620); }
            else if (T0.horn === 'high') { for (const f of [466, 554, 698]) tone(a, 'sawtooth', f, t, 0.7, 0.022); noise(a, t, len, 0.17, 760); }
            else { for (const f of [311, 370, 415, 494, 622]) { tone(a, 'sawtooth', f, t, 0.55, 0.022); tone(a, 'sawtooth', f, t + 0.7, 0.95, 0.022); } noise(a, t, len, 0.20, 190); for (let k = 0; k * 0.36 < len; k++) { tone(a, 'square', 95, t + 0.4 + k * 0.36, 0.05, 0.030, 60); tone(a, 'square', 85, t + 0.5 + k * 0.36, 0.05, 0.026, 55); } }
        } catch (_) { /* no sound on this device */ }
    }
    global.HopperWorld = { load, ready: () => state === 2, draw, sound, trains: TRAINS, trainOf, lengthOf: (lane) => trainOf(lane).length, X0, X1, reset() { puffs.length = 0; heroZ = 0; lastFrame = 0; }, _state: () => state };
})(typeof window !== 'undefined' ? window : globalThis);
