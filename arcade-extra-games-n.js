// =============================================================================
// ⚔️ BATTLE... (GAME #187) — 2P / 3P / 4P 3D MULTIPLAYER COVER-SHOOTER ARENA!
// - 2-Player, 3-Player & 4-Player Rooms: Set Code -> Live Joined Players List ->
//   Auto-Starts the moment target player count joins!
// - 7 Shots to KO every player (MAX_HP = 7, BULLET_DMG = 1, 7-segment HP bars)
// - 100% Symmetric Fairness across all 2/3/4 players (per-slot Firestore fields
//   hostJson/p2Json/p3Json/p4Json, 60 FPS shooter-side hit detection, ordered
//   PATCH queues, smooth 60 FPS velocity tracking, zero stale seq drops)
// - Modes: Normal, Hard (5 start shots + 5 scattered arena bullets), Insane
//   (Hard + Big Robot Boss shooting ALL players — kill Boss FIRST!)
// - Robot Mode: Easy, Medium (roams full arena & stronger), Hard, Insane
// Dual Transport: Google Firestore REST (cross-device) + BroadcastChannel (local)
// =============================================================================
(function (global) {
    'use strict';

    // =========================================================================
    // 🤖 MECH WORKSHOP — builds the war machines, the cover walls and the arena
    // floor from real 3D shapes with light, shadow, metal and wear. Every picture
    // is made once, kept on a sheet and only copied while the battle runs.
    // If the browser cannot do this, make() gives null and the simple look stays.
    // =========================================================================
    function createMechWorkshop(W, H) {
        const KX = 0.91, KY = 0.77, KZ = 0.95, KN = KY * KY + KZ * KZ; // the same angles as the arena camera
        const unit = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
        const SUN = unit(-0.55, 0.34, 0.80), EYE = unit(0, KZ, KY), HALF = unit(SUN[0] + EYE[0], SUN[1] + EYE[1], SUN[2] + EYE[2]);
        const SA = unit(SUN[2], 0, -SUN[0]), SB = [SUN[1] * SA[2] - SUN[2] * SA[1], SUN[2] * SA[0] - SUN[0] * SA[2], SUN[0] * SA[1] - SUN[1] * SA[0]];
        const nowMs = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());

        function sheet(w, h) {
            const c = document.createElement('canvas'); c.width = w; c.height = h;
            const g = c.getContext('2d');
            return g ? { c, g } : null;
        }
        // One dot goes in and must come out again: test pages and very old browsers fail here
        try {
            const t = sheet(4, 4), im = t.g.createImageData(4, 4);
            if (!im || !im.data || im.data.length !== 64) return null;
            for (let i = 0; i < 64; i++) im.data[i] = i % 4 === 3 ? 255 : 200;
            t.g.putImageData(im, 0, 0);
            const back = t.g.getImageData(1, 1, 1, 1).data;
            if (!back || back.length !== 4 || back[3] < 200 || back[0] < 120) return null;
        } catch (_) { return null; }

        // ---- soft noise, 128 x 128, repeats without a seam
        const NOISE = new Float32Array(128 * 128), GRIT = new Float32Array(128 * 128);
        (() => {
            let s = 7321; const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
            for (let i = 0; i < GRIT.length; i++) GRIT[i] = rnd();
            let amp = 0.5, sum = 0;
            for (let c = 4; c <= 64; c *= 2) {
                const g = new Float32Array(c * c); for (let i = 0; i < g.length; i++) g[i] = rnd();
                for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
                    const u = x * c / 128, v = y * c / 128, a = Math.floor(u), b = Math.floor(v), fu = u - a, fv = v - b;
                    const su = fu * fu * (3 - 2 * fu), sv = fv * fv * (3 - 2 * fv), a1 = (a + 1) % c, b1 = ((b + 1) % c) * c, b0 = b * c;
                    const p = g[b0 + a] + (g[b0 + a1] - g[b0 + a]) * su, q = g[b1 + a] + (g[b1 + a1] - g[b1 + a]) * su;
                    NOISE[y * 128 + x] += (p + (q - p) * sv) * amp;
                }
                sum += amp; amp *= 0.55;
            }
            let lo = 9, hi = -9; for (let i = 0; i < NOISE.length; i++) { NOISE[i] /= sum; lo = Math.min(lo, NOISE[i]); hi = Math.max(hi, NOISE[i]); }
            for (let i = 0; i < NOISE.length; i++) NOISE[i] = (NOISE[i] - lo) / (hi - lo);
        })();
        const soft = (u, v) => NOISE[((Math.floor(v) & 127) << 7) | (Math.floor(u) & 127)];
        const fine = (u, v) => { const a = Math.floor(u), b = Math.floor(v), x = u - a, y = v - b, i = (b & 127) << 7, j = ((b + 1) & 127) << 7, p = a & 127, q = (a + 1) & 127, t = NOISE[i | p] + (NOISE[i | q] - NOISE[i | p]) * x, w = NOISE[j | p] + (NOISE[j | q] - NOISE[j | p]) * x; return t + (w - t) * y; };
        const grit = (u, v) => GRIT[((Math.floor(v) & 127) << 7) | (Math.floor(u) & 127)];

        // ---- materials: colour, metal 0..1, shine, sharpness of the shine
        const hex = (h) => { const n = parseInt(h.slice(1), 16), f = (q) => { const v = (q & 255) / 255; return v * v; }; return [f(n >> 16), f(n >> 8), f(n)]; };
        const mat = (h, metal, shine, sharp, kind, more) => Object.assign({ c: hex(h), metal, shine, sharp, kind: kind || '', chip: false, panel: 0 }, more);
        const STEEL = mat('#4b525b', 0.75, 0.55, 22), DARK = mat('#262a31', 0.55, 0.40, 16), ARMOR = mat('#747b84', 0.25, 0.45, 26, '', { chip: true, panel: 5.6 });
        const CHROME = mat('#dfe5ea', 1, 1.1, 46), RUBBER = mat('#17181b', 0, 0.10, 6), GLASS = mat('#0a1a26', 0.6, 1.5, 70, 'glass'), VENT = mat('#33383f', 0.5, 0.3, 14, 'vent');
        const HAZARD = mat('#e8b41c', 0.05, 0.3, 18, 'hazard', { chip: true }), WHITE = mat('#dfe3e6', 0.05, 0.4, 22, '', { chip: true }), BRASS = mat('#d79a35', 0.9, 1.0, 34);
        const PAINT = mat('#888888', 0.12, 0.62, 30, 'paint', { chip: true, panel: 5.6 }), PAINT2 = mat('#444444', 0.12, 0.5, 26, 'paint2', { chip: true });
        const GLOW = mat('#ffffff', 0, 0, 1, 'glow'), CUBE = mat('#101216', 0, 0.5, 24, 'cube'), HOT = mat('#ff7a1c', 0, 0, 1, 'hot');
        const CONCRETE = mat('#8d8b85', 0, 0.06, 8, 'concrete'), RIB = mat('#888888', 0.15, 0.35, 20, 'rib', { chip: true }), PLATE = mat('#6d747c', 0.6, 0.5, 20, 'plate', { chip: true, panel: 24 }), OLIVE = mat('#59613a', 0.05, 0.3, 16, '', { chip: true });

        // ------------------------------------------------------------- shapes
        // A shape list with a place for the next part: X = forward, Y = to the right, Z = up
        function kit(turn) {
            const c = Math.cos(turn), s = Math.sin(turn), faces = [];
            const base = [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; let m = base; const stack = [];
            const at = (p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]];
            const join = (b) => { const a = m, r = new Array(12); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) r[i * 4 + j] = a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j] + (j === 3 ? a[i * 4 + 3] : 0); return r; };
            function face(pts, mt, mid, curve) {
                const P = pts.map(at), n = P.length, C = at(mid);
                let ux = P[1][0] - P[0][0], uy = P[1][1] - P[0][1], uz = P[1][2] - P[0][2]; const wide = Math.hypot(ux, uy, uz) || 1; ux /= wide; uy /= wide; uz /= wide;
                const q = P[n - 1], ax = q[0] - P[0][0], ay = q[1] - P[0][1], az = q[2] - P[0][2];
                let N = unit(uy * az - uz * ay, uz * ax - ux * az, ux * ay - uy * ax), sign = 1;
                if ((P[0][0] - C[0]) * N[0] + (P[0][1] - C[1]) * N[1] + (P[0][2] - C[2]) * N[2] < 0) { N = [-N[0], -N[1], -N[2]]; sign = -1; }
                const vx = (N[1] * uz - N[2] * uy) * sign, vy = (N[2] * ux - N[0] * uz) * sign, vz = (N[0] * uy - N[1] * ux) * sign;
                const uv = P.map((p) => { const a = p[0] - P[0][0], b = p[1] - P[0][1], d = p[2] - P[0][2]; return [a * ux + b * uy + d * uz, a * vx + b * vy + d * vz]; });
                let mu = 0, mv = 0, U = 0, V = 0; for (const t of uv) { mu += t[0] / n; mv += t[1] / n; U = Math.max(U, t[0]); V = Math.max(V, t[1]); }
                const E = [];
                for (let i = 0; i < n; i++) {
                    if (curve && i % 2 === 1) continue;
                    const a = uv[i], b = uv[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 0.01) continue;
                    let ex = -dy / l, ey = dx / l, k = -(ex * a[0] + ey * a[1]); if (ex * mu + ey * mv + k < 0) { ex = -ex; ey = -ey; k = -k; }
                    E.push(ex, ey, k, -(ex * ux + ey * vx), -(ex * uy + ey * vy), -(ex * uz + ey * vz));
                }
                const f = { m: mt, nx: N[0], ny: N[1], nz: N[2], U, V, E, P, uv, seed: (faces.length * 37) & 127, na: null, nb: null };
                if (curve) {
                    const spin = (v) => unit(m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[4] * v[0] + m[5] * v[1] + m[6] * v[2], m[8] * v[0] + m[9] * v[1] + m[10] * v[2]);
                    f.na = spin(curve[0]); f.nb = spin(curve[1]);
                }
                faces.push(f);
            }
            const K = {
                faces,
                push(x, y, z, yaw = 0, pitch = 0, roll = 0) {
                    stack.push(m); m = join([1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z]);
                    if (yaw) { const a = Math.cos(yaw), b = Math.sin(yaw); m = join([a, -b, 0, 0, b, a, 0, 0, 0, 0, 1, 0]); }
                    if (pitch) { const a = Math.cos(pitch), b = Math.sin(pitch); m = join([a, 0, b, 0, 0, 1, 0, 0, -b, 0, a, 0]); }
                    if (roll) { const a = Math.cos(roll), b = Math.sin(roll); m = join([1, 0, 0, 0, 0, a, -b, 0, 0, b, a, 0]); }
                    return K;
                },
                pop() { m = stack.pop(); return K; },
                // the next parts stand on the line from a to b
                along(a, b) {
                    const z = unit(b[0] - a[0], b[1] - a[1], b[2] - a[2]); let x = unit(1 - z[0] * z[0], -z[0] * z[1], -z[0] * z[2]); if (Math.abs(z[0]) > 0.98) x = [0, 0, z[0] > 0 ? -1 : 1];
                    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
                    stack.push(m); m = join([x[0], y[0], z[0], a[0], x[1], y[1], z[1], a[1], x[2], y[2], z[2], a[2]]); return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
                },
                // box from its middle; o: tx, ty = how wide the top is, sx, sy = the top is moved, top / front / side = other material
                box(x, y, z, lx, ly, lz, mt, o) {
                    const q = o || K, tx = (q.tx || 1) * lx / 2, ty = (q.ty || 1) * ly / 2, sx = q.sx || 0, sy = q.sy || 0, a = lx / 2, b = ly / 2, h = lz / 2, mid = [x + sx / 2, y + sy / 2, z];
                    const B = [[x - a, y - b, z - h], [x + a, y - b, z - h], [x + a, y + b, z - h], [x - a, y + b, z - h]], T = [[x + sx - tx, y + sy - ty, z + h], [x + sx + tx, y + sy - ty, z + h], [x + sx + tx, y + sy + ty, z + h], [x + sx - tx, y + sy + ty, z + h]];
                    face([T[0], T[1], T[2], T[3]], q.top || mt, mid); face([B[0], B[1], B[2], B[3]], mt, mid);
                    face([B[1], B[2], T[2], T[1]], q.front || mt, mid); face([B[0], B[3], T[3], T[0]], q.back || mt, mid);
                    face([B[3], B[2], T[2], T[3]], q.side || mt, mid); face([B[0], B[1], T[1], T[0]], q.side || mt, mid);
                    return K;
                },
                // round bar from a to b
                bar(a, b, r0, r1, mt, cap, n = 10) {
                    const l = K.along(a, b), ring = (r, z) => { const o = []; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; o.push([Math.cos(t) * r, Math.sin(t) * r, z]); } return o; }, A = ring(r0, 0), B = ring(r1, l);
                    for (let i = 0; i < n; i++) { const j = (i + 1) % n; face([A[i], A[j], B[j], B[i]], mt, [0, 0, l / 2], [[A[i][0] / r0, A[i][1] / r0, 0], [A[j][0] / r0, A[j][1] / r0, 0]]); }
                    face(B, cap || mt, [0, 0, l / 2]); face(A, mt, [0, 0, l / 2]); K.pop(); return K;
                }
            };
            return K;
        }

        // ------------------------------------------------------------- light on one dot
        const out = new Float32Array(3);
        function look(paint, more) { // paint = { main, dark, light, stickers }
            const p = paint || {}, o = Object.assign({ detail: 1, hurt: 0 }, more);
            const real = (h) => { const c = hex(h), l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return c.map((q) => (q + (l - q) * 0.20) * 0.80); }; // real paint is never as loud as a pure screen colour
            o.main = real(p.main || '#64748b'); o.dark = real(p.dark || '#334155'); o.light = hex(p.light || '#7dd3fc');
            o.stickers = (p.stickers || ['#facc15', '#ef4444', '#38bdf8', '#4ade80', '#ffffff', '#f97316', '#38bdf8', '#facc15', '#ef4444']).map(hex);
            return o;
        }
        function light(f, u, v, z, sun, open, o) {
            const m = f.m, kind = m.kind, D = o.detail; let c = m.c, metal = m.metal, shine = m.shine, sharp = m.sharp;
            if (kind === 'paint' || kind === 'rib') c = o.main; else if (kind === 'paint2') c = o.dark;
            let r = c[0], g = c[1], b = c[2], nx = f.nx, ny = f.ny, nz = f.nz;
            if (f.na) { const t = Math.max(0, Math.min(1, u / f.U)); nx = f.na[0] + (f.nb[0] - f.na[0]) * t; ny = f.na[1] + (f.nb[1] - f.na[1]) * t; nz = f.na[2] + (f.nb[2] - f.na[2]) * t; }
            const E = f.E; let d1 = 99, d2 = 99, e = -1;
            for (let i = 0; i < E.length; i += 6) { const d = E[i] * u + E[i + 1] * v + E[i + 2]; if (d < d1) { d2 = d1; d1 = d; e = i; } else if (d < d2) d2 = d; }
            if (kind === 'glow' || kind === 'hot') {
                const q = kind === 'hot' ? m.c : o.light, k = Math.min(1, Math.max(0, Math.min(d1, 2.4 * D)) / (2.4 * D)), w = 0.25 + k * 0.75, a = kind === 'hot' && o.cold ? 0.10 : 1;
                out[0] = Math.sqrt(Math.min(1, (q[0] + w * w * 0.55) * a)); out[1] = Math.sqrt(Math.min(1, (q[1] * (0.6 + 0.4 * w) + w * w * 0.5) * a)); out[2] = Math.sqrt(Math.min(1, (q[2] + w * w * 0.32) * a)); return;
            }
            const s1 = soft(u * 2.3 / D + f.seed * 3, v * 2.3 / D + f.seed), s2 = grit(u * 1.6 + f.seed, v * 1.6 + f.seed * 5);
            let dull = 0.86 + s1 * 0.24 + (s2 - 0.5) * 0.06;
            if (kind === 'hazard') { const q = (u + v) / (5 * D); if (q - Math.floor(q) < 0.5) { r = g = b = 0.012; } }
            else if (kind === 'vent') { const q = v / (2.2 * D); if (q - Math.floor(q) < 0.45) { r *= 0.12; g *= 0.12; b *= 0.12; shine = 0; metal = 0; } }
            else if (kind === 'cube') {
                const a = u / f.U * 3, d = v / f.V * 3, i = Math.min(2, Math.max(0, Math.floor(a))), j = Math.min(2, Math.max(0, Math.floor(d))), x = a - i, y = d - j;
                if (x > 0.12 && x < 0.88 && y > 0.12 && y < 0.88) { const q = o.stickers[j * 3 + i] || o.light; r = q[0]; g = q[1]; b = q[2]; shine = 0.6; }
            } else if (kind === 'rib') { const q = u / 9, w = q - Math.floor(q), k = w < 0.15 ? 1 : w < 0.5 ? 0 : w < 0.65 ? -1 : 0; if (Math.abs(nz) < 0.5) { nx += k * 0.8 * Math.abs(ny); ny += k * 0.8 * Math.abs(nx); if (w >= 0.5) dull *= 0.72; } }
            else if (kind === 'concrete') {
                const a = soft(u * 0.7 + f.seed, v * 0.7), p = grit(u * 0.9 + f.seed, v * 0.9);
                dull = 0.62 + a * 0.5 + (s2 - 0.5) * 0.20; if (p > 0.955) dull *= 0.55;
                if (Math.abs(nz) < 0.5) { const run = soft(u * 3.1 + f.seed * 7, v * 0.25); if (run > 0.60) dull *= 1 - (run - 0.60) * 1.5; }
                if (Math.abs(soft(u * 0.9 + 60, v * 0.9 + f.seed) - 0.5) < 0.010) dull *= 0.45;
            } else if (kind === 'plate') { const a = (u / 7 + v / 7), q = u / 3.5 - v / 3.5; if (nz > 0.8 && ((Math.floor(a) + Math.floor(q)) & 1) && Math.abs(a - Math.floor(a) - 0.5) < 0.16) dull *= 1.35; }
            // seams between the plates, with a bright lower lip
            if (m.panel && kind !== 'plate') {
                const step = m.panel * D; if (f.U > step * 1.5) { const q = (u - f.U * 0.5) / step + 0.5, w = (q - Math.floor(q)) * step; if (w < 0.62 * D) dull *= 0.38; else if (w < 1.15 * D) dull *= 1.22; }
                if (f.V > step * 1.7) { const q = (v - f.V * 0.42) / (step * 1.3), w = (q - Math.floor(q)) * step * 1.3; if (w < 0.62 * D) dull *= 0.38; else if (w < 1.15 * D) dull *= 1.2; }
            }
            // rivets in the corners
            if (e >= 0 && f.U > 5 * D && f.V > 5 * D && !f.na && kind !== 'glass' && kind !== 'cube') {
                const a = d1 - 1.5 * D, d = d2 - 1.5 * D; if (a * a + d * d < 0.42 * D * D) { dull *= a + d < 0 ? 1.5 : 0.55; metal = 0.8; }
            }
            // the paint is gone at the edges
            if (m.chip) {
                const wear = Math.max(0, soft(u * 5.1 / D + f.seed, v * 5.1 / D + f.seed * 7) - 0.40 + o.hurt * 0.07) * 2.1 * D;
                const nick = o.hurt && soft(u * 4.2 / D + f.seed * 11, v * 1.3 / D + f.seed * 3) > 0.80 - o.hurt * 0.035;
                if (d1 < wear || nick) { r = 0.30; g = 0.31; b = 0.33; metal = 0.9; shine = 0.9; sharp = 26; }
            }
            // soot from hits
            if (o.hurt) {
                const q = soft(u * 1.5 / D + f.seed * 5 + 17, v * 1.5 / D + f.seed * 9), lim = o.hurt > 2 ? 0.30 : o.hurt > 1 ? 0.52 : 0.66;
                if (q > lim) { const k = Math.min(0.93, (q - lim) * 6.5); r = r * (1 - k) + 0.007 * k; g = g * (1 - k) + 0.006 * k; b = b * (1 - k) + 0.006 * k; metal *= 1 - k; shine *= 1 - k; if (o.hurt > 2 && q > lim + 0.40 && s2 > 0.62) { out[0] = 1; out[1] = 0.45 + s2 * 0.3; out[2] = 0.12; return; } }
            }
            // round edges catch the light
            const bev = 0.95 * D; if (e >= 0 && d1 < bev) { const k = (1 - Math.max(0, d1) / bev) * 0.85; nx += E[e + 3] * k; ny += E[e + 4] * k; nz += E[e + 5] * k; }
            const nl = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= nl; ny *= nl; nz *= nl;
            // dust near the ground
            if (o.dust) { const k = Math.max(0, 1 - z / o.dust) * (0.35 + s1 * 0.5); r += (0.085 - r) * k; g += (0.072 - g) * k; b += (0.055 - b) * k; metal *= 1 - k; shine *= 1 - k; }
            const day = Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]) * sun, side = Math.max(0, nx * 0.80 + ny * 0.52 + nz * 0.25), up = nz * 0.5 + 0.5;
            const hv = Math.max(0, nx * HALF[0] + ny * HALF[1] + nz * HALF[2]), ev = Math.max(0, nx * EYE[0] + ny * EYE[1] + nz * EYE[2]);
            const spec = hv < 0.70 || sun === 0 ? 0 : Math.pow(hv, sharp) * shine * sun * 1.5, e1 = 1 - ev, rz = 2 * ev * nz - EYE[2], ry = 2 * ev * ny - EYE[1];
            // what the metal mirrors: dark floor, bright hall lamps, a cool ceiling
            const mirror = (rz < 0 ? 0.10 + 0.10 * (1 + rz) : 0.22 + rz * 0.5 + (rz > 0.52 && rz < 0.80 ? 0.75 : 0) + (ry > 0.75 ? 0.2 : 0)) * open, rim = e1 * e1 * e1 * 0.35 * open;
            const body = 1 - metal * 0.62, sunR = day * 1.62, sunG = day * 1.52, sunB = day * 1.36, am = (0.17 + 0.25 * up) * open;
            r *= dull; g *= dull; b *= dull;
            const mr = 0.35 + metal * 0.65, x = metal * mirror * 1.15 + rim;
            let R = r * (sunR + am * 0.92 + side * 0.20 * open) * body + r * x * mr * 1.8 + spec * (r * metal + 0.8 * (1 - metal) + 0.2);
            let G = g * (sunG + am * 1.00 + side * 0.27 * open) * body + g * x * mr * 1.8 + spec * (g * metal + 0.8 * (1 - metal) + 0.2);
            let B = b * (sunB + am * 1.22 + side * 0.40 * open) * body + b * x * mr * 1.8 + spec * (b * metal + 0.78 * (1 - metal) + 0.2);
            if (kind === 'glass') { const k = Math.max(0, 1 - v / f.V) * 0.55 + (d1 < 0.7 * D ? 0.5 : 0); R += o.light[0] * k * 0.8 + (rz > 0.45 ? 0.16 : 0); G += o.light[1] * k * 0.8 + (rz > 0.45 ? 0.19 : 0); B += o.light[2] * k * 0.8 + (rz > 0.45 ? 0.23 : 0); }
            R = R / (1 + R * 0.28); G = G / (1 + G * 0.28); B = B / (1 + B * 0.28);
            out[0] = Math.sqrt(Math.min(1, R)); out[1] = Math.sqrt(Math.min(1, G)); out[2] = Math.sqrt(Math.min(1, B));
        }

        // ------------------------------------------------------------- the painter: shapes -> picture
        const FAR = -1e6, LM = 112;
        const desk = () => ({ z: new Float32Array(0), id: new Int16Array(0), sh: new Float32Array(LM * LM), im: new Map() }); // two desks: an urgent picture must not touch a half finished one
        const deskNow = desk(), deskLater = desk();
        // one flat piece into a depth picture; q = [x, y, depth] per corner
        function fillFace(q, w, h, zb, ib, id) {
            const n = q.length; let i0 = 0, area = 0, bi = 1, bj = 2;
            for (let i = 1; i < n - 1; i++) { const a = (q[i][0] - q[0][0]) * (q[i + 1][1] - q[0][1]) - (q[i + 1][0] - q[0][0]) * (q[i][1] - q[0][1]); if (Math.abs(a) > Math.abs(area)) { area = a; bi = i; bj = i + 1; } }
            if (Math.abs(area) < 0.02) return;
            const ax = q[bi][0] - q[i0][0], ay = q[bi][1] - q[i0][1], bx = q[bj][0] - q[i0][0], by = q[bj][1] - q[i0][1], da = q[bi][2] - q[i0][2], db = q[bj][2] - q[i0][2];
            const zx = (da * by - db * ay) / area, zy = (db * ax - da * bx) / area, zc = q[i0][2] - zx * q[i0][0] - zy * q[i0][1];
            let y0 = 1e9, y1 = -1e9; for (const p of q) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
            y0 = Math.max(0, Math.ceil(y0 - 0.5)); y1 = Math.min(h - 1, Math.floor(y1 - 0.5));
            for (let y = y0; y <= y1; y++) {
                const yy = y + 0.5; let l = 1e9, r = -1e9;
                for (let i = 0; i < n; i++) { const a = q[i], b = q[i + 1 === n ? 0 : i + 1]; if ((a[1] <= yy) !== (b[1] <= yy)) { const x = a[0] + (b[0] - a[0]) * (yy - a[1]) / (b[1] - a[1]); if (x < l) l = x; if (x > r) r = x; } }
                l = Math.max(0, Math.ceil(l - 0.5)); r = Math.min(w - 1, Math.floor(r - 0.5));
                let d = zx * (l + 0.5) + zy * yy + zc, k = y * w + l;
                for (let x = l; x <= r; x++, k++, d += zx) if (d > zb[k]) { zb[k] = d; if (ib) ib[k] = id; }
            }
        }
        // cell = { w, h, ax, ay, k }: size in dots, where the ground point is, dots per arena unit
        function* paintKit(K, cell, o, d) {
            const S = 2, w = cell.w * S, h = cell.h * S, k = cell.k * S, ox = cell.ax * S, oy = cell.ay * S, len = w * h, fs = K.faces;
            if (d.z.length < len) { d.z = new Float32Array(len); d.id = new Int16Array(len); }
            const zb = d.z, ib = d.id, sh = d.sh; zb.fill(FAR, 0, len); ib.fill(-1, 0, len); sh.fill(FAR);
            let far = 1; for (const f of fs) for (const p of f.P) far = Math.max(far, Math.abs(p[0]), Math.abs(p[1]), Math.abs(p[2] - (o.mid || 0)));
            const lk = LM / 2 / (far * 1.35), mid = o.mid || 0;
            for (let i = 0; i < fs.length; i++) {
                const f = fs[i];
                fillFace(f.P.map((p) => { const z = p[2] - mid; return [(p[0] * SA[0] + p[1] * SA[1] + z * SA[2]) * lk + LM / 2, (p[0] * SB[0] + p[1] * SB[1] + z * SB[2]) * lk + LM / 2, p[0] * SUN[0] + p[1] * SUN[1] + z * SUN[2]]; }), LM, LM, sh, null, 0);
                if (f.nx * EYE[0] + f.ny * EYE[1] + f.nz * EYE[2] <= 0.004) continue;
                const q = f.P.map((p) => [p[0] * KX * k + ox, (p[1] * KY - p[2] * KZ) * k + oy, p[1] * KZ + p[2] * KY]);
                fillFace(q, w, h, zb, ib, i);
                // where on the piece is a dot? u and v grow evenly over the picture
                let area = 0, a = 1, b = 2; for (let j = 1; j < q.length - 1; j++) { const t = (q[j][0] - q[0][0]) * (q[j + 1][1] - q[0][1]) - (q[j + 1][0] - q[0][0]) * (q[j][1] - q[0][1]); if (Math.abs(t) > Math.abs(area)) { area = t; a = j; b = j + 1; } }
                if (Math.abs(area) < 0.02) area = 0.02;
                const ax = q[a][0] - q[0][0], ay = q[a][1] - q[0][1], bx = q[b][0] - q[0][0], by = q[b][1] - q[0][1]; f.t = [];
                for (let c = 0; c < 2; c++) { const da = f.uv[a][c] - f.uv[0][c], db = f.uv[b][c] - f.uv[0][c], x = (da * by - db * ay) / area, y = (db * ax - da * bx) / area; f.t.push(x, y, f.uv[0][c] - x * q[0][0] - y * q[0][1]); }
                if (i % 60 === 59) yield 0;
            }
            yield 0;
            let im = d.im.get(cell); if (!im) d.im.set(cell, im = cell.g.createImageData(cell.w, cell.h)); const px = im.data, near = Math.max(2, Math.round(2.0 * k * o.detail)), wide = Math.max(4, Math.round(5.0 * k * o.detail));
            const AO = [near, 0, -near, 0, 0, near, 0, -near, wide, -(wide >> 1), -wide, -(wide >> 1), wide >> 1, wide, -(wide >> 1), wide]; const lim = 7 * o.detail;
            for (let y = 0; y < cell.h; y++) {
                for (let x = 0; x < cell.w; x++) {
                    let R = 0, G = 0, B = 0, n = 0, seen = 0, idA = -1, idB = -1; // four dots give the outline; a dot on a piece that was lit twice is not lit again
                    for (let s = 0; s < 4; s++) {
                        const X = x * 2 + (s & 1), Y = y * 2 + (s === 0 || s === 2 ? s >> 1 : 1 - (s >> 1)), i = Y * w + X, id = ib[i]; if (id < 0) continue;
                        seen++; if (id === idA && idA === idB) continue; idB = idA; idA = id;
                        const f = fs[id], cx = X + 0.5, cy = Y + 0.5, D = zb[i], t = f.t, sy = (cy - oy) / k, wx = (cx - ox) / (KX * k), wy = (KY * sy + KZ * D) / KN, wz = (KY * D - KZ * sy) / KN;
                        let hid = 0; for (let a = 0; a < 16; a += 2) { const p = X + AO[a], q = Y + AO[a + 1]; if (p < 0 || q < 0 || p >= w || q >= h) continue; const e = zb[q * w + p] - D; if (e > 0.7 * o.detail && e < 60) hid += e > lim ? lim / e : 1; }
                        const z = wz - mid, lx = (wx * SA[0] + wy * SA[1] + z * SA[2]) * lk + LM / 2, ly = (wx * SB[0] + wy * SB[1] + z * SB[2]) * lk + LM / 2, ld = wx * SUN[0] + wy * SUN[1] + z * SUN[2] + 0.9 + 0.7 / lk;
                        const li = (ly | 0) * LM + (lx | 0), lit = ((sh[li] > ld ? 0 : 0.5) + (sh[li + 1] > ld ? 0 : 0.25) + (sh[li + LM] > ld ? 0 : 0.25));
                        light(f, t[0] * cx + t[1] * cy + t[2], t[3] * cx + t[4] * cy + t[5], wz, lit, 1 - hid * 0.105, o);
                        R += out[0]; G += out[1]; B += out[2]; n++;
                    }
                    const p = (y * cell.w + x) * 4;
                    if (n) { px[p] = R / n * 255; px[p + 1] = G / n * 255; px[p + 2] = B / n * 255; px[p + 3] = seen * 63.75; } else px[p + 3] = 0;
                }
                if (y % 10 === 9) yield 0;
            }
            return im;
        }
        // the shadow on the ground, soft
        function shadowOf(K, cell) {
            const w = cell.w, h = cell.h, k = cell.k, a = new Float32Array(w * h).fill(FAR), b = new Float32Array(w * h), t = new Float32Array(w * h);
            for (const f of K.faces) fillFace(f.P.map((p) => { const x = p[0] - SUN[0] / SUN[2] * p[2] * 0.62, y = p[1] - SUN[1] / SUN[2] * p[2] * 0.62; return [x * KX * k + cell.ax, y * KY * k + cell.ay, 0]; }), w, h, a, null, 0);
            for (let i = 0; i < a.length; i++) t[i] = a[i] === FAR ? 0 : 1;
            const r = Math.max(1, Math.round(1.3 * k));
            for (let pass = 0; pass < 2; pass++) {
                for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x < w; x++) { s += (x + r < w ? t[y * w + x + r] : 0) - (x - r - 1 >= 0 ? t[y * w + x - r - 1] : 0); if (x >= 0) b[y * w + x] = s / (2 * r + 1); } }
                for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y < h; y++) { s += (y + r < h ? b[(y + r) * w + x] : 0) - (y - r - 1 >= 0 ? b[(y - r - 1) * w + x] : 0); if (y >= 0) t[y * w + x] = s / (2 * r + 1); } }
            }
            const im = cell.im || (cell.im = cell.g.createImageData(w, h)); for (let i = 0; i < t.length; i++) { im.data[i * 4] = 3; im.data[i * 4 + 1] = 5; im.data[i * 4 + 2] = 10; im.data[i * 4 + 3] = t[i] * 158; }
            return im;
        }

        // ------------------------------------------------------------- the machines
        // Legs with two bones: hip and foot are given, the knee is found
        function knee(hip, foot, a, b) {
            const dx = foot[0] - hip[0], dz = foot[2] - hip[2], l = Math.min(a + b - 0.05, Math.hypot(dx, dz)), t = Math.acos(Math.max(-1, Math.min(1, (a * a + l * l - b * b) / (2 * a * l)))), dir = Math.atan2(dz, dx) + t;
            return [hip[0] + Math.cos(dir) * a, (hip[1] + foot[1]) / 2, hip[2] + Math.sin(dir) * a];
        }
        const step = (phase, side, far, up) => { const t = phase + (side > 0 ? 0 : Math.PI); return [Math.sin(t) * far, Math.max(0, Math.cos(t)) * up]; };
        function mechLegs(turn, phase, stand) {
            const K = kit(turn);
            for (const s of [-1, 1]) {
                const [sx, lift] = stand ? [s * 1.4 - 0.5, 0] : step(phase, s, 7.4, 4.2), hip = [0, s * 4.4, 20.5], foot = [sx - 1, s * 7.4, 4.4 + lift], kn = knee(hip, foot, 9.4, 9.6);
                K.bar([hip[0], s * 2.5, hip[2]], [hip[0], s * 7.2, hip[2]], 2.9, 2.9, DARK, CHROME);
                let l = K.along(hip, kn); K.box(0, 0, l * 0.52, 6.0, 5.4, l * 0.9, STEEL).box(1.6, s * 0.4, l * 0.5, 5.6, 6.8, l * 0.68, ARMOR, { tx: 0.8 }).pop();
                K.bar([kn[0], s * 3.4 + kn[1] * 0.0 + s * 0.2, kn[2]], [kn[0], s * 8.4, kn[2]], 2.3, 2.3, DARK, CHROME, 8);
                l = K.along(foot, kn); K.box(0, 0, l * 0.5, 4.8, 4.8, l, DARK).box(1.0, s * 0.3, l * 0.52, 7.6, 7.6, l * 0.74, ARMOR, { tx: 1.05, ty: 1.08 }).box(5.0, s * 0.3, l * 0.86, 2.4, 6.0, l * 0.42, PAINT).pop();
                K.bar([foot[0] - 3.6, foot[1], foot[2] + 0.4], [kn[0] - 3.2, kn[1], kn[2] - 1.5], 0.85, 0.85, CHROME, null, 6);
                K.box(foot[0] + 1.0, foot[1], lift + 1.7, 12.5, 7.6, 3.6, STEEL, { tx: 0.72, ty: 0.8, sx: -0.6 }).box(foot[0] + 5.6, foot[1], lift + 1.9, 5.0, 8.2, 3.6, ARMOR, { tx: 0.55, sx: -0.7 }).box(foot[0] - 4.2, foot[1], lift + 1.2, 3.4, 4.2, 2.4, DARK);
            }
            K.box(-0.4, 0, 21.8, 8.2, 8.4, 5.6, STEEL, { ty: 1.15 }).box(3.9, 0, 21.2, 2.6, 4.6, 6.4, ARMOR, { ty: 1.4, tx: 1.3 }).box(-4.6, 0, 21.8, 2.2, 7.4, 4.4, DARK);
            return K;
        }
        function mechBody(turn, kick, slot) {
            const K = kit(turn), q = kick * 4.6;
            K.bar([0, 0, 23], [0, 0, 27], 5.0, 5.4, DARK, null, 12);
            // chest and belly
            K.box(0.4, 0, 28.2, 9.5, 11, 4.6, STEEL, { tx: 1.25, ty: 1.35 });
            K.box(0.2, 0, 34.6, 12.4, 16.4, 9.4, PAINT, { tx: 0.86, ty: 1.05, sx: -0.6 });
            K.box(6.4, -4.6, 34.0, 3.2, 6.4, 7.6, PAINT, { tx: 0.7, sx: -0.8 }).box(6.4, 4.6, 34.0, 3.2, 6.4, 7.6, PAINT, { tx: 0.7, sx: -0.8 });
            K.box(6.0, 0, 28.6, 3.4, 9.0, 3.6, DARK, { ty: 1.2 }).bar([6.2, 0, 32.4], [8.7, 0, 32.4], 2.9, 2.5, STEEL, GLOW, 12);
            K.box(0.4, -5.9, 39.7, 7.6, 2.2, 1.4, HAZARD).box(0.4, 5.9, 39.7, 7.6, 2.2, 1.4, WHITE);
            // head with visor and sensor
            K.bar([-0.6, 0, 38.8], [-0.6, 0, 41], 3.0, 2.6, DARK, null, 8);
            K.box(0.2, 0, 43.6, 8.6, 7.4, 5.8, PAINT, { tx: 0.74, ty: 0.80, sx: -0.6 }).box(4.2, 0, 43.4, 2.2, 6.8, 2.7, GLOW, { tx: 0.9, ty: 0.95, sx: -0.3 }).box(3.8, 0, 41.1, 3.0, 5.0, 2.0, DARK);
            K.box(-0.8, 0, 47.0, 5.6, 1.7, 1.5, WHITE, { tx: 0.7 }).box(-0.4, 4.3, 43.6, 3.4, 1.4, 3.4, STEEL).box(-0.4, -4.3, 43.6, 3.4, 1.4, 3.4, STEEL);
            K.bar([-3.2, -4.6, 44], [-4.6, -5.2, 55.5], 0.55, 0.4, STEEL, null, 5).box(-4.7, -5.2, 55.8, 1.5, 1.5, 1.5, GLOW);
            // power pack on the back with a cube cell on top
            K.box(-9.0, 0, 33.6, 7.4, 13.0, 12.0, STEEL, { back: VENT, tx: 0.86, ty: 0.92 }).box(-9.0, 0, 40.6, 6.8, 6.8, 2.2, DARK, { top: CUBE });
            for (const s of [-1, 1]) K.bar([-11.2, s * 5.6, 30], [-11.8, s * 5.8, 42.4], 1.75, 1.6, DARK, RUBBER, 8);
            for (const s of [-1, 1]) {
                K.bar([0, s * 8, 36.4], [0, s * 12, 36.4], 2.9, 2.9, DARK, null, 8);
                // big shoulder plates in two layers
                K.push(0, s * 13.4, 37.2, 0, 0, s * 0.16).box(0, 0, 0, 12.4, 8.2, 8.4, PAINT, { tx: 0.76, ty: 0.72, sy: -s * 0.4 }).box(0, s * 1.3, -4.6, 10.2, 6.8, 3.6, ARMOR, { ty: 0.94 }).box(0, -s * 0.6, 4.6, 6.4, 3.8, 1.0, s > 0 ? WHITE : PAINT2);
                if (s > 0) for (let i = 0; i <= Math.min(3, slot); i++) K.box(-2.1 + i * 1.75, -0.6, 5.3, 0.9, 2.6, 0.5, DARK);
                K.pop();
            }
            // right arm holds the big rifle
            const g = 7.6;
            K.box(0.4, 13.2, 28.6, 5.0, 4.8, 8.6, STEEL).bar([0.8, 10.4, 24.6], [0.8, 16, 24.6], 2.6, 2.6, DARK, CHROME, 8);
            K.push(-q, 0, 0);
            K.box(5.2, 12.0, 23.2, 9.6, 5.4, 5.4, ARMOR, { tx: 0.9 }).box(6.4, 14.4, 23.4, 6.4, 1.6, 4.6, PAINT);
            K.box(8.6, g, 22.4, 16.5, 4.4, 6.0, DARK, { tx: 0.92 }).box(10.2, g, 26.3, 11.0, 2.2, 1.9, STEEL).box(4.6, g, 28.1, 5.4, 2.4, 2.4, STEEL, { front: GLOW }).box(7.4, g, 17.4, 4.2, 3.2, 5.4, STEEL, { sx: -1.6 }).box(11.2, g - 2.3, 22.6, 7.2, 0.9, 2.0, PAINT);
            K.bar([16, g, 22.6], [27.2, g, 22.6], 1.35, 1.35, CHROME, null, 8).bar([16, g, 22.6], [21.6, g, 22.6], 2.1, 2.1, STEEL, null, 8).bar([25.0, g, 22.6], [28.8, g, 22.6], 2.2, 2.2, DARK, RUBBER, 8);
            K.pop();
            // left arm holds the front of the rifle and carries a small shield
            K.box(1.0, -13.0, 28.8, 5.0, 4.8, 8.2, STEEL).bar([1.6, -15.6, 24.8], [1.6, -10.4, 24.8], 2.6, 2.6, DARK, CHROME, 8);
            K.push(2.2, -12.4, 24.2, 0.42, 0, 0).box(5.6, 0, 0, 11.4, 5.0, 5.0, ARMOR, { tx: 0.92 }).box(6.0, -3.4, 0.6, 13.6, 1.9, 10.4, PAINT, { tx: 0.76 }).box(6.0, -4.5, 0.4, 3.2, 0.8, 7.4, HAZARD).box(12.6, 0.3, -0.2, 3.8, 3.8, 3.8, DARK).pop();
            return K;
        }
        function mechWreck(turn) {
            const K = kit(turn);
            K.push(-1, 0, 5.6, 0.2, 0.30, 0.16).box(0, 0, 0, 15, 16.5, 9.2, PAINT, { tx: 0.84, ty: 0.9 }).box(7, 0, -0.6, 3, 9, 5, DARK).box(-9, 0, 0, 6, 12, 9, STEEL, { back: VENT }).bar([4, 0, 4], [4.6, 0, 6.6], 3, 2.4, STEEL, RUBBER, 10).pop();
            K.push(11, -7, 3.6, 0.7, 0.5, 0.9).box(0, 0, 0, 8.6, 7.2, 5.6, PAINT, { tx: 0.76 }).box(4, 0, 0, 1.6, 6.4, 2.6, RUBBER).pop();
            K.push(-6, 13, 3.0, 0.9, 0.25, 0.4).box(0, 0, 0, 12, 7.6, 6.4, PAINT, { tx: 0.75, ty: 0.74 }).pop();
            K.push(3, -14, 2.4, -0.7, 0.05, 0).box(0, 0, 0, 13, 5, 4.4, ARMOR).bar([6, 0, 0], [14, 1, 0], 1.6, 1.4, CHROME, null, 8).pop();
            K.push(8, 11, 1.9, 0.5, -0.06, 0.2).box(0, 0, 0, 16, 4.4, 4, DARK).bar([8, 0, 0], [19, 0, 0], 1.4, 1.4, STEEL, RUBBER, 8).pop();
            K.push(-12, -8, 2.4, 2.4, 0.1, 0).box(0, 0, 0, 12, 5.4, 4.4, STEEL).box(6, 0, 0.4, 5, 6.4, 4, ARMOR).pop();
            K.bar([-3, 3, 9], [-6, 5, 17], 0.6, 0.45, STEEL, null, 5);
            for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 15 + (i * 5) % 7; K.push(Math.cos(a) * r, Math.sin(a) * r, 0.7, a).box(0, 0, 0, 2.4 + i % 3, 2, 1.3, i % 2 ? STEEL : PAINT).pop(); }
            return K;
        }
        const GUN = mat('#3c4148', 0.8, 0.8, 30), RED = mat('#8f1717', 0.15, 0.6, 28, '', { chip: true, panel: 6.2 }), RED2 = mat('#c2410c', 0.1, 0.5, 24, '', { chip: true }), IRON = mat('#59606a', 0.55, 0.55, 24, '', { chip: true, panel: 6.2 }), EYES = mat('#ff2a16', 0, 0, 1, 'hot');
        function bossLegs(turn, phase, stand) {
            const K = kit(turn);
            for (const s of [-1, 1]) {
                const [sx, lift] = stand ? [s * 2, 0] : step(phase, s, 10, 7), hip = [0, s * 11, 38], foot = [sx - 1, s * 15.5, 8 + lift], kn = knee(hip, foot, 17, 18);
                K.bar([0, s * 6, 38], [0, s * 19, 38], 6.4, 6.4, GUN, CHROME, 12).bar([0, s * 18.6, 38], [0, s * 20, 38], 4, 4, RED2, RED2, 10);
                let l = K.along(hip, kn); K.box(0, 0, l * 0.5, 11, 11, l, GUN).box(3.0, s, l * 0.5, 11.5, 15, l * 0.80, IRON, { tx: 0.86 }).box(8.2, s, l * 0.55, 3.6, 11, l * 0.56, RED, { tx: 0.8 }).pop();
                K.bar([kn[0], kn[1] - 7, kn[2]], [kn[0], kn[1] + 7, kn[2]], 4.8, 4.8, GUN, CHROME, 10);
                l = K.along(foot, kn); K.box(0, 0, l * 0.5, 7.5, 7.5, l, GUN).box(1.4, 0, l * 0.50, 14.5, 16.5, l * 0.78, IRON, { tx: 1.08, ty: 1.06 }).box(9.4, 0, l * 0.62, 3.8, 12, l * 0.66, RED, { tx: 0.8 }).box(11.4, 0, l * 0.40, 1.0, 9, 3.4, HAZARD).pop();
                for (const e of [-3, 3]) K.bar([foot[0] - 8, foot[1] + e, foot[2]], [hip[0] - 7.5, hip[1] + e + s * 1.5, hip[2] - 4], 1.5, 1.5, CHROME, null, 7).bar([foot[0] - 8, foot[1] + e, foot[2]], [(foot[0] + hip[0]) / 2 - 7.8, (foot[1] + hip[1]) / 2 + e, (foot[2] + hip[2]) / 2 - 2], 2.4, 2.4, GUN, null, 7);
                K.box(foot[0], foot[1], lift + 3.4, 19, 18, 7.2, GUN, { tx: 0.66, ty: 0.7 }).box(foot[0] - 9, foot[1], lift + 2.6, 6, 10, 5.2, IRON, { tx: 0.6, sx: 1 });
                for (const e of [-5.6, 5.6]) K.push(foot[0] + 8, foot[1] + e, lift + 2.9, e * 0.03).box(0.6, 0, 0, 12, 8.6, 6.4, IRON, { tx: 0.45, ty: 0.8, sx: -2 }).box(4.4, 0, -1.2, 3, 4.4, 3, CHROME, { tx: 0.4, sx: -1 }).pop();
            }
            K.box(0, 0, 40, 17, 17, 10, GUN, { ty: 1.2 }).box(8.6, 0, 38.6, 5, 10, 13, IRON, { ty: 1.5 }).box(11, 0, 41.6, 1.6, 8, 4.0, HAZARD).box(-8.8, 0, 40, 4, 14, 8, VENT);
            return K;
        }
        function bossBody(turn, kick) {
            const K = kit(turn), q = kick * 6.5;
            K.bar([0, 0, 43], [0, 0, 49], 12.5, 13.5, GUN, null, 16).bar([0, 0, 47], [0, 0, 49.6], 14.5, 14.5, RED2, GUN, 16);
            K.box(0, 0, 53.4, 21, 27, 8, GUN, { tx: 1.2, ty: 1.16 });
            K.box(-1, 0, 65, 26, 33, 16.5, RED, { tx: 0.80, ty: 0.94, sx: -1.2 });
            // armour in layers around the burning core
            for (const s of [-1, 1]) K.push(11.6, s * 11.4, 64.4, s * 0.26).box(0, 0, 0, 6, 11.5, 16.5, IRON, { tx: 0.7, sx: -1.6 }).box(2.6, 0, -3.6, 3, 8.6, 7.4, RED, { tx: 0.7, sx: -0.8 }).pop();
            K.box(11.4, 0, 55.2, 6, 15, 5, IRON, { tx: 0.8 }).box(11.4, 0, 73.0, 5, 13, 3.6, IRON);
            K.bar([9, 0, 64], [14.6, 0, 64], 8.0, 7.6, GUN, DARK, 16).bar([14, 0, 64], [15.6, 0, 64], 6.1, 5.4, CHROME, HOT, 16);
            for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.5; K.bar([14, Math.cos(a) * 7, 64 + Math.sin(a) * 7], [16, Math.cos(a) * 7, 64 + Math.sin(a) * 7], 1.1, 1.1, BRASS, null, 6); }
            K.box(-2, 0, 74.2, 9, 9, 2.2, GUN, { top: CUBE });
            // head with sensors, low between the shoulders
            K.push(6, 0, 78).box(0, 0, 0, 14, 13, 8.6, IRON, { tx: 0.72, ty: 0.78, sx: -1.6 }).box(6.4, 0, 0.4, 2.4, 11, 2.7, EYES, { ty: 0.95, sx: -0.6 }).box(6.2, 0, -3.2, 4, 8, 3.2, GUN).box(-1, 0, 4.6, 9, 4, 2.4, RED, { tx: 0.6 });
            K.box(6.6, 0, 3.2, 1.6, 2.6, 1.8, EYES).bar([-3, 6, 2], [-6, 7.6, 15], 0.8, 0.5, GUN, null, 5).bar([-3, -6, 2], [-5, -7.4, 11], 0.8, 0.5, GUN, null, 5).box(-6, 7.6, 15.4, 2, 2, 2, EYES).pop();
            // engine and chimneys
            K.box(-15.5, 0, 63, 9, 24, 18, GUN, { back: VENT, tx: 0.86 });
            for (const s of [-1, 1]) K.bar([-17, s * 7.4, 66], [-19.4, s * 8, 86], 3.0, 2.7, STEEL, RUBBER, 10).bar([-18.6, s * 7.8, 79.6], [-19.6, s * 8.1, 86.6], 3.6, 3.5, GUN, RUBBER, 10);
            for (const s of [-1, 1]) {
                K.bar([0, s * 14, 66], [0, s * 22, 66], 6, 6, GUN, null, 12);
                K.push(-1, s * 24, 67.5, 0, 0, s * 0.12).box(0, 0, 0, 22, 13, 15, RED, { tx: 0.78, ty: 0.74 }).box(0, s * 1.8, -8, 18, 11, 6, IRON, { ty: 0.94 }).box(0, s * 5.6, 0.4, 12, 1.8, 6, HAZARD, { tx: 0.8, sy: -s * 1.4 }).pop();
                // missile box on the shoulder
                K.push(-2, s * 23, 81, 0, -0.10).box(0, 0, 0, 17, 12.6, 9.6, IRON, { front: DARK, tx: 0.96 }).box(-1, 0, 5.2, 11, 8, 1.2, RED2);
                for (let i = 0; i < 6; i++) { const y = (i % 3 - 1) * 3.9, z = i < 3 ? -2.2 : 2.2; K.bar([7.4, y, z], [9.4, y, z], 1.75, 1.75, GUN, RUBBER, 8).bar([8.4, y, z], [11.0, y, z], 1.25, 0.35, RED2, WHITE, 6); }
                K.pop();
                // arm and cannon with two barrels
                K.box(0, s * 24, 54, 9, 8.4, 15, GUN).bar([1, s * 19.4, 46], [1, s * 29.6, 46], 5, 5, GUN, CHROME, 12).box(2, s * 23, 46, 11, 6.4, 8, IRON);
                K.push(-q, s * 18.6, 39.4);
                K.box(9, 0, 0, 22, 11, 11.5, IRON, { tx: 0.92, ty: 0.86 }).box(9, 0, 6.3, 14, 5.6, 2.2, RED).box(-3.4, 0, 0, 5, 9, 9, GUN, { back: VENT }).box(9, s * 5.4, -0.6, 13, 1.4, 5, HAZARD).box(4, 0, -7.4, 8, 6, 4.4, BRASS);
                for (const e of [-2.7, 2.7]) K.bar([19, e, 0], [32, e, 0], 2.1, 2.0, GUN, RUBBER, 9).bar([29.6, e, 0], [34.4, e, 0], 2.8, 2.8, STEEL, RUBBER, 9);
                K.box(23.4, 0, 0, 3.4, 10, 6.6, STEEL).box(27.4, 0, 0, 2.0, 9.4, 5.8, HOT).pop();
            }
            return K;
        }
        function crate() {
            const K = kit(-0.35);
            K.box(0, 0, 4.4, 17, 12, 8.8, OLIVE, { top: DARK }).box(0, 0, 4.6, 3.2, 12.8, 9.4, HAZARD, { top: DARK }).box(8.6, 0, 5, 0.8, 5, 2, STEEL);
            for (let i = 0; i < 5; i++) { const x = (i - 2) * 3.1, y = i % 2 ? 2.3 : -2.0; K.bar([x, y, 7], [x, y, 13], 1.5, 1.5, BRASS, null, 8).bar([x, y, 13], [x, y, 16.6], 1.35, 0.35, i % 2 ? CHROME : RED2, null, 8); }
            return K;
        }

        // ------------------------------------------------------------- picture sheets: the newest pictures stay, the oldest go
        function shelf(w, h, ax, ay, k, most) {
            const across = Math.max(1, Math.floor(1000 / w)), down = Math.max(1, Math.floor(1000 / h));
            return { w, h, ax, ay, k, across, down, most, pages: [], all: new Map(), n: 0, g: null, im: null };
        }
        let tick = 0;
        function store(S, key, im) {
            let s;
            if (S.n < S.most) {
                const per = S.across * S.down, page = Math.floor(S.n / per), i = S.n % per; S.n++;
                if (!S.pages[page]) S.pages[page] = sheet(S.across * S.w, S.down * S.h);
                s = { c: S.pages[page].c, g: S.pages[page].g, x: (i % S.across) * S.w, y: Math.floor(i / S.across) * S.h, used: 0 };
            } else {
                let old = null, name = ''; for (const [q, v] of S.all) if (!old || v.used < old.used) { old = v; name = q; }
                S.all.delete(name); s = old;
            }
            s.g.putImageData(im, s.x, s.y); s.used = tick; S.all.set(key, s);
            return s;
        }
        const brush = sheet(2, 2).g;
        const body = shelf(88, 118, 44, 84, 1.42, 330), legs = shelf(74, 76, 37, 48, 1.42, 190), shade = shelf(96, 74, 38, 44, 1.0, 50), wrecks = shelf(100, 84, 50, 50, 1.42, 12), small = shelf(44, 50, 22, 36, 1.42, 4);
        const big = shelf(132, 196, 66, 142, 1.3, 105), bigLegs = shelf(104, 110, 52, 78, 1.3, 100), bigShade = shelf(150, 120, 52, 72, 0.9, 20);
        for (const s of [body, legs, shade, wrecks, small, big, bigLegs, bigShade]) s.g = brush;

        // ---- the to-do list: a few milliseconds of work in each picture of the game
        const todo = new Map(); let busy = null;
        function recipe(kind, paint, a, b, c) {
            switch (kind) {
                case 'body': return [body, () => mechBody(a / 32 * Math.PI * 2, b, paint.slot), look(paint, { hurt: c, mid: 30 })];
                case 'legs': return [legs, () => mechLegs(a / 16 * Math.PI * 2, b / 8 * Math.PI * 2, b < 0), look({ main: '#aab2ba' }, { dust: 9, mid: 12 })];
                case 'wreck': return [wrecks, () => mechWreck(0.5 + a), look(paint, { hurt: 3, mid: 5 })];
                case 'crate': return [small, crate, look(null, { mid: 8 })];
                case 'big': return [big, () => bossBody(a / 24 * Math.PI * 2, b), look(null, { hurt: c, mid: 62, detail: 1.6, stickers: 0, main: '#8f1717' })];
                default: return [bigLegs, () => bossLegs(a / 16 * Math.PI * 2, b / 8 * Math.PI * 2, b < 0), look(null, { dust: 16, mid: 24, detail: 1.6 })];
            }
        }
        const HOTCUBE = ['#7f1d1d', '#f97316', '#7f1d1d', '#ef4444', '#fde047', '#ef4444', '#7f1d1d', '#f97316', '#7f1d1d'].map(hex);
        const nameOf = (kind, paint, a, b, c) => `${kind}|${paint && kind !== 'legs' ? paint.key : ''}|${a}|${b}|${c}`;
        function start(key, r, d) { if (r[0] === big) r[2].stickers = HOTCUBE; const K = r[1](), it = paintKit(K, r[0], r[2], d); return { key, S: r[0], it }; }
        function finishStep(job) { let s; do s = job.it.next(); while (!s.done); return s.value; }
        const finish = (job) => store(job.S, job.key, finishStep(job));
        // near() = other names that are good enough until the right picture is ready
        function get(kind, paint, a, b, c, near) {
            const key = nameOf(kind, paint, a, b, c), S = recipeShelf(kind); let s = S.all.get(key);
            if (!s) {
                if (!todo.has(key) && (!busy || busy.key !== key) && todo.size < 400) todo.set(key, [kind, paint, a, b, c]);
                if (near) for (const q of near()) { s = S.all.get(nameOf(kind, paint, q[0], q[1], q[2])); if (s) break; }
                if (!s) { todo.delete(key); s = finish(start(key, recipe(kind, paint, a, b, c), deskNow)); }
            }
            s.used = tick; return s;
        }
        const recipeShelf = (kind) => (kind === 'body' ? body : kind === 'legs' ? legs : kind === 'wreck' ? wrecks : kind === 'crate' ? small : kind === 'big' ? big : bigLegs);
        function work(ms) {
            const t = nowMs(); let n = 0;
            while (n++ < 160 && nowMs() - t < ms) {
                if (!busy) {
                    let key = ''; for (const k of todo.keys()) key = k; if (!key) return false; // the newest wish comes first
                    const j = todo.get(key); todo.delete(key); const r = recipe(j[0], j[1], j[2], j[3], j[4]); if (r[0].all.has(key)) continue;
                    busy = start(key, r, deskLater);
                }
                const s = busy.it.next(); if (s.done) { store(busy.S, busy.key, s.value); busy = null; }
            }
            return Boolean(busy || todo.size);
        }
        function wish(kind, paint, a, b, c) { const key = nameOf(kind, paint, a, b, c); if (!recipeShelf(kind).all.has(key) && !todo.has(key)) { const old = Array.from(todo); todo.clear(); todo.set(key, [kind, paint, a, b, c]); for (const q of old) todo.set(q[0], q[1]); } }
        const put = (ctx, S, s, x, y, p) => { const k = p / S.k; ctx.drawImage(s.c, s.x, s.y, S.w, S.h, x - S.ax * k, y - S.ay * k, S.w * k, S.h * k); };
        const turnTo = (ang, n) => { const q = Math.round(ang / (Math.PI * 2) * n) % n; return q < 0 ? q + n : q; };
        const around = (a, n, far, bs, cs) => { const o = []; for (const c of cs) for (const b of bs) for (let i = 0; i <= far; i++) { o.push([(a + i) % n, b, c]); if (i) o.push([(a + n - i) % n, b, c]); } return o; };

        // ------------------------------------------------------------- soft light, smoke and fire pictures
        const dots = (w, h, f) => { const s = sheet(w, h), im = s.g.createImageData(w, h); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const c = f(x, y); im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = c[3]; } s.g.putImageData(im, 0, 0); return s.c; };
        const memo = Object.create(null);
        const once = (key, f) => memo[key] || (memo[key] = f());
        const glow = (col) => once('g' + col, () => { const n = parseInt(col.slice(1), 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255; return dots(64, 64, (x, y) => { const d = Math.max(0, 1 - Math.hypot(x - 31.5, y - 31.5) / 31.5), k = d * d, w = Math.min(1, k * k * 1.6); return [r + (255 - r) * w, g + (255 - g) * w, b + (255 - b) * w, k * 255]; }); });
        const puff = (kind, i) => once(kind + i, () => dots(64, 64, (x, y) => {
            const u = (x - 31.5) / 31.5, v = (y - 31.5) / 31.5, d = Math.hypot(u, v), q = soft(x * 0.9 + i * 31, y * 0.9 + i * 17), a = Math.max(0, Math.min(1, (1.0 - d * 1.05 - (1 - q) * 0.62) * 2.6)), l = Math.max(0, Math.min(1, 0.55 - u * 0.25 - v * 0.42 + (q - 0.5) * 0.8));
            if (kind === 'fire') { const h = Math.max(0, Math.min(1, a * 1.1 - d * 0.55 + (q - 0.4) * 0.7)); return [255, 70 + h * 185, 10 + h * h * 190, a * 250]; }
            return kind === 'soot' ? [14 + l * 44, 13 + l * 42, 13 + l * 41, a * 235] : [128 + l * 104, 124 + l * 102, 116 + l * 100, a * 200];
        }));
        const flash = () => once('flash', () => dots(72, 40, (x, y) => { const u = x / 71, v = (y - 19.5) / 19.5, w = (0.20 + 0.75 * Math.sin(Math.min(1, u * 1.25) * Math.PI) * (0.75 + 0.25 * Math.sin(u * 23 + v * 9))) * (1 - u * 0.45), d = Math.abs(v) / Math.max(0.03, w), a = Math.max(0, 1 - d) * (1 - u) * 1.7, h = Math.min(1, a * a); return [255, 150 + h * 105, 40 + h * 200, Math.min(1, a) * 255]; }));
        const scorch = () => once('scorch', () => dots(96, 96, (x, y) => { const u = (x - 47.5) / 47.5, v = (y - 47.5) / 47.5, d = Math.hypot(u, v), a = Math.atan2(v, u), q = soft(a * 14 + 60, d * 20) * 0.5 + soft(x, y) * 0.5, k = Math.max(0, 1 - d * (0.9 + q * 0.7)); return [10, 9, 9, Math.min(1, k * 1.8) * 215]; }));
        const hole = () => once('hole', () => dots(16, 16, (x, y) => { const u = (x - 7.5) / 7.5, v = (y - 7.5) / 7.5, d = Math.hypot(u, v) + (soft(x * 5, y * 5) - 0.5) * 0.5; if (d < 0.36) return [8, 8, 9, 255]; if (d < 0.56) return v > 0 ? [205, 205, 200, 235] : [48, 46, 46, 235]; return [26, 25, 25, Math.max(0, 1 - d) * 300]; }));

        // ------------------------------------------------------------- walls: every dot asks which side of which box it sees
        function paintWall(cam, boxes, o) {
            let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
            for (const b of boxes) for (const x of [b.x0, b.x1]) for (const y of [b.y0, b.y1]) for (const z of [b.z0, b.z1]) { const p = cam.project(x, y, z); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
            x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(W, Math.ceil(x1)); y1 = Math.min(H, Math.ceil(y1));
            const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0), s = sheet(w, h), im = s.g.createImageData(w, h), px = im.data;
            const B = cam.depthBase, T = cam.tiltStrength / cam.halfH;
            for (const b of boxes) {
                const U = b.x1 - b.x0, V = b.y1 - b.y0, Z = b.z1 - b.z0, edge = (u, v) => [1, 0, 0, -1, 0, 0, -1, 0, u, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, -1, v, 0, 0, 0];
                const f = (m, nx, ny, nz, u, v, a, c, seed) => { const E = edge(u, v); E[3] = -a[0]; E[4] = -a[1]; E[5] = -a[2]; E[9] = a[0]; E[10] = a[1]; E[11] = a[2]; E[15] = -c[0]; E[16] = -c[1]; E[17] = -c[2]; E[21] = c[0]; E[22] = c[1]; E[23] = c[2]; return { m, nx, ny, nz, U: u, V: v, E, seed: (seed + (b.x0 * 3 + b.y0 * 7 | 0)) & 127, na: null }; };
                b.front = f(b.front || b.m, 0, 1, 0, U, Z, [1, 0, 0], [0, 0, -1], 3); b.topf = f(b.top || b.m, 0, 0, 1, U, V, [1, 0, 0], [0, 1, 0], 31); b.sideL = f(b.side || b.m, -1, 0, 0, V, Z, [0, 1, 0], [0, 0, -1], 57); b.sideR = f(b.side || b.m, 1, 0, 0, V, Z, [0, 1, 0], [0, 0, -1], 71);
            }
            const many = boxes.length, Q = new Float64Array(many * 11), SXC = cam.screenCx, SYC = cam.screenCy, CX = cam.cx, CY = cam.cy;
            boxes.forEach((b, i) => {
                let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9; for (const X of [b.x0, b.x1]) for (const Y of [b.y0, b.y1]) for (const Z of [b.z0, b.z1]) { const p = cam.project(X, Y, Z); bx0 = Math.min(bx0, p.x); bx1 = Math.max(bx1, p.x); by0 = Math.min(by0, p.y); by1 = Math.max(by1, p.y); }
                const left = b.x0 > CX ? 1 : (b.x1 > CX ? 0 : -1); Q.set([b.x0, b.x1, b.y0, b.y1, b.z0, b.z1, bx0 - SXC, bx1 - SXC, by0 - SYC, by1 - SYC, left], i * 11);
            });
            const HI = new Int32Array(4), HF = new Int32Array(4), HV = new Float64Array(12);
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
                let R = 0, G = 0, Bl = 0, n = 0, seen = 0;
                for (let s4 = 0; s4 < 4; s4++) {
                    const sx = x + x0 + 0.25 + (s4 & 1) * 0.5 - SXC, sy = y + y0 + 0.25 + (s4 >> 1) * 0.5 - SYC; let hit = -1, hf = 0, hy = -1e9, hz = 0, hu = 0, hv = 0;
                    for (let i = 0, j = 0; i < many; i++, j += 11) {
                        if (sx < Q[j + 6] || sx > Q[j + 7] || sy < Q[j + 8] || sy > Q[j + 9]) continue;
                        const bx0 = Q[j], bx1 = Q[j + 1], by0 = Q[j + 2], by1 = Q[j + 3], bz0 = Q[j + 4], bz1 = Q[j + 5];
                        // front side: here the size does not change
                        let dy = by1 - CY, p = B / (B - dy * T), wx = CX + sx / (p * KX), z = (dy * KY * p - sy) / (p * KZ);
                        if (wx >= bx0 && wx <= bx1 && z >= bz0 && z <= bz1) { if (by1 > hy) { hit = i; hf = 0; hy = by1; hz = z; hu = wx - bx0; hv = bz1 - z; } continue; }
                        // top: sy = p * (dy * KY - z * KZ) solved for dy
                        dy = (sy * B + bz1 * KZ * B) / (KY * B + sy * T); p = B / (B - dy * T); wx = CX + sx / (p * KX); let wy = CY + dy;
                        if (wx >= bx0 && wx <= bx1 && wy >= by0 && wy <= by1) { if (wy + bz1 * 0.001 > hy) { hit = i; hf = 1; hy = wy + bz1 * 0.001; hz = bz1; hu = wx - bx0; hv = wy - by0; } continue; }
                        const left = Q[j + 10]; if (left === 0) continue;
                        p = sx / (((left > 0 ? bx0 : bx1) - CX) * KX); if (p <= 0.1) continue; dy = (B - B / p) / T; wy = CY + dy; z = (dy * KY * p - sy) / (p * KZ);
                        if (wy >= by0 && wy <= by1 && z >= bz0 && z <= bz1 && wy > hy) { hit = i; hf = left > 0 ? 2 : 3; hy = wy; hz = z; hu = wy - by0; hv = bz1 - z; }
                    }
                    HI[s4] = hit; HF[s4] = hf; HV[s4 * 3] = hu; HV[s4 * 3 + 1] = hv; HV[s4 * 3 + 2] = hz; if (hit >= 0) seen++;
                }
                if (!seen) continue;
                for (let q = 0; q < 4; q++) { // the same side is lit twice at most: from two corners of the dot
                    const s4 = q === 1 ? 3 : (q === 3 ? 1 : q), hit = HI[s4]; if (hit < 0) continue;
                    if (q > 1 && HI[0] === hit && HI[3] === hit && HF[0] === HF[s4] && HF[3] === HF[s4]) continue;
                    const b = boxes[hit], hf = HF[s4], hz = HV[s4 * 3 + 2]; let sun = 1, open = 1;
                    if (hf !== 1) { if (b.under && b.z1 - hz < b.under) { const k = 1 - (b.z1 - hz) / b.under; sun = 1 - k * 0.8; open = 1 - k * 0.45; } if (hz < 10) open *= 0.62 + hz * 0.038; }
                    o.main = o.main0; light(hf === 0 ? b.front : (hf === 1 ? b.topf : (hf === 2 ? b.sideL : b.sideR)), HV[s4 * 3], HV[s4 * 3 + 1], hz, sun, open, o); R += out[0]; G += out[1]; Bl += out[2]; n++;
                }
                const i = (y * w + x) * 4; px[i] = R / n * 255; px[i + 1] = G / n * 255; px[i + 2] = Bl / n * 255; px[i + 3] = seen * 63.75;
            }
            s.g.putImageData(im, 0, 0); return { c: s.c, x: x0, y: y0 };
        }
        const TEAM = { blue: hex('#2f62b8'), red: hex('#ad3131'), mid: hex('#b58a26') }, LAMP = { blue: '#38bdf8', red: '#fb7185', mid: '#fde047' };
        function coverWall(cam, wall) {
            const x0 = wall.x - wall.w / 2, x1 = wall.x + wall.w / 2, y0 = wall.y - wall.h / 2, y1 = wall.y + wall.h / 2, z = wall.zH, o = look({ light: LAMP[wall.team] || LAMP.mid }, { detail: 1.9, dust: 13 });
            o.main0 = TEAM[wall.team] || TEAM.mid; const L = [], add = (a, b, c, d, e, f, m, more) => L.push(Object.assign({ x0: a, x1: b, y0: c, y1: d, z0: e, z1: f, m }, more));
            if (wall.team === 'mid') { add(x0 + 1, x1 - 1, y0 + 1, y1 - 1, 0, z - 6, RIB, { under: 9 }); } else {
                add(x0 + 1.2, x1 - 1.2, y0 + 1.2, y1 - 1.2, 8, z - 6, CONCRETE, { under: 9 }); add(x0 - 0.8, x1 + 0.8, y0 - 0.8, y1 + 0.8, 0, 9, CONCRETE);
                add(x0 + 0.4, x1 - 0.4, y0 + 0.4, y1 - 0.4, z - 21, z - 14, PAINT);
            }
            for (const [a, b] of [[x0 - 0.6, y1 - 5], [x1 - 5.4, y1 - 5], [x0 - 0.6, y0 - 0.6], [x1 - 5.4, y0 - 0.6]]) add(a, a + 6, b, b + 5.8, 0, z - 5, PLATE, { under: 7 });
            add(x0 - 1.8, x1 + 1.8, y0 - 1.8, y1 + 1.8, z - 6.5, z - 1.5, PLATE, { front: wall.w > 50 ? HAZARD : PLATE }); add(x0 + 0.5, x1 - 0.5, y0 + 0.5, y1 - 0.5, z - 1.5, z, PAINT, { top: PLATE });
            if (wall.w >= wall.h) add(wall.x - wall.w * 0.32, wall.x + wall.w * 0.32, wall.y - 1.3, wall.y + 1.3, z, z + 1.2, GLOW); else add(wall.x - 1.3, wall.x + 1.3, wall.y - wall.h * 0.32, wall.y + wall.h * 0.32, z, z + 1.2, GLOW);
            return paintWall(cam, L, o);
        }

        // ------------------------------------------------------------- the hall: far wall, concrete floor, side walls
        let hall = null, hallJob = null;
        const INK = [[0.62, 0.44, 0.03], [0.55, 0.55, 0.52], [0.06, 0.27, 0.72], [0.66, 0.08, 0.06], [0.60, 0.40, 0.02], [0.018, 0.018, 0.02]];
        const LAMPS = [[150, 150], [390, 128], [630, 150], [150, 372], [390, 256], [390, 405], [630, 372]];
        function* paintHall(cam, A) {
            const s = sheet(W, H), g = s.g, box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, far = cam.project(0, A.y0 - 10, 0).y;
            let q = g.createLinearGradient(0, 40, 0, far + 30); q.addColorStop(0, '#0b0f16'); q.addColorStop(0.6, '#1c232d'); q.addColorStop(1, '#2a323d'); g.fillStyle = q; g.fillRect(0, 0, W, H);
            // steel wall with columns, windows, pipes and a big gate
            for (let x = 0; x < W; x += 26) { box('rgba(255,255,255,0.035)', x, 0, 2, far + 20); box('rgba(0,0,0,0.30)', x + 13, 0, 3, far + 20); }
            for (let x = 20; x < W; x += 148) { q = g.createLinearGradient(x, 0, x + 18, 0); q.addColorStop(0, '#566070'); q.addColorStop(0.35, '#3a424e'); q.addColorStop(1, '#141920'); g.fillStyle = q; g.fillRect(x, 0, 18, far + 20); for (let y = 58; y < far; y += 9) box('rgba(190,205,225,0.35)', x + 3, y, 2, 2); }
            for (let x = 46; x < W; x += 148) { box('#0a0d12', x, 60, 108, 22); for (let i = 0; i < 6; i++) { q = g.createLinearGradient(0, 62, 0, 80); q.addColorStop(0, i % 3 === 1 ? '#8fb9d8' : '#4d6f8c'); q.addColorStop(1, '#1d2f40'); g.fillStyle = q; g.fillRect(x + 3 + i * 17.4, 62, 15, 18); } }
            box('#11161d', W / 2 - 78, 56, 156, 70); for (let i = 0; i < 6; i++) { box('#313a46', W / 2 - 74, 59 + i * 11, 148, 9); box('rgba(255,255,255,0.10)', W / 2 - 74, 59 + i * 11, 148, 1.4); }
            for (let i = -78; i < 78; i += 12) { g.fillStyle = '#d9a514'; g.beginPath(); g.moveTo(W / 2 + i, 60); g.lineTo(W / 2 + i + 6, 60); g.lineTo(W / 2 + i + 10, 54); g.lineTo(W / 2 + i + 4, 54); g.closePath(); g.fill(); }
            for (const y of [87, 94]) { q = g.createLinearGradient(0, y, 0, y + 5); q.addColorStop(0, '#7b8794'); q.addColorStop(1, '#1d232b'); g.fillStyle = q; g.fillRect(0, y, W / 2 - 80, 5); g.fillRect(W / 2 + 80, y, W / 2, 5); }
            q = g.createLinearGradient(0, far - 14, 0, far + 60); q.addColorStop(0, '#171c23'); q.addColorStop(1, '#0a0d11'); g.fillStyle = q; g.fillRect(0, far - 2, W, H);
            // big old war machines are parked beside the arena
            {
                const o = look(null, { mid: 62, detail: 1.6, hurt: 1, cold: true }), t = sheet(big.w, big.h), l = sheet(bigLegs.w, bigLegs.h), p = sheet(big.w, big.h); o.stickers = HOTCUBE;
                const run = function* (K, S, to, oo) { const it = paintKit(K, S, oo, deskLater); let r = it.next(); while (!r.done) { yield 0; r = it.next(); } to.g.putImageData(r.value, 0, 0); };
                yield* run(bossLegs(0.95, 0, true), bigLegs, l, look(null, { mid: 24, detail: 1.6, dust: 20 })); yield* run(bossBody(0.95, 0), big, p, o);
                t.g.drawImage(l.c, big.ax - bigLegs.ax, big.ay - bigLegs.ay); t.g.drawImage(p.c, 0, 0); t.g.globalCompositeOperation = 'source-atop'; t.g.fillStyle = 'rgba(12,17,24,0.62)'; t.g.fillRect(0, 0, big.w, big.h);
                const k = 0.92; g.drawImage(t.c, 48 - big.ax * k, 188 - big.ay * k, big.w * k, big.h * k); g.save(); g.translate(W, 0); g.scale(-1, 1); g.drawImage(t.c, 48 - big.ax * k, 188 - big.ay * k, big.w * k, big.h * k); g.restore();
            }
            for (const x of [W * 0.2, W * 0.5, W * 0.8]) { q = g.createRadialGradient(x, 52, 0, x, 52, 110); q.addColorStop(0, 'rgba(210,230,255,0.34)'); q.addColorStop(1, 'rgba(210,230,255,0)'); g.fillStyle = q; g.fillRect(x - 110, 0, 220, 170); }
            // the floor, dot by dot
            const p0 = cam.project(A.x0, A.y0, 0), p1 = cam.project(A.x1, A.y1, 0), top = Math.floor(p0.y), low = Math.min(H, Math.ceil(p1.y)), im = g.getImageData(0, top, W, low - top), px = im.data, B = cam.depthBase, T = cam.tiltStrength / cam.halfH;
            for (let y = top; y < low; y++) {
                if (y % 8 === 0) yield 0;
                const sy = y + 0.5 - cam.screenCy, dy = sy * B / (KY * B + sy * T), p = B / (B - dy * T), wy = cam.cy + dy; if (wy < A.y0 || wy > A.y1) continue;
                for (let x = 0; x < W; x++) {
                    const wx = cam.cx + (x + 0.5 - cam.screenCx) / (p * KX); if (wx < A.x0 || wx > A.x1) continue;
                    const a = fine(wx * 0.31, wy * 0.31), b = soft(wx * 1.3 + 40, wy * 1.3 + 9), c = grit(wx * 1.7, wy * 1.7), hx = soft(wx * 1.3 + 41.2, wy * 1.3 + 9) - b;
                    let v = 0.112 * (0.62 + a * 0.55 + b * 0.24 + (c - 0.5) * 0.16 + hx * 1.6), r = v * 1.02, gg = v, bb = v * 0.97, shine = 0;
                    const gx = (wx - A.x0) / 91, gy = (wy - A.y0) / 99, fx = (gx - Math.floor(gx)) * 91, fy = (gy - Math.floor(gy)) * 99, ed = Math.min(fx, 91 - fx, fy, 99 - fy), tile = grit(Math.floor(gx) * 7 + 3, Math.floor(gy) * 13 + 5), steel = tile > 0.74;
                    if (steel) { const t = (wx + wy) / 9, w = (wx - wy) / 9, d = Math.abs(t - Math.floor(t) - 0.5) < 0.17 && ((Math.floor(t) + Math.floor(w)) & 1); v = 0.10 * (0.8 + a * 0.5) * (d ? 1.55 : 1) * (0.86 + b * 0.3); r = v * 0.94; gg = v; bb = v * 1.08; shine = 0.5; const e1 = Math.min(fx, 91 - fx) - 6, e2 = Math.min(fy, 99 - fy) - 6; if (e1 * e1 + e2 * e2 < 4.4) { const k = fx + fy > 95 ? 1.7 : 0.6; r *= k; gg *= k; bb *= k; } } else { const k = 0.88 + tile * 0.26; r *= k; gg *= k; bb *= k; }
                    { const k = (1 - 0.74 * Math.max(0, Math.min(1, 1.35 - ed))) * (1 + 0.24 * Math.max(0, 1 - Math.abs(ed - 2.1))); r *= k; gg *= k; bb *= k; } // the gap between two plates, with a bright lip
                    if (!steel && Math.abs(fine(wx * 0.36 + 20, wy * 0.36 + 77) - 0.5) < 0.0055) { r *= 0.45; gg *= 0.45; bb *= 0.45; }
                    // painted marks, worn by many feet
                    const mid = Math.abs(wx - cam.cx), rim = Math.min(wx - A.x0, A.x1 - wx, wy - A.y0, A.y1 - wy); let ink = null;
                    let cover = 0; const lane = Math.min(Math.abs(wx - 196), Math.abs(wx - (W - 196))), ring = mid < 65 ? Math.abs(Math.sqrt(mid * mid + (wy - cam.cy) * (wy - cam.cy)) - 62) : 99;
                    if (mid < 3.2) { cover = Math.min(1, 3.2 - mid); ink = INK[0]; } else if (ring < 2.4) { cover = Math.min(1, 2.4 - ring) * 0.55; ink = INK[1]; }
                    else if (lane < 2.6) { cover = Math.min(1, 2.6 - lane); ink = INK[wx < cam.cx ? 2 : 3]; }
                    else if (rim < 9) { const q = (wx + wy) / 9; cover = 1; ink = Math.floor(q) & 1 ? INK[4] : INK[5]; }
                    else if (wx < 196) { r *= 0.84; gg *= 0.95; bb *= 1.22; } else if (wx > W - 196) { r *= 1.24; gg *= 0.88; bb *= 0.86; }
                    if (ink) { const k = 0.66 * cover * Math.max(0.12, Math.min(1, (0.92 - b * 0.8 - c * 0.22) * 4)); r += (ink[0] * 0.55 - r) * k; gg += (ink[1] * 0.55 - gg) * k; bb += (ink[2] * 0.55 - bb) * k; }
                    // oil, black rubber marks and wet shine
                    const oil = fine(wx * 0.42 + 90, wy * 0.42 + 33); if (oil > 0.80) { const k = Math.min(0.72, (oil - 0.80) * 9); r *= 1 - k; gg *= 1 - k; bb *= 1 - k * 0.9; shine += k * 0.9; }
                    let l = 0.52; for (let i = 0; i < LAMPS.length; i++) { const u = (wx - LAMPS[i][0]) / 116, w = (wy - LAMPS[i][1]) / 92, d = u * u + w * w; if (d < 5) l += Math.exp(-d) * 1.45; }
                    const near = Math.min(1, 0.45 + rim / 40); l *= near; const s2 = shine * Math.max(0, l - 0.9) * 0.10 * (0.6 + b * 0.8);
                    const i = ((y - top) * W + x) * 4; r = r * l * 1.05 + s2; gg = gg * l * 1.01 + s2; bb = bb * l * 0.96 + s2 * 1.1;
                    px[i] = Math.sqrt(Math.min(1, r)) * 255; px[i + 1] = Math.sqrt(Math.min(1, gg)) * 255; px[i + 2] = Math.sqrt(Math.min(1, bb)) * 255; px[i + 3] = 255;
                }
            }
            g.putImageData(im, 0, top);
            const o = look({ light: '#7dd3fc' }, { detail: 2.2, dust: 9 }), edge = (L, col, lamp) => { o.main0 = TEAM[col] || TEAM.mid; o.light = hex(lamp); const p = paintWall(cam, L, o); g.drawImage(p.c, p.x, p.y); };
            const back = [{ x0: A.x0 - 10, x1: A.x1 + 10, y0: A.y0 - 11, y1: A.y0 - 1, z0: 0, z1: 19, m: PLATE, under: 5 }, { x0: A.x0 - 12, x1: A.x1 + 12, y0: A.y0 - 12, y1: A.y0, z0: 19, z1: 23, m: HAZARD, top: PLATE }];
            for (let x = A.x0 + 60; x < A.x1; x += 122) back.push({ x0: x - 14, x1: x + 14, y0: A.y0 - 11, y1: A.y0 - 0.4, z0: 9, z1: 12.5, m: GLOW }); yield 0; edge(back, 'mid', '#cfe8ff'); yield 0;
            const side = (a, b, lamp) => [{ x0: a, x1: b, y0: A.y0, y1: A.y1, z0: 0, z1: 15, m: PLATE, under: 5 }, { x0: a - 0.8, x1: b + 0.8, y0: A.y0, y1: A.y1 + 1, z0: 15, z1: 19, m: PAINT }, { x0: (a + b) / 2 - 1.4, x1: (a + b) / 2 + 1.4, y0: A.y0 + 4, y1: A.y1 - 4, z0: 19, z1: 20, m: GLOW }];
            edge(side(A.x0 - 11, A.x0), 'blue', '#38bdf8'); yield 0; edge(side(A.x1, A.x1 + 11), 'red', '#fb7185');
            // the front edge of the platform
            const f0 = Math.round(p1.y); box('#565c63', 0, f0, W, 3); q = g.createLinearGradient(0, f0 + 3, 0, H); q.addColorStop(0, '#30353c'); q.addColorStop(1, '#0c0e11'); g.fillStyle = q; g.fillRect(0, f0 + 3, W, H); for (let x = 12; x < W; x += 65) { box('rgba(0,0,0,0.45)', x, f0 + 3, 2, H); box('rgba(200,212,225,0.5)', x + 8, f0 + 8, 3, 3); box('rgba(200,212,225,0.5)', x + 52, f0 + 8, 3, 3); }
            q = g.createRadialGradient(W / 2, H * 0.55, H * 0.45, W / 2, H * 0.55, W * 0.66); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,6,0.55)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
            return s;
        }
        // makes the hall in small steps; true = ready
        function prepare(cam, A, ms) {
            if (hall) return true;
            if (busy) { store(busy.S, busy.key, finishStep(busy)); busy = null; }
            if (!hallJob) hallJob = paintHall(cam, A);
            const t = nowMs(); let r, n = 0; do { r = hallJob.next(); n++; } while (!r.done && nowMs() - t < ms && (ms > 1e6 || n < 40));
            if (r.done) { hall = r.value; hallJob = null; }
            return Boolean(hall);
        }
        let ground = null, pieces = [];
        // a new round: soft wall shadows on the floor and new cover walls
        function setRound(cam, A, walls, angry) {
            prepare(cam, A, 1e9);
            if (!ground) ground = sheet(W, H);
            const g = ground.g; g.globalAlpha = 1; g.drawImage(hall.c, 0, 0);
            const quad = (p, a) => { g.fillStyle = `rgba(3,5,10,${a})`; g.beginPath(); p.forEach((q, i) => { if (i) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); }); g.closePath(); g.fill(); };
            for (const w of walls) {
                const x0 = w.x - w.w / 2, x1 = w.x + w.w / 2, y0 = w.y - w.h / 2, y1 = w.y + w.h / 2, l = w.zH * 0.52, up = l * 0.45;
                for (let i = 0; i < 6; i++) { const e = 7 - i * 2.4; quad([[x0 - e, y1 + e], [x1 + e, y1 + e], [x1 + l + e, y1 - up + e], [x1 + l + e, y0 - up - e], [x0 + l - e, y0 - up - e], [x0 - e, y0 - e]].map((p) => cam.project(Math.min(A.x1, p[0]), Math.max(A.y0, p[1]), 0)), 0.115); }
                for (let i = 0; i < 3; i++) { const e = 5 - i * 1.8; quad([[x0 - e, y0 - e], [x1 + e, y0 - e], [x1 + e, y1 + e], [x0 - e, y1 + e]].map((p) => cam.project(p[0], p[1], 0)), 0.16); }
            }
            if (angry) { const q = g.createRadialGradient(W / 2, H * 0.5, 40, W / 2, H * 0.5, W * 0.62); q.addColorStop(0, 'rgba(255,60,20,0.02)'); q.addColorStop(1, 'rgba(120,0,8,0.24)'); g.fillStyle = q; g.fillRect(0, 0, W, H); }
            pieces = walls.map((w) => coverWall(cam, w));
        }

        return {
            work, setRound, glow, puff, flash, scorch, hole, once, soft,
            next() { tick++; },
            get ready() { return Boolean(hall); },
            prepare,
            floor(ctx) { ctx.drawImage(ground.c, 0, 0); },
            stamp(p, r, a) { if (!ground) return; const g = ground.g; g.globalAlpha = a; g.drawImage(scorch(), p.x - r * p.sx, p.y - r * p.sy, r * 2 * p.sx, r * 2 * p.sy); g.globalAlpha = 1; },
            wall(ctx, i) { const p = pieces[i]; if (p) ctx.drawImage(p.c, p.x, p.y); },
            wreck(ctx, paint, i, x, y, p) { put(ctx, wrecks, get('wreck', paint, i, 0, 0), x, y, p); },
            crate(ctx, x, y, p) { put(ctx, small, get('crate', null, 0, 0, 0), x, y, p); },
            shadow(ctx, isBig, ang, x, y, p) {
                const S = isBig ? bigShade : shade, a = turnTo(ang, 16), key = 'k' + a; let s = S.all.get(key);
                if (!s) { const t = a / 16 * Math.PI * 2, K = isBig ? bossBody(t, 0) : mechBody(t, 0, 0), L = isBig ? bossLegs(t, 0, true) : mechLegs(t, 0, true); for (const f of L.faces) K.faces.push(f); s = store(S, key, shadowOf(K, S)); }
                s.used = tick; put(ctx, S, s, x, y, p);
            },
            mech(ctx, paint, o, x, y, p) {
                const la = turnTo(o.way, 16), step = o.moving ? ((Math.round(o.phase / (Math.PI * 2) * 8) % 8) + 8) % 8 : -1, a = turnTo(o.ang, 32), k = o.kick > 0.45 ? 1 : 0;
                const L = get('legs', null, la, step, 0, () => step < 0 ? around(la, 16, 8, [-1], [0]) : around(la, 16, 2, [step, (step + 1) % 8, (step + 7) % 8, (step + 2) % 8, -1], [0]));
                const T = get('body', paint, a, k, o.hurt, () => around(a, 32, 16, k ? [1, 0] : [0, 1], [o.hurt, 1, 0, 2]));
                const up = o.bob * p * KZ;
                put(ctx, legs, L, x, y, p); put(ctx, body, T, x, y - up, p);
                if (o.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(0.85, o.flash); put(ctx, body, T, x, y - up, p); put(ctx, legs, L, x, y, p); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
            },
            boss(ctx, o, x, y, p) {
                const la = turnTo(o.way, 16), step = o.moving ? ((Math.round(o.phase / (Math.PI * 2) * 8) % 8) + 8) % 8 : -1, a = turnTo(o.ang, 24), k = o.kick > 0.4 ? 1 : 0;
                const L = get('bigLegs', null, la, step, 0, () => step < 0 ? around(la, 16, 8, [-1], [0]) : around(la, 16, 2, [step, (step + 1) % 8, (step + 7) % 8, (step + 2) % 8, -1], [0]));
                const T = get('big', null, a, k, o.hurt, () => around(a, 24, 12, k ? [1, 0] : [0, 1], [o.hurt, 1, 0, 2]));
                const up = o.bob * p * KZ; put(ctx, bigLegs, L, x, y, p); put(ctx, big, T, x, y - up, p);
                if (o.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(0.7, o.flash); put(ctx, big, T, x, y - up, p); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
            },
            // things that will be needed soon, made in quiet moments
            wishFight(paints, withBoss) {
                if (withBoss) { for (let a = 0; a < 24; a++) wish('big', null, a, 0, 0); for (let a = 0; a < 16; a += 2) for (let b = 0; b < 8; b += 2) wish('bigLegs', null, a, b, 0); }
                for (let a = 0; a < 16; a++) wish('legs', null, a, -1, 0);
                for (const p of paints) for (let a = 0; a < 32; a += 2) wish('body', p, a, 0, 0);
                for (let a = 0; a < 16; a += 2) for (let b = 0; b < 8; b++) wish('legs', null, a, b, 0);
                for (const p of paints) { for (let a = 1; a < 32; a += 2) wish('body', p, a, 0, 0); for (let a = 0; a < 32; a += 4) wish('body', p, a, 1, 0); }
            },
            _stats: () => ({ todo: todo.size, body: body.all.size, legs: legs.all.size, big: big.all.size, bigLegs: bigLegs.all.size }),
            _kits: { mechBody, mechLegs, bossBody, bossLegs, mechWreck, crate, paintKit, look, deskNow, sheet }
        };
    }

    function initBattleGame() {
        const Extra = global.ExtraArcadeGames;
        const H_API = Extra && Extra.helpers;
        const canvas = document.getElementById('canvas-battle');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx || !H_API) return;

        const {
            safeAudio, safeSfx, safeCoins, safeConfetti,
            readBestScore, saveBestScore, setElText, isPanelActive,
            isTypingTarget, getCanvasPoint, registerGame
        } = H_API;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_battle_best';
        const ROOM_COLLECTION = 'battle_rooms';
        const LOCAL_PREFIX = 'cube_battle_room_v4_';
        const CUSTOM_NAME_KEY = 'cube_battle_player_name_v1';
        const MAX_NAME_LEN = 20;
        const FIREBASE_PROJECT = (global.CUBE_FIREBASE_CONFIG && global.CUBE_FIREBASE_CONFIG.projectId) || 'cube4fun-eefe2';

        // Arena geometry (clean top HUD clearance y = 0..56)
        const ARENA = { x0: 26, y0: 58, x1: W - 26, y1: H - 26 };
        const MID_X = (ARENA.x0 + ARENA.x1) * 0.5;
        const MID_Y = (ARENA.y0 + ARENA.y1) * 0.5;

        const PLAYER_RAD = 16;
        const PLAYER_SPD = 235;
        const MAX_HP = 7;                // Exact 7 shots to eliminate a player!
        const BULLET_DMG = 1;
        const BULLET_SPD = 580;
        const WIN_COINS = 200;           // Exact winner coin prize!
        const FIRE_COOLDOWN = 0.25;

        const HARD_START_AMMO = 5;       // Hard & Insane start with only 5 shots
        const SCATTER_BULLET_COUNT = 5;  // 5 bullets scattered around the arena
        const PICKUP_RAD = 21;

        const BOSS_RAD = 26;
        const BOSS_SPD = 88;
        const BOSS_BULLET_SPD = 420;
        const BOSS_FIRE_COOLDOWN = 1.0;

        // 4 Distinct Team Palettes & Dedicated Per-Slot Firestore Fields (ZERO write collisions!)
        const TEAM_META = [
            { slot: 0, field: 'hostJson', label: 'BLUE', emoji: '🔵', main: '#2563eb', light: '#38bdf8', dark: '#1e3a8a', bullet: '#38bdf8' },
            { slot: 1, field: 'p2Json',   label: 'RED',  emoji: '🔴', main: '#dc2626', light: '#fb7185', dark: '#7f1d1d', bullet: '#fb7185' },
            { slot: 2, field: 'p3Json',   label: 'GREEN',emoji: '🟢', main: '#16a34a', light: '#4ade80', dark: '#14532d', bullet: '#4ade80' },
            { slot: 3, field: 'p4Json',   label: 'PURPLE',emoji: '🟣', main: '#9333ea', light: '#c084fc', dark: '#581c87', bullet: '#c084fc' }
        ];
        const GUEST_FIELDS = ['p2Json', 'p3Json', 'p4Json'];

        function getSpawnsForCount(count) {
            if (count === 3) {
                return [
                    { x: 92, y: 126, ang: 0.32 },
                    { x: W - 92, y: 126, ang: Math.PI - 0.32 },
                    { x: MID_X, y: H - 46, ang: -Math.PI * 0.5 }
                ];
            }
            if (count >= 4) {
                return [
                    { x: 92, y: 118, ang: 0.38 },
                    { x: W - 92, y: 118, ang: Math.PI - 0.38 },
                    { x: 92, y: H - 62, ang: -0.38 },
                    { x: W - 92, y: H - 62, ang: -(Math.PI - 0.38) }
                ];
            }
            return [
                { x: 92, y: MID_Y, ang: 0 },
                { x: W - 92, y: MID_Y, ang: Math.PI }
            ];
        }

        function getBossMaxHpForCount(count) {
            if (count >= 4) return 18;
            if (count === 3) return 14;
            return 10;
        }

        // 8 Symmetrical Tactical Cover-Wall Layouts — shifts to a fresh layout EVERY round!
        const WALL_LAYOUTS = [
            {
                name: 'CLASSIC BUNKER',
                walls: [
                    { id: 'b_top', x: 214, y: 162, w: 30, h: 90, zH: 56, team: 'blue' },
                    { id: 'b_bot', x: 214, y: 350, w: 30, h: 90, zH: 56, team: 'blue' },
                    { id: 'c_mid', x: MID_X, y: MID_Y, w: 34, h: 94, zH: 62, team: 'mid' },
                    { id: 'c_top', x: MID_X, y: 118, w: 94, h: 24, zH: 46, team: 'mid' },
                    { id: 'c_bot', x: MID_X, y: 394, w: 94, h: 24, zH: 46, team: 'mid' },
                    { id: 'r_top', x: W - 214, y: 162, w: 30, h: 90, zH: 56, team: 'red' },
                    { id: 'r_bot', x: W - 214, y: 350, w: 30, h: 90, zH: 56, team: 'red' }
                ]
            },
            {
                name: 'FORTRESS CORRIDORS',
                walls: [
                    { id: 'b_top', x: 222, y: 152, w: 94, h: 26, zH: 52, team: 'blue' },
                    { id: 'b_bot', x: 222, y: 360, w: 94, h: 26, zH: 52, team: 'blue' },
                    { id: 'c_l',   x: 326, y: MID_Y, w: 26, h: 102, zH: 60, team: 'mid' },
                    { id: 'c_r',   x: W - 326, y: MID_Y, w: 26, h: 102, zH: 60, team: 'mid' },
                    { id: 'c_bot', x: MID_X, y: 386, w: 108, h: 24, zH: 48, team: 'mid' },
                    { id: 'r_top', x: W - 222, y: 152, w: 94, h: 26, zH: 52, team: 'red' },
                    { id: 'r_bot', x: W - 222, y: 360, w: 94, h: 26, zH: 52, team: 'red' }
                ]
            },
            {
                name: 'DIAMOND CITADEL',
                walls: [
                    { id: 'b_mid', x: 188, y: MID_Y, w: 28, h: 106, zH: 56, team: 'blue' },
                    { id: 'b_top', x: 296, y: 156, w: 72, h: 26, zH: 50, team: 'blue' },
                    { id: 'b_bot', x: 296, y: 356, w: 72, h: 26, zH: 50, team: 'blue' },
                    { id: 'c_mid', x: MID_X, y: MID_Y, w: 48, h: 48, zH: 64, team: 'mid' },
                    { id: 'r_top', x: W - 296, y: 156, w: 72, h: 26, zH: 50, team: 'red' },
                    { id: 'r_bot', x: W - 296, y: 356, w: 72, h: 26, zH: 50, team: 'red' },
                    { id: 'r_mid', x: W - 188, y: MID_Y, w: 28, h: 106, zH: 56, team: 'red' }
                ]
            },
            {
                name: 'SNIPER ALLEY',
                walls: [
                    { id: 'b_top', x: 196, y: 178, w: 28, h: 78, zH: 56, team: 'blue' },
                    { id: 'b_bot', x: 274, y: 334, w: 28, h: 82, zH: 58, team: 'blue' },
                    { id: 'c_top', x: MID_X, y: 108, w: 132, h: 24, zH: 48, team: 'mid' },
                    { id: 'c_bot', x: MID_X, y: 396, w: 132, h: 24, zH: 48, team: 'mid' },
                    { id: 'r_top', x: W - 196, y: 178, w: 28, h: 78, zH: 56, team: 'red' },
                    { id: 'r_bot', x: W - 274, y: 334, w: 28, h: 82, zH: 58, team: 'red' }
                ]
            },
            {
                name: 'FOUR TOWERS',
                walls: [
                    { id: 'b_top', x: 244, y: 162, w: 54, h: 54, zH: 62, team: 'blue' },
                    { id: 'b_bot', x: 244, y: 350, w: 54, h: 54, zH: 62, team: 'blue' },
                    { id: 'b_mid', x: 178, y: MID_Y, w: 24, h: 66, zH: 48, team: 'blue' },
                    { id: 'c_mid', x: MID_X, y: MID_Y, w: 112, h: 26, zH: 54, team: 'mid' },
                    { id: 'r_mid', x: W - 178, y: MID_Y, w: 24, h: 66, zH: 48, team: 'red' },
                    { id: 'r_top', x: W - 244, y: 162, w: 54, h: 54, zH: 62, team: 'red' },
                    { id: 'r_bot', x: W - 244, y: 350, w: 54, h: 54, zH: 62, team: 'red' }
                ]
            },
            {
                name: 'CHECKERBOARD MAZE',
                walls: [
                    { id: 'b_top', x: 204, y: 150, w: 44, h: 48, zH: 56, team: 'blue' },
                    { id: 'b_mid', x: 288, y: MID_Y, w: 34, h: 78, zH: 58, team: 'blue' },
                    { id: 'b_bot', x: 204, y: 362, w: 44, h: 48, zH: 56, team: 'blue' },
                    { id: 'c_top', x: MID_X, y: 112, w: 80, h: 24, zH: 46, team: 'mid' },
                    { id: 'c_bot', x: MID_X, y: 388, w: 80, h: 24, zH: 46, team: 'mid' },
                    { id: 'r_mid', x: W - 288, y: MID_Y, w: 34, h: 78, zH: 58, team: 'red' },
                    { id: 'r_top', x: W - 204, y: 150, w: 44, h: 48, zH: 56, team: 'red' },
                    { id: 'r_bot', x: W - 204, y: 362, w: 44, h: 48, zH: 56, team: 'red' }
                ]
            },
            {
                name: 'TWIN BRIDGES',
                walls: [
                    { id: 'b_top', x: 226, y: 204, w: 84, h: 24, zH: 52, team: 'blue' },
                    { id: 'b_bot', x: 226, y: 308, w: 84, h: 24, zH: 52, team: 'blue' },
                    { id: 'c_mid', x: MID_X, y: MID_Y, w: 32, h: 112, zH: 62, team: 'mid' },
                    { id: 'c_top', x: MID_X, y: 106, w: 84, h: 22, zH: 46, team: 'mid' },
                    { id: 'c_bot', x: MID_X, y: 400, w: 84, h: 22, zH: 46, team: 'mid' },
                    { id: 'r_top', x: W - 226, y: 204, w: 84, h: 24, zH: 52, team: 'red' },
                    { id: 'r_bot', x: W - 226, y: 308, w: 84, h: 24, zH: 52, team: 'red' }
                ]
            },
            {
                name: 'CROSSFIRE ARENA',
                walls: [
                    { id: 'b_mid', x: 192, y: MID_Y, w: 26, h: 90, zH: 56, team: 'blue' },
                    { id: 'b_top', x: 286, y: 146, w: 30, h: 72, zH: 54, team: 'blue' },
                    { id: 'b_bot', x: 286, y: 366, w: 30, h: 72, zH: 54, team: 'blue' },
                    { id: 'c_mid', x: MID_X, y: MID_Y, w: 84, h: 28, zH: 60, team: 'mid' },
                    { id: 'r_top', x: W - 286, y: 146, w: 30, h: 72, zH: 54, team: 'red' },
                    { id: 'r_bot', x: W - 286, y: 366, w: 30, h: 72, zH: 54, team: 'red' },
                    { id: 'r_mid', x: W - 192, y: MID_Y, w: 26, h: 90, zH: 56, team: 'red' }
                ]
            }
        ];

        let currentWallLayoutIdx = -1;
        let currentWallLayoutName = WALL_LAYOUTS[0].name;
        let currentWallSeed = 1;
        let WALLS = WALL_LAYOUTS[0].walls.map(w => Object.assign({}, w));

        function hashMatchSeed(str) {
            let h = 2166136261 >>> 0;
            const s = String(str || 'battle');
            for (let i = 0; i < s.length; i++) {
                h ^= s.charCodeAt(i);
                h = Math.imul(h, 16777619) >>> 0;
            }
            return (h % 999999) + 1;
        }

        function applyRoundWalls(layoutIdx, seedNum) {
            const idx = ((Math.floor(Number(layoutIdx)) % WALL_LAYOUTS.length) + WALL_LAYOUTS.length) % WALL_LAYOUTS.length;
            const seed = Math.max(1, Math.floor(Number(seedNum) || 1));
            const tpl = WALL_LAYOUTS[idx];
            currentWallLayoutIdx = idx;
            currentWallLayoutName = tpl.name;
            currentWallSeed = seed;

            // Deterministic symmetrical micro-shift so every round's walls shift cleanly while staying 100% fair!
            let rng = seed >>> 0;
            const nextR = () => { rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0; return (rng / 4294967296); };
            const dxSide = Math.round((nextR() - 0.5) * 20);   // -10..+10 px
            const dyTopBot = Math.round((nextR() - 0.5) * 16); // -8..+8 px
            const dyMid = Math.round((nextR() - 0.5) * 18);    // -9..+9 px

            const clampWall = (w) => {
                const padX = w.w * 0.5 + 14;
                const padY = w.h * 0.5 + 14;
                w.x = Math.round(Math.max(ARENA.x0 + padX + 95, Math.min(ARENA.x1 - padX - 95, w.x)));
                w.y = Math.round(Math.max(ARENA.y0 + padY + 14, Math.min(ARENA.y1 - padY - 14, w.y)));
                return w;
            };

            WALLS = tpl.walls.map((orig) => {
                const w = Object.assign({}, orig);
                if (w.team === 'blue') {
                    w.x += dxSide;
                    w.y += (w.y < MID_Y - 10 ? dyTopBot : (w.y > MID_Y + 10 ? -dyTopBot : dyMid));
                } else if (w.team === 'red') {
                    // Exact mirror of blue side around MID_X!
                    w.x -= dxSide;
                    w.y += (w.y < MID_Y - 10 ? dyTopBot : (w.y > MID_Y + 10 ? -dyTopBot : dyMid));
                } else if (w.team === 'mid') {
                    if (Math.abs(w.x - MID_X) < 4) {
                        w.y += (w.y < MID_Y - 10 ? dyTopBot : (w.y > MID_Y + 10 ? -dyTopBot : dyMid));
                    } else {
                        w.x += (w.x < MID_X ? dxSide : -dxSide);
                        w.y += dyMid;
                    }
                }
                return clampWall(w);
            });
        }

        function pickNextRoundWallLayout() {
            const total = WALL_LAYOUTS.length;
            let nextIdx;
            if (currentWallLayoutIdx < 0) {
                nextIdx = Math.floor(Math.random() * total);
            } else {
                // Guarantee a DIFFERENT wall layout every single round!
                nextIdx = (currentWallLayoutIdx + 1 + Math.floor(Math.random() * (total - 1))) % total;
            }
            const nextSeed = Math.floor(Math.random() * 999999) + 1;
            return { idx: nextIdx, seed: nextSeed };
        }

        const BOSS_WAYPOINTS = [
            { x: MID_X, y: 169 },
            { x: 478, y: MID_Y },
            { x: MID_X, y: 343 },
            { x: 302, y: MID_Y }
        ];

        const SCATTER_TEMPLATES = [
            [
                { x: MID_X, y: 82 },
                { x: MID_X, y: 430 },
                { x: 302, y: MID_Y },
                { x: 478, y: MID_Y },
                { x: MID_X, y: 343 }
            ],
            [
                { x: MID_X, y: 82 },
                { x: MID_X, y: 430 },
                { x: 302, y: 168 },
                { x: 478, y: 168 },
                { x: MID_X, y: 343 }
            ],
            [
                { x: MID_X, y: 82 },
                { x: MID_X, y: 430 },
                { x: 302, y: 344 },
                { x: 478, y: 344 },
                { x: MID_X, y: 169 }
            ]
        ];

        const MODE_META = {
            normal: {
                label: 'NORMAL',
                badge: '⚔️ NORMAL',
                desc: '⚔️ Normal: 7 shots to KO, unlimited ammo, fair equal players!'
            },
            hard: {
                label: 'HARD',
                badge: '🔥 HARD',
                desc: '🔥 Hard: Only 5 shots each (7 to KO) — race to steal 5 scattered arena bullets!'
            },
            insane: {
                label: 'INSANE',
                badge: '💀 INSANE',
                desc: '💀 Insane: Hard Mode + BIG ROBOT BOSS shooting ALL players — kill Boss FIRST!'
            }
        };

        // On-canvas mobile / touch controls + end-screen buttons
        const DPAD_CX = 82, DPAD_CY = H - 80, DPAD_R = 48;
        const FIRE_BTN = { x: W - 74, y: H - 68, r: 44 };
        const REMATCH_BTN = { x: W * 0.5 - 148, y: H * 0.5 + 56, w: 146, h: 42 };
        const LOBBY_BTN = { x: W * 0.5 + 14, y: H * 0.5 + 56, w: 134, h: 42 };

        const myClientId = 'p_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36);
        let bc = null;
        try { if (typeof BroadcastChannel !== 'undefined') bc = new BroadcastChannel('cube4fun_battle_v4'); } catch (_) {}

        // Lobby & Match State
        let uiView = 'home';             // home | host_setup | host_waiting | join_setup | join_waiting | playing
        let role = 'none';               // none | host | guest | bot
        let mySlot = 0;                  // 0=Host/P1, 1=P2, 2=P3, 3=P4
        let selectedPlayerCount = 2;     // 2 | 3 | 4
        let targetPlayers = 2;           // active room's player target (2 | 3 | 4)
        let selectedHostMode = 'normal'; // normal | hard | insane
        let gameMode = 'normal';
        let botDiff = 'easy';            // easy | medium | hard | insane
        let roomCode = '';
        let roomSessionId = '';
        let myName = 'Player';
        let userEditedName = false;
        let lastAutoFilledName = '';
        let lastTrackedAccountKey = '';
        let roster = [];                 // [{ slot, clientId, name }]
        let kickedIds = [];              // clientIds kicked by Host in this room
        let lastJoinHeartbeatTs = 0;     // guest waiting-room heartbeat (keeps the join from expiring host-side)
        let lastLobbyError = '';
        let wins = readBestScore(BEST_KEY);

        let currentMatchId = '';
        let awardedMatchId = '';
        let guestWantsRematchCount = 0;

        let active = false, paused = false, raf = null, lastTs = 0;
        let pollTimer = null, syncAccum = 0, animT = 0;
        let ammoDropTimer = 0;
        let phaseSeq = 1, lastSeenPhaseSeq = 1;
        let pickupSeq = 0, scatterWave = 0, bossBulletSeq = 0;

        function isAmmoLimitedMode() { return gameMode === 'hard' || gameMode === 'insane'; }
        function isInsaneMode() { return gameMode === 'insane'; }

        function makeFighter(slot, x, y, ang, name, clientId) {
            const startAmmo = isAmmoLimitedMode() ? HARD_START_AMMO : Infinity;
            return {
                slot,
                clientId: clientId || ('slot_' + slot),
                name: name || `Player ${slot + 1}`,
                x, y, vx: 0, vy: 0, ang,
                hp: MAX_HP, hpTrail: MAX_HP, maxHp: MAX_HP,
                baseAmmo: isAmmoLimitedMode() ? HARD_START_AMMO : 0,
                shotsFired: 0,
                pickupsEarned: 0,
                ammo: startAmmo,
                fireCd: 0, recoil: 0, muzzleT: 0, hitFlash: 0, walkPhase: 0,
                emptyFlash: 0,
                gun: 0, shotsOfAmmo: 0,
                eliminatedAt: 0
            };
        }

        function makeBoss(playerCount) {
            const hp = getBossMaxHpForCount(playerCount || players.length || 2);
            return {
                x: MID_X, y: 169, vx: 0, vy: 0, ang: Math.PI * 0.5,
                hp, hpTrail: hp, maxHp: hp,
                alive: true, fireCd: 1.35, salvoCount: 0, wpIdx: 1,
                recoil: 0, muzzleT: 0, hitFlash: 0, walkPhase: 0
            };
        }

        function isBossAlive() { return Boolean(boss && boss.alive && boss.hp > 0); }

        let players = [
            makeFighter(0, 92, MID_Y, 0, 'Player 1', myClientId),
            makeFighter(1, W - 92, MID_Y, Math.PI, 'Player 2', 'bot')
        ];
        let boss = null;
        let pickups = [];
        let myBullets = [];
        let remoteBulletsBySlot = [[], [], [], []];
        let bossBullets = [];
        let sparks = [], popups = [], wallHits = [], shells = [];
        let matchWinner = '', matchWinnerSlot = -1, matchWinnerRole = '', endingMatch = '';
        const leaveNow = () => BattleActions.leaveNow();
        let startBanner = { text: '', life: 0 };

        // Smooth 60 FPS remote targets per slot (0..3)
        let remoteTargets = [null, null, null, null];
        let bossTarget = { x: MID_X, y: 169, ang: Math.PI * 0.5, receivedAt: 0, valid: false };

        // Sequenced symmetric network claims (reset cleanly on EVERY match!)
        let myHitSeq = 0, myRecentHits = [];
        let myPickupSeq = 0, myRecentPickups = [];
        let myBossSelfHits = [];
        let lastSeenHitSeqBySlot = [0, 0, 0, 0];
        let lastSeenPickupSeqBySlot = [0, 0, 0, 0];
        const seenBossHitBids = new Set();
        const appliedBossBidsBySlot = [new Set(), new Set(), new Set(), new Set()];
        let hostEventSeq = 0, lastSeenHostEventSeq = 0, hostRecentEvents = [];
        let myWantRematchId = '';
        let myBulletIdSeq = 0;

        // Bot AI state
        let botRoamAngle = 0, botStrafeSign = 1, botStrafeTimer = 0;

        // Input state
        const keys = Object.create(null);
        let dpadPtr = { id: null, dx: 0, dy: 0 };
        let fireHeld = false, firePtrId = null;
        let mouseWorld = { x: MID_X, y: MID_Y, active: false, lastMoveTs: 0 };

        const cloudWriteQueue = Object.create(null);

        function getMe() { return players[mySlot] || players[0]; }
        function getNearestAliveEnemy(fromSlot) {
            const me = players[fromSlot] || players[0];
            let best = null, bestD = Infinity;
            for (const pl of players) {
                if (pl.slot === fromSlot || pl.hp <= 0) continue;
                const d = Math.hypot(pl.x - me.x, pl.y - me.y);
                if (d < bestD) { bestD = d; best = pl; }
            }
            return best;
        }

        // ---------------------------------------------------------------------
        // Helpers & Ordered Multi-Slot Networking
        // ---------------------------------------------------------------------
        function cleanPlayerName(raw) {
            return String(raw || '').trim().replace(/\s+/g, ' ').slice(0, MAX_NAME_LEN);
        }

        function isGenericPlayerName(name) {
            const low = cleanPlayerName(name).toLowerCase();
            return !low || low === 'player' || low === 'player 1' || low === 'player 2' || low === 'host' || low === 'guest' || low === 'rival';
        }

        function getSignedInAccountKey() {
            try {
                if (global.CubeAccounts && typeof global.CubeAccounts.getActiveAccountKey === 'function') {
                    return String(global.CubeAccounts.getActiveAccountKey() || '');
                }
            } catch (_) {}
            return '';
        }

        function getMyAvatarEmoji() {
            try {
                if (global.CubeAccounts && typeof global.CubeAccounts.getActiveAccount === 'function') {
                    const acc = global.CubeAccounts.getActiveAccount();
                    if (acc && acc.avatar) return String(acc.avatar).slice(0, 8);
                }
            } catch (_) {}
            return '🎮';
        }

        function getSignedInAccountName() {
            try {
                if (global.CubeAccounts && typeof global.CubeAccounts.getActiveAccount === 'function') {
                    const acc = global.CubeAccounts.getActiveAccount();
                    if (acc && acc.name) return cleanPlayerName(acc.name);
                }
            } catch (_) {}
            return '';
        }

        function readSavedCustomName() {
            try { return cleanPlayerName(localStorage.getItem(CUSTOM_NAME_KEY) || ''); } catch (_) { return ''; }
        }

        function saveCustomNameIfGuest(name) {
            if (getSignedInAccountName()) return;
            const clean = cleanPlayerName(name);
            if (!clean || isGenericPlayerName(clean)) return;
            try { localStorage.setItem(CUSTOM_NAME_KEY, clean); } catch (_) {}
        }

        function getNameInputs() {
            return [
                document.getElementById('battle-name-input'),
                document.getElementById('battle-join-name-input')
            ].filter(Boolean);
        }

        function syncBothNameInputs(val, sourceEl) {
            for (const inp of getNameInputs()) {
                if (inp !== sourceEl) inp.value = val;
            }
        }

        function syncNameInputsFromAccount(force = false) {
            const accKey = getSignedInAccountKey();
            const accName = getSignedInAccountName();
            if (accKey !== lastTrackedAccountKey) {
                lastTrackedAccountKey = accKey;
                userEditedName = false;
                force = true;
            }
            const preferred = accName || readSavedCustomName();
            for (const inp of getNameInputs()) {
                const cur = cleanPlayerName(inp.value);
                const isStaleAuto = !cur || cur === lastAutoFilledName || (accName && isGenericPlayerName(cur));
                if (force || !userEditedName || isStaleAuto) inp.value = preferred;
            }
            lastAutoFilledName = preferred;
            myName = preferred || 'Player';
        }

        function resolvePlayerName(preferredEl, fallback = '') {
            const accName = getSignedInAccountName();
            const candidates = [
                preferredEl ? cleanPlayerName(preferredEl.value) : '',
                ...getNameInputs().map(inp => cleanPlayerName(inp.value))
            ];
            for (const val of candidates) {
                if (!val) continue;
                if (!userEditedName && accName && isGenericPlayerName(val)) continue;
                return val;
            }
            return accName || readSavedCustomName() || fallback;
        }

        function sanitizeCode(raw) {
            return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
        }

        function sanitizeGameMode(raw) {
            return (raw === 'hard' || raw === 'insane') ? raw : 'normal';
        }

        function sanitizePlayerCount(n) {
            const v = Math.floor(Number(n) || 2);
            return v === 4 ? 4 : (v === 3 ? 3 : 2);
        }

        function roomDocUrl(code, maskFields) {
            let u = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIREBASE_PROJECT)}/databases/(default)/documents/${ROOM_COLLECTION}/room_${encodeURIComponent(code)}`;
            if (maskFields && maskFields.length) {
                u += '?' + maskFields.map(f => `updateMask.fieldPaths=${encodeURIComponent(f)}`).join('&');
            }
            return u;
        }

        function readLocalRoom(code) {
            try {
                const raw = localStorage.getItem(LOCAL_PREFIX + code);
                return raw ? JSON.parse(raw) : null;
            } catch (_) { return null; }
        }

        function writeLocalRoomField(code, fieldName, objVal) {
            const cur = readLocalRoom(code) || {};
            cur[fieldName] = objVal;
            cur.updatedAt = Date.now();
            try { localStorage.setItem(LOCAL_PREFIX + code, JSON.stringify(cur)); } catch (_) {}
            if (bc) {
                try { bc.postMessage({ type: 'room_field', code, fieldName, objVal, from: myClientId }); } catch (_) {}
            }
        }

        function cloudRetryDelayMs(res, attempt) {
            // Respect Retry-After (seconds) on a Firestore 429 quota response,
            // capped so lobby creation can never hang forever.
            try {
                const ra = res && res.headers && typeof res.headers.get === 'function' ? res.headers.get('Retry-After') : null;
                const secs = Number(ra);
                if (ra && Number.isFinite(secs) && secs >= 0) return Math.min(8000, Math.max(300, secs * 1000));
            } catch (_) {}
            return [350, 900, 2000][Math.min(attempt, 2)];
        }

        // Returns Promise<boolean>: true only when the PATCH really landed in
        // Firestore (or local-only mode with no fetch). Room creation MUST
        // check this — a silently dropped PATCH used to show a "LIVE" room
        // on the Host screen that no other device could ever find.
        async function flushCloudFieldQueue(qKey) {
            const q = cloudWriteQueue[qKey];
            if (!q) return true;
            if (q.busy) {
                if (q.drainPromise) { try { await q.drainPromise; } catch (_) {} }
                return q.lastOk !== false;
            }
            q.busy = true;
            q.drainPromise = (async () => {
                let lastOk = true;
                try {
                    while (q.pending) {
                        const next = q.pending;
                        q.pending = null;
                        if (typeof fetch !== 'function') { q.lastOk = true; lastOk = true; continue; }
                        const payload = {
                            fields: {
                                [next.fieldName]: { stringValue: JSON.stringify(next.objVal) },
                                updatedAt: { integerValue: String(Date.now()) }
                            }
                        };
                        // Retry with backoff on a failed/thrown PATCH instead
                        // of dropping the write silently (a dropped guest join
                        // used to look exactly like "joined" on the guest
                        // device, and a dropped hostJson looked LIVE to Host).
                        let ok = false;
                        for (let attempt = 0; attempt < 4; attempt++) {
                            try {
                                const res = await fetch(roomDocUrl(next.code, [next.fieldName, 'updatedAt']), {
                                    method: 'PATCH',
                                    keepalive: Boolean(next.objVal && (next.objVal.left || next.objVal.status === 'closed')),
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify(payload)
                                });
                                if (res && res.ok) { ok = true; break; }
                                if (attempt < 3) await new Promise(r => setTimeout(r, cloudRetryDelayMs(res, attempt)));
                            } catch (_) {
                                if (attempt < 3) await new Promise(r => setTimeout(r, cloudRetryDelayMs(null, attempt)));
                            }
                        }
                        q.lastOk = ok;
                        lastOk = ok;
                    }
                } finally {
                    q.busy = false;
                    q.drainPromise = null;
                }
                return lastOk;
            })();
            return q.drainPromise;
        }

        function writeCloudField(code, fieldName, objVal) {
            writeLocalRoomField(code, fieldName, objVal);
            const qKey = code + '|' + fieldName;
            if (!cloudWriteQueue[qKey]) cloudWriteQueue[qKey] = { busy: false, pending: null, drainPromise: null, lastOk: true };
            cloudWriteQueue[qKey].pending = { code, fieldName, objVal };
            return flushCloudFieldQueue(qKey);
        }

        // Status-aware cloud read: 'ok' | 'missing' (404) | 'transient'
        // (429/5xx/network — room may exist, we just could not ask) |
        // 'offline' (no fetch). Conflating transient with missing made
        // guests report a live room as "not found" when Firestore was busy.
        async function fetchCloudDocWithStatus(code) {
            if (typeof fetch !== 'function') return { fields: null, status: 'offline' };
            try {
                const res = await fetch(roomDocUrl(code), { method: 'GET', cache: 'no-store' });
                if (!res || !res.ok) return { fields: null, status: res && res.status === 404 ? 'missing' : 'transient' };
                const doc = await res.json();
                return { fields: (doc && doc.fields) || null, status: 'ok' };
            } catch (_) {
                return { fields: null, status: 'transient' };
            }
        }

        async function readRoomWithStatus(code) {
            const local = readLocalRoom(code);
            const allFields = ['hostJson', 'p2Json', 'p3Json', 'p4Json'];
            let cloudStatus = 'offline';
            if (typeof fetch === 'function') {
                try {
                    const r = await fetchCloudDocWithStatus(code);
                    cloudStatus = r.status;
                    if (r.fields) {
                        const f = r.fields;
                        const parsed = { updatedAt: Number((f.updatedAt && f.updatedAt.integerValue) || 0) };
                        for (const fn of allFields) {
                            let cloudVal = null;
                            if (f[fn] && f[fn].stringValue) {
                                try { cloudVal = JSON.parse(f[fn].stringValue); } catch (_) {}
                            }
                            const locVal = (local && local[fn]) || null;
                            // Trust live Firestore cloudVal over stale localStorage so cross-device clock skew never hides a guest join or host start!
                            parsed[fn] = cloudVal || locVal;
                        }
                        parsed.bye = []; for (let s = 0; s < 4; s++) { const v = f[`bye${s}Json`]; if (v && v.stringValue) try { parsed.bye.push(Object.assign(JSON.parse(v.stringValue), { slot: s })); } catch (_) {} }
                        return { room: parsed, cloudStatus };
                    }
                } catch (_) {}
            }
            return { room: local, cloudStatus };
        }

        async function readRoom(code) {
            return (await readRoomWithStatus(code)).room;
        }

        // The page may be closing: this short message goes out at once, beside the waiting line and into its own field
        function sayBye(code, slot, match) {
            if (typeof fetch !== 'function' || !code || !match) return; const f = `bye${slot}Json`;
            try { Promise.resolve(fetch(roomDocUrl(code, [f]), { method: 'PATCH', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { [f]: { stringValue: JSON.stringify({ m: match, id: myClientId, name: myName }) } } }) })).catch(() => {}); } catch (_) {}
        }

        // Proof another device can find this room: a pure cloud GET shows
        // our hostJson (matching code + session). Local-only mode: the
        // local hostJson is the proof (localStorage IS the transport).
        async function confirmHostRoomInCloud(code, sessionId) {
            if (typeof fetch !== 'function') {
                const local = readLocalRoom(code);
                return Boolean(local && local.hostJson && local.hostJson.code === code
                    && (!sessionId || !local.hostJson.sessionId || local.hostJson.sessionId === sessionId));
            }
            for (let attempt = 0; attempt < 3; attempt++) {
                const r = await fetchCloudDocWithStatus(code);
                if (r.status === 'ok' && r.fields && r.fields.hostJson && r.fields.hostJson.stringValue) {
                    try {
                        const h = JSON.parse(r.fields.hostJson.stringValue);
                        if (h && h.code === code && (!sessionId || !h.sessionId || h.sessionId === sessionId)) return true;
                    } catch (_) {}
                }
                if (attempt < 2) await new Promise(res => setTimeout(res, 500 + attempt * 700));
            }
            return false;
        }

        // ---------------------------------------------------------------------
        // 3D Camera & Exact Wall Geometry / Collision / Line-of-Sight
        // ---------------------------------------------------------------------
        function getCam() {
            const C3 = global.Cube3D;
            return C3 ? C3.makeTiltedCam(W, H, {
                cx: MID_X, cy: MID_Y, halfW: W * 0.5, halfH: H * 0.5,
                screenCx: W * 0.5, screenCy: H * 0.545,
                depthBase: 2.85, tiltStrength: 0.62,
                scaleX: 0.91, tiltY: 0.77, heightScale: 0.95
            }) : null;
        }

        function resolveWallCollision(x, y, rad) {
            let rx = Math.max(ARENA.x0 + rad, Math.min(ARENA.x1 - rad, x));
            let ry = Math.max(ARENA.y0 + rad, Math.min(ARENA.y1 - rad, y));
            for (let pass = 0; pass < 2; pass++) {
                for (const wall of WALLS) {
                    const hw = wall.w * 0.5 + rad, hh = wall.h * 0.5 + rad;
                    const dx = rx - wall.x, dy = ry - wall.y;
                    if (Math.abs(dx) < hw && Math.abs(dy) < hh) {
                        const ox = hw - Math.abs(dx), oy = hh - Math.abs(dy);
                        if (ox < oy) rx += dx < 0 ? -ox : ox;
                        else ry += dy < 0 ? -oy : oy;
                    }
                }
                rx = Math.max(ARENA.x0 + rad, Math.min(ARENA.x1 - rad, rx));
                ry = Math.max(ARENA.y0 + rad, Math.min(ARENA.y1 - rad, ry));
            }
            return { x: rx, y: ry };
        }

        function raySegmentWallHit(x0, y0, x1, y1, pad = 0) {
            const dx = x1 - x0, dy = y1 - y0;
            let best = null;
            for (const wall of WALLS) {
                const minX = wall.x - wall.w * 0.5 - pad;
                const maxX = wall.x + wall.w * 0.5 + pad;
                const minY = wall.y - wall.h * 0.5 - pad;
                const maxY = wall.y + wall.h * 0.5 + pad;

                let tmin = 0, tmax = 1, nx = 0, ny = 0;
                if (Math.abs(dx) < 1e-6) {
                    if (x0 < minX || x0 > maxX) continue;
                } else {
                    const inv = 1 / dx;
                    let t1 = (minX - x0) * inv, t2 = (maxX - x0) * inv;
                    let sx = -1;
                    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; sx = 1; }
                    if (t1 > tmin) { tmin = t1; nx = sx; ny = 0; }
                    if (t2 < tmax) tmax = t2;
                    if (tmin > tmax) continue;
                }

                if (Math.abs(dy) < 1e-6) {
                    if (y0 < minY || y0 > maxY) continue;
                } else {
                    const inv = 1 / dy;
                    let t1 = (minY - y0) * inv, t2 = (maxY - y0) * inv;
                    let sy = -1;
                    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; sy = 1; }
                    if (t1 > tmin) { tmin = t1; nx = 0; ny = sy; }
                    if (t2 < tmax) tmax = t2;
                    if (tmin > tmax) continue;
                }

                if (tmin >= 0 && tmin <= 1 && (!best || tmin < best.t)) {
                    best = { t: tmin, x: x0 + dx * tmin, y: y0 + dy * tmin, wall, nx, ny };
                }
            }
            return best;
        }

        function raySegmentCircleHit(x0, y0, x1, y1, cx, cy, rad) {
            const dx = x1 - x0, dy = y1 - y0;
            const len2 = dx * dx + dy * dy;
            if (len2 < 1e-6) return Math.hypot(cx - x0, cy - y0) <= rad ? { t: 0, x: x0, y: y0 } : null;
            const t = Math.max(0, Math.min(1, ((cx - x0) * dx + (cy - y0) * dy) / len2));
            const px = x0 + dx * t, py = y0 + dy * t;
            if (Math.hypot(cx - px, cy - py) <= rad) return { t, x: px, y: py };
            return null;
        }

        function getShieldingWall(fromX, fromY, toX, toY) {
            const hit = raySegmentWallHit(fromX, fromY, toX, toY, 2);
            return hit ? hit.wall : null;
        }

        function getGunMuzzle(pl) {
            const fx = Math.cos(pl.ang), fy = Math.sin(pl.ang);
            const sx = -fy * 6, sy = fx * 6;
            const reach = 27 - pl.recoil * 5;
            return { x: pl.x + sx + fx * reach, y: pl.y + sy + fy * reach };
        }

        function topoSort3D(items, camCx) {
            const n = items.length;
            if (n <= 1) return items;
            const adj = Array.from({ length: n }, () => []);
            const indeg = new Int32Array(n);

            for (let i = 0; i < n; i++) {
                const a = items[i];
                for (let j = i + 1; j < n; j++) {
                    const b = items[j];
                    let dir = 0;
                    if (a.y1 <= b.y0 + 0.5) dir = 1;
                    else if (b.y1 <= a.y0 + 0.5) dir = -1;
                    else if (a.x1 <= b.x0 + 0.5 || b.x1 <= a.x0 + 0.5) {
                        const da = Math.abs(a.cx - camCx), db = Math.abs(b.cx - camCx);
                        if (Math.abs(da - db) > 0.5) dir = da > db ? 1 : -1;
                        else dir = a.cy <= b.cy ? 1 : -1;
                    } else {
                        dir = a.cy <= b.cy ? 1 : -1;
                    }
                    if (dir > 0) { adj[i].push(j); indeg[j]++; }
                    else if (dir < 0) { adj[j].push(i); indeg[i]++; }
                }
            }

            const out = [];
            const used = new Uint8Array(n);
            for (let step = 0; step < n; step++) {
                let pick = -1;
                for (let i = 0; i < n; i++) {
                    if (!used[i] && indeg[i] === 0) {
                        if (pick === -1 || items[i].cy < items[pick].cy) pick = i;
                    }
                }
                if (pick === -1) {
                    for (let i = 0; i < n; i++) {
                        if (!used[i] && (pick === -1 || items[i].cy < items[pick].cy)) pick = i;
                    }
                }
                used[pick] = 1;
                out.push(items[pick]);
                for (const nxt of adj[pick]) indeg[nxt]--;
            }
            return out;
        }

        // ---------------------------------------------------------------------
        // Scattered Arena Bullet Pickups (Hard & Insane Modes)
        // ---------------------------------------------------------------------
        function spawnScatteredBullets(bannerMsg) {
            const tpl = SCATTER_TEMPLATES[scatterWave % SCATTER_TEMPLATES.length];
            scatterWave++;
            pickups = [];
            for (let i = 0; i < SCATTER_BULLET_COUNT; i++) {
                const pt = tpl[i];
                const safe = resolveWallCollision(pt.x, pt.y, 16);
                pickups.push({
                    id: ++pickupSeq,
                    x: Math.round(safe.x),
                    y: Math.round(safe.y),
                    active: true,
                    claiming: false,
                    pulse: i * 1.15
                });
            }
            ammoDropTimer = 0;
            if (bannerMsg) {
                startBanner = { text: bannerMsg, life: 2.3 };
                safeSfx('upgrade');
            }
        }

        function recomputeFighterAmmo(pl) {
            if (!isAmmoLimitedMode()) { pl.ammo = Infinity; return; }
            pl.ammo = Math.max(0, pl.baseAmmo + pl.pickupsEarned - pl.shotsFired);
        }

        function resetAmmoForPhase() {
            for (const pl of players) {
                if (isAmmoLimitedMode()) {
                    pl.baseAmmo = HARD_START_AMMO;
                    pl.shotsFired = 0;
                    pl.pickupsEarned = 0;
                    pl.ammo = HARD_START_AMMO;
                } else {
                    pl.baseAmmo = 0;
                    pl.shotsFired = 0;
                    pl.pickupsEarned = 0;
                    pl.ammo = Infinity;
                }
            }
        }

        // ---------------------------------------------------------------------
        // HUD & Lobby Roster UI
        // ---------------------------------------------------------------------
        function getModeBadgeText() {
            if (role === 'bot') {
                if (botDiff === 'medium') return '🤖 MEDIUM BOT';
                if (botDiff === 'hard') return '🔴 HARD BOT';
                if (botDiff === 'insane') return '💀 INSANE BOT';
                return '🟢 EASY BOT';
            }
            const m = MODE_META[gameMode] || MODE_META.normal;
            const pTag = `${targetPlayers}P`;
            if (role === 'host') return `👑 HOST ${pTag} • ${m.label}`;
            if (role === 'guest') return `🤝 P${mySlot + 1} (${pTag}) • ${m.label}`;
            return 'LOBBY';
        }

        function updateHud() {
            const me = getMe();
            const aliveFoes = players.filter(p => p.slot !== mySlot && p.hp > 0);
            const ammoSuffix = (uiView === 'playing' && isAmmoLimitedMode()) ? ` • 🔫${me.ammo}` : '';
            setElText('battle-score', uiView === 'playing' ? `${Math.max(0, me.hp)} / ${MAX_HP}${ammoSuffix}` : `${MAX_HP} / ${MAX_HP}`);
            setElText('battle-stat2', getModeBadgeText());
            if (uiView === 'playing') {
                if (players.length > 2) {
                    setElText('battle-stat3', `${aliveFoes.length} ALIVE`);
                } else {
                    const foe = players[mySlot === 0 ? 1 : 0];
                    setElText('battle-stat3', `${Math.max(0, foe ? foe.hp : 0)} / ${MAX_HP}`);
                }
            } else {
                setElText('battle-stat3', `${MAX_HP} / ${MAX_HP}`);
            }
            setElText('battle-best', wins);
        }

        function updateHostSetupButtonsUI() {
            for (const c of [2, 3, 4]) {
                const btn = document.getElementById('btn-battle-players-' + c);
                if (btn) {
                    const on = selectedPlayerCount === c;
                    btn.classList.toggle('active', on);
                    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
                }
            }
            for (const m of ['normal', 'hard', 'insane']) {
                const btn = document.getElementById('btn-battle-mode-' + m);
                if (btn) {
                    const on = selectedHostMode === m;
                    btn.classList.toggle('active', on);
                    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
                }
            }
            const descEl = document.getElementById('battle-host-mode-desc');
            if (descEl) {
                const base = (MODE_META[selectedHostMode] || MODE_META.normal).desc;
                descEl.textContent = `${selectedPlayerCount}P • ${base}`;
            }
        }

        function renderRosterInto(containerId, countId, isHostView) {
            const listEl = document.getElementById(containerId);
            const countEl = document.getElementById(countId);
            const count = targetPlayers;
            if (countEl) {
                countEl.textContent = `${roster.length} / ${count} • Auto-starts when full!`;
            }
            if (!listEl) return;
            listEl.replaceChildren();
            for (let s = 0; s < count; s++) {
                const tm = TEAM_META[s] || TEAM_META[0];
                const entry = roster.find(r => r.slot === s);
                const row = document.createElement('div');
                row.className = 'battle-roster-row' + (entry ? ' filled' : '');

                const left = document.createElement('span');
                left.className = 'battle-roster-left';
                if (entry) {
                    const isSelf = entry.clientId === myClientId;
                    const hostTag = s === 0 ? ' (Host)' : '';
                    const youTag = isSelf ? ' (YOU)' : '';
                    left.textContent = `${entry.avatar || ''} ${tm.emoji} P${s + 1}: ${entry.name}${hostTag}${youTag}`.trim();
                } else {
                    left.textContent = `${tm.emoji} Slot ${s + 1}: Waiting for player...`;
                }
                row.appendChild(left);

                if (entry) {
                    if (isHostView && s > 0) {
                        const kickBtn = document.createElement('button');
                        kickBtn.type = 'button';
                        kickBtn.className = 'battle-roster-kick';
                        kickBtn.textContent = '✖ Kick';
                        kickBtn.addEventListener('click', () => BattleActions.kickSlot(s));
                        row.appendChild(kickBtn);
                    } else {
                        const ok = document.createElement('span');
                        ok.style.color = '#4ade80';
                        ok.textContent = '✓ Joined';
                        row.appendChild(ok);
                    }
                } else {
                    const wait = document.createElement('span');
                    wait.textContent = '⏳';
                    row.appendChild(wait);
                }
                listEl.appendChild(row);
            }
        }

        function syncLobbyUI() {
            const box = document.getElementById('battle-lobby-overlay');
            if (!box) return;
            box.hidden = uiView === 'playing'; box.style.display = box.hidden ? 'none' : 'flex';
            if (global.CubeJoin && global.CubeJoin.syncButtons) global.CubeJoin.syncButtons();

            const show = (id, on) => { const el = document.getElementById(id); if (el) el.hidden = !on; };
            show('battle-view-home', uiView === 'home');
            show('battle-view-host-setup', uiView === 'host_setup');
            show('battle-view-host-wait', uiView === 'host_waiting');
            show('battle-view-join-setup', uiView === 'join_setup');
            show('battle-view-join-wait', uiView === 'join_waiting');

            updateHostSetupButtonsUI();

            const waitModeLbl = document.getElementById('battle-host-wait-mode-label');
            if (waitModeLbl && uiView === 'host_waiting') {
                const m = MODE_META[selectedHostMode] || MODE_META.normal;
                waitModeLbl.textContent = `Room live (${targetPlayers}P • ${m.badge})! Share this code — auto-starts at ${targetPlayers}/${targetPlayers}:`;
            }

            const codeBadge = document.getElementById('battle-active-code-display');
            if (codeBadge) codeBadge.textContent = roomCode || '----';

            const errEl = document.getElementById('battle-lobby-error');
            if (errEl) {
                errEl.textContent = lastLobbyError;
                errEl.hidden = !lastLobbyError;
            }

            if (uiView === 'host_waiting') {
                renderRosterInto('battle-joined-list', 'battle-host-roster-count', true);
                const startNowBtn = document.getElementById('btn-battle-host-start-now');
                if (startNowBtn) startNowBtn.hidden = !(roster.length >= 2 && roster.length < targetPlayers);
            }

            if (uiView === 'join_waiting') {
                const m = MODE_META[gameMode] || MODE_META.normal;
                const joinWaitMsg = document.getElementById('battle-join-wait-msg');
                if (joinWaitMsg) {
                    joinWaitMsg.textContent = lastLobbyError || `✅ Joined Room "${roomCode}" (${targetPlayers}P • ${m.badge})! Auto-starts as soon as all ${targetPlayers} players join...`;
                }
                renderRosterInto('battle-join-roster-list', 'battle-join-roster-count', false);
            }
            updateHud();
        }

        function stopPolling() {
            if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
        }

        function startPolling(ms) {
            stopPolling();
            pollTimer = setInterval(pollRoomTick, ms);
        }

        function spawnSparks(x, y, col, n = 8, z = 21) {
            for (let i = 0; i < n && sparks.length < 160; i++) {
                const a = Math.random() * Math.PI * 2, s = 70 + Math.random() * 170;
                sparks.push({ x, y, z: z + (Math.random() - 0.5) * 8, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: 30 + Math.random() * 80, col, life: 0.34, maxLife: 0.34 });
            }
        }

        function spawnShell(pl) {
            const sideA = pl.ang + Math.PI * 0.5 + (Math.random() - 0.5) * 0.5;
            const spd = 45 + Math.random() * 45;
            shells.push({ x: pl.x, y: pl.y, z: 22, vx: Math.cos(sideA) * spd, vy: Math.sin(sideA) * spd, vz: 55 + Math.random() * 35, life: 1.8 });
            if (shells.length > 40) shells.shift();
        }

        function addPopup(x, y, text, col = '#fde047') {
            popups.push({ x, y, z: 46, text, col, life: 0.88, maxLife: 0.88 });
        }

        function recordHostEvent(x, y, kind, dmg, slotIdx) {
            hostEventSeq++;
            const ev = { id: hostEventSeq, x: Math.round(x), y: Math.round(y), kind, dmg: dmg || 0, slot: slotIdx === undefined ? -1 : slotIdx };
            hostRecentEvents.push(ev);
            if (hostRecentEvents.length > 24) hostRecentEvents.shift();
            playHitVisual(ev);
        }

        function playHitVisual(ev) {
            if (ev.kind === 'wall') {
                spawnSparks(ev.x, ev.y, '#fde047', 6, 21);
                spawnSparks(ev.x, ev.y, '#94a3b8', 4, 21);
                wallHits.push({ x: ev.x, y: ev.y, life: 3.2 });
                if (wallHits.length > 24) wallHits.shift();
                if (art) dustAt(ev.x, ev.y, 21, 3);
                safeSfx('tick');
            } else if (ev.kind === 'hit') {
                const tm = TEAM_META[ev.slot] || TEAM_META[0];
                spawnSparks(ev.x, ev.y, tm.light, 12, 24);
                spawnSparks(ev.x, ev.y, '#ffffff', 5, 24);
                if (art) { dustAt(ev.x, ev.y, 28, 2); puffAt('fire', ev.x, ev.y + 4, 28, 3, 11, 0.22, {}); }
                addPopup(ev.x, ev.y, `-${ev.dmg || BULLET_DMG}`, '#fde047');
                safeSfx('bonk');
            } else if (ev.kind === 'boom') {
                const size = Math.max(40, Math.min(140, Number(ev.dmg) || 60));
                spawnSparks(ev.x, ev.y, '#fb923c', 16, 18); spawnSparks(ev.x, ev.y, '#fde047', 10, 18);
                if (art) blastAt(ev.x, ev.y, size / 62);
                safeSfx('crash');
            } else if (ev.kind === 'boss') {
                spawnSparks(ev.x, ev.y, '#fb923c', 12, 34);
                spawnSparks(ev.x, ev.y, '#fde047', 6, 34);
                if (art) { dustAt(ev.x, ev.y, 50, 3); puffAt('fire', ev.x, ev.y + 10, 52, 4, 17, 0.26, {}); }
                addPopup(ev.x, ev.y, `-${ev.dmg || BULLET_DMG} 🤖`, '#fb923c');
                safeSfx('bonk');
            } else if (ev.kind === 'boss_ko') {
                spawnSparks(ev.x, ev.y, '#ef4444', 28, 34);
                spawnSparks(ev.x, ev.y, '#fde047', 24, 40);
                spawnSparks(ev.x, ev.y, '#38bdf8', 18, 28);
                addPopup(ev.x, ev.y, '💥 BOSS DESTROYED!', '#4ade80');
                safeSfx('fanfare');
            } else if (ev.kind === 'pickup') {
                spawnSparks(ev.x, ev.y, '#fde047', 12, 16);
                addPopup(ev.x, ev.y, '+1 🔫', '#fde047');
                safeSfx('coin');
            } else if (ev.kind === 'boss_shield') {
                spawnSparks(ev.x, ev.y, '#a855f7', 8, 24);
                addPopup(ev.x, ev.y, '🛡️ KILL BOSS FIRST!', '#e879f9');
                safeSfx('tick');
            }
        }

        // ---------------------------------------------------------------------
        // Match Start, Phase Transitions, Packing & Multi-Slot Sync
        // ---------------------------------------------------------------------
        function resetMatchArena(activeRoster, matchId, modeOverride, playerCountOverride, wallLayoutOverride, wallSeedOverride) {
            if (modeOverride) gameMode = sanitizeGameMode(modeOverride);
            const rList = (Array.isArray(activeRoster) && activeRoster.length >= 2) ? activeRoster.slice(0, 4) : roster.slice(0, 4);
            const count = sanitizePlayerCount(playerCountOverride || rList.length || 2);
            targetPlayers = count;
            currentMatchId = matchId || ('m_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6));

            // Shift arena walls to a brand-new layout EVERY round (synced identically across Host & Guests)!
            if (typeof wallLayoutOverride === 'number' && !Number.isNaN(wallLayoutOverride)) {
                applyRoundWalls(wallLayoutOverride, wallSeedOverride || hashMatchSeed(currentMatchId));
            } else if (role === 'guest' && matchId) {
                const hSeed = hashMatchSeed(currentMatchId);
                applyRoundWalls(hSeed % WALL_LAYOUTS.length, hSeed);
            } else {
                const nextWalls = pickNextRoundWallLayout();
                applyRoundWalls(nextWalls.idx, nextWalls.seed);
            }

            phaseSeq = 1;
            lastSeenPhaseSeq = 1;
            pickupSeq = 0;
            scatterWave = 0;
            bossBulletSeq = 0;
            ammoDropTimer = 0;

            const spawns = getSpawnsForCount(count);
            players = [];
            for (let s = 0; s < count; s++) {
                const entry = rList.find(r => r.slot === s) || rList[s] || { slot: s, name: `Player ${s + 1}`, clientId: 'slot_' + s };
                const sp = spawns[s] || spawns[0];
                const safeSp = resolveWallCollision(sp.x, sp.y, PLAYER_RAD + 2);
                players.push(makeFighter(s, safeSp.x, safeSp.y, sp.ang, entry.name, entry.clientId));
            }
            if (players[mySlot]) players[mySlot].gun = myGunNumber();
            killAllBy = -1; killAllAsked = 0;
            boss = isInsaneMode() ? makeBoss(count) : null;
            if (boss) {
                const safeBoss = resolveWallCollision(boss.x, boss.y, BOSS_RAD + 2);
                boss.x = safeBoss.x; boss.y = safeBoss.y;
            }
            pickups = [];
            myBullets = [];
            remoteBulletsBySlot = [[], [], [], []];
            bossBullets = [];
            sparks = []; popups = []; wallHits = []; shells = [];
            matchWinner = ''; matchWinnerSlot = -1; matchWinnerRole = '';
            guestWantsRematchCount = 0;
            myWantRematchId = '';

            // Reset ALL sequence counters cleanly!
            myHitSeq = 0; myRecentHits = [];
            myPickupSeq = 0; myRecentPickups = [];
            myBossSelfHits = [];
            lastSeenHitSeqBySlot = [0, 0, 0, 0];
            lastSeenPickupSeqBySlot = [0, 0, 0, 0];
            seenBossHitBids.clear();
            for (const st of appliedBossBidsBySlot) st.clear();
            hostEventSeq = 0; lastSeenHostEventSeq = 0; hostRecentEvents = [];

            remoteTargets = players.map(pl => ({ x: pl.x, y: pl.y, vx: 0, vy: 0, ang: pl.ang, receivedAt: performance.now(), valid: false }));
            bossTarget = { x: boss ? boss.x : MID_X, y: boss ? boss.y : 169, ang: Math.PI * 0.5, receivedAt: performance.now(), valid: false };

            if (isAmmoLimitedMode() && role !== 'guest') {
                spawnScatteredBullets('');
            }

            if (gameMode === 'insane') {
                startBanner = { text: `💀 ${count}P INSANE • 🗺️ ${currentWallLayoutName} • KILL BOSS FIRST!`, life: 3.0 };
            } else if (gameMode === 'hard') {
                startBanner = { text: `🔥 ${count}P HARD • 🗺️ ${currentWallLayoutName} • 5 SHOTS + 5 BULLETS!`, life: 2.8 };
            } else {
                startBanner = { text: `⚔️ ${count}P BATTLE • 🗺️ ${currentWallLayoutName} • 7 SHOTS TO KO!`, life: 2.6 };
            }
        }

        function handleBossDefeatedAuthoritative() {
            if (!boss || !boss.alive) return;
            boss.alive = false;
            boss.hp = 0;
            bossBullets = [];
            phaseSeq++;
            lastSeenPhaseSeq = phaseSeq;
            recordHostEvent(boss.x, boss.y, 'boss_ko', 0, -1);
            resetAmmoForPhase();
            spawnScatteredBullets('💥 BOSS DESTROYED! NOW FIGHT EACH OTHER! • 5 SHOTS + 5 BULLETS!');
            setElText('battle-status', '💥 MEGA ROBOT BOSS DESTROYED! PvP UNLOCKED — last survivor wins +200 💰!');
            if (role === 'host') writeCloudField(roomCode, 'hostJson', packHostState());
        }

        function beginBattleArena(asRole, activeRoster, matchId, modeOverride, playerCountOverride, wallLayoutOverride, wallSeedOverride) {
            role = asRole;
            roster = (Array.isArray(activeRoster) && activeRoster.length >= 2) ? activeRoster.map(r => Object.assign({}, r)) : roster;
            if (asRole === 'host' || asRole === 'bot') {
                mySlot = 0;
            } else {
                const mine = roster.find(r => r.clientId === myClientId);
                if (mine) mySlot = mine.slot;
            }
            if (modeOverride) gameMode = sanitizeGameMode(modeOverride);
            uiView = 'playing';
            lastLobbyError = '';
            resetMatchArena(roster, matchId, gameMode, playerCountOverride || roster.length, wallLayoutOverride, wallSeedOverride);
            if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames('battle');
            if (Extra && typeof Extra.pauseAll === 'function') Extra.pauseAll('battle');
            active = true; paused = false;
            fireHeld = false;
            syncLobbyUI();
            const modeTag = (MODE_META[gameMode] || MODE_META.normal).badge;
            const namesLine = players.map(p => `${TEAM_META[p.slot].emoji} ${p.name}`).join(' vs ');
            setElText('battle-status', `${modeTag} (${players.length}P • 🗺️ ${currentWallLayoutName}) • ${namesLine} • 7 shots to KO • Win +${WIN_COINS} 💰!`);
            safeSfx('fanfare');
            if (role === 'host' || role === 'guest') startPolling(105);
            else stopPolling();
            if (role === 'guest') {
                const field = TEAM_META[mySlot] ? TEAM_META[mySlot].field : 'p2Json';
                writeCloudField(roomCode, field, packGuestState());
            }
            if (raf) cancelAnimationFrame(raf);
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function packHostWaitingState() {
            return {
                ts: Date.now(),
                status: 'waiting',
                code: roomCode,
                sessionId: roomSessionId,
                gameMode: selectedHostMode,
                targetPlayers: targetPlayers,
                matchId: '',
                hostId: myClientId,
                hostName: myName,
                roster: roster.map(r => ({ slot: r.slot, clientId: r.clientId, name: r.name, avatar: r.avatar || '' })),
                kickedIds: kickedIds.slice(-12)
            };
        }

        function packHostState() {
            return {
                ts: Date.now(),
                status: matchWinnerSlot >= 0 ? 'finished' : 'playing',
                code: roomCode,
                sessionId: roomSessionId,
                gameMode: gameMode,
                targetPlayers: players.length,
                matchId: currentMatchId,
                wallLayoutIdx: currentWallLayoutIdx,
                wallSeed: currentWallSeed,
                phaseSeq: phaseSeq,
                hostId: myClientId,
                hostName: myName,
                roster: players.map(pl => ({ slot: pl.slot, clientId: pl.clientId, name: pl.name, avatar: (roster.find(r => r.slot === pl.slot) || {}).avatar || '' })),
                kickedIds: kickedIds.slice(-12),
                winnerSlot: matchWinnerSlot,
                gone: players.filter((p) => p.gone).map((p) => p.slot),
                winnerRole: matchWinnerRole,
                winnerName: matchWinner,
                players: players.map(pl => ({
                    slot: pl.slot,
                    name: pl.name,
                    clientId: pl.clientId,
                    x: Math.round(pl.x), y: Math.round(pl.y),
                    vx: Math.round(pl.vx), vy: Math.round(pl.vy),
                    ang: Number(pl.ang.toFixed(2)),
                    hp: pl.hp,
                    gun: pl.gun,
                    ammo: isAmmoLimitedMode() ? pl.ammo : -1,
                    pickupsEarned: pl.pickupsEarned,
                    baseAmmo: pl.baseAmmo,
                    recoil: Number(pl.recoil.toFixed(2)),
                    muzzleT: Number(pl.muzzleT.toFixed(2)),
                    hitFlash: Number(pl.hitFlash.toFixed(2))
                })),
                p1Bullets: packShots(myBullets),
                pickups: isAmmoLimitedMode() ? pickups.map(pk => ({
                    id: pk.id, x: pk.x, y: pk.y, active: pk.active ? 1 : 0
                })) : [],
                boss: boss ? {
                    x: Math.round(boss.x), y: Math.round(boss.y),
                    ang: Number(boss.ang.toFixed(2)),
                    hp: boss.hp, maxHp: boss.maxHp,
                    alive: boss.alive ? 1 : 0,
                    recoil: Number(boss.recoil.toFixed(2)),
                    muzzleT: Number(boss.muzzleT.toFixed(2)),
                    hitFlash: Number(boss.hitFlash.toFixed(2))
                } : null,
                bossBullets: isBossAlive() ? bossBullets.slice(0, 18).map(b => ({
                    bid: b.bid, x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy)
                })) : [],
                events: hostRecentEvents.slice(-24)
            };
        }

        function packGuestState() {
            const me = getMe();
            return {
                ts: Date.now(),
                clientId: myClientId,
                slot: mySlot,
                name: myName,
                matchId: currentMatchId,
                phaseSeq: lastSeenPhaseSeq,
                x: Math.round(me.x),
                y: Math.round(me.y),
                vx: Math.round(me.vx),
                vy: Math.round(me.vy),
                ang: Number(me.ang.toFixed(2)),
                shotsFired: me.shotsFired,
                recoil: Number(me.recoil.toFixed(2)),
                muzzleT: Number(me.muzzleT.toFixed(2)),
                bullets: packShots(myBullets),
                gun: me.gun,
                hitClaims: myRecentHits.slice(-40),
                pickupClaims: myRecentPickups.slice(-8),
                bossSelfHits: myBossSelfHits.slice(-8),
                wantRematchId: myWantRematchId
            };
        }

        function hostRebuildRosterFromRoom(room) {
            const next = [{ slot: 0, clientId: myClientId, name: myName, avatar: getMyAvatarEmoji() }];
            const seenIds = new Set([myClientId]);
            const now = Date.now();
            for (let s = 1; s < targetPlayers; s++) {
                const g = room[TEAM_META[s].field];
                if (!g || !g.clientId || g.left) continue;
                if (kickedIds.includes(g.clientId)) continue;
                if (seenIds.has(g.clientId)) continue;
                // Ignore stale slots from old sessions; never reject a valid join due to cross-device clock skew!
                if (g.sessionId && roomSessionId && g.sessionId !== roomSessionId) continue;
                seenIds.add(g.clientId);
                next.push({ slot: s, clientId: g.clientId, name: cleanPlayerName(g.name) || `Player ${s + 1}`, avatar: String(g.avatar || '').slice(0, 8) });
            }
            return next;
        }

        function applyIncomingRoom(room) {
            if (!room) return;
            const h = room.hostJson;

            // 1) Host Waiting Room -> Show live Joined Players List & AUTO-START when full!
            if (role === 'host' && uiView === 'host_waiting') {
                const prevSig = roster.map(r => `${r.slot}:${r.clientId}:${r.name}`).join('|');
                roster = hostRebuildRosterFromRoom(room);
                const nextSig = roster.map(r => `${r.slot}:${r.clientId}:${r.name}`).join('|');

                if (nextSig !== prevSig) {
                    safeSfx('upgrade');
                    const newest = roster[roster.length - 1];
                    if (newest && newest.slot > 0 && typeof global.showToast === 'function') {
                        try { global.showToast(`${newest.name} joined Battle... (${roster.length}/${targetPlayers})!`, '👥'); } catch (_) {}
                    }
                    syncLobbyUI();
                }
                if (roster.length >= targetPlayers) {
                    // AUTO-START as soon as all set players have joined!
                    beginBattleArena('host', roster, '', selectedHostMode, targetPlayers);
                    writeCloudField(roomCode, 'hostJson', packHostState());
                    return;
                }
                if (nextSig !== prevSig) {
                    writeCloudField(roomCode, 'hostJson', packHostWaitingState());
                }
                return;
            }

            // 2) Guest Waiting Room -> Show live Joined Players List & AUTO-START when Host starts!
            if (role === 'guest' && uiView === 'join_waiting') {
                if (!h) return;
                if (h.status === 'closed') {
                    lastLobbyError = '❌ Host closed this room.';
                    safeSfx('bonk');
                    stopPolling();
                    role = 'none';
                    roomCode = '';
                    uiView = 'join_setup';
                    syncLobbyUI();
                    return;
                }
                if (Array.isArray(h.kickedIds) && h.kickedIds.includes(myClientId)) {
                    lastLobbyError = '❌ You were removed from this room by the Host.';
                    safeSfx('bonk');
                    stopPolling();
                    syncLobbyUI();
                    return;
                }
                if (h.gameMode) gameMode = sanitizeGameMode(h.gameMode);
                if (h.targetPlayers) targetPlayers = sanitizePlayerCount(h.targetPlayers);
                if (Array.isArray(h.roster)) {
                    roster = h.roster.slice();
                    // Resolve rare simultaneous slot collision: if Host gave our slot to someone else, claim next open slot!
                    const myEntry = roster.find(r => r.clientId === myClientId);
                    if (myEntry) {
                        mySlot = myEntry.slot;
                    } else if (h.status === 'waiting') {
                        const takenSlots = new Set(roster.map(r => r.slot));
                        let freeSlot = -1;
                        for (let s = 1; s < targetPlayers; s++) {
                            if (!takenSlots.has(s)) { freeSlot = s; break; }
                        }
                        if (freeSlot > 0 && freeSlot !== mySlot) {
                            mySlot = freeSlot;
                            writeCloudField(roomCode, TEAM_META[mySlot].field, {
                                ts: Date.now(), sessionId: roomSessionId, clientId: myClientId, slot: mySlot, name: myName, avatar: getMyAvatarEmoji(),
                                matchId: '', bullets: [], hitClaims: [], pickupClaims: [], bossSelfHits: []
                            });
                        }
                    }
                }
                // Heartbeat: refresh our slot every 2s while waiting so the Host always sees us quickly.
                const hbNow = Date.now();
                if (mySlot > 0 && TEAM_META[mySlot] && (hbNow - lastJoinHeartbeatTs) >= 2000) {
                    lastJoinHeartbeatTs = hbNow;
                    writeCloudField(roomCode, TEAM_META[mySlot].field, {
                        ts: hbNow, sessionId: roomSessionId, clientId: myClientId, slot: mySlot, name: myName, avatar: getMyAvatarEmoji(),
                        matchId: '', bullets: [], hitClaims: [], pickupClaims: [], bossSelfHits: []
                    });
                }
                if (h.status === 'playing' || h.status === 'finished') {
                    const myEntry = Array.isArray(h.roster)
                        ? (h.roster.find(r => r.clientId === myClientId) || h.roster.find(r => r.slot === mySlot))
                        : null;
                    if (myEntry) {
                        mySlot = myEntry.slot;
                        beginBattleArena('guest', h.roster, h.matchId, h.gameMode || gameMode, h.targetPlayers || h.roster.length, h.wallLayoutIdx, h.wallSeed);
                        applyIncomingRoom(room);
                        return;
                    }
                }
                syncLobbyUI();
                return;
            }

            // 3) Live Match & Rematch Sync across ALL 2 / 3 / 4 Players!
            if (uiView === 'playing') {
                for (const b of room.bye || []) if (b.m === currentMatchId && b.slot !== mySlot) { // a friend has closed the page
                    if (b.slot === 0) { roomEnds(b.name || 'The host'); return; }
                    const pl = players[b.slot]; if (role === 'host' && pl && !pl.gone && pl.clientId === b.id && friendLeft(pl)) return;
                }
                if (role === 'host') {
                    let rematchVotes = 0;
                    for (let s = 1; s < players.length; s++) {
                        const g = room[TEAM_META[s].field];
                        const pl = players[s];
                        if (!g || !pl || pl.gone) continue;
                        if (g.left) { if (g.clientId === pl.clientId && friendLeft(pl)) return; continue; }
                        if (g.wantRematchId && g.wantRematchId === currentMatchId && matchWinnerSlot >= 0) rematchVotes++;
                        if (matchWinnerSlot >= 0) continue;
                        if (g.matchId && g.matchId !== currentMatchId) continue;

                        if (typeof g.x === 'number' && typeof g.y === 'number') {
                            const safePos = resolveWallCollision(g.x, g.y, PLAYER_RAD);
                            remoteTargets[s] = {
                                x: safePos.x, y: safePos.y,
                                vx: Number(g.vx) || 0, vy: Number(g.vy) || 0,
                                ang: typeof g.ang === 'number' ? g.ang : pl.ang,
                                receivedAt: performance.now(), valid: true
                            };
                        }
                        if (typeof g.gun === 'number') pl.gun = gunNumber(g.gun);
                        if (typeof g.recoil === 'number') pl.recoil = Math.max(pl.recoil, g.recoil);
                        if (typeof g.muzzleT === 'number') pl.muzzleT = Math.max(pl.muzzleT, g.muzzleT);

                        if (typeof g.shotsFired === 'number' && (!g.phaseSeq || g.phaseSeq === phaseSeq)) {
                            pl.shotsFired = Math.max(pl.shotsFired, Math.floor(g.shotsFired));
                            recomputeFighterAmmo(pl);
                        }

                        if (Array.isArray(g.bullets)) {
                            remoteBulletsBySlot[s] = readShots(g.bullets, s);
                        }

                        if (Array.isArray(g.pickupClaims) && isAmmoLimitedMode() && pl.hp > 0) {
                            for (const pc of g.pickupClaims) {
                                if (pc && pc.seq && pc.seq > lastSeenPickupSeqBySlot[s]) {
                                    lastSeenPickupSeqBySlot[s] = pc.seq;
                                    const pk = pickups.find(item => item.id === pc.pickupId && item.active);
                                    if (pk) {
                                        pk.active = false;
                                        pl.pickupsEarned++;
                                        recomputeFighterAmmo(pl);
                                        recordHostEvent(pk.x, pk.y, 'pickup', 1, s);
                                    }
                                }
                            }
                        }

                        if (Array.isArray(g.hitClaims)) {
                            for (const hc of g.hitClaims) {
                                if (!hc || !hc.id || hc.id <= lastSeenHitSeqBySlot[s]) continue;
                                lastSeenHitSeqBySlot[s] = hc.id;
                                const dmg = claimedDamage(hc.dmg);
                                if (hc.all) { if (knockOutAll(s)) return; continue; }
                                if (hc.targetSlot === -1 && isBossAlive()) {
                                    boss.hp = Math.max(0, boss.hp - dmg);
                                    boss.hitFlash = 0.18;
                                    recordHostEvent(boss.x, boss.y, 'boss', dmg, -1);
                                    if (boss.hp <= 0) handleBossDefeatedAuthoritative();
                                } else if (typeof hc.targetSlot === 'number' && hc.targetSlot >= 0 && hc.targetSlot < players.length && hc.targetSlot !== s) {
                                    const victim = players[hc.targetSlot];
                                    if (!victim) continue;
                                    if (isBossAlive()) {
                                        recordHostEvent(victim.x, victim.y, 'boss_shield', 0, victim.slot);
                                    } else if (victim.hp > 0) {
                                        victim.hp = Math.max(0, victim.hp - dmg);
                                        victim.hitFlash = 0.18;
                                        if (victim.hp <= 0) victim.eliminatedAt = hc.ts || Date.now();
                                        recordHostEvent(victim.x, victim.y, 'hit', dmg, victim.slot);
                                    }
                                }
                            }
                        }

                        if (Array.isArray(g.bossSelfHits) && isBossAlive()) {
                            for (const bh of g.bossSelfHits) {
                                if (!bh || !bh.bid || appliedBossBidsBySlot[s].has(bh.bid)) continue;
                                appliedBossBidsBySlot[s].add(bh.bid);
                                if (pl.hp > 0) {
                                    pl.hp = Math.max(0, pl.hp - BULLET_DMG);
                                    pl.hitFlash = 0.18;
                                    if (pl.hp <= 0) pl.eliminatedAt = bh.ts || Date.now();
                                    recordHostEvent(pl.x, pl.y, 'hit', BULLET_DMG, s);
                                }
                            }
                        }
                    }
                    guestWantsRematchCount = rematchVotes;
                    if (matchWinnerSlot >= 0) {
                        if (rematchVotes > 0) draw();
                    } else {
                        checkMatchElimination();
                    }
                } else if (role === 'guest' && h) {
                    if (h.status === 'closed') { roomEnds(h.name || (players[0] && players[0].name) || 'The host'); return; }
                    if (Array.isArray(h.gone) && h.matchId === currentMatchId) for (const s of h.gone) if (s !== mySlot && players[s] && !players[s].gone) friendLeft(players[s]);
                    if (h.matchId && h.matchId !== currentMatchId && h.status === 'playing' && h.winnerSlot < 0) {
                        beginBattleArena('guest', h.roster || roster, h.matchId, h.gameMode || gameMode, h.targetPlayers || players.length, h.wallLayoutIdx, h.wallSeed);
                        return;
                    }
                    if (typeof h.wallLayoutIdx === 'number' && (h.wallLayoutIdx !== currentWallLayoutIdx || (typeof h.wallSeed === 'number' && h.wallSeed !== currentWallSeed))) {
                        applyRoundWalls(h.wallLayoutIdx, h.wallSeed || hashMatchSeed(currentMatchId));
                    }
                    if (h.gameMode) gameMode = sanitizeGameMode(h.gameMode);

                    if (typeof h.phaseSeq === 'number' && h.phaseSeq > lastSeenPhaseSeq) {
                        lastSeenPhaseSeq = h.phaseSeq;
                        phaseSeq = h.phaseSeq;
                        const me = getMe();
                        me.baseAmmo = HARD_START_AMMO;
                        me.shotsFired = 0;
                        me.pickupsEarned = 0;
                        recomputeFighterAmmo(me);
                        bossBullets = [];
                        startBanner = { text: '💥 BOSS DESTROYED! NOW FIGHT EACH OTHER! • 5 SHOTS + 5 BULLETS!', life: 3.0 };
                        setElText('battle-status', '💥 MEGA ROBOT BOSS DESTROYED! PvP UNLOCKED — last survivor wins +200 💰!');
                    }

                    if (Array.isArray(h.players)) {
                        for (const sp of h.players) {
                            const pl = players[sp.slot];
                            if (!pl) continue;
                            pl.hp = sp.hp;
                            if (typeof sp.hitFlash === 'number') pl.hitFlash = Math.max(pl.hitFlash, sp.hitFlash);
                            if (sp.slot === mySlot) {
                                if (isAmmoLimitedMode() && h.phaseSeq === lastSeenPhaseSeq) {
                                    pl.baseAmmo = typeof sp.baseAmmo === 'number' ? sp.baseAmmo : HARD_START_AMMO;
                                    pl.pickupsEarned = Math.max(pl.pickupsEarned, Number(sp.pickupsEarned) || 0);
                                    recomputeFighterAmmo(pl);
                                }
                            } else {
                                remoteTargets[sp.slot] = {
                                    x: sp.x, y: sp.y,
                                    vx: Number(sp.vx) || 0, vy: Number(sp.vy) || 0,
                                    ang: sp.ang, receivedAt: performance.now(), valid: true
                                };
                                if (isAmmoLimitedMode() && typeof sp.ammo === 'number' && sp.ammo >= 0) pl.ammo = sp.ammo;
                                if (typeof sp.gun === 'number') pl.gun = gunNumber(sp.gun);
                                if (typeof sp.recoil === 'number') pl.recoil = Math.max(pl.recoil, sp.recoil);
                                if (typeof sp.muzzleT === 'number') pl.muzzleT = Math.max(pl.muzzleT, sp.muzzleT);
                            }
                        }
                    }

                    // Sync all OTHER players' visual bullets (never overwrites myBullets!)
                    if (Array.isArray(h.p1Bullets)) {
                        remoteBulletsBySlot[0] = readShots(h.p1Bullets, 0);
                    }
                    for (let s = 1; s < players.length; s++) {
                        if (s === mySlot) continue;
                        const peerG = room[TEAM_META[s].field];
                        if (peerG && Array.isArray(peerG.bullets)) {
                            remoteBulletsBySlot[s] = readShots(peerG.bullets, s);
                        }
                    }

                    if (Array.isArray(h.pickups) && isAmmoLimitedMode()) {
                        const prevMap = new Map(pickups.map(pk => [pk.id, pk]));
                        pickups = h.pickups.map(pk => {
                            const prev = prevMap.get(pk.id);
                            return {
                                id: pk.id, x: pk.x, y: pk.y,
                                active: Boolean(pk.active) && !(prev && prev.claiming),
                                claiming: prev ? prev.claiming : false,
                                pulse: prev ? prev.pulse : (pk.id * 1.1)
                            };
                        });
                    }

                    if (h.boss) {
                        if (!boss) boss = makeBoss(players.length);
                        bossTarget = { x: h.boss.x, y: h.boss.y, ang: h.boss.ang, receivedAt: performance.now(), valid: true };
                        boss.hp = h.boss.hp;
                        boss.maxHp = h.boss.maxHp || boss.maxHp;
                        boss.alive = Boolean(h.boss.alive);
                        if (typeof h.boss.recoil === 'number') boss.recoil = Math.max(boss.recoil, h.boss.recoil);
                        if (typeof h.boss.muzzleT === 'number') boss.muzzleT = Math.max(boss.muzzleT, h.boss.muzzleT);
                        if (typeof h.boss.hitFlash === 'number') boss.hitFlash = Math.max(boss.hitFlash, h.boss.hitFlash);
                    }
                    if (Array.isArray(h.bossBullets)) {
                        bossBullets = h.bossBullets
                            .filter(b => !seenBossHitBids.has(b.bid))
                            .map(b => ({ bid: b.bid, x: b.x, y: b.y, vx: b.vx, vy: b.vy, ownerSlot: -1, life: 1.4 }));
                    }

                    if (Array.isArray(h.events)) {
                        for (const ev of h.events) {
                            if (ev && ev.id && ev.id > lastSeenHostEventSeq) {
                                lastSeenHostEventSeq = ev.id;
                                playHitVisual(ev);
                            }
                        }
                    }

                    if (typeof h.winnerSlot === 'number' && h.winnerSlot >= 0 && matchWinnerSlot < 0) {
                        finishMatch(h.winnerSlot, h.winnerName || (players[h.winnerSlot] ? players[h.winnerSlot].name : 'Winner'));
                    }
                    updateHud();
                }
            }
        }

        // Somebody quits. With two or more players left the battle goes on without that cubie, else it is over
        function say(text) { if (typeof global.showToast === 'function') { try { global.showToast(text, '🚪'); } catch (_) {} } }
        function roomEnds(name) { // the picture of the winner stays for some seconds
            const match = currentMatchId; if (endingMatch === match) return; endingMatch = match; safeSfx('pause');
            if (matchWinnerSlot < 0) { leaveNow(); say(`${name} quit. The battle is over.`); return; }
            say(`${name} quit.`); setTimeout(() => { if (uiView === 'playing' && currentMatchId === match) leaveNow(); }, 6000);
        }
        function friendLeft(pl) {
            pl.gone = true; const left = players.filter((q) => !q.gone).length;
            if (left < 2) { roomEnds(pl.name); return uiView !== 'playing'; }
            if (role === 'host' && pl.hp > 0) { pl.hp = 0; pl.eliminatedAt = Date.now(); }
            pl.vx = pl.vy = 0; remoteBulletsBySlot[pl.slot] = []; if (remoteTargets[pl.slot]) remoteTargets[pl.slot].valid = false;
            safeSfx('pause'); say(`${pl.name} quit. The battle goes on with ${left} players.`); return false;
        }

        async function pollRoomTick() {
            if (!roomCode) return;
            const code = roomCode, room = await readRoom(code);
            if (roomCode === code) applyIncomingRoom(room);
        }

        if (bc) {
            bc.onmessage = (ev) => {
                const msg = ev.data;
                if (!msg || msg.from === myClientId || msg.code !== roomCode) return;
                const local = readLocalRoom(roomCode) || {};
                local[msg.fieldName] = msg.objVal;
                try { localStorage.setItem(LOCAL_PREFIX + roomCode, JSON.stringify(local)); } catch (_) {}
                applyIncomingRoom(local);
            };
        }

        // ---------------------------------------------------------------------
        // Public Lobby Actions (exposed on window.BattleActions)
        // ---------------------------------------------------------------------
        const BattleActions = {
            // In a battle with friends the Lobby button is the QUIT button: the first tap asks, the second tap quits
            openHome() { if (!(global.CubeJoin && global.CubeJoin.quitTap && global.CubeJoin.quitTap('battle'))) leaveNow(); },
            leaveNow() {
                const prevRole = role, prevCode = roomCode, prevSlot = mySlot, prevView = uiView;
                if (prevView === 'playing' && (role === 'host' || role === 'guest')) sayBye(prevCode, prevSlot, currentMatchId);
                active = false; paused = false; fireHeld = false; shopPaused = false;
                if (raf) cancelAnimationFrame(raf);
                stopPolling();
                if (prevRole === 'host' && prevCode && (prevView === 'host_waiting' || prevView === 'playing')) {
                    writeCloudField(prevCode, 'hostJson', { status: 'closed', code: prevCode, name: myName, ts: Date.now() });
                } else if (prevRole === 'guest' && prevCode && prevSlot > 0 && TEAM_META[prevSlot]) {
                    writeCloudField(prevCode, TEAM_META[prevSlot].field, { left: true, clientId: myClientId, name: myName, ts: Date.now() });
                }
                role = 'none'; mySlot = 0; roomCode = ''; roster = []; kickedIds = []; lastLobbyError = '';
                matchWinner = ''; matchWinnerSlot = -1; matchWinnerRole = ''; endingMatch = '';
                boss = null; pickups = []; myBullets = []; remoteBulletsBySlot = [[], [], [], []]; bossBullets = [];
                uiView = 'home';
                syncNameInputsFromAccount(false);
                setElText('battle-status', '⚔️ Battle... 3D! 2P / 3P / 4P Auto-Start Rooms • 7 shots to KO • Normal, Hard & Insane Boss Mode!');
                syncLobbyUI();
                if (isPanelActive('battle')) draw();
            },
            selectPlayerCount(n) {
                selectedPlayerCount = sanitizePlayerCount(n);
                targetPlayers = selectedPlayerCount;
                safeSfx('tick');
                updateHostSetupButtonsUI();
            },
            selectHostMode(mode) {
                selectedHostMode = sanitizeGameMode(mode);
                gameMode = selectedHostMode;
                safeSfx('tick');
                updateHostSetupButtonsUI();
            },
            openHostSetup() {
                safeAudio();
                syncNameInputsFromAccount(false);
                const nameInp = document.getElementById('battle-name-input');
                myName = resolvePlayerName(nameInp, 'Host');
                if (!isGenericPlayerName(myName)) saveCustomNameIfGuest(myName);
                role = 'host'; mySlot = 0; lastLobbyError = ''; roster = []; kickedIds = [];
                gameMode = selectedHostMode;
                targetPlayers = selectedPlayerCount;
                uiView = 'host_setup';
                syncLobbyUI();
                const codeInp = document.getElementById('battle-host-code-input');
                if (codeInp) codeInp.focus();
            },
            randomHostCode() {
                const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
                let c = '';
                for (let i = 0; i < 5; i++) c += chars[Math.floor(Math.random() * chars.length)];
                const codeInp = document.getElementById('battle-host-code-input');
                if (codeInp) codeInp.value = c;
            },
            async setHostCode() {
                safeAudio();
                const nameInp = document.getElementById('battle-name-input');
                myName = resolvePlayerName(nameInp, 'Host');
                if (!isGenericPlayerName(myName)) saveCustomNameIfGuest(myName);
                const codeInp = document.getElementById('battle-host-code-input');
                const clean = sanitizeCode(codeInp ? codeInp.value : '');
                if (clean.length < 2) {
                    lastLobbyError = '⚠️ Please type a code with at least 2 letters or numbers!';
                    syncLobbyUI();
                    return;
                }
                roomCode = clean;
                roomSessionId = 'bs_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
                role = 'host';
                mySlot = 0;
                gameMode = selectedHostMode;
                targetPlayers = selectedPlayerCount;
                lastLobbyError = '';
                kickedIds = [];
                roster = [{ slot: 0, clientId: myClientId, name: myName, avatar: getMyAvatarEmoji() }];
                try { localStorage.removeItem(LOCAL_PREFIX + roomCode); } catch (_) {}
                // Save hostJson FIRST and prove it landed in the cloud before
                // ever claiming LIVE. Previously the guest fields were cleared
                // first and hostJson last with every failure swallowed, so a
                // 429/network blip left a phantom "live" room on the Host
                // screen that every other device reported as not found.
                lastLobbyError = '☁️ Saving room to the cloud…';
                syncLobbyUI();
                const hostSaved = await writeCloudField(roomCode, 'hostJson', packHostWaitingState());
                const confirmed = hostSaved ? await confirmHostRoomInCloud(roomCode, roomSessionId) : false;
                if (!confirmed) {
                    uiView = 'host_setup';
                    lastLobbyError = '⚠️ Could not save this room to the cloud — check your internet (Firestore may be busy or out of quota, wait a few seconds), then press "Set Code" again. Do NOT share the code yet: players can only find a room that is really saved!';
                    safeSfx('bonk');
                    syncLobbyUI();
                    return false;
                }
                for (const fn of GUEST_FIELDS) {
                    await writeCloudField(roomCode, fn, { clientId: '', sessionId: roomSessionId, ts: Date.now() });
                }
                uiView = 'host_waiting';
                lastLobbyError = '';
                safeSfx('score');
                const m = MODE_META[selectedHostMode] || MODE_META.normal;
                setElText('battle-status', `📡 Room "${roomCode}" (${targetPlayers}P • ${m.badge}) is LIVE! Auto-starts as soon as ${targetPlayers} players join!`);
                syncLobbyUI();
                startPolling(300);
                return true;
            },
            async kickSlot(slotIdx) {
                if (role !== 'host' || uiView !== 'host_waiting' || slotIdx <= 0) return;
                const target = roster.find(r => r.slot === slotIdx);
                if (!target) return;
                kickedIds.push(target.clientId);
                roster = roster.filter(r => r.slot !== slotIdx);
                await writeCloudField(roomCode, TEAM_META[slotIdx].field, { clientId: '', ts: Date.now() });
                await writeCloudField(roomCode, 'hostJson', packHostWaitingState());
                safeSfx('bonk');
                syncLobbyUI();
            },
            async forceStartNow() {
                if (role !== 'host' || uiView !== 'host_waiting' || roster.length < 2) return;
                targetPlayers = roster.length;
                beginBattleArena('host', roster, '', selectedHostMode, roster.length);
                await writeCloudField(roomCode, 'hostJson', packHostState());
            },
            openJoinSetup() {
                safeAudio();
                syncNameInputsFromAccount(false);
                const homeNameInp = document.getElementById('battle-name-input');
                const joinNameInp = document.getElementById('battle-join-name-input');
                const resolved = resolvePlayerName(homeNameInp, '');
                if (joinNameInp) joinNameInp.value = resolved;
                myName = resolved || 'Player 2';
                role = 'guest'; lastLobbyError = ''; roster = [];
                uiView = 'join_setup';
                syncLobbyUI();
                const codeInp = document.getElementById('battle-join-code-input');
                if (!resolved && joinNameInp) joinNameInp.focus();
                else if (codeInp) codeInp.focus();
            },
            async sendJoinRequest() {
                safeAudio();
                const joinNameInp = document.getElementById('battle-join-name-input');
                const resolvedName = resolvePlayerName(joinNameInp, '');
                if (!resolvedName) {
                    lastLobbyError = '⚠️ Please type your player name first!';
                    syncLobbyUI();
                    if (joinNameInp) joinNameInp.focus();
                    return;
                }
                myName = resolvedName;
                syncBothNameInputs(myName, null);
                saveCustomNameIfGuest(myName);

                const codeInp = document.getElementById('battle-join-code-input');
                const clean = sanitizeCode(codeInp ? codeInp.value : '');
                if (clean.length < 2) {
                    lastLobbyError = '⚠️ Please type the Host\'s room code first!';
                    syncLobbyUI();
                    if (codeInp) codeInp.focus();
                    return;
                }
                roomCode = clean;
                role = 'guest';
                lastLobbyError = '';
                // Look the room up patiently: the Host may still be saving it
                // right now, and a 429/network blip must not be misreported
                // as "no such code" when the Host did everything right.
                let existing = null;
                let cloudStatus = 'offline';
                const joinRetryDelays = [0, 700, 1400, 2400];
                for (let attempt = 0; attempt < joinRetryDelays.length; attempt++) {
                    if (attempt > 0) {
                        if (roomCode !== clean || role !== 'guest') return;
                        lastLobbyError = `🔎 Looking for room "${clean}"… make sure the Host pressed "Set Code" first!`;
                        syncLobbyUI();
                        await new Promise(r => setTimeout(r, joinRetryDelays[attempt]));
                        if (roomCode !== clean || role !== 'guest') return;
                    }
                    const res = await readRoomWithStatus(roomCode);
                    existing = res.room;
                    cloudStatus = res.cloudStatus;
                    if (existing && existing.hostJson && existing.hostJson.code === clean) break;
                }
                if (!existing || !existing.hostJson || existing.hostJson.code !== roomCode) {
                    lastLobbyError = cloudStatus === 'transient'
                        ? '❌ Could not reach the room server — Firestore may be busy right now. Check your internet, keep the Host\'s room open, wait a few seconds, then tap Join again!'
                        : `❌ Room "${roomCode}" not found! Ask the Host to press "Set Code" first.`;
                    safeSfx('bonk');
                    syncLobbyUI();
                    return;
                }
                const h = existing.hostJson;
                if (h.status === 'closed') {
                    lastLobbyError = `❌ Room "${roomCode}" was closed by the Host!`;
                    safeSfx('bonk');
                    syncLobbyUI();
                    return;
                }
                if (h.status === 'playing' || h.status === 'finished') {
                    lastLobbyError = `❌ Room "${roomCode}" already started! Ask Host for a new room.`;
                    safeSfx('bonk');
                    syncLobbyUI();
                    return;
                }
                gameMode = sanitizeGameMode(h.gameMode);
                targetPlayers = sanitizePlayerCount(h.targetPlayers || 2);
                roomSessionId = h.sessionId || '';
                const now = Date.now();
                const existingRoster = Array.isArray(h.roster) ? h.roster : [{ slot: 0, clientId: h.hostId, name: h.hostName || 'Host' }];

                // Pick the first open slot (1 .. targetPlayers - 1)
                let chosenSlot = -1;
                for (let s = 1; s < targetPlayers; s++) {
                    const slotObj = existing[TEAM_META[s].field];
                    const inHostRoster = existingRoster.find(r => r.slot === s);
                    if (inHostRoster && inHostRoster.clientId === myClientId) { chosenSlot = s; break; }
                    if (slotObj && slotObj.clientId === myClientId && !slotObj.left && (!roomSessionId || !slotObj.sessionId || slotObj.sessionId === roomSessionId)) { chosenSlot = s; break; }
                    const slotSameSession = !roomSessionId || !slotObj || !slotObj.sessionId || slotObj.sessionId === roomSessionId;
                    const occupiedByOther = (inHostRoster && inHostRoster.clientId !== myClientId) ||
                        (slotSameSession && slotObj && slotObj.clientId && !slotObj.left && Math.abs(now - (slotObj.ts || 0)) < 60000);
                    if (!occupiedByOther) { chosenSlot = s; break; }
                }
                if (chosenSlot < 0) {
                    lastLobbyError = `❌ Room "${roomCode}" is already full (${targetPlayers}/${targetPlayers} players)!`;
                    safeSfx('bonk');
                    syncLobbyUI();
                    return;
                }

                mySlot = chosenSlot;
                roster = existingRoster.filter(r => r.slot !== chosenSlot).concat([{ slot: chosenSlot, clientId: myClientId, name: myName, avatar: getMyAvatarEmoji() }]).sort((a, b) => a.slot - b.slot);
                uiView = 'join_waiting';
                syncLobbyUI();

                await writeCloudField(roomCode, TEAM_META[chosenSlot].field, {
                    ts: Date.now(),
                    sessionId: roomSessionId,
                    clientId: myClientId,
                    slot: chosenSlot,
                    name: myName,
                    avatar: getMyAvatarEmoji(),
                    matchId: '',
                    bullets: [], hitClaims: [], pickupClaims: [], bossSelfHits: []
                });
                lastJoinHeartbeatTs = Date.now();
                // Confirm the join actually landed in the cloud before saying
                // "joined" — otherwise a failed PATCH looks joined here while
                // the Host waits forever for a request that never arrived.
                if (typeof fetch === 'function') {
                    let confirmed = false;
                    for (let attempt = 0; attempt < 2 && !confirmed; attempt++) {
                        try {
                            const res = await fetch(roomDocUrl(roomCode), { method: 'GET', cache: 'no-store' });
                            if (res && res.ok) {
                                const doc = await res.json();
                                const f = (doc && doc.fields) || {};
                                const raw = f[TEAM_META[chosenSlot].field];
                                if (raw && raw.stringValue) {
                                    const cloudSlot = JSON.parse(raw.stringValue);
                                    confirmed = !!(cloudSlot && cloudSlot.clientId === myClientId);
                                }
                            }
                        } catch (_) {}
                        if (!confirmed && attempt === 0) {
                            await writeCloudField(roomCode, TEAM_META[chosenSlot].field, {
                                ts: Date.now(), sessionId: roomSessionId, clientId: myClientId, slot: chosenSlot, name: myName, avatar: getMyAvatarEmoji(),
                                matchId: '', bullets: [], hitClaims: [], pickupClaims: [], bossSelfHits: []
                            });
                        }
                    }
                    if (!confirmed) {
                        lastLobbyError = '❌ Could not reach the room server — check your connection and the Host is online, then tap Join again!';
                        safeSfx('bonk');
                        uiView = 'join_setup';
                        syncLobbyUI();
                        return;
                    }
                }
                safeSfx('score');
                const m = MODE_META[gameMode] || MODE_META.normal;
                setElText('battle-status', `✅ "${myName}" joined Room "${roomCode}" (${roster.length}/${targetPlayers} • ${m.badge})! Auto-starts when full!`);
                startPolling(280);
            },
            startSoloBot(difficulty) {
                safeAudio();
                const diff = (difficulty === 'medium' || difficulty === 'hard' || difficulty === 'insane') ? difficulty : 'easy';
                botDiff = diff;
                const mode = diff === 'hard' ? 'hard' : (diff === 'insane' ? 'insane' : 'normal');
                const botNames = { easy: 'EasyBot', medium: 'MediumBot', hard: 'HardBot', insane: 'InsaneBot' };
                syncNameInputsFromAccount(false);
                const nameInp = document.getElementById('battle-name-input');
                myName = resolvePlayerName(nameInp, 'Player');
                if (!isGenericPlayerName(myName)) saveCustomNameIfGuest(myName);
                roomCode = 'BOT';
                targetPlayers = 2;
                const botRoster = [
                    { slot: 0, clientId: myClientId, name: myName },
                    { slot: 1, clientId: 'bot_1', name: botNames[diff] }
                ];
                beginBattleArena('bot', botRoster, '', mode, 2);
            },
            rematch() {
                if (role === 'bot') {
                    BattleActions.startSoloBot(botDiff);
                } else if (role !== 'none' && endingMatch && endingMatch === currentMatchId) {
                    leaveNow(); say('Your friends quit. Make a new room!');
                } else if (role === 'host') {
                    const rest = roster.filter((r) => !(players.find((p) => p.clientId === r.clientId) || {}).gone).sort((a, b) => a.slot - b.slot).map((r, i) => Object.assign({}, r, { slot: i }));
                    beginBattleArena('host', rest, '', gameMode, rest.length);
                    writeCloudField(roomCode, 'hostJson', packHostState());
                } else if (role === 'guest') {
                    myWantRematchId = currentMatchId;
                    writeCloudField(roomCode, TEAM_META[mySlot].field, packGuestState());
                    setElText('battle-status', '🔔 Rematch requested! Waiting for Host to press Rematch...');
                    draw();
                } else {
                    BattleActions.openHome();
                }
            }
        };

        // ---------------------------------------------------------------------
        // Gun shop: the stronger a gun is, the more it costs. "KILL ALL" is a button for 1000 coins
        // dmg = hearts per hit, cd = time between shots, spread = how far the shots scatter, life = how long a shot flies,
        // blast/splash = explosion size and its hearts, per = shots for one ammo in Hard and Insane, look = the picture in the shop
        // ---------------------------------------------------------------------
        const GUNS_KEY = 'cube_battle_guns', KILL_ALL_PRICE = 1000;
        const GUNS = [
            { id: 'rifle', name: 'Robot Rifle', icon: '🔫', price: 0, dmg: 1, cd: FIRE_COOLDOWN, speed: BULLET_SPD, life: 1.8, info: 'Your first gun. Good for everything.' },
            { id: 'smg', name: 'Turbo SMG', icon: '⚡', price: 600, dmg: 1, cd: 0.14, speed: 620, life: 1.1, spread: 0.09, per: 2, info: 'Very fast little shots.', look: { len: 22, r: 2.6, col: '#3b4657', edge: '#38bdf8' } },
            { id: 'shotgun', name: 'Cube Shotgun', icon: '💥', price: 1200, dmg: 1, cd: 0.75, speed: 640, life: 0.42, spread: 0.42, pellets: 6, info: 'Six shots at once. Strong when you are near.', look: { len: 30, r: 3.4, col: '#5b3a22', edge: '#d6a16a', twin: true } },
            { id: 'sniper', name: 'Long Sniper', icon: '🎯', price: 2000, dmg: 5, cd: 0.55, speed: 1250, life: 1.2, info: 'Hits very hard and very far.', look: { len: 44, r: 2.2, col: '#26323f', edge: '#4ade80', scope: true } },
            { id: 'laser', name: 'Laser Blaster', icon: '🔴', price: 3000, dmg: 2, cd: 0.2, speed: 1000, life: 1.2, info: 'Fast red light that hits twice as hard.', look: { len: 30, r: 3.2, col: '#e2e8f0', edge: '#ef4444', glow: '#ff3b3b' } },
            { id: 'minigun', name: 'Mega Minigun', icon: '🌪️', price: 4400, dmg: 1, cd: 0.08, speed: 700, life: 1.2, spread: 0.12, per: 5, info: 'More than twelve shots in one second.', look: { len: 33, r: 5.2, col: '#4b5563', edge: '#fbbf24', barrels: true } },
            { id: 'grenade', name: 'Grenade Launcher', icon: '🧨', price: 6000, dmg: 4, cd: 0.5, speed: 430, life: 2, arc: true, blast: 60, splash: 3, info: 'The grenade flies over walls and explodes.', look: { len: 27, r: 5.4, col: '#3f5b2e', edge: '#a3e635' } },
            { id: 'bazooka', name: 'Bazooka', icon: '🚀', price: 9000, dmg: 6, cd: 0.6, speed: 520, life: 2, blast: 85, splash: 4, info: 'A real rocket with a big explosion.', look: { len: 46, r: 6.2, col: '#4d5b34', edge: '#f59e0b', high: true } },
            { id: 'mega', name: 'MEGA Bazooka', icon: '☄️', price: 16000, dmg: 7, cd: 0.7, speed: 560, life: 2, blast: 130, splash: 5, info: 'The strongest gun. One rocket is enough!', look: { len: 54, r: 8.2, col: '#7f1d1d', edge: '#fde047', high: true, glow: '#ff7a1c' } }
        ];
        // one number for how strong a gun is: hearts per second, plus the size of the explosion
        const gunPower = (g) => g.dmg * (g.pellets || 1) / g.cd + (g.blast || 0) / 10;
        let gunBag = { own: ['rifle'], use: 'rifle' }, killAllAsked = 0, killAllBy = -1, shopOpen = false, shopPaused = false;
        function loadGuns() {
            let raw = null; try { raw = JSON.parse(localStorage.getItem(GUNS_KEY) || '{}'); } catch (_) {}
            const own = GUNS.map((g) => g.id).filter((id) => id === 'rifle' || (raw && Array.isArray(raw.own) && raw.own.includes(id)));
            gunBag = { own, use: raw && own.includes(raw.use) ? raw.use : 'rifle' };
        }
        function saveGuns() {
            try { localStorage.setItem(GUNS_KEY, JSON.stringify(gunBag)); } catch (_) {}
            try { if (global.CubeAccounts && typeof global.CubeAccounts.saveActiveProgress === 'function') global.CubeAccounts.saveActiveProgress(); } catch (_) {}
        }
        const gunNumber = (n) => (Number.isInteger(n) && GUNS[n] ? n : 0), myGunNumber = () => gunNumber(GUNS.findIndex((g) => g.id === gunBag.use)), gunOf = (n) => GUNS[gunNumber(n)];
        function myCoins() {
            try { if (typeof global.getArcadeCoins === 'function') return Math.max(0, Math.floor(global.getArcadeCoins()) || 0); return Math.max(0, parseInt(localStorage.getItem('cube_arcade_coins') || '100', 10) || 0); } catch (_) { return 0; }
        }
        function payCoins(n) {
            try { if (typeof global.spendArcadeCoins === 'function') return Boolean(global.spendArcadeCoins(n)); const have = myCoins(); if (have < n) return false; localStorage.setItem('cube_arcade_coins', String(have - n)); return true; } catch (_) { return false; }
        }
        const sayBattle = (text) => { setElText('battle-status', text); setElText('battle-shop-note', text); };
        function takeGun(id) {
            if (!gunBag.own.includes(id)) return false; gunBag.use = id; saveGuns(); const me = getMe(); if (me) { me.gun = myGunNumber(); me.shotsOfAmmo = 0; me.fireCd = Math.max(me.fireCd, 0.2); }
            const g = gunOf(myGunNumber()); sayBattle(`${g.icon} You hold the ${g.name} now.`); safeSfx('upgrade'); renderShop(); return true;
        }
        function buyGun(id) {
            const g = GUNS.find((x) => x.id === id); if (!g) return false; if (gunBag.own.includes(id)) return takeGun(id);
            const have = myCoins(); if (have < g.price) { sayBattle(`You need ${g.price} 💰 for the ${g.name}. You have ${have} 💰.`); safeSfx('bonk'); return false; }
            if (!payCoins(g.price)) return false; gunBag.own.push(id); safeConfetti(20); safeSfx('coin'); return takeGun(id);
        }
        function nextGun() { const own = GUNS.filter((g) => gunBag.own.includes(g.id)); if (own.length < 2) { sayBattle('You have one gun. Get more in the 🔫 Gun Shop!'); return; } takeGun(own[(own.findIndex((g) => g.id === gunBag.use) + 1) % own.length].id); }

        function openShop() {
            const box = document.getElementById('battle-shop-overlay'); if (!box) return; shopOpen = true; box.hidden = false;
            // against a robot the game waits; in an online room the others can not wait
            if (active && !paused && role === 'bot') { togglePauseBattle(); shopPaused = true; }
            const online = active && role !== 'bot'; setElText('battle-shop-note', online ? 'Be quick: the online battle goes on!' : 'Win battles to get more coins.'); renderShop(); safeSfx('tick');
        }
        function closeShop() {
            const box = document.getElementById('battle-shop-overlay'); if (box) box.hidden = true; shopOpen = false;
            if (shopPaused && active && paused) togglePauseBattle(); shopPaused = false; for (const k in keys) keys[k] = false; fireHeld = false;
        }
        function renderShop() {
            const list = document.getElementById('battle-shop-list'); if (!shopOpen || !list || typeof list.replaceChildren !== 'function') return; const have = myCoins(), top = gunPower(GUNS[GUNS.length - 1]);
            setElText('battle-shop-coins', global.CubeCoins ? global.CubeCoins.show(have) : have); list.replaceChildren();
            for (const g of GUNS) {
                const own = gunBag.own.includes(g.id), use = gunBag.use === g.id, card = document.createElement('div'); card.className = 'battle-gun' + (use ? ' in-use' : '');
                const pic = document.createElement('canvas'); pic.width = 240; pic.height = 88; pic.setAttribute('role', 'img'); pic.setAttribute('aria-label', g.name); try { paintGun(pic.getContext('2d'), g, 240, 88); } catch (_) {}
                const name = document.createElement('strong'); name.textContent = `${g.icon} ${g.name}`;
                const bar = document.createElement('div'); bar.className = 'battle-gun-power'; bar.title = 'How strong it is'; const fill = document.createElement('i'); fill.style.width = Math.round(Math.max(0.08, Math.sqrt(gunPower(g) / top)) * 100) + '%'; bar.appendChild(fill);
                const info = document.createElement('small'); info.textContent = `${g.pellets ? g.pellets + ' × ' : ''}${g.dmg} ❤️ • ${g.info}`;
                const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'battle-gun-btn' + (!own && have < g.price ? ' poor' : ''); btn.textContent = use ? '✅ In your hands' : own ? 'Take it' : `Buy ${g.price} 💰`; btn.disabled = use; btn.addEventListener('click', () => buyGun(g.id));
                card.append(pic, name, bar, info, btn); list.appendChild(card);
            }
        }

        // The picture of a gun from the side, with metal light: used in the shop
        function paintGun(c, g, w, h) {
            const L = g.look || { len: 30, r: 2.8, col: '#475569', edge: '#cbd5e1' }, C3 = global.Cube3D, shade = (col, k) => (C3 && C3.shade ? C3.shade(col, k) : col), len = 70 + L.len * 2.2, r = 5 + L.r * 1.7, x0 = (w - len) / 2, y = h * 0.42;
            const metal = (yy, rr, col) => { const m = c.createLinearGradient(0, yy - rr, 0, yy + rr); m.addColorStop(0, shade(col, 0.8)); m.addColorStop(0.28, shade(col, 1.75)); m.addColorStop(0.5, col); m.addColorStop(1, shade(col, 0.4)); return m; };
            const tube = (a, b, yy, rr, col, round = 3) => { c.fillStyle = metal(yy, rr, col); c.beginPath(); c.roundRect(a, yy - rr, b - a, rr * 2, Math.min(round, rr)); c.fill(); c.strokeStyle = 'rgba(2,6,23,0.75)'; c.lineWidth = 1.4; c.stroke(); };
            const grip = (x, lean, long, col) => { c.save(); c.translate(x, y + r * 0.6); c.rotate(lean); const m = c.createLinearGradient(-6, 0, 7, 0); m.addColorStop(0, shade(col, 1.5)); m.addColorStop(1, shade(col, 0.5)); c.fillStyle = m; c.beginPath(); c.roundRect(-6, 0, 12, long, 4); c.fill(); c.strokeStyle = 'rgba(2,6,23,0.75)'; c.stroke(); c.restore(); };
            c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(2,6,23,0.35)'; c.beginPath(); c.ellipse(w / 2, h - 8, len * 0.46, 5, 0, 0, Math.PI * 2); c.fill();
            if (L.high) { // rocket tubes: wide mouth, rocket tip, shoulder pad
                grip(x0 + len * 0.42, 0.18, 24, '#1f2937'); grip(x0 + len * 0.62, 0.1, 19, '#1f2937'); tube(x0, x0 + len, y, r, L.col, 5); tube(x0 - 8, x0 + 12, y, r * 1.3, shade(L.col, 0.75), 6); tube(x0 + len - 14, x0 + len + 4, y, r * 1.22, L.edge, 4);
                c.fillStyle = metal(y, r * 0.8, '#dc2626'); c.beginPath(); c.moveTo(x0 + len + 4, y - r * 0.8); c.quadraticCurveTo(x0 + len + 24, y - 2, x0 + len + 28, y); c.quadraticCurveTo(x0 + len + 24, y + 2, x0 + len + 4, y + r * 0.8); c.closePath(); c.fill(); c.strokeStyle = 'rgba(2,6,23,0.75)'; c.stroke();
                for (let i = 0; i < 3; i++) { c.fillStyle = L.edge; c.fillRect(x0 + len * 0.2 + i * 11, y - r + 1, 5, r * 2 - 2); } tube(x0 + len * 0.5, x0 + len * 0.66, y - r - 6, 4, '#334155');
            } else {
                c.fillStyle = metal(y + 4, r * 1.6, shade(L.col, 0.85)); c.beginPath(); c.moveTo(x0, y - r * 0.6); c.lineTo(x0 + len * 0.26, y - r); c.lineTo(x0 + len * 0.26, y + r); c.lineTo(x0 + 6, y + r * 2.1); c.closePath(); c.fill(); c.strokeStyle = 'rgba(2,6,23,0.75)'; c.lineWidth = 1.4; c.stroke(); // stock
                grip(x0 + len * 0.34, 0.25, 22, '#1f2937'); if (!L.twin) grip(x0 + len * 0.5, -0.08, 26, L.barrels ? '#92400e' : '#334155');
                if (L.barrels) for (const k of [-0.72, 0, 0.72]) tube(x0 + len * 0.5, x0 + len, y + k * r, r * 0.34, '#94a3b8'); else if (L.twin) for (const k of [-0.45, 0.45]) tube(x0 + len * 0.5, x0 + len, y + k * r, r * 0.42, '#94a3b8'); else tube(x0 + len * 0.5, x0 + len, y, r * 0.5, '#94a3b8');
                tube(x0 + len * 0.22, x0 + len * 0.62, y, r, L.col, 4); tube(x0 + len - 10, x0 + len + 2, y, r * (L.barrels ? 1.05 : 0.75), L.edge, 3); c.fillStyle = L.edge; c.fillRect(x0 + len * 0.28, y - 1.5, len * 0.28, 3);
                if (L.scope) { tube(x0 + len * 0.3, x0 + len * 0.56, y - r - 7, 5, '#1f2937', 4); c.fillStyle = '#7dd3fc'; c.beginPath(); c.ellipse(x0 + len * 0.56, y - r - 7, 2.2, 4.2, 0, 0, Math.PI * 2); c.fill(); }
            }
            if (L.glow) { c.globalCompositeOperation = 'lighter'; const q = c.createRadialGradient(x0 + len, y, 1, x0 + len, y, 26); q.addColorStop(0, L.glow); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.globalAlpha = 0.7; c.fillRect(x0 + len - 26, y - 26, 52, 52); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
        }
        const shotHeight = (b) => (b.far ? 22 + Math.sin(Math.min(1, (b.gone || 0) / b.far) * Math.PI) * 64 : 22);
        const packShots = (list) => list.slice(-26).map((b) => { const o = { id: b.id, x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy) }; if (b.gun) o.g = b.gun; if (b.far) { o.f = Math.round(b.far); o.n = Math.round(b.gone || 0); } return o; });
        const readShots = (list, slot) => list.map((b) => ({ id: b.id, x: b.x, y: b.y, vx: b.vx, vy: b.vy, ownerSlot: slot, life: 1.0, gun: gunNumber(b.g), far: Number(b.f) || 0, gone: Number(b.n) || 0 }));

        // one of my shots hits a player. The host and robot games count it at once, a guest tells the host
        function hurtByMe(victim, dmg) {
            if (!victim || victim.hp <= 0) return;
            if (isBossAlive()) { if (role === 'guest') playHitVisual({ x: victim.x, y: victim.y, kind: 'boss_shield' }); else recordHostEvent(victim.x, victim.y, 'boss_shield', 0, victim.slot); return; }
            if (role === 'guest') { claimHit({ targetSlot: victim.slot, dmg, x: Math.round(victim.x), y: Math.round(victim.y) }); victim.hitFlash = 0.18; playHitVisual({ x: victim.x, y: victim.y, kind: 'hit', dmg, slot: victim.slot }); return; }
            victim.hp = Math.max(0, victim.hp - dmg); victim.hitFlash = 0.18; if (victim.hp <= 0) victim.eliminatedAt = Date.now(); recordHostEvent(victim.x, victim.y, 'hit', dmg, victim.slot);
        }
        function hurtBoss(dmg) {
            if (!isBossAlive()) return;
            if (role === 'guest') { claimHit({ targetSlot: -1, dmg, x: Math.round(boss.x), y: Math.round(boss.y) }); boss.hitFlash = 0.18; playHitVisual({ x: boss.x, y: boss.y, kind: 'boss', dmg }); return; }
            boss.hp = Math.max(0, boss.hp - dmg); boss.hitFlash = 0.18; recordHostEvent(boss.x, boss.y, 'boss', dmg, -1); if (boss.hp <= 0) handleBossDefeatedAuthoritative();
        }
        function claimHit(c) { myHitSeq++; myRecentHits.push(Object.assign({ id: myHitSeq, ts: Date.now() }, c)); if (myRecentHits.length > 40) myRecentHits.shift(); writeCloudField(roomCode, TEAM_META[mySlot].field, packGuestState()); }
        const claimedDamage = (n) => Math.max(1, Math.min(MAX_HP, Math.floor(Number(n)) || 1));
        // a rocket or grenade explodes: everybody near it is hurt (walls protect, and never the one who shot)
        function explodeShot(b, x, y, direct) {
            const g = gunOf(b.gun), bossFirst = isBossAlive(); if (role === 'guest') playHitVisual({ x, y, kind: 'boom', dmg: g.blast }); else recordHostEvent(x, y, 'boom', g.blast, -1);
            const px = x - Math.sign(b.vx) * 5, py = y - Math.sign(b.vy) * 5, near = (tx, ty, r) => { const d = Math.hypot(tx - x, ty - y) - r; return d > g.blast || raySegmentWallHit(px, py, tx, ty, 0) ? 0 : Math.max(1, Math.round(g.splash * (1 - Math.max(0, d) / g.blast * 0.7))); };
            if (bossFirst) { const n = direct === boss ? g.dmg : near(boss.x, boss.y, BOSS_RAD); if (n) hurtBoss(n); if (direct && direct !== boss) hurtByMe(direct, 0); return; }
            for (const pl of players) { if (pl.slot === mySlot || pl.hp <= 0) continue; const n = pl === direct ? g.dmg : near(pl.x, pl.y, PLAYER_RAD); if (n) hurtByMe(pl, n); }
        }

        // KILL ALL: everybody is out, except the one who pressed the button (the big robot too)
        function knockOutAll(bySlot) {
            if (!active || matchWinnerSlot >= 0 || !players[bySlot] || players[bySlot].hp <= 0) return false; killAllBy = bySlot;
            if (isBossAlive()) { boss.hp = 0; handleBossDefeatedAuthoritative(); }
            for (const pl of players) if (pl.slot !== bySlot && pl.hp > 0) { pl.hp = 0; pl.hitFlash = 0.18; pl.eliminatedAt = Date.now(); recordHostEvent(pl.x, pl.y, 'boom', 90, -1); recordHostEvent(pl.x, pl.y, 'hit', MAX_HP, pl.slot); }
            startBanner = { text: `💥 ${players[bySlot].name} PRESSED KILL ALL!`, life: 3 }; checkMatchElimination(); return true;
        }
        function killAllPressed() {
            const btn = document.getElementById('btn-battle-killall'), label = (t) => { if (btn) btn.textContent = t; }, me = getMe(), have = myCoins();
            if (uiView !== 'playing' || !active || matchWinnerSlot >= 0) { sayBattle('💥 KILL ALL works only in a battle. Start one first!'); return false; }
            if (paused) { sayBattle('💥 Press Resume first, then KILL ALL.'); return false; }
            if (!me || me.hp <= 0) { sayBattle('💥 You are out already. KILL ALL works only while you stand.'); return false; }
            if (have < KILL_ALL_PRICE) { sayBattle(`💥 KILL ALL costs ${KILL_ALL_PRICE} 💰. You have ${have} 💰.`); safeSfx('bonk'); return false; }
            if (Date.now() - killAllAsked > 4000) { killAllAsked = Date.now(); label('💥 Sure? Press again!'); sayBattle(`💥 Press again to pay ${KILL_ALL_PRICE} 💰: everybody is out, except you.`); safeSfx('tick'); if (typeof setTimeout === 'function') setTimeout(() => { if (Date.now() - killAllAsked >= 3900) label(`💥 Kill All ${KILL_ALL_PRICE}💰`); }, 4100); return false; }
            killAllAsked = 0; label(`💥 Kill All ${KILL_ALL_PRICE}💰`); if (!payCoins(KILL_ALL_PRICE)) return false; safeSfx('crash');
            if (role === 'guest') { claimHit({ targetSlot: -9, all: true, dmg: MAX_HP }); for (const pl of players) if (pl.slot !== mySlot && pl.hp > 0) playHitVisual({ x: pl.x, y: pl.y, kind: 'boom', dmg: 90 }); return true; }
            return knockOutAll(mySlot);
        }
        loadGuns();

        // ---------------------------------------------------------------------
        // Shooting, Wall Blocking & Fair Knockout Victory (+200 Coins!)
        // ---------------------------------------------------------------------
        function spawnLocalBullet(shooter, ownerSlot, ang, targetArr, gunNo = 0, far = 0) {
            const gun = gunOf(gunNo);
            const prevAng = shooter.ang;
            shooter.ang = ang;
            const muz = getGunMuzzle(shooter);
            shooter.ang = prevAng;
            const muzzleWall = far ? null : raySegmentWallHit(shooter.x, shooter.y, muz.x, muz.y, 2);
            if (muzzleWall) {
                if (role === 'host' || role === 'bot') recordHostEvent(muzzleWall.x, muzzleWall.y, 'wall', 0, -1);
                else playHitVisual({ x: muzzleWall.x, y: muzzleWall.y, kind: 'wall' });
                return false;
            }
            targetArr.push({
                id: ++myBulletIdSeq,
                x: muz.x, y: muz.y,
                vx: Math.cos(ang) * gun.speed,
                vy: Math.sin(ang) * gun.speed,
                ownerSlot,
                life: gun.life, gun: gunNo, far, gone: 0
            });
            if (!far || targetArr.length < 2) safeSfx(gun.blast ? 'crash' : 'laser');
            return true;
        }

        function fireMine(forcedAng) {
            if (!active || paused || matchWinnerSlot >= 0) return;
            const me = getMe();
            if (!me || me.hp <= 0 || me.fireCd > 0) return;

            const gunNo = gunNumber(me.gun), gun = gunOf(gunNo), per = gun.per || 1;
            if (isAmmoLimitedMode()) {
                recomputeFighterAmmo(me);
                if (me.ammo <= 0 && me.shotsOfAmmo % per === 0) {
                    me.fireCd = 0.28;
                    me.emptyFlash = 0.45;
                    addPopup(me.x, me.y, 'NO AMMO! GET BULLETS!', '#fb923c');
                    safeSfx('tick');
                    return;
                }
            }

            me.fireCd = gun.cd;

            let ang;
            if (typeof forcedAng === 'number') {
                ang = forcedAng;
            } else if (mouseWorld.active) {
                ang = Math.atan2(mouseWorld.y - me.y, mouseWorld.x - me.x);
            } else if (isBossAlive()) {
                ang = Math.atan2(boss.y - me.y, boss.x - me.x);
            } else {
                const foe = getNearestAliveEnemy(mySlot);
                ang = foe ? Math.atan2(foe.y - me.y, foe.x - me.x) : me.ang;
            }
            me.ang = ang;
            me.recoil = 1.0;
            me.muzzleT = 0.085;
            spawnShell(me);

            if (isAmmoLimitedMode() && me.shotsOfAmmo++ % per === 0) { // fast guns shoot some times with one ammo
                me.shotsFired++;
                recomputeFighterAmmo(me);
            }

            let far = 0;
            if (gun.arc) { // a grenade lands where you aim
                const foe = isBossAlive() ? boss : getNearestAliveEnemy(mySlot), goal = mouseWorld.active ? mouseWorld : foe;
                far = Math.max(50, Math.min(460, (goal ? Math.hypot(goal.x - me.x, goal.y - me.y) : 240) - 27));
            }
            const n = gun.pellets || 1;
            for (let k = 0; k < n; k++) spawnLocalBullet(me, mySlot, ang + (n > 1 ? (k / (n - 1) - 0.5) * gun.spread : (Math.random() - 0.5) * (gun.spread || 0)), myBullets, gunNo, far);

            if (role === 'guest') {
                writeCloudField(roomCode, TEAM_META[mySlot].field, packGuestState());
            } else if (role === 'host') {
                writeCloudField(roomCode, 'hostJson', packHostState());
            }
            updateHud();
        }

        function checkMatchElimination() {
            if (matchWinnerSlot >= 0) return false;
            const alive = players.filter(pl => pl.hp > 0);
            if (alive.length > 1) return false;
            let winner = alive[0];
            if (!winner) {
                // Rare simultaneous KO: last player eliminated wins fairly
                winner = players.slice().sort((a, b) => (b.eliminatedAt || 0) - (a.eliminatedAt || 0))[0] || players[0];
            }
            const wSlot = winner.slot;
            const wRole = wSlot === 0 ? 'host' : (role === 'bot' ? 'bot' : 'guest');
            matchWinnerSlot = wSlot;
            matchWinnerRole = wRole;
            matchWinner = winner.name;
            if (role === 'host') writeCloudField(roomCode, 'hostJson', packHostState());
            finishMatch(wSlot, winner.name);
            return true;
        }

        function finishMatch(winnerSlot, winnerName) {
            matchWinnerSlot = winnerSlot;
            matchWinnerRole = winnerSlot === 0 ? 'host' : (role === 'bot' ? 'bot' : 'guest');
            matchWinner = winnerName;
            active = false;
            fireHeld = false;
            if (raf) cancelAnimationFrame(raf);

            const iWon = (mySlot === winnerSlot);
            for (const pl of players) {
                if (pl.slot !== winnerSlot) {
                    spawnSparks(pl.x, pl.y, (TEAM_META[pl.slot] || TEAM_META[1]).light, 16, 22);
                }
            }

            if (iWon) {
                if (awardedMatchId !== currentMatchId) {
                    awardedMatchId = currentMatchId;
                    wins++;
                    saveBestScore(BEST_KEY, wins, 'battle-best');
                    safeCoins(WIN_COINS, 'Battle... Winner!', 'battle', false);
                }
                safeConfetti(48);
                safeSfx('fanfare');
                setElText('battle-status', `🏆 YOU WIN (${players.length}P)! Last survivor standing — earned +${WIN_COINS} 💰 Coins!`);
            } else {
                safeSfx('crash');
                setElText('battle-status', `💀 ${winnerName} WINS! Winner earned +${WIN_COINS} 💰 Coins. Press Rematch!`);
            }
            updateHud();
            draw();
        }

        // ---------------------------------------------------------------------
        // Big Robot Boss AI (Insane Mode — shoots at ALL alive players!)
        // ---------------------------------------------------------------------
        function spawnBossBolt(ang, sideSign) {
            const fx = Math.cos(ang), fy = Math.sin(ang);
            const sx = -fy * (16 * sideSign), sy = fx * (16 * sideSign);
            const mx = boss.x + sx + fx * 26;
            const my = boss.y + sy + fy * 26;
            const muzzleWall = raySegmentWallHit(boss.x, boss.y, mx, my, 2);
            if (muzzleWall) {
                recordHostEvent(muzzleWall.x, muzzleWall.y, 'wall', 0, -1);
                return;
            }
            bossBullets.push({
                bid: ++bossBulletSeq,
                x: mx, y: my,
                vx: fx * BOSS_BULLET_SPD,
                vy: fy * BOSS_BULLET_SPD,
                ownerSlot: -1,
                life: 2.3
            });
            safeSfx('laser');
        }

        function updateBoss(dt) {
            if (!isBossAlive()) return;
            if (boss.fireCd > 0) boss.fireCd = Math.max(0, boss.fireCd - dt);
            if (boss.recoil > 0) boss.recoil = Math.max(0, boss.recoil - dt * 5.2);
            if (boss.muzzleT > 0) boss.muzzleT = Math.max(0, boss.muzzleT - dt);
            if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - dt);
            if (boss.hpTrail > boss.hp) boss.hpTrail = Math.max(boss.hp, boss.hpTrail - dt * 4.5);
            else boss.hpTrail = boss.hp;

            if (role === 'guest') {
                if (bossTarget.valid) {
                    const alpha = 1 - Math.exp(-16 * dt);
                    const prevX = boss.x, prevY = boss.y;
                    boss.x += (bossTarget.x - boss.x) * alpha;
                    boss.y += (bossTarget.y - boss.y) * alpha;
                    boss.ang = bossTarget.ang;
                    const mv = Math.hypot(boss.x - prevX, boss.y - prevY);
                    if (mv > 0.2) boss.walkPhase += mv * 0.1;
                }
                return;
            }

            const wp = BOSS_WAYPOINTS[boss.wpIdx % BOSS_WAYPOINTS.length];
            const dx = wp.x - boss.x, dy = wp.y - boss.y, d = Math.hypot(dx, dy);
            if (d < 14) {
                boss.wpIdx = (boss.wpIdx + 1) % BOSS_WAYPOINTS.length;
            } else {
                const mv = resolveWallCollision(boss.x + (dx / d) * BOSS_SPD * dt, boss.y + (dy / d) * BOSS_SPD * dt, BOSS_RAD);
                const moved = Math.hypot(mv.x - boss.x, mv.y - boss.y);
                boss.x = mv.x; boss.y = mv.y;
                if (moved > 0.2) boss.walkPhase += moved * 0.1;
            }

            const alivePlayers = players.filter(pl => pl.hp > 0);
            if (!alivePlayers.length) return;
            const primary = alivePlayers[boss.salvoCount % alivePlayers.length];
            boss.ang = Math.atan2(primary.y - boss.y, primary.x - boss.x);

            if (boss.fireCd <= 0) {
                boss.fireCd = BOSS_FIRE_COOLDOWN;
                boss.salvoCount++;
                boss.recoil = 1.0;
                boss.muzzleT = 0.11;

                if (boss.salvoCount % 3 === 0) {
                    // Multi-player barrage: shoots at ALL alive players!
                    for (let i = 0; i < alivePlayers.length; i++) {
                        const t = alivePlayers[i];
                        const a = Math.atan2(t.y - boss.y, t.x - boss.x) + (Math.random() - 0.5) * 0.06;
                        spawnBossBolt(a, i % 2 === 0 ? -1 : 1);
                    }
                } else {
                    const pick = alivePlayers[boss.salvoCount % alivePlayers.length];
                    const a = Math.atan2(pick.y - boss.y, pick.x - boss.x);
                    boss.ang = a;
                    spawnBossBolt(a + (Math.random() - 0.5) * 0.06, boss.salvoCount % 2 === 0 ? 1 : -1);
                }
            }
        }

        // ---------------------------------------------------------------------
        // Smart Robot Mode AI (Easy / Medium / Hard / Insane)
        // ---------------------------------------------------------------------
        function updateBotAI(dt) {
            const p1 = players[0], p2 = players[1];
            if (!p1 || !p2 || p2.hp <= 0) return;

            botStrafeTimer -= dt;
            if (botStrafeTimer <= 0) {
                botStrafeTimer = 1.2 + Math.random() * 1.4;
                botStrafeSign = Math.random() < 0.5 ? -1 : 1;
            }
            botRoamAngle += dt * 1.15;

            const isEasy = botDiff === 'easy';
            const isMedium = botDiff === 'medium';
            const isInsane = botDiff === 'insane';

            const combatTarget = (isInsane && isBossAlive()) ? boss : p1;
            const blocked = Boolean(getShieldingWall(combatTarget.x, combatTarget.y, p2.x, p2.y));

            if (isEasy) {
                let targetX = W - 135;
                let targetY = MID_Y + Math.sin(animT * 1.45) * 145;
                if (p2.hp <= 3 && Math.sin(animT * 2.2) > -0.1) {
                    const redWalls = WALLS.filter(w => w.x >= MID_X);
                    const shelter = redWalls.length
                        ? redWalls.reduce((bestW, w) => (!bestW || Math.abs(w.y - (p1.y < MID_Y ? 160 : 350)) < Math.abs(bestW.y - (p1.y < MID_Y ? 160 : 350)) ? w : bestW), null)
                        : WALLS[0];
                    if (shelter) {
                        targetX = shelter.x + shelter.w * 0.5 + 24;
                        targetY = shelter.y;
                    }
                } else if (blocked) {
                    targetX = W - 165;
                    targetY = p1.y < MID_Y ? 90 : (H - 72);
                }
                targetX = Math.max(MID_X + 60, targetX);
                const bdx = targetX - p2.x, bdy = targetY - p2.y, bd = Math.hypot(bdx, bdy) || 1;
                if (bd > 8) {
                    const bm = resolveWallCollision(p2.x + (bdx / bd) * 150 * dt, p2.y + (bdy / bd) * 150 * dt, PLAYER_RAD);
                    const bMoved = Math.hypot(bm.x - p2.x, bm.y - p2.y);
                    p2.vx = (bm.x - p2.x) / dt; p2.vy = (bm.y - p2.y) / dt;
                    p2.x = bm.x; p2.y = bm.y;
                    if (bMoved > 0.3) p2.walkPhase += bMoved * 0.14;
                }
                p2.ang = Math.atan2(p1.y - p2.y, p1.x - p2.x);
                if (p2.fireCd <= 0 && !blocked) {
                    p2.fireCd = 0.68;
                    p2.recoil = 1.0; p2.muzzleT = 0.085;
                    spawnShell(p2);
                    spawnLocalBullet(p2, 1, p2.ang + (Math.random() - 0.5) * 0.12, remoteBulletsBySlot[1]);
                }
                return;
            }

            // MEDIUM, HARD, INSANE: Roams full arena (steps out from its side!) & is stronger!
            const botSpeed = isMedium ? 204 : 214;
            const botFireCd = isMedium ? 0.38 : 0.35;
            const botSpread = isMedium ? 0.042 : 0.032;

            let desiredX = combatTarget.x;
            let desiredY = combatTarget.y;
            let chasingPickup = false;

            if (isAmmoLimitedMode()) {
                recomputeFighterAmmo(p2);
                const activePks = pickups.filter(pk => pk.active);
                if (activePks.length > 0 && (p2.ammo <= 2 || p2.ammo < MAX_HP)) {
                    let bestPk = null, bestScore = Infinity;
                    for (const pk of activePks) {
                        const dBot = Math.hypot(pk.x - p2.x, pk.y - p2.y);
                        const dPl = Math.hypot(pk.x - p1.x, pk.y - p1.y);
                        const urgency = (p2.ammo === 0) ? 0.55 : (dPl < dBot + 70 ? 0.78 : 1.0);
                        const sc = dBot * urgency;
                        if (sc < bestScore) { bestScore = sc; bestPk = pk; }
                    }
                    if (bestPk && (p2.ammo <= 1 || bestScore < 320)) {
                        desiredX = bestPk.x; desiredY = bestPk.y;
                        chasingPickup = true;
                    }
                }
            }

            if (!chasingPickup) {
                const distToTarget = Math.hypot(combatTarget.x - p2.x, combatTarget.y - p2.y);
                if (blocked) {
                    const flankAng = Math.atan2(combatTarget.y - p2.y, combatTarget.x - p2.x) + botStrafeSign * 0.92;
                    desiredX = p2.x + Math.cos(flankAng) * 140;
                    desiredY = p2.y + Math.sin(flankAng) * 140;
                    if (Math.abs(desiredX - p2.x) < 25) desiredY += botStrafeSign * 90;
                } else if (distToTarget > 230) {
                    const toAng = Math.atan2(combatTarget.y - p2.y, combatTarget.x - p2.x) + botStrafeSign * 0.42;
                    desiredX = p2.x + Math.cos(toAng) * 150;
                    desiredY = p2.y + Math.sin(toAng) * 150;
                } else if (distToTarget < 110) {
                    const awayAng = Math.atan2(p2.y - combatTarget.y, p2.x - combatTarget.x) + botStrafeSign * 0.55;
                    desiredX = p2.x + Math.cos(awayAng) * 120;
                    desiredY = p2.y + Math.sin(awayAng) * 120;
                } else {
                    const orbitAng = Math.atan2(combatTarget.y - p2.y, combatTarget.x - p2.x) + botStrafeSign * (Math.PI * 0.48);
                    desiredX = p2.x + Math.cos(orbitAng) * 120;
                    desiredY = p2.y + Math.sin(orbitAng) * 120;
                }
            }

            let dodgeX = 0, dodgeY = 0;
            for (const b of myBullets.concat(bossBullets)) {
                const bx = p2.x - b.x, by = p2.y - b.y;
                const bDist = Math.hypot(bx, by);
                if (bDist > 180 || bDist < 4) continue;
                const bSpd = Math.hypot(b.vx, b.vy) || 1;
                const dot = (bx * b.vx + by * b.vy) / (bDist * bSpd);
                if (dot > 0.72) {
                    const perpX = -b.vy / bSpd, perpY = b.vx / bSpd;
                    const side = (bx * perpX + by * perpY) >= 0 ? 1 : -1;
                    dodgeX += perpX * side * 1.45;
                    dodgeY += perpY * side * 1.45;
                }
            }

            let mvX = desiredX - p2.x, mvY = desiredY - p2.y;
            const mvL = Math.hypot(mvX, mvY) || 1;
            mvX = mvX / mvL + dodgeX; mvY = mvY / mvL + dodgeY;
            const finL = Math.hypot(mvX, mvY);
            if (finL > 0.05) {
                const bm = resolveWallCollision(p2.x + (mvX / finL) * botSpeed * dt, p2.y + (mvY / finL) * botSpeed * dt, PLAYER_RAD);
                const moved = Math.hypot(bm.x - p2.x, bm.y - p2.y);
                p2.vx = (bm.x - p2.x) / dt; p2.vy = (bm.y - p2.y) / dt;
                p2.x = bm.x; p2.y = bm.y;
                if (moved > 0.3) p2.walkPhase += moved * 0.14;
                if (moved < botSpeed * dt * 0.25) botStrafeSign *= -1;
            }

            const tDist = Math.hypot(combatTarget.x - p2.x, combatTarget.y - p2.y);
            const leadT = Math.min(0.28, tDist / BULLET_SPD);
            const leadX = combatTarget.x + (combatTarget.vx || 0) * leadT * 0.65;
            const leadY = combatTarget.y + (combatTarget.vy || 0) * leadT * 0.65;
            p2.ang = Math.atan2(leadY - p2.y, leadX - p2.x);

            const canFireAmmo = !isAmmoLimitedMode() || p2.ammo > 0;
            if (p2.fireCd <= 0 && !blocked && canFireAmmo) {
                const aimAng = p2.ang + (Math.random() - 0.5) * botSpread;
                const testMuz = getGunMuzzle(p2);
                if (!raySegmentWallHit(p2.x, p2.y, testMuz.x, testMuz.y, 2)) {
                    p2.fireCd = botFireCd;
                    p2.recoil = 1.0; p2.muzzleT = 0.085;
                    spawnShell(p2);
                    if (isAmmoLimitedMode()) { p2.shotsFired++; recomputeFighterAmmo(p2); }
                    spawnLocalBullet(p2, 1, aimAng, remoteBulletsBySlot[1]);
                }
            }
        }

        // ---------------------------------------------------------------------
        // Simulation Tick
        // ---------------------------------------------------------------------
        function update(dt) {
            animT += dt;
            if (startBanner.life > 0) startBanner.life = Math.max(0, startBanner.life - dt);

            for (const pl of players) {
                if (pl.fireCd > 0) pl.fireCd = Math.max(0, pl.fireCd - dt);
                if (pl.recoil > 0) pl.recoil = Math.max(0, pl.recoil - dt * 6.5);
                if (pl.muzzleT > 0) pl.muzzleT = Math.max(0, pl.muzzleT - dt);
                if (pl.hitFlash > 0) pl.hitFlash = Math.max(0, pl.hitFlash - dt);
                if (pl.emptyFlash > 0) pl.emptyFlash = Math.max(0, pl.emptyFlash - dt);
                if (pl.hpTrail > pl.hp) pl.hpTrail = Math.max(pl.hp, pl.hpTrail - dt * 3.8);
                else pl.hpTrail = pl.hp;
            }

            // Local player movement (if alive!)
            const me = getMe();
            if (me && me.hp > 0) {
                let mx = 0, my = 0;
                if (keys.KeyD || keys.ArrowRight) mx += 1;
                if (keys.KeyA || keys.ArrowLeft) mx -= 1;
                if (keys.KeyS || keys.ArrowDown) my += 1;
                if (keys.KeyW || keys.ArrowUp) my -= 1;
                if (dpadPtr.id !== null) { mx += dpadPtr.dx; my += dpadPtr.dy; }

                const ml = Math.hypot(mx, my);
                if (ml > 0.05) {
                    const mv = resolveWallCollision(
                        me.x + (mx / Math.max(1, ml)) * PLAYER_SPD * dt,
                        me.y + (my / Math.max(1, ml)) * PLAYER_SPD * dt,
                        PLAYER_RAD
                    );
                    const moved = Math.hypot(mv.x - me.x, mv.y - me.y);
                    me.vx = (mv.x - me.x) / dt; me.vy = (mv.y - me.y) / dt;
                    me.x = mv.x; me.y = mv.y;
                    if (moved > 0.3) me.walkPhase += moved * 0.14;
                } else {
                    me.vx = 0; me.vy = 0;
                }

                if (mouseWorld.active && (performance.now() - mouseWorld.lastMoveTs) < 8000) {
                    me.ang = Math.atan2(mouseWorld.y - me.y, mouseWorld.x - me.x);
                } else if (isBossAlive()) {
                    me.ang = Math.atan2(boss.y - me.y, boss.x - me.x);
                } else {
                    const nearest = getNearestAliveEnemy(mySlot);
                    if (nearest) me.ang = Math.atan2(nearest.y - me.y, nearest.x - me.x);
                }

                if (keys.Space || fireHeld) fireMine();
            }

            // Smooth 60 FPS remote tracking for ALL other players!
            if (role === 'host' || role === 'guest') {
                for (let s = 0; s < players.length; s++) {
                    if (s === mySlot) continue;
                    const rt = remoteTargets[s];
                    const pl = players[s];
                    if (!rt || !rt.valid || !pl) continue;
                    const extrap = Math.min(0.065, Math.max(0, (performance.now() - rt.receivedAt) / 1000));
                    const pred = resolveWallCollision(rt.x + rt.vx * extrap, rt.y + rt.vy * extrap, PLAYER_RAD);
                    const alpha = 1 - Math.exp(-22 * dt);
                    const prevX = pl.x, prevY = pl.y;
                    pl.x += (pred.x - pl.x) * alpha;
                    pl.y += (pred.y - pl.y) * alpha;
                    pl.vx = rt.vx; pl.vy = rt.vy; pl.ang = rt.ang;
                    const stepDist = Math.hypot(pl.x - prevX, pl.y - prevY);
                    if (stepDist > 0.3) pl.walkPhase += stepDist * 0.14;
                }
            }

            if (role === 'bot') updateBotAI(dt);
            if (boss) updateBoss(dt);

            // Scattered Arena Bullet Pickups (Hard & Insane across 2P / 3P / 4P!)
            if (isAmmoLimitedMode()) {
                let anyActive = false;
                for (const pk of pickups) {
                    pk.pulse += dt * 4.2;
                    if (!pk.active) continue;
                    anyActive = true;

                    if (role === 'host' || role === 'bot') {
                        // Closest alive player within pickup radius wins fairly!
                        let bestPl = null, bestD = PLAYER_RAD + PICKUP_RAD;
                        for (const pl of players) {
                            if (pl.hp <= 0) continue;
                            const d = Math.hypot(pl.x - pk.x, pl.y - pk.y);
                            if (d <= bestD) { bestD = d; bestPl = pl; }
                        }
                        if (bestPl) {
                            pk.active = false;
                            bestPl.pickupsEarned++;
                            recomputeFighterAmmo(bestPl);
                            recordHostEvent(pk.x, pk.y, 'pickup', 1, bestPl.slot);
                            if (role === 'host') writeCloudField(roomCode, 'hostJson', packHostState());
                        }
                    } else if (role === 'guest' && me && me.hp > 0) {
                        if (!pk.claiming && Math.hypot(me.x - pk.x, me.y - pk.y) <= PLAYER_RAD + PICKUP_RAD) {
                            pk.claiming = true;
                            pk.active = false;
                            myPickupSeq++;
                            myRecentPickups.push({ seq: myPickupSeq, pickupId: pk.id, ts: Date.now() });
                            if (myRecentPickups.length > 8) myRecentPickups.shift();
                            playHitVisual({ x: pk.x, y: pk.y, kind: 'pickup' });
                            writeCloudField(roomCode, TEAM_META[mySlot].field, packGuestState());
                        }
                    }
                }

                // Anti-deadlock drop if ALL 5 pickups are gone AND all alive players hit 0 ammo!
                if ((role === 'host' || role === 'bot') && !anyActive) {
                    let totalAliveAmmo = 0;
                    for (const pl of players) {
                        if (pl.hp > 0) { recomputeFighterAmmo(pl); totalAliveAmmo += pl.ammo; }
                    }
                    let flyingShots = myBullets.length;
                    for (const arr of remoteBulletsBySlot) flyingShots += arr.length;
                    if (totalAliveAmmo <= 0 && flyingShots === 0) {
                        ammoDropTimer += dt;
                        if (ammoDropTimer >= (isBossAlive() ? 0.9 : 1.25)) {
                            spawnScatteredBullets('⚡ AMMO DROP! 5 NEW BULLETS SCATTERED AROUND ARENA!');
                            if (role === 'host') writeCloudField(roomCode, 'hostJson', packHostState());
                        }
                    } else {
                        ammoDropTimer = 0;
                    }
                }
            }

            // 1) LOCAL PLAYER'S OWN BULLETS (Symmetric 60 FPS Hit Detection vs Walls, Boss & ALL Enemies!)
            for (let i = myBullets.length - 1; i >= 0; i--) {
                const b = myBullets[i], gun = gunOf(b.gun);
                const oldX = b.x, oldY = b.y;
                b.life -= dt;
                b.x += b.vx * dt; b.y += b.vy * dt; if (b.far) b.gone += Math.hypot(b.vx, b.vy) * dt;

                const wallHit = b.far ? null : raySegmentWallHit(oldX, oldY, b.x, b.y, 3); // a grenade flies over the walls
                const outOfBounds = b.x < ARENA.x0 || b.x > ARENA.x1 || b.y < ARENA.y0 || b.y > ARENA.y1;
                const bossHit = isBossAlive() ? raySegmentCircleHit(oldX, oldY, b.x, b.y, boss.x, boss.y, BOSS_RAD + 4) : null;

                let firstKind = '', firstT = 2, hitPt = null, hitVictim = null;
                if (wallHit && wallHit.t < firstT) { firstT = wallHit.t; firstKind = 'wall'; hitPt = wallHit; }
                if (bossHit && bossHit.t < firstT) { firstT = bossHit.t; firstKind = 'boss'; hitPt = bossHit; }
                for (const pl of players) {
                    if (pl.slot === mySlot || pl.hp <= 0) continue;
                    const pHit = raySegmentCircleHit(oldX, oldY, b.x, b.y, pl.x, pl.y, PLAYER_RAD + 5);
                    if (pHit && pHit.t < firstT) { firstT = pHit.t; firstKind = 'player'; hitPt = pHit; hitVictim = pl; }
                }

                if (firstKind === 'wall') {
                    if (gun.blast) { myBullets.splice(i, 1); explodeShot(b, hitPt.x, hitPt.y, null); continue; }
                    if (role === 'host' || role === 'bot') recordHostEvent(hitPt.x, hitPt.y, 'wall', 0, -1);
                    else playHitVisual({ x: hitPt.x, y: hitPt.y, kind: 'wall' });
                    myBullets.splice(i, 1);
                    continue;
                }
                if (firstKind === 'boss' || firstKind === 'player') {
                    myBullets.splice(i, 1); const target = firstKind === 'boss' ? boss : hitVictim;
                    if (gun.blast) explodeShot(b, hitPt.x, hitPt.y, target);
                    else if (firstKind === 'boss') hurtBoss(gun.dmg);
                    else hurtByMe(hitVictim, gun.dmg);
                    continue;
                }
                if (gun.blast && (b.life <= 0 || outOfBounds || (b.far && b.gone >= b.far))) {
                    myBullets.splice(i, 1); explodeShot(b, Math.max(ARENA.x0, Math.min(ARENA.x1, b.x)), Math.max(ARENA.y0, Math.min(ARENA.y1, b.y)), null); continue;
                }
                if (b.life <= 0 || outOfBounds) myBullets.splice(i, 1);
            }

            // 2) REMOTE / BOT BULLETS
            for (let s = 0; s < 4; s++) {
                const arr = remoteBulletsBySlot[s];
                for (let i = arr.length - 1; i >= 0; i--) {
                    const b = arr[i];
                    const oldX = b.x, oldY = b.y;
                    b.life -= dt;
                    b.x += b.vx * dt; b.y += b.vy * dt; if (b.far) b.gone += Math.hypot(b.vx, b.vy) * dt;
                    const wallHit = b.far ? null : raySegmentWallHit(oldX, oldY, b.x, b.y, 3);
                    const outOfBounds = b.x < ARENA.x0 || b.x > ARENA.x1 || b.y < ARENA.y0 || b.y > ARENA.y1;

                    if (role === 'bot' && s === 1) {
                        const p1 = players[0];
                        const bossHit = isBossAlive() ? raySegmentCircleHit(oldX, oldY, b.x, b.y, boss.x, boss.y, BOSS_RAD + 4) : null;
                        const p1Hit = p1 && p1.hp > 0 ? raySegmentCircleHit(oldX, oldY, b.x, b.y, p1.x, p1.y, PLAYER_RAD + 5) : null;
                        let fk = '', ft = 2, pt = null;
                        if (wallHit && wallHit.t < ft) { ft = wallHit.t; fk = 'wall'; pt = wallHit; }
                        if (bossHit && bossHit.t < ft) { ft = bossHit.t; fk = 'boss'; pt = bossHit; }
                        if (p1Hit && p1Hit.t < ft) { ft = p1Hit.t; fk = 'p1'; pt = p1Hit; }
                        if (fk === 'wall') { recordHostEvent(pt.x, pt.y, 'wall', 0, -1); arr.splice(i, 1); continue; }
                        if (fk === 'boss') {
                            arr.splice(i, 1);
                            boss.hp = Math.max(0, boss.hp - BULLET_DMG); boss.hitFlash = 0.18;
                            recordHostEvent(boss.x, boss.y, 'boss', BULLET_DMG, -1);
                            if (boss.hp <= 0) handleBossDefeatedAuthoritative();
                            continue;
                        }
                        if (fk === 'p1') {
                            arr.splice(i, 1);
                            if (isBossAlive()) { recordHostEvent(p1.x, p1.y, 'boss_shield', 0, 0); continue; }
                            p1.hp = Math.max(0, p1.hp - BULLET_DMG); p1.hitFlash = 0.18;
                            if (p1.hp <= 0) p1.eliminatedAt = Date.now();
                            recordHostEvent(p1.x, p1.y, 'hit', BULLET_DMG, 0);
                            continue;
                        }
                    } else if (wallHit) {
                        arr.splice(i, 1); continue;
                    }
                    if (b.life <= 0 || outOfBounds || (b.far && b.gone >= b.far)) arr.splice(i, 1);
                }
            }

            // 3) INSANE BIG ROBOT BOSS PLASMA BOLTS (Symmetric self-dodge check for every player!)
            for (let i = bossBullets.length - 1; i >= 0; i--) {
                const b = bossBullets[i];
                const oldX = b.x, oldY = b.y;
                b.life -= dt;
                b.x += b.vx * dt; b.y += b.vy * dt;
                const wallHit = raySegmentWallHit(oldX, oldY, b.x, b.y, 3);
                const outOfBounds = b.x < ARENA.x0 || b.x > ARENA.x1 || b.y < ARENA.y0 || b.y > ARENA.y1;

                if (role === 'bot') {
                    let fk = '', ft = 2, hitPl = null, pt = null;
                    if (wallHit && wallHit.t < ft) { ft = wallHit.t; fk = 'wall'; pt = wallHit; }
                    for (const pl of players) {
                        if (pl.hp <= 0) continue;
                        const h = raySegmentCircleHit(oldX, oldY, b.x, b.y, pl.x, pl.y, PLAYER_RAD + 5);
                        if (h && h.t < ft) { ft = h.t; fk = 'pl'; hitPl = pl; }
                    }
                    if (fk === 'wall') { recordHostEvent(pt.x, pt.y, 'wall', 0, -1); bossBullets.splice(i, 1); continue; }
                    if (fk === 'pl' && hitPl) {
                        bossBullets.splice(i, 1);
                        hitPl.hp = Math.max(0, hitPl.hp - BULLET_DMG); hitPl.hitFlash = 0.18;
                        if (hitPl.hp <= 0) hitPl.eliminatedAt = Date.now();
                        recordHostEvent(hitPl.x, hitPl.y, 'hit', BULLET_DMG, hitPl.slot);
                        continue;
                    }
                } else if (role === 'host') {
                    const hitMe = me.hp > 0 ? raySegmentCircleHit(oldX, oldY, b.x, b.y, me.x, me.y, PLAYER_RAD + 5) : null;
                    if (wallHit && (!hitMe || wallHit.t <= hitMe.t)) { recordHostEvent(wallHit.x, wallHit.y, 'wall', 0, -1); bossBullets.splice(i, 1); continue; }
                    if (hitMe) {
                        bossBullets.splice(i, 1);
                        me.hp = Math.max(0, me.hp - BULLET_DMG); me.hitFlash = 0.18;
                        if (me.hp <= 0) me.eliminatedAt = Date.now();
                        recordHostEvent(me.x, me.y, 'hit', BULLET_DMG, 0);
                        continue;
                    }
                } else if (role === 'guest') {
                    const hitMe = me && me.hp > 0 ? raySegmentCircleHit(oldX, oldY, b.x, b.y, me.x, me.y, PLAYER_RAD + 5) : null;
                    if (wallHit && (!hitMe || wallHit.t <= hitMe.t)) { bossBullets.splice(i, 1); continue; }
                    if (hitMe && !seenBossHitBids.has(b.bid)) {
                        seenBossHitBids.add(b.bid);
                        bossBullets.splice(i, 1);
                        me.hitFlash = 0.18;
                        playHitVisual({ x: me.x, y: me.y, kind: 'hit', dmg: BULLET_DMG, slot: mySlot });
                        myBossSelfHits.push({ bid: b.bid, x: Math.round(me.x), y: Math.round(me.y), ts: Date.now() });
                        if (myBossSelfHits.length > 8) myBossSelfHits.shift();
                        writeCloudField(roomCode, TEAM_META[mySlot].field, packGuestState());
                        continue;
                    }
                }
                if (b.life <= 0 || outOfBounds) bossBullets.splice(i, 1);
            }

            if ((role === 'host' || role === 'bot') && checkMatchElimination()) return;

            // Particles, shells, scorches & popups
            for (let i = sparks.length - 1; i >= 0; i--) {
                const s = sparks[i];
                s.x += s.vx * dt; s.y += s.vy * dt; s.z = Math.max(1, s.z + s.vz * dt); s.vz -= 220 * dt; s.life -= dt;
                if (s.life <= 0) sparks.splice(i, 1);
            }
            for (let i = shells.length - 1; i >= 0; i--) {
                const sh = shells[i];
                sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.z = Math.max(1, sh.z + sh.vz * dt); sh.vz -= 260 * dt; sh.life -= dt;
                if (sh.z <= 1) { sh.vz = Math.abs(sh.vz) * 0.35; sh.vx *= 0.6; sh.vy *= 0.6; } // the empty shell jumps once and rolls out
                if (sh.life <= 0) shells.splice(i, 1);
            }
            for (let i = popups.length - 1; i >= 0; i--) {
                const p = popups[i];
                p.z += 28 * dt; p.life -= dt;
                if (p.life <= 0) popups.splice(i, 1);
            }
            for (let i = wallHits.length - 1; i >= 0; i--) {
                wallHits[i].life -= dt;
                if (wallHits[i].life <= 0) wallHits.splice(i, 1);
            }

            // Symmetric ~10Hz heartbeat for every player!
            if (role === 'host' || role === 'guest') {
                syncAccum += dt;
                if (syncAccum >= 0.095) {
                    syncAccum = 0;
                    if (role === 'host') writeCloudField(roomCode, 'hostJson', packHostState());
                    else writeCloudField(roomCode, TEAM_META[mySlot].field, packGuestState());
                }
            }
            updateHud();
        }

        // ---------------------------------------------------------------------
        // 3D & 2D Rendering (2P/3P/4P Teams, 7-Segment HP, Pickups & Big Boss!)
        // ---------------------------------------------------------------------
        // ---------------------------------------------------------------------
        // The realistic look: machines, arena and fire from the mech workshop above.
        // It only draws. Rules, hit circles and network data do not know about it.
        // ---------------------------------------------------------------------
        let art, artWalls = null, artAngry = false, warmTimer = null;
        const BIG = 1.14; // the boss is drawn a little bigger than it was built; its hit circle stays the same
        let quality = 2, frameMs = 16, lastDrawAt = 0, judged = 0; // 2 = everything, 1 = less smoke, 0 = no smoke
        const fx = [], moves = [null, null, null, null, null], paints = Object.create(null);
        let fxAt = 0, fxSeed = 977, myStickers = null, skinKey = '', shakeT = 0;
        const fxRnd = () => { fxSeed = (Math.imul(fxSeed, 1664525) + 1013904223) >>> 0; return fxSeed / 4294967296; };

        function openWorkshop() {
            if (art === undefined) { art = null; try { if (typeof ctx.drawImage === 'function') art = createMechWorkshop(W, H); } catch (_) { art = null; } }
            return art;
        }
        // A match never waits for the pictures: if the lobby was too short, the simple look stays until the hall is ready
        function arenaReady() {
            if (uiView !== 'playing') return Boolean(art && art.ready);
            if (!openWorkshop()) return false;
            try { return art.ready || art.prepare(getCam(), ARENA, 12); } catch (_) { art = null; return false; }
        }
        // While the players are still in the lobby, the arena and the machines are made in small steps
        function warmUp() {
            if (warmTimer || art === null || typeof setTimeout !== 'function' || !isPanelActive('battle')) return;
            const go = () => {
                warmTimer = null;
                try {
                    if (uiView === 'playing' || !isPanelActive('battle') || !openWorkshop()) return;
                    if (!art.ready) { if (!art.prepare(getCam(), ARENA, 16)) { warmTimer = setTimeout(go, 30); return; } art.wishFight([0, 1].map((s) => paintOf(players[s] || { slot: s }, s === mySlot)), false); draw(); }
                    if (art.work(12)) warmTimer = setTimeout(go, 40);
                } catch (_) { art = null; }
            };
            warmTimer = setTimeout(go, 250);
        }
        function paintOf(pl, isMe) {
            const tm = TEAM_META[pl.slot] || TEAM_META[0], robot = pl.slot === 1 && role === 'bot';
            const mode = robot && botDiff === 'medium' ? 'm' : (robot && (botDiff === 'hard' || botDiff === 'insane') ? 'h' : '');
            const key = pl.slot + mode + (isMe ? skinKey : '');
            return paints[key] || (paints[key] = {
                key, slot: pl.slot, main: mode === 'm' ? '#d97706' : (mode === 'h' ? '#991b1b' : tm.main), light: mode === 'm' ? '#fbbf24' : (mode === 'h' ? '#f97316' : tm.light),
                dark: mode === 'm' ? '#78350f' : tm.dark, stickers: isMe && myStickers ? myStickers : [tm.light, '#ffffff', tm.main, '#ffffff', '#fde047', '#ffffff', tm.main, '#ffffff', tm.light]
            });
        }
        function readMySkin() { // the cube on the back of my mech wears my cube skin
            try { const S = global.CubeSkin, p = S && S.getPalette ? S.getPalette() : null; if (p && Array.isArray(p.stickers9) && p.stickers9.every((c) => /^#[0-9a-f]{6}$/i.test(c))) { myStickers = p.stickers9.slice(0, 9); skinKey = 'me' + S.getId(); } } catch (_) {}
        }

        function puffAt(kind, x, y, z, r0, r1, life, more) {
            const most = quality === 2 ? 110 : (quality === 1 ? 50 : 18);
            if (fx.length >= most) fx.shift();
            fx.push(Object.assign({ kind, x, y, z, vx: 0, vy: 0, vz: 0, r0, r1, life, max: life, wait: 0, turn: fxRnd() * 6.28, i: Math.floor(fxRnd() * 4), a: 1, col: '#ffffff' }, more));
        }
        function dustAt(x, y, z, n) {
            for (let i = 0; i < n && quality > 0; i++) { const a = fxRnd() * 6.28; puffAt('smoke', x, y, z, 2.5, 9 + fxRnd() * 5, 0.5 + fxRnd() * 0.35, { vx: Math.cos(a) * 26, vy: Math.sin(a) * 18, vz: 8 + fxRnd() * 16, a: 0.55 }); }
        }
        function blastAt(x, y, k) { // k = 1 for a small mech, 2.4 for the boss
            puffAt('glow', x, y, 24 * k, 62 * k, 20 * k, 0.32, { col: '#fff1c2' });
            puffAt('ring', x, y, 1, 8 * k, 62 * k, 0.5, { a: 0.8 });
            const n = quality === 2 ? 1 : 0.5;
            for (let i = 0; i < 12 * k * n; i++) { const a = fxRnd() * 6.28, s = (18 + fxRnd() * 46) * k; puffAt('fire', x + Math.cos(a) * 5 * k, y + Math.sin(a) * 4 * k, (12 + fxRnd() * 26) * k, 5 * k, (13 + fxRnd() * 9) * k, 0.45 + fxRnd() * 0.4, { vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.7, vz: 20 + fxRnd() * 34 * k, wait: k > 2 ? fxRnd() * 0.45 : fxRnd() * 0.08 }); }
            for (let i = 0; i < 8 * k * n; i++) { const a = fxRnd() * 6.28; puffAt('soot', x + Math.cos(a) * 8 * k, y + Math.sin(a) * 6 * k, (14 + fxRnd() * 20) * k, 7 * k, (18 + fxRnd() * 10) * k, 1.1 + fxRnd() * 0.9, { vx: Math.cos(a) * 13 * k, vy: Math.sin(a) * 9 * k, vz: 24 + fxRnd() * 22, wait: 0.12 + fxRnd() * 0.3, a: 0.8 }); }
            for (let i = 0; i < 9 * k; i++) { const a = fxRnd() * 6.28, s = 60 + fxRnd() * 130; puffAt('bit', x, y, 22 * k, 1.2 + fxRnd() * 0.8 * k, 1.5, 0.9 + fxRnd() * 0.5, { vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.8, vz: 70 + fxRnd() * 110 }); }
            shakeT = Math.max(shakeT, k > 2 ? 0.6 : 0.22);
        }
        function clearFx() { fx.length = 0; shakeT = 0; fxAt = animT; for (let i = 0; i < 5; i++) moves[i] = null; }

        // Looks at what the fighters do and adds smoke, dust and fire. way = where the legs walk to
        function followMove(i, o, alive, dt, big) {
            let m = moves[i]; if (!m) m = moves[i] = { x: o.x, y: o.y, way: o.ang, speed: 0, back: 1, alive, hp: o.hp, flash: 0, foot: 0, smoke: 0, blink: 0 };
            const dx = o.x - m.x, dy = o.y - m.y, d = Math.hypot(dx, dy); m.x = o.x; m.y = o.y;
            if (dt > 0 && d < 60) {
                m.speed += (d / dt - m.speed) * Math.min(1, dt * 14);
                if (d > 0.15) {
                    let to = Math.atan2(dy, dx), off = Math.atan2(Math.sin(to - o.ang), Math.cos(to - o.ang)); m.back = 1;
                    if (Math.abs(off) > 1.85) { to += Math.PI; m.back = -1; } // walks backwards while it aims forward
                    off = Math.atan2(Math.sin(to - m.way), Math.cos(to - m.way)); m.way += Math.max(-dt * 11, Math.min(dt * 11, off));
                } else if (m.speed < 12) { const off = Math.atan2(Math.sin(o.ang - m.way), Math.cos(o.ang - m.way)); if (Math.abs(off) > 0.8) m.way += Math.max(-dt * 6, Math.min(dt * 6, off)); }
            }
            const fx0 = Math.cos(o.ang), fy0 = Math.sin(o.ang);
            if (alive) {
                const foot = Math.floor(o.walkPhase / Math.PI); // a foot comes down
                if (foot !== m.foot) { m.foot = foot; if (m.speed > 20) { const s = foot % 2 ? 1 : -1; if (big) { dustAt(o.x - Math.sin(m.way) * 15 * s, o.y + Math.cos(m.way) * 15 * s, 2, 4); shakeT = Math.max(shakeT, 0.08); } else if (quality === 2) dustAt(o.x - Math.sin(m.way) * 7 * s, o.y + Math.cos(m.way) * 7 * s, 1, 1); } }
                if (o.muzzleT > m.flash + 0.01 && quality > 0) {
                    const reach = big ? 36 : 31, z = big ? 39 : 22, w = big ? 18.6 : 7.6;
                    for (const s of big ? [-1, 1] : [1]) puffAt('smoke', o.x + fx0 * reach - fy0 * w * s, o.y + fy0 * reach + fx0 * w * s, z, 2.5, big ? 15 : 8, 0.5, { vx: fx0 * 34, vy: fy0 * 34, vz: 10, a: 0.5 });
                }
                m.flash = o.muzzleT; m.smoke -= dt;
                const part = o.hp / o.maxHp;
                if (m.smoke <= 0 && dt > 0 && quality > 0) {
                    if (big) { for (const s of [-1, 1]) puffAt(part < 0.7 ? 'soot' : 'smoke', o.x - fx0 * 19 - fy0 * 8 * s, o.y - fy0 * 19 + fx0 * 8 * s, 88, 3, 11, 0.9, { vx: -fx0 * 8, vy: -fy0 * 8, vz: 30, a: part < 0.4 ? 0.8 : 0.4 }); m.smoke = part < 0.35 ? 0.13 : 0.26; if (part < 0.35 && fxRnd() < 0.5) puffAt('fire', o.x + (fxRnd() - 0.5) * 26, o.y + 8, 60 + fxRnd() * 20, 3, 8, 0.4, { vz: 34 }); }
                    else if (part < 0.6) { puffAt('soot', o.x - fx0 * 11, o.y - fy0 * 11, 36, 3.5, part < 0.3 ? 17 : 11, 1.3, { vz: 32, vx: 16 + (fxRnd() - 0.5) * 14, vy: -6, a: part < 0.3 ? 0.95 : 0.6 }); m.smoke = part < 0.3 ? 0.14 : 0.28; if (part < 0.3 && fxRnd() < 0.35) puffAt('fire', o.x - fx0 * 8, o.y - fy0 * 8 + 1, 38, 2.5, 6, 0.35, { vz: 26 }); }
                    else m.smoke = 0.3;
                }
                if (part < 0.35) { m.blink -= dt; if (m.blink <= 0) { m.blink = 0.35 + fxRnd() * 0.6; if (sparks.length < 120) for (let k = 0; k < 4; k++) sparks.push({ x: o.x, y: o.y + 4, z: big ? 60 : 32, vx: (fxRnd() - 0.5) * 120, vy: (fxRnd() - 0.5) * 90, vz: 30 + fxRnd() * 60, col: '#bfe6ff', life: 0.26, maxLife: 0.3 }); } }
            } else if (m.alive) {
                blastAt(o.x, o.y, big ? 2.4 : 1); const p = getCam().project(o.x, o.y, 0); art.stamp(p, big ? 62 : 34, 0.95);
            } else if (!big && dt > 0 && quality > 0) { m.smoke -= dt; if (m.smoke <= 0) { m.smoke = 0.32; puffAt('soot', o.x - 3, o.y - 1, 10, 3, 13, 1.3, { vz: 24, vx: 5, a: 0.6 }); } }
            m.alive = alive; return m;
        }

        function stepFx(dt) {
            for (let i = fx.length - 1; i >= 0; i--) {
                const f = fx[i]; if (f.wait > 0) { f.wait -= dt; continue; }
                f.life -= dt; if (f.life <= 0) { fx.splice(i, 1); continue; }
                f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
                if (f.kind === 'bit') { f.vz -= 330 * dt; if (f.z < 1) { f.z = 1; f.vz = Math.abs(f.vz) * 0.35; f.vx *= 0.55; f.vy *= 0.55; } } else { const k = Math.max(0, 1 - dt * 2.4); f.vx *= k; f.vy *= k; }
            }
            if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
        }
        function drawFx(cam) {
            for (const f of fx) {
                if (f.wait > 0) continue;
                const t = 1 - f.life / f.max, p = cam.project(f.x, f.y, f.z), r = (f.r0 + (f.r1 - f.r0) * Math.sqrt(t)) * p.s * (f.kind === 'soot' || f.kind === 'smoke' ? 1.8 : (f.kind === 'fire' ? 1.3 : 1));
                if (f.kind === 'ring') { ctx.globalAlpha = f.a * (1 - t); ctx.strokeStyle = '#ffe2ae'; ctx.lineWidth = 1 + 5 * (1 - t); ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.91, r * 0.77, 0, 0, Math.PI * 2); ctx.stroke(); continue; }
                if (f.kind === 'bit') { const c = Math.cos(f.turn + t * 14) * f.r0 * p.s, s = Math.sin(f.turn + t * 14) * f.r0 * p.s; ctx.globalAlpha = Math.min(1, f.life * 4); ctx.strokeStyle = t < 0.35 ? '#ffb45a' : '#3d434b'; ctx.lineWidth = f.r0 * 1.3 * p.s; ctx.beginPath(); ctx.moveTo(p.x - c, p.y - s); ctx.lineTo(p.x + c, p.y + s); ctx.stroke(); continue; }
                const lit = f.kind === 'glow' || f.kind === 'fire'; if (lit) ctx.globalCompositeOperation = 'lighter';
                ctx.globalAlpha = Math.max(0, Math.min(1, f.a * (lit ? (1 - t) * 1.25 : Math.sqrt(1 - t) * Math.min(1, t * 6 + 0.3))));
                const im = f.kind === 'glow' ? art.glow(f.col) : art.puff(f.kind, f.i);
                ctx.drawImage(im, p.x - r, p.y - r, r * 2, r * 2);
                if (lit) ctx.globalCompositeOperation = 'source-over';
            }
            ctx.globalAlpha = 1;
        }
        function glowAt(col, x, y, rx, ry, a) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.drawImage(art.glow(col), x - rx, y - ry, rx * 2, ry * 2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
        function flashAt(cam, x, y, z, ang, size) {
            const p = cam.project(x, y, z), q = cam.project(x + Math.cos(ang) * 20, y + Math.sin(ang) * 20, z), l = size * p.s * (0.85 + fxRnd() * 0.35);
            ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(q.y - p.y, q.x - p.x)); ctx.drawImage(art.flash(), -l * 0.08, -l * 0.32, l, l * 0.64); ctx.restore();
            glowAt('#ffc04a', p.x, p.y, l * 0.55, l * 0.55, 0.6); const g = cam.project(x, y, 0); glowAt('#ffb347', g.x, g.y, l * 1.4, l * 1.0, 0.26);
        }

        function realWall(C3, cam, wall, i, shielding) {
            art.wall(ctx, i);
            for (const wh of wallHits) { // bullet holes in the side that we can see
                if (Math.abs(wh.y - (wall.y + wall.h * 0.5)) > 6 || Math.abs(wh.x - wall.x) > wall.w * 0.5 + 3) continue;
                const x = Math.max(wall.x - wall.w * 0.5 + 3, Math.min(wall.x + wall.w * 0.5 - 3, wh.x)), p = cam.project(x, wall.y + wall.h * 0.5 + 1, 21 + ((wh.x * 7 + wh.y * 3) % 9) - 4), r = 4.2 * p.s;
                ctx.globalAlpha = Math.min(1, wh.life * 0.9); ctx.drawImage(art.hole(), p.x - r, p.y - r, r * 2, r * 2); ctx.globalAlpha = 1;
                if (wh.life > 2.7) glowAt('#ff8a2a', p.x, p.y, r * 2.4, r * 2.4, (wh.life - 2.7) * 1.8);
            }
            if (shielding) {
                const a = cam.project(wall.x - wall.w * 0.5, wall.y - wall.h * 0.5, wall.zH), b = cam.project(wall.x + wall.w * 0.5, wall.y - wall.h * 0.5, wall.zH), c = cam.project(wall.x + wall.w * 0.5, wall.y + wall.h * 0.5, wall.zH), d = cam.project(wall.x - wall.w * 0.5, wall.y + wall.h * 0.5, wall.zH);
                C3.drawQuad(ctx, [a, b, c, d], 'rgba(56, 189, 248, 0.30)', '#67e8f9', 2.2);
            }
        }
        function realPickup(cam, pk, labelQueue) {
            const p = cam.project(pk.x, pk.y, 0), pulse = Math.sin(pk.pulse * 1.3), r = 14 + pulse * 2.5;
            glowAt('#facc15', p.x, p.y, 26 * p.sx, 24 * p.sy, 0.42 + pulse * 0.12);
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.ellipse(p.x, p.y, r * p.sx, r * p.sy, 0, 0, Math.PI * 2); ctx.stroke();
            art.crate(ctx, p.x, p.y, p.s); labelQueue.push({ kind: 'ammo', lp: cam.project(pk.x, pk.y, 31 + Math.sin(pk.pulse) * 2) });
        }
        function realFighter(cam, pl, isMe, m, labelQueue) {
            const p = cam.project(pl.x, pl.y, 0), paint = paintOf(pl, isMe), light = paint.light;
            if (pl.hp <= 0) {
                art.wreck(ctx, paint, pl.slot % 2 ? 2 : 0, p.x, p.y, p.s); glowAt('#ff7a1c', p.x, p.y - 6 * p.s, 13 * p.s, 10 * p.s, 0.30 + Math.sin(animT * 9 + pl.slot) * 0.12);
                labelQueue.push({ kind: 'ko', kp: cam.project(pl.x, pl.y, 26), pl }); return;
            }
            const moving = m.speed > 14, bob = moving ? Math.abs(Math.sin(pl.walkPhase)) * 1.8 : Math.sin(animT * 2.2 + pl.slot) * 0.35;
            art.mech(ctx, paint, { way: m.way, moving, phase: pl.walkPhase * m.back, ang: pl.ang, kick: pl.recoil, hurt: pl.hp > 5 ? 0 : (pl.hp > 2 ? 1 : 2), flash: pl.hitFlash * 4, bob }, p.x, p.y, p.s * 1.07);
            const fx0 = Math.cos(pl.ang), fy0 = Math.sin(pl.ang);
            if (fy0 > -0.25) { const c = cam.project(pl.x + fx0 * 8.7, pl.y + fy0 * 8.7, 32.4 + bob); glowAt(light, c.x, c.y, 8 * c.s, 8 * c.s, 0.42 + Math.sin(animT * 5 + pl.slot) * 0.12); }
            if (pl.muzzleT > 0) { // the gun itself is not shown, but its shot is: the stronger the gun, the bigger the light
                const g = gunOf(pl.gun), op = OP_SHOTS[g.id], mx = pl.x + fx0 * 29 - fy0 * 7.6, my = pl.y + fy0 * 29 + fx0 * 7.6; flashAt(cam, mx, my, 22.6 + bob, pl.ang, 27 + op.size * 9);
                if (op.size) { const c = cam.project(mx, my, 22.6 + bob), r = (16 + op.size * 12) * c.s; glowAt(op.col, c.x, c.y, r * 1.5, r * 1.5, 0.75); glowAt('#fff6dc', c.x, c.y, r * 0.7, r * 0.7, 0.95); }
            }
            labelQueue.push({ kind: 'soldier', lp: cam.project(pl.x, pl.y, 65 + bob), pl, isMe, teamLight: light });
        }
        function realBoss(cam, m, labelQueue) {
            const p = cam.project(boss.x, boss.y, 0), moving = m.speed > 8, bob = moving ? Math.abs(Math.sin(boss.walkPhase)) * 2.6 : 0, part = boss.hp / boss.maxHp, fx0 = Math.cos(boss.ang), fy0 = Math.sin(boss.ang);
            art.boss(ctx, { way: m.way, moving, phase: boss.walkPhase * m.back, ang: boss.ang, kick: boss.recoil, hurt: part > 0.66 ? 0 : (part > 0.33 ? 1 : 2), flash: boss.hitFlash * 3.4, bob }, p.x, p.y, p.s * BIG);
            const bossAt = (f, w, z) => cam.project(boss.x + (fx0 * f - fy0 * w) * BIG, boss.y + (fy0 * f + fx0 * w) * BIG, (z + bob) * BIG);
            const beat = 0.5 + Math.sin(animT * (part < 0.34 ? 15 : 6)) * 0.22;
            if (fy0 > -0.2) { const c = bossAt(16, 0, 64); glowAt('#ff7a1c', c.x, c.y, 24 * c.s, 24 * c.s, beat); }
            if (fy0 > -0.4) { const e = bossAt(13.5, 0, 78.4); glowAt('#ff2a16', e.x, e.y, 15 * e.s, 7 * e.s, 0.7); }
            if (boss.muzzleT > 0) for (const s of [-1, 1]) flashAt(cam, boss.x + (fx0 * 35 - fy0 * 18.6 * s) * BIG, boss.y + (fy0 * 35 + fx0 * 18.6 * s) * BIG, (39.4 + bob) * BIG, boss.ang, 40);
            labelQueue.push({ kind: 'boss', lp: cam.project(boss.x, boss.y, 122) });
        }
        // Real shots: every gun has its own metal bullet, rocket or beam. len and r = how long and thick, metal = dark, colour, bright, tip = colour of the nose,
        // trail = hot air behind it (colour, seconds), col = light on the floor, size = how big the flash at the gun is
        const COPPER = ['#4a1f0c', '#c0672e', '#ffd9a8'], BRASS = ['#4d370c', '#c9992f', '#fff0b0'], STEEL = ['#1b2129', '#8c97a5', '#f7fbff'];
        const OP_SHOTS = {
            rifle: { len: 14, r: 2.7, metal: COPPER, base: BRASS, col: '#ffb14a', trail: 0.060, size: 0 },
            smg: { len: 11, r: 2.2, metal: COPPER, base: STEEL, col: '#ffc45c', trail: 0.055, size: 0.5 },
            shotgun: { ball: 2.7, metal: STEEL, col: '#ff9a3c', trail: 0.036, size: 1.4, sparks: 0.12 },
            sniper: { len: 25, r: 3.0, metal: COPPER, base: BRASS, tip: '#2f6b3a', col: '#fff0c8', trail: 0.12, size: 1.5, shock: 3 },
            laser: { beam: true, col: '#ff2038', trail: 0.050, size: 1.1 },
            minigun: { len: 13, r: 2.4, metal: BRASS, base: STEEL, tip: '#c0392b', col: '#ff8a2a', trail: 0.085, size: 0.9, sparks: 0.05 },
            grenade: { grenade: 6.2, col: '#ff9a3c', trail: 0, size: 1.6 },
            bazooka: { rocket: 1, len: 31, r: 4.3, metal: ['#1f2a12', '#6a7a3e', '#dbe6ac'], tip: '#b3261e', fin: '#39461f', col: '#ff8a2a', size: 2.4, jet: 1 },
            mega: { rocket: 1, len: 46, r: 6.8, metal: ['#39404a', '#d6dce4', '#ffffff'], tip: '#d3202a', fin: '#a81820', band: '#f3c21b', col: '#ff7a1c', size: 3.4, jet: 1.75, shock: 3 }
        };
        // a round metal body seen from the side, from tail a to nose b (points on the screen): light falls on its upper side
        function metalBody(a, b, r, tones, nose, tip, base) {
            const len = Math.hypot(b.x - a.x, b.y - a.y) || 1, turn = Math.atan2(b.y - a.y, b.x - a.x), up = Math.cos(turn) < 0 ? -1 : 1, L = Math.max(len, r * 2.2), n = L * nose; ctx.save(); ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2); ctx.rotate(turn); ctx.translate(-L / 2, 0);
            const paint = (t) => { const g = ctx.createLinearGradient(0, -r * up, 0, r * up); g.addColorStop(0, t[1]); g.addColorStop(0.24, t[2]); g.addColorStop(0.46, t[1]); g.addColorStop(1, t[0]); return g; };
            const shape = () => { ctx.beginPath(); ctx.moveTo(0, -r * 0.86); ctx.lineTo(r * 0.4, -r); ctx.lineTo(L - n, -r); ctx.quadraticCurveTo(L - n * 0.35, -r * 0.86, L, 0); ctx.quadraticCurveTo(L - n * 0.35, r * 0.86, L - n, r); ctx.lineTo(r * 0.4, r); ctx.lineTo(0, r * 0.86); ctx.closePath(); };
            shape(); ctx.fillStyle = paint(tones); ctx.fill(); ctx.save(); shape(); ctx.clip();
            if (base) { ctx.fillStyle = paint(base); ctx.fillRect(0, -r, L * 0.30, r * 2); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(L * 0.30, -r, Math.max(0.5, L * 0.035), r * 2); }
            if (tip) { ctx.globalAlpha = 0.85; ctx.fillStyle = tip; ctx.fillRect(L - n * 0.62, -r, n, r * 2); ctx.globalAlpha = 0.5; ctx.fillStyle = '#ffffff'; ctx.fillRect(L - n * 0.62, -r * 0.62 * up, n * 0.42, r * 0.26 * up); }
            ctx.restore(); ctx.globalAlpha = 1; shape(); ctx.strokeStyle = 'rgba(8, 10, 16, 0.75)'; ctx.lineWidth = Math.max(0.6, r * 0.16); ctx.stroke(); ctx.restore();
        }
        // a glowing tail that gets thinner to the end
        function hotTail(a, b, r, col, alpha) {
            const len = Math.hypot(b.x - a.x, b.y - a.y); if (len < 1) return; const nx = -(b.y - a.y) / len * r, ny = (b.x - a.x) / len * r, clear = art.clear || (art.clear = {}), end = clear[col] || (clear[col] = `rgba(${[1, 3, 5].map((k) => parseInt(col.slice(k, k + 2), 16)).join()}, 0)`);
            const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y); g.addColorStop(0, end); g.addColorStop(1, col); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alpha; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x + nx, b.y + ny); ctx.lineTo(b.x - nx, b.y - ny); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        }
        function realBullet(cam, b) {
            const big = b.ownerSlot === -1, gun = big ? GUNS[0] : gunOf(b.gun), o = OP_SHOTS[gun.id], z = big ? 42 : shotHeight(b), speed = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / speed, uy = b.vy / speed, grow = big ? 1.9 : 1;
            const at = (n) => cam.project(b.x + ux * n, b.y + uy * n, z), p = at(0), k = p.s * grow, f = cam.project(b.x, b.y, 0), team = big ? '#ff7a1c' : (TEAM_META[b.ownerSlot] || TEAM_META[0]).bullet, wide = o.rocket ? o.r * 3 : 8;
            ctx.fillStyle = 'rgba(2, 6, 16, 0.34)'; ctx.beginPath(); ctx.ellipse(f.x, f.y, wide * 0.7 * k, wide * 0.38 * k, 0, 0, Math.PI * 2); ctx.fill(); // its shadow
            glowAt(team, f.x, f.y, wide * 2.1 * k, wide * 1.2 * k, 0.40); // light in the colour of the team, so that you see whose shot it is
            const tail = -(o.len || 0) / 2 * grow, nose = -tail;
            if (o.beam) { // a laser has no bullet: a thin beam that is white in the middle
                const q = at(-speed * o.trail), h = at(9); hotTail(q, h, 7 * k, o.col, 0.45); hotTail(q, h, 3.4 * k, '#ff5a66', 0.9); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
                const m = at(-speed * o.trail * 0.55); for (const [w, c, a] of [[5.2, '#ff1f3a', 0.55], [2.8, '#ff8a94', 0.9], [1.3, '#ffffff', 1]]) { ctx.globalAlpha = a; ctx.strokeStyle = c; ctx.lineWidth = w * k; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(h.x, h.y); ctx.stroke(); }
                ctx.globalAlpha = 1; ctx.lineCap = 'butt'; ctx.globalCompositeOperation = 'source-over'; glowAt(o.col, h.x, h.y, 11 * k, 11 * k, 0.8); return;
            }
            if (o.grenade) { // a real grenade: a ribbed iron body, a lever and a burning fuse. It tumbles through the air
                const r = o.grenade * k, up = cam.project(b.x, b.y, z); ctx.save(); ctx.translate(up.x, up.y); ctx.rotate(animT * 9 + (b.id || 0)); const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.15); g.addColorStop(0, '#b9c78a'); g.addColorStop(0.45, '#56663a'); g.addColorStop(1, '#141b0c');
                ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.86, r * 1.08, 0, 0, Math.PI * 2); ctx.fill(); ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(10, 14, 6, 0.65)'; ctx.lineWidth = r * 0.13; ctx.beginPath(); for (const q of [-0.62, -0.2, 0.22, 0.64]) { ctx.moveTo(-r, q * r); ctx.lineTo(r, q * r); } for (const q of [-0.45, 0, 0.45]) { ctx.moveTo(q * r, -r * 1.2); ctx.lineTo(q * r, r * 1.2); } ctx.stroke(); ctx.restore();
                ctx.fillStyle = '#9aa3ad'; ctx.fillRect(-r * 0.26, -r * 1.42, r * 0.52, r * 0.42); ctx.strokeStyle = '#d5dbe2'; ctx.lineWidth = r * 0.17; ctx.beginPath(); ctx.moveTo(r * 0.1, -r * 1.36); ctx.quadraticCurveTo(r * 1.0, -r * 1.3, r * 0.98, r * 0.1); ctx.stroke(); ctx.beginPath(); ctx.arc(-r * 0.5, -r * 1.25, r * 0.24, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
                glowAt('#ff9a3c', up.x, up.y - r * 1.2, r * 1.1, r * 1.1, 0.5 + Math.sin(animT * 45) * 0.35); if (quality > 0 && active && fxRnd() < 0.55) puffAt('smoke', b.x, b.y, z + 5, 1.6, 6, 0.6, { vz: 9, a: 0.5 }); return;
            }
            if (o.rocket) { // a rocket: fins, a warhead, a roaring fire and thick smoke
                const a = at(tail), n = at(nose), j = o.jet * (0.85 + 0.2 * Math.sin(animT * 71 + (b.id || 0)) + 0.12 * Math.sin(animT * 37)), e1 = at(tail - 34 * j), e2 = at(tail - 21 * j), e3 = at(tail - 11 * j);
                glowAt(o.col, a.x, a.y, 30 * o.jet * k, 26 * o.jet * k, 0.75); hotTail(e1, a, 6.2 * o.jet * k, '#ff5a14', 0.8); hotTail(e2, a, 4.6 * o.jet * k, '#ffb02e', 0.95); hotTail(e3, a, 2.8 * o.jet * k, '#ffffff', 1);
                ctx.save(); const turn = Math.atan2(n.y - a.y, n.x - a.x), R = o.r * k, F = o.len * 0.20 * k; ctx.translate(a.x, a.y); ctx.rotate(turn); for (const q of [-1, 1]) { ctx.fillStyle = o.fin; ctx.strokeStyle = 'rgba(8,10,16,0.8)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(F * 1.9, q * R * 0.8); ctx.lineTo(-F * 0.25, q * R * 2.2); ctx.lineTo(-F * 0.55, q * R * 2.2); ctx.lineTo(0, q * R * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke(); } ctx.restore();
                metalBody(a, n, o.r * k, o.metal, 0.34, o.tip); const mid = at(tail * 0.12), m2 = at(nose * 0.10); ctx.strokeStyle = o.band || 'rgba(255,255,255,0.55)'; ctx.lineWidth = o.r * 1.9 * k; ctx.lineCap = 'butt'; if (o.band) { ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.moveTo(mid.x, mid.y); ctx.lineTo(m2.x, m2.y); ctx.stroke(); ctx.globalAlpha = 1; }
                const l1 = at(tail * 0.8); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(l1.x, l1.y - o.r * 0.3 * k, o.r * 0.22 * k, 0, Math.PI * 2); ctx.fill();
                if (quality > 0 && active) { const back = tail - 16 * o.jet; if (fxRnd() < 0.85) puffAt('smoke', b.x + ux * back, b.y + uy * back, z, 3.4 * o.jet, 11 * o.jet, 0.9, { vx: (fxRnd() - 0.5) * 16, vy: (fxRnd() - 0.5) * 12, vz: 9, a: 0.62 }); if (fxRnd() < 0.5) puffAt('fire', b.x + ux * (tail - 9), b.y + uy * (tail - 9), z, 2.6 * o.jet, 5 * o.jet, 0.2, { vx: (fxRnd() - 0.5) * 24, vy: (fxRnd() - 0.5) * 18 }); }
            } else { // a bullet or a steel ball with a streak of hot air
                const r = (o.r || o.ball) * k, n = at(nose), a = at(tail), far = at(tail - speed * o.trail * (big ? 1.2 : 1)); hotTail(far, a, r * 1.5, o.col, 0.55); hotTail(at(tail - speed * o.trail * 0.4), a, r * 0.75, '#fff4d6', 0.75); glowAt(o.col, a.x, a.y, r * 2.4, r * 2.4, 0.55);
                if (o.ball) { const g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.08, p.x, p.y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, o.metal[1]); g.addColorStop(1, o.metal[0]); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill(); } else metalBody(a, n, r, o.metal, 0.46, o.tip, o.base);
                if (o.sparks && quality > 0 && active && fxRnd() < o.sparks) puffAt('fire', b.x - ux * 8, b.y - uy * 8, z, 1.2, 2.4, 0.16, {});
            }
            for (let n = 0; n < (o.shock || 0); n++) { // air that is pushed away in rings
                const q = at(nose - (o.len || 10) * (0.35 + n * 0.62)), w = (o.r * (1.9 + n * 0.75)) * k; ctx.globalAlpha = 0.42 - n * 0.12; ctx.strokeStyle = '#eef6ff'; ctx.lineWidth = 1.1 * k; ctx.beginPath(); ctx.ellipse(q.x, q.y, w * (0.32 + 0.68 * Math.abs(uy)), w * (0.32 + 0.68 * Math.abs(ux)), 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
            }
        }

        function drawRealScene(C3, cam, me, shieldWall, allBullets, labelQueue) {
            const now = performance.now(), gap = now - lastDrawAt; lastDrawAt = now;
            if (active && gap > 3 && gap < 400) { frameMs += (gap - frameMs) * 0.04; if (++judged > 150) { judged = 0; if (frameMs > 36 && quality > 0) quality--; else if (frameMs < 21 && quality < 2) quality++; } }
            if (artWalls !== WALLS || artAngry !== isInsaneMode()) {
                readMySkin(); artWalls = WALLS; artAngry = isInsaneMode(); clearFx();
                art.setRound(cam, ARENA, WALLS, artAngry);
                if (uiView === 'playing') art.wishFight(players.map((pl) => paintOf(pl, pl.slot === mySlot)), Boolean(boss));
            }
            art.next(); if (active) art.work(frameMs > 30 ? 2.5 : 4.5);
            let dt = Math.max(0, Math.min(0.06, animT - fxAt)); fxAt = animT;
            for (const pl of players) followMove(pl.slot, pl, pl.hp > 0, dt, false);
            if (boss) followMove(4, boss, isBossAlive(), dt, true);
            if (matchWinnerSlot >= 0) dt = 0.12; // the last picture of a match shows the blast, not only its start
            stepFx(dt);

            ctx.save();
            if (shakeT > 0) ctx.translate(Math.sin(animT * 91) * shakeT * 5, Math.cos(animT * 77) * shakeT * 4);
            art.floor(ctx);
            // shadows and rings lie on the floor, below everything
            if (isBossAlive()) {
                const p = cam.project(boss.x, boss.y, 0); art.shadow(ctx, true, boss.ang, p.x, p.y, p.s * BIG);
                ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.ellipse(p.x, p.y, (31 + Math.sin(animT * 5) * 2.5) * p.sx, (28 + Math.sin(animT * 5) * 2.5) * p.sy, 0, 0, Math.PI * 2); ctx.stroke();
            }
            for (const pl of players) {
                if (pl.hp <= 0) continue;
                const p = cam.project(pl.x, pl.y, 0), isMe = pl.slot === mySlot, light = paintOf(pl, isMe).light;
                art.shadow(ctx, false, pl.ang, p.x, p.y, p.s); if (isMe) glowAt('#fde047', p.x, p.y, 34 * p.sx, 32 * p.sy, 0.36);
                ctx.strokeStyle = isMe ? '#fde047' : light; ctx.lineWidth = isMe ? 2.6 : 1.7; ctx.beginPath(); ctx.ellipse(p.x, p.y, 19 * p.sx, 18 * p.sy, 0, 0, Math.PI * 2); ctx.stroke();
            }
            for (const sh of shells) {
                const p = cam.project(sh.x, sh.y, sh.z), a = sh.x * 0.6 + sh.z * 0.4, c = Math.cos(a) * 2.2 * p.s, s = Math.sin(a) * 1.8 * p.s;
                ctx.globalAlpha = Math.min(1, sh.life * 3); ctx.strokeStyle = '#e0a63c'; ctx.lineWidth = 1.7 * p.s; ctx.beginPath(); ctx.moveTo(p.x - c, p.y - s); ctx.lineTo(p.x + c, p.y + s); ctx.stroke();
            }
            ctx.globalAlpha = 1;

            for (const e of topoSort3D(battleThings(allBullets), cam.cx)) {
                if (e.kind === 'wall') realWall(C3, cam, e.wall, WALLS.indexOf(e.wall), shieldWall === e.wall);
                else if (e.kind === 'pickup') realPickup(cam, e.pk, labelQueue);
                else if (e.kind === 'boss') realBoss(cam, moves[4], labelQueue);
                else if (e.kind === 'p') realFighter(cam, e.p, e.isMe, moves[e.p.slot], labelQueue);
                else realBullet(cam, e.b);
            }
            drawFx(cam);
            ctx.lineCap = 'round';
            for (const s of sparks) { // hot metal flies: a bright line that gets shorter
                const p = cam.project(s.x, s.y, s.z), q = cam.project(s.x - s.vx * 0.030, s.y - s.vy * 0.030, s.z - s.vz * 0.030), t = Math.max(0, s.life / s.maxLife);
                ctx.globalAlpha = Math.min(1, t * 1.3); ctx.strokeStyle = s.col; ctx.lineWidth = 2.3 * p.s; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(p.x, p.y); ctx.stroke();
                if (t > 0.4) { ctx.strokeStyle = '#fffbe8'; ctx.lineWidth = 1.1 * p.s; ctx.beginPath(); ctx.moveTo((q.x + p.x) / 2, (q.y + p.y) / 2); ctx.lineTo(p.x, p.y); ctx.stroke(); }
            }
            ctx.lineCap = 'butt'; ctx.globalAlpha = 1; ctx.restore();
        }

        function hpColor(pct) {
            if (pct > 0.55) return '#22c55e';
            if (pct > 0.25) return '#facc15';
            return '#ef4444';
        }

        function draw3DWall(C3, cam, wall, isShieldingMe) {
            const x0 = wall.x - wall.w * 0.5, x1 = wall.x + wall.w * 0.5;
            const y0 = wall.y - wall.h * 0.5, y1 = wall.y + wall.h * 0.5;
            const sh0 = cam.project(x0 - 6, y0 - 4, 0.4);
            const sh1 = cam.project(x1 + 10, y0 - 4, 0.4);
            const sh2 = cam.project(x1 + 10, y1 + 8, 0.4);
            const sh3 = cam.project(x0 - 6, y1 + 8, 0.4);
            C3.drawQuad(ctx, [sh0, sh1, sh2, sh3], 'rgba(2, 6, 23, 0.44)', null);

            const accent = wall.team === 'blue' ? '#38bdf8' : (wall.team === 'red' ? '#f87171' : '#facc15');
            const bodyCol = wall.team === 'blue' ? '#334155' : (wall.team === 'red' ? '#3f2e38' : '#3b4252');
            const topCol = wall.team === 'blue' ? '#64748b' : (wall.team === 'red' ? '#6b4c58' : '#71717a');

            C3.drawBox(ctx, cam, x0, y0, x1, y1, 0, wall.zH - 5, bodyCol, {
                top: '#475569', front: C3.shade(bodyCol, 0.88), side: C3.shade(bodyCol, 0.65),
                stroke: 'rgba(15, 23, 42, 0.85)', lw: 1.4
            });
            const capPts = C3.drawBox(ctx, cam, x0 - 1.5, y0 - 1.5, x1 + 1.5, y1 + 1.5, wall.zH - 5, wall.zH, topCol, {
                top: isShieldingMe ? '#0ea5e9' : topCol,
                front: isShieldingMe ? '#38bdf8' : accent,
                side: C3.shade(accent, 0.72),
                stroke: isShieldingMe ? '#67e8f9' : '#0f172a',
                lw: isShieldingMe ? 2 : 1.2
            });

            if (capPts && capPts.tBL) {
                const aPt = wall.w >= wall.h
                    ? { x: (capPts.tBL.x + capPts.tFL.x) * 0.5, y: (capPts.tBL.y + capPts.tFL.y) * 0.5 }
                    : { x: (capPts.tBL.x + capPts.tBR.x) * 0.5, y: (capPts.tBL.y + capPts.tBR.y) * 0.5 };
                const bPt = wall.w >= wall.h
                    ? { x: (capPts.tBR.x + capPts.tFR.x) * 0.5, y: (capPts.tBR.y + capPts.tFR.y) * 0.5 }
                    : { x: (capPts.tFL.x + capPts.tFR.x) * 0.5, y: (capPts.tFL.y + capPts.tFR.y) * 0.5 };
                C3.drawLine(ctx, aPt.x, aPt.y, bPt.x, bPt.y, isShieldingMe ? '#e0f2fe' : accent, isShieldingMe ? 2.5 : 1.6);
            }
        }

        function draw3DAmmoPickup(C3, cam, pk, labelQueue) {
            const bob = 7 + Math.sin(pk.pulse) * 4.5;
            C3.drawShadow(ctx, cam, pk.x, pk.y, 13, 10, 0.36);
            const gp = cam.project(pk.x, pk.y, 1.0);
            const ringR = 13 + Math.sin(pk.pulse * 1.3) * 3;
            C3.drawEllipse(ctx, gp.x, gp.y, ringR * gp.sx, ringR * gp.sy, null, 'rgba(250, 204, 21, 0.85)', 2.1);

            C3.drawBox(ctx, cam, pk.x - 6, pk.y - 6, pk.x + 6, pk.y + 6, bob, bob + 14, '#f59e0b', {
                top: '#fef08a', front: '#eab308', side: '#b45309', stroke: '#451a03', lw: 1.3
            });
            C3.drawBox(ctx, cam, pk.x - 4, pk.y - 4, pk.x + 4, pk.y + 4, bob + 14, bob + 20, '#fb923c', {
                top: '#ffffff', front: '#f97316', side: '#c2410c', stroke: '#451a03', lw: 1.1
            });

            const lp = cam.project(pk.x, pk.y, bob + 28);
            if (labelQueue) labelQueue.push({ kind: 'ammo', lp });
        }

        function draw3DBigBoss(C3, cam, labelQueue) {
            if (!boss || !boss.alive) return;
            const flash = boss.hitFlash > 0;
            const bob = Math.abs(Math.sin(boss.walkPhase)) * 2.5;
            const fx = Math.cos(boss.ang), fy = Math.sin(boss.ang);
            const sx = -fy, sy = fx;

            C3.drawShadow(ctx, cam, boss.x, boss.y, 28, 22, 0.55);
            const gp = cam.project(boss.x, boss.y, 1.0);
            C3.drawEllipse(ctx, gp.x, gp.y, (31 + Math.sin(animT * 5) * 2.5) * gp.sx, (28 + Math.sin(animT * 5) * 2.5) * gp.sy, null, 'rgba(239, 68, 68, 0.85)', 3);

            const stride = Math.sin(boss.walkPhase) * 6;
            const lfX = boss.x + sx * 10 + fx * stride, lfY = boss.y + sy * 10 + fy * stride;
            const rfX = boss.x - sx * 10 - fx * stride, rfY = boss.y - sy * 10 - fy * stride;
            C3.drawBox(ctx, cam, lfX - 6, lfY - 6, lfX + 6, lfY + 6, 0, 16, '#1e293b', { top: '#475569', stroke: '#020617' });
            C3.drawBox(ctx, cam, rfX - 6, rfY - 6, rfX + 6, rfY + 6, 0, 16, '#1e293b', { top: '#475569', stroke: '#020617' });

            C3.drawBox(ctx, cam, boss.x - 19, boss.y - 16, boss.x + 19, boss.y + 16, 16 + bob, 46 + bob, flash ? '#ffffff' : '#334155', {
                top: flash ? '#ffffff' : '#64748b', front: flash ? '#ffffff' : '#1e293b', side: flash ? '#e2e8f0' : '#0f172a',
                stroke: '#dc2626', lw: 1.8
            });

            const corePt = cam.project(boss.x + fx * 15, boss.y + fy * 15, 31 + bob);
            const cr1 = (6.5 + Math.sin(animT * 9) * 1.4) * corePt.s;
            C3.drawEllipse(ctx, corePt.x, corePt.y, cr1, cr1, '#f97316', null);
            C3.drawEllipse(ctx, corePt.x, corePt.y, 3.2 * corePt.s, 3.2 * corePt.s, '#fef08a', null);

            C3.drawRubikCube3D(ctx, cam, boss.x, boss.y, 46 + bob, 25, {
                height: 22, shadow: false,
                topColors: ['#991b1b', '#f97316', '#991b1b', '#ef4444', '#fde047', '#ef4444', '#991b1b', '#f97316', '#991b1b'],
                frontColors: ['#1e293b', '#ef4444', '#1e293b', '#ef4444', '#fde047', '#ef4444', '#1e293b', '#ef4444', '#1e293b']
            });
            C3.drawBox(ctx, cam, boss.x - 14, boss.y - 4, boss.x - 9, boss.y + 4, 68 + bob, 78 + bob, '#dc2626', { top: '#fde047', stroke: '#450a0a' });
            C3.drawBox(ctx, cam, boss.x + 9, boss.y - 4, boss.x + 14, boss.y + 4, 68 + bob, 78 + bob, '#dc2626', { top: '#fde047', stroke: '#450a0a' });

            const rec = boss.recoil * 6;
            for (const sideSign of [-1, 1]) {
                const bx0 = boss.x + sx * (17 * sideSign) - fx * (4 + rec);
                const by0 = boss.y + sy * (17 * sideSign) - fy * (4 + rec);
                const bx1 = boss.x + sx * (17 * sideSign) + fx * (32 - rec);
                const by1 = boss.y + sy * (17 * sideSign) + fy * (32 - rec);
                const p0 = cam.project(bx0, by0, 36 + bob);
                const p1p = cam.project(bx1, by1, 36 + bob);
                C3.drawLine(ctx, p0.x, p0.y, p1p.x, p1p.y, '#0f172a', 9 * p1p.s);
                C3.drawLine(ctx, p0.x, p0.y, p1p.x, p1p.y, '#ef4444', 4.2 * p1p.s);
                if (boss.muzzleT > 0) {
                    C3.drawEllipse(ctx, p1p.x, p1p.y, 10 * p1p.s, 10 * p1p.s, '#fde047', null);
                    C3.drawEllipse(ctx, p1p.x, p1p.y, 4.5 * p1p.s, 4.5 * p1p.s, '#ffffff', null);
                }
            }

            if (labelQueue) labelQueue.push({ kind: 'boss', lp: cam.project(boss.x, boss.y, 88 + bob) });
        }

        function draw3DSoldier(C3, cam, pl, isMe, labelQueue) {
            const tm = TEAM_META[pl.slot] || TEAM_META[0];
            const isMedBot = pl.slot === 1 && role === 'bot' && botDiff === 'medium';
            const isHardBot = pl.slot === 1 && role === 'bot' && (botDiff === 'hard' || botDiff === 'insane');
            const teamMain = isMedBot ? '#d97706' : (isHardBot ? '#991b1b' : tm.main);
            const teamLight = isMedBot ? '#fbbf24' : (isHardBot ? '#f97316' : tm.light);
            const teamDark = isMedBot ? '#78350f' : tm.dark;
            const flash = pl.hitFlash > 0;
            const alive = pl.hp > 0;

            C3.drawShadow(ctx, cam, pl.x, pl.y, 17, 13, 0.42);
            const gp = cam.project(pl.x, pl.y, 0.8);
            C3.drawEllipse(ctx, gp.x, gp.y, 19 * gp.sx, 18 * gp.sy, null, isMe ? '#fde047' : teamLight, isMe ? 2.4 : 1.5);

            if (!alive) {
                C3.drawBox(ctx, cam, pl.x - 14, pl.y - 10, pl.x + 14, pl.y + 10, 0, 8, teamDark, { top: teamMain, stroke: '#020617' });
                if (labelQueue) labelQueue.push({ kind: 'ko', kp: cam.project(pl.x, pl.y, 26), pl });
                return;
            }

            const stride = Math.sin(pl.walkPhase) * 4.5;
            const fx = Math.cos(pl.ang), fy = Math.sin(pl.ang);
            const sx = -fy, sy = fx;
            const lFootX = pl.x + sx * 5 + fx * stride, lFootY = pl.y + sy * 5 + fy * stride;
            const rFootX = pl.x - sx * 5 - fx * stride, rFootY = pl.y - sy * 5 - fy * stride;
            C3.drawBox(ctx, cam, lFootX - 4, lFootY - 4, lFootX + 4, lFootY + 4, 0, 10, '#1e293b', { top: '#334155', stroke: '#020617' });
            C3.drawBox(ctx, cam, rFootX - 4, rFootY - 4, rFootX + 4, rFootY + 4, 0, 10, '#1e293b', { top: '#334155', stroke: '#020617' });

            const bob = Math.abs(Math.sin(pl.walkPhase)) * 1.8;
            C3.drawBox(ctx, cam, pl.x - 10, pl.y - 8, pl.x + 10, pl.y + 8, 10 + bob, 27 + bob, flash ? '#ffffff' : teamMain, {
                top: flash ? '#ffffff' : teamLight, front: flash ? '#ffffff' : teamMain, side: flash ? '#e2e8f0' : teamDark,
                stroke: '#020617', lw: 1.3
            });

            const headCol = flash ? '#ffffff' : teamLight;
            C3.drawRubikCube3D(ctx, cam, pl.x, pl.y, 27 + bob, 17, {
                useSkin: isMe && !flash,
                height: 15, shadow: false,
                topColors: [headCol, '#ffffff', headCol, '#fde047', headCol, '#fde047', headCol, '#ffffff', headCol],
                frontColors: [headCol, '#0f172a', headCol, '#0f172a', '#fde047', '#0f172a', headCol, '#ffffff', headCol]
            });

            const eyeL = cam.project(pl.x + fx * 8.5 + sx * 3.5, pl.y + fy * 8.5 + sy * 3.5, 35 + bob);
            const eyeR = cam.project(pl.x + fx * 8.5 - sx * 3.5, pl.y + fy * 8.5 - sy * 3.5, 35 + bob);
            C3.drawEllipse(ctx, eyeL.x, eyeL.y, 2.2 * eyeL.s, 2.2 * eyeL.s, '#fef08a', null);
            C3.drawEllipse(ctx, eyeR.x, eyeR.y, 2.2 * eyeR.s, 2.2 * eyeR.s, '#fef08a', null);

            const rec = pl.recoil * 5, gunZ = 21 + bob;
            const pStock = cam.project(pl.x + sx * 6.5 - fx * (4 + rec), pl.y + sy * 6.5 - fy * (4 + rec), gunZ - 1);
            const pRecv = cam.project(pl.x + sx * 6.5 + fx * (15 - rec), pl.y + sy * 6.5 + fy * (15 - rec), gunZ + 1);
            const pTip = cam.project(pl.x + sx * 6.5 + fx * (28 - rec), pl.y + sy * 6.5 + fy * (28 - rec), gunZ + 1);
            const pRail0 = cam.project(pl.x + sx * 6.5 + fx * (3 - rec), pl.y + sy * 6.5 + fy * (3 - rec), gunZ + 4);
            const pRail1 = cam.project(pl.x + sx * 6.5 + fx * (18 - rec), pl.y + sy * 6.5 + fy * (18 - rec), gunZ + 4);

            C3.drawLine(ctx, pStock.x, pStock.y, pRecv.x, pRecv.y, '#0f172a', 7.5 * pRecv.s);
            C3.drawLine(ctx, pStock.x, pStock.y, pRecv.x, pRecv.y, '#475569', 4.6 * pRecv.s);
            C3.drawLine(ctx, pRecv.x, pRecv.y, pTip.x, pTip.y, '#020617', 4.8 * pTip.s);
            C3.drawLine(ctx, pRecv.x, pRecv.y, pTip.x, pTip.y, '#cbd5e1', 2.4 * pTip.s);
            C3.drawLine(ctx, pRail0.x, pRail0.y, pRail1.x, pRail1.y, teamLight, 2.2 * pRecv.s);

            if (pl.muzzleT > 0) {
                const fr = (11 + Math.random() * 5) * pTip.s;
                C3.drawEllipse(ctx, pTip.x, pTip.y, fr * 0.8, fr * 0.8, '#fde047', null);
                C3.drawEllipse(ctx, pTip.x, pTip.y, fr * 0.35, fr * 0.35, '#ffffff', null);
            }

            if (labelQueue) labelQueue.push({ kind: 'soldier', lp: cam.project(pl.x, pl.y, 55 + bob), pl, isMe, teamLight });
        }

        function drawLaserSight(C3, cam, me, use3D) {
            if (!active || matchWinnerSlot >= 0 || !me || me.hp <= 0) return;
            const muz = getGunMuzzle(me);
            const maxLen = 720;
            const endX = muz.x + Math.cos(me.ang) * maxLen;
            const endY = muz.y + Math.sin(me.ang) * maxLen;

            let hitX = endX, hitY = endY, bestT = 2, bestKind = '';
            const wHit = raySegmentWallHit(me.x, me.y, endX, endY, 2);
            if (wHit && wHit.t < bestT) { bestT = wHit.t; bestKind = 'wall'; hitX = wHit.x; hitY = wHit.y; }
            if (isBossAlive()) {
                const bHit = raySegmentCircleHit(me.x, me.y, endX, endY, boss.x, boss.y, BOSS_RAD + 3);
                if (bHit && bHit.t < bestT) { bestT = bHit.t; bestKind = 'boss'; hitX = bHit.x; hitY = bHit.y; }
            }
            for (const pl of players) {
                if (pl.slot === mySlot || pl.hp <= 0) continue;
                const pHit = raySegmentCircleHit(me.x, me.y, endX, endY, pl.x, pl.y, PLAYER_RAD + 4);
                if (pHit && pHit.t < bestT) { bestT = pHit.t; bestKind = 'foe'; hitX = pHit.x; hitY = pHit.y; }
            }
            if (!bestKind) {
                const tMin = Math.min(
                    Math.cos(me.ang) > 1e-4 ? (ARENA.x1 - muz.x) / Math.cos(me.ang) : (Math.cos(me.ang) < -1e-4 ? (ARENA.x0 - muz.x) / Math.cos(me.ang) : maxLen),
                    Math.sin(me.ang) > 1e-4 ? (ARENA.y1 - muz.y) / Math.sin(me.ang) : (Math.sin(me.ang) < -1e-4 ? (ARENA.y0 - muz.y) / Math.sin(me.ang) : maxLen),
                    maxLen
                );
                const d = Math.max(0, tMin);
                hitX = muz.x + Math.cos(me.ang) * d; hitY = muz.y + Math.sin(me.ang) * d;
            }
            const a = use3D ? cam.project(muz.x, muz.y, 21) : { x: muz.x, y: muz.y };
            const b = use3D ? cam.project(hitX, hitY, 21) : { x: hitX, y: hitY };
            ctx.save();
            ctx.strokeStyle = bestKind === 'wall' ? 'rgba(248, 113, 113, 0.36)' : (bestKind === 'boss' ? 'rgba(251, 146, 60, 0.6)' : 'rgba(56, 189, 248, 0.42)');
            ctx.lineWidth = 1.6; ctx.setLineDash([6, 6]);
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = bestKind === 'wall' ? '#f87171' : (bestKind === 'boss' ? '#fb923c' : '#38bdf8');
            ctx.beginPath(); ctx.arc(b.x, b.y, 3.6, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        function drawSegmentedHpBar(x, y, w, h, hp, trail, maxHp, borderCol, alignRight) {
            const pct = Math.max(0, hp / maxHp), tPct = Math.max(0, trail / maxHp);
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.roundRect(x, y, w, h, 5); ctx.fill();
            const tw = Math.max(0, (w - 4) * tPct), fw = Math.max(0, (w - 4) * pct);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.roundRect(alignRight ? (x + w - 2 - tw) : (x + 2), y + 2, tw, h - 4, 3); ctx.fill();
            ctx.fillStyle = hpColor(pct);
            ctx.beginPath(); ctx.roundRect(alignRight ? (x + w - 2 - fw) : (x + 2), y + 2, fw, h - 4, 3); ctx.fill();
            ctx.strokeStyle = 'rgba(2, 6, 23, 0.72)'; ctx.lineWidth = 1.2;
            for (let s = 1; s < maxHp; s++) {
                const tx = x + 2 + ((w - 4) / maxHp) * s;
                ctx.beginPath(); ctx.moveTo(tx, y + 2); ctx.lineTo(tx, y + h - 2); ctx.stroke();
            }
            ctx.strokeStyle = borderCol; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.roundRect(x, y, w, h, 5); ctx.stroke();
        }

        function drawTopHealthBarsHUD(inCover) {
            ctx.save();
            ctx.fillStyle = 'rgba(2, 6, 23, 0.86)';
            ctx.fillRect(0, 0, W, 54);
            ctx.strokeStyle = isBossAlive() ? 'rgba(239, 68, 68, 0.5)' : 'rgba(56, 189, 248, 0.28)';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(0, 54); ctx.lineTo(W, 54); ctx.stroke();

            if (players.length === 2) {
                const p1 = players[0], p2 = players[1];
                const barW = 240, barH = 18, yTop = 8;
                const lx = 14;
                const p1AmmoStr = isAmmoLimitedMode() ? ` • 🔫${p1.ammo}` : '';
                ctx.fillStyle = '#38bdf8'; ctx.font = '900 12px Outfit, sans-serif'; ctx.textAlign = 'left';
                ctx.fillText(`🔵 ${p1.name}${mySlot === 0 ? ' (YOU)' : ''}`, lx, yTop + 10);
                ctx.fillStyle = (isAmmoLimitedMode() && p1.ammo === 0) ? '#fb923c' : '#e2e8f0';
                ctx.textAlign = 'right';
                ctx.fillText(`${p1.hp}/${MAX_HP} HP${p1AmmoStr}`, lx + barW, yTop + 10);
                drawSegmentedHpBar(lx, yTop + 15, barW, barH, p1.hp, p1.hpTrail, p1.maxHp, '#38bdf8', false);

                const rx = W - 14 - barW;
                const p2AmmoStr = isAmmoLimitedMode() ? `🔫${p2.ammo} • ` : '';
                ctx.fillStyle = (isAmmoLimitedMode() && p2.ammo === 0) ? '#fb923c' : '#e2e8f0';
                ctx.textAlign = 'left';
                ctx.fillText(`${p2AmmoStr}${p2.hp}/${MAX_HP} HP`, rx, yTop + 10);
                ctx.fillStyle = '#fb7185'; ctx.textAlign = 'right';
                ctx.fillText(`${p2.name}${mySlot === 1 ? ' (YOU)' : ''} 🔴`, rx + barW, yTop + 10);
                drawSegmentedHpBar(rx, yTop + 15, barW, barH, p2.hp, p2.hpTrail, p2.maxHp, '#fb7185', true);

                ctx.textAlign = 'center';
                if (isBossAlive()) {
                    const bbw = 186, bbh = 12, bbx = W * 0.5 - bbw * 0.5, bby = 28;
                    ctx.fillStyle = '#fb923c'; ctx.font = '900 11.5px DynaPuff, sans-serif';
                    ctx.fillText(`🤖 KILL BOSS FIRST! ${boss.hp}/${boss.maxHp}`, W * 0.5, 20);
                    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(bbx, bby, bbw, bbh, 5); ctx.fill();
                    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.roundRect(bbx + 1.5, bby + 1.5, Math.max(0, (bbw - 3) * (boss.hp / boss.maxHp)), bbh - 3, 4); ctx.fill();
                    ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.roundRect(bbx, bby, bbw, bbh, 5); ctx.stroke();
                } else {
                    const m = MODE_META[gameMode] || MODE_META.normal;
                    ctx.fillStyle = '#fde047'; ctx.font = '900 13.5px DynaPuff, sans-serif';
                    ctx.fillText(m.badge, W * 0.5, 21);
                    if (inCover && active && matchWinnerSlot < 0) {
                        ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
                        ctx.beginPath(); ctx.roundRect(W * 0.5 - 64, 28, 128, 18, 9); ctx.fill();
                        ctx.strokeStyle = '#34d399'; ctx.lineWidth = 1.2; ctx.stroke();
                        ctx.fillStyle = '#6ee7b7'; ctx.font = '800 10.5px Outfit, sans-serif';
                        ctx.fillText('🛡️ HIDDEN IN COVER', W * 0.5, 40.5);
                    } else if (isAmmoLimitedMode()) {
                        const leftPks = pickups.filter(pk => pk.active).length;
                        ctx.fillStyle = '#fde047'; ctx.font = '800 10.5px Outfit, sans-serif';
                        ctx.fillText(`🔫 ARENA BULLETS: ${leftPks}`, W * 0.5, 40.5);
                    } else {
                        ctx.fillStyle = '#cbd5e1'; ctx.font = '800 10.5px Outfit, sans-serif';
                        ctx.fillText(`7 HITS = +${WIN_COINS} 💰`, W * 0.5, 40.5);
                    }
                }
            } else {
                // 3-Player & 4-Player Clean Multi-Bar Top HUD!
                const n = players.length;
                const pad = 12, gap = 10;
                const cardW = (W - pad * 2 - gap * (n - 1)) / n;
                for (let i = 0; i < n; i++) {
                    const pl = players[i];
                    const tm = TEAM_META[i] || TEAM_META[0];
                    const x = pad + i * (cardW + gap);
                    const ammoStr = isAmmoLimitedMode() ? ` 🔫${pl.ammo}` : '';
                    ctx.fillStyle = pl.hp > 0 ? tm.light : '#64748b';
                    ctx.font = '900 11px Outfit, sans-serif'; ctx.textAlign = 'left';
                    const shortName = pl.name.slice(0, 10) + (i === mySlot ? '★' : '');
                    ctx.fillText(`${tm.emoji} ${shortName}`, x, 18);
                    ctx.fillStyle = pl.hp > 0 ? '#e2e8f0' : '#f87171';
                    ctx.textAlign = 'right';
                    ctx.fillText(pl.hp > 0 ? `${pl.hp}/${MAX_HP}${ammoStr}` : '💀 KO', x + cardW, 18);
                    drawSegmentedHpBar(x, 24, cardW, 18, pl.hp, pl.hpTrail, pl.maxHp, i === mySlot ? '#fde047' : tm.light, false);
                }
                if (isBossAlive()) {
                    const bbw = 260, bbh = 16, bbx = W * 0.5 - bbw * 0.5, bby = 60;
                    ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
                    ctx.beginPath(); ctx.roundRect(bbx - 6, bby - 3, bbw + 12, bbh + 6, 8); ctx.fill();
                    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.6; ctx.stroke();
                    ctx.fillStyle = '#ef4444';
                    ctx.beginPath(); ctx.roundRect(bbx, bby, bbw * Math.max(0, boss.hp / boss.maxHp), bbh, 5); ctx.fill();
                    ctx.fillStyle = '#ffffff'; ctx.font = '900 11px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                    ctx.fillText(`🤖 KILL BOSS FIRST! ${boss.hp}/${boss.maxHp} HP`, W * 0.5, bby + 12);
                }
            }
            ctx.restore();
        }

        function drawVictoryOverlay() {
            const iWon = (mySlot === matchWinnerSlot);
            const tm = TEAM_META[matchWinnerSlot] || TEAM_META[0];
            ctx.save();
            ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
            ctx.fillRect(0, 54, W, H - 54);

            const cw = 460, ch = 228, cx = (W - cw) * 0.5, cy = (H - ch) * 0.5 + 16;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
            ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, 18); ctx.fill();
            ctx.strokeStyle = iWon ? '#4ade80' : '#f87171'; ctx.lineWidth = 3; ctx.stroke();

            ctx.textAlign = 'center';
            ctx.fillStyle = iWon ? '#4ade80' : '#f87171';
            ctx.font = '900 28px DynaPuff, sans-serif';
            ctx.fillText(iWon ? `🏆 YOU WIN!` : `💀 ${tm.emoji} ${matchWinner.toUpperCase()} WINS!`, W * 0.5, cy + 48);

            ctx.fillStyle = '#fde047'; ctx.font = '900 19px DynaPuff, sans-serif';
            ctx.fillText(iWon ? `💰 +${WIN_COINS} COINS ADDED TO YOUR BANK!` : `Winner took +${WIN_COINS} 💰 Coins!`, W * 0.5, cy + 84);

            ctx.fillStyle = '#cbd5e1'; ctx.font = '700 14px Outfit, sans-serif';
            ctx.fillText(killAllBy >= 0 ? `💥 ${matchWinner} pressed KILL ALL!` : `${matchWinner} was the last survivor in ${players.length}P Battle!`, W * 0.5, cy + 114);

            if (guestWantsRematchCount > 0 && role === 'host') {
                ctx.fillStyle = '#38bdf8'; ctx.font = '800 13px Outfit, sans-serif';
                ctx.fillText(`🔔 ${guestWantsRematchCount} player(s) want a Rematch! Press Rematch!`, W * 0.5, cy + 138);
            } else if (role === 'guest' && myWantRematchId === currentMatchId) {
                ctx.fillStyle = '#38bdf8'; ctx.font = '800 13px Outfit, sans-serif';
                ctx.fillText(`⏳ Waiting for Host to press Rematch...`, W * 0.5, cy + 138);
            }

            ctx.fillStyle = '#16a34a';
            ctx.beginPath(); ctx.roundRect(REMATCH_BTN.x, REMATCH_BTN.y, REMATCH_BTN.w, REMATCH_BTN.h, 11); ctx.fill();
            ctx.strokeStyle = '#86efac'; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.font = '900 15px DynaPuff, sans-serif'; ctx.textBaseline = 'middle';
            ctx.fillText('🔄 REMATCH', REMATCH_BTN.x + REMATCH_BTN.w * 0.5, REMATCH_BTN.y + REMATCH_BTN.h * 0.5);

            ctx.fillStyle = '#334155';
            ctx.beginPath(); ctx.roundRect(LOBBY_BTN.x, LOBBY_BTN.y, LOBBY_BTN.w, LOBBY_BTN.h, 11); ctx.fill();
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.fillText('🏠 LOBBY', LOBBY_BTN.x + LOBBY_BTN.w * 0.5, LOBBY_BTN.y + LOBBY_BTN.h * 0.5);
            ctx.restore();
        }

        // Everything that stands in the arena, with the place it takes on the floor
        function battleThings(allBullets) {
            const ents = [];
            for (const wall of WALLS) {
                ents.push({ kind: 'wall', wall, x0: wall.x - wall.w * 0.5, x1: wall.x + wall.w * 0.5, y0: wall.y - wall.h * 0.5, y1: wall.y + wall.h * 0.5, cx: wall.x, cy: wall.y });
            }
            for (const pk of pickups) {
                if (!pk.active) continue;
                ents.push({ kind: 'pickup', pk, x0: pk.x - 10, x1: pk.x + 10, y0: pk.y - 10, y1: pk.y + 10, cx: pk.x, cy: pk.y });
            }
            if (isBossAlive()) {
                ents.push({ kind: 'boss', x0: boss.x - 22, x1: boss.x + 22, y0: boss.y - 20, y1: boss.y + 20, cx: boss.x, cy: boss.y });
            }
            for (const pl of players) {
                ents.push({ kind: 'p', p: pl, isMe: pl.slot === mySlot, x0: pl.x - 14, x1: pl.x + 14, y0: pl.y - 12, y1: pl.y + 12, cx: pl.x, cy: pl.y });
            }
            for (const b of allBullets) {
                ents.push({ kind: 'b', b, x0: b.x - 4, x1: b.x + 4, y0: b.y - 4, y1: b.y + 4, cx: b.x, cy: b.y });
            }
            return ents;
        }

        function draw(overlayTitle = '', overlaySub = '') {
            const C3 = global.Cube3D;
            const use3D = Boolean(C3 && C3.isEnabled('battle'));

            const rich = use3D && arenaReady();
            if (!rich) warmUp();

            const sky = rich ? null : ctx.createLinearGradient(0, 0, 0, H);
            if (sky) {
            sky.addColorStop(0, isInsaneMode() ? '#140519' : '#04091a');
            sky.addColorStop(0.45, isInsaneMode() ? '#1d0d2c' : '#0b1733');
            sky.addColorStop(1, '#050b18');
            ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
            }

            const me = getMe();
            const nearestFoe = getNearestAliveEnemy(mySlot);
            const shieldSrc = isBossAlive() ? boss : nearestFoe;
            const shieldWall = (uiView === 'playing' && matchWinnerSlot < 0 && me && me.hp > 0 && shieldSrc)
                ? getShieldingWall(shieldSrc.x, shieldSrc.y, me.x, me.y)
                : null;

            const allBullets = myBullets.concat(bossBullets);
            for (const arr of remoteBulletsBySlot) for (const b of arr) allBullets.push(b);

            if (use3D) {
                const GPU = global.CubeGPU;
                const cam = getCam();
                const labelQueue = [];
                if (rich) {
                    drawRealScene(C3, cam, me, shieldWall, allBullets, labelQueue);
                } else {
                if (GPU && GPU.beginScene) GPU.beginScene(ctx, W, H);
                C3.drawBox(ctx, cam, ARENA.x0, ARENA.y0, ARENA.x1, ARENA.y1, -24, 0, '#0f172a', {
                    top: '#111d36', front: '#070e20', side: '#050b19', stroke: isInsaneMode() ? '#f43f5e' : '#38bdf8', lw: 1.8
                });

                const bZone = [cam.project(ARENA.x0 + 4, ARENA.y0 + 4, 0.4), cam.project(196, ARENA.y0 + 4, 0.4), cam.project(196, ARENA.y1 - 4, 0.4), cam.project(ARENA.x0 + 4, ARENA.y1 - 4, 0.4)];
                C3.drawQuad(ctx, bZone, 'rgba(37, 99, 235, 0.16)', 'rgba(56, 189, 248, 0.35)', 1.2);
                const rZone = [cam.project(W - 196, ARENA.y0 + 4, 0.4), cam.project(ARENA.x1 - 4, ARENA.y0 + 4, 0.4), cam.project(ARENA.x1 - 4, ARENA.y1 - 4, 0.4), cam.project(W - 196, ARENA.y1 - 4, 0.4)];
                C3.drawQuad(ctx, rZone, 'rgba(220, 38, 38, 0.16)', 'rgba(248, 113, 113, 0.35)', 1.2);

                for (let x = ARENA.x0 + 48; x < ARENA.x1; x += 48) {
                    const a = cam.project(x, ARENA.y0, 0.5), b = cam.project(x, ARENA.y1, 0.5);
                    C3.drawLine(ctx, a.x, a.y, b.x, b.y, 'rgba(148, 163, 184, 0.13)', 1);
                }
                for (let y = ARENA.y0 + 48; y < ARENA.y1; y += 48) {
                    const a = cam.project(ARENA.x0, y, 0.5), b = cam.project(ARENA.x1, y, 0.5);
                    C3.drawLine(ctx, a.x, a.y, b.x, b.y, 'rgba(148, 163, 184, 0.13)', 1);
                }
                const m0 = cam.project(MID_X, ARENA.y0 + 4, 0.6), m1 = cam.project(MID_X, ARENA.y1 - 4, 0.6);
                C3.drawLine(ctx, m0.x, m0.y, m1.x, m1.y, 'rgba(250, 204, 21, 0.42)', 2);

                C3.drawBox(ctx, cam, ARENA.x0 - 8, ARENA.y0 - 10, ARENA.x1 + 8, ARENA.y0, 0, 22, '#1e293b', { top: '#475569', front: '#334155', stroke: '#0f172a' });
                C3.drawBox(ctx, cam, ARENA.x0 - 10, ARENA.y0, ARENA.x0, ARENA.y1, 0, 18, '#1e3a8a', { top: '#38bdf8', front: '#1d4ed8', stroke: '#0f172a' });
                C3.drawBox(ctx, cam, ARENA.x1, ARENA.y0, ARENA.x1 + 10, ARENA.y1, 0, 18, '#7f1d1d', { top: '#fb7185', front: '#dc2626', stroke: '#0f172a' });

                for (const sh of shells) {
                    const sp = cam.project(sh.x, sh.y, sh.z);
                    C3.drawRect(ctx, sp.x - 1.5, sp.y - 1.5, 3, 2, '#fbbf24', null);
                }

                const ordered = topoSort3D(battleThings(allBullets), cam.cx);
                for (const e of ordered) {
                    if (e.kind === 'wall') draw3DWall(C3, cam, e.wall, shieldWall === e.wall);
                    else if (e.kind === 'pickup') draw3DAmmoPickup(C3, cam, e.pk, labelQueue);
                    else if (e.kind === 'boss') draw3DBigBoss(C3, cam, labelQueue);
                    else if (e.kind === 'p') draw3DSoldier(C3, cam, e.p, e.isMe, labelQueue);
                    else {
                        const b = e.b;
                        const isBossBolt = b.ownerSlot === -1;
                        const sh = cam.project(b.x, b.y, 0.8);
                        const sr = (isBossBolt ? 5 : 3.2) * sh.s;
                        C3.drawEllipse(ctx, sh.x, sh.y, sr, sr, 'rgba(2, 6, 23, 0.35)', null);
                        const bZ = isBossBolt ? 32 : shotHeight(b) - 1;
                        const bHead = cam.project(b.x, b.y, bZ);
                        const bTail = cam.project(b.x - b.vx * 0.036, b.y - b.vy * 0.036, bZ);
                        const col = isBossBolt ? '#f97316' : (TEAM_META[b.ownerSlot] || TEAM_META[0]).bullet;
                        C3.drawLine(ctx, bTail.x, bTail.y, bHead.x, bHead.y, col, (isBossBolt ? 8.5 : gunOf(b.gun).blast ? 10 : 5.5) * bHead.s);
                        C3.drawLine(ctx, bTail.x, bTail.y, bHead.x, bHead.y, isBossBolt ? '#fef08a' : '#ffffff', (isBossBolt ? 3.5 : 2.2) * bHead.s);
                    }
                }

                for (const wh of wallHits) {
                    const wp = cam.project(wh.x, wh.y, 21);
                    const wr = 3.2 * wp.s;
                    C3.drawEllipse(ctx, wp.x, wp.y, wr, wr, `rgba(253, 224, 71, ${Math.min(0.8, wh.life * 0.25).toFixed(2)})`, null);
                }
                for (const s of sparks) {
                    const sp = cam.project(s.x, s.y, s.z);
                    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
                    C3.drawRect(ctx, sp.x - 2.5, sp.y - 2.5, 5, 5, s.col, null);
                }
                ctx.globalAlpha = 1;
                // ⚡ Flush entire 3D Battle arena, walls, Boss, Soldiers, bullets & sparks on WebGL GPU in 1 draw call!
                if (GPU && GPU.endScene) GPU.endScene(ctx);
                }

                drawLaserSight(C3, cam, me, true);
                // Draw crisp 2D overhead health bars & labels on top of GPU 3D scene
                for (const lq of labelQueue) {
                    if (lq.kind === 'ammo') {
                        ctx.save();
                        ctx.font = '900 11px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                        ctx.fillStyle = '#020617'; ctx.fillText('🔫 +1', lq.lp.x + 1, lq.lp.y + 1);
                        ctx.fillStyle = '#fde047'; ctx.fillText('🔫 +1', lq.lp.x, lq.lp.y);
                        ctx.restore();
                    } else if (lq.kind === 'boss') {
                        const bw = 96, bh = 11, bx = lq.lp.x - bw * 0.5, by = lq.lp.y - 10;
                        const pct = Math.max(0, boss.hp / boss.maxHp);
                        ctx.save();
                        ctx.fillStyle = 'rgba(2, 6, 23, 0.92)';
                        ctx.beginPath(); ctx.roundRect(bx - 2, by - 2, bw + 4, bh + 4, 5); ctx.fill();
                        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.6; ctx.stroke();
                        ctx.fillStyle = '#ef4444';
                        ctx.beginPath(); ctx.roundRect(bx, by, bw * pct, bh, 3); ctx.fill();
                        ctx.font = '900 11.5px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                        ctx.fillStyle = '#020617'; ctx.fillText(`🤖 BOSS ${boss.hp}/${boss.maxHp}`, lq.lp.x + 1, by - 5);
                        ctx.fillStyle = '#fde047'; ctx.fillText(`🤖 BOSS ${boss.hp}/${boss.maxHp}`, lq.lp.x, by - 6);
                        ctx.restore();
                    } else if (lq.kind === 'ko') {
                        ctx.fillStyle = '#f87171'; ctx.font = '900 13px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                        ctx.fillText(`💀 ${lq.pl.name} KO`, lq.kp.x, lq.kp.y);
                    } else if (lq.kind === 'soldier') {
                        const pl = lq.pl, lp = lq.lp, isMe = lq.isMe, teamLight = lq.teamLight;
                        const bw = 66, bh = 9, bx = lp.x - bw * 0.5, by = lp.y - 10;
                        const pct = Math.max(0, pl.hp / pl.maxHp), trailPct = Math.max(0, pl.hpTrail / pl.maxHp);
                        ctx.save();
                        ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
                        ctx.beginPath(); ctx.roundRect(bx - 2, by - 2, bw + 4, bh + 4, 5); ctx.fill();
                        ctx.strokeStyle = isMe ? '#fde047' : teamLight; ctx.lineWidth = 1.2; ctx.stroke();
                        ctx.fillStyle = '#ffffff';
                        ctx.beginPath(); ctx.roundRect(bx, by, bw * trailPct, bh, 3); ctx.fill();
                        ctx.fillStyle = hpColor(pct);
                        ctx.beginPath(); ctx.roundRect(bx, by, bw * pct, bh, 3); ctx.fill();
                        ctx.strokeStyle = 'rgba(2, 6, 23, 0.72)'; ctx.lineWidth = 1;
                        for (let s = 1; s < MAX_HP; s++) {
                            const tx = bx + (bw / MAX_HP) * s;
                            ctx.beginPath(); ctx.moveTo(tx, by); ctx.lineTo(tx, by + bh); ctx.stroke();
                        }
                        ctx.font = '800 11px Outfit, sans-serif'; ctx.textAlign = 'center';
                        const ammoTag = isAmmoLimitedMode() ? ` 🔫${pl.ammo}` : '';
                        const label = (isMe ? `${pl.name} (YOU)` : pl.name) + ammoTag;
                        ctx.fillStyle = '#020617'; ctx.fillText(label, lp.x + 1, by - 5);
                        ctx.fillStyle = isMe ? '#fde047' : '#ffffff'; ctx.fillText(label, lp.x, by - 6);
                        ctx.restore();
                    }
                }
                for (const pop of popups) {
                    const pp = cam.project(pop.x, pop.y, pop.z);
                    ctx.save();
                    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
                    ctx.font = '900 15px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                    ctx.fillStyle = '#020617'; ctx.fillText(pop.text, pp.x + 1.5, pp.y + 1.5);
                    ctx.fillStyle = pop.col; ctx.fillText(pop.text, pp.x, pp.y);
                    ctx.restore();
                }
            } else {
                // Clean 2D Top-Down Mode
                ctx.fillStyle = '#0f172a'; ctx.fillRect(ARENA.x0, ARENA.y0, ARENA.x1 - ARENA.x0, ARENA.y1 - ARENA.y0);
                ctx.strokeStyle = isInsaneMode() ? '#f43f5e' : '#38bdf8'; ctx.lineWidth = 3;
                ctx.strokeRect(ARENA.x0, ARENA.y0, ARENA.x1 - ARENA.x0, ARENA.y1 - ARENA.y0);
                drawLaserSight(null, null, me, false);
                for (const wall of WALLS) {
                    ctx.fillStyle = shieldWall === wall ? '#0284c7' : '#475569';
                    ctx.fillRect(wall.x - wall.w * 0.5, wall.y - wall.h * 0.5, wall.w, wall.h);
                    ctx.strokeStyle = shieldWall === wall ? '#67e8f9' : '#94a3b8'; ctx.lineWidth = 2;
                    ctx.strokeRect(wall.x - wall.w * 0.5, wall.y - wall.h * 0.5, wall.w, wall.h);
                }
                for (const pk of pickups) {
                    if (!pk.active) continue;
                    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(pk.x, pk.y, 9, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = '#b45309'; ctx.lineWidth = 2; ctx.stroke();
                }
                if (isBossAlive()) {
                    ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(boss.x, boss.y, BOSS_RAD, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3; ctx.stroke();
                }
                for (const pl of players) {
                    const tm = TEAM_META[pl.slot] || TEAM_META[0];
                    if (pl.hp <= 0) continue;
                    ctx.fillStyle = tm.light; ctx.beginPath(); ctx.arc(pl.x, pl.y, 15, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 5;
                    ctx.beginPath(); ctx.moveTo(pl.x, pl.y); ctx.lineTo(pl.x + Math.cos(pl.ang) * 24, pl.y + Math.sin(pl.ang) * 24); ctx.stroke();
                    ctx.fillStyle = '#020617'; ctx.fillRect(pl.x - 24, pl.y - 26, 48, 7);
                    ctx.fillStyle = hpColor(pl.hp / pl.maxHp); ctx.fillRect(pl.x - 23, pl.y - 25, Math.max(0, (pl.hp / pl.maxHp) * 46), 5);
                }
                for (const b of allBullets) {
                    ctx.fillStyle = b.ownerSlot === -1 ? '#f97316' : (TEAM_META[b.ownerSlot] || TEAM_META[0]).bullet;
                    ctx.beginPath(); ctx.arc(b.x, b.y, b.ownerSlot === -1 ? 6.5 : gunOf(b.gun).blast ? 8 : 4.5, 0, Math.PI * 2); ctx.fill();
                }
            }

            if (uiView === 'playing') {
                drawTopHealthBarsHUD(Boolean(shieldWall));
                if (matchWinnerSlot < 0 && me && me.hp > 0) {
                    ctx.save();
                    ctx.fillStyle = 'rgba(15,23,42,0.72)'; ctx.strokeStyle = 'rgba(148,163,184,0.8)'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.arc(DPAD_CX, DPAD_CY, DPAD_R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#f8fafc'; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText('▲', DPAD_CX, DPAD_CY - 30); ctx.fillText('▼', DPAD_CX, DPAD_CY + 30);
                    ctx.fillText('◀', DPAD_CX - 30, DPAD_CY); ctx.fillText('▶', DPAD_CX + 30, DPAD_CY);
                    ctx.fillStyle = '#38bdf8';
                    ctx.beginPath(); ctx.arc(DPAD_CX + dpadPtr.dx * 19, DPAD_CY + dpadPtr.dy * 19, 13, 0, Math.PI * 2); ctx.fill();

                    const outOfAmmo = isAmmoLimitedMode() && me.ammo <= 0;
                    ctx.fillStyle = outOfAmmo ? 'rgba(71, 85, 105, 0.88)' : (fireHeld ? 'rgba(220, 38, 38, 0.96)' : 'rgba(239, 68, 68, 0.86)');
                    ctx.strokeStyle = outOfAmmo ? '#fb923c' : '#fde047'; ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.arc(FIRE_BTN.x, FIRE_BTN.y, FIRE_BTN.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#ffffff'; ctx.font = '900 12.5px DynaPuff, sans-serif';
                    if (isAmmoLimitedMode()) {
                        ctx.fillText(outOfAmmo ? 'EMPTY!' : '🔫 SHOOT', FIRE_BTN.x, FIRE_BTN.y - 8);
                        ctx.fillStyle = outOfAmmo ? '#fb923c' : '#fde047'; ctx.font = '900 13px Outfit, sans-serif';
                        ctx.fillText(`${me.ammo} LEFT`, FIRE_BTN.x, FIRE_BTN.y + 11);
                    } else {
                        ctx.fillText(`${gunOf(me.gun).icon} SHOOT`, FIRE_BTN.x, FIRE_BTN.y);
                    }
                    ctx.restore();
                } else if (matchWinnerSlot < 0 && me && me.hp <= 0) {
                    ctx.save();
                    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
                    ctx.beginPath(); ctx.roundRect(W * 0.5 - 165, H - 56, 330, 36, 12); ctx.fill();
                    ctx.strokeStyle = '#f87171'; ctx.lineWidth = 1.6; ctx.stroke();
                    ctx.fillStyle = '#fecaca'; ctx.font = '900 13px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                    ctx.fillText('💀 YOU WERE ELIMINATED — SPECTATING SURVIVORS...', W * 0.5, H - 34);
                    ctx.restore();
                }
            }

            if (startBanner.life > 0 && matchWinnerSlot < 0 && !overlayTitle) {
                const by = (players.length > 2 && isBossAlive()) ? 84 : 62;
                ctx.save();
                ctx.fillStyle = 'rgba(15,23,42,0.90)';
                ctx.beginPath(); ctx.roundRect(W * 0.5 - 275, by, 550, 32, 10); ctx.fill();
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.5; ctx.stroke();
                ctx.fillStyle = '#fde047'; ctx.font = '900 13px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(startBanner.text, W * 0.5, by + 21);
                ctx.restore();
            }

            if (matchWinnerSlot >= 0 && uiView === 'playing') {
                drawVictoryOverlay();
            } else if (overlayTitle) {
                ctx.save();
                ctx.fillStyle = 'rgba(2, 6, 23, 0.72)'; ctx.fillRect(0, 54, W, H - 54);
                ctx.fillStyle = '#fde047'; ctx.font = '900 28px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(overlayTitle, W * 0.5, H * 0.5 - 8);
                ctx.fillStyle = '#cbd5e1'; ctx.font = '700 15px Outfit, sans-serif';
                ctx.fillText(overlaySub, W * 0.5, H * 0.5 + 24);
                ctx.restore();
            }
        }

        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
            lastTs = ts;
            update(dt);
            if (!active) return;
            draw();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseBattle() {
            if (!active) return;
            paused = !paused;
            const pb = document.getElementById('btn-battle-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pb) { pb.classList.add('paused'); pb.textContent = '▶ Resume'; }
                draw('⏸️ BATTLE... PAUSED', 'Press P or Resume to continue!');
            } else {
                if (pb) { pb.classList.remove('paused'); pb.textContent = '⏸️ Pause'; }
                lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }

        function screenToArenaWorld(pt) {
            const C3 = global.Cube3D;
            if (C3 && C3.isEnabled('battle')) {
                const cam = getCam();
                if (cam) return cam.unproject(pt.x, pt.y);
            }
            return { x: pt.x, y: pt.y };
        }

        // ---------------------------------------------------------------------
        // Pointer & Keyboard Controls
        // ---------------------------------------------------------------------
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (uiView !== 'playing') return;
            const pt = getCanvasPoint(canvas, e);

            if (matchWinnerSlot >= 0) {
                if (pt.x >= LOBBY_BTN.x && pt.x <= LOBBY_BTN.x + LOBBY_BTN.w && pt.y >= LOBBY_BTN.y && pt.y <= LOBBY_BTN.y + LOBBY_BTN.h) {
                    BattleActions.leaveNow(); return;
                }
                BattleActions.rematch(); return;
            }
            if (paused) { togglePauseBattle(); return; }

            if (Math.hypot(pt.x - FIRE_BTN.x, pt.y - FIRE_BTN.y) <= FIRE_BTN.r + 14) {
                fireHeld = true; firePtrId = e.pointerId;
                if (e.pointerType === 'touch') mouseWorld.active = false;
                try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
                fireMine(); return;
            }
            if (Math.hypot(pt.x - DPAD_CX, pt.y - DPAD_CY) <= DPAD_R + 24) {
                const dx = pt.x - DPAD_CX, dy = pt.y - DPAD_CY, d = Math.hypot(dx, dy);
                dpadPtr = { id: e.pointerId, dx: d > 5 ? dx / Math.max(d, 26) : 0, dy: d > 5 ? dy / Math.max(d, 26) : 0 };
                try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
                return;
            }
            const wpt = screenToArenaWorld(pt);
            const me = getMe();
            const clickAng = Math.atan2(wpt.y - me.y, wpt.x - me.x);
            if (e.pointerType !== 'touch') mouseWorld = { x: wpt.x, y: wpt.y, active: true, lastMoveTs: performance.now() };
            fireMine(clickAng);
        });

        canvas.addEventListener('pointermove', (e) => {
            if (uiView !== 'playing' || !active || paused) return;
            const pt = getCanvasPoint(canvas, e);
            if (dpadPtr.id === e.pointerId) {
                dpadPtr.dx = Math.max(-1, Math.min(1, (pt.x - DPAD_CX) / 36));
                dpadPtr.dy = Math.max(-1, Math.min(1, (pt.y - DPAD_CY) / 36));
                return;
            }
            if (e.pointerType === 'mouse') {
                const wpt = screenToArenaWorld(pt);
                mouseWorld = { x: wpt.x, y: wpt.y, active: true, lastMoveTs: performance.now() };
            }
        });

        const endBattlePtr = (e) => {
            if (dpadPtr.id === e.pointerId) dpadPtr = { id: null, dx: 0, dy: 0 };
            if (firePtrId === e.pointerId) { fireHeld = false; firePtrId = null; }
        };
        canvas.addEventListener('pointerup', endBattlePtr);
        canvas.addEventListener('pointercancel', endBattlePtr);

        const homeNameInp = document.getElementById('battle-name-input');
        const joinNameInp = document.getElementById('battle-join-name-input');
        const onNameEdited = (e) => {
            const val = e.target.value;
            userEditedName = true;
            syncBothNameInputs(val, e.target);
            const clean = cleanPlayerName(val);
            if (clean) { myName = clean; saveCustomNameIfGuest(clean); }
        };
        if (homeNameInp) homeNameInp.addEventListener('input', onNameEdited);
        if (joinNameInp) {
            joinNameInp.addEventListener('input', onNameEdited);
            joinNameInp.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') { const codeInp = document.getElementById('battle-join-code-input'); if (codeInp) codeInp.focus(); }
            });
        }
        if (global.CubeAccounts && typeof global.CubeAccounts.onChange === 'function') {
            global.CubeAccounts.onChange(() => { syncNameInputsFromAccount(false); });
        }

        const hostInp = document.getElementById('battle-host-code-input');
        if (hostInp) hostInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') BattleActions.setHostCode(); });
        const joinInp = document.getElementById('battle-join-code-input');
        if (joinInp) joinInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') BattleActions.sendJoinRequest(); });
        const activeCodeBadge = document.getElementById('battle-active-code-display');
        if (activeCodeBadge) {
            activeCodeBadge.style.cursor = 'pointer';
            activeCodeBadge.title = 'Click to copy room code';
            activeCodeBadge.addEventListener('click', () => {
                if (!roomCode) return;
                try {
                    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(roomCode).catch(() => {});
                    }
                } catch (_) {}
                if (typeof global.showToast === 'function') global.showToast(`Copied room code "${roomCode}"!`, '📋');
            });
        }

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('battle') || isTypingTarget(e)) return;
            if (uiView !== 'playing') return;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
            if (shopOpen) { if (e.code === 'Escape') closeShop(); return; }
            if (e.code === 'KeyP') { togglePauseBattle(); return; }
            if (e.code === 'KeyQ') { nextGun(); return; }
            if (e.code === 'KeyG') { openShop(); return; }
            if (matchWinnerSlot >= 0 && (e.code === 'Space' || e.code === 'Enter')) { BattleActions.rematch(); return; }
            keys[e.code] = true;
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });

        Object.assign(BattleActions, { openShop, closeShop, buyGun, nextGun, killAll: killAllPressed });
        global.BattleActions = BattleActions;
        if (global.CubeJoin && global.CubeJoin.ownRoom) global.CubeJoin.ownRoom('battle', { button: 'btn-battle-lobby', words: '🏠 Lobby', live: () => uiView === 'playing' && (role === 'host' || role === 'guest'), quit: leaveNow });
        global.__getBattleState = () => {
            const p1 = players[0], p2 = players[1];
            return {
                uiView, role, mySlot, targetPlayers, gameMode, botDiff, roomCode, myName, lastLobbyError, active,
                roster: roster.slice(),
                matchId: currentMatchId, matchWinner, matchWinnerSlot, matchWinnerRole, winCoins: WIN_COINS,
                maxHp: MAX_HP, bulletDmg: BULLET_DMG,
                wallCount: WALLS.length,
                wallLayoutIdx: currentWallLayoutIdx,
                wallLayoutName: currentWallLayoutName,
                wallSeed: currentWallSeed,
                walls: WALLS.map(w => ({ id: w.id, x: Math.round(w.x), y: Math.round(w.y), w: w.w, h: w.h })),
                players: players.map(pl => ({
                    slot: pl.slot, name: pl.name, x: Math.round(pl.x), y: Math.round(pl.y),
                    hp: pl.hp, maxHp: pl.maxHp, ammo: isAmmoLimitedMode() ? pl.ammo : Infinity
                })),
                p1: p1 ? { x: Math.round(p1.x), y: Math.round(p1.y), hp: p1.hp, maxHp: p1.maxHp, ammo: isAmmoLimitedMode() ? p1.ammo : Infinity } : null,
                p2: p2 ? { x: Math.round(p2.x), y: Math.round(p2.y), hp: p2.hp, maxHp: p2.maxHp, ammo: isAmmoLimitedMode() ? p2.ammo : Infinity } : null,
                boss: boss ? { x: Math.round(boss.x), y: Math.round(boss.y), hp: boss.hp, maxHp: boss.maxHp, alive: boss.alive } : null,
                pickups: pickups.map(pk => ({ id: pk.id, x: pk.x, y: pk.y, active: pk.active })),
                activePickupCount: pickups.filter(pk => pk.active).length,
                myBulletCount: myBullets.length,
                bossBulletCount: bossBullets.length,
                guns: GUNS.map((g) => ({ id: g.id, name: g.name, price: g.price, power: gunPower(g) })), ownGuns: gunBag.own.slice(), gun: gunBag.use, playerGuns: players.map((pl) => gunOf(pl.gun).id), killAllBy,
                shots: myBullets.map((b) => ({ gun: gunOf(b.gun).id, x: b.x, y: b.y, vx: b.vx, vy: b.vy, far: b.far }))
            };
        };
        global.__battleTestFire = (ang) => fireMine(ang);
        global.__battleTestStep = (dt) => { if (active && !paused) update(dt || 0.016); };
        global.__battleTestSetPos = (which, x, y) => {
            let t = null;
            if (which === 'boss') t = boss;
            else if (typeof which === 'number') t = players[which];
            else if (which === 'p1') t = players[0];
            else if (which === 'p2') t = players[1];
            else if (which === 'p3') t = players[2];
            else if (which === 'p4') t = players[3];
            if (!t) return;
            const mv = resolveWallCollision(x, y, which === 'boss' ? BOSS_RAD : PLAYER_RAD);
            t.x = mv.x; t.y = mv.y;
        };

        if (global.Cube3D) global.Cube3D.mountToggle('battle', () => { draw(); });
        registerGame('battle', {
            start: () => BattleActions.openHome(),
            togglePause: togglePauseBattle,
            stop() { active = false; paused = false; fireHeld = false; if (raf) cancelAnimationFrame(raf); stopPolling(); },
            isActive: () => active,
            isPaused: () => paused,
            renderIdle: () => BattleActions.openHome(),
            reloadBest() { wins = readBestScore(BEST_KEY); loadGuns(); const me = getMe(); if (me) me.gun = myGunNumber(); renderShop(); updateHud(); }
        });

        BattleActions.openHome();
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initBattleGame);
        else initBattleGame();
    }
})(typeof window !== 'undefined' ? window : globalThis);
