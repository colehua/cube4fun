// =============================================================================
// 👾 GOBBLOX ESCAPE: a 3D maze that is new every time. Find three golden cube keys, open the gate and get out before
// Gobblox, the hungry fur cube, gobbles you up. Four gadgets help: speed coil, jump coil, portal maker and balloon. For 1000 coins there is a gun: 15 hits and he is gone.
//   CubeGobblox.make(seed, level, hard) -> a maze · CubeGobblox.step(S, dt, input) -> one moment of the game (no pictures needed)
// =============================================================================
(function (global) {
    'use strict';
    const M = global.Mini3D, TAU = Math.PI * 2, { sin, cos, abs, min, max, floor, hypot } = Math, clamp = (v, a, b) => max(a, min(b, v));
    const CELL = 3, HIGH = 3.4, R = 0.4, EYE = 1.55, TOP = 26, DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const MODES = [{ name: '😊 Easy', hearts: 5, speed: 3.1, up: 8, twin: 99, coins: 1 }, { name: '😎 Normal', hearts: 3, speed: 4.1, up: 5, twin: 6, coins: 1.5 }, { name: '🔥 Hard', hearts: 3, speed: 5.0, up: 4, twin: 3, coins: 2 }];
    const TOOLS = [['🌀', 'Speed coil', 'Run very fast while it has energy'], ['🦘', 'Jump coil', 'Jump on top of the walls'], ['🚪', 'Portal maker', 'Aim at a wall and use it, two times'], ['🎈', 'Balloon', 'Fly up and see the whole maze. Then you fall down!'], ['🔫', 'Cube gun', '15 hits and Gobblox is gone']], GUN = 1000, LIFE = 15;

    // ---------- The maze ----------
    const dice = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const at = (i) => (i + 0.5) * CELL, cellOf = (v) => floor(v / CELL);
    function field(S, i, j) { // the number of steps from every open cell to (i, j)
        const n = S.n, d = new Int16Array(n * n).fill(-1), q = [j * n + i]; d[q[0]] = 0;
        for (let k = 0; k < q.length; k++) { const c = q[k], x = c % n, y = (c - x) / n; for (const [a, b] of DIRS) { const u = x + a, v = y + b, e = v * n + u; if (u >= 0 && v >= 0 && u < n && v < n && !S.g[e] && d[e] < 0) { d[e] = d[c] + 1; q.push(e); } } }
        return d;
    }
    function make(seed, level = 1, hard = 1) {
        const r = dice(seed), n = 13 + 2 * min(8, level), g = new Uint8Array(n * n).fill(1), pick = (a) => a[floor(r() * a.length)], S = { seed, level, hard, n, g, theme: (level - 1 + (seed % 5)) % 5 };
        const go = [[1, 1]]; g[n + 1] = 0; // long ways first
        while (go.length) { const [x, y] = go[go.length - 1], o = DIRS.filter(([a, b]) => x + a * 2 > 0 && y + b * 2 > 0 && x + a * 2 < n - 1 && y + b * 2 < n - 1 && g[(y + b * 2) * n + x + a * 2]); if (!o.length) { go.pop(); continue; } const [a, b] = pick(o); g[(y + b) * n + x + a] = 0; g[(y + b * 2) * n + x + a * 2] = 0; go.push([x + a * 2, y + b * 2]); }
        for (let y = 1; y < n - 1; y += 2) for (let x = 1; x < n - 1; x += 2) { // no dead ends: there is always a way to run
            const shut = DIRS.filter(([a, b]) => g[(y + b) * n + x + a]); if (shut.length < 3) continue; const o = shut.filter(([a, b]) => x + a * 2 > 0 && y + b * 2 > 0 && x + a * 2 < n - 1 && y + b * 2 < n - 1); if (o.length) { const [a, b] = pick(o); g[(y + b) * n + x + a] = 0; }
        }
        for (let k = 0; k < 1 + floor(n / 9); k++) { const x = 1 + 2 * floor(r() * (n - 3) / 2), y = 1 + 2 * floor(r() * (n - 3) / 2); for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) if (x + a < n - 1 && y + b < n - 1) g[(y + b) * n + x + a] = 0; }
        const open = []; for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) if (!g[y * n + x]) open.push([x, y]);
        S.start = [1 + 2 * floor(r() * (n - 1) / 2), n - 2]; const from = field(S, ...S.start), far = Math.max(...from), good = [];
        const spread = (list, count, gap) => { const out = [], used = good; for (let t = 0; out.length < count && t < 900; t++) { const c = pick(list), need = gap - floor(t / 90); if (used.every((u) => abs(u[0] - c[0]) + abs(u[1] - c[1]) >= max(1, need))) { out.push(c); used.push(c); } } return out; };
        good.push(S.start); S.keys = spread(open.filter(([x, y]) => from[y * n + x] > far * 0.3), 3, floor(n * 0.6)).map(([x, y]) => ({ x: at(x), z: at(y), got: false }));
        const top = []; for (let x = 1; x < n - 1; x++) if (!g[n + x]) top.push(x); S.gate = [pick(top), 0]; S.stars = spread(open, 12, 5).map(([x, y]) => ({ x: at(x), z: at(y), got: false }));
        const den = open.filter(([x, y]) => from[y * n + x] > far * 0.6); S.den = den.length ? den : open; S.open = open;
        const m = MODES[hard]; S.mode = m; S.hearts = m.hearts; S.time = 0; S.got = 0; S.balloons = 3; S.portals = [null, null]; S.next = 0; S.safe = 3; S.done = false; S.over = false; S.fx = []; S.points = 0; S.seen = new Uint8Array(n * n);
        S.p = { x: at(S.start[0]), y: 0, z: at(S.start[1]), vx: 0, vy: 0, vz: 0, on: true, tool: 0, run: 1, hop: 1, fly: 0, cool: 0, dizzy: 0, high: 0, peak: 0 };
        S.mobs = []; for (let k = 0; k < (level >= m.twin ? 2 : 1); k++) { const [x, y] = pick(S.den); S.mobs.push({ x: at(x), y: 0, z: at(y), k, yaw: 0, hunt: 0, goal: null, gulp: 0, wait: 3 + k * 6, up: false, hop: 0, step: 0, hp: LIFE, hurt: 0 }); } S.bolts = []; S.gone = [];
        S.r = r; look(S); return S;
    }
    const wallAt = (S, i, j) => { if (i === S.gate[0] && j === 0) return S.got >= 3 ? 0 : 9; return i < 0 || j < 0 || i >= S.n || j >= S.n ? 9 : S.g[j * S.n + i] ? HIGH : 0; };
    const under = (S, x, z, q = R) => max(wallAt(S, cellOf(x - q), cellOf(z - q)), wallAt(S, cellOf(x + q), cellOf(z - q)), wallAt(S, cellOf(x - q), cellOf(z + q)), wallAt(S, cellOf(x + q), cellOf(z + q)));
    function look(S) { // the small map remembers what you saw
        const { p, n } = S, i = cellOf(p.x), j = cellOf(p.z), q = p.y > 12 ? 99 : p.y > 2 ? 4 : 1; for (let b = max(0, j - q); b <= min(n - 1, j + q); b++) for (let a = max(0, i - q); a <= min(n - 1, i + q); a++) S.seen[b * n + a] = 1;
        if (q === 1) for (const [a, b] of DIRS) for (let k = 1; k < 9; k++) { const u = i + a * k, v = j + b * k; if (u < 0 || v < 0 || u >= n || v >= n) break; for (let w = -1; w < 2; w++) { const e = (v + (a ? w : 0)) * n + u + (b ? w : 0); if (e >= 0 && e < n * n) S.seen[e] = 1; } if (S.g[v * n + u]) break; }
    }
    function sees(S, m) { const { p } = S, d = hypot(p.x - m.x, p.z - m.z); if (d > 21) return false; if (p.y > 9) return false; if (p.y > HIGH - 0.5) return d < 15; for (let q = 0.5; q < d; q += 0.5) if (wallAt(S, cellOf(m.x + (p.x - m.x) * q / d), cellOf(m.z + (p.z - m.z) * q / d))) return false; return true; }

    // ---------- The gadgets ----------
    function shoot(S, yaw, pitch) { // a line from the eye to a wall: the portal goes on that side of the wall
        const { p } = S, d = [-sin(yaw) * cos(pitch), -sin(pitch), -cos(yaw) * cos(pitch)]; let i = cellOf(p.x), j = cellOf(p.z);
        for (let q = 0.05; q < 70; q += 0.05) {
            const x = p.x + d[0] * q, y = p.y + EYE + d[1] * q, z = p.z + d[2] * q, a = cellOf(x), b = cellOf(z); if (y < 0) return 'Aim at the side of a wall'; if (a < 0 || b < 0 || a >= S.n || b >= S.n) return 'Aim at a wall'; const h = wallAt(S, a, b);
            if (h && y < h) {
                if (a === S.gate[0] && b === 0) return 'Not on the gate'; let nx = i - a, nz = j - b; if (nx && nz) { if (!wallAt(S, a + nx, b)) nz = 0; else nx = 0; } if ((!nx && !nz) || wallAt(S, a + nx, b + nz)) return 'Aim at the side of a wall';
                const o = { i: a + nx, j: b + nz, nx, nz, x: at(a) + nx * CELL / 2, z: at(b) + nz * CELL / 2 }, twin = S.portals[1 - S.next]; if (twin && twin.x === o.x && twin.z === o.z) return 'Your other portal is here'; S.portals[S.next] = o; S.next = 1 - S.next; S.fx.push('portal'); return '';
            }
            i = a; j = b;
        }
        return 'Too far away';
    }
    function fire(S, yaw, pitch) { // the cube gun: a straight shot, walls stop it. Every hit takes one of his 15 lives
        const { p } = S; if (p.reload > 0) return ''; p.reload = 0.32; const d = [-sin(yaw) * cos(pitch), -sin(pitch), -cos(yaw) * cos(pitch)]; let hit = null, q = 0.4;
        for (; q < 45 && !hit; q += 0.08) { const x = p.x + d[0] * q, y = p.y + EYE + d[1] * q, z = p.z + d[2] * q; if (y < 0 || y < wallAt(S, cellOf(x), cellOf(z))) break; hit = S.mobs.find((m) => { const s = m.k ? 0.78 : 1; return hypot(x - m.x, z - m.z) < 0.92 * s && y > m.y - 0.1 && y < m.y + 1.95 * s; }) || null; }
        S.bolts.push({ from: [p.x, p.y + EYE, p.z], d, far: q, age: 0 }); S.fx.push('shot'); if (!hit) return ''; hit.hp--; hit.hurt = 0.25; hit.wait = max(hit.wait, 0.12); hit.hunt = max(hit.hunt, 3); S.last = hit;
        if (hit.hp > 0) S.fx.push('hit'); else { S.mobs = S.mobs.filter((m) => m !== hit); S.gone.push(hit); S.points += 150; S.fx.push('dead'); } return '';
    }
    function use(S, yaw, pitch) { // the gadget in your hand
        const { p } = S; if (S.done || S.over || p.dizzy > 0) return ''; if (p.tool === 4) return fire(S, yaw, pitch); if (p.tool === 2) return shoot(S, yaw, pitch); if (p.tool !== 3) return p.tool ? 'Press jump: you fly up on the walls' : 'Walk: you are fast now';
        if (p.fly > 0) { p.fly = 0; S.fx.push('pop'); return ''; } if (!S.balloons) return 'No more balloons in this maze'; S.balloons--; p.fly = 6; p.on = false; S.fx.push('balloon'); return '';
    }

    // ---------- One moment of the game. input: x, z = where to walk (0 to 1), jump ----------
    function step(S, dt, input) {
        if (S.done || S.over) return; const { p } = S; S.time += dt; S.safe = max(0, S.safe - dt); p.cool = max(0, p.cool - dt); p.dizzy = max(0, p.dizzy - dt);
        let sp = 4.8, ix = input.x || 0, iz = input.z || 0; const moving = hypot(ix, iz) > 0.12; if (p.dizzy > 0) { ix = iz = 0; }
        p.fast = p.tool === 0 && moving && p.run > 0 && !p.tired && p.fly <= 0; if (p.fast) { sp = 8.8; p.run -= dt / 6; if (p.run <= 0) { p.run = 0; p.tired = true; S.fx.push('tired'); } } else { p.run = min(1, p.run + dt / 8); if (p.run > 0.3) p.tired = false; } p.hop = min(1, p.hop + dt / 9); if (p.fly > 0) sp = 5.5;
        const k = min(1, dt * (p.on ? 14 : 5)); p.vx += (ix * sp - p.vx) * k; p.vz += (iz * sp - p.vz) * k;
        if (input.jump && p.on && !(p.dizzy > 0)) { const big = p.tool === 1 && p.hop >= 0.3; p.vy = big ? 13.4 : 6.6; if (big) p.hop -= 0.3; p.on = false; S.fx.push(big ? 'boing' : 'jump'); }
        if (p.fly > 0) { p.fly -= dt; p.vy += ((p.y < TOP ? 7.5 : 0) - p.vy) * min(1, dt * 4); if (p.fly <= 0) S.fx.push('pop'); } else p.vy = max(-24, p.vy - 20 * dt);
        const lo = 0.5, hi = S.n * CELL - 0.5, free = (x, z) => { const h = under(S, x, z); if (p.y >= h - 0.01) return true; if (h < 5 && p.y > h - 0.5 && p.vy < 3) { p.y = h; return true; } return false; };
        const nx = clamp(p.x + p.vx * dt, lo, hi); if (free(nx, p.z)) p.x = nx; else p.vx = 0; const nz = clamp(p.z + p.vz * dt, lo, hi); if (free(p.x, nz)) p.z = nz; else p.vz = 0;
        p.y += p.vy * dt; p.peak = max(p.peak, p.y); const h = under(S, p.x, p.z); if (p.y <= h) { if (!p.on) { S.fx.push(p.peak - h > 9 ? 'crash' : 'land'); if (p.peak - h > 9) p.dizzy = 1; } p.y = h; p.vy = 0; p.on = true; p.peak = h; } else if (p.y > h + 0.05) p.on = false; else if (p.on) p.peak = h;
        p.high = p.y > HIGH - 0.6 && p.fly <= 0 ? p.high + dt : 0;
        if (p.y < 1.2 && p.cool <= 0 && S.portals[0] && S.portals[1]) for (let q = 0; q < 2; q++) { // step through a portal
            const o = S.portals[q], t = S.portals[1 - q], dx = p.x - o.x, dz = p.z - o.z; if (abs(dx * o.nx + dz * o.nz) < 0.62 && abs(dx * o.nz + dz * o.nx) < 0.85 && ix * o.nx + iz * o.nz < -0.1) { p.x = t.x + t.nx * 1.4; p.z = t.z + t.nz * 1.4; p.vx = t.nx * 3; p.vz = t.nz * 3; p.cool = 0.7; S.turn = Math.atan2(-t.nx, -t.nz); for (const m of S.mobs) m.hunt = min(m.hunt, 0.8); S.fx.push('warp'); break; }
        }
        for (const o of S.keys) if (!o.got && p.y < 2 && hypot(o.x - p.x, o.z - p.z) < 1.25) { o.got = true; S.got++; S.points += 100; S.fx.push(S.got >= 3 ? 'gate' : 'key'); }
        for (const o of S.stars) if (!o.got && p.y < 2 && hypot(o.x - p.x, o.z - p.z) < 1.15) { o.got = true; S.points += 10; S.fx.push('star'); }
        look(S); if (S.got >= 3 && cellOf(p.x) === S.gate[0] && p.z < CELL * 0.8 && p.y < 2) { S.done = true; S.points += 300 + S.hearts * 50; S.fx.push('win'); return; }
        p.reload = max(0, (p.reload || 0) - dt); for (const o of S.bolts) o.age += dt; if (S.bolts.length) S.bolts = S.bolts.filter((o) => o.age < 0.16);
        for (const m of S.mobs) { m.hurt = max(0, m.hurt - dt); mob(S, m, dt); if (S.over) return; }
    }
    function mob(S, m, dt) {
        const { p, n } = S, sp = (S.mode.speed + min(0.6, S.level * 0.05)) * (m.k ? 0.88 : 1); m.gulp = max(0, m.gulp - dt); if (m.wait > 0) { m.wait -= dt; m.moving = false; return; }
        let i = cellOf(m.x), j = cellOf(m.z); const pi = cellOf(p.x), pj = cellOf(p.z), d = hypot(p.x - m.x, p.z - m.z), eye = S.safe <= 0 && sees(S, m); if (eye) { if (m.hunt <= 0) S.fx.push('roar'); m.hunt = 5; } else m.hunt = max(0, m.hunt - dt);
        let tx, tz; if (!m.up && p.high > S.mode.up && d < 24) { m.up = true; S.fx.push('climb'); } // nobody may stay on the walls for ever
        if (m.up && p.high <= 0 && p.fly <= 0 && !wallAt(S, i, j)) { m.up = false; m.goal = null; }
        if (m.up) { if (p.high > 0) { tx = p.x; tz = p.z; m.hunt = 2; } else { let b = null, best = 1e9; for (const [x, y] of S.open) { const q = hypot(at(x) - m.x, at(y) - m.z); if (q < best) { best = q; b = [x, y]; } } tx = at(b[0]); tz = at(b[1]); } }
        else {
            const same = i === pi && j === pj && p.y < 2; if (same && S.safe <= 0) { tx = p.x; tz = p.z; } else {
                let f = null; if (m.hunt > 0 && !wallAt(S, pi, pj) && pj > 0 && S.safe <= 0) { const key = pj * n + pi; if (m.key !== key) { m.key = key; m.f = field(S, pi, pj); } f = m.f; m.goal = null; }
                else { m.key = -1; if (!m.goal || (i === m.goal[0] && j === m.goal[1])) { const near = S.open.filter(([x, y]) => abs(x - pi) + abs(y - pj) < n * 0.45); const list = S.r() < 0.6 && near.length ? near : S.open; m.goal = list[floor(S.r() * list.length)]; m.f = field(S, ...m.goal); } f = m.f; }
                if (m.to && abs(m.x - at(m.to[0])) + abs(m.z - at(m.to[1])) > 0.12 && abs(m.to[0] - i) + abs(m.to[1] - j) < 2 && !S.g[m.to[1] * n + m.to[0]]) { tx = at(m.to[0]); tz = at(m.to[1]); } else { let b = [i, j], v = f[j * n + i]; for (const [a, c] of DIRS) { const e = (j + c) * n + i + a; if (f[e] >= 0 && (v < 0 || f[e] < v)) { v = f[e]; b = [i + a, j + c]; } } m.to = b; tx = at(b[0]); tz = at(b[1]); }
            }
        }
        const dx = tx - m.x, dz = tz - m.z, l = hypot(dx, dz), go = min(l, sp * (m.up ? 0.92 : m.hunt > 0 ? 1 : 0.72) * dt); m.moving = l > 0.02; if (l > 0.001) { m.x += dx / l * go; m.z += dz / l * go; const a = Math.atan2(dx, dz); m.yaw += Math.atan2(sin(a - m.yaw), cos(a - m.yaw)) * min(1, dt * 9); } m.step += go;
        i = cellOf(m.x); j = cellOf(m.z); const h = m.up ? min(HIGH, wallAt(S, i, j)) : 0; m.y += (h - m.y) * min(1, dt * 9); m.near = d;
        if (S.safe <= 0 && hypot(p.x - m.x, p.z - m.z) < 1.15 && abs(p.y - m.y) < 1.7) { // gulp! He spits you out at the start
            S.hearts--; m.gulp = 1.6; S.fx.push('gulp'); if (S.hearts <= 0) { S.over = true; return; } Object.assign(p, { x: at(S.start[0]), y: 0, z: at(S.start[1]), vx: 0, vy: 0, vz: 0, on: true, fly: 0, high: 0, peak: 0, dizzy: 0, run: 1, hop: 1 }); S.safe = 4;
            for (const q of S.mobs) { const [x, y] = S.den[floor(S.r() * S.den.length)]; Object.assign(q, { x: at(x), y: 0, z: at(y), hunt: 0, goal: null, to: null, up: false, wait: 2.5 }); }
        }
    }
    const Core = { make, step, use, shoot, fire, GUN, LIFE, field, wallAt, under, cellOf, at, MODES, TOOLS, CELL, HIGH, TOP }; global.CubeGobblox = Core;

    // ---------- How it looks ----------
    const THEMES = [
        { name: '🌿 Hedge Park', wall: ['#3f9142', '#4aa34d', '#378039'], cap: '#66c25e', trim: '#8a5a34', floor: ['#d9c08c', '#cfb47e'], sun: [-0.45, 0.8, 0.4], sunCol: [0.74, 0.7, 0.56], sky: [0.5, 0.56, 0.62], ground: [0.36, 0.36, 0.34], mist: [0.8, 0.92, 0.98], top: [0.18, 0.52, 0.94], mid: [0.74, 0.9, 1], stars: 0 },
        { name: '🧱 Brick Town', wall: ['#b5563f', '#a84c38', '#bf6249'], cap: '#e7d3bd', trim: '#7c3a2b', floor: ['#8b93a1', '#7f8795'], sun: [0.6, 0.5, 0.45], sunCol: [0.96, 0.64, 0.42], sky: [0.54, 0.46, 0.56], ground: [0.36, 0.3, 0.36], mist: [1, 0.8, 0.68], top: [0.38, 0.3, 0.66], mid: [1, 0.74, 0.56], stars: 0 },
        { name: '❄️ Ice Halls', wall: ['#8fd3f0', '#a5def5', '#7cc6e8'], cap: '#f4fcff', trim: '#4f9cc8', floor: ['#dcecf5', '#cbe1ee'], sun: [0.4, 0.8, 0.45], sunCol: [0.56, 0.6, 0.66], sky: [0.5, 0.58, 0.7], ground: [0.36, 0.44, 0.54], mist: [0.86, 0.95, 1], top: [0.36, 0.62, 0.9], mid: [0.86, 0.95, 1], stars: 0 },
        { name: '🕹️ Neon Arcade', wall: ['#3b3f8f', '#343880', '#43479b'], cap: '#22d3ee', trim: '#e879f9', glow: 0.75, floor: ['#2c2f52', '#262946'], sun: [0.3, 0.85, 0.4], sunCol: [0.36, 0.38, 0.62], sky: [0.5, 0.46, 0.78], ground: [0.34, 0.3, 0.5], mist: [0.15, 0.11, 0.32], top: [0.04, 0.03, 0.14], mid: [0.28, 0.14, 0.46], stars: 1 },
        { name: '🏜️ Desert Ruins', wall: ['#d9a55b', '#cf9a50', '#e2b06a'], cap: '#f3d79a', trim: '#8d5a2b', floor: ['#ecd3a0', '#e3c890'], sun: [-0.5, 0.75, -0.3], sunCol: [0.86, 0.7, 0.48], sky: [0.5, 0.5, 0.54], ground: [0.44, 0.34, 0.26], mist: [1, 0.9, 0.74], top: [0.2, 0.55, 0.9], mid: [0.96, 0.9, 0.78], stars: 0 }
    ];
    const hash = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
    function maze(b, S) {
        const T = THEMES[S.theme], { n, g } = S, G = T.glow || 0; b.quad([-60, -0.03, n * CELL + 60], [n * CELL + 60, -0.03, n * CELL + 60], [n * CELL + 60, -0.03, -60], [-60, -0.03, -60], [0, 1, 0], T.floor[1]);
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
            const x = at(i), z = at(j), w = g[j * n + i], gate = i === S.gate[0] && j === 0, h = hash(i, j); if (!w || gate) { b.quad([x - 1.5, 0, z + 1.5], [x + 1.5, 0, z + 1.5], [x + 1.5, 0, z - 1.5], [x - 1.5, 0, z - 1.5], [0, 1, 0], T.floor[(i + j) % 2]); if (gate) continue; if (h > 0.8 && S.theme === 0) for (let k = 0; k < 3; k++) b.box(x + (hash(i + k, j) - 0.5) * 2.4, 0.03, z + (hash(j, i + k) - 0.5) * 2.4, 0.16, 0.05, 0.16, ['#f472b6', '#fde047', '#ffffff'][k], { cut: 0, noBottom: 1 }); continue; }
            b.box(x, (HIGH - 0.3) / 2, z, CELL, HIGH - 0.3, CELL, T.wall[floor(h * 3)], { cut: 0, noBottom: 1 }); b.box(x, HIGH - 0.15, z, CELL + 0.12, 0.3, CELL + 0.12, T.cap, { cut: 0.05, glow: G });
            for (const [a, c] of DIRS) { // something to see on every side you can look at
                const u = i + a, v = j + c; if (u < 0 || v < 0 || u >= n || v >= n || g[v * n + u]) continue; b.save().move(x + a * 1.5, 0, z + c * 1.5).turnY(Math.atan2(a, c)); b.box(0, 0.16, 0.03, 3, 0.32, 0.1, T.trim, { cut: 0.02, noBottom: 1, glow: G * 0.8 }); const q = hash(u * 3 + i, v * 5 + j);
                if (S.theme === 0) for (let k = 0; k < 16; k++) b.box((hash(k, q * 99) - 0.5) * 2.7, 0.5 + hash(q * 77, k) * 2.4, 0.02, 0.42, 0.34, 0.1, k % 4 ? T.wall[k % 3] : T.cap, { cut: 0 }); if (S.theme === 0 && q > 0.6) b.box((q - 0.8) * 5, 1.5, 0.1, 0.24, 0.24, 0.12, q > 0.8 ? '#fb7185' : '#fde68a', { cut: 0.03, glow: 0.2 });
                if (S.theme === 1) { for (let y = 0; y < 5; y++) for (let k = 0; k < 2; k++) b.box((k - 0.5) * 1.45 + (y % 2 ? 0.2 : -0.2), 0.6 + y * 0.54, 0.015, 1.3, 0.44, 0.05, T.wall[(y + k + i) % 3], { cut: 0, noBottom: 1 }); if (q > 0.72) { b.box(0, 1.7, 0.05, 1, 1.1, 0.1, '#fff3d6', { cut: 0.02 }); b.box(0, 1.7, 0.08, 0.8, 0.9, 0.1, '#ffd36b', { cut: 0.02, glow: 0.7 }); b.box(0, 1.7, 0.11, 0.07, 0.9, 0.1, '#fff3d6', { cut: 0 }); } }
                if (S.theme === 2) { for (let k = 0; k < 4; k++) { const l = 0.25 + hash(k, q * 31) * 0.6; b.box((k - 1.5) * 0.75, HIGH - 0.3 - l / 2, 0.05, 0.13, l, 0.12, '#f4fcff', { cut: 0, glow: 0.15 }); } b.box(0.4 - q, 1.4, 0.01, 0.9, 0.06, 0.03, '#ffffff', { cut: 0, glow: 0.3 }); b.box(0.6 - q, 1.6, 0.01, 0.5, 0.05, 0.03, '#ffffff', { cut: 0, glow: 0.3 }); }
                if (S.theme === 3) { const c2 = M.CUBE[1 + floor(q * 5)]; if (q > 0.35) for (let k = 0; k < 9; k++) if (hash(k, q * 55) > 0.3) b.box((k % 3 - 1) * 0.5, 1.2 + floor(k / 3) * 0.5, 0.02, 0.4, 0.4, 0.05, c2, { cut: 0.02, glow: 0.7 }); }
                if (S.theme === 4) { for (let y = 0; y < 3; y++) b.box(0, 0.85 + y * 0.85, 0.01, 3, 0.05, 0.03, T.trim, { cut: 0 }); b.box((q - 0.5) * 1.6, 0.85, 0.01, 0.05, 0.85, 0.03, T.trim, { cut: 0 }); if (q > 0.65) { b.box(0, 1.75, 0.03, 0.9, 0.9, 0.06, '#2a9d8f', { cut: 0.02 }); b.box(0, 1.75, 0.05, 0.42, 0.42, 0.06, '#e9c46a', { cut: 0.02, glow: 0.2 }); } }
                b.load();
            }
        }
        const x = at(S.gate[0]); for (const s of [-1, 1]) b.box(x + s * 1.45, 2.6, 1.6, 0.5, 5.2, 3.4, '#475569', { cut: 0.06 }); b.box(x, 5.5, 1.6, 3.9, 0.9, 3.4, '#475569', { cut: 0.08 }); for (let k = 0; k < 3; k++) b.box(x + (k - 1) * 0.95, 5.5, 3.32, 0.66, 0.66, 0.06, '#1e293b', { cut: 0.02 });
    }
    // Gobblox: a cube of purple fur with a zipper for a mouth, one big eye and one small eye
    function fur(b, w, y0, y1, c, seed) { b.box(0, (y0 + y1) / 2, 0, w, y1 - y0, w, c[0], { cut: 0.12, low: c[1] }); const n = 11; for (let s = 0; s < 4; s++) { b.save().turnY(s * Math.PI / 2); for (let k = 0; k < n * 3; k++) { const x = (hash(k, seed + s) - 0.5) * (w - 0.1), y = y0 + 0.1 + hash(seed - s, k) * (y1 - y0 - 0.12), q = 0.09, l = 0.2; b.tri([x - q, y + 0.05, w / 2 - 0.01], [x + (hash(k, 9) - 0.5) * 0.1, y - l, w / 2 + 0.12], [x + q, y + 0.05, w / 2 - 0.01], [0, 0.4, 0.9], c[k % 3]); } b.load(); } }
    const COATS = [['#7c3aed', '#5b21b6', '#8b5cf6'], ['#0d9488', '#115e59', '#14b8a6']];
    function headOf(b, c) {
        fur(b, 1.7, 0, 0.95, c, 3); b.box(0, -0.02, 0.02, 1.5, 0.05, 1.5, '#5c1330', { cut: 0 }); for (let k = 0; k < 8; k++) b.box((k - 3.5) * 0.2, -0.05, 0.86, 0.11, 0.13, 0.08, '#facc15', { cut: 0.02, glow: 0.15 });
        b.ball(-0.36, 0.55, 0.84, 0.33, '#ffffff', { seg: 14, glow: 0.25 }); b.ball(-0.33, 0.53, 1.12, 0.13, '#111827', { seg: 10 }); b.ball(-0.29, 0.59, 1.22, 0.045, '#ffffff', { seg: 6, steps: 4, glow: 1 }); b.ball(0.44, 0.44, 0.86, 0.2, '#ffffff', { seg: 12, glow: 0.25 }); b.ball(0.45, 0.43, 1.03, 0.085, '#111827', { seg: 8 });
        for (const s of [-1, 1]) { b.save().move(s * 0.55, 0.95, 0).turnZ(-s * 0.35); b.tube(0, 0, 0, 0.42, 0.13, 0.03, '#fde68a', { seg: 8 }); b.load(); } b.save().move(0, 1, 0.1); b.box(0, 0.16, 0, 0.05, 0.34, 0.05, c[1], { cut: 0 }); b.twisty(0, 0.42, 0, 0.13, 2); b.load();
    }
    function jawOf(b, c) { fur(b, 1.7, 0, 0.62, c, 8); b.box(0, 0.62, 0.02, 1.5, 0.05, 1.5, '#7f1d3f', { cut: 0 }); b.box(0, 0.67, 0.35, 0.62, 0.08, 0.95, '#fb7185', { cut: 0.03 }); for (let k = 0; k < 7; k++) b.box((k - 3) * 0.2, 0.66, 0.86, 0.11, 0.13, 0.08, '#facc15', { cut: 0.02, glow: 0.15 }); b.box(0.82, 0.68, 0.9, 0.12, 0.26, 0.06, '#facc15', { cut: 0.02, glow: 0.2 }); for (const s of [-1, 1]) { b.save().move(s * 0.95, 0.3, 0.2).turnZ(s * 0.5); b.box(0, -0.12, 0, 0.24, 0.5, 0.26, c[1], { cut: 0.05 }); b.load(); } }
    const keyOf = (b) => { b.twisty(0, 0.35, 0, 0.32, 3); b.box(0, -0.28, 0, 0.13, 0.75, 0.13, '#facc15', { cut: 0.03, glow: 0.35 }); b.box(0.15, -0.5, 0, 0.26, 0.11, 0.11, '#facc15', { cut: 0.02, glow: 0.35 }); b.box(0.12, -0.3, 0, 0.2, 0.11, 0.11, '#facc15', { cut: 0.02, glow: 0.35 }); };
    const coilOf = (b, c) => { for (let i = 0; i < 34; i++) { const a = i / 34 * TAU * 4; b.save().move(cos(a) * 0.11, i * 0.013, sin(a) * 0.11).turnY(-a); b.box(0, 0, 0, 0.035, 0.035, 0.09, c, { cut: 0, glow: 0.35 }); b.load(); } b.tube(0, -0.05, 0, 0.05, 0.14, 0.14, '#334155', { seg: 10 }); b.tube(0, 0.44, 0, 0.04, 0.14, 0.14, '#334155', { seg: 10 }); };
    function gunOf(b) { b.box(0, 0, 0, 0.13, 0.15, 0.42, '#e2e8f0', { cut: 0.04 }); b.box(0, -0.15, 0.1, 0.09, 0.2, 0.1, '#475569', { cut: 0.02 }); b.twisty(0, 0.12, 0.05, 0.065, 2); for (const s of [-1, 1]) b.box(s * 0.055, 0, -0.27, 0.035, 0.1, 0.16, s < 0 ? '#38bdf8' : '#fb923c', { cut: 0.01, glow: 0.7 }); }
    function blaster(b) { // the cube gun: white and orange, a glowing barrel, a small cube on top
        b.box(0, 0, 0.02, 0.15, 0.17, 0.5, '#f8fafc', { cut: 0.045 }); b.box(0, -0.02, 0.02, 0.16, 0.06, 0.42, '#f97316', { cut: 0.02 }); b.box(0, 0.01, -0.33, 0.1, 0.1, 0.26, '#334155', { cut: 0.03 }); b.box(0, 0.01, -0.47, 0.13, 0.13, 0.05, '#f97316', { cut: 0.03 }); b.box(0, 0.01, -0.5, 0.06, 0.06, 0.02, '#fde047', { cut: 0.01, glow: 1 }); b.box(0, -0.17, 0.13, 0.1, 0.22, 0.12, '#334155', { cut: 0.03 }); b.box(0, -0.1, -0.02, 0.03, 0.09, 0.03, '#f97316', { cut: 0.01 }); b.twisty(0, 0.15, 0.1, 0.075, 3); b.box(0, 0.12, -0.2, 0.02, 0.06, 0.03, '#f97316', { cut: 0 }); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) b.box(s * 0.078, 0.045, -0.06 - k * 0.055, 0.01, 0.05, 0.03, '#38bdf8', { cut: 0, glow: 0.8 });
    }
    const balloonOf = (b) => { b.ball(0, 0.3, 0, 0.42, '#ef4444', { seg: 18, steps: 12, ry: 0.5, top: '#fb7185' }); b.tube(0, -0.26, 0, 0.08, 0.07, 0.02, '#b91c1c', { seg: 8 }); b.box(0, -0.75, 0, 0.018, 1, 0.018, '#f8fafc', { cut: 0 }); };

    // ---------- The game on the page ----------
    const CSS = `.gb-ui{position:absolute;inset:0;pointer-events:none;font-size:clamp(11px,2.1cqw,17px)}.gb-ui button{pointer-events:auto;color:#fff}.gb-top{position:absolute;left:8px;top:8px;display:flex;gap:6px;flex-wrap:wrap;max-width:72%}.gb-pill{background:rgba(24,12,48,.74);border:2px solid rgba(255,255,255,.3);border-radius:999px;padding:.2em .8em;font-weight:700;white-space:nowrap}
.gb-bar{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);display:flex;gap:6px}.gb-bar button{position:relative;width:4.1em;height:4.1em;background:rgba(24,12,48,.74);border:3px solid rgba(255,255,255,.4);border-radius:.8em;padding:0;overflow:hidden}.gb-bar b{display:block;font-size:1.7em;line-height:1.2}.gb-bar small{position:absolute;left:5px;top:1px;font-weight:700;font-size:.75em}.gb-bar .on{border-color:#facc15;background:rgba(109,40,217,.9);transform:translateY(-4px)}.gb-bar i{position:absolute;left:0;bottom:0;height:6px;background:#4ade80}.gb-foe i{display:inline-block;height:.6em;border-radius:.3em;background:linear-gradient(#fb7185,#dc2626);vertical-align:middle}.gb-bar .gb-price{right:0;left:0;bottom:0;text-align:center;font-size:.68em;background:#a16207}.gb-bar em{position:absolute;right:5px;bottom:2px;font-style:normal;font-weight:800;font-size:.9em}
.gb-aim{position:absolute;left:50%;top:50%;width:8px;height:8px;margin:-4px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 3px #000}.gb-say{position:absolute;left:4%;width:92%;top:20%;text-align:center;font-weight:800;opacity:0;transition:opacity .25s;text-shadow:0 2px 0 #1e0b3a,0 0 8px #000}.gb-say.show{opacity:1}.gb-say b{display:block;font-size:2em}.gb-say small{font-size:1.15em}
.gb-map{position:absolute;right:8px;top:8px;width:23%!important;height:auto!important;aspect-ratio:1;inset:8px 8px auto auto!important;border:3px solid rgba(255,255,255,.55);border-radius:10px;background:rgba(24,12,48,.6);pointer-events:none;z-index:1}.gb-map[hidden]{display:none}.gb-use{position:absolute!important;right:108px;bottom:22px;width:72px;height:72px;border-radius:50%;background:rgba(126,34,206,.75);border:3px solid rgba(255,255,255,.75);font-weight:800;font-size:15px;display:none}.m3-touch .gb-use{display:block}.m3-touch .gb-bar{left:38%;bottom:auto;top:46px;transform:none;left:8px;flex-direction:column}.m3-touch .gb-bar button{width:3.3em;height:3.3em}
.gb-fear{position:absolute;inset:0;opacity:0;box-shadow:inset 0 0 12cqw 2cqw #7c3aed}.gb-card{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:.5em;text-align:center;background:rgba(24,10,50,.55);z-index:4;padding:0 4%}.gb-card>b{font-size:2.3em;text-shadow:0 4px 0 #4c1d95,0 0 14px #000}.gb-card span{background:rgba(24,10,50,.82);border-radius:1em;padding:.4em 1em;max-width:36em}.gb-row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.gb-row button{background:linear-gradient(#a855f7,#6d28d9);border:2px solid #f3e8ff;border-radius:.8em;padding:.35em .9em;font-weight:800;font-size:1.25em;box-shadow:0 3px 0 rgba(0,0,0,.35)}.gb-row .big{background:linear-gradient(#22c55e,#15803d)}
@media(max-width:640px) and (orientation:portrait){#gobblox-stage{aspect-ratio:4/5}}
@media(max-width:640px){.gb-ui{font-size:12.5px}.gb-map{width:29%!important}}`;
    function init() {
        const Extra = global.ExtraArcadeGames, H = Extra && Extra.helpers, box = document.getElementById('gobblox-stage'), canvas = document.getElementById('canvas-gobblox'), ui = document.getElementById('gobblox-ui'); if (!H || !M || !box || !canvas || !ui) return;
        if (document.head) { const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
        const ID = 'gobblox', BEST = 'cube_gobblox_best', LEVEL = ['cube_gobblox_easy_best', 'cube_gobblox_normal_best', 'cube_gobblox_hard_best'], reached = (h) => clamp(H.readBestScore(LEVEL[h]) || 1, 1, 999); let active = false, paused = false, hard = 1, level = 1, total = 0, S = make(5, 1, 1), end = '', last = '', sayT = 0, beat = 0, walked = 0, bits = [], meshes = null, mesh = null, meshOf = null, gateUp = 0, mapT = 0, warp = 0, gulpT = 0;
        const html = (s) => { if (s !== last) { last = s; ui.innerHTML = s; } }, map = document.createElement('canvas'); map.className = 'gb-map'; map.width = map.height = 186; map.hidden = true; if (box.appendChild) box.appendChild(map);
        const G = M.stage({ box, canvas, step: tick, draw, load(P) { mesh = null; meshOf = null; meshes = { key: P.mesh(keyOf), star: P.mesh((b) => b.box(0, 0, 0, 0.26, 0.26, 0.26, '#fde047', { cut: 0.05, glow: 0.6 })), head: COATS.map((c) => P.mesh((b) => headOf(b, c))), jaw: COATS.map((c) => P.mesh((b) => jawOf(b, c))), foot: COATS.map((c) => P.mesh((b) => { b.box(0, 0, 0.08, 0.5, 0.26, 0.66, c[1], { cut: 0.08 }); for (let k = -1; k < 2; k++) b.box(k * 0.15, -0.05, 0.42, 0.1, 0.12, 0.1, '#fde68a', { cut: 0.03 }); })), gate: P.mesh((b) => { b.box(0, 2.6, 0, 2.6, 5.1, 0.35, '#7c2d12', { cut: 0.05 }); for (let k = 0; k < 5; k++) b.box(0, 0.6 + k, 0.2, 2.6, 0.14, 0.08, '#facc15', { cut: 0.02 }); b.twisty(0, 2.5, 0.25, 0.55, 3); }), slot: P.mesh((b) => b.twisty(0, 0, 0, 0.26, 3)), speed: P.mesh((b) => coilOf(b, '#38bdf8')), hop: P.mesh((b) => coilOf(b, '#4ade80')), gun: P.mesh(gunOf), blaster: P.mesh(blaster), bolt: P.mesh((b) => b.box(0, 0, 0, 0.07, 0.07, 0.9, '#fde047', { cut: 0.02, glow: 1 })), flash: P.mesh((b) => b.ball(0, 0, 0, 0.09, '#fff7c2', { seg: 8, steps: 6, glow: 1 })), balloon: P.mesh(balloonOf), hand: P.mesh((b) => { b.box(0, 0, 0.16, 0.13, 0.13, 0.36, '#2563eb', { cut: 0.03 }); b.box(0, 0, -0.07, 0.135, 0.135, 0.13, '#fcd9b6', { cut: 0.03 }); }), beam: P.mesh((b) => b.tube(0, 0, 0, 14, 0.32, 0.5, '#fde047', { seg: 10, glow: 1 })), disc: P.mesh((b) => b.tube(0, 0, 0, 0.02, 1, 1, '#0b1220', { seg: 16 })), portal: ['#38bdf8', '#fb923c'].map((c) => P.mesh((b) => { for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; b.save().move(cos(a) * 0.8, sin(a) * 1.18, 0).turnZ(a); b.box(0, 0, 0, 0.17, 0.36, 0.14, c, { cut: 0.03, glow: 0.9 }); b.load(); } b.save().size(0.78, 1.16, 1).turnX(Math.PI / 2); b.tube(0, 0, 0, 0.02, 1, 1, c, { seg: 20, glow: 0.55, top: '#0f172a' }); b.load(); })) }; } }); if (!G) return;
        const live = () => active && !paused && !end, locked = () => document.pointerLockElement === canvas, unlock = () => { if (locked() && document.exitPointerLock) document.exitPointerLock(); };
        const C = M.controls({ box, canvas, at: G.at, live, mine: (e) => H.isPanelActive(ID) && !H.isTypingTarget(e), tap() { if (!C.touch && canvas.requestPointerLock && !locked()) { try { const q = canvas.requestPointerLock(); if (q && q.catch) q.catch(() => {}); } catch (_) {} return; } order('use'); }, key(k, e) { if (k === 'p') { toggle(); return true; } if (!live() && (k === ' ' || k === 'enter')) { if (e.target && e.target.tagName === 'BUTTON') return false; order(paused ? 'start' : end === 'win' ? 'next' : end ? 'again' : `mode:${hard}`); return true; } if (live() && /^[1-5]$/.test(k)) { order(`tool:${k - 1}`); return true; } if (live() && (k === 'f' || k === 'enter')) { if (!e.repeat || S.p.tool === 4) order('use'); return true; } return false; } }); C.low = -1.45; C.high = 1.5;
        if (document.addEventListener) { document.addEventListener('mousemove', (e) => { if (!locked() || !live()) return; C.yaw -= clamp(e.movementX || 0, -150, 150) * 0.0026; C.pitch = clamp(C.pitch + clamp(e.movementY || 0, -150, 150) * 0.0024, C.low, C.high); }); document.addEventListener('pointerlockchange', () => { if (!locked() && live()) toggle(); }); }
        const say = (big, small, s = 2.4) => { const e = document.getElementById('gb-say'); sayT = s; if (e) { e.innerHTML = `<b>${big}</b><small>${small || ''}</small>`; e.className = 'gb-say show'; } H.setElText('gobblox-status', `${big} ${small || ''}`); };
        const modeRow = () => MODES.map((m, i) => `<button type="button" data-g="mode:${i}">${m.name}${reached(i) > 1 ? ` • level ${reached(i)}` : ''}</button>`).join('');
        function hud() {
            H.setElText('gobblox-score', total + S.points); H.setElText('gobblox-stat2', level); H.setElText('gobblox-stat3', `${S.got}/3`); C.show(live()); map.hidden = !live();
            if (!active) { html(`<div class="gb-card"><b>👾 Gobblox Escape</b><span>Find 3 golden cube keys, open the gate and run out! Gobblox is a hungry fur cube. The maze is new every time.</span><span>🌀 speed coil • 🦘 jump coil • 🚪 portal maker • 🎈 balloon • 🔫 ${owned() ? 'your cube gun' : `cube gun for ${GUN} 💰`}</span><div class="gb-row">${modeRow()}</div></div>`); return; }
            if (paused) { html('<div class="gb-card"><b>⏸️ Pause</b><span>Gobblox waits. He is very polite.</span><div class="gb-row"><button type="button" class="big" data-g="start">▶ GO ON</button></div></div>'); return; }
            if (end === 'win') { html(`<div class="gb-card"><b>🎉 You are out!</b><span>Level ${level} in ${floor(S.time)} seconds • ${S.points} points • ${total} in all</span><span>Gobblox cries a little. He only wanted a hug. And lunch.</span><div class="gb-row"><button type="button" class="big" data-g="next">▶ LEVEL ${level + 1}</button></div></div>`); return; }
            if (end) { html(`<div class="gb-card"><b>🤢 BURP!</b><span>Gobblox has had enough of you. You taste like socks.</span><span>You reached level ${level} with ${total + S.points} points.</span><div class="gb-row"><button type="button" class="big" data-g="again">🔁 LEVEL ${level} AGAIN</button>${modeRow()}</div></div>`); return; }
            html(`<div class="gb-fear" id="gb-fear"></div><div class="gb-top"><span class="gb-pill">${'❤️'.repeat(S.hearts)}${'🖤'.repeat(S.mode.hearts - S.hearts)}</span><span class="gb-pill">🗝️ ${S.got}/3</span><span class="gb-pill">Level ${level}</span>${owned() ? S.mobs.map((m) => `<span class="gb-pill gb-foe" aria-label="Gobblox has ${m.hp} of ${LIFE} lives">👾 <i style="width:${(m.hp / LIFE * 5).toFixed(2)}em"></i> ${m.hp}</span>`).join('') + (S.gone.length && !S.mobs.length ? '<span class="gb-pill">✅ No monster</span>' : '') : ''}</div><div class="gb-aim"></div><div id="gb-say" class="gb-say"></div><div class="gb-bar">${TOOLS.map((t, i) => `<button type="button" data-g="tool:${i}" class="${S.p.tool === i ? 'on' : ''}" aria-label="${t[1]}: ${t[2]}"><small>${i + 1}</small><b>${t[0]}</b>${i < 2 ? `<i id="gb-e${i}"></i>` : i === 3 ? `<em>${S.balloons}</em>` : i === 4 && !owned() ? `<em class="gb-price">${GUN}💰</em>` : ''}</button>`).join('')}</div><button type="button" class="gb-use" data-g="use">USE</button>`); mapT = 0;
        }
        // The gun belongs to you for ever: it is saved, also in your account
        const GUNKEY = 'cube_gobblox_gun_best', owned = () => H.readBestScore(GUNKEY) >= 1; let sure = 0;
        function buy() {
            const have = (() => { try { return typeof global.getArcadeCoins === 'function' ? global.getArcadeCoins() : 0; } catch (_) { return 0; } })();
            if (have < GUN) { sure = 0; say(`🔫 The cube gun costs ${GUN} 💰`, `You have ${have}. ${GUN - have} more to go!`, 2.4); G.tone(200, 0.12, 'square', 0.05); return false; }
            if (!(sure > 0)) { sure = 5; say(`🔫 Buy the cube gun for ${GUN} 💰?`, 'Press it again: yes! It is yours for ever', 4); G.tone(520, 0.08); return false; }
            sure = 0; let ok = false; try { ok = global.spendArcadeCoins(GUN) !== false; } catch (_) {} if (!ok) return false; H.saveBestScore(GUNKEY, 1); G.tune([523, 659, 784, 1047], 0.08); return true;
        }
        const T0 = () => THEMES[S.theme];
        function enter(n) { level = n; S = make(floor(Math.random() * 1e9), n, hard); end = ''; bits = []; gateUp = 0; C.free(); C.yaw = 0; C.pitch = 0.05; hud(); say(`Level ${n}: ${T0().name}`, 'Find 3 golden keys. Shh… Gobblox can see you!', 3.2); G.tune([392, 523, 659], 0.09); G.go(); }
        function finish(w) {
            end = w; C.free(); H.saveBestScore(BEST, total + S.points, 'gobblox-best');
            if (w === 'win') { total += S.points; H.saveBestScore(BEST, total, 'gobblox-best'); H.saveBestScore(LEVEL[hard], level + 1); H.safeCoins(Math.round((25 + level * 5) * S.mode.coins), `Gobblox Escape level ${level}!`, ID, true); H.safeConfetti(70); G.tune([523, 659, 784, 1047, 1319], 0.1); S.points = 0; }
            unlock(); G.halt(); hud(); G.paint();
        }
        function burst(x, y, z, n, c) { for (let i = 0; i < n && bits.length < 120; i++) bits.push({ x, y, z, vx: (Math.random() - 0.5) * 6, vy: 1 + Math.random() * 4, vz: (Math.random() - 0.5) * 6, c: M.hex(c || M.CUBE[i % 6]), age: 0 }); }
        const FX = {
            jump: () => G.tone(330, 0.12, 'triangle', 0.06, 560), boing: () => G.tone(220, 0.35, 'sine', 0.12, 980), land: () => G.tone(140, 0.05, 'sine', 0.05), tired() { G.tone(300, 0.3, 'sine', 0.06, 120); say('🌀 Out of energy', 'It fills up again', 1.2); }, pop() { G.tone(900, 0.06, 'square', 0.08, 200); burst(S.p.x, S.p.y + 3, S.p.z, 14, '#ef4444'); }, balloon() { G.tone(260, 0.9, 'sine', 0.07, 900); say('🎈 Up, up, up!', 'Look down: you see the whole maze', 2); hud(); }, crash() { G.tone(110, 0.25, 'square', 0.1, 50); burst(S.p.x, S.p.y + 0.3, S.p.z, 14, '#e2e8f0'); say('💫 Bonk!', 'Dizzy for one second', 1); },
            portal() { G.tone(500, 0.25, 'sine', 0.09, 1200); hud(); if (!(S.portals[0] && S.portals[1])) say('🚪 One portal', 'Now make the second one', 1.4); }, warp() { G.tone(1200, 0.3, 'sine', 0.09, 300); warp = 0.35; }, key() { G.tune([659, 880, 1175], 0.08); hud(); burst(S.p.x, 1.2, S.p.z, 16, '#facc15'); say(`🗝️ ${S.got} of 3 keys!`, 'Good!', 1.6); }, gate() { G.tune([659, 880, 1175, 1568], 0.1); hud(); say('🗝️ All 3 keys!', 'The gate is open. RUN to the green square on the map!', 3); }, star: () => { G.tone(988, 0.08, 'triangle', 0.06, 1320); H.setElText('gobblox-score', total + S.points); },
            roar() { G.tone(120, 0.5, 'sawtooth', 0.07, 60); say('👾 He sees you!', 'RUN!', 1.1); }, climb() { G.tone(100, 0.5, 'sawtooth', 0.08, 300); say('👾 He climbs up!', 'Get down from the wall!', 1.6); }, gulp() { G.tone(200, 0.4, 'sine', 0.14, 50); G.tone(90, 0.5, 'sawtooth', 0.08, 50, 0.35); gulpT = 0.9; hud(); if (S.hearts > 0) { C.yaw = 0; C.pitch = 0.05; say('😋 GULP! …🤢 PTOO!', 'He spat you out at the start. You keep your keys.', 2.8); } }, win() {},
            shot() { G.tone(880, 0.11, 'square', 0.06, 180); kick = 1; }, hit() { G.tone(240, 0.12, 'sawtooth', 0.07, 120); const m = S.last; burst(m.x, m.y + 1.1, m.z, 7, m.k ? '#2dd4bf' : '#a78bfa'); hud(); }, dead() { const m = S.last; G.tune([392, 330, 262, 523, 784], 0.09); for (const c of ['#a78bfa', '#fde047', '#f472b6']) burst(m.x, m.y + 1, m.z, 16, c); hud(); say('💥 POOF! Gobblox is gone!', S.mobs.length ? 'But there is one more…' : 'Now the maze is yours. +150 points', 3); }
        }; let kick = 0;
        function tick(dt) {
            sure = max(0, sure - dt); kick = max(0, kick - dt * 7);
            if (sayT > 0 && (sayT -= dt) <= 0) { const e = document.getElementById('gb-say'); if (e) e.className = 'gb-say'; } for (const b of bits) { b.age += dt; b.vy -= 9 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; } bits = bits.filter((b) => b.age < 0.9); warp = max(0, warp - dt); gulpT = max(0, gulpT - dt); if (S.got >= 3) gateUp = min(1, gateUp + dt * 0.8);
            const w = C.walk(dt), jump = C.jump || Boolean(C.held.jump); C.jump = false; for (let left = dt; left > 0.0001; left -= 0.017) step(S, min(0.017, left), { x: w[0], z: w[1], jump }); if (S.turn !== undefined) { C.yaw = S.turn; S.turn = undefined; }
            const p = S.p; if (p.on) walked += hypot(p.vx, p.vz) * dt; for (const f of S.fx.splice(0)) FX[f](); if (S.done) { finish('win'); return; } if (S.over) { finish('lost'); return; }
            const near = Math.min(...S.mobs.map((m) => hypot(m.x - p.x, m.z - p.z, (m.y - p.y) * 1.5))), fear = clamp(1 - near / 14, 0, 1); beat -= dt; if (fear > 0 && beat <= 0) { G.tone(62, 0.12, 'sine', 0.1 + fear * 0.12); G.tone(52, 0.14, 'sine', 0.08 + fear * 0.1, 0, 0.16); beat = 1.1 - fear * 0.7; }
            const F = document.getElementById('gb-fear'); if (F && F.style) F.style.opacity = (fear * 0.6).toFixed(2); [p.run, p.hop].forEach((v, i) => { const e = document.getElementById(`gb-e${i}`); if (e && e.style) { e.style.width = `${(v * 100).toFixed(0)}%`; e.style.background = (i ? v < 0.3 : p.tired) ? '#ef4444' : '#4ade80'; } }); if ((mapT -= dt) <= 0) { mapT = 0.1; plan(near); }
        }
        function plan(near) { // the small map: north is up
            const c = map.getContext && map.getContext('2d'); if (!c || !c.fillRect) return; const { n, g, p } = S, q = 186 / n, dot = (x, z, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x / CELL * q, z / CELL * q, r, 0, TAU); c.fill(); }; c.clearRect(0, 0, 186, 186);
            for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (S.seen[j * n + i]) { c.fillStyle = g[j * n + i] ? '#7c6bb0' : '#efe9ff'; c.fillRect(i * q, j * q, q + 0.5, q + 0.5); } const know = (x, z) => S.seen[cellOf(z) * n + cellOf(x)];
            if (S.got >= 3 || S.seen[n + S.gate[0]]) { c.fillStyle = S.got >= 3 ? '#22c55e' : '#b45309'; c.fillRect(S.gate[0] * q - 1, 0, q + 2, q + 2); } for (const o of S.stars) if (!o.got && know(o.x, o.z)) dot(o.x, o.z, q * 0.2, '#f59e0b'); for (const o of S.keys) if (!o.got && know(o.x, o.z)) dot(o.x, o.z, q * 0.55, '#eab308'); S.portals.forEach((o, i) => { if (o) dot(o.x, o.z, q * 0.4, i ? '#fb923c' : '#0ea5e9'); });
            if (near < 16 || p.y > 8) for (const m of S.mobs) dot(m.x, m.z, q * 0.6, m.k ? '#0d9488' : '#7c3aed'); c.save(); c.translate(p.x / CELL * q, p.z / CELL * q); c.rotate(-C.yaw); c.fillStyle = '#ef4444'; c.beginPath(); c.moveTo(0, -q * 0.75); c.lineTo(q * 0.5, q * 0.55); c.lineTo(-q * 0.5, q * 0.55); c.fill(); c.restore();
        }
        function draw(P) {
            const T = T0(), p = S.p, t = S.time, wide = G.wide || 1.6; if (meshOf !== S) { if (mesh) P.drop(mesh); mesh = P.mesh((b) => maze(b, S)); meshOf = S; }
            const move = p.on ? min(1, hypot(p.vx, p.vz) / 5) : 0, bob = sin(walked * 2.6) * 0.05 * move, shake = p.dizzy > 0 ? sin(t * 22) * 0.06 * p.dizzy : 0; let eye = [p.x, p.y + EYE + bob, p.z], yaw = C.yaw + shake, pitch = C.pitch + shake; if (!active) { const a = 0.6 + G.time * 0.1, m = S.n * CELL / 2; eye = [m + sin(a) * m * 1.25, 21, m + cos(a) * m * 1.25]; yaw = a; pitch = 0.62; }
            const v = [-sin(yaw) * cos(pitch), -sin(pitch), -cos(yaw) * cos(pitch)], cam = M.camera(eye, eye.map((e, k) => e + v[k]), wide < 1 ? 1.35 : 1.15 + (p.fast ? 0.1 : 0), wide, 0.06, 260), up = clamp((eye[1] - 4) / 14, 0, 1);
            const lamps = S.keys.filter((o) => !o.got).slice(0, 2).map((o) => ({ at: [o.x, 1.6, o.z], reach: 7, col: [0.7, 0.55, 0.15] })); if (S.got >= 3) lamps.push({ at: [at(S.gate[0]), 2, 2], reach: 12, col: [0.2, 0.9, 0.35] }); P.begin(cam, { ...T, low: T.mist, near: 12 + up * 40, far: 70 + up * 110, lamps }, t); P.draw(mesh, null);
            P.draw(meshes.gate, M.place(at(S.gate[0]), gateUp * 4.6, 1.9)); for (let k = 0; k < S.got; k++) P.draw(meshes.slot, M.place(at(S.gate[0]) + (k - 1) * 0.95, 5.5, 3.42), { glow: 0.3 });
            for (const o of S.keys) if (!o.got) P.draw(meshes.key, M.place(o.x, 1.25 + sin(t * 2.4 + o.x) * 0.12, o.z, t * 1.7, 1.15), { glow: 0.12 }); for (const o of S.stars) if (!o.got) P.draw(meshes.star, M.place(o.x, 0.75 + sin(t * 3 + o.z) * 0.08, o.z, t * 2, 1, 1, 1, 0.6, 0.6));
            for (const m of S.mobs) {
                const c = m.k, sz = c ? 0.78 : 1, hop = m.moving ? abs(sin(m.step * 2.1)) : 0, d = hypot(m.x - p.x, m.z - p.z), open = m.gulp > 0 ? 0.1 : clamp(0.95 - d / 9, 0.06, 0.8) * (0.75 + 0.25 * sin(t * 9)), y = m.y + (0.2 + hop * 0.22) * sz, q = 1 - hop * 0.06, cy = cos(m.yaw), sy = sin(m.yaw), back = -0.72 * sz;
                for (const s of [-1, 1]) P.draw(meshes.foot[c], M.place(m.x + cy * s * 0.42 * sz, m.y + 0.13 * sz + max(0, sin(m.step * 2.1 + (s > 0 ? Math.PI : 0))) * 0.2, m.z - sy * s * 0.42 * sz, m.yaw, sz)); P.draw(meshes.jaw[c], M.place(m.x, y, m.z, m.yaw, sz, sz * q, sz), m.hurt > 0 ? { tint: [1.6, 0.6, 0.6], glow: 0.25 } : undefined);
                const a = -open, hy = 0.7 * sz * q; P.draw(meshes.head[c], M.place(m.x + sy * (back + cos(a) * -back), y + hy + sin(-a) * -back, m.z + cy * (back + cos(a) * -back), m.yaw, sz, sz * q, sz, a), m.hurt > 0 ? { tint: [1.6, 0.6, 0.6], glow: 0.25 } : undefined); // the head turns around the back of the mouth
            }
            S.portals.forEach((o, i) => { if (o) P.draw(meshes.portal[i], M.place(o.x + o.nx * 0.13, 1.35, o.z + o.nz * 0.13, Math.atan2(o.nx, o.nz), 1), { glow: 0.12 + sin(t * 5) * 0.1 }); });
            for (const o of S.bolts) { const k = min(o.far, 1.6 + o.age / 0.16 * o.far); P.draw(meshes.bolt, M.place(o.from[0] + o.d[0] * k, o.from[1] - 0.12 + o.d[1] * k, o.from[2] + o.d[2] * k, Math.atan2(-o.d[0], -o.d[2]), 1, 1, 1, -Math.asin(-o.d[1])), { glow: 1 }); }
            const L = M.builder(); for (const b of bits) { const s = 0.13 * (1 - b.age); L.box(b.x, b.y, b.z, s, s, s, b.c, { cut: 0, glow: 0.4 }); } P.loose(L);
            P.glass(true); for (const m of S.mobs) P.draw(meshes.disc, M.place(m.x, m.y + 0.02, m.z, 0, 0.95), { glass: 0.35, grain: 0 }); if (S.hard < 2 || p.y > 8) for (const o of S.keys) if (!o.got) P.draw(meshes.beam, M.place(o.x, 0, o.z), { glass: 0.22, grain: 0 }); P.glass(false);
            if (active && !end) { // the gadget in your hand
                const r = cam.right, u = cam.up, f = cam.ahead, sw = bob * 0.6, put = (a, b, c) => [0, 1, 2].map((k) => eye[k] + r[k] * a + u[k] * (b + sw) + f[k] * c), side = min(0.36, 0.24 * wide), q = put(side, -0.3, 0.62), h = put(side, -0.36, 0.5), lean = -pitch; P.gl.clear(P.gl.DEPTH_BUFFER_BIT);
                P.draw(meshes.hand, M.place(h[0], h[1], h[2], yaw, 1, 1, 1, lean)); if (p.tool === 0) P.draw(meshes.speed, M.place(q[0], q[1], q[2], yaw + (p.fast ? t * 9 : 0.4), 0.48), { glow: p.fast ? 0.4 : 0 }); if (p.tool === 1) P.draw(meshes.hop, M.place(q[0], q[1], q[2], yaw + 0.4, 0.48, 0.48 * (p.on ? 1 : 1.35), 0.48)); if (p.tool === 2) P.draw(meshes.gun, M.place(q[0], q[1] + 0.03, q[2], yaw, 0.9, 0.9, 0.9, lean)); if (p.tool === 4) { const g = put(side, -0.24, 0.72 - kick * 0.09), e = put(side, -0.23, 1.24); P.draw(meshes.blaster, M.place(g[0], g[1], g[2], yaw, 1, 1, 1, lean + kick * 0.16)); if (kick > 0.4) P.draw(meshes.flash, M.place(e[0], e[1], e[2], t * 40, 0.8 + kick), { glow: 1 }); }
                if (p.tool === 3 && (S.balloons || p.fly > 0)) { const b = p.fly > 0 ? put(0.1, 1.25, 1.35) : put(side + 0.02, 0.16, 0.95); P.draw(meshes.balloon, M.place(b[0], b[1], b[2], t * 0.5, p.fly > 0 ? 1 : 0.32, undefined, undefined, 0, sin(t * 2) * 0.08)); }
            }
        }
        function order(o) {
            const [w, a] = o.split(':'); if (w === 'mode') { hard = Number(a); if (!active && !begin()) return; total = 0; enter(reached(hard)); return; } if (w === 'start') { if (paused) toggle(); else start(); return; } if (!active || paused) return;
            if (w === 'next' && end === 'win') enter(level + 1); if (w === 'again' && end === 'lost') { total = 0; enter(level); } if (end) return; if (w === 'tool') { if (Number(a) === 4 && !owned() && !buy()) return; S.p.tool = Number(a); if (S.p.tool !== 3 && S.p.fly > 0) { S.p.fly = 0; FX.pop(); } G.tone(520 + a * 90, 0.05); hud(); say(`${TOOLS[a][0]} ${TOOLS[a][1]}`, TOOLS[a][2], 1.4); } if (w === 'use') { const r = use(S, C.yaw, C.pitch); if (r) { say(TOOLS[S.p.tool][0], r, 1.2); G.tone(200, 0.08, 'square', 0.04); } }
        }
        ui.addEventListener('click', (e) => { const b = e.target && e.target.closest ? e.target.closest('[data-g]') : null; if (b && !b.disabled) { order(b.dataset.g); if (b.blur) b.blur(); if (canvas.focus) canvas.focus({ preventScroll: true }); } });
        function begin() { if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames(ID); if (Extra.pauseAll) Extra.pauseAll(ID); H.safeAudio(); if (!G.ready()) return false; active = true; paused = false; G.label(false, ID); H.safeSfx('start'); return true; }
        function start() { if (paused) { toggle(); return; } if (active && !end) return; if (!begin()) return; total = 0; enter(reached(hard)); }
        function toggle() { if (!active || end) return; paused = !paused; C.free(); G.label(paused, ID); if (paused) { G.halt(); unlock(); } else G.go(); hud(); }
        function stop() { active = false; paused = false; end = ''; C.free(); G.halt(); unlock(); G.label(false, ID); hud(); }
        const idle = () => { if (active) return; hud(); H.setElText('gobblox-best', H.readBestScore(BEST)); G.paint(); };
        H.registerGame(ID, { start, stop, togglePause: toggle, isActive: () => active, isPaused: () => paused, renderIdle: idle, reloadBest() { H.setElText('gobblox-best', H.readBestScore(BEST)); hud(); } });
        global.startGobbloxGame = start; global.togglePauseGobblox = toggle; hud(); H.setElText('gobblox-best', H.readBestScore(BEST));
        Core._test = { order, enter, tick, C, G, draw: () => G.paint(), get S() { return S; }, set S(v) { S = v; }, get end() { return end; }, get level() { return level; }, THEMES };
    }
    if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init(); }
})(typeof window !== 'undefined' ? window : globalThis);
